"""tighten6.py : draft 6 preview. Applies src/edit/tighten6.json (trims in whole bars, one voice line moved, the app
sequence after the credits) to what already exists: the lossless half-size chunks of draft 5 and its mix. Only the
frames of the three new joins are rendered. Nothing in src/events.json, the lock or the score is touched: this is a
proof for the owner's eye and ear before the lock is rebuilt for the full-size render.

Run from video/feature/:
    out/venv/bin/python src/edit/tighten6.py timeline     write out/render/draft6.timeline.json
    node tools/render.cjs --scale 0.5 --timeline out/render/draft6.timeline.json --out out/render/draft6 --from F --to T   (the joins; printed by `timeline`)
    out/venv/bin/python src/edit/tighten6.py sound        write out/mix/mix6_preview.wav
    out/venv/bin/python src/edit/tighten6.py picture      cut the picture and marry it: out/what-remains-draft6-preview.mp4
"""
import glob
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
FPS, SR = 24, 48000
SPEC = json.load(open(os.path.join(HERE, sys.argv[2] if len(sys.argv) > 2 else "tighten6.json")))   # tighten7.json: the same cut on mix 5
P = lambda f: os.path.join(ROOT, f)
fr = lambda t: int(round(t * FPS))

PIC_CUTS = sorted(tuple(t["picture"]) for t in SPEC["trims"])
SND_CUTS = sorted(tuple(t["sound"]) for t in SPEC["trims"])
END = SPEC["story_end"]
CUT_S = sum(b - a for a, b in PIC_CUTS)
blocks = {b["block"]: b for b in SPEC["order_after_story"]}
CRED, LAST, APP = blocks["credits"]["old"], blocks["last card"]["old"], blocks["app"]["old"]
TAIL = blocks["tail"]["seconds"]
T_CRED = END - CUT_S                       # new clock
T_LAST = T_CRED + CRED[1] - CRED[0]
T_APP = T_LAST + LAST[1] - LAST[0]
T_TAIL = T_APP + APP[1] - APP[0]
T_END = T_TAIL + TAIL
assert abs(T_END - SPEC["seconds"]) < 1e-9, T_END
# the new joins, rendered by the engine: (new first frame, frames)
JOINS = [(fr(T_CRED), 48), (fr(T_APP), 24), (fr(T_TAIL), fr(TAIL))]


def story_time(t):
    return t - sum(min(b, t) - a for a, b in PIC_CUTS if t > a)


def timeline():
    tl = json.load(open(P(SPEC["source"]["timeline"])))
    out = []
    for s in tl["shots"]:
        s = dict(s)
        a, b = s["start"], s["end"]
        if b <= END + 1e-9:                                   # the story: trims at shot ends or starts only
            for c0, c1 in PIC_CUTS:
                if c0 >= a - 1e-9 and c1 <= b + 1e-9:
                    if abs(c1 - b) < 1e-9:
                        b = c0
                    elif abs(c0 - a) < 1e-9:
                        s["offset"] = s.get("offset", 0) + s.get("speed", 1) * (c1 - c0)
                        a = c1
                    else:
                        raise SystemExit(f"{s['id']}: a trim inside a shot is not supported ({c0}, {c1})")
            s["start"], s["end"] = story_time(a), story_time(a) + (b - a)
        elif a >= CRED[0] - 1e-9 and b <= CRED[1] + 1e-9:
            s["start"], s["end"] = a - CRED[0] + T_CRED, b - CRED[0] + T_CRED
        elif a >= LAST[0] - 1e-9:
            s["start"], s["end"] = a - LAST[0] + T_LAST, b - LAST[0] + T_LAST
        else:
            s["start"], s["end"] = a - APP[0] + T_APP, b - APP[0] + T_APP
            if abs(b - APP[1]) < 1e-9:
                s["end"] += TAIL
                s["fadeOut"] = 2
        out.append(s)
    out.sort(key=lambda s: s["start"])
    at = 0
    for s in out:
        assert fr(s["start"]) == at and abs(s["start"] * FPS - fr(s["start"])) < 1e-6, (s["id"], s["start"], at / FPS)
        at = fr(s["end"])
    assert at == fr(T_END)
    tl["_"] = "Draft 6 preview cut. WRITTEN BY src/edit/tighten6.py from " + SPEC["source"]["timeline"] + " and src/edit/tighten6.json; do not edit by hand."
    tl["duration"] = T_END
    tl["shots"] = out
    os.makedirs(os.path.dirname(P(SPEC["out"]["timeline"])), exist_ok=True)
    json.dump(tl, open(P(SPEC["out"]["timeline"]), "w"), indent=1)
    print(f"{SPEC['out']['timeline']}: {len(out)} shots, {T_END} s; credits {T_CRED}, last card {T_LAST}, app {T_APP}, tail {T_TAIL}")
    for f0, n in JOINS:
        print(f"  join to render: --from f{f0} --to f{f0 + n}")


def sound():
    import numpy as np
    import soundfile as sf
    y, sr = sf.read(P(SPEC["source"]["mix"]), dtype="float64")
    assert sr == SR
    v, _ = sf.read(P(SPEC["source"]["voice"]), dtype="float64")
    # a line moved: taken out of the mix by its own fitted gain (the mix is linear there), put back later
    for m in SPEC["voice_moves"]:
        a, b, d = int(m["span"][0] * SR), int(m["span"][1] * SR), int(m["by"] * SR)
        seg = v[a:b].copy()
        assert np.abs(seg[:480]).max() < 1e-4 and np.abs(seg[-480:]).max() < 1e-4, "the span cuts into the voice"
        for ch in range(2):
            g = float(np.dot(seg, y[a:b, ch]) / np.dot(seg, seg))
            before = 10 * np.log10(np.mean(y[a:b, ch] ** 2))
            y[a:b, ch] -= g * seg
            after = 10 * np.log10(np.mean(y[a:b, ch] ** 2))
            y[a + d:b + d, ch] += g * seg
            print(f"{m['line']} ch{ch}: gain {20 * np.log10(abs(g)):.2f} dB; the span without it {after:.1f} dB (with: {before:.1f})")

    def xf(x, z, n):                      # x's last n samples into z's first n; equal gain (the material is one held sound)
        w = np.linspace(0, 1, n, endpoint=False)[:, None]
        return np.concatenate([x[:-n], x[-n:] * (1 - w) + z[:n] * w, z[n:]])

    s = lambda t: int(round(t * SR))
    X = 0.25                               # crossfade at a trim, seconds
    parts, at = [], 0.0
    for c0, c1 in SND_CUTS:
        parts.append((at, c0 + X))        # runs X past the cut; the next part starts at c1 and the two overlap X
        at = c1
    acc = None
    for a, b in parts:
        seg = y[s(a):s(b)]
        acc = seg if acc is None else xf(acc, seg, s(X))
    # the story's last second (no music from 573 to 580) under the first second of the last chord
    seg = y[s(at):s(END)]
    acc = xf(acc, seg, s(X))
    assert abs(len(acc) / SR - T_CRED) < 1e-3, (len(acc) / SR, T_CRED)
    chord = y[s(CRED[0] - 1):s(LAST[1])]                      # 646.5 on: after the last word (646.2)
    acc = xf(acc, chord, s(1))
    app = y[s(APP[0] - 1):s(APP[1])]                          # 580 on: the one string line returns
    acc = xf(acc, app, s(1))
    tail = y[s(APP[1]):s(APP[1] + TAIL)].copy()
    n = s(2.5)
    tail[-n:] *= (0.5 * (1 + np.cos(np.linspace(0, np.pi, n))))[:, None] ** 2
    acc = np.concatenate([acc, tail])
    assert abs(len(acc) / SR - T_END) < 1e-3, (len(acc) / SR, T_END)
    acc = acc[:s(T_END)]
    print(f"peak {20 * np.log10(np.abs(acc).max()):.2f} dBFS, {len(acc) / SR:.3f} s")
    sf.write(P(SPEC["out"]["mix"]), acc, SR, subtype="PCM_24")
    print(SPEC["out"]["mix"])


def run(args):
    r = subprocess.run(args)
    if r.returncode:
        raise SystemExit("failed: " + " ".join(args[:6]))


def picture():
    work = P(SPEC["out"]["work"])
    os.makedirs(work, exist_ok=True)
    lossless = ["-c:v", "libx264rgb", "-preset", "ultrafast", "-qp", "0", "-pix_fmt", "rgb24"]

    def chunks(d):
        ms = sorted((json.load(open(f)) for f in glob.glob(os.path.join(P(d), "c*.json"))), key=lambda m: m["first"])
        return [(m["first"], m["frames"], os.path.join(P(d), "c%06d.mkv" % m["first"])) for m in ms]

    def cut(d, f0, f1, name):                                  # frames f0..f1 of the cut whose chunks are in d
        use = [c for c in chunks(d) if c[0] < f1 and c[0] + c[1] > f0]
        at = use[0][0]
        for c in use:
            assert c[0] == at, f"{d}: no chunk at frame {at}"
            at += c[1]
        assert use[0][0] <= f0 and at >= f1, f"{d}: chunks cover {use[0][0]}..{at}, need {f0}..{f1}"
        lst = os.path.join(work, name + ".txt")
        open(lst, "w").write("".join(f"file '{c[2]}'\n" for c in use))
        out = os.path.join(work, name + ".mkv")
        k = f0 - use[0][0]
        run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-r", str(FPS), "-i", lst,
             "-vf", f"trim=start_frame={k}:end_frame={k + f1 - f0},setpts=PTS-STARTPTS", "-r", str(FPS)] + lossless + [out])
        return out

    old, new = SPEC["source"]["chunks"], SPEC["out"]["render"]
    segs, at, i = [], 0.0, 0
    rer = sorted((fr(a), fr(b)) for a, b in SPEC.get("rerendered", {}).get("new_clock", []))   # shots rendered again for this cut
    n = 0
    for c0, c1 in PIC_CUTS + [(END, END)]:
        o0, n0, n1 = fr(at), n, n + fr(c0) - fr(at)           # old frames o0.. sit at new frames n0..n1
        cur = n0
        for r0, r1 in rer:
            r0, r1 = max(r0, n0), min(r1, n1)
            if r0 >= r1:
                continue
            if r0 > cur:
                segs.append(cut(old, o0 + cur - n0, o0 + r0 - n0, f"s{i:02d}_story")); i += 1
            segs.append(cut(new, r0, r1, f"s{i:02d}_rerendered")); i += 1
            cur = r1
        if n1 > cur:
            segs.append(cut(old, o0 + cur - n0, o0 + n1 - n0, f"s{i:02d}_story")); i += 1
        n, at = n1, c1
    j = iter(JOINS)
    f0, n = next(j); segs.append(cut(new, f0, f0 + n, f"s{i:02d}_join_credits")); i += 1
    segs.append(cut(old, fr(CRED[0]) + n, fr(LAST[1]), f"s{i:02d}_credits_last")); i += 1
    f0, n = next(j); segs.append(cut(new, f0, f0 + n, f"s{i:02d}_join_app")); i += 1
    segs.append(cut(old, fr(APP[0]) + n, fr(APP[1]), f"s{i:02d}_app")); i += 1
    f0, n = next(j); segs.append(cut(new, f0, f0 + n, f"s{i:02d}_tail")); i += 1
    lst = os.path.join(work, "film.txt")
    open(lst, "w").write("".join(f"file '{f}'\n" for f in segs))
    W, H, FH = 960, 402, 540
    vf = ",".join([f"pad={W}:{FH}:0:{(FH - H) // 2}:black", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int",
                   "format=yuv420p", "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"])
    out = P(SPEC["out"]["film"])                               # the same encode as tools/assemble.cjs
    run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-r", str(FPS), "-i", lst, "-i", P(SPEC["out"]["mix"]),
         "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-tune", "grain", "-pix_fmt", "yuv420p",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-r", str(FPS),
         "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-t", str(T_END), "-movflags", "+faststart", out])
    print(SPEC["out"]["film"])


if __name__ == "__main__":
    {"timeline": timeline, "sound": sound, "picture": picture}[sys.argv[1]]()
