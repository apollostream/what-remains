#!/usr/bin/env python3
"""Checks src/events.json and out/truth/lights.json against the script generator and the script itself.

    python3 video/feature/truth/check_events.py

It runs the arithmetic and the assertions of script/tools/build_script.py (everything before that file starts
to write) and compares what it computed with what lights.mjs and events.build.mjs wrote. It then reads
script/shooting-script.md and checks that every string events.json says is on screen is in the script word
for word, and that every time written in the script's sequences is an event. It writes nothing.

Since the edit lock (director's rulings 18 and 28) events.json stands on the voice as the editor placed it. The
script's own time of anything that moved is kept beside it (script: {t, t0, t1}), and it is those that are
compared with the generator; the placed times are compared with src/voice/timing3.json.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GEN = os.path.join(ROOT, "script", "tools", "build_script.py")

# ---- the generator's own computation and assertions, without its file writes
src = open(GEN).read()
cut = src.index('tpl = open(')
G = {"__file__": GEN, "__name__": "build_script_checked"}
exec(compile(src[:cut], GEN, "exec"), G)          # raises if any assertion of the generator fails

E = json.load(open(os.path.join(ROOT, "src", "events.json")))
Lj = json.load(open(os.path.join(ROOT, "out", "truth", "lights.json")))
N = json.load(open(os.path.join(ROOT, "script", "narration.json")))["lines"]
SCRIPT = open(os.path.join(ROOT, "script", "shooting-script.md")).read()
V = json.load(open(os.path.join(ROOT, "src", "voice", "timing3.json")))      # the voice as the editor placed it (src/edit/placement.json, ruling 28)

fails, n = [], 0
def ok(cond, what):
    global n
    n += 1
    if not cond:
        fails.append(what)
near = lambda a, b, tol=1e-9: abs(a - b) <= tol

# ---- sequences
# Round 3 (rulings 38 and the jury's pacing notes): four bars went from the dark after the door (S08, S09) to the hundred endings (S10).
# A sequence that moved keeps the script's own line beside it (script: {t0, t1, seconds}), and it is that which is the generator's.
SQ = [dict(s, **s.get("script", {})) for s in E["sequences"]]
ok([(s["id"], s["title"], s["seconds"]) for s in SQ] == [(a, b, c) for a, b, c in G["SEQS"]], "sequence ids, titles and the script's durations are the generator's")
ok(all(near(s["t0"], G["START"][s["id"]]) and near(s["t1"], G["START"][s["id"]] + G["DUR"][s["id"]]) for s in SQ), "the script's sequence starts are the generator's")
movedq = [s for s in E["sequences"] if "script" in s]
# Final lock of round 3 (rulings 42 to 47): the script proposes a start and a length for each of fourteen sequences; the edit sets the
# lengths from the recorded voice. Every sequence that is not where the script proposed keeps the script's line and says why.
ok(near(sum(s["seconds"] for s in E["sequences"]), 660) and G["TOTAL"] <= 660 and E["sequences"][0]["t0"] == 0 and all(near(a["t1"], b["t0"]) for a, b in zip(E["sequences"], E["sequences"][1:]))
   and all(float(s["t0"] / 2.5).is_integer() and float(s["seconds"] / 2.5).is_integer() and s.get("why") for s in movedq) and all(float(s["seconds"] / 2.5).is_integer() for s in E["sequences"]),
   "the edit sets the sequence lengths in whole bars; the fourteen tile 660 s (ruling 46); every one that differs from the script's proposal says why")
ok(all(s["bar0"] == int(round(s["t0"] / 2.5)) + 1 and s["bar1"] == int(round(s["t1"] / 2.5)) for s in E["sequences"]), "sequence bars are the generator's")
ok(near(E["meta"]["seconds"], 660) and E["meta"]["frames"] == 15840 and E["meta"]["bars"] == 264 and G["TOTAL"] <= 660, "660 s, 15,840 frames, 264 bars: the most ruling 46 allows, and no less than the script proposes")

# ---- frames and bars of every event
def walk(o, path=""):
    if isinstance(o, dict):
        yield path, o
        for k, v in o.items():
            yield from walk(v, path + "/" + k)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f"{path}[{i}]")
bad = []
times = set()
for p, o in walk(E):
    for tk, fk in (("t", "f"), ("t0", "f0"), ("t1", "f1")):
        if tk in o and isinstance(o[tk], (int, float)):
            times.add(round(o[tk], 3))
            if fk in o and o[fk] != int(round(o[tk] * 24 + 1e-9)):
                bad.append((p, tk, o[tk], o[fk]))
    if "t" in o and "bar" in o and o["bar"] != min(264, int(o["t"] / 2.5 + 1e-9) + 1):
        bad.append((p, "bar", o["t"], o["bar"]))
    if "t0" in o and "bar0" in o and o["bar0"] != min(264, int(o["t0"] / 2.5 + 1e-9) + 1):
        bad.append((p, "bar0", o["t0"], o["bar0"]))
ok(not bad, f"frames are round(t * 24) and bars are floor(t / 2.5) + 1 everywhere {bad[:3]}")

# ---- narration
ok([l["id"] for l in E["narration"]] == [x[0] for x in G["L"]] and len(E["narration"]) == 60, "60 lines, the generator's ids in order")
ok(all(near(e["script"]["t0"], x[1]) and e["text"] == x[4] and near(e["script"]["t1"], x[1] + G["est"](x[0], x[1], x[4], x[5]), 0.006) and near(e["pause_after"], x[2]) for e, x in zip(E["narration"], G["L"])), "the script's line starts, texts, planned ends and pauses are the generator's")
ok(all([(c["text"], c["script"]["t"], c["speed"]) for c in e.get("cues", [])] == [tuple(c) for c in x[5].get("cues", [])] for e, x in zip(E["narration"], G["L"])), "the script's cued pieces are the generator's")
ok(E["narration"] and all(e["text"] == l["text"] and near(e["script"]["t0"], l["earliest_start"]) for e, l in zip(E["narration"], N)), "narration in events.json is narration.json")
# the recorded voice
ok([(e["id"], e["text"], e["t0"], e["t1"]) for e in E["narration"]] == [(l["id"], l["text"], l["start"], l["end"]) for l in V["lines"]], "the recorded lines in events.json are timing3.json's, start and end")
ok([(x["id"], x["text"], x["t0"], x["t1"]) for e in E["narration"] for x in e["sentences"]] == [(x["id"], x["text"], x["start"], x["end"]) for x in V["sentences"]], "the recorded sentences in events.json are timing.json's")
sent = {x["id"]: x for x in V["sentences"]}
ok(all(near(c["t"], sent[c["sentence"]]["start"]) and c["text"] == sent[c["sentence"]]["text"] for e in E["narration"] for c in e.get("cues", [])), "every cued piece stands where its sentence was recorded")
moved = [(k, e) for k in ("shots", "text", "picture", "music", "sound") for e in E[k] if "script" in e]
ok(len(moved) + len(movedq) == E["lock"]["events_moved"] and all(e.get("cue") and e.get("why") and e.get("locked_by") for k, e in moved), "every moved event says what it is cued to and why")
ok(all(abs(e[k] * 24 - round(e[k] * 24)) < 0.013 for _, e in moved for k in e["script"] if not e.get("stone")), "every moved time is on a frame")
ok(all(not any(x["t0"] + 1e-9 < z["t1"] and x["t1"] - 1e-9 > z["t0"] for e in E["narration"] for x in e["sentences"]) or any(w["id"].startswith("voice-over") for w in E["lock"]["warnings"]) for z in E["digital_zero"]), "no sentence sounds inside a digital zero, or the lock says so in its warnings")
q = {(a, b): G["QUIET_LEN"][nm] for nm, a, b in G["QUIET"]}
eq_ = {(x["after"], x["before"]): x["seconds"] for x in E["quiet_script"]}
ok(all(k in eq_ and near(eq_[k], v, 0.006) for k, v in q.items() if k[0] and v >= 5), "the script's named passages without a voice (five seconds or more, between two lines) are in events.json, with the generator's lengths")

# ---- the arithmetic the script asserts, against lights.json
ok(Lj["strandPx"] == G["widths"] and all(sum(w) == G["W"] for w in Lj["strandPx"]), "strand widths: the generator's largest remainder")
ok(all(near(a, b, 1e-6) for a, b in zip(Lj["blueEdgeExact"], G["edge"])) and Lj["blueEdgeX"] == [round(x) for x in G["edge"]], "blue edge, exact and drawn")
ok(near(Lj["stones"]["x"], G["stones_x"]), "the stones")
ok(Lj["gates"][1]["px"] == [round(x) for x in G["g2"]] and Lj["gates"][2]["px"] == [round(x) for x in G["g3"]] and all(near(a, b, 1e-6) for a, b in zip(Lj["gates"][1]["exact"] + Lj["gates"][2]["exact"], G["g2"] + G["g3"])), "gate openings, exact and drawn")
ok(Lj["count"][1] == [round(x * 100) for x in G["m1"]] and Lj["count"][2] == [round(x * 100) for x in G["m2"]] and Lj["count"][3] == G["specks3"], "lights lit per kind after each gate")
ok(Lj["endings"]["counts"] == G["tiles"] and Lj["endings"]["seed"] == 1890, "the hundred endings")
ok(near(Lj["exposure"]["gain"], G["gain"], 1e-9) and all(near(a, b / 100, 1e-12) for a, b in zip(Lj["exposure"]["light"], G["lit"])), "light levels and the one exposure change")
ok(Lj["paths"]["other"]["x"] == [1056, round(G["rs1"][0] / 100 * G["W"]), round(G["rs2"][0] / 100 * G["W"]), round(G["rs3"][0] / 100 * G["W"])] and Lj["paths"]["told"]["x"] == [round(x) for x in G["edge"]], "the two paths of the blue edge")
ok([s["soundPct"] for s in Lj["paths"]["other"]["stages"]] == [55, round(G["rs1"][0]), round(G["rs2"][0]), round(G["rs3"][0])], "sound share in the other order")
chords = [m["chord"] for m in E["music"] if m["id"].startswith("m-belief-chord-") and m["id"][-1] in "012"]
ok(chords == G["chord"], "belief chord balances are the generator's")
ok(all(near(a, b, 0.006) for a, b in zip([m for m in E["music"] if m["id"] == "m-final-chord"][0]["chord"], G["s3"])), "the final balance is the unrounded shares")

# ---- lights.json: the ten thousand, recounted here
Lt = Lj["lights"]
cnt = lambda g: [sum(1 for i in range(10000) if Lt["kind"][i] == k and Lt["gates"][i] >= g) for k in range(4)]
ok(cnt(0) == [5500, 2000, 1500, 1000] and cnt(1) == [1100, 1200, 825, 600] and cnt(2) == [770, 420, 330, 150] and cnt(3) == [62, 252, 165, 67], "flag counts per kind, recounted in Python")
per = [0] * 100
for i in range(10000):
    per[Lt["lamp"][i]] += Lt["gates"][i] >= 1
ok(all(per[l["lamp"]] == l["passPrice"] and near(l["lit"], per[l["lamp"]] / 100) for l in Lj["lamps"]) and sorted(set(per)) == [0, 25, 100], "the hundred-lamp picture agrees with the ten thousand lights")

# ---- every string on screen is in the script, word for word
missing = []
for t in E["text"]:
    s = t["string"]
    if s is None:
        continue
    variants = [s, s.replace("  ", " ")]
    if not any(v in SCRIPT for v in variants):
        missing.append((t["id"], s))
# Strings the rulings after draft 2 put on screen (33: the figures, the captions, the counter's words; 34: curbs) are not in the script's
# body yet. Each must say which ruling asked for it; they are listed below as notes for the script's owner. Any other stray string fails.
by_id = {t["id"]: t for t in E["text"]}
ruled = [(i, s_) for i, s_ in missing if by_id[i].get("ruling")]
missing = [(i, s_) for i, s_ in missing if not by_id[i].get("ruling")]
ok(not missing, f"every string in events.json is in the shooting script word for word, or names the ruling that set it {missing}")
ok(not any("world" in (t["string"] or "").lower() or "kerb" in (t["string"] or "").lower() for t in E["text"]), "no string on screen says world or kerb (rulings 33f and 34)")

# ---- every time written in the script's sequences is an event
# The VISUAL, MUSIC and SOUND paragraphs of S01 to S11 are still on the draft 2 script clock (each sequence's heading says so), and so
# is the script build, which events.json keeps as script_clock: its sequences' old lines and every instant it places an event at. The
# NARRATION paragraphs are on the script's new clock and are checked above against the generator. S00, S12 and S13 are the writer's
# proposal for new sequences; the lock re-times them and they are not compared here.
SC = E["script_clock"]
times = set(round(t, 3) for t in SC["times"])
oldq = {q["id"]: q for q in SC["sequences"]}
body = SCRIPT[SCRIPT.index("## S01."):SCRIPT.index("## S12.")]
uncovered = []
for sec in re.split(r"\n(?=## S\d\d\.)", body):
    sid = sec[3:6]
    q_ = oldq[sid]
    para = ""
    for line in sec.split("\n"):
        if line.startswith("**Start") or line.startswith("*Clock"):
            continue
        m_ = re.match(r"\*\*([A-Z ]+)\.\*\*", line)
        if m_:
            para = m_.group(1)
        if para == "NARRATION" or line.startswith("- **N"):
            continue                                            # on the new clock; compared with the generator above
        for m in re.finditer(r"(?<![\w.,#])(\d{1,3}\.\d{1,2})(?![\w%])", line):
            v = float(m.group(1))
            if q_["t0"] - 1e-9 <= v <= q_["t1"] + 2.5 and round(v, 3) not in times and not any(near(v, t_, 0.051) for t_ in times):
                uncovered.append((sid, m.group(1), line.strip()[:70]))
# Round 2 listed four stale line ends of the script's prose here. They were corrected in the template at the round 3 re-lock
# (script/tools/shooting-script.template.md: 251.9, 273.0, 465.3, 529.1), so the list is empty and any stray time fails.
STALE_PROSE = {}
stale = [u for u in uncovered if (u[0], u[1]) in STALE_PROSE]
uncovered = [u for u in uncovered if (u[0], u[1]) not in STALE_PROSE]
ok(not uncovered, f"every time in the script's sequence text is in events.json: {uncovered}")
ok(len({(u[0], u[1]) for u in stale}) == len(STALE_PROSE), f"the stale times named in STALE_PROSE are still in the script: remove the ones that are not ({sorted(set(STALE_PROSE) - {(u[0], u[1]) for u in stale})})")

# ---- report
print(f"check_events.py: generator assertions passed; {n - len(fails)} of {n} comparisons passed.")
off = sorted(t_ for t_ in times if abs(t_ * 24 - round(t_ * 24)) > 1e-6)
print(f"  {len(times)} distinct times; {len(off)} are not on a frame boundary (f is the nearest frame), e.g. {off[:8]}")
for i, s_ in ruled:
    print(f"  NOTE, not counted as a failure: {i} \"{s_}\" is on screen by ruling {by_id[i]['ruling']} and is not in the script's text yet")
for sid, tm, line in stale:
    print(f"  NOTE, not counted as a failure: the script's prose in {sid} still says {tm} ({STALE_PROSE[(sid, tm)]}): {line}")
if fails:
    print("FAILED:")
    for f in fails:
        print("  " + f)
    sys.exit(1)
