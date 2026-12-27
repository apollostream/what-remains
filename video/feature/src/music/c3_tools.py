#!/usr/bin/env python3
"""c3_tools.py: build, render and listen to cue c3 (S07 to S09, 265.0 to 462.5 s, and the tail under the keys to
470.458) by measurement. Third pass: the final round 3 lock, 660 s, the storyteller's voice.

    out/venv/bin/python src/music/c3_tools.py lint            build c3 (with c2 for the seam, if it builds), lint, count
    out/venv/bin/python src/music/c3_tools.py score           print the cue as a score
    out/venv/bin/python src/music/c3_tools.py A B [--tag T[,T]] [--not T[,T]] [--bal "a,b;c,d"] [--name x] [--wav]
                                                              render the window [A, B] and measure it
    out/venv/bin/python src/music/c3_tools.py part K          render chunk K (40 s) of the whole cue to out/tmp/c3/parts/
    out/venv/bin/python src/music/c3_tools.py join            the chunks become out/music/cues/c3/ exactly as
                                                              render_score.py c3 would write it (same span, same digest)
    out/venv/bin/python src/music/c3_tools.py check [--asr]   the rendered cue against the voice, the hit points, the door
    out/venv/bin/python src/music/c3_tools.py pitch [A B]     every note alone and dry, against its written pitch
    out/venv/bin/python src/music/c3_tools.py tune            trim the plucked notes whose samples are out of tune (c3_tune.json)
    out/venv/bin/python src/music/c3_tools.py excerpt A B name    music alone, and with the voice, at the mix's gains
    out/venv/bin/python src/music/c3_tools.py holes           ruling 44: the rendered cue, every stretch under -60 dBFS

The voice is out/vo4/narration.wav. Everything "under the voice" is measured at the gains of the first mix
(src/sound/mix.py): music +6 dB, voice -1.5 dB. Ruling 29 asks for the music 10 to 14 LU under the voice
(K-weighted, over each sentence) with the band from 1 to 4 kHz left to the narrator.
"""
import importlib.util
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import proof as P                                             # noqa: E402
import render_score as RS                                     # noqa: E402
import themes as T                                            # noqa: E402
from orchestra import SECTIONS                                # noqa: E402

SR = T.SR
CID = "c3"
TMP = os.path.join(T.FEATURE, "out", "tmp", "c3")
CHECKS = os.path.join(T.FEATURE, "out", "music", "checks")
VOICE = os.path.join(T.FEATURE, "out", "vo4", "narration.wav")
END = 472.0                                                   # the cue is measured to here: S09 ends 462.5, the tail 470.458
HOLE_DB, HOLE_S = -60.0, 1.5                                  # ruling 44
MUSIC_DB, VOICE_DB = T.MIX_GAIN_DB, -1.5                      # the first mix's gains under speech
G_M, G_V = 10 ** (MUSIC_DB / 20), 10 ** (VOICE_DB / 20)


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def band(x, lo=1000.0, hi=4000.0):
    return sosfilt(butter(4, [lo, hi], "band", fs=SR, output="sos"), x.astype(np.float64), axis=0)


def kweight(x):
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), x.astype(np.float64), axis=0)
    return k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)


def lufs(k, i0, i1):
    return -0.691 + 10 * np.log10(max(float(np.mean(np.sum(k[i0:i1] ** 2, axis=1))), 1e-14))


def momentary(mix):
    k = kweight(mix)
    p = np.concatenate([[0.0], np.cumsum(np.sum(k ** 2, axis=1))])
    w = int(0.4 * SR)
    return -0.691 + 10 * np.log10(np.maximum((p[w:] - p[:-w]) / w, 1e-14))


def build():
    """c3, with c2 before it when c2 builds (its flute and cellos are slurred from across the seam at 265.0)."""
    mods = {}
    for cid in ("c2", CID):
        try:
            spec = importlib.util.spec_from_file_location("cue_" + cid, os.path.join(RS.CUES, cid + ".py"))
            m = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(m)
            o, _ = RS.build_all({cid: m})                    # does it build alone?
            mods[cid] = m
        except Exception as exc:                              # another writer's cue, mid-edit
            if cid == CID:
                raise
            print(f"(c2 does not build just now: {exc!r}; c3 is built without the seam)")
    o, problems = RS.build_all(mods)
    return o, mods, [p for p in problems if p.startswith(CID)]


def voice(a, b):
    v, _ = sf.read(VOICE, dtype="float32", start=int(round(a * SR)), stop=int(round(b * SR)))
    return v if v.ndim == 2 else np.stack([v, v], axis=1)


def under(mix, a, b, quiet=False):
    """Every sentence in [a, b]: the voice over the music in LU and in 1 to 4 kHz, at the mix's gains."""
    v = voice(a, b)
    n = min(len(v), len(mix))
    km, kv = kweight(mix[:n] * G_M), kweight(v[:n] * G_V)
    mb, vb = band(mix[:n] * G_M), band(v[:n] * G_V)
    hop = int(0.4 * SR)
    rows = []
    for s0, s1, sid in T.spoken():
        if s1 <= a + 0.05 or s0 >= b - 0.05:
            continue
        j0, j1 = int((max(s0, a) - a) * SR), int((min(s1, b) - a) * SR)
        lv, lm = lufs(kv, j0, j1), lufs(km, j0, j1)
        v_db = db(P.rms(vb[j0:j1]))
        ws = [(db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])), a + j / SR) for j in range(j0, j1 - hop + 1, hop // 2)
              if db(P.rms(vb[j:j + hop])) > v_db - 15]
        lw = min(ws) if ws else (float("nan"), 0.0)
        rows.append(dict(id=sid, t0=s0, t1=s1, voice_lufs=round(lv, 1), music_lufs=round(lm, 1), under_lu=round(lv - lm, 1),
                         room_1_4k_db=round(v_db - db(P.rms(mb[j0:j1])), 1), least_400ms_db=round(lw[0], 1), least_at=round(lw[1], 2)))
        if not quiet:
            r = rows[-1]
            flag = "" if 10 <= r["under_lu"] <= 14 else ("   <-- music too loud" if r["under_lu"] < 10 else "   <-- music too far under")
            print(f"  {sid} {s0:7.2f}-{s1:7.2f}  voice {lv:6.1f}  music {lm:6.1f}  under by {lv - lm:5.1f} LU   1-4 kHz room "
                  f"{r['room_1_4k_db']:5.1f} dB, least 400 ms {lw[0]:5.1f} at {lw[1]:.2f}{flag}")
    return rows


def gaps(mix, a, b, quiet=False):
    """The music alone wherever nobody speaks for 1.5 s or more: loudness at the mix gain under speech."""
    km = kweight(mix * G_M)
    mo = momentary(mix * G_M)
    w = int(0.4 * SR)
    rows = []
    for g0, g1 in T.gaps(1.5):
        g0, g1 = max(g0, a), min(g1, b)
        if g1 - g0 < 1.5:
            continue
        i0, i1 = int((g0 - a) * SR), int((g1 - a) * SR)
        rows.append(dict(t0=round(g0, 2), t1=round(g1, 2), music_lufs=round(lufs(km, i0, i1), 1),
                         momentary_max=round(float(mo[i0:max(i0 + 1, i1 - w)].max()), 1)))
        if not quiet:
            print(f"  open {g0:7.2f}-{g1:7.2f}  music {rows[-1]['music_lufs']:6.1f} LUFS, momentary max {rows[-1]['momentary_max']:6.1f}")
    return rows


def holes(mix, a, t0=265.0, t1=None, quiet=False):
    """Ruling 44. Every stretch of the cue's own stem sum (no mix gain) that stays under -60 dBFS (RMS over 100 ms,
    stepped 25 ms) for more than 1.5 s, outside the music's named silences (src/edit/silences.json). Also the
    quietest 100 ms outside them, and every stretch under -60 of any length."""
    sil = [(s["t0"], s["t1"]) for s in json.load(open(os.path.join(T.FEATURE, "src", "edit", "silences.json")))["silences"]]
    t1 = t1 or T.ev("m-tail")[1]
    w, hop = int(0.1 * SR), int(0.025 * SR)
    p = np.concatenate([[0.0], np.cumsum(np.mean(mix.astype(np.float64) ** 2, axis=1))])
    i0, i1 = int((t0 - a) * SR), min(len(mix) - w, int((t1 - a) * SR) - w)
    ts = np.arange(i0, i1, hop)
    lv = 10 * np.log10(np.maximum((p[ts + w] - p[ts]) / w, 1e-20))
    tt = a + ts / SR
    named = np.zeros(len(tt), bool)
    for z0, z1 in sil:
        named |= (tt + 0.1 > z0) & (tt < z1)
    low = (lv < HOLE_DB) & ~named
    runs, k = [], 0
    while k < len(low):
        if low[k]:
            j = k
            while j < len(low) and low[j]:
                j += 1
            runs.append((round(float(tt[k]), 2), round(float(tt[j - 1] + 0.1), 2), round(float(lv[k:j].min()), 1)))
            k = j
        else:
            k += 1
    bad = [r for r in runs if r[1] - r[0] > HOLE_S]
    q = int(np.argmin(np.where(named, 0.0, lv)))
    out = dict(span=[t0, t1], threshold_db=HOLE_DB, longest_allowed_s=HOLE_S, holes=bad, under_threshold=runs,
               quietest_100ms_db=round(float(lv[q]), 1), quietest_at=round(float(tt[q]), 2))
    if not quiet:
        print(f"  ruling 44, {t0:g} to {t1:g}: {len(bad)} holes over {HOLE_S} s under {HOLE_DB} dBFS; {len(runs)} shorter dips "
              f"{runs[:8]}; quietest 100 ms outside the named silences {out['quietest_100ms_db']} dBFS at {out['quietest_at']}")
        for r in bad:
            print("    HOLE", r)
    return out


def render(a, b, tags=None, nots=None):
    o, mods, problems = build()
    for p in problems:
        print("LINT:", p)
    if tags or nots:
        o.notes = [n for n in o.notes if n["x"].get("cue") != CID
                   or ((not tags or n["x"].get("tag") in tags) and (not nots or n["x"].get("tag") not in nots))]
        for i, n in enumerate(o.notes):
            n["idx"] = i
    o.only = CID
    st = {s: np.zeros((0, 2), np.float32) for s in SECTIONS}
    t = a
    while t < b - 1e-6:
        length = min(40.0, b - t)
        r = o.render(length_s=length, start_s=t)
        for s in SECTIONS:
            st[s] = np.concatenate([st[s], r[s][:int(round(length * SR))]])
        t += length
    for (z0, z1) in T.hard_stops():                           # the runner's digital zero
        i0, i1 = int(max(0, z0 - a) * SR), int(max(0, z1 - a) * SR)
        for s in SECTIONS:
            st[s][i0:i1] = 0.0
    return o, st


def bars(mix, a, b):
    mo = momentary(mix)
    w = int(0.4 * SR)
    rows = []
    for bar in range(int(a // T.BAR_S) + 1, int(np.ceil(b / T.BAR_S)) + 1):
        i0, i1 = int(((bar - 1) * T.BAR_S - a) * SR), int((bar * T.BAR_S - a) * SR) - w
        if i0 < 0 or i1 <= i0 or i1 > len(mo):
            continue
        rows.append(((bar - 1) * T.BAR_S, float(mo[i0:i1].max()), float(10 * np.log10(np.mean(10 ** (mo[i0:i1] / 10))))))
    return rows


def window(argv):
    a, b = float(argv[0]), float(argv[1])
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None
    tags = opt("--tag").split(",") if opt("--tag") else None
    nots = opt("--not").split(",") if opt("--not") else None
    name = opt("--name") or f"w{a:g}_{b:g}"
    o, st = render(a, b, tags, nots)
    mix = sum(st.values())
    print("bar start: momentary max/mean LUFS (stem level)\n  " + "  ".join(f"{t:.1f}:{mx:.0f}/{mn:.0f}" for t, mx, mn in bars(mix, a, b)))
    tp = float(np.max(np.abs(resample_poly(mix, 4, 1, axis=0))))
    print("sample peak dBFS", round(db(np.abs(mix).max()), 1), " true peak", round(db(tp), 1))
    for win in (opt("--bal") or f"{a},{b}").split(";"):
        ba, bb = (float(x) for x in win.split(","))
        i0, i1 = int((ba - a) * SR), int((bb - a) * SR)
        lv = {s: db(P.rms(st[s][i0:i1])) for s in SECTIONS}
        ref = max(lv.values())
        print(f"stems {ba:g}..{bb:g}: " + "  ".join(f"{s} {lv[s]:.1f} ({lv[s] - ref:+.1f})" for s in SECTIONS),
              " mix", round(db(P.rms(mix[i0:i1])), 1))
    print(f"under the voice (music {MUSIC_DB:+g} dB, voice {VOICE_DB:+g} dB):")
    under(mix, a, b)
    gaps(mix, a, b)
    print("clicks:", P.clicks(mix, [n["start"] - a for n in o.notes if n["x"].get("cue") == CID]))
    os.makedirs(TMP, exist_ok=True)
    marks = [(s0 - a, "v") for s0, s1, _ in T.spoken() if a <= s0 < b]
    P.spectrogram(mix, os.path.join(TMP, name + ".png"), f"c3 {a:g} to {b:g} s  (v = a sentence begins)", marks)
    if "--wav" in argv:
        sf.write(os.path.join(TMP, name + ".wav"), mix, SR, subtype="FLOAT")
    return st, mix


def span(o):
    notes = RS.cue_notes(o, CID)
    a = max(0.0, np.floor(min(n["start"] for n in notes) - 0.5))
    b = min(T.FILM_S, max(n["start"] + (n["dur"] if n["x"].get("damp") or n["inst"] not in RS.RING else RS.RING[n["inst"]])
                          for n in notes) + 8.0)
    return a, b


def own(o):
    """A digest of this cue's notes alone (render_score's digest also covers the neighbours' seam notes, which
    another writer may change while the chunks are being rendered)."""
    import hashlib
    blob = json.dumps([[n["inst"], n["pitch"], n["start"], n["dur"], n["dyn"], n["art"], sorted((k, str(v)) for k, v in n["x"].items())]
                       for n in RS.cue_notes(o, CID)], sort_keys=True)
    return hashlib.sha256(blob.encode()).hexdigest()[:16]


def part(k):
    o, mods, _ = build()
    a, b = span(o)
    t = a + k * RS.CHUNK_S
    if t >= b:
        print("no such chunk")
        return
    length = min(RS.CHUNK_S, b - t)
    o.only = CID
    dg = own(o)                                               # before the performance touches the notes
    st = o.render(length_s=length, start_s=t)
    folder = os.path.join(TMP, "parts")
    os.makedirs(folder, exist_ok=True)
    np.savez(os.path.join(folder, f"{k:02d}.npz"), digest=dg, t=t,
             **{s: st[s][:int(round(length * SR))] for s in SECTIONS})
    print(f"chunk {k}: {t:.1f} to {t + length:.1f}")


def join():
    o, mods, _ = build()
    a, b = span(o)
    dg = RS.digest(o, CID, mods[CID])
    n = int(np.ceil((b - a) / RS.CHUNK_S - 1e-9))
    folder = os.path.join(RS.OUT, "cues", CID)
    os.makedirs(folder, exist_ok=True)
    files = {s: sf.SoundFile(os.path.join(folder, s + ".wav"), "w", SR, 2, "FLOAT") for s in SECTIONS}
    for k in range(n):
        z = np.load(os.path.join(TMP, "parts", f"{k:02d}.npz"))
        assert str(z["digest"]) == own(o) or "--force" in sys.argv, f"chunk {k} was rendered from other notes: render it again"
        for s in SECTIONS:
            files[s].write(z[s])
    for f in files.values():
        f.close()
    json.dump(dict(cue=CID, t0=a, t1=b, range=list(mods[CID].RANGE), notes=len(RS.cue_notes(o, CID)), digest=dg),
              open(os.path.join(folder, "meta.json"), "w"))
    print(f"{CID}: {n} chunks, {a:.1f} to {b:.1f} s, digest {dg}, seam with c2: {'c2' in mods}")


def stems():
    meta = json.load(open(os.path.join(RS.OUT, "cues", CID, "meta.json")))
    st = {s: sf.read(os.path.join(RS.OUT, "cues", CID, s + ".wav"), dtype="float32")[0] for s in SECTIONS}
    for (z0, z1) in T.hard_stops():
        i0, i1 = int(max(0, z0 - meta["t0"]) * SR), int(max(0, z1 - meta["t0"]) * SR)
        for s in SECTIONS:
            st[s][i0:i1] = 0.0
    return meta, st


def check(argv):
    meta, st = stems()
    a = meta["t0"]
    mix = sum(st.values())
    out = dict(cue=CID, t0=a, t1=meta["t1"], gains=dict(music_db=MUSIC_DB, voice_db=VOICE_DB))
    row = bars(mix, a, END)
    print("bar start: momentary max/mean LUFS (stem level)")
    for i in range(0, len(row), 10):
        print("   " + "  ".join(f"{t:.1f}:{mx:.0f}/{mn:.0f}" for t, mx, mn in row[i:i + 10]))
    out["bars"] = [dict(t=t, max=round(mx, 1), mean=round(mn, 1)) for t, mx, mn in row]
    print(f"under the voice (music {MUSIC_DB:+g} dB, voice {VOICE_DB:+g} dB):")
    out["under"] = under(mix, a, END)
    u = [r["under_lu"] for r in out["under"]]
    rm = [r["room_1_4k_db"] for r in out["under"]]
    print(f"  {len(u)} sentences: under by {min(u):.1f} to {max(u):.1f} LU, median {np.median(u):.1f}; inside 10..14: "
          f"{sum(10 <= x <= 14 for x in u)}; 1-4 kHz room least {min(rm):.1f}, median {np.median(rm):.1f} dB")
    out["open"] = gaps(mix, a, END)
    out["holes"] = holes(mix, a)
    # ---- hit points: the first sound and the half height of the percussion stem after each frame
    hp = st["harp_keys_percussion"]
    hits = []
    for eid in ("m-gate-2", "m-harp-286", "m-door", "m-three-players", "m-walk-away-amber", "m-d-major"):
        t = T.snap(T.ev(eid)[0])
        i = int(round((t - a) * SR))
        seg = np.abs(hp[i - int(0.05 * SR):i + int(0.25 * SR)]).max(axis=1)
        env = np.convolve(seg, np.ones(96) / 96)[:len(seg)]
        before = db(env[:int(0.045 * SR)].max())
        up = env[int(0.05 * SR):]
        half = int(np.argmax(up > 0.5 * up.max())) / SR
        tenth = int(np.argmax(up > max(0.1 * up.max(), 2 * env[:int(0.045 * SR)].max()))) / SR
        hits.append(dict(event=eid, t=t, frame=T.frame(t), on_frame=bool(T.on_frame(t)), tenth_ms=round(1000 * tenth, 1),
                         half_ms=round(1000 * half, 1), before_db=round(before, 1), peak_db=round(db(up.max()), 1)))
        print(f"  hit {eid} at {t:.3f} (frame {T.frame(t)}): a tenth of its height {1000 * tenth:.1f} ms after the frame, half "
              f"{1000 * half:.1f} ms; level in the 45 ms before {before:.1f} dBFS, peak {db(up.max()):.1f}")
    out["hits"] = hits
    # ---- the three turns: the brass and woodwind stems' pitch either side of the frame
    from orchestra import detect_f0
    for eid, stem, f_old, f_new in (("m-walk-away-orange", "brass", 65, 66), ("m-walk-away-green", "woodwinds", 69, 74)):
        t = T.snap(T.ev(eid)[0])
        i = int(round((t - a) * SR))
        x = st[stem].mean(axis=1).astype(np.float64)
        got, lvl = [], []
        for dt in (-0.25, 0.06, 0.12):
            seg = x[i + int(dt * SR):i + int((dt + 0.12) * SR)]
            sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 1 << 16))
            fr = np.fft.rfftfreq(1 << 16, 1 / SR)
            e = lambda m: float(sp[(fr > T.hz(m) * 0.98) & (fr < T.hz(m) * 1.02)].max())
            got.append(round(db(e(f_new)) - db(e(f_old)), 1))
            lvl.append(db(e(f_new)))
        print(f"  turn {eid} at {t:.3f}: new pitch over old, dB: 250 ms before {got[0]}, 60 to 180 ms after {got[1]}, 120 to 240 ms after {got[2]}; "
              f"the new pitch itself rose {lvl[1] - lvl[0]:.1f} dB by 60 to 180 ms")
        out.setdefault("turns", []).append(dict(event=eid, t=t, new_over_old_db=got, new_pitch_rise_db=round(lvl[1] - lvl[0], 1)))
    # ---- the door
    t = T.ev("m-door")[0]
    i = int(round((t - a) * SR))
    seg = mix[i:i + int(9.0 * SR)]
    mo = momentary(seg)
    tp = np.abs(resample_poly(seg, 4, 1, axis=0)).max(axis=1)
    k = int(np.argmax(tp))
    hi = band(seg, 4000.0, 16000.0)
    out["door"] = dict(momentary_max=round(float(mo.max()), 1), at=round(t + (int(np.argmax(mo)) + 0.2 * SR) / SR, 2),
                       true_peak=round(db(tp.max()), 1), peak_at=round(t + k / 4 / SR, 3),
                       crest_db=round(db(tp.max()) - float(mo.max()), 1),
                       above_4k_first_second_db=round(db(P.rms(hi[:SR])) - db(P.rms(seg[:SR])), 1),
                       short_term_3s=round(lufs(kweight(seg), 0, 3 * SR), 1),
                       level_9s_after=round(float(mo[int(8.4 * SR)]), 1))
    print("  door:", out["door"])
    z0, z1 = T.hard_stops()[1]
    print("  zero", z0, "to", z1, ": largest sample", float(np.abs(mix[int((z0 - a) * SR):int((z1 - a) * SR)]).max()))
    L = P.loudness(mix[int((265.0 - a) * SR):int((462.5 - a) * SR)])
    out["loudness"] = L
    print("  loudness 265 to 462.5:", L)
    cor = P.correlation(mix)
    mono = db(P.rms(mix.mean(axis=1))) - db(P.rms(mix) )
    print("  correlation", cor, " mono sum", round(mono, 2), "dB")
    out["stereo"] = dict(correlation=cor, mono_db=round(mono, 2))
    o, mods, problems = build()
    cl = P.clicks(mix, [n["start"] - a for n in o.notes if n["x"].get("cue") == CID])
    print("  clicks:", cl)
    out["clicks"] = cl
    out["lint"] = problems
    out["notes"] = len(RS.cue_notes(o, CID))
    if "--asr" in argv:
        import re
        import soxr
        from faster_whisper import WhisperModel

        NUM = {"30": "thirty", "46": "forty six", "100": "hundred", "11": "eleven", "89": "eighty nine", "8": "eight", "3": "three",
               "7": "seven", "10": "ten", "1": "one"}

        def words(s):
            """Words only; figures spelled out, and "a hundred" = "one hundred" = "100" (the recogniser writes numerals)."""
            w = re.sub(r"[^a-z0-9 ]", "", s.lower().replace("-", " ")).split()
            w = " ".join(NUM.get(x, x) for x in w).split()
            return [x for i, x in enumerate(w) if not (x in ("a", "one") and i + 1 < len(w) and w[i + 1] == "hundred")]
        ears = [WhisperModel(nm, device="cpu", compute_type="int8", cpu_threads=2) for nm in ("base.en", "small.en")]
        v = voice(a, a + len(mix) / SR)
        full = (mix[:len(v)] * G_M + v * G_V).mean(axis=1)
        heard = []
        for n in T.events()["narration"]:
            if not (264.0 < n["t0"] < 470.0):
                continue
            i0, i1 = int((n["t0"] - 0.3 - a) * SR), int((n["t1"] + 0.3 - a) * SR)
            x16 = soxr.resample(full[i0:i1].astype(np.float32), SR, 16000, quality="HQ").astype(np.float32)
            x16 = np.concatenate([np.zeros(6400, np.float32), x16, np.zeros(6400, np.float32)])
            got = []
            for ear in ears:
                segs, _ = ear.transcribe(x16, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False)
                got.append(" ".join(s.text for s in segs).strip())
                if words(got[-1]) == words(n["text"]):
                    break
            ok = words(got[-1]) == words(n["text"])
            heard.append(dict(id=n["id"], ok=ok, model="base.en" if len(got) == 1 else "small.en", heard=got[-1]))
            print(f"  asr {n['id']}: {'ok' if ok else 'MISHEARD'} ({heard[-1]['model']})  {got[-1]!r}")
        out["asr"] = heard
    os.makedirs(CHECKS, exist_ok=True)
    json.dump(out, open(os.path.join(CHECKS, "c3.json"), "w"), indent=1, default=float)
    if "--draw" in argv:
        folder = os.path.join(T.FEATURE, "out", "stills", "c3")
        os.makedirs(folder, exist_ok=True)
        sp_m = [(s0, "v") for s0, _, _ in T.spoken()]
        for name, lo, hi_ in (("s07_a", 264.0, 300.0), ("s07_b", 290.0, 336.0), ("s08", 333.0, 386.0), ("s09_a", 384.0, 420.0), ("s09_b", 416.0, 472.0)):
            P.spectrogram(mix[int((lo - a) * SR):int((hi_ - a) * SR)], os.path.join(folder, f"c3_round3_{name}_spectrogram.png"),
                          f"c3 round 3  {lo:g} to {hi_:g} s   (v = a sentence begins)", [(t - lo, m) for t, m in sp_m if lo <= t < hi_])


def pitch(argv):
    o, mods, _ = build()
    lo, hi = (float(argv[0]), float(argv[1])) if len(argv) >= 2 else (0.0, 1e9)
    notes = [n for n in RS.cue_notes(o, CID) if lo <= n["start"] < hi]
    rows = P.check_pitches(None, notes)
    c = [abs(r["cents"]) for r in rows]
    bad = [r for r in rows if not r["ok"]]
    print(f"pitch: {len(rows)} notes, worst {max(c):.1f} cents, median {np.median(c):.1f}, over 15 cents: {sum(x > 15 for x in c)}, failures {len(bad)}")
    for r in bad:
        print("    FAIL", r)
    for r in sorted(rows, key=lambda r: -abs(r["cents"]))[:8]:
        print("   ", r["inst"], r["name"], r["start"], r["art"], r["cents"], r["file"], r["shift"], "" if r["ok"] else "FAIL " + r["note"])
    os.makedirs(CHECKS, exist_ok=True)
    json.dump(rows, open(os.path.join(CHECKS, f"c3_pitch_{lo:g}_{hi:g}.json"), "w"), indent=0, default=float)


def tune():
    """Plucked notes and the door's roll: measure each alone, write the cents that put it right (c3_tune.json)."""
    path = os.path.join(HERE, "c3_tune.json")
    table = json.load(open(path)) if os.path.exists(path) else {}
    o, mods, _ = build()
    notes = [n for n in RS.cue_notes(o, CID) if n["art"] in ("pizz", "roll")]
    rows = P.check_pitches(None, notes)
    out = [r for r in rows if abs(r["cents"]) > 6.0]
    for r in out:
        k = f"{r['inst']}|{int(r['pitch'])}|{r['start']:.3f}"
        table[k] = round(table.get(k, 0.0) - (0.5 if k in table else 1.0) * r["cents"], 1)     # damped the second time
    json.dump(table, open(path, "w"), indent=0, sort_keys=True)
    c = [abs(r["cents"]) for r in rows]
    print(f"plucked and rolled: {len(rows)} notes, worst {max(c):.1f} cents, median {np.median(c):.1f}; {len(out)} over 6 cents trimmed; "
          f"{len(table)} trims in c3_tune.json")


def excerpt(a, b, name):
    meta, st = stems()
    i0, i1 = int(round((a - meta["t0"]) * SR)), int(round((b - meta["t0"]) * SR))
    mix = sum(st.values())[i0:i1]
    fade = int(0.05 * SR)
    ramp = np.ones(len(mix), np.float32)
    ramp[:fade] = np.linspace(0, 1, fade)
    ramp[-fade:] = np.linspace(1, 0, fade)
    mix = mix * ramp[:, None] * G_M
    v = voice(a, b) * G_V
    folder = os.path.join(RS.OUT, "excerpts")
    os.makedirs(folder, exist_ok=True)
    stem = f"{CID}_round3_{name}_{a:g}_to_{b:g}"
    sf.write(os.path.join(folder, stem + "_music.wav"), mix, SR, subtype="PCM_24")
    sf.write(os.path.join(folder, stem + "_with_voice.wav"), mix + v[:len(mix)], SR, subtype="PCM_24")
    print(stem, "music peak dBFS", round(db(np.abs(mix).max()), 1), "with voice", round(db(np.abs(mix + v[:len(mix)]).max()), 1),
          "momentary max", round(float(momentary(mix).max()), 1))


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "lint":
        o, mods, problems = build()
        for p in problems:
            print("LINT:", p)
        print(f"c3: {len(RS.cue_notes(o, CID))} notes; {len(problems)} lint problems; built with {sorted(mods)}")
    elif cmd == "score":
        o, mods, _ = build()
        RS.print_score(o, CID)
    elif cmd == "part":
        part(int(sys.argv[2]))
    elif cmd == "join":
        join()
    elif cmd == "check":
        check(sys.argv[2:])
    elif cmd == "holes":
        meta, st = stems()
        holes(sum(st.values()), meta["t0"])
    elif cmd == "tune":
        tune()
    elif cmd == "pitch":
        pitch(sys.argv[2:])
    elif cmd == "excerpt":
        excerpt(float(sys.argv[2]), float(sys.argv[3]), sys.argv[4])
    else:
        window(sys.argv[1:])
