"""Measure every audition clip. No one on the crew can hear; this is the ear we have.

Run:  out/venv/bin/python casting/measure.py     (from video/feature/, after audition.py)
Writes out/casting/measures.json (per clip) and out/casting/measures.tsv.

Per clip:
  dur_s, wpm            total duration, words per minute including pauses
  art_syl_s             articulation rate: syllables per second of sounding time
  f0_med_hz             median fundamental (normalised autocorrelation, 40 ms frames, 10 ms hop)
  f0_p05/p95, f0_range_st   5th-95th percentile span in semitones (liveliness of the line)
  f0_sd_st              standard deviation in semitones about the median
  fall_st               mean pitch of the last 200 ms of voicing before each long pause,
                        in semitones relative to the clip median (negative = sentences land)
  voicing               mean autocorrelation peak of voiced frames (1 = clean, lower = breathy/rough)
  jumps_pct             percent of adjacent voiced frames that leap more than 6 semitones (creak, glitch)
  tilt_db_oct           slope of the long-term spectrum 125 Hz-8 kHz, dB per octave (more negative = darker)
  alpha_db              energy 1-5 kHz minus energy 50 Hz-1 kHz (higher = more presence)
  sib_db                energy 5-10 kHz minus energy 50 Hz-5 kHz (higher = more sibilance)
  n_pause, pause_mean_s, pause_max_s, pause_frac     silences of 150 ms or more inside the clip
  peak_dbfs, rms_dbfs
  wer_clean             word error rate, faster-whisper base.en, clean
  wer_noise             the same with pink noise added at 0 dB signal-to-noise (a stand-in for the score)
  wer_noise6            the same at -6 dB signal-to-noise (the hard listener)
  logp_clean, logp_noise, logp_noise6    recogniser mean log-probability (confidence)
"""
import json
import os
import re
import sys

import numpy as np
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
CAST = os.path.join(HERE, "..", "out", "casting")
WAV = os.path.join(CAST, "wav")

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split()


def num_words(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n == 100:
        return "a hundred"
    return str(n)


def norm(text):
    t = text.lower().replace("%", " percent ").replace("-", " ")
    t = re.sub(r"\d+", lambda m: " " + num_words(int(m.group())) + " ", t)
    t = re.sub(r"[^a-z' ]", " ", t)
    t = t.replace("one hundred", "a hundred").replace("per cent", "percent").replace("colour", "color")
    return t.split()


def wer(ref, hyp):
    r, h = norm(ref), norm(hyp)
    d = np.arange(len(h) + 1)
    for i in range(1, len(r) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            cur = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (r[i - 1] != h[j - 1]))
            prev = cur
    return float(d[len(h)]) / len(r)


def syllables(text):
    n = 0
    for w in re.findall(r"[a-z]+", text.lower()):
        w2 = re.sub(r"e$", "", w) if len(w) > 3 and not w.endswith("le") else w
        n += max(1, len(re.findall(r"[aeiouy]+", w2)))
    return n


def f0_track(x, sr, fmin=55.0, fmax=420.0):
    """Normalised autocorrelation pitch track. Returns f0 (Hz, nan if unvoiced) and peak strength."""
    n, hop = int(0.040 * sr), int(0.010 * sr)
    lo, hi = int(sr / fmax), int(sr / fmin)
    b, a = signal.butter(4, [50, 1000], btype="band", fs=sr)
    y = signal.filtfilt(b, a, x)
    win = np.hanning(n)
    wac = np.correlate(win, win, "full")[n - 1:]
    wac /= wac[0]
    env = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, "same"))
    gate = env.max() * 10 ** (-35 / 20)
    f0, st = [], []
    for s in range(0, len(y) - n, hop):
        fr = y[s:s + n] * win
        if env[s + n // 2] < gate:
            f0.append(np.nan); st.append(0.0); continue
        ac = signal.fftconvolve(fr, fr[::-1])[n - 1:]
        if ac[0] <= 0:
            f0.append(np.nan); st.append(0.0); continue
        ac = ac / ac[0] / np.maximum(wac, 1e-3)
        seg = ac[lo:hi]
        k = int(np.argmax(seg))
        pk = seg[k]
        # prefer the shortest lag whose peak is within 90% of the best (avoids octave-down errors)
        cand = np.where((seg[1:-1] > seg[:-2]) & (seg[1:-1] >= seg[2:]) & (seg[1:-1] > 0.9 * pk))[0]
        if len(cand):
            k = int(cand[0]) + 1
            pk = seg[k]
        if pk < 0.5:
            f0.append(np.nan); st.append(float(pk)); continue
        if 0 < k < len(seg) - 1:
            a_, b_, c_ = seg[k - 1], seg[k], seg[k + 1]
            k = k + 0.5 * (a_ - c_) / (a_ - 2 * b_ + c_ + 1e-12)
        f0.append(sr / (lo + k)); st.append(float(pk))
    f0 = np.array(f0)
    # median filter over 5 frames to drop single-frame errors
    good = ~np.isnan(f0)
    if good.sum() > 5:
        filt = signal.medfilt(np.where(good, f0, 0), 5)
        f0 = np.where(good & (filt > 0), filt, np.nan)
    return f0, np.array(st), hop


def pauses(x, sr, min_s=0.15):
    fr = int(0.010 * sr)
    m = len(x) // fr * fr
    rms = np.sqrt((x[:m].reshape(-1, fr) ** 2).mean(1))
    quiet = rms < rms.max() * 10 ** (-40 / 20)
    idx = np.where(~quiet)[0]
    if not len(idx):
        return [], 0.0
    a, b = idx[0], idx[-1]
    runs, start = [], None
    for i in range(a, b + 1):
        if quiet[i] and start is None:
            start = i
        if not quiet[i] and start is not None:
            if (i - start) * 0.01 >= min_s:
                runs.append((start * 0.01, (i - start) * 0.01))
            start = None
    return runs, (b - a + 1) * 0.01


def band_db(f, p, lo, hi):
    m = (f >= lo) & (f < hi)
    return 10 * np.log10(p[m].sum() + 1e-20)


def pink(n, rng):
    w = np.fft.rfft(rng.standard_normal(n))
    f = np.arange(len(w)); f[0] = 1
    return np.fft.irfft(w / np.sqrt(f), n)


def measure(path, text, asr):
    x, sr = sf.read(path, dtype="float32")
    x = x.astype(np.float64)
    out = {}
    dur = len(x) / sr
    words = len(re.findall(r"[A-Za-z'-]+", text))
    runs, span = pauses(x, sr)
    ptot = sum(d for _, d in runs)
    out["dur_s"] = round(dur, 2)
    out["wpm"] = round(words / span * 60, 1)
    out["art_syl_s"] = round(syllables(text) / max(span - ptot, 1e-3), 2)
    out["n_pause"] = len(runs)
    out["pause_mean_s"] = round(ptot / len(runs), 3) if runs else 0.0
    out["pause_max_s"] = round(max((d for _, d in runs), default=0.0), 3)
    out["pause_frac"] = round(ptot / span, 3)

    f0, st, hop = f0_track(x, sr)
    v = f0[~np.isnan(f0)]
    med = float(np.median(v))
    semis = 12 * np.log2(v / med)
    out["f0_med_hz"] = round(med, 1)
    out["f0_p05_hz"] = round(float(np.percentile(v, 5)), 1)
    out["f0_p95_hz"] = round(float(np.percentile(v, 95)), 1)
    out["f0_range_st"] = round(float(np.percentile(semis, 95) - np.percentile(semis, 5)), 2)
    out["f0_sd_st"] = round(float(semis.std()), 2)
    out["voicing"] = round(float(st[~np.isnan(f0)].mean()), 3)
    pair = ~np.isnan(f0[1:]) & ~np.isnan(f0[:-1])
    j = np.abs(12 * np.log2(f0[1:][pair] / f0[:-1][pair]))
    out["jumps_pct"] = round(float((j > 6).mean() * 100), 2)
    # sentence landings: last 200 ms of voicing before each pause of 250 ms or more, and before the end
    ends = [t for t, d in runs if d >= 0.25] + [dur]
    falls = []
    for t in ends:
        i = int(t * sr / hop)
        seg = f0[max(0, i - 60):i]
        seg = seg[~np.isnan(seg)][-20:]
        if len(seg) >= 8:
            falls.append(12 * np.log2(np.median(seg) / med))
    out["fall_st"] = round(float(np.mean(falls)), 2) if falls else None

    f, p = signal.welch(x, sr, nperseg=2048)
    m = (f >= 125) & (f <= 8000)
    # resample the spectrum to third-octave bands so the fit is not dominated by high bins
    edges = 125 * 2 ** (np.arange(0, 19) / 3)
    cx, cy = [], []
    for lo, hi in zip(edges[:-1], edges[1:]):
        mm = (f >= lo) & (f < hi)
        if mm.any():
            cx.append(np.log2(np.sqrt(lo * hi))); cy.append(10 * np.log10(p[mm].mean() + 1e-20))
    out["tilt_db_oct"] = round(float(np.polyfit(cx, cy, 1)[0]), 2)
    out["alpha_db"] = round(band_db(f, p, 1000, 5000) - band_db(f, p, 50, 1000), 2)
    out["sib_db"] = round(band_db(f, p, 5000, 10000) - band_db(f, p, 50, 5000), 2)
    out["peak_dbfs"] = round(20 * np.log10(np.abs(x).max() + 1e-12), 1)
    out["rms_dbfs"] = round(10 * np.log10((x ** 2).mean() + 1e-20), 1)

    if asr is not None:
        x16 = signal.resample_poly(x, 2, 3).astype(np.float32)  # 24 k -> 16 k
        rng = np.random.default_rng(7)
        nz = pink(len(x16), rng)
        nz *= np.sqrt((x16 ** 2).mean() / (nz ** 2).mean())  # 0 dB signal-to-noise
        for tag, sig in (("clean", x16), ("noise", (x16 + nz).astype(np.float32)),
                         ("noise6", (x16 + 2.0 * nz).astype(np.float32))):
            segs, _ = asr.transcribe(sig, language="en", beam_size=5, temperature=0.0,
                                     condition_on_previous_text=False)
            segs = list(segs)
            hyp = " ".join(s.text for s in segs)
            out["wer_" + tag] = round(wer(text, hyp), 3)
            out["logp_" + tag] = round(float(np.mean([s.avg_logprob for s in segs])), 3) if segs else None
            out["hyp_" + tag] = hyp.strip()
    return out


def main():
    """measure.py [--shard I N] measures every Nth clip into measures.partI.json; with no shard it
    measures what is missing and merges all parts into measures.json and measures.tsv."""
    import glob
    man = json.load(open(os.path.join(CAST, "manifest.json")))
    shard = None
    if "--shard" in sys.argv:
        i = sys.argv.index("--shard")
        shard = (int(sys.argv[i + 1]), int(sys.argv[i + 2]))
    final = os.path.join(CAST, "measures.json")
    cache = {}
    for pth in glob.glob(os.path.join(CAST, "measures*.json")):
        cache.update(json.load(open(pth)))
    cache_path = final if shard is None else os.path.join(CAST, f"measures.part{shard[0]}.json")
    mine = {}
    todo = [c for n, c in enumerate(man["clips"])
            if c["file"] not in cache and (shard is None or n % shard[1] == shard[0])]
    asr = None
    if todo and "--no-asr" not in sys.argv:
        from faster_whisper import WhisperModel
        asr = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=3)
    for i, c in enumerate(todo):
        m = measure(os.path.join(WAV, c["file"]), man["passages"][c["passage"]], asr)
        mine[c["file"]] = {**{k: c[k] for k in ("candidate", "passage", "speed")}, **m}
        if shard is not None and i % 5 == 4:
            json.dump(mine, open(cache_path, "w"), indent=1)
            print(i + 1, len(todo), c["candidate"], flush=True)
    if shard is not None:
        json.dump(mine, open(cache_path, "w"), indent=1)
        return
    cache.update(mine)
    cache = {c["file"]: cache[c["file"]] for c in man["clips"]}
    json.dump(cache, open(final, "w"), indent=1)
    keys = [k for k in next(iter(cache.values())) if not k.startswith("hyp_")]
    with open(os.path.join(CAST, "measures.tsv"), "w") as fh:
        fh.write("file\t" + "\t".join(keys) + "\n")
        for fn, m in cache.items():
            fh.write(fn + "\t" + "\t".join(str(m[k]) for k in keys) + "\n")


if __name__ == "__main__":
    main()
