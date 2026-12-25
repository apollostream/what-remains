#!/usr/bin/env python3
"""The score for the used-car film: 157.5 seconds, synthesised from scratch with numpy and scipy.

    python3 video/score.py video/out/score.wav

A five-second prelude sits under the title card; times below count from the end of it, as the film's own clock does.
96 beats a minute, so a bar is 2.5 seconds and the film's events fall on bar lines:
bar 0 cold open; 4 the hundred cars; 12 the clue; 15 the cars are struck out (37.5 s); 18 the cars become the river;
23 clue two closes (57.5 s); 29 clue three (72.5 s); 32 the verdict (80 s, D minor turns to D major);
37 a breath; 38 the real page, with a steady pulse; 48 six questions, a bar and a stab for each; 54 the quotation; 57 the title; 61 the end.
Everything is seeded, so the file is the same on every run.
"""
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt

SR, BPM = 44100, 96
BEAT, BAR, LEAD = 60 / BPM, 240 / BPM, 5.0
DUR = LEAD + 152.5
N = int(SR * DUR)
rng = np.random.default_rng(20261224)
XF = 1.2                        # seconds over which one bar's pad hands over to the next
mix = np.zeros((N, 2))          # dry
wet = np.zeros((N, 2))          # sent to the reverb


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def put(sig, t0, pan=0.0, gain=1.0, send=0.3):
    i = int((t0 + LEAD) * SR)
    if i >= N or i < 0:
        return
    sig = sig[: N - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    mix[i:i + len(sig), 0] += sig * l
    mix[i:i + len(sig), 1] += sig * r
    wet[i:i + len(sig), 0] += sig * l * send
    wet[i:i + len(sig), 1] += sig * r * send


def env(n, a, r):
    e = np.ones(n)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    e[:na] = np.linspace(0, 1, na) ** 2
    e[n - nr:] *= np.linspace(1, 0, nr) ** 2
    return e


def pad(m, dur, bright=5):
    """A soft string-like tone: three detuned voices, a few harmonics, slow in and out."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for det in (-0.07, 0.0, 0.08):
        f = hz(m + det)
        for k in range(1, bright + 1):
            out += np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6.28)) / k ** 1.7
    x = int(XF * SR)                                  # linear in and out, so overlapping bars sum to a steady level
    e = np.ones(n); e[:x] = np.linspace(0, 1, x); e[n - x:] = np.linspace(1, 0, x)
    return out * e / 3


def pluck(m, dur=1.6, bright=6):
    """A bell-like pluck: harmonics that die faster the higher they are."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(m)
    out = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.2 + 1.9 * k)) / k ** 1.2 for k in range(1, bright + 1))
    out[: int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))
    return out


def bass(m, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(m)
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t)) * env(n, .02, min(.5, dur * .4))


def kick(depth=1.0):
    n = int(.5 * SR)
    t = np.arange(n) / SR
    f = 44 + 95 * np.exp(-t * 26)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5) * depth


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def band(sig, lo, hi):
    return sosfilt(butter(2, [lo, hi], btype="band", fs=SR, output="sos"), sig)


def hat():
    n = int(.09 * SR)
    return band(noise(.09), 6500, 14000) * np.exp(-np.arange(n) / SR * 55)


def riser(dur):
    """Air that grows toward a gate."""
    n = int(dur * SR)
    x = np.linspace(0, 1, n)
    air = band(noise(dur), 900, 7000) * x ** 2.6
    tone = np.sin(2 * np.pi * np.cumsum(hz(50) * 2 ** (x * 1.0)) / SR) * x ** 3 * .25
    return air * .5 + tone


def impact(size=1.0):
    """The gate closing: a low drop, a thud of noise and a long tail."""
    n = int(3.2 * SR)
    t = np.arange(n) / SR
    low = np.sin(2 * np.pi * np.cumsum(34 + 60 * np.exp(-t * 9)) / SR) * np.exp(-t * 1.9)
    thud = sosfilt(butter(2, 900, btype="low", fs=SR, output="sos"), noise(3.2)) * np.exp(-t * 9) * 1.4
    air = band(noise(3.2), 2500, 9000) * np.exp(-t * 2.6) * .22
    return (low + thud + air) * size


# ---------- harmony: one chord a bar ----------
CH = {  # name: (bass note, pad notes, arpeggio notes)
    "Dm": (38, [50, 57, 62, 65], [62, 65, 69, 74, 77]),
    "Bb": (34, [46, 53, 58, 62], [58, 62, 65, 70, 74]),
    "F":  (41, [53, 57, 60, 65], [60, 65, 69, 72, 77]),
    "C":  (36, [48, 55, 60, 64], [60, 64, 67, 72, 76]),
    "Gm": (31, [43, 50, 58, 62], [58, 62, 67, 70, 74]),
    "A":  (33, [45, 52, 57, 61], [57, 61, 64, 69, 73]),
    "D":  (38, [50, 57, 62, 66], [62, 66, 69, 74, 78]),
    "G":  (31, [43, 50, 59, 62], [59, 62, 67, 71, 74]),
    "Bm": (35, [47, 54, 59, 62], [59, 62, 66, 71, 74]),
    "A4": (33, [45, 52, 57, 62], [57, 62, 64, 69, 74]),   # A with a suspended fourth
}
BARS = (["Dm"] * 4                                   # 0-3   cold open
        + ["Dm", "Bb", "F", "C", "Dm", "Bb", "F", "C"]   # 4-11  a hundred cars, and what they might be
        + ["Dm", "Bb", "A"]                          # 12-14 the clue arrives
        + ["Gm", "Bb", "C"]                          # 15-17 the cars are struck out
        + ["F", "C", "Dm"]                           # 18-20 the cars become the river
        + ["F", "C"]                                 # 21-22 not every clue is bad news
        + ["F", "C", "Bb"]                           # 23-25 clue two lands, gently
        + ["Dm", "Bb", "A"]                          # 26-28 clue three approaches
        + ["Dm", "Gm", "A"]                          # 29-31 clue three lands
        + ["D", "G", "Bm", "G", "A4"]                # 32-36 the verdict, in the major
        + ["G"]                                      # 37    a breath: "this is the instrument"
        + ["D", "A", "Bm", "G"]                      # 38-41 turn the dials
        + ["D", "A", "G"]                            # 42-44 read what remains
        + ["Bm", "G", "A"]                           # 45-47 know what to ask next
        + ["D", "G", "A", "Bm", "G", "A"]            # 48-53 six questions, a bar each
        + ["G", "Bm", "A4"]                          # 54-56 the quotation
        + ["D", "G", "D", "D"])                      # 57-60 the title, and out
assert len(BARS) == 61


def level(bar, table):
    """Piecewise level by bar: table is [(first bar, level), ...]."""
    v = 0.0
    for b, x in table:
        if bar >= b:
            v = x
    return v


PAD = [(0, .10), (2, .16), (4, .24), (12, .30), (15, .36), (18, .30), (23, .32), (26, .34), (29, .42), (32, .40), (37, .22), (38, .30), (48, .34), (54, .26), (57, .42), (60, .30)]
ARP = [(0, 0), (4, .15), (8, .19), (12, .22), (15, .30), (18, .26), (23, .28), (26, .30), (29, .36), (32, .30), (37, .10), (38, .30), (45, .32), (48, .36), (54, .0), (57, .24), (60, 0)]
BAS = [(0, 0), (4, .20), (15, .34), (18, .24), (23, .30), (26, .34), (29, .42), (32, .34), (37, 0), (38, .38), (54, .18), (57, .34), (60, 0)]
KIK = [(0, 0), (15, .50), (18, 0), (23, .40), (26, .45), (28, 0), (29, .62), (32, 0), (34, .30), (37, 0), (38, .52), (54, 0)]
HAT = [(0, 0), (15, .05), (18, .025), (21, 0), (23, .04), (26, .05), (28, 0), (29, .07), (32, 0), (34, .035), (37, 0), (38, .06), (54, 0)]
PATTERN = [0, 2, 1, 3, 2, 4, 3, 1]                   # which arpeggio note on each half-beat

for b, name in enumerate(BARS):
    t = b * BAR
    root, pads, arp = CH[name]
    for j, m in enumerate(pads):
        put(pad(m, BAR + XF, bright=4 if b < 32 else 6), t - XF / 2, pan=(-.5, .5, -.25, .25)[j], gain=level(b, PAD) * .5, send=.5)
    if level(b, BAS):
        put(bass(root, BAR * .98), t, gain=level(b, BAS) * .6, send=.05)
        if level(b, KIK):
            put(bass(root + 12, BEAT * .45), t + 2.5 * BEAT, gain=level(b, BAS) * .5, send=.05)
    if level(b, ARP):
        for s in range(8):
            if b < 12 and s % 2:                     # sparser at the start
                continue
            m = arp[PATTERN[(s + (b % 2) * 3) % 8]]
            vel = level(b, ARP) * (1.0 if s % 4 == 0 else .72) * rng.uniform(.9, 1.05)
            put(pluck(m), t + s * BEAT / 2 + rng.uniform(-.004, .004), pan=np.sin(b * 1.3 + s * .9) * .55, gain=vel, send=.45)
    if level(b, KIK):
        for beat in ((0, 1, 2, 3) if 38 <= b < 54 else (0, 2)):      # a steady four while the page is in use
            put(kick(), t + beat * BEAT, gain=level(b, KIK) * (1 if beat % 2 == 0 else .8), send=.02)
    if level(b, HAT):
        for s in range(8):
            put(hat(), t + s * BEAT / 2, pan=.3 if s % 2 else -.2, gain=level(b, HAT) * (1 if s % 2 else .55), send=.1)

# cold open: three lone notes, a question left hanging
for t, m, v in [(1.0, 74, .34), (3.4, 69, .26), (6.2, 77, .38), (7.45, 76, .24), (8.7, 74, .2)]:
    put(pluck(m, 3.0), t, pan=.15, gain=v, send=.8)

# the hundred cars arrive as a run of soft notes; then one note for each kind as it is named
for i in range(20):
    put(pluck([62, 65, 69, 72, 74, 77][i % 6] + (12 if i > 11 else 0), 1.2), 10.7 + i * .085, pan=-.7 + i * .07, gain=.09, send=.8)
for i, m in enumerate([74, 72, 69, 65]):
    put(pluck(m, 2.4), 17.5 + i * 1.25, pan=-.5 + i * .33, gain=.34, send=.7)

# the gates: air rising into each, then the close
for tw, size in [(37.5, .9), (57.5, .6), (72.5, 1.15)]:
    put(riser(2.5), tw - 2.5, gain=.22 * size, send=.5)
    put(impact(size), tw, gain=.62, send=.35)
    put(pluck(86, 2.5), tw + .02, pan=.4, gain=.14 * size, send=.9)

# the cars become the river: a rising run
for i, m in enumerate([65, 69, 72, 77, 81, 84, 89]):
    put(pluck(m, 2.2), 45.3 + i * .3125, pan=-.6 + i * .2, gain=.2, send=.85)

# the verdict: a slow line in the major
for t, m, v in [(80.0, 78, .34), (81.25, 81, .28), (82.5, 86, .34), (85.0, 83, .28), (86.25, 81, .26), (87.5, 78, .32), (90.0, 76, .26), (91.25, 74, .3)]:
    put(pluck(m, 3.2, bright=5), t, pan=-.1, gain=v, send=.8)

# the real page: a two-bar tune over the pulse, lifted when the dial is dragged
HOOK = [(0, 78), (1.5, 81), (2, 86), (3, 85), (4, 81), (5.5, 78), (6, 76), (7, 78)]
for start in (95.0, 100.0, 105.0, 112.5, 117.5):
    for beat, m in HOOK:
        put(pluck(m, 1.8, bright=5), start + beat * BEAT, pan=.2, gain=.2, send=.6)
put(riser(2.4), 92.6, gain=.14, send=.6)
put(impact(.6), 95.0, gain=.4, send=.3)

# six questions, a bar each: a bright chord and a shimmer on the cut, and a softer echo half a bar later
for i in range(6):
    t = 120.0 + i * BAR
    notes = CH[BARS[48 + i]][2]
    for m in notes[:4]:
        put(pluck(m + 12, 1.6, bright=7), t, pan=-.6 + i * .24, gain=.17, send=.55)
        put(pluck(m + 12, 1.0, bright=5), t + BAR / 2, pan=.6 - i * .24, gain=.07, send=.6)
    for j in range(5):                               # the sparks
        put(pluck(notes[(j * 2) % 5] + 24, .7, bright=3), t + .03 + j * .07, pan=-.8 + j * .4, gain=.06, send=.9)
    put(kick(), t, gain=.26, send=.03)
put(riser(1.25), 133.75, gain=.2, send=.6)
put(impact(.9), 135.0, gain=.5, send=.45)

# the quotation: the opening notes, alone again; then the title answers them
for t, m, v in [(135.7, 74, .32), (137.5, 71, .24), (139.4, 79, .3), (140.9, 76, .22),
                (142.5, 74, .36), (143.75, 78, .3), (145.0, 81, .34), (147.5, 86, .34), (149.5, 90, .2)]:
    put(pluck(m, 3.2, bright=5), t, pan=-.1, gain=v, send=.85)
put(impact(.7), 142.5, gain=.4, send=.4)

# the prelude, under the title card: a low D, a fifth opening above it, and one bell
for m, g0 in [(38, .15), (50, .08), (57, .07), (62, .05)]:
    put(pad(m, LEAD + 1.0, bright=3), -LEAD, pan=0, gain=g0, send=.6)
put(pluck(86, 4.0, bright=4), -4.4, pan=-.2, gain=.2, send=.95)
put(pluck(81, 4.0, bright=4), -2.6, pan=.2, gain=.14, send=.95)

# ---------- reverb, level, fades ----------
n_ir = int(3.0 * SR)
tt = np.arange(n_ir) / SR
out = mix.copy()
for c in range(2):
    ir = rng.standard_normal(n_ir) * np.exp(-tt * 2.1)
    ir = sosfilt(butter(1, 5200, btype="low", fs=SR, output="sos"), ir)
    ir[: int(.012 * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    out[:, c] += fftconvolve(wet[:, c], ir)[:N] * .55

out = sosfilt(butter(2, 28, btype="high", fs=SR, output="sos"), out, axis=0)
t = np.arange(N) / SR
out *= np.clip(t / .6, 0, 1)[:, None]
out *= np.clip((DUR - t) / 4.0, 0, 1)[:, None] ** 1.5
out /= np.max(np.abs(out)) / 1.5
out = np.tanh(out) / np.tanh(1.5) * 10 ** (-1.5 / 20)          # a soft limiter, peaking at -1 dB
path = sys.argv[1] if len(sys.argv) > 1 else "score.wav"
wavfile.write(path, SR, (out * 32767).astype(np.int16))
rms = lambda a, b: 20 * np.log10(np.sqrt(np.mean(out[int((a + LEAD) * SR):int((b + LEAD) * SR)] ** 2)) + 1e-9)
parts = [("prelude", -5, 0), ("open", 0, 10), ("cars", 10, 30), ("clue", 30, 45), ("river", 45, 80), ("verdict", 80, 92.5), ("page", 95, 120), ("questions", 120, 135), ("quote", 135, 142.5), ("title", 142.5, 150.5)]
print(f"wrote {path}: {DUR:.0f} s; level by section (dB): " + ", ".join(f"{n} {rms(a, b):.1f}" for n, a, b in parts))
