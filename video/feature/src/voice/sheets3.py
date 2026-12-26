"""Pictures of every cut, for looking at (nobody on the crew can hear).

Run from video/feature/, after record3.py:   out/venv/bin/python src/voice/sheets3.py
Reads   out/vo3/lines.json, out/vo3/lines/*.wav
Writes  out/stills/voice3/<line>.png        the whole line: waveform, level, spectrogram, words, pieces, cuts
        out/stills/voice3/<line>_cuts.png   each cut between pieces, 0.3 s either side: where one piece is let go
                                            (solid red) and where the next is picked up (dashed red); green = the
                                            voice's own pause, orange = a dip with no pause
        out/stills/voice3/ends.png          the last 0.35 s of every line: is anything left after the last sound?
"""
import json
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
VO3 = os.path.join(ROOT, "out", "vo3")
OUT = os.path.join(ROOT, "out", "stills", "voice3")
SR = 48000


def level(y, ms=5):
    fr = int(SR * ms / 1000)
    n = len(y) // fr
    p = (y[:n * fr].reshape(n, fr) ** 2).mean(1)
    return np.arange(n) * ms / 1000 + ms / 2000, 10 * np.log10(p / p.max() + 1e-14)


def panel(axw, axl, axs, y, r, t0, t1, cuts):
    t = np.arange(len(y)) / SR
    axw.plot(t, y, lw=0.4, color="k")
    tl, db = level(y)
    axl.plot(tl, db, lw=0.8, color="k")
    axl.set_ylim(-80, 0)
    axl.axhline(-42, color="r", lw=0.5)
    f, tt, S = signal.spectrogram(y, SR, nperseg=512, noverlap=448)
    k = (tt >= t0 - 0.05) & (tt <= t1 + 0.05)
    axs.pcolormesh(tt[k], f[:110], 10 * np.log10(S[:110][:, k] + 1e-14), vmin=-115, vmax=-35, cmap="magma", shading="auto")
    top = np.abs(y).max()
    for w, a, b in r["words"]:
        if t0 - 0.2 <= a <= t1:
            axw.axvline(a, color="c", lw=0.5)
            axw.text(max(a, t0), top * 0.82, w, fontsize=8, color="b", clip_on=True)
    for c in cuts:
        for ax in (axw, axl):
            ax.axvspan(c["quiet_from"], c["quiet_to"], color="g" if c["kind"] == "pause" else "orange", alpha=0.3)
            ax.axvline(c["out"], color="r", lw=1)
            ax.axvline(c["in"], color="r", lw=1, ls="--")
    for ax in (axw, axl, axs):
        ax.set_xlim(t0, t1)


def main():
    os.makedirs(OUT, exist_ok=True)
    doc = json.load(open(os.path.join(VO3, "lines.json")))
    for r in doc["lines"]:
        if len(r["pieces"]) < 2:
            continue
        y, _ = sf.read(os.path.join(VO3, r["file"]), dtype="float64")
        pc = [c for c in r["cuts"] if c["between_pieces"]]
        fig, ax = plt.subplots(3, 1, figsize=(19, 8), sharex=True, gridspec_kw={"height_ratios": [1, 1, 2]})
        panel(ax[0], ax[1], ax[2], y, r, 0, r["duration"], pc)
        ax[0].set_title(f"{r['id']}  speed {r['speed']}  sent: {r['say']}", fontsize=10)
        plt.tight_layout()
        plt.savefig(os.path.join(OUT, r["id"] + ".png"), dpi=70)
        plt.close()
        fig, ax = plt.subplots(3, len(pc), figsize=(4.6 * len(pc), 7), squeeze=False, gridspec_kw={"height_ratios": [1, 1, 2]})
        for j, c in enumerate(pc):
            m = (c["out"] + c["in"]) / 2
            panel(ax[0][j], ax[1][j], ax[2][j], y, r, m - 0.3, m + 0.3, [c])
            ax[0][j].set_title(f"{c['after']} | {c['before']}\n{c['kind']} {(c['quiet_to'] - c['quiet_from']) * 1000:.0f} ms, {c['level_db']} dB", fontsize=9)
        plt.tight_layout()
        plt.savefig(os.path.join(OUT, r["id"] + "_cuts.png"), dpi=70)
        plt.close()
    rows = 6
    cols = int(np.ceil(len(doc["lines"]) / rows))
    fig, ax = plt.subplots(rows, cols, figsize=(2.1 * cols, 1.7 * rows), squeeze=False)
    for i, r in enumerate(doc["lines"]):
        y, _ = sf.read(os.path.join(VO3, r["file"]), dtype="float64")
        a = ax[i % rows][i // rows]
        tl, db = level(y)
        k = tl >= r["duration"] - 0.35
        a.plot(tl[k] - r["duration"], db[k], lw=0.8, color="k")
        a.set_ylim(-80, 0)
        a.axhline(-42, color="r", lw=0.4)
        a.set_title(f"{r['id']} …{r['words'][-1][0]}", fontsize=7)
        a.tick_params(labelsize=5)
    for j in range(len(doc["lines"]), rows * cols):
        ax[j % rows][j // rows].axis("off")
    plt.tight_layout()
    plt.savefig(os.path.join(OUT, "ends.png"), dpi=75)
    plt.close()


if __name__ == "__main__":
    main()
