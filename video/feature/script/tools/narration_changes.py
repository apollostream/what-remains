#!/usr/bin/env python3
"""Writes script/narration.changes.md in two parts. Part two (first in the file): the lines changed after the draft 2
jury (DIRECTOR.md ruling 33), against script/tools/before/narration.before-jury2.json. Part one: every narration line
whose wording changed in the conversational rewrite, old and new, with the reason. Old wording: script/tools/before/narration.before-conversational.json (the locked
draft as it stood before the rewrite). New wording: script/narration.json. Run after build_script.py."""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
old = {l["id"]: l for l in json.load(open(os.path.join(HERE, "before", "narration.before-conversational.json")))["lines"]}
# The conversational rewrite is compared with the script as it stood at draft 2 (before the jury's changes), so that
# part of the file does not move when later changes are made. The changes after the draft 2 jury are a second part.
new = json.load(open(os.path.join(HERE, "before", "narration.before-jury2.json")))["lines"]
now = json.load(open(os.path.join(OUT, "narration.json")))["lines"]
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

# ---------------------------------------------------------------- after the draft 2 jury (ruling 33)
WHY2 = {
 "N0301": "Jury, newcomer: 'I never believed the film was over. The narrator comes back nine seconds after the title, in the same friendly "
          "voice, and explains.' The explaining sentence (That's how the day felt.) is cut, and the line is asked for 2.5 s later, so the end "
          "card is held longer in silence and the voice says less when it comes. there's only one car stays: the counter waits for it "
          "(ruling 33f). N0302 (Would you have bought it? Keep your answer.) is untouched.",
 "N0402": "Ruling 33a; jury, newcomer, note 3: the three kinds of wrong are named as their groups light (orange, green, amber, in that order). "
          "a fault the seller knows about is the kind's full name once; from N0903 on it is A known fault. hidden damage and something else "
          "are word for word what N0904 says and what the captions print.",
 "N0403": "Ruling 33d; jury, newcomer, note 4: the bar is pointed at once, as a thing in the picture. The stones are down by the time it is said.",
 "N0503": "Ruling 33b; jury, newcomer, note 2: Thirty out of a hundred (N0706) had never been said. Eleven of thirty-seven is 29.7 in a hundred "
          "(exactly 29.5). out of a hundred, not in a hundred, which the recogniser hears as and a hundred. The figure 30 belongs on screen here.",
 "N0601": "Jury, newcomer, note 11: 'One lamp isn't quite out is never explained. One clause would do.' Fifteen cars with hidden damage, "
          "fifty-five in a hundred of them priced low: 8.25. The clause also gives So step back (N0602) its reason.",
}
old2 = {l["id"]: l for l in new}
rows2, t_old, t_new = [], 0, 0
for l in now:
    o = old2[l["id"]]
    t_old += words(o["text"]); t_new += words(l["text"])
    if o["text"] != l["text"]:
        assert l["id"] in WHY2, l["id"]
        rows2.append((l["id"], o["text"], l["text"], words(l["text"]) - words(o["text"]), WHY2[l["id"]]))
    else:
        assert l["id"] not in WHY2, l["id"]
    assert o["seq"] == l["seq"] and ("cues" in o) == ("cues" in l) and o["pause_after"] == l["pause_after"], l["id"]
moved = [(l["id"], old2[l["id"]]["earliest_start"], l["earliest_start"]) for l in now if old2[l["id"]]["earliest_start"] != l["earliest_start"]]
all_now = " ".join(l["text"] for l in now).lower()
assert "world" not in all_now and "kerb" not in all_now
byn = {l["id"]: l["text"] for l in now}
assert byn["N0302"] == "Would you have bought it? Keep your answer."
assert byn["N0205"].startswith(byn["N0802"]) and byn["N0904"].count("Walk away.") == 3
for kind in ("hidden damage", "something else"):
    assert kind in byn["N0402"].lower() and kind in byn["N0904"].lower()
assert t_new - t_old <= 26, t_new - t_old
use = lambda w: sum(len(re.findall(r"\b" + w + r"s?\b", l["text"].lower())) for l in now)
recorded = {}
try:
    recorded = {r["id"]: r for r in json.load(open(os.path.join(OUT, "..", "out", "vo3", "lines.json")))["lines"]}
    prev = {r["id"]: r for r in json.load(open(os.path.join(OUT, "..", "out", "vo3", "prev", "lines.before-jury2.json")))["lines"]}
except OSError:
    prev = {}
P = ["# Narration: changes after the draft 2 jury (DIRECTOR.md ruling 33)", "",
     "The newcomer on the jury (`out/dailies/draft2/jury_newcomer.md`) followed the argument and lost the thread at five places that a few",
     "words mend. These are the fewest words that mend them, in the same conversational voice.", "",
     f"Words: {t_old} before, {t_new} now ({t_new - t_old:+d}). Lines changed: {len(rows2)} of {len(now)}: {', '.join(r[0] for r in rows2)}. "
     "No other line's wording changed.", "",
     "| line | was | now | words | clip was, s | clip now, s | why |", "|---|---|---|---|---|---|---|"]
for r in rows2:
    a = f"{prev[r[0]]['duration']:.2f}" if r[0] in prev else "-"
    b = f"{recorded[r[0]]['duration']:.2f}" if r[0] in recorded and recorded[r[0]]["text"] == r[2] else "not recorded"
    P.append(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]:+d} | {a} | {b} | {r[4]} |")
P += ["", "## Where the script asks for the lines now", "",
      "`earliest_start` in `narration.json` is the script's request; the editor's placement (`src/edit/placement.json`) decides.", "",
      "| line | was | now | why |", "|---|---|---|---|"]
WHY_T = {"N0301": "the end card is believed a moment longer: the voice comes 7 s after the halt, not 4.5",
         "N0402": "one second earlier, to make room for the three kinds", "N0403": "N0402 is longer",
         "N0404": "N0403 is longer; the rule still ends inside S04", "N0504": "N0503 is longer",
         "N0602": "N0601 is longer; the wordless levelling after N0602 keeps ten seconds"}
for i, a, b in moved:
    P.append(f"| {i} | {a:g} | {b:g} | {WHY_T[i]} |")
P += ["", "## The film's words for what is counted", "",
      f"Checked by this tool on every build: *world* is never spoken and *kerb* is never written. *curb* is said {use('curb')} times "
      f"(the place you stand, one of a hundred), *lamp* {use('lamp')} times (what is lit at a curb; the hundred), *light* {use('light')} times "
      "(what a lamp becomes when you step back; the ten thousand). A curb has a lamp; a lamp is a hundred lights. No line uses one for another: "
      "S04 and S05 count curbs, S06 turns lamps into lights, and from S07 on only lights are lost. A counter on screen should therefore read "
      "curbs to the end of S05 and lights from S06 (ruling 33f).", "",
      "## For the editor, the title designer and picture", "",
      "- **N0402.** The three kinds are one list in one call. The words to light the groups on are in `out/vo3/lines.json` (`words`): "
      "*a fault* (orange), *hidden* (green), *or something else* (amber). The captions, if they return here, read as in S09: "
      "A known fault / Hidden damage / Something else.",
      "- **N0403.** *That's the line of stones.* wants the stones complete and in frame before it is said, and nothing else new on screen with it.",
      "- **N0503.** *That's about thirty out of a hundred.* is the cue for the figure 30 (ruling 33b), in the place and size the 30 to 46 "
      "and 46 to 11 figures will use.",
      "- **N0301.** The counter stays off the end card until *there's only one car* has been said (ruling 33f).",
      "- **S04 is now close to full.** The four lines of S04 take 35.8 s of the 39 s between the end of the lift and the end of the sequence. "
      "If the rule needs more air than that leaves, the cheapest cut is the tail of N0401 (*the same paint, the same miles, the same friendly "
      "seller*, 4.0 s shorter); a clip of N0401 without it is in `out/vo3/alt/` and is not the line of record.",
      "- Sentence ids: N0301 has one sentence now (`N0301_2` is gone); N0403 and N0503 gain a third (`N0403_3`, `N0503_3`); "
      "N0601 stays one sentence; in N0402 the sentence count is unchanged (the list follows a colon).", "", "---", ""]
open(os.path.join(OUT, "narration.changes.md"), "w").write("\n".join(P + M) + "\n")
print(f"after the jury: {len(rows2)} changed lines, {t_old} -> {t_new} words")
print(f"{len(rows)} changed lines, {tot_old} -> {tot_new} words, max growth {max(r[3] for r in rows):+d}")
