"""Tools for the owner's draft 3 voice fixes (out/vo5/): the booth and checker of record (record4.py and below, imported,
not copied), Praat's overlap-add resynthesis for stress and timing that the model will not produce (the method of
src/proof/voice_buyer/record_y0902.py), and the measures of stress. Used by record5.py. Nothing under out/vo4 is written:
the caches are pointed at out/vo5/cache before anything runs.
"""
import os
import sys

import numpy as np
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import record4 as R4  # noqa: E402

R, R3 = R4.R, R4.R3
ROOT, SR = R.ROOT, R.SR
OUT = os.path.join(ROOT, "out", "vo5")
CACHE = os.path.join(OUT, "cache")
os.makedirs(CACHE, exist_ok=True)
R.CACHE = R3.CACHE = R4.CACHE = CACHE
sys.path.append(os.path.join(ROOT, "out", "tmp", "voice_buyer", "pylib"))
import parselmouth  # noqa: E402
from parselmouth.praat import call  # noqa: E402
import measure  # noqa: E402  (casting/measure.py)
import json  # noqa: E402


def save_caches():
    json.dump(R._HEARD, open(os.path.join(CACHE, "heard.json"), "w"))
    json.dump(R3._WORDS, open(os.path.join(CACHE, "words3.json"), "w"))


def st(a, b):
    return float(12 * np.log2(a / b))


def say(booth, text, speed):
    """One call: (finished take at 48 kHz, phonemes, the engineer's notes)."""
    raw, ph = booth.raw(text, speed)
    y, eng = R.engineer(raw, ph)
    return y, ph, eng


def heard_as(two, y, text):
    """[base.en exact?, small.en exact?] and what each returned."""
    hs = [R.hear(a, y) for a in two]
    return [R.norm_words(h) == R.norm_words(text) for h in hs], hs


def trim(x, keep_ms=5, tail_ms=40):
    """A part without the silence at its edges, faded 5 ms each side."""
    db = R3.frames_db(x)
    on = np.where(db > R3.QUIET_DB)[0]
    a, b = max(0, on[0] * 240 - int(SR * keep_ms / 1000)), min(len(x), (on[-1] + 1) * 240 + int(SR * tail_ms / 1000))
    x = x[a:b].copy()
    n = int(SR * 0.005)
    x[:n] *= np.linspace(0, 1, n, dtype=np.float32)
    x[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
    return x


def level(x):
    """Level of the sounding 20 ms frames, dB."""
    fr = int(SR * 0.02)
    p = (x[:len(x) // fr * fr].reshape(-1, fr).astype(np.float64) ** 2).mean(1)
    return float(10 * np.log10(np.mean(p[p > p.max() * 1e-3]) + 1e-14))


def crew_f0(x):
    """(times s, f0 Hz with nan) by the crew's tracker (casting/measure.py), 10 ms hop."""
    f0, _, hop = measure.f0_track(soxr.resample(x.astype(np.float64), SR, 16000, quality="HQ"), 16000)
    return 0.020 + np.arange(len(f0)) * hop / 16000, f0


def praat_f0(x):
    p = parselmouth.Sound(x.astype(np.float64), SR).to_pitch(0.01, 60, 350)
    f = p.selected_array["frequency"]
    return p.xs(), np.where(f > 0, f, np.nan)


def span_stats(x, a, b):
    """Pitch (median and peak, Hz, by both trackers), duration and level of the span a..b seconds of x."""
    out = {"from": round(a, 3), "to": round(b, 3), "dur_s": round(b - a, 3)}
    seg = x[int(a * SR):int(b * SR)].astype(np.float64)
    out["rms_db"] = round(float(10 * np.log10((seg ** 2).mean() + 1e-14)), 1)
    fr = int(SR * 0.02)
    p = (seg[:len(seg) // fr * fr].reshape(-1, fr) ** 2).mean(1)
    out["peak_frame_db"] = round(float(10 * np.log10(p.max() + 1e-14)), 1) if len(p) else None
    for name, (t, f) in (("crew", crew_f0(x)), ("praat", praat_f0(x))):
        v = f[(t >= a) & (t < b)]
        v = v[~np.isnan(v)]
        out[f"f0_med_{name}"] = round(float(np.median(v)), 1) if len(v) >= 3 else None
        out[f"f0_max_{name}"] = round(float(np.percentile(v, 90)), 1) if len(v) >= 3 else None
    return out


def stress_of(x, strong, weak):
    """The stressed span against what follows it: semitones (median and peak, both trackers), duration ratio, level dB."""
    s, w = span_stats(x, *strong), span_stats(x, *weak)
    d = {"stressed": s, "follows": w, "dur_ratio": round(s["dur_s"] / max(w["dur_s"], 1e-3), 2),
         "level_db": round(s["rms_db"] - w["rms_db"], 1), "peak_level_db": round(s["peak_frame_db"] - w["peak_frame_db"], 1)}
    for name in ("crew", "praat"):
        for k in ("med", "max"):
            a, b = s[f"f0_{k}_{name}"], w[f"f0_{k}_{name}"]
            d[f"st_{k}_{name}"] = round(st(a, b), 2) if a and b else None
    return d


def redraw(x, pitch=(), stretch=(), gain=()):
    """x with its pitch, timing and level redrawn over spans (Praat overlap-add; the voice's own timbre).

    pitch:   [(t0, t1, semitones, ramp_s)]  the pitch curve is raised by `semitones` between t0 and t1, with a raised-cosine
             ramp of ramp_s inside each end (so the curve stays continuous)
    stretch: [(t0, t1, factor)]             the span is made factor times as long
    gain:    [(t0, t1, dB, ramp_s)]         level, applied before resynthesis with the same ramps
    Times are in the input's clock. Returns (samples, map from old time to new time)."""
    # Praat's overlap-add fills lengthened voiceless stretches from randomly placed windows, so two runs differ in their
    # samples. A redrawn take is therefore made once and kept (out/vo5/cache/redraw_*.npz): a rebuild returns the very
    # samples that were measured, checked and listened to.
    import hashlib
    key = hashlib.sha1(np.asarray(x, np.float32).tobytes() + repr((list(pitch), list(stretch), list(gain))).encode()).hexdigest()[:16]
    fp = os.path.join(CACHE, f"redraw_{key}.npz")
    if os.path.exists(fp):
        z = np.load(fp)
        ko, kn = z["ko"], z["kn"]
        return z["y"], (lambda tt: float(np.interp(tt, ko, kn)))
    x = x.astype(np.float64).copy()
    t = np.arange(len(x)) / SR

    def bump(t0, t1, ramp):
        up = np.clip((t - t0) / max(ramp, 1e-4), 0, 1)
        dn = np.clip((t1 - t) / max(ramp, 1e-4), 0, 1)
        return 0.5 * (1 - np.cos(np.pi * np.minimum(up, dn)))
    for t0, t1, db, ramp in gain:
        x *= 10 ** (db * bump(t0, t1, ramp) / 20)
    snd = parselmouth.Sound(x, SR)
    man = call(snd, "To Manipulation", 0.01, 60, 350)
    if pitch:
        tier = call(man, "Extract pitch tier")
        n = call(tier, "Get number of points")
        ts = np.array([call(tier, "Get time from index", i) for i in range(1, n + 1)])
        fs = np.array([call(tier, "Get value at index", i) for i in range(1, n + 1)])
        add = np.zeros(len(ts))
        for t0, t1, semis, ramp in pitch:
            up = np.clip((ts - t0) / max(ramp, 1e-4), 0, 1)
            dn = np.clip((t1 - ts) / max(ramp, 1e-4), 0, 1)
            add += semis * 0.5 * (1 - np.cos(np.pi * np.minimum(up, dn)))
        call(tier, "Remove points between", 0, snd.xmax)
        for a, f, s in zip(ts, fs, add):
            call(tier, "Add point", float(a), float(f * 2 ** (s / 12)))
        call([tier, man], "Replace pitch tier")
    knots = [(0.0, 0.0)]
    if stretch:
        dt = call("Create DurationTier", "d", 0, snd.xmax)
        e = 0.004
        for t0, t1, fac in sorted(stretch):
            call(dt, "Add point", max(0.0, t0 - e), 1.0)
            call(dt, "Add point", t0, fac)
            call(dt, "Add point", t1, fac)
            call(dt, "Add point", min(snd.xmax, t1 + e), 1.0)
        call([dt, man], "Replace duration tier")
        new = 0.0
        last = 0.0
        for t0, t1, fac in sorted(stretch):
            new += t0 - last
            knots.append((t0, new))
            new += (t1 - t0) * fac
            knots.append((t1, new))
            last = t1
        knots.append((snd.xmax, new + snd.xmax - last))
    else:
        knots.append((snd.xmax, snd.xmax))
    y = call(man, "Get resynthesis (overlap-add)").values[0].astype(np.float32)
    ko, kn = np.array([k[0] for k in knots]), np.array([k[1] for k in knots])
    np.savez(fp, y=y, ko=ko, kn=kn)
    return y, (lambda tt: float(np.interp(tt, ko, kn)))


def spectral_boundary(x, a, b):
    """The moment of fastest spectral change between a and b seconds (a boundary between two sounds), s."""
    from scipy import signal
    f, t, S = signal.stft(x.astype(np.float64), SR, nperseg=960, noverlap=720)
    L = np.log(np.abs(S[(f > 150) & (f < 4000)]) + 1e-6)
    L = L - L.mean(0, keepdims=True)
    d = np.sqrt(((L[:, 4:] - L[:, :-4]) ** 2).mean(0))
    tt = t[2:-2]
    m = (tt >= a) & (tt <= b)
    return float(tt[m][np.argmax(d[m])]) if m.any() else (a + b) / 2


def nucleus(x, a, b, down_db=10.0):
    """The loud part of the span a..b (its 10 ms frames within down_db of the span's loudest): what a listener takes
    as the syllable. Returns {from, to, dur_s (frames counted), level_db, f0 median and 90th percentile by both trackers}."""
    fr = int(SR * 0.01)
    i0, i1 = int(a * SR), int(b * SR)
    seg = x[i0:i0 + (i1 - i0) // fr * fr].astype(np.float64)
    p = 10 * np.log10((seg.reshape(-1, fr) ** 2).mean(1) + 1e-14)
    on = np.where(p >= p.max() - down_db)[0]
    out = {"from": round(a + on[0] * 0.01, 3), "to": round(a + (on[-1] + 1) * 0.01, 3), "dur_s": round(len(on) * 0.01, 3),
           "level_db": round(float(10 * np.log10(np.mean(10 ** (p[on] / 10)))), 1), "peak_db": round(float(p.max()), 1)}
    for name, (t, f) in (("crew", crew_f0(x)), ("praat", praat_f0(x))):
        v = f[(t >= out["from"]) & (t < out["to"])]
        v = v[~np.isnan(v)]
        v = v[v > 85] if name == "praat" and (v > 85).sum() >= 3 else v       # creak at a glottal stop reads an octave down
        out[f"f0_med_{name}"] = round(float(np.median(v)), 1) if len(v) >= 3 else None
        out[f"f0_p90_{name}"] = round(float(np.percentile(v, 90)), 1) if len(v) >= 3 else None
    return out


def stress(x, strong, weak, weak_syl=1):
    """The stressed syllable (span strong) against what follows it (span weak, of weak_syl syllables):
    semitones higher (median and peak, by both trackers), times as long as one following syllable, dB louder."""
    s, w = nucleus(x, *strong), nucleus(x, *weak)
    d = {"stressed": s, "follows": w, "times_as_long": round(s["dur_s"] / max(w["dur_s"] / weak_syl, 1e-3), 2),
         "louder_db": round(s["level_db"] - w["level_db"], 1), "peak_louder_db": round(s["peak_db"] - w["peak_db"], 1)}
    for name in ("crew", "praat"):
        for k in ("med", "p90"):
            p, q = s[f"f0_{k}_{name}"], w[f"f0_{k}_{name}"]
            d[f"higher_st_{k}_{name}"] = round(st(p, q), 1) if p and q else None
    return d
