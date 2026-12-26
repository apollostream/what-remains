#!/usr/bin/env python3
"""Builds shooting-script.md and narration.json from one source (draft 2).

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
    ("S01", "The kerb", 22.5),
    ("S02", "The first telling: how it felt", 67.5),
    ("S03", "The stop", 25.0),
    ("S04", "A hundred kerbs", 45.0),
    ("S05", "The price, counted", 42.5),
    ("S06", "Ten thousand", 27.5),
    ("S07", "The folder, counted", 75.0),
    ("S08", "The small thing, counted", 52.5),
    ("S09", "What remains", 85.0),
    ("S10", "A hundred endings", 60.0),
    ("S11", "Whatever remains", 55.0),
    ("S12", "Credits: the page", 47.5),
]
DUR = {a: c for a, _, c in SEQS}
START = {}
t = 0.0
for sid, _, d in SEQS:
    START[sid] = t
    t += d
TOTAL = t
assert 590 <= TOTAL <= 610, TOTAL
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
#   options: speed = the pace of the line (0.92 ordinary); breaks = {n: seconds}, a held silence after sentence n,
#            which also makes what follows a separate call;
#            cues = [(piece of the text, film time, speed)] where pieces must land on the picture.
L = [
 ("N0101",   8.0, 5.0, "plain, close, said to one person; six seconds of nothing after it",
  "You've found the car.", {}),
 ("N0102",  16.0, 2.0, "the same, lightly",
  "Look at it.", {}),

 ("N0201",  23.5, 1.0, "warm, easy, a little amused at yourself",
  "You've already decided. You only came to make sure.", {}),
 ("N0202",  29.5, 0.8, "warm, quick, one breath",
  "It's clean, the miles are low, and the seller's friendly.", {}),
 ("N0203",  36.5, 1.5, "warm, pleased",
  "And it's priced fifteen percent under the others, so you're in luck.", {}),
 ("N0204",  44.5, 0.6, "warm, reassured",
  "There's even a folder, with every service and every receipt in order. Somebody cared for this car.", {}),
 ("N0205",  52.5, 1.0, "warm, light; the last sentence thrown away, as if of no account",
  "You ask if you can take it to your own mechanic. The seller would rather you didn't. But they say it kindly, and it's a small thing.",
  {}),
 ("N0206",  65.0, 1.5, "warm, settled",
  "So you take the keys.", {}),
 ("N0207",  68.8, 2.0, "warm, unhurried; each piece lands on its own shot",
  "You drive home. You park it outside your door. You drive it to work in the rain. And you keep it for years.",
  {"cues": [("You drive home.", 68.8, 0.92), ("You park it outside your door.", 70.9, 0.92),
            ("You drive it to work in the rain.", 73.4, 0.92), ("And you keep it for years.", 77.5, 0.90)]}),
 ("N0208",  82.5, 5.0, "warm, content",
  "It feels like a good car.", {}),

 ("N0301",  97.0, 0.7, "plain, friendly, no blame; the first words after the long hold on the end card, and few of them",
  "But in that telling there's only one car.", {}),
 ("N0302", 101.2, 1.7, "direct, curious; a beat after the question",
  "Would you have bought it? Keep your answer.", {"breaks": {1: 0.7}}),
 ("N0303", 111.0, 1.5, "plain instruction, laid over the tail of the rewind",
  "Now go back to the curb.", {}),

 ("N0401", 120.0, 0.7, "plain, thinking aloud",
  "From here, this car is one of a hundred you can't tell apart: the same paint, the same miles, the same friendly seller.",
  {}),
 ("N0402", 130.0, 0.7, "plain, thinking aloud; the three kinds of wrong named lightly, each as its group lights",
  "Fifty-five of them are sound cars at a fair price, and the rest have something wrong: a fault the seller knows about, hidden damage, or something else. You're at one of these curbs, and you don't know which.", {}),
 ("N0403", 143.0, 0.8, "plain; the number said as an ordinary choice; the last sentence points at the stones, which are in the picture by then",
  "Before anything happens, decide how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. That's the line of stones.", {}),
 ("N0404", 153.0, 1.0, "letting a friend in on a trick; the second and third sentences are the rule, and the type sets with them",
  "There's just one rule. Don't ask what it means. Ask at how many curbs it would happen.", {}),

 ("N0501", 160.5, 1.5, "plain",
  "First, the price.", {}),
 ("N0502", 164.5, 3.0, "a real question, then the two counts said plainly",
  "How often is a sound car priced like that? One in five. But with something wrong, it's more than half.", {}),
 ("N0503", 181.5, 1.0, "after five seconds of dark; counts said plainly",
  "So sixty-three go dark, and you're not at any of those. Thirty-seven are left, and eleven of them are sound. That's about thirty out of a hundred.", {}),
 ("N0504", 192.0, 2.0, "plain, kind",
  "You called it luck, but luck is only eleven of these curbs. The other twenty-six have this price too.", {}),

 ("N0601", 203.0, 1.0, "plain, close",
  "One lamp isn't quite out: the counts don't come out even.", {}),
 ("N0602", 208.0, 10.0, "plain, widening; then ten seconds for the orchestra",
  "So step back, until each lamp is a hundred lights, ten thousand in all. Then let them run downhill and find their level.", {}),
 ("N0603", 226.0, 0.6, "thoughtful, a little surprised",
  "You know more than you did, and you're less sure.", {}),

 ("N0701", 230.5, 1.0, "plain",
  "Now the folder.", {}),
 ("N0702", 233.0, 1.2, "gentle, direct",
  "You wanted this to be true. Notice that, and ask anyway: at how many curbs is there a folder like this one?", {}),
 ("N0703", 244.0, 5.0, "fair, warm",
  "And here the first telling was right. Seven sound cars in ten have a folder like this, and of the others, only about one in three.", {}),
 ("N0704", 260.5, 0.9, "plain, exact",
  "A clue can only ever put lights out, so even the sound cars lose some.", {}),
 ("N0705", 267.0, 10.0, "plain; the last clause a small discovery, not sung; then the orchestra alone while the water levels",
  "But the others lose more, and what you believe doesn't go by the count. It goes by the share.", {}),
 ("N0706", 286.5, 2.0, "plain, a little lighter; after the readout has stopped",
  "Thirty out of a hundred becomes forty-six.", {}),
 ("N0707", 291.0, 3.0, "steady; the last five words arrive with the picture of the curb",
  "Forty-six isn't enough to buy, and it isn't enough to leave. It's an uncomfortable place to stand, and you stand there.",
  {}),

 ("N0801", 305.5, 0.8, "plain",
  "Then the small thing.", {}),
 ("N0802", 308.0, 2.0, "plain, no weight on it; the same words as in the first telling",
  "You ask if you can take it to your own mechanic. The seller would rather you didn't.", {}),
 ("N0803", 317.0, 13.0, "fair, even; counts said plainly; nothing is said again until nine seconds after the door",
  "Be fair: the seller of a sound car can say that. Eight out of a hundred do, but with something wrong it's about half.", {}),
 ("N0804", 341.5, 1.2, "quiet, level, no accusation",
  "The seller is still friendly, and the folder is still full.", {}),
 ("N0805", 347.5, 1.5, "plain",
  "But forty-six falls to eleven.", {}),
 ("N0806", 351.0, 1.0, "quiet",
  "It was the shortest moment of the day, and it moved you further than anything else.", {}),

 ("N0901", 358.5, 1.5, "quiet, steady, in the dark",
  "Almost all of it is dark now. But the dark isn't a warning, it's just what didn't happen.", {}),
 ("N0902", 369.5, 18.0, "quiet, then open; eighteen seconds for the orchestra after it",
  "Let your eyes adjust, because what's left is all there is.", {}),
 ("N0903", 393.0, 1.5, "plain, exact, working it out",
  "You still can't say what's wrong. A known fault is at forty-six, right where the sound car stood. That wasn't enough to buy, and it isn't enough to name the fault.", {}),
 ("N0904", 408.5, 2.0, "a list read plainly; the words Walk away are one take, used three times",
  "So ask each one: what would you do? A known fault. Walk away. Hidden damage. Walk away. Something else. Walk away.",
  {"cues": [("So ask each one: what would you do?", 408.5, 0.92),
            ("A known fault.", 411.7, 0.92), ("Walk away.", 413.5, 0.92),
            ("Hidden damage.", 414.9, 0.92), ("Walk away.", 416.7, 0.92),
            ("Something else.", 418.1, 0.92), ("Walk away.", 419.9, 0.92)]}),
 ("N0905", 423.5, 1.5, "plain, settled; begins two seconds after the light arrives",
  "Three problems, but one thing to do. That's eighty-nine out of a hundred.", {}),
 ("N0906", 430.5, 6.0, "unhurried and friendly; one thought completed",
  "You don't know what's wrong with this car. But you know what to do about it.", {"speed": 0.88}),

 ("N1001", 445.0, 4.0, "quiet, close",
  "So you hold out the keys.", {}),
 ("N1002", 452.5, 1.0, "quiet, level",
  "You kept an answer. This is what leaving costs.", {}),
 ("N1003", 458.5, 15.0, "quiet; then the strings alone",
  "Here are a hundred afternoons that went exactly like this one. In eleven of them, the car is good, and stays good.", {}),
 ("N1004", 486.5, 3.0, "level; the last three words on their own, said, not declaimed; three seconds of quiet after",
  "You were right to walk, and you may have walked away from a good car. Both are true.", {"breaks": {1: 0.8}, "speed": 0.90}),
 ("N1005", 498.0, 3.0, "quiet",
  "You'll never find out which afternoon this was.", {"speed": 0.90}),

 ("N1101", 505.0, 1.2, "the attribution plain; the quotation in four phrases, each landing with its line of type",
  "A detective in a story once said: when you have eliminated the impossible, whatever remains, however improbable, must be the truth.",
  {"cues": [("A detective in a story once said:", 505.0, 0.92),
            ("when you have eliminated the impossible,", 508.4, 0.88), ("whatever remains,", 511.8, 0.88),
            ("however improbable,", 514.1, 0.88), ("must be the truth.", 516.4, 0.88)]}),
 ("N1102", 519.5, 6.5, "plain, kind correction; ends before the title forms, and the orchestra has the title alone",
  "But none of the four was ever ruled out. Each lost lights, and none lost them all. So what remains isn't the truth. It's enough to act on.", {"speed": 0.90}),
 ("N1103", 539.0, 5.0, "calm, close",
  "You came to make sure. You leave knowing how sure you are.", {"speed": 0.90}),
 ("N1104", 551.0, 1.5, "calm, plain, no fall into sadness",
  "About one time in nine, it's the car you hoped for.", {"speed": 0.90}),

 ("N1201", 580.0, 2.0, "plain, lighter; each example lands on its own case",
  "It doesn't care what the question is. A message from your bank. A test result. A friend who has gone quiet.",
  {"cues": [("It doesn't care what the question is.", 580.0, 0.92), ("A message from your bank.", 583.5, 0.92),
            ("A test result.", 586.0, 0.92), ("A friend who has gone quiet.", 593.5, 0.92)]}),
]

VOICE_NOTES = (
 "One narrator for the whole film, second person, present tense, American, talking to one person the way a bright friend "
 "tells you about something over a drink: natural, relaxed, quick, never recited and never portentous. The cast and the "
 "speed are set in src/voice/record2.py (DIRECTOR.md ruling 22 and the owner's note after listening). Nothing is shouted, "
 "whispered, laughed or ironic. The first telling (N0201 to N0208) is the same voice mixed close with a short warm room; from "
 "N0301 on it is dry and centred. The difference is made in the mix, not by casting or by acting. "
 "RENDERING. A line is one call, so the voice carries its own flow from sentence to sentence and leaves its own short gaps; "
 "do not build silences between the sentences of a line. The calls field lists what is synthesised together. A line is split "
 "only where it has cues (each piece is its own call and starts at the film time given in at, at the speed given; the pieces "
 "of the quotation in N1101 are split at its commas) or breaks (a held silence of the given seconds after the numbered "
 "sentence; what follows is a new call). Synthesis is deterministic, so in N0904 render the words Walk away once and use that "
 "take three times: pitch and length are then identical by construction. "
 "TIMING. earliest_start is film time in seconds; a line may start later but not earlier. pause_after is the least silence before "
 "the next line. est_duration is the expected length of the line, from the measured rate of this voice: a call lasts 0.25 "
 "seconds plus its words divided by the rate, plus sentence_gap for each sentence boundary inside it; speed 0.92 is the "
 "ordinary pace and a lower figure is slower in proportion. It is a planning figure and is to be replaced by the rendered "
 "length. Lines marked with a long pause_after are followed by passages that belong to the orchestra; do not fill them. "
 "TEXT. Numbers are spelled as they are to be said. The word is curb, spoken and printed (the narrator is American: DIRECTOR.md ruling 34). "
 "The film's words for what is counted are curb, lamp and light; the word world is never spoken. No proper names are spoken; the source of the quotation in N1101 is set in "
 "type. The wording of the quotation is exact. N0802 repeats the first two sentences of N0205 word for word, over the same "
 "frames. The rule in N0404 is printed on screen as it is spoken. "
 "LISTEN CHECKS. Wording was chosen so that a recogniser returns it: ask if, not ask to (heard as asked); out of a hundred, "
 "not in a hundred (heard as and a hundred); drive home, not drive it home (heard as drive at home); hidden damage, not "
 "covered damage (heard as cover damage); hoped for, not wanted, at the end of N1104 (heard as want it). The speed, "
 "sentence_gap, est_duration, calls, breaks and cues fields are additions to the basic line record and may be ignored by a "
 "reader that does not need them."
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
assert 740 <= total_words <= 840, total_words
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
 ("S01, the car alone", "N0101", "N0102"),
 ("S05, the lamps out", "N0502", "N0503"),
 ("S06, the lights run downhill and level", "N0602", "N0603"),
 ("S07, the folder gate", "N0703", "N0704"),
 ("S07, the water levels, thirty to forty-six", "N0705", "N0706"),
 ("S08, the silence, the door, and the dark after it", "N0803", "N0804"),
 ("S09, the exposure opens", "N0902", "N0903"),
 ("S09 into S10, white water, then the keys", "N0906", "N1001"),
 ("S10, the years in the eleven tiles", "N1003", "N1004"),
 ("S11, the title and Theme Q", "N1102", "N1103"),
 ("S11, dusk to night", "N1103", "N1104"),
]
QUIET_LEN = {}
for nm, a, b in QUIET:
    QUIET_LEN[nm] = line_start(b) - line_end(a)
long_quiet = [nm for nm in QUIET_LEN if QUIET_LEN[nm] >= 10]
assert len(long_quiet) >= 4, QUIET_LEN
for nm in ("S06, the lights run downhill and level", "S07, the water levels, thirty to forty-six",
           "S09, the exposure opens", "S10, the years in the eleven tiles"):
    assert QUIET_LEN[nm] >= 10, (nm, QUIET_LEN[nm])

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
     ("fifteen percent under the others", "the listed fact"),
     ("one of a hundred you can't tell apart", "the lot is 100 kerbs including this one"),
     ("Fifty-five of them are sound cars at a fair price", "prior 55 of 100"),
     ("eighty-five out of a hundred, to buy or to leave", "the bar, 85%, which the page applies to any act. Buying stands at 55 at the start and never passes it."),
     ("One in five", "likelihood .20"),
     ("with something wrong, it's more than half", f"likelihoods .60, .55, .60, each above one half; weighted by the priors (12 + 8.25 + 6) / 45 = {fmt(others1, 1)}%"),
     ("sixty-three go dark ... Thirty-seven are left, and eleven of them are sound", f"100 - {fmt(lit[1])} = {fmt(100 - lit[1])}; {fmt(lit[1])}; 11"),
     ("That's about thirty out of a hundred", f"eleven of thirty-seven is {fmt(1100 / 37, 1)}%; exactly, 11 of 37.25, {fmt(s1[0], 1)}%, the figure N0706 starts from"),
     ("a fault the seller knows about, hidden damage, or something else", "the three kinds of wrong, in the order they light (orange 20, green 15, amber 10); the same three are named again in N0904"),
     ("That's the line of stones", "the bar of 85, drawn as the row of stones"),
     ("luck is only eleven of these curbs. The other twenty-six have this price too.", "11 sound; 12 + 8 + 6 = 26 lit kerbs that are not sound (26.25 with the quarter lamp). Every lit kerb has the low price; that is what lit means."),
     ("One lamp isn't quite out: the counts don't come out even", "15 x .55 = 8.25: a hundred cars cannot hold a quarter of a car, so one lamp stays at a quarter"),
     ("each lamp is a hundred lights, ten thousand in all", "100 lamps x 100 lights"),
     ("You know more than you did, and you're less sure",
      f"largest share falls from 55% to {fmt(s1[1])}%; entropy rises from {fmt(ent[0])} to {fmt(ent[1])} bits (then {fmt(ent[2])}, {fmt(ent[3])})"),
     ("Seven sound cars in ten have a folder like this", "likelihood .70"),
     ("of the others, only about one in three", f"weighted over the three kinds as they stand after the price: (12 x .35 + 8.25 x .40 + 6 x .25) / 26.25 = {fmt(others2, 1)}%"),
     ("A clue can only ever put lights out", "every likelihood is at most 1; no count rises at any gate"),
     ("even the sound cars lose some", "11 to 7.7 of a hundred: three in ten are lost"),
     ("But the others lose more", "26.25 to 9.0: about two in three are lost"),
     ("Thirty out of a hundred becomes forty-six", f"{fmt(s1[0])}% to {fmt(s2[0])}%"),
     ("Forty-six isn't enough to buy, and it isn't enough to leave", f"sound {fmt(s2[0])}% against 85; problems {fmt(walk[2])}% against 85"),
     ("the seller of a sound car can say that. Eight out of a hundred do", "likelihood .08, which is the chance of the refusal given a sound car, not given an honest seller"),
     ("with something wrong it's about half", f"weighted over the three kinds as they stand after the folder: (4.2 x .60 + 3.3 x .50 + 1.5 x .45) / 9.0 = {fmt(others3, 1)}%"),
     ("forty-six falls to eleven", f"{fmt(s2[0])}% to {fmt(s3[0])}%"),
     ("it moved you further than anything else",
      f"by the likelihood ratio, which is the same in any order: a car with something wrong is {fmt(lr[2], 1)} times as likely as a sound one to bring the refusal "
      f"({fmt(others3 / 100, 3)} / .08), against {fmt(lr[0], 1)} for the price ({fmt(others1 / 100, 3)} / .20) and {fmt(lr[1], 2)} for the folder ({fmt(others2 / 100, 3)} / .70)"),
     ("Almost all of it is dark now", f"{10000 - sum(specks3):,} of 10,000"),
     ("A known fault is at forty-six, right where the sound car stood", f"{fmt(s3[1])}% and {fmt(s2[0])}%"),
     ("That wasn't enough to buy, and it isn't enough to name the fault", f"the sound car's {fmt(s2[0])}% was under the bar of 85; the largest single problem is {fmt(s3[1])}%, under one half"),
     ("Three problems, but one thing to do. That's eighty-nine out of a hundred.", f"{fmt(s3[1])} + {fmt(s3[2])} + {fmt(s3[3])} = {fmt(walk[3])}%, past 85"),
     ("In eleven of them, the car is good", f"{fmt(s3[0])}% of 100 afternoons that passed all three clues, by largest remainder 11"),
     ("none of the four was ever ruled out", "the smallest likelihood is .08; none is zero"),
     ("Each lost lights, and none lost them all",
      "counts of ten thousand: sound 5,500 to 62; known fault 2,000 to 252; covered damage 1,500 to 165; something else 1,000 to 67. "
      "The sentence is about counts on purpose. In share three of the four rose (20 to 46, 15 to 30, 10 to 12), so 'each was made less likely' would be false."),
     ("About one time in nine", f"{fmt(s3[0])}%; one in nine is {fmt(100 / 9)}%"),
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
    spoken = ("fifteen percent; a hundred; fifty-five; eighty-five; one in five; sixty-three; thirty-seven; eleven; twenty-six; ten thousand; "
              "seven in ten; one in three; thirty; forty-six; eight out of a hundred; eighty-nine; one in nine")
    o.append(f"Figures spoken at least once: {spoken}. Of these the film leans on nine (15 percent, 55, 85, 63, 37, 11, 46, 8 out of a hundred, 89); "
             "the rest are said once and carried by the picture.")
    o.append("")
    o.append("### A6. Timing of the voice\n")
    o.append("The first casting was planned one call a sentence, with silences of 0.6 to 0.8 s built between sentences in the mix; the owner heard that as "
             "recitation. The recast narrator talks: a line is one call, so the voice carries its own flow and sets its own gaps. A line is split only into "
             "its cued pieces, or after a held pause (N0302 after the question, N1004 before the last three words). "
             f"Measured on the recording (src/voice/timing2.json): about {RATE:g} words a second inside a call at the ordinary pace, and about {GAP:g} s "
             f"between the sentences of a call. A call is taken to last 0.25 s + words / {RATE:g} (the second term scales with 0.92 / speed) + {GAP:g} s for each "
             "sentence boundary inside it. The build checks, for every line, that start + length + pause_after is not later than the next line's start, "
             "and that the line ends inside its sequence.\n")
    o.append(f"- Words: {total_words}. Lines: {len(L)}.")
    o.append(f"- Voice sounding: {SPEECH:.0f} s of {TOTAL:g} ({100 * SPEECH / TOTAL:.0f}%). Lines with their built gaps: {SPAN:.0f} s ({100 * SPAN / TOTAL:.0f}%).")
    o.append("- Passages with no voice, from the end of one line to the start of the next:\n")
    o.append("| Passage | From | To | Seconds |")
    o.append("|---|---|---|---|")
    for nm, a, b in QUIET:
        o.append(f"| {nm} | {line_end(a):.1f} | {line_start(b):.1f} | {QUIET_LEN[nm]:.1f} |")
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
    doc = doc.replace(f"«HEAD {sid}»", f"## {sid}. {slug}\n\n**Start {mmss(st)} ({st:g} s). Duration {d:g} s. "
                      f"Bars {int(round(st / 2.5)) + 1} to {int(round((st + d) / 2.5))}.**")
left = re.findall(r"«[^»]*»", doc)
assert not left, left
# figures that must not appear in the script
assert "55  16" not in doc and "11 / 46 / 30 / 12" not in doc and "nearly whole" not in doc
open(os.path.join(OUT, "shooting-script.md"), "w").write(doc)

def record(lid, st, pa, dl, tx, opt):
    r = {"id": lid, "seq": seq_of(lid), "text": tx, "earliest_start": st, "pause_after": pa, "delivery": dl}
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

js = {"voice_notes": VOICE_NOTES, "lines": [record(*x) for x in L]}
open(os.path.join(OUT, "narration.json"), "w").write(json.dumps(js, indent=1) + "\n")
print("words", total_words, "| voice", round(SPEECH), "s | with gaps", round(SPAN), "s | total", TOTAL, "s | lines", len(L), "| sequences", len(SEQS))
for sid, slug, d in SEQS:
    print(f"  {sid}  {mmss(START[sid]):>7} to {mmss(START[sid] + d):>7}  {d:>5g} s  {slug}")
for nm in QUIET_LEN:
    print(f"  quiet {QUIET_LEN[nm]:5.1f} s  {nm}")
