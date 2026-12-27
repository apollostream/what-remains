"""PROOF "voice": record the hearing's new passages with the vo4 method. Writes only under out/proof/voice/.

Run from video/feature/:
    out/venv/bin/python src/proof/voice/record_proof.py prologue curb      record those passages (keys of script_data.BEATS, or "father")
    out/venv/bin/python src/proof/voice/record_proof.py --table            every take of every line and which was kept

The method is record4.py's, imported and not copied, so it is the same code that made the recording of record:
the same cast (am_michael 0.55, am_liam 0.30, af_heart 0.15), style-row policy, engineer, checker (two recognisers
must return exactly the script's words), take variants (punctuations, speed 0.02 either side) and score.
Nothing in src/voice/ or out/vo3, out/vo4 is written: the module-level output and cache paths are pointed here
before anything runs.

What differs from record4.py, and why:
  * LONGEST CALLS. record4 tried a line with one or two neighbours. Here every run of neighbouring lines of a
    passage that fits the model's 480 phoneme tokens is said in one call (the whole passage first), and each line is
    cut from it at the pause the voice left. The take kept for a line is still the best-scoring one that passes.
    As in record4, lines go in one call only if they are directed at the same speed and none is cut to cues.
    (Round 1 of this proof let any neighbours share a call; the walk-aways were then kept at the dark's slow speed
    and the concession at the walk-aways' quicker one. See out/proof/voice/round1/.)
  * HOLD. record4's score has no term for pace, and the liveliest take of a short sentence is often its quickest
    (the recording of record has "But you do know what to do about it" at 293 words a minute). For the few
    sentences the plan turns on (HOLD below) a take loses 0.05 for every word a minute over the limit.
  * A recogniser that writes "10,000" sometimes gives its word times as "10" and ",000"; the two are joined.
  * NUMBERS. The checker's number normaliser knew numbers to a hundred and round thousands. This script says 3,725,
    1,670 and 546, which a recogniser writes as digits; num_words is extended (in memory) so that 546 compares as
    "five hundred and forty six". Without it every such take would fail the exact-words check for a spelling reason.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "src", "voice"))
sys.path.insert(0, HERE)
import record4 as R4  # noqa: E402
import script_data as SD  # noqa: E402

R, R3 = R4.R, R4.R3
OUT = os.path.join(ROOT, "out", "proof", "voice")
TAKES = os.path.join(OUT, "takes")
CACHE = os.path.join(OUT, "cache")
os.makedirs(TAKES, exist_ok=True)
os.makedirs(CACHE, exist_ok=True)
R.CACHE = R3.CACHE = R4.CACHE = CACHE          # nothing is remembered in out/vo3 or out/vo4

# ---- the number normaliser, extended
import measure  # noqa: E402  (casting/measure.py, on the path through record2)
_small = measure.num_words


def num_words(n):
    if n <= 100:
        return _small(n)
    if n < 1000:
        h, r = divmod(n, 100)
        return _small(h) + " hundred" + ("" if r == 0 else " and " + _small(r))
    if n < 1000000:
        t, r = divmod(n, 1000)
        return num_words(t) + " thousand" + ("" if r == 0 else " " + num_words(r))
    return str(n)


measure.num_words = num_words

_heard_words = R3.heard_words


def heard_words(asr, y):
    out = []
    for w, a, b in _heard_words(asr, y):
        if out and w[:1] == "," and w[1:].isdigit() and out[-1][0][-1:].isdigit():
            out[-1] = [out[-1][0] + w, out[-1][1], b]
        else:
            out.append([w, a, b])
    return out


R3.heard_words = heard_words

# what the recognisers returned is written to the cache as it comes, so a run stopped by its time cap loses nothing
_hear, _n = R.hear, [0]


def hear(asr, y):
    before = len(R._HEARD)
    out = _hear(asr, y)
    if len(R._HEARD) > before:
        _n[0] += 1
        if _n[0] % 6 == 0:
            json.dump(R._HEARD, open(os.path.join(CACHE, "heard.json"), "w"))
            json.dump(R3._WORDS, open(os.path.join(CACHE, "words3.json"), "w"))
    return out


R.hear = hear

# sentences the plan turns on: line -> [(sentence number from 0, most words a minute before a take loses for it)]
HOLD = {"A0101": [(1, 215)], "A0903": [(0, 215), (1, 215)], "A1302": [(1, 205)]}
HOLD_PER_WPM = 0.05


def hold_penalty(line, c):
    if line["id"] not in HOLD or c.get("_lay") is None:
        return 0.0, []
    sents = c["_lay"][0]
    pen, said = 0.0, []
    for k, limit in HOLD[line["id"]]:
        s = sents[k]
        wpm = (s["words"][1] - s["words"][0]) / max(0.2, s["end"] - s["start"]) * 60
        said.append(round(wpm))
        pen += HOLD_PER_WPM * max(0.0, wpm - limit)
    return round(pen, 2), said

# ---- direction: hand punctuations of the same words, and pace, per line (record4.HAND and PACE, for these lines)
R4.HAND.update({
    "A0001": [("Sherlock Holmes never had to buy a used car. He could rule things out, until only one was left. Most days — you and I can't rule anything out. Not completely. "
               "We get a few guesses, a few clues… and a bus to catch.", "not completely thrown away as its own small sentence; the bus waited for")],
    "A0101": [("The tall one is my mother — I was the short one. I was seven, and we'd taken two buses across town to see about a car. Since then… I've been back to that curb about ten thousand times.",
               "the two of them in one breath; since then held"),
              ("The tall one is my mother. I was the short one. I was seven; and we'd taken two buses across town, to see about a car. Since then, I've been back to that curb — about ten thousand times.",
               "seven set down, then carried on; the count set off"),
              ("The tall one is my mother… I was the short one. I was seven, and we'd taken two buses across town to see about a car. Since then, I've been back to that curb about ten thousand times.",
               "the short one waited for"),
              ("The tall one is my mother. I… was the short one. I was seven, and we'd taken two buses across town to see about a car. Since then, I've been back to that curb about ten thousand times.",
               "a beat after I"),
              ("The tall one, is my mother. I, was the short one. I was seven, and we'd taken two buses across town to see about a car. Since then, I've been back to that curb about ten thousand times.",
               "a comma after each of the two, so neither is run through")],
    "A0101b": [("The tall one is my mother — and I was the short one. I was seven, and we'd taken two buses across town to see about a car. Since then, I've been back to that curb about ten thousand times.",
                "and on a dash"),
               ("The tall one is my mother, and I… was the short one. I was seven, and we'd taken two buses across town to see about a car. Since then, I've been back to that curb about ten thousand times.",
                "a beat after I")],
    "A0201": [("Here's how it went: the car was clean, the man in the hat was nice, it cost less than all the others — which was lucky.",
               "a child's list in one breath, so the short sentences are not each closed with weight"),
              ("Here's how it went. The car was clean; the man in the hat was nice; it cost less than all the others — which was lucky.", "the list on semicolons")],
    "A0202": [("There was a folder, with every receipt — so somebody had loved that car. My mother asked if her mechanic could see it, and the man said he'd rather not… but he said it nicely.",
               "the but waited for")],
    "A0203": [("So we took the keys — and drove it home — and it stood outside our door for years, and years.", "and, and, and")],
    "A0901": [("Five hundred and forty-six, left. In eleven of every hundred… a good car.", "the good car waited for")],
    "A0902": [("Don't ask which afternoon it was. Ask what you'd do. A known fault? … Walk away. … Hidden damage? … Walk away. … Something else? … Walk away.",
               "a beat between every name and its answer (the punctuation kept for N0904)"),
              ("Don't ask which afternoon it was — ask what you'd do. A known fault? — Walk away. — Hidden damage? — Walk away. — Something else? — Walk away.", "dashes: three pairs"),
              ("Don't ask which afternoon it was; ask what you'd do. A known fault…? Walk away. Hidden damage…? Walk away. Something else…? Walk away.", "each name held open, then answered")],
    "A0903": [("She knew that… without any of this. What she couldn't have told you, is by how much. Eighty-nine in a hundred, against a bar of eighty-five.", "knew that, held"),
              ("She knew that, without any of this. What she couldn't have told you — is by how much. Eighty-nine in a hundred; against a bar of eighty-five.",
               "by how much set off; the two figures as one sentence")],
    "A1301": [("Holmes got the truth. We got something smaller — and it was enough to act on.", "the turn on a dash")],
    "A1302": [("The count told us what to do… It couldn't ride the bus home with us.", "one thought, the second half waited for"),
              ("The count told us what to do; it couldn't ride the bus home with us.", "one sentence")],
    "C0001": [("Hey — it's Dad. Nothing's wrong; don't call back. You said you're going to see that car on Saturday, and I've been thinking about it all day… so you're getting a message.",
               "the greeting set off; the shrug waited for")],
    "C0002": [("You know the Sherlock Holmes line? Rule out the impossible — and whatever's left is the truth. Well… Holmes never had to buy a used car. You won't get to rule anything out on Saturday; "
               "you'll get a few guesses, a few clues, and a seller who couldn't be nicer.", "well waited for; Saturday carried on")],
    "C0003": [("So — let me tell you about the first car I ever went to look at. I was twenty-three, and I'd already decided before I got off the bus. It was clean, the miles were low, and the price… "
               "well — you wouldn't believe the price.", "the price left in the air")],
})
R4.PACE.update({"A0101": (-0.01, "close, remembering"), "A0101b": (-0.01, "close, remembering"), "A0201": (0.02, "a child's eagerness"), "A0202": (0.01, "still eager"),
                "A0901": (-0.02, "in the dark, quietly"), "A0903": (-0.01, "the concession, plainly"), "A1302": (-0.02, "the last line"),
                })


def runs(lines):
    """Every run of two or more neighbouring lines directed at one speed and not cut to cues, longest first."""
    n = len(lines)
    ok = lambda g: len({R4.model_speed(l) for l in g}) == 1 and not any(k in l for l in g for k in ("cues", "breaks"))
    return [lines[i:i + k] for k in range(n, 1, -1) for i in range(0, n - k + 1) if ok(lines[i:i + k])]


def save_caches():
    json.dump(R._HEARD, open(os.path.join(CACHE, "heard.json"), "w"))
    json.dump(R3._WORDS, open(os.path.join(CACHE, "words3.json"), "w"))


def record_passage(key, lines, booth, two):
    cands = {}
    for l in lines:
        cands[l["id"]] = R4.solo_takes(booth, two, l)
        print(f"  {l['id']}: {sum(c['passed'] for c in cands[l['id']])}/{len(cands[l['id']])} solo takes pass", flush=True)
        save_caches()
    for g in runs(lines):
        got = R4.joint_takes(booth, two, g, label=f" ({len(g)} lines, one call)")
        for lid, c in got.items():
            cands[lid].append(c)
        save_caches()
        best = []
        for l in g:
            ok = [c for c in cands[l["id"]] if c["passed"] and c["context"] == "alone"]
            best.append(max(ok, key=lambda c: c["tune"]["score"])["say"] if ok else l["text"])
        if best != [l["text"] for l in g] and not any(s.startswith("ph:") for s in best):
            for lid, c in R4.joint_takes(booth, two, g, best, f" ({len(g)} lines, one call), each as it scored best alone").items():
                cands[lid].append(c)
    doc, before_deep = {}, False
    ends_deep = lambda c: c["tune"]["final_landing_st"] is not None and c["tune"]["final_landing_st"] <= -5
    for l in lines:
        cs = cands[l["id"]]
        ok = [c for c in cs if c["passed"] and c.get("tune")]
        if ok:
            for c in ok:
                pen, said = hold_penalty(l, c)
                c["hold_wpm"], c["hold_penalty"] = said, pen
                c["tune"]["score_in_place"] = round(c["tune"]["score"] - (R4.AGAIN if before_deep and ends_deep(c) else 0)
                                                    - (R4.ONE_EAR if c.get("recogniser") != "base.en" else 0) - pen, 2)
            keep = max(ok, key=lambda c: c["tune"]["score_in_place"])
        else:
            keep = min([c for c in cs if c["_lay"] is not None] or cs, key=lambda c: len(c["fails"]))
        keep["kept"] = True
        before_deep = "tune" in keep and ends_deep(keep)
        np.save(os.path.join(TAKES, l["id"] + ".npy"), keep["_y"])
        if keep["_lay"] is None:      # no take was even heard as the script's words: nothing to keep, and say so
            doc[l["id"]] = {"line": l, "kept": None, "takes": [{k: c.get(k) for k in ("say", "why", "speed", "context", "passed", "fails", "heard", "heard_small")} for c in cs]}
            print(f"{l['id']} FAIL: no take was heard as the script's words", flush=True)
            for c in cs:
                print("     ", c.get("heard"), "|", c.get("heard_small"), flush=True)
            continue
        sents, pieces, cuts, words = keep["_lay"]
        doc[l["id"]] = {"line": l, "kept": R4.public(keep), "words": words, "sentences": sents, "pieces": pieces, "cuts": cuts,
                        "takes": [{k: c.get(k) for k in ("say", "why", "speed", "context", "passed", "fails", "tune", "dur", "heard", "heard_small", "recogniser", "kept", "hold_wpm", "hold_penalty")}
                                  for c in cs]}
        t = keep.get("tune", {})
        print(f"{l['id']} {'ok  ' if keep['passed'] else 'FAIL'} {len(ok)}/{len(cs)} pass | kept {keep['speed']:.2f} {keep['context']:<24} move {t.get('movement_st')} "
              f"range {t.get('range_st')} deep {t.get('deep_falls')}/{t.get('units')} q {t.get('questions_rising')}/{t.get('questions')} score {t.get('score')} | {keep['why']}"
              + ("" if keep["passed"] else "  << " + "; ".join(keep["fails"])), flush=True)
    json.dump(doc, open(os.path.join(TAKES, key + ".json"), "w"), indent=1, ensure_ascii=False, default=float)
    save_caches()


def passages():
    out = {}
    for key, when, title, picture, ls in SD.BEATS:
        if ls:
            out[key] = [dict(l, seq=key) for l in ls]
    out["father"] = [dict(l, seq="father") for l in SD.FATHER]
    out["curb_b"] = [dict(SD.CURB_JOINED)]
    return out


def table():
    for f in sorted(os.listdir(TAKES)):
        if not f.endswith(".json"):
            continue
        for lid, t in json.load(open(os.path.join(TAKES, f))).items():
            print(lid, "|", t["line"]["text"])
            for c in t["takes"]:
                tu = c.get("tune") or {}
                print(f"  {'*' if c.get('kept') else ' '} {'ok ' if c['passed'] else 'no '} {c['speed']:.2f} {c['context']:<24} move {tu.get('movement_st')} range {tu.get('range_st')} "
                      f"deep {tu.get('deep_falls')}/{tu.get('units')} land {tu.get('landings')} q {tu.get('questions_rising')}/{tu.get('questions')} score {tu.get('score')} in place {tu.get('score_in_place')} hold {c.get('hold_wpm')} | "
                      f"{c['why']}" + ("" if c["passed"] else " << " + "; ".join(c["fails"])[:200]))


if __name__ == "__main__":
    if "--table" in sys.argv:
        table()
    else:
        P = passages()
        keys = [a for a in sys.argv[1:] if a in P]
        booth = R.Booth(cache=CACHE)
        two = R.ears()
        for k in keys:
            print("==", k, flush=True)
            record_passage(k, P[k], booth, two)
