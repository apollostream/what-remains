"""PROOF "voice_buyer": write out/proof/voice_buyer/script_buyer.md from script_data.py, after checking every figure in it
against truth/facts.mjs.     out/venv/bin/python src/proof/voice_buyer/build_script.py
"""
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, HERE)
import script_data as SD  # noqa: E402

OUT = os.path.join(ROOT, "out", "proof", "voice_buyer")
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90}
NUM = set(ONES) | set(TENS) | {"hundred", "thousand"}


def numbers_in(text):
    """Every number said in a text, as integers: runs of number words ('and' allowed inside a run after hundred)."""
    toks = re.findall(r"[a-z]+|[.;:?!]", text.lower().replace("-", " "))      # a stop ends a number ("in five; one with")
    out, i = [], 0
    while i < len(toks):
        if toks[i] in NUM and not (toks[i] in ("hundred", "thousand")):
            total, cur, j = 0, 0, i
            while j < len(toks) and (toks[j] in NUM or (toks[j] == "and" and j + 1 < len(toks) and toks[j + 1] in NUM and toks[j - 1] == "hundred")):
                w = toks[j]
                if w in ONES:
                    cur += ONES.index(w)
                elif w in TENS:
                    cur += TENS[w]
                elif w == "hundred":
                    cur *= 100
                elif w == "thousand":
                    total, cur = total + cur * 1000, 0
                j += 1
            out.append(total + cur)
            i = j
        else:
            i += 1
    return out


def facts():
    return json.loads(subprocess.run(["node", os.path.join(ROOT, "truth", "facts.mjs"), "--json"], capture_output=True, text=True, check=True).stdout)


def check_numbers():
    F = facts()
    sound = [r[0] for r in F["STAGE_PCT"]]                      # 55, 30, 46, 11
    left = [p["left"] for p in F["TEN_THOUSAND"]]               # 10000, 3725, 1670, 546
    walk = F["WALK_AWAY_PCT"][-1] if isinstance(F["WALK_AWAY_PCT"], list) else F["WALK_AWAY_PCT"]
    L = [c["L_PCT"] for c in F["CLUES"]]
    assert sound == [55, 30, 46, 11] and left == [10000, 3725, 1670, 546], (sound, left)
    assert F["BAR_PCT"] == 85 and round(walk) == 89 and L[2][0] == 8, (F["BAR_PCT"], walk, L[2][0])
    assert L[0][0] == 20 and min(L[0][1:]) > 50                 # "one time in five"; "more than half the time"
    assert L[1][0] > 50 and max(L[1][1:]) < 50                  # "don't usually keep the receipts"
    # the dial at twenty: the same arithmetic with CLUES[2].L_PCT[0] = 20 (not a fact of the film: the film's doubt)
    j = [p * a * b for p, a, b in zip(F["PRIOR_PCT"], L[0], L[1])]
    at20 = [j[0] * 20] + [x * l for x, l in zip(j[1:], L[2][1:])]
    walk20 = 100 * sum(at20[1:]) / sum(at20)
    assert walk20 < F["BAR_PCT"], walk20
    fact = set(sound) | set(left) | {F["BAR_PCT"], round(walk), L[2][0], 100}
    assert walk < 90 and sound[3] == 11 and round(walk) + sound[3] == 100       # the bar dragged to ninety: keep looking; "eighty-nine to eleven"
    story = {1: "one (one of those days, each one, which one)", 2: "two years of saving: a story detail",
             5: "one time in five (CLUES[0].L_PCT[0] = 20)",
             4: "four ways to end: the four cells of the table", 90: "the bar dragged to ninety: the film's doubt, not a fact (88.7 is under it)"}
    h1 = F["HUNDRED"][1]                                                        # the hundred curbs after the price
    assert (h1["left"], h1["struck"], h1["whole"][0]) == (37, 63, 11), h1
    fact |= {h1["left"], h1["struck"], h1["whole"][0]}
    assert L[1][0] == 70 and 25 <= min(L[1][1:]) and max(L[1][1:]) <= 40 and 45 <= min(L[2][1:]) and max(L[2][1:]) <= 60   # seventy; about a third; about half
    fact |= {L[1][0]}
    seen = {}
    for l in SD.lines_of():
        for n in numbers_in(l["text"]):
            seen.setdefault(n, []).append(l["id"])
            assert n in fact or n in story, f"{l['id']}: {n} is neither a fact of truth/facts.mjs nor a declared story detail"
    for n in sound + left + [85, 89, 8]:
        assert n in seen, f"{n} is never said"
    return seen, fact, story, walk20


def main():
    seen, fact, story, walk20 = check_numbers()
    W = SD.words
    per = [(key, when, title, picture, ls, sum(W(l["text"]) for l in ls)) for key, when, title, picture, ls in SD.BEATS]
    total = sum(p[5] for p in per)
    centre = sum(p[5] for p in per if p[0] in ("price", "folder", "no", "remains"))
    L = open(os.path.join(HERE, "script_head.md")).read().format(total=total, centre=centre).splitlines()
    L += ["", "| Time | Beat | Words |", "|---|---|---|"]
    for key, when, title, picture, ls, n in per:
        L.append(f"| {when} | {title} | {n if n else 'none'} |")
    L += ["", "---", ""]
    for key, when, title, picture, ls, n in per:
        L += [f"## {when}  {title}", "", f"*Picture: {picture}*", ""]
        if not ls:
            L += ["No voice.", ""]
        for l in ls:
            mark = {"first": " (recorded for the hearing: first minute)", "last": " (recorded for the hearing: last minute)", "stop": " (recorded for the hearing: the table and the bar)"}.get(l.get("rec"), "")
            if l.get("changed"):
                mark += " **CHANGED after the owner's hearing**"
            L += [f"**{l['id']}**{mark}", "", "> " + l["text"], "",
                  f"<small>{W(l['text'])} words; then {l['pause_after']:g} s before the next line at the least.</small>", ""]
    L += ["---", "", "## The figures, and where each is said", "",
          "| Figure | In truth/facts.mjs | Said in |", "|---|---|---|"]
    name = {55: "STAGE_PCT[0][0]", 30: "STAGE_PCT[1][0] (29.5: \"about thirty\")", 46: "STAGE_PCT[2][0]", 11: "STAGE_PCT[3][0]",
            10000: "WORLDS", 3725: "TEN_THOUSAND[1].left", 1670: "TEN_THOUSAND[2].left", 546: "TEN_THOUSAND[3].left",
            89: "WALK_AWAY_PCT after three clues (88.7)", 85: "BAR_PCT", 8: "CLUES[2].L_PCT[0]"}
    for n in (55, 30, 46, 11, 10000, 3725, 1670, 546, 89, 85, 8):
        L.append(f"| {n:,} | {name[n]} | {', '.join(sorted(set(seen[n])))} |")
    L += ["", "Not figures of the film, and declared as such in `build_script.py`: " +
          "; ".join(f"{n} ({why})" for n, why in sorted(story.items()) if n in seen) + ".",
          "At a bar of ninety the walk-away share (88.7) falls short, and no other action is near it; the script says only that the answer is to keep looking.",
          ""]
    L += open(os.path.join(HERE, "script_notes.md")).read().splitlines()
    open(os.path.join(OUT, "script_buyer.md"), "w").write("\n".join(L) + "\n")
    print(f"total {total} words; centre {centre}")
    for key, when, title, picture, ls, n in per:
        print(f"  {when:<14} {title:<40} {n}")


if __name__ == "__main__":
    main()
