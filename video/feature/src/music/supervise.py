#!/usr/bin/env python3
"""supervise.py: the whole score examined as one piece. The score supervisor's bench.

    out/venv/bin/python src/music/supervise.py            # measure out/music/stems, write the plot and the json
    out/venv/bin/python src/music/supervise.py --deliver  # also write out/music/score_mix.wav

Reads the four stems (the lock's length, 660 s) (render_score.py all), the note list, events.json and the narration. Writes
out/music/score_arc.png (loudness against time: sequences, narration, the plan's targets, hit points),
out/music/checks/score.json (every number below) and prints:
  zero     the two hard stops, sample by sample, in every stem
  arc      momentary loudness per plan row against SCORE_PLAN.md's target
  hits     every hit point: where the attack lands against its frame (never early, within one frame)
  seams    each cue seam: level either side, pitch classes either side, notes written twice
  voice    1 to 4 kHz under every sentence, at the stems' level and at the mix gain
  alone    the passages where the orchestra is alone: attacks, pitches, the top line, so they can be read
  rules    F natural / F sharp; players against lit worlds; brass and metal where the plan allows them
  space    clicks, correlation, mono loss, the last second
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
from orchestra import INSTRUMENTS, SECTIONS, Orchestra        # noqa: E402

SR = T.SR
OUT = os.path.join(T.FEATURE, "out", "music")
VOICE = os.path.join(T.FEATURE, "out", "vo4", "narration.wav")   # the storyteller, the voice of record (round 3)
SILENCES = json.load(open(os.path.join(T.FEATURE, "src", "edit", "silences.json")))
FRAME = 1.0 / T.FPS

MUSIC_DB, VOICE_DB = T.MIX_GAIN_DB, -1.5                      # the first mix's static gains: every "under" figure is at these
UNDER = (10.0, 14.0)                                          # ruling 29: the music this far under the voice where it speaks
E = lambda k: T.ev(k)[0]                                      # noqa: E731

# The second pass's dynamic plan (ruling 29). Levels are momentary loudness of the stems as rendered; the mixer adds
# MUSIC_DB. (label, t0, t1, lo, hi, how): how = "max" (the loudest 400 ms in the span lies in lo..hi) or "below".
# Under speech the plan is not a box here: it is the 10 to 14 LU of the "under" section, sentence by sentence.


def plan():
    """Third pass, the final round 3 lock: every span is an event of events.json. Where the orchestra is alone."""
    return [
        ("S01 viola asks", E("m-theme-q-viola"), E("m-theme-q-viola") + 9.0, -40, -33, "max"),
        ("S02 cadence and roll", E("m-cadence"), E("m-cut-off"), -28, -23, "max"),
        ("S03 rewind", E("m-reversed"), T.ev("m-reversed")[1], -32, -26, "max"),
        ("S05 strike", E("m-strike"), E("m-strike") + 1.0, -23.5, -20.5, "max"),
        ("S06 W alone", E("m-alone-1"), T.ev("m-alone-1")[1], -30, -25, "max"),
        ("S07 gate 2", E("m-gate-2"), E("m-gate-2") + 5.5, -31, -26, "max"),
        ("S07 Q in F", E("m-theme-q-major"), T.ev("m-theme-q-major")[1], -30, -25, "max"),
        ("S08 THE DOOR", E("m-door"), E("m-door") + 2.5, -17.5, -15, "max"),
        ("S09 forte hold", E("m-forte-hold"), T.ev("m-forte-hold")[1], -23.5, -20.5, "max"),
        ("S09 D major alone", E("m-d-major"), E("m-d-major") + 2.0, -29, -24, "max"),
        ("S10 the eleven", E("m-alone-years"), T.ev("m-alone-years")[1], -31, -26, "max"),
        ("S10 all hundred", 518.1, 523.5, -31, -26, "max"),
        ("S11 title", E("m-theme-q-complete"), E("m-glock-1") + 1.0, -28, -23, "max"),
        ("S11 one line", E("m-glock-1") + 1.0, 566.5, -36, -29, "max"),
        ("S12 the three stops", 612.1, 617.2, -34, -27, "max"),
        ("S13 last chord", E("m-final-chord"), E("m-final-chord") + 2.5, -32, -27, "max"),
        ("S13 the book's tune", 650.0, E("m-glock-2") + 1.0, -34, -27, "max"),
    ]


CUES12 = [(q["id"], q["t0"], q["t1"]) for q in T.events()["sequences"]]      # the cue sheet's rows: one to a sequence
# Picture-bound moments that are not struck (bowed or blown entries on a cut or a word): where the stem's level rises.
SYNC = [("prologue viola", "m-prologue-viola"), ("the question", "m-theme-q-viola"), ("first telling", "m-first-telling"),
        ("cadence", "m-cadence"), ("violas take the D", 143.0), ("blue lamps", "m-belief-chord-0"),
        ("orange group", "m-section-orange"), ("green group", "m-section-green"), ("theme R", "m-theme-r"), ("W", "m-alone-1"),
        ("Q in F", "m-theme-q-major"), ("three players", "m-three-players"), ("D major", "m-d-major"),
        ("two players", "m-two-players"), ("years", "m-alone-years"), ("horn", "m-horn-q"), ("title", "m-theme-q-complete"),
        ("line returns", "m-line-returns"), ("the page", "m-page-chamber"), ("Q quietly", "m-theme-q-quiet"),
        ("final chord", "m-final-chord")]


def alone(min_s=3.0):
    """Every stretch of min_s or more with no voice, inside the music's own spans."""
    return [(round(a + 0.2, 2), round(b - 0.2, 2)) for a, b in T.gaps(min_s) if b > 10.0]


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def kweight(x):
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), x.astype(np.float64), axis=0)
    return k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)


def momentary(mix, hop=0.1, win=0.4):
    """Momentary loudness every `hop` s; value i is the window ENDING at times[i]."""
    p = np.zeros(len(mix) + 1)
    step = 40 * SR
    zi = None
    k1 = butter(2, 38.0, "high", fs=SR, output="sos")
    k2 = butter(2, 1500.0, "high", fs=SR, output="sos")
    from scipy.signal import sosfilt_zi
    z1 = np.zeros((k1.shape[0], 2, 2))
    z2 = np.zeros((k2.shape[0], 2, 2))
    acc = 0.0
    for a in range(0, len(mix), step):
        x = mix[a:a + step].astype(np.float64)
        k, z1 = sosfilt(k1, x, axis=0, zi=z1)
        h, z2 = sosfilt(k2, k, axis=0, zi=z2)
        e = np.sum((k + 0.58 * h) ** 2, axis=1)
        c = np.cumsum(e) + acc
        p[a + 1:a + 1 + len(x)] = c
        acc = c[-1]
    w, h = int(win * SR), int(hop * SR)
    idx = np.arange(w, len(mix) + 1, h)
    return idx / SR, -0.691 + 10 * np.log10(np.maximum((p[idx] - p[idx - w]) / w, 1e-14))


def band(x, lo=1000.0, hi=4000.0):
    return sosfilt(butter(4, [lo, hi], "band", fs=SR, output="sos"), x.astype(np.float64), axis=0)


def env(x, ms=2.0):
    """Level of |x| over the last `ms` (causal)."""
    w = int(ms * SR / 1000)
    a = np.abs(x).max(axis=1).astype(np.float64) if x.ndim == 2 else np.abs(x).astype(np.float64)
    c = np.concatenate([[0.0], np.cumsum(a * a)])
    out = np.zeros(len(a))
    out[w - 1:] = np.sqrt((c[w:] - c[:-w]) / w)
    return out


def onset(stem_sum, t, pre=0.12, post=0.20):
    """Where an attack written at t lands. Returns ms relative to t:
       rise: the first instant the 2 ms level stands 6 dB over the loudest 2 ms of the 100 ms before t - 5 ms;
       steepest: the largest 5 ms rise in level, anywhere from t - pre to t + post (negative = early)."""
    a = int(round((t - pre) * SR))
    x = stem_sum[a:a + int((pre + post) * SR)]
    e = env(x, 2.0)
    i_t = int(pre * SR)
    before = e[int(0.01 * SR):i_t - int(0.005 * SR)].max() if i_t > int(0.02 * SR) else 0.0
    thr = max(before * 2.0, 1e-6)
    over = np.where(e[i_t - int(0.005 * SR):] > thr)[0]
    rise = None if not len(over) else (over[0] - int(0.005 * SR)) / SR * 1000
    e5 = env(x, 5.0) + 1e-7
    step = int(0.005 * SR)
    d = e5[step:] - e5[:-step]
    j = int(np.argmax(d))
    return dict(rise_ms=None if rise is None else round(float(rise), 1), steepest_ms=round(float((j + step / 2 - i_t) / SR * 1000), 1),
                level_before_db=round(db(before), 1), level_after_db=round(db(e[i_t:i_t + int(0.1 * SR)].max()), 1))


def chroma(x, n_top=4):
    """Pitch classes carrying the energy of x (mono), strongest first, with their share."""
    w = np.hanning(len(x))
    s = np.abs(np.fft.rfft(x * w)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    ok = (f > 60) & (f < 2000)
    pc = np.zeros(12)
    m = 69 + 12 * np.log2(f[ok] / 440.0)
    near = np.abs(m - np.round(m)) < 0.3
    np.add.at(pc, (np.round(m[near]).astype(int)) % 12, s[ok][near])
    pc /= pc.sum() + 1e-30
    order = np.argsort(-pc)[:n_top]
    return [(T.NAMES[i], round(float(pc[i]), 2)) for i in order if pc[i] > 0.04]


def players_sounding(notes, t):
    return sum(int(n["x"].get("players", INSTRUMENTS[n["inst"]].get("players", 1))) for n in notes
               if n["start"] <= t < n["start"] + n["dur"] and n["art"] in ("sus", "trem", "vib", "mute"))


def main(argv):
    mods = RS.load_cues()
    o, problems = RS.build_all(mods)
    notes = sorted(o.notes, key=lambda n: n["start"])
    st = {s: sf.read(os.path.join(OUT, "stems", s + ".wav"), dtype="float32")[0] for s in SECTIONS}
    mix = st[SECTIONS[0]].copy()
    for s in SECTIONS[1:]:
        mix += st[s]
    res = dict(lint=problems, notes=len(notes))
    print(f"{len(notes)} notes; lint problems {len(problems)}; stems {len(mix) / SR:.3f} s")

    # ------------------------------------------------------------------ zero
    res["zero"] = []
    for t0, t1 in T.hard_stops():
        a, b = int(round(t0 * SR)), int(round(t1 * SR))
        row = dict(t0=t0, t1=t1, max_abs={s: float(np.abs(st[s][a:b]).max()) for s in SECTIONS},
                   last_50ms_before_dbfs=round(db(P.rms(mix[a - 2400:a])), 1), first_50ms_after_dbfs=round(db(P.rms(mix[b:b + 2400])), 1),
                   last_sample_before=float(np.abs(mix[a - 1]).max()))
        res["zero"].append(row)
        print(f"zero {t0}..{t1}: max |x| per stem {row['max_abs']}; before {row['last_50ms_before_dbfs']} dBFS, after {row['first_50ms_after_dbfs']} dBFS")
    a0 = int(round(E("m-prologue-viola") * SR))
    res["before_first_note_max_abs"] = float(np.abs(mix[:a0]).max())
    print(f"before the first note ({E('m-prologue-viola')} s): max |x|", res["before_first_note_max_abs"])

    # ------------------------------------------------------------------ arc
    tt, mo = momentary(mix)
    rows = []
    for label, t0, t1, lo, hi, how in plan():
        sel = (tt >= t0 + 0.4) & (tt <= t1)
        mx, mean = float(mo[sel].max()), float(10 * np.log10(np.mean(10 ** (mo[sel] / 10))))
        ok = (lo <= mx <= hi) if how == "max" else (mx <= hi)
        rows.append(dict(label=label, t0=t0, t1=t1, max=round(mx, 1), mean=round(mean, 1), lo=lo, hi=hi, ok=bool(ok), at=round(float(tt[sel][np.argmax(mo[sel])]), 1)))
        print(f"arc  {'ok ' if ok else 'OUT'} {label:<26} {t0:>6.1f}-{t1:<6.1f} max {mx:6.1f} at {rows[-1]['at']:6.1f}  mean {mean:6.1f}   plan {lo}..{hi}")
    res["arc"] = rows
    # the twelve cues of SCORE_PLAN.md, for the cue sheet
    res["cues"] = []
    for cid, t0, t1 in CUES12:
        inside = [n for n in notes if t0 <= n["x"].get("written", n["start"]) < t1]
        sel = (tt >= t0 + 0.4) & (tt <= min(t1 + 0.0, T.FILM_S))
        sounding = mo[sel] > -70
        first = min((n["start"] for n in inside), default=None)
        last = max((n["start"] + n["dur"] for n in inside), default=None)
        insts = {}
        for n in inside:
            insts[n["inst"]] = insts.get(n["inst"], 0) + 1
        tags = sorted({str(n["x"].get("tag")) for n in inside if n["x"].get("tag")})
        pl = max((players_sounding(notes, t) for t in np.arange(t0, t1, 0.5)), default=0)
        res["cues"].append(dict(id=cid, t0=t0, t1=t1, notes=len(inside), first_note=first, last_release=last, instruments=insts, tags=tags,
                                max_momentary=round(float(mo[sel].max()), 1), at=round(float(tt[sel][np.argmax(mo[sel])]), 1),
                                mean_when_sounding=round(float(10 * np.log10(np.mean(10 ** (mo[sel][sounding] / 10)))), 1) if sounding.any() else None,
                                seconds_sounding=round(float(sounding.sum() * 0.1), 1), most_players_sustaining=int(pl),
                                files=sorted({n["x"]["cue"] for n in inside})))
    order = np.argsort(-mo)
    top = []
    for i in order:
        if all(abs(tt[i] - t) > 5 for t, _ in top):
            top.append((float(tt[i]), float(mo[i])))
        if len(top) == 6:
            break
    res["loudest"] = top
    print("loudest moments (s, LUFS momentary):", "  ".join(f"{t:.1f}:{v:.1f}" for t, v in top))
    full = P.loudness(mix)
    res["whole"] = full
    print("whole score:", full)

    # ------------------------------------------------------------------ hits
    # Each note written on (or within 30 ms after) a hit point is performed alone and dry: where its sound
    # begins (0.3% of its peak) and where it reaches a tenth of its peak, against the frame. A slurred note
    # has no attack: its pitch is tracked in the stem instead (the three "Walk away" turns).
    res["hits"] = []
    named = {}
    for group in ("music", "picture", "text"):
        for m in T.events()[group]:
            named.setdefault(T.frame(m.get("t0", m.get("t"))), m["id"])
    instants = sorted({T.frame(n["start"]) for n in notes if n["x"].get("hit")})
    for fr in instants:
        t = fr / T.FPS
        near = [n for n in notes if -0.08 < n["start"] - t < 0.035]
        rows = []
        for n in near:
            if n["x"].get("legato"):
                continue
            q = Orchestra(sr=SR, seed=T.SEED)
            q.notes = [dict(n, idx=0, x=dict(n["x"]))]
            x = np.abs(q.render(0.6, start_s=t - 0.1, hall=False)["mix"]).max(axis=1)
            if x.max() <= 0:
                continue
            rows.append(dict(inst=n["inst"], name=T.name(n["pitch"]), art=n["art"], hit=bool(n["x"].get("hit")),
                             written_ms=round(1000 * (n["start"] - t), 1), first_ms=round(1000 * (np.argmax(x > 0.003 * x.max()) / SR - 0.1), 1),
                             tenth_ms=round(1000 * (np.argmax(x > 0.1 * x.max()) / SR - 0.1), 1), peak=float(x.max()),
                             percussive=bool(n["art"] in ("pizz", "spic", "stac", "mute") or INSTRUMENTS[n["inst"]]["family"] == "struck")))
        marked = [r for r in rows if r["hit"]]
        perc_un = [r for r in rows if r["percussive"] and not r["hit"] and r["written_ms"] < 1.0]
        early = [r for r in rows if r["tenth_ms"] < 0]
        # in the stem: the first instant the level stands 6 dB over what was sounding before the frame
        st_on = onset(mix, t)
        row = dict(id=named.get(fr, ""), t=t, frame=fr, notes=len(near), slurred=sum(1 for n in near if n["x"].get("legato")), marked=len(marked),
                   first_marked_ms=min((r["first_ms"] for r in marked), default=None), tenth_marked_ms=min((r["tenth_ms"] for r in marked), default=None),
                   latest_tenth_marked_ms=max((r["tenth_ms"] for r in marked), default=None),
                   earliest_first_any_ms=min((r["first_ms"] for r in rows), default=None),
                   early_tenth=[f"{r['inst']} {r['name']} {r['tenth_ms']}" for r in early],
                   unmarked_percussive=[f"{r['inst']} {r['name']} first {r['first_ms']}" for r in perc_un], rows=rows, stem=st_on,
                   ok=bool(marked and min(r["first_ms"] for r in marked) >= 0 and min(r["tenth_ms"] for r in marked) <= 1000 * FRAME and not early))
        res["hits"].append(row)
        print(f"hit  {'ok ' if row['ok'] else 'BAD'} {row['id']:<20} {t:8.3f} f{fr:<6} notes {len(near):>3} (slurred {row['slurred']:>2}, marked {len(marked):>2}): begin "
              f"{row['first_marked_ms']} ms, a tenth at {row['tenth_marked_ms']} to {row['latest_tenth_marked_ms']} ms; earliest of any note "
              f"{row['earliest_first_any_ms']}; a tenth before the frame: {row['early_tenth'] or 'none'}; unmarked struck or plucked: {row['unmarked_percussive'] or 'none'}; "
              f"stem rises at {st_on['rise_ms']}")
    # picture-bound entries that are bowed or blown: the notes written there, and where the stem's level steps
    res["sync"] = []
    for label, k in SYNC:
        t = T.snap(E(k) if isinstance(k, str) else k)
        near = [n for n in notes if -0.08 < n["start"] - t < 0.045]
        rows = []
        for n in near:
            if n["x"].get("legato"):
                continue
            q = Orchestra(sr=SR, seed=T.SEED)
            q.notes = [dict(n, idx=0, x=dict(n["x"]))]
            x = np.abs(q.render(0.8, start_s=t - 0.1, hall=False)["mix"]).max(axis=1)
            if x.max() > 0:
                rows.append((round(1000 * (np.argmax(x > 0.003 * x.max()) / SR - 0.1), 1), round(1000 * (np.argmax(x > 0.1 * x.max()) / SR - 0.1), 1),
                             round(1000 * (np.argmax(x > 0.5 * x.max()) / SR - 0.1), 1), n["inst"], T.name(n["pitch"])))
        row = dict(label=label, t=t, on_frame=bool(T.on_frame(t)), notes=len(near), slurred=sum(1 for n in near if n["x"].get("legato")),
                   earliest_written_ms=round(1000 * min((n["start"] - t for n in near), default=0), 1),
                   first_ms=min((r[0] for r in rows), default=None), tenth_ms=[min((r[1] for r in rows), default=None), max((r[1] for r in rows), default=None)],
                   half_ms=[min((r[2] for r in rows), default=None), max((r[2] for r in rows), default=None)],
                   early=[f"{r[3]} {r[4]} {r[1]}" for r in rows if r[1] < 0], stem=onset(mix, t))
        res["sync"].append(row)
        print(f"sync {label:<18} {t:8.3f}: {len(near):>2} notes ({row['slurred']} slurred, earliest written {row['earliest_written_ms']} ms); first sound {row['first_ms']} ms; "
              f"a tenth {row['tenth_ms']}; half {row['half_ms']}; early: {row['early'] or 'none'}")
    # the slurred turns: F4 to F sharp 4 in the brass; D5 appearing in the woodwinds
    from scipy.signal import hilbert, sosfiltfilt
    res["turns"] = []
    for eid, stem, f_old, f_new in (("m-walk-away-orange", "brass", 349.23, 369.99),
                                    ("m-walk-away-green", "woodwinds", 440.0, 587.33)):
        t = T.snap(E(eid))
        x = st[stem][int((t - 0.6) * SR):int((t + 0.6) * SR)].mean(axis=1).astype(np.float64)
        if f_new / f_old < 1.1:                                  # a semitone: track the frequency through the slur
            y = sosfiltfilt(butter(4, [f_old * 0.955, f_new * 1.045], "band", fs=SR, output="sos"), x)
            f = np.diff(np.unwrap(np.angle(hilbert(y)))) * SR / 2 / np.pi
            w = int(0.01 * SR)
            f = np.convolve(f, np.ones(w) / w, "same")
            i0 = int(0.3 * SR)
            idx = np.where(f[i0:] > np.sqrt(f_old * f_new))[0]
            ms = round(1000 * ((i0 + idx[0]) / SR - 0.6), 1) if len(idx) else None
            how = "pitch crosses the quarter tone"
        else:                                                    # a leap: the old pitch's level against the new one's
            eo = np.abs(hilbert(sosfiltfilt(butter(4, [f_old * 0.94, f_old * 1.06], "band", fs=SR, output="sos"), x)))
            en = np.abs(hilbert(sosfiltfilt(butter(4, [f_new * 0.94, f_new * 1.06], "band", fs=SR, output="sos"), x)))
            i0 = int(0.3 * SR)
            idx = np.where(en[i0:] > eo[i0:])[0]
            ms = round(1000 * ((i0 + idx[0]) / SR - 0.6), 1) if len(idx) else None
            how = "the new pitch overtakes the old"
        slur = sorted({round(1000 * (n["start"] - t), 1) for n in notes if n["x"].get("legato") and abs(n["x"].get("written", n["start"]) - t) < 0.002})
        res["turns"].append(dict(id=eid, t=t, crosses_ms=ms, how=how, slurs_start_ms=slur))
        print(f"turn {eid:<20} {t:8.3f}: {how} at {ms} ms; the slurs are written to start at {slur} ms")

    # ------------------------------------------------------------------ seams
    res["seams"] = []
    seams = sorted({m.RANGE[1] for m in mods.values()} | {E("m-tail") + 7.958} | {q["t0"] for q in T.events()["sequences"] if q["t0"] > 0})
    for t in seams:
        if t >= T.FILM_S:
            continue
        a = int(t * SR)
        l0, l1 = db(P.rms(mix[a - SR:a])), db(P.rms(mix[a:a + SR]))
        m0 = float(mo[np.argmin(np.abs(tt - t))]) if t > 0.4 else None
        m1 = float(mo[np.argmin(np.abs(tt - (t + 0.4)))])
        if np.abs(mix[a - SR:a + SR]).max() == 0:
            continue
        j = np.abs(np.diff(mix[a - 480:a + 480], axis=0)).max()
        e10 = env(mix[a - SR // 2:a + SR // 2], 10.0)
        dip = db(e10[int(0.02 * SR):].min()) - db(np.median(e10[int(0.02 * SR):]))
        across = [n for n in notes if n["start"] < t - 1e-6 and n["start"] + n["dur"] > t + 1e-6]
        cues_a = sorted({n["x"]["cue"] for n in across})
        starts = [n for n in notes if abs(n["start"] - t) < 0.06]
        dbl = []
        for n in notes:
            if abs(n["start"] - t) < 3.0 or (n["start"] < t < n["start"] + n["dur"]):
                for m in notes:
                    if m is not n and m["x"]["cue"] != n["x"]["cue"] and m["inst"] == n["inst"] and m["pitch"] == n["pitch"] \
                            and m["start"] < n["start"] + n["dur"] - 0.05 and n["start"] < m["start"] + m["dur"] - 0.05 and id(n) < id(m):
                        dbl.append(f"{n['inst']} {T.name(n['pitch'])} {n['x']['cue']}@{n['start']:.2f}+{n['dur']:.2f} / {m['x']['cue']}@{m['start']:.2f}+{m['dur']:.2f}")
        row = dict(t=t, rms_before_dbfs=round(l0, 1), rms_after_dbfs=round(l1, 1), momentary_before=m0, momentary_after=m1,
                   largest_sample_jump=float(j), dip_db=round(dip, 1), held_across=len(across), held_cues=cues_a,
                   chroma_before=chroma(mix[a - SR:a].mean(axis=1)), chroma_after=chroma(mix[a:a + SR].mean(axis=1)),
                   starts_at=len(starts), doubled=dbl)
        res["seams"].append(row)
        print(f"seam {t:6.1f}: 1 s rms {l0:6.1f} -> {l1:6.1f} dBFS; deepest 10 ms dip {dip:5.1f} dB; held across {len(across)} {cues_a}; "
              f"chroma {row['chroma_before']} -> {row['chroma_after']}; doubled {dbl or 'none'}")

    # ------------------------------------------------------------------ voice
    v, vsr = sf.read(VOICE, dtype="float32")
    assert vsr == SR
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    # ruling 29: how far under the voice the music sits, sentence by sentence. K-weighted mean power over the
    # sentence's own span (no gate), voice at VOICE_DB and music at MUSIC_DB.
    km, kv = kweight(mix), kweight(v)
    cm = np.concatenate([[0.0], np.cumsum(np.sum(km ** 2, axis=1))])
    cv = np.concatenate([[0.0], np.cumsum(np.sum(kv ** 2, axis=1))])
    del km, kv
    lk = lambda c, i0, i1: -0.691 + 10 * np.log10(max((c[i1] - c[i0]) / (i1 - i0), 1e-14))    # noqa: E731
    res["under"] = []
    for s0, s1, sid in T.spoken():
        i0, i1 = int(s0 * SR), int(s1 * SR)
        lv, lm = lk(cv, i0, i1) + VOICE_DB, lk(cm, i0, i1) + MUSIC_DB
        res["under"].append(dict(id=sid, t0=s0, t1=s1, voice=round(lv, 1), music=round(lm, 1), under=round(lv - lm, 1), tacet=bool(lm < -60)))
    und = [r for r in res["under"] if not r["tacet"]]
    inside = [r for r in und if UNDER[0] <= r["under"] <= UNDER[1]]
    res["under_summary"] = dict(sentences=len(res["under"]), with_music=len(und), inside=len(inside), least=min(r["under"] for r in und),
                                median=float(np.median([r["under"] for r in und])), most=max(r["under"] for r in und))
    print(f"under: {len(res['under'])} sentences, {len(und)} with music under them; music under the voice: least {res['under_summary']['least']}, "
          f"median {res['under_summary']['median']:.1f}, most {res['under_summary']['most']} LU; inside {UNDER[0]:g}..{UNDER[1]:g}: {len(inside)}")
    for r in res["under"]:
        if r["tacet"] or not (UNDER[0] <= r["under"] <= UNDER[1]):
            print(f"   {'tacet' if r['tacet'] else 'OUT  '} {r['id']:<9} {r['t0']:7.2f}-{r['t1']:7.2f} voice {r['voice']:6.1f} music {r['music']:6.1f} under {r['under']:5.1f}")
    print("   by sequence: " + "  ".join(f"{q['id']}:{np.median([r['under'] for r in und if q['t0'] <= r['t0'] < q['t1']] or [np.nan]):.1f}" for q in T.events()["sequences"]))
    res["voice_whole"] = P.loudness(v)
    rows = []
    for s0, s1, sid in T.spoken():
        i0, i1 = int((s0 - 0.5) * SR), int((s1 + 0.5) * SR)
        mb, vb = band(mix[i0:i1])[SR // 2:-SR // 2], band(v[i0:i1])[SR // 2:-SR // 2]
        m_db, v_db = db(P.rms(mb)), db(P.rms(vb))
        hop = int(0.4 * SR)
        wins = [(db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])), s0 + j / SR) for j in range(0, len(vb) - hop + 1, hop)
                if db(P.rms(vb[j:j + hop])) > v_db - 15]
        least = min(wins) if wins else (None, None)
        rows.append(dict(id=sid, t0=s0, t1=s1, margin_db=round(v_db - m_db, 1), least_window_db=None if least[0] is None else round(least[0], 1),
                         least_at=least[1], music_1_4k_db=round(m_db, 1), voice_1_4k_db=round(v_db, 1)))
    res["voice"] = rows
    g = T.MIX_GAIN_DB
    for c in res["cues"]:
        mine = [r for r in rows if c["t0"] <= r["t0"] < c["t1"]]
        c["sentences"] = len(mine)
        c["least_margin_at_mix_gain"] = round(min(r["margin_db"] for r in mine) - g, 1) if mine else None
        c["least_margin_sentence"] = min(mine, key=lambda r: r["margin_db"])["id"] if mine else None
    allw = []
    for s0, s1, sid in T.spoken():
        i0, i1 = int((s0 - 0.5) * SR), int((s1 + 0.5) * SR)
        mb, vb = band(mix[i0:i1])[SR // 2:-SR // 2], band(v[i0:i1])[SR // 2:-SR // 2]
        v_db = db(P.rms(vb))
        hop = int(0.4 * SR)
        allw += [(db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])) - g, round(s0 + j / SR, 2), sid) for j in range(0, len(vb) - hop + 1, hop)
                 if db(P.rms(vb[j:j + hop])) > v_db - 15]
    under = sorted(w for w in allw if w[0] < 12)
    res["m13"] = dict(windows=len(allw), under_12_at_mix_gain=len(under), percent=round(100 * len(under) / len(allw), 2), worst=under[:25])
    print(f"voice, 400 ms windows (M13): {len(allw)} windows, {len(under)} under 12 dB at the mix gain = {100 * len(under) / len(allw):.1f}% (allowed 5%)")
    print("   " + "  ".join(f"{w[2]}@{w[1]}:{w[0]:.1f}" for w in under[:14]))
    worst = sorted(rows, key=lambda r: r["margin_db"])[:8]
    print(f"voice: {len(rows)} sentences; margin 1-4 kHz at stem level: least {worst[0]['margin_db']} dB; at the mix gain (+{g:g} dB): "
          f"least {worst[0]['margin_db'] - g:.1f} dB; sentences under 12 dB at the mix gain: {sum(r['margin_db'] - g < 12 for r in rows)}")
    for r in worst:
        print(f"   {r['id']:<9} {r['t0']:7.2f}-{r['t1']:7.2f} margin {r['margin_db']:5.1f} (mix {r['margin_db'] - g:5.1f}); least 400 ms window {r['least_window_db']} at {r['least_at']:.1f}")

    # the same against another recording (the recast): --voice out/vo2/narration.wav --timing src/voice/timing2.json
    if "--voice" in argv:
        v2, _ = sf.read(argv[argv.index("--voice") + 1], dtype="float32")
        v2 = v2 if v2.ndim == 2 else np.stack([v2, v2], axis=1)
        sent = json.load(open(argv[argv.index("--timing") + 1]))["sentences"]
        alt, nwin, nund = [], 0, 0
        for r in sent:
            i0, i1 = int((r["start"] - 0.5) * SR), int((r["end"] + 0.5) * SR)
            mb, vb = band(mix[i0:i1])[SR // 2:-SR // 2], band(v2[i0:i1])[SR // 2:-SR // 2]
            v_db = db(P.rms(vb))
            hop = int(0.4 * SR)
            ws = [db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])) - g for j in range(0, len(vb) - hop + 1, hop) if db(P.rms(vb[j:j + hop])) > v_db - 15]
            nwin, nund = nwin + len(ws), nund + sum(w < 12 for w in ws)
            alt.append(dict(id=r["id"], t0=r["start"], t1=r["end"], margin_at_mix_gain=round(v_db - db(P.rms(mb)) - g, 1)))
        alt.sort(key=lambda r: r["margin_at_mix_gain"])
        res["voice_alt"] = dict(file=argv[argv.index("--voice") + 1], sentences=len(alt), under_12=sum(r["margin_at_mix_gain"] < 12 for r in alt),
                                windows=nwin, windows_under_12=nund, worst=alt[:10])
        print(f"voice (the other recording, {len(alt)} sentences): least {alt[0]['margin_at_mix_gain']} dB at the mix gain; under 12 dB: "
              f"{res['voice_alt']['under_12']}; windows under 12 dB: {nund} of {nwin} = {100 * nund / max(1, nwin):.1f}%")
        print("   " + "  ".join(f"{r['id']}@{r['t0']:.1f}:{r['margin_at_mix_gain']}" for r in alt[:10]))

    # ------------------------------------------------------------------ alone
    res["alone"] = []
    for t0, t1 in alone():
        inside = [n for n in notes if t0 - 0.3 <= n["start"] < t1]
        sounding = [n for n in notes if n["start"] < t1 and n["start"] + n["dur"] > t0]
        times = sorted({round(n["start"], 2) for n in inside})
        tops = []
        for t in times:
            snd = [n for n in notes if n["start"] <= t + 0.01 < n["start"] + max(n["dur"], 0.3)]
            if snd:
                top_n = max(snd, key=lambda n: n["pitch"])
                if not tops or tops[-1][1] != top_n["pitch"]:
                    tops.append((t, top_n["pitch"]))
        sel = (tt >= t0 + 0.4) & (tt <= t1)
        row = dict(t0=t0, t1=t1, attacks=len(inside), attack_instants=len(times), pitches=len({n["pitch"] for n in sounding}),
                   instruments=sorted({n["inst"] for n in sounding}), top_line=[(t, T.name(p)) for t, p in tops],
                   tags=sorted({str(n["x"].get("tag")) for n in sounding}), momentary_range=[round(float(mo[sel].min()), 1), round(float(mo[sel].max()), 1)])
        tm = [t0] + [t for t in times if t >= t0] + [t1]
        row["longest_without_an_attack_s"] = round(max(b - a for a, b in zip(tm, tm[1:])), 2)
        res["alone"].append(row)
        print(f"alone {t0:6.1f}-{t1:6.1f} ({t1 - t0:4.1f} s): {len(inside):>3} attacks at {len(times):>3} instants, {row['pitches']:>2} pitches, {len(row['instruments']):>2} instruments, "
              f"LUFS {row['momentary_range']}, longest stretch with no new note {row['longest_without_an_attack_s']} s, tags {row['tags']}\n      top line: " + " ".join(f"{T.name(p)}@{t:.1f}" for t, p in tops[:60]))

    # ------------------------------------------------------------------ rules
    wa = E("m-walk-away-orange")
    wa = T.snap(wa)
    rw = E("m-reversed")
    fs_early = [n for n in notes if n["pitch"] % 12 == 6 and rw <= n["x"].get("written", n["start"]) < wa - 1e-3]
    fn_late = [n for n in notes if n["pitch"] % 12 == 5 and n["start"] >= wa - 0.05]
    fn_held = [n for n in notes if n["pitch"] % 12 == 5 and n["start"] < wa and n["start"] + n["dur"] > wa + 0.15]
    res["rules"] = dict(f_sharp_before_walk_away=len(fs_early), f_natural_starting_after=len(fn_late),
                        f_natural_held_past=[f"{n['inst']} {T.name(n['pitch'])} {n['start']:.2f}+{n['dur']:.2f}" for n in fn_held])
    print(f"rules: F sharp written in {rw:g}..{wa:.2f}: {len(fs_early)}; F natural starting after: {len(fn_late)}; F natural held more than 0.15 s past it: {res['rules']['f_natural_held_past']}")
    loud = {"trumpets", "trumpet", "trombones", "trombone", "tuba", "bass_drum", "tam_tam", "cymbal", "bass_trombone"}
    spans = {}
    for n in notes:
        if n["inst"] in loud:
            spans.setdefault(n["inst"], []).append(round(n["start"], 1))
    res["rules"]["heavy_instruments"] = {k: [min(v), max(v), len(v)] for k, v in spans.items()}
    hv = sorted({(n["inst"], T.sequence_of(n["start"])) for n in notes if n["inst"] in loud})
    print("rules: heavy instruments by sequence:", hv)
    pl = [(t, players_sounding(notes, t)) for t in np.arange(E("m-last-d"), E("m-d-major") + 2.5, 2.5) + 1.25]
    res["rules"]["players"] = pl
    print("rules: players sounding (sustained), mid-bar: " + " ".join(f"{t:.0f}:{p}" for t, p in pl[::2]))
    seq_top = {}
    for n in notes:
        d = max(x for _, x in n["dyn"]) if isinstance(n["dyn"], list) else n["dyn"]
        s = T.sequence_of(n["start"])
        if d > seq_top.get(s, (0,))[0]:
            seq_top[s] = (round(float(d), 2), n["inst"], round(n["start"], 2))
    res["rules"]["loudest_written"] = seq_top
    print("rules: loudest written dynamic per sequence:", seq_top)

    # the belief chord's balance, as it stands in the stems (amplitude follows share; the E choir is struck, so
    # a short window between strokes reads low), and the S09 crescendo bar by bar
    res["balance"] = []
    for label, stage, a, b in (("S04 the hundred, all four lit", 0, 165.0, 169.5), ("S04 the hundred, later", 0, 181.0, 187.0),
                               ("S05 the thirty-seven", 1, 212.0, 218.0), ("S05 the thirty-seven, later", 1, 222.0, 230.0),
                               ("S07 the seventeen", 2, 293.0, 300.0), ("S09 the hundred, forte", 3, 414.0, 418.5),
                               ("S09 the hundred, piano", 3, 420.0, 431.0)):
        lv = [db(P.rms(st[c][int(a * SR):int(b * SR)])) for c in T.CHOIRS]
        want = T.belief_targets(T.shares(stage))
        ref = lv[int(np.argmax(want))]
        row = dict(label=label, t0=a, t1=b, shares=[round(100 * x, 2) for x in T.shares(stage)], target_db=[round(w, 1) for w in want],
                   measured_db=[round(x - ref, 1) for x in lv], error_db=[round(x - ref - w, 1) for x, w in zip(lv, want)])
        res["balance"].append(row)
        print(f"balance {label:<42} shares {row['shares']} target {row['target_db']} measured {row['measured_db']} error {row['error_db']}")
    # the last chord cannot be read in the stems (the chaconne's harp and strings are still ringing): its notes
    # are performed alone, as the film plays them, and measured from 0.5 to 2.5 s
    t_ch = E("m-final-chord")
    q = Orchestra(sr=SR, seed=T.SEED)
    q.notes = [dict(n, idx=i, x=dict(n["x"])) for i, n in enumerate(notes) if n["start"] >= t_ch - 0.01 and n["x"].get("tag") == "belief"]
    fc = q.render(4.0, start_s=t_ch)
    lv = [db(P.rms(fc[c][int(0.5 * SR):int(2.5 * SR)])) for c in T.CHOIRS]
    amp = [10 ** ((x - max(lv)) / 20) for x in lv]
    want = T.belief_targets(T.shares(3))
    row = dict(label="S13 last chord, alone, 0.5 to 2.5 s", t0=t_ch + 0.5, t1=t_ch + 2.5, shares=[round(100 * x, 2) for x in T.shares(3)],
               target_db=[round(w, 1) for w in want], measured_db=[round(x - lv[1], 1) for x in lv], error_db=[round(x - lv[1] - w, 1) for x, w in zip(lv, want)],
               shares_as_measured=[round(100 * x / sum(amp), 2) for x in amp])
    res["balance"].append(row)
    print(f"balance {row['label']:<42} shares {row['shares']} measured as shares {row['shares_as_measured']} error dB {row['error_db']}")
    cr = [(t, round(float(mo[(tt > t + 0.4) & (tt <= t + 2.5)].max()), 1)) for t in np.arange(E("m-crescendo") - 2.5, E("m-forte-hold") + 2.5, 2.5)]
    res["crescendo"] = cr
    print("S09 crescendo, loudest 400 ms per bar: " + "  ".join(f"{t:.1f}:{v}" for t, v in cr) + f"   monotonic: {all(b[1] >= a[1] - 0.5 for a, b in zip(cr, cr[1:]))}")

    # ------------------------------------------------------------------ space
    allow_all = np.array([n["start"] for n in notes if n["art"] in ("pizz", "spic", "stac") or INSTRUMENTS[n["inst"]]["family"] == "struck"
                          or n["x"].get("hit")])
    bad, jumps = [], 0
    for a in range(0, len(mix), 60 * SR):
        a0 = max(0, a - SR)                                   # a second of run-in for the detector's filter
        seg = mix[a0:a + 60 * SR]
        al = allow_all[(allow_all >= a0 / SR - 1) & (allow_all < a / SR + 61)] - a0 / SR
        c = P.clicks(seg, list(al))
        jumps += c["jumps_over_0p2"]
        bad += [round(a0 / SR + t, 3) for t in c["unexplained"] if a0 / SR + t >= a / SR]
        assert c["unexplained_count"] <= 20, "more clicks than the detector lists"
    # the joins between the 40 s chunks a cue is rendered in: the largest sample step across each, against the
    # steps just before it
    joins = []
    for cid in mods:
        mp = os.path.join(OUT, "cues", cid, "meta.json")
        if not os.path.exists(mp):
            continue
        meta = json.load(open(mp))
        t = meta["t0"] + RS.CHUNK_S
        while t < meta["t1"] - 1e-6:
            i = int(round(t * SR))
            d = np.abs(np.diff(mix[i - 2400:i + 2], axis=0)).max(axis=1)
            joins.append(dict(cue=cid, t=t, step=float(d[-2:].max()), usual=float(np.percentile(d[:-2], 99.9))))
            t += RS.CHUNK_S
    res["chunk_joins"] = joins
    worst_j = max(joins, key=lambda r: r["step"] / (r["usual"] + 1e-9))
    print(f"chunk joins: {len(joins)}; the worst is {worst_j['cue']} at {worst_j['t']:.1f}: step {worst_j['step']:.2e} against {worst_j['usual']:.2e} usual")
    cuts = [t0 for t0, _ in T.hard_stops()]
    bad2 = [t for t in bad if not any(abs(t - c) < 0.02 for c in cuts)]
    res["clicks"] = dict(jumps=jumps, unexplained=bad2, at_the_cuts=[t for t in bad if t not in bad2])
    print(f"clicks: jumps over 0.2: {jumps}; unexplained bursts: {bad2}; at the two cuts (meant): {res['clicks']['at_the_cuts']}")
    res["space"] = []
    for s in T.events()["sequences"]:
        seg = mix[int(s["t0"] * SR):int(s["t1"] * SR)]
        if np.abs(seg).max() < 1e-6:
            continue
        row = dict(seq=s["id"], correlation=P.correlation(seg), below_120=P.correlation(seg, hi=120.0),
                   mono_loss_db=round(db(P.rms(seg.mean(axis=1))) - db(np.sqrt(0.5 * (P.rms(seg[:, 0]) ** 2 + P.rms(seg[:, 1]) ** 2))), 2),
                   lateral=P.lateral(seg), rms_dbfs=round(db(P.rms(seg)), 1), peak_dbfs=round(db(np.abs(seg).max()), 1))
        res["space"].append(row)
        print("space", row)
    res["end"] = dict(last_500ms_dbfs=round(db(P.rms(mix[-SR // 2:])), 1), last_20ms_dbfs=round(db(P.rms(mix[-960:])), 1), last_sample=float(np.abs(mix[-1]).max()),
                      dc=[float(mix[:, 0].mean()), float(mix[:, 1].mean())])
    print("end of film:", res["end"])
    # silence by writing: the level in each tacet span
    tac = [(q["t0"], q["t1"], q["id"]) for q in SILENCES["silences"]]
    res["tacet"] = [dict(id=i, t0=a, t1=b, max_momentary=round(float(mo[(tt >= a + 0.4) & (tt <= b)].max()), 1),
                         last_second=round(float(mo[(tt >= b - 1.0 + 0.4) & (tt <= b)].max()), 1)) for a, b, i in tac]
    print("the named silences, loudest 400 ms (and in the last second):", "  ".join(f"{r['id']}:{r['max_momentary']} ({r['last_second']})" for r in res["tacet"]))

    os.makedirs(os.path.join(OUT, "checks"), exist_ok=True)
    json.dump(res, open(os.path.join(OUT, "checks", "score.json"), "w"), indent=1, default=float)
    plot(tt, mo, res, v)
    if "--deliver" in argv:
        sf.write(os.path.join(OUT, "score_mix.wav"), mix, SR, subtype="FLOAT")
        print("score_mix.wav written")


def asr():
    """The whole film's voice with the delivered score under it at the mix's gains, given to the recogniser line by
    line: word for word against events.json (base.en, then small.en where base.en misses). Writes checks/asr.json."""
    import re
    from faster_whisper import WhisperModel
    from scipy.signal import resample_poly
    mix = sf.read(os.path.join(OUT, "stems", "mix.wav"), dtype="float32")[0]
    v = sf.read(VOICE, dtype="float32")[0]
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    y = (mix[:len(v)] * 10 ** (MUSIC_DB / 20) + v * 10 ** (VOICE_DB / 20)).mean(axis=1)
    y0 = (v * 10 ** (VOICE_DB / 20)).mean(axis=1)                    # the voice alone: what the recogniser makes of it without music
    norm = lambda s_: re.sub(r"[^a-z0-9 ]", "", s_.lower().replace("-", " ").replace("\u2019", "").replace("'", "")).split()    # noqa: E731
    models, rows = {}, []

    def hear(name, x):
        if name not in models:
            models[name] = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=2)
        return " ".join(t.text for t in models[name].transcribe(x, language="en", beam_size=5)[0]).strip()
    for n in T.events()["narration"]:
        a, b = int((n["t0"] - 0.4) * SR), int((n["t1"] + 0.4) * SR)
        seg = resample_poly(y[max(0, a):b], 1, 3).astype(np.float32)
        seg0 = resample_poly(y0[max(0, a):b], 1, 3).astype(np.float32)
        got, heard = None, {}
        for name in ("base.en", "small.en"):
            heard[name] = hear(name, seg)
            if norm(heard[name]) == norm(n["text"]):
                got = name + ", word for word"
                break
            alone = hear(name, seg0)                                   # numbers come back as figures: compare with the voice alone
            if norm(heard[name]) == norm(alone):
                got = name + ", the same words as without the music"
                break
        rows.append(dict(id=n["id"], result=got, text=n["text"], heard=heard))
        print(f"   {n['id']}  {got if got else 'DIFFERS: ' + ' | '.join(heard.values())}")
    ok = sum(r["result"] is not None for r in rows)
    print(f"recognition, music at +{MUSIC_DB:g} dB under the voice at {VOICE_DB:g} dB: {ok} of {len(rows)} lines heard as written or as without the music "
          f"({sum(bool(r['result']) and r['result'].startswith('base.en') for r in rows)} on base.en, "
          f"{sum(bool(r['result']) and 'word for word' in r['result'] for r in rows)} word for word)")
    json.dump(rows, open(os.path.join(OUT, "checks", "asr.json"), "w"), indent=1)


def plot(tt, mo, res, voice):
    """The arc at the mix's gains (music +MUSIC_DB, voice VOICE_DB), so that what is drawn is what the film plays."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    ink, grid, mut = "#1f2328", "#d9dde3", "#6b7280"
    c_line, c_plan, c_voice, c_hit, c_zero, c_band, c_out = "#1f4e8c", "#d97706", "#8a939e", "#b42318", "#111111", "#2e7d32", "#b42318"
    fig, axes = plt.subplots(4, 1, figsize=(24, 17), dpi=100, facecolor="white")
    spans = [(0, 166), (165, 331), (330, 496), (495, 661)]
    seqs = T.events()["sequences"]
    vt, vm = momentary(voice, hop=0.1)
    top, bot = -6, -62
    for ax, (x0, x1) in zip(axes, spans):
        ax.set_facecolor("white")
        for q in SILENCES["silences"]:
            a, b = q["t0"], q["t1"]
            ax.axvspan(a, b, color=c_zero, alpha=0.20 if q["kind"] == "digital_zero" else 0.09, lw=0)
            if x0 <= (a + b) / 2 <= x1:
                ax.text((a + b) / 2, bot + 4.5, ("digital zero" if q["kind"] == "digital_zero" else "silence: " + q["id"].replace("-", " ")),
                        ha="center", va="bottom", fontsize=8, color=c_zero, rotation=90 if b - a < 8 else 0)
        for q in SILENCES.get("thin", []):
            if x0 <= (q["t0"] + q["t1"]) / 2 <= x1:
                ax.plot([q["t0"], q["t1"]], [bot + 3.2, bot + 3.2], color=c_band, lw=3, alpha=0.7, solid_capstyle="butt")
                ax.text(q["t0"], bot + 3.6, "thin: " + q["id"].replace("-", " "), fontsize=7, color=c_band, va="bottom")
        sel = (vt >= x0) & (vt <= x1)
        ax.fill_between(vt[sel], bot, np.clip(vm[sel] + VOICE_DB, bot, 0), color=c_voice, alpha=0.22, lw=0)
        for r in res["under"]:
            if r["t1"] < x0 or r["t0"] > x1:
                continue
            ok = r["tacet"] or UNDER[0] <= r["under"] <= UNDER[1]
            ax.add_patch(plt.Rectangle((r["t0"], r["voice"] - UNDER[1]), r["t1"] - r["t0"], UNDER[1] - UNDER[0], facecolor=c_band if ok else c_out,
                                       alpha=0.22, edgecolor=c_band if ok else c_out, lw=0.6))
            ax.plot([r["t0"], r["t1"]], [r["voice"], r["voice"]], color=ink, lw=1.0, alpha=0.6)
            if not r["tacet"]:
                ax.plot([r["t0"], r["t1"]], [r["music"], r["music"]], color=c_line, lw=2.6, alpha=0.55, solid_capstyle="butt")
                ax.text((r["t0"] + r["t1"]) / 2, bot + 1.0, f"{r['under']:.0f}", fontsize=7, ha="center", color=c_band if ok else c_out)
        for s in seqs:
            ax.axvline(s["t0"], color=ink, lw=0.9, alpha=0.6)
            if x0 <= s["t0"] < x1:
                ax.text(s["t0"] + 0.5, top - 0.6, f"{s['id']}  {s['title']}", fontsize=10, color=ink, va="top", weight="bold")
        for r in res["arc"]:
            if r["t1"] < x0 or r["t0"] > x1:
                continue
            lo = max(r["lo"], bot - MUSIC_DB)
            ax.add_patch(plt.Rectangle((r["t0"], lo + MUSIC_DB), r["t1"] - r["t0"], r["hi"] - lo, facecolor=c_plan, alpha=0.16,
                                       edgecolor=c_plan if r["ok"] else c_out, lw=1.0 if r["ok"] else 2.0))
        for h in res["hits"]:
            if x0 <= h["t"] <= x1:
                ax.plot([h["t"]], [top - 3.4], marker="v", color=c_hit, ms=5)
        for h in res["sync"]:
            if x0 <= h["t"] <= x1:
                ax.plot([h["t"]], [top - 3.4], marker="v", color=c_hit, ms=5, mfc="none")
        sel = (tt >= x0) & (tt <= x1)
        ax.plot(tt[sel], np.clip(mo[sel] + MUSIC_DB, bot, 0), color=c_line, lw=1.3)
        ax.set_xlim(x0, x1)
        ax.set_ylim(bot, top)
        ax.set_yticks(range(-60, top + 1, 6))
        ax.set_xticks(range(x0, x1 + 1, 2), minor=True)
        ax.set_xticks(range(x0 - x0 % 10 + (10 if x0 % 10 else 0), x1 + 1, 10))
        ax.grid(True, which="major", color=grid, lw=0.6)
        ax.grid(True, which="minor", axis="x", color=grid, lw=0.25)
        ax.tick_params(colors=mut, labelsize=9)
        for sp in ax.spines.values():
            sp.set_color(grid)
        ax.set_ylabel("LUFS, momentary (400 ms)", color=mut, fontsize=9)
    u = res["under_summary"]
    axes[0].set_title(f"The score as one piece, at the mix's gains (music +{MUSIC_DB:g} dB, voice {VOICE_DB:g} dB).  blue line: music   grey: the voice   "
                      f"orange: the plan where the orchestra is alone   red marks: hit points (filled: struck or plucked; open: bowed or blown)\n"
                      f"dark shading: a named silence of the music (silences.json; ruling 44)   green rule at the foot: a named thin passage   black bar: a sentence's loudness   blue bar: the music under it   shaded band: 10 to 14 LU under the sentence (green: the music is inside it; red: outside; the number is LU under)\n"
                      f"{u['with_music']} sentences with music under them: {u['inside']} inside 10 to 14 LU; least {u['least']}, median {u['median']:.1f}, most {u['most']}",
                      fontsize=10, color=ink, loc="left")
    axes[-1].set_xlabel("film seconds", color=mut, fontsize=9)
    fig.tight_layout()
    fig.savefig(os.path.join(OUT, "score_arc.png"))
    plt.close(fig)
    print("score_arc.png written")


if __name__ == "__main__":
    asr() if "--asr" in sys.argv else main(sys.argv[1:])
