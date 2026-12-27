"""Record the storyteller narration (DIRECTOR.md ruling 43), directed for melody and dynamics. Writes out/vo4/.

Run from video/feature/:
    out/venv/bin/python src/voice/record4.py --seq S02 [S03 ...]   take the lines of those sequences (all their takes)
    out/venv/bin/python src/voice/record4.py --assemble            choose nothing new: level, write lines/, pieces/, lines.json
    out/venv/bin/python src/voice/record4.py --table               the takes of every line and which was kept, as text
    out/venv/bin/python src/voice/record4.py --qc                  the files as they lie on disk, heard again: out/vo4/qc.json

Reads   script/narration.json
Writes  out/vo4/takes/<seq>.json, <id>.npy   every take that was measured, and the samples of the one kept
        out/vo4/lines/<id>.wav               48 kHz mono 24 bit, dry: the whole line as it was said
        out/vo4/pieces/<id>_c<n>.wav         the cued pieces of a line, cut and faded (the same samples place.py cuts)
        out/vo4/lines.json                   record3.py's document (per-word times, sentences, pieces, cut points, checks)
                                             plus, per line, the takes that were considered and why this one was kept
        out/vo4/placement.first.json         each line at the script's earliest_start: a start for the editor
out/vo3/ is not touched.

The cast, the style-row policy, the pronunciation fixes, the engineer, the checker and the cutter are those of
record (record2.py and record3.py, out/vo3/). What is new here is direction:

  TAKES. Every line is said several ways and one is kept:
    * the script's punctuation, and other punctuations of the same words (variants(): colons as dashes, the last
      comma as an ellipsis so the landing is waited for, the inner full stops as semicolons so the voice carries on
      instead of closing, an opener's comma dropped; and HAND, written line by line where the delivery note asks for
      something the general ones do not give);
    * the script's punctuation at the line's directed speed and 0.02 either side, the others at the directed speed;
    * and in one call with its neighbours (two or three lines together) where they are one passage: the same speed,
      no cue or held pause in any of them, and no more than a second between them in the script. The line is then cut
      out of the call at the pause the voice left (a true silence of JOINT_PAUSE or more, found on the waveform), so
      it starts where the voice had got to and not from a reset.
  A take is a candidate only if it passes every check of record3.py: a recogniser returns exactly the script's
  words, the median pitch is in the voice's band, nothing is clipped or cut off, no breath after the last sound,
  and a cued line divides into its pieces at pauses with each piece heard as its words.
  Of the candidates the one kept has the highest score():
      pitch movement: the mean, over its sentences (or cued pieces), of the 5th to 95th percentile range of the pitch
      in the first three quarters of each (measure2.py's "body range": the tune before the final fall, so that a
      deeper fall at the end does not count as more melody), in semitones
      - 4 x the share of its sentences (or cued pieces) that end 5 st or more under their own median (deep falls)
      + 2 x the share of its questions that end above where they were (rises)
      - 1.5 x the likeness of consecutive sentences' pitch contours (their mean correlation, where positive)
      - a penalty for pitch-tracker jumps (a wide range made of octave errors is not melody)
      + 6 x, in a line with cues or a held pause, the share of its piece boundaries at which the voice itself stopped
        for SEP_GAP or more (the editor pulls these pieces apart onto picture cues: a piece said in one breath with
        the one before it cannot be moved without sounding cut)
  and, going through a sequence in order, a take that ends on a deep fall loses AGAIN if the line kept before it
  ended on one too (the script: two lines in a row should not end on the same deep fall), and a take that only the
  second recogniser heard as the script's words loses ONE_EAR against one both heard.
  These are measure2.py's measures. Nobody on the crew can hear: the choice is by measurement.

  SPEED. The script gives each line a speed: 0.92 ordinary, 0.95 to 0.96 asides, 0.88 to 0.90 landings. vo3 said the
  body at 0.85 of the model's scale; that is the script's 0.92 here, and the others are in proportion (0.96 -> 0.89,
  0.88 -> 0.81). On top of that the voice director's pace (PACE_SEQ, PACE below): the quiet end of the film a little
  slower as vo3 had it, brisk turns and asides a little quicker, quiet lines a little slower. All inside 0.80 to 0.92.

  LEVEL. vo3 set every clip to exactly -23 LUFS. Here a clip keeps the level the model gave it relative to the
  others, held inside LEVEL_BAND either side of the target (-25 LUFS): louder lines stay a little louder.
"""
import json
import os
import re
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import record3 as R3  # noqa: E402

R = R3.R
A = None            # casting/audition2.py, imported on first use (it is slow to import)
ROOT = R.ROOT
SR = R.SR
OUT = os.path.join(ROOT, "out", "vo4")
LINES = os.path.join(OUT, "lines")
PIECES = os.path.join(OUT, "pieces")
TAKES = os.path.join(OUT, "takes")
CACHE = os.path.join(OUT, "cache")

SPEED_REF = 0.85              # the model speed of the script's 0.92 (vo3's body speed)
SPEED_MIN, SPEED_MAX = 0.80, 0.92
OFFSETS = [0.0, 0.02, -0.02]
JOINT_PAUSE = 0.18            # s of true silence between two lines of one call before they may be cut apart
JOINT_GAP = 1.0               # the script's pause_after at or under which neighbours are one passage
JOINT_TOKENS = 480            # the model takes 510 phoneme tokens a call
LEVEL_BAND = 0.75             # LU either side of the target a clip may keep of its own level
TARGET_DRY_LUFS = -25.0       # vo3 had -23; a clip may now sit 0.75 LU over the target, and the peakiest must stay under -1 dBFS
OPENERS = ("So", "Now", "Well", "Oh", "And", "But", "No", "Only")

# Phonemes put right on every punctuation of a line: id -> [(from, to)], with the reason.
# N0101: at this pace the 've of You've is not heard by either recogniser ("you found the car"); vo3 held the v.
PH_PATCH = {"N0101": [("juːv ", "juːvv ")]}
Q_WEIGHT = 2.0                # score for a line all of whose questions rise (ruling 43: questions that rise)
ALIKE = 1.5                   # taken off for consecutive sentences with the same tune (x their contours' correlation)
ONE_EAR = 1.5                 # taken off a take only the second recogniser heard right (the first heard another word)
AGAIN = 1.5                   # taken off a take that ends on a deep fall when the line before it, as kept, did too
SEP_GAP = 0.15                # s: a cued piece the voice paused this long before can be put on its own picture cue

# Punctuations written for one line: id -> [(text sent, why)]. The script's words are unchanged.
HAND = {
    "N0101": [("Here it is… You've found the car.", "the car waited for"), ("Here it is — you've found the car.", "one breath")],
    "N0001": [("That's Sherlock Holmes — and doesn't he make it sound easy? The trouble is: most days, you can't rule anything out. Not completely.",
               "the name set off, the trouble announced, and Not completely thrown away as its own small sentence")],
    "N0002": [("What you've got instead is a handful of explanations, a few clues — and a decision to make, before you can be sure. So… how do you think, then? "
               "That's what this film is about; and it starts — of all places — with a used car.", "the question waited for; of all places set off as the smile")],
    "N0202": [("Well — why wouldn't you? It's clean, the miles are low… and the seller couldn't be nicer.", "the third of the list waited for")],
    "N0203": [("And the price…? Fifteen percent, under everything else you've seen. You can't believe your luck.", "the question held")],
    "N0205": [("You ask if you can take it to your own mechanic — the seller would rather you didn't. But they say it kindly, and it's such a small thing.",
               "the ask and its answer in one breath, so neither is closed with weight")],
    "N0302": [("So — honestly — would you have bought it? Keep your answer.", "honestly as an aside between dashes")],
    "N0404": [("From here on, there's just one rule: don't ask what it means. Ask… at how many curbs it would happen.",
               "the rule announced by a colon; the second half waited for")],
    "N0502": [("How often does a perfectly sound car get priced like that? One time in five. But a car with something wrong…? More than half the time.",
               "the second question held open before its answer")],
    "N0603": [("Funny thing — you know more than you did… and you're less sure.", "the turn waited for")],
    "N0704": [("Did you see that? A clue can only ever put lights out — so even the sound cars lost some.", "the consequence on a dash")],
    "N0806": [("Think about that. The shortest moment of the whole afternoon — one polite little no — moved you further than anything else.",
               "the aside between dashes")],
    "N0904": [("So ask a different question: for each one, what would you do? A known fault? — Walk away. — Hidden damage? — Walk away. — Something else? — Walk away.",
               "vo3's dashes, which made three pairs of it, with the script's new question marks"),
              ("So ask a different question — for each one, what would you do? A known fault…? Walk away. Hidden damage…? Walk away. Something else…? Walk away.",
               "each name held open, then answered"),
              ("So ask a different question: for each one, what would you do? A known fault? … Walk away. … Hidden damage? … Walk away. … Something else? … Walk away.",
               "a beat between every name and its answer"),
              ("So ask a different question: for each one, what would you do? — A known fault? — Walk away. — Hidden damage? — Walk away. — Something else? — Walk away.",
               "a dash between every name and its answer")],
    "N1004": [("Here's the hard part. You were right to walk — and you may have walked away from a good car. Both are true.", "the turn on a dash")],
    "N1101": [("Which brings us back to where we began: “when you have eliminated the impossible, whatever remains, however improbable, must be the truth.”",
               "quoted")],
    "N0502": [("How often does a perfectly sound car get priced like that? One time in five — but a car with something wrong? More than half the time.",
               "the two answers joined by a dash, so the first is not closed"),
              ("How often does a perfectly sound car get priced like that? One time in five, but a car with something wrong? More than half the time.",
               "the two answers joined by a comma")],
    "N0503": [("Sixty-three just went dark: those are the curbs where this price doesn't happen, so you're not at any of them. That leaves thirty-seven — "
               "only eleven of them are sound, which comes to about thirty out of a hundred.", "the count and its reason joined; thirty-seven carried into eleven")],
    "N0803": [("Now — be fair: the seller of a sound car might say that too; people are busy. Eight out of a hundred do — but when there's something wrong, it's about half.",
               "the aside set off; the two rates as one sentence that turns on but")],
    "N0903": [("You'd think by now you could say what's wrong with it — you can't. A known fault — the likeliest — sits at forty-six, right where the sound car stood; "
               "that wasn't enough to buy, and it isn't enough to name the fault.", "You can't as the quick answer; the likeliest as an aside")],
    "N1103": [("You came out here to make sure. Instead… you leave knowing how sure you are.", "the turn waited for")],
    "N1104": [("And about one time in nine… it's the car you hoped for.", "the last line waited for")],
    "N1207": [("Whatever you're wondering about: put in what could be true, add the clues as they come — and see what remains. Go on… ask it something.",
               "the invitation waited for")],
}


# The voice director's pace, on top of the script's speed: model-speed offsets by passage and by line, each from the
# line's delivery note in script/narration.json. The script marks only twelve lines off 0.92; said so, the lines of
# this recording differed less in pace than vo3's did. Asides and brisk turns a little quicker, quiet and landing
# lines a little slower; S10 and S11 are the quiet part of the film (vo3 said them at 0.82).
PACE_SEQ = {"S10": -0.01, "S11": -0.01, "S12": 0.01}
PACE = {"N0101": (-0.03, "close, quiet"), "N0303": (0.03, "brisk, inviting"), "N0401": (0.03, "the three sames tick off quicker and lighter"),
        "N0404": (-0.03, "the rule, said slower and evenly"), "N0501": (0.02, "rolling up the sleeves"),
        "N0503": (-0.02, "after five seconds of dark, quietly"), "N0504": (0.02, "dry, thrown away"), "N0601": (0.02, "an aside, quick, amused"),
        "N0603": (-0.02, "comes down slowly"), "N0701": (0.03, "brisk, turning the page"), "N0704": (0.02, "did you see that, quick and up"),
        "N0706": (0.03, "pleased, lighter"), "N0707": (-0.02, "steadying; the second sentence slow"), "N0801": (0.03, "almost offhand"),
        "N0901": (-0.02, "quiet, steady, in the dark"), "N0902": (-0.03, "quieter still"), "N0905": (0.02, "almost amused at how simple it is"),
        "N1001": (-0.01, "quiet, close"), "N1003": (-0.01, "the second sentence slower, tenderly"), "N1203": (0.02, "easy, tapping lightly"),
        "N1206": (0.02, "the turn outward, lighter and quicker"), "N1207": (-0.02, "one long easy sentence that slows")}


def directed(line):
    """The model speed a line is directed at: the script's speed on vo3's scale, plus the passage's and the line's pace."""
    return SPEED_REF * line["speed"] / 0.92 + PACE_SEQ.get(line["seq"], 0.0) + PACE.get(line["id"], (0.0,))[0]


def model_speed(line, dv=0.0):
    return round(float(min(SPEED_MAX, max(SPEED_MIN, directed(line) + dv))), 3)


def variants(line):
    """[(text sent to the model, what it is)]: the same words, punctuated several ways."""
    t = line["text"]
    out = [(t, "as written")]
    if ": " in t:
        out.append((t.replace(": ", " — "), "colons as dashes"))
    sents = R.split_sentences(t)
    if ", " in sents[-1] and "cues" not in line:
        i = sents[-1].rfind(", ")
        out.append((" ".join(sents[:-1] + [sents[-1][:i] + "… " + sents[-1][i + 2:]]), "the last comma as an ellipsis"))
    if len(sents) > 1 and "cues" not in line and "breaks" not in line:
        s2 = [s[:-1] + ";" if s.endswith(".") and k < len(sents) - 1 else s for k, s in enumerate(sents)]
        if s2 != sents:
            out.append((" ".join(s2[:-1] + [s2[-1]]), "inner full stops as semicolons"))
    m = re.match(r"(%s), " % "|".join(OPENERS), t)
    if m:
        out.append((m.group(1) + " " + t[m.end():], "the opener's comma dropped"))
    if "cues" in line:          # a piece that ends on a comma is to be left in the air AND cut onto its own picture cue:
        ps = [c["text"] for c in line["cues"]]      # the comma as something the voice stops at
        for mark, name in (("…", "an ellipsis"), (" —", "a dash"), (";", "a semicolon")):
            s2 = " ".join(p[:-1] + mark if p.endswith(",") and k < len(ps) - 1 else p for k, p in enumerate(ps))
            if s2 != t:
                out.append((s2, f"the comma that ends a cued piece as {name}"))
        s2 = " ".join(p + " …" if k < len(ps) - 1 else p for k, p in enumerate(ps))
        out.append((s2, "a beat (an ellipsis) after every cued piece"))
    out += HAND.get(line["id"], [])
    seen, uniq = set(), []
    for s, why in out:
        if s not in seen:
            seen.add(s)
            uniq.append((s, why))
    return uniq


def to_say(booth, line, say):
    """What is sent to the model: the text, or its phonemes with the line's PH_PATCH applied."""
    if line["id"] not in PH_PATCH or say.startswith("ph:"):
        return say
    ph = booth.phonemes(say)
    for a, b in PH_PATCH[line["id"]]:
        ph = ph.replace(a, b)
    return "ph:" + ph


# ---------------------------------------------------------------- measuring a take

def _a():
    global A
    if A is None:
        sys.path.insert(0, os.path.join(ROOT, "casting"))
        import audition2
        A = audition2
    return A


def units_for_tune(line, y, lay):
    """[(text, from s, to s)]: the cued pieces of a cued line, otherwise its sentences (as measure3.py takes them)."""
    sents, pieces, cuts, words = lay
    if "cues" in line and len(pieces) > 1:
        return [(p["text"], p["onset"], p["offset"]) for p in pieces]
    return R.sentence_spans(y, line["text"], words)


def tune(line, y, lay):
    """The measures a take is chosen by, and its score."""
    a = _a()
    whole = a.sentence_measures(y, line["text"])
    per = [(t, a.sentence_measures(y[int(s * SR):int(e * SR)], t)) for t, s, e in units_for_tune(line, y, lay)]
    land = [m["landing_st"] for t, m in per if "landing_st" in m and m["syl"] >= 3]
    qs = [m for t, m in per if t.rstrip("”\"").endswith("?") and "end_move_st" in m]
    rises = sum(1 for m in qs if m["end_move_st"] > 0.5 or m["landing_st"] > 0)
    deep = sum(1 for v in land if v <= -5)
    bodies = [m["body_range_st"] for t, m in per if "body_range_st" in m and m["syl"] >= 4]
    ups = [m["up_st"] for t, m in per if "up_st" in m and m["syl"] >= 4]
    out = {"range_st": round(whole.get("range_st", 0.0), 2), "body_range_st": round(whole.get("body_range_st", 0.0), 2),
           "movement_st": round(float(np.mean(bodies)) if bodies else whole.get("body_range_st", 0.0), 2),
           "reach_up_st": round(float(np.mean(ups)) if ups else whole.get("up_st", 0.0), 2),
           "accents_per_s": round(whole.get("accents", 0) / whole["dur"], 2), "vel_st_s": round(whole.get("vel_st_s", 0.0), 1),
           "emod_db": round(whole.get("emod_db", 0.0), 2), "jumps_pct": round(100 * whole.get("jumps", 0.0), 2),
           "units": len(per), "landings": [round(v, 1) for v in land], "deep_falls": deep,
           "final_landing_st": round(land[-1], 1) if land else None,
           "questions": len(qs), "questions_rising": rises, "f0_med_hz": round(whole.get("f0_med", 0.0), 1)}
    pieces = lay[1]
    if len(pieces) > 1:      # a line the editor will pull apart: how many of its pieces the voice itself set apart
        own = [p["cut_before"] == "pause" and p["natural_gap_before"] >= SEP_GAP for p in pieces[1:]]
        out["pieces_set_apart"], out["piece_boundaries"] = int(sum(own)), len(own)
        out["piece_gaps_s"] = [p["natural_gap_before"] for p in pieces[1:]]
    sep = out["pieces_set_apart"] / out["piece_boundaries"] if len(pieces) > 1 else 0.0
    cs = [m["contour"] for t, m in per if "contour" in m]
    out["alike_r"] = round(float(np.mean([np.corrcoef(a_, b_)[0, 1] for a_, b_ in zip(cs[:-1], cs[1:])])), 2) if len(cs) > 1 else None
    out["score"] = round(out["movement_st"] - ALIKE * max(0.0, out["alike_r"] or 0.0) - 4.0 * (deep / len(land) if land else 0) + Q_WEIGHT * (rises / len(qs) if qs else 0)
                         - 0.5 * max(0.0, out["jumps_pct"] - 3.0) + 6.0 * sep, 2)
    return out


def evaluate(two, line, y, ph, eng):
    """record3.record_line's checks on one finished clip. Returns (measures, failures, words, recogniser, layout)."""
    text = line["text"]
    m, fails = R.check(two, y, text, ph, eng, R.BAND)
    words, by = R3.word_times(two, y, text)
    lay = None
    if words is None:
        fails.append("neither recogniser's word times match the script's words")
    else:
        lay = R3.lay_out(line, y, words, lambda x: [R.norm_words(R.hear(a, x)) for a in two])
        sents, pieces, cuts, _ = lay
        if len(pieces) > 1:
            for p, x in zip(pieces, R3.piece_audio(y, pieces, cuts)):
                h = R.hear(two[0], x)
                ok = R.norm_words(h) == R.norm_words(p["text"])
                if not ok:
                    h2 = R.hear(two[1], x)
                    ok = R.norm_words(h2) == R.norm_words(p["text"])
                    h = f"{h} (base.en), {h2} (small.en)"
                p["heard"] = h
                if not ok:
                    fails.append(f"piece {p['id']} heard '{h}'")
            if not all(c["checked_by_ear"] for c in cuts if c["between_pieces"]):
                fails.append("the voice left no set of pauses that divides the line into its pieces")
    return m, list(dict.fromkeys(fails)), words, by, lay


def solo_takes(booth, two, line):
    out = []
    for nv, (say, why) in enumerate(variants(line)):
        for dv in (OFFSETS if nv == 0 else OFFSETS[:2] if "cues" in line else OFFSETS[:1]):
            sp = model_speed(line, dv)
            if any(c["say"] == say and c["speed"] == sp for c in out):
                continue
            raw, ph = booth.raw(to_say(booth, line, say), sp)
            got = None
            for alt in (False, True):
                y, eng = R.engineer(raw, ph, alt)
                if alt and eng["tail"] == got[1]["tail"]:
                    continue
                m, fails, words, by, lay = evaluate(two, line, y, ph, eng)
                if got is None or not fails:
                    got = (y, eng, m, fails, words, by, lay, alt)
                if not fails:
                    break
            y, eng, m, fails, words, by, lay, alt = got
            c = {"say": say, "why": why, "speed": sp, "context": "alone", "phonemes": ph, "passed": not fails, "fails": fails,
                 "ended_a_run_earlier": alt, "word_times_from": by, **m}
            if lay is not None:
                c["tune"] = tune(line, y, lay)
            c["_y"], c["_words"], c["_lay"] = y, words, lay
            out.append(c)
    return out


def edge_db(y):
    n = int(SR * 0.004)
    return float(20 * np.log10(max(np.abs(y[:n]).max(), np.abs(y[-n:]).max()) / np.abs(y).max() + 1e-12))


def joint_takes(booth, two, group, says=None, label=""):
    """The lines of `group` said in one call and cut apart at the pauses between them. {line id: candidate}."""
    sp = model_speed(group[0])
    say = " ".join(says or [l["text"] for l in group])
    text = " ".join(l["text"] for l in group)
    try:
        if len(booth.k.tokenizer.tokenize(booth.phonemes(say))) > JOINT_TOKENS:
            return {}
    except ValueError:        # longer than the model takes in one call
        return {}
    raw, ph = booth.raw(say, sp)
    y, eng = R.engineer(raw, ph)
    words, by = R3.word_times(two, y, text)
    if words is None:
        return {}
    cuts, i = [], 0
    for l in group[:-1]:
        i += len(re.findall(R3.WORD, l["text"]))
        c = R3.find_cut(y, words[i - 1][2], words[i][1])
        if c["kind"] != "pause" or c["quiet_to"] - c["quiet_from"] < JOINT_PAUSE:
            return {}
        cuts.append(c)
    out = {}
    ids = "+".join(l["id"] for l in group)
    for k, l in enumerate(group):
        a = 0.0 if k == 0 else cuts[k - 1]["in"]
        b = len(y) / SR if k == len(group) - 1 else cuts[k]["out"]
        x = R3.slice_piece(y, a, b, R3.fades_of(cuts[k - 1])[0] if k else 0, R3.fades_of(cuts[k])[1] if k < len(group) - 1 else 0)
        e = dict(eng)
        e["edge_db"] = round(edge_db(x), 1)
        if k < len(group) - 1:
            e["tail"] = "cut at the pause the voice left before the next line"
        lph = booth.phonemes(l["text"])
        m, fails, w, wby, lay = evaluate(two, l, x, lph, e)
        c = {"say": say, "why": f"one call with its neighbours{label}", "speed": sp, "context": ids, "phonemes": ph, "passed": not fails,
             "fails": fails, "ended_a_run_earlier": False, "word_times_from": wby,
             "pause_before_s": None if k == 0 else round(cuts[k - 1]["quiet_to"] - cuts[k - 1]["quiet_from"], 3),
             "pause_after_s": None if k == len(group) - 1 else round(cuts[k]["quiet_to"] - cuts[k]["quiet_from"], 3), **m}
        if lay is not None:
            c["tune"] = tune(l, x, lay)
        c["_y"], c["_words"], c["_lay"] = x, w, lay
        out[l["id"]] = c
    return out


def groups_of(lines):
    """Runs of two or three neighbouring lines that are one passage."""
    ok = lambda a, b: (a["seq"] == b["seq"] and a["pause_after"] <= JOINT_GAP and model_speed(a) == model_speed(b)
                       and not any(k in l for l in (a, b) for k in ("cues", "breaks")))
    out = []
    for i in range(len(lines) - 1):
        if ok(lines[i], lines[i + 1]):
            out.append(lines[i:i + 2])
            if i + 2 < len(lines) and ok(lines[i + 1], lines[i + 2]):
                out.append(lines[i:i + 3])
    return out


def public(c):
    return {k: v for k, v in c.items() if not k.startswith("_")}


def record_seq(seq, booth, two):
    script = json.load(open(R.SCRIPT))
    lines = [l for l in script["lines"] if l["seq"] == seq]
    cands = {}
    for l in lines:
        cands[l["id"]] = solo_takes(booth, two, l)
        json.dump(R._HEARD, open(os.path.join(R.CACHE, "heard.json"), "w"))
        json.dump(R3._WORDS, open(os.path.join(R3.CACHE, "words3.json"), "w"))
    for g in groups_of(lines):
        for lid, c in joint_takes(booth, two, g).items():
            cands[lid].append(c)
        # and with each line's best punctuation so far, if that is not the script's
        best = []
        for l in g:
            ok = [c for c in cands[l["id"]] if c["passed"] and c["context"] == "alone"]
            best.append(max(ok, key=lambda c: c["tune"]["score"])["say"] if ok else l["text"])
        if best != [l["text"] for l in g] and not any(s.startswith("ph:") for s in best):
            for lid, c in joint_takes(booth, two, g, best, ", each as it scored best alone").items():
                cands[lid].append(c)
    os.makedirs(TAKES, exist_ok=True)
    doc = {}
    before_deep = False
    for l in lines:
        cs = cands[l["id"]]
        ok = [c for c in cs if c["passed"]]
        ends_deep = lambda c: c["tune"]["final_landing_st"] is not None and c["tune"]["final_landing_st"] <= -5
        if ok:
            for c in ok:
                c["tune"]["score_in_place"] = round(c["tune"]["score"] - (AGAIN if before_deep and ends_deep(c) else 0)
                                                    - (ONE_EAR if c.get("recogniser") != "base.en" else 0), 2)
            keep = max(ok, key=lambda c: c["tune"]["score_in_place"])
        else:     # nothing passed: the take with the fewest failures that at least has word times
            withlay = [c for c in cs if c["_lay"] is not None] or cs
            keep = min(withlay, key=lambda c: len(c["fails"]))
        keep["kept"] = True
        before_deep = "tune" in keep and ends_deep(keep)
        np.save(os.path.join(TAKES, l["id"] + ".npy"), keep["_y"])
        sents, pieces, cuts, words = keep["_lay"] if keep["_lay"] is not None else R3.lay_out(l, keep["_y"], R.word_times(two[1], keep["_y"], l["text"])[0])
        doc[l["id"]] = {"kept": public(keep), "words": words, "sentences": sents, "pieces": pieces, "cuts": cuts,
                        "takes": [{k: c.get(k) for k in ("say", "why", "speed", "context", "passed", "fails", "tune", "dur", "heard", "kept")}
                                  for c in cs]}
        t = keep.get("tune", {})
        print(f"{l['id']} {'ok  ' if keep['passed'] else 'FAIL'} {len(ok)}/{len(cs)} pass | kept {keep['speed']:.2f} {keep['context']:<18} "
              f"move {t.get('movement_st')} range {t.get('range_st')} deep {t.get('deep_falls')}/{t.get('units')} q {t.get('questions_rising')}/{t.get('questions')} "
              f"score {t.get('score')} | {keep['why']}" + ("" if keep["passed"] else "  << " + "; ".join(keep["fails"])), flush=True)
    json.dump(doc, open(os.path.join(TAKES, seq + ".json"), "w"), indent=1, ensure_ascii=False, default=float)
    json.dump(R._HEARD, open(os.path.join(R.CACHE, "heard.json"), "w"))
    json.dump(R3._WORDS, open(os.path.join(R3.CACHE, "words3.json"), "w"))


# ---------------------------------------------------------------- assembling

def lufs_of(y):
    return float(R3.METER.integrated_loudness(np.concatenate([y.astype(np.float64), np.zeros(SR // 2)])))


def assemble():
    script = json.load(open(R.SCRIPT))
    for d in (LINES, PIECES):
        os.makedirs(d, exist_ok=True)
        for f in os.listdir(d):
            os.remove(os.path.join(d, f))
    takes = {}
    for seq in dict.fromkeys(l["seq"] for l in script["lines"]):
        takes.update(json.load(open(os.path.join(TAKES, seq + ".json"))))
    audio = {l["id"]: np.load(os.path.join(TAKES, l["id"] + ".npy")) for l in script["lines"]}
    raw = {i: lufs_of(y) for i, y in audio.items()}
    mid = float(np.median(list(raw.values())))
    out = []
    for line in script["lines"]:
        t = takes[line["id"]]
        k = t["kept"]
        assert t["sentences"] and " ".join(s["text"] for s in t["sentences"]) == line["text"], f"{line['id']}: the script changed since this line was recorded"
        y = audio[line["id"]].astype(np.float64)
        want = TARGET_DRY_LUFS + float(np.clip(raw[line["id"]] - mid, -LEVEL_BAND, LEVEL_BAND))
        g = want - raw[line["id"]]
        y = (y * 10 ** (g / 20)).astype(np.float32)
        rec = {"id": line["id"], "seq": line["seq"], "text": line["text"], "say": k["say"], "say_why": k["why"], "context": k["context"],
               "phonemes": k["phonemes"], "speed": k["speed"], "directed_speed": model_speed(line), "script_speed": line["speed"],
               "pace_note": PACE.get(line["id"], (0, None))[1],
               "passed": k["passed"], "fails": k["fails"], "word_times_from": k["word_times_from"],
               **{f: k.get(f) for f in ("tail", "model_head_ms", "model_tail_ms", "edge_db", "heard", "heard_small", "recogniser", "f0_med_hz",
                                        "f0_last_hz", "syl", "syl_per_s", "tail_noise_db", "tail_noise_ms", "rms_dbfs")},
               "tune": k.get("tune"), "takes": t["takes"],
               "duration": round(len(y) / SR, 3), "words": t["words"], "word_times_exact": k["word_times_from"] is not None,
               "sentences": t["sentences"], "pieces": t["pieces"], "cuts": t["cuts"], "earliest_start": line["earliest_start"],
               "pause_after": line["pause_after"], "delivery": line.get("delivery"),
               "file": f"lines/{line['id']}.wav", "model_lufs": round(raw[line["id"]], 2), "gain_db": round(g, 2),
               "lufs": round(want, 2), "peak_dbfs": round(float(20 * np.log10(np.abs(y).max())), 2)}
        sf.write(os.path.join(LINES, line["id"] + ".wav"), y, SR, subtype="PCM_24")
        if len(rec["pieces"]) > 1:
            for p, x in zip(rec["pieces"], R3.piece_audio(y, rec["pieces"], rec["cuts"])):
                p["file"] = f"pieces/{p['id']}.wav"
                sf.write(os.path.join(PIECES, p["id"] + ".wav"), x, SR, subtype="PCM_24")
        out.append(rec)
    assert max(r["peak_dbfs"] for r in out) < -1.0, "a line clip peaks above -1 dBFS"
    nwords = sum(len(r["words"]) for r in out)
    speaking = sum(s["end"] - s["start"] for r in out for s in r["sentences"])
    doc = {"cast": R.CAST, "row": R.ROW, "lang": R.LANG, "sample_rate": SR,
           "speed_body": SPEED_REF, "speed_quiet": SPEED_REF + PACE_SEQ["S10"], "speed_reference": SPEED_REF,
           "speed_rule": "model speed = 0.85 x script speed / 0.92, plus the voice director's pace for the passage and the line "
                         "(record4.py PACE_SEQ, PACE), and a take may be 0.02 either side; kept inside 0.80 to 0.92",
           "target_dry_lufs": TARGET_DRY_LUFS, "level_rule": f"a clip keeps its own level against the median clip, within {LEVEL_BAND} LU either side of the target",
           "model_lufs_median": round(mid, 2),
           "recogniser": "faster-whisper base.en, then small.en on a miss; word times from small.en (base.en if small.en's words differ)",
           "how_to_read": "As out/vo3/lines.json. Times are seconds from the start of the line's clip. words: [word, start, end], from the "
                          "recogniser (good to about 0.1 s) except at sentence edges, which are the silence found on the waveform. "
                          "pieces: what place.py can put down separately; from..to is what is cut from the clip (faded), onset..offset "
                          "is where the piece sounds. cuts: every sentence boundary; kind pause = true silence. takes: every way the "
                          "line was said, with the measures it was chosen by (record4.py score()); context names the lines it was "
                          "said in one call with, or alone.",
           "summary": {"lines": len(out), "words": nwords, "seconds_of_clips": round(sum(r["duration"] for r in out), 2),
                       "seconds_speaking": round(speaking, 2), "words_per_minute_while_speaking": round(nwords / speaking * 60, 1),
                       "failing": [r["id"] for r in out if not r["passed"]],
                       "takes_measured": sum(len(r["takes"]) for r in out), "takes_passing": sum(sum(1 for t in r["takes"] if t["passed"]) for r in out),
                       "kept_from_a_call_with_neighbours": [r["id"] for r in out if r["context"] != "alone"],
                       "kept_with_other_punctuation": [r["id"] for r in out if r["context"] == "alone" and r["say_why"] != "as written"],
                       "kept_off_directed_speed": [r["id"] for r in out if abs(r["speed"] - r["directed_speed"]) > 0.005]},
           "lines": out}
    json.dump(doc, open(os.path.join(OUT, "lines.json"), "w"), indent=1, ensure_ascii=False, default=float)
    pl = R3.first_placement(doc)
    pl["about"] = pl["about"].replace("record3.py", "record4.py").replace("out/vo3", "out/vo4")
    json.dump(pl, open(os.path.join(OUT, "placement.first.json"), "w"), indent=1, ensure_ascii=False)
    print(json.dumps(doc["summary"], indent=1, ensure_ascii=False))
    for n in pl["notes"]:
        print(n)


def table():
    script = json.load(open(R.SCRIPT))
    for seq in dict.fromkeys(l["seq"] for l in script["lines"]):
        fp = os.path.join(TAKES, seq + ".json")
        if not os.path.exists(fp):
            continue
        for lid, t in json.load(open(fp)).items():
            print(lid)
            for c in t["takes"]:
                tu = c.get("tune") or {}
                print(f"  {'*' if c.get('kept') else ' '} {'ok ' if c['passed'] else 'no '} {c['speed']:.2f} {c['context']:<17} move {tu.get('movement_st')} range {tu.get('range_st')} "
                      f"deep {tu.get('deep_falls')}/{tu.get('units')} land {tu.get('landings')} q {tu.get('questions_rising')}/{tu.get('questions')} "
                      f"sep {tu.get('pieces_set_apart')}/{tu.get('piece_boundaries')} score {tu.get('score')} | {c['why']}" + ("" if c["passed"] else " << " + "; ".join(c["fails"])[:160]))


def qc():
    """Every clip and every cued piece read back from disk and heard again by both recognisers, dry and through the
    film's voice chain (place.py chain()); level, peak and edges measured from the file."""
    import place as P
    doc = json.load(open(os.path.join(OUT, "lines.json")))
    script = {l["id"]: l["text"] for l in json.load(open(R.SCRIPT))["lines"]}
    two = R.ears()
    R.CACHE = os.path.join(CACHE, "qc")
    os.makedirs(R.CACHE, exist_ok=True)
    R._HEARD.clear()
    rows, bad = [], []

    def heard(x, text):
        h = [R.hear(a, x.astype(np.float32)) for a in two]
        return h, [R.norm_words(v) == R.norm_words(text) for v in h]

    for r in doc["lines"]:
        y, sr = sf.read(os.path.join(OUT, r["file"]), dtype="float64")
        assert sr == SR
        row = {"id": r["id"], "text_is_script": r["text"] == script.get(r["id"]), "lufs": round(lufs_of(y), 2),
               "peak_dbfs": round(float(20 * np.log10(np.abs(y).max())), 2), "edge_db": round(edge_db(y), 1)}
        h, ok = heard(y, r["text"])
        row["dry_ok_base"], row["dry_ok_small"] = ok
        x, _, _ = P.chain(np.concatenate([y, np.zeros(int(0.3 * SR))]), P.line_target(doc, r))
        h2, ok2 = heard(x, r["text"])
        row["chain_ok_base"], row["chain_ok_small"] = ok2
        row["chain_lufs"] = round(P.M.lufs(x), 2)
        if not any(ok):
            row["dry_heard"] = h
        if not any(ok2):
            row["chain_heard"] = h2
        row["pieces_ok"] = True
        for p in r["pieces"] if len(r["pieces"]) > 1 else []:
            z, _ = sf.read(os.path.join(OUT, p["file"]), dtype="float64")
            hp, okp = heard(z, p["text"])
            if not any(okp):
                row["pieces_ok"] = False
                row.setdefault("pieces_heard", {})[p["id"]] = hp
        row["ok"] = bool(row["text_is_script"] and any(ok) and any(ok2) and row["pieces_ok"] and row["edge_db"] <= -40 and row["peak_dbfs"] < -1)
        if not row["ok"]:
            bad.append(r["id"])
        rows.append(row)
    L = np.array([r["lufs"] for r in rows])
    out = {"about": "record4.py --qc: every out/vo4/lines/<id>.wav and pieces/<id>_c<n>.wav read from disk and transcribed again "
                    "(faster-whisper base.en and small.en; a clip passes when either returns exactly the script's words), dry and "
                    "through place.py's voice chain.",
           "lines": len(rows), "failing": bad,
           "heard_exactly_by_base_en_dry": int(sum(r["dry_ok_base"] for r in rows)), "heard_exactly_by_small_en_dry": int(sum(r["dry_ok_small"] for r in rows)),
           "heard_exactly_by_either_dry": int(sum(r["dry_ok_base"] or r["dry_ok_small"] for r in rows)),
           "heard_exactly_by_either_through_the_chain": int(sum(r["chain_ok_base"] or r["chain_ok_small"] for r in rows)),
           "only_one_recogniser_dry": [r["id"] for r in rows if r["dry_ok_base"] != r["dry_ok_small"]],
           "dry_lufs_min": float(L.min()), "dry_lufs_max": float(L.max()), "dry_lufs_spread": round(float(L.max() - L.min()), 2),
           "chain_lufs_spread": round(float(np.ptp([r["chain_lufs"] for r in rows])), 2),
           "peak_dbfs_max": max(r["peak_dbfs"] for r in rows), "rows": rows}
    json.dump(out, open(os.path.join(OUT, "qc.json"), "w"), indent=1, ensure_ascii=False)
    json.dump(R._HEARD, open(os.path.join(R.CACHE, "heard.json"), "w"))
    print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1, ensure_ascii=False))
    for r in rows:
        if not r["ok"]:
            print("QC FAIL", json.dumps(r, ensure_ascii=False))


if __name__ == "__main__":
    if "--qc" in sys.argv:
        qc()
    elif "--assemble" in sys.argv:
        assemble()
    elif "--table" in sys.argv:
        table()
    else:
        seqs = sys.argv[sys.argv.index("--seq") + 1:]
        booth = R.Booth(cache=CACHE)
        two = R.ears()
        for seq in seqs:
            R.CACHE = R3.CACHE = os.path.join(CACHE, seq)
            os.makedirs(R.CACHE, exist_ok=True)
            R._HEARD.clear()
            R3._WORDS.clear()
            record_seq(seq, booth, two)
