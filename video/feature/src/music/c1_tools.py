#!/usr/bin/env python3
"""c1_tools.py: listen to cue c1 whole, by measurement, without assembling the 605 s stems.

    out/venv/bin/python src/music/c1_tools.py            # assemble 0 to 125 s, measure, draw
    out/venv/bin/python src/music/c1_tools.py --excerpts # also write the excerpts for the director

It sums the rendered cues c01 and c1 over 0 to 125 s exactly as render_score.assemble does (the same Ctx, the
derived rewind, the hard stop), writes out/tmp/c1/first_telling.wav, and prints
  loudness   momentary maximum per bar, against the plan's curve
  voice      the 1 to 4 kHz margin under every sentence of S01 to S03, rewind included
  stop       the level either side of 90.0 and 107.0, and that 90.0 to 107.0 is exactly zero
  rewind     level per half second, flutter (modulation near the grain rate), the D at the end
and draws spectrograms to out/music/checks/c1_*.png.
"""
import json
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
from orchestra import SECTIONS, detect_f0                     # noqa: E402

SR = T.SR
END = 125.0
TMP = os.path.join(T.FEATURE, "out", "tmp", "c1")
CHECKS = os.path.join(T.FEATURE, "out", "music", "checks")
EXC = os.path.join(T.FEATURE, "out", "music", "excerpts")


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def assemble():
    n = int(END * SR)
    stems = {s: np.zeros((n, 2), np.float32) for s in SECTIONS}
    mods = RS.load_cues()
    for cid in ("c01", "c1"):
        meta = os.path.join(RS.OUT, "cues", cid, "meta.json")
        if not os.path.exists(meta):
            continue
        a = int(round(json.load(open(meta))["t0"] * SR))
        for s in SECTIONS:
            x, _ = sf.read(os.path.join(RS.OUT, "cues", cid, s + ".wav"), dtype="float32")
            k = min(len(x), n - a)
            stems[s][a:a + k] += x[:k]
    ctx = RS.Ctx(stems, np.load(os.path.join(HERE, "hall.npy")))
    real_add = ctx.add

    def add(stem, t0, x):                                     # the window is shorter than the film
        k = min(len(x), n - int(round(t0 * SR)))
        real_add(stem, t0, x[:k])
    ctx.add = add
    mods["c1"].derive(ctx)
    fade = int(0.006 * SR)
    for t0, t1 in T.hard_stops():
        if t0 >= END:
            continue
        a, b = int(round(t0 * SR)), int(round(t1 * SR))
        for s in SECTIONS:
            stems[s][a - fade:a] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)[:, None]
            stems[s][a:b] = 0.0
    return sum(stems.values())


def momentary(mix):
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), mix.astype(np.float64), axis=0)
    k = k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)
    p = np.concatenate([[0.0], np.cumsum(np.sum(k ** 2, axis=1))])
    w = int(0.4 * SR)
    return -0.691 + 10 * np.log10(np.maximum((p[w:] - p[:-w]) / w, 1e-14)), w


def band(x, lo=1000.0, hi=4000.0):
    return sosfilt(butter(4, [lo, hi], "band", fs=SR, output="sos"), x.astype(np.float64), axis=0)


def main(argv):
    os.makedirs(TMP, exist_ok=True)
    mix = assemble()
    sf.write(os.path.join(TMP, "first_telling.wav"), mix, SR, subtype="FLOAT")
    mo, w = momentary(mix)
    print("bar: time  momentary max / mean LUFS")
    row = []
    for bar in range(5, 49):
        i0, i1 = int((bar - 1) * 2.5 * SR), int(bar * 2.5 * SR) - w
        row.append(f"{bar}:{(bar - 1) * 2.5:.1f} {mo[i0:i1].max():.0f}/{10 * np.log10(np.mean(10 ** (mo[i0:i1] / 10))):.0f}")
    for i in range(0, len(row), 8):
        print("   " + "   ".join(row[i:i + 8]))
    v, _ = sf.read(os.path.join(T.FEATURE, "out", "vo", "narration.wav"), dtype="float32", stop=int(END * SR))
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    mb, vb = band(mix), band(v)
    worst = 99.0
    for s0, s1, sid in T.spoken():
        if s0 >= END:
            break
        i0, i1 = int(s0 * SR), int(s1 * SR)
        v_db, m_db = db(P.rms(vb[i0:i1])), db(P.rms(mb[i0:i1]))
        hop = int(0.4 * SR)
        wins = [db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])) for j in range(i0, i1 - hop + 1, hop)
                if db(P.rms(vb[j:j + hop])) > v_db - 15]
        full = db(P.rms(v[i0:i1])) - db(P.rms(mix[i0:i1]))
        worst = min(worst, v_db - m_db)
        print(f"voice {sid} {s0:7.2f}-{s1:7.2f}  1-4 kHz margin {v_db - m_db:5.1f} dB  least 400 ms {min(wins) if wins else 0:5.1f}  "
              f"at mix gain {v_db - m_db - T.MIX_GAIN_DB:5.1f}  full band at mix gain {full - T.MIX_GAIN_DB:5.1f}")
    print(f"least sentence margin {worst:.1f} dB")
    # the stop
    a, b = int(90.0 * SR), int(107.0 * SR)
    print(f"stop: last 50 ms before 90.0 {db(P.rms(mix[a - int(0.056 * SR):a - int(0.006 * SR)])):.1f} dBFS; "
          f"90.0 to 107.0 max abs {np.abs(mix[a:b]).max():.1e}; first 50 ms after 107.0 {db(P.rms(mix[b:b + int(0.05 * SR)])):.1f} dBFS")
    # the rewind
    print("rewind, level per half second (dBFS rms):  " + "  ".join(
        f"{107 + 0.5 * i:.1f}:{db(P.rms(mix[int((107 + 0.5 * i) * SR):int((107.5 + 0.5 * i) * SR)])):.0f}" for i in range(26)))
    seg = mix[int(107.3 * SR):int(111.0 * SR)].mean(axis=1).astype(np.float64)
    env = np.abs(seg)
    env = sosfilt(butter(2, 80.0, "low", fs=SR, output="sos"), env)[::48]          # 1 kHz envelope
    spec = np.abs(np.fft.rfft((env - env.mean()) * np.hanning(len(env))))
    f = np.fft.rfftfreq(len(env), 1 / 1000.0)
    ref = np.sqrt(np.mean(spec[(f > 2) & (f < 60)] ** 2))
    pk = spec[(f > 28) & (f < 40)].max()
    print(f"rewind flutter: envelope peak in 28 to 40 Hz is {db(pk / ref):.1f} dB over the 2 to 60 Hz average")
    for t in (114.0, 114.6, 115.5, 117.0):
        x = mix[int(t * SR):int((t + 0.35) * SR)].mean(axis=1).astype(np.float64)
        f0 = detect_f0(x, SR, lo=150, hi=600)
        print(f"   pitch at {t}: {f0 and round(f0, 1)} Hz ({f0 and round(1200 * np.log2(f0 / T.hz(62)), 1)} cents from D4), "
              f"level {db(P.rms(x)):.1f} dBFS")
    print(P.clicks(mix[int(106.9 * SR):int(120 * SR)], [0.1]))
    os.makedirs(CHECKS, exist_ok=True)
    sp = [(s0, "v") for s0, _, _ in T.spoken()]
    for name, lo, hi in (("a_32_62", 32.0, 62.0), ("b_62_92", 62.0, 92.0), ("c_105_121", 105.0, 121.0)):
        P.spectrogram(mix[int(lo * SR):int(hi * SR)], os.path.join(CHECKS, f"c1_{name}.png"),
                      f"c1  {lo:g} to {hi:g} s   (v = a sentence begins)", [(t - lo, m) for t, m in sp if lo <= t < hi])
    if "--excerpts" in argv:
        os.makedirs(EXC, exist_ok=True)
        gain = 10 ** (T.MIX_GAIN_DB / 20)
        for name, lo, hi in (("c1_violins_enter_second_statement_40.0_to_50.0", 40.0, 50.0),
                             ("c1_the_years_cadence_and_cut_80.0_to_90.5", 80.0, 90.5),
                             ("c1_rewind_and_first_D_106.5_to_119.5", 106.5, 119.5)):
            a, b = int(lo * SR), int(hi * SR)
            x = mix[a:b] * gain
            sf.write(os.path.join(EXC, name + "_music.wav"), x, SR, subtype="PCM_24")
            sf.write(os.path.join(EXC, name + "_with_voice.wav"), x + v[a:b], SR, subtype="PCM_24")
            print("excerpt", name, f"music peak {db(np.abs(x).max()):.1f} dBFS, momentary max {mo[a:b - w].max() + T.MIX_GAIN_DB:.1f} LUFS "
                  f"(at the mix gain of +{T.MIX_GAIN_DB:g} dB; _with_voice adds narration.wav as it is)")

if __name__ == "__main__":
    main(sys.argv[1:])
