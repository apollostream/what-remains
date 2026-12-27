#!/usr/bin/env python3
"""c1_tools.py: build, render and listen to cue c1 (0 to 145 s) by measurement, without the film-length stems.

    out/venv/bin/python src/music/c1_tools.py --lint        # build c1 alone, check the conventions, print the count
    out/venv/bin/python src/music/c1_tools.py --score       # print the cue as a score
    out/venv/bin/python src/music/c1_tools.py --render      # render the cue to out/music/cues/c1/ (as the runner does)
    out/venv/bin/python src/music/c1_tools.py               # assemble 0 to 150 s from the rendered cue, measure, draw
    out/venv/bin/python src/music/c1_tools.py --pitch       # also every note alone, against its written pitch
    out/venv/bin/python src/music/c1_tools.py --tune        # trim the plucked notes whose samples are out of tune (c1_tune.json)
    out/venv/bin/python src/music/c1_tools.py --asr         # also what a recogniser hears in each line over the music
    out/venv/bin/python src/music/c1_tools.py --excerpts    # also write the excerpts for the owner

c1 is built alone (cues/c01.py no longer builds against the re-timed events, and c1 has no slur across a seam), with
the runner's own lint, renderer and digest, so `render_score.py` finds the cue unchanged once c01.py is gone.
The measures are taken at the gains of the first mix (src/sound/mix.py): music +6 dB, voice -1.5 dB.
  loudness   momentary maximum and mean per bar (stem level)
  voice      under every sentence: K-weighted loudness of the voice over the music (ruling 29: 10 to 14 LU),
             the 1 to 4 kHz room, the least 400 ms window; and the music alone in every gap
  hits       the plucked notes that mark a frame: where their attack falls
  silence    ruling 44: every run of the stem under -60 dBFS (50 ms windows) longer than 1.5 s that is not inside a
             silence named in src/edit/silences.json; and the least level in each passage the editor calls thin
  stop       the level either side of the stop and of the rewind's start, and that between them is exactly zero
  rewind     level per half second, flutter (modulation near the grain rate), the D at the end
Third pass: every time is read from events.json (660 s, the voice of out/vo4). themes.FILM_S is the composer's and
may still say 605: this tool reads the length from events.json and sets it for its own run only.
"""
import importlib.util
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
T.FILM_S = float(T.events()["meta"]["seconds"])                # for this run only (see the header)
RS.N_FILM = int(round(T.FILM_S * SR))
END = 150.0
S02, CUT = T.seq("S02")[0], T.ev("m-cut-off")[0]                # 47.5, 115.0
RW0, RW1 = T.ev("m-reversed")                                   # 132.0, 140.0
SEAM = 145.0                                                    # the lift; c2 has been sounding since 143.0
TMP = os.path.join(T.FEATURE, "out", "tmp", "c1r3")
CHECKS = os.path.join(T.FEATURE, "out", "music", "checks")
EXC = os.path.join(T.FEATURE, "out", "music", "excerpts")
VOICE = os.path.join(T.FEATURE, "out", "vo4", "narration.wav")
MUSIC_DB, VOICE_DB = T.MIX_GAIN_DB, -1.5                      # the first mix's gains under speech


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def build():
    spec = importlib.util.spec_from_file_location("cue_c1", os.path.join(RS.CUES, "c1.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    mods = {"c1": m}
    o, problems = RS.build_all(mods)
    return o, mods, problems


def assemble(mods):
    n = int(END * SR)
    stems = {s: np.zeros((n, 2), np.float32) for s in SECTIONS}
    meta = json.load(open(os.path.join(RS.OUT, "cues", "c1", "meta.json")))
    a = int(round(meta["t0"] * SR))
    for s in SECTIONS:
        x, _ = sf.read(os.path.join(RS.OUT, "cues", "c1", s + ".wav"), dtype="float32")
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


def silences(mix, lo=0.0, hi=SEAM, floor_db=-60.0, win_s=0.05, tol_s=1.5):
    """Ruling 44. Runs of the stem under `floor_db` (rms of 50 ms windows) longer than `tol_s`, outside the named
    silences; the least 50 ms window and the least second of each passage the editor calls thin."""
    sil = json.load(open(os.path.join(T.FEATURE, "src", "edit", "silences.json")))
    w = int(win_s * SR)
    n = int(hi * SR) // w
    e = np.sqrt(np.mean(mix[:n * w].reshape(n, w, 2).astype(np.float64) ** 2, axis=(1, 2)))
    lev = 20 * np.log10(np.maximum(e, 1e-12))
    named = [(x["t0"], x["t1"], x["id"]) for x in sil["silences"]]
    quiet = lev < floor_db
    for a, b, _ in named:                                     # a named silence is not a gap
        quiet[int(a / win_s):int(np.ceil(b / win_s))] = False
    runs, i = [], int(lo / win_s)
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if (j - i) * win_s > tol_s:
                runs.append((round(i * win_s, 2), round(j * win_s, 2)))
            i = j
        else:
            i += 1
    print(f"ruling 44: {len(runs)} gaps over {tol_s} s under {floor_db:g} dBFS outside the named silences, {lo:g} to {hi:g} s"
          + ("" if not runs else ": " + ", ".join(f"{a} to {b}" for a, b in runs)))
    out_named = []
    for a, b, i in named:
        if a < hi:
            seg = lev[int(a / win_s):int(min(b, hi) / win_s)]
            out_named.append(dict(id=i, t0=a, t1=b, max_db=round(float(seg.max()), 1), after_2s_db=round(float(seg[int(2 / win_s):].max()), 1) if len(seg) > 2 / win_s else None))
            print(f"   named silence {i} {a:g} to {b:g}: loudest 50 ms {seg.max():.1f} dBFS" + (f"; after its first 2 s {seg[int(2 / win_s):].max():.1f}" if len(seg) > 2 / win_s else ""))
    k = int(1.0 / win_s)
    sec = 10 * np.log10(np.convolve(10 ** (lev / 10), np.ones(k) / k, mode="valid"))
    thin = []
    for x in sil.get("thin", []) + [dict(id="(c1) the hanging D into S02", t0=45.5, t1=50.0), dict(id="(c1) the rewind", t0=RW0, t1=RW1),
                                    dict(id="(c1) everything else, S02", t0=50.0, t1=CUT)]:
        if x["t0"] < hi:
            a, b = int(x["t0"] / win_s), int(min(x["t1"], hi) / win_s)
            thin.append(dict(id=x["id"], t0=x["t0"], t1=min(x["t1"], hi), least_50ms_db=round(float(lev[a:b].min()), 1),
                             least_1s_db=round(float(sec[a:max(a + 1, b - k)].min()), 1), at=round(float((a + np.argmin(lev[a:b])) * win_s), 2)))
            print(f"   {x['id']} {x['t0']:g} to {min(x['t1'], hi):g}: least 50 ms {thin[-1]['least_50ms_db']} dBFS at {thin[-1]['at']}, least second {thin[-1]['least_1s_db']}")
    return dict(gaps=runs, named=out_named, thin=thin)


def kweight(x):
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), x.astype(np.float64), axis=0)
    return k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)


def lufs(k, i0, i1):
    """Loudness of a K-weighted stereo span (no gate): the film's own running measure."""
    return -0.691 + 10 * np.log10(max(float(np.mean(np.sum(k[i0:i1] ** 2, axis=1))), 1e-14))


def momentary(mix):
    k = kweight(mix)
    p = np.concatenate([[0.0], np.cumsum(np.sum(k ** 2, axis=1))])
    w = int(0.4 * SR)
    return -0.691 + 10 * np.log10(np.maximum((p[w:] - p[:-w]) / w, 1e-14)), w


def band(x, lo=1000.0, hi=4000.0):
    return sosfilt(butter(4, [lo, hi], "band", fs=SR, output="sos"), x.astype(np.float64), axis=0)


def voice():
    v, _ = sf.read(VOICE, dtype="float32", stop=int(END * SR))
    return v if v.ndim == 2 else np.stack([v, v], axis=1)


def main(argv):
    os.makedirs(TMP, exist_ok=True)
    o, mods, problems = build()
    notes = RS.cue_notes(o, "c1")
    for p in problems:
        print("LINT:", p)
    print(f"c1: {len(notes)} notes; {len(problems)} lint problems; digest {RS.digest(o, 'c1', mods['c1'])}")
    if "--lint" in argv:
        return
    if "--score" in argv:
        RS.print_score(o, "c1")
        return
    if "--tune" in argv:                                      # plucked notes: measure, write the trims, until none is out
        path = os.path.join(HERE, "c1_tune.json")
        table = json.load(open(path)) if os.path.exists(path) else {}
        rows = P.check_pitches(None, [n for n in notes if n["art"] in ("pizz", "spic")])
        out = [r for r in rows if abs(r["cents"]) > 6.0]
        for r in out:
            k = f"{r['inst']}|{int(r['pitch'])}|{r['start']:.3f}"
            table[k] = round(table.get(k, 0.0) - (0.5 if k in table else 1.0) * r["cents"], 1)     # damped the second time
        json.dump(table, open(path, "w"), indent=0, sort_keys=True)
        c = [abs(r["cents"]) for r in rows]
        print(f"plucked: {len(rows)} notes, worst {max(c):.1f} cents, median {np.median(c):.1f}; {len(out)} over 6 cents trimmed; {len(table)} trims in c1_tune.json")
        return
    if "--render" in argv:
        RS.render_cue(o, "c1", mods["c1"], force="--force" in argv)
        return
    mix = assemble(mods)
    sf.write(os.path.join(TMP, "first_telling.wav"), mix, SR, subtype="FLOAT")
    mo, w = momentary(mix)
    print("bar: time  momentary max / mean LUFS (stem level)")
    row = []
    for bar in range(1, 59):
        i0, i1 = int((bar - 1) * 2.5 * SR), int(bar * 2.5 * SR) - w
        row.append(f"{bar}:{(bar - 1) * 2.5:.1f} {mo[i0:i1].max():.0f}/{10 * np.log10(np.mean(10 ** (mo[i0:i1] / 10))):.0f}")
    for i in range(0, len(row), 8):
        print("   " + "   ".join(row[i:i + 8]))
    v = voice()
    g_m, g_v = 10 ** (MUSIC_DB / 20), 10 ** (VOICE_DB / 20)
    km, kv = kweight(mix * g_m), kweight(v * g_v)
    mb, vb = band(mix * g_m), band(v * g_v)
    hop = int(0.4 * SR)
    res = []
    print(f"under the voice, at the first mix's gains (music {MUSIC_DB:+g} dB, voice {VOICE_DB:+g} dB):")
    sp = [s for s in T.spoken() if s[0] < SEAM]
    for s0, s1, sid in sp:
        i0, i1 = int(s0 * SR), int(s1 * SR)
        lv, lm = lufs(kv, i0, i1), lufs(km, i0, i1)
        v_db, m_db = db(P.rms(vb[i0:i1])), db(P.rms(mb[i0:i1]))
        wins = [(db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])), j / SR) for j in range(i0, i1 - hop + 1, hop // 2)
                if db(P.rms(vb[j:j + hop])) > v_db - 15]
        at = min(wins)[1] if wins else 0.0
        wins = [x[0] for x in wins]
        res.append(dict(id=sid, t0=s0, t1=s1, voice_lufs=round(lv, 1), music_lufs=round(lm, 1), under_lu=round(lv - lm, 1),
                        room_1_4k_db=round(v_db - m_db, 1), least_400ms_db=round(min(wins), 1) if wins else None))
        print(f"   {sid} {s0:7.2f}-{s1:7.2f}  voice {lv:6.1f}  music {lm:6.1f} LUFS  under by {lv - lm:5.1f} LU   "
              f"1-4 kHz room {v_db - m_db:5.1f} dB  least 400 ms {min(wins) if wins else 0:5.1f} at {at:.2f}")
    print("in the gaps (music alone, at the same gain):")
    edges = [(0.0, 1.5, "")] + sp + [(END, END, "")]
    gaps = []
    for (_, a1, _), (b0, _, nxt) in zip(edges, edges[1:]):
        if b0 - a1 >= 1.5 and a1 < SEAM:
            i0, i1 = int(a1 * SR), int(min(b0, SEAM) * SR)
            gaps.append(dict(t0=a1, t1=b0, music_lufs=round(lufs(km, i0, i1), 1),
                             momentary_max=round(float(mo[i0:max(i0 + 1, i1 - w)].max() + MUSIC_DB), 1)))
            print(f"   {a1:7.2f}-{b0:7.2f}  music {gaps[-1]['music_lufs']:6.1f} LUFS, momentary max {gaps[-1]['momentary_max']:6.1f}")
    # the plucked notes that mark a frame, each rendered alone
    hits = []
    for tag in ("hit",):
        for t in sorted({n["start"] for n in notes if n["x"].get("hit")}):
            keep = o.notes
            o.notes = [n for n in keep if n["x"].get("hit") and n["start"] == t]
            o.only = None
            x = o.render(length_s=1.0, start_s=t - 0.25, hall=False)["mix"]
            o.notes = keep
            e = np.abs(x).max(axis=1)
            first = int(np.argmax(e > 1e-6)) / SR - 0.25
            env = np.convolve(e, np.ones(96) / 96)[:len(e)]
            half = int(np.argmax(env > 0.5 * env.max())) / SR - 0.25
            hits.append(dict(t=t, frame=T.frame(t), on_frame=T.on_frame(t), first_sound_ms=round(1000 * first, 1), half_height_ms=round(1000 * half, 1)))
            print(f"hit {tag} at {t:.3f} (frame {T.frame(t)}, on a frame: {T.on_frame(t)}): first sound {1000 * first:+.1f} ms, half height {1000 * half:+.1f} ms")
    # the bowed arrivals that meet a cut or a picture event: the first violins alone, each note's pitch tracked
    import check_cue as CC
    marks = {round(T.ev("shadows-meet")[0], 3): "the arms meet", S02 + 21 * 0.625: "cut to the tag", S02 + 20.0: "cut to the folder",
             round(T.ev("card-laid")[0], 3): "the card laid", S02 + 45.0: "statement 3", round(T.ev("credit-rises")[0], 3): "the credits (tonic)",
             round(T.ev("credit-rises")[0] + 1.0, 3): "credits: A", round(T.ev("credit-rises")[0] + 2.0, 3): "credits: F sharp",
             round(T.ev("credit-rises")[0] + 3.5, 3): "credits: E, the last note"}
    keep = o.notes
    o.notes = [n for n in keep if n["inst"] == "violins1" and n["x"].get("voice") == "s02.v1"]
    o.only = None
    x = o.render(length_s=62.0, start_s=55.0, hall=False)["mix"].mean(axis=1).astype(np.float64)
    want = [n for n in o.notes if round(n["x"].get("written", n["start"]), 3) in marks]
    o.notes = keep
    for n, r in zip(want, CC.track(x, 55.0, want)):
        tw = round(n["x"].get("written", n["start"]), 3)
        late = None if r.get("arrives") is None else round(1000 * (r["arrives"] - tw), 0)
        hits.append(dict(t=tw, what=marks[tw], note=T.name(n["pitch"]), frame=T.frame(tw), on_frame=T.on_frame(tw), pitch_arrives_ms=late))
        print(f"arrival {marks[tw]}: {T.name(n['pitch'])} written {tw:.3f} (frame {T.frame(tw)}, on a frame: {T.on_frame(tw)}), pitch arrives {late} ms after")
    # ruling 44
    sil = silences(mix)
    # the stop
    a, b = int(CUT * SR), int(RW0 * SR)
    print(f"stop: last 50 ms before {CUT:g} {db(P.rms(mix[a - int(0.056 * SR):a - int(0.006 * SR)])):.1f} dBFS; "
          f"{CUT:g} to {RW0:g} max abs {np.abs(mix[a:b]).max():.1e}; first 50 ms after {RW0:g} {db(P.rms(mix[b:b + int(0.05 * SR)])):.1f} dBFS")
    print("the credits, level per half second (dBFS rms): " + "  ".join(
        f"{108 + 0.5 * i:.1f}:{db(P.rms(mix[int((108 + 0.5 * i) * SR):int((108.5 + 0.5 * i) * SR)])):.0f}" for i in range(14)))
    for t in (SEAM - 5.0, SEAM - 2.5, SEAM - 2.0, SEAM - 0.4, SEAM, SEAM + 1.0, SEAM + 2.0, SEAM + 2.5):
        print(f"seam to c2 (c1 alone): level at {t} over 0.4 s {db(P.rms(mix[int(t * SR):int((t + 0.4) * SR)])):.1f} dBFS")
    # the rewind
    print("rewind, level per half second (dBFS rms):  " + "  ".join(
        f"{RW0 + 0.5 * i:.1f}:{db(P.rms(mix[int((RW0 + 0.5 * i) * SR):int((RW0 + 0.5 + 0.5 * i) * SR)])):.0f}" for i in range(26)))
    seg = mix[int((RW0 + 0.3) * SR):int((RW0 + 3.5) * SR)].mean(axis=1).astype(np.float64)
    env = np.abs(seg)
    env = sosfilt(butter(2, 80.0, "low", fs=SR, output="sos"), env)[::48]          # 1 kHz envelope
    spec = np.abs(np.fft.rfft((env - env.mean()) * np.hanning(len(env))))
    f = np.fft.rfftfreq(len(env), 1 / 1000.0)
    ref = np.sqrt(np.mean(spec[(f > 2) & (f < 60)] ** 2))
    pk = spec[(f > 28) & (f < 40)].max()
    print(f"rewind flutter: envelope peak in 28 to 40 Hz is {db(pk / ref):.1f} dB over the 2 to 60 Hz average")
    for t in (3.0, 12.0, 20.0, 27.0, 33.0, 37.0, 38.9, 46.5, RW1 - 1.0, RW1 - 0.4, RW1 + 0.5, RW1 + 2.0, RW1 + 4.5, RW1 + 6.0):
        x = mix[int(t * SR):int((t + 0.35) * SR)].mean(axis=1).astype(np.float64)
        f0 = detect_f0(x, SR, lo=150, hi=600)
        print(f"   pitch at {t}: {f0 and round(f0, 1)} Hz ({f0 and round(1200 * np.log2(f0 / T.hz(62)), 1)} cents from D4), "
              f"level {db(P.rms(x)):.1f} dBFS")
    allow = [n["start"] - 1.0 for n in notes if n["art"] in ("pizz", "spic")]
    clicks = P.clicks(mix[int(1.0 * SR):int(CUT * SR)], allow)
    print(f"clicks 1 to {CUT:g}:", clicks)
    print(f"clicks {RW0 - 0.1:g} to {END:g}:", P.clicks(mix[int((RW0 - 0.1) * SR):int(END * SR)], [0.1]))
    seg = mix[int(S02 * SR):int(CUT * SR)]
    mono = round(db(P.rms(seg.mean(axis=1))) - db(np.sqrt(0.5 * (P.rms(seg[:, 0]) ** 2 + P.rms(seg[:, 1]) ** 2))), 2)
    print("S02: correlation", P.correlation(seg), " mono loss dB", mono, " ", P.loudness(seg))
    out = dict(notes=len(notes), lint=problems, voice=res, gaps=gaps, hits=hits, s02=P.loudness(seg), mono_loss_db=mono, ruling44=sil)
    if "--pitch" in argv:
        rows = P.check_pitches(None, notes)
        sus = [r for r in rows if r["art"] not in ("pizz", "spic")]
        short = [r for r in rows if r["art"] in ("pizz", "spic")]
        for name, rr in (("sustained", sus), ("plucked", short)):
            c = [abs(r["cents"]) for r in rr]
            print(f"pitch, {name}: {len(rr)} notes, worst {max(c):.1f} cents, median {np.median(c):.1f}; over 15 cents: "
                  + ", ".join(f"{r['inst']} {r['name']} at {r['start']} ({r['cents']:+.1f})" for r in rr if abs(r["cents"]) > 15))
        out["pitch"] = rows
    if "--asr" in argv:
        sys.path.insert(0, os.path.join(T.FEATURE, "src", "voice"))
        import re
        import soxr
        from faster_whisper import WhisperModel

        def words(s):
            return re.sub(r"[^a-z0-9 ]", "", s.lower().replace("15%", "fifteen percent").replace("-", " ")).split()
        ears = [WhisperModel(nm, device="cpu", compute_type="int8", cpu_threads=2) for nm in ("base.en", "small.en")]
        full = (mix * g_m + v * g_v).mean(axis=1)
        heard_all = []
        for n in T.events()["narration"]:
            if n["t0"] >= SEAM:
                break
            a, b = int((n["t0"] - 0.3) * SR), int((n["t1"] + 0.3) * SR)
            x16 = soxr.resample(full[a:b].astype(np.float32), SR, 16000, quality="HQ").astype(np.float32)
            x16 = np.concatenate([np.zeros(6400, np.float32), x16, np.zeros(6400, np.float32)])
            got = []
            for ear in ears:
                segs, _ = ear.transcribe(x16, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False)
                got.append(" ".join(s.text for s in segs).strip())
                if words(got[-1]) == words(n["text"]):
                    break
            ok = words(got[-1]) == words(n["text"])
            heard_all.append(dict(id=n["id"], ok=ok, model="base.en" if len(got) == 1 else "small.en", heard=got[-1]))
            print(f"asr {n['id']}: {'ok' if ok else 'MISHEARD'} ({heard_all[-1]['model']})  {got[-1]!r}")
        out["asr"] = heard_all
    os.makedirs(CHECKS, exist_ok=True)
    json.dump(out, open(os.path.join(CHECKS, "c1.json"), "w"), indent=1, default=float)
    if "--draw" in argv or "--excerpts" in argv:
        sp_m = [(s0, "v") for s0, _, _ in T.spoken()]
        for name, lo, hi in (("a_0_48", 0.0, 48.0), ("b_47_82", 47.0, 82.0), ("c_80_116", 80.0, 116.0), ("d_130_150", 130.0, 150.0)):
            P.spectrogram(mix[int(lo * SR):int(hi * SR)], os.path.join(CHECKS, f"c1_{name}.png"),
                          f"c1  {lo:g} to {hi:g} s   (v = a sentence begins)", [(t - lo, m) for t, m in sp_m if lo <= t < hi])
    if "--excerpts" in argv:
        os.makedirs(EXC, exist_ok=True)
        for name, lo, hi in (("c1_round3_the_prologue_and_the_question_0.0_to_50.0", 0.0, 50.0),
                             ("c1_round3_the_end_the_credits_and_the_stop_98.0_to_118.0", 98.0, 118.0),
                             ("c1_round3_the_rewind_and_the_last_D_131.0_to_149.0", 131.0, 149.0)):
            a, b = int(lo * SR), int(hi * SR)
            x = mix[a:b] * g_m
            sf.write(os.path.join(EXC, name + "_music.wav"), x, SR, subtype="PCM_24")
            sf.write(os.path.join(EXC, name + "_with_voice.wav"), x + v[a:b] * g_v, SR, subtype="PCM_24")
            print("excerpt", name, f"music peak {db(np.abs(x).max()):.1f} dBFS, momentary max {mo[a:b - w].max() + MUSIC_DB:.1f} LUFS "
                  f"(music {MUSIC_DB:+g} dB, voice {VOICE_DB:+g} dB, as the first mix set them)")


if __name__ == "__main__":
    main(sys.argv[1:])
