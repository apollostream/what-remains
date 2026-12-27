#!/usr/bin/env python3
"""c2_tools.py: render and listen to cue c2 (S04 to S06, 143 to 265 s) by measurement. Third pass (final lock).

    out/venv/bin/python src/music/c2_tools.py --render      # build the score, lint c2, render c2 only
    out/venv/bin/python src/music/c2_tools.py               # every measurement below; draws the curve
    out/venv/bin/python src/music/c2_tools.py --pitch       # also the pitch of every note (re-rendered alone, dry)
    out/venv/bin/python src/music/c2_tools.py --asr         # also: does every line still transcribe over the music
    out/venv/bin/python src/music/c2_tools.py --excerpts    # also write the two ten-second excerpts for the owner
    out/venv/bin/python src/music/c2_tools.py --zoom 201 212   # a spectrogram of a few seconds
    out/venv/bin/python src/music/c2_tools.py --score       # the note list as a score

--render builds every cue into one note list, as render_score.py does, but a neighbour's cue that does not
build (its writer may be half way through an edit) is left out with a warning instead of stopping this one.

Reads out/music/cues/c2/ and the placed voice out/vo4/narration.wav. Prints
  gaps       ruling 44: any stretch of the cue's stems under -60 dBFS for more than 1.5 s outside the silences
             named in src/edit/silences.json (there are none in this cue's range), and the quietest second
  balance    the four stems in the held bars of the two belief chords against the shares of truth/facts.mjs
  under      for every sentence: the music's loudness against the voice's (K-weighted, LU) at the mix gain,
             and the room in 1 to 4 kHz (whole sentence, and the weakest 400 ms window)
  open       the loudness of every gap of the voice and of the passages where the orchestra is alone
  hits       where the sound begins against its frame, for the three frame-bound entries
  strike     level before and after, the decay
  seams      the three notes that cross 265.0; the joins between the 40 s render pieces
  space      clicks, correlation, mono loss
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
import render_score as RS                                     # noqa: E402
import themes as T                                            # noqa: E402
from orchestra import SECTIONS                                # noqa: E402

SR = T.SR
CID = "c2"
CUE = os.path.join(T.FEATURE, "out", "music", "cues", CID)
CHECKS = os.path.join(T.FEATURE, "out", "music", "checks")
EXC = os.path.join(T.FEATURE, "out", "music", "excerpts")
VOICE = os.path.join(T.FEATURE, "out", "vo4", "narration.wav")
SILENCES = os.path.join(T.FEATURE, "src", "edit", "silences.json")
R0, R1 = 143.0, 265.0                                        # the cue's range
TIMING = os.path.join(T.FEATURE, "src", "voice", "timing3.json")
G = T.MIX_GAIN_DB                                             # the gain the mixer puts on the music under speech
ALONE = [(143.5, 145.0, "the last D, violas"), (145.0, 153.0, "the last D, lift"), (187.3, 190.4, "Q, four notes"),
         (192.1, 193.7, "the flute's echo"),
         (203.3, 205.5, "R's fourth bar"), (205.5, 206.5, "the strike"), (207.0, 211.5, "the decay"),
         (251.5, 255.0, "W and its mirror"), (255.0, 258.8, "W, the flute")]


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


# ------------------------------------------------------------------------------------------------ build, render
def build_score(verbose=True):
    """Every cue in one orchestra (so legato can cross a seam). Returns (orchestra, module of c2, lint of c2)."""
    import importlib.util
    mods = {}
    for f in sorted(os.listdir(RS.CUES)):
        if not f.endswith(".py") or f.startswith("_"):
            continue
        try:
            spec = importlib.util.spec_from_file_location("cue_" + f[:-3], os.path.join(RS.CUES, f))
            m = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(m)
            mods[f[:-3]] = m
        except Exception as e:                                # noqa: BLE001
            if f[:-3] == CID:
                raise
            print(f"WARNING: {f} does not load ({type(e).__name__}: {e}); left out of the build")
    o = RS.ScoreOrchestra(sr=SR, seed=T.SEED)
    problems = []
    stops = T.hard_stops()
    for cid, m in mods.items():
        if not hasattr(m, "build"):
            continue
        k = len(o.notes)
        try:
            m.build(o)
        except Exception as e:                                # noqa: BLE001
            if cid == CID:
                raise
            del o.notes[k:]
            if verbose:
                print(f"WARNING: {cid} does not build ({type(e).__name__}: {e}); left out of the build")
            continue
        for n in o.notes[k:]:
            n["x"]["cue"] = cid
        if cid != CID:
            continue
        t0, t1 = m.RANGE
        for n in o.notes[k:]:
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
    return o, mods[CID], problems


def lint_more(notes):
    """The cue's own promises, read from the note list."""
    out = []
    for n in notes:                                           # nothing starts in the five seconds after the strike
        d0, d1 = T.ev("after-strike")
        if d0 <= n["start"] < d1 and not n["x"].get("cont"):
            out.append(f"{n['inst']} {T.name(n['pitch'])} starts at {n['start']:.3f}, inside the decay ({d0} to {d1})")
        if abs(n["pitch"] % 12 - 6) < 0.01:
            out.append(f"F sharp at {n['start']:.3f} ({n['inst']}): forbidden between the rewind and the first 'Walk away'")
        if n["start"] < T.snap(T.ev("m-belief-chord-0")[0]) - 1e-6 and n["inst"] not in ("cellos", "violas"):
            out.append(f"{n['inst']} starts at {n['start']:.3f}, before the lamps take colour")
    first = {}
    for n in sorted(notes, key=lambda n: n["start"]):
        fam = RS.INSTRUMENTS[n["inst"]]["section"] if "section" in RS.INSTRUMENTS[n["inst"]] else None
        first.setdefault(fam, n["start"])
    # one player cannot play two notes: sustained notes of one wind voice must not overlap
    by = {}
    for n in notes:
        if n["inst"] in ("flute", "oboe", "clarinet", "bassoon", "horn", "trombone", "tuba") and n["art"] in ("sus", "vib"):
            by.setdefault((n["inst"], n["x"].get("voice")), []).append(n)
    for (inst, v), ns in by.items():
        ns.sort(key=lambda n: n["start"])
        for a_, b_ in zip(ns, ns[1:]):
            if a_["start"] + a_["dur"] - b_["start"] > 0.12 and not b_["x"].get("legato"):
                out.append(f"{inst} {v}: {T.name(a_['pitch'])} from {a_['start']:.2f} still sounds {a_['start'] + a_['dur'] - b_['start']:.2f} s "
                           f"into {T.name(b_['pitch'])} at {b_['start']:.2f}")
    return out, first


def render():
    o, m, problems = build_score()
    notes = RS.cue_notes(o, CID)
    more, _ = lint_more(notes)
    for p in problems + more:
        print("LINT:", p)
    print(f"{CID}: {len(notes)} notes; lint {'clean' if not problems + more else str(len(problems + more)) + ' problems'}")
    RS.render_cue(o, CID, m, force="--force" in sys.argv)


# ------------------------------------------------------------------------------------------------ measuring
def load():
    meta = json.load(open(os.path.join(CUE, "meta.json")))
    st = {s: sf.read(os.path.join(CUE, s + ".wav"), dtype="float32")[0] for s in SECTIONS}
    return meta["t0"], st


def kweight(x):
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), x.astype(np.float64), axis=0)
    return k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)


def lk(k, a, b):
    """Loudness of a K-weighted stretch, no gate (LUFS)."""
    return -0.691 + 10 * np.log10(max(float(np.mean(np.sum(k[a:b] ** 2, axis=1))), 1e-14))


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


def onset(x, i, pre=0.25, post=0.4, band=None):
    """Milliseconds from sample i to where the 2 ms envelope first stands 10 dB over what came before (and no
    more than 20 dB under the peak that follows): negative means the sound begins before the frame. band: look
    only there (the bite of an attack over a chord that is already sounding)."""
    x = x[i - int(pre * SR):i + int(post * SR)].astype(np.float64)
    if band:
        x = sosfilt(butter(4, list(band), "band", fs=SR, output="sos"), x, axis=0)
    e = np.abs(x).max(axis=1) if x.ndim == 2 else np.abs(x)
    w = 96
    env = np.sqrt(np.convolve(e ** 2, np.ones(w) / w, "same"))
    before = np.sqrt(np.mean(env[int(0.05 * SR):int((pre - 0.03) * SR)] ** 2))
    peak = env[int(pre * SR):].max()
    thr = max(3.16 * before, peak * 10 ** (-20 / 20))
    k0 = int((pre - 0.03) * SR)
    k = np.argmax(env[k0:] > thr)
    return 1000 * (k0 + k - int(pre * SR)) / SR, db(before), db(peak)


def gaps(t0, mix, lo=R0, hi=R1, floor=-60.0, longest=1.5, win=0.05):
    """Ruling 44. 50 ms windows of the summed stems; a gap is a run under `floor` dBFS longer than `longest`
    seconds, outside the named silences. Returns (gaps, quietest 1 s level, where)."""
    named = [(x["t0"], x["t1"]) for x in json.load(open(SILENCES))["silences"]]
    w = int(win * SR)
    a, b = int((lo - t0) * SR), min(len(mix), int((hi - t0) * SR))
    x = mix[a:a + (b - a) // w * w].astype(np.float64)
    lv = 10 * np.log10(np.mean(x.reshape(-1, w, 2) ** 2, axis=(1, 2)) + 1e-30)
    t = lo + np.arange(len(lv)) * win
    quiet = (lv < floor) & ~np.any([(t >= n0) & (t < n1) for n0, n1 in named], axis=0)
    out, k = [], 0
    while k < len(quiet):
        if quiet[k]:
            j = k
            while j < len(quiet) and quiet[j]:
                j += 1
            if (j - k) * win > longest:
                out.append((round(float(t[k]), 2), round(float(t[k] + (j - k) * win), 2)))
            k = j
        else:
            k += 1
    sec = int(1.0 / win)
    run = np.convolve(10 ** (lv / 10), np.ones(sec) / sec, "valid")
    i = int(np.argmin(run))
    return out, 10 * np.log10(run[i]), float(t[i]), (t, lv)


def main(argv):
    if "--render" in argv:
        render()
        return
    if "--score" in argv:
        o, m, _ = build_score(verbose=False)
        RS.print_score(o, CID)
        return
    t0, st = load()
    mix = sum(st.values())
    n = len(mix)
    sh0, sh1 = T.shares(0), T.shares(1)
    rep = {}
    gp, q_lv, q_at, (gt, glv) = gaps(t0, mix, lo=R0 + 0.5)
    rep["gaps"] = dict(floor_dbfs=-60.0, longest_s=1.5, gaps=gp, quietest_second_dbfs=round(q_lv, 1), at=round(q_at, 2),
                       under_50_dbfs_seconds=round(float(np.sum(glv < -50.0)) * 0.05, 2))
    print(f"gaps (ruling 44), {R0 + 0.5} to {R1}: stretches under -60 dBFS longer than 1.5 s: {gp or 'none'}; the quietest second is "
          f"{q_lv:.1f} dBFS at {q_at:.2f}; 50 ms windows under -50 dBFS: {int(np.sum(glv < -50.0))}; under -60: {int(np.sum(glv < -60.0))}")
    print("  quietest 50 ms window in each ten seconds: " + "  ".join(
        f"{a:.0f}:{glv[(gt >= a) & (gt < a + 10)].min():.1f}" for a in np.arange(145.0, R1, 10.0)))
    print("stems are (strings, brass, woodwinds, harp_keys_percussion); dB relative to the choir with the largest share")
    rep["balance"] = [balance(t0, st, a, b, sh, lab) for a, b, sh, lab in (
        (164.8, 168.0, sh0, "S04 complete, floor on D     "), (171.5, 176.5, sh0, "S04 first cycle of R        "),
        (181.5, 187.0, sh0, "S04 under the rule          "), (164.8, 195.0, sh0, "S04 the whole chord         "),
        (208.5, 211.5, sh1, "S05 the decay               "), (211.5, 220.0, sh1, "S05 under N0503             "),
        (220.0, 226.0, sh1, "S05 under N0503_3, _4       "), (209.0, 238.0, sh1, "S05 the whole chord         "))]

    # ---- the voice
    v, _ = sf.read(VOICE, dtype="float32", start=int(t0 * SR), stop=int(t0 * SR) + n)
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    kv, km = kweight(v), kweight(mix)
    bp = butter(4, [1000.0, 4000.0], "band", fs=SR, output="sos")
    mb, vb = sosfilt(bp, mix.astype(np.float64), axis=0), sosfilt(bp, v.astype(np.float64), axis=0)
    print(f"\nunder the voice, at the mix gain (+{G:g} dB on the music): LU = voice loudness less music loudness over the "
          f"sentence;\n1 to 4 kHz = the same in that band; least = the weakest 400 ms window in which the voice is within 15 dB of its sentence level")
    rows = []
    for s0, s1, sid in T.spoken():
        if s1 <= R0 or s0 >= R1:
            continue
        a, b = int((s0 - t0) * SR), int((s1 - t0) * SR)
        lu = lk(kv, a, b) - (lk(km, a, b) + G)
        vd = db(P.rms(vb[a:b]))
        room = vd - db(P.rms(mb[a:b])) - G
        hop = int(0.4 * SR)
        wins = [(db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])) - G, (j / SR) + t0) for j in range(a, b - hop + 1, hop // 2)
                if db(P.rms(vb[j:j + hop])) > vd - 15]
        lw = min(wins) if wins else (float("nan"), s0)
        rows.append(dict(id=sid, t0=s0, t1=s1, voice_lufs=round(lk(kv, a, b), 1), music_lufs=round(lk(km, a, b), 1),
                         lu_under=round(lu, 1), room_1_4k=round(room, 1), least_400ms=round(lw[0], 1), least_at=round(lw[1], 2)))
        flag = ("  <-- outside 10..14" if not 10 <= lu <= 14 else "") + ("  <-- band under 12" if room < 12 else "")
        print(f"  {sid} {s0:7.2f}-{s1:7.2f}  voice {lk(kv, a, b):6.1f}  music {lk(km, a, b):6.1f} (stem)  {lu:5.1f} LU under   "
              f"1-4 kHz {room:5.1f} dB, least {lw[0]:5.1f} at {lw[1]:.1f}{flag}")
    rep["under"] = rows
    lus = [r["lu_under"] for r in rows]
    print(f"  {len(rows)} sentences: LU under, least {min(lus):.1f}, median {np.median(lus):.1f}, most {max(lus):.1f}; "
          f"1-4 kHz least {min(r['room_1_4k'] for r in rows):.1f}, median {np.median([r['room_1_4k'] for r in rows]):.1f}; "
          f"windows under 6 dB: {sum(r['least_400ms'] < 6 for r in rows)}")

    # ---- in the open
    tm, mo = momentary(mix)
    tm = tm + t0
    print("\nin the open (stem level; add the mix gain): loudness of the stretch, and its loudest 400 ms")
    rep["open"] = []
    for a, b, lab in ALONE:
        sel = (tm >= a + 0.2) & (tm < b - 0.2)
        L = lk(km, int((a - t0) * SR), int((b - t0) * SR))
        rep["open"].append(dict(what=lab, t0=a, t1=b, lufs=round(L, 1), max_momentary=round(float(mo[sel].max()), 1)))
        print(f"  {a:7.2f}-{b:7.2f}  {lab:<18} {L:6.1f} LUFS   loudest 400 ms {mo[sel].max():6.1f}")
    print("\nloudness: momentary maximum per half bar (LUFS, stem); v = the voice sounds in it")
    row = []
    for k in range(int(142.5 / 1.25), int(267.5 / 1.25)):
        a, b = k * 1.25, (k + 1) * 1.25
        sel = (tm >= a) & (tm < b)
        if sel.any():
            row.append(f"{a:6.2f}:{mo[sel].max():5.1f}{'v' if T.speaking(a, b) else ' '}")
    for i in range(0, len(row), 8):
        print("  " + "  ".join(row[i:i + 8]))

    # ---- hit points
    print("\nhits: where the sound begins against its frame")
    rep["hits"] = []
    for eid, stem, lab in (("m-section-amber", "harp_keys_percussion", "the E choir, first struck sound"),
                           ("m-strike", "harp_keys_percussion", "the strike, percussion"), ("m-strike", "strings", "the strike, strings"),
                           ("m-strike", "brass", "the strike, brass"), ("m-strike", "woodwinds", "the strike, woodwinds"),
                           ("lights-let-go", "harp_keys_percussion", "the harp, as the lights let go")):
        t = T.snap(T.ev(eid)[0])
        ms, before, peak = onset(st[stem], int(round((t - t0) * SR)), band=(2500.0, 9000.0) if eid == "m-strike" else None)
        rep["hits"].append(dict(event=eid, stem=stem, frame=T.frame(t), t=t, onset_ms=round(ms, 1)))
        print(f"  {lab:<34} frame {T.frame(t)} ({t:.3f} s): begins {ms:+6.1f} ms; {before:6.1f} dBFS before, peak {peak:6.1f}")
    for eid, stem, lab in (("m-belief-chord-0", "strings", "strings open (blue)"), ("m-section-orange", "brass", "brass (orange)"),
                           ("m-section-green", "woodwinds", "woodwinds (green)")):
        t = T.snap(T.ev(eid)[0])
        i = int(round((t - t0) * SR))
        x = sosfilt(butter(4, [250.0, 1400.0], "band", fs=SR, output="sos"), st[stem].astype(np.float64), axis=0)
        lv = [db(P.rms(x[i + int(d * SR):i + int((d + 0.25) * SR)])) for d in (-0.3, 0.0, 0.25, 0.5, 1.0, 1.5)]
        full = [db(P.rms(st[stem][i + int(d * SR):i + int((d + 0.25) * SR)])) for d in (-0.3, 0.0, 0.25, 0.5, 1.0, 1.5)]
        print(f"  {lab:<34} frame {T.frame(t)} ({t:.3f} s): 250 to 1400 Hz in 250 ms windows from -0.3, 0, .25, .5, 1, 1.5 s: " +
              " ".join(f"{q:6.1f}" for q in lv) + "   whole band: " + " ".join(f"{q:6.1f}" for q in full))

    try:                                                      # Theme R's first plucked notes lie under a held chord: performed alone, dry
        from orchestra import Orchestra
        o_, _, _ = build_score(verbose=False)
        tr = T.ev("m-theme-r")[0]
        hitn = [nn for nn in RS.cue_notes(o_, CID) if abs(nn["start"] - tr) < 1e-4 and nn["art"] == "pizz"]
        oo = Orchestra(sr=SR, seed=T.SEED)
        oo.notes = [dict(nn, idx=k) for k, nn in enumerate(hitn)]
        x = oo.render(2.0, start_s=tr - 0.5, hall=False)["mix"]
        ms, before, peak = onset(x, int(0.5 * SR))
        rep["hits"].append(dict(event="m-theme-r", stem="alone, dry", frame=T.frame(tr), t=tr, onset_ms=round(ms, 1)))
        print(f"  {'Theme R, first plucked D (alone)':<34} frame {T.frame(tr)} ({tr:.3f} s): begins {ms:+6.1f} ms; {len(hitn)} notes, peak {peak:6.1f}")
    except Exception as e:                                    # noqa: BLE001
        print("  Theme R: not measured:", e)

    # ---- the strike
    ts = T.ev("m-strike")[0]
    i = int((ts - t0) * SR)
    sel = (tm >= ts - 0.2) & (tm < ts + 1.0)
    pk = db(np.abs(mix[i:i + SR]).max())
    print(f"\nstrike at {ts}: momentary maximum {mo[sel].max():.1f} LUFS, sample peak {pk:.1f} dBFS (peak over loudness {pk - mo[sel].max():.1f}); "
          f"per second after: " + " ".join(f"{mo[(tm >= ts + k) & (tm < ts + k + 1)].max():.1f}" for k in range(1, 7)))
    rep["strike"] = dict(momentary_max=round(float(mo[sel].max()), 1), sample_peak_dbfs=round(pk, 1))

    # ---- seams
    print("\nseams")
    for a in np.arange(t0 + RS.CHUNK_S, t0 + n / SR - 1, RS.CHUNK_S):
        j = int(round((a - t0) * SR))
        d = np.abs(np.diff(mix[j - 2400:j + 2400].mean(axis=1)))
        print(f"  render join at {a:.1f}: largest sample step within 50 ms {db(d.max()):.1f} dBFS, at the join {db(d[2398:2402].max()):.1f} dBFS, "
              f"level before/after {db(P.rms(mix[j - 4800:j])):.1f}/{db(P.rms(mix[j:j + 4800])):.1f}")
    j = int((R1 - t0) * SR)
    print(f"  at {R1}, 1 s before and after: " + "  ".join(f"{s[:7]} {db(P.rms(st[s][j - SR:j])):.1f}/{db(P.rms(st[s][j:j + SR])):.1f}" for s in SECTIONS))

    # ---- space, clicks
    seg = mix[int((R0 - t0) * SR):int((R1 + 2.5 - t0) * SR)]
    mono = seg.mean(axis=1)
    print(f"\nspace: correlation {P.correlation(seg):.2f}; mono loss {db(P.rms(seg)) - db(P.rms(np.stack([mono, mono], 1))):.1f} dB")
    try:
        o, m, _ = build_score(verbose=False)
        notes = RS.cue_notes(o, CID)
        ck = P.clicks(seg, allow=[nn["start"] - R0 for nn in notes])
        print("clicks:", ck if not isinstance(ck, list) else f"{len(ck)} {ck[:6]}")
    except Exception as e:                                    # noqa: BLE001
        notes = None
        print("clicks: not run:", e)

    if "--pitch" in argv and notes is not None:
        prow = P.check_pitches(None, notes)
        bad = [r for r in prow if not r["ok"]]
        cents = [abs(r["cents"]) for r in prow if r.get("cents") is not None]
        print(f"\npitch: {len(prow)} notes, worst {max(cents):.1f} cents, median {np.median(cents):.1f}, failures {len(bad)}")
        for r in sorted(prow, key=lambda r: -abs(r["cents"] or 0))[:8]:
            print("   ", {k: r[k] for k in r if k in ("inst", "name", "start", "cents", "art", "ok", "file", "shift")})
        rep["pitch"] = dict(notes=len(prow), worst=round(max(cents), 1), median=round(float(np.median(cents)), 1),
                            failures=[{k: (v if not isinstance(v, np.floating) else float(v)) for k, v in r.items()} for r in bad])

    if "--asr" in argv:
        from faster_whisper import WhisperModel
        import re
        import soxr
        sys.path.insert(0, os.path.join(T.FEATURE, "casting"))
        import measure as CM                                  # the casting director's word normaliser

        def words(s):
            s = re.sub(r"(?<=\d),(?=\d{3})", "", s)
            s = re.sub(r"\b(\d+)000\b", lambda m: CM.num_words(int(m.group(1))) + " thousand", s)
            return [{"kerb": "curb", "kerbs": "curbs"}.get(w, w) for w in CM.norm(s)]

        lines = [x for x in json.load(open(TIMING))["lines"] if R0 <= x["start"] < R1]
        both = v + mix * 10 ** (G / 20)
        ears = [WhisperModel(nm, device="cpu", compute_type="int8", cpu_threads=3) for nm in ("base.en", "small.en")]

        def hear(ear, x2):
            y = soxr.resample(x2.mean(axis=1), SR, 16000, quality="HQ").astype(np.float32)
            y = np.concatenate([np.zeros(6400, np.float32), y, np.zeros(6400, np.float32)])
            segs, _ = ear.transcribe(y, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False)
            return " ".join(sg.text for sg in segs).strip()

        print(f"\nrecogniser, on voice plus music at +{G:g} dB (base.en, then small.en if base misses)")
        rep["asr"] = []
        for x in lines:
            a, b = int((x["start"] - 0.3 - t0) * SR), int((x["end"] + 0.3 - t0) * SR)
            ok, heard, nm = False, "", ""
            for ear, nm in zip(ears, ("base.en", "small.en")):
                heard = hear(ear, both[a:b])
                ok = words(heard) == words(x["text"])
                if ok:
                    break
            note = ""
            if not ok:                                        # is it the music? ask about the voice alone
                alone = [hear(ear, v[a:b]) for ear in ears]
                note = "  | voice alone: " + "; ".join(f"{n2} {'ok' if words(h) == words(x['text']) else 'MISS: ' + h}"
                                                       for n2, h in zip(("base.en", "small.en"), alone))
            rep["asr"].append(dict(id=x["id"], ok=ok, by=nm, heard=heard, note=note))
            print(f"  {x['id']} {'ok' if ok else 'MISS'} ({nm}): {heard}{note}")

    json.dump(rep, open(os.path.join(CHECKS, "c2_round3.json"), "w"), indent=1, default=float)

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
        ax[1].plot(tm, mo + G, color="k", lw=1.0, label=f"music at the mix gain (+{G:g} dB)")
        ax[1].plot(tv + t0, np.where(mv > -40, mv - 12, np.nan), color="#c33", lw=0.6, label="voice less 12 LU")
        for a_ in ax:
            for s0, s1, sid in T.spoken():
                if R0 - 3 <= s0 < R1 + 2:
                    a_.axvspan(s0, s1, color="#ddd", alpha=0.6, lw=0)
            for k in range(57, 108):
                a_.axvline(k * 2.5, color="#bbb", lw=0.3)
            a_.set_xlim(R0 - 2, R1 + 2.5)
            a_.grid(axis="y", lw=0.3)
            a_.legend(loc="upper right", fontsize=8)
        ax[0].set_ylim(-70, -15)
        ax[1].set_ylim(-60, -8)
        ax[0].set_ylabel("momentary LUFS, stems")
        ax[1].set_ylabel("momentary LUFS, as mixed")
        ax[1].set_xlabel("film seconds (grey: the voice; lines: bars)")
        fig.tight_layout()
        fig.savefig(os.path.join(CHECKS, "c2_curve.png"), dpi=80)
        plt.close(fig)
    except ImportError:
        print("matplotlib not installed: no curve drawn")

    if "--zoom" in argv:
        a, b = float(argv[argv.index("--zoom") + 1]), float(argv[argv.index("--zoom") + 2])
        seg = mix[int((a - t0) * SR):int((b - t0) * SR)]
        marks = [(s0 - a, "v") for s0, s1, _ in T.spoken() if a <= s0 < b]
        P.spectrogram(seg, os.path.join(CHECKS, f"c2_zoom_{a:g}_{b:g}.png"), f"c2  {a:g} to {b:g} s", marks)

    if "--excerpts" in argv:
        os.makedirs(EXC, exist_ok=True)
        g = 10 ** (G / 20)
        for name, a, b in (("c2_r3_the_last_D_and_the_hundred_143_to_166", 143.0, 166.0),
                           ("c2_r3_the_ground_walks_to_the_strike_186_to_212", 186.0, 212.0),
                           ("c2_r3_the_lamp_the_run_W_and_its_mirror_232_to_265", 232.0, 265.0)):
            i0, i1 = int((a - t0) * SR), int((b - t0) * SR)
            fade = int(0.05 * SR)
            for kind, seg in (("music", mix[i0:i1].astype(np.float64) * g), ("with_voice", mix[i0:i1].astype(np.float64) * g + v[i0:i1])):
                seg = seg.copy()
                seg[:fade] *= np.linspace(0, 1, fade)[:, None]
                seg[-fade:] *= np.linspace(1, 0, fade)[:, None]
                sf.write(os.path.join(EXC, f"{name}_{kind}.wav"), seg.astype(np.float32), SR, subtype="PCM_24")
                print(f"excerpt {name}_{kind}.wav: {b - a:g} s, music at +{G:g} dB, peak {db(np.abs(seg).max()):.1f} dBFS")


if __name__ == "__main__":
    main(sys.argv[1:])
