#!/usr/bin/env python3
"""Writes script/narration.changes.md: every narration line whose wording changed in the conversational rewrite,
old and new, with the reason. Old wording: script/tools/before/narration.before-conversational.json (the locked
draft as it stood before the rewrite). New wording: script/narration.json. Run after build_script.py."""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
old = {l["id"]: l for l in json.load(open(os.path.join(HERE, "before", "narration.before-conversational.json")))["lines"]}
new = json.load(open(os.path.join(OUT, "narration.json")))["lines"]
words = lambda s: len(re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*", s))

WHY = {
 "N0101": "Contraction.",
 "N0201": "Contraction.",
 "N0202": "Three clipped sentences joined into one breath with a connective; contractions (the owner's own example).",
 "N0203": "Joined with and ... so, the way the thought runs; contractions.",
 "N0204": "First two fragments joined; even marks the folder as one more good sign, which is how the first telling takes it.",
 "N0205": "ask to was heard as asked to by both recognisers: ask if you can. Contraction. The last two flat sentences joined with but ... and; "
          "they say it kindly because it's said kindly was heard as it said kindly.",
 "N0207": "drive it home was heard as drive at home: drive home (the next piece supplies it). And before the last piece, as a list is spoken. "
          "Pieces and cue times unchanged.",
 "N0301": "Contractions; but marks the turn.",
 "N0401": "Contraction; the three fragments become one list after a colon.",
 "N0402": "First two sentences joined with and; of them; contractions.",
 "N0403": "must be became need to be; say makes the bar an ordinary choice rather than a decree; in a hundred was heard as and a hundred: out of a hundred.",
 "N0404": "Contractions; just. PRINTED CARD: the rule's first sentence is now Don't ask what it means. The second is unchanged.",
 "N0502": "The first statement became the question the rule tells you to ask; but and it's make the answer a sentence.",
 "N0503": "Four flat sentences became two, joined with so and and; remain became are left.",
 "N0504": "First two sentences joined with but; only.",
 "N0601": "Contraction.",
 "N0602": "Ten thousand joined to the sentence it completes (in all); then.",
 "N0603": "Contraction.",
 "N0702": "You wanted this, notice that you wanted it was a turn of phrase; said plainly: you wanted this to be true. The question follows a colon.",
 "N0703": "And; last two sentences joined; only.",
 "N0704": "Joined with so: the second sentence follows from the first. Ever.",
 "N0705": "Belief is not a count, it is a share was an aphorism; said plainly. isn't a count was heard as is an account by both recognisers, "
          "so the negative is carried by doesn't.",
 "N0706": "in a hundred was heard as and a hundred: out of a hundred.",
 "N0707": "Contractions; first two sentences joined with and.",
 "N0802": "Word for word the first two sentences of N0205, as before.",
 "N0803": "Be fair leads into the concession after a colon; out of a hundred; the two counts joined with but, and it's.",
 "N0804": "Joined with and (the seller's still friendly was returned as the seller is still friendly, so it is written that way).",
 "N0805": "But, against the line before it.",
 "N0806": "Joined with and.",
 "N0901": "Contractions; but; only became just; last two sentences joined.",
 "N0902": "Joined with because: the second sentence is the reason for the first.",
 "N0903": "Contractions; stands at became is at, right where; last two sentences joined with and.",
 "N0904": "The first piece ends in the question it reports. Covered damage was heard as Cover damage: Hidden damage (on screen the kind is named "
          "Accident damage, covered up). The three Walk away pieces and all cue times unchanged.",
 "N0905": "Three problems. One act. was a slogan; said plainly. That's; out of a hundred.",
 "N0906": "Contractions; but.",
 "N1004": "First two sentences joined with and. Both are true. stays on its own, after a held pause.",
 "N1005": "Will not became 'll never: the same fact as a person says it.",
 "N1102": "But and so mark the correction and its consequence; contractions.",
 "N1104": "Contraction. wanted at the end of the line was heard as want it: hoped for.",
 "N1201": "Contraction in the first piece. Pieces and cue times unchanged.",
}

rows, tot_old, tot_new = [], 0, 0
for l in new:
    o = old[l["id"]]
    tot_old += words(o["text"]); tot_new += words(l["text"])
    if o["text"] != l["text"]:
        assert l["id"] in WHY, l["id"]
        rows.append((l["id"], o["text"], l["text"], words(l["text"]) - words(o["text"]), WHY[l["id"]]))
    else:
        assert l["id"] not in WHY, l["id"]
    assert o["earliest_start"] == l["earliest_start"] and o["pause_after"] == l["pause_after"] and o["seq"] == l["seq"], l["id"]
    assert ("cues" in o) == ("cues" in l), l["id"]
    if "cues" in o:
        assert [c["at"] for c in o["cues"]] == [c["at"] for c in l["cues"]], l["id"]
by = {l["id"]: l["text"] for l in new}
assert by["N0205"].startswith(by["N0802"])
assert "Ask at how many curbs it would happen." in by["N0404"]
assert by["N1101"] == old["N1101"]["text"]
assert by["N0904"].count("Walk away.") == 3

M = ["# Narration: the conversational rewrite", "",
     "Why: the film's owner listened to the recast and found every voice \"a tad over-dramatized for the content\", like someone",
     "\"slowly reciting the script to a stage play rather than talking naturally to a person at a cocktail party\". The narration is",
     "now written the way a person talks: contractions where they fall, clipped fragments joined with ordinary connectives, a few real",
     "questions, plain words where a phrase sounded like an aphorism. Wording a recogniser misheard was replaced by wording it returns.",
     "", f"Words: {tot_old} before, {tot_new} now. Lines changed: {len(rows)} of {len(new)}. Largest growth of a line: "
     f"{max(r[3] for r in rows):+d} words.", "",
     "Not changed: every number and what it is said of (appendix A5 of the shooting script is regenerated and the build asserts that",
     "each checked phrase is spoken as written); line ids; which lines are cued and the cue times; sequence; earliest_start; pause_after;",
     "the three *Walk away.* pieces; the quotation in N1101; *Ask at how many curbs it would happen.*; N0802 is still the first two",
     "sentences of N0205. The source is `script/tools/build_script.py`; this file is written by `script/tools/narration_changes.py`.", "",
     "## For the title designer", "",
     "- **The rule card (N0404).** The first sentence of the rule is now spoken as **Don't ask what it means.** (was *Do not ask what it means.*).",
     "  The second, *Ask at how many curbs it would happen.*, is unchanged. The card is printed as spoken, so it needs the same change.",
     "- Any type that quotes a narration line should be checked against the table below. Not quoted on screen as far as the script says, but spoken",
     "  differently now: *out of a hundred* (was *in a hundred*), *Hidden damage* (was *Covered damage*; the on-screen name of the kind,",
     "  *Accident damage, covered up*, is not affected).", "",
     "## For picture, music and edit", "",
     "- Sentences were joined, so **sentence numbers inside a line changed** (ids such as `N0205_4` no longer exist) and words fall earlier:",
     "  the voice is quicker and sets its own short gaps. `src/voice/timing2.changes.md` maps every old sentence id to where its words now begin.",
     "- A line is now one call, with no built silences between its sentences. Two lines keep a held pause (`breaks` in `narration.json`):",
     "  N0302 after the question, and N1004 before *Both are true.*", "",
     "## Every changed line", "", "| line | was | now | words | why |", "|---|---|---|---|---|"]
for r in rows:
    M.append(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]:+d} | {r[4]} |")
M += ["", "## Unchanged lines", "", ", ".join(l["id"] for l in new if old[l["id"]]["text"] == l["text"]) + "."]
open(os.path.join(OUT, "narration.changes.md"), "w").write("\n".join(M) + "\n")
print(f"{len(rows)} changed lines, {tot_old} -> {tot_new} words, max growth {max(r[3] for r in rows):+d}")
