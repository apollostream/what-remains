"""Record the narration: every sentence its own take, checked by machine, then placed in film time.

Run from video/feature/:
    out/venv/bin/python src/voice/record.py            takes, quality control, manifest, timing
    out/venv/bin/python src/voice/record.py --timing   timing only, from the existing manifest

Reads   script/narration.json
Writes  out/vo/takes/<line id>_<n>.wav     48 kHz mono float, one sentence or cued piece each
        out/vo/takes/manifest.json         every take: what was sent to the model, speed, checks, retries
        src/voice/timing.json              every sentence and every line in film seconds; every misfit

The cast (DIRECTOR.md ruling 7): 0.6 bm_george + 0.4 bf_emma, style row 120 pinned, en-gb.
Speed: the script's 0.92 is recorded at 0.88 and its 0.85 at 0.80, linearly between; sentences whose
delivery note says slow are taken at 0.84. Nothing is recorded under 0.76.

No one on the crew can hear. A take is accepted when: a recogniser returns the script's words
(faster-whisper base.en; on a miss small.en is asked and must return them exactly; numerals count as
number words, kerb as curb, cellar as seller); its median pitch is inside the voice's band; the model
left silence before and after it (nothing clipped); its syllable rate is sane; and what the model adds
after the last sound of a line has been removed (finish_tail: a breath after a vowel, a voiced "uh"
after a consonant). A take that fails is recorded again at speed minus 0.02, then plus 0.02, then with
the alternatives in RESAY. Every change of text, spelling or speed is kept in the manifest (changes).
mix.py then asks the recognisers for every whole line of the finished stem.
"""
import hashlib
import json
import os
import re
import sys

import numpy as np
import soundfile as sf
import soxr
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "casting"))
import measure  # noqa: E402  the casting director's pitch tracker and word-error measure

OUT = os.path.join(ROOT, "out", "vo")
TAKES = os.path.join(OUT, "takes")
CACHE = os.path.join(OUT, "cache")
SCRIPT = os.path.join(ROOT, "script", "narration.json")
TIMING = os.path.join(HERE, "timing.json")

CAST = {"bm_george": 0.6, "bf_emma": 0.4}
ROW = 120
LANG = "en-gb"
SR_MODEL, SR = 24000, 48000
SPEED_FLOOR = 0.76
SLOW_BY_DELIVERY = 0.84
FILM_S = 605.0

# Sequence starts are fixed on the bar grid (shooting script, sequence map).
SEQ_START = {"S01": 0.0, "S02": 22.5, "S03": 90.0, "S04": 115.0, "S05": 160.0, "S06": 202.5, "S07": 230.0,
             "S08": 305.0, "S09": 357.5, "S10": 442.5, "S11": 502.5, "S12": 557.5, "END": 605.0}

# Pronunciation, as phonemes. The phonemiser gives "ask", "answer" and "afternoon" the short northern
# vowel and "rather" and "half" the long southern one. One narrator has one accent: the long vowel.
PHONEME_FIXES = [("ˈask", "ˈɑːsk"), ("ˈansə", "ˈɑːnsə"), ("ˌaftənˈuːn", "ˌɑːftənˈuːn")]

# Sentences whose delivery note asks for slow, where the script gave no speed of its own.
SLOW_SENTENCES = {"N0404": (1, 2, 3), "N0705": (3,), "N0707": (1, 2, 3)}

# Takes reused by construction: (line, n) -> (line, n) of the take that is played.
REUSE = {("N0904", 5): ("N0904", 3), ("N0904", 7): ("N0904", 3),
         ("N0802", 1): ("N0205", 1), ("N0802", 2): ("N0205", 2)}

# Text sent to the model in place of the script's, with the reason. The script's words are unchanged.
SAY = {"N0205_1": ("You ask, to take it to your own mechanic.",
                   "the k of ask ran into to: in the line, both recognisers heard 'You asked to take it'; "
                   "a comma after ask (90 ms) separates them. Also played as N0802_1.")}

# Alternatives tried, in order, after the two speed changes have failed. Keyed by take id.
# Each is (text sent to the model, speed offset, reason). Filled in from the failures of earlier runs.
RESAY = {}

# Minimum silence between cued pieces when a piece overruns the next cue.
MIN_PIECE_GAP = 0.45


def film_speed(script_speed):
    """Script 0.92 -> 0.88 and script 0.85 -> 0.80 (ruling 7), linear between, floor 0.76."""
    s = 0.88 - (0.92 - script_speed) * (0.08 / 0.07)
    return max(SPEED_FLOOR, round(s, 2))


def pieces_of(line):
    """[(n, text, script speed, cue time or None)] for a line: one sentence or cued piece each."""
    if "cues" in line:
        return [(i + 1, c["text"], c["speed"], c["at"]) for i, c in enumerate(line["cues"])]
    sents = re.split(r"(?<=[.?!])\s+", line["text"].strip())
    return [(i + 1, s, line["speed"], None) for i, s in enumerate(sents)]


# ---------------------------------------------------------------- the instrument

class Booth:
    def __init__(self):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(os.path.join(ROOT, "out", "tts", "kokoro-v1.0.onnx"),
                        os.path.join(ROOT, "out", "tts", "voices-v1.0.bin"))
        tot = sum(CAST.values())
        style = sum(self.k.get_voice_style(n) * (w / tot) for n, w in CAST.items()).astype(np.float32)
        self.style = style[ROW:ROW + 1].copy()  # one row: every length of line is the same person
        os.makedirs(CACHE, exist_ok=True)

    def phonemes(self, text):
        ph = self.k.tokenizer.phonemize(text, LANG)
        for a, b in PHONEME_FIXES:
            ph = ph.replace(a, b)
        return ph

    def raw(self, text, speed):
        """The model's own output, 24 kHz, untrimmed. Cached on disk: synthesis is deterministic."""
        ph = self.phonemes(text)
        key = hashlib.sha1(f"{ph}|{speed:.3f}|{ROW}|{sorted(CAST.items())}".encode()).hexdigest()[:16]
        fp = os.path.join(CACHE, key + ".npy")
        if os.path.exists(fp):
            return np.load(fp), ph
        audio, sr = self.k.create(ph, voice=self.style, speed=speed, lang=LANG, is_phonemes=True, trim=False)
        assert sr == SR_MODEL
        audio = audio.astype(np.float32)
        np.save(fp, audio)
        return audio, ph


# ---------------------------------------------------------------- the engineer

VOICED_END = set("aeiouyɑɐɒæɔəɛɜɪʊʌːmnŋlɹ")   # last sounds after which the model only breathes out
SHORT_VOWELS = "ɪəʌaɛɒʊɐ"
OBSTRUENTS = "pbtdkɡgszfvθðʃʒ"
# Longest release kept after a final consonant, in 10 ms frames. A person's final stop is a burst of
# 30 to 80 ms; a final "s" lasts 150 to 200 ms. The model's final "v" is a voiced decay and then the
# breath: 30 ms of it is kept ("five" was heard as "fives" by both recognisers with 80 ms).
RELEASE_FRAMES = {"p": 8, "t": 8, "k": 8, "b": 6, "d": 6, "ɡ": 6, "g": 6, "v": 3, "ð": 3, "z": 14, "ʒ": 18,
                  "s": 18, "ʃ": 18, "f": 16, "θ": 16}


def sounds(ph):
    return [c for c in ph if c.isalpha() or c in "ːɑɐɒæɔəɛɜɪʊʌŋɹʃʒθðɡ"]


def last_sound(ph):
    s = sounds(ph)
    return s[-1] if s else ""


def band_env(x, sr):
    """10 ms frames: level below 1.2 kHz, level above 2.5 kHz, total, in dB relative to the take's peak frame."""
    f, t, S = signal.stft(x, sr, nperseg=int(sr * 0.020), noverlap=int(sr * 0.010), boundary=None, padded=False)
    P = np.abs(S) ** 2
    ref = P.sum(0).max() + 1e-20
    db = lambda p: 10 * np.log10(p / ref + 1e-12)
    return db(P[f < 1200].sum(0)), db(P[f >= 2500].sum(0)), db(P.sum(0)), t


def runs_of(mask, join=1):
    """[(first, last)] of the True runs in mask, runs separated by `join` frames or fewer merged."""
    idx = np.where(mask)[0]
    out = []
    for i in idx:
        if out and i - out[-1][1] <= join + 1:
            out[-1][1] = i
        else:
            out.append([i, i])
    return [tuple(r) for r in out]


def tail_noise(x, sr):
    """Where voicing ends, and how loud and how long the noise after it is.

    Returns (time of the last voiced frame in s, noise peak in dB under the take's peak frame, noise length in ms).
    Voiced means: the band below 1.2 kHz is within 30 dB of the peak and is not under the band above 2.5 kHz.
    """
    lo, hi, tot, t = band_env(x, sr)
    voiced = np.where((lo > -30) & (lo >= hi))[0]
    if not len(voiced):
        return None, -120.0, 0.0
    v = voiced[-1]
    after = tot[v + 1:]
    sounding = np.where(after > -45)[0]
    if not len(sounding):
        return float(t[v]), -120.0, 0.0
    return float(t[v]), float(after.max()), float((sounding[-1] + 1) * 10.0)


def fade_out_at(x, sr, at_s, ms=30):
    a, n = int(at_s * sr), int(sr * ms / 1000)
    y = x.copy()
    seg = y[a:a + n]
    seg *= (0.5 * (1 + np.cos(np.linspace(0, np.pi, n))))[:len(seg)].astype(np.float32)
    y[a + n:] = 0
    return y


def finish_tail(x, sr, ph, alt=False):
    """Remove what the model adds after the last sound of a line. Returns (take, what was done).

    Two faults, both measured on this cast with the pinned row:
    1. After a final vowel, nasal, l or r the model breathes out 100 to 200 ms of noise near 5 kHz, 10 to
       15 dB under the line's peak (the casting director's hiss; a recogniser hears a plural). From the
       last voiced frame the take is crossfaded over 25 ms into a copy low-passed at 1.2 kHz: the natural
       decay of the voice stays and the breath goes.
    2. After a final consonant (stop or fricative) the model adds a voiced "uh" of 80 to 170 ms, about
       10 dB under the peak, and sometimes a hiss after that: "act-uh", "price-uh", "thousand-uh"
       (recognised as actor, prices, 10,000 D). The take is ended on the release of the consonant itself:
       the last run of frames in which the band above 2.5 kHz leads, held to the length a person's
       release has, then a 30 ms fade. When that last run is itself the hiss after an added "uh" (a short
       voiced run between two noise runs, in a word that does not end consonant, short vowel, consonant),
       the take ends on the run before it. `alt` forces that earlier run; the checker asks for it when
       the recogniser still hears an extra syllable.
    """
    last = last_sound(ph)
    lo, hi, tot, t = band_env(x, sr)
    snd = np.where(tot > -50)[0]
    if not len(snd):
        return x, "none"
    e = snd[-1]
    if last in VOICED_END:
        if alt:
            return x, "none"
        tv, pk, ms = tail_noise(x, sr)
        if tv is None or ms < 40 or pk < -32:
            return x, "none"
        sos = signal.butter(6, 1200, "low", fs=sr, output="sos")
        low = signal.sosfiltfilt(sos, x).astype(np.float32)
        a, n = int((tv + 0.005) * sr), int(0.025 * sr)
        w = np.ones(len(x), np.float32)
        seg = w[a:a + n]
        seg[:] = 0.5 * (1 + np.cos(np.linspace(0, np.pi, n)))[:len(seg)]
        w[a + n:] = 0
        return (x * w + low * (1 - w)).astype(np.float32), "breath low-passed"
    if last not in RELEASE_FRAMES:
        return x, "none"
    first = max(0, e - 45)
    noisy = (hi >= lo - 3) & (hi > -32)
    noisy[:first] = False
    noisy[e + 1:] = False
    H = runs_of(noisy)
    if not H:
        return x, "no release found"
    pick = len(H) - 1
    s2 = sounds(ph)
    cvc = len(s2) >= 3 and s2[-2] in SHORT_VOWELS and s2[-3] in OBSTRUENTS  # "this", "it", "that": two real noise runs
    if len(H) >= 2:
        between = slice(H[-2][1] + 1, H[-1][0])
        gap = H[-1][0] - H[-2][1] - 1
        voiced_between = gap >= 3 and gap <= 20 and (lo[between] > -22).mean() > 0.5
        if alt or (voiced_between and not cvc):
            pick = len(H) - 2
    a, b = H[pick]
    pk = a + int(np.argmax(hi[a:b + 1]))
    end = min(b, a + RELEASE_FRAMES[last] - 1)
    if last in "pbtdkɡg":  # a stop is over when its burst has fallen 12 dB
        fallen = np.where(hi[pk:end + 1] < hi[pk] - 12)[0]
        if len(fallen):
            end = pk + fallen[0]
    after = tot[end + 1:e + 1]
    if not len(after) or after.max() < -40:
        return x, "none"
    return fade_out_at(x, sr, float(t[end]) + 0.005), f"ended on the release of '{last}'" + (" (earlier run)" if pick < len(H) - 1 else "")


def cut(x, sr, floor_db=-50.0, pre_ms=20, post_ms=50):
    """Trim the model's lead and tail silence. Returns (take, head silence ms, tail silence ms)."""
    x = x[:len(x) - int(sr * 0.12)]  # the model ends every buffer with a bump at -50 dB: not part of the take
    fr = int(sr * 0.005)
    n = len(x) // fr
    rms = np.sqrt((x[:n * fr].reshape(n, fr) ** 2).mean(1))
    on = np.where(20 * np.log10(rms / rms.max() + 1e-12) > floor_db)[0]
    a = max(0, on[0] * fr - int(sr * pre_ms / 1000))
    b = min(len(x), (on[-1] + 1) * fr + int(sr * post_ms / 1000))
    return x[a:b].copy(), on[0] * 5.0, (n - on[-1] - 1) * 5.0


def fades(x, sr, head_ms=10, tail_ms=40):
    h, t = int(sr * head_ms / 1000), int(sr * tail_ms / 1000)
    x = x.copy()
    x[:h] *= (0.5 * (1 - np.cos(np.linspace(0, np.pi, h)))).astype(np.float32)
    x[-t:] *= (0.5 * (1 + np.cos(np.linspace(0, np.pi, t)))).astype(np.float32)
    return x


def engineer(raw, ph, alt=False):
    """Model output -> finished take at 48 kHz, with what was measured on the way."""
    _, head_ms, tail_ms = cut(raw, SR_MODEL)  # how much silence the model itself left: was it cut off?
    x, tamed = finish_tail(raw[:len(raw) - int(SR_MODEL * 0.12)], SR_MODEL, ph, alt)
    x = np.concatenate([x, np.zeros(int(SR_MODEL * 0.12), np.float32)])
    x, _, _ = cut(x, SR_MODEL)
    edge = int(SR_MODEL * 0.004)
    pk = np.abs(x).max()
    edge_db = 20 * np.log10(max(np.abs(x[:edge]).max(), np.abs(x[-edge:]).max()) / pk + 1e-12)
    y = soxr.resample(x, SR_MODEL, SR, quality="VHQ").astype(np.float32)
    y = fades(y, SR)
    return y, {"tail": tamed, "model_head_ms": float(head_ms), "model_tail_ms": float(tail_ms),
               "edge_db": round(float(edge_db), 1)}


# ---------------------------------------------------------------- the checker

def norm_words(text):
    """Words for comparison: numerals become number words, kerb is curb, cellar is seller, case and punctuation go."""
    t = re.sub(r"(?<=\d),(?=\d{3})", "", text)
    t = re.sub(r"\b(\d+)000\b", lambda m: measure.num_words(int(m.group(1))) + " thousand", t)
    w = measure.norm(t)
    same = {"kerb": "curb", "kerbs": "curbs", "cellar": "seller"}  # cellar and seller are one sound in this accent
    return [same.get(x, x) for x in w]


_HEARD = {}


def hear(asr, y):
    """What the recogniser returns for a take. Remembered on disk by the take's samples."""
    fp = os.path.join(CACHE, "heard.json")
    if not _HEARD and os.path.exists(fp):
        _HEARD.update(json.load(open(fp)))
    key = hashlib.sha1(y.tobytes()).hexdigest()[:16] + ("s" if "small" in str(getattr(asr, "name", "")) else "b")
    if key in _HEARD:
        return _HEARD[key]
    pad = np.zeros(int(0.4 * 16000), np.float32)
    x16 = np.concatenate([pad, soxr.resample(y, SR, 16000, quality="HQ").astype(np.float32), pad])
    segs, _ = asr.transcribe(x16, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False)
    _HEARD[key] = " ".join(s.text for s in segs).strip()
    return _HEARD[key]


def ears():
    from faster_whisper import WhisperModel
    out = []
    for name in ("base.en", "small.en"):
        m = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=3)
        m.name = name
        out.append(m)
    return tuple(out)


def check(ears, y, text, ph, eng, band):
    """All automatic checks on one take. Returns (measurements, list of failures).

    ears is (base.en, small.en). The first must return the script's words; when it does not, the
    second is asked, and the take passes on its word only if it returns them exactly (recorded)."""
    m = dict(eng)
    fails = []
    m["dur"] = round(len(y) / SR, 3)
    hyp = hear(ears[0], y)
    m["heard"] = hyp
    m["recogniser"] = "base.en"
    if norm_words(hyp) != norm_words(text):
        hyp2 = hear(ears[1], y)
        m["heard_small"] = hyp2
        m["recogniser"] = "small.en (base.en heard otherwise)"
        if norm_words(hyp2) != norm_words(text):
            fails.append(f"heard '{hyp}' (base.en), '{hyp2}' (small.en)")
    f0, _, _ = measure.f0_track(y.astype(np.float64), SR)
    v = f0[~np.isnan(f0)]
    m["f0_med_hz"] = round(float(np.median(v)), 1) if len(v) > 5 else None
    m["f0_last_hz"] = round(float(np.median(v[-20:])), 1) if len(v) > 25 else None
    if m["f0_med_hz"] is None or not band[0] <= m["f0_med_hz"] <= band[1]:
        fails.append(f"pitch {m['f0_med_hz']} Hz outside {band[0]:.0f} to {band[1]:.0f}")
    if eng["model_head_ms"] < 60 or eng["model_tail_ms"] < 120:
        fails.append(f"model left {eng['model_head_ms']:.0f} ms before and {eng['model_tail_ms']:.0f} ms after: cut off")
    if eng["edge_db"] > -40:
        fails.append(f"edge at {eng['edge_db']} dB: clipped start or end")
    syl = measure.syllables(text)
    m["syl"] = syl
    m["syl_per_s"] = round(syl / (m["dur"] - 0.07), 2)
    if not 1.8 <= m["syl_per_s"] <= 5.5:
        fails.append(f"{m['syl_per_s']} syllables a second")
    tv, pk, ms = tail_noise(y, SR)
    m["tail_noise_db"], m["tail_noise_ms"] = round(pk, 1), round(ms)
    if last_sound(ph) in VOICED_END and pk > -20 and ms >= 40:
        fails.append(f"breath after the last sound, {pk:.0f} dB for {ms:.0f} ms")
    m["peak_dbfs"] = round(20 * np.log10(np.abs(y).max()), 1)
    m["rms_dbfs"] = round(10 * np.log10((y ** 2).mean()), 1)
    return m, fails


# ---------------------------------------------------------------- recording

# The voice's band: median pitch of the cast on the audition reels was 152 Hz, steadiest line to line
# at 0.41 st. A take whose median is more than 2.5 st from 152 Hz is not the same person. (Short takes
# that are mostly a falling landing sit low honestly; the film-wide spread is reported against V1.)
BAND = (152.0 * 2 ** (-2.5 / 12), 152.0 * 2 ** (2.5 / 12))


def record_all():
    script = json.load(open(SCRIPT))
    booth = Booth()
    two = ears()
    os.makedirs(TAKES, exist_ok=True)
    takes, changes = [], []
    for line in script["lines"]:
        for n, text, sspeed, at in pieces_of(line):
            tid = f"{line['id']}_{n}"
            entry = {"id": tid, "line": line["id"], "n": n, "seq": line["seq"], "text": text,
                     "script_speed": sspeed, "cue_at": at}
            if (line["id"], n) in REUSE:
                src = "%s_%d" % REUSE[(line["id"], n)]
                entry.update({"reuse_of": src, "file": f"takes/{src}.wav"})
                takes.append(entry)
                continue
            speed = film_speed(sspeed)
            if n in SLOW_SENTENCES.get(line["id"], ()):
                speed = min(speed, SLOW_BY_DELIVERY)
            first, first_why = SAY.get(tid, (text, "as directed"))
            plan = [(first, 0.0, first_why), (first, -0.02, "speed minus 0.02"), (first, +0.02, "speed plus 0.02")]
            plan += RESAY.get(tid, [])
            attempts, best = [], None
            for say, dv, why in plan:
                sp = max(SPEED_FLOOR, round(speed + dv, 2))
                raw, ph = booth.raw(say, sp)
                for alt in (False, True):  # alt: end the take one noise run earlier (see finish_tail)
                    y, eng = engineer(raw, ph, alt)
                    if alt and eng["tail"] == attempts[-1]["tail"]:
                        continue
                    m, fails = check(two, y, text, ph, eng, BAND)
                    attempts.append({"say": say, "speed": sp, "why": why + (", ended a run earlier" if alt else ""),
                                     "tail": eng["tail"], "fails": fails, "heard": m["heard"]})
                    if best is None:
                        best = (say, ph, sp, y, m, fails, why)  # if nothing passes, the directed take stands, marked
                    if not fails:
                        break
                if not fails:
                    break
            if fails:
                say, ph, sp, y, m, fails, why = best
            why = attempts[-1]["why"] if not fails else why
            entry.update({"say": say, "phonemes": ph, "speed": sp, "file": f"takes/{tid}.wav",
                          "passed": not fails, "fails": fails, "attempts": attempts, **m})
            sf.write(os.path.join(TAKES, tid + ".wav"), y, SR, subtype="FLOAT")
            if len(attempts) > 1 or say != text:
                changes.append({"id": tid, "text": text, "sent": say, "speed": sp, "directed_speed": speed,
                                "reason": attempts[0]["fails"] if len(attempts) > 1 else [], "fix": why,
                                "passed": not fails})
            takes.append(entry)
            print(f"{tid} {'ok  ' if not fails else 'FAIL'} {sp:.2f} {m['dur']:5.2f}s {m['f0_med_hz']} Hz "
                  f"{m['syl_per_s']} syl/s [{m['tail']}] {m['recogniser'][:5]} | {m['heard']}"
                  + ("" if not fails else "  << " + "; ".join(fails)), flush=True)
    json.dump(_HEARD, open(os.path.join(CACHE, "heard.json"), "w"))
    by = {t["id"]: t for t in takes}
    for t in takes:  # a reused take carries the measurements of the take it plays
        if "reuse_of" in t:
            for k in ("dur", "speed", "say", "passed", "f0_med_hz", "syl", "syl_per_s", "heard"):
                t[k] = by[t["reuse_of"]][k]
    man = {"cast": CAST, "row": ROW, "lang": LANG, "sample_rate": SR, "pitch_band_hz": [round(b, 1) for b in BAND],
           "phoneme_fixes": PHONEME_FIXES, "recogniser": "faster-whisper base.en, then small.en on a miss",
           "changes": changes, "takes": takes}
    json.dump(man, open(os.path.join(TAKES, "manifest.json"), "w"), indent=1, ensure_ascii=False, default=float)
    return man


# ---------------------------------------------------------------- timing

def place(script, man):
    """Film time for every sentence.

    Sequence starts are fixed. A line keeps its script start when the line before it, with its pause,
    has finished; otherwise it starts when that pause is over, and so do the lines after it for as long
    as they are crowded (the constraint carries over a sequence boundary: a line never starts before
    its own sequence). Cued pieces keep their stated times, moved together with their line; a piece
    that the one before it overruns starts MIN_PIECE_GAP after that one ends. Every departure from the
    script's plan is written to misfits with a proposed fix.
    """
    by_line = {}
    for t in man["takes"]:
        by_line.setdefault(t["line"], []).append(t)
    lines = script["lines"]
    seqs = list(SEQ_START)
    out_s, out_l, misfits = [], [], []
    prev_end, prev_pause, prev_id = 0.0, 0.0, None
    for line in lines:
        ts = by_line[line["id"]]
        plan = line["earliest_start"]
        start = max(plan, prev_end + prev_pause, SEQ_START[line["seq"]])
        shift = start - plan
        t = start
        sents = []
        for j, tk in enumerate(ts):
            if tk["cue_at"] is not None:
                want = tk["cue_at"] + shift
                s = want if j == 0 else max(want, t + MIN_PIECE_GAP)
                if s - tk["cue_at"] > 0.02:
                    misfits.append({"id": tk["id"], "kind": "cue moved", "planned": tk["cue_at"], "start": round(s, 3),
                                    "late_by": round(s - tk["cue_at"], 3),
                                    "fix": "editor: move the picture event of this cue with it"})
            else:
                s = t if j == 0 else t + line["sentence_gap"]
            e = s + tk["dur"]
            sents.append({"id": tk["id"], "line": line["id"], "text": tk["text"], "file": tk["file"],
                          "start": round(s, 3), "end": round(e, 3), "speed": tk["speed"]})
            t = e
        end = t
        seq_end = SEQ_START[seqs[seqs.index(line["seq"]) + 1]]
        if shift > 0.02:
            misfits.append({"id": line["id"], "kind": "line moved", "planned": plan, "start": round(start, 3),
                            "late_by": round(shift, 3), "pushed_by": prev_id,
                            "fix": "editor: start the line and its picture events this much later"})
        if end > seq_end:
            misfits.append({"id": line["id"], "kind": "runs past its sequence", "sequence_end": seq_end,
                            "end": round(end, 3), "late_by": round(end - seq_end, 3),
                            "fix": "trim the pauses before it or record it faster"})
        out_l.append({"id": line["id"], "seq": line["seq"], "text": line["text"], "start": round(start, 3),
                      "end": round(end, 3), "duration": round(end - start, 3), "script_start": plan,
                      "script_est_duration": line["est_duration"], "pause_after": line["pause_after"]})
        out_s += sents
        prev_end, prev_pause, prev_id = end, line["pause_after"], line["id"]
    for a, b in zip(out_l[:-1], out_l[1:]):
        a["silence_after"] = round(b["start"] - a["end"], 3)
    out_l[-1]["silence_after"] = round(FILM_S - out_l[-1]["end"], 3)
    return out_s, out_l, misfits


def write_timing(man):
    script = json.load(open(SCRIPT))
    sents, lines, misfits = place(script, man)
    voiced = sum(s["end"] - s["start"] for s in sents)
    words = sum(len(re.findall(r"[A-Za-z'-]+", s["text"])) for s in sents)
    gaps, edges = [], [(0.0, 0.0)] + [(l["start"], l["end"]) for l in lines] + [(FILM_S, FILM_S)]
    for (a0, a1), (b0, b1) in zip(edges[:-1], edges[1:]):
        if b0 - a1 >= 8.0:
            gaps.append({"from": round(a1, 2), "to": round(b0, 2), "seconds": round(b0 - a1, 2)})
    doc = {"film_seconds": FILM_S, "sample_rate": SR,
           "summary": {"words": words, "sentences": len(sents), "lines": len(lines),
                       "voiced_seconds": round(voiced, 2), "percent_of_film": round(100 * voiced / FILM_S, 1),
                       "words_per_minute_while_speaking": round(words / voiced * 60, 1),
                       "words_per_minute_over_lines": round(words / sum(l["duration"] for l in lines) * 60, 1),
                       "seconds_in_voice_free_blocks_of_8s_or_more": round(sum(g["seconds"] for g in gaps), 1)},
           "voice_free_blocks": gaps, "misfits": misfits, "lines": lines, "sentences": sents}
    json.dump(doc, open(TIMING, "w"), indent=1, ensure_ascii=False)
    return doc


if __name__ == "__main__":
    if "--timing" in sys.argv:
        man = json.load(open(os.path.join(TAKES, "manifest.json")))
    else:
        man = record_all()
        bad = [t["id"] for t in man["takes"] if not t.get("passed", True)]
        print(f"\n{len(man['takes'])} takes, {len(man['changes'])} changed, failing: {bad or 'none'}")
    doc = write_timing(man)
    print(json.dumps(doc["summary"], indent=1))
    for m in doc["misfits"]:
        print(m)
