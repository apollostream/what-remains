#!/usr/bin/env python3
"""Builds shooting-script.md and narration.json from one source (draft 3: the storyteller rewrite, rulings 42 to 46).

The narration lines live here once. The shooting script quotes them through
placeholders, so the two files cannot disagree. Every number in the appendix is
computed from the fixed priors and likelihoods, and the figures written by hand
in the sequence text are asserted against the computation before anything is
written. Line timings are checked with the measured rate of the chosen voice.

Run:  python3 video/feature/script/tools/build_script.py
"""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)

# ---------------------------------------------------------------- fixed facts
NAMES = ["A sound car at a fair price", "A fault the seller knows about",
         "Accident damage, covered up", "Something else is wrong"]
HUES = ["blue", "orange", "green", "amber"]
PRIOR = [55, 20, 15, 10]
CLUES = [("the price", [.20, .60, .55, .60]),
         ("the folder", [.70, .35, .40, .25]),
         ("the mechanic", [.08, .60, .50, .45])]
BAR = 85.0
W = 1920

def run(order):
    m = [float(p) for p in PRIOR]
    out = [(None, m[:])]
    for i in order:
        m = [a * b for a, b in zip(m, CLUES[i][1])]
        out.append((CLUES[i][0], m[:]))
    return out

def share(m):
    s = sum(m)
    return [100 * x / s for x in m]

def entropy(m):
    return -sum(p / 100 * math.log2(p / 100) for p in share(m))

def largest_remainder(vals, total):
    scale = total / sum(vals)
    raw = [v * scale for v in vals]
    out = [int(math.floor(r + 1e-9)) for r in raw]
    order = sorted(range(len(raw)), key=lambda i: raw[i] - out[i], reverse=True)
    for i in order[: total - sum(out)]:
        out[i] += 1
    return out

FWD = run([0, 1, 2])
REV = run([2, 1, 0])

# ---------------------------------------------------------------- sequences
# id, slug, duration in seconds (multiples of the 2.5 s bar)
SEQS = [
    ("S00", "Prologue: the sentence", 27.5),
    ("S01", "The kerb", 22.5),
    ("S02", "The first telling: how it felt", 67.5),
    ("S03", "The stop", 25.0),
    ("S04", "A hundred kerbs", 50.0),
    ("S05", "The price, counted", 42.5),
    ("S06", "Ten thousand", 27.5),
    ("S07", "The folder, counted", 67.5),
    ("S08", "The small thing, counted", 47.5),
    ("S09", "What remains", 80.0),
    ("S10", "A hundred endings", 70.0),
    ("S11", "Whatever remains", 55.0),
    ("S12", "The page", 62.5),
    ("S13", "Credits", 15.0),
]
# The clock of the draft 2 script, on which the VISUAL, MUSIC and SOUND paragraphs of S01 to S11 were written and the
# lock table of truth/events.build.mjs keeps its script column: where each of those sequences began.
OLD_CLOCK = {"S01": 0.0, "S02": 22.5, "S03": 90.0, "S04": 115.0, "S05": 160.0, "S06": 202.5, "S07": 230.0, "S08": 305.0,
             "S09": 357.5, "S10": 442.5, "S11": 502.5}
DUR = {a: c for a, _, c in SEQS}
START = {}
t = 0.0
for sid, _, d in SEQS:
    START[sid] = t
    t += d
TOTAL = t
assert 640 <= TOTAL <= 660, TOTAL          # ruling 46: at most 660 s
assert 8 <= len(SEQS) <= 14
assert all(abs(d / 2.5 - round(d / 2.5)) < 1e-9 for _, _, d in SEQS)

# ---------------------------------------------------------------- narration
# Measured for the recast voice (DIRECTOR.md ruling 22 and the owner's note after listening): a line is one
# call, so the voice carries its own flow from sentence to sentence. A call lasts 0.25 s + words / RATE, and
# leaves about GAP seconds between the sentences inside it (both measured on the recording: A6).
# Speed 0.92 is the script's name for the ordinary pace; a lower figure is a little slower, in proportion.
BASE_SPEED = 0.92
RATE = 3.6         # words a second inside a call at the ordinary pace, gaps excluded (measured: 3.76, planned a little slower)
GAP = 0.45         # silence the voice itself leaves between the sentences of one call, seconds (measured: 0.44, sd 0.10)

def words(s):
    return len(re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*", s))

def sentences(s):
    return [x.strip() for x in re.findall(r"[^.?]+[.?]", s)]

def sdur(s, speed=BASE_SPEED):
    """One call: a cued piece, or a run of sentences said in one breath."""
    return 0.25 + words(s) / RATE * (BASE_SPEED / speed) + GAP * (len(sentences(s)) - 1 if sentences(s) else 0)

def runs(tx, opt):
    """[(text of one call, held silence after it)]: a line is one call unless the script holds a pause (breaks)."""
    ss = sentences(tx)
    br = opt.get("breaks", {})
    out, cur = [], []
    for i, x in enumerate(ss, 1):
        cur.append(x)
        if i in br or i == len(ss):
            out.append((" ".join(cur), br.get(i, 0.0)))
            cur = []
    return out

# id, earliest_start (film seconds), pause_after (minimum silence), delivery, text, options
#   options: speed = the pace of the line (0.92 ordinary; 0.95 to 0.96 a quick aside; 0.88 to 0.90 a landing);
#            breaks = {n: seconds}, a held silence after sentence n, which also makes what follows a separate call;
#            cues = [(piece of the text, film time, speed)] where pieces must land on the picture.
# Lines are written with R(), which takes times as seconds from the start of the line's own sequence, so that a
# sequence can be lengthened or moved in SEQS without retyping its lines. L holds film times, as it always did.
def R(lid, off, pa, dl, tx, opt=None):
    opt = dict(opt or {})
    s0 = START["S" + lid[1:3]]
    if "cues" in opt:
        opt["cues"] = [(p, round(s0 + a, 3), sp) for p, a, sp in opt["cues"]]
    return (lid, round(s0 + off, 3), pa, dl, tx, opt)

L = [
 # S00, the prologue (ruling 42). The sentence has stood in type, unspoken, for four and a half seconds.
 R("N0001", 6.0, 0.5, "a friend glancing up at the quotation and grinning at it; the question really rises; the second sentence comes down a tone, wry, with a small lean on anything and a throwaway not completely",
   "That's Sherlock Holmes, and doesn't he make it sound easy? The trouble is, most days you can't rule anything out, not completely."),
 R("N0002", 13.4, 2.5, "one thought unrolling: the list of three gathers pace, the question is asked for real and left a beat, then lighter and quicker; of all places is the smile, and a used car lands plainly, a touch slower",
   "What you've got instead is a handful of explanations, a few clues, and a decision to make before you can be sure. So how do you think then? That's what this film is about, and it starts, of all places, with a used car."),

 # S01
 R("N0101", 8.0, 5.0, "close, quiet, pleased for you; then six seconds of nothing",
   "Here it is. You've found the car."),
 R("N0102", 17.0, 2.0, "a nudge, lightly; the weight on GO only, not on on; a short break, then look at it light and flowing, as N1207 goes (owner's note D3-1 on draft 3, and after hearing the first try)",
   "Go on, look at it."),

 # S02, the story you tell yourself: easy, warm, a little amused; each line leans into the next
 R("N0201", 1.0, 0.4, "warm, teasing; Honestly is the opener, set off by its comma, then you've already decided in one go (owner's note D3-2: the old aside, if you're honest, was heard as you decided that you are honest); the car turns to the drawing as the line begins",
   "Honestly, you've already decided. You only came to make sure."),
 R("N0202", 6.0, 0.8, "the question tossed off, quick; then the list in one breath, rising through it; couldn't be nicer with a smile",
   "Well, why wouldn't you? It's clean, the miles are low, and the seller couldn't be nicer.", {"speed": 0.95}),
 R("N0203", 13.5, 1.0, "the question rises, delighted; the answer comes down slowly, savouring it; the last sentence almost laughed",
   "And the price? Fifteen percent under everything else you've seen. You can't believe your luck."),
 R("N0204", 21.0, 0.6, "one long sentence, the voice climbing through the list and settling, reassured, on somebody cared for this car",
   "There's even a folder, every service and every receipt in order, which tells you somebody cared for this car."),
 R("N0205", 30.5, 0.5, "the first two sentences level and light, with no weight at all (they come back word for word in N0802); the third waves it away, quicker",
   "You ask if you can take it to your own mechanic. The seller would rather you didn't. But they say it kindly, and it's such a small thing."),
 R("N0206", 40.25, 0.4, "settled, happy; of course is the lean; the keys are taken on the last word",
   "So of course you take the keys.", {"speed": 0.95}),
 R("N0207", 42.95, 1.0, "one sentence carried across four pictures: each piece ends up in the air, on its comma, and the next picks it up; only the last comes down, slower and content",
   "You drive home, you park it right outside your door, it gets you to work in the rain, and the years go by.",
   {"cues": [("You drive home,", 42.95, 0.92), ("you park it right outside your door,", 44.3, 0.92),
             ("it gets you to work in the rain,", 48.5, 0.92), ("and the years go by.", 52.5, 0.88)]}),
 R("N0208", 57.5, 5.0, "content, unhurried; a small pause at the comma; the end card answers it",
   "It feels like a good car, and a good decision.", {"speed": 0.88}),

 # S03, the stop: few words, after a long silence
 R("N0300", 5.0, 0.5, "an interjection four seconds into the silence after The End, over the string pluck: light, someone cutting in at a party, left in the air, not an announcement; sent to the voice as Hold on with an ellipsis (owner's note D3-3)",
   "Hold on."),
 R("N0301", 6.5, 0.7, "the first words after the long hold on the halted card: friendly, no blame, the but turning it over gently",
   "It's a nice story, but there's only one car in it."),
 R("N0302", 11.0, 1.7, "leaning in; honestly drops, the question rises and is left hanging for the held beat; Keep your answer is quiet and level",
   "So, honestly: would you have bought it? Keep your answer.", {"breaks": {1: 0.7}}),
 R("N0303", 20.5, 1.5, "brisk, inviting, laid over the tail of the rewind; again is the word that turns the film",
   "Now let's go back to the curb, and take that afternoon again."),

 # S04, a hundred curbs: thinking aloud beside you
 R("N0401", 5.25, 0.5, "picks up the sentence N0303 left open; the three sames tick off quicker and lighter, each a little lower",
   "Only this time, the car is one of a hundred you couldn't tell apart: the same paint, the same miles, the same friendly seller."),
 R("N0402", 13.0, 0.5, "fair to the car first, really are leaned on; the three kinds of wrong named lightly, each as its group lights; the last sentence slows and comes close",
   "Fifty-five of them really are sound cars at a fair price. The rest have something wrong: a fault the seller knows about, hidden damage, or something else. And you're at one of these curbs, with no way of knowing which."),
 R("N0403", 26.0, 0.5, "a tip between friends; the aside about the car is the joke, quick and low; the number said as an ordinary choice; the question points at the two lines of stones, one for buying and one for walking away, which are in the picture by then (owner's note D3-5), and the answer is plain",
   "So decide now, before the car can talk you into anything, how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. See the two lines of stones? Eighty-five, either way."),
 R("N0404", 38.5, 1.0, "letting a friend in on a trick; the second and third sentences are the rule, said slower and evenly, and the type sets with them",
   "From here on, there's just one rule. Don't ask what it means. Ask at how many curbs it would happen."),

 # S05, the price
 R("N0501", 0.5, 1.0, "rolling up the sleeves",
   "Start with the price."),
 R("N0502", 4.5, 3.0, "asking the rule's question out loud, a real question; the first answer short and flat; the second question rises higher, and the answer drops, slower",
   "How often does a perfectly sound car get priced like that? One time in five. But a car with something wrong? More than half the time."),
 R("N0503", 21.5, 0.6, "after five seconds of dark, quietly; the second sentence explains, relieved; the count short; the last sentence does the sum aloud and slows on about thirty",
   "Sixty-three just went dark. Those are the curbs where this price doesn't happen, so you're not at any of them. That leaves thirty-seven. Only eleven of them are sound, which comes to about thirty out of a hundred."),
 R("N0504", 34.4, 0.5, "kind, a little rueful; the second sentence dry, and something wrong with them thrown away",
   "As for the luck you felt, it's only eleven of these curbs. The other twenty-six have the same price, and something wrong with them."),

 # S06, ten thousand
 R("N0601", 0.5, 0.4, "an aside, quick, amused: the one joke about arithmetic",
   "Oh, and that one lamp that won't quite go out? That's just arithmetic: you can't have a quarter of a car.", {"speed": 0.96}),
 R("N0602", 7.2, 8.0, "widening with the picture, one long rising sentence up to ten thousand in all; then gentler, like water almost sung; the orchestra has what follows",
   "So step back, until every lamp is a hundred lights, ten thousand in all. Then let them run downhill, like water, and find their level."),
 R("N0603", 22.95, 0.5, "noticing it as you say it, a little surprised; and you're less sure about the true outcome comes down (owner's note D3-6: less sure of what is now said). The line is now longer than its place: on this script clock it is given the quickest pace the script uses and starts 0.05 s sooner (it was 23.0 at the ordinary pace), and in the locked film, where its start cannot move, it still runs into On to the folder unless it is hurried further (out/vo5/lines.json)",
   "Funny thing: you know more than you did, and you're less sure about the true outcome.", {"speed": 0.96}),

 # S07, the folder
 R("N0701", 0.5, 0.4, "brisk, turning the page",
   "On to the folder."),
 R("N0702", 2.5, 1.0, "gentle, owning up for both of us (we); then direct: the rule's question asked again, rising",
   "You wanted this one to be true, and wanting is exactly when we stop counting. So ask anyway: at how many curbs is there a folder like this one?"),
 R("N0703", 13.5, 4.0, "the little question bright; the admission warm and generous; the two counts said evenly, only dropping a tone",
   "And you know what? Your first story got this right. Seven sound cars in ten have a folder like this, and of the others, only about one in three."),
 R("N0704", 30.5, 0.5, "after the gate, leaning in: did you see that, quick and up; then exact and unhurried",
   "Did you see that? A clue can only ever put lights out, so even the sound cars lost some."),
 R("N0705", 37.0, 9.0, "the idea of the film, found rather than announced: far more is leaned on; count is set against share; the last clause explains it simply, slower; then the orchestra alone while the water levels",
   "But the others lost far more, and what you believe doesn't go by the count. It goes by the share: by how much of what's left is sound."),
 R("N0706", 54.5, 0.5, "pleased for you, lighter; after the readout has stopped",
   "So the folder did help: thirty has become forty-six."),
 R("N0707", 58.3, 2.0, "steadying; the two halves balanced; the second sentence slow, and the last five words arrive with the picture of the curb",
   "But forty-six isn't enough to buy, and it isn't enough to leave. It's an uncomfortable place to stand, and you stand there.", {"speed": 0.9}),

 # S08, the small thing
 R("N0801", 0.5, 0.5, "almost offhand; Remember rises, and is left",
   "And then, the small thing. Remember?"),
 R("N0802", 3.5, 0.5, "no weight on it: the same words as in the first telling, at the same pace",
   "You ask if you can take it to your own mechanic. The seller would rather you didn't."),
 R("N0803", 9.75, 11.0, "even-handed, the advocate for the seller first, with a shrug on people are busy; the first count light; the turn on But is slower and lower; nothing is said again until the door has closed and the dark has had its bar",
   "Now, be fair. The seller of a sound car might say that too: people are busy. Eight out of a hundred do. But when there's something wrong, it's about half."),
 R("N0804", 33.0, 0.8, "quiet, level, no accusation: the stillest line in the film",
   "The seller is still friendly, and the folder is still full.", {"speed": 0.88}),
 R("N0805", 37.4, 0.5, "and yet turns it; all the way falls with the readout, which arrives at 11 inside the word eleven",
   "And yet forty-six has fallen all the way to eleven."),
 R("N0806", 41.2, 0.5, "wondering at it, to a friend; one polite little no is the aside, lighter and quicker; the end plain",
   "Think about that: the shortest moment of the whole afternoon, one polite little no, moved you further than anything else."),

 # S09, what remains
 R("N0901", 0.5, 0.5, "quiet, steady, in the dark, company rather than commentary; the second sentence reassures, and didn't happen is let go softly",
   "Well, here we are, with almost everything gone dark. But the dark isn't a warning: it's just the afternoons that didn't happen."),
 R("N0902", 8.3, 18.0, "quieter still, an invitation; however faint is the aside; then the opening of the exposure, wordless",
   "Give your eyes a moment, because what's left, however faint, is all there is."),
 R("N0903", 31.0, 0.6, "the first words after the river is lit, and conversational on purpose: the first sentence runs up, hopeful; You can't is short and dry; then working it out, exact, right where the sound car stood said with a small surprise",
   "You'd think by now you could say what's wrong with it. You can't. A known fault, the likeliest, sits at forty-six, right where the sound car stood. That wasn't enough to buy, and it isn't enough to name the fault."),
 R("N0904", 44.7, 2.0, "the turn of the film, offered lightly as a new idea; each name is asked, rising; the words Walk away are one take, used three times, flat and sure",
   "So ask a different question: for each one, what would you do? A known fault? Walk away. Hidden damage? Walk away. Something else? Walk away.",
   {"cues": [("So ask a different question: for each one, what would you do?", 44.7, 0.92), ("A known fault?", 48.7, 0.92), ("Walk away.", 50.0, 0.92),
             ("Hidden damage?", 51.2, 0.92), ("Walk away.", 52.5, 0.92), ("Something else?", 53.7, 0.92), ("Walk away.", 55.0, 0.92)]}),
 R("N0905", 58.5, 1.5, "settled, almost amused at how simple it is; the number said plainly; past your line of stones with a small lift; begins two seconds after the light arrives",
   "Three different problems, and only one thing to do. That's eighty-nine out of a hundred, past your line of stones."),
 R("N0906", 67.5, 6.0, "unhurried and friendly, answering the question N0903 raised; still is leaned on in the first sentence and do in the second; one thought completed",
   "No, you still don't know what's wrong with this car. But you do know what to do about it.", {"speed": 0.88}),

 # S10, a hundred endings
 R("N1001", 2.5, 4.0, "quiet, close, decent; the keys are let go on the heel of the last word",
   "And so you thank them, and hold out the keys."),
 R("N1002", 10.5, 0.8, "gently, the question rising; then level: what leaving costs is said without weight",
   "Remember the answer you kept? This is the other side of it: what leaving costs."),
 R("N1003", 16.75, 15.0, "inviting you to imagine; the second sentence slower, and it stays good said tenderly; then the strings alone",
   "Picture a hundred afternoons that went exactly like this one. In eleven of them, the car is good, and it stays good."),
 R("N1004", 47.5, 3.0, "said to a friend who has just done the right thing: the first sentence low and brief; the second balanced on its AND, which is leaned on after a small beat because it joins two true things (owner's note D3-7), neither half louder; the last three words on their own after the held beat, said, not declaimed",
   "Here's the hard part. You were right to walk, and you may have walked away from a good car. Both are true.", {"speed": 0.9, "breaks": {2: 0.8}}),
 R("N1005", 62.0, 3.0, "quiet, an afterthought that is the point",
   "And you'll never find out which afternoon this was.", {"speed": 0.9}),

 # S11, whatever remains
 R("N1101", 3.0, 1.0, "the lead-in easy, a storyteller closing the circle; the quotation in four phrases, each landing with its line of type, heard now with a raised eyebrow",
   "Which brings us back to where we began: when you have eliminated the impossible, whatever remains, however improbable, must be the truth.",
   {"cues": [("Which brings us back to where we began:", 3.0, 0.92), ("when you have eliminated the impossible,", 6.25, 0.88),
             ("whatever remains,", 9.0, 0.88), ("however improbable,", 10.5, 0.88), ("must be the truth.", 12.0, 0.88)]}),
 R("N1102", 17.0, 6.5, "a kind correction, shared: did we rises; the second sentence even; isn't the truth is plain, not sad; humbler and more useful climb a step each, and enough to act on comes down and rests; ends before the title forms",
   "Only, we never ruled anything out, did we? All four possibilities lost lights, and none lost them all. So what remains isn't the truth. It's something humbler, and more useful: enough to act on.", {"speed": 0.9}),
 R("N1103", 37.25, 5.0, "calm, close, over the curb; Instead is the hinge, and how sure is leaned on",
   "You came out here to make sure. Instead, you leave knowing how sure you are.", {"speed": 0.9}),
 R("N1104", 48.5, 2.0, "calm, plain, no fall into sadness; the pool of light is held after it",
   "And about one time in nine, it's the car you hoped for.", {"speed": 0.9}),

 # S12, the page (ruling 45): brighter, the storyteller turning to the listener
 R("N1202", 1.5, 1.0, "a new breath, bright, handing something over; you can do yourself lifts; the page's name said plainly, as a name",
   "Now, everything you just watched, you can do yourself. That river is a real page, called What Remains."),
 R("N1203", 9.0, 2.0, "showing a friend around: easy, the two sames tapping lightly",
   "Here's our afternoon on it: the same four possibilities, in the same four colors."),
 R("N1204", 16.5, 1.0, "one sentence across three stops of the page, each piece left in the air for the next; the numbers light; that polite little no said with the affection of a shared joke, and slower",
   "Add the clues one at a time and you'll know every move: the price, pinching the blue down to thirty, then the folder, letting it back out to forty-six, and then that polite little no.",
   {"cues": [("Add the clues one at a time and you'll know every move:", 16.5, 0.92), ("the price, pinching the blue down to thirty,", 20.5, 0.92),
             ("then the folder, letting it back out to forty-six,", 25.5, 0.92), ("and then that polite little no.", 30.5, 0.9)]}),
 R("N1205", 35.0, 1.0, "pointing; the verdict said as an old friend met again, walk away a little slower",
   "At the bottom is your line of eighty-five, and beside it the verdict we reached: walk away, at eighty-nine."),
 R("N1206", 43.5, 0.5, "the turn outward, lighter and quicker; each example ends up in the air and lands on its own case; the last is the gentlest",
   "But it was never really about cars. It could be a message from your bank, or a test result, or a friend who's gone quiet.",
   {"cues": [("But it was never really about cars.", 43.5, 0.92), ("It could be a message from your bank,", 46.0, 0.92),
             ("or a test result,", 48.75, 0.92), ("or a friend who's gone quiet.", 50.5, 0.9)]}),
 R("N1207", 53.0, 2.0, "warm, generous, one long easy sentence that slows into see what remains; then the last words as a smile, the same nudge as N0102: GO on, a clear pause, ASK it something, with a lift on ask (owner's note D3-8)",
   "Whatever you're wondering about, put in what could be true, add the clues as they come, and see what remains. Go on, ask it something."),
]

VOICE_NOTES = (
 "THE VOICE (DIRECTOR.md rulings 42, 43 and 45, after the owner watched draft 2). One narrator for the whole film, American, "
 "second person, present tense: a storyteller talking one friend through an afternoon and an idea, across a table. Sentences "
 "lead into each other (so, now, and then, only, which brings us); questions are asked and answered; there are asides and a "
 "little dry humour; you is the listener and we is the two of us. It is never a row of captions read aloud, never recited and "
 "never portentous. Nothing is shouted, whispered or laughed. The cast and method are those of record (out/vo3). The voice is "
 "one natural, present, dry voice from the first line to the last. "
 "DIRECTION FOR MELODY AND DYNAMICS. Each line's delivery field says where the pitch rises, where it comes down and where it "
 "rests, which words are leaned on and which are thrown away. Questions really rise. A comma that ends a cued piece is a "
 "phrase left in the air for the next piece to pick up, not a full stop. Asides run a little quicker and lower (speed 0.95 "
 "to 0.96); landings are slower (0.88 to 0.90); the ordinary pace is 0.92. Two lines in a row should not end on the same "
 "deep fall: where the delivery says light, level or left in the air, the last word stays up. "
 "RENDERING. A line is one call, so the voice carries its own flow from sentence to sentence and leaves its own short gaps; "
 "do not build silences between the sentences of a line. The calls field lists what is synthesised together. A line is split "
 "only where it has cues (each piece is its own call and starts at the film time given in at, at the speed given; pieces "
 "that end in a comma or a colon belong to one sentence and must not be given a falling close) or breaks (a held silence of "
 "the given seconds after the numbered sentence; what follows is a new call). Synthesis is deterministic, so in N0904 render "
 "the words Walk away once and use that take three times: pitch and length are then identical by construction. "
 "TIMING. Times are film seconds on the proposed clock of this draft: the prologue S00 comes first, so everything from S01 "
 "on is later than in draft 2 (the sequences field gives each sequence's proposed start and length, and where it began on the "
 "draft 2 script clock). earliest_start and pause_after are hints for the editor, who places the recorded lines and locks the "
 "film (src/edit/placement.json; src/events.json rules). est_duration is the expected length of the line from the measured rate "
 "of this voice: a call lasts 0.25 seconds plus its words divided by the rate, plus sentence_gap for each sentence boundary "
 "inside it; a lower speed is slower in proportion. Lines marked with a long pause_after are followed by passages that "
 "belong to the picture and the orchestra (the wordless field lists them); do not fill them. "
 "CUES. cue_map lists every word or sentence the lock table of truth/events.build.mjs hangs a picture event on, with where "
 "that word or sentence is now. Most pointers are unchanged; the ones that moved are marked. "
 "TEXT. Numbers are spelled as they are to be said and every one is a fact of truth/facts.mjs (node truth/audit.mjs "
 "--narration). The word is curb, spoken and printed (ruling 34). The film's words for what is counted are curb, lamp and "
 "light; the word world is never spoken. One proper name is spoken, once, in the prologue (N0001: Sherlock Holmes, as ruling "
 "42 has the narrator say it); the source of the quotation is set in type. The wording of the quotation in N1101 is exact. "
 "N0802 repeats the first two sentences of N0205 word for word, over the same frames. The rule in N0404 (its second and "
 "third sentences) is printed on screen as it is spoken. The page's name in N1202 is What Remains. "
 "LISTEN CHECKS. Wording kept from the earlier recordings because a recogniser returns it: ask if, not ask to; out of a "
 "hundred, not in a hundred; drive home, not drive it home; hidden damage, not covered damage; hoped for, not wanted, at the "
 "end of N1104. New wording has not been through a recogniser yet. The speed, sentence_gap, est_duration, calls, breaks and "
 "cues fields are additions to the basic line record and may be ignored by a reader that does not need them."
)

def seq_of(lid):
    return "S" + lid[1:3]

def est(lid, st, tx, opt):
    """Expected length of the line in the mix, from its first sound to its last."""
    if "cues" in opt:
        piece, at, sp = opt["cues"][-1]
        return at + sdur(piece, sp) - st
    rs = runs(tx, opt)
    return sum(sdur(r, opt.get("speed", BASE_SPEED)) + h for r, h in rs)

def voiced(tx, opt):
    """Seconds in which the voice is actually sounding."""
    if "cues" in opt:
        return sum(sdur(p, sp) for p, _, sp in opt["cues"])
    return sum(sdur(r, opt.get("speed", BASE_SPEED)) - GAP * (len(sentences(r)) - 1) for r, _ in runs(tx, opt))

# checks on the narration
total_words = sum(words(x[4]) for x in L)
assert 1080 <= total_words <= 1200, total_words      # 811 before the storyteller rewrite; the brief asks for about 1,100
ids = [x[0] for x in L]
assert len(ids) == len(set(ids)) and ids == sorted(ids)
for i, (lid, st, pa, dl, tx, opt) in enumerate(L):
    assert re.fullmatch(r"[A-Za-z ,.?:'-]+", tx), (lid, tx)      # speakable: no digits, no symbols
    sid = seq_of(lid)
    assert st >= START[sid] - 1e-9, lid
    if "cues" in opt:
        # the pieces, joined, are the line; they do not overlap; the first starts the line
        assert " ".join(p for p, _, _ in opt["cues"]).lower() == tx.lower(), lid
        assert abs(opt["cues"][0][1] - st) < 1e-9, lid
        for (p, a, sp), (_, b, _) in zip(opt["cues"], opt["cues"][1:]):
            assert a + sdur(p, sp) + 0.2 <= b, (lid, p, a + sdur(p, sp), b)
    else:
        assert "".join(sentences(tx)).replace(" ", "") == tx.replace(" ", ""), lid
    if i + 1 < len(L):
        nxt = L[i + 1]
        assert st + est(lid, st, tx, opt) + pa <= nxt[1] + 1e-9, (lid, round(st + est(lid, st, tx, opt) + pa, 2), nxt[1])
    end_seq = START[sid] + DUR[sid]
    assert st + est(lid, st, tx, opt) <= end_seq + 1e-9, (lid, st + est(lid, st, tx, opt), end_seq)
assert L[-1][1] + est(L[-1][0], L[-1][1], L[-1][4], L[-1][5]) <= TOTAL - 5
# N0802 is an exact echo of the first telling
assert dict((x[0], x[4]) for x in L)["N0205"].startswith(dict((x[0], x[4]) for x in L)["N0802"])

SPEECH = sum(voiced(x[4], x[5]) for x in L)            # voice sounding
SPAN = sum(est(x[0], x[1], x[4], x[5]) for x in L)     # lines with their built gaps

def line_end(lid):
    for a, st, pa, dl, tx, opt in L:
        if a == lid:
            return st + est(a, st, tx, opt)

def line_start(lid):
    return [x[1] for x in L if x[0] == lid][0]

# passages kept for picture and orchestra (no voice): name, from the end of one line to the start of another
QUIET = [
 ("S00, the sentence stands in type before a word is said", None, "N0001"),
 ("S01, the car alone", "N0101", "N0102"),
 ("S02 into S03, the end card, the roll and its halt", "N0208", "N0300"),
 ("S05, the strike and the lamps out", "N0502", "N0503"),
 ("S06, the lights run downhill and level", "N0602", "N0603"),
 ("S07, the folder gate", "N0703", "N0704"),
 ("S07, the water levels, thirty to forty-six", "N0705", "N0706"),
 ("S08, the silence, the door, and the dark after it", "N0803", "N0804"),
 ("S09, the exposure opens", "N0902", "N0903"),
 ("S09 into S10, white water, then the keys", "N0906", "N1001"),
 ("S10, the hundred with eleven warm, and the years", "N1003", "N1004"),
 ("S11, the title", "N1102", "N1103"),
 ("S11, dusk to night", "N1103", "N1104"),
 ("S11 into S12, the lamp's pool held", "N1104", "N1202"),
]
QUIET_LEN = {}
for nm, a, b in QUIET:
    QUIET_LEN[nm] = line_start(b) - (line_end(a) if a else 0.0)
# the wordless passages stay wordless (the brief, item 4): the strike, the door's silence, the exposure opening,
# the hundred's hold, the title; and the two levellings keep the orchestra alone
for nm, least in (("S05, the strike and the lamps out", 7), ("S06, the lights run downhill and level", 8),
                  ("S07, the water levels, thirty to forty-six", 8), ("S08, the silence, the door, and the dark after it", 12),
                  ("S09, the exposure opens", 17), ("S10, the hundred with eleven warm, and the years", 20), ("S11, the title", 6)):
    assert QUIET_LEN[nm] >= least, (nm, QUIET_LEN[nm])

# ---------------------------------------------------------------- arithmetic
def fmt(x, n=2):
    return f"{x:.{n}f}"

m0, m1, m2, m3 = [x[1] for x in FWD]
s0, s1, s2, s3 = share(m0), share(m1), share(m2), share(m3)
lit = [sum(m) for m in (m0, m1, m2, m3)]                # per hundred
walk = [100 - s[0] for s in (s0, s1, s2, s3)]
edge = [s[0] / 100 * W for s in (s0, s1, s2, s3)]       # blue strand's right edge, px
widths = [largest_remainder(s, W) for s in (s0, s1, s2, s3)]   # strand widths in whole px, summing to 1920
stones_x = (100 - BAR) / 100 * W
gain = 100 / lit[3]
r0, r1, r2, r3 = [x[1] for x in REV]
rs1, rs2, rs3 = share(r1), share(r2), share(r3)
tiles = largest_remainder(m3, 100)
specks3 = largest_remainder(m3, round(sum(m3) * 100))
g2 = [s1[i] / 100 * W * CLUES[1][1][i] for i in range(4)]
g3 = [s2[i] / 100 * W * CLUES[2][1][i] for i in range(4)]
others1 = sum(m0[i] * CLUES[0][1][i] for i in (1, 2, 3)) / sum(m0[1:]) * 100
others2 = sum(m1[i] * CLUES[1][1][i] for i in (1, 2, 3)) / sum(m1[1:]) * 100
others3 = sum(m2[i] * CLUES[2][1][i] for i in (1, 2, 3)) / sum(m2[1:]) * 100
lr = [others1 / 100 / CLUES[0][1][0], others2 / 100 / CLUES[1][1][0], others3 / 100 / CLUES[2][1][0]]
chord = [largest_remainder(s, 100) for s in (s0, s1, s2)]

# assertions on every figure written by hand in the sequence text
A = lambda a, b, tol=0.06: (abs(a - b) <= tol) or (_ for _ in ()).throw(AssertionError((a, b)))
A(lit[1], 37.25, 1e-9); A(lit[2], 16.70, 0.005); A(lit[3], 5.46, 0.005)
A(100 - lit[1], 62.75, 1e-9)
A(s1[0], 29.5); A(s1[1], 32.2); A(s1[2], 22.1); A(s1[3], 16.1)
A(s2[0], 46.1); A(s2[1], 25.1, 0.06); A(s2[2], 19.8); A(s2[3], 9.0)
A(s3[0], 11.28, .005); A(s3[1], 46.15, .005); A(s3[2], 30.21, .005); A(s3[3], 12.36, .005)
A(sum(s3), 100, 1e-9)
A(walk[0], 45.0); A(walk[1], 70.5); A(walk[2], 53.9); A(walk[3], 88.7)
A(edge[0], 1056, .5); A(edge[1], 567, .5); A(edge[2], 885, .5); A(edge[3], 217, .5)
assert widths[0] == [1056, 384, 288, 192]
assert widths[1] == [567, 619, 425, 309]
assert widths[2] == [885, 483, 379, 173]
assert widths[3] == [217, 886, 580, 237]
assert all(sum(w) == W for w in widths)
A(stones_x, 288, 1e-9); A(stones_x - edge[3], 71, .5)
A(960 - edge[2], 75, .5)
A(gain, 18.3, .05); A(math.log2(gain), 4.2, .05)
assert [round(m1[i] * 100) for i in range(4)] == [1100, 1200, 825, 600]
assert [round(m2[i] * 100) for i in range(4)] == [770, 420, 330, 150]
assert specks3 == [62, 252, 165, 67] and sum(specks3) == 546
assert tiles == [11, 46, 30, 13] and sum(tiles) == 100 and sum(tiles[1:]) == 89
assert chord == [[55, 20, 15, 10], [30, 32, 22, 16], [46, 25, 20, 9]]
A(sum(r1), 28.4, .05); A(sum(r2), 11.4, .05); A(sum(r3), lit[3], 1e-9)
A(rs1[0], 15.49, .005); A(rs2[0], 27.0); A(rs3[0], s3[0], 1e-9)
assert round(rs1[0]) == 15 and round(rs2[0]) == 27          # never 16
A(100 - rs1[0], 84.5, .05); A(rs1[0] / 100 * W, 297, .6); A(rs2[0] / 100 * W, 519, .6)
A(g2[0], 397, .5); A(g2[1], 216, .6); A(g2[2], 170, .5); A(g2[3], 77, .5)
assert [round(x) for x in g2] == [397, 216, 170, 77] and sum(round(x) for x in g2) == 860
A(sum(g2), 860.8, .05)
A(g3[0], 71, .5); A(g3[1], 290, .5); A(g3[2], 190, .5); A(g3[3], 78, .5)
A(others1, 58.3, .05); A(others2, 34.3, .05); A(others3, 53.8, .05)
A(lr[0], 2.9, .05); A(lr[1], 0.49, .005); A(lr[2], 6.7, .05)
A(m1[0] - m2[0], 3.3, 1e-9); A(sum(m1[1:]), 26.25, 1e-9); A(sum(m2[1:]), 9.0, 1e-9)
ent = [entropy(m) for m in (m0, m1, m2, m3)]
A(ent[0], 1.68, .006); A(ent[1], 1.95, .006); A(ent[2], 1.79, .006); A(ent[3], 1.76, .006)
assert ent[1] > ent[0]

def appendix():
    o = []
    o.append("### A1. The chain, forwards (the price, the folder, the mechanic)\n")
    o.append("Start from 100 kerbs: 55, 20, 15, 10. Each clue multiplies each kind by its likelihood. "
             "The sum is the number of kerbs still lit; each kind divided by the sum is its share.\n")
    o.append("| Stage | Likelihoods | Sound | Known fault | Covered damage | Something else | Lit, of 100 | Share: sound | known fault | covered damage | something else | Walk away |")
    o.append("|---|---|---|---|---|---|---|---|---|---|---|---|")
    for k, (nm, m) in enumerate(FWD):
        lk = "" if nm is None else " / ".join(f"{x:.2f}"[1:] for x in CLUES[k - 1][1])
        s = share(m)
        o.append(f"| {'Start' if nm is None else 'After ' + nm} | {lk} | " + " | ".join(fmt(x, 3).rstrip('0').rstrip('.') for x in m)
                 + f" | {fmt(sum(m), 3)} | " + " | ".join(fmt(x) + '%' for x in s) + f" | {fmt(100 - s[0])}% |")
    o.append("")
    o.append("Worked lines:\n")
    o.append(f"- The price: 55 x .20 = 11; 20 x .60 = 12; 15 x .55 = 8.25; 10 x .60 = 6. Sum {fmt(lit[1])}. "
             f"Struck out: 100 - {fmt(lit[1])} = {fmt(100 - lit[1])}, spoken as 63; 37 remain; 11 are sound. "
             f"Not sound among the 37: 12 + 8 + 6 = 26. Sound share 11 / {fmt(lit[1])} = {fmt(s1[0])}%.")
    o.append(f"- The folder: 11 x .70 = 7.7; 12 x .35 = 4.2; 8.25 x .40 = 3.3; 6 x .25 = 1.5. Sum {fmt(lit[2])}. "
             f"Sound share 7.7 / {fmt(lit[2])} = {fmt(s2[0])}%.")
    o.append(f"- The mechanic: 7.7 x .08 = 0.616; 4.2 x .60 = 2.52; 3.3 x .50 = 1.65; 1.5 x .45 = 0.675. Sum {fmt(lit[3], 3)}. "
             f"Sound share 0.616 / {fmt(lit[3], 3)} = {fmt(s3[0])}%. Known fault 2.52 / {fmt(lit[3], 3)} = {fmt(s3[1])}%.")
    o.append(f"- Walk away: {fmt(s3[1])} + {fmt(s3[2])} + {fmt(s3[3])} = {fmt(walk[3])}%, spoken and shown as 89, against the bar of 85. "
             f"Margin {fmt(walk[3] - BAR)} points.")
    o.append(f"- Largest single problem: {fmt(s3[1])}%, under one half. The sound car one clue earlier: {fmt(s2[0])}%. Both are spoken as forty-six.")
    o.append(f"- The final state in whole numbers. Rounded one at a time the four shares give 11, 46, 30, 12, which add to 99 and put the three problems at 88. "
             f"Wherever whole numbers are drawn for the final state the film uses the largest-remainder set {tiles[0]}, {tiles[1]}, {tiles[2]}, {tiles[3]} "
             f"(sum 100; problems {sum(tiles[1:])}). Wherever a proportion is drawn or mixed (the credits rule, the belief chord) it uses the unrounded shares "
             f"{', '.join(fmt(x) for x in s3)}. The figures 46, 30 and 12 are never shown together.")
    o.append("")
    o.append("### A2. Counts drawn on screen\n")
    o.append("- **The lot of 100 (S04, S05).** 20 columns by 5 rows. Columns by kind: 11 blue (55 kerbs), 4 orange (20), 3 green (15), 2 amber (10). "
             "After the price: blue 11 lit, 44 out; orange 12 lit, 8 out; green 8 lit, 1 at quarter brightness, 6 out; amber 6 lit, 4 out. "
             f"Fully out: 44 + 8 + 6 + 4 = 62, and one lamp at a quarter: {fmt(100 - lit[1])} of a hundred dark, spoken as sixty-three. "
             f"Lit: {fmt(lit[1])}, spoken and shown as 37. N0601 acknowledges the quarter lamp.")
    o.append("- **Ten thousand (S06 on).** Each lamp is 100 lights. "
             f"After the price: {' + '.join(str(round(x * 100)) for x in m1)} = {round(lit[1] * 100):,} (the quarter lamp keeps 25 of its 100). "
             f"After the folder: {' + '.join(str(round(x * 100)) for x in m2)} = {round(lit[2] * 100):,}. "
             f"After the mechanic: {' + '.join(fmt(x * 100, 1) for x in m3)} = {fmt(lit[3] * 100, 1)}, drawn by largest remainder as "
             f"{' + '.join(str(x) for x in specks3)} = {sum(specks3)}. Embers: {10000 - round(lit[1] * 100):,}, then {10000 - round(lit[2] * 100):,}, then {10000 - sum(specks3):,}.")
    o.append("- **Fixed flags.** Each of the ten thousand lights is given three flags at build time (passes the price, passes the folder, passes the door), "
             "seeded, so that within each kind the counts are exact for the forward chain: blue 1,100 then 770 then 62; orange 1,200, 420, 252; "
             "green 825, 330, 165; amber 600, 150, 67. A light is lit if every flag so far is true. The 546 lights left are therefore the same 546 in any order of the clues.")
    o.append("- **Counter WORLDS LIT.** 1 of 1; 100 of 100; 37 of 100; 3,725 of 10,000; 1,670 of 10,000; 546 of 10,000.")
    o.append(f"- **A hundred endings (S10).** {', '.join(fmt(x) for x in s3)} allotted to 100 tiles by largest remainder: "
             f"{tiles[0]} warm, {tiles[1]} orange, {tiles[2]} green, {tiles[3]} amber; {sum(tiles[1:])} not warm.")
    o.append("")
    o.append("### A3. Geometry (frame 1920 wide; the valley is the frame width)\n")
    o.append("Strand widths are whole pixels by largest remainder, so each row adds to 1,920.\n")
    o.append("| Stage | Blue strand, px | Orange | Green | Amber | Sum | Blue edge at x | Problem water reaches, from the right bank | Short of / over the stones |")
    o.append("|---|---|---|---|---|---|---|---|---|")
    for nm, wd, e, wk in zip(["Start", "After the price", "After the folder", "After the mechanic"], widths, edge, walk):
        d = wk - BAR
        o.append(f"| {nm} | " + " | ".join(f"{x:,}" for x in wd) + f" | {sum(wd):,} | {fmt(e, 0)} | {fmt(wk)}% | "
                 + (f"short by {fmt(-d)} points ({fmt(e - stones_x, 0)} px)" if d < 0 else f"over by {fmt(d)} points ({fmt(stones_x - e, 0)} px)") + " |")
    o.append("")
    o.append(f"- The stones: 100 - 85 = 15% in from the blue bank; 0.15 x 1920 = x {fmt(stones_x, 0)}, which is the join between columns 3 and 4 of the lot (3 x 96).")
    o.append("- Gate openings are the arriving strand's exact width times the likelihood. "
             f"Folder gate: {', '.join(fmt(x, 1) for x in g2)}, drawn as {', '.join(fmt(x, 0) for x in g2)} px (sum {sum(round(x) for x in g2)}; exact {fmt(sum(g2), 1)} = {fmt(sum(g2) / W * 100)}% of the valley, the share of water that passes). "
             f"Door: {', '.join(fmt(x, 1) for x in g3)}, drawn as {', '.join(fmt(x, 0) for x in g3)} px (sum {sum(round(x) for x in g3)} = {fmt(sum(g3) / W * 100)}%).")
    o.append(f"- After the folder the blue edge stops at x {fmt(edge[2], 0)}, {fmt(960 - edge[2], 0)} px short of the middle of the frame (x 960).")
    o.append(f"- Exposure: lit worlds fall to {fmt(lit[3], 3)} of 100, so the frame's light falls to {fmt(lit[3] / 100, 4)} of the opening. "
             f"The one exposure change is 1 / {fmt(lit[3] / 100, 4)} = {fmt(gain)} times, which is {fmt(math.log2(gain))} stops. "
             f"Locked-exposure light levels, in linear light: 1, {fmt(lit[1] / 100, 4)}, {fmt(lit[2] / 100, 4)}, {fmt(lit[3] / 100, 4)}.")
    o.append("")
    o.append("### A4. The other order (the silent figure in the credits): the mechanic, the folder, the price\n")
    o.append("| Stage | Sound | Known fault | Covered damage | Something else | Lit, of 100 | Sound share | Blue edge at x | Walk away |")
    o.append("|---|---|---|---|---|---|---|---|---|")
    for nm, m in REV:
        s = share(m)
        o.append(f"| {'Start' if nm is None else 'After ' + nm} | " + " | ".join(fmt(x, 3).rstrip('0').rstrip('.') for x in m)
                 + f" | {fmt(sum(m), 3)} | {fmt(s[0])}% | {fmt(s[0] / 100 * W, 0)} | {fmt(100 - s[0])}% |")
    o.append("")
    o.append(f"The figure draws only the two paths of the blue edge: x 1,056, 567, 885, 217 in the order told, and x 1,056, 297, 519, 217 in the other order. "
             f"No figures are set. If the sound share is ever written for this order it is 55, {round(rs1[0])}, {round(rs2[0])}, {round(rs3[0])}: after the mechanic alone it is "
             f"4.4 / 28.4 = {fmt(rs1[0])}%, which rounds to 15 and must not be shown as 16. After the mechanic alone the problem water reaches {fmt(100 - rs1[0])}%: "
             f"{fmt(BAR - (100 - rs1[0]))} points short of the stones. Multiplication does not depend on order, so the last row equals the last row of A1 exactly. "
             "The lit counts on the way are not whole numbers in this order (11.405 of a hundred after two clues), which is one reason no counts are shown. "
             "The claim rests on one assumption of the model, set in the credits: for each kind of car, how often a clue appears does not depend on the other clues. "
             "Without that condition the clues do depend on each other: seeing the low price changes how likely the refusal is.")
    o.append("")
    o.append("### A5. Checks on what is spoken\n")
    chk = [
     ("most days you can't rule anything out, not completely", "the smallest likelihood in the case is .08; none is zero. The prologue says of most days what N1102 says of this one"),
     ("Fifteen percent under everything else you've seen", "the listed fact: priced 15% under similar listings"),
     ("one of a hundred you couldn't tell apart", "the lot is 100 kerbs including this one"),
     ("Fifty-five of them really are sound cars at a fair price", "prior 55 of 100"),
     ("a fault the seller knows about, hidden damage, or something else", "the three kinds of wrong, in the order they light (orange 20, green 15, amber 10); the same three are named again in N0904"),
     ("eighty-five out of a hundred, to buy or to leave", "the bar, 85%, which the page applies to any act. Buying stands at 55 at the start and never passes it."),
     ("See the two lines of stones? Eighty-five, either way.", "the bar of 85, drawn as a row of stones for each decision, buying and walking away, pointed at in words as it is laid (ruling 33d; owner's note D3-5 on draft 3)"),
     ("One time in five", "likelihood .20"),
     ("But a car with something wrong? More than half the time.", f"likelihoods .60, .55, .60, each above one half; weighted by the priors (12 + 8.25 + 6) / 45 = {fmt(others1, 1)}%"),
     ("Sixty-three just went dark ... That leaves thirty-seven. Only eleven of them are sound", f"100 - {fmt(lit[1])} = {fmt(100 - lit[1])}; {fmt(lit[1])}; 11"),
     ("Those are the curbs where this price doesn't happen, so you're not at any of them", "a struck kerb is one where the clue is not seen; the price was seen, so the kerb you are at is among the lit"),
     ("which comes to about thirty out of a hundred", f"eleven of thirty-seven is {fmt(1100 / 37, 1)}%; exactly, 11 of 37.25, {fmt(s1[0], 1)}%, the figure N0706 starts from"),
     ("it's only eleven of these curbs. The other twenty-six have the same price, and something wrong with them.", "11 sound; 12 + 8 + 6 = 26 lit kerbs that are not sound (26.25 with the quarter lamp). Every lit kerb has the low price; that is what lit means. Nothing is said about why: at an amber kerb the fault need not be the reason for the price."),
     ("that one lamp that won't quite go out? That's just arithmetic: you can't have a quarter of a car", "15 x .55 = 8.25: a hundred cars cannot hold a quarter of a car, so one lamp stays at a quarter"),
     ("every lamp is a hundred lights, ten thousand in all", "100 lamps x 100 lights"),
     ("you know more than you did, and you're less sure",
      f"largest share falls from 55% to {fmt(s1[1])}%; entropy rises from {fmt(ent[0])} to {fmt(ent[1])} bits (then {fmt(ent[2])}, {fmt(ent[3])})"),
     ("Your first story got this right", f"the folder does favour the sound car: likelihood ratio {fmt(lr[1], 2)} for something wrong against sound, under one"),
     ("Seven sound cars in ten have a folder like this", "likelihood .70"),
     ("of the others, only about one in three", f"weighted over the three kinds as they stand after the price: (12 x .35 + 8.25 x .40 + 6 x .25) / 26.25 = {fmt(others2, 1)}%"),
     ("A clue can only ever put lights out", "every likelihood is at most 1; no count rises at any gate"),
     ("even the sound cars lost some", "11 to 7.7 of a hundred: three in ten are lost"),
     ("But the others lost far more", "26.25 to 9.0: about two in three are lost"),
     ("by how much of what's left is sound", f"the share: 7.7 of {fmt(lit[2])} lit, {fmt(s2[0])}%"),
     ("thirty has become forty-six", f"{fmt(s1[0])}% to {fmt(s2[0])}%"),
     ("forty-six isn't enough to buy, and it isn't enough to leave", f"sound {fmt(s2[0])}% against 85; problems {fmt(walk[2])}% against 85"),
     ("The seller of a sound car might say that too ... Eight out of a hundred do", "likelihood .08, which is the chance of the refusal given a sound car, not given an honest seller"),
     ("when there's something wrong, it's about half", f"weighted over the three kinds as they stand after the folder: (4.2 x .60 + 3.3 x .50 + 1.5 x .45) / 9.0 = {fmt(others3, 1)}%"),
     ("forty-six has fallen all the way to eleven", f"{fmt(s2[0])}% to {fmt(s3[0])}%"),
     ("moved you further than anything else",
      f"by the likelihood ratio, which is the same in any order: a car with something wrong is {fmt(lr[2], 1)} times as likely as a sound one to bring the refusal "
      f"({fmt(others3 / 100, 3)} / .08), against {fmt(lr[0], 1)} for the price ({fmt(others1 / 100, 3)} / .20) and {fmt(lr[1], 2)} for the folder ({fmt(others2 / 100, 3)} / .70)"),
     ("almost everything gone dark", f"{10000 - sum(specks3):,} of 10,000"),
     ("A known fault, the likeliest, sits at forty-six, right where the sound car stood", f"{fmt(s3[1])}%, the largest of the four shares, and {fmt(s2[0])}%"),
     ("That wasn't enough to buy, and it isn't enough to name the fault", f"the sound car's {fmt(s2[0])}% was under the bar of 85; the largest single problem is {fmt(s3[1])}%, under one half"),
     ("Three different problems, and only one thing to do. That's eighty-nine out of a hundred, past your line of stones.", f"{fmt(s3[1])} + {fmt(s3[2])} + {fmt(s3[3])} = {fmt(walk[3])}%, past 85 by {fmt(walk[3] - BAR)} points"),
     ("In eleven of them, the car is good", f"{fmt(s3[0])}% of 100 afternoons that passed all three clues, by largest remainder 11"),
     ("we never ruled anything out", "the smallest likelihood is .08; none is zero"),
     ("All four possibilities lost lights, and none lost them all",
      "counts of ten thousand: sound 5,500 to 62; known fault 2,000 to 252; covered damage 1,500 to 165; something else 1,000 to 67. "
      "The sentence is about counts on purpose. In share three of the four rose (20 to 46, 15 to 30, 10 to 12), so 'each was made less likely' would be false."),
     ("about one time in nine", f"{fmt(s3[0])}%; one in nine is {fmt(100 / 9)}%"),
     ("the same four possibilities, in the same four colors", "the page's case has the film's four kinds, in the page's own series colours, which are the film's four hues"),
     ("pinching the blue down to thirty ... letting it back out to forty-six", f"the page's river after the first and second clue: A {fmt(s1[0], 0)}%, A {fmt(s2[0], 0)}% (the page's legend calls a narrowing a pinch)"),
     ("your line of eighty-five ... walk away, at eighty-nine", f"the page's decision box: I will act once one action passes 85%; Walk away, B + C + D, {fmt(walk[3], 0)}%"),
    ]
    said = " ".join(x[4] for x in L)
    for a, _ in chk:                       # every fragment checked here is spoken as written
        for part in a.split(" ... "):
            assert part in said, part
    o.append("| Spoken | Source |")
    o.append("|---|---|")
    for a, b in chk:
        o.append(f"| {a} | {b} |")
    o.append("")
    spoken = ("fifteen percent; a hundred; fifty-five; eighty-five; one time in five; sixty-three; thirty-seven; eleven; twenty-six; a quarter; ten thousand; "
              "seven in ten; one in three; thirty; forty-six; eight out of a hundred; eighty-nine; one time in nine; four (possibilities, colors)")
    o.append(f"Figures spoken at least once: {spoken}. Of these the film leans on nine (15 percent, 55, 85, 63, 37, 11, 46, 8 out of a hundred, 89); "
             "the rest are said once and carried by the picture. In S12 thirty, forty-six, eighty-five and eighty-nine are said again, as they stand on the page.")
    o.append("")
    o.append("### A6. Timing of the voice\n")
    o.append("The narrator talks: a line is one call, so the voice carries its own flow and sets its own gaps. A line is split only into "
             "its cued pieces, or after a held pause (N0302 after the question, N1004 before the last three words). "
             f"Measured on the recording of record (out/vo3): about {RATE:g} words a second inside a call at the ordinary pace, and about {GAP:g} s "
             f"between the sentences of a call. A call is taken to last 0.25 s + words / {RATE:g} (the second term scales with 0.92 / speed) + {GAP:g} s for each "
             "sentence boundary inside it. The build checks, for every line, that start + length + pause_after is not later than the next line's start, "
             "and that the line ends inside its sequence. All times are on this draft's proposed film clock (the prologue first); they are hints for the "
             "editor, whose placement and lock decide.\n")
    o.append(f"- Words: {total_words}. Lines: {len(L)}.")
    o.append(f"- Voice sounding: {SPEECH:.0f} s of {TOTAL:g} ({100 * SPEECH / TOTAL:.0f}%). Lines with their built gaps: {SPAN:.0f} s ({100 * SPAN / TOTAL:.0f}%).")
    o.append("- Passages with no voice, from the end of one line to the start of the next:\n")
    o.append("| Passage | From | To | Seconds |")
    o.append("|---|---|---|---|")
    for nm, a, b in QUIET:
        o.append(f"| {nm} | {(line_end(a) if a else 0.0):.1f} | {line_start(b):.1f} | {QUIET_LEN[nm]:.1f} |")
    o.append("")
    o.append("Cued pieces (each its own call, placed at the time given):\n")
    for lid, st, pa, dl, tx, opt in L:
        if "cues" in opt:
            o.append(f"- **{lid}**: " + "; ".join(f"{at:g} s \"{p}\"" + (f" (speed {sp:g})" if sp != BASE_SPEED else "") for p, at, sp in opt["cues"]) + ".")
    return "\n".join(o)

def mmss(x):
    return f"{int(x // 60)}:{x % 60:04.1f}"

def timing_table():
    o = ["| Id | Sequence | Start | End | Seconds | Bars | Words | Voice, s | Lines |", "|---|---|---|---|---|---|---|---|---|"]
    for sid, slug, d in SEQS:
        st = START[sid]
        b0 = int(round(st / 2.5)) + 1
        b1 = int(round((st + d) / 2.5))
        mine = [x for x in L if seq_of(x[0]) == sid]
        ws = sum(words(x[4]) for x in mine)
        sp = sum(voiced(x[4], x[5]) for x in mine)
        o.append(f"| {sid} | {slug} | {mmss(st)} | {mmss(st + d)} | {d:g} | {b0} to {b1} | {ws} | {sp:.0f} | {len(mine)} |")
    o.append(f"| | Total | | {mmss(TOTAL)} | {TOTAL:g} | {int(TOTAL / 2.5)} | {total_words} | {SPEECH:.0f} | {len(L)} |")
    return "\n".join(o)

def narr_block(sid):
    o = []
    for lid, st, pa, dl, tx, opt in L:
        if seq_of(lid) == sid:
            o.append(f"- **{lid}** ({st:g} to {st + est(lid, st, tx, opt):.1f} s) {tx}")
    return "\n".join(o) if o else "None."

tpl = open(os.path.join(HERE, "shooting-script.template.md")).read()
doc = tpl
for sid, _, _ in SEQS:
    doc = doc.replace(f"«NARR {sid}»", narr_block(sid))
doc = doc.replace("«TIMING»", timing_table()).replace("«APPENDIX»", appendix())
doc = doc.replace("«WORDS»", str(total_words)).replace("«SPEECH»", f"{SPEECH:.0f}").replace("«PCT»", f"{100 * SPEECH / TOTAL:.0f}")
doc = doc.replace("«SPAN»", f"{SPAN:.0f}").replace("«LINES»", str(len(L)))
doc = doc.replace("«TOTAL»", f"{TOTAL:g}").replace("«MMSS»", f"{int(TOTAL // 60)}:{TOTAL % 60:04.1f}").replace("«BARS»", str(int(TOTAL / 2.5)))
for sid, slug, d in SEQS:
    st = START[sid]
    head = (f"## {sid}. {slug}\n\n**Start {mmss(st)} ({st:g} s). Duration {d:g} s. "
            f"Bars {int(round(st / 2.5)) + 1} to {int(round((st + d) / 2.5))}.**")
    if sid in OLD_CLOCK:
        head += (f"\n\n*Clock: the heading and the narration lines are on this draft's film clock. The VISUAL, MUSIC and SOUND paragraphs "
                 f"below keep the draft 2 script clock, on which this sequence began at {OLD_CLOCK[sid]:g} s.*")
    doc = doc.replace(f"«HEAD {sid}»", head)
left = re.findall(r"«[^»]*»", doc)
assert not left, left
# figures that must not appear in the script
assert "55  16" not in doc and "11 / 46 / 30 / 12" not in doc and "nearly whole" not in doc
open(os.path.join(OUT, "shooting-script.md"), "w").write(doc)

def record(lid, st, pa, dl, tx, opt):
    r = {"id": lid, "seq": seq_of(lid), "text": tx, "earliest_start": st, "pause_after": pa, "delivery": dl,
         "from_sequence_start": round(st - START[seq_of(lid)], 3)}
    sp = opt.get("speed", BASE_SPEED)
    r["speed"] = sp
    r["sentence_gap"] = GAP
    r["calls"] = [p for p, _, _ in opt["cues"]] if "cues" in opt else [x for x, _ in runs(tx, opt)]
    if opt.get("breaks"):
        r["breaks"] = [{"after_sentence": k, "seconds": v} for k, v in sorted(opt["breaks"].items())]
    r["est_duration"] = round(est(lid, st, tx, opt), 2)
    if "cues" in opt:
        r["cues"] = [{"text": p, "at": at, "speed": s} for p, at, s in opt["cues"]]
    return r

# Every word or sentence that the lock table of truth/events.build.mjs hangs a picture event on (its s0, s1, word, wordEnd
# and pause calls), and where that word or sentence is in this draft. Sentences are numbered inside a line from 1, split at
# full stops and question marks; a cued line's pieces are numbered the same way. "same" means the pointer needs no change.
CUE_MAP = [
 # (pointer in the draft 2 lock, what hangs on it, pointer now, the words)
 ("N0201_1 start", "the hand-over: the car turns to the drawing", "same", "Honestly, you've already decided"),
 ("N0202_1 end of clean; word the; pause; end", "the cut to the dial, two frames before the miles are low", "N0202_2: end of clean; word the; end", "Well, why wouldn't you? / It's clean, the miles are low, and the seller couldn't be nicer."),
 ("N0204_2 end", "the folder shot's last words", "N0204_1 end", "somebody cared for this car"),
 ("N0205_1 start; word mechanic", "the card is laid", "same", "You ask if you can take it to your own mechanic."),
 ("N0205_2 end; N0205_3 end", "the card slides back; the drift", "same", "The seller would rather you didn't. / But they say it kindly, and it's such a small thing."),
 ("N0206_1 end", "the keys are taken", "same", "So of course you take the keys."),
 ("N0207_1 to N0207_4", "the keys, the door, the rain, the years", "same pieces, now one sentence", "You drive home, / you park it right outside your door, / it gets you to work in the rain, / and the years go by."),
 ("N0208_1 end", "the end card", "same", "It feels like a good car, and a good decision."),
 ("N0301_1 start, end", "the halted card's silence; the counter answers only one car", "same", "It's a nice story, but there's only one car in it."),
 ("N0302_1 start; N0302_2 end", "the question; the digital zero after Keep your answer", "same", "So, honestly: would you have bought it? / Keep your answer."),
 ("N0402_1 start", "the blue group takes colour", "same", "Fifty-five of them really are sound cars at a fair price."),
 ("N0402_1 words hidden, or", "the green and amber groups light as they are named", "N0402_2 words hidden, or", "The rest have something wrong: a fault the seller knows about, hidden damage, or something else."),
 ("N0402_2 start, end", "your curb is framed", "N0402_3 start, end", "And you're at one of these curbs, with no way of knowing which."),
 ("N0403_2 start, end", "the stones are laid on the number", "same", "Say eighty-five out of a hundred, to buy or to leave."),
 ("N0403_3 start, end", "the line of stones is pointed at", "N0403_3 start to N0403_4 end", "See the two lines of stones? / Eighty-five, either way."),
 ("N0404_1, N0404_2, N0404_3", "the rule sets in type with its two sentences", "same", "From here on, there's just one rule. / Don't ask what it means. / Ask at how many curbs it would happen."),
 ("N0501_1 start", "the tag insert", "same", "Start with the price."),
 ("N0502_1 start; N0502_2 start", "the plate: the sound car's figure", "same", "How often does a perfectly sound car get priced like that? / One time in five."),
 ("N0502_3 word more; end", "the plate's other three figures; the wait before the strike", "N0502_4 word more; end (N0502_3 is the question But a car with something wrong?)", "More than half the time."),
 ("N0503_2 word eleven", "the eleven blue lamps pulse", "N0503_4 word eleven", "Only eleven of them are sound,"),
 ("N0503_3 word thirty", "the figure 30 sets", "N0503_4 word thirty (thirty-seven is kept out of this sentence so that the word is found once)", "which comes to about thirty out of a hundred."),
 ("N0504_1 end; N0504_2 end", "the hold on the eleven; the move in on the quarter lamp", "same", "As for the luck you felt, it's only eleven of these curbs. / The other twenty-six have the same price, and something wrong with them."),
 ("N0602_1 word ten", "each lamp resolves into a hundred lights", "same", "ten thousand in all"),
 ("N0602_2 word let; end of run", "the lights let go", "same", "Then let them run downhill, like water, and find their level."),
 ("N0603_1 start", "the levelled river", "same", "Funny thing: you know more than you did, and you're less sure about the true outcome."),
 ("N0702_2 pause", "the cut from the folder to the river, in the breath after ask anyway", "same", "So ask anyway: at how many curbs is there a folder like this one?"),
 ("N0703_2 start; words of, about; end", "the figures at the weir's openings", "N0703_3 start; words of, about; end", "Seven sound cars in ten have a folder like this, and of the others, only about one in three."),
 ("N0705_1 start; word count", "count against share: the camera rises, the light thins while the blue widens", "same", "But the others lost far more, and what you believe doesn't go by the count."),
 ("N0706_1 end", "after the readout has stopped at 46", "same", "So the folder did help: thirty has become forty-six."),
 ("N0707_1 start, end", "wide and blue on the left", "same", "But forty-six isn't enough to buy, and it isn't enough to leave."),
 ("N0707_2 word and; end of stand", "the cut to Shot K on and you stand there", "same", "It's an uncomfortable place to stand, and you stand there."),
 ("N0801_1 end", "the card insert", "N0801_2 end", "And then, the small thing. / Remember?"),
 ("N0802_1 start; N0802_2 start", "the card laid and slid back: the same frames as S02", "same", "You ask if you can take it to your own mechanic. / The seller would rather you didn't."),
 ("N0803 end; N0803_2 end", "the two bars of silence before the door", "N0803 end; N0803_4 end", "But when there's something wrong, it's about half."),
 ("N0804_1 start", "the third levelling begins", "same", "The seller is still friendly, and the folder is still full."),
 ("N0805_1 word eleven", "the readout arrives at 11", "same", "And yet forty-six has fallen all the way to eleven."),
 ("N0902_1 end", "the exposure opens", "same", "Give your eyes a moment, because what's left, however faint, is all there is."),
 ("N0903_1 start", "the voice returns over the lit river", "same", "You'd think by now you could say what's wrong with it."),
 ("N0903_2 start", "the ONE HALF rule", "N0903_3 start (N0903_2 is You can't.)", "A known fault, the likeliest, sits at forty-six, right where the sound car stood."),
 ("N0903_3 end", "the rule goes", "N0903_4 end", "That wasn't enough to buy, and it isn't enough to name the fault."),
 ("N0904_1; N0904_3, N0904_5, N0904_7 start", "the question; each strand gives up its hue on its Walk away", "same pieces; the three names are now asked", "So ask a different question: for each one, what would you do? / A known fault? / Walk away. / Hidden damage? / Walk away. / Something else? / Walk away."),
 ("N0905_2 word eighty-nine", "89 at the stones", "same", "That's eighty-nine out of a hundred, past your line of stones."),
 ("N0906_2 end", "the hold on white water", "same", "But you do know what to do about it."),
 ("N1001_1 end", "the keys are let go on the heel of keys", "same", "And so you thank them, and hold out the keys."),
 ("N1002_1 start; N1002_2 end", "the warm door has its seconds before the voice; the tiles divide", "same", "Remember the answer you kept? / This is the other side of it: what leaving costs."),
 ("N1003_2 end", "eighty-nine tiles stop", "same", "In eleven of them, the car is good, and it stays good."),
 ("N1004_1 end of car", "the shadow is passing the one house", "N1004_2 end of car (N1004_1 is Here's the hard part.)", "You were right to walk, and you may have walked away from a good car."),
 ("N1004_2 start; N1004 end", "the pull-back begins on Both are true", "N1004_3 start; N1004 end", "Both are true."),
 ("N1101_2 to N1101_5", "the four lines of the sentence set", "same pieces; N1101_1 is now the lead-in, not an attribution", "when you have eliminated the impossible, / whatever remains, / however improbable, / must be the truth."),
 ("N1102_1 start; word ruled", "the first wave: eliminated the impossible goes to embers", "same", "Only, we never ruled anything out, did we?"),
 ("N1102_2 word none", "the second wave: however improbable", "same", "All four possibilities lost lights, and none lost them all."),
 ("N1102_3 word isn't", "the third wave: must be the truth", "same", "So what remains isn't the truth."),
 ("N1104_1 end", "the pool of light is held after it", "same", "And about one time in nine, it's the car you hoped for."),
 ("N1201_2, N1201_3, N1201_4 (the three examples on their cases)", "cases 01, 03 and 09", "N1206_2, N1206_3, N1206_4", "It could be a message from your bank, / or a test result, / or a friend who's gone quiet."),
]
_by = {x[0]: x for x in L}
def _find(ptr_text):
    return any(all(part.strip().lower() in l[4].lower() for part in ptr_text.split(" / ")) for l in L)
for old, what, now, said_ in CUE_MAP:
    assert _find(said_), said_                      # every cue's words are spoken as written

WORDLESS = [{"passage": nm, "from": round(line_end(a), 2) if a else 0.0, "to": line_start(b), "seconds": round(QUIET_LEN[nm], 2)} for nm, a, b in QUIET]

js = {"voice_notes": VOICE_NOTES,
      "sequences": [{"id": sid, "title": slug, "start": START[sid], "seconds": d, **({"draft2_script_start": OLD_CLOCK[sid]} if sid in OLD_CLOCK else {"new": True})}
                    for sid, slug, d in SEQS],
      "wordless": WORDLESS,
      "cue_map": [{"draft2_pointer": a, "picture": b, "now": c, "words": d} for a, b, c, d in CUE_MAP],
      "lines": [record(*x) for x in L]}

open(os.path.join(OUT, "narration.json"), "w").write(json.dumps(js, indent=1) + "\n")
print("words", total_words, "| voice", round(SPEECH), "s | with gaps", round(SPAN), "s | total", TOTAL, "s | lines", len(L), "| sequences", len(SEQS))
for sid, slug, d in SEQS:
    print(f"  {sid}  {mmss(START[sid]):>7} to {mmss(START[sid] + d):>7}  {d:>5g} s  {slug}")
for nm in QUIET_LEN:
    print(f"  quiet {QUIET_LEN[nm]:5.1f} s  {nm}")
