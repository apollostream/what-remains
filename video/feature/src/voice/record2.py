"""Record the narration with the recast narrator, in conversational delivery (DIRECTOR.md ruling 22, and the
owner's note after listening: "talking naturally to a person", not "reciting the script to a stage play").

Run from video/feature/:
    out/venv/bin/python src/voice/record2.py                       takes, quality control, manifest, timing
    out/venv/bin/python src/voice/record2.py --timing              timing only, from the existing manifest
    out/venv/bin/python src/voice/record2.py --speedtest 0.98,1.0  every call at each speed: rate and word errors

Reads   script/narration.json, src/voice/timing.json (read only: the clock the picture is built against)
Writes  out/vo2/takes/<line id>_c<n>.wav   48 kHz mono float, one call each
        out/vo2/takes/manifest.json        every take: what was sent to the model, speed, checks, retries, word times
        src/voice/timing2.json             lines, takes (calls), sentences and words in film time
        src/voice/timing2.changes.md       where every sentence of the first recording now falls

The cast: 0.55 am_michael + 0.30 am_liam + 0.15 af_heart, en-us, style row = the call's own, never below 60.
A line is ONE call: the model carries the flow from sentence to sentence and sets its own short gaps. A line is
split into several calls only where a piece is cued to picture (N0207, N0904, N1101, N1201) or where the script
holds a pause (narration.json "breaks"). The previous recording (one call a sentence, built gaps of 0.4 to 0.8 s,
speed 0.94, the other cast) is kept in out/vo2/prev/.
Nothing in out/vo/, record.py, mix.py or timing.json is touched.

Acceptance of a take is as in record.py: a recogniser returns the script's words (base.en, then small.en),
median pitch inside the voice's band, nothing clipped, a sane syllable rate, and the model's line-end
additions removed (finish_tail). A failing take is recorded again at speed minus 0.02, plus 0.02, plus 0.04, then
RESAY, then one sentence to a call.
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

OUT = os.path.join(ROOT, "out", "vo2")
TAKES = os.path.join(OUT, "takes")
CACHE = os.path.join(OUT, "cache")
SCRIPT = os.path.join(ROOT, "script", "narration.json")
TIMING = os.path.join(HERE, "timing2.json")
OLD_TIMING = os.path.join(HERE, "timing.json")   # the picture is built against this; read only
CHANGES = os.path.join(HERE, "timing2.changes.md")

CAST = {"am_michael": 0.55, "am_liam": 0.30, "af_heart": 0.15}   # the owner's choice after listening (was the understudy)
PREVIOUS_CAST = {"am_michael": 0.65, "am_liam": 0.35}          # the recast's first choice, kept in out/vo2/prev/
ROW = ("floor", 60)             # a sentence's own row, never below 60: see row_for()
LANG = "en-us"
# The script's 0.92. Chosen from speed_test() (out/vo2/speed_test.json): whole-line calls run 189 words a minute
# at 0.94, 191 at 0.96, 195 at 0.98, 198 at 1.0 (gaps inside calls included); with the gaps between sentences
# taken out, 0.96 is 202, the top of the 180 to 200 asked for. At 1.0 a call dropped a word ("didn't").
BASE_SPEED = 0.96
SR_MODEL, SR = 24000, 48000
SPEED_FLOOR = 0.84
FILM_S = 605.0

# Sequence starts are fixed on the bar grid (shooting script, sequence map).
SEQ_START = {"S01": 0.0, "S02": 22.5, "S03": 90.0, "S04": 115.0, "S05": 160.0, "S06": 202.5, "S07": 230.0,
             "S08": 305.0, "S09": 357.5, "S10": 442.5, "S11": 502.5, "S12": 557.5, "END": 605.0}

# Pronunciation, as phonemes. The phonemiser gives "ask", "answer" and "afternoon" the short northern
# vowel and "rather" and "half" the long southern one. One narrator has one accent: the long vowel.
# "It is" at the head of a sentence comes out with a flapped t ("id is"); both recognisers heard "Ear is" or
# "Air is" in four sentences. The script does not contract, so the t is said: one narrator, one habit.
# "in a hundred" was heard as "and a hundred" (N0403, N0706; the first casting met it under noise): the in
# is given its stress wherever the phrase occurs.
PHONEME_FIXES = [("ɪɾ ɪz", "ɪt ɪz"), (" ɪn ɐ hˈʌndɹɪd", " ˈɪn ɐ hˈʌndɹɪd")]

# Takes reused by construction: (line, call) -> (line, call) of the take that is played.
REUSE = {("N0904", 5): ("N0904", 3), ("N0904", 7): ("N0904", 3)}

# Text sent to the model in place of the script's, with the reason. The script's words are unchanged.
SAY = {}

# A speed offset directed for the first attempt of one take, with the reason.
NUDGE = {"N0904_c2": (-0.02, "at the film's speed base.en heard 'Unknown fault' (small.en heard the words); "
                             "0.02 slower both recognisers return 'A known fault'")}

# Alternatives tried, in order, after the speed changes have failed. Keyed by take id.
# Each is (text sent to the model, speed offset, reason). A fourth element forces a style row for that attempt.
# Text starting "ph:" is phonemes, sent as written.
RESAY = {
    "N1101_c1": [("A detective in a story once said,", 0.0, "the colon swallowed 'said': a comma"),
                 ("A detective in a story once said.", 0.0, "the colon swallowed 'said': a full stop")],
}

# Minimum silence between cued pieces when a piece overruns the next cue.
MIN_PIECE_GAP = 0.45


def film_speed(script_speed, base=None):
    """The script's 0.92 is BASE_SPEED; a lower script speed is slower in proportion (0.88 -> 0.96 of base)."""
    base = BASE_SPEED if base is None else base
    return max(SPEED_FLOOR, round(base * script_speed / 0.92, 2))


def row_for(ntok, policy):
    """Which row of the 510-row style table a sentence of ntok phoneme tokens is spoken with.

    ("nat",)       the library's own choice: row = tokens - 1 (short lines quick and high, long lines settled)
    ("pin", r)     one row for everything (the first casting: steady, and flat)
    ("floor", r)   the sentence's own row, but never below r: short lines borrow a longer line's delivery
    ("band", a, b) the sentence's own row held inside a..b
    """
    nat = ntok - 1
    kind = policy[0]
    r = {"nat": nat, "pin": policy[1] if len(policy) > 1 else nat, "floor": max(nat, policy[1] if len(policy) > 1 else 0),
         "band": min(max(nat, policy[1]), policy[2]) if kind == "band" else nat}[kind]
    return int(min(max(r, 0), 509))


# ---------------------------------------------------------------- the instrument

class Booth:
    _k = None

    def __init__(self, cast=None, policy=None, lang=LANG, cache=CACHE):
        if Booth._k is None:
            import onnxruntime as rt
            from kokoro_onnx import Kokoro
            so = rt.SessionOptions()
            so.intra_op_num_threads, so.inter_op_num_threads = 2, 1   # the machine is shared
            sess = rt.InferenceSession(os.path.join(ROOT, "out", "tts", "kokoro-v1.0.onnx"), so,
                                       providers=["CPUExecutionProvider"])
            Booth._k = Kokoro.from_session(sess, os.path.join(ROOT, "out", "tts", "voices-v1.0.bin"))
        self.k = Booth._k
        self.cast = dict(cast or CAST)
        self.policy = tuple(policy or ROW)
        self.lang = lang
        self.cache = cache
        tot = sum(self.cast.values())
        self.table = sum(self.k.get_voice_style(n) * (w / tot) for n, w in self.cast.items()).astype(np.float32)
        os.makedirs(cache, exist_ok=True)

    def phonemes(self, text):
        ph = self.k.tokenizer.phonemize(text, self.lang)
        for a, b in PHONEME_FIXES:
            ph = ph.replace(a, b)
        return ph

    def raw(self, text, speed, row=None):
        """The model's own output, 24 kHz, untrimmed. Cached on disk: synthesis is deterministic.
        row: a row number to force for this take; otherwise the booth's policy decides from the length."""
        ph = text[3:] if text.startswith("ph:") else self.phonemes(text)   # "ph:..." is phoneme input as written
        if row is None:
            row = row_for(len(self.k.tokenizer.tokenize(ph)), self.policy)
        self.last_row = row
        key = hashlib.sha1(f"{ph}|{speed:.3f}|{row}|{self.lang}|{sorted(self.cast.items())}".encode()).hexdigest()[:16]
        fp = os.path.join(self.cache, key + ".npy")
        if os.path.exists(fp):
            return np.load(fp), ph
        audio, sr = self.k.create(ph, voice=self.table[row:row + 1], speed=speed, lang=self.lang, is_phonemes=True, trim=False)
        assert sr == SR_MODEL
        audio = audio.astype(np.float32)
        np.save(fp, audio)
        return audio, ph


# ---------------------------------------------------------------- the engineer

VOICED_END = set("aeiouyɑɐɒæɔəɛɜɪʊʌːmnŋlɹɚɝᵻ")   # last sounds after which the model only breathes out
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
    # A voiced stop has no bright burst, so the last bright run can be an s earlier in the word ("said": the
    # take was ended on its s, and both recognisers heard "once..."). If a full vowel follows the run chosen
    # (100 ms or more within 15 dB of the peak), it is not the release: leave the take as the model made it.
    if last in "bdɡg" and not alt and (lo[end + 1:e + 1] > -15).sum() >= 10:
        return x, "none (a vowel follows the last bright run)"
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
        m = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=2)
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
    if not 1.8 <= m["syl_per_s"] <= 6.2:
        fails.append(f"{m['syl_per_s']} syllables a second")
    tv, pk, ms = tail_noise(y, SR)
    m["tail_noise_db"], m["tail_noise_ms"] = round(pk, 1), round(ms)
    if last_sound(ph) in VOICED_END and pk > -20 and ms >= 40:
        fails.append(f"breath after the last sound, {pk:.0f} dB for {ms:.0f} ms")
    m["peak_dbfs"] = round(20 * np.log10(np.abs(y).max()), 1)
    m["rms_dbfs"] = round(10 * np.log10((y ** 2).mean()), 1)
    return m, fails


# ---------------------------------------------------------------- recording

# The voice's band: the understudy's median pitch on the audition reels was 126 Hz. A call that holds several
# sentences moves more than one sentence does; a take whose median is more than 3.5 st away is not the same person.
BAND = (126.0 * 2 ** (-3.5 / 12), 126.0 * 2 ** (3.5 / 12))
NATURAL_GAP = 0.30   # silence between sentences when a line has to be said one sentence to a call (the fallback)


def split_sentences(text):
    return [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]


def calls_of(line):
    """[(n, text, script speed, cue time or None, held silence before it)] for a line: one call each.

    A line is one call, so the voice carries its own flow from sentence to sentence. It is split only where a
    piece is cued to picture (cues) or where the script holds a pause (breaks: a silence after sentence k)."""
    if "cues" in line:
        return [(i + 1, c["text"], c["speed"], c["at"], 0.0) for i, c in enumerate(line["cues"])]
    sents = split_sentences(line["text"])
    br = {b["after_sentence"]: b["seconds"] for b in line.get("breaks", [])}
    out, cur, hold = [], [], 0.0
    for i, s in enumerate(sents, 1):
        cur.append(s)
        if i in br or i == len(sents):
            out.append((len(out) + 1, " ".join(cur), line["speed"], None, hold))
            cur, hold = [], br.get(i, 0.0)
    return out


def one_by_one(booth, text, sp):
    """The fallback: each sentence its own call, joined with NATURAL_GAP of silence. Returns (take, phonemes, engineering)."""
    parts, phs, engs = [], [], []
    for s in split_sentences(text):
        raw, ph = booth.raw(s, sp)
        y, eng = engineer(raw, ph)
        parts += [y, np.zeros(int(NATURAL_GAP * SR), np.float32)]
        phs.append(ph)
        engs.append(eng)
    eng = {"tail": "; ".join(e["tail"] for e in engs), "model_head_ms": min(e["model_head_ms"] for e in engs),
           "model_tail_ms": min(e["model_tail_ms"] for e in engs), "edge_db": max(e["edge_db"] for e in engs)}
    return np.concatenate(parts[:-1]), " ".join(phs), eng


def record_take(booth, two, tid, text, speed):
    """Record one call until it passes. Returns (take, entry fields, attempts)."""
    first, first_why = SAY.get(tid, (text, "as directed"))
    plan = [(first, 0.0, first_why), (first, -0.02, "speed minus 0.02"), (first, +0.02, "speed plus 0.02"),
            (first, +0.04, "speed plus 0.04")]
    if tid in NUDGE:
        plan.insert(0, (first, NUDGE[tid][0], NUDGE[tid][1]))
    plan += RESAY.get(tid, [])
    if len(split_sentences(text)) > 1:
        plan.append(("1x1:" + text, 0.0, "one sentence to a call, joined"))
    attempts, best, fails = [], None, ["not tried"]
    for say, dv, why, *force in plan:
        sp = max(SPEED_FLOOR, round(speed + dv, 2))
        if say.startswith("1x1:"):
            y0, ph, eng0 = one_by_one(booth, say[4:], sp)
            cands = [(y0, eng0, False)]
            row = None
        else:
            raw, ph = booth.raw(say, sp, force[0] if force else None)
            row = booth.last_row
            cands = [(*engineer(raw, ph, False), False), (*engineer(raw, ph, True), True)]
        for y, eng, alt in cands:
            if alt and eng["tail"] == attempts[-1]["tail"]:
                continue
            m, fails = check(two, y, text, ph, eng, BAND)
            attempts.append({"say": say, "speed": sp, "row": row, "why": why + (", ended a run earlier" if alt else ""),
                             "tail": eng["tail"], "fails": fails, "heard": m["heard"]})
            if best is None:
                best = (say, ph, sp, y, m, fails, why)
            if not fails:
                break
        if not fails:
            break
    if fails:
        say, ph, sp, y, m, fails, why = best
    why = attempts[-1]["why"] if not fails else why
    return y, {"say": say, "phonemes": ph, "speed": sp, "passed": not fails, "fails": fails, "attempts": attempts, **m}, why


# ---- where the words fall inside a take

_WORDS = {}


def word_times(asr, y, text):
    """[(script word, onset s, end s)] inside a take, from the recogniser's word timestamps (good to about 0.1 s).

    The recogniser's words are matched to the script's by their normalised spelling; when its words differ from
    the script's the times are spread in proportion to syllables, and the result is marked approximate."""
    fp = os.path.join(CACHE, "words.json")
    if not _WORDS and os.path.exists(fp):
        _WORDS.update(json.load(open(fp)))
    key = hashlib.sha1(y.tobytes()).hexdigest()[:16]
    if key not in _WORDS:
        pad = 0.4
        z = np.zeros(int(pad * 16000), np.float32)
        x16 = np.concatenate([z, soxr.resample(y, SR, 16000, quality="HQ").astype(np.float32), z])
        segs, _ = asr.transcribe(x16, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False,
                                 word_timestamps=True)
        _WORDS[key] = [[w.word.strip(), round(w.start - pad, 3), round(w.end - pad, 3)] for s in segs for w in s.words]
    heard = _WORDS[key]
    script = re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*", text)
    want = [norm_words(w) for w in script]            # each script word as one or more normalised words
    flat = []                                         # the recogniser's normalised words, each with its time
    for w, a, b in heard:
        ns = norm_words(w)
        for k, nw in enumerate(ns):
            flat.append((nw, a + (b - a) * k / len(ns), a + (b - a) * (k + 1) / len(ns)))
    dur = len(y) / SR
    if [f[0] for f in flat] == [n for ns in want for n in ns]:
        out, i = [], 0
        for w, ns in zip(script, want):
            out.append([w, round(max(0.0, flat[i][1]), 3), round(min(dur, flat[i + len(ns) - 1][2]), 3)])
            i += len(ns)
        return out, True
    syl = np.array([max(1, measure.syllables(w)) for w in script], float)
    edges = np.concatenate([[0], np.cumsum(syl)]) / syl.sum() * dur
    return [[w, round(float(a), 3), round(float(b), 3)] for w, a, b in zip(script, edges[:-1], edges[1:])], False


def quiet_runs(y, floor_db=-38.0, min_ms=60):
    """[(from s, to s)] where the take is under floor_db (relative to its loudest 10 ms frame) for min_ms or more."""
    fr = int(SR * 0.010)
    n = len(y) // fr
    db = 10 * np.log10((y[:n * fr].reshape(n, fr) ** 2).mean(1) + 1e-12)
    q = db < db.max() + floor_db
    return [(a * 0.010, (b + 1) * 0.010) for a, b in runs_of(q, join=0) if (b - a + 1) * 10 >= min_ms]


def sentence_spans(y, text, words):
    """[(sentence text, start s, end s)] inside a take: the recogniser's word times, moved to the nearest pause."""
    sents = split_sentences(text)
    dur = len(y) / SR
    if len(sents) == 1:
        return [(sents[0], 0.0, dur)]
    q = quiet_runs(y)
    cuts, i = [], 0
    for s in sents[:-1]:
        i += len(re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*", s))
        a, b = words[i - 1][2], words[i][1]            # end of the sentence's last word, start of the next
        mid = (a + b) / 2
        near = [(qa, qb) for qa, qb in q if qb > mid - 0.35 and qa < mid + 0.35]
        if near:
            qa, qb = max(near, key=lambda r: r[1] - r[0])
            cuts.append((qa, qb))
        else:
            cuts.append((mid, mid))                    # the voice ran on without a pause
    starts = [0.0] + [c[1] for c in cuts]
    ends = [c[0] for c in cuts] + [dur]
    return [(s, round(a, 3), round(b, 3)) for s, a, b in zip(sents, starts, ends)]


def record_all():
    script = json.load(open(SCRIPT))
    booth = Booth()
    two = ears()
    os.makedirs(TAKES, exist_ok=True)
    takes, changes = [], []
    for line in script["lines"]:
        for n, text, sspeed, at, hold in calls_of(line):
            tid = f"{line['id']}_c{n}"
            entry = {"id": tid, "line": line["id"], "n": n, "seq": line["seq"], "text": text,
                     "script_speed": sspeed, "cue_at": at, "hold_before": hold}
            if (line["id"], n) in REUSE:
                src = "%s_c%d" % REUSE[(line["id"], n)]
                entry.update({"reuse_of": src, "file": f"takes/{src}.wav"})
                takes.append(entry)
                continue
            speed = film_speed(sspeed)
            y, fields, why = record_take(booth, two, tid, text, speed)
            words, exact = word_times(two[1], y, text)
            spans = sentence_spans(y, text, words)
            entry.update({"file": f"takes/{tid}.wav", **fields, "words": words, "word_times_exact": exact,
                          "sentences": [{"text": s, "start": a, "end": b} for s, a, b in spans]})
            sf.write(os.path.join(TAKES, tid + ".wav"), y, SR, subtype="FLOAT")
            if len(fields["attempts"]) > 1 or fields["say"] != text or tid in NUDGE:
                changes.append({"id": tid, "text": text, "sent": fields["say"], "speed": fields["speed"], "directed_speed": speed,
                                "reason": fields["attempts"][0]["fails"] if len(fields["attempts"]) > 1 else [], "fix": why,
                                "passed": fields["passed"]})
            takes.append(entry)
            print(f"{tid} {'ok  ' if fields['passed'] else 'FAIL'} {fields['speed']:.2f} {fields['dur']:5.2f}s {fields['f0_med_hz']} Hz "
                  f"{fields['syl_per_s']} syl/s [{fields['tail']}] {fields['recogniser'][:5]} | {fields['heard']}"
                  + ("" if fields["passed"] else "  << " + "; ".join(fields["fails"])), flush=True)
    json.dump(_HEARD, open(os.path.join(CACHE, "heard.json"), "w"))
    json.dump(_WORDS, open(os.path.join(CACHE, "words.json"), "w"))
    by = {t["id"]: t for t in takes}
    for t in takes:  # a reused take carries the measurements of the take it plays
        if "reuse_of" in t:
            for k in ("dur", "speed", "say", "passed", "f0_med_hz", "syl", "syl_per_s", "heard", "words", "word_times_exact", "sentences"):
                t[k] = by[t["reuse_of"]][k]
    man = {"cast": CAST, "row": ROW, "lang": LANG, "base_speed": BASE_SPEED, "sample_rate": SR,
           "pitch_band_hz": [round(b, 1) for b in BAND],
           "phoneme_fixes": PHONEME_FIXES, "recogniser": "faster-whisper base.en, then small.en on a miss; word times from small.en",
           "changes": changes, "takes": takes}
    json.dump(man, open(os.path.join(TAKES, "manifest.json"), "w"), indent=1, ensure_ascii=False, default=float)
    return man


# ---------------------------------------------------------------- timing

def place(script, man):
    """Film time for every call, sentence and word, on the clock the picture is already built against.

    Every line starts exactly where it starts in timing.json (the first recording). Every separately cued piece
    (N0207, N0904, N1101, N1201) starts exactly where it starts there too. A call after a held pause (breaks)
    starts that long after the call before it ends. Inside a call the voice sets its own gaps. A piece or line
    that would run into the next start is written to misfits."""
    old = json.load(open(OLD_TIMING))
    old_line = {l["id"]: l for l in old["lines"]}
    old_sent = {s["id"]: s for s in old["sentences"]}
    by_line = {}
    for t in man["takes"]:
        by_line.setdefault(t["line"], []).append(t)
    lines = script["lines"]
    out_t, out_s, out_l, out_w, misfits = [], [], [], [], []
    for li, line in enumerate(lines):
        ts = by_line[line["id"]]
        ol = old_line[line["id"]]
        start = ol["start"]
        t = start
        k = 0
        for j, tk in enumerate(ts):
            if j == 0:
                s = start
            elif tk["cue_at"] is not None:
                s = old_sent[f"{line['id']}_{tk['n']}"]["start"]
                if s < t + 0.25:
                    misfits.append({"id": tk["id"], "kind": "piece crowded", "start": s, "previous_ends": round(t, 3),
                                    "fix": "record the piece before it faster"})
            else:
                s = t + tk["hold_before"]
            e = s + tk["dur"]
            out_t.append({"id": tk["id"], "line": line["id"], "text": tk["text"], "file": tk["file"], "start": round(s, 3),
                          "end": round(e, 3), "speed": tk["speed"], "cued": tk["cue_at"] is not None})
            for sn in tk["sentences"]:
                k += 1
                out_s.append({"id": f"{line['id']}_{k}", "line": line["id"], "take": tk["id"], "text": sn["text"],
                              "start": round(s + sn["start"], 3), "end": round(s + sn["end"], 3)})
            out_w += [{"line": line["id"], "take": tk["id"], "word": w, "start": round(s + a, 3), "end": round(s + b, 3),
                       "exact": tk["word_times_exact"]} for w, a, b in tk["words"]]
            t = e
        end = t
        nxt = old_line[lines[li + 1]["id"]]["start"] if li + 1 < len(lines) else FILM_S
        if end > nxt - 0.4:
            misfits.append({"id": line["id"], "kind": "runs into the next line", "end": round(end, 3), "next_start": nxt,
                            "fix": "record it faster or shorten it"})
        out_l.append({"id": line["id"], "seq": line["seq"], "text": line["text"], "start": round(start, 3),
                      "end": round(end, 3), "duration": round(end - start, 3), "script_start": line["earliest_start"],
                      "script_est_duration": line["est_duration"], "pause_after": line["pause_after"],
                      "was_end": ol["end"], "was_text": ol["text"]})
    for a, b in zip(out_l[:-1], out_l[1:]):
        a["silence_after"] = round(b["start"] - a["end"], 3)
    out_l[-1]["silence_after"] = round(FILM_S - out_l[-1]["end"], 3)
    return out_t, out_s, out_l, out_w, misfits


CONTRACTIONS = {"it's": "it is", "you've": "you have", "you're": "you are", "there's": "there is", "that's": "that is",
                "can't": "cannot", "isn't": "is not", "don't": "do not", "didn't": "did not", "doesn't": "does not",
                "wasn't": "was not", "what's": "what is", "you'll": "you will"}


def _flat(words_with_times):
    """[(normalised word, onset, index of the source word)], contractions opened so old and new wording can be compared."""
    out = []
    for i, (w, a) in enumerate(words_with_times):
        for x in norm_words(CONTRACTIONS.get(w.lower().strip(".,?:"), w)):
            out.append((x, a, i))
    return out


def old_to_new(doc):
    """For every sentence of the first recording: where the same words now begin.

    The old and new wording of a line are compared word by word (contractions opened). The first word of an old
    sentence that survives in the new wording is the anchor: the table gives when that word was said in the first
    recording (src/edit/voice.words.json, a recogniser's word times) and when it is said now (timing2.json words).
    Where the anchor is the first word of a call, the time is the call's start, which is exact."""
    import difflib
    old = json.load(open(OLD_TIMING))
    ow_path = os.path.join(ROOT, "src", "edit", "voice.words.json")
    old_words = json.load(open(ow_path))["sentences"] if os.path.exists(ow_path) else {}
    take_start = {t["id"]: t["start"] for t in doc["takes"]}
    words = {}
    for w in doc["words"]:
        words.setdefault(w["line"], []).append(w)
    out = []
    for lid in [l["id"] for l in doc["lines"]]:
        osents = [s for s in old["sentences"] if s["line"] == lid]
        ow, starts = [], []
        for s in osents:
            starts.append(len(ow))
            rec = old_words.get(s["id"], {}).get("words", [])
            script = re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*", s["text"])
            if [x for x, _, _ in _flat([(w, a) for w, a, _ in rec])] == [x for x, _, _ in _flat([(w, 0) for w in script])]:
                ow += [(x, max(a, s["start"]) if k else s["start"]) for k, (x, a, _) in enumerate(_flat([(w, a) for w, a, _ in rec]))]
            else:   # the recogniser's words for the old take differ from the script's: spread in proportion
                fl = _flat([(w, 0) for w in script])
                ow += [(x, s["start"] + (s["end"] - s["start"]) * k / len(fl)) for k, (x, _, _) in enumerate(fl)]
        nw_raw = words[lid]
        nw = _flat([(w["word"], w["start"]) for w in nw_raw])
        blocks = difflib.SequenceMatcher(None, [x for x, _ in ow], [x for x, _, _ in nw], autojunk=False).get_matching_blocks()
        ends = starts[1:] + [len(ow)]
        for s, st, en in zip(osents, starts, ends):
            hit = None
            for a, b, n in blocks:
                if n and a + n > st and a < en:
                    oi = max(a, st)
                    hit = (oi, b + (oi - a))
                    break
            row = {"id": s["id"], "was_text": s["text"], "was_start": s["start"], "was_end": s["end"]}
            if hit is None:
                row.update({"anchor": None, "anchor_was": None, "anchor_now": None, "moved": None})
            else:
                w = nw_raw[nw[hit[1]][2]]
                first_of_take = all(x["take"] != w["take"] for x in nw_raw[:nw[hit[1]][2]])
                now = take_start[w["take"]] if first_of_take and (hit[1] == 0 or nw[hit[1] - 1][2] != nw[hit[1]][2]) else w["start"]
                was = ow[hit[0]][1]
                row.update({"anchor": w["word"] if hit[0] == st else f"{w['word']} (word {hit[0] - st + 1} of the old sentence)",
                            "anchor_was": round(was, 3), "anchor_now": round(now, 3), "moved": round(now - was, 3)})
            out.append(row)
    return out


def write_changes(doc):
    """timing2.changes.md: what the editor must move."""
    L = ["# Narration recast, conversational delivery: what moved against `timing.json`", "",
         "Every line starts where it started. Every separately cued piece (N0207, N0904, N1101, N1201) starts where it started.",
         "The wording changed (`script/narration.changes.md`) and a line is now one call, so the narrator sets the gaps between",
         "sentences. **The sentence numbering inside a line is new**: sentences were joined, and `N0205_4`, for example, no longer exists.",
         "The first table maps every sentence id of the first recording to the film time at which its words are now said: move an event",
         "cued to that sentence by **moves by**. Times inside a call come from a recogniser's word timestamps, good to about 0.1 s",
         "(the old word times are from `src/edit/voice.words.json`); call starts and ends are exact.",
         "", "## Old sentence ids: where their words are now", "",
         "A dash means none of the old sentence's words survive at that place; use the line's new sentences below.", "",
         "| old id | old words | sentence began | first surviving word | that word was at | is now at | moves by (s) |", "|---|---|---|---|---|---|---|"]
    moved = []
    for r in doc["old_sentences"]:
        if r["moved"] is None:
            L.append(f"| {r['id']} | {r['was_text']} | {r['was_start']:.3f} | - | - | - | - |")
        else:
            L.append(f"| {r['id']} | {r['was_text']} | {r['was_start']:.3f} | {r['anchor']} | {r['anchor_was']:.3f} | {r['anchor_now']:.3f} | {r['moved']:+.3f} |")
            moved.append(r["moved"])
    m = np.array(moved)
    L.insert(8, f"{len(doc['old_sentences'])} old sentences; {len(m)} found in the new wording; they move by {m.min():+.2f} to {m.max():+.2f} s (median {np.median(m):+.2f} s).\n")
    L += ["", "## New sentences", "", "| id | call | words | start | end |", "|---|---|---|---|---|"]
    for s in doc["sentences"]:
        L.append(f"| {s['id']} | {s['take']} | {s['text']} | {s['start']:.3f} | {s['end']:.3f} |")
    L += ["", "## Line ends", "", "| line | start | end was | end now | silence after, was | silence after, now |", "|---|---|---|---|---|---|"]
    for l in doc["lines"]:
        L.append(f"| {l['id']} | {l['start']:.3f} | {l['was_end']:.3f} | {l['end']:.3f} | "
                 f"{l['silence_after'] - (l['was_end'] - l['end']):.3f} | {l['silence_after']:.3f} |")
    open(CHANGES, "w").write("\n".join(L) + "\n")


def write_timing(man):
    script = json.load(open(SCRIPT))
    takes, sents, lines, words, misfits = place(script, man)
    span = sum(t["end"] - t["start"] for t in takes)
    gaps_in = [b["start"] - a["end"] for a, b in zip(sents[:-1], sents[1:]) if a["take"] == b["take"]]
    voiced = span - sum(gaps_in)
    nwords = len(words)
    gaps, edges = [], [(0.0, 0.0)] + [(l["start"], l["end"]) for l in lines] + [(FILM_S, FILM_S)]
    for (a0, a1), (b0, b1) in zip(edges[:-1], edges[1:]):
        if b0 - a1 >= 8.0:
            gaps.append({"from": round(a1, 2), "to": round(b0, 2), "seconds": round(b0 - a1, 2)})
    doc = {"film_seconds": FILM_S, "sample_rate": SR,
           "summary": {"words": nwords, "calls": len(takes), "sentences": len(sents), "lines": len(lines),
                       "voiced_seconds": round(voiced, 2), "percent_of_film": round(100 * voiced / FILM_S, 1),
                       "words_per_minute_while_speaking": round(nwords / voiced * 60, 1),
                       "words_per_minute_inside_calls": round(nwords / span * 60, 1),
                       "words_per_minute_over_lines": round(nwords / sum(l["duration"] for l in lines) * 60, 1),
                       "seconds_in_voice_free_blocks_of_8s_or_more": round(sum(g["seconds"] for g in gaps), 1)},
           "voice_free_blocks": gaps, "misfits": misfits, "lines": lines, "takes": takes, "sentences": sents, "words": words}
    doc["old_sentences"] = old_to_new(doc)
    json.dump(doc, open(TIMING, "w"), indent=1, ensure_ascii=False)
    write_changes(doc)
    return doc


def speed_test(speeds):
    """Every call of the film at each speed: rate, and whether both recognisers return the script's words."""
    script = json.load(open(SCRIPT))
    booth = Booth()
    two = ears()
    global BASE_SPEED
    res = {}
    for base in speeds:
        BASE_SPEED = base
        words = dur = sounding = 0
        miss_b, miss_s, fails_n, n = [], [], 0, 0
        for line in script["lines"]:
            for k, text, sspeed, at, hold in calls_of(line):
                if (line["id"], k) in REUSE:
                    continue
                sp = film_speed(sspeed)
                raw, ph = booth.raw(text, sp)
                y, eng = engineer(raw, ph)
                m, fails = check(two, y, text, ph, eng, BAND)
                h2 = hear(two[1], y)
                okb, oks = norm_words(m["heard"]) == norm_words(text), norm_words(h2) == norm_words(text)
                n += 1
                fails_n += bool(fails)
                if not okb:
                    miss_b.append((line["id"], k, m["heard"]))
                if not oks:
                    miss_s.append((line["id"], k, h2))
                nw = len(re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*", text))
                q = sum(b - a for a, b in quiet_runs(y, min_ms=120) if a > 0.05 and b < len(y) / SR - 0.05)
                words += nw
                dur += len(y) / SR
                sounding += len(y) / SR - q
                if fails:
                    print(f"  {base} {line['id']}_c{k} {fails} | {m['heard']} | {h2}", flush=True)
        res[str(base)] = {"calls": n, "words": words, "wpm_inside_calls": round(words / dur * 60, 1),
                          "wpm_while_sounding": round(words / sounding * 60, 1), "calls_failing_checks_first_try": fails_n,
                          "base_en_misses": miss_b, "small_en_misses": miss_s}
        print(base, json.dumps({k: v for k, v in res[str(base)].items() if "misses" not in k}), len(miss_b), len(miss_s), flush=True)
    json.dump(_HEARD, open(os.path.join(CACHE, "heard.json"), "w"))
    json.dump(res, open(os.path.join(OUT, "speed_test.json"), "w"), indent=1, ensure_ascii=False)
    return res


if __name__ == "__main__":
    if "--speedtest" in sys.argv:
        speed_test([float(x) for x in sys.argv[sys.argv.index("--speedtest") + 1].split(",")])
        sys.exit(0)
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
