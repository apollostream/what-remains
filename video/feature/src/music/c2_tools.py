#!/usr/bin/env python3
"""c2_tools.py: listen to cue c2 (S04 to S06, 120 to 230 s) by measurement.

    out/venv/bin/python src/music/c2_tools.py              # balance, loudness curve, strike, seams; draws the curve
    out/venv/bin/python src/music/c2_tools.py --excerpts   # also write the two excerpts for the director
    out/venv/bin/python src/music/c2_tools.py --zoom 171 182   # a spectrogram of a few seconds

Reads out/music/cues/c2/ (render it first: render_score.py c2). Prints
  balance    the four stems in the held bars of the two belief chords against the shares of truth/facts.mjs
  loudness   momentary maximum of every half bar, and the voice's sentences beside it
  strike     where each stem's attack falls against 175.5, the level before and after, the decay
  voice      1 to 4 kHz, music against voice, per sentence (as check_cue.py), and the worst 400 ms window
and draws out/music/checks/c2_curve.png: loudness of the four stems over time with the sentences marked.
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
import themes as T                                            # noqa: E402
from orchestra import SECTIONS                                # noqa: E402

SR = T.SR
CUE = os.path.join(T.FEATURE, "out", "music", "cues", "c2")
CHECKS = os.path.join(T.FEATURE, "out", "music", "checks")
EXC = os.path.join(T.FEATURE, "out", "music", "excerpts")
VOICE = os.path.join(T.FEATURE, "out", "vo", "narration.wav")


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def load():
    meta = json.load(open(os.path.join(CUE, "meta.json")))
    st = {s: sf.read(os.path.join(CUE, s + ".wav"), dtype="float32")[0] for s in SECTIONS}
    return meta["t0"], st


def kweight(x):
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), x.astype(np.float64), axis=0)
    return k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)


def momentary(x, hop=0.1):
    """Momentary loudness (400 ms) every hop seconds: (times of window centres, LUFS)."""
    k = kweight(x)
    c = np.concatenate([[0.0], np.cumsum(np.sum(k ** 2, axis=1))])
    w, h = int(0.4 * SR), int(hop * SR)
    i = np.arange(0, len(x) - w, h)
    return (i + w / 2) / SR, -0.691 + 10 * np.log10(np.maximum((c[i + w] - c[i]) / w, 1e-14))


def balance(t0, st, a, b, share, label):
    lv = [10 * np.log10(np.mean(np.square(st[s][int((a - t0) * SR):int((b - t0) * SR)], dtype=np.float64)) + 1e-30)
          for s in SECTIONS]
    want = T.belief_targets(share)
    ref = lv[int(np.argmax(want))]
    got = [x - ref for x in lv]
    err = [g - w for g, w in zip(got, want)]
    print(f"balance {label} {a:.1f}-{b:.1f}: got " + " ".join(f"{g:6.1f}" for g in got) + "  want " +
          " ".join(f"{w:6.1f}" for w in want) + "  error " + " ".join(f"{e:+5.1f}" for e in err))
    return err


def main(argv):
    t0, st = load()
    mix = sum(st.values())
    sh0, sh1 = T.shares(0), T.shares(1)
    print("stems are (strings, brass, woodwinds, harp_keys_percussion); dB relative to the choir with the largest share")
    balance(t0, st, 139.0, 142.4, sh0, "S04 complete, before the ground")
    balance(t0, st, 142.5, 150.0, sh0, "S04 first cycle of R        ")
    balance(t0, st, 150.0, 160.0, sh0, "S04 second cycle            ")
    balance(t0, st, 139.0, 165.0, sh0, "S04 the whole chord         ")
    balance(t0, st, 178.5, 181.5, sh1, "S05 the decay               ")
    balance(t0, st, 181.5, 192.0, sh1, "S05 under N0503             ")
    balance(t0, st, 192.0, 202.5, sh1, "S05 under N0504             ")
    balance(t0, st, 179.0, 202.5, sh1, "S05 the whole chord         ")

    # ---- loudness by half bar
    tm, mo = momentary(mix)
    tm = tm + t0
    print("\nloudness: momentary maximum per half bar (LUFS); v = the voice sounds in it")
    row = []
    for k in range(int(120 / 1.25), int(232.5 / 1.25)):
        a, b = k * 1.25, (k + 1) * 1.25
        sel = (tm >= a) & (tm < b)
        if sel.any():
            row.append(f"{a:6.2f}:{mo[sel].max():5.1f}{'v' if T.speaking(a, b) else ' '}")
    for i in range(0, len(row), 8):
        print("  " + "  ".join(row[i:i + 8]))

    # ---- the strike
    ts = T.ev("m-strike")[0]
    i = int((ts - t0) * SR)
    print("\nstrike at", ts)
    for s in SECTIONS:
        x = np.abs(st[s]).max(axis=1)
        before = db(P.rms(st[s][i - int(0.4 * SR):i]))
        peak = db(x[i:i + int(0.5 * SR)].max())
        env = np.sqrt(np.convolve(x[i - 2400:i + int(0.3 * SR)] ** 2, np.ones(96) / 96, "same"))
        thr = max(10 ** ((before + 6) / 20) * 1.5, 10 ** ((peak - 14) / 20))
        on = np.argmax(env[2400:] > thr)
        print(f"  {s:<22} level in the 0.4 s before {before:6.1f} dBFS, peak after {peak:6.1f} dBFS, attack crosses peak-14 dB at +{1000 * on / SR:.0f} ms")
    sel = (tm >= ts - 0.2) & (tm < ts + 1.0)
    print(f"  momentary maximum at the strike {mo[sel].max():.1f} LUFS; per second after: " +
          " ".join(f"{mo[(tm >= ts + k) & (tm < ts + k + 1)].max():.1f}" for k in range(1, 7)))

    # ---- under the voice, worst sentences
    v, _ = sf.read(VOICE, dtype="float32", start=int(t0 * SR), stop=int(t0 * SR) + len(mix))
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    bp = butter(4, [1000.0, 4000.0], "band", fs=SR, output="sos")
    mb, vb = sosfilt(bp, mix.astype(np.float64), axis=0), sosfilt(bp, v.astype(np.float64), axis=0)
    print("\nvoice: 1 to 4 kHz margin per sentence at the stems' level (least 400 ms window)")
    worst = []
    for s0, s1, sid in T.spoken():
        if s1 <= 120 or s0 >= 230:
            continue
        a, b = int((s0 - t0) * SR), int((s1 - t0) * SR)
        vd = db(P.rms(vb[a:b]))
        hop = int(0.4 * SR)
        wins = [(db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])), (j / SR) + t0) for j in range(a, b - hop + 1, hop)
                if db(P.rms(vb[j:j + hop])) > vd - 15]
        m = vd - db(P.rms(mb[a:b]))
        lw = min(wins) if wins else (None, None)
        worst.append((m, sid, s0, lw))
    for m, sid, s0, lw in worst:
        flag = "  <-- under 18" if m < 18 else ""
        print(f"  {sid} {s0:7.2f}  {m:5.1f} dB   least window {lw[0]:5.1f} at {lw[1]:.1f}{flag}" if lw[0] is not None else f"  {sid} {m:5.1f}")

    # ---- the curve, drawn
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        fig, ax = plt.subplots(2, 1, figsize=(18, 8), sharex=True)
        cols = dict(strings="#338ced", brass="#e76624", woodwinds="#00a888", harp_keys_percussion="#d28e05")
        for s in SECTIONS:
            ts_, m_ = momentary(st[s], hop=0.2)
            ax[0].plot(ts_ + t0, m_, color=cols[s], lw=0.9, label=s)
        ax[0].plot(tm, mo, color="k", lw=1.2, label="mix")
        tv, mv = momentary(v, hop=0.2)
        ax[1].plot(tv + t0, mv, color="#888", lw=0.8, label="voice")
        ax[1].plot(tm, mo + T.MIX_GAIN_DB, color="k", lw=1.0, label="music at the mix gain")
        for a_ in ax:
            for s0, s1, sid in T.spoken():
                if 120 <= s0 < 232:
                    a_.axvspan(s0, s1, color="#ddd", alpha=0.6, lw=0)
            for k in range(48, 94):
                a_.axvline(k * 2.5, color="#bbb", lw=0.3)
            a_.set_xlim(128, 232)
            a_.grid(axis="y", lw=0.3)
            a_.legend(loc="upper right", fontsize=8)
        ax[0].set_ylim(-75, -15)
        ax[1].set_ylim(-70, -10)
        ax[0].set_ylabel("momentary LUFS, stems")
        ax[1].set_xlabel("film seconds (grey: the voice; lines: bars)")
        fig.tight_layout()
        fig.savefig(os.path.join(CHECKS, "c2_curve.png"), dpi=80)
    except ImportError:
        print("matplotlib not installed: no curve drawn")

    if "--zoom" in argv:
        a, b = float(argv[argv.index("--zoom") + 1]), float(argv[argv.index("--zoom") + 2])
        seg = mix[int((a - t0) * SR):int((b - t0) * SR)]
        marks = [(s0 - a, "v") for s0, s1, _ in T.spoken() if a <= s0 < b]
        P.spectrogram(seg, os.path.join(CHECKS, f"c2_zoom_{a:g}_{b:g}.png"), f"c2  {a:g} to {b:g} s", marks)

    if "--excerpts" in argv:
        os.makedirs(EXC, exist_ok=True)
        for name, a, b in (("c2_the_strike_170.5_to_181.5", 170.5, 181.5), ("c2_theme_W_216_to_227.5", 216.0, 227.5)):
            seg = mix[int((a - t0) * SR):int((b - t0) * SR)].astype(np.float64)
            fade = int(0.05 * SR)
            seg[:fade] *= np.linspace(0, 1, fade)[:, None]
            seg[-fade:] *= np.linspace(1, 0, fade)[:, None]
            g = 10 ** (T.MIX_GAIN_DB / 20)
            sf.write(os.path.join(EXC, name + "_film_level.wav"), (seg * g).astype(np.float32), SR, subtype="PCM_24")
            n = 10 ** (-3.0 / 20) / np.abs(seg).max()
            sf.write(os.path.join(EXC, name + "_raised.wav"), (seg * n).astype(np.float32), SR, subtype="PCM_24")
            print(f"excerpt {name}: film level (+{T.MIX_GAIN_DB:g} dB) and raised by {db(n):.1f} dB to peak at -3 dBFS")


if __name__ == "__main__":
    main(sys.argv[1:])
