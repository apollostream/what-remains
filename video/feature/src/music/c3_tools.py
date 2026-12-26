#!/usr/bin/env python3
"""c3_tools.py: look at a window of cue c3 without rendering all of it.

    out/venv/bin/python src/music/c3_tools.py A B [--tag T[,T]] [--not T[,T]] [--bal "a,b;c,d"] [--name x] [--wav]
    out/venv/bin/python src/music/c3_tools.py part K      render chunk K (40 s) of the whole cue to out/tmp/c3/parts/
    out/venv/bin/python src/music/c3_tools.py join        the chunks become out/music/cues/c3/ exactly as
                                                          render_score.py c3 would write it (same span, same
                                                          digest), so no single job runs longer than ten minutes
    out/venv/bin/python src/music/c3_tools.py excerpt A B name    music alone, and with the voice at the mix gain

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
    for win in (opt("--bal") or f"{a},{b}").split(";"):
        ba, bb = (float(x) for x in win.split(","))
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
        ms = [(db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])), a + j / SR) for j in range(j0, j1 - hop + 1, hop)
              if db(P.rms(vb[j:j + hop])) > v_db - 15]
        m = v_db - db(P.rms(mb[j0:j1]))
        flag = "" if m >= 18 else "  <-- under 18"
        lw = min(ms) if ms else (float("nan"), 0.0)
        print(f"voice {sid} {s0:.2f}-{s1:.2f}: margin {m:.1f} dB, least window {lw[0]:.1f} at {lw[1]:.1f}, "
              f"windows under 18: {sum(x[0] < 18 for x in ms)} of {len(ms)}{flag}")
    print("clicks:", P.clicks(mix, [n["start"] - a for n in o.notes if n["x"].get("cue") == "c3"]))
    os.makedirs(TMP, exist_ok=True)
    marks = [(s0 - a, "v") for s0, s1, _ in T.spoken() if a <= s0 < b]
    P.spectrogram(mix, os.path.join(TMP, name + ".png"), f"c3 {a:g} to {b:g} s  (v = a sentence begins)", marks)
    if "--wav" in argv:
        sf.write(os.path.join(TMP, name + ".wav"), mix, SR, subtype="FLOAT")
    return st, mix


def span(o, cid="c3"):
    notes = RS.cue_notes(o, cid)
    a = max(0.0, np.floor(min(n["start"] for n in notes) - 0.5))
    b = min(T.FILM_S, max(n["start"] + (n["dur"] if n["x"].get("damp") or n["inst"] not in RS.RING else RS.RING[n["inst"]])
                          for n in notes) + 8.0)
    return a, b


def own(o, cid="c3"):
    """A digest of this cue's notes alone (render_score's digest also covers the neighbours' seam notes, which
    another writer may change while the chunks are being rendered)."""
    import hashlib
    import json
    blob = json.dumps([[n["inst"], n["pitch"], n["start"], n["dur"], n["dyn"], n["art"], sorted((k, str(v)) for k, v in n["x"].items())]
                       for n in RS.cue_notes(o, cid)], sort_keys=True)
    return hashlib.sha256(blob.encode()).hexdigest()[:16]


def part(k, cid="c3"):
    mods = RS.load_cues()
    o, _ = RS.build_all(mods)
    a, b = span(o, cid)
    t = a + k * RS.CHUNK_S
    if t >= b:
        print("no such chunk")
        return
    length = min(RS.CHUNK_S, b - t)
    o.only = cid
    dg = own(o, cid)                                          # before the performance touches the notes
    st = o.render(length_s=length, start_s=t)
    folder = os.path.join(TMP, "parts")
    os.makedirs(folder, exist_ok=True)
    np.savez(os.path.join(folder, f"{k:02d}.npz"), digest=dg, t=t,
             **{s: st[s][:int(round(length * SR))] for s in SECTIONS})
    print(f"chunk {k}: {t:.1f} to {t + length:.1f}")


def join(cid="c3"):
    import json
    mods = RS.load_cues()
    o, _ = RS.build_all(mods)
    a, b = span(o, cid)
    dg = RS.digest(o, cid, mods[cid])
    n = int(np.ceil((b - a) / RS.CHUNK_S - 1e-9))
    folder = os.path.join(RS.OUT, "cues", cid)
    os.makedirs(folder, exist_ok=True)
    files = {s: sf.SoundFile(os.path.join(folder, s + ".wav"), "w", SR, 2, "FLOAT") for s in SECTIONS}
    for k in range(n):
        z = np.load(os.path.join(TMP, "parts", f"{k:02d}.npz"))
        assert str(z["digest"]) == own(o, cid) or "--force" in sys.argv, f"chunk {k} was rendered from other notes: render it again"
        for s in SECTIONS:
            files[s].write(z[s])
    for f in files.values():
        f.close()
    json.dump(dict(cue=cid, t0=a, t1=b, range=list(mods[cid].RANGE), notes=len(RS.cue_notes(o, cid)), digest=dg),
              open(os.path.join(folder, "meta.json"), "w"))
    print(f"{cid}: {n} chunks, {a:.1f} to {b:.1f} s, digest {dg}")


def excerpt(a, b, name, cid="c3"):
    import json
    meta = json.load(open(os.path.join(RS.OUT, "cues", cid, "meta.json")))
    i0, i1 = int(round((a - meta["t0"]) * SR)), int(round((b - meta["t0"]) * SR))
    mix = sum(sf.read(os.path.join(RS.OUT, "cues", cid, s + ".wav"), dtype="float32", start=i0, stop=i1)[0] for s in SECTIONS)
    g = 10 ** (T.MIX_GAIN_DB / 20)
    fade = int(0.05 * SR)
    ramp = np.ones(len(mix), np.float32)
    ramp[:fade] = np.linspace(0, 1, fade)
    ramp[-fade:] = np.linspace(1, 0, fade)
    mix = mix * ramp[:, None]
    v, _ = sf.read(VOICE, dtype="float32", start=int(a * SR), stop=int(b * SR))
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    folder = os.path.join(RS.OUT, "excerpts")
    os.makedirs(folder, exist_ok=True)
    stem = f"{cid}_{name}_{a:g}_to_{b:g}"
    sf.write(os.path.join(folder, stem + "_music.wav"), mix * g, SR, subtype="PCM_24")
    sf.write(os.path.join(folder, stem + "_with_voice.wav"), mix * g + v[:len(mix)], SR, subtype="PCM_24")
    print(stem, "peak dBFS", round(db(np.abs(mix * g).max()), 1), "with voice", round(db(np.abs(mix * g + v[:len(mix)]).max()), 1))


def arrive(tag, a, b):
    """Render only the notes with this tag and track them: cents, and when each slurred pitch arrives."""
    import check_cue as CC
    o, st = render(a, b, [tag])
    notes = [n for n in o.notes if n["x"].get("cue") == "c3" and n["x"].get("tag") == tag and a <= n["start"] < b - 1.0
             and n["art"] in ("sus", "mute")]
    one = {}
    for n in notes:                                           # one line per instrument: the first player listed
        one.setdefault(n["inst"], n["x"].get("voice"))
    mix = sum(st.values()).mean(axis=1).astype(np.float64)
    for r in CC.track(mix, a, [n for n in notes if n["x"].get("voice") == one[n["inst"]] and n["inst"] == notes[0]["inst"]]):
        print(r)


if __name__ == "__main__":
    if sys.argv[1] == "arrive":
        arrive(sys.argv[2], float(sys.argv[3]), float(sys.argv[4]))
    elif sys.argv[1] == "part":
        part(int(sys.argv[2]))
    elif sys.argv[1] == "join":
        join()
    elif sys.argv[1] == "excerpt":
        excerpt(float(sys.argv[2]), float(sys.argv[3]), sys.argv[4])
    else:
        main(sys.argv[1:])
