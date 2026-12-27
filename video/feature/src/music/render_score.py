#!/usr/bin/env python3
"""render_score.py: build every cue into one note list, render cues, assemble the stems.

    out/venv/bin/python src/music/render_score.py c01            # render one cue (or several) to out/music/cues/<id>/
    out/venv/bin/python src/music/render_score.py all            # render every cue that changed, then assemble
    out/venv/bin/python src/music/render_score.py --assemble     # only sum the rendered cues into the stems
    out/venv/bin/python src/music/render_score.py --score c01    # print a cue as a score (bar, beat, instrument, note)
    out/venv/bin/python src/music/render_score.py --lint         # build all cues and check the conventions, no audio
    --force   render even if the cue's notes have not changed

A cue: src/music/cues/<id>.py with ID, RANGE = (t0, t1) and build(orch) (see themes.py, CUE CONVENTION).
Every cue is always built, into one list, so a legato line can cross a seam; only the named cue is performed.
Per cue: out/music/cues/<id>/{strings,brass,woodwinds,harp_keys_percussion}.wav (float, from meta.json's t0,
with the tails) and meta.json. Assembled: out/music/stems/{strings,brass,woodwinds,harp_keys_percussion}.wav,
each 660 s (the lock's length) stereo 48 kHz float, the cues summed, the hard stops cut to digital zero; out/music/stems/mix.wav;
out/music/cue_sheet.json (every note: cue, tag, instrument, pitch, start, duration, frame).

A derived cue (made from rendered audio, not notes) exposes derive(ctx) instead of build:
    ctx.read(t0, t1) -> {stem: array}     the assembled note cues in that span
    ctx.add(stem, t0, array)              add audio at film time t0
    ctx.reverse_compress(x, seconds)      x backwards, shortened to `seconds` without changing pitch
    ctx.hall(x)                           x through the film's one hall (the wet signal only)
"""
import hashlib
import importlib.util
import json
import os
import sys
import time

import numpy as np
import soundfile as sf
from scipy.signal import oaconvolve

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import themes as T                                            # noqa: E402
from orchestra import INSTRUMENTS, SECTIONS, Orchestra        # noqa: E402

CUES = os.path.join(HERE, "cues")
OUT = os.path.join(T.FEATURE, "out", "music")
SR = T.SR
N_FILM = int(round(T.FILM_S * SR))
CHUNK_S = 40.0
RING = {"tam_tam": 30.0, "vibraphone": 19.0, "harp": 10.0, "timpani": 10.0, "glockenspiel": 10.0, "cymbal": 12.0,
        "bass_drum": 6.0, "piano": 6.0, "celesta": 4.0}


class ScoreOrchestra(Orchestra):
    """The film's orchestra. `only` names the cue whose notes are performed; the rest are known (for legato
    across a seam) and silent."""
    only = None

    def _perform(self, n, dry, send, origin):
        if self.only is None or n["x"].get("cue") == self.only:
            super()._perform(n, dry, send, origin)


def load_cues():
    mods = {}
    for f in sorted(os.listdir(CUES)):
        if f.endswith(".py") and not f.startswith("_"):
            spec = importlib.util.spec_from_file_location("cue_" + f[:-3], os.path.join(CUES, f))
            m = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(m)
            if getattr(m, "ID", f[:-3]) != f[:-3]:
                raise SystemExit(f"{f}: ID must be the file name")
            mods[f[:-3]] = m
    return mods


def build_all(mods):
    """One orchestra holding every cue's notes, each stamped with its cue. Returns (orch, problems)."""
    o = ScoreOrchestra(sr=SR, seed=T.SEED)
    problems = []
    stops = T.hard_stops()
    for cid, m in mods.items():
        if not hasattr(m, "build"):
            continue
        k = len(o.notes)
        m.build(o)
        t0, t1 = m.RANGE
        for n in o.notes[k:]:
            n["x"]["cue"] = cid
            where = f"{cid}: {n['inst']} {T.name(n['pitch'])} at {n['start']:.3f}"
            if not (t0 - 1e-6 <= n["start"] < t1) and not (n["x"].get("cont") and n["start"] >= t0):
                problems.append(f"{where} starts outside the cue's range {t0}..{t1}")
            if any(a <= n["start"] < b for a, b in stops):
                problems.append(f"{where} starts inside a hard stop")
            top = max(v for _, v in n["dyn"]) if isinstance(n["dyn"], list) else n["dyn"]
            lim = T.CEILING[T.sequence_of(n["start"])]
            if n["x"].get("hit"):
                near = [v for e, v in T.GATE.items() if abs(T.ev(e)[0] - n["start"]) < 0.05]
                lim = max([lim] + near)
                if not T.on_frame(n["start"]):
                    problems.append(f"{where} is a hit and is not on a frame")
            if top > lim + 1e-6:
                problems.append(f"{where} is written at {top:.2f}, above the ceiling {lim:.2f} of {T.sequence_of(n['start'])}")
    return o, problems


def cue_notes(o, cid):
    return [n for n in o.notes if n["x"].get("cue") == cid]


def digest(o, cid, m):
    """Changes when the cue's notes change, or a neighbour's note at its edges (a legato seam), or the sampler."""
    mine = cue_notes(o, cid)
    t0, t1 = m.RANGE
    edge = [n for n in o.notes if n["x"].get("cue") != cid and n["x"].get("voice") is not None
            and (abs(n["start"] + n["dur"] - t0) < 1.0 or abs(n["start"] - t1) < 1.0)]
    blob = json.dumps([[n["inst"], n["pitch"], n["start"], n["dur"], n["dyn"], n["art"], sorted((k, str(v)) for k, v in n["x"].items())]
                       for n in mine + edge], sort_keys=True)
    h = hashlib.sha256(blob.encode())
    h.update(str(os.path.getmtime(os.path.join(HERE, "orchestra.py"))).encode())
    return h.hexdigest()[:16]


def render_cue(o, cid, m, force=False, dg=None):
    notes = cue_notes(o, cid)
    folder = os.path.join(OUT, "cues", cid)
    meta_path = os.path.join(folder, "meta.json")
    dg = dg or digest(o, cid, m)
    if not force and os.path.exists(meta_path) and json.load(open(meta_path)).get("digest") == dg:
        print(f"{cid}: unchanged")
        return
    if not notes:
        print(f"{cid}: no notes")
        return
    a = max(0.0, np.floor(min(n["start"] for n in notes) - 0.5))
    b = min(T.FILM_S, max(n["start"] + (n["dur"] if n["x"].get("damp") or n["inst"] not in RING else RING[n["inst"]])
                          for n in notes) + 8.0)
    os.makedirs(folder, exist_ok=True)
    files = {s: sf.SoundFile(os.path.join(folder, s + ".wav"), "w", SR, 2, "FLOAT") for s in SECTIONS}
    o.only = cid
    t = a
    clock = time.time()
    while t < b - 1e-6:
        length = min(CHUNK_S, b - t)
        st = o.render(length_s=length, start_s=t)
        for s in SECTIONS:
            files[s].write(st[s][:int(round(length * SR))])
        t += length
    for f in files.values():
        f.close()
    o.only = None
    json.dump(dict(cue=cid, t0=a, t1=b, range=list(m.RANGE), notes=len(notes), digest=dg), open(meta_path, "w"))
    print(f"{cid}: {len(notes)} notes, {a:.1f} to {b:.1f} s, rendered in {time.time() - clock:.0f} s")


class Ctx:
    def __init__(self, stems, ir):
        self.stems, self.ir = stems, ir

    def read(self, t0, t1):
        a, b = int(round(t0 * SR)), int(round(t1 * SR))
        return {s: self.stems[s][a:b].copy() for s in SECTIONS}

    def add(self, stem, t0, x):
        a = int(round(t0 * SR))
        k = min(len(x), N_FILM - a)
        self.stems[stem][a:a + k] += x[:k].astype(np.float32)

    def hall(self, x):
        return np.stack([oaconvolve(x[:, c], self.ir[:, c]) for c in range(2)], axis=1).astype(np.float32)

    @staticmethod
    def reverse_compress(x, seconds, grain_s=0.12):
        """x played backwards and shortened to `seconds`, pitch kept: overlapping grains of the reversed sound
        are laid down closer together than they were taken (windowed overlap-add, 75% overlap)."""
        y = x[::-1]
        n_out = int(round(seconds * SR))
        g = int(grain_s * SR)
        hop = g // 4
        win = np.hanning(g).astype(np.float32)[:, None]
        out = np.zeros((n_out + g, x.shape[1]), np.float32)
        norm = np.zeros((n_out + g, 1), np.float32)
        ratio = (len(y) - g) / max(1, n_out - g)
        for i in range(0, n_out, hop):
            src = int(i * ratio)
            if src + g > len(y):
                break
            out[i:i + g] += y[src:src + g] * win
            norm[i:i + g] += win
        return (out / np.maximum(norm, 1e-3))[:n_out]


def assemble(mods):
    stems = {s: np.zeros((N_FILM, 2), np.float32) for s in SECTIONS}
    for cid in mods:
        meta_path = os.path.join(OUT, "cues", cid, "meta.json")
        if not os.path.exists(meta_path):
            if hasattr(mods[cid], "build"):
                print(f"assemble: {cid} has not been rendered; left out")
            continue
        a = int(round(json.load(open(meta_path))["t0"] * SR))
        for s in SECTIONS:
            x, _ = sf.read(os.path.join(OUT, "cues", cid, s + ".wav"), dtype="float32")
            k = min(len(x), N_FILM - a)
            stems[s][a:a + k] += x[:k]
    ctx = Ctx(stems, np.load(os.path.join(HERE, "hall.npy")))
    for cid, m in mods.items():
        if hasattr(m, "derive"):
            m.derive(ctx)
            print(f"assemble: derived cue {cid}")
    fade = int(0.006 * SR)
    for t0, t1 in T.hard_stops():                              # cut, mid-bow: 6 ms down to zero, ending on the stop
        a, b = int(round(t0 * SR)), int(round(t1 * SR))
        ramp = np.linspace(1.0, 0.0, fade, dtype=np.float32)[:, None]
        for s in SECTIONS:
            stems[s][a - fade:a] *= ramp
            stems[s][a:b] = 0.0
    # the film ends inside the last chord's reverberation: the last frame closes it, so the file does not end on a step
    k = int(round(SR / T.FPS))
    for s in SECTIONS:
        stems[s][-k:] *= (0.5 * (1 + np.cos(np.linspace(0, np.pi, k, dtype=np.float32))))[:, None]
    folder = os.path.join(OUT, "stems")
    os.makedirs(folder, exist_ok=True)
    mix = np.zeros((N_FILM, 2), np.float32)
    for s in SECTIONS:
        sf.write(os.path.join(folder, s + ".wav"), stems[s], SR, subtype="FLOAT")
        mix += stems[s]
    sf.write(os.path.join(folder, "mix.wav"), mix, SR, subtype="FLOAT")
    print(f"assemble: stems and mix written to {folder}; peak {20 * np.log10(np.abs(mix).max() + 1e-12):.1f} dBFS; "
          f"sha256 {hashlib.sha256(mix.tobytes()).hexdigest()[:16]}")


def cue_sheet(o):
    rows = [dict(cue=n["x"].get("cue"), tag=n["x"].get("tag"), inst=n["inst"], pitch=n["pitch"], name=T.name(n["pitch"]),
                 start=round(n["start"], 4), dur=round(n["dur"], 4), frame=T.frame(n["start"]), art=n["art"],
                 voice=n["x"].get("voice"), hit=bool(n["x"].get("hit")),
                 dyn=n["dyn"] if not isinstance(n["dyn"], list) else [list(p) for p in n["dyn"]])
            for n in sorted(o.notes, key=lambda n: (n["start"], n["inst"], n["pitch"]))]
    os.makedirs(OUT, exist_ok=True)
    json.dump(rows, open(os.path.join(OUT, "cue_sheet.json"), "w"), indent=0)
    return rows


def print_score(o, cid):
    rev = {v: k for k, v in T.DYN.items()}

    def dn(d):
        if isinstance(d, list):
            return " ".join(f"{t:g}:{v:.2f}" for t, v in d)
        return rev.get(d, f"{d:.2f}")
    print(f"{'bar':>4} {'s in bar':>8} {'time':>8} {'frame':>6}  {'instrument':<13}{'note':<5}{'dur':>6}  {'art':<5} {'tag':<10} voice / dynamic")
    for n in sorted(cue_notes(o, cid), key=lambda n: (n["start"], -n["pitch"])):
        bar, into = T.s_to_bar(n["start"])
        x = n["x"]
        marks = ("legato " if x.get("legato") else "") + (f"players={x['players']} " if "players" in x else "") + ("HIT " if x.get("hit") else "")
        print(f"{bar:>4} {into:>8.3f} {n['start']:>8.3f} {T.frame(n['start']):>6}  {n['inst']:<13}{T.name(n['pitch']):<5}{n['dur']:>6.2f}  "
              f"{n['art']:<5} {str(x.get('tag') or ''):<10} {x.get('voice', '')}  {marks}[{dn(n['dyn'])}]")


def main(argv):
    mods = load_cues()
    o, problems = build_all(mods)
    cue_sheet(o)
    for p in problems:
        print("LINT:", p)
    flags = [a for a in argv if a.startswith("--")]
    names = [a for a in argv if not a.startswith("--")]
    if "--score" in flags:
        for c in names:
            print_score(o, c)
        return
    if "--lint" in flags:
        print(f"{len(o.notes)} notes in {len(mods)} cues; {len(problems)} problems")
        return 1 if problems else 0
    if names == ["all"]:
        names = [c for c in mods if hasattr(mods[c], "build")]
    # every digest before the first performance: performing shortens slurred notes in the shared list, so a
    # digest taken after another cue has been rendered would not match the one taken on a fresh build
    digs = {c: digest(o, c, mods[c]) for c in names}
    for c in names:
        render_cue(o, c, mods[c], force="--force" in flags, dg=digs[c])
    if "--assemble" in flags or argv[:1] == ["all"]:
        assemble(mods)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]) or 0)
