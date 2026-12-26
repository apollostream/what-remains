#!/usr/bin/env python3
"""c3_tools.py: look at a window of cue c3 without rendering all of it.

    out/venv/bin/python src/music/c3_tools.py A B [--tag T[,T]] [--not T[,T]] [--bal a,b] [--name x] [--wav]

Builds every cue, performs only c3 (optionally only notes with, or without, some tags), renders [A, B] and
prints: momentary loudness per bar (max and mean), the four stems' RMS in the window (or in --bal a,b) relative
to the loudest, the 1 to 4 kHz margin under every sentence, clicks. Writes out/tmp/c3/<name>.png (spectrogram)
and, with --wav, out/tmp/c3/<name>.wav.
"""
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import proof as P                                             # noqa: E402
import render_score as RS                                     # noqa: E402
import themes as T                                            # noqa: E402
from orchestra import SECTIONS                                # noqa: E402

SR = T.SR
TMP = os.path.join(T.FEATURE, "out", "tmp", "c3")
VOICE = os.path.join(T.FEATURE, "out", "vo", "narration.wav")


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def band(x, lo=1000.0, hi=4000.0):
    return sosfilt(butter(4, [lo, hi], "band", fs=SR, output="sos"), x.astype(np.float64), axis=0)


def momentary(mix):
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), mix.astype(np.float64), axis=0)
    k = k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)
    p = np.concatenate([[0.0], np.cumsum(np.sum(k ** 2, axis=1))])
    w = int(0.4 * SR)
    return -0.691 + 10 * np.log10(np.maximum((p[w:] - p[:-w]) / w, 1e-14))


def render(a, b, tags=None, nots=None, cue="c3"):
    mods = RS.load_cues()
    o, problems = RS.build_all(mods)
    for p in problems:
        print("LINT:", p)
    if tags or nots:
        o.notes = [n for n in o.notes if n["x"].get("cue") != cue
                   or ((not tags or n["x"].get("tag") in tags) and (not nots or n["x"].get("tag") not in nots))]
        for i, n in enumerate(o.notes):
            n["idx"] = i
    o.only = cue
    st = {s: np.zeros((0, 2), np.float32) for s in SECTIONS}
    t = a
    while t < b - 1e-6:
        length = min(40.0, b - t)
        r = o.render(length_s=length, start_s=t)
        for s in SECTIONS:
            st[s] = np.concatenate([st[s], r[s][:int(round(length * SR))]])
        t += length
    return o, st


def main(argv):
    a, b = float(argv[0]), float(argv[1])
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None
    tags = opt("--tag").split(",") if opt("--tag") else None
    nots = opt("--not").split(",") if opt("--not") else None
    name = opt("--name") or f"w{a:g}_{b:g}"
    o, st = render(a, b, tags, nots)
    mix = sum(st.values())
    mo = momentary(mix)
    w = int(0.4 * SR)
    rows = []
    for bar in range(int(a // T.BAR_S) + 1, int(np.ceil(b / T.BAR_S)) + 1):
        i0, i1 = int(((bar - 1) * T.BAR_S - a) * SR), int((bar * T.BAR_S - a) * SR) - w
        if i0 < 0 or i1 <= i0 or i1 > len(mo):
            continue
        rows.append(f"{(bar - 1) * T.BAR_S:.1f}:{mo[i0:i1].max():.0f}/{10 * np.log10(np.mean(10 ** (mo[i0:i1] / 10))):.0f}")
    print("bar start: momentary max/mean LUFS\n  " + "  ".join(rows))
    print("peak dBFS", round(db(np.abs(mix).max()), 1))
    ba, bb = (float(x) for x in opt("--bal").split(",")) if opt("--bal") else (a, b)
    i0, i1 = int((ba - a) * SR), int((bb - a) * SR)
    lv = {s: db(P.rms(st[s][i0:i1])) for s in SECTIONS}
    ref = max(lv.values())
    print(f"stems {ba:g}..{bb:g}: " + "  ".join(f"{s} {lv[s]:.1f} ({lv[s] - ref:+.1f})" for s in SECTIONS),
          " mix", round(db(P.rms(mix[i0:i1])), 1))
    v, vsr = sf.read(VOICE, dtype="float32", start=int(a * SR), stop=int(b * SR))
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    mb, vb = band(mix), band(v[:len(mix)])
    for s0, s1, sid in T.spoken():
        if s1 <= a or s0 >= b:
            continue
        j0, j1 = int((max(s0, a) - a) * SR), int((min(s1, b) - a) * SR)
        v_db = db(P.rms(vb[j0:j1]))
        hop = int(0.4 * SR)
        ms = [db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])) for j in range(j0, j1 - hop + 1, hop)
              if db(P.rms(vb[j:j + hop])) > v_db - 15]
        m = v_db - db(P.rms(mb[j0:j1]))
        flag = "" if m >= 18 else "  <-- under 18"
        print(f"voice {sid} {s0:.2f}-{s1:.2f}: margin {m:.1f} dB, least window {min(ms) if ms else float('nan'):.1f}{flag}")
    print("clicks:", P.clicks(mix, [n["start"] - a for n in o.notes if n["x"].get("cue") == "c3"]))
    os.makedirs(TMP, exist_ok=True)
    marks = [(s0 - a, "v") for s0, s1, _ in T.spoken() if a <= s0 < b]
    P.spectrogram(mix, os.path.join(TMP, name + ".png"), f"c3 {a:g} to {b:g} s  (v = a sentence begins)", marks)
    if "--wav" in argv:
        sf.write(os.path.join(TMP, name + ".wav"), mix, SR, subtype="FLOAT")
    return st, mix


if __name__ == "__main__":
    main(sys.argv[1:])
