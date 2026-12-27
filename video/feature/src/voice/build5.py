"""record5.py build: choose the takes, join them into their lines, measure, check, level, chain, and write out/vo5/.

Writes  out/vo5/dry/<id>.wav            the line as place.py wants it (the format of out/vo4/lines: 48 kHz mono 24 bit, dry)
        out/vo5/chain/<id>.wav          the same through the film's voice chain (place.chain and the peak stop), at vo4's level
        out/vo5/dry|chain/<id>_A.wav, _B.wav   the two readings of the stress fixes (one of them is the kept take)
        out/vo5/old/<id>.wav            vo4's line through the same chain, for the listening page
        out/vo5/context/*.wav           a fix with the line after it at the film's spacing
        out/vo5/lines.json, lines.md    id, old text, new text, start, duration, slot, margin, measures, checks
        out/vo5/listen.html
"""
import html
import json
import os
import re
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vo5lib as V  # noqa: E402
import record5 as R5  # noqa: E402
import place as P  # noqa: E402

R, R3, R4, SR = V.R, V.R3, V.R4, V.SR
OUT, VO4, TAKES, D4, START, PRE = R5.OUT, R5.VO4, R5.TAKES, R5.D4, R5.START, R5.PRE
L4 = {r["id"]: r for r in json.load(open(os.path.join(VO4, "levels.json")))["lines"]}
NEXT = {a["id"]: b for a, b in zip(R5.T3["lines"][:-1], R5.T3["lines"][1:])}
END4 = {l["id"]: l["end"] for l in R5.T3["lines"]}

# the stress drawn further (take B): semitones up, times as long, dB louder, on the stressed syllable only
DRAW = {"go": (1.5, 1.15, 1.5), "look": (2.5, 1.18, 1.5), "ask": (2.5, 1.18, 1.5), "and": (3.0, 1.15, 1.5), "and+": (4.5, 1.25, 2.5)}
ASK_PAUSE = 0.40      # s after "Go on," (D3-8: a clear pause)
AND_BEAT = 0.18       # s before the stressed "and" (D3-7: a small beat), at least
GO_BREAK = 0.25       # s after "Go on," in N0102 (the owner, after listening: a short break, then the rest flowing)
HOLD_AT = 119.0
STONES_END = 180.4
MIN_GAP = P.MIN_GAP
STRESS_MIN = 2.0      # semitones (median, by the tracker that makes less of it) a stressed syllable must stand over what follows


def cands(name):
    cs = json.load(open(os.path.join(TAKES, name + ".json")))
    if os.path.exists(os.path.join(TAKES, name + "2.json")):      # the second round (record5.py)
        cs += json.load(open(os.path.join(TAKES, name + "2.json")))
    for c in cs:
        fp = os.path.join(TAKES, c["key"] + ".npy")
        c["fails"] = [f for f in c["fails"] if not (f.startswith("median pitch") and c.get("part_heard_exactly") is not None)]
        c["_y"] = np.load(fp) if os.path.exists(fp) and not c["fails"] else None
    return [c for c in cs if c["_y"] is not None]


def word(c, w, nth=0):
    hits = [x for x in c["words"] if x[0].lower().strip(".,?!…") == w]
    return hits[nth]


def set_pause(x, qa, qb, want):
    """x with the pause qa..qb (true silence) made `want` seconds long: silence put in, or taken out of, its middle."""
    have = qb - qa
    m = int((qa + have / 2) * SR)
    if want >= have:
        return np.concatenate([x[:m], np.zeros(int((want - have) * SR), np.float32), x[m:]]), want - have
    cut = int((have - want) * SR)
    a = m - cut // 2
    y = np.concatenate([x[:a], x[a + cut:]])
    return y, want - have


def pause_near(x, t, win=0.25):
    """The true silence in x nearest t (within win), or None."""
    ps = [p for p in R3.pauses_in(x) if p[0] - win <= t <= p[1] + win]
    return min(ps, key=lambda p: abs((p[0] + p[1]) / 2 - t)) if ps else None


def scale_to_lufs(x, lufs):
    return (x * 10 ** ((lufs - R4.lufs_of(x)) / 20)).astype(np.float32)


def match_gain(c, lid):
    """dB to bring a part cut from a new call to the level vo4's line has: the sentences the call shares with vo4's
    clip, measured in both (the same words, the same measure)."""
    old = R5.old_clip(lid)
    ds = []
    for k, lv in c["unchanged_levels_db"]:
        s = D4[lid]["sentences"][k]
        ds.append(V.level(old[int(s["start"] * SR):int(s["end"] * SR)]) - lv)
    return float(np.mean(ds))


def splice(lid, seg, on_s, resume_k=None):
    """vo4's clip of the line with the part that began sounding at on_s replaced by seg (which starts PRE before its
    first sound). resume_k: the index of the sentence of vo4's clip that is kept after it, at its own time."""
    old = R5.old_clip(lid)
    sents = D4[lid]["sentences"]
    a = int(round((on_s - PRE) * SR))
    n = max(len(old), a + len(seg))
    y = np.zeros(n, np.float32)
    if a > 0:
        prev = max(s["end"] for s in sents if s["end"] <= on_s + 1e-6)     # the pause before the part: prev..on_s
        h = int(min(prev + 0.08, on_s - PRE) * SR)
        y[:h] = old[:h]
        f = int(0.03 * SR)
        y[h - f:h] *= np.linspace(1, 0, f, dtype=np.float32)
    y[a:a + len(seg)] += seg
    end = a + len(seg)
    if resume_k is not None:
        s = sents[resume_k]
        r = int((s["start"] - 0.04) * SR)
        assert a + int(R5.onset_end(seg)[1] * SR) <= r, f"{lid}: the new part runs into the sentence kept after it"
        tail = old[r:].copy()
        f = int(0.01 * SR)
        tail[:f] *= np.linspace(0, 1, f, dtype=np.float32)
        y[r:] = 0
        y[r:r + len(tail)] = tail
        end = len(old)
    return y[:end]


def chain_line(dry, target):
    x, r1, r2 = P.chain(np.concatenate([dry.astype(np.float64), np.zeros(int(0.3 * SR))]), target)
    x, _, _ = P.M.peak_stop(x)
    return x[:len(dry)], r1, r2


def target_of(lufs):
    """place.line_target: the processed level of a line whose dry clip sits at lufs."""
    return P.TARGET_LUFS + (lufs - (-25.0))


# ---------------------------------------------------------------- stress: marks, measures, and the further drawing

def loud_from(x, a, b, down_db=12.0):
    """Where the span's loud part starts (a stop's voice bar before the burst is not the syllable)."""
    return V.nucleus(x, a, b, down_db)["from"]


def shift(marks, at, by):
    return {k: (v + by if v > at else v) for k, v in marks.items()}


def draw_further(x, marks, jobs):
    """Take B: each (from mark, to mark, key of DRAW) is raised, lengthened and lifted. Returns (samples, marks)."""
    pitch, stretch, gain = [], [], []
    for a, b, key in jobs:
        semis, fac, db = DRAW[key]
        ta, tb = marks[a], marks[b]
        pitch.append((ta - 0.03, tb + 0.02, semis, 0.05))
        stretch.append((ta, tb, fac))
        gain.append((ta - 0.02, tb + 0.02, db, 0.04))
    y, tmap = V.redraw(x, pitch, stretch, gain)
    return y, {k: round(tmap(v), 3) for k, v in marks.items()}


def lev5(y):
    """Level of every 5 ms frame, dB under the loudest frame of the clip (record3.frames_db)."""
    return R3.frames_db(y)


def split_two(y, a, b):
    """The boundary between two syllables that run together between a and b (Go|on): the bottom of a dip in level in the
    middle of the span if there is one (a glottal stop), otherwise the moment of fastest spectral change there."""
    lo, hi = a + 0.30 * (b - a), a + 0.70 * (b - a)
    db = lev5(y)
    i0, i1 = int(lo / 0.005), int(hi / 0.005)
    k = i0 + int(np.argmin(db[i0:i1]))
    ia, ib = int(a / 0.005), int(b / 0.005)
    if db[k] < min(db[ia:k].max(), db[k:ib].max()) - 6:
        return round((k + 0.5) * 0.005, 3), "dip"
    return round(V.spectral_boundary(y, lo, hi), 3), "spectral"


def closure_after(y, t0, within=0.5, down=25.0):
    """The first stop closure after t0 (a run of frames `down` dB under the loudest frame of the stretch): its middle."""
    db = lev5(y)
    i0, i1 = int((t0 + 0.08) / 0.005), min(len(db), int((t0 + within) / 0.005))
    top = db[int(t0 / 0.005):i1].max()
    low = np.where(db[i0:i1] < top - down)[0]
    if not len(low):
        return None
    e = 0
    while e + 1 < len(low) and low[e + 1] == low[e] + 1:
        e += 1
    return round((i0 + (low[0] + low[e]) / 2 + 0.5) * 0.005, 3)


def go_marks(c, y, second):
    """Marks of 'Go on' and a second phrase whose first word is the stressed one (Look at it / ask it something):
    go0 first sound, go1 Go|on, on1 where on stops, s0 where the second phrase starts, s1 the end of its first word, end."""
    w = c["words"]
    on, off = R5.onset_end(y)
    m = {"go0": round(on, 3), "end": round(off, 3)}
    guess = (w[1][2] + w[2][1]) / 2
    ps = [p for p in R3.pauses_in(y) if on + 0.25 < p[0] and p[1] < off - 0.3 and abs((p[0] + p[1]) / 2 - guess) < 0.3]
    if ps:
        p = max(ps, key=lambda p: p[1] - p[0])
        m["on1"], m["s0"] = round(p[0], 3), round(p[1], 3)
    else:
        b, _ = R5.boundary(y, guess, 0.16)
        m["on1"] = m["s0"] = b
    m["go1"], kind1 = split_two(y, m["go0"], m["on1"])
    cl = closure_after(y, m["s0"])
    m["s1"] = cl if cl is not None else R5.boundary(y, w[2][2], 0.12)[0]
    m["_kinds"] = (kind1, "closure" if cl is not None else "guess", "pause" if ps else "dip")
    return m


def go_stress(y, m, weak2_syl):
    return {"Go against on": V.stress(y, (m["go0"], m["go1"]), (m["go1"], m["on1"]), 1),
            ("Look against at it" if weak2_syl == 2 else "ask against it something"): V.stress(y, (m["s0"], m["s1"]), (m["s1"], m["end"]), weak2_syl),
            "pause_after_on_s": round(m["s0"] - m["on1"], 3)}


def worst(s):
    """The weaker of the two stresses of a take, by the tracker and the measure (median, peak) that make least of it, semitones."""
    vals = [v[k] for v in s.values() if isinstance(v, dict) for k in ("higher_st_med_crew", "higher_st_med_praat", "higher_st_p90_crew", "higher_st_p90_praat")]
    return min(v if v is not None else -99 for v in vals)


def nn(v, d):
    return d if v is None else v


def strip(m):
    return {k: v for k, v in m.items() if not k.startswith("_")}


# ---------------------------------------------------------------- the seven fixes

def fix_go(two):
    cs = [c for c in cands("go") if all(c["call_heard_exactly"])]
    for c in cs:
        c["_m"] = go_marks(c, c["_y"], "look")
        c["_s"] = go_stress(c["_y"], strip(c["_m"]), 2)
    cs.sort(key=lambda c: (-worst(c["_s"]), abs(c["speed"] - D4["N0102"]["speed"])))
    c = cs[0]
    a = c["_y"]
    b, mb = draw_further(a, strip(c["_m"]), [("go0", "go1", "go"), ("s0", "s1", "look")])
    lufs = D4["N0102"]["lufs"]
    takes = {"A": dict(y=scale_to_lufs(a, lufs), marks=strip(c["_m"]), how="the model's own stress, asked for with its stress marks on Go and Look (nothing redrawn)"),
             "B": dict(y=scale_to_lufs(b, lufs), marks=mb, how=f"take A with the stress drawn further on Go (+{DRAW['go'][0]} st, x{DRAW['go'][1]} long, +{DRAW['go'][2]} dB) and Look (+{DRAW['look'][0]} st, x{DRAW['look'][1]}, +{DRAW['look'][2]} dB) by Praat overlap-add")}
    for t in takes.values():
        t["stress"] = go_stress(t["y"], t["marks"], 2)
    for t in takes.values():
        t["text"] = "Go on. Look at it."
    # ---- after the owner listened: A and B (Go and Look both leaned on) are not approved; two more ways (record5.py, third round)
    # A2: the weight on Go only, a short break, look at it light and flowing (the manner of the kept N1207)
    fs = [x for x in cands("goflow") if all(x["call_heard_exactly"])]
    for x in fs:
        x["_m"] = go_marks(x, x["_y"], "look")
        m = strip(x["_m"])
        x["_s"] = go_stress(x["_y"], m, 2)
        x["_gl"] = V.stress(x["_y"], (m["go0"], m["go1"]), (m["s0"], m["s1"]), 1)      # Go against look
        go_on = min(nn(x["_s"]["Go against on"][k], -99) for k in ("higher_st_med_crew", "higher_st_med_praat", "higher_st_p90_crew", "higher_st_p90_praat"))
        go_look = min(nn(x["_gl"][k], -99) for k in ("higher_st_med_crew", "higher_st_med_praat", "higher_st_p90_crew", "higher_st_p90_praat"))
        look = max(nn(x["_s"]["Look against at it"][k], 0.0) for k in ("higher_st_med_crew", "higher_st_med_praat"))
        x["_pause"] = m["s0"] - m["on1"]
        # the model runs on into look in every take (no true silence, whatever the punctuation): the quietest moment between
        # the two, where a break can be opened, and how far under the take's loudest frame it is
        db = lev5(x["_y"])
        w = x["words"]
        i0, i1 = int(max(w[1][2] - 0.12, m["go1"] + 0.15) / 0.005), int(min(w[2][1] + 0.06, m["s1"] - 0.06) / 0.005)
        k = i0 + int(np.argmin(db[i0:i1]))
        x["_dip"], x["_dip_db"] = round((k + 0.5) * 0.005, 3), float(db[k] - db.max())
        x["_score"] = min(go_on, go_look) - max(0.0, look) - max(0.0, x["_dip_db"] + 24.0) * 0.5      # a shallow dip makes an audible cut
    fs.sort(key=lambda x: -x["_score"])
    f = fs[0]
    m3 = strip(f["_m"])
    m3["on1"] = m3["s0"] = f["_dip"]
    y3 = f["_y"]
    # the break: the take is parted at that quietest moment (15 ms fade out, 10 ms fade in) and GO_BREAK of silence put between
    k = int(f["_dip"] * SR)
    head, tail = y3[:k].copy(), y3[k:].copy()
    n1, n2 = int(0.015 * SR), int(0.010 * SR)
    head[-n1:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, n1)))
    tail[:n2] *= 0.5 * (1 - np.cos(np.linspace(0, np.pi, n2)))
    y2 = np.concatenate([head, np.zeros(int(GO_BREAK * SR), np.float32), tail]).astype(np.float32)
    m2 = shift(m3, f["_dip"] - 1e-3, GO_BREAK)
    m2["on1"] = f["_dip"]
    how = (f"the weight on Go only, in the manner of the kept “Go on, ask it something”: the model's own stress (a stress mark on Go, none on look at it; nothing redrawn), "
           f"model speed {f['speed']}, {f['why']}")
    for name, yy, mm, more in (("A2", y2, m2, f"; a break of {GO_BREAK} s opened after on. The model would not stop there whatever the punctuation (36 takes), so the take is parted by hand "
                                              f"at its quietest moment between on and look ({-f['_dip_db']:.0f} dB under the take's loudest) and silence put in: listen for a cut"),
                               ("A3", y3, m3, "; exactly as the voice said it: on runs into look with no break")):
        ss = go_stress(yy, mm, 2)
        ss["Go against look"] = V.stress(yy, (mm["go0"], mm["go1"]), (mm["s0"], mm["s1"]), 1)
        takes[name] = dict(y=scale_to_lufs(yy, lufs), marks=mm, stress=ss, text="Go on, look at it.", how=how + more)
    # G: g'wan, one stressed syllable. The recognisers have no such word: kept when they return go on or a spelling of g'wan
    gs = [x for x in cands("gwan") if "ɡwˈɑːn" in x["say"]]
    for x in gs:
        y = x["_y"]
        on, off = R5.onset_end(y)
        ps = [q for q in R3.pauses_in(y) if on + 0.2 < q[0] and q[1] < off - 0.3]
        if ps:
            q = max(ps, key=lambda q: q[1] - q[0])
            g1, l0 = q
        else:
            g1 = l0 = R5.boundary(y, on + 0.45 * (off - on), 0.2)[0]
        cl = closure_after(y, l0)
        x["_m"] = {"g0": round(on, 3), "g1": round(g1, 3), "s0": round(l0, 3), "s1": cl if cl is not None else round(l0 + 0.15, 3), "end": round(off, 3)}
        x["_gs"] = {"G'wan against look at it": V.stress(y, (x["_m"]["g0"], x["_m"]["g1"]), (x["_m"]["s0"], x["_m"]["end"]), 3),
                    "Look against at it": V.stress(y, (x["_m"]["s0"], x["_m"]["s1"]), (x["_m"]["s1"], x["_m"]["end"]), 2),
                    "pause_after_gwan_s": round(l0 - g1, 3)}
    gs.sort(key=lambda x: (-min(nn(x["_gs"]["G'wan against look at it"][k], -99) for k in ("higher_st_med_crew", "higher_st_med_praat")), abs(x["speed"] - 0.87)))
    if gs:
        g = gs[0]
        takes["G"] = dict(y=scale_to_lufs(g["_y"], lufs), marks=g["_m"], stress=g["_gs"], text="G'wan. Look at it.",
                          how=f"g'wan as one stressed syllable, given to the model in phonemes ({g['say'][3:]}), model speed {g['speed']}. The recognisers have no such word: "
                              f"they returned “{g['heard'][0]}” and “{g['heard'][1]}”. Takes they returned as another word (“Gwan's”, “G-WAN”, “Guam's”) were thrown out; "
                              f"spelt out (G'wan, Gwahn) the model reads it wrongly")
    old = R5.old_clip("N0102")
    wo = D4["N0102"]["words"]
    mo = go_marks({"words": wo}, old, "look")
    return dict(id="N0102", note="D3-1", cand=dict(f, call_heard=f["call_heard"]), takes=takes, kept="A2", first_round={"cand": c["key"], "say": c["say"], "speed": c["speed"]},
                goflow_others=[(x["key"], x["speed"], x["why"], round(x["_score"], 2), round(x["_dip_db"], 1)) for x in fs[:8]],
                gwan_others=[(x["key"], x["speed"], x["say"], x["heard"]) for x in gs[:6]], old_stress=go_stress(old, strip(mo), 2), old_marks=strip(mo),
                others=[(x["key"], x["speed"], x["why"], worst(x["_s"])) for x in cs[:6]])


def fix_ask(two):
    lid = "N1207"
    cs = []
    for c in cands("ask"):
        y = c["_y"]
        w = c["words"]
        p = pause_near(y, (w[1][2] + w[2][1]) / 2, 0.2)
        if not p or not all(c["part_heard_exactly"]):
            continue
        c["_m"] = go_marks(c, y, "ask")
        c["_s"] = go_stress(y, strip(c["_m"]), 3)
        cs.append(c)
    cs.sort(key=lambda c: (-worst(c["_s"]), c["speed"]))
    c = cs[0]
    m = strip(c["_m"])
    y, by = set_pause(c["_y"], m["on1"], m["s0"], ASK_PAUSE)
    m = shift(m, (m["on1"] + m["s0"]) / 2 - 1e-3, by)
    g = match_gain(c, lid)
    a = (y * 10 ** (g / 20)).astype(np.float32)
    b, mb = draw_further(a, m, [("go0", "go1", "go"), ("s0", "s1", "ask")])
    on_s = D4[lid]["sentences"][1]["start"]
    takes = {"A": dict(y=splice(lid, a, on_s), part=a, marks=m, how=f"the model's own stress (stress marks on Go and ask, an exclamation mark), cut from a call of the whole line; the pause after on set to {ASK_PAUSE} s (the voice left {round(c['_m']['s0'] - c['_m']['on1'], 3)} s)"),
             "B": dict(y=splice(lid, b, on_s), part=b, marks=mb, how=f"take A with the stress drawn further on Go (+{DRAW['go'][0]} st, x{DRAW['go'][1]} long, +{DRAW['go'][2]} dB) and ask (+{DRAW['ask'][0]} st, x{DRAW['ask'][1]}, +{DRAW['ask'][2]} dB) by Praat overlap-add")}
    for t in takes.values():
        t["stress"] = go_stress(t["part"], t["marks"], 3)
        t["part_heard"] = V.heard_as(two, t["part"], "Go on, ask it something.")
    old = R5.old_clip(lid)
    s = D4[lid]["sentences"][1]
    seg = old[int((s["start"] - PRE) * SR):]
    wo = [[w, a_ - s["start"] + PRE, b_ - s["start"] + PRE] for w, a_, b_ in D4[lid]["words"][-5:]]
    mo = go_marks({"words": wo}, seg, "ask")
    return dict(id=lid, note="D3-8", cand=c, takes=takes, kept="A" if worst(takes["A"]["stress"]) >= STRESS_MIN else "B", gain_db=round(g, 2), on_s=on_s, old_stress=go_stress(seg, strip(mo), 3), old_marks=strip(mo),
                others=[(x["key"], x["speed"], x["why"], worst(x["_s"])) for x in cs[:6]])


def and_marks(c, y):
    """Marks around the and of 'walk, and you may': walk0..walk1 the word walk (to the end of its k), and0 where the
    vowel of and starts, and1 and|you, may1 the end of may; quiet = (from, to) the true silence just before and0."""
    ws = c["words"]
    i = [x[0].lower() for x in ws].index("and")
    db = lev5(y)
    a, b = int(max(0.0, ws[i][1] - 0.05) / 0.005), int((ws[i][2] - 0.10) / 0.005)
    q = np.where(db[a:b] < R3.QUIET_DB)[0]
    assert len(q), "the voice does not stop before and"
    last = a + q[-1]
    first = last
    while first - 1 >= a and db[first - 1] < R3.QUIET_DB:
        first -= 1
    m = {"walk1": round(first * 0.005, 3), "and0": round((last + 1) * 0.005, 3)}
    m["walk0"], _ = R5.boundary(y, ws[i - 1][1], 0.10)
    m["and1"], kind = R5.boundary(y, ws[i][2], 0.10)
    m["and1"] = float(np.clip(m["and1"], m["and0"] + 0.10, m["and0"] + 0.32))
    m["may1"] = ws[i + 2][2]
    m["_kinds"] = ("silence", kind)
    return m


def and_stress(y, m):
    return {"and against you may": V.stress(y, (m["and0"], m["and1"]), (m["and1"], m["may1"]), 2),
            "and against walk before it": V.stress(y, (m["and0"], m["and1"]), (m["walk0"], m["walk1"]), 1),
            "beat_before_and_s": round(m["and0"] - m["walk1"], 3)}


def fix_and(two):
    lid = "N1004"
    s2 = D4[lid]["sentences"][1]
    room = s2["end"] - s2["start"]                 # the sentence may sound this long and keep the held beat after it
    rows = []
    for c in cands("and"):
        if not all(c["part_heard_exactly"]):
            continue
        y = c["_y"]
        try:
            m0 = and_marks(c, y)
        except AssertionError:
            continue
        m = strip(m0)
        have = m["and0"] - m["walk1"]
        want = float(np.clip(have, AND_BEAT, 0.34))
        yn, by = set_pause(y, m["walk1"], m["and0"], want)
        mn = shift(m, (m["walk1"] + m["and0"]) / 2 - 1e-3, by)
        ya, ma = draw_further(yn, mn, [("and0", "and1", "and")])
        yb, mb = draw_further(yn, mn, [("and0", "and1", "and+")])
        la, lb = R5.onset_end(ya)[1] - PRE, R5.onset_end(yb)[1] - PRE
        sm = and_stress(y, m)
        rows.append(dict(c=c, ya=ya, ma=ma, yb=yb, mb=mb, la=la, lb=lb, sm=sm, have=have, want=want))
    # the passage is the film's slowest (vo4 said it at 0.80): of the takes whose A and B both end where vo4's sentence
    # ended, the slowest
    fits = [r for r in rows if r["lb"] <= room - 0.005]       # not on the edge: the measure of an ending is good to 5 ms
    pool = fits or [r for r in rows if r["la"] <= room + 1e-6] or rows
    pool.sort(key=lambda r: (r["c"]["speed"], r["lb"]))
    r = pool[0]
    c = r["c"]
    g = match_gain(c, lid)
    k = 10 ** (g / 20)
    d1, d2 = DRAW["and"], DRAW["and+"]
    base = (f"the sentence cut from a call of the whole line at model speed {c['speed']} (vo4: {D4[lid]['speed']}; quicker, so that the beat fits and the sentence still ends where vo4's did), "
            f"with the model's stress mark on and; the beat before and set to {round(r['want'], 3)} s (the voice left {round(r['have'], 3)} s); and then redrawn by Praat overlap-add: ")
    takes = {"A": dict(part=(r["ya"] * k).astype(np.float32), marks=r["ma"], how=base + f"+{d1[0]} st, x{d1[1]} long, +{d1[2]} dB"),
             "B": dict(part=(r["yb"] * k).astype(np.float32), marks=r["mb"], how=base + f"+{d2[0]} st, x{d2[1]} long, +{d2[2]} dB (further than A)")}
    for t in takes.values():
        t["y"] = splice(lid, t["part"], s2["start"], resume_k=2)
        t["stress"] = and_stress(t["part"], t["marks"])
        t["part_heard"] = V.heard_as(two, t["part"], "You were right to walk, and you may have walked away from a good car.")
        t["sentence_sounds_s"] = round(R5.onset_end(t["part"])[1] - PRE, 3)
    old = R5.old_clip(lid)
    seg = old[int((s2["start"] - PRE) * SR):int((s2["end"] + 0.05) * SR)]
    wo = [[w, a_ - s2["start"] + PRE, b_ - s2["start"] + PRE] for w, a_, b_ in D4[lid]["words"][4:19]]
    try:
        mo = and_marks({"words": wo}, seg)
        old_s, old_m = and_stress(seg, strip(mo)), strip(mo)
    except AssertionError:      # vo4 ran walk into and: there is no silence to stand on; the recogniser's word times are used
        i = [x[0].lower() for x in wo].index("and")
        mo = {"walk0": wo[i - 1][1], "walk1": wo[i - 1][2], "and0": wo[i][1], "and1": wo[i][2], "may1": wo[i + 2][2]}
        old_s, old_m = and_stress(seg, mo), mo
        old_s["note"] = "vo4 ran walk into and without a silence: spans from the recogniser's word times (good to 0.1 s)"
    kept = "A" if min(v for kk, v in takes["A"]["stress"]["and against you may"].items() if kk.startswith("higher_st_") and v is not None) >= STRESS_MIN else "B"
    return dict(id=lid, note="D3-7", cand=c, takes=takes, kept=kept, gain_db=round(g, 2), on_s=s2["start"], room_s=round(room, 3), old_stress=old_s, old_marks=old_m,
                as_the_model_said_it=r["sm"],
                clip_note="new_end is the end of the clip, in which Both are true. sits where vo4 said it; in the film that piece is placed on its own cue (placement.json N1004_c2, 516.76) and does not move. changed_part_ends_at is the sentence that changed.",
                all_fits=[(x["c"]["key"], x["c"]["speed"], x["c"]["why"], round(x["la"], 3), round(x["lb"], 3), round(x["have"], 3)) for x in sorted(rows, key=lambda x: x["c"]["speed"])],
                both_fit=bool(fits))


def fix_honestly(two):
    lid = "N0201"
    s1, s2 = D4[lid]["sentences"][:2]
    rows = []
    for c in cands("honestly"):
        if not all(c["part_heard_exactly"]):
            continue
        y = c["_y"]
        end = R5.onset_end(y)[1]
        w = c["words"]
        p = pause_near(y, (w[0][2] + w[1][1]) / 2, 0.15)
        c["_comma"] = round(p[1] - p[0], 3) if p else 0.0
        c["_fits"] = end <= s1["end"] + 1e-6
        # the two fixed points are the line's start and vo4's second sentence: a short first sentence leaves a hole between
        # them (vo4 left 0.415 s). Wanted: a gap of half a second or less, a tune that moves, no deep fall closing the
        # first sentence, and the script's own punctuation unless another is clearly better.
        c["_gap"] = round(s2["start"] - end, 3)
        c["_score"] = c["range_st"] + 0.75 * c["landing_st"] - 4.0 * max(0.0, c["_gap"] - 0.5) + (2.0 if c["why"] == "as written" else 0.0)
        rows.append(c)
    pool = sorted([c for c in rows if c["_fits"] and c["_gap"] <= 0.6] or [c for c in rows if c["_fits"]] or rows, key=lambda c: -c["_score"])
    c = pool[0]
    g = match_gain(c, lid)
    part = (c["_y"] * 10 ** (g / 20)).astype(np.float32)
    y = splice(lid, part, PRE, resume_k=1)
    return dict(id=lid, note="D3-2", cand=c, takes={"A": dict(y=y, part=part, how=f"the new first sentence cut from a call of the whole new line (model speed {c['speed']}, '{c['why']}'); vo4's second sentence follows at its own time, untouched")},
                kept="A", gain_db=round(g, 2), on_s=PRE, comma_pause_s=c["_comma"], pause_before_second_sentence_s=c["_gap"],
                others=[(x["key"], x["speed"], x["why"], round(x["_score"], 1), x["_gap"], x["landing_st"], x["_fits"]) for x in pool[:8]])


def fix_stones(two):
    lid = "N0403"
    s3 = D4[lid]["sentences"][2]
    room = STONES_END - START[lid] - s3["start"]
    rows = []
    for c in cands("stones"):
        if not all(c["part_heard_exactly"]):
            continue
        y = c["_y"]
        end = R5.onset_end(y)[1] - PRE
        w = c["words"]
        i = [x[0].lower() for x in w].index("stones")
        p = pause_near(y, (w[i][2] + w[i + 1][1]) / 2, 0.25)
        q = y[:int((p[0] + 0.04) * SR)] if p else y
        c["_q_move"] = R5.end_move(q)
        c["_gap"] = round(p[1] - p[0], 3) if p else 0.0
        c["_end"] = end
        c["_score"] = c["range_st"] + 2.0 * float(np.clip(c["_q_move"] or 0, -2, 2)) / 2 + (1.0 if c["_gap"] >= 0.2 else 0.0)
        rows.append(c)
    # the slowest take that is over by 180.4 (vo4 said the line at 0.85); failing that, one that leaves the placer's least gap
    late = NEXT[lid]["start"] - MIN_GAP - START[lid] - s3["start"]
    pool = sorted([c for c in rows if c["_end"] <= room + 1e-6] or [c for c in rows if c["_end"] <= late + 1e-6] or rows, key=lambda c: (c["speed"], -c["_score"]))
    c = pool[0]
    g = match_gain(c, lid)
    part = (c["_y"] * 10 ** (g / 20)).astype(np.float32)
    y = splice(lid, part, s3["start"])
    return dict(id=lid, note="D3-5", cand=c, takes={"A": dict(y=y, part=part, how=f"the two new sentences cut from one call of N0402 and the whole new N0403 (as vo4 said the line; model speed {c['speed']}, '{c['why']}'); vo4's first two sentences stay, untouched")},
                kept="A", gain_db=round(g, 2), on_s=s3["start"], room_s=round(room, 3), question_end_move_st=c["_q_move"], gap_after_question_s=c["_gap"],
                others=[(x["key"], x["speed"], x["why"], round(x["_score"], 1), x["_q_move"], x["_gap"], round(x["_end"], 3)) for x in sorted(rows, key=lambda c: c["_end"])])


def fix_hold(two):
    rows = []
    for c in cands("hold"):
        if not all(c["call_heard_exactly"]):
            continue
        c["_len"] = c["sound_to"] - c["sound_from"]
        c["_move"] = R5.end_move(c["_y"])
        rows.append(c)
    # lightly, as an interruption: about a second, and left in the air (the least final fall), not closed
    pool = sorted([c for c in rows if c["_len"] <= 1.1] or rows, key=lambda c: (-c["landing_st"], c["_len"]))
    c = pool[0]
    y = scale_to_lufs(c["_y"], HOLD_LUFS)
    # the film's lock wants 0.35 s between the end of one clip and the start of the next (truth/events.build.mjs): the clip's
    # tail, 0.2 s of the n dying away under -42 dB, is closed 0.09 s after the last sound with a 40 ms fade
    off = R5.onset_end(y)[1]
    y = y[:int((off + 0.09) * SR)].copy()
    n = int(0.040 * SR)
    y[-n:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, n))).astype(np.float32)
    return dict(id="N0300", note="D3-3", cand=c, takes={"A": dict(y=y, how=f"said alone (model speed {c['speed']}, '{c['why']}'), the take that falls least at its end; set {round(-25.0 - HOLD_LUFS, 2)} LU under the narration's middle level, the bottom of the band vo4's lines keep")},
                kept="A", on_s=0.0, others=[(x["key"], x["speed"], x["why"], x["landing_st"], round(x["_len"], 3), x["_move"]) for x in pool[:8]])


HOLD_LUFS = -25.75

NEW_TEXT = {
    "N0102": "Go on, look at it.",
    "N0201": "Honestly, you've already decided. You only came to make sure.",
    "N0300": "Hold on.",
    "N0403": "So decide now, before the car can talk you into anything, how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. See the two lines of stones? Eighty-five, either way.",
    "N0603": "Funny thing: you know more than you did, and you're less sure about the true outcome.",
    "N1004": "Here's the hard part. You were right to walk, and you may have walked away from a good car. Both are true.",
    "N1207": "Whatever you're wondering about, put in what could be true, add the clues as they come, and see what remains. Go on, ask it something.",
}
LISTEN_FOR = {
    "N0102": "You did not approve A or B (GO and LOOK both leaned on); they stay here for comparison. Two new ones. A2: the weight on GO only, a short break, then “look at it” light and flowing, the way “GO on, … ask it something” goes at the end of the film. A3: the same take without the break (the break in A2 is made by hand; the voice ran straight on). G: “G'WAN. Look at it.”, go on run into one leaned-on syllable. A2 is in the film for now, so that it can be assembled; say A2, A3 or G, or what is still wrong, and the line is swapped.",
    "N0201": "“Honestly,” as the opener, then “you've already decided” in one go; it should no longer be possible to hear “you decided you are honest”. The second sentence is the take you know, untouched.",
    "N0300": "A light “Hold on…”, someone cutting in at a party, not an announcement. In the film it lands on the string pluck, four seconds into the silence after The End; the second player gives it with the next line at the film's spacing.",
    "N0403": "“See the two lines of stones? Eighty-five, either way.” Everything before it is the take you know. Does the question sound asked, and “either way” plain?",
    "N0603": "The longer ending, “…less sure about the true outcome.” It does not fit its place at the pace the rest of the film is spoken (the numbers are under each take). A fits, and is hurried: is it too quick? B is the film's pace and runs over the next line. C is in between and needs “On to the folder.” to start a little later. The players below give A and C with the next line.",
    "N1004": "A small beat, then AND leaned on: two true things joined. “Here's the hard part.” and “Both are true.” are the takes you know. B is A with AND pushed further.",
    "N1207": "GO on, a clear pause, then ASK lifted: “GO on, … ASK it something!” Everything before it is the take you know. B is A with the same stress pushed further.",
}


def old_text(i):
    return D4[i]["text"] if i in D4 else None


def write(path, y, sub="PCM_24"):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sf.write(path, y.astype(np.float32), SR, subtype=sub)


def finish(fx, two, slot_end, slot_rule, start=None, by="clip", next_start=None):
    """Level, chain, check and write every take of a fix; return its record."""
    i = fx["id"]
    start = START.get(i, start)
    text = NEW_TEXT[i]
    rec = {"id": i, "owner_note": fx["note"], "old_text": old_text(i), "new_text": text, "start": start,
           "old_duration": D4[i]["duration"] if i in D4 else None, "old_end": END4.get(i),
           "slot_end": slot_end, "slot_rule": slot_rule, "kept": fx["kept"], "takes": {}}
    for name, t in fx["takes"].items():
        y = t["y"].astype(np.float32)
        on, off = R5.onset_end(y)
        lufs = R4.lufs_of(y)
        target = target_of(lufs)
        wet, r1, r2 = chain_line(y, target)
        ok, hs = V.heard_as(two, y, text)      # (the words of a take whose punctuation differs are the same words)
        okw, hw = V.heard_as(two[:1], wet.astype(np.float32), text)
        words, wby = R3.word_times(two, y, text)
        suffix = "" if len(fx["takes"]) == 1 else "_" + name
        write(os.path.join(OUT, "dry", f"{i}{suffix}.wav"), y)
        write(os.path.join(OUT, "chain", f"{i}{suffix}.wav"), wet)
        nxt = next_start if next_start is not None else (NEXT[i]["start"] if i in NEXT else None)
        ends = start + (len(y) / SR if by == "clip" else off)      # by clip: as place.py counts a line; by sound: the last sound
        d = {"how": t["how"], "text": t.get("text", text), "dry": f"dry/{i}{suffix}.wav", "chain": f"chain/{i}{suffix}.wav", "clip_seconds": round(len(y) / SR, 3),
             "last_sound_s": round(off, 3), "last_sound_at": round(start + off, 3), "clip_ends_at": round(start + len(y) / SR, 3),
             "silence_before_next_line_as_placed_s": round(nxt - (start + len(y) / SR), 3) if nxt is not None else None,
             "ends_at": round(ends, 3), "ends_counted_by": by, "margin_to_slot_end_s": round(slot_end - ends, 3),
             "dry_lufs": round(lufs, 2), "chain_target_lufs": round(target, 2), "chain_lufs": round(P.M.lufs(np.concatenate([wet, np.zeros(SR // 2)])), 2),
             "chain_peak_dbfs": round(float(20 * np.log10(np.abs(wet).max())), 2), "de_ess_max_db": round(r1, 2), "compressor_max_db": round(r2, 2),
             "heard_base.en": hs[0], "heard_small.en": hs[1], "exact_base.en": ok[0], "exact_small.en": ok[1], "chain_heard_base.en": hw[0], "chain_exact_base.en": okw[0],
             "words_film_time": [[w, round(start + a, 3), round(start + b, 3)] for w, a, b in words] if words else None, "word_times_from": wby}
        if "part" in t:      # the changed sentence inside the line: where its last sound is
            pe = start + fx["on_s"] - PRE + R5.onset_end(t["part"])[1]
            d["changed_part_ends_at"] = round(pe, 3)
            if by == "part":
                d["ends_at"], d["margin_to_slot_end_s"] = round(pe, 3), round(slot_end - pe, 3)
        for k in ("stress", "marks", "part_heard", "sentence_sounds_s", "fits", "pause_before_and_s", "wpm"):
            if k in t:
                d[k] = t[k]
        if i in D4 and fx.get("on_s") is not None and "part" in t:      # the kept sentences: vo4's samples, and at vo4's level after the chain?
            old = R5.old_clip(i)
            ow, _, _ = chain_line(old, L4[i]["target_lufs"])
            diffs = []
            for k, s in enumerate(D4[i]["sentences"]):
                a, b = int(s["start"] * SR), int(s["end"] * SR)
                if b <= len(y) and np.array_equal(old[a + 480:b - 480], y[a + 480:b - 480]):
                    diffs.append({"sentence": s["text"], "same_samples_as_vo4": True, "chain_level_against_vo4_db": round(V.level(wet[a:b]) - V.level(ow[a:b]), 2)})
            d["kept_sentences"] = diffs
        rec["takes"][name] = d
    k = rec["takes"][fx["kept"]]
    rec.update({"new_duration": k["clip_seconds"], "new_end": k["clip_ends_at"], "ends_at": k["ends_at"], "ends_counted_by": by, "changed_part_ends_at": k.get("changed_part_ends_at"), "margin": k["margin_to_slot_end_s"],
                "silence_before_next_line_as_placed_s": k["silence_before_next_line_as_placed_s"],
                "file": k["chain"], "dry_file": k["dry"]})
    if len(fx["takes"]) > 1:      # the kept take also under the line's plain name
        for d in ("dry", "chain"):
            y, _ = sf.read(os.path.join(OUT, k[d]), dtype="float32")
            write(os.path.join(OUT, d, f"{i}.wav"), y)
        rec["file"], rec["dry_file"] = f"chain/{i}.wav", f"dry/{i}.wav"
    for key in ("as_the_model_said_it", "gain_db", "room_s", "old_stress", "old_marks", "others", "first_round", "goflow_others", "gwan_others", "all_fits", "both_fit", "comma_pause_s", "question_end_move_st", "gap_after_question_s", "speed_note", "fit_note", "if_next_line_moved", "pause_before_second_sentence_s", "clip_note"):
        if key in fx:
            rec[key] = fx[key]
    c = fx["cand"]
    rec["said"] = {"say": c["say"], "why": c["why"], "model_speed": c["speed"], "style_row": c.get("row"), "call_heard": c["call_heard"]}
    if i in D4:
        old = R5.old_clip(i)
        ow, _, _ = chain_line(old, L4[i]["target_lufs"])
        write(os.path.join(OUT, "old", f"{i}.wav"), ow)
        rec["old_file"] = f"old/{i}.wav"
    return rec


def context(name, parts):
    """Lines one after another at the film's spacing: [(chain wav path or samples, film start)]."""
    t0 = parts[0][1]
    ys = [sf.read(os.path.join(OUT, p), dtype="float64")[0] if isinstance(p, str) else p for p, _ in parts]
    n = max(int((t - t0) * SR) + len(y) for y, (_, t) in zip(ys, parts)) + int(0.3 * SR)
    x = np.zeros(n)
    for y, (_, t) in zip(ys, parts):
        a = int(round((t - t0) * SR))
        x[a:a + len(y)] += y
    x, _, _ = P.M.peak_stop(x)
    write(os.path.join(OUT, "context", name + ".wav"), x, "PCM_16")
    return f"context/{name}.wav"


def vo4_chain(i):
    return chain_line(R5.old_clip(i), L4[i]["target_lufs"])[0]


def fix_outcome(two):
    lid = "N0603"
    nxt = NEXT[lid]["start"]
    room = nxt - MIN_GAP - START[lid]          # the clip may be this long
    rows = []
    for c in cands("outcome"):
        if not all(c["call_heard_exactly"]):
            continue
        y = c["_y"]
        w = c["words"]
        i = [x[0].lower() for x in w].index("and")
        p = pause_near(y, (w[i - 1][2] + w[i][1]) / 2, 0.25)
        end = len(y) / SR                                  # the placer counts a line to the end of its clip
        tight, cut = y, 0.0
        if end > room and p and p[1] - p[0] > 0.15:       # the pause before and, down to 0.15 s and no further
            tight, by = set_pause(y, p[0], p[1], max(0.15, (p[1] - p[0]) - (end - room) - 0.002))
            cut = -by
        rows.append(dict(c=c, y=tight, end=len(tight) / SR, natural_end=end, cut=cut, pause=(p[1] - p[0]) if p else 0.0))
    fits = sorted([r for r in rows if r["end"] <= room + 1e-6], key=lambda r: (r["c"]["speed"], r["cut"], -r["c"]["range_st"]))
    slow = sorted([r for r in rows if r["c"]["speed"] <= 0.90 and r["c"]["speed"] >= 0.85], key=lambda r: (-r["c"]["landing_st"] if False else -r["c"]["range_st"]))
    lufs = D4[lid]["lufs"]
    nw = len(re.findall(R3.WORD, NEW_TEXT[lid]))
    takes = {}
    if fits:
        r = fits[0]
        takes["A"] = dict(y=scale_to_lufs(r["y"], lufs), fits=True, pause_before_and_s=round(r["pause"] - r["cut"], 3), wpm=round(nw / (r["end"] - 0.03) * 60),
                          how=f"FITS, but only by hurrying: the whole line at model speed {r['c']['speed']} (the film's lines are said at 0.80 to 0.92; vo4 said this one at {D4[lid]['speed']})"
                              + (f", and the pause before “and” shortened from {round(r['pause'], 3)} to {round(r['pause'] - r['cut'], 3)} s" if r["cut"] else "")
                              + f"; ends {MIN_GAP} s or more before “On to the folder.” (vo4 left {round(nxt - END4[lid], 2)} s)")
    b = slow[0]
    takes["B"] = dict(y=scale_to_lufs(b["c"]["_y"], lufs), fits=False, pause_before_and_s=round(b["pause"], 3), wpm=round(nw / (b["natural_end"] - 0.03) * 60),
                      how=f"DOES NOT FIT: the line at the film's pace (model speed {b['c']['speed']}), nothing shortened; it ends {round(START[lid] + b['natural_end'] - nxt, 2)} s AFTER “On to the folder.” begins. For comparison only, unless that line and its picture move")
    # C: the top of the film's own range of pace, the pause before and shortened as in A: what it would take to keep the film's pace
    top = sorted([r for r in rows if abs(r["c"]["speed"] - 0.92) < 1e-6], key=lambda r: r["end"])
    extra = {}
    if top:
        r = top[0]
        over = START[lid] + r["end"] - nxt
        n2 = NEXT[lid]
        move = round(np.ceil((over + MIN_GAP) * 20) / 20, 2)
        left = round(NEXT[n2["id"]]["start"] - (n2["end"] + move), 2)
        takes["C"] = dict(y=scale_to_lufs(r["y"], lufs), fits=False, pause_before_and_s=round(r["pause"] - r["cut"], 3), wpm=round(nw / (r["end"] - 0.03) * 60),
                          how=f"DOES NOT FIT as the film stands: the line at model speed 0.92, the quickest the film uses, the pause before “and” shortened from {round(r['pause'], 3)} to {round(r['pause'] - r['cut'], 3)} s; "
                              f"it ends {over:.2f} s after “On to the folder.” begins. It would fit if “On to the folder.” ({n2['id']}) started {move} s later, at {n2['start'] + move}, which leaves {left} s before the line after that")
        extra = {"if_next_line_moved": {"line": n2["id"], "by_s": move, "to": round(n2["start"] + move, 2), "gap_left_before_the_line_after_s": left}}
    return dict(id=lid, note="D3-6", cand=(fits[0] if fits else b)["c"], takes=takes, kept="A" if fits else "B", room_s=round(room, 3), **extra,
                all_fits=[(r["c"]["key"], r["c"]["speed"], r["c"]["why"], round(r["natural_end"], 3), round(r["end"], 3), round(r["cut"], 3)) for r in sorted(rows, key=lambda r: r["c"]["speed"])],
                fit_note=f"slot: starts {START[lid]}, next line at {nxt}; with the least gap the placer allows ({MIN_GAP} s) the clip may be {room:.2f} s long. vo4's line was {D4[lid]['duration']} s.")


CSS = ("body{font:16px/1.5 Georgia,serif;max-width:920px;margin:2em auto;padding:0 1em;color:#222;background:#faf8f4}"
       "h1{font-size:1.5em}h2{font-size:1.15em;margin:2.2em 0 .2em;border-top:1px solid #ddd6c8;padding-top:1em}"
       "p.c{color:#333;margin:.3em 0 .8em}div.take{margin:.8em 0 1.1em}div.take b{font:600 13px sans-serif;color:#555;letter-spacing:.04em;text-transform:uppercase}"
       "div.take.kept b{color:#7a4b00}p.t{margin:.3em 0 .2em;font-style:italic}audio{width:100%;height:36px;margin-top:.3em}"
       "small{color:#666;font:13px/1.45 sans-serif}table{border-collapse:collapse;font:13px/1.4 sans-serif;margin-top:1em}td,th{border:1px solid #ddd6c8;padding:.25em .5em;text-align:left;vertical-align:top}")
TITLE = {"N0102": "1. “GO on, look at it.”", "N0201": "2. “Honestly, you've already decided.”", "N0300": "3. “Hold on…” (new)", "N0403": "4. “See the two lines of stones? Eighty-five, either way.”",
         "N0603": "5. “…and you're less sure about the true outcome.”", "N1004": "6. “You were right to walk, AND you may have walked away from a good car.”", "N1207": "7. “GO on, … ASK it something!”"}


def mmss(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"


def stress_line(s):
    out = []
    for k, v in s.items():
        if isinstance(v, dict) and "louder_db" in v:
            lo, hi = sorted([v["higher_st_med_crew"] or 0, v["higher_st_med_praat"] or 0])
            plo, phi = sorted([v["higher_st_p90_crew"] or 0, v["higher_st_p90_praat"] or 0])
            out.append(f"{k}: {lo:+.1f} to {hi:+.1f} semitones higher in the middle of the syllable and {plo:+.1f} to {phi:+.1f} at its peak (two pitch trackers), {v['times_as_long']} times as long as a syllable of what it is set against, {v['louder_db']:+.1f} dB")
        elif isinstance(v, (int, float)):
            out.append(f"{k.replace('_', ' ')[:-2]}: {v} s")
    return "; ".join(out)


def page(recs, ctx):
    H = ["<!doctype html><meta charset='utf-8'><title>Narration fixes for draft 3: old take and new take</title>", f"<style>{CSS}</style>",
         "<h1>Narration fixes for draft 3: old take beside new take</h1>",
         "<p><small>Your notes on draft 3, in film order. “Old” is the line as it is in draft 3 (vo4). “New” is the same voice, the same method and the "
         "same voice chain and level, with only the words or the stress you asked for changed: where a line has sentences that do not change, those are "
         "the very samples you approved, at the same moments, and only the changed sentence is new. Where there are two new takes, A and B, "
         "the one marked KEPT is what goes into the film unless you say otherwise. "
         "After you listened (27 December): 2, 3 and 4 approved; 5, 6 and 7 the kept A takes; 1 not approved, and it has two new takes, A2 and G, below. "
         "Nobody on the crew can hear: every take was chosen by measurement and checked by a speech recogniser, and you are the only ear. Headphones.</small></p>"]
    for r in recs:
        i = r["id"]
        H += [f"<h2>{html.escape(TITLE[i])} <small>{i}, at {mmss(r['start'])} ({r['start']} s), your note {r['owner_note']}</small></h2>",
              f"<p class='c'>Listen for: {html.escape(LISTEN_FOR[i])}</p>"]
        if r.get("old_file"):
            H.append(f"<div class='take'><b>Old (draft 3)</b><audio controls preload='none' src='{r['old_file']}'></audio><p class='t'>{html.escape(r['old_text'])}</p></div>")
        else:
            H.append("<div class='take'><b>Old (draft 3)</b><p class='t'>Nothing: six seconds of silence after The End.</p></div>")
        many = len(r["takes"]) > 1
        for name, t in r["takes"].items():
            kept = name == r["kept"]
            label = (f"New {name}" if many else "New") + (" (kept)" if kept and many else "") + (" (not approved)" if i == "N0102" and name in ("A", "B") else "")
            small = t["how"]
            if "stress" in t:
                small += ". Measured: " + stress_line(t["stress"])
            small += f". Ends at {t['ends_at']} s; the slot ends at {r['slot_end']} ({r['slot_rule']}): margin {t['margin_to_slot_end_s']:+.2f} s"
            if t["silence_before_next_line_as_placed_s"] is not None and r["ends_counted_by"] != "part":
                small += f"; {t['silence_before_next_line_as_placed_s']:.2f} s of silence before the next line"
            H.append(f"<div class='take{' kept' if kept else ''}'><b>{label}</b><audio controls preload='none' src='{t['chain']}'></audio>"
                     f"<p class='t'>{html.escape(t['text'])}</p><small>{html.escape(small)}</small></div>")
        for label, fn in ctx.get(i, []):
            H.append(f"<div class='take'><b>{html.escape(label)}</b><audio controls preload='none' src='{fn}'></audio></div>")
        if "old_stress" in r and "error" not in r["old_stress"]:
            H.append(f"<p><small>The old take, measured the same way: {html.escape(stress_line(r['old_stress']))}.</small></p>")
    H.append("<h2>The lines</h2><table><tr><th>id</th><th>old text</th><th>new text</th><th>start</th><th>ends (the changed sentence, or the line)</th><th>slot ends</th><th>margin</th></tr>")
    for r in recs:
        H.append(f"<tr><td>{r['id']}</td><td>{html.escape(r['old_text'] or '(none)')}</td><td>{html.escape(r['new_text'])}</td><td>{r['start']}</td>"
                 f"<td>{r['ends_at']}</td><td>{r['slot_end']}<br><small>{html.escape(r['slot_rule'])}</small></td><td>{r['margin']:+.2f}</td></tr>")
    H.append("</table><p><small>Files: <code>out/vo5/chain/&lt;id&gt;.wav</code> (through the voice chain, as heard here), <code>out/vo5/dry/&lt;id&gt;.wav</code> "
             "(for the placer, the format of out/vo4/lines), <code>out/vo5/lines.json</code> (every number). Tell us, per fix: yes, A or B, or what is still wrong.</small></p>")
    open(os.path.join(OUT, "listen.html"), "w").write("\n".join(H) + "\n")


def main():
    two = R.ears()
    s = lambda i, k: D4[i]["sentences"][k]
    recs = []
    recs.append(finish(fix_go(two), two, NEXT["N0102"]["start"], "the next line, N0201, starts; vo4's take ended at 43.16"))
    recs.append(finish(fix_honestly(two), two, round(START["N0201"] + s("N0201", 0)["end"], 3), "where vo4's first sentence ended, so the pause before “You only came to make sure.” is kept", by="part"))
    recs.append(finish(fix_hold(two), two, START["N0301"], "the next line, N0301, starts", start=HOLD_AT, next_start=START["N0301"]))
    recs.append(finish(fix_stones(two), two, STONES_END, "the brief: its last sound by about 180.4; the next line, N0404, starts at 180.7", by="sound"))
    recs.append(finish(fix_outcome(two), two, NEXT["N0603"]["start"], "the next line, N0701 “On to the folder.”, starts"))
    recs.append(finish(fix_and(two), two, round(START["N1004"] + s("N1004", 1)["end"], 3), "where vo4's sentence ended (the picture is cued on “car”), so the held beat before “Both are true.” is kept", by="part"))
    recs.append(finish(fix_ask(two), two, 647.5, "the credits (S13) start; vo4's take ended at 645.875"))
    V.save_caches()
    ctx = {"N0300": [("In place: “Hold on…”, then the next line as the film has it, 1.5 s later", context("N0300_then_N0301", [(recs[2]["file"], HOLD_AT), (vo4_chain("N0301"), START["N0301"])]))],
           "N0403": [("In place: the new line, then the next line (N0404) as the film has it", context("N0403_then_N0404", [(recs[3]["file"], START["N0403"]), (vo4_chain("N0404"), START["N0404"])]))],
           "N0603": [("In place: new A, then “On to the folder.” as the film has it", context("N0603_then_N0701", [(recs[4]["takes"][recs[4]["kept"]]["chain"], START["N0603"]), (vo4_chain("N0701"), START["N0701"])])),
                     ("For comparison: the old line, then “On to the folder.”", context("N0603old_then_N0701", [(vo4_chain("N0603"), START["N0603"]), (vo4_chain("N0701"), START["N0701"])]))]}
    if "C" in recs[4]["takes"]:
        mv = recs[4]["if_next_line_moved"]
        ctx["N0603"].insert(1, (f"If the picture allowed it: new C, then “On to the folder.” {mv['by_s']} s later than the film has it",
                                context("N0603C_then_N0701_moved", [(recs[4]["takes"]["C"]["chain"], START["N0603"]), (vo4_chain("N0701"), mv["to"])])))
    doc = {"about": "The owner's draft 3 voice notes: one record per changed or new line. Built by src/voice/record5.py build (build5.py). Times are film seconds. "
                    "file: the kept take through the film's voice chain (place.chain, peak stop) at the level place.py would give it; dry_file: the same dry, in the format of out/vo4/lines. "
                    "ends_at is counted as ends_counted_by says: clip = the end of the clip, as place.py counts a line (a clip runs about 0.05 s past its last sound); sound = the last sound; part = the last sound of the changed sentence inside a line whose later sentences are vo4's. margin = slot_end - ends_at. Nothing here is placed or mixed; out/vo4 is untouched. Nobody has listened.",
           "cast": json.load(open(os.path.join(VO4, "lines.json")))["cast"], "recogniser": "faster-whisper base.en and small.en; both must return exactly the line's words",
           "lines": recs, "context_clips": {k: [f for _, f in v] for k, v in ctx.items()}}
    json.dump(doc, open(os.path.join(OUT, "lines.json"), "w"), indent=1, ensure_ascii=False, default=lambda o: float(o) if isinstance(o, (np.floating, np.integer)) else (bool(o) if isinstance(o, np.bool_) else str(o)))
    page(recs, ctx)
    for r in recs:
        k = r["takes"][r["kept"]]
        print(f"{r['id']} kept {r['kept']} ({r['said']['say'][:60]!r} @{r['said']['model_speed']}): ends {k['ends_at']} ({r['ends_counted_by']}; clip {k['clip_ends_at']}, gap to next {k['silence_before_next_line_as_placed_s']}) slot {r['slot_end']} margin {r['margin']:+.3f} | exact {k['exact_base.en']},{k['exact_small.en']} chain {k['chain_exact_base.en']} | dry {k['dry_lufs']} chain {k['chain_lufs']}")
        for n, t in r["takes"].items():
            if "stress" in t:
                print(f"     {n}: {stress_line(t['stress'])} | margin {t['margin_to_slot_end_s']:+.3f} heard {t['exact_base.en']},{t['exact_small.en']}")
        if "old_stress" in r:
            print(f"     old: {stress_line(r['old_stress']) if 'error' not in r['old_stress'] else r['old_stress']}")


if __name__ == "__main__":
    main()


# ---------------------------------------------------------------- for the placer, when the owner has approved

def records():
    """out/vo5/vo4_records.json: the kept take of every line as a record of out/vo4/lines.json (what place.py reads:
    words, sentences, pieces, cuts, level), so that the re-placing is a merge and not a re-measuring."""
    two = R.ears()
    script = {l["id"]: l for l in json.load(open(R.SCRIPT))["lines"]}
    mine = {r["id"]: r for r in json.load(open(os.path.join(OUT, "lines.json")))["lines"]}
    out = []
    for i, r in mine.items():
        line = script[i]
        assert line["text"] == r["new_text"], i
        y, sr = sf.read(os.path.join(OUT, r["dry_file"]), dtype="float32")
        words, by = R3.word_times(two, y, line["text"])
        assert words is not None, i
        sents, pieces, cuts, words = R3.lay_out(line, y, words, lambda x: [R.norm_words(R.hear(a, x)) for a in two])
        k = r["takes"][r["kept"]]
        rec = dict(D4.get(i, D4["N0301"]))
        for f in ("takes", "tune", "phonemes", "tail", "model_head_ms", "model_tail_ms", "edge_db", "f0_med_hz", "f0_last_hz", "syl", "syl_per_s",
                  "tail_noise_db", "tail_noise_ms", "rms_dbfs", "model_lufs", "gain_db", "directed_speed", "pace_note"):
            rec.pop(f, None)
        rec.update({"id": i, "seq": line["seq"], "text": line["text"], "say": r["said"]["say"], "say_why": r["said"]["why"],
                    "context": "vo5: see out/vo5/lines.json (" + k["how"] + ")", "speed": r["said"]["model_speed"], "script_speed": line["speed"],
                    "passed": bool(k["exact_base.en"] and k["exact_small.en"]), "fails": [], "word_times_from": by,
                    "heard": k["heard_base.en"], "heard_small": k["heard_small.en"], "recogniser": "base.en and small.en",
                    "duration": round(len(y) / SR, 3), "words": words, "word_times_exact": True, "sentences": sents, "pieces": pieces, "cuts": cuts,
                    "earliest_start": line["earliest_start"], "pause_after": line["pause_after"], "delivery": line.get("delivery"),
                    "file": f"lines/{i}.wav", "lufs": k["dry_lufs"], "peak_dbfs": round(float(20 * np.log10(np.abs(y).max())), 2),
                    "vo5_dry_file": "out/vo5/" + r["dry_file"]})
        out.append(rec)
    V.save_caches()
    doc = {"about": "For the placing: each kept take of out/vo5 as a record of out/vo4/lines.json (the owner has listened: N0201, N0300, N0403 approved; "
                    "N0603, N1004, N1207 the A takes; N0102 is A2 for now and may be swapped for A3 or G). record5.py placefiles then makes "
                    "out/vo5/place (these records merged into vo4's lines.json, the clips, the placement with N0300 added) for place.py. "
                    "Pieces: N1004 is still two (the second on its own cue, N1004_c2, unchanged).",
           "placement_to_add": {"N0300": {"start": HOLD_AT}}, "records": out}
    json.dump(doc, open(os.path.join(OUT, "vo4_records.json"), "w"), indent=1, ensure_ascii=False, default=float)
    for rec in out:
        print(rec["id"], rec["duration"], [(s["id"], s["start"], s["end"]) for s in rec["sentences"]], [(p["id"], p["from"], p["to"], p["cut_before"]) for p in rec["pieces"]])


def placefiles():
    """out/vo5/place: what place.py reads, with the kept takes in. vo4's lines.json with the records of vo4_records.json put in
    (N0300 between N0208 and N0301), every clip (vo4's own, or out/vo5/dry/<id>.wav), and the editor's placement with N0300 added.
    Nothing of out/vo4 or src/edit is written."""
    import shutil
    dst = os.path.join(OUT, "place")
    os.makedirs(os.path.join(dst, "lines"), exist_ok=True)
    v = json.load(open(os.path.join(OUT, "vo4_records.json")))
    recs = {r["id"]: r for r in v["records"]}
    d = json.load(open(os.path.join(VO4, "lines.json")))
    lines = []
    for r in d["lines"]:
        if r["id"] == "N0301":
            lines.append(recs["N0300"])
        lines.append(recs.get(r["id"], r))
    d["lines"] = lines
    d["vo5"] = "out/vo4/lines.json with the lines of out/vo5/vo4_records.json put in: " + ", ".join(sorted(recs))
    json.dump(d, open(os.path.join(dst, "lines.json"), "w"), indent=1, ensure_ascii=False)
    for r in lines:
        src = os.path.join(OUT, "dry", r["id"] + ".wav") if r["id"] in recs else os.path.join(VO4, "lines", r["id"] + ".wav")
        shutil.copyfile(src, os.path.join(dst, "lines", r["id"] + ".wav"))
    p = json.load(open(os.path.join(P.ROOT, "src", "edit", "placement.json")))
    at = list(p["lines"]).index("N0301")
    items = list(p["lines"].items())
    items[at:at] = list(v["placement_to_add"].items())
    p["lines"] = dict(items)
    p["vo5"] = "src/edit/placement.json with N0300 (Hold on.) added at 119.0; no other start changed"
    json.dump(p, open(os.path.join(dst, "placement.json"), "w"), indent=1, ensure_ascii=False)
    print(f"{dst}: {len(lines)} lines; vo5 takes: {sorted(recs)}")
