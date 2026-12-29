// events.build.mjs : writes src/events.json, every timed event of the shooting script (draft 2), machine-readable.
//
//   node video/feature/truth/events.build.mjs          build, check, write src/events.json, print a summary
//   node video/feature/truth/events.build.mjs --check  build and check only; exit 1 if src/events.json differs
//
// Times are typed here once, from script/shooting-script.md. Numbers about the car (counts, widths, counter
// strings, figures, light levels) are not typed: they come from facts.mjs and lights.mjs. Narration is read
// from script/narration.json. Frames and bars are computed. truth/check_events.py then checks the result
// against the script generator's own arithmetic and against the script's text.
//
// Every event carries src: "script" (the time is written in the script), "derived" (the script fixes the
// interval or the order but not this instant; the value here is a plan, and `why` says how it was got) or
// "voice" (the script ties it to a spoken word or line, and it now stands where that word was recorded).
//
// THE EDIT LOCK (director's rulings 7, 18 and 28). The film is built twice from the same lines of this file: once
// with the script's times, once with every word-cued time taken from the voice as the editor placed it
// (src/edit/placement.json -> src/voice/place.py -> src/voice/timing3.json, and src/edit/voice.words.json for the
// instants inside a sentence). The table LOCK below is the whole edit: a name, the script's time, the rule that
// gives the placed time, and why. Nothing else in the file knows the difference; an event that uses v("name")
// follows the voice. The second build is written to src/events.json; the difference between the two builds is
// written to src/events.changes.md, so no move can go unrecorded. Sequence starts and the bar grid stay where the
// script put them. What is cued to the music stays on its bar, with one exception made in whole bars and written
// in the table: the verdict of S09 (the white current and the bloom, after three walk-aways now a bar apart) is one bar earlier.
// FINAL LOCK OF ROUND 3 (the owner's notes on draft 2; rulings 42 to 47). The film is 660 s in fourteen sequences: the prologue S00,
// the page S12 and the credits S13 are new, and the narration is the storyteller's (out/vo4). The script column of the lock table
// and the script build stay on the draft 2 script clock, on which the script's VISUAL, MUSIC and SOUND paragraphs are still written;
// the locked build is the film. Typed times in build() are round 3's, carried onto the new clock by c() (the clock map, whole bars).
// ROUND 3 (director's rulings 32 to 40, after the draft 2 jury). The edit now also moves things that are not cued to a word:
// one bar inside S02, the keys of S10, the ending, the credits, and four whole bars taken out of the dark between the door
// and the opening of the exposure and given to the hundred endings. Those are in the same table (their cue reads "the edit"),
// and so are two sequence lines: S09 and S10 start ten seconds earlier, S10 is ten seconds longer, the film is still 605 s.
// Events that exist only in the edit (the figure 30, the readout 46 to 11, the captions of S09, the tile that opens, the
// pull-back, the hand-over) carry src: "edit" and the ruling that asked for them. Shots of S04 to S09 carry `camera`.
// To re-lock after the voice is recorded or placed again:
//   out/venv/bin/python src/voice/place.py && out/venv/bin/python src/edit/voice_words.py && node truth/events.build.mjs && node src/edit/cutlist.mjs

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { HYP, CLUES, STAGE, STAGE_PCT, BAR_PCT, HUNDRED, round } from "./facts.mjs";
import { FRAME, LAMPS, QUARTER_LAMP, YOU_LAMP, LIT, COUNTERS, counterText, STRAND_PX, STRAND_X, BLUE_EDGE_X, STONES, GATES, EXPOSURE, PATHS, ENDINGS, LAMP_PICTURE, PROBLEM_WATER } from "./lights.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, "..");
const FPS = FRAME.FPS, BAR = FRAME.BAR_SECONDS, TOTAL = FRAME.SECONDS;
const fr = t => Math.round(t * FPS + 1e-9);
const bar = t => Math.min(FRAME.BARS, Math.floor(t / BAR + 1e-9) + 1);
const r3 = x => Math.round(x * 1000) / 1000;
/** A moment: t, its frame, its bar (1-based, 2.5 s) and the seconds into that bar. */
const at = t => ({ t, f: fr(t), bar: bar(t), beat_s: r3(t - (bar(t) - 1) * BAR) });
/** An interval [t0, t1): f1 is the first frame after it; bar1 is the bar in which it ends. */
const span = (t0, t1) => ({ t0, t1, f0: fr(t0), f1: fr(t1), frames: fr(t1) - fr(t0), bar0: bar(t0), bar1: Math.max(bar(t0), Math.ceil(t1 / BAR - 1e-9)), beat_s: r3(t0 - (bar(t0) - 1) * BAR) });
const hue = HYP.map(h => h.colour);
const INK = "#eef1ec", GREY = "#7d857f", PALE = "#c9cfc8", TAG = "#aab1aa", DIM = "#4a535d", GROUND = "#101317", BLACK = "#07090b", WARM_WHITE = "#fff1d6", EMBER = "#2c333b";
const Y = y1080 => ({ y_1080: y1080, y_804: round(y1080 * FRAME.H / FRAME.DELIVERY_H, 1) });   // director's ruling 1: scale y to 804

/* --------------------------------------------------------------- sequences */
// FINAL LOCK OF ROUND 3 (the owner's notes on draft 2; rulings 42 to 47). The film is 660 s: the prologue S00 before the kerb,
// the page S12 and the credits S13 after the night kerb. The script (script/narration.json "sequences") proposes a start and a
// length for each sequence; the edit sets the lengths from the recorded voice, in whole bars. A sequence that does not stand
// where the script proposed keeps the script's line beside it (script: { t0, t1, seconds }) and says why.
const NARR_FILE = JSON.parse(fs.readFileSync(path.join(ROOT, "script/narration.json"), "utf8"));
const SEQ_SECONDS = { S00: 30, S01: 17.5, S02: 67.5, S03: 25, S04: 50, S05: 42.5, S06: 32.5, S07: 70, S08: 50, S09: 77.5, S10: 67.5, S11: 50, S12: 67.5, S13: 12.5 };
const SEQ_WHY = {
  S00: "ONE BAR LONGER: the two lines are 23 s as recorded (the script planned 20). The sentence has four seconds alone, and with a used car is said over the pool of light before the cut",
  S01: "TWO BARS SHORTER: the black before the car is gone (the prologue ends on the empty pool of light and cuts straight to Shot K, the same lamp with the car under it), and the car has three and a half seconds alone between Here it is and Go on, look at it, not six",
  S06: "TWO BARS LONGER: Oh, and that one lamp is 6.4 s on the close lamp (the script planned 4.6), and So step back must be said before the camera does; On to the folder is said over the levelled river in the last bar",
  S07: "ONE BAR LONGER than the script proposed, one shorter than round 3: the folder's shot opens on its second line, and the water meets the paper two seconds after the voice",
  S08: "ONE BAR LONGER: Think about that is eight seconds over the hold after the third levelling (the script planned 6.5)",
  S09: "ONE BAR SHORTER: the exposure opens two bars later than round 3 because the dark now has thirty seconds of words in it, and the lit river waits four and a half seconds for the voice, not seven",
  S10: "ONE BAR SHORTER: the bar comes out of the wall's hold after the last line (3.3 s after which afternoon this was, not 5.8)",
  S11: "TWO BARS SHORTER: Which brings us back to where we began is said over the black, and the dusk goes to night in five seconds, not seven",
  S12: "TWO BARS LONGER: the page is held at five places for five seconds or more, and nothing moves while it is being read (ruling 45)",
  S13: "ONE BAR SHORTER: the roll finishes its rise in eight seconds, comes to rest, and the last picture holds four and a half",
};
const SEQ_LOCKED = (() => { let clock = 0; return NARR_FILE.sequences.map(q => { const seconds = SEQ_SECONDS[q.id], s = { id: q.id, title: q.title, seconds, ...span(clock, clock + seconds), bars: Math.round(seconds / BAR) };
  const sc = { t0: q.start, t1: r3(q.start + q.seconds), seconds: q.seconds };
  if (sc.t0 !== s.t0 || sc.t1 !== s.t1) Object.assign(s, { script: sc, why: SEQ_WHY[q.id] ?? "it follows the sequences before it; its length is the script's" });
  clock += seconds; return s; }); })();
const SEQT = Object.fromEntries(SEQ_LOCKED.map(s => [s.id, s.t0]));
// The draft 2 script's twelve sequences: the clock on which the VISUAL, MUSIC and SOUND paragraphs of S01 to S11 are still written,
// and on which this file keeps its script column. The script build stands on it and is not a film any more: it is the record of
// what the script's paragraphs say, for truth/check_events.py and for the script column of src/events.changes.md.
const SEQ_OLD = (() => { let clock = 0; return [["S01", 22.5], ["S02", 67.5], ["S03", 25], ["S04", 45], ["S05", 42.5], ["S06", 27.5], ["S07", 75], ["S08", 52.5], ["S09", 85], ["S10", 60], ["S11", 55], ["S12", 47.5]].map(([id, seconds]) => { const s = { id, seconds, ...span(clock, clock + seconds) }; clock += seconds; return s; }); })();
let sequences = SEQ_OLD;
const seqOf = t => sequences.find(s => t >= s.t0 - 1e-9 && t < s.t1 - 1e-9)?.id ?? sequences.at(-1).id;

/* ------------------------------------------------- the recorded voice, and the lock */

const CLOCK = "src/voice/timing5.json";   // the E narration (rulings 61 to 63), placed by src/edit/placement6.json
const TIMING_RAW = fs.readFileSync(path.join(ROOT, CLOCK));
const TIMING = JSON.parse(TIMING_RAW), TIMING_SHA = crypto.createHash("sha256").update(TIMING_RAW).digest("hex");
const WORDS = JSON.parse(fs.readFileSync(path.join(ROOT, "src/edit/voice.words.json"), "utf8"));
if (WORDS.timing_sha256 !== TIMING_SHA) { console.error("events.build.mjs: src/edit/voice.words.json was measured from another timing3.json. Run: out/venv/bin/python src/edit/voice_words.py"); process.exit(1); }
const SENT = Object.fromEntries(TIMING.sentences.map(s => [s.id, s]));
const need = (x, what) => { if (x === undefined || x === null) throw new Error("events.build.mjs: the lock needs " + what); return x; };
/** Placed start and end of a sentence (N0904_3) or, with no suffix, of a line's first and last sentence. */
const s0 = id => need(SENT[id] ?? TIMING.lines.find(l => l.id === id), id).start, s1 = id => need(SENT[id] ?? TIMING.lines.find(l => l.id === id), id).end;
/** The k-th measured pause inside a sentence, [from, to]; the onset of a word in it (the n-th such word, from 0); the end of a word. */
// The E narration (ruling 61) breathes through some commas where the old voice stopped dead, so a pause is named by the two words
// it lies between: the measured pause in that gap if there is one, else the gap itself between the end of one word and the onset of the next.
const PAUSE_AT = { N0202_2: [["low", "and"]], N0402_2: [["wrong", "a"], ["about", "hidden"]], N0702_2: [["anyway", "at"]] };
const pause = (id, k = 0) => { const [a, b] = need(PAUSE_AT[id]?.[k], `the words around pause ${k} of ${id}`), g0 = wordEnd(id, a), g1 = word(id, b);
  return WORDS.sentences[id].pauses.find(p => p[0] < g1 && p[1] > g0) ?? need(g1 - g0 >= 0.15 ? [r3(g0 + 0.03), r3(g1 - 0.03)] : null, `a gap between ${a} and ${b} in ${id}`); };
const wordOf = (id, w, n = 0) => need(WORDS.sentences[id]?.words.filter(x => x[0].replace(/[^a-z]/gi, "").toLowerCase() === w)[n], `the word ${w} in ${id}`);
const word = (id, w, n = 0) => wordOf(id, w, n)[1], wordEnd = (id, w, n = 0) => wordOf(id, w, n)[2];
/** To a frame. on: the frame the word begins in (the picture is never after its word). after: the first frame not before t. near: the nearest. */
const on = t => Math.floor(t * FPS + 1e-6) / FPS, after = t => Math.ceil(t * FPS - 1e-6) / FPS, near = t => Math.round(t * FPS) / FPS;
const T = t => { const r = Math.round(t * 100) / 100; return Number.isInteger(Math.round(r * 100) / 10) ? r.toFixed(1) : r.toFixed(2); };

const LOCK = {}, FR = 1 / FPS;
/** name, the script's time, the placed time, the words it is cued to, the rule. */
const L = (name, script, t, cue, why) => { if (LOCK[name]) throw new Error("lock: " + name + " twice"); LOCK[name] = { name, script, t: r3(t), cue, why }; };
let LOCKED = false;
const v = name => { const l = need(LOCK[name], "an entry called " + name); return LOCKED ? l.t : l.script; };

// THE CLOCK MAP. The round 3 lock stood on a film of 605 s. The final lock carries every event that is not cued to a word onto the
// 660 s film by whole bars: from each time below (round 3 clock) on, add so many seconds. 27.5 = the prologue, eleven bars. One bar
// out of the car alone (S01); one bar in before the stones and one after them (S04); two in for the quarter lamp's line (S06);
// one out before the folder gate and one out after the second levelling (S07); two in before the exposure opens and, for what is
// cued to the music after it, typed in the table; one out of the wall's last hold (S10); one out of the black before the sentence
// (S11); and from 543.5 the dusk goes to night in five seconds, not seven. cc() is the map; c() applies it in the locked build only.
const CLOCK_MAP = [[-Infinity, 27.5], [13.5, 25], [142.5, 27.5], [160, 30], [213.5, 35], [254.5, 32.5], [300, 30], [502.2, 27.5], [532, 25]];
const cc = t => t > 543.5 + 1e-9 ? (t <= 550.5 + 1e-9 ? r3(t + 23) : SEQT.S12) : r3(t + CLOCK_MAP.filter(([from]) => t >= from - 1e-9).at(-1)[1]);
const c = t => LOCKED ? cc(t) : t;
const BARS = "the clock map (whole bars)";

// S02. The first telling. N0202 now opens with an aside (Well, why wouldn't you?) said over the wide car; the two inserts hang on
// its second sentence as before. N0203 is the first line placed across a cut: the question is asked over the two shadows and the
// tag arrives for its answer, so the row of line, gap, line, gap that round 2 named is broken where it was most regular.
L("cut-panel", 29.0, near((wordEnd("N0202_2", "clean") + word("N0202_2", "the")) / 2), "N0202_2 It's clean, | the miles are low, and the seller couldn't be nicer.", "the wide car, which is the picture of clean, holds through Well, why wouldn't you? and the word clean (it ends " + T(wordEnd("N0202_2", "clean")) + "); the cut falls between clean and the miles (" + T(word("N0202_2", "the")) + "). The door panel of the script stays out");
L("cut-cluster", 31.3, LOCK["cut-panel"].t, "N0202_2 ... the miles are low,", "the dial arrives before the miles are low and holds " + T(after(pause("N0202_2")[0] + 0.02) - near((wordEnd("N0202_2", "clean") + word("N0202_2", "the")) / 2)) + " s: one centred dial reads in that");
L("cut-shadows", 33.7, after(pause("N0202_2")[0] + 0.02), "N0202_2 ... the miles are low, | and the seller couldn't be nicer.", "in the pause the voice makes before and (" + T(pause("N0202_2")[0]) + " to " + T(pause("N0202_2")[1]) + "): the second shadow comes in as the seller is named");
L("shadows-meet", 34.7, near(s1("N0202_2") + 0.4), "N0202_2 ... couldn't be nicer.", "the arms meet just after nicer: the picture confirms the word, in the silence it leaves");
L("cut-tag", 35.5, after(s1("N0203_1") + 0.1), "N0203_1 And the price? | N0203_2 Fifteen percent under everything else you've seen.", "A LINE ACROSS A CUT. And the price? is asked over the two shadows, " + T(s0("N0203_1") - near(s1("N0202_2") + 0.4)) + " s after the arms meet; the cut to the tag falls in the breath after the question (" + T(s1("N0203_1")) + " to " + T(s0("N0203_2")) + ") and the tag answers it. Round 3 had this cut on the bar line with the line after it");
L("cut-folder", 43.5, cc(42.5), BARS + " / N0204_1 There's even a folder,", "the bar line, as in round 3. The tag has " + T(cc(42.5) - s1("N0203_3")) + " s after You can't believe your luck; the folder falls and lands in the " + T(s0("N0204_1") - cc(42.5)) + " s before its line");
L("cut-card", 52.0, on(s0("N0205_1") - 0.5), "N0205_1 You ask if you can take it to your own mechanic.", "half a second before the line, as the script; somebody cared for this car ends at " + T(s1("N0204_1")) + " and the pages have " + T(s0("N0205_1") - 0.5 - s1("N0204_1")) + " s to themselves");
L("card-laid", 53.0, LOCK["cut-card"].t + 1.0, "N0205_1 You ask if you can take it to your own mechanic.", "one second into its shot, as the script: half a second into the line and before the word mechanic");
L("card-slide-0", 57.5, LOCK["card-laid"].t + 4.5, "N0205_2 The seller would rather you didn't.", "4.5 s after the card is laid: the shot is one piece of film, reused in S08, and moves whole. The slide begins " + T(LOCK["card-laid"].t + 4.5 - s1("N0205_2")) + " s after didn't: the refusal is said, then seen");
L("card-slide-1", 59.5, LOCK["card-slide-0"].t + 2.0, "N0205_3 But they say it kindly, and it's such a small thing.", "the slide is two seconds; the camera drifts off from here");
const EDIT = "the edit (jury, editor; ruling 40), carried by " + BARS;
L("cut-keys", 64.5, cc(62.0), EDIT, "as round 3, one bar earlier than the script: the cut to the keys falls while the camera is still drifting off the card (" + T(cc(62.0) - s1("N0205_3")) + " s after such a small thing); So of course you take the keys follows 12 frames after the cut");
L("key-1", 67.5, cc(65.0), EDIT, "the keys touch " + T(cc(65.0) - s1("N0206_1")) + " s after So of course you take the keys and " + T(s0("N0207_1") - cc(65.0)) + " s before You drive home");
L("cut-door", 69.0, cc(66.5), EDIT + " / N0207_1 You drive home, | N0207_2 you park it right outside your door,", "in the breath between the two pieces: You drive home is said over the keys and the door arrives for its own words");
L("cut-rain", 73.0, cc(70.5), EDIT + " / N0207_3 it gets you to work in the rain,", "the door has " + T(cc(70.5) - s1("N0207_2")) + " s after your door, and the rain is named 12 frames after the cut");
L("cut-years", 76.5, cc(74.0), EDIT + " / N0207_4 and the years go by.", "the voice lands on the cut: and the years go by ends at " + T(s1("N0207_4")) + " and the years begin; they keep their nine seconds");
L("end-card", 85.5, cc(83.0), EDIT + " / N0208_1 It feels like a good car, and a good decision.", "The End sets " + T(cc(83.0) - s1("N0208_1")) + " s after a good decision and stands three seconds alone, as the script");
L("credit-rises", 88.5, cc(90.0) - 4, EDIT + " (ruling 39)", "the roll runs four seconds at one rate, so its halt is felt; it stops dead with the capitals of the second line just through the bottom edge");
// S03.
L("counter-first", 92.5, after(s1("N0301_1") + 0.4), "N0301_1 It's a nice story, but there's only one car in it.", "ruling 33f: the counter is off the end card until there's only one car in it has been said, and answers it 0.4 s later. Before the line the halted card stands " + T(s0("N0301_1") - cc(90.0)) + " s without a word");
L("counter-alone", 94.5, on(s0("N0302_1")), "N0302_1 So, honestly: would you have bought it?", "the counter is alone until the question (" + T(s0("N0302_1") - after(s1("N0301_1") + 0.4)) + " s)");
L("zero-1", 105.3, after(s1("N0302_2") + 0.02), "N0302_2 Keep your answer.", "the silence begins where the line ends, as the script (0.02 s after)");
L("type-off", 115.0, cc(107.5), "the edit (ruling 39; jury, programmer and craft), carried by " + BARS, "the credit and the counter go with The End in the first half second of the rewind: nothing is printed over the rewind or over Shot K's framing at its end");
// S04. Fifty seconds: the fuller narration needs them, and the sequence is still nearly continuous talk.
L("lift-ends", 128.5, cc(127.5), "the edit (ruling 32), carried by " + BARS, "the lift is three bars and ends in the crane position, " + T(on(s0("N0402_1") - 0.5) - cc(127.5)) + " s before the first group takes colour. Only this time, the car is one of a hundred is said over it");
L("group-1", 130.5, on(s0("N0402_1") - 0.5), "N0402_1 Fifty-five of them really are sound cars at a fair price.", "the blue group lights half a second before Fifty-five, as the script, and stands alone while it is said");
L("group-2", 132.5, on(word("N0402_2", "a")), "N0402_2 The rest have something wrong: | a fault the seller knows about,", "RULING 33a: each kind of wrong lights as it is named. Orange on a fault, after the pause the voice makes at the colon (" + T(pause("N0402_2")[0]) + " to " + T(pause("N0402_2")[1]) + ")");
L("group-3", 134.5, on(word("N0402_2", "hidden")), "N0402_2 ... hidden damage,", "green on hidden damage");
L("group-4", 136.5, on(word("N0402_2", "or")), "N0402_2 ... or something else.", "amber on or something else: the voice runs hidden damage into it, so green and amber light " + T(word("N0402_2", "or") - word("N0402_2", "hidden")) + " s apart");
L("groups-end", 138.5, LOCK["group-4"].t + 2, "N0402", "a group takes two seconds to light, as the script");
L("your-kerb-in", 137.5, Math.max(LOCK["groups-end"].t, near(s0("N0402_3") + 0.21)), "N0402_3 And you're at one of these curbs, with no way of knowing which.", "0.21 s into its sentence, as the script, and not before the last group has lit");
L("your-kerb-out", 141.5, near(s1("N0402_3") - 0.24), "N0402_3", "it goes just before the sentence ends, as the script");
L("names-fade", 142.0, after(s1("N0402_3") + 0.26), "N0402_3", "0.26 s after the line that needed the names, as the script");
L("stones-end", 146.5, on(s0("N0403_2") - FR), "N0403_2 Say eighty-five out of a hundred, to buy or to leave.", "the last stone lands on the frame before Say eighty-five. The first is laid on the bar line " + T(cc(142.5)) + " with Theme R, under before the car can talk you into anything");
L("counts-go", 150.0, near(s1("N0403_2") + 0.39), "N0403_2", "the counts go 0.39 s after to leave, as the script, and before See the line of stones?: nothing else is on the lot when the stones are pointed at");
L("stones-tag-out", 150.0, after(s1("N0403_4") + 0.39), "N0403_3 See the line of stones? N0403_4 That's your eighty-five.", "ruling 33d: the tag ENOUGH TO ACT 85 stays at the foot of the stones while they are pointed at and named, and goes 0.39 s after");
L("rule-shot", 150.5, on(s0("N0404_1")), "N0404_1 From here on, there's just one rule.", "the script's item begins with the line");
L("rule-line-1", 152.8, on(s0("N0404_2")), "N0404_2 Don't ask what it means.", "the printed words set on the frame the spoken words begin");
L("rule-line-2", 155.8, on(s0("N0404_3")), "N0404_3 Ask at how many curbs it would happen.", "the printed words set on the frame the spoken words begin; the line then stands " + T(SEQT.S05 - s0("N0404_3")) + " s, " + T(SEQT.S05 - s1("N0404_3")) + " of them after the voice");
// S05.
L("listed", 160.5, on(s0("N0501_1")), "N0501_1 Start with the price.", "set with the start of the line");
L("plate-in", 165.0, cc(163.5), BARS + " / N0502_1 How often does a perfectly sound car get priced like that?", "the plate arrives with the cut back to the lot, six frames before the question it answers");
L("plate-out", 172.5, after(s1("N0502_4") + 0.17), "N0502_4 More than half the time.", "the plate carries the figures being spoken and stays 0.17 s past the line, as the script; the lot then waits " + T(cc(175.5) - after(s1("N0502_4") + 0.17)) + " s for the strike");
L("blue-pulse", 188.5, on(word("N0503_4", "eleven")), "N0503_4 Only eleven of them are sound, (the word eleven)", "the pulse is on the frame the word begins");
L("move-in", 196.5, on(s0("N0504_1")), "N0504_1 As for the luck you felt, | N0504_2 The other twenty-six have the same price, and something wrong with them.", "A LINE ACROSS A MOVE. The camera leaves the crane position as the line begins and reaches the quarter lamp, one of the twenty-six, on the sequence line, while The other twenty-six is being said (" + T(s0("N0504_2")) + " to " + T(s1("N0504_2")) + "). Round 3 began the move after the first sentence; the fuller line would have left it two seconds");
// S06. Two bars longer: Oh, and that one lamp is six seconds on the close lamp where the old line was two.
L("step-back", 206.5, on(word("N0602_1", "step")), "N0602_1 So step back, (the word step)", "the camera steps back on the word, not before it: the narrator asks and the picture obeys. The move is " + T(cc(213.5) - on(word("N0602_1", "step"))) + " s to the lights letting go (round 3: seven)");
L("counter-runs", 211.5, on(word("N0602_1", "ten")), "N0602_1 ... ten thousand in all. (the word ten)", "the counter begins to run on the frame ten thousand begins");
L("alone-1-0", 215.8, after(s1("N0602_2")), "N0602_2 ... and find their level.", "the passage alone begins where the voice stops");
L("alone-1-1", 226.0, on(s0("N0603_1")), "N0603_1 Funny thing: you know more than you did, and you're less sure.", "and ends where it begins again; the line is said over the second half of the levelling and ends with it (" + T(s1("N0603_1")) + "; the water is level at " + T(cc(227.5)) + ")");
// S07. One bar shorter than round 3: On to the folder is said over the levelled river, so the folder's shot opens on its second line.
L("cut-river-2", 236.0, after(pause("N0702_2")[0] + 0.02), "N0702_2 So ask anyway: | at how many curbs is there a folder like this one?", "in the pause after the colon (" + T(pause("N0702_2")[0]) + " to " + T(pause("N0702_2")[1]) + "): the thought ends on the folder and the question is asked of the river, where the curbs are");
L("figure-blue", 245.0, on(s0("N0703_3")), "N0703_3 Seven sound cars in ten have a folder like this,", "the approach is the clock for the two figures. The blue opening's figure sets on Seven");
L("figures-others", 245.0, on(word("N0703_3", "of")), "N0703_3 ... and of the others, only about one in three.", "the three other figures set on of the others, " + T(word("N0703_3", "about") - word("N0703_3", "of")) + " s before about one in three");
L("figures-out", 254.0, after(s1("N0703_3") + 0.23), "N0703_3 ... only about one in three.", "the figures stay 0.23 s past the line that reads them, as the script; the water meets the paper " + T(cc(254.5) - s1("N0703_3")) + " s after the voice stops");
L("key-2", 289.8, near((s1("N0706_1") + s0("N0707_1")) / 2), "between N0706 ... thirty has become forty-six. and N0707 But forty-six isn't enough to buy,", "the keys touch in the middle of the pause, clear of both lines");
L("warmth-0", 290.0, near(LOCK["key-2"].t + 0.2), "the key sound", "the warmth answers the keys 0.2 s later, as the script");
L("warmth-1", 294.0, LOCK["warmth-0"].t + 4, "the key sound", "four seconds: it is in the picture while forty-six isn't enough to buy is said");
L("declines", 291.0, on(s0("N0707_1")), "N0707_1 But forty-six isn't enough to buy,", "the harmony declines to close as the line begins");
L("readout-out", 296.0, after(s1("N0707_1") + 0.1), "N0707_1 ... and it isn't enough to leave.", "46 is what the sentence is about: it stays until leave has been said, and goes in the breath before the uncomfortable place");
// S08. The same frames as S02's card; here their place is fixed by Remember?
L("card-laid-again", 307.0, after(s1("N0801_2") + 0.04), "N0801_2 Remember?", "the card is heard alone: it is laid on the first frame after Remember?, and it answers the question before the voice does (" + T(s0("N0802_1") - after(s1("N0801_2") + 0.04)) + " s later)");
L("card-slide-again-0", 311.5, LOCK["card-laid-again"].t + 4.5, "N0802_2 The seller would rather you didn't.", "the same frames as S02: 4.5 s after the card is laid. Here it begins with its sentence (" + T(s0("N0802_2")) + ")");
L("card-slide-again-1", 313.5, LOCK["card-slide-again-0"].t + 2.0, "N0802_2", "two seconds; the second shadow withdraws from here, and Now, be fair is said over it (" + T(s0("N0803_1")) + ")");
// THE DARK. Round 3 took four bars out between the door and the opening of the exposure. The storyteller says more there (N0806 is
// eight seconds, N0901 eight and a half), so two bars go back: the opening begins 37.5 s after the blow, not 32.5. The lit river
// waits four and a half seconds for the voice, as the script, not seven.
const DARK = "the edit (rulings 33c and 38), re-timed to the storyteller's lines";
L("level-3-0", 341.5, on(s0("N0804_1")), DARK + " / N0804_1 The seller is still friendly, and the folder is still full.", "the third levelling begins with the line, one bar after the door has closed: the decay has had " + T(s0("N0804_1") - cc(332.5)) + " s since the blow");
L("level-3-1", 352.5, LOCK["level-3-0"].t + 3 * BAR, DARK + " / N0805_1 And yet forty-six has fallen all the way to eleven. (the word eleven)", "three bars. The readout rides the edge down from 46 and arrives at 11 inside the word eleven (" + T(word("N0805_1", "eleven")) + " to " + T(wordEnd("N0805_1", "eleven")) + "): N0805 is placed for it");
L("S09-starts", 357.5, SEQT.S09, DARK, "the sequence line: N0806 (Think about that) is said over the hold after the levelling and ends " + T(SEQT.S09 - s1("N0806_1")) + " s before it; 11 stays on the edge until this line");
L("camera-stops", 366.0, on(s0("N0902_1") - 0.5), DARK + " / N0902_1 Give your eyes a moment,", "the camera has stopped half a second before Give your eyes a moment, as the script had it stop before that line");
L("exposure-0", 375.0, cc(365.0) + 2 * BAR, DARK + " / N0902_1 ... is all there is.", "ON A BAR LINE, two bars later than round 3 on the carried clock. The dark from the door's blow to the opening is " + T(cc(365.0) + 2 * BAR - cc(332.5)) + " s (round 3: 32.5; script: 42.5). The picture answers " + T(cc(365.0) + 2 * BAR - s1("N0902_1")) + " s after all there is");
L("exposure-1", 389.0, LOCK["exposure-0"].t + 14, DARK, "the opening keeps its fourteen seconds");
L("voice-returns", 393.0, on(s0("N0903_1")), "N0903_1 You'd think by now you could say what's wrong with it.", "the lit river has " + T(s0("N0903_1") - LOCK["exposure-1"].t) + " s before a word, as the script (round 3: seven, to fill a hole the old line left). The orchestra holds its forte until here");
L("one-half-in", 394.5, on(s0("N0903_3") - 0.5), "N0903_3 A known fault, the likeliest, sits at forty-six,", "the rule stands half a second before the sentence it measures");
L("one-half-out", 407.5, after(s1("N0903_4") + 0.2), "N0903_4 ... and it isn't enough to name the fault.", "it goes 0.2 s after the sentence that used it, and before the question: it has stood " + T(s1("N0903_4") + 0.2 - on(s0("N0903_3") - 0.5)) + " s");
L("strands-shot", 408.5, on(s0("N0904_1")), "N0904_1 So ask a different question: for each one, what would you do?", "the script's item begins with the line");
L("walk-away-1", 413.5, on(s0("N0904_3")), "N0904_3 Walk away. (first)", "the strand begins to turn on the frame the words begin: a bar line");
L("walk-away-2", 416.7, on(s0("N0904_5")), "N0904_5 Walk away. (second)", "the strand begins to turn on the frame the words begin: one bar after the first");
L("walk-away-3", 419.9, on(s0("N0904_7")), "N0904_7 Walk away. (third)", "the strand begins to turn on the frame the words begin: one bar after the second");
L("white-current", 421.5, LOCK["walk-away-3"].t + 1.5, "the music (D major), after the third Walk away", "1.5 s after the third Walk away begins, as in round 3 and the script. The third strand has turned by " + T(on(s0("N0904_7")) + 20 * FR));
L("bloom", 422.5, LOCK["white-current"].t + 1, "the music, one second into D major", "on a bar line, a second after the white current, and a second alone before N0905");
L("white-shot-ends", 430.0, LOCK["white-current"].t + 8.5, "the music", "the white current's shot keeps its 8.5 s");
L("eighty-nine-in", 427.0, on(word("N0905_2", "eightynine") - 0.09), "N0905_2 That's eighty-nine out of a hundred, past your line of stones. (the word eighty-nine)", "the figure is set 0.09 s before it is said, as the script: within two or three frames, never on the same one");
L("eighty-nine-out", 434.0, LOCK["eighty-nine-in"].t + 7, "N0905_2, N0906_1", "held seven seconds, as the script; N0906 is said under its last three");
// S10 (ruling 38), on the storyteller's lines. One bar shorter than round 3: the bar comes from the wall's last hold, after the pull-back.
const S10 = "the edit (ruling 38; jury, editor and programmer)";
L("S10-starts", 442.5, SEQT.S10, DARK, "the sequence line: the white water holds " + T(SEQT.S10 - s1("N0906_2")) + " s after what to do about it");
L("keys-let-go", 449.0, on(s1("N1001_1") + 0.5), S10 + " / N1001_1 And so you thank them, and hold out the keys.", "the keys are let go on the heel of the word, half a second after it");
L("key-3", 449.5, LOCK["keys-let-go"].t + 0.5, S10, "the keys reach the metal half a second after they are let go, as the script");
L("cut-door-again", 452.5, LOCK["keys-let-go"].t + BAR, S10, "one bar after the keys are let go: they lie " + T(BAR - 0.5) + " s. The first warm picture in six minutes has " + T(s0("N1002_1") - LOCK["keys-let-go"].t - BAR) + " s of its own before the voice; the two players enter on the cut");
L("tiles-divide", 456.5, after(s1("N1002_2")), "N1002_2 This is the other side of it: what leaving costs.", "the tiles divide on the frame the line ends, as before");
L("tiles-stand", 461.0, LOCK["tiles-divide"].t + 4.5, S10, "4.5 s after the first division, as the script; Picture a hundred afternoons is said while they divide");
L("tiles-stop-0", 467.5, cc(457.5), S10 + ", carried by " + BARS + " / N1003_2 In eleven of them, the car is good, and it stays good.", "the eighty-nine stop " + T(cc(457.5) - s1("N1003_2")) + " s after it stays good");
L("tiles-stop-1", 470.0, cc(460.0), S10, "2.5 s, as the script");
L("tiles-held-1", 473.0, cc(463.0), S10, "three seconds in which nothing changes, as the script; the hold goes on seven more before the camera moves");
L("push-0", 473.0, LOCK["tiles-stop-1"].t + 10, S10, "THE HUNDRED WITH ELEVEN WARM HOLDS TEN SECONDS before any move. The years go on in all eleven for seven of them, at the size where eleven can be seen");
L("push-ends", 486.5, LOCK["push-0"].t + 3 * BAR, S10, "the push is three bars");
L("shadow-enters", 484.0, LOCK["push-ends"].t + 1.5, S10 + " / N1004_2 You were right to walk, and you may have walked away from a good car.", "the shadow enters a second and a half after the push ends, half a second before Here's the hard part, and is passing the one house when a good car is said (" + T(wordEnd("N1004_2", "car")) + ")");
L("pull-back-0", 484.0, on(s1("N1004_2")), S10 + " / N1004_3 Both are true.", "the camera begins to pull back as the sentence ends; Both are true is said " + T(s0("N1004_3") - on(s1("N1004_2"))) + " s into the move, while one house is becoming a hundred");
L("close-ends", 486.5, LOCK["pull-back-0"].t, S10, "the one house is held " + T(on(s1("N1004_2")) - LOCK["push-ends"].t) + " s before the pull-back");
// S11. Which brings us back to where we began: is said over the black; the quotation is said in one flow and its four lines land on its phrases.
const END = "the edit (rulings 39 and 45)";
L("last-black", 555.5, SEQT.S12, END + " / N1104_1 And about one time in nine, it's the car you hoped for.", "there is no black after the story now: the lamp's pool is held " + T(SEQT.S12 - s1("N1104_1")) + " s after the last line and is the first picture of the page's sequence");
L("holmes-1", 508.4, on(s0("N1101_2")), "N1101_2 when you have eliminated the impossible,", "each line of type arrives on the frame its phrase begins; the black has ended " + T(s0("N1101_2") - cc(505.0)) + " s before");
L("holmes-2", 511.8, on(s0("N1101_3")), "N1101_3 whatever remains,", "each line of type arrives on the frame its phrase begins; the horn begins Theme Q here");
L("holmes-3", 514.1, on(s0("N1101_4")), "N1101_4 however improbable,", "each line of type arrives on the frame its phrase begins");
L("holmes-4", 516.4, on(s0("N1101_5")), "N1101_5 must be the truth.", "each line of type arrives on the frame its phrase begins");
L("doyle", 518.5, after(s1("N1101_5") + 1.0), "N1101_5 must be the truth.", "the attribution sets one second after the sentence has been said");
L("gate-shadow", 519.5, on(s0("N1102_1")), "N1102_1 Only, we never ruled anything out, did we?", "the script's item begins with the line");
L("wave-1", 521.5, on(word("N1102_1", "ruled")), "N1102_1 Only, we never ruled anything out, (the word ruled)", "the wave begins on the frame the word begins");
L("wave-2", 525.0, on(word("N1102_2", "none")), "N1102_2 All four possibilities lost lights, and none lost them all. (the word none)", "the wave begins on the frame the word begins");
L("wave-3", 528.0, on(word("N1102_3", "isnt")), "N1102_3 So what remains isn't the truth. (the word isn't)", "the wave begins on the frame the word begins");
L("pool-carried-ends", 559.5, on(s0("N1202_1")), END + " / N1202_1 Now, everything you just watched,", "the pool and the street bed are held until the narrator turns to the page: the river comes out of the pool on the line");

function build() {
sequences = LOCKED ? SEQ_LOCKED : SEQ_OLD;
const ED = (ruling, why) => ({ src: "edit", ruling, why });                 // an event that exists only in the edit, and the ruling that asked for it
const ED42 = ED(42, "ruling 42 (the owner's note: nothing answers what am I watching): a prologue before the kerb, the Holmes sentence set plainly and the narrator's few sentences, spoken to a friend");
const ED45 = ED(45, "ruling 45 (the owner's note: the app gets short shrift): the page gets its own sequence, introduced by the narrator and a caption, each part beside the scene of the film it is; nothing moves faster than it can be read");
const THIRTY_OUT = LOCKED ? near(s1("N0504_1") + 0.37) : null;      // 30 stays through the sentence about the eleven, as the camera begins to close on the green group
const TYPE_OFF = LOCKED ? on(word("N0002_3", "with")) : null;                 // the prologue's type goes on with a used car
const POOL = LOCKED ? r3(on(s0("N0002_1"))) : null;                              // the pool of light begins to open under the prologue's second line
// The page's sequence (S12), in film seconds. Every stop and every inset hangs on a spoken word; the stops are five seconds.
const PG = !LOCKED ? null : (() => { const t0 = SEQT.S12, w = (id, x, n = 0) => on(word(id, x, n)), stop = [after(s0("N1204_2") - 0.75), after(s0("N1204_3") - 0.45), after(s0("N1204_4") - 0.35)];
  const p = { t0, river: on(s0("N1202_1")), rise: w("N1202_1", "you", 1), caption: w("N1202_2", "called"), insetLot: w("N1203_1", "the"), move1: stop[0] - 2, stop1: stop[0], pinch: w("N1204_2", "pinching"), move2: stop[0] + 5, stop2: stop[1], widen: w("N1204_3", "letting"),
    move3: stop[1] + 5, stop3: stop[2], slide: after(s0("N1204_4") + 0.5), move4: stop[2] + 5, foot: stop[2] + 7, insetStones: w("N1205_1", "your"), insetWhite: w("N1205_1", "verdict"), cases: on(s0("N1206_1")), fwd: [2, 3, 4].map(k => after(s0("N1206_" + k) - 0.04)),
    invite: on(s0("N1207_1") - 0.2), head: [w("N1207_1", "put"), w("N1207_1", "add"), w("N1207_1", "see")], goOn: on(s0("N1207_2")), rest: r3(SEQT.S13 + 400 / 50) };
  p.landed = r3(p.rise + 2.75); p.drawn = r3(p.landed + 2); return p; })();
const roll = LOCKED ? 50 : 120;                                              // the credit's rise, px a second of 1080
// The captions of the four kinds, as they are set in S04 and again in S09 (ruling 33a). The three kinds of wrong read as the voice names them in S09.
const CAPTION = [HYP[0].name, "A known fault", HYP[2].short, HYP[3].short];
if (!CAPTION[1].toLowerCase().endsWith(HYP[1].short.toLowerCase()) || CAPTION[2] !== "Hidden damage" || CAPTION[3] !== "Something else") throw new Error("events.build.mjs: the captions are not facts.mjs's short names");

/* ---------------------------------------------- the camera of S04 to S09 (ruling 32): where it is, what it approaches */
// The camera never looks straight down. The lot is seen from one crane position; the river from a camera that travels downstream
// with the lights. An approach is a clock: its rate is constant from first sight to contact, so the audience can read the time left.
const CRANE = "the crane position: high and oblique over the near corner of the lot, looking about 30 degrees below the horizontal across the rows (the frame of draft 2 at 121.5). Your curb is in the near rows, left of centre; posts, pools on wet ground and cars read as such in the near rows; the far rows go soft into haze";
const TRAVEL = "the travelling camera: over the water, looking downstream, 45 to 60 degrees below the horizontal, the horizon never in frame before the exposure opens (the low view with a horizon is S09's and is used once). It moves downstream at the speed of the lights, so the lights hold their place in the frame and the banks, the stones and the gates pass";
const NEAR_ROW = "band order is blue, orange, green, amber from the left bank; the widths are exact on the marked near row (the row across the water one sixth of the frame's height above its bottom edge), which the unit states and checks in pixels";
const mark = (t0, t1) => ([t, what]) => ({ ...at(r3(t)), what, seconds_to_go: r3(t1 - t), distance_left: round((t1 - t) / (t1 - t0), 3), size_times_first_sight: round((t1 - t0) / Math.max(t1 - t, 0.5), 1) });
const APPROACH = !LOCKED ? [] : [
  ["approach-quarter-lamp", "the lamp at a quarter (lamp " + QUARTER_LAMP + ", green group)", v("move-in"), c(202.5), "the camera leaves the crane position and comes down toward the green group at one rate, from the first word of As for the luck you felt, arriving close on the quarter lamp on the sequence line", [[s1("N0504_1"), "eleven of these curbs has been said; the lamp is the centre of the frame"], [s0("N0504_2"), "The other twenty-six begins: the camera is arriving at one of them"]]],
  ["approach-weir", "the paper weir (gate 2), a thing with height, a lit face and a shadow", v("cut-river-2"), c(254.5), "first seen far downstream on the cut from the folder, small and in haze; the camera closes on it at one rate, with no ease, until the leading lights meet its face", [[v("figure-blue"), "the blue opening's figure sets, on Seven"], [v("figures-others"), "the three other figures set, on of the others"], [s1("N0703_3"), "the voice stops"], [v("figures-out"), "the figures go"]]],
  ["approach-door", "the workshop door (gate 3), a wall of dark steel with one slit", c(317.0), c(332.5), "first seen far downstream on the cut from the card; the camera closes on it at one rate through the line, the last of the music, and the two bars of digital zero, in which it is the only thing that moves", [[s1("N0803_4"), "the voice stops"], [c(327.5), "the music stops on its dominant: digital zero begins"], [c(330.0), "the second bar of silence begins"], [c(331.5), "the last second: the door is taller than the frame"]]],
].map(([id, target, t0, t1, how, marks]) => ({ id, target, first_seen: at(t0), reached: at(t1), seconds: r3(t1 - t0), rate: "constant in the world from first sight to contact; no ease, no hold", how, marks: marks.map(mark(t0, t1)), note: "size_times_first_sight is how many times larger the thing stands in the frame than when first seen, for a camera closing at one rate (it is one over the distance left; capped at half a second to go)" }));
const cam = (position, move, extra = {}) => ({ position, move, ...extra });
const CAMERA = !LOCKED ? {} : {
  "S04.2": cam("from Shot K's lens (35 mm, 0.75 m) to the crane position", "one move, up and back, eased in over the first second and out over the last; settled at " + T(v("lift-ends")) + ", half a second before the blue group takes colour. It does not go on to a top view"),
  "S04.3": cam(CRANE, "none: a living hold (haze drifts through the cones, the pools shimmer on the wet ground)", { truth: NEAR_ROW.replace("across the water", "of lamps nearest the camera, or the one"), cues: [`blue ${T(v("group-1"))}`, `orange ${T(v("group-2"))} on a fault`, `green ${T(v("group-3"))} on hidden`, `amber ${T(v("group-4"))} on or something else`, `your curb framed ${T(v("your-kerb-in"))} to ${T(v("your-kerb-out"))}`] }),
  "S04.4": cam(CRANE, "none", { cues: [`the stones are laid from the far row toward the camera, ${T(c(142.5))} to ${T(v("stones-end"))}`, `the counts go at ${T(v("counts-go"))}`, `See the line of stones? That's your eighty-five, ${T(s0("N0403_3"))} to ${T(s1("N0403_4"))}: the stones alone, sharp, lit from the lamps, with shadows`] }),
  "S04.5": cam(CRANE, "none; the lot falls back under the rule's soft ground-colour falloff"),
  "S05.2": cam(CRANE, "none: the frame the cut to the tag left", { cues: [`the plate ${T(v("plate-in"))} to ${T(v("plate-out"))}; .20 lit on One in five, the others on more than half`] }),
  "S05.3": cam(CRANE, "locked off: nothing moves but the lamps going out"),
  "S05.4": cam(CRANE, "locked off: five seconds in which nothing moves"),
  "S05.5": cam(CRANE, "none: a living hold", { cues: [`the eleven pulse at ${T(v("blue-pulse"))}`, `30 sets at ${T(on(word("N0503_4", "thirty")))}`] }),
  "S05.6": cam("leaving the crane position for the green group", "a descent and approach at one rate", { approach: "approach-quarter-lamp" }),
  "S06.1": cam("close on the quarter lamp, at about the height of its head, three-quarter: a lamp on its post with a quarter of its pool lit; shallow focus, the lit and dark lamps behind it soft", "none"),
  "S06.2": cam("from the quarter lamp to the head of the valley: higher and further back than the crane position, looking downstream over the lot", "one uncut step back, up and away along the lens axis, at one rate after a 12-frame ease, beginning on the word step; never to straight down", { cues: [`the counter runs at ${T(v("counter-runs"))} on ten thousand`] }),
  "S06.3": cam(TRAVEL, `begins to travel as the lights let go at ${T(c(213.5))}, and reaches their speed by ${T(c(216.0))}; the lot and its embers fall behind`),
  "S06.4": cam(TRAVEL, "travelling at one rate", { truth: NEAR_ROW }),
  "S06.5": cam(TRAVEL, "travelling at one rate"),
  "S07.2": cam(TRAVEL, "travelling at one rate: the approach is the clock", { approach: "approach-weir" }),
  "S07.3": cam(TRAVEL, `travels on at the same rate and passes through the weir: the camera crosses the paper's line at ${T(c(257.25))}, the middle of the contact`),
  "S07.4": cam(TRAVEL, `travelling; from ${T(on(word("N0705_1", "count")))} (the word count) it rises at one rate toward the steep end of its range, arriving at ${T(c(275.0))}, so that the widths can be read on the near row`, { truth: NEAR_ROW }),
  "S07.5": cam(TRAVEL + ". At the steep end of its range, 60 degrees", "travelling at one rate; the readout rides the blue edge on the near row", { truth: NEAR_ROW }),
  "S07.6": cam(TRAVEL, "travelling; it settles back toward 45 degrees by " + T(v("readout-out"))),
  "S08.2": cam(TRAVEL, "travelling at one rate: the approach is the clock", { approach: "approach-door" }),
  "S08.3": cam(TRAVEL, "travelling at the same rate through the silence: the door grows and nothing else changes", { approach: "approach-door" }),
  "S08.4": cam(TRAVEL, `the lights stop against the steel; the camera goes on at the same rate and passes through the slit with the thread, ${T(c(332.5))} to ${T(c(335.5))}`),
  "S08.5": cam(TRAVEL, "beyond the door, travelling at one rate with the thread"),
  "S08.6": cam(TRAVEL + ". At the steep end of its range", "travelling at one rate; the readout rides the blue edge down on the near row", { truth: NEAR_ROW }),
  "S08.7": cam(TRAVEL, "travelling, and beginning to slow"),
  "S09.1": cam(TRAVEL, "slows to a stop by " + T(v("camera-stops")) + ": the first stop since the lot"),
  "S09.2": cam("from the stopped travelling view down to 35 degrees, looking downstream, with a horizon", "THE ONE RESERVED MOVE, with the exposure"),
};
const SHOT_PLAN = !LOCKED ? null : { ruling: 32, rule: "The camera never looks straight down. The lot is a place seen from one crane position; the river is travelled, downstream, with the lights. What happens when is unchanged: only where the camera stands.",
  positions: { crane: CRANE, travelling: TRAVEL }, truth: NEAR_ROW, approaches: APPROACH,
  top_view: { planned: 1, allowed: `one, designed, in the page's sequence (rulings 32 and 47): the river becomes the page, ${T(PG.rise)} to ${T(PG.landed)}, under three seconds, ending registered on the page's own river. None in S04 to S09` } };
/* ------------------------------------------------------------------- shots */
// The script's numbered VISUAL items. `in` says how the picture arrives: "cut" (the script says so), "cut?" (a cut is
// implied, not stated), "continuous" (no cut). A beat's picture holds until the next beat begins.

const K = "Shot K";
const S = (id, t0, t1, how, kind, what, extra = {}) => ({ id, seq: id.slice(0, 3), ...span(t0, t1), in: how, kind, what, ...extra });
const shots = [
  ...(LOCKED ? [
    S("S00.1", 0, 1.5, "start", "black", `Black, ${BLACK}. Room tone`, ED42),
    S("S00.2", 1.5, POOL, "continuous", "type", "The Holmes sentence sets whole and plain on the black, with its attribution, and holds, still: four seconds to read it before the voice, then under N0001. Nothing is struck and nothing dims", ED42),
    S("S00.3", POOL, TYPE_OFF, "continuous", "type-pool", "Under N0002 the sentence stays and the black behind it opens very slowly, low in the frame, to one lamp's pool of light on wet ground: the image the film ends on, with nothing in it", ED42),
    S("S00.4", TYPE_OFF, SEQT.S01, "continuous", "pool", `On with a used car the type goes, all at once, over twelve frames. The pool of light holds alone, and the cut to Shot K (the same lamp, at dusk, with the car under it) comes ${T(SEQT.S01 - s1("N0002_3"))} s after the word car`, ED42),
  ] : [S("S01.1", 0, 2.5, "start", "black", `Black, ${BLACK}`)]),
  S("S01.2", c(2.5), c(7.5), "cut", "shotK", "Shot K, first use", { shotK: 1 }),
  S("S01.3", c(7.5), c(22.5), "continuous", "kerb-live", LOCKED ? `Live continuation matched to Shot K's last frame; from ${T(c(15.0))} the camera drifts in; from ${T(on(s0("N0201_1")) - 1.75)} the dusk exposure opens toward paper white and the drawn kerb is found beneath it (ruling 36)` : "Live continuation matched to Shot K's last frame; from 15.0 the camera drifts in and the dusk gives way to low sun; warm by 22.5"),
  S("S02.1", c(22.5), v("cut-panel"), "continuous", "first-telling", LOCKED ? `The hand-over completes: the car turns to the drawing on You've (${T(on(s0("N0201_1")))}) and the kerb is all drawn by ${T(on(s0("N0201_1")) + 0.25)}; the drawn car, camera round the front quarter; your shadow. It is the picture of: It's clean` : "The car in low sun, camera round the front quarter; your shadow"),
  ...(LOCKED ? [] : [S("S02.2a", c(29.0), v("cut-cluster"), "cut", "first-telling", "A door panel with the sky in it")]),   // dropped in the edit: see the lock table
  S("S02.2b", v("cut-cluster"), v("cut-shadows"), "cut", "first-telling", "The instrument cluster" + (LOCKED ? ": a dial at rest, no figure legible" : ", soft")),
  S("S02.2c", v("cut-shadows"), v("cut-tag"), "cut", "first-telling", `The pavement: the second shadow comes in and stops beside yours${LOCKED ? "; the arms meet at " + T(v("shadows-meet")) : ""}`),
  S("S02.3", v("cut-tag"), v("cut-folder"), "cut?", "object-tag", "The price tag, macro, turning on its string", { object: "tag" }),
  S("S02.4", v("cut-folder"), v("cut-card"), "cut?", "object-folder", "The folder set on the bonnet; pages turn", { object: "folder" }),
  S("S02.5", v("cut-card"), v("cut-keys"), "cut?", "object-card", `The card laid on the folder at ${T(v("card-laid"))}; slides back ${T(v("card-slide-0"))} to ${T(v("card-slide-1"))}; camera drifts off from ${T(v("card-slide-1"))}` + (LOCKED ? "; the cut comes while the drift is still moving" : ""), { object: "card" }),
  S("S02.6", v("cut-keys"), v("cut-door"), "cut?", "keys", "The keys, first time, on the string of a blank tag" + (LOCKED ? ": already entering on the cut" : "")),
  S("S02.7a", v("cut-door"), v("cut-rain"), "cut", "door", "The door: the car outside a front door at dusk, one window lit"),
  S("S02.7b", v("cut-rain"), v("cut-years"), "cut", "rain", "The rain: windscreen from inside"),
  S("S02.7c", v("cut-years"), v("end-card"), "cut", "years", "The years: the door framing through four seasons, slow dissolves"),
  S("S02.8", v("end-card"), c(90.0), "cut?", "end-card", LOCKED ? `The end card on the warm ground; from ${T(v("credit-rises"))} the credits roll up from the bottom edge at one rate for four seconds` : `The end card on the warm ground; the credit line rises from ${T(c(88.5))}`),
  S("S03.1", c(90.0), v("counter-first"), "continuous", "end-card", LOCKED ? "THE ROLL HALTS at y 900 with the second line's capitals just through the bottom edge. Nothing moves and nothing sounds; room tone; then one line of voice" : "The credit line halts at y 900. Nothing moves and nothing sounds"),
  S("S03.2", v("counter-first"), v("counter-alone"), "continuous", "end-card", LOCKED ? "The counter appears: it answers there's only one car" : "The counter appears, alone for two seconds"),
  S("S03.3", v("counter-alone"), c(107.0), "continuous", "end-card", "The end card holds, static and warm"),
  S("S03.4", c(107.0), c(115.0), "cut?", "rewind", "S02 read backwards, 67.5 s in 8 s, frames averaged; grade drains to neutral", { reverse_of: "S02", source_t0: c(22.5), source_t1: c(90.0), source_frames_per_frame: round(67.5 / 8, 4) }),
  S("S04.1", c(115.0), c(120.0), "cut", "shotK", "Shot K, second use", { shotK: 2 }),
  S("S04.2", c(120.0), v("lift-ends"), "continuous", "lot", LOCKED ? "The lift: one move up and back from Shot K's last frame to the crane position over the lot of a hundred. Exposure locks" : "Lift and pull back to straight down: the lot of a hundred. Exposure locks"),
  S("S04.3", v("group-1"), c(142.5), "continuous", "lot", `The lamps take colour${LOCKED ? ": blue, then each kind of wrong as it is named" : " group by group"}, ${T(v("group-1"))} to ${T(v("groups-end"))}; counts and names; your kerb framed ${T(v("your-kerb-in"))} to ${T(v("your-kerb-out"))}`),
  S("S04.4", c(142.5), v("rule-shot"), "continuous", "lot", `The stones are laid, ${T(c(142.5))} to ${T(v("stones-end"))}; the tag to ${T(v("stones-tag-out"))}` + (LOCKED ? "; the line of stones is pointed at, alone on the lot, from " + T(s0("N0403_3")) : "")),
  S("S04.5", v("rule-shot"), c(160.0), "continuous", "lot", "The rule sets in type as it is spoken"),
  S("S05.1", c(160.0), c(163.5), "cut", "object-tag", "The price tag from S02, regraded neutral", { object: "tag", reuse_of: "S02.3", grade: "neutral" }),
  S("S05.2", c(163.5), c(175.5), "cut", "lot", `The lot from above, unchanged; the plate ${T(v("plate-in"))} to ${T(v("plate-out"))}; ${LOCKED ? T(c(175.5) - v("plate-out")) + " seconds" : "three seconds"} of waiting`),
  S("S05.3", c(175.5), c(176.3), "continuous", "lot", "The strike: the lamps go out in 20 frames"),
  S("S05.4", c(176.3), c(181.5), "continuous", "lot", "Five seconds in which nothing moves and nothing is said"),
  S("S05.5", c(181.5), v("move-in"), "continuous", "lot", `Still the lot; the eleven blue lamps pulse once at ${T(v("blue-pulse"))}` + (LOCKED ? `; the figure 30 sets at ${T(on(word("N0503_4", "thirty")))}` : "")),
  S("S05.6", v("move-in"), c(202.5), "continuous", "lot", "Slow move in on the lamp at quarter brightness"),
  S("S06.1", c(202.5), v("step-back"), "continuous", "lot", "Close on the quarter lamp"),
  S("S06.2", v("step-back"), c(213.5), "continuous", "lot", LOCKED ? "Step back, up and away along the lens axis: each lamp resolves into a hundred lights" : "Pull back straight up: each lamp resolves into a hundred lights"),
  S("S06.3", c(213.5), c(220.5), "continuous", "river", "The lit lights let go and run downstream; the embers leave by the top"),
  S("S06.4", c(220.5), c(227.5), "continuous", "river", "The water levels"),
  S("S06.5", c(227.5), c(230.0), "continuous", "river", "Hold on the levelled river"),
  S("S07.1", c(230.0), v("cut-river-2"), "cut", "object-folder", "The folder from S02, regraded neutral", { object: "folder", reuse_of: "S02.4", grade: "neutral" }),
  S("S07.2", v("cut-river-2"), c(254.5), "cut", "river", `The river, travelling; the paper weir ahead; figures at the openings ${T(v("figure-blue"))} to ${T(v("figures-out"))}`),
  S("S07.3", c(254.5), c(260.0), "continuous", "river", "The water meets the gate"),
  S("S07.4", c(260.0), c(275.0), "continuous", "river", "Below the gate, before it levels"),
  S("S07.5", c(275.0), c(286.0), "continuous", "river", "The water levels, no cut, no voice; the readout rides the blue edge"),
  S("S07.6", c(286.0), c(300.0), "continuous", "river", `Wide and blue on the left, dim; the keys heard at ${T(v("key-2"))}; a trace of warmth from ${T(v("warmth-0"))}`),
  S("S07.7", c(300.0), c(305.0), "cut", "shotK", "Shot K, third use", { shotK: 3 }),
  S("S08.1", c(305.0), c(317.0), "cut", "object-card", "The card from S02, regraded neutral; the film stays; the second shadow withdraws", { object: "card", reuse_of: "S02.5", grade: "neutral" }),
  S("S08.2", c(317.0), c(327.5), "cut", "river", "The river, travelling; the workshop door ahead"),
  S("S08.3", c(327.5), c(332.5), "continuous", "river", "Two bars: the water approaches the door. Nothing sounds"),
  S("S08.4", c(332.5), c(335.5), "continuous", "river", "The water meets the door"),
  S("S08.5", c(335.5), v("level-3-0"), "continuous", "river", "The dark; the thread through the slit"),
  S("S08.6", v("level-3-0"), v("level-3-1"), "continuous", "river", LOCKED ? "The water levels; the readout rides the blue edge down, 46 to 11" : "The water levels; no readouts"),
  S("S08.7", v("level-3-1"), v("S09-starts"), "continuous", "river", "Hold, in the dark" + (LOCKED ? "; 11 on the edge" : "")),
  S("S09.1", v("S09-starts"), v("exposure-0"), "continuous", "river", `The river at locked exposure, nearly black; the camera has stopped by ${T(v("camera-stops"))}`),
  S("S09.2", v("exposure-0"), v("exposure-1"), "continuous", "river", "Exposure opens and the camera comes down to 35 degrees"),
  S("S09.3", v("exposure-1"), v("strands-shot"), "continuous", "river-low", `Hold the low view; the ONE HALF rule ${T(v("one-half-in"))} to ${T(v("one-half-out"))}`),
  S("S09.4", v("strands-shot"), v("white-current"), "continuous", "river-low", "The three strands give up their hue, one at a time" + (LOCKED ? ", a bar apart; each carries its name as it is said" : "")),
  S("S09.5", v("white-current"), v("white-shot-ends"), "continuous", "river-low", "One warm white current; the bloom; 89 at the stones"),
  S("S09.6", v("white-shot-ends"), v("S10-starts"), "continuous", "river-low", "Hold: white water and a blue thread"),
  S("S10.1", v("S10-starts"), v("cut-door-again"), "cut", "keys", `The keys, third time, ${LOCKED ? "under the street lamp at night (ruling 37)" : "neutral dusk"}; the string let go at ${T(v("keys-let-go"))}`),
  S("S10.2", v("cut-door-again"), v("tiles-stand"), "cut", "door-tiles", `The door from S02 in its warm grade, full frame; divides from ${T(v("tiles-divide"))}`, { reuse_of: "S02.7a", grade: "own warm" }),
  S("S10.3", v("tiles-stop-0"), LOCKED ? v("push-0") : c(473.0), "continuous", "door-tiles", LOCKED ? `Eighty-nine tiles stop, ${T(v("tiles-stop-0"))} to ${T(v("tiles-stop-1"))}. THE HUNDRED WITH ELEVEN WARM, HELD TEN SECONDS, no camera move: three in which nothing changes; from ${T(v("tiles-held-1"))} the years go on in all eleven; one stopped tile opens ${T(v("tiles-held-1") + 2.5)} to ${T(v("tiles-held-1") + 4.5)}` : `Eighty-nine tiles stop, ${T(c(467.5))} to ${T(c(470.0))}; then three seconds in which nothing changes`),
  S("S10.4", v("push-0"), v("close-ends"), "continuous", "door-tiles", LOCKED ? `The camera pushes toward one warm tile, ${T(v("push-0"))} to ${T(v("push-ends"))}; the years in one house, and something changes that does not change back; the shadow enters at ${T(v("shadow-enters"))} and passes the house` : "The years go on in the eleven warm tiles; the camera pushes toward one"),
  S("S10.5", v("pull-back-0"), c(502.5), "continuous", "door-tiles", LOCKED ? `The camera pulls back, ${T(v("pull-back-0"))} to ${T(c(492.5))}, until all hundred stand, eleven warm; the long shadow walks on, right to left, across the foot of the whole wall; its last step leaves at ${T(c(502.2))}` : "One long shadow walks from right to left across the foot of the frame", LOCKED ? {} : { overlaps: "S10.4" }),
  S("S11.1", c(502.5), c(505.0), "cut", "black", `Black, ${BLACK}. Room tone`),
  S("S11.2", c(505.0), v("gate-shadow"), "continuous", "type", "The sentence sets, four lines, each with its spoken phrase"),
  S("S11.3", v("gate-shadow"), c(532.0), "continuous", "type", "A gate's shadow passes down the type; three waves go to embers"),
  S("S11.4", c(532.0), c(538.5), "continuous", "type", "The two words move to centre and grow; the title stands"),
  S("S11.5", c(538.5), c(543.5), "cut", "shotK", "Shot K, fourth and last use", { shotK: 4 }),
  S("S11.6", c(543.5), v("last-black"), "continuous", "kerb-live", LOCKED ? `Live continuation: dusk to night over five seconds; one lamp's pool on black from ${T(c(550.5))}, held ${T(v("last-black") - s1("N1104_1"))} s after the last line and carried into the page's sequence without a cut` : "Live continuation: dusk to night over seven seconds; one lamp's pool on black from 550.5"),
  ...(LOCKED ? [] : [S("S11.7", 555.5, 557.5, "cut", "black", `Black, ${BLACK}`)]),                                         // no black after the story: the pool is the first picture of S12
  ...(LOCKED ? [
    S("S12.1", PG.t0, PG.river, "continuous", "kerb-live", "The lamp's pool on black, carried over from S11 without a cut; the one string line returns under it", ED45),
    S("S12.2", PG.river, PG.landed, "continuous", "river-to-page", `THE RIVER BECOMES THE PAGE. Out of the pool comes the last river of S09, white water and the blue thread, from the low camera, under Now, everything you just watched; on you can do yourself (${T(PG.rise)}) the camera rises and the river flattens, in one move of ${T(PG.landed - PG.rise)} s, onto the page's own river, registered on its banks`, { ...ED45, camera: cam("from S09's low view up to a map view of the film's river", `the designed top view of rulings 32 and 47: ${T(PG.landed - PG.rise)} s, once; it ends registered on the page's river, bank for bank, so the narrows of the film are seen to be the page's pinches`) }),
    S("S12.3", PG.landed, PG.move1, "continuous", "page", `THE TOP OF THE PAGE, HELD ${T(PG.move1 - PG.landed)} s with no scroll. The rest of the page draws in around its river (to ${T(PG.drawn)}); the question in the page's headline; the head of the river with its four bands, 55, 20, 15, 10; the list What could be true? Inset from ${T(PG.insetLot)}: the lot of a hundred with its four groups lit`, ED45),
    S("S12.4", PG.move1, PG.stop1, "continuous", "page", `The page moves down its river to the first clue, eased, ${T(PG.stop1 - PG.move1)} s, under Add the clues one at a time and you'll know every move: nothing has to be read while it moves`, ED45),
    S("S12.5", PG.stop1, PG.move2, "continuous", "page", `STOP ONE, THE PRICE, held ${T(PG.move2 - PG.stop1)} s: the page's first clue card and its river pinching at the first gate and widening again with the blue at 30. The pinch is replayed once, on pinching (${T(PG.pinch)}). Inset: the price tag under the street lamp (S05.1)`, ED45),
    S("S12.6", PG.move2, PG.stop2, "continuous", "page", `The page moves to the second clue, eased, ${T(PG.stop2 - PG.move2)} s`, ED45),
    S("S12.7", PG.stop2, PG.move3, "continuous", "page", `STOP TWO, THE FOLDER, held ${T(PG.move3 - PG.stop2)} s: the second card; the blue band opens to 46 on letting it back out (${T(PG.widen)}). Inset: the folder on the bonnet under the lamp (S07.1)`, ED45),
    S("S12.8", PG.move3, PG.stop3, "continuous", "page", `The page moves to the third clue, eased, ${T(PG.stop3 - PG.move3)} s`, ED45),
    S("S12.9", PG.stop3, PG.move4, "continuous", "page", `STOP THREE, THE MECHANIC, held ${T(PG.move4 - PG.stop3)} s: the third card; the blue narrows to a thread, 11. The line is ${T(s1("N1204_4") - s0("N1204_4"))} s, so the stop is mostly looked at. Inset: the card being slid back (S08.1)`, ED45),
    S("S12.10", PG.move4, PG.foot, "continuous", "page", `The page moves to its foot, eased, ${T(PG.foot - PG.move4)} s`, ED45),
    S("S12.11", PG.foot, PG.cases, "continuous", "page", `THE FOOT OF THE PAGE, HELD ${T(PG.cases - PG.foot)} s: What remains, and the page's decision: I will act once one action passes 85%; Buy it, 11%; Walk away, 89%; ENOUGH TO ACT. Insets, one after the other: the line of stones as it was laid (S04.4) from ${T(on(s0("N1205_1")))}; the one white current with 89 at the stones (S09.5) from ${T(PG.insetWhite)}. The verdict has ${T(PG.cases - s1("N1205_1"))} s after the line`, ED45),
    S("S12.12", PG.cases, PG.fwd[0], "continuous", "cases", `THE OTHER CASES. On But it was never really about cars the used-car page slides away to the left and the thirteen other cases arrive as river shapes, each with its name, building left to right into one delta by ${T(PG.fwd[0])}`, ED45),
    S("S12.13", PG.fwd[0], PG.invite, "continuous", "cases", `Three cases are brought forward in turn, each on its words and each for ${T(PG.fwd[1] - PG.fwd[0])} s: the bank text (case 01) at ${T(PG.fwd[0])}, the screening test (case 03) at ${T(PG.fwd[1])}, the quiet friend (case 09) at ${T(PG.fwd[2])}`, ED45),
    S("S12.14", PG.invite, SEQT.S13, "continuous", "cases", `THE INVITATION. The delta stands behind. In front, from the real page, its three headings, each arriving on its words and staying: What could be true? (${T(PG.head[0])}), New evidence (${T(PG.head[1])}), What remains (${T(PG.head[2])}). On Go on (${T(PG.goOn)}) the address grows to reading size, centre, and holds to the last frame of the film`, ED45),
    S("S13.1", SEQT.S13, PG.rest, "continuous", "credits", `The delta falls back to the ground colour in two seconds. The halted roll of the first telling re-enters at the height where it stopped and finishes its rise at the rate it stopped at, ${roll} px a second (of 1080): both credit lines come to rest at ${T(PG.rest)}. The address stays at reading size; the attributions stand small at the foot`, ED45),
    S("S13.2", PG.rest, TOTAL, "continuous", "last-card", `The last picture, held ${T(TOTAL - PG.rest)} s (ruling 39: the final image is a picture): the lamp's pool on black comes up low in the frame under the credits at rest, the attributions and the address; fade over the last twelve frames`, ED45),
  ] : []),
];
if (LOCKED) for (const s of shots) if (CAMERA[s.id]) s.camera = CAMERA[s.id];
const SHOT_K = shots.filter(s => s.shotK).map(s => ({ use: s.shotK, shot: s.id, t0: s.t0, t1: s.t1, f0: s.f0, f1: s.f1, frames: s.frames }));

/* -------------------------------------------------------------------- text */
// role: judgement = Bodoni Moda italic; statement = Hanken Grotesk; measurement = Spline Sans Mono (rule 10).
// `event` groups strings that arrive as one thing; the director's limit (fewer than forty) counts those.

const FONT = { judgement: "Bodoni Moda italic", statement: "Hanken Grotesk", measurement: "Spline Sans Mono" };
const text = [];
const X = (id, event, string, role, size, colour, t0, t1, where, extra = {}) => { const e = { id, event, seq: seqOf(t0), string, role, font: FONT[role], size_px: size, colour, ...span(t0, t1), where, src: "script", ...extra }; text.push(e); return e; };
const D = why => ({ src: "derived", why });

X("T01", "E01", "MECHANIC", "measurement", null, "#101317 on white", v("card-laid"), v("cut-keys"), "printed on the card, a prop inside the picture", { prop: true, also: `the same frames return in the rewind (S03) and at ${T(c(305.0))} to ${T(c(317.0))} (S08)`, note: "not a type event; size is the prop's" });
X("T02", "E02", "The End", "judgement", 150, INK, v("end-card"), c(107.5), "centred on the warm ground", { note: "stands alone for three seconds; gone in the first half second of the rewind" });
X("T03", "E03", "CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON", "measurement", 24, PALE, v("credit-rises"), v("type-off"), `rises from the bottom edge at ${roll} px a second (of 1080)${LOCKED ? ", one rate, no ease, for four seconds" : ""}; halts at ${T(c(90.0))}`, { capitals: true, halts: { ...at(c(90.0)), ...Y(900) }, rise_px_per_s_1080: roll,
  ...(LOCKED ? { enters: { ...at(v("credit-rises")), ...Y(900 + roll * (c(90.0) - v("credit-rises"))) }, roll: { lines: 2, spacing_px_1080: 190, seconds: c(90.0) - v("credit-rises"), ease: "none" }, note: "goes with The End in the first half second of the rewind (ruling 39: nothing is printed over the rewind's end)" } : { dims: { ...span(c(107.0), c(115.0)), colour: DIM }, note: `cuts out with the picture at ${T(c(115.0))}` }) });
if (LOCKED) X("T03b", "E03", "DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE", "measurement", 24, PALE, r3(c(90.0) - 3 / FPS), v("type-off"), "the second line of the roll, 190 px (of 1080) under the first: cut off by the bottom edge when the roll halts", { capitals: true, clipped_by: "the bottom edge of the active picture", at_halt: Y(1090), ...ED(39, `jury, editor: at ${T(c(90.0))} the roll stops dead with the top of the second line just broken through the bottom edge. Cut-off type cannot be mistaken for a layout. Its first frame in view is planned as three frames before the halt; the title designer sets it from the type's cap height`) });
const RULED33 = LOCKED ? { ruling: 33 } : {};
const counterString = i => LOCKED ? COUNTERS[i] : COUNTERS[i].replace(/^[A-Z]+ LIT/, "WORLDS LIT");   // ruling 33f: the counter says what the voice says (curbs, then lights); the script printed WORLDS
X("T04", "E04", counterString(0), "measurement", 24, GREY, v("counter-first"), v("type-off"), "lower right", { counter: true, lit: 1, of: 1, ...RULED33, ...(LOCKED ? { note: "off the end card until there's only one car has been said (ruling 33f)" } : {}) });
X("T05", "E05", counterString(1), "measurement", 24, GREY, v("lift-ends"), c(175.5), "lower right", { counter: true, lit: 100, of: 100, ...RULED33, hidden: [span(c(160.0), c(163.5))], ...D("the script gives the counter in shot S04.2 without an instant; set at the end of the lift, when the lot is whole. Hidden over the full-frame tag: the counter belongs to the lot and the river") });
const groupAt = [v("group-1"), v("group-2"), v("group-3"), v("group-4")];
HYP.forEach((h, i) => {
  X(`T06${"abcd"[i]}`, "E06", String(HUNDRED[0].whole[i]), "measurement", 64, hue[i], groupAt[i], v("counts-go"), `above the ${h.hue} group`, { kind: i, ...D("eight seconds for four groups, from the left: one every two seconds") });
  X(`T06${"efgh"[i]}`, "E06", LOCKED ? CAPTION[i] : h.name, "statement", 32, INK, groupAt[i], v("names-fade"), `below the ${h.hue} group`, { kind: i, ...D("with its count"), ...(LOCKED && i ? { ruling: 33, note: "the caption this kind carries again in S09, set as its group lights on the narrator's naming of it" } : {}) });
});
X("T07", "E07", `ENOUGH TO ACT ${BAR_PCT}`, "measurement", 22, TAG, v("stones-end"), v("stones-tag-out"), `at the foot of the stones, x ${STONES.x}`);
X("T08a", "E08", LOCKED ? "Don't ask what it means." : "Do not ask what it means.", "judgement", 72, INK, v("rule-line-1"), c(160.0), "centred, first of two lines, on a soft ground-colour falloff", { spoken_in: "N0404", note: "the printed words are the spoken words" + (LOCKED ? ": since the conversational rewrite the voice says Don't, and so does the card (script/narration.changes.md)" : "") });
X("T08b", "E08", LOCKED ? "Ask at how many curbs it would happen." : "Ask at how many kerbs it would happen.", "judgement", 72, INK, v("rule-line-2"), c(160.0), "centred, second of two lines", { spoken_in: "N0404", ...(LOCKED ? { ruling: 34 } : {}), note: LOCKED ? "printed as spoken: curbs (ruling 34)" : "set as kerbs; the voice file spells it curbs" });
X("T09", "E09", "LISTED 15% UNDER", "measurement", 26, INK, v("listed"), c(163.5), "lower third, over the tag", D("the script says now, and not before, within 160.0 to 163.5; set with the start of N0501"));
X("T10a", "E10", GATES[0].figures.join("  "), "measurement", 24, "each figure in its group's hue", v("plate-in"), v("plate-out"), "the plate, above the four groups", { figures: GATES[0].figures, colours: hue });
X("T10b", "E10", "HOW OFTEN THE PRICE IS THIS LOW", "measurement", 16, TAG, v("plate-in"), v("plate-out"), "under the plate");
X("T11", "E11", counterString(2), "measurement", 24, GREY, c(176.3), v("counter-runs"), "lower right", { counter: true, lit: HUNDRED[1].left, of: 100, ...RULED33, note: `during the strike, ${T(c(175.5))} to ${T(c(176.3))}, the counter shows the number of lamps lit on that frame` });
if (LOCKED) X("T41", "E39", `${STAGE_PCT[1][0]}`, "measurement", 64, hue[0], r3(on(word("N0503_4", "thirty"))), THIRTY_OUT, "at the right-hand edge of the blue group, in the place and size the readout takes on the river's blue edge", { figure: true, share_of: [HUNDRED[1].whole[0], HUNDRED[1].left], exact_pct: STAGE_PCT[1][0], ...ED(33, "ruling 33b: eleven of thirty-seven is about thirty in a hundred; the figure sets on the word thirty of which comes to about thirty out of a hundred, a hundred seconds before thirty has become forty-six. It stays through it's only eleven of these curbs, while the camera begins to close on the green group") });
X("T12", "E12", counterString(3), "measurement", 24, GREY, v("counter-runs"), c(254.5), "lower right", { counter: true, lit: LIT[1], of: 10000, ...RULED33, runs_in: { ...span(v("counter-runs"), r3(v("counter-runs") + 18 / FPS)), from: COUNTERS[2] }, hidden: [span(c(230.0), v("cut-river-2"))], note: "runs from 37 OF 100 in 18 frames, on Ten thousand" });
GATES[1].figures.forEach((fig, i) => X(`T13${"abcd"[i]}`, "E13", fig, "measurement", 22, hue[i], i ? v("figures-others") : v("figure-blue"), v("figures-out"), `on the paper beside the ${HYP[i].hue} opening`, { kind: i }));
X("T14", "E14", counterString(4), "measurement", 24, GREY, c(260.0), c(332.5), "lower right", { counter: true, lit: LIT[2], of: 10000, ...RULED33, hidden: [span(c(300.0), c(317.0))], note: `during the gate, ${T(c(254.5))} to ${T(c(260.0))}, the counter shows the lights lit on that frame; hidden over Shot K and the card` });
X("T15", "E15", `${STAGE_PCT[1][0]}`, "measurement", 64, hue[0], c(275.0), v("readout-out"), "rides the blue edge; exposed with the frame", { readout: true, from: STAGE_PCT[1][0], to: STAGE_PCT[2][0], counts: span(c(275.0), c(286.0)), final_string: `${STAGE_PCT[2][0]}`, note: `the whole percent of the blue strand's share of the valley on that frame; stops on the frame of the harp chord at ${T(c(286.0))}; holds to ${T(v("readout-out"))}` });
if (LOCKED) X("T42", "E40", `${STAGE_PCT[2][0]}`, "measurement", 64, hue[0], v("level-3-0"), v("S09-starts"), "rides the blue edge; exposed with the frame: the place and size of the readout 30 to 46", { readout: true, from: STAGE_PCT[2][0], to: STAGE_PCT[3][0], counts: span(v("level-3-0"), v("level-3-1")), final_string: `${STAGE_PCT[3][0]}`, legibility: "the charter's floor for readouts in the dark (about 4.5 to 1) applies: this is the darkest frame a figure is set on",
  note: `the whole percent of the blue strand's share of the valley on that frame, falling; arrives at ${STAGE_PCT[3][0]} at ${T(v("level-3-1"))}, inside the word eleven; holds to ${T(v("S09-starts"))}`, ...ED(33, "ruling 33c: forty-six falls to eleven as a counting figure, same place and size as thirty to forty-six. The audience was taught to read the edge with a number and now keeps it at the largest move in the film") });
X("T16", "E16", counterString(5), "measurement", 24, GREY, c(335.5), v("exposure-0"), "lower right; exposed with the frame", { counter: true, lit: LIT[3], of: 10000, ...RULED33, note: `during the door, ${T(c(332.5))} to ${T(c(335.5))}, the counter shows the lights lit on that frame` });
X("T17", "E17", "ONE HALF", "measurement", 22, INK, v("one-half-in"), v("one-half-out"), `tag on a thin ink rule across the water at the middle of the valley, x ${FRAME.W / 2}`);
if (LOCKED) [[1, "N0904_2"], [2, "N0904_4"], [3, "N0904_6"]].forEach(([k, id]) => X(`T43${"abc"[k - 1]}`, "E41", CAPTION[k], "statement", 32, INK, r3(on(s0(id))), v("white-current"), `on the ${HYP[k].hue} strand, low in the frame`, { kind: k, spoken_in: "N0904", same_string_as: `T06${"efgh"[k]}`, ...ED(33, "ruling 33a: the captions of S04 return on the strands as the narrator names each kind; each stays while its strand gives up its hue and goes when the three are one white current") }));
X("T18", "E18", `${Math.round((1 - STAGE[3][0]) * 100)}`, "measurement", LOCKED ? 64 : 40, INK, v("eighty-nine-in"), v("eighty-nine-out"), `at the stones, x ${STONES.x}, where the white water crosses them`);
const HOLMES = [["When you have eliminated the impossible", v("holmes-1")], ["whatever remains,", v("holmes-2")], ["however improbable,", v("holmes-3")], ["must be the truth.", v("holmes-4")]];
HOLMES.forEach(([s, t], i) => X(`T19${"abcd"[i]}`, "E19", s, "judgement", 64, INK, t, c(532.0), `line ${i + 1} of four, broken by sense`, { spoken_in: "N1101" }));
X("T20", "E20", "SHERLOCK HOLMES \u00b7 IN ARTHUR CONAN DOYLE'S THE SIGN OF THE FOUR \u00b7 1890", "measurement", 22, GREY, v("doyle"), c(532.0), "below the sentence", { capitals: true, ruling: "D3-9", note: `goes to ember with the last wave, ${T(v("wave-3"))}. The owner's note D3-9: one attribution for both Holmes cards` });
X("T21", "E21", "What Remains", "judgement", 160, INK, c(532.0), c(538.5), "centre: the two lit words move to centre and grow; the title stands once", { note: "formed from the lit words whatever remains; out by 538.5. The script does not say how whatever becomes What: a question for the titles department" });
const CASES = ["Bank text scam", "DNA match", "Screening test", "K2-18b life", "Amelia Earhart", "Rookie quarterback", "Silent recruiter", "Layoffs", "Quiet friend", "Government shutdown", "Walnut headline", "AI essay", "El Nino"];
const caseAt = i => r3(PG.cases + Math.round(i * (PG.fwd[0] - PG.cases) / 13 * FPS) / FPS);      // the thirteen arrive left to right while But it was never really about cars is said
if (LOCKED) {
  X("T44", "E42", "When you have eliminated the impossible, whatever remains, however improbable, must be the truth.", "judgement", 64, INK, 1.5, r3(TYPE_OFF + 0.5), "the prologue: the whole sentence, set plainly on the black, broken by sense as in S11; it does not arrive phrase by phrase and nothing is struck", { ...ED42, same_words_as: "T19a to T19d", note: `read by the eye, not the voice: ${T(s0("N0001_1") - 1.5)} s before the narrator answers it; goes over twelve frames from the word with` });
  X("T45", "E42", "SHERLOCK HOLMES \u00b7 IN ARTHUR CONAN DOYLE'S THE SIGN OF THE FOUR \u00b7 1890", "measurement", 22, GREY, 1.5, r3(TYPE_OFF + 0.5), "below the sentence", { capitals: true, ...ED42 });
  X("T46", "E43", "What Remains", "judgement", 64, INK, PG.caption, PG.move1, "the caption that introduces the page: its name in the title's face, over the page's head, on called What Remains", { spoken_in: "N1202", ...ED45 });
  X("T39", "E38", "github.com/apollostream/what-remains", "measurement", 16, INK, PG.caption, TOTAL, "small under the caption, then small at the foot of the frame through the whole sequence; on Go on it grows to reading size, centre, and holds to the last frame", { grows: { ...span(PG.goOn, r3(PG.goOn + 1)), to_px: 34 }, reading_size: { ...span(r3(PG.goOn + 1), TOTAL), size_px: 34, seconds: r3(TOTAL - PG.goOn - 1) }, fade: { ...span(r3(TOTAL - 12 / FPS), TOTAL), to: BLACK }, ...ED45, note: "ruling 45: the address held long enough to copy. It is on screen from the caption to the end, and at reading size for the last quarter of a minute" });
  CASES.forEach((name, i) => X(`T${26 + i}a`, "E25", name, "statement", 22, INK, caseAt(i), r3(SEQT.S13 + 2), "under its river in the delta; at 46 px while its case is forward", { case: i + 1, ...([0, 2, 8].includes(i) ? { forward: span(PG.fwd[[0, 2, 8].indexOf(i)], [PG.fwd[1], PG.fwd[2], PG.invite][[0, 2, 8].indexOf(i)]), forward_size_px: 46 } : {}), ...ED45 }));
  X("T22", "E22", "CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON", "measurement", 24, `${DIM} brightening to ${PALE}`, SEQT.S13, TOTAL, "re-enters at y 900 where it halted and finishes its rise to y 500; at rest through the last picture", { capitals: true, from: Y(900), to: Y(500), rise_px_per_s_1080: roll, stops: at(PG.rest), ...ED45 });
  X("T23", "E22", "DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE", "measurement", 24, GREY, SEQT.S13, TOTAL, "under the first credit: the second line of the roll, 190 px under the first, as it stood cut off at the halt", { capitals: true, from: Y(1090), to: Y(690), rise_px_per_s_1080: roll, ...ED45 });
  X("T40", "E38", null, "measurement", 16, GREY, SEQT.S13, TOTAL, "small at the foot of the frame, under the address, from the start of the credits", { string_from: "samples/MANIFEST.tsv at build time: the attributions the sample licences require", ...ED45 });
}

/* ----------------------------------------------------------------- picture */

const picture = [];
const P = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; picture.push(e); return e; };
const strikeEnd = c(175.5) + 20 / FPS;

P("shotK-1", c(2.5), c(7.5), "Shot K, first use, the same 120 frames", { shotK: 1 });
P("drift-in", c(15.0), c(22.5), LOCKED ? "the camera drifts toward the car at walking pace" : `the camera drifts toward the car at walking pace; dusk gives way to low sun; warm by ${T(c(22.5))}`);
if (LOCKED) { const you = on(s0("N0201_1"));
  P("hand-over", r3(you - 1.75), r3(you + 0.25), "THE HAND-OVER, one idea: the dusk exposure opens toward paper white and the drawing is found beneath it, its shapes registered to Shot K's (lamp post, car, kerb line stay where they are). No bands, no thresholds", { registered: ["lamp post", "car", "kerb line"], ...ED(36, "ruling 36 and jury, editor: the giving-way was finished 1.1 s before the line it belongs to. It starts 1.75 s before You've already decided, so that the last thing to turn, the car, turns on You've") });
  P("car-turns", you, null, "the car, the last shape to turn, becomes the drawn car on You've", { spoken_in: "N0201", ...ED(36, "on the frame the word begins") }); }
P("shadows-meet", v("shadows-meet"), null, "the two shadows' arms meet for a moment", D("the script gives the shot (33.7 to 35.5) and not the instant: planned one second into it"));
P("card-laid", v("card-laid"), null, "the card is laid on the folder");
P("card-slides", v("card-slide-0"), v("card-slide-1"), "a shadow crosses the bonnet from the right and the card slides back about a hand's width");
P("keys-received", v("cut-keys"), v("cut-door"), "the keys come down into frame on a string and hang there turning");
[["leaves", 0], ["snow light", 2.25], ["blossom", 4.5], ["long evening", 6.75]].forEach(([s, dt], i) => P(`season-${i + 1}`, v("cut-years") + dt, v("cut-years") + dt + 2.25, `the years: ${s}`, { via: "cut-years", ...D("nine seconds through four seasons, a little over two seconds each: 2.25 s apiece") }));
P("end-card", v("end-card"), null, "The End appears; the D major cadence begins");
P("credit-rises", v("credit-rises"), c(90.0), LOCKED ? "the credits roll: the first line rises from the bottom edge at one rate, 50 px a second (of 1080), with no ease, for four seconds; the second follows 190 px under it" : "the first credit line rises from the bottom edge at 120 px a second");
P("the-stop", c(90.0), c(92.5), LOCKED ? "THE FILM STOPS. The roll halts dead at y 900 with the second line cut off by the bottom edge; nothing moves and nothing sounds" : "THE FILM STOPS. The credit halts at y 900; nothing moves and nothing sounds", { stop: true, ...Y(900) });
P("counter-first", v("counter-first"), v("counter-alone"), LOCKED ? "the counter appears for the first time, after there's only one car, and is alone until the question" : "the counter appears for the first time and has two seconds alone", { string: counterString(0) });
P("rewind", c(107.0), c(115.0), `the first telling runs backwards; the grade drains from amber-rose to neutral; The End is gone by ${T(c(107.5))}` + (LOCKED ? ", and the credit and the counter with it: nothing is printed over the rewind" : ""), { grade: { from: "amber-rose", to: "neutral" } });
P("shotK-2", c(115.0), c(120.0), "Shot K, second use, forwards, exact", { shotK: 2 });
P("lift", c(120.0), v("lift-ends"), LOCKED ? "the camera lifts and pulls back in one move to the crane position: a hundred curbs seen as a place, rows receding into haze (ruling 32)" : "the camera lifts and pulls back until it looks straight down on a hundred kerbs");
P("exposure-locks", v("lift-ends"), null, "exposure locks, for the next four minutes", { light: 1, note: LOCKED ? `fixed from ${T(v("lift-ends"))} to ${T(v("exposure-0"))}` : "rule 4 says locked from the first frame of S04; shot S04.2 says it locks here. Either way it is fixed from 128.5 to 375.0" });
HYP.forEach((h, i) => P(`group-lights-${h.hue}`, groupAt[i], r3(groupAt[i] + 2), `the ${h.hue} lamps take colour: ${LAMP_PICTURE[i].lamps} lamps, ${LAMP_PICTURE[i].lamps / 5} columns` + (LOCKED && i ? `, as the narrator names the kind: ${CAPTION[i]}` : ""), { kind: i, lamps: LAMP_PICTURE[i].lamps, ...D("130.5 to 138.5 in four equal steps from the left") }));
P("your-kerb", v("your-kerb-in"), v("your-kerb-out"), "one cell in the blue group carries a thin ink frame", { lamp: YOU_LAMP, col: LAMPS[YOU_LAMP].col, row: LAMPS[YOU_LAMP].row });
P("names-fade", v("names-fade"), null, "the four names fade; the counts stay");
P("stones-laid", c(142.5), v("stones-end"), LOCKED ? "the stones are laid down the lot from the far row to the near one, twenty groups, each a thing with height, a lit top and a shadow, finishing as the voice reaches the number" : "the stones are laid down the lot from top to bottom, twenty groups, finishing as the voice reaches the number", { x: STONES.x, groups: STONES.groups });
P("counts-go", v("counts-go"), null, LOCKED ? "the four counts go; the stones' tag stays" : "the four counts and the stones' tag go");
if (LOCKED) P("stones-pointed-at", r3(on(s0("N0403_3"))), v("stones-tag-out"), "See the line of stones? That's your eighty-five: the stones stand complete and alone on the lot, with their tag; nothing new arrives", { x: STONES.x, spoken_in: "N0403", ...ED(33, "ruling 33d: the bar is pointed at once, in words, when it is set, and must read as a line of stones. The lot team gives it the weight of an object here; it may dim afterwards") });
P("rule-clears", c(160.0), null, "the rule clears on the cut and is never shown again");
P("tag-neutral", c(160.0), c(163.5), "the price tag, the same frames regraded neutral");
P("plate", v("plate-in"), v("plate-out"), `the plate of four figures stands above the groups; then ${LOCKED ? T(c(175.5) - v("plate-out")) : "three"} seconds in which the lot waits`, { figures: GATES[0].figures });
if (LOCKED) { P("plate-sound", r3(on(s0("N0502_2"))), null, "the blue figure of the plate, .20, is lit on One in five", { figure: GATES[0].figures[0], kind: 0, spoken_in: "N0502", ...ED(40, "jury, editor: the plate's figures were specks under the two sentences they carry. Each is lit as it is said") });
  P("plate-others", r3(on(word("N0502_4", "more"))), null, "the three other figures of the plate are lit on more than half", { figures: GATES[0].figures.slice(1), spoken_in: "N0502", ...ED(40, "as above") });
  P("thirty", r3(on(word("N0503_4", "thirty"))), THIRTY_OUT, "the figure 30 stands at the blue group: eleven of thirty-seven", { string: `${STAGE_PCT[1][0]}`, ...ED(33, "ruling 33b") }); }
P("gate-1-strike", c(175.5), r3(strikeEnd), "THE STRIKE. The lamps go out at every kerb where the price would have been higher, in 20 frames, seeded scatter", { gate: 1, clue: CLUES[0].key, frames: 20, lamps_out: LAMP_PICTURE.map(p => p.out), lamps_lit: LAMP_PICTURE.map(p => p.lit), lamps_part: LAMP_PICTURE.map(p => p.part), quarter_lamp: QUARTER_LAMP, light_from: EXPOSURE.light[0], light_to: EXPOSURE.light[1], counter_from: COUNTERS[1], counter_to: COUNTERS[2], each_lamp_frames: 8, order: `lamp l starts to go out at frame ${T(c(175.5))} * 24 + LAMPS[l].strike * 12 and is an ember 8 frames later (rule 2), so all are out within the 20`, note: `the script writes the end as ${T(c(176.3))}; twenty frames end at 176.333` });
P("after-strike", c(176.3), c(181.5), "five seconds in which nothing moves and nothing is said", { stop: true });
P("blue-pulse", v("blue-pulse"), null, "the eleven blue lamps pulse once, on Eleven of them are sound", { lamps: LAMPS.filter(l => l.kind === 0 && l.lit === 1).map(l => l.lamp) });
P("move-in-quarter", v("move-in"), c(202.5), "slow move in toward the green group, ending close on the lamp at quarter brightness", { lamp: QUARTER_LAMP, col: LAMPS[QUARTER_LAMP].col, row: LAMPS[QUARTER_LAMP].row });
P("pull-back", v("step-back"), c(213.5), LOCKED ? "one uncut step back, up and away along the lens axis, never to straight down: each lamp's pool resolves into a hundred lights" : "one uncut pull-back, straight up: each lamp's pool resolves into a hundred lights", { lit: LIT[1], by_kind: STRAND_PX[0].map((_, i) => HUNDRED[1].exact[i] * 100) });
P("counter-runs", v("counter-runs"), r3(v("counter-runs") + 18 / FPS), "the counter runs from 37 OF 100 to 3,725 OF 10,000 in 18 frames", { from: COUNTERS[2], to: COUNTERS[3], frames: 18 });
P("lights-let-go", c(213.5), c(220.5), "the lit lights run down the picture into the valley; the embers stay on the lot and leave by the top of frame", { embers: 10000 - LIT[1] });
P("level-1", c(220.5), c(227.5), "THE WATER LEVELS, first time. The blue edge crosses from the lot's width to its share", { level: 1, blue_edge_from: BLUE_EDGE_X[0], blue_edge_to: BLUE_EDGE_X[1], widths_from: STRAND_PX[0], widths_to: STRAND_PX[1], problem_water_to_pct: PROBLEM_WATER[1].reachPct });
P("folder-neutral", c(230.0), v("cut-river-2"), "the folder on the bonnet, the same frames regraded neutral");
P("gate-2-in-view", v("cut-river-2"), c(254.5), "the paper weir ahead, four openings" + (LOCKED ? ": first seen far downstream on the cut and approached at one rate until the water meets it" : ""), { gate: 2, openings_px: GATES[1].px, ...(LOCKED ? { approach: "approach-weir" } : {}) });
P("gate-2-figures", v("figure-blue"), v("figures-out"), "each opening carries its own figure" + (LOCKED ? `: the blue opening's on Seven, the three others at ${T(v("figures-others"))} on of the others` : ""), { figures: GATES[1].figures });
P("gate-2-contact", c(254.5), c(260.0), "THE FOLDER GATE. The water meets the paper", { gate: 2, clue: CLUES[1].key, openings_px: GATES[1].px, lit_from: LIT[1], lit_to: LIT[2], light_from: EXPOSURE.light[1], light_to: EXPOSURE.light[2], counter_from: COUNTERS[3], counter_to: COUNTERS[4] });
P("level-2", c(275.0), c(286.0), "THE WATER LEVELS, second time: one take, no cut, no voice. The blue edge walks out; the readout counts", { level: 2, blue_edge_from: BLUE_EDGE_X[1], blue_edge_to: BLUE_EDGE_X[2], widths_from: STRAND_PX[1], widths_to: STRAND_PX[2], readout_from: STAGE_PCT[1][0], readout_to: STAGE_PCT[2][0], problem_water_to_pct: PROBLEM_WATER[2].reachPct, short_of_middle_px: FRAME.W / 2 - BLUE_EDGE_X[2] });
if (LOCKED) P("count-against-share", r3(on(word("N0705_1", "count"))), c(275.0), `COUNT AGAINST SHARE, on its sentence: the frame has thinned to 1,670 lights of 3,725, and the camera rises so that the blue strand's width across the marked near row can be read; the levelling that widens it begins at ${T(c(275.0))}`, { spoken_in: "N0705", lit_from: LIT[1], lit_to: LIT[2], blue_px_from: STRAND_PX[1][0], blue_px_to: STRAND_PX[2][0], ...ED(33, "ruling 33e: count against share gets its own picture on its sentence: the light thins while the blue visibly widens. The thinning is behind us (the gate); the widening begins a second after the share") });
P("warmth-trace", v("warmth-0"), v("warmth-1"), "the grade takes back a trace of the first telling's warmth, then lets it go");
P("readout-out", v("readout-out"), null, "the readout 46 goes");
P("shotK-3", c(300.0), c(305.0), "Shot K, third use; it arrives on: and you stand there", { shotK: 3 });
P("card-neutral", c(305.0), c(317.0), "the card, the same frames regraded neutral; this time the film stays");
P("card-slides-again", v("card-slide-again-0"), v("card-slide-again-1"), "the shadow crosses and the card slides back", { same_frames_as: "card-slides", offset_s: r3(v("card-slide-again-0") - v("card-slide-0")) });
P("shadow-withdraws", v("card-slide-again-1"), c(317.0), "in the hold the second shadow shortens and withdraws from frame");
P("gate-3-in-view", c(317.0), c(327.5), "the workshop door ahead: a band of dark steel, no plate, no figures" + (LOCKED ? "; first seen far downstream on the cut, a thing with height, and approached at one rate" : ""), { gate: 3, openings_px: GATES[2].px, ...(LOCKED ? { approach: "approach-door" } : {}) });
P("approach", c(327.5), c(332.5), "two bars: the water approaches the door. Nothing else happens and nothing sounds" + (LOCKED ? `. The door grows through the silence at the rate it has kept since ${T(c(317.0))}: it is the only thing that moves, and the water reaches it at ${T(c(332.5))}` : ""), { stop: true, ...(LOCKED ? { approach: "approach-door" } : {}) });
P("gate-3-contact", c(332.5), c(335.5), "THE DOOR. Blue stops against steel almost entire; one thread comes through the slit", { gate: 3, clue: CLUES[2].key, openings_px: GATES[2].px, lit_from: LIT[2], lit_to: LIT[3], light_from: EXPOSURE.light[2], light_to: EXPOSURE.light[3], counter_from: COUNTERS[4], counter_to: COUNTERS[5] });
P("level-3", v("level-3-0"), v("level-3-1"), LOCKED ? "THE WATER LEVELS, third time, in the dark. The blue edge falls back and the readout falls with it, 46 to 11" : "THE WATER LEVELS, third time, in the dark. The blue edge falls back; no readouts", { level: 3, blue_edge_from: BLUE_EDGE_X[2], blue_edge_to: BLUE_EDGE_X[3], widths_from: STRAND_PX[2], widths_to: STRAND_PX[3], problem_water_to_pct: PROBLEM_WATER[3].reachPct, past_stones_px: PROBLEM_WATER[3].px });
P("camera-stops", v("camera-stops"), null, "by now, for the first time since the lot, the camera has come to a stop", { stop: true });
P("exposure-opens", v("exposure-0"), v("exposure-1"), "THE ONE RESERVED MOVE. Exposure opens and the camera comes down to 35 degrees, looking downstream. No light is added and none moves", { gain_from: 1, gain_to: EXPOSURE.gain, stops: EXPOSURE.stops, light_from: EXPOSURE.light[3], light_to: 1, lit: LIT[3], camera_angle_deg: 35, dark_since: c(332.5), seconds_in_dark: v("exposure-0") - c(332.5) });
P("one-half-rule", v("one-half-in"), v("one-half-out"), "a thin ink rule stands across the water at the middle of the valley", { x: FRAME.W / 2, widest_strand: { kind: 1, from_pct: round(STRAND_X[3][1] / FRAME.W * 100, 1), to_pct: round((STAGE[3][0] + STAGE[3][1]) * 100, 1), wide_pct: round(STAGE[3][1] * 100, 1), from_x: STRAND_X[3][1], to_x: STRAND_X[3][2] } });
[[1, v("walk-away-1")], [2, v("walk-away-2")], [3, v("walk-away-3")]].forEach(([k, t]) => P(`walk-away-${HYP[k].hue}`, t, LOCKED ? r3((fr(t) + 20) / FPS) : r3(t + 20 / FPS), `WALK AWAY. The ${HYP[k].hue} strand gives up its hue in place, over 20 frames`, { kind: k, from: hue[k], to: WARM_WHITE, frames: 20, x0: STRAND_X[3][k], x1: STRAND_X[3][k + 1], spoken_in: "N0904" }));
P("white-current", v("white-current"), v("white-shot-ends"), "one warm white current from the right bank to the blue edge, over the stones", { x0: BLUE_EDGE_X[3], x1: FRAME.W, blue_thread_px: BLUE_EDGE_X[3] });
P("bloom-peak", v("bloom"), null, "THE BLOOM. The brightest frame of the film");
P("eighty-nine", v("eighty-nine-in"), v("eighty-nine-out"), "one figure at the stones", { string: `${Math.round((1 - STAGE[3][0]) * 100)}`, x: STONES.x });
P("keys-third", v("S10-starts"), v("cut-door-again"), LOCKED ? "the keys hang on their string over the bonnet, under the street lamp at night (ruling 37)" : "the keys hang on their string over the bonnet, neutral dusk");
P("keys-let-go", v("keys-let-go"), null, "the string is let go: the keys settle on the metal and the tag turns once and lies flat");
P("door-full-frame", v("cut-door-again"), v("tiles-divide"), `the door from the first telling in its own warm grade, held full frame for ${LOCKED ? T(v("tiles-divide") - v("cut-door-again")) + " s, three of them before the voice" : "four seconds"}`);
[[4, 0], [25, 1.5], [100, 3.0]].forEach(([n, dt]) => P(`tiles-divide-${n}`, v("tiles-divide") + dt, null, `THE TILES DIVIDE: ${n} copies of the shot`, { copies: n, side: Math.sqrt(n), via: "tiles-divide", ...(n === 4 ? { src: "script" } : D("the script says in step, from 456.5, and the grid of a hundred stands by 461.0; steps set 1.5 s apart")) }));
P("tiles-stand", v("tiles-stand"), v("tiles-stop-0"), "a hundred copies, ten by ten", { tile_w: ENDINGS.tileW, tile_h_804: ENDINGS.tileH, tile_h_1080: 108 });
P("tiles-stop", v("tiles-stop-0"), v("tiles-stop-1"), LOCKED ? "THE EIGHTY-NINE STOP. Each settles to deep umber with a small ember of its own hue, a window gone to a coal; never flat colour, never blue-grey (ruling 38). Eleven stay warm" : "THE EIGHTY-NINE STOP. Each settles to an ember tinted with its own hue; eleven stay warm", { stop: true, counts: ENDINGS.counts, warm: ENDINGS.warm, stopped: ENDINGS.stopped, seed: ENDINGS.seed, order: "lights.mjs ENDINGS.tiles[t].stop * 2.5 s" });
P("tiles-held", v("tiles-stop-1"), v("tiles-held-1"), "three seconds in which nothing changes", { stop: true });
P("years-in-eleven", v("tiles-held-1"), v("push-ends"), LOCKED ? "in the eleven warm tiles the shot goes on into the years, seen in all eleven for seven seconds before the camera moves; seasons do not repeat, and something changes that does not change back. Then the camera pushes toward one warm tile until it nearly fills the frame" : "in the eleven warm tiles the shot goes on into the years; the camera pushes toward one warm tile until it nearly fills the frame", { hero_tile: ENDINGS.hero, col: ENDINGS.tiles[ENDINGS.hero].col, row: ENDINGS.tiles[ENDINGS.hero].row, ends_w_px: 1536, ends_h_1080: 864, ends_h_804: round(864 * FRAME.H / FRAME.DELIVERY_H, 1) });
if (LOCKED) { const R38 = "ruling 38: S10 is the image the audience leaves with";
  P("hundred-held", v("tiles-stop-1"), v("push-0"), "THE HUNDRED WITH ELEVEN WARM, held with no camera move: the image the film leaves", { stop: true, seconds: r3(v("push-0") - v("tiles-stop-1")), warm: ENDINGS.warm, stopped: ENDINGS.stopped, ...ED(38, R38 + ". Eight to ten seconds before any move; this is ten") });
  P("tile-opens", r3(v("tiles-held-1") + 2.5), r3(v("tiles-held-1") + 4.5), "ONE STOPPED TILE OPENS for two seconds and shows what was spared, then goes back to its coal", { seconds: 2, kind_not: 0, near_but_not: ENDINGS.hero, ...ED(38, R38 + ". One stopped tile opens for two seconds: walking away is felt on both sides. Which tile, and what is in it, are the book team's: a stopped tile near the middle of the wall, not a neighbour of the tile the camera enters") });
  P("push-in", v("push-0"), v("push-ends"), "the camera pushes from the wall toward one warm tile, left of centre, until it nearly fills the frame", { hero_tile: ENDINGS.hero, ease: "in and out, 18 frames each", ...ED(38, R38 + ". Three bars") });
  P("one-house", v("push-ends"), v("pull-back-0"), "one house, close: the years go on in it; the long shadow enters from the right and passes it", { hero_tile: ENDINGS.hero, ...ED(38, R38) });
  P("pull-back-out", v("pull-back-0"), c(492.5), "the camera pulls back from the one house until all hundred stand again, eleven warm; the shadow keeps its stride across the foot of the frame", { ease: "in and out, 18 frames each", ...ED(38, R38 + ". After the push in, pull back so that the last line is said over all hundred") });
  P("all-hundred", c(492.5), c(502.5), `all hundred, eleven warm, no camera move; the shadow crosses the foot of the whole wall and its last step leaves at ${T(c(502.2))}`, { warm: ENDINGS.warm, spoken_over: "N1005", ...ED(38, R38) }); }
P("shadow-walks", v("shadow-enters"), c(502.2), "one long shadow enters from the right and walks to the left edge" + (LOCKED ? " with a real stride: past the one house, then across the foot of the whole wall" : "") + `; its last step leaves the frame at ${T(c(502.2))}`);
P("cut-to-black", c(502.5), null, "cut to black on the last footstep");
P("ember-wave-1", v("wave-1"), null, "eliminated the impossible goes to grey embers, on ruled out", { phrase: "eliminated the impossible", spoken_in: "N1102" });
P("ember-wave-2", v("wave-2"), null, "however improbable goes to grey embers, on none lost them all", { phrase: "however improbable", spoken_in: "N1102" });
P("ember-wave-3", v("wave-3"), null, "must be the truth goes to grey embers, on not the truth; the attribution goes with it", { phrase: "must be the truth", spoken_in: "N1102" });
P("title", c(532.0), c(538.5), "the two lit words move to centre and grow to 160 px; the title stands for the first and only time", { string: "What Remains" });
P("shotK-4", c(538.5), c(543.5), "Shot K, fourth and last use. The same 120 frames", { shotK: 4 });
P("dusk-to-night", c(543.5), c(550.5), LOCKED ? `the shot continues live; over five seconds the dusk goes to night; by ${T(c(550.5))} the car cannot be seen` : "the shot continues live; over seven seconds the dusk goes to night; by 550.5 the car cannot be seen");
P("one-pool", c(550.5), v("last-black"), "one lamp's pool on the wet kerb, one light on black; the last line is spoken over it" + (LOCKED ? `, and the pool is held ${T(v("last-black") - s1("N1104_1"))} s after it` : ""));
if (!LOCKED) P("last-black", v("last-black"), null, "cut to black without showing whether the light stays on");
if (LOCKED) {
  P("prologue-sentence", 1.5, r3(TYPE_OFF + 0.5), "the Holmes sentence stands whole on the black with its attribution; it is read before it is answered", { ...ED42, alone_s: r3(s0("N0001_1") - 1.5) });
  P("prologue-pool", POOL, SEQT.S01, "behind the sentence the black opens very slowly, low in the frame, to one lamp's pool of light on wet ground, with nothing in it: Shot K's framing at night, the last image of S11", { ...ED42, same_framing_as: "one-pool" });
  P("prologue-type-goes", TYPE_OFF, r3(TYPE_OFF + 0.5), "on with a used car the sentence and its attribution go, all at once, over twelve frames; the pool of light is left alone", { ...ED42, spoken_in: "N0002", word: "with" });
  P("prologue-cut", SEQT.S01, null, "CUT from the empty pool of light to Shot K: the same lamp and the same framing, at dusk, with the car under it. There is no black between them", { ...ED42, match: "the pool is Shot K's framing at night (S11's last image); the lamp post and the kerb line stay where they are across the cut" });
  const I = (id, t0, t1, scene, what) => P(id, t0, t1, what, { inset: true, scene, strength_pct: 60, width_px: 560, in_frames: 12, out_frames: 12, where: "the right third of the frame", ...ED45 });
  P("pool-carried", PG.t0, PG.river, "the lamp's pool on black, carried over from S11 without a cut", ED45);
  P("river-returns", PG.river, PG.rise, "out of the pool comes the last river of S09, white water and the blue thread, from the low camera", { ...ED45, spoken_in: "N1202" });
  P("river-becomes-page", PG.rise, PG.landed, "THE RIVER BECOMES THE PAGE: the camera rises and the river flattens onto the page's own river, registered on its banks; the film's narrows are the page's pinches (ruling 47)", { ...ED45, designed_top_view_s: r3(PG.landed - PG.rise), spoken_in: "N1202", words: "you can do yourself" });
  P("page-draws-in", PG.landed, PG.drawn, "the rest of the page draws in around its river: the headline, the list, the sticky bar BELIEF NOW", ED45);
  P("page-top-held", PG.landed, PG.move1, "the top of the page, held, no scroll: the question, the four bands 55 / 20 / 15 / 10, What could be true?", { ...ED45, stop: true, seconds: r3(PG.move1 - PG.landed) });
  I("inset-lot", PG.insetLot, PG.move1, "S04.3", "INSET: the lot of a hundred with its four groups lit, the frame in which your curb is framed. The page's four bands are the lot's four groups, in the same order and colours");
  [["page-move-1", PG.move1, PG.stop1], ["page-move-2", PG.move2, PG.stop2], ["page-move-3", PG.move3, PG.stop3], ["page-move-4", PG.move4, PG.foot]].forEach(([id, a, b]) => P(id, a, b, "the page moves down its river, eased in and out; nothing on it has to be read while it moves", { ...ED45, ease: "sine in and out", seconds: r3(b - a) }));
  P("page-stop-price", PG.stop1, PG.move2, "STOP ONE: the price. The clue card It is priced 15% under similar listings; the river pinches at the first gate and widens again with the blue at 30", { ...ED45, stop: true, seconds: 5, clue: CLUES[0].key, spoken_in: "N1204" });
  P("page-pinch", PG.pinch, r3(PG.pinch + 2.5), "the page replays the pinch once, as the film's river did it: the banks close to the share that survives the price, and open again with the blue at 30", { ...ED45, to_pct: STAGE_PCT[1][0] });
  I("inset-tag", after(s0("N1204_2")), PG.move2, "S05.1", "INSET: the price tag under the street lamp");
  P("page-stop-folder", PG.stop2, PG.move3, "STOP TWO: the folder. The clue card The seller has a full folder of service records; the blue band opens to 46", { ...ED45, stop: true, seconds: 5, clue: CLUES[1].key, spoken_in: "N1204" });
  P("page-widen", PG.widen, r3(PG.widen + 2.5), "the blue band opens from 30 to 46 on letting it back out", { ...ED45, from_pct: STAGE_PCT[1][0], to_pct: STAGE_PCT[2][0] });
  I("inset-folder", after(s0("N1204_3")), PG.move3, "S07.1", "INSET: the folder on the bonnet under the lamp");
  P("page-stop-mechanic", PG.stop3, PG.move4, "STOP THREE: the mechanic. The clue card The seller would rather I did not take it to my own mechanic; the blue narrows to a thread, 11", { ...ED45, stop: true, seconds: 5, clue: CLUES[2].key, spoken_in: "N1204", to_pct: STAGE_PCT[3][0] });
  I("inset-card", after(s0("N1204_4")), PG.move4, "S08.1", `INSET: the card being slid back; the slide itself runs ${T(PG.slide)} to ${T(PG.slide + 2)}`);
  P("page-foot-held", PG.foot, PG.cases, "the foot of the page, held: I will act once one action passes 85%; Buy it 11%; Walk away 89%; ENOUGH TO ACT", { ...ED45, stop: true, seconds: r3(PG.cases - PG.foot), bar_pct: BAR_PCT, verdict_pct: Math.round((1 - STAGE[3][0]) * 100) });
  I("inset-stones", on(s0("N1205_1")), r3(PG.insetWhite - 0.5), "S04.4", "INSET: the line of stones as it was laid, on your line of eighty-five");
  I("inset-white-river", PG.insetWhite, PG.cases, "S09.5", "INSET: the one warm white current with 89 at the stones, on the verdict we reached: walk away, at eighty-nine");
  P("page-slides-away", PG.cases, PG.fwd[0], "the used-car page slides away to the left; the thirteen other cases arrive as river shapes and stand as one delta", { ...ED45, spoken_in: "N1206" });
  CASES.forEach((name, i) => P(`case-${String(i + 1).padStart(2, "0")}`, caseAt(i), r3(SEQT.S13 + 2), `case ${i + 1}: ${name}, as a river shape in the delta`, { case: i + 1, name, ...ED45 }));
  [[0, "the bank text", "N1206_2"], [2, "the screening test", "N1206_3"], [8, "the quiet friend", "N1206_4"]].forEach(([i, plain, id], k) => P(`case-forward-${String(i + 1).padStart(2, "0")}`, PG.fwd[k], [PG.fwd[1], PG.fwd[2], PG.invite][k], `case ${i + 1} (${plain}) is brought forward on its words, with its question in the page's headline face, and goes back as the next comes`, { case: i + 1, spoken_in: id, ...ED45 }));
  ["What could be true?", "New evidence", "What remains"].forEach((h, k) => P(`heading-${k + 1}`, PG.head[k], PG.goOn, `the page's heading ${h}, from the real page, arrives on its words and stays`, { heading: h, spoken_in: "N1207", ...ED45 }));
  P("address-grows", PG.goOn, r3(PG.goOn + 1), "on Go on, ask it something the address grows to reading size, centre, and holds to the last frame", { ...ED45, held_s: r3(TOTAL - PG.goOn - 1) });
  P("delta-falls-back", SEQT.S13, r3(SEQT.S13 + 2), "the delta of thirteen falls back to the ground colour", ED45);
  P("credit-finishes", SEQT.S13, PG.rest, `the halted roll re-enters where it stopped and resumes at the same rate: the first line from y 900 to y 500, the second 190 px under it; at rest from ${T(PG.rest)} to the end`, ED45);
  P("last-card", PG.rest, TOTAL, "the last picture, held (ruling 39: the final image is a picture): the lamp's pool on black comes up under the credits at rest; the attributions; the address at reading size", { ...ED45, pool_fades_up: span(r3(PG.rest - 2), PG.rest) });
  P("final-fade", r3(TOTAL - 12 / FPS), TOTAL, `fade to ${BLACK} over the last twelve frames`, { frames: 12, ...ED45 });
}

/** Light at locked exposure and the one exposure change, as a track. light = share of the opening light in the
 *  frame (linear). Between `ramp` ends the value follows the number of lights lit on that frame. */
const exposure = [
  { ...span(v("lift-ends"), c(175.5)), light: EXPOSURE.light[0], gain: 1 },
  { ...span(c(175.5), r3(strikeEnd)), ramp: "gate-1-strike", light_from: EXPOSURE.light[0], light_to: EXPOSURE.light[1], gain: 1 },
  { ...span(r3(strikeEnd), c(254.5)), light: EXPOSURE.light[1], gain: 1, said_as: EXPOSURE.lightShown[1] },
  { ...span(c(254.5), c(260.0)), ramp: "gate-2-contact", light_from: EXPOSURE.light[1], light_to: EXPOSURE.light[2], gain: 1 },
  { ...span(c(260.0), c(332.5)), light: EXPOSURE.light[2], gain: 1, said_as: EXPOSURE.lightShown[2] },
  { ...span(c(332.5), c(335.5)), ramp: "gate-3-contact", light_from: EXPOSURE.light[2], light_to: EXPOSURE.light[3], gain: 1 },
  { ...span(c(335.5), v("exposure-0")), light: EXPOSURE.light[3], gain: 1, said_as: EXPOSURE.lightShown[3] },
  { ...span(v("exposure-0"), v("exposure-1")), ramp: "exposure-opens", light_from: EXPOSURE.light[3], light_to: 1, gain_from: 1, gain_to: EXPOSURE.gain, stops: EXPOSURE.stops },
  { ...span(v("exposure-1"), v("S10-starts")), light: 1, gain: EXPOSURE.gain, note: `before the strands turn white; the bloom at ${T(v("bloom"))} is brighter` },
];
/** The blue edge, the one boundary that is the reading, as a track across the river. */
const blueEdge = [
  { ...span(v("lift-ends"), c(220.5)), x: BLUE_EDGE_X[0] }, { ...span(c(220.5), c(227.5)), x_from: BLUE_EDGE_X[0], x_to: BLUE_EDGE_X[1], level: 1 },
  { ...span(c(227.5), c(275.0)), x: BLUE_EDGE_X[1] }, { ...span(c(275.0), c(286.0)), x_from: BLUE_EDGE_X[1], x_to: BLUE_EDGE_X[2], level: 2 },
  { ...span(c(286.0), v("level-3-0")), x: BLUE_EDGE_X[2] }, { ...span(v("level-3-0"), v("level-3-1")), x_from: BLUE_EDGE_X[2], x_to: BLUE_EDGE_X[3], level: 3 },
  { ...span(v("level-3-1"), v("S10-starts")), x: BLUE_EDGE_X[3] },
];

/* ------------------------------------------------------------------- music */

const music = [];
const M = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; music.push(e); return e; };
const CHORD = [STAGE_PCT[0], STAGE_PCT[1], STAGE_PCT[2], STAGE[3].map(p => round(p * 100, 2))];
const SECTION = ["strings on D", "horns and low brass on F", "woodwinds on A", "harp, celesta and glockenspiel on E"];

if (LOCKED) { M("m-head-room", 0, 1.5, "room tone only: the film's first black", ED(44, "named silence of the music, 1.5 s (src/edit/silences.json)"));
  M("m-prologue-viola", 1.5, c(11.0), "the Iowa viola alone holds the first note of Theme Q, without beginning the theme: the question is not asked until the kerb. Under N0002 a second desk joins on the fifth. The held note carries across the cut and under Shot K, so the score is sounding from the first frame of type", { theme: "Q", ...ED(42, "ruling 42, and ruling 44: never to nothing") }); }
else M("m-tacet-open", 0, 11.0, "nothing");
M("m-theme-q-viola", c(11.0), c(22.5), "Theme Q (D, A, F, E, D) once on a solo viola, no vibrato, unaccompanied; the last D hangs into S02; N0102 is spoken over its third note", { theme: "Q" });
M("m-first-telling", c(22.5), c(90.0), "strings only, D major: Theme Q harmonised with the major third, walking pizzicato bass; mezzo piano", { theme: "Q", key: "D major" });
M("m-door-mf", v("cut-door"), null, "mezzo forte at the door");
M("m-cadence", v("end-card"), c(90.0), "a full cadence in D major begins as the end card appears", { theme: "Q" });
M("m-cut-off", c(90.0), null, "the cadence is cut off on its dominant, mid-bow");
M("m-tacet-stop", c(90.0), c(107.0), "nothing");
M("m-reversed", c(107.0), c(115.0), "the S02 cue itself, the rendered audio reversed and compressed to eight seconds, ending on the viola's first D", { reverse_of: "m-first-telling" });
M("m-last-d", c(115.0), c(120.0), "under Shot K, nothing but the last D of the reversed cue");
if (LOCKED) M("m-d-held", c(120.0), v("group-1"), "the last D does not die: the violas and cellos hold it on, pianissimo, under the lift and the narrator, until the first group lights and it becomes the strings' D of the belief chord", ED(44, "the score does not drop out: draft 2 had eight seconds of nothing here, between the last D and the belief chord"));
HYP.forEach((h, i) => { if (i) M(`m-section-${h.hue}`, groupAt[i], null, `${SECTION[i]}, heard for the first time as the ${h.hue} group lights`, { kind: i, ...D("with its group: 130.5 to 138.5 in four equal steps") }); });
M("m-belief-chord-0", v("group-1"), c(175.5), `the belief chord at its opening balance, complete once the four groups are lit (${T(v("groups-end"))})`, { chord: CHORD[0], density: 100 });
M("m-theme-r", c(142.5), null, "Theme R, the ground bass (D, C, B flat, A, one note to a bar), begins in pizzicato basses as the stones are laid; D minor", { theme: "R" });
M("m-strike", c(175.5), null, "TUTTI STRIKE: Theme R's fourth bar resolves onto this frame; bass drum, tam-tam, low brass, forte", { theme: "R", hit: "gate-1-strike" });
M("m-decay-1", c(176.3), c(181.5), "no melody, only the decay of the strike in the hall");
M("m-belief-chord-1", c(176.3), c(254.5), "a chamber group: the belief chord rebalanced so that the horns' F stands just above the strings' D", { chord: CHORD[1], density: round(EXPOSURE.light[1] * 100, 0) });
M("m-dorian", c(202.5), c(230.0), "D Dorian, 6/8 inside the same bar; Theme R in bowed cellos; no percussion", { key: "D Dorian", theme: "R" });
M("m-running", c(213.5), c(220.5), "harp and divided violas in running eighths as the lights run");
M("m-alone-1", v("alone-1-0"), v("alone-1-1"), "clarinet and flute trade one long line: the only thing speaking", { orchestra_alone: true });
M("m-f-major", c(230.0), c(305.0), "F major, 3/4 inside the bar", { key: "F major" });
M("m-gate-2", c(254.5), null, "the gate: a harp chord and one soft timpani stroke, not a blow", { hit: "gate-2-contact", theme: "R" });
M("m-belief-chord-2", c(260.0), c(332.5), "fewer players, more of them strings", { chord: CHORD[2], density: round(EXPOSURE.light[2] * 100, 0) });
M("m-theme-q-major", c(275.0), c(286.0), "Theme Q in the major, complete in its notes, in the wrong key and without a cadence, alone with the picture", { theme: "Q", orchestra_alone: true });
M("m-harp-286", c(286.0), null, "harp chord: the readout stops on this frame", { hit: "level-2" });
M("m-declines", v("declines"), null, "the harmony declines to close");
M("m-held-chord", c(300.0), c(305.0), "Shot K plays over a held chord with no bass");
M("m-d-minor", c(305.0), c(327.5), "D minor, almost empty: bass clarinet, contrabassoon, cellos near the fingerboard; Theme R in low brass; Theme Q with its leap shrunk to E flat", { key: "D minor", theme: "Q, R" });
M("m-stop-on-a", c(327.5), null, "the music stops on the held dominant, A");
M("m-zero-2", c(327.5), c(332.5), "TRUE SILENCE, digital zero, two bars", { digital_zero: true });
M("m-door", c(332.5), null, "THE ORCHESTRA IS THE DOOR: full brass, timpani, bass drum, tam-tam; the largest and lowest close in the score", { hit: "gate-3-contact", theme: "R" });
M("m-decay-3", c(332.5), v("level-3-0"), "its decay is left alone", { orchestra_alone: true });
M("m-three-players", v("level-3-0"), v("S09-starts"), "one cello, one horn, one harp, on the dominant, unresolved, carried into S09", { density: round(EXPOSURE.light[3] * 100, 1) });
M("m-belief-chord-pp", v("S09-starts"), v("exposure-0"), "from the held A the three players begin the belief chord, pianissimo", { chord: CHORD[3] });
M("m-crescendo", v("exposure-0"), v("exposure-1"), "the ensemble grows from soloists to tutti without one new voice entering: crescendo to forte", { with: "exposure-opens", orchestra_alone: true });
M("m-forte-hold", v("exposure-1"), v("voice-returns"), `${LOCKED ? T(v("voice-returns") - v("exposure-1")) : "four"} more seconds at forte before the voice; then down to piano`);
if (LOCKED) M("m-chord-under-voice", v("voice-returns"), v("white-current"), "the tutti comes down to piano and holds the whole belief chord under the narrator, thinned to a held texture: every choir still sounding, so that each Walk away has something to move", ED(44, "the score does not drop out: the script says down to piano and names nothing until the first Walk away"));
[[1, v("walk-away-1")], [2, v("walk-away-2")], [3, v("walk-away-3")]].forEach(([k, t]) => M(`m-walk-away-${HYP[k].hue}`, t, null, `on Walk away: the ${["", "horns' F moves to F sharp", "woodwinds land on D", "harp and celesta land on D"][k]}; the three problem choirs take one D in three timbres`, { kind: k, hit: `walk-away-${HYP[k].hue}`, note: "the script gives the three arrivals together; which choir moves on which line is the composer's" }));
M("m-d-major", v("white-current"), v("S10-starts"), "D major, alone for two seconds; Theme R in the major (D, C sharp, B, A); the chord holds without melody under N0906 and through the hold", { key: "D major", theme: "R" });
M("m-one-string-line", v("white-current"), c(550.0), "one string line beside the chord: what the sound car is owed", { mix_share_pct: round(STAGE[3][0] * 100, 0), note: `from the verdict; two players alone in S10; under the last Shot K; stops at ${T(c(550.0))}` });
M("m-tail", v("S10-starts"), v("cut-door-again"), "nothing under the keys but the D major chord's tail");
M("m-two-players", v("cut-door-again"), v("tiles-stop-1"), "the first telling's string cue thinned to one quiet violin line and a viola under it, D major" + (LOCKED ? "; it enters on the cut to the warm door" : ""), { players: 2 });
M("m-players-stop", v("tiles-stop-1"), v("tiles-held-1"), "the two players stop with the eighty-nine: the hall's reverberation only", { with: "tiles-held" });
M("m-alone-years", v("tiles-held-1"), v("push-ends"), "the two players begin again and have the picture to themselves" + (LOCKED ? ": through seven seconds of the held wall, the tile that opens, and the push" : ""), { orchestra_alone: true, players: 2 });
if (LOCKED) M("m-two-players-walk", v("push-ends"), c(502.5), "the two players go on, the violin's line and the viola under it, through the shadow's walk, the pull-back and the last line of the sequence; they stop with the last footstep, on the cut to black", ED(44, "the score does not drop out: the script gives the players the picture only until the push ends and names nothing after it"));
M("m-room-only", c(502.5), v("holmes-2"), "room tone only under the attribution and the first phrase");
M("m-horn-q", v("holmes-2"), c(532.0), "a single horn begins Theme Q on whatever remains and holds its second note under N1102", { theme: "Q" });
M("m-theme-q-complete", c(532.0), c(538.5), "THEME Q COMPLETE, for the only time, on the full orchestra at a low dynamic, with the cadence the first telling took too early; plagal close, G to D", { theme: "Q", orchestra_alone: true });
M("m-glock-1", c(538.5), null, "one glockenspiel D");
if (LOCKED) M("m-line-under-k", c(538.5), c(550.0), "after the glockenspiel's D the one string line goes on alone under the last Shot K and the dusk going to night: the last music of the story", ED(44, "the score does not drop out: named so that the nine and a half seconds between the title and the last line are not left to the street bed"));
M("m-line-stops", c(550.0), null, "the one string line stops, before the last sentence");
if (LOCKED) { const E44 = ED(45, "ruling 45, and ruling 44: the score never drops to nothing under the page");
  M("m-line-returns", PG.t0, PG.rise, "the one string line that stopped before the last line of S11 returns under the pool and the river", E44);
  M("m-page-chamber", PG.rise, PG.cases, "chamber scoring, so the page can be heard to be handled: piano, pizzicato strings, clarinet; Theme R in the major, one closing at each of the three stops", { theme: "R", key: "D major", closings: [PG.stop1, PG.stop2, PG.stop3].map(t => at(r3(t + 2.5))), ...E44 });
  M("m-chaconne-little", PG.cases, PG.invite, "the chaconne of draft 2 in little: thirteen small entries as the thirteen cases arrive, one crescendo to mezzo forte; the three forward cases each take a solo colour", { theme: "R", entries: 13, ...E44 });
  M("m-theme-q-quiet", PG.invite, SEQT.S13, "Theme Q complete, quietly, with its cadence, under Whatever you're wondering about; the last chord is held into the credits", { theme: "Q", ...E44 });
  M("m-final-chord", SEQT.S13, TOTAL, "the D major chord, the belief chord at its final balance, decaying; the reverberation runs to the last frame", { chord: CHORD[3], ...E44 });
  M("m-glock-2", PG.rest, null, "the glockenspiel D once more, as the roll comes to rest and the last picture holds", E44); }

/* ------------------------------------------------------------------- sound */

const sound = [];
const Z = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; sound.push(e); return e; };

if (LOCKED) { Z("s-room-open", 0, POOL, "room tone, very low (director's ruling 30)", ED42);
  Z("s-street-bed-0", POOL, c(5.0), "very faintly, the street bed of S01 fades up under the pool of light, so that the cut to the kerb is a cut in picture only", { bed: "street", ...ED42 }); }
else Z("s-nothing-open", 0, 5.0, "room tone, very low (director's ruling 30); the script has nothing");
Z("s-street-bed-1", c(5.0), c(22.5), "the street: a lamp ballast humming, traffic a long way off, one drip. Stored, and reused sample for sample", { bed: "street" });
Z("s-first-telling", c(22.5), c(90.0), "birds late in the day; a tag ticking against glass; paper lifting; the card on paper (soft); no engine");
Z("s-card-on-paper-1", v("card-laid"), null, "the card on paper, soft", { with: "card-laid" });
Z("s-key-1", v("key-1"), null, "KEY SOUND 1 OF 3: the keys touch each other once", { key_sound: 1 });
Z("s-rain", v("cut-rain"), v("cut-years"), "rain on glass for the rain shot only, cut dry at each end");
Z("s-nothing-stop", c(90.0), c(92.5), "nothing sounds but room tone (director's ruling 30)", { note: "not one of the two digital zeros" });
Z("s-room-tone-1", c(92.5), v("zero-1"), "room tone", { bed: "room" });
Z("s-zero-1", v("zero-1"), c(107.0), "TRUE SILENCE, digital zero, after Keep your answer", { digital_zero: true, after: "N0302" });
Z("s-rewind", c(107.0), c(115.0), "under the rewind, nothing but the reversed cue");
Z("s-ballasts-100", c(120.0), c(175.5), "a hundred lamp ballasts as one soft hum, spread across the stereo field by column", { lamps: 100, ...D("the script gives no start; from the lift, as the lot comes into view") });
Array.from({ length: STONES.groups }, (_, j) => Z(`s-stone-${String(j + 1).padStart(2, "0")}`, r3(c(142.5) + (j + 1) * (v("stones-end") - c(142.5)) / STONES.groups), null, `stone click ${j + 1} of ${STONES.groups}, dry, panned left`, { stone: j + 1, pan: "left", x: STONES.x, ...D(`twenty clicks in the ${LOCKED ? T(v("stones-end") - c(142.5)) : "four"} seconds from ${T(c(142.5))}, evenly, the last on ${T(v("stones-end"))} as the voice reaches the number`) }));
Z("s-releases", c(175.5), r3(strikeEnd), "sixty-two small releases and one partial release in under a second, each panned to its lamp", { releases: LAMP_PICTURE.reduce((s, p) => s + p.out, 0), partial: 1, order: `as the picture: frame ${T(c(175.5))} * 24 + LAMPS[l].strike * 12; pan from LAMPS[l].cx` });
Z("s-ballasts-37", c(176.3), v("step-back"), "the hum of thirty-seven; nothing else for five seconds", { lamps: HUNDRED[1].left });
Z("s-hiss", v("step-back"), c(213.5), "the ballast hum breaks up into a fine, dry hiss as lamps become lights");
Z("s-water", c(213.5), v("S10-starts"), "moving water made only of that hiss, filtered and panned by strand; no recorded water", { bed: "water", note: "not under the object shots, Shot K or the two digital zeros" });
Z("s-paper-close", c(230.0), null, "paper, close, for the cut-in");
Z("s-lights-on-paper", c(254.5), c(260.0), "lights stopping against paper: soft, many, dry", { with: "gate-2-contact", stopped: LIT[1] - LIT[2] });
Z("s-key-2", v("key-2"), null, "KEY SOUND 2 OF 3: the keys touch once, unseen, over the water", { key_sound: 2 });
Z("s-no-street", c(300.0), c(305.0), "under Shot K, no street sound, only the held chord");
Z("s-card-on-paper-2", v("card-laid-again"), null, "the card on paper, the same recording as S02, now heard alone", { same_recording_as: "s-card-on-paper-1", ...D(`the same frames: ${T(v("card-laid-again") - v("card-laid"))} s after the card is laid in S02, the offset fixed by the slide (${T(v("card-slide-0"))} and ${T(v("card-slide-again-0"))})`) });
Z("s-zero-2", c(327.5), c(332.5), "TRUE SILENCE, digital zero, for two bars", { digital_zero: true });
Z("s-no-door-effect", c(332.5), null, "no sound effect at the door; the orchestra is the door");
Z("s-ticking", c(335.5), v("level-3-0"), "a few lights ticking against steel");
Z("s-hiss-rises", v("exposure-0"), v("exposure-1"), "the water hiss rises with the exposure by the same factor it fell", { factor: EXPOSURE.gain, with: "exposure-opens" });
Z("s-key-3", v("key-3"), null, "KEY SOUND 3 OF 3: the keys on metal; the last time they are heard", { key_sound: 3 });
Z("s-footsteps", v("shadow-enters"), c(502.2), "footsteps on wet pavement, slow, moving right to left", { with: "shadow-walks" });
Z("s-last-footstep", c(502.2), null, "the last footstep falls");
Z("s-room-tone-2", c(502.5), c(538.5), "room tone", { bed: "room" });
Z("s-street-bed-2", c(538.5), LOCKED ? PG.river : 559.5, "the street bed of S01, sample for sample; continues under the night" + (LOCKED ? " and under the pool at the head of the page's sequence" : " and four seconds into the black"), { bed: "street", same_samples_as: "s-street-bed-1" });
if (LOCKED) Z("s-none", PG.river, TOTAL, "none but the page: no clicks, no interface sounds", ED45);

/* --------------------------------------------------------------- narration */
// Script build: the planned lines of script/narration.json. Locked build: the placed lines and sentences of
// src/voice/timing3.json, each still carrying the script's plan (script: { t0, t1 }) and how far from it it stands.

const NARR = NARR_FILE.lines;
const planned = l => ({ t0: l.earliest_start, t1: r3(l.earliest_start + l.est_duration) });
const narration = NARR.map(l => {
  const rec = TIMING.lines.find(x => x.id === l.id), ss = TIMING.sentences.filter(x => x.line === l.id);
  if (LOCKED && (!rec || rec.text !== l.text || !ss.length)) throw new Error(`events.build.mjs: ${l.id} in ${CLOCK} is not the line in narration.json`);
  const head = { id: l.id, seq: l.seq, text: l.text, ...(LOCKED ? span(rec.start, rec.end) : span(planned(l).t0, planned(l).t1)) };
  const plan = { est_duration: l.est_duration, pause_after: l.pause_after, speed: l.speed, sentence_gap: l.sentence_gap };
  if (!LOCKED) return { ...head, ...plan, ...(l.cues ? { cues: l.cues.map(c => ({ text: c.text, speed: c.speed, ...at(c.at) })) } : {}), src: "narration.json" };
  return { ...head, script: planned(l), late_by: r3(rec.start - l.earliest_start), runs_over_by: r3(rec.end - planned(l).t1), ...plan,
    sentences: ss.map(x => ({ id: x.id, text: x.text, ...span(x.start, x.end), piece: x.take })),
    ...(l.cues ? { cues: l.cues.map((c, i) => { if (ss[i].text !== c.text) throw new Error(`events.build.mjs: cue ${i + 1} of ${l.id} is not sentence ${ss[i].id}`); return { text: c.text, speed: c.speed, ...at(ss[i].start), sentence: ss[i].id, script: { t: c.at } }; }) } : {}),
    src: "voice/timing3.json" };
});
/** Passages with no voice of five seconds or more, from the end of one line to the start of the next. */
const quietOf = lines => lines.slice(0, -1).map((l, i) => ({ after: l.id, before: lines[i + 1].id, ...span(l.t1, lines[i + 1].t0), seconds: r3(lines[i + 1].t0 - l.t1) })).filter(q => q.seconds >= 5);
const quiet = quietOf(narration);

/* ----------------------------------------------------------------- collect */

const byTime = (a, b) => (a.t ?? a.t0) - (b.t ?? b.t0);
const zeros = sound.filter(e => e.digital_zero).map(e => ({ id: e.id, t0: e.t0, t1: e.t1, seconds: r3(e.t1 - e.t0), sample0_48k: Math.round(e.t0 * 48000), sample1_48k: Math.round(e.t1 * 48000) }));
const out = {
  about: "Every timed event of the film, FINAL LOCK OF ROUND 3 (660 s, fourteen sequences; rulings 42 to 47)" + (LOCKED ? ", LOCKED TO THE VOICE AS THE EDITOR PLACED IT (director's rulings 18 and 28)" : "") + ". Written by truth/events.build.mjs; do not edit by hand. t in seconds; f = round(t * 24), the frame on which the event starts; intervals are [f0, f1). bar is 1-based, 2.5 s long; beat_s is seconds into that bar. src: script = the instant is written in the script; derived = planned here, see why" + (LOCKED ? "; voice = cued to a spoken word and moved to where that word now stands: script holds the script's time, cue the words, why the rule (the whole list is src/events.changes.md)" : "") + ". script: { t, t0, t1 } beside an event is its time on the DRAFT 2 SCRIPT CLOCK (605 s, the kerb at 0), on which the script's paragraphs for S01 to S11 are written; meta.clock_map carries a round 3 time onto the film clock; an event has a script time only if it does not stand where the map carries it. Sequence lengths are the edit's, in whole bars; inside a sequence the editor places the narration and moves events with it (director's rulings 7 and 28). silences: every stretch of three seconds or more without a voice, and what fills it. x and widths are pixels of the 1920-wide frame; y is given for the script's 1080 and for the 804 active picture.",
  meta: { title: "What Remains: the used car", fps: FPS, seconds: TOTAL, frames: FRAME.FRAMES, bar_seconds: BAR, bars: FRAME.BARS, active: [FRAME.W, FRAME.H], delivery: [FRAME.W, FRAME.DELIVERY_H], script: "script/shooting-script.md, draft 3 (the storyteller rewrite)", recording: "out/vo4", clock_map: { about: "from each time on the round 3 clock (605 s), add so many seconds to reach the film clock; whole bars. After 543.5: 550.0 becomes 573.0, 550.5 becomes 573.5, and the story ends at the start of S12", steps: CLOCK_MAP.map(([from, add]) => ({ from: from === -Infinity ? 0 : from, add, bars: add / BAR })) }, truth: ["truth/facts.mjs", "truth/lights.mjs"],
    colours: { ground: GROUND, ink: INK, black: BLACK, ember: EMBER, stones: PALE, counter: GREY, tag: TAG, dimmed_credit: DIM, decision: WARM_WHITE, kinds: hue },
    fonts: FONT },
  sequences, shots, shot_k: SHOT_K, text, picture: picture.sort(byTime), exposure, blue_edge: blueEdge, music: music.sort(byTime), sound: sound.sort(byTime), digital_zero: zeros,
  key_sounds: sound.filter(e => e.key_sound).map(e => ({ n: e.key_sound, t: e.t, f: e.f, bar: e.bar })), stone_clicks: sound.filter(e => e.stone).map(e => ({ n: e.stone, t: e.t, f: e.f })),
  narration, quiet,
  ...(LOCKED ? { shot_plan: SHOT_PLAN } : {}),
};
return { out, shots, SHOT_K, text, picture, music, sound, narration, quiet, zeros, exposure, blueEdge, strikeEnd, all: [...shots, ...text, ...picture, ...music, ...sound] };
}

/* ------------------------------------------------------------------ checks */
// Run on both builds. Where a check names a script time it is the script build that must show it; the locked
// build must show the same event on its placed cue.

const fails = []; let n = 0;
// The checks run on the locked build: it is the film. The script build stands on the draft 2 script clock and is kept as a record.
function check(B) {
const locked = true;
const { out, shots, SHOT_K, text, picture, music, sound, narration, quiet, zeros, exposure, blueEdge, all } = B;
const ok = (c, what) => { n++; if (!c) fails.push("locked: " + what); };
ok(sequences.at(-1).t1 === TOTAL && TOTAL === 660 && sequences.length === 14 && sequences.at(-1).f1 === FRAME.FRAMES && sequences.at(-1).bar1 === FRAME.BARS && FRAME.FRAMES === 15840 && FRAME.BARS === 264, "fourteen sequences fill 660 s, 15,840 frames, 264 bars (ruling 46: at most 660 s)");
ok(sequences.every(s => Number.isInteger(s.t0 / BAR) && Number.isInteger(s.seconds / BAR) && s.bar0 === s.t0 / BAR + 1 && s.bar1 === s.t1 / BAR), "every sequence starts and ends on a bar line");
ok(CLOCK_MAP.every(([, add]) => Number.isInteger(add / BAR)), "the clock map carries the round 3 lock by whole bars only");
ok(all.every(e => (e.t ?? e.t0) >= 0 && (e.t1 ?? e.t) <= TOTAL && (e.t1 == null || e.t1 > e.t0)), "every event lies inside the film and runs forwards");
for (const e of all) { const q = sequences.find(q => q.id === e.seq); if (e.t1 != null && e.t1 > q.t1 + 1e-9) e.runs_into = seqOf(e.t1 - 1e-6); }   // seq is where an event starts
ok(all.every(e => e.seq === seqOf(e.t ?? e.t0)), "every event is filed under the sequence in which it starts");
ok(new Set(all.map(e => e.id)).size === all.length, "event ids are unique");
ok(shots.every((s, i) => i === 0 || s.t0 >= shots[i - 1].t0) && shots[0].t0 === 0 && shots.at(-1).t1 === TOTAL, "shots are in order from 0 to 660");
ok(sequences.every(q => shots.find(s => s.seq === q.id).t0 === q.t0 && Math.max(...shots.filter(s => s.seq === q.id).map(s => s.t1)) === q.t1), "each sequence's shots begin and end with it");
ok(SHOT_K.length === 4 && SHOT_K.every(k => k.frames === 120) && JSON.stringify(SHOT_K.map(k => k.t0)) === JSON.stringify([30, 140, 330, 563.5]), "Shot K: four uses of 120 frames, at 30.0, 140.0, 330.0 and 563.5");
const E = id => picture.find(p => p.id === id), spoken = id => narration.find(l => l.id === id);
const onCue = (t, cue) => t <= cue + 1e-9 && cue - t < 1 / FPS + 1e-6;       // on the frame the word begins
ok(zeros.length === 2 && zeros[0].t1 === c(107.0) && zeros[1].t0 === c(327.5) && zeros[1].t1 === c(332.5) && music.some(m => m.digital_zero && m.t0 === c(327.5)) && zeros[0].t0 >= spoken("N0302").t1 && zeros[0].t0 - spoken("N0302").t1 < 0.1 && zeros[0].seconds >= 1.5,
  "digital zero twice only: a second and a half or more from the end of Keep your answer to the rewind, and the two bars before the door");
ok(out.key_sounds.length === 3 && out.key_sounds[0].t === v("key-1") && out.key_sounds[2].t === v("key-3") && narration.every(l => l.sentences.every(s => out.key_sounds.every(k => k.t >= s.t1 + 0.4 || k.t <= s.t0 - 0.4))),
  "three key sounds: with the keys of S02, between forty-six and But forty-six, with the keys of S10; each clear of every sentence by 0.4 s");
ok(out.stone_clicks.length === 20 && out.stone_clicks[0].t > c(142.5) && out.stone_clicks.at(-1).t === E("stones-laid").t1 && onCue(E("stones-laid").t1, s0("N0403_2") - FR) && E("stones-laid").t1 - E("stones-laid").t0 >= 3, "twenty stone clicks from the bar line, over three seconds or more, the last as the voice reaches the number");
ok(E("gate-1-strike").t0 === c(175.5) && E("gate-1-strike").frames === 20 && E("gate-2-contact").t0 === c(254.5) && E("gate-3-contact").t0 === c(332.5) && Number.isInteger(E("gate-3-contact").t0 / BAR) && Number.isInteger((E("gate-1-strike").t0 - 0.5) / BAR) && Number.isInteger((E("gate-2-contact").t0 - 2) / BAR), "the strike (20 frames) half a second after its bar line, the folder gate two seconds after its, the door on its: each where the music has always had it");
ok([["level-1", c(220.5), c(227.5)], ["level-2", c(275), c(286)], ["level-3", v("level-3-0"), v("level-3-1")]].every(([id, a, b]) => E(id).t0 === a && E(id).t1 === b) && E("level-3").t1 - E("level-3").t0 === 3 * BAR, "the three levellings: seven seconds, eleven seconds, and three bars from The seller is still friendly");
ok(E("exposure-opens").t1 - E("exposure-opens").t0 === 14 && Math.abs(E("exposure-opens").gain_to - 18.31) < .005 && Number.isInteger(E("exposure-opens").t0 / BAR), "the exposure opens once, for fourteen seconds from a bar line, by 18.31 times");
const walks = picture.filter(p => p.id.startsWith("walk-away"));
ok(JSON.stringify(walks.map(p => [p.kind, p.frames])) === "[[1,20],[2,20],[3,20]]" && walks.every((p, i) => onCue(p.t0, s0("N0904_" + (3 + 2 * i))) && SENT["N0904_" + (3 + 2 * i)].text === "Walk away."), "three walk-aways, orange, green, amber, 20 frames each, each on its Walk away");
ok(E("bloom-peak").t - E("white-current").t0 === 1 && Number.isInteger(E("bloom-peak").t / BAR) && E("tiles-divide-4").t >= spoken("N1002").t1 && E("tiles-stop").t1 - E("tiles-stop").t0 === BAR && E("the-stop").t0 === c(90.0) && E("the-stop").t0 === SEQT.S03, "the bloom on a bar line, a second after the white current; the tiles divide when N1002 ends and stop over one bar; the film stops on the sequence line of S03");
ok(exposure.every((e, i) => i === 0 || e.t0 === exposure[i - 1].t1) && blueEdge.every((e, i) => i === 0 || e.t0 === blueEdge[i - 1].t1), "the exposure and blue-edge tracks have no gaps");
ok(exposure.filter(e => e.gain_to).length === 1 && exposure.every(e => e.gain_to || e.gain === 1 || e.t0 >= v("exposure-1")), "exposure changes once");
const counters = text.filter(t => t.counter);
ok(JSON.stringify(counters.map(c => c.string)) === JSON.stringify(COUNTERS) && counters.every(c => c.string === counterText(c.lit, c.of)) && counters.slice(0, 3).every(c => /^CURBS LIT /.test(c.string)) && counters.slice(3).every(c => /^LIGHTS LIT /.test(c.string)) && !text.some(t => /world|kerb/i.test(t.string ?? "")),
  "the six counter strings, in order, each true; they count curbs and then lights, and no string says worlds or kerb (rulings 33f and 34)");
ok(counters.every((c, i) => i === 0 || c.t0 >= counters[i - 1].t1 - 1e-9), "one counter at a time");
ok(narration.length === 61 && narration.every((l, i) => i === 0 || l.t0 >= narration[i - 1].t1 + 0.35 - 1e-9), "61 narration lines (N0300, Hold on., since the second recording), none starting less than 0.35 s after the last has ended");
ok(text.filter(t => t.spoken_in === "N1101").every(t => spoken("N1101").cues.some(c => onCue(t.t0, c.t))) && walks.every(p => spoken("N0904").cues.some(c => onCue(p.t0, c.t) && c.text === "Walk away.")), "the Holmes lines and the walk-aways start on their spoken cues");
ok(text.filter(t => t.spoken_in === "N0404").every((t, i) => onCue(t.t0, s0("N0404_" + (i + 2)))), "the two lines of the rule set as they are spoken");
ok(onCue(E("blue-pulse").t, word("N0503_4", "eleven")) && onCue(E("counter-runs").t0, word("N0602_1", "ten")), "the eleven pulse on Only eleven of them are sound; the counter runs on ten thousand");
{ const snapped = Object.values(LOCK).filter(l => Math.abs(l.t * FPS - Math.round(l.t * FPS)) > 0.013);
  ok(!snapped.length, "every voice-locked time is on a frame: " + snapped.map(l => l.name).join(", "));
  ok(narration.every(l => { const r = TIMING.lines.find(x => x.id === l.id); return l.t0 === r.start && l.t1 === r.end; }) && narration.reduce((s, l) => s + l.sentences.length, 0) === TIMING.sentences.length, "the narration is timing3.json's, line for line and sentence for sentence");
  ok(E("after-strike").t1 - E("gate-1-strike").t1 >= 5 && spoken("N0503").t0 >= E("after-strike").t1 - 1e-9 && spoken("N0502").t1 <= E("gate-1-strike").t0, "the five seconds after the strike are whole and no line touches them");
  ok(E("gate-1-strike").t0 - E("plate").t1 >= 2 && E("gate-1-strike").t0 - E("plate").t1 <= 3.75, "the lot waits two seconds or more, and not four, between the plate and the strike");
  const both = SENT["N1004_3"]; ok(both.text === "Both are true." && spoken("N1005").t0 - both.end >= 3 && both.start - SENT["N1004_2"].end >= 1.5, "a second and a half or more are held before Both are true, and three seconds or more after it");
  ok(SENT["N0302_2"].start - SENT["N0302_1"].end >= 1.5, "a second and a half or more are held after would you have bought it?");
  ok(E("tiles-held").t1 - E("tiles-held").t0 === 3 && narration.every(l => l.t1 <= E("tiles-stop").t0 || l.t0 >= E("tiles-held").t1), "three seconds are held after the eighty-nine stop, without a voice");
  // the cuts and turns that the editor placed against a word
  ok(walks.every(p => Number.isInteger(Math.round(p.t0 * 1000) / 2500)) && E("white-current").t0 - walks[2].t1 >= 0.5, "each Walk away begins on a bar line, and the third strand has turned half a second before the white current");
  const shot = id => shots.find(s => s.id === id), X_ = id => text.find(t => t.id === id);
  ok(shot("S02.7a").t0 >= s1("N0207_1") - 1e-9 && shot("S02.7a").t0 <= s0("N0207_2") + 1e-9 && Math.abs(shot("S02.7c").t0 - s1("N0207_4")) < 0.1, "the cut to the door falls in the breath between You drive home, and you park it right outside your door; and the years go by ends on the cut to the years");
  ok(SHOT_K[2].t0 >= wordEnd("N0707_2", "stand") && SHOT_K[2].t0 <= word("N0707_2", "and"), "Shot K's third use arrives in the comma before: and you stand there");
  ok(!shots.some(s => s.id === "S02.2a") && shot("S02.2c").t0 > pause("N0202_2")[0] && shot("S02.2c").t0 < pause("N0202_2")[1] && shot("S02.2b").t0 > wordEnd("N0202_2", "clean") && shot("S02.2b").t0 < word("N0202_2", "the"), "S02 has two inserts: the dial between clean and the miles, the shadows inside the pause before and the seller couldn't be nicer");
  ok(shot("S02.3").t0 > s1("N0203_1") && shot("S02.3").t0 < s0("N0203_2") && s0("N0203_1") > E("shadows-meet").t, "And the price? is asked over the met shadows and the cut to the tag falls in the breath before Fifteen percent");
  ok(E("card-slides").t0 >= s1("N0205_2") && E("card-slides").t0 - s1("N0205_2") < 0.5 && E("card-laid").t > s0("N0205_1") && E("card-laid").t < word("N0205_1", "mechanic"), "the card is laid before the word mechanic and slides back just after didn't");
  ok(Math.abs((E("card-slides-again").t0 - LOCK["card-laid-again"].t) - (E("card-slides").t0 - E("card-laid").t)) < 1e-6 && onCue(E("card-slides-again").t0, s0("N0802_2")) && E("card-neutral").t1 - E("card-slides-again").t1 >= 2, "the card's frames in S08 are S02's: laid, then 4.5 s, then the slide, which begins with The seller would rather you didn't");
  ok(E("lights-let-go").t0 > word("N0602_2", "let") - 0.25 && E("lights-let-go").t0 < wordEnd("N0602_2", "run") && onCue(E("pull-back").t0, word("N0602_1", "step")) && E("pull-back").t1 - E("pull-back").t0 >= 5, "the camera steps back on the word step, for five seconds or more, and the lights let go on: let them run");
  ok(spoken("N0902").t1 <= v("exposure-0") - 0.5 && spoken("N0803").t1 <= c(327.5) - 1 && spoken("N0705").t1 <= c(275) - 0.3 && spoken("N0703").t1 <= c(254.5) - 1.5, "the voice is clear of the exposure opening by half a second, of the two bars of zero by a second, of the levelling by 0.3 s, of the folder gate by a second and a half");
  // the rulings after draft 2, each as something the build can see
  ok(X_("T04").t0 >= s1("N0301_1") && X_("T04").t0 - s1("N0301_1") < 0.5 && X_("T04").t1 <= c(107.5) && X_("T03").t1 <= c(107.5) && !text.some(t => !t.prop && t.t0 < c(107.5) && t.t1 > c(107.5)), "33f, 39: the counter is off the end card until there's only one car in it has been said, and no type is left on the rewind after its first half second");
  ok(E("credit-rises").t1 - E("credit-rises").t0 === 4 && X_("T03").rise_px_per_s_1080 * 4 === X_("T03").enters.y_1080 - X_("T03").halts.y_1080 && X_("T03b").at_halt.y_1080 - X_("T03").halts.y_1080 === X_("T03").roll.spacing_px_1080 && X_("T22").rise_px_per_s_1080 === X_("T03").rise_px_per_s_1080 && X_("T22").stops.t - X_("T22").t0 === 8 && TOTAL - X_("T22").stops.t >= 4, "39: the credit roll runs four seconds at one rate before the halt, resumes at that rate in S13, comes to rest after eight seconds and rests four or more");
  ok(onCue(E("car-turns").t, s0("N0201_1")) && E("hand-over").t0 < E("car-turns").t && E("hand-over").t1 - E("hand-over").t0 === 2 && spoken("N0102").t1 <= E("hand-over").t0 - 1, "36 and 59: the hand-over is two seconds and the car turns on You've; Go on, look at it, said two and a half seconds later since ruling 59 (the cut takes that much out of Shot K before it), ends a second or more before it starts");
  ok([1, 2, 3].every(k => onCue(E("group-lights-" + HYP[k].hue).t0, word("N0402_2", ["a", "hidden", "or"][k - 1])) && X_("T06" + "efgh"[k]).string === X_("T43" + "abc"[k - 1]).string && onCue(X_("T43" + "abc"[k - 1]).t0, s0("N0904_" + 2 * k))) && E("your-kerb").t0 >= E("group-lights-amber").t1 && E("group-lights-blue").t0 >= E("lift").t1, "33a: each kind of wrong lights as it is named in S04, after the lift has ended, and its caption returns on its strand as it is named in S09");
  ok(onCue(X_("T41").t0, word("N0503_4", "thirty")) && X_("T41").string === "30" && X_("T41").size_px === X_("T15").size_px && X_("T41").t1 < spoken("N0706").t0 && X_("T41").t1 - X_("T41").t0 >= 4, "33b: 30 is shown as about thirty is said, in the readout's size, for four seconds or more, before thirty has become forty-six");
  ok(X_("T42").from === 46 && X_("T42").to === 11 && X_("T42").size_px === X_("T15").size_px && X_("T42").counts.t1 >= word("N0805_1", "eleven") && X_("T42").counts.t1 <= wordEnd("N0805_1", "eleven") && X_("T42").counts.t0 === E("level-3").t0 && X_("T42").counts.t1 === E("level-3").t1, "33c: 46 falls to 11 as a counting figure with the third levelling, in the size of 30 to 46, and arrives inside the word eleven");
  ok(E("stones-pointed-at").t0 > E("stones-laid").t1 && E("counts-go").t <= E("stones-pointed-at").t0 && X_("T07").t1 >= s1("N0403_4") && !text.some(t => t.t0 > E("counts-go").t && t.t0 < s1("N0403_4")), "33d: the stones are complete, and nothing new is on the lot, when See the line of stones? That's your eighty-five is said; their tag stays through it");
  ok(E("count-against-share").t0 >= s0("N0705_1") && E("count-against-share").t1 === E("level-2").t0, "33e: count against share has a picture that begins on its sentence and runs into the levelling");
  ok(X_("T08b").string === "Ask at how many curbs it would happen." && spoken("N0404").text.endsWith(X_("T08b").string) && X_("T08b").t1 - X_("T08b").t0 >= 1.5 + 0.3 * 8, "34: the rule is printed as it is spoken, curbs, and its second line has its reading time");
  ok(E("push-in").t0 - E("tiles-stop").t1 >= 8 && E("push-in").t0 - E("tiles-stop").t1 <= 10 && E("tile-opens").t1 - E("tile-opens").t0 === 2 && E("tile-opens").t0 >= E("tiles-held").t1 && E("tile-opens").t1 <= E("push-in").t0 && E("pull-back-out").t1 <= spoken("N1005").t0 - 1 && spoken("N1005").t1 <= E("all-hundred").t1 - 3 && E("pull-back-out").t0 > E("push-in").t1 && E("pull-back-out").t1 - E("pull-back-out").t0 >= 7
    && narration.every(l => l.t1 <= E("hundred-held").t0 || l.t0 >= E("push-in").t1), "38: the hundred with eleven warm holds eight to ten seconds before the camera moves, without a voice; one stopped tile opens for two seconds inside the hold; the camera pushes in, pulls back over seven seconds or more, and the last line of S10 is said over all hundred, which then hold three seconds or more");
  ok(v("last-black") - spoken("N1104").t1 >= 2 && shots.filter(s => s.kind === "black").length === 2 && shot("S13.2").frames >= 4 * FPS, "39: the lamp's pool is held two seconds or more after the last line; two blacks in the film (the head, and after the last footstep); the last picture holds four seconds or more");
  ok(shot("S02.6").t0 === c(62.0) && E("end-card").t === c(83.0) && E("keys-let-go").t - s1("N1001_1") <= 0.5 + 1e-9 && shot("S10.2").t0 - E("keys-let-go").t === BAR && spoken("N1002").t0 - shot("S10.2").t0 >= 2.5, "40: the cut to the keys and the end card as in round 3; the keys of S10 are let go within half a second of the word and the warm door has two and a half seconds before the voice");
  ok(out.shot_plan.approaches.every(a => a.reached.t - a.first_seen.t >= 5 && a.marks.every((m, i, all) => m.t > a.first_seen.t && m.t < a.reached.t && (!i || m.distance_left < all[i - 1].distance_left))) && shots.filter(s => /^S0[4-8]/.test(s.id) && s.kind !== "shotK" && !s.object).every(s => s.camera) && !shots.some(s => /straight down|straight up/i.test(s.what + JSON.stringify(s.camera ?? "")) && !/never|not go on/i.test(JSON.stringify(s.camera ?? "") + s.what)), "32: every lot and river shot of S04 to S08 says where the camera is; each approach closes at one rate from first sight to contact over five seconds or more; none looks straight down");
  ok(E("exposure-opens").t0 - E("gate-3-contact").t1 <= 35 && E("exposure-opens").t1 + 4 <= spoken("N0903").t0 && spoken("N0903").t0 - E("exposure-opens").t1 <= 5, "the dark from the door's end to the opening is thirty-five seconds or less; the lit river has four to five seconds before the voice");
  // rulings 42 to 47
  ok(X_("T44").t0 === 1.5 && s0("N0001_1") - X_("T44").t0 >= 4 && Math.abs(X_("T44").t1 - 0.5 - word("N0002_3", "with")) < 0.05 && X_("T44").string === ["a", "b", "c", "d"].map(k => X_("T19" + k).string).join(" ").replace("impossible whatever", "impossible, whatever") && sequences[0].seconds >= 20 && sequences[0].seconds <= 30 && shots.find(s => s.shotK === 1).t0 - s1("N0002_3") >= 0.75 && shots.find(s => s.shotK === 1).t0 === SEQT.S01 && E("prologue-pool").t1 === SEQT.S01,
    "42: the prologue is 20 to 30 seconds; the Holmes sentence stands whole for four seconds or more before the voice and goes on the word with; the pool of light holds to the cut, and Shot K follows it directly, three quarters of a second or more after a used car");
  const stops = ["page-top-held", "page-stop-price", "page-stop-folder", "page-stop-mechanic", "page-foot-held"].map(E), moves = picture.filter(p => /^page-move-/.test(p.id)), insets = picture.filter(p => p.inset).sort((a, b) => a.t0 - b.t0);
  ok(sequences[12].seconds >= 50 && sequences[12].seconds <= 70 && stops.every(s => s.t1 - s.t0 >= 5 - 1e-9) && moves.length === 4 && moves.every(m => m.t1 - m.t0 >= 1.5 - 1e-9 && m.t1 - m.t0 <= 2 + 1e-9 && TIMING.sentences.filter(s => /^N120[35]|^N1204_[234]/.test(s.id)).every(s => s.start >= m.t1 - 1e-9 || s.end <= m.t0 + 1e-9)),
    "45: the page's sequence is 50 to 70 seconds; each of its five stops holds five seconds or more; the page moves four times, for two seconds or less, and never while a sentence that reads the page is being said");
  ok(insets.length === 6 && insets.every((p, i) => p.t1 - p.t0 >= 2.5 && (!i || p.t0 >= insets[i - 1].t1 - 1e-9)) && insets.map(p => p.scene).join() === "S04.3,S05.1,S07.1,S08.1,S04.4,S09.5" && E("river-becomes-page").t1 - E("river-becomes-page").t0 < 3, "45, 47: six insets of the story, one at a time, each two and a half seconds or more: the lot, the tag, the folder, the card, the stones, the white river; the river becomes the page in one top view of under three seconds");
  ok(X_("T46").string === "What Remains" && onCue(X_("T46").t0, word("N1202_2", "called")) && X_("T39").t0 === X_("T46").t0 && X_("T39").t1 === TOTAL && X_("T39").reading_size.seconds >= 12 && E("case-13").t0 < E("case-forward-01").t0 && ["N1206_2", "N1206_3", "N1206_4"].every((id, k) => Math.abs(E("case-forward-" + ["01", "03", "09"][k]).t0 - s0(id)) < 0.1),
    "45: the caption What Remains sets on called, with the address, which stays to the last frame and is at reading size for twelve seconds or more; the thirteen cases stand before the three examples, each of which comes forward on its words");
  ok(sequences.reduce((a, s) => a + s.seconds, 0) === 660 && sequences.every(s => !s.script || s.why), "46: 660 s; every sequence that is not where the script proposed says why");
}
const noVoice = ["after-strike", "level-2", "approach", "gate-3-contact", "exposure-opens", "tiles-stop", "tiles-held", "title", "gate-2-contact", "years-in-eleven", "shotK-1", "shotK-2", "the-stop", "hundred-held"];
B.over = noVoice.flatMap(id => narration.filter(l => !(l.t1 <= E(id).t0 + 1e-9 || l.t0 >= E(id).t1 - 1e-9)).map(l => ({ id, line: l.id, by: r3(Math.min(l.t1, E(id).t1) - Math.max(l.t0, E(id).t0)) })));
const eventsCount = new Set(text.filter(t => !t.prop).map(t => t.event)).size;
ok(eventsCount < 40, `fewer than forty text events (${eventsCount}); the thirteen case names arrive as one delta and are one event`);
ok(text.every(t => t.prop || t.string === null || t.size_px), "every set string has a size");
ok(quiet.filter(q => q.seconds >= 10).length >= 4, "four passages of ten seconds or more without a voice");
B.eventsCount = eventsCount;
}

/* ------------------------------------------------------- the two builds, and the lock */

// ---- ruling 44: the named silences of the MUSIC. Everywhere else music sounds. This list is written to src/edit/silences.json for the
// composer and the supervisor, who fail the music stem on any gap over 1.5 s outside it.
const NAMED_SILENCES = B_ => { const m = id => B_.music.find(x => x.id === id), z = B_.zeros; return [
  { id: "head-black", kind: "dramatic", t0: 0, t1: 1.5, events: ["m-head-room"], heard: "room tone only", why: "the film's first black, before the first frame of type; the viola's note begins with the sentence" },
  { id: "the-film-stops", kind: "dramatic", t0: m("m-tacet-stop").t0, t1: z[0].t0, events: ["m-tacet-stop"], heard: "nothing from the orchestra: the cadence is cut off on its dominant, mid-bow, and its reverberation dies in the first two seconds; then the narrator, dry, over room tone", why: "the first telling is stopped. The script's largest silence, and the one the film turns on" },
  { id: "digital-zero-1", kind: "digital_zero", t0: z[0].t0, t1: z[0].t1, events: ["m-tacet-stop", "s-zero-1"], heard: "nothing at all: every sample of the mix is zero", why: "the question and its answer are kept; the rewind begins on the next frame" },
  { id: "digital-zero-2", kind: "digital_zero", t0: m("m-zero-2").t0, t1: m("m-zero-2").t1, events: ["m-zero-2", "s-zero-2"], heard: "nothing at all: every sample of the mix is zero", why: "two bars before the door; the picture alone approaches it" },
  { id: "the-eighty-nine-stop", kind: "dramatic", t0: m("m-players-stop").t0, t1: m("m-players-stop").t1, events: ["m-players-stop"], heard: "the hall's reverberation of the two players' last note, and nothing new", why: "eighty-nine tiles stop and the two players stop with them" },
  { id: "after-the-last-footstep", kind: "dramatic", t0: m("m-room-only").t0, t1: m("m-room-only").t1, events: ["m-room-only"], heard: "room tone, and the narrator saying the attribution and the first phrase of the sentence; the horn enters on whatever remains", why: "the black after S10: the sentence begins in the same silence it had in the prologue's first second" },
  { id: "the-last-line", kind: "dramatic", t0: m("m-line-stops").t, t1: m("m-line-returns").t0, events: ["m-line-stops"], heard: "the night street alone (the sound department's bed), and the narrator's last line of the story", why: "the one string line stops before the story's last sentence, and returns as the page's sequence begins" },
]; };
// Passages where the music is thin on purpose. They are NOT silences: something of the orchestra must be heard throughout.
const THIN = B_ => { const m = id => B_.music.find(x => x.id === id); return [
  { id: "prologue-note", t0: m("m-prologue-viola").t0, t1: m("m-prologue-viola").t1, what: "one held viola note (a second desk on the fifth from the narrator's second line). It must be bowed through, re-taken if need be, never left to decay" },
  { id: "the-last-d", t0: m("m-last-d").t0, t1: m("m-d-held").t1, what: "one held D, the reversed cue's last note taken over by violas and cellos. Draft 2 dropped out here" },
  { id: "after-the-strike", t0: m("m-decay-1").t0, t1: m("m-decay-1").t1, what: "the strike's decay and, under it from the same frame, the chamber group's belief chord: no melody, but never nothing" },
  { id: "after-the-door", t0: m("m-decay-3").t0, t1: m("m-decay-3").t1, what: "the door's decay: tam-tam and bass drum must still be sounding at the end of it, when the three players enter" },
  { id: "under-the-keys", t0: m("m-tail").t0, t1: m("m-tail").t1, what: "the D major chord's tail, eight seconds: it must be a held pianissimo chord that thins, not a release left to die. Draft 2 dropped out here" },
]; };
LOCKED = false; const PLAN = build();
LOCKED = true; const B = build(); check(B);
const { out } = B;
const music_silences = NAMED_SILENCES(B).map(x => ({ ...x, t0: r3(x.t0), t1: r3(x.t1), seconds: r3(x.t1 - x.t0), seq: seqOf(x.t0) })), music_thin = THIN(B).map(x => ({ ...x, seconds: r3(x.t1 - x.t0) }));
{ // ruling 44, on paper: outside the named silences some music event that is not itself a named silence covers every instant, to 1.5 s
  const silent = new Set(music_silences.flatMap(x => x.events)), cover = B.music.filter(m => m.t1 !== undefined && !silent.has(m.id) && m.id !== "m-one-string-line").map(m => [m.t0, m.t1]).concat(music_silences.map(x => [x.t0, x.t1])).sort((a, b) => a[0] - b[0]);
  let at = 0; const gaps = []; for (const [a, b] of cover) { if (a - at > 1.5) gaps.push(`${T(at)} to ${T(a)}`); at = Math.max(at, b); } if (TOTAL - at > 1.5) gaps.push(`${T(at)} to ${TOTAL}`);
  if (gaps.length) throw new Error("events.build.mjs: ruling 44: no music event and no named silence covers " + gaps.join("; "));
  for (const x of music_silences) if (!(x.t1 > x.t0)) throw new Error("events.build.mjs: named silence " + x.id + " has no length");
}
out.music_silences = { about: "Ruling 44: the score does not drop out. These, and only these, are the silences of the MUSIC; everywhere else music sounds, and under speech it may thin to a held texture but never to nothing. digital_zero: every sample of the whole mix is zero. dramatic: the orchestra is silent and something else is heard. thin: not silences; passages where the music is one held sound and must still be heard. The same list is src/edit/silences.json", silences: music_silences, thin: music_thin, seconds: r3(music_silences.reduce((a, x) => a + x.seconds, 0)), tolerance_s: 1.5 };

// What moved: every event whose t, t0 or t1 differs between the two builds. Each must be explained by the table.
const KINDS = ["shots", "text", "picture", "music", "sound"], moved = [], added = [];
const lockFor = (a, b) => Object.values(LOCK).filter(l => l.script === a && l.t === b);
const whatOf = e => e.what ?? e.string ?? "";
for (const kind of KINDS) {
  const before = Object.fromEntries(PLAN[kind].map(e => [e.id, e]));
  for (const e of B[kind]) {
    const p = before[e.id], via = e.via ? [].concat(e.via) : []; delete e.via;
    if (!p) { if (e.src !== "edit" || !e.ruling || !e.why) fails.push(`locked: ${kind} ${e.id} is not in the script and does not say which ruling asked for it`); added.push({ kind, id: e.id, seq: e.seq, t: e.t, t0: e.t0, t1: e.t1, ruling: e.ruling, what: whatOf(e) }); continue; }
    const keys = ["t", "t0", "t1"].filter(k => e[k] !== undefined && p[k] !== undefined && e[k] !== cc(p[k]));       // moved: it does not stand where the clock map carries its script time
    if (!keys.length) continue;
    let locks = [...new Set([...keys.flatMap(k => lockFor(p[k], e[k])), ...via.map(n => need(LOCK[n], "an entry called " + n))])];
    if (!locks.length && e.stone) locks = [LOCK["stones-end"]];
    if (!locks.length && /^(group-lights|m-section)-/.test(e.id)) locks = [LOCK["group-" + (e.kind + 1)]];
    if (!locks.length) fails.push(`locked: ${kind} ${e.id} moved (${keys.map(k => `${k} ${p[k]} to ${e[k]}`).join(", ")}) and no entry of the lock table says why`);
    e.script = Object.fromEntries(keys.map(k => [k, p[k]]));
    if (e.src) e.src = "voice";
    e.cue = [...new Set(locks.map(l => l.cue))].join(" / "); e.locked_by = locks.map(l => l.name);
    if (e.why === undefined) e.why = locks.map(l => l.why).join("; "); else e.why = locks.map(l => l.why).join("; ") + ". Before the lock: " + e.why;
    moved.push({ kind, id: e.id, seq: e.seq, keys, from: e.script, to: Object.fromEntries(keys.map(k => [k, e[k]])), locks: locks.map(l => l.name) });
  }
}
const removed = KINDS.flatMap(kind => PLAN[kind].filter(p => !B[kind].some(e => e.id === p.id)).map(p => ({ kind, id: p.id, seq: p.seq, t0: p.t0, t1: p.t1, what: whatOf(p) })));
const REMOVED = { "S01.1": "the black before the car: the prologue ends on the empty pool of light and cuts straight to Shot K (ruling 42)", "S02.2a": "the door panel: the line holds two inserts, not three (round 2)", "S11.7": "the black after the story: the lamp's pool is carried into the page's sequence without a cut (rulings 39 and 45)", "last-black": "the cut to black after the last line: the pool holds and the page's sequence begins on it", "m-tacet-open": "the silent opening: the prologue's held viola note sounds from the first frame of type and carries under Shot K (rulings 42 and 44)", "s-nothing-open": "the head's room tone is the prologue's now (s-room-open), and the street bed fades up under the pool" };
if (removed.map(r => r.id).sort().join() !== Object.keys(REMOVED).sort().join()) fails.push("locked: the edit removes " + Object.keys(REMOVED).join(", ") + " and nothing else: " + removed.map(r => r.id).join(", "));
for (const q of sequences) if (q.script) moved.push({ kind: "sequences", id: q.id, seq: q.id, keys: ["t0", "t1"].filter(k => q[k] !== q.script[k]), from: q.script, to: { t0: q.t0, t1: q.t1 }, locks: [] });
const unused = Object.values(LOCK).filter(l => l.t !== cc(l.script) && !moved.some(m => m.locks.includes(l.name)));
if (unused.length) fails.push("locked: lock entries that move nothing: " + unused.map(l => l.name).join(", "));

/* ------------------------------------------------------- every silence, and what fills it */
// From the end of one piece of voice to the start of the next (pieces, not lines: a held pause inside a line is
// a silence too). Every one of three seconds or more must be named here, or the build fails: a brisk voice over
// an unexplained silence reads as a dropout. `kind`: "wordless" = a passage the script names as the picture's and
// the orchestra's; "held" = a pause the script holds; "beat" = the picture does one thing and the voice waits for it.
const FILL = {
  "start>N0001_c1": ["wordless", "a second and a half of black; then the Holmes sentence, whole, with its attribution, read by the eye for four seconds before the voice answers it; the viola's held note from the first frame of type"],
  "N0002_h2>N0101_c1": ["wordless", "the empty pool of light for a second; the cut to Shot K, first use: the same lamp with the car under it; the voice enters half a second after the live shot takes over"],
  "N0101_c1>N0102_c1": ["held", "three and a half seconds that belong to the car; the viola begins Theme Q as the line ends"],
  "N0102_c1>N0201_c1": ["wordless", "the look: the camera drifts in under the viola's line; the dusk opens toward paper white and the drawing is found beneath it, the car last, on the next words"],
  "N0207_c4>N0208_c1": ["wordless", "the years: leaves, snow light, the blossom begins"],
  "N0208_c1>N0300_c1": ["wordless", "The End sets and stands three seconds; the credits roll four seconds; THE FILM STOPS with the second line cut off by the frame's edge, and nothing moves or sounds for five and a half seconds before the narrator says: Hold on."],
  "N0302_c2>N0303_c1": ["wordless", "a second and a half of digital zero, then the rewind: four seconds of the first telling running backwards before the voice names where it is going"],
  "N0303_c1>N0401_c1": ["wordless", "Shot K, second use, on the viola's last D; the lift has just begun when the voice returns"],
  "N0404_c1>N0501_c1": ["beat", "the printed rule stands to be read; the cut to the tag"],
  "N0502_h2>N0503_c1": ["wordless", "the plate goes, the lot waits two seconds, THE STRIKE, and the five seconds after it"],
  "N0602_h2>N0603_c1": ["wordless", "the lights run downhill and the water begins to level: clarinet and flute"],
  "N0703_h2>N0704_c1": ["wordless", "the figures go; the last two seconds of the approach; the water meets THE FOLDER GATE: harp chord and one timpani stroke; the camera passes through"],
  "N0705_c1>N0706_c1": ["wordless", "the water levels, thirty to forty-six on the readout: Theme Q in the major, alone with the picture"],
  "N0707_h2>N0801_c1": ["wordless", "Shot K, third use, over a held chord; it arrived on: and you stand there"],
  "N0803_h3>N0804_c1": ["wordless", "the last two seconds of music; two bars of digital zero in which the door grows at the rate it has kept since the cut; THE DOOR; one bar of its decay with the thread through the slit"],
  "N0902_c1>N0903_c1": ["wordless", "THE EXPOSURE OPENS, fourteen seconds, and four and a half seconds of the lit river at forte"],
  "N0906_c1>N1001_c1": ["wordless", "white water and a blue thread; the cut to the keys, which hang for two seconds before the line"],
  "N1001_c1>N1002_c1": ["wordless", "the keys are let go half a second after the word, touch the metal (key sound 3), the tag turns once and lies flat; the cut to the warm door, which has the two players and nearly three seconds before the voice"],
  "N1003_c1>N1004_c1": ["wordless", "the eighty-nine stop; THE HUNDRED WITH ELEVEN WARM, held ten seconds (three still; the years begin in all eleven; one stopped tile opens for two seconds); the push into one house; the shadow enters"],
  "N1004_c2>N1005_c1": ["wordless", "the pull-back: one house becomes a hundred again, eleven warm, while the shadow keeps walking; a second on the whole wall before the last line"],
  "N1005_c1>N1101_c1": ["wordless", "the shadow crosses the rest of the wall; its last step leaves the frame; the cut to black on it"],
  "N1102_h2>N1103_c1": ["wordless", "two words left lit; the title and Theme Q complete; Shot K's last use arrives"],
  "N1104_c1>N1202_c1": ["held", "the lamp's pool, held two seconds after the last line of the story and one more as the page's sequence begins on it; the one string line returns"],
  "N1204_c2>N1204_c3": ["held", "stop one is looked at: the clue card, the pinch replayed, the tag inset; then the page moves to the second clue"],
  "N1204_c3>N1204_c4": ["held", "stop two is looked at: the blue open to 46, the folder inset; then the page moves to the third clue"],
  "N1204_c4>N1205_c1": ["held", "stop three is looked at: the thread at 11 and the card slid back; then the page moves to its foot"],
  "N1207_c1>end": ["wordless", "the address at reading size; the credits finish their rise over the delta as it falls back; the last picture, held, on the final chord"],
};
const spans = [];                                 // runs of voice: pieces that follow one another as said are one run
for (const t of TIMING.takes) { const last = spans.at(-1); if (last && last.line === t.line && !t.cued) { last.t1 = t.sound_end; last.last = t.id; } else spans.push({ line: t.line, first: t.id, last: t.id, t0: t.sound_start, t1: t.sound_end }); }
const silences = [{ key: "start>" + spans[0].first, t0: 0, t1: spans[0].t0 }, ...spans.slice(0, -1).map((a, i) => ({ key: a.first + ">" + spans[i + 1].first, t0: a.t1, t1: spans[i + 1].t0 })), { key: spans.at(-1).first + ">end", t0: spans.at(-1).t1, t1: TOTAL }]
  .map(s => ({ ...s, seconds: r3(s.t1 - s.t0), seq: seqOf(s.t0), fill: FILL[s.key] })).filter(s => s.seconds >= 3 - 1e-9);
for (const s of silences) if (!s.fill) fails.push(`locked: ${s.seconds} s without a voice from ${s.t0} to ${s.t1} (${s.key}) and nothing in FILL says what fills it`);
for (const k of Object.keys(FILL)) if (!silences.some(s => s.key === k)) fails.push(`locked: FILL names ${k}, which is not a silence of three seconds or more now`);

// What the lock could not make true. These are not failures of the build: they are for the director.
const warnings = [];
const W = (id, what, ask) => warnings.push({ id, what, ask });
const sentAt = t => TIMING.sentences.find(s => t > s.start + 1e-9 && t < s.end - 1e-9);
for (const o of B.over ?? []) { const l = B.narration.find(x => x.id === o.line), e = B.picture.find(p => p.id === o.id);
  W("voice-over-" + o.id, `${o.line} (${l.t0} to ${l.t1}) lies ${o.by} s (${Math.ceil(o.by * FPS - 1e-6)} frames) inside ${o.id} (${e.t0} to ${e.t1}), where the script has no voice`, `the editor to move ${o.line} in src/edit/placement.json`); }
{ const beats = silences.filter(x => x.fill?.[0] === "beat" && x.seconds > 4.25);
  for (const x of beats) W("long-beat-" + x.key.split(">")[1].slice(0, 5), `${x.seconds} s without a voice from ${x.t0} to ${x.t1}, filled only by: ${x.fill[1]}`, "the editor (src/edit/EDIT_NOTES.md, the rhythm that is still wrong)"); }
// Lines the editor placed across a sequence line on purpose: a storyteller's sentence begins over one picture and lands on the next.
const ACROSS = { N0504: "The other twenty-six is said as the camera reaches the quarter lamp, on the line between S05 and S06", N0701: "On to the folder is said over the levelled river, in the last bar of S06; the folder arrives on the cut" };
{ const m = TIMING.misfits.filter(x => !/earliest_start|pause_after/.test(x.kind) && !(ACROSS[x.id] && /sequence/.test(x.kind)));
  if (m.length) W("placement-misfits", "src/voice/place.py reports " + m.map(x => `${x.id}: ${x.kind}`).join("; "), "the editor to correct src/edit/placement.json"); }
{ const r2 = B.text.find(t => t.id === "T08b"), words = r2.string.split(" ").length, needs = 1.5 + 0.3 * words, has = r3(r2.t1 - r2.t0);
  if (has < needs) W("rule-line-2", `the second line of the rule (${r2.string}) is on screen ${has} s; the charter's reading time for ${words} words is ${T(needs)} s`, "N0404 to start earlier"); }
// Notes: on the record, not for a ruling. Every hard cut against the words.
const notes = Object.entries(ACROSS).map(([id, why]) => `${id} is placed across a sequence line on purpose: ${why}`), cutShots = B.shots.filter(s => /^cut/.test(s.in));
const betweenWords = (s, t) => { const w = WORDS.sentences[s.id].words, i = w.findIndex((x, i) => i && t >= w[i - 1][2] + 0.04 - 1e-9 && t <= x[1] - 0.04 + 1e-9 && x[1] - w[i - 1][2] >= 0.15); return i > 0 ? [w[i - 1], w[i]] : null; };
const inPause = (s, t) => WORDS.sentences[s.id].pauses.some(p => t >= p[0] - 1e-9 && t <= p[1] + 1e-9);
for (const c of cutShots) { const s = sentAt(c.t0); if (!s) continue;
  if (inPause(s, c.t0)) notes.push(`${c.id} at ${c.t0} is inside ${s.id}, in a pause the voice makes: ${s.text}`);
  else if (betweenWords(s, c.t0)) notes.push(`${c.id} at ${c.t0} is inside ${s.id}, between two words (${betweenWords(s, c.t0)[0][0]} ends ${betweenWords(s, c.t0)[0][2]}, ${betweenWords(s, c.t0)[1][0]} begins ${betweenWords(s, c.t0)[1][1]}; the voice does not stop there): ${s.text}`);
  else if (c.id === "S07.7") notes.push(`${c.id} at ${c.t0} is inside ${s.id}, in its comma (stand ends ${wordEnd(s.id, "stand")}, and begins ${word(s.id, "and")}; the voice dips to about -35 dB there but does not stop): ${s.text}`);
  else fails.push(`locked: the cut ${c.id} at ${c.t0} falls inside a word of ${s.id} (${s.start} to ${s.end}): ${s.text}`); }
for (const c of cutShots) for (const s of TIMING.sentences) if (s.start >= c.t0 - 1e-9 && s.start - c.t0 < 12 / FPS - 1e-9)
  notes.push(`${s.id} begins ${Math.round((s.start - c.t0) * FPS * 10) / 10} frames after the cut ${c.id} at ${c.t0} (the editing bible asks for 12)` + (c.id === "S02.7a" ? ": meant. You drive home. is said over the keys, and this sentence lands on the door with the music's mezzo forte" : c.id === "S12.5" ? ": meant. Each spoken example lands two frames after the cut to its case" : c.id === "S02.2c" || c.id === "S07.2" ? ": the cut is in the pause before it, and the pause is no longer than that" : ""));
// Reading time (charter criterion 26: 1.5 s and 0.3 s a word), for every string, after the lock.
const reading = B.text.filter(t => !t.prop && t.string && !t.counter && !t.readout).map(t => { const words = t.string.trim().split(/\s+/).length; return { id: t.id, string: t.string, words, held: r3(t.t1 - t.t0), needs: r3(1.5 + 0.3 * words), script_held: r3((t.script?.t1 ?? t.t1) - (t.script?.t0 ?? t.t0)) }; });

out.lock = { clock: CLOCK, placement: "src/edit/placement.json", timing_sha256: TIMING_SHA, words: "src/edit/voice.words.json", changes: "src/events.changes.md", notes_file: "src/edit/EDIT_NOTES.md", events_moved: moved.length, moved_means: "does not stand where meta.clock_map carries its script time", events_removed: removed.map(r => r.id), lock_entries: Object.keys(LOCK).length, warnings, notes };
out.silences = silences.map(s => ({ after: s.key.split(">")[0], before: s.key.split(">")[1], ...span(s.t0, s.t1), seconds: s.seconds, kind: s.fill?.[0], filled_by: s.fill?.[1] }));
out.quiet_script = PLAN.quiet;
// The script build, kept as a record: every time the draft 2 script's paragraphs for S01 to S11 put an event at, on that script's clock.
out.script_clock = { about: "The draft 2 script clock (605 s; the kerb at 0), on which the VISUAL, MUSIC and SOUND paragraphs of S01 to S11 in script/shooting-script.md are written. times: every instant the script build places an event at, for truth/check_events.py. The script's old S12 (credits) is not built: S12 the page and S13 the credits replace it", sequences: SEQ_OLD.slice(0, 11).map(q => ({ id: q.id, t0: q.t0, t1: q.t1 })), times: [...new Set(PLAN.all.flatMap(e => [e.t, e.t0, e.t1]).filter(x => x !== undefined && x !== null))].sort((a, b) => a - b) };

/* ------------------------------------------------------------- the record of changes */

const frames = d => { const f = Math.round(d * FPS * 10) / 10; return (f > 0 ? "+" : "") + f; };
const fmt = o => o.t !== undefined ? String(o.t) : [o.t0 ?? "", o.t1 ?? ""].map((x, i) => x === "" ? "" : (i ? "to " : "from ") + x).filter(Boolean).join(" ");
const N = id => B.narration.find(l => l.id === id), PE = id => B.picture.find(p => p.id === id), XE = id => B.text.find(t => t.id === id);
const KEPT = [
  ["Shot K", B.SHOT_K.map(k => k.t0).join(", "), `four uses of 120 frames. The third arrives in the comma before: and you stand there (N0707 is placed for it, at ${N("N0707").t0})`],
  ["The strike and the two gates", `${c(175.5)}, ${c(254.5)}, ${c(332.5)}`, "cued to the music: Theme R closes onto them. The approaches arrive on them"],
  ["The five seconds after the strike", `${r3(B.strikeEnd)} to ${c(181.5)}`, `whole: N0503 starts at ${N("N0503").t0}`],
  ["The two bars of digital zero", `${c(327.5)} to ${c(332.5)}`, `whole: N0803 ends at ${N("N0803").t1}, ${T(c(327.5) - N("N0803").t1)} s before them; the door's approach fills them, not sound`],
  ["The first two levellings", `${c(220.5)} to ${c(227.5)}, ${c(275.0)} to ${c(286.0)}`, "cued to the music; seven and eleven seconds as before"],
  ["The opening of the exposure", `${v("exposure-0")} to ${v("exposure-1")}`, "fourteen seconds from a bar line, as the script"],
  ["The lights let go", `${c(213.5)}`, "on: let them run (N0602 is placed for it)"],
  ["The stones' first click and Theme R", `${c(142.5)}`, "a bar line, under before the car can talk you into anything"],
  ["The three Walk aways, the white current, the bloom", `${v("walk-away-1")}, ${v("walk-away-2")}, ${v("walk-away-3")}; ${v("white-current")}; ${v("bloom")}`, "on bar lines, a bar apart, as in round 3: the best-cut passage in the film keeps its shape"],
  ["The tiles' rhythm", `${v("tiles-divide")}, ${r3(v("tiles-divide") + 1.5)}, ${r3(v("tiles-divide") + 3)}; ${v("tiles-stop-0")} to ${v("tiles-stop-1")}`, `as in round 3; N1002 ends on the frame they first divide, and N1003 ends ${T(v("tiles-stop-0") - N("N1003").t1)} s before the eighty-nine stop`],
  ["The hundred with eleven warm", `${v("tiles-stop-1")} to ${v("push-0")}`, "ten seconds before any move, without a voice (ruling 38)"],
  ["The title, the last Shot K", `${c(532.0)}, ${c(538.5)}`, `the music's; N1102 ends ${T(c(532) - N("N1102").t1)} s before the title forms`],
];
const dev = B.narration.map(l => l.late_by), earlier = dev.filter(d => d < -0.001).length, later = dev.filter(d => d > 0.001).length;
const moved2 = moved.filter(m => m.kind !== "sequences");
let md = `# events.json: what the edit lock moved

Written by \`truth/events.build.mjs\`; do not edit. FINAL LOCK OF ROUND 3 (the owner's notes on draft 2; rulings 42 to 47): the
film is ${TOTAL} s, ${FRAME.FRAMES} frames, ${FRAME.BARS} bars of ${BAR} s, in ${sequences.length} sequences. The clock for anything cued to a word is
\`${CLOCK}\`, which \`src/voice/place.py\` builds from the editor's \`src/edit/placement.json\` and the recording \`out/vo4\`.
Every time is in film seconds and on a frame at 24 a second. The reasons, sequence by sequence, are in \`src/edit/EDIT_NOTES.md\`.

**Two clocks.** The script's VISUAL, MUSIC and SOUND paragraphs for S01 to S11, and the Script column below, are on the draft 2
script clock (605 s, the kerb at 0). The film is on the new clock (the prologue at 0). Between them stands the clock map: an event
that is not cued to a word was carried from its round 3 time by whole bars. An event is listed as moved only if it does not stand
where the clock map carries its script time; Frames is how far from that.

| From (round 3 clock, s) | Add, s | Bars |
|---|---|---|
${CLOCK_MAP.map(([from, add]) => `| ${from === -Infinity ? "0" : from} | +${add} | ${add / BAR} |`).join("\n")}
| after 543.5 | the dusk goes to night in five seconds (550.5 becomes ${cc(550.5)}); the story ends at ${SEQT.S12} | |

| Sequence | Start | Seconds | Bars | The script proposed | Why it differs |
|---|---|---|---|---|---|
${sequences.map(q => `| ${q.id} ${q.title} | ${q.t0} | ${q.seconds} | ${q.bar0} to ${q.bar1} | ${q.script ? `${q.script.t0}, ${q.script.seconds} s` : "="} | ${q.script ? q.why : ""} |`).join("\n")}

The voice: ${TIMING.summary.sentences} sentences in ${TIMING.summary.lines} lines (${TIMING.summary.pieces} pieces), ${TIMING.summary.voiced_seconds} s of speech (${TIMING.summary.percent_of_film}% of the film), ${TIMING.summary.words_per_minute_while_speaking} words a minute while speaking. Against the script's proposal ${earlier} lines start earlier (the earliest by ${-Math.min(...dev)} s) and ${later} later (the latest by ${Math.max(...dev)} s); ${dev.length - earlier - later} start where the script put them.
The lock: ${Object.keys(LOCK).length} cue rules; ${moved2.length} events stand off the clock map (${KINDS.map(k => `${moved2.filter(m => m.kind === k).length} ${k === "shots" ? "shot boundaries" : k}`).join(", ")}); ${added.length} events exist only in the edit (rulings 32 to 47); ${removed.length} of the draft 2 script's events are gone (${removed.map(r => r.id).join(", ")}).

## 1. The cue rules

| Rule | Script (draft 2 clock) | Carried by the map | Placed | Frames | Cued to | Why |
|---|---|---|---|---|---|---|
${Object.values(LOCK).map(l => `| ${l.name} | ${l.script} | ${cc(l.script)} | ${l.t === cc(l.script) ? "=" : l.t} | ${l.t === cc(l.script) ? "0" : frames(l.t - cc(l.script))} | ${l.cue.replaceAll("|", "/")} | ${l.why} |`).join("\n")}

## 2. Every event that stands off the clock map

| Sequence | List | Event | Script (draft 2 clock) | Locked | Frames from the map | Rule |
|---|---|---|---|---|---|---|
${moved2.sort((a, b) => (a.to.t ?? a.to.t0 ?? a.to.t1) - (b.to.t ?? b.to.t0 ?? b.to.t1)).map(m => `| ${m.seq} | ${m.kind} | ${m.id} | ${fmt(m.from)} | ${fmt(m.to)} | ${m.keys.map(k => frames(m.to[k] - cc(m.from[k]))).join(", ")} | ${m.locks.join(", ")} |`).join("\n")}

## 3. The narration

Every line: where the script proposed it, where the editor placed it, and how long the silence after it is. Cued pieces are listed under their line. All ${B.narration.length} lines and ${TIMING.summary.sentences} sentences are in \`events.json\` under \`narration\`, each with \`script: { t0, t1 }\`.

| Line | Script start | Placed start | Moved | Placed end | Silence after | Words |
|---|---|---|---|---|---|---|
${B.narration.map((l, i) => `| ${l.id} | ${l.script.t0} | ${l.t0 === l.script.t0 ? "=" : l.t0} | ${l.late_by ? (l.late_by > 0 ? "+" : "") + l.late_by : ""} | ${l.t1} | ${r3((B.narration[i + 1]?.t0 ?? TOTAL) - l.t1)} | ${l.text} |` + TIMING.takes.filter(t => t.line === l.id && t.cued).map(t => `\n| ${t.id} |  | ${t.sound_start} |  | ${t.sound_end} |  | ${t.text} |`).join("")).join("\n")}

## 4. Every silence of the voice of three seconds or more, and what fills it

From the end of one piece of voice to the start of the next. The build fails if a silence of three seconds or more is not
named in the generator's \`FILL\` table. wordless: a passage the script gives to the picture and the orchestra. held: a pause
the script holds. beat: the picture does one thing and the voice waits for it. (The silences of the MUSIC, ruling 44, are a
different list: \`src/edit/silences.json\`.)

| Sequence | From | To | Seconds | Kind | Filled by |
|---|---|---|---|---|---|
${silences.map(s => `| ${s.seq} | ${s.t0} | ${s.t1} | ${s.seconds} | ${s.fill?.[0]} | ${s.fill?.[1]} |`).join("\n")}

${silences.length} silences, ${T(silences.reduce((a, s) => a + s.seconds, 0))} s in all: ${["wordless", "held", "beat"].map(k => `${silences.filter(s => s.fill?.[0] === k).length} ${k} (${T(silences.filter(s => s.fill?.[0] === k).reduce((a, s) => a + s.seconds, 0))} s)`).join(", ")}. The longest beat is ${Math.max(...silences.filter(s => s.fill?.[0] === "beat").map(s => s.seconds))} s.

## 5. The held silences

| Silence | Round 3 | Now | Note |
|---|---|---|---|
| The Holmes sentence, before a word | none | ${T(s0("N0001_1") - 1.5)} s | New (ruling 42). The script proposed 4.5 s. |
| The car alone, between Here it is and Go on, look at it | 6.3 s | ${T(s0("N0102_1") - s1("N0101_2"))} s | One bar out: the prologue has already begun the film. |
| The end card, halted, before a word | 6.0 s | ${T(s0("N0301_1") - c(90.0))} s | |
| After would you have bought it? | 2.0 s | ${T(SENT["N0302_2"].start - SENT["N0302_1"].end)} s | |
| After Keep your answer (digital zero) | 2.1 s | ${B.zeros[0].t0} to ${c(107.0)}, ${B.zeros[0].seconds} s | The line is longer (So, honestly:); the zero keeps a second and a half. |
| The lot waits before the strike | 3.3 s | ${v("plate-out")} to ${c(175.5)}, ${T(c(175.5) - v("plate-out"))} s | The question is nine and a half seconds now. |
| After the strike | 5.17 s | the same, ${r3(B.strikeEnd)} to ${c(181.5)} | Protected. |
| Two bars before the door (digital zero) | 5 s | the same, ${c(327.5)} to ${c(332.5)} | N0803 ends ${T(c(327.5) - s1("N0803"))} s before it. |
| After the door, before a word | 5.5 s | ${T(s0("N0804_1") - c(332.5))} s | |
| The dark, from the door's blow to the opening | 32.5 s | ${T(v("exposure-0") - c(332.5))} s | Two bars back: the storyteller says thirty seconds of words there. |
| The lit river before the voice | 7 s | ${T(s0("N0903_1") - v("exposure-1"))} s | As the script. |
| After the eighty-nine stop, before the camera moves | 10 s | ${T(v("push-0") - v("tiles-stop-1"))} s | Ruling 38. |
| Before Both are true | 1.3 s | ${T(SENT["N1004_3"].start - SENT["N1004_2"].end)} s | |
| After Both are true | 3.4 s | ${T(N("N1005").t0 - s1("N1004"))} s | |
| The wall after the last line of S10 | 4.8 s | ${T(SEQT.S11 - s1("N1005_1"))} s | One bar out. |
| The lamp's pool after the last line of the story | 3.0 s, then black | ${T(v("last-black") - s1("N1104_1"))} s, then the page's sequence begins on the same pool | |

## 6. What stayed, and why

| What | Where | Why it did not move from the clock map |
|---|---|---|
${KEPT.map(k => `| ${k.join(" | ")} |`).join("\n")}

## 7. What the lock could not make true

${warnings.map((w, i) => `${i + 1}. **${w.id}.** ${w.what}.\n   Needs: ${w.ask}.`).join("\n") || "Nothing."}

## 8. Every hard cut against the words (on the record; nothing here needs a ruling)

${notes.map(x => `- ${x}.`).join("\n")}

## 9. Reading time of the type, after the lock

Strings held for less than 1.5 s and 0.3 s a word (the counter and the readout are not read once and are left out).

| String | Words | Held, s | Needs, s |
|---|---|---|---|
${reading.filter(x => x.held < x.needs - 1e-9).map(x => `| ${x.id} ${x.string} | ${x.words} | ${x.held} | ${x.needs} |`).join("\n") || "| none | | | |"}

## 10. Added by the rulings, and removed

Added (each carries \`src: "edit"\`, its ruling and its reason in \`events.json\`):

| Sequence | List | Event | From | To | Ruling | What |
|---|---|---|---|---|---|---|
${added.map(a => `| ${a.seq} | ${a.kind} | ${a.id} | ${a.t ?? a.t0} | ${a.t1 ?? ""} | ${a.ruling} | ${String(a.what).replaceAll("|", "/")} |`).join("\n")}

Removed (the draft 2 script's credits sequence, its old S12, is not built at all: S12 the page and S13 the credits replace it):

| List | Event | Script | Why |
|---|---|---|---|
${removed.map(r => `| ${r.kind} | ${r.id} | ${r.t0 ?? r.t} to ${r.t1 ?? ""} | ${REMOVED[r.id]} |`).join("\n")}

## 11. The approaches (ruling 32: the approach is the clock)

${B.out.shot_plan.approaches.map(a => `**${a.id}**: ${a.target}. First seen ${a.first_seen.t}, reached ${a.reached.t} (${a.seconds} s). ${a.how}.\n\n| At | Seconds to go | Distance left | Size against first sight | What |\n|---|---|---|---|---|\n${a.marks.map(m => `| ${m.t} | ${m.seconds_to_go} | ${Math.round(m.distance_left * 100)}% | ${m.size_times_first_sight} times | ${m.what} |`).join("\n")}`).join("\n\n")}

The camera of every shot from S04.2 to S09.2 is in \`events.json\` under \`shots[].camera\` and, in prose, in \`src/edit/EDIT_NOTES.md\`.

## 12. For the other departments

- **Everyone.** The film is ${TOTAL} s. Nothing is where it was: add the clock map to any time you hold from round 3, then read section 2 for what moved beyond it. \`events.json\` \`meta.clock_map\` holds the map.
- **Prologue unit (S00, 0 to ${SEQT.S01}).** Black to 1.5; the sentence and its attribution 1.5 to ${SEQT.S01}; the pool of light opens from ${PE("prologue-pool").t0}; sentence and pool go on the cut at ${SEQT.S01}. S01's black is ${SEQT.S01} to ${c(2.5)}, and with a used car is said into it.
- **The book (S01, S02, S03, S08, S10).** The hand-over is ${PE("hand-over").t0} to ${PE("hand-over").t1} and the car turns at ${PE("car-turns").t}. S02's cuts are ${["cut-cluster", "cut-shadows", "cut-tag", "cut-folder", "cut-card", "cut-keys", "cut-door", "cut-rain", "cut-years", "end-card"].map(k => v(k)).join(", ")}. The cut to the tag is no longer on a bar line: it is in the breath after And the price?. The roll: ${v("credit-rises")} to ${c(90.0)}; type off at ${v("type-off")}; the counter at ${v("counter-first")}; the rewind ${c(107.0)} to ${c(115.0)}. S08: card laid ${v("card-laid-again")}, slides ${v("card-slide-again-0")} to ${v("card-slide-again-1")}, cut to the river ${c(317.0)}. S10: keys ${v("S10-starts")}, let go ${v("keys-let-go")}, door ${v("cut-door-again")}, divisions from ${v("tiles-divide")}, stop ${v("tiles-stop-0")} to ${v("tiles-stop-1")}, years in eleven from ${v("tiles-held-1")}, a stopped tile opens ${r3(v("tiles-held-1") + 2.5)} to ${r3(v("tiles-held-1") + 4.5)}, push ${v("push-0")} to ${v("push-ends")}, shadow enters ${v("shadow-enters")}, pull-back ${v("pull-back-0")} to ${c(492.5)}, all hundred to ${c(502.5)}, last footstep ${c(502.2)}.
- **The lot and the river (S04 to S09).** The shot plan is section 11 and \`shots[].camera\`. Shot K ${c(115.0)}, the lift ${c(120.0)} to ${v("lift-ends")}, the groups at ${v("group-1")}, ${v("group-2")}, ${v("group-3")}, ${v("group-4")}, the stones ${c(142.5)} to ${v("stones-end")}, the rule from ${v("rule-shot")}. The strike ${c(175.5)}; 30 from ${XE("T41").t0} to ${XE("T41").t1}; the move in on the quarter lamp ${v("move-in")} to ${c(202.5)}; the step back ${v("step-back")} to ${c(213.5)}; first levelling ${c(220.5)} to ${c(227.5)}. Folder to river ${v("cut-river-2")}; the folder gate ${c(254.5)} to ${c(260.0)}; second levelling ${c(275.0)} to ${c(286.0)}; Shot K ${c(300.0)}. Door ${c(332.5)} to ${c(335.5)}; third levelling ${v("level-3-0")} to ${v("level-3-1")}; the camera stops by ${v("camera-stops")}; the exposure opens ${v("exposure-0")} to ${v("exposure-1")}; walk-aways ${v("walk-away-1")}, ${v("walk-away-2")}, ${v("walk-away-3")}; white current ${v("white-current")}; bloom ${v("bloom")}; 89 from ${v("eighty-nine-in")}. \`src/timeline.d/river.json\` and \`src/river/check.mjs\` type times that moved.
- **The app unit (S12, ${SEQT.S12} to ${SEQT.S13}).** The shot list with every hold, move, inset and the words on each is in \`src/edit/EDIT_NOTES.md\` (The page: shot list) and in \`events.json\` (shots S12.1 to S12.14; picture events page-*, inset-*, case-*, heading-*). The capture must be of stops and eased moves, not one scroll.
- **Music.** The named silences of the score are \`src/edit/silences.json\`; everywhere else music sounds (ruling 44). New: the prologue's held viola from 1.5 to ${c(11.0)}; the page's cues from ${SEQT.S12}; the final chord from ${SEQT.S13}. Bars in and out against round 3 are the clock map above; in addition the exposure opens at ${v("exposure-0")} (two bars later than the map), the forte hold ends at ${v("voice-returns")}, and D major begins at ${v("white-current")}. Theme Q on the viola now has ${T(c(22.5) - c(11.0))} s. The dusk goes to night in five seconds; the one string line stops at ${c(550.0)} and returns at ${SEQT.S12}.
- **Sound.** Key sounds at ${v("key-1")}, ${v("key-2")}, ${v("key-3")}. The first digital zero is ${B.zeros[0].t0} to ${c(107.0)}; the second ${c(327.5)} to ${c(332.5)}. Footsteps from ${v("shadow-enters")} to ${c(502.2)}. Stone clicks are ${T((v("stones-end") - c(142.5)) / 20 * FPS)} frames apart. The street bed fades up under the prologue's pool from ${PE("prologue-pool").t0} and runs to ${c(22.5)}; it returns ${c(538.5)} to ${v("pool-carried-ends")}. The voice stems are \`out/vo4/narration.wav\` and \`narration_dry.wav\`, ${TOTAL} s.
- **Type.** New: T44 and T45 (the prologue's sentence and attribution), T46 (the caption What Remains). Changed: T39 (the address) runs from ${XE("T39").t0} to the last frame and grows to 34 px at ${XE("T39").grows.t0}; T22 and T23 (the roll) are in S13, from ${SEQT.S13}, at rest from ${XE("T22").stops.t}; T26a to T38a (the case names) stand in the delta from ${XE("T26a").t0}; T40 from ${SEQT.S13}. Gone: T24 (the silent figure's note), T25, and the case indices T26b to T38b.
- **Render and tools.** \`truth/lights.mjs\` FRAME is ${TOTAL} s, ${FRAME.FRAMES} frames, ${FRAME.BARS} bars; \`src/edit/merge.mjs\` reads the length from \`events.json\`.
- **Script.** The body of \`script/shooting-script.md\` for S01 to S11 is on the draft 2 script clock; S00, S12 and S13 are the writer's proposal, which this lock re-times. \`truth/check_events.py\` compares the script's own times with the script build (\`events.json\` \`script_clock\`).
`;

const json = JSON.stringify(out, (k, x) => (k === "t" || k === "t0" || k === "t1") && typeof x === "number" ? r3(x) : x, 1) + "\n", target = path.join(ROOT, "src/events.json"), mdTarget = path.join(ROOT, "src/events.changes.md");
if (process.env.EVENTS_DUMP) fs.writeFileSync(process.env.EVENTS_DUMP, JSON.stringify(out));   // diagnosis only: the locked build as it stands, checks passed or not
if (fails.length) { console.error(`events.build.mjs: ${fails.length} of ${n} checks FAILED\n  ` + fails.join("\n  ")); process.exit(1); }
if (process.argv.includes("--plan")) { fs.writeSync(1, JSON.stringify(PLAN.out, null, 1) + "\n"); process.exit(0); }   // the script's times, as events.json stood before the lock
if (process.argv.includes("--check")) {
  const same = fs.existsSync(target) && fs.readFileSync(target, "utf8") === json && fs.existsSync(mdTarget) && fs.readFileSync(mdTarget, "utf8") === md;
  console.log(same ? `events.json is current and locked to the voice as placed (${n} checks passed on the locked build; ${warnings.length} warnings for the director in src/events.changes.md).` : "events.json is STALE: run node truth/events.build.mjs"); process.exit(same ? 0 : 1);
}
fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, json); fs.writeFileSync(mdTarget, md);
fs.writeFileSync(path.join(path.dirname(target), "edit/silences.json"), JSON.stringify({ _: "Written by truth/events.build.mjs (the editor's lock); do not edit. " + out.music_silences.about, film_seconds: TOTAL, fps: FPS, voice: CLOCK, silences: out.music_silences.silences.map(x => ({ ...x, f0: Math.round(x.t0 * FPS), f1: Math.round(x.t1 * FPS), sample0_48k: Math.round(x.t0 * 48000), sample1_48k: Math.round(x.t1 * 48000) })), total_seconds: out.music_silences.seconds, music_sounds_everywhere_else: true, tolerance_s: 1.5, thin: out.music_silences.thin }, null, 1) + "\n");
const derived = B.all.filter(e => e.src === "derived").length;
console.log(`events.build.mjs: ${n} checks passed on the locked build (660 s). Wrote ${target} and ${mdTarget}`);
console.log(`  ${sequences.length} sequences, ${B.shots.length} shots, ${B.text.length} strings in ${B.eventsCount} text events (and 1 prop), ${B.picture.length} picture cues, ${B.music.length} music cues, ${B.sound.length} sound cues, ${B.narration.length} lines, ${B.quiet.length} quiet passages, ${silences.length} silences of 3 s or more.`);
console.log(`  Locked to ${out.lock.clock}: ${moved.length} events moved by ${Object.values(LOCK).filter(l => l.t !== l.script).length} cue rules; ${removed.length} removed; ${derived} still carry a derived time; the rest are the script's.`);
console.log(`  ${warnings.length} warnings for the director:`); for (const w of warnings) console.log(`   - ${w.id}: ${w.what.slice(0, 150)}${w.what.length > 150 ? "..." : ""}`);
