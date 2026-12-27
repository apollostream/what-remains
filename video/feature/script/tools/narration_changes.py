#!/usr/bin/env python3
"""Writes script/narration.changes.md: the storyteller rewrite (DIRECTOR.md rulings 42, 43 and 45), old against new,
every line. Old wording: tools/before/narration.before-storyteller.json (the narration of draft 2 and the first round 3
lock, as recorded in out/vo3). New wording: script/narration.json. Run after build_script.py.
The record of the two earlier rewrites is tools/before/narration.changes.before-storyteller.md."""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
old = {l["id"]: l for l in json.load(open(os.path.join(HERE, "before", "narration.before-storyteller.json")))["lines"]}
doc_now = json.load(open(os.path.join(OUT, "narration.json")))
now = doc_now["lines"]
words = lambda s: len(re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*", s))

# id now -> id before (only where it differs)
WAS = {"N1206": "N1201"}

# what each line is for (its job, which the rewrite keeps), and what was done to it and why
WHY = {
 "N0001": ("Greets the sentence on screen and turns it over.", "NEW (ruling 42). The sentence is read by the eye; the voice answers it, with a question, and then the catch. The one spoken proper name in the film."),
 "N0002": ("Says what the film is about and hands over to the car.", "NEW (ruling 42). One unrolling thought: a list of three, a real question, the answer, and of all places as the smile. Its last words are picked up by N0101."),
 "N0101": ("The car, found.", "Here it is answers the prologue's with a used car; the old line was a bare statement to no one."),
 "N0102": ("Makes the viewer look.", "Go on makes it a nudge from a friend. Not Remember this (the ear doctor's note stands: it would announce a trick). After draft 3 (owner's note D3-1) the words are unchanged and the weight is on Go alone: GO on, a short break, look at it running on lightly, the way N1207 goes. (A first try as two sentences with Look leaned on as well was heard and not approved; a run-together G'wan is kept as an alternative take in out/vo5.)"),
 "N0201": ("Starts the hand-over to the drawing; the mistake, admitted.", "The narrator is on your side and teasing. In draft 3 the aside if you're honest was heard as you decided that you are honest; the owner's wording (note D3-2) puts Honestly first, so it can only be the narrator's. The hand-over still starts as the line begins."),
 "N0300": ("Breaks the silence after The End.", "NEW after draft 3 (owner's notes D3-3). The silence after The End ran about six seconds and felt too long; the span is kept, and four seconds into it, over a string pluck, the narrator cuts in lightly. Hold on, and not But wait, because the next line has its own but."),
 "N0202": ("Three good signs, one a shot.", "A question (Well, why wouldn't you?) leads in, so the list is an answer and not three captions. couldn't be nicer is how a person says friendly. The cue words clean and the (miles) are now in sentence 2."),
 "N0203": ("The price, and the word luck that S05 takes back.", "Asked and answered: And the price? The luck is now felt (You can't believe your luck), which N0504 answers with the luck you felt."),
 "N0204": ("The folder as proof of care.", "One long sentence that climbs through the list and settles; which tells you shows the inference being made, which is the point of the first telling."),
 "N0205": ("The request, the refusal, and the waving away.", "First two sentences unchanged: they come back word for word in N0802. The last is loosened (such a small thing)."),
 "N0206": ("The keys.", "of course: the decision was already made."),
 "N0207": ("The drive home, the door, the rain, the years.", "Four separate statements, one to a shot, were the clearest case of captions read aloud. Now one sentence carried across the four pictures, each piece left in the air on its comma. Same four pieces, same pictures."),
 "N0208": ("The verdict of the first telling.", "and a good decision names what the film is about (the prologue promised a decision) just before The End."),
 "N0301": ("The diagnosis, after the silence.", "nice story ties back to the prologue; still one short sentence, and still ends on only one car for the counter (the newcomer: say less here)."),
 "N0302": ("The question to the viewer; the answer kept.", "So, honestly: leans in. Keep your answer. is unchanged and still stands alone after the held beat."),
 "N0303": ("Back to the curb.", "we, for the first time: let's go back. take that afternoon again says what the second half is, and N0401 finishes the sentence."),
 "N0401": ("One of a hundred.", "Only this time picks up N0303, so the lift is one thought across the cut. couldn't for can't."),
 "N0402": ("The four kinds; you are at one curb.", "really are is fair to the car first. The three kinds are named as they light, as in round 3. The last sentence is the storyteller's and, and ends on which. Cue words hidden and or are now in sentence 2; your curb is sentence 3."),
 "N0403": ("The bar, set before the evidence, and pointed at.", "The reason for setting it first is given as a joke (before the car can talk you into anything). The stones are pointed at with a question and its answer, which also says what the line of stones is (the newcomer took it for a scratch). After draft 3 (owner's note D3-5) the picture shows the bar for both decisions, buying and walking away, so the words are See the two lines of stones? Eighty-five, either way.: one line of stones alone foreshadowed walking away."),
 "N0404": ("The rule.", "From here on leads in. The two sentences of the rule are unchanged and printed as spoken."),
 "N0501": ("Chapter: the price.", "Start with, an invitation, for First."),
 "N0502": ("The rule's question asked of the price.", "Two questions, two answers, the second question higher: the melodic shape the owner asked for. One time in five for One in five (rhythm; same fact)."),
 "N0503": ("What the strike did; the thirty.", "Says why the dark lamps do not matter (this price doesn't happen there), which the old line asserted. That leaves thirty-seven has its own sentence so that the cue word thirty is found once. comes to about thirty: the sum done aloud."),
 "N0504": ("Luck, answered.", "As for the luck you felt answers N0203. and something wrong with them is the dry aside; nothing is said about why they have the price (the facts doctor's note stands)."),
 "N0601": ("The quarter lamp.", "The newcomer never understood the half-lit lamp: now it is a question, and the answer is the one arithmetic joke (you can't have a quarter of a car)."),
 "N0602": ("Ten thousand; the lights become water.", "So follows from the joke (to be exact, step back). like water gives the levelling its picture in two words. Cue words ten, let, run kept in their sentences."),
 "N0603": ("More known, less sure.", "Funny thing: makes it something noticed, not declared. After draft 3 (owner's note D3-6) it says what you are less sure of: about the true outcome."),
 "N0701": ("Chapter: the folder.", "On to, for Now the."),
 "N0702": ("The wish, owned up to; the question asked anyway.", "wanting is exactly when we stop counting: the why, and we, so the narrator is in it too. The question is unchanged and still follows ask anyway and its breath (the cut is in that pause)."),
 "N0703": ("The first telling was right about the folder.", "And you know what? Your first story got this right: generous, and story for the crew's word telling. The two counts are unchanged; they are now sentence 3."),
 "N0704": ("A clue only removes.", "Did you see that? makes the gate something we both just watched. Past tense (lost), because it has happened."),
 "N0705": ("Count against share: the idea of the film.", "The newcomer and the programmer: the central idea went by in one sentence. far more is leaned on, and the share is then said in plain words (by how much of what's left is sound). The cue word count is where it was."),
 "N0706": ("Thirty to forty-six.", "So the folder did help: the figure is given its meaning. out of a hundred is dropped here; the readout carries it."),
 "N0707": ("The uncomfortable middle.", "But answers did help. The last sentence is unchanged: the cut to Shot K is on and you stand there."),
 "N0801": ("Chapter: the small thing.", "And then, and Remember?: a storyteller reaching back for something the listener waved away."),
 "N0802": ("The echo.", "Unchanged, word for word the first two sentences of N0205."),
 "N0803": ("Fairness to the seller; the two counts.", "Now, be fair, and a shrug (people are busy) before the numbers. Eight out of a hundred do is unchanged. The turn on But when there's something wrong."),
 "N0804": ("After the door: nothing visible has changed.", "Unchanged. The jury's best line; it is the stillest moment in the film and any softening would cost it."),
 "N0805": ("Forty-six to eleven.", "And yet turns it; all the way falls with the readout. eleven is still the last word."),
 "N0806": ("The smallest moment moved you most.", "Think about that, and the aside one polite little no, which comes back over the page (N1204)."),
 "N0901": ("The dark is not a warning.", "Well, here we are: company in the dark. the afternoons that didn't happen for what didn't happen: it says what a dark light is, in the film's own word for S10."),
 "N0902": ("Before the exposure opens.", "Give your eyes a moment for the instruction Let your eyes adjust. however faint is a quiet echo of however improbable."),
 "N0903": ("You still cannot name the fault.", "Sets up the expectation and takes it away (You'd think by now ... You can't.), which is how the thought actually goes. the likeliest is added: it says why forty-six matters. The ONE HALF rule is now on sentence 3."),
 "N0904": ("The other question; three times Walk away.", "So ask a different question. The three names are asked, rising, so the three identical Walk aways answer something. Same seven pieces."),
 "N0905": ("One act; eighty-nine.", "different and only make the first sentence a small surprise, not a slogan. past your line of stones pays off N0403 in words (the newcomer: the 89 is tiny)."),
 "N0906": ("You know what to do.", "No, you still don't answers the question N0903 raised; do carries the turn."),
 "N1001": ("The keys, given back.", "you thank them: the seller is never accused, and the listener is told what kind of person walks away."),
 "N1002": ("The kept answer; the cost.", "A question that reaches back to N0302. the other side of it is true whichever answer was kept (the cinema doctor's note stands)."),
 "N1003": ("A hundred afternoons; eleven good.", "Picture, an invitation, for Here are. it stays good."),
 "N1004": ("Right to walk, and the cost. Both are true.", "Here's the hard part leads in, quietly. The sentence and Both are true. are unchanged; the held beat is now after sentence 2. After draft 3 (owner's note D3-7) the words are the same and the and is leaned on, after a small beat: it joins two things that are both true."),
 "N1005": ("You never find out.", "And: an afterthought that is the point."),
 "N1101": ("The Holmes sentence, returning.", "The attribution is gone (the prologue gave it): Which brings us back to where we began closes the circle. The quotation is exact, in the same four pieces."),
 "N1102": ("The correction, and the title's meaning.", "Only, we never ruled anything out, did we? answers the prologue's you can't rule anything out. something humbler, and more useful gives enough to act on a small climb to land from. Cue words ruled, none, isn't are where they were."),
 "N1103": ("Came to make sure; leave knowing how sure.", "came out here and Instead: the turn is said, not left to the full stop."),
 "N1104": ("One time in nine.", "And."),
 "N1202": ("Introduces the page.", "NEW (ruling 45). The ruling's own sentence, then the page's name. That river is a real page: the picture is turning the one into the other as it is said."),
 "N1203": ("The used-car case on the page: the four bands.", "NEW. our afternoon; the two sames echo N0401's three."),
 "N1204": ("The three clues on the page, each beside its scene.", "NEW. One sentence across three stops, like N0207. The page's own word, pinch. that polite little no is N0806's aside, back as a shared joke; its figure (eleven) is left to the page."),
 "N1205": ("The line and the verdict on the page.", "NEW. your line of eighty-five; the verdict we reached."),
 "N1206": ("It was never about cars: three other cases.", "Was N1201 (It doesn't care what the question is. A message from your bank. A test result. A friend who has gone quiet.), the one line of the old credits. Renumbered because it is now fifth in its sequence. The three fragments are one sentence, each example still landing on its own case."),
 "N1207": ("How to use the page; the film's last words.", "NEW. The page's three headings in the order you use them, ending on the title's words, what remains. Go on, ask it something gives back N0102's Go on, look at it. After draft 3 (owner's note D3-8) it is said GO on, a clear pause, ASK it something!; the words are unchanged."),
}

rows = []
tot_old = sum(words(l["text"]) for l in old.values())
tot_new = sum(words(l["text"]) for l in now)
new_ids, unchanged = [], []
for l in now:
    was = WAS.get(l["id"], l["id"])
    o = old.get(was)
    assert l["id"] in WHY, l["id"]
    job, why = WHY[l["id"]]
    if o is None:
        new_ids.append(l["id"])
        rows.append((l["id"], l["seq"], "(new)", l["text"], words(l["text"]), job, why))
    else:
        if o["text"] == l["text"]:
            unchanged.append(l["id"])
        rows.append((l["id"] + (f" (was {was})" if was != l["id"] else ""), l["seq"], o["text"], l["text"], words(l["text"]) - words(o["text"]), job, why))
assert set(old) == {WAS.get(l["id"], l["id"]) for l in now if WAS.get(l["id"], l["id"]) in old}, "an old line has gone without a record"
by = {l["id"]: l["text"] for l in now}
assert by["N0205"].startswith(by["N0802"])
assert "Don't ask what it means. Ask at how many curbs it would happen." in by["N0404"]
assert by["N1101"].endswith("when you have eliminated the impossible, whatever remains, however improbable, must be the truth.")
assert by["N0904"].count("Walk away.") == 3 and "Keep your answer." in by["N0302"]

seqs = doc_now["sequences"]
bys_old, bys_new = {}, {}
for l in old.values():
    bys_old[l["seq"]] = bys_old.get(l["seq"], 0) + words(l["text"])
for l in now:
    bys_new[l["seq"]] = bys_new.get(l["seq"], 0) + words(l["text"])

o = []
o.append("# Narration: the storyteller rewrite, old against new\n")
o.append("Written by `tools/narration_changes.py`; do not edit. Old: the narration of draft 2 and the first round 3 lock "
         "(`tools/before/narration.before-storyteller.json`, as recorded in `out/vo3`). New: `narration.json`. "
         "The record of the two earlier rewrites (the conversational polish and the jury's additions) is "
         "`tools/before/narration.changes.before-storyteller.md`.\n")
o.append("## Why\n")
o.append("The owner watched draft 2 and heard \"declarative statements more suitable for captions\"; they asked for a narrator who is "
         "\"more natural and personable\", with \"a more flowing story-telling style\", \"transition phrases\" and \"more melodic and dynamic "
         "variation\"; for something that answers \"what the hell am I watching?\"; and for the app, which \"gets short shrift\", to be "
         "introduced and tied to the story (DIRECTOR.md rulings 42, 43, 45).\n")
o.append("## What was done\n")
o.append(f"- **{tot_old} words became {tot_new}; {len(old)} lines became {len(now)}.** {len(new_ids)} lines are new "
         f"({', '.join(new_ids)}); {len(unchanged)} are unchanged ({', '.join(unchanged)}); the rest are re-told. The brief asked for about 1,100 words: "
         f"this is {tot_new - 1100} over. The list of first cuts at the end shows what it would cost to come down.")
o.append("- **Every line keeps its job** (the Job column) and its place against the picture. Cue words are kept or re-pointed: "
         "`narration.json` has a `cue_map` with every pointer of the lock table and where it is now.")
o.append("- **What makes it a storyteller and not captions:** each line now begins by taking hold of the one before (Well, And the price?, "
         "Only this time, As for the luck you felt, Oh and, So, On to, And you know what?, Did you see that?, And then, Now be fair, And yet, "
         "Think about that, Well here we are, You'd think, So ask, No, And so, Remember, Here's the hard part, Which brings us back, Only); "
         f"{sum(l['text'].count('?') for l in now)} questions are asked (there were {sum(l['text'].count('?') for l in old.values())}), most of them answered in the next breath; "
         "there are asides (before the car can talk you into anything; you can't have a quarter of a car; one polite little no; of all places); "
         "we appears where the narrator is in it too (when we stop counting; we never ruled anything out; the verdict we reached); and long "
         "sentences run among short ones (N0002, N0204, N0207, N0403, N0806, N1204, N1207 against You can't., Remember?, Both are true.).")
o.append("- **Callbacks, so the film is heard as one telling:** a nice story (N0301, N0703) answers the prologue; the luck you felt (N0504) answers "
         "N0203; eighty-five and the lines of stones (N0403, N0905, N1205); one polite little no (N0806, N1204); the answer you kept (N0302, "
         "N1002); we never ruled anything out (N1102) answers most days you can't rule anything out (N0001); Go on, ask it something (N1207) "
         "answers Go on, look at it. (N0102).")
o.append("- **What the picture shows is not also said.** N1203 does not read the four figures off the page; N1204 leaves eleven to the page; "
         "N0706 drops out of a hundred because the readout is counting; N1207 does not read out the address.")
o.append("- **Wordless passages are the same ones**, none filled: see `wordless` in `narration.json` and A6 of the shooting script.")
o.append("- **Numbers:** `node truth/audit.mjs --narration` passes: every number word is a fact.")
o.append("- **One id changed:** the old N1201 is N1206 (it is now the fifth line of its sequence, and its old number is retired, not reused). All other surviving ids are unchanged.\n")
o.append("## After draft 3: the owner's notes (2026-12-27, DIRECTOR.md D3-1 to D3-8)\n")
o.append("Seven lines, changed in `tools/build_script.py` and recorded in `out/vo5/` (the picture is locked: no line moves its start). "
         "They are counted in the figures above and shown in their final wording in the table below; this is what each was in draft 3.\n")
o.append("| Id | In draft 3 | Now | Note |")
o.append("|---|---|---|---|")
for lid, was_, note in [
    ("N0102", "(the same words)", "D3-1: delivery only: the weight on GO alone, a short break, look at it light and flowing"),
    ("N0201", "You've already decided, if you're honest. You only came to make sure.", "D3-2: it was heard as you decided that you are honest; the owner's wording"),
    ("N0300", "(nothing: about six seconds of silence after The End)", "D3-3: the span is kept; a string pluck and this interjection about four seconds in"),
    ("N0403", "So decide now, before the car can talk you into anything, how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. See the line of stones? That's your eighty-five.", "D3-5: the bar is shown for both decisions, so one line of stones no longer foreshadows walking away"),
    ("N0603", "Funny thing: you know more than you did, and you're less sure.", "D3-6: less sure of what; the owner's ending. It is longer than its place in the film: see out/vo5/lines.json"),
    ("N1004", "(the same words)", "D3-7: delivery only: a small beat, then the AND that joins the two true things is leaned on"),
    ("N1207", "(the same words)", "D3-8: delivery only: GO on, a clear pause, ASK it something, with a lift on ask"),
]:
    o.append(f"| {lid} | {was_} | {by[lid]} | {note} |")
o.append("")
o.append("## Words by sequence\n")
o.append("| Sequence | Before | Now |")
o.append("|---|---|---|")
for s in seqs:
    o.append(f"| {s['id']} {s['title']} | {bys_old.get(s['id'], 0) if s['id'] != 'S12' else str(bys_old.get('S12', 0)) + ' (the old credits line)'} | {bys_new.get(s['id'], 0)} |")
o.append(f"| Total | {tot_old} | {tot_new} |\n")
o.append("## Every line\n")
o.append("| Id | Before | Now | Words | Job | What changed, and why |")
o.append("|---|---|---|---|---|---|")
for lid, seq, a, b, d, job, why in rows:
    o.append(f"| {lid} | {a} | {b} | {'+' if d > 0 else ''}{d} | {job} | {why} |")
o.append("")
o.append("## Caption lines the owner heard (marked on the first reading of the old text)\n")
o.append("Read aloud, these were statements laid end to end with nothing carrying one into the next: N0202, N0203, N0207 (four in a row, one a shot), "
         "N0208, N0401 and N0402 (figures recited), N0501, N0503 (three counts), N0504, N0601, N0701, N0704, N0706, N0801, N0805, N0901, N0903, "
         "N0905 (Three problems, but one thing to do. That's eighty-nine out of a hundred.), N1002, N1003, N1005, N1201 (three fragments). "
         "Lines that already talked and were kept close: N0201, N0205, N0302, N0603, N0707, N0804, N0906, N1004, N1103.\n")
o.append("## After two read-throughs as a listener\n")
o.append("Changed on the read-throughs, for the reasons the brief gives:\n")
o.append("- Same shape twice running: Then there's the price / There's even a folder became And the price? / There's even a folder; the two short closers "
         "You can't believe your luck. / Somebody cared for this car. became one closer and one long sentence; And why wouldn't you? / And the price? "
         "became Well, why wouldn't you?; And the luck you felt? / And that one lamp? became As for the luck you felt / Oh, and that one lamp; three "
         "here-lines over the page (Here's / And here are / And down here is) became Here's / Add the clues / At the bottom; So try / So no in S09 "
         "became So ask / No.")
o.append("- Missing transitions added: Only this time (N0401, across the cut from the rewind); As for (N0504); So (N0602, from the quarter lamp to "
         "the step back); So the folder did help (N0706); And yet (N0805); Which brings us back (N1101).")
o.append("- Sounded written, loosened: before anything happens ... before the car (two befores) became So decide now, before the car can talk you "
         "into anything; this time, this car became this time, the car; we never ruled out a single one became we never ruled anything out; "
         "for much worse reasons was cut because it says more than the model does; a minute ago was cut from N0603.")
o.append("- Cut for length on the second pass: and it never lets you down (N0207); and you know what that means (N0204); the second half of "
         "N0901's aside (I know how that looks).\n")
o.append("## If it must come down to 1,100: first cuts, least loss first\n")
o.append("| Line | Cut | Words saved |")
o.append("|---|---|---|")
for lid, cut, n in [
    ("N1204", "Add the clues one at a time and you'll know every move: becomes Add the clues, and you'll know every move:", 4),
    ("N0503", "Sixty-three just went dark: curbs where this price doesn't happen, so you're not at any of them. (one sentence)", 4),
    ("N0402", "with no way of knowing which becomes and you can't tell which", 2),
    ("N0403", "See the two lines of stones? Eighty-five, either way. becomes Those are the two lines of stones.", 3),
    ("N0703", "And you know what? (the admission stands without it)", 4),
    ("N0903", "the likeliest,", 2),
    ("N0806", "Think about that:", 3),
    ("N0002", "That's what this film is about, and it starts becomes It starts", 7),
    ("N1207", "add the clues as they come,", 6),
    ("N1205", "and beside it the verdict we reached: becomes and the verdict:", 5),
    ("N0204", "every service and every receipt in order, becomes every receipt in order,", 3),
    ("N0502", "perfectly", 1),
    ("N1102", "something humbler, and more useful: becomes something humbler:", 3),
    ("N0705", ": by how much of what's left is sound (the picture shows it; the newcomer asked for it)", 8),
    ("N0601", "the whole line (the newcomer asked for it)", 21),
]:
    o.append(f"| {lid} | {cut} | {n} |")
o.append("")
o.append("## Timing\n")
o.append("Times in `narration.json` are on this draft's proposed film clock (the prologue first; S04 two bars longer; S07 three bars shorter; "
         "the page 62.5 s; credits 15 s; 660 s). They are hints: `earliest_start` is where the line can begin against the picture as it stands in "
         "the first round 3 lock, moved by the sequence's new start; the editor places the recorded lines.\n")
o.append("| Id | Sequence | Proposed start | From sequence start | Est. length | Speed |")
o.append("|---|---|---|---|---|---|")
for l in now:
    o.append(f"| {l['id']} | {l['seq']} | {l['earliest_start']:g} | {l['from_sequence_start']:g} | {l['est_duration']:g} | {l['speed']:g} |")
o.append("")
open(os.path.join(OUT, "narration.changes.md"), "w").write("\n".join(o))
print("old", tot_old, "new", tot_new, "lines", len(old), len(now), "new", len(new_ids), "unchanged", unchanged)
