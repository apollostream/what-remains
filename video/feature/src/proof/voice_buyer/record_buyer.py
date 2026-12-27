"""PROOF "voice_buyer": record the hearing's new passages with the vo4 method. Writes only under out/tmp/voice_buyer/.

Run from video/feature/:
    out/venv/bin/python src/proof/voice_buyer/record_buyer.py prologue curb      record those passages (keys of script_data.BEATS)
    out/venv/bin/python src/proof/voice_buyer/record_buyer.py --table            every take of every line and which was kept

The method is record4.py's, imported and not copied, so it is the same code that made the recording of record:
the same cast (am_michael 0.55, am_liam 0.30, af_heart 0.15), style-row policy, engineer, checker (two recognisers
must return exactly the script's words), take variants (punctuations, speed 0.02 either side) and score.
Nothing in src/voice/ or out/vo3, out/vo4 is written: the module-level output and cache paths are pointed here
before anything runs.

What differs from record4.py, and why:
  * LONGEST CALLS. record4 tried a line with one or two neighbours. Here every run of neighbouring lines of a
    passage that fits the model's 480 phoneme tokens is said in one call (the whole passage first), and each line is
    cut from it at the pause the voice left. The take kept for a line is still the best-scoring one that passes.
  * WORD TIMES of 10,000: see heard_words below.
  * NUMBERS. The checker's number normaliser knew numbers to a hundred and round thousands. This script says 3,725,
    1,670 and 546, which a recogniser writes as digits; num_words is extended (in memory) so that 546 compares as
    "five hundred and forty six". Without it every such take would fail the exact-words check for a spelling reason.
"""
import json
import os
import re
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "src", "voice"))
sys.path.insert(0, HERE)
import record4 as R4  # noqa: E402
import script_data as SD  # noqa: E402

R, R3 = R4.R, R4.R3
OUT = os.path.join(ROOT, "out", "tmp", "voice_buyer")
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

# ---- word times: a recogniser writes "ten thousand" as 10,000 and gives its word times as two tokens, "10," and "000",
# which the per-word normaliser reads as "ten zero". The two tokens are joined into one word here (in memory), so a
# take that was heard exactly as the script is not failed for a spelling reason.
_heard_words = R3.heard_words


def heard_words(asr, y):
    out = []
    for w, a, b in _heard_words(asr, y):
        if out and re.fullmatch(r"\s*\d[\d,]*", out[-1][0]) and re.fullmatch(r"\s*,?\d{3}\W*|\s*,", w):
            out[-1] = (out[-1][0].strip() + w.strip(), out[-1][1], b)
        else:
            out.append((w, a, b))
    return out


R3.heard_words = heard_words

# ---- direction: hand punctuations of the same words, and pace, per line (record4.HAND and PACE, for these lines)
R4.HAND.update({
    "Y0001": [("Sherlock Holmes had a rule: rule out the impossible — and whatever is left, must be the truth. I've always loved that. "
               "But most days… nothing gets ruled out completely. A clue just makes some stories a little less likely, and others, a little more. "
               "This is about one of those days: the afternoon I went to buy a used car.", "the rule savoured; most days held; the two halves balanced"),
              ("Sherlock Holmes had a rule. Rule out the impossible, and whatever is left must be the truth; I've always loved that. "
               "But most days, nothing gets ruled out completely: a clue just makes some stories a little less likely — and others a little more. "
               "This is about one of those days — the afternoon I went to buy a used car.", "loved that carried on the same breath; the afternoon set off")],
    "Y0101": [("I was the one at the curb — and I wanted that car. I'd saved two years for it, on the bus to work; and there was nothing left over for a repair. "
               "Since then… I've been back to that curb about ten thousand times.", "wanting set off; since then held"),
              ("I was the one at the curb, and I wanted that car. I'd saved two years for it — on the bus to work — and there was nothing left over for a repair. "
               "Since then, I've been back to that curb — about ten thousand times.", "the bus as an aside; the count set off")],
    "Y0201": [("And it went beautifully. The car was clean; the seller couldn't have been nicer; the price was well under anything else I'd seen — and I thought: finally, a bit of luck.",
               "the list on semicolons, so the short sentences are not each closed with weight"),
              ("And it went beautifully: the car was clean, the seller couldn't have been nicer, the price was well under anything else I'd seen… and I thought, finally! A bit of luck.",
               "one breath, and finally lifted")],
    "Y0202": [("There was a folder — with every receipt — so somebody had loved that car. I asked the seller if he'd let me have my mechanic take a look. "
               "He said he'd rather not… and said it so pleasantly, that I let it go.", "the refusal waited for"),
              ("There was a folder, with every receipt; so somebody had loved that car. I asked the seller if he'd let me have my mechanic take a look; "
               "he said he'd rather not — and said it so pleasantly that I let it go.", "question and refusal in one breath")],
    "Y0203": [("So — I bought it anyway; took the keys, and drove it home. And for years, it stood outside my door — and never once let me down.", "anyway owned up to; never once set off"),
              ("So I bought it anyway, took the keys, and drove it home; and for years it stood outside my door… and never once let me down.", "one breath; the last waited for")],
    "Y0301": [("That's how I'd already told it to myself — before I got off the bus.", "the admission, then when")],
    "Y0302": [("But that afternoon could end four ways. I buy it, and it's good — that's my story. I buy it, and it's bad — two years of saving, gone. "
               "Or, I walk away; and that costs the same whichever car it was: the bus home, months more of buses, and every weekend at somebody else's curb. I just never know… which one I left.",
               "each ending turned on a dash; the walk slowed; which one waited for"),
              ("But that afternoon could end four ways. I buy it, and it's good: that's my story. I buy it, and it's bad: two years of saving… gone. "
               "Or I walk away — and that costs the same, whichever car it was — the bus home; months more of buses; and every weekend at somebody else's curb. I just never know which one I left.",
               "gone waited for; the three costs counted off on semicolons")],
    "Y0303": [("A bad car would hurt me far more than all of that. So — I set a bar: to buy, I'd want it good in eighty-five of every hundred afternoons like that one. "
               "My story comes true in fifty-five. And walking isn't free either; so I'd want to be just as sure before I left.",
               "so set off; the reason carried on"),
              ("A bad car would hurt me far more than all of that; so I set a bar. To buy, I'd want it good in eighty-five of every hundred afternoons like that one. "
               "My story… comes true in fifty-five. And walking isn't free, either — so I'd want to be just as sure before I left.",
               "the weighing and the bar in one breath; fifty-five waited for")],
    "Y1001": [("So I took the bus home — with two years of saving still in my coat.", "the coat set off"),
              ("So, I took the bus home… with two years of saving, still in my coat.", "rueful, in three pieces")],
    "Y1002": [("The walking I paid for — in full. Which car I'd left at that curb… I never found out. Eighty-nine to eleven says a bad one.",
               "in full set off; the unknown waited for"),
              ("The walking, I paid for, in full. Which car I'd left at that curb, I never found out; eighty-nine to eleven says a bad one.",
               "the odds as an afterthought")],
    "Y0901": [("Five hundred and forty-six, left. In eleven of every hundred… a good car.", "the good car waited for")],
    "Y0902": [("Which afternoon was mine? Wrong question. Ask what I'd do. A known fault? … Walk away. … Hidden damage? … Walk away. … Something else? … Walk away.",
               "a beat between every name and its answer (the punctuation kept for N0904)"),
              ("Which afternoon was mine? Wrong question — ask what I'd do. A known fault? — Walk away. — Hidden damage? — Walk away. — Something else? — Walk away.", "dashes: three pairs"),
              ("Which afternoon was mine? Wrong question; ask what I'd do. A known fault…? Walk away. Hidden damage…? Walk away. Something else…? Walk away.", "each name held open, then answered")],
    "Y0903": [("My gut knew that — the moment he said no. What it couldn't tell me — is by how much. Eighty-nine in a hundred; against a bar of eighty-five.",
               "by how much set off; the two figures as one sentence"),
              ("My gut knew that, the moment he said no; what it couldn't tell me is by how much. Eighty-nine in a hundred… against a bar of eighty-five.",
               "the concession and its limit in one breath; the bar waited for")],
    "Y0304": [("Picture a hundred afternoons, just like mine. Same car; same paint; same friendly seller. In fifty-five of them, it's a good car at a fair price. "
               "In the rest, something's wrong — a fault he knows about, hidden damage, or something else. And I'm standing at one of those curbs… with no way of knowing which.",
               "the sames ticked off; the last waited for")],
    "Y0402": [("Sixty-three curbs just went dark. Those are the afternoons where that price doesn't happen — so mine isn't one of them. "
               "Thirty-seven are left; and only eleven of them have a good car. About thirty in a hundred… So much for luck.", "the reasoning carried; the joke dry")],
    "Y0403": [("A hundred is too few to keep counting with. So — make every lamp a hundred lights: ten thousand afternoons; and three thousand, seven hundred and twenty-five of them, still lit.",
               "so set off; still lit landed")],
    "Y0501": [("Then the folder — and here, I was right. A good car comes with a full folder seventy times in a hundred; one with something wrong, about a third of the time. "
               "So… more lights go out. One thousand, six hundred and seventy left — and the good car climbs back to forty-six.", "pleased; so held; the climb set off")],
    "Y0801": [("And then… the no. A seller with a good car minds a mechanic eight times in a hundred. One with something to hide — about half the time.", "the no waited for; the contrast set off")],
    "Y1203": [("And that no did most of the work: a seller with a good car minds a mechanic eight times in a hundred. Who says eight? … I guessed.", "the admission waited for")],
    "Y1205": [("It was never only about cars. Go on — ask it something.", "the invitation set off")],
    "Y1301": [("Holmes got the truth. I got something smaller — and it was enough to act on.", "the turn on a dash")],
    "Y1302": [("The count told me what to do… It never did stop me wanting that car.", "one thought, the second half waited for"),
              ("The count told me what to do; it never did stop me wanting that car.", "one sentence"),
              ("The count told me what to do. It never did stop me — wanting that car.", "wanting set off")],
})
R4.PACE.update({"Y0001": (-0.02, "warm, curious, unhurried"), "Y0101": (-0.01, "close, remembering, a little rueful"), "Y0201": (0.02, "pleased with the afternoon"), "Y0202": (0.01, "still pleased"),
                "Y0901": (-0.02, "in the dark, quietly"), "Y0902": (0.01, "brisk: the wrong question waved off"), "Y0903": (-0.01, "the concession, plainly"),
                "Y1302": (-0.02, "the last line"), "Y0302": (0.01, "counting them off"), "Y1001": (-0.01, "rueful"), "Y1002": (-0.02, "not knowing")})


def runs(lines):
    """Every run of two or more neighbouring lines, longest first."""
    n = len(lines)
    return [lines[i:i + k] for k in range(n, 1, -1) for i in range(0, n - k + 1)]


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
                c["tune"]["score_in_place"] = round(c["tune"]["score"] - (R4.AGAIN if before_deep and ends_deep(c) else 0)
                                                    - (R4.ONE_EAR if c.get("recogniser") != "base.en" else 0), 2)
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
                        "takes": [{k: c.get(k) for k in ("say", "why", "speed", "context", "passed", "fails", "tune", "dur", "heard", "heard_small", "recogniser", "kept")}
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
                      f"deep {tu.get('deep_falls')}/{tu.get('units')} land {tu.get('landings')} q {tu.get('questions_rising')}/{tu.get('questions')} score {tu.get('score')} | "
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
