#!/usr/bin/env python3
"""check_gaps.py: ruling 44, "the score does not drop out". The build fails on a gap.

    out/venv/bin/python src/music/check_gaps.py                 # the four stems summed; exit 1 on any gap
    out/venv/bin/python src/music/check_gaps.py some.wav        # any stereo 48 kHz file on the film clock
    out/venv/bin/python src/music/check_gaps.py --json out.json # also write every number

What is a gap. The summed music (out/music/stems/{strings,brass,woodwinds,harp_keys_percussion}.wav, as rendered,
before the mixer's gain) is measured in 100 ms steps. A step is SOUNDING if its level over that 100 ms is at
or above FLOOR_DB (-60 dBFS RMS over both channels; the mixer adds about 6 dB, and the film's room tone lies
near there). A GAP is a run of steps that are not sounding, longer than the tolerance in
src/edit/silences.json (1.5 s), after the named silences have been taken out of it: the part of a quiet run
that lies inside a named silence is allowed, what lies outside must itself be no longer than the tolerance.
The momentary loudness (400 ms, K-weighted) is reported for the quietest places but does not decide: a window
of 400 ms would hide the first 0.3 s of every hole.

Also checked, because they are the same promise seen from the other side:
  zero     the digital_zero silences: every sample of every stem is exactly 0.0
  named    in each dramatic silence, how loud the music still is (the orchestra plays nothing new there: only
           reverberation may be heard, and it must have fallen under -45 dBFS by the silence's last second)
  thin     the passages silences.json calls thin ("one held sound that must still be heard"): the quietest
           second of each must stand at or above THIN_DB (-52 dBFS), i.e. clearly sounding, not a release
  edges    the music's first sound after each named silence comes within the tolerance of the silence's end

Exit status 0 only if there is no gap, the zeros are zero, and the thin passages sound.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
FEATURE = os.path.dirname(os.path.dirname(HERE))
STEMS = os.path.join(FEATURE, "out", "music", "stems")
SECTIONS = ("strings", "brass", "woodwinds", "harp_keys_percussion")
SILENCES = os.path.join(FEATURE, "src", "edit", "silences.json")
SR = 48000
STEP_S = 0.1
FLOOR_DB = -60.0          # RMS of a 100 ms step, as rendered
THIN_DB = -52.0           # the quietest second of a named thin passage
NAMED_TAIL_DB = -45.0     # reverberation left in the last second of a dramatic silence


def db(p):
    return 10 * np.log10(np.maximum(p, 1e-20))


def load(path=None):
    if path:
        x, sr = sf.read(path, dtype="float32", always_2d=True)
        assert sr == SR, f"{path}: {sr} Hz"
        return x, {os.path.basename(path): x}
    stems = {}
    mix = None
    for s in SECTIONS:
        x, sr = sf.read(os.path.join(STEMS, s + ".wav"), dtype="float32", always_2d=True)
        assert sr == SR
        stems[s] = x
        mix = x.astype(np.float32).copy() if mix is None else mix + x
    return mix, stems


def levels(mix):
    """Per 100 ms step: RMS dBFS of the step; K-weighted loudness of the 400 ms ending with the step."""
    h = int(STEP_S * SR)
    n = len(mix) // h
    rms = np.empty(n)
    kp = np.empty(n)
    k1 = butter(2, 38.0, "high", fs=SR, output="sos")
    k2 = butter(2, 1500.0, "high", fs=SR, output="sos")
    z1 = np.zeros((k1.shape[0], 2, mix.shape[1]))
    z2 = np.zeros((k2.shape[0], 2, mix.shape[1]))
    block = 400 * h
    for a in range(0, n * h, block):
        x = mix[a:a + block].astype(np.float64)
        m = len(x) // h
        rms[a // h:a // h + m] = (x[:m * h] ** 2).reshape(m, h, -1).mean(axis=(1, 2))
        k, z1 = sosfilt(k1, x, axis=0, zi=z1)
        hh, z2 = sosfilt(k2, k, axis=0, zi=z2)
        e = ((k + 0.58 * hh) ** 2).sum(axis=1)
        kp[a // h:a // h + m] = e[:m * h].reshape(m, h).mean(axis=1)
    k400 = np.convolve(kp, np.ones(4) / 4, mode="full")[:n]
    k400[:3] = np.cumsum(kp[:3]) / np.arange(1, 4)
    return db(rms), -0.691 + db(k400)


def runs(mask):
    """[(i0, i1)) runs of True."""
    d = np.diff(np.concatenate([[0], mask.astype(np.int8), [0]]))
    return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))


def subtract(a, b, named):
    """The parts of [a, b] outside every named silence."""
    parts = [(a, b)]
    for s in named:
        nxt = []
        for p0, p1 in parts:
            if s["t1"] <= p0 or s["t0"] >= p1:
                nxt.append((p0, p1))
                continue
            if p0 < s["t0"]:
                nxt.append((p0, s["t0"]))
            if p1 > s["t1"]:
                nxt.append((s["t1"], p1))
        parts = nxt
    return parts


def check(path=None, quiet=False):
    sil = json.load(open(SILENCES))
    tol = float(sil.get("tolerance_s", 1.5))
    film = float(sil["film_seconds"])
    named = sil["silences"]
    mix, stems = load(path)
    say = (lambda *a: None) if quiet else print
    res = dict(file=path or STEMS, film_seconds=film, tolerance_s=tol, floor_db=FLOOR_DB, problems=[])
    if abs(len(mix) / SR - film) > 1.0 / 24:
        res["problems"].append(f"the music is {len(mix) / SR:.3f} s long; the film is {film:g} s")
    rms, mom = levels(mix)
    sounding = rms >= FLOOR_DB
    n = len(sounding)

    # ---- gaps
    gaps, shorter = [], []
    for i0, i1 in runs(~sounding):
        a, b = i0 * STEP_S, i1 * STEP_S
        for p0, p1 in subtract(a, b, named):
            if p1 - p0 > tol + 1e-9:
                gaps.append(dict(t0=round(p0, 2), t1=round(p1, 2), seconds=round(p1 - p0, 2)))
            elif p1 - p0 >= 0.2:
                shorter.append(dict(t0=round(p0, 2), t1=round(p1, 2), seconds=round(p1 - p0, 2)))
    res["gaps"], res["shorter_dips"] = gaps, shorter
    say(f"ruling 44: {path or 'the four stems summed'}; {film:g} s; a gap is more than {tol:g} s under "
        f"{FLOOR_DB:g} dBFS outside the {len(named)} named silences")
    for g in gaps:
        say(f"  GAP  {g['t0']:8.2f} to {g['t1']:8.2f}  {g['seconds']:.2f} s")
        res["problems"].append(f"gap of {g['seconds']} s at {g['t0']}")
    say(f"  gaps: {len(gaps)}")
    for g in shorter:
        say(f"  dip (allowed) {g['t0']:8.2f} to {g['t1']:8.2f}  {g['seconds']:.2f} s")

    # ---- the quietest second outside the named silences, by 20 s stretch (so a thin place is seen before it is a gap)
    one = np.convolve(10 ** (rms / 10), np.ones(10) / 10, mode="valid")          # 1 s power, window starting at step i
    tt = np.arange(len(one)) * STEP_S
    inside = np.zeros(len(one), bool)
    for s in named:
        inside |= (tt + 1.0 > s["t0"]) & (tt < s["t1"])
    q = np.where(inside, np.inf, one)
    worst = np.argsort(q)[:400]
    picked = []
    for i in worst:
        if all(abs(tt[i] - p[0]) > 5.0 for p in picked):
            picked.append((float(tt[i]), float(db(q[i])), float(mom[min(n - 1, i + 9)])))
        if len(picked) == 8:
            break
    res["quietest_seconds"] = [dict(t=round(t, 1), db=round(v, 1), momentary_lufs=round(m, 1)) for t, v, m in picked]
    say("  the quietest seconds outside the named silences: " + ", ".join(f"{t:.1f} s {v:.1f} dBFS ({m:.1f} LUFS)" for t, v, m in picked))

    # ---- zero
    res["zero"] = []
    for s in named:
        if s["kind"] != "digital_zero":
            continue
        a, b = s["sample0_48k"], s["sample1_48k"]
        peak = max(float(np.abs(x[a:b]).max()) for x in stems.values())
        res["zero"].append(dict(id=s["id"], t0=s["t0"], t1=s["t1"], largest_sample=peak))
        say(f"  zero  {s['id']:<24} {s['t0']:8.3f} to {s['t1']:8.3f}  largest sample {peak!r}")
        if peak != 0.0:
            res["problems"].append(f"{s['id']} is not digital zero in the music (largest sample {peak})")

    # ---- named dramatic silences: what is left in them, and when the music comes back
    res["named"] = []
    for s in named:
        i0, i1 = int(round(s["t0"] / STEP_S)), min(n, int(round(s["t1"] / STEP_S)))
        seg = rms[i0:i1]
        last = float(db(np.mean(10 ** (rms[max(i0, i1 - 10):i1] / 10)))) if i1 > i0 else -200.0
        after = np.where(sounding[i1:])[0]
        back = None if not len(after) else round(float(after[0] * STEP_S), 2)
        row = dict(id=s["id"], kind=s["kind"], t0=s["t0"], t1=s["t1"], loudest_100ms_db=round(float(seg.max()), 1) if len(seg) else None,
                   last_second_db=round(last, 1), music_back_after_s=back)
        res["named"].append(row)
        say(f"  named {s['id']:<24} {s['kind']:<12} loudest 100 ms {row['loudest_100ms_db']:7.1f} dBFS; last second {last:7.1f}; "
            f"music back {back} s after it ends")
        if s["kind"] == "dramatic" and last > NAMED_TAIL_DB:
            res["problems"].append(f"{s['id']}: the music is still at {last:.1f} dBFS in the silence's last second")
        joined = any(abs(o["t0"] - s["t1"]) < 1e-6 for o in named)                 # the next named silence begins where this ends
        if not joined and (back is None and s["t1"] < film - tol or (back is not None and back > tol)):
            res["problems"].append(f"{s['id']}: the music is not back within {tol:g} s of the silence's end")

    # ---- thin passages
    res["thin"] = []
    for s in sil.get("thin", []):
        i0, i1 = int(round(s["t0"] / STEP_S)), int(round(s["t1"] / STEP_S)) - 10
        seg = one[i0:max(i0 + 1, i1)]
        j = int(np.argmin(seg))
        v = float(db(seg[j]))
        res["thin"].append(dict(id=s["id"], t0=s["t0"], t1=s["t1"], quietest_second_db=round(v, 1), at=round((i0 + j) * STEP_S, 1)))
        say(f"  thin  {s['id']:<24} {s['t0']:8.3f} to {s['t1']:8.3f}  quietest second {v:6.1f} dBFS at {(i0 + j) * STEP_S:.1f}")
        if v < THIN_DB:
            res["problems"].append(f"thin passage {s['id']}: its quietest second is {v:.1f} dBFS (at {(i0 + j) * STEP_S:.1f}), under {THIN_DB:g}")

    res["ok"] = not res["problems"]
    for p in res["problems"]:
        say("  FAIL:", p)
    say("check_gaps:", "PASS" if res["ok"] else f"FAIL ({len(res['problems'])})")
    return res


def main(argv):
    out = None
    if "--json" in argv:
        i = argv.index("--json")
        out = argv[i + 1]
        argv = argv[:i] + argv[i + 2:]
    res = check(argv[0] if argv else None)
    out = out or os.path.join(FEATURE, "out", "music", "checks", "gaps.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(res, open(out, "w"), indent=1)
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
