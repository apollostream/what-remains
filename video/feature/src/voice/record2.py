"""Record the narration again with the recast narrator (DIRECTOR.md ruling 22). A copy of record.py.

Run from video/feature/:
    out/venv/bin/python src/voice/record2.py            takes, quality control, manifest, timing
    out/venv/bin/python src/voice/record2.py --timing   timing only, from the existing manifest

Reads   script/narration.json, src/voice/timing.json (read only: the clock the picture is built against)
Writes  out/vo2/takes/<line id>_<n>.wav    48 kHz mono float, one sentence or cued piece each
        out/vo2/takes/manifest.json        every take: what was sent to the model, speed, checks, retries
        src/voice/timing2.json             same format as timing.json; line starts and cued-piece starts identical
        src/voice/timing2.changes.md       how far every later sentence of a line moved

The cast: 0.65 am_michael + 0.35 am_liam, en-us, style row = the sentence's own, never below 60.
Speed 0.94 (script 0.92), 0.88 (script 0.85), 0.90 for sentences whose delivery note says slow.
Nothing in out/vo/, record.py, mix.py or timing.json is touched.

Acceptance of a take is as in record.py: a recogniser returns the script's words (base.en, then small.en),
median pitch inside the voice's band, nothing clipped, a sane syllable rate, and the model's line-end
additions removed (finish_tail). A failing take is recorded again at speed minus 0.02, plus 0.02, then RESAY.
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

CAST = {"am_michael": 0.65, "am_liam": 0.35}   # second casting, first choice (out/casting2/ranking.md)
UNDERSTUDY = {"am_michael": 0.55, "am_liam": 0.30, "af_heart": 0.15}
ROW = ("floor", 60)             # a sentence's own row, never below 60: see row_for()
LANG = "en-us"
BASE_SPEED = 0.94               # the script's 0.92
SLOW_SPEED = 0.88               # the script's 0.85
UNDERSTUDY_SPEED = 0.93
SR_MODEL, SR = 24000, 48000
SPEED_FLOOR = 0.84
SLOW_BY_DELIVERY = 0.90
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

# Sentences whose delivery note asks for slow, where the script gave no speed of its own.
SLOW_SENTENCES = {"N0404": (1, 2, 3), "N0705": (3,), "N0707": (1, 2, 3)}

# Takes reused by construction: (line, n) -> (line, n) of the take that is played.
REUSE = {("N0904", 5): ("N0904", 3), ("N0904", 7): ("N0904", 3),
         ("N0802", 1): ("N0205", 1), ("N0802", 2): ("N0205", 2)}

# Text sent to the model in place of the script's, with the reason. The script's words are unchanged.
SAY = {"N0205_1": ("You ask, to take it to your own mechanic.",
                   "the k of ask ran into to: in the line, both recognisers heard 'You asked to take it'; "
                   "a comma after ask (90 ms) separates them. Also played as N0802_1.")}

# Style rows directed for one take, tried in order before the sentence's own row (logged in the manifest).
# At its own row "It is a share." measures a 5.6 st upturn in its last 80 ms (possibly the tracker on the
# final r). Rows 100 to 200 end level or falling, but at each of them the model ends its buffer 60 to 90 ms
# after the last sound and the take fails the cut-off check, so the film currently uses the sentence's own
# row. Left in place so a later model or check can pick the settled take up; a listener should judge this line.
ROWS = {"N0705_3": (200, 140, 100)}   # tried in order; the first that passes the checks is used

# Alternatives tried, in order, after the two speed changes have failed. Keyed by take id.
# Each is (text sent to the model, speed offset, reason). Filled in from the failures of earlier runs.
# A fourth element forces a style row for that attempt. Text starting "ph:" is phonemes, sent as written.
RESAY = {
    "N0207_1": [("ph:juː dɹˈaɪv ˌɪt hˈoʊm.", 0.0, "heard 'drive at home': secondary stress on it"),
                ("ph:juː dɹˈaɪv ˈɪt hˈoʊm.", 0.0, "heard 'drive at home': full stress on it"),
                ("You drive it, home.", 0.0, "heard 'drive at home': a comma after it")],
    "N0403_2": [("ph:ˈeɪɾifˈaɪv ˈɪn ɐ hˈʌndɹɪd, tə bˈaɪ ɔːɹ tə lˈiːv.", 0.0, "heard 'and a hundred': stress on in"),
                ("Eighty-five, in a hundred, to buy or to leave.", 0.0, "heard 'and a hundred': a comma before in"),
                ("ph:ˈeɪɾifˈaɪv, ˈɪn ɐ hˈʌndɹɪd, tə bˈaɪ ɔːɹ tə lˈiːv.", 0.0, "heard 'and a hundred': comma and stress")],
    "N0803_1": [("Be fair.", 0.0, "the model ended its buffer early: a longer line's row", 100),
                ("Be fair.", 0.0, "the model ended its buffer early: a longer line's row", 140),
                ("Be fair...", 0.0, "the model ended its buffer early: trailing dots")],
    "N0904_4": [("Covered damage.", -0.05, "heard 'Cover damage': slower"),
                ("ph:kˈʌvɚd, dˈæmɪdʒ.", 0.0, "heard 'Cover damage': the two d sounds parted"),
                ("ph:kˈʌvɚd, dˈæmɪdʒ.", -0.04, "heard 'Cover damage': parted and slower")],
    "N1101_1": [("A detective in a story once said,", 0.0, "the colon swallowed 'said': a comma"),
                ("A detective in a story once said.", 0.0, "the colon swallowed 'said': a full stop"),
                ("A detective, in a story, once said.", 0.0, "the colon swallowed 'said': phrased")],
}

# Minimum silence between cued pieces when a piece overruns the next cue.
MIN_PIECE_GAP = 0.45


def film_speed(script_speed, base=None):
    """Script 0.92 -> BASE_SPEED and script 0.85 -> SLOW_SPEED, linear between, floor SPEED_FLOOR."""
    base = BASE_SPEED if base is None else base
    s = base - (0.92 - script_speed) * ((BASE_SPEED - SLOW_SPEED) / 0.07)
    return max(SPEED_FLOOR, round(s, 2))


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


def pieces_of(line):
    """[(n, text, script speed, cue time or None)] for a line: one sentence or cued piece each."""
    if "cues" in line:
        return [(i + 1, c["text"], c["speed"], c["at"]) for i, c in enumerate(line["cues"])]
    sents = re.split(r"(?<=[.?!])\s+", line["text"].strip())
    return [(i + 1, s, line["speed"], None) for i, s in enumerate(sents)]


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

# The voice's band: median pitch of the cast on the audition reels was 152 Hz, steadiest line to line
# at 0.41 st. A take whose median is more than 2.5 st from 152 Hz is not the same person. (Short takes
# that are mostly a falling landing sit low honestly; the film-wide spread is reported against V1.)
BAND = (115.0 * 2 ** (-3.5 / 12), 115.0 * 2 ** (3.5 / 12))   # audition median 115 Hz; a lively voice moves more per sentence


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
            if tid in ROWS:
                plan = [(first, 0.0, f"directed row {r_}", r_) for r_ in ROWS[tid]] + plan
            plan += RESAY.get(tid, [])
            attempts, best = [], None
            for say, dv, why, *force in plan:
                sp = max(SPEED_FLOOR, round(speed + dv, 2))
                raw, ph = booth.raw(say, sp, force[0] if force else None)
                for alt in (False, True):  # alt: end the take one noise run earlier (see finish_tail)
                    y, eng = engineer(raw, ph, alt)
                    if alt and eng["tail"] == attempts[-1]["tail"]:
                        continue
                    m, fails = check(two, y, text, ph, eng, BAND)
                    attempts.append({"say": say, "speed": sp, "row": booth.last_row, "why": why + (", ended a run earlier" if alt else ""),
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

def gap2(script_gap):
    """Silence between two sentences of one line, for a narrator who thinks aloud.

    The script's ordinary gaps (0.6 and 0.8 s, set for the first, grave casting) become conversational:
    0.42 and 0.56 s. Gaps of 0.9 s and more are the script's deliberate held pauses ("a clear stop",
    "a second between them", the verdict): they are kept as written."""
    return script_gap if script_gap >= 0.9 else round(script_gap * 0.7, 2)


def place(script, man):
    """Film time for every sentence, on the clock the picture is already built against.

    Every line starts exactly where it starts in timing.json (the first recording). Every separately
    cued piece (N0207, N0904, N1101, N1201) starts exactly where it starts there too. Inside an uncued
    line the sentences follow one another with gap2() of silence. Nothing else moves. A piece or line
    that would run into the next start is written to misfits (there should be none: this voice is quicker).
    """
    old = json.load(open(OLD_TIMING))
    old_line = {l["id"]: l for l in old["lines"]}
    old_sent = {s["id"]: s for s in old["sentences"]}
    by_line = {}
    for t in man["takes"]:
        by_line.setdefault(t["line"], []).append(t)
    lines = script["lines"]
    out_s, out_l, misfits = [], [], []
    for li, line in enumerate(lines):
        ts = by_line[line["id"]]
        ol = old_line[line["id"]]
        start = ol["start"]
        t = start
        sents = []
        for j, tk in enumerate(ts):
            o = old_sent[tk["id"]]
            if tk["cue_at"] is not None or j == 0:
                s = o["start"]
                if j and s < t + 0.25:
                    misfits.append({"id": tk["id"], "kind": "piece crowded", "start": s, "previous_ends": round(t, 3),
                                    "fix": "record the piece before it faster"})
            else:
                s = t + gap2(line["sentence_gap"])
            e = s + tk["dur"]
            sents.append({"id": tk["id"], "line": line["id"], "text": tk["text"], "file": tk["file"],
                          "start": round(s, 3), "end": round(e, 3), "speed": tk["speed"],
                          "was_start": o["start"], "was_end": o["end"], "moved": round(s - o["start"], 3)})
            t = e
        end = t
        nxt = old_line[lines[li + 1]["id"]]["start"] if li + 1 < len(lines) else FILM_S
        if end > nxt - 0.4:
            misfits.append({"id": line["id"], "kind": "runs into the next line", "end": round(end, 3), "next_start": nxt,
                            "fix": "record it faster or shorten its gaps"})
        out_l.append({"id": line["id"], "seq": line["seq"], "text": line["text"], "start": round(start, 3),
                      "end": round(end, 3), "duration": round(end - start, 3), "script_start": line["earliest_start"],
                      "script_est_duration": line["est_duration"], "pause_after": line["pause_after"],
                      "was_end": ol["end"]})
        out_s += sents
    for a, b in zip(out_l[:-1], out_l[1:]):
        a["silence_after"] = round(b["start"] - a["end"], 3)
    out_l[-1]["silence_after"] = round(FILM_S - out_l[-1]["end"], 3)
    return out_s, out_l, misfits


def write_changes(doc):
    """timing2.changes.md: what the editor must move. Only sentences that are not the first of their line can move."""
    by = {}
    for s in doc["sentences"]:
        by.setdefault(s["line"], []).append(s)
    L = ["# Narration recast: what moved against `timing.json`", "",
         "Every line starts where it started. Every separately cued piece (N0207, N0904, N1101, N1201) starts where it started.",
         "Inside a line, later sentences start earlier because the new narrator speaks faster and the ordinary gaps between",
         "sentences are shorter (0.8 s became 0.56 s, 0.6 s became 0.42 s; the script's held pauses of 0.9 s and more are kept).",
         "", "Move any picture or music event cued to a word of a listed sentence by the amount in **moves by** (negative = earlier).",
         "An event cued to the *end* of a sentence or line moves by **end moves by**.", "",
         "| sentence | words | was | now | moves by (s) | end was | end now | end moves by (s) |", "|---|---|---|---|---|---|---|---|"]
    moved = []
    for lid, ss in by.items():
        for j, s in enumerate(ss):
            if j == 0:
                continue
            L.append(f"| {s['id']} | {s['text']} | {s['was_start']:.3f} | {s['start']:.3f} | {s['moved']:+.3f} | "
                     f"{s['was_end']:.3f} | {s['end']:.3f} | {s['end'] - s['was_end']:+.3f} |")
            moved.append(s["moved"])
    L += ["", "## First sentences and cued pieces: start unchanged, end earlier", "",
          "| sentence | words | start | end was | end now | end moves by (s) |", "|---|---|---|---|---|---|"]
    for lid, ss in by.items():
        s = ss[0]
        L.append(f"| {s['id']} | {s['text']} | {s['start']:.3f} | {s['was_end']:.3f} | {s['end']:.3f} | {s['end'] - s['was_end']:+.3f} |")
    L += ["", "## Line ends", "", "| line | start | end was | end now | silence after, was | silence after, now |", "|---|---|---|---|---|---|"]
    for l in doc["lines"]:
        L.append(f"| {l['id']} | {l['start']:.3f} | {l['was_end']:.3f} | {l['end']:.3f} | "
                 f"{l['silence_after'] - (l['was_end'] - l['end']):.3f} | {l['silence_after']:.3f} |")
    m = np.array(moved)
    L.insert(8, f"{len(m)} sentences are listed; {int((np.abs(m) > 0.0005).sum())} of them move, by {m.min():+.2f} to {m.max():+.2f} s (median {np.median(m):+.2f} s).\n")
    open(CHANGES, "w").write("\n".join(L) + "\n")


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
    write_changes(doc)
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
