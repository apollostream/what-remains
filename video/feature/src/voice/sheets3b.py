"""Pictures of the lines recorded again after the draft 2 jury, for looking at (nobody on the crew can hear).

Run from video/feature/, after record3b.py:   out/venv/bin/python src/voice/sheets3b.py
Writes  out/stills/voice4/<line>.png   the new clip over the clip it replaces: level, pitch, words
        out/stills/voice4/ends.png     the last 0.35 s of each new clip beside the last 0.35 s of the unchanged line after it
"""
import json, os, sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "casting"))
import measure  # noqa: E402  the casting director's pitch tracker
VO = os.path.join(ROOT, "out", "vo3"); OUT = os.path.join(ROOT, "out", "stills", "voice4"); SR = 48000
os.makedirs(OUT, exist_ok=True)
doc = json.load(open(os.path.join(VO, "lines.json")))
old = {r["id"]: r for r in json.load(open(os.path.join(VO, "prev", "lines.before-jury2.json")))["lines"]}
ids = doc["summary"]["recorded_again_after_the_draft_2_jury"]
by = {r["id"]: r for r in doc["lines"]}
order = [r["id"] for r in doc["lines"]]

def level(y, ms=5):
    fr = int(SR * ms / 1000); n = len(y) // fr
    p = (y[:n * fr].reshape(n, fr) ** 2).mean(1)
    return np.arange(n) * ms / 1000 + ms / 2000, 10 * np.log10(p / p.max() + 1e-14)

def pitch(y):
    f0 = np.asarray(measure.f0_track(y.astype(np.float64), SR)[0])
    return np.arange(len(f0)) * 0.010 + 0.020, f0

for i in ids:
    fig, ax = plt.subplots(4, 1, figsize=(16, 8), sharex=True)
    tmax = max(by[i]["duration"], old[i]["duration"])
    for k, (r, fp, name) in enumerate(((by[i], os.path.join(VO, "lines", i + ".wav"), "now"), (old[i], os.path.join(VO, "prev", i + ".wav"), "was"))):
        y, _ = sf.read(fp, dtype="float32")
        tl, db = level(y)
        a, b = ax[2 * k], ax[2 * k + 1]
        a.plot(tl, db, lw=0.7, color="k"); a.set_ylim(-70, 0); a.set_ylabel(f"{name}: level dB")
        tp, f0 = pitch(y)
        b.plot(tp, f0, ".", ms=2, color="tab:blue"); b.set_ylim(60, 220); b.set_ylabel("pitch Hz")
        b.axhline(r["f0_med_hz"], color="tab:blue", lw=0.5, ls=":")
        for w, s, e in r["words"]:
            a.axvline(s, color="tab:red", lw=0.4); a.text(s, -4, w, fontsize=7, rotation=60, va="top")
        for s in r["sentences"]:
            a.axvspan(s["start"], s["end"], color="tab:green", alpha=0.07)
        a.set_title(f"{i} {name}: {r['text']}  [{r['duration']:.2f} s, median {r['f0_med_hz']} Hz, last {r['f0_last_hz']} Hz]", fontsize=9, loc="left")
    ax[0].set_xlim(0, tmax)
    fig.tight_layout(); fig.savefig(os.path.join(OUT, i + ".png"), dpi=80); plt.close(fig)

fig, ax = plt.subplots(2, len(ids), figsize=(3.4 * len(ids), 5), sharey=True)
for c, i in enumerate(ids):
    nxt = next(j for j in order[order.index(i) + 1:] if j not in ids)
    for rrow, j in enumerate((i, nxt)):
        y, _ = sf.read(os.path.join(VO, "lines", j + ".wav"), dtype="float32")
        y = y[-int(0.35 * SR):]
        tl, db = level(np.concatenate([y]), ms=2)
        full, _ = sf.read(os.path.join(VO, "lines", j + ".wav"), dtype="float32")
        pk = (full ** 2).reshape(-1)[: len(full) // 240 * 240].reshape(-1, 240).mean(1).max()
        fr = 96; n = len(y) // fr
        p = (y[:n * fr].reshape(n, fr) ** 2).mean(1)
        ax[rrow, c].plot(np.arange(n) * 0.002 - 0.35, 10 * np.log10(p / pk + 1e-14), lw=0.8, color="k")
        ax[rrow, c].set_ylim(-90, 0); ax[rrow, c].set_title(f"{j} ({'new' if rrow == 0 else 'unchanged'}): ...{by[j]['text'][-22:]}", fontsize=8)
fig.tight_layout(); fig.savefig(os.path.join(OUT, "ends.png"), dpi=80); plt.close(fig)
print("wrote", OUT)
