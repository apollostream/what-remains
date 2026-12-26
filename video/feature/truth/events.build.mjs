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

const SEQ_LIST = [
  ["S01", "The kerb", 22.5], ["S02", "The first telling: how it felt", 67.5], ["S03", "The stop", 25], ["S04", "A hundred kerbs", 45],
  ["S05", "The price, counted", 42.5], ["S06", "Ten thousand", 27.5], ["S07", "The folder, counted", 75], ["S08", "The small thing, counted", 52.5],
  ["S09", "What remains", 85], ["S10", "A hundred endings", 60], ["S11", "Whatever remains", 55], ["S12", "Credits: the page", 47.5],
];
// Round 3: four bars come out of the dark (two from the end of S08, two from the head of S09) and go to S10. Whole bars; 605 s.
const DARK_OUT = 4 * BAR;
const SEQ_LOCKED = { S08: 52.5 - 2 * BAR, S09: 85 - 2 * BAR, S10: 60 + DARK_OUT };
const seqsFor = locked => { let clock = 0; return SEQ_LIST.map(([id, title, was], i) => { const seconds = locked ? SEQ_LOCKED[id] ?? was : was, s = { id, title, seconds, ...span(clock, clock + seconds), bars: Math.round(seconds / BAR) };
  if (locked && (s.t0 !== SEQ_SCRIPT[i].t0 || s.t1 !== SEQ_SCRIPT[i].t1)) Object.assign(s, { script: { t0: SEQ_SCRIPT[i].t0, t1: SEQ_SCRIPT[i].t1, seconds: was }, why: "four bars taken out of the dark after the door and given to the hundred endings (the newcomer's and the programmer's notes; ruling 38)" });
  clock += seconds; return s; }); };
const SEQ_SCRIPT = seqsFor(false);
let sequences = SEQ_SCRIPT;
const seqOf = t => sequences.find(s => t >= s.t0 - 1e-9 && t < s.t1 - 1e-9)?.id ?? (Math.abs(t - TOTAL) < 1e-9 ? "S12" : null);

/* ------------------------------------------------- the recorded voice, and the lock */

const CLOCK = "src/voice/timing3.json";
const TIMING_RAW = fs.readFileSync(path.join(ROOT, CLOCK));
const TIMING = JSON.parse(TIMING_RAW), TIMING_SHA = crypto.createHash("sha256").update(TIMING_RAW).digest("hex");
const WORDS = JSON.parse(fs.readFileSync(path.join(ROOT, "src/edit/voice.words.json"), "utf8"));
if (WORDS.timing_sha256 !== TIMING_SHA) { console.error("events.build.mjs: src/edit/voice.words.json was measured from another timing3.json. Run: out/venv/bin/python src/edit/voice_words.py"); process.exit(1); }
const SENT = Object.fromEntries(TIMING.sentences.map(s => [s.id, s]));
const need = (x, what) => { if (x === undefined || x === null) throw new Error("events.build.mjs: the lock needs " + what); return x; };
/** Placed start and end of a sentence (N0904_3) or, with no suffix, of a line's first and last sentence. */
const s0 = id => need(SENT[id] ?? TIMING.lines.find(l => l.id === id), id).start, s1 = id => need(SENT[id] ?? TIMING.lines.find(l => l.id === id), id).end;
/** The k-th measured pause inside a sentence, [from, to]; the onset of a word in it (the n-th such word, from 0); the end of a word. */
const pause = (id, k = 0) => need(WORDS.sentences[id]?.pauses[k], `a pause in ${id}`);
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

// S02. The first telling. N0202 is one flowing sentence of 3.6 s now, not three: three inserts cannot each have a
// clause. Two survive. The car itself is the picture of clean (it has been on screen six seconds), so the door
// panel is dropped; the cluster arrives before the line and holds through the first two clauses; the shadows
// arrive in the one real pause the voice makes, before "and the seller's friendly".
L("cut-panel", 29.0, near((wordEnd("N0202_1", "clean") + word("N0202_1", "the")) / 2), "N0202 It's clean, | the miles are low, and the seller's friendly.", "jury, editor: It's clean was said over the dial. The wide car, which is the picture of clean, now holds through the word (it ends " + T(wordEnd("N0202_1", "clean")) + ") and the cut falls between clean and the miles (" + T(word("N0202_1", "the")) + "). The door panel (script 29.0 to 31.3) stays out");
L("cut-cluster", 31.3, LOCK["cut-panel"].t, "N0202 ... the miles are low,", "the dial arrives two frames before the miles are low and holds " + T(after(pause("N0202_1")[0] + 0.02) - near((wordEnd("N0202_1", "clean") + word("N0202_1", "the")) / 2)) + " s: one centred dial reads in that");
L("cut-shadows", 33.7, after(pause("N0202_1")[0] + 0.02), "N0202 ... the miles are low, | and the seller's friendly.", "in the only pause the voice makes in the line (" + T(pause("N0202_1")[0]) + " to " + T(pause("N0202_1")[1]) + "): the second shadow comes in as it is named, six frames before and");
L("shadows-meet", 34.7, near(s1("N0202_1") + 0.4), "N0202 ... friendly.", "the arms meet just after friendly: the picture confirms the word, in the silence it leaves");
L("cut-tag", 35.5, 35.0, "N0203 And it's priced fifteen percent under the others,", "the bar line. The hands have met and been held two seconds; the tag turns for a second before its line (36.0)");
L("cut-folder", 43.5, 42.5, "N0204 There's even a folder,", "the bar line. The tag has 2.6 s after so you're in luck; the folder falls and lands in the second before its line (43.5)");
L("cut-card", 52.0, on(s0("N0205_1") - 0.5), "N0205_1 You ask if you can take it to your own mechanic.", "half a second before the line, as the script; Somebody cared for this car ends at " + T(s1("N0204_2")) + " and the pages have " + T(s0("N0205_1") - 0.5 - s1("N0204_2")) + " s to themselves");
L("card-laid", 53.0, LOCK["cut-card"].t + 1.0, "N0205_1 You ask if you can take it to your own mechanic.", "one second into its shot, as the script: half a second into the line and 1.5 s before the word mechanic");
L("card-slide-0", 57.5, LOCK["card-laid"].t + 4.5, "N0205_2 The seller would rather you didn't.", "4.5 s after the card is laid: the shot is one piece of film, reused in S08, and moves whole. The slide begins " + T(LOCK["card-laid"].t + 4.5 - s1("N0205_2")) + " s after didn't: the refusal is said, then seen");
L("card-slide-1", 59.5, LOCK["card-slide-0"].t + 2.0, "N0205_3 But they say it kindly, and it's a small thing.", "the slide is two seconds; the camera drifts off from here");
// Jury, editor (ruling 40): the card's drift ended on an empty sky and bumped into nearly the same sky. The cut to the keys comes while the
// drift is still moving, and everything from the keys to the end card is one bar earlier. The bar is spent on the credit roll.
const S02_EARLIER = 1 * BAR, EDIT = "the edit (jury, editor; ruling 40)";
L("cut-keys", 64.5, 64.5 - S02_EARLIER, EDIT, "ONE BAR EARLIER. The cut to the keys falls while the camera is still drifting off the card (" + T(64.5 - S02_EARLIER - s1("N0205_3")) + " s after a small thing), not after 3.7 s on windscreen and sun; So you take the keys follows 12 frames after the cut");
L("key-1", 67.5, 67.5 - S02_EARLIER, EDIT, "one bar earlier with its shot: the keys touch " + T(67.5 - S02_EARLIER - s1("N0206_1")) + " s after So you take the keys and " + T(s0("N0207_1") - 67.5 + S02_EARLIER) + " s before You drive home");
L("cut-door", 69.0, 69.0 - S02_EARLIER, EDIT + " / N0207_1 You drive home. | N0207_2 You park it outside your door.", "one bar earlier; still in the breath between the two sentences");
L("cut-rain", 73.0, 73.0 - S02_EARLIER, EDIT + " / N0207_3 You drive it to work in the rain.", "one bar earlier: the door has " + T(73.0 - S02_EARLIER - s1("N0207_2")) + " s after your door, and the rain is named 12 frames after the cut");
L("cut-years", 76.5, 76.5 - S02_EARLIER, EDIT + " / N0207_4 And you keep it for years.", "one bar earlier: the years keep their nine seconds");
L("end-card", 85.5, 85.5 - S02_EARLIER, EDIT + " / N0208_1 It feels like a good car.", "one bar earlier: The End sets " + T(85.5 - S02_EARLIER - s1("N0208_1")) + " s after a good car and stands three seconds alone, as the script");
L("credit-rises", 88.5, 90.0 - 4, EDIT + " (ruling 39)", "THE ROLL RUNS FOUR SECONDS AT ONE RATE (script: a second and a half). A line that travels four seconds is a credit roll, so its halt at 90.0 is felt; it stops dead with the capitals of the second line just through the bottom edge");
// S03.
L("counter-first", 92.5, after(s1("N0301_1") + 0.4), "N0301_1 But in that telling there's only one car.", "ruling 33f: the counter is off the end card until there's only one car has been said, and answers it 0.4 s later. Before it the halted card stands " + T(s0("N0301_1") - 90) + " s without a word (script: 4.5), so the ending is believed a little longer");
L("counter-alone", 94.5, on(s0("N0302_1")), "N0302_1 Would you have bought it?", "the counter is alone until the question (" + T(s0("N0302_1") - after(s1("N0301_1") + 0.4)) + " s; script: two seconds)");
L("zero-1", 105.3, after(s1("N0302_2") + 0.02), "N0302_2 Keep your answer.", "the silence begins where the line ends, as the script (0.02 s after)");
L("type-off", 115.0, 107.5, "the edit (ruling 39; jury, programmer and craft)", "the credit and the counter go with The End in the first half second of the rewind: the stop takes the type first, and nothing is printed over the rewind or over Shot K's framing at its end");
// S04. The three kinds of wrong light together, on the clause that names them.
L("group-1", 130.5, on(s0("N0402_1") - 0.5), "N0402_1 Fifty-five of them are sound cars at a fair price,", "the blue group lights half a second before Fifty-five, as the script, and stands alone while it is said");
L("lift-ends", 128.5, 127.5, "the edit (ruling 32)", "the lift is three bars and ends in the crane position, so the lot is whole and still for half a second before the first group takes colour");
L("group-2", 132.5, on(word("N0402_1", "a", 1)), "N0402_1 ... something wrong: | a fault the seller knows about,", "RULING 33a: each kind of wrong lights as it is named. Orange on a fault, after the pause the voice makes at the colon (" + T(pause("N0402_1", 1)[0]) + " to " + T(pause("N0402_1", 1)[1]) + ")");
L("group-3", 134.5, on(word("N0402_1", "hidden")), "N0402_1 ... hidden damage,", "green on hidden damage");
L("group-4", 136.5, on(word("N0402_1", "or")), "N0402_1 ... or something else.", "amber on or something else: the voice runs hidden damage into it, so green and amber light " + T(word("N0402_1", "or") - word("N0402_1", "hidden")) + " s apart");
L("groups-end", 138.5, LOCK["group-4"].t + 2, "N0402", "a group takes two seconds to light, as the script");
L("your-kerb-in", 137.5, Math.max(LOCK["groups-end"].t, near(s0("N0402_2") + 0.21)), "N0402_2 You're at one of these curbs, and you don't know which.", "0.21 s into its sentence, as the script, and not before the last group has lit");
L("your-kerb-out", 141.5, near(s1("N0402_2") - 0.24), "N0402_2", "it goes just before the sentence ends, as the script");
L("names-fade", 142.0, after(s1("N0402_2") + 0.26), "N0402_2", "0.26 s after the line that needed the names, as the script");
L("stones-end", 146.5, on(s0("N0403_2") - FR), "N0403_2 Say eighty-five out of a hundred, to buy or to leave.", "the last stone lands on the frame before Say eighty-five. The first stays at 142.5 with Theme R");
L("counts-go", 150.0, near(s1("N0403_2") + 0.39), "N0403_2", "the counts go 0.39 s after to leave, as the script, and before That's the line of stones: nothing else is on the lot when the stones are pointed at");
L("stones-tag-out", 150.0, after(s1("N0403_3") + 0.39), "N0403_3 That's the line of stones.", "ruling 33d: the tag ENOUGH TO ACT 85 stays at the foot of the stones while they are pointed at, and goes 0.39 s after");
L("rule-shot", 150.5, on(s0("N0404_1")), "N0404_1 There's just one rule.", "the script's item begins with the line. The line starts two seconds after to leave, so that the printed rule has " + T(160 - s1("N0404_3")) + " s after its last word and not five");
L("rule-line-1", 152.8, on(s0("N0404_2")), "N0404_2 Don't ask what it means.", "the printed words set on the frame the spoken words begin");
L("rule-line-2", 155.8, on(s0("N0404_3")), "N0404_3 Ask at how many curbs it would happen.", "the printed words set on the frame the spoken words begin");
// S05.
L("listed", 160.5, on(s0("N0501_1")), "N0501_1 First, the price.", "set with the start of the line");
L("plate-in", 165.0, on(s0("N0502_1") - 0.75), "N0502_1 How often is a sound car priced like that?", "the plate is up 18 frames before the question it answers; the line starts later than the script so that the lot waits three seconds before the strike, not four and a half");
L("plate-out", 172.5, after(s1("N0502_3") + 0.17), "N0502_3 But with something wrong, it's more than half.", "the plate carries the figures being spoken and stays 0.17 s past the line, as the script");
L("blue-pulse", 188.5, on(word("N0503_2", "eleven")), "N0503_2 ... and eleven of them are sound. (the word eleven)", "the pulse is on the frame the word begins");
L("move-in", 196.5, near(s1("N0504_1") + 0.37), "N0504_1 ... but luck is only eleven of these curbs.", "the move begins 0.37 s after eleven of these curbs, as the script, and before the other twenty-six");
// S06.
L("counter-runs", 211.5, on(word("N0602_1", "ten")), "N0602_1 ... ten thousand in all. (the word ten)", "the counter begins to run on the frame ten thousand begins. The line starts 1.25 s after the pull-back, so the lamps have resolved when the number is said, and let them run falls on the lights letting go at 213.5");
L("alone-1-0", 215.8, after(s1("N0602_2")), "N0602_2 ... and find their level.", "the passage alone begins where the voice stops");
L("alone-1-1", 226.0, on(s0("N0603_1")), "N0603_1 You know more than you did, and you're less sure.", "and ends where it begins again: ten seconds");
// S07.
L("cut-river-2", 236.0, after(pause("N0702_2")[0] + 0.02), "N0702_2 Notice that, and ask anyway: | at how many curbs is there a folder like this one?", "in the pause after the colon (" + T(pause("N0702_2")[0]) + " to " + T(pause("N0702_2")[1]) + "): the thought ends on the folder and the question is asked of the river, where the curbs are");
L("figure-blue", 245.0, on(s0("N0703_2")), "N0703_2 Seven sound cars in ten have a folder like this,", "jury, editor: the approach is the clock for the two figures. The blue opening's figure sets on Seven");
L("figures-others", 245.0, on(word("N0703_2", "of")), "N0703_2 ... and of the others, only about one in three.", "the three other figures set on of the others, " + T(word("N0703_2", "about") - word("N0703_2", "of")) + " s before about one in three");
L("figures-out", 254.0, after(s1("N0703_2") + 0.23), "N0703_2 ... only about one in three.", "the figures stay 0.23 s past the line that reads them, as the script");
L("key-2", 289.8, near((s1("N0706_1") + s0("N0707_1")) / 2), "between N0706 ... becomes forty-six. and N0707 Forty-six isn't enough to buy,", "the keys touch in the middle of the pause, clear of both lines");
L("warmth-0", 290.0, near(LOCK["key-2"].t + 0.2), "the key sound", "the warmth answers the keys 0.2 s later, as the script");
L("warmth-1", 294.0, LOCK["warmth-0"].t + 4, "the key sound", "four seconds");
L("declines", 291.0, on(s0("N0707_1")), "N0707_1 Forty-six isn't enough to buy,", "the harmony declines to close as the line begins");
L("readout-out", 296.0, after(s1("N0707_1") + 0.1), "N0707_1 ... and it isn't enough to leave.", "46 is what the sentence is about: it stays until leave has been said, and goes in the breath before the uncomfortable place");
// S08. The same frames as S02's card; here their place is fixed by the end of Then the small thing.
L("card-laid-again", 307.0, after(s1("N0801_1") + 0.04), "N0801_1 Then the small thing.", "the card is heard alone: it is laid on the first frame after the line, and the next line waits " + T(s0("N0802_1") - after(s1("N0801_1") + 0.04)) + " s for it");
L("card-slide-again-0", 311.5, LOCK["card-laid-again"].t + 4.5, "N0802_2 The seller would rather you didn't.", "the same frames as S02: 4.5 s after the card is laid. Here it begins with its sentence (" + T(s0("N0802_2")) + ")");
L("card-slide-again-1", 313.5, LOCK["card-slide-again-0"].t + 2.0, "N0802_2", "two seconds; the second shadow withdraws from here");
// S09. N0904 is said as talk, not as a recital: 9 s with its pairs a bar apart, where the script planned 12.2. Left
// on the script's bars that opened a hole of five seconds in the middle of the argument. The verdict moves one whole
// bar earlier, and the other half of the hole is given to the lit river before the voice returns.
const VERDICT_EARLIER = 1 * BAR;
// ROUND 3: THE DARK. The newcomer was idle from 5:36 to 6:20 and the programmer asked for the time before the opening to be paid for.
// Four whole bars come out between the door and the opening of the exposure: the door's decay keeps one bar, not two and a half; the
// third levelling is three bars, not four and a half, and now carries a figure; the two holds lose their air. The opening itself,
// its fourteen seconds and the seven seconds of lit river before the voice are untouched, and so is every event from there to the
// keys, ten seconds earlier. The ten seconds go to the hundred endings.
const DARK = "the edit (rulings 33c and 38; the newcomer's and the programmer's notes)";
L("level-3-0", 341.5, on(s0("N0804_1")), DARK + " / N0804_1 The seller is still friendly, and the folder is still full.", "the third levelling begins with the line, one bar after the door has closed (script: two and a half): the decay has had " + T(s0("N0804_1") - 332.5) + " s since the blow");
L("level-3-1", 352.5, LOCK["level-3-0"].t + 3 * BAR, DARK + " / N0805_1 But forty-six falls to eleven. (the word eleven)", "three bars. The readout rides the edge down from 46 and arrives at 11 inside the word eleven (" + T(word("N0805_1", "eleven")) + " to " + T(wordEnd("N0805_1", "eleven")) + "): N0805 is placed for it");
L("S09-starts", 357.5, 357.5 - 2 * BAR, DARK, "two bars earlier: the hold after the levelling is " + T(357.5 - 2 * BAR - LOCK["level-3-1"].t) + " s and N0806 is said over it; 11 stays on the edge until this line");
L("camera-stops", 366.0, 360.0, DARK + " / N0902_1 Let your eyes adjust,", "the camera has stopped half a second before Let your eyes adjust, as the script had it stop before that line");
L("exposure-0", 375.0, 375.0 - DARK_OUT, DARK + " / N0902_1 ... because what's left is all there is.", "FOUR BARS EARLIER. The dark from the door to the opening is " + T(375.0 - DARK_OUT - 332.5) + " s (script: 42.5). The picture still answers " + T(375.0 - DARK_OUT - s1("N0902_1")) + " s after all there is");
L("exposure-1", 389.0, 389.0 - DARK_OUT, DARK, "four bars earlier: the opening keeps its fourteen seconds");
L("voice-returns", 393.0, on(s0("N0903_1")), "N0903_1 You still can't say what's wrong.", "the lit river has " + T(s0("N0903_1") - LOCK["exposure-1"].t) + " s before a word (script: four): it is the best frame in the film. The orchestra holds its forte until here");
L("one-half-in", 394.5, on(s0("N0903_2") - 0.5), "N0903_2 A known fault is at forty-six,", "the rule stands half a second before the sentence it measures");
L("one-half-out", 407.5, near(s0("N0904_1") - 1.0), "N0904_1 So ask each one: what would you do?", "one second before the question, as the script; it has stood " + T(s0("N0904_1") - 1.0 - s1("N0903_3")) + " s after name the fault");
L("strands-shot", 408.5, on(s0("N0904_1")), "N0904_1 So ask each one: what would you do?", "the script's item begins with the line");
L("walk-away-1", 413.5, on(s0("N0904_3")), "N0904_3 Walk away. (first)", "the strand begins to turn on the frame the words begin: a bar line");
L("walk-away-2", 416.7, on(s0("N0904_5")), "N0904_5 Walk away. (second)", "the strand begins to turn on the frame the words begin: one bar after the first (script: 3.2 s)");
L("walk-away-3", 419.9, on(s0("N0904_7")), "N0904_7 Walk away. (third)", "the strand begins to turn on the frame the words begin: one bar after the second");
L("white-current", 421.5, 421.5 - VERDICT_EARLIER - DARK_OUT, "the music (D major), after the third Walk away", "FIVE WHOLE BARS EARLIER: four with the dark, one because the three Walk aways are a bar apart. The third strand has turned by " + T(on(s0("N0904_7")) + 20 * FR) + "; the white current follows 1.5 s after the third Walk away begins, as the script (419.9 to 421.5: 1.6 s)");
L("bloom", 422.5, 422.5 - VERDICT_EARLIER - DARK_OUT, "the music, one second into D major", "five whole bars earlier with the white current; still on a bar line, and still a second alone before N0905");
L("white-shot-ends", 430.0, 430.0 - VERDICT_EARLIER - DARK_OUT, "the music", "five whole bars earlier: the white current's shot keeps its 8.5 s");
L("eighty-nine-in", 427.0, on(word("N0905_2", "eightynine") - 0.09), "N0905_2 That's eighty-nine out of a hundred. (the word eighty-nine)", "the figure is set 0.09 s before it is said, as the script: within two or three frames, never on the same one");
L("eighty-nine-out", 434.0, LOCK["eighty-nine-in"].t + 7, "N0905_2, N0906_1", "held seven seconds, as the script; it goes as N0906 begins");
// S10, re-planned (ruling 38). It starts four bars earlier and is four bars longer. The keys are let go on the heel of the line and the
// warm door has three seconds before the voice (jury, editor). The hundred with eleven warm is held ten seconds before the camera
// moves: three in which nothing changes, then the years begin in all eleven, then one stopped tile opens for two seconds. The push
// goes into one tile for the years; the shadow passes that house under N1004; the camera pulls back on Both are true, and the last
// line is said over all hundred with the shadow crossing the foot of the wall.
const S10 = "the edit (ruling 38; jury, editor and programmer)";
L("S10-starts", 442.5, 442.5 - DARK_OUT, DARK, "four bars earlier with everything since the opening: the white water holds " + T(442.5 - DARK_OUT - s1("N0906_2")) + " s after what to do about it");
L("keys-let-go", 449.0, on(s1("N1001_1") + 0.5), S10 + " / N1001_1 So you hold out the keys.", "jury, editor (ruling 40): the keys are let go on the heel of the word, half a second after it, not two seconds later");
L("key-3", 449.5, LOCK["keys-let-go"].t + 0.5, S10, "the keys reach the metal half a second after they are let go, as the script");
L("cut-door-again", 452.5, LOCK["keys-let-go"].t + BAR, S10, "one bar after the keys are let go: they lie " + T(BAR - 0.5) + " s, not three. The first warm picture in five and a half minutes has " + T(s0("N1002_1") - LOCK["keys-let-go"].t - BAR) + " s of its own before the voice; the two players enter on the cut");
L("tiles-divide", 456.5, after(s1("N1002_2")), "N1002_2 This is what leaving costs.", "the tiles divide on the frame the line ends, as before");
L("tiles-stand", 461.0, LOCK["tiles-divide"].t + 4.5, S10, "4.5 s after the first division, as the script");
L("tiles-stop-0", 467.5, 467.5 - DARK_OUT, S10 + " / N1003_2 In eleven of them, the car is good, and stays good.", "the eighty-nine stop " + T(467.5 - DARK_OUT - s1("N1003_2")) + " s after stays good, as before the trim");
L("tiles-stop-1", 470.0, 470.0 - DARK_OUT, S10, "2.5 s, as the script");
L("tiles-held-1", 473.0, 473.0 - DARK_OUT, S10, "three seconds in which nothing changes, as the script; the hold goes on seven more before the camera moves");
L("push-0", 473.0, LOCK["tiles-stop-1"].t + 10, S10, "THE HUNDRED WITH ELEVEN WARM HOLDS TEN SECONDS before any move (script: three). The years go on in all eleven for seven of them, at the size where eleven can be seen");
L("push-ends", 486.5, LOCK["push-0"].t + 3 * BAR, S10, "the push is three bars (script: thirteen and a half seconds, which cropped the eleven to one before anyone had read them)");
L("shadow-enters", 484.0, LOCK["push-ends"].t + 1.5, S10 + " / N1004_1 You were right to walk, and you may have walked away from a good car.", "the shadow enters a second and a half after the push ends and is passing the one house when a good car is said (" + T(wordEnd("N1004_1", "car")) + ")");
L("pull-back-0", 484.0, on(s1("N1004_1")), S10 + " / N1004_2 Both are true.", "the camera begins to pull back as the first sentence ends; Both are true is said " + T(s0("N1004_2") - on(s1("N1004_1"))) + " s into the move, while one house is becoming a hundred");
L("close-ends", 486.5, LOCK["pull-back-0"].t, S10, "the one house is held " + T(on(s1("N1004_1")) - LOCK["push-ends"].t) + " s before the pull-back");
// S11 and S12 (ruling 39; jury, editor).
const END = "the edit (ruling 39; jury, editor)";
L("last-black", 555.5, 557.5, END + " / N1104_1 About one time in nine, it's the car you hoped for.", "the lamp's pool is held " + T(557.5 - s1("N1104_1")) + " s after the last line (script: 0.9). One black, not two");
L("second-credit", r3(559.5 + 400 / 120), 559.5, END, "the roll is two lines 190 px apart and resumes whole");
L("credits-out", 565.5, 568.5, END, "the roll resumes at the rate it halted at, 50 px a second, and needs eight seconds to finish; it rests one second");
L("figure-0", 566.0, 568.5, END, "one bar later: the credits take the page's time");
L("figure-1", 568.5, 571.0, END, "one bar later");
L("figure-2", 571.0, 573.5, END, "one bar later");
L("figure-3", 573.5, 576.0, END, "one bar later: the lines meet here, and are held one bar under It doesn't care what the question is");
L("cases-0", 583.5, 578.5, END + " / N1201 A message from your bank.", "TWO BARS EARLIER: the page (ten seconds of interface) is gone");
L("delta-0", 599.75, 594.75, END, "the delta stands " + T(599.5 - 594.75) + " s (script: 1.25)");
L("last-card-0", 601.0, 599.5, END, "the last picture is held " + T(605 - 599.5) + " s (script: 4)");
// S11. The quotation is said in one flow; the four lines of type land on its phrases.
L("holmes-1", 508.4, on(s0("N1101_2")), "N1101_2 when you have eliminated the impossible,", "each line of type arrives on the frame its phrase begins");
L("holmes-2", 511.8, on(s0("N1101_3")), "N1101_3 whatever remains,", "each line of type arrives on the frame its phrase begins; the horn begins Theme Q here");
L("holmes-3", 514.1, on(s0("N1101_4")), "N1101_4 however improbable,", "each line of type arrives on the frame its phrase begins");
L("holmes-4", 516.4, on(s0("N1101_5")), "N1101_5 must be the truth.", "each line of type arrives on the frame its phrase begins");
L("doyle", 518.5, after(s1("N1101_5") + 1.0), "N1101_5 must be the truth.", "the attribution sets one second after the sentence has been said (script: 0.7 s after its planned end)");
L("gate-shadow", 519.5, on(s0("N1102_1")), "N1102_1 But none of the four was ever ruled out.", "the script's item begins with the line");
L("wave-1", 521.5, on(word("N1102_1", "ruled")), "N1102_1 ... ruled out. (the word ruled)", "the wave begins on the frame the words begin");
L("wave-2", 525.0, on(word("N1102_2", "none")), "N1102_2 Each lost lights, and none lost them all. (the word none)", "the wave begins on the frame the words begin");
L("wave-3", 528.0, on(word("N1102_3", "isnt")), "N1102_3 So what remains isn't the truth. (the word isn't)", "the wave begins on the frame the words begin");

function build() {
sequences = seqsFor(LOCKED);
const ED = (ruling, why) => ({ src: "edit", ruling, why });                 // an event that exists only in the edit, and the ruling that asked for it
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
  ["approach-quarter-lamp", "the lamp at a quarter (lamp " + QUARTER_LAMP + ", green group)", v("move-in"), 202.5, "the camera leaves the crane position and comes down toward the green group at one rate, arriving close on the quarter lamp on the sequence line", [[s1("N0504_2"), "the voice stops; the lamp is already the centre of the frame"]]],
  ["approach-weir", "the paper weir (gate 2), a thing with height, a lit face and a shadow", v("cut-river-2"), 254.5, "first seen far downstream on the cut from the folder, small and in haze; the camera closes on it at one rate, with no ease, until the leading lights meet its face", [[v("figure-blue"), "the blue opening's figure sets, on Seven"], [v("figures-others"), "the three other figures set, on of the others"], [s1("N0703_2"), "the voice stops"], [v("figures-out"), "the figures go"]]],
  ["approach-door", "the workshop door (gate 3), a wall of dark steel with one slit", 317.0, 332.5, "first seen far downstream on the cut from the card; the camera closes on it at one rate through the line, the last of the music, and the two bars of digital zero, in which it is the only thing that moves", [[s1("N0803_2"), "the voice stops"], [327.5, "the music stops on its dominant: digital zero begins"], [330.0, "the second bar of silence begins"], [331.5, "the last second: the door is taller than the frame"]]],
].map(([id, target, t0, t1, how, marks]) => ({ id, target, first_seen: at(t0), reached: at(t1), seconds: r3(t1 - t0), rate: "constant in the world from first sight to contact; no ease, no hold", how, marks: marks.map(mark(t0, t1)), note: "size_times_first_sight is how many times larger the thing stands in the frame than when first seen, for a camera closing at one rate (it is one over the distance left; capped at half a second to go)" }));
const cam = (position, move, extra = {}) => ({ position, move, ...extra });
const CAMERA = !LOCKED ? {} : {
  "S04.2": cam("from Shot K's lens (35 mm, 0.75 m) to the crane position", "one move, up and back, eased in over the first second and out over the last; settled at " + T(v("lift-ends")) + ", half a second before the blue group takes colour. It does not go on to a top view"),
  "S04.3": cam(CRANE, "none: a living hold (haze drifts through the cones, the pools shimmer on the wet ground)", { truth: NEAR_ROW.replace("across the water", "of lamps nearest the camera, or the one"), cues: [`blue ${T(v("group-1"))}`, `orange ${T(v("group-2"))} on a fault`, `green ${T(v("group-3"))} on hidden`, `amber ${T(v("group-4"))} on or something else`, `your curb framed ${T(v("your-kerb-in"))} to ${T(v("your-kerb-out"))}`] }),
  "S04.4": cam(CRANE, "none", { cues: [`the stones are laid from the far row toward the camera, 142.5 to ${T(v("stones-end"))}`, `the counts go at ${T(v("counts-go"))}`, `That's the line of stones, ${T(s0("N0403_3"))} to ${T(s1("N0403_3"))}: the stones alone, sharp, lit from the lamps, with shadows`] }),
  "S04.5": cam(CRANE, "none; the lot falls back under the rule's soft ground-colour falloff"),
  "S05.2": cam(CRANE, "none: the frame the cut to the tag left", { cues: [`the plate ${T(v("plate-in"))} to ${T(v("plate-out"))}; .20 lit on One in five, the others on more than half`] }),
  "S05.3": cam(CRANE, "locked off: nothing moves but the lamps going out"),
  "S05.4": cam(CRANE, "locked off: five seconds in which nothing moves"),
  "S05.5": cam(CRANE, "none: a living hold", { cues: [`the eleven pulse at ${T(v("blue-pulse"))}`, `30 sets at ${T(on(word("N0503_3", "thirty")))}`] }),
  "S05.6": cam("leaving the crane position for the green group", "a descent and approach at one rate", { approach: "approach-quarter-lamp" }),
  "S06.1": cam("close on the quarter lamp, at about the height of its head, three-quarter: a lamp on its post with a quarter of its pool lit; shallow focus, the lit and dark lamps behind it soft", "none"),
  "S06.2": cam("from the quarter lamp to the head of the valley: higher and further back than the crane position, looking downstream over the lot", "one uncut step back, up and away along the lens axis, at one rate after a 12-frame ease; never to straight down", { cues: [`the counter runs at ${T(v("counter-runs"))} on ten thousand`] }),
  "S06.3": cam(TRAVEL, "begins to travel as the lights let go at 213.5, and reaches their speed by 216.0; the lot and its embers fall behind"),
  "S06.4": cam(TRAVEL, "travelling at one rate", { truth: NEAR_ROW }),
  "S06.5": cam(TRAVEL, "travelling at one rate"),
  "S07.2": cam(TRAVEL, "travelling at one rate: the approach is the clock", { approach: "approach-weir" }),
  "S07.3": cam(TRAVEL, "travels on at the same rate and passes through the weir: the camera crosses the paper's line at 257.25, the middle of the contact"),
  "S07.4": cam(TRAVEL, `travelling; from ${T(on(word("N0705_1", "count")))} (the word count) it rises at one rate toward the steep end of its range, arriving at 275.0, so that the widths can be read on the near row`, { truth: NEAR_ROW }),
  "S07.5": cam(TRAVEL + ". At the steep end of its range, 60 degrees", "travelling at one rate; the readout rides the blue edge on the near row", { truth: NEAR_ROW }),
  "S07.6": cam(TRAVEL, "travelling; it settles back toward 45 degrees by " + T(v("readout-out"))),
  "S08.2": cam(TRAVEL, "travelling at one rate: the approach is the clock", { approach: "approach-door" }),
  "S08.3": cam(TRAVEL, "travelling at the same rate through the silence: the door grows and nothing else changes", { approach: "approach-door" }),
  "S08.4": cam(TRAVEL, "the lights stop against the steel; the camera goes on at the same rate and passes through the slit with the thread, 332.5 to 335.5"),
  "S08.5": cam(TRAVEL, "beyond the door, travelling at one rate with the thread"),
  "S08.6": cam(TRAVEL + ". At the steep end of its range", "travelling at one rate; the readout rides the blue edge down on the near row", { truth: NEAR_ROW }),
  "S08.7": cam(TRAVEL, "travelling, and beginning to slow"),
  "S09.1": cam(TRAVEL, "slows to a stop by " + T(v("camera-stops")) + ": the first stop since the lot"),
  "S09.2": cam("from the stopped travelling view down to 35 degrees, looking downstream, with a horizon", "THE ONE RESERVED MOVE, with the exposure"),
};
const SHOT_PLAN = !LOCKED ? null : { ruling: 32, rule: "The camera never looks straight down. The lot is a place seen from one crane position; the river is travelled, downstream, with the lights. What happens when is unchanged: only where the camera stands.",
  positions: { crane: CRANE, travelling: TRAVEL }, truth: NEAR_ROW, approaches: APPROACH,
  top_view: { planned: 0, allowed: "none is planned or needed. If the lot unit wants one designed top view, the only place the edit can take it is inside the step back of S06.2, from the counter's run to the lights letting go (" + T(v("counter-runs")) + " to 213.5, " + T(213.5 - v("counter-runs")) + " s), as an insert entered and left by cut; under three seconds, once" } };
/* ------------------------------------------------------------------- shots */
// The script's numbered VISUAL items. `in` says how the picture arrives: "cut" (the script says so), "cut?" (a cut is
// implied, not stated), "continuous" (no cut). A beat's picture holds until the next beat begins.

const K = "Shot K";
const S = (id, t0, t1, how, kind, what, extra = {}) => ({ id, seq: id.slice(0, 3), ...span(t0, t1), in: how, kind, what, ...extra });
const shots = [
  S("S01.1", 0, 2.5, "start", "black", `Black, ${BLACK}`),
  S("S01.2", 2.5, 7.5, "cut", "shotK", "Shot K, first use", { shotK: 1 }),
  S("S01.3", 7.5, 22.5, "continuous", "kerb-live", LOCKED ? `Live continuation matched to Shot K's last frame; from 15.0 the camera drifts in; from ${T(on(s0("N0201_1")) - 1.75)} the dusk exposure opens toward paper white and the drawn kerb is found beneath it (ruling 36)` : "Live continuation matched to Shot K's last frame; from 15.0 the camera drifts in and the dusk gives way to low sun; warm by 22.5"),
  S("S02.1", 22.5, v("cut-panel"), "continuous", "first-telling", LOCKED ? `The hand-over completes: the car turns to the drawing on You've (${T(on(s0("N0201_1")))}) and the kerb is all drawn by ${T(on(s0("N0201_1")) + 0.25)}; the drawn car, camera round the front quarter; your shadow. It is the picture of: It's clean` : "The car in low sun, camera round the front quarter; your shadow"),
  ...(LOCKED ? [] : [S("S02.2a", 29.0, v("cut-cluster"), "cut", "first-telling", "A door panel with the sky in it")]),   // dropped in the edit: see the lock table
  S("S02.2b", v("cut-cluster"), v("cut-shadows"), "cut", "first-telling", "The instrument cluster" + (LOCKED ? ": a dial at rest, no figure legible" : ", soft")),
  S("S02.2c", v("cut-shadows"), v("cut-tag"), "cut", "first-telling", `The pavement: the second shadow comes in and stops beside yours${LOCKED ? "; the arms meet at " + T(v("shadows-meet")) : ""}`),
  S("S02.3", v("cut-tag"), v("cut-folder"), "cut?", "object-tag", "The price tag, macro, turning on its string", { object: "tag" }),
  S("S02.4", v("cut-folder"), v("cut-card"), "cut?", "object-folder", "The folder set on the bonnet; pages turn", { object: "folder" }),
  S("S02.5", v("cut-card"), v("cut-keys"), "cut?", "object-card", `The card laid on the folder at ${T(v("card-laid"))}; slides back ${T(v("card-slide-0"))} to ${T(v("card-slide-1"))}; camera drifts off from ${T(v("card-slide-1"))}` + (LOCKED ? "; the cut comes while the drift is still moving" : ""), { object: "card" }),
  S("S02.6", v("cut-keys"), v("cut-door"), "cut?", "keys", "The keys, first time, on the string of a blank tag" + (LOCKED ? ": already entering on the cut" : "")),
  S("S02.7a", v("cut-door"), v("cut-rain"), "cut", "door", "The door: the car outside a front door at dusk, one window lit"),
  S("S02.7b", v("cut-rain"), v("cut-years"), "cut", "rain", "The rain: windscreen from inside"),
  S("S02.7c", v("cut-years"), v("end-card"), "cut", "years", "The years: the door framing through four seasons, slow dissolves"),
  S("S02.8", v("end-card"), 90.0, "cut?", "end-card", LOCKED ? `The end card on the warm ground; from ${T(v("credit-rises"))} the credits roll up from the bottom edge at one rate for four seconds` : "The end card on the warm ground; the credit line rises from 88.5"),
  S("S03.1", 90.0, v("counter-first"), "continuous", "end-card", LOCKED ? "THE ROLL HALTS at y 900 with the second line's capitals just through the bottom edge. Nothing moves and nothing sounds; room tone; then one line of voice" : "The credit line halts at y 900. Nothing moves and nothing sounds"),
  S("S03.2", v("counter-first"), v("counter-alone"), "continuous", "end-card", LOCKED ? "The counter appears: it answers there's only one car" : "The counter appears, alone for two seconds"),
  S("S03.3", v("counter-alone"), 107.0, "continuous", "end-card", "The end card holds, static and warm"),
  S("S03.4", 107.0, 115.0, "cut?", "rewind", "S02 read backwards, 67.5 s in 8 s, frames averaged; grade drains to neutral", { reverse_of: "S02", source_t0: 22.5, source_t1: 90.0, source_frames_per_frame: round(67.5 / 8, 4) }),
  S("S04.1", 115.0, 120.0, "cut", "shotK", "Shot K, second use", { shotK: 2 }),
  S("S04.2", 120.0, v("lift-ends"), "continuous", "lot", LOCKED ? "The lift: one move up and back from Shot K's last frame to the crane position over the lot of a hundred. Exposure locks" : "Lift and pull back to straight down: the lot of a hundred. Exposure locks"),
  S("S04.3", v("group-1"), 142.5, "continuous", "lot", `The lamps take colour${LOCKED ? ": blue, then each kind of wrong as it is named" : " group by group"}, ${T(v("group-1"))} to ${T(v("groups-end"))}; counts and names; your kerb framed ${T(v("your-kerb-in"))} to ${T(v("your-kerb-out"))}`),
  S("S04.4", 142.5, v("rule-shot"), "continuous", "lot", `The stones are laid, 142.5 to ${T(v("stones-end"))}; the tag to ${T(v("stones-tag-out"))}` + (LOCKED ? "; the line of stones is pointed at, alone on the lot, from " + T(s0("N0403_3")) : "")),
  S("S04.5", v("rule-shot"), 160.0, "continuous", "lot", "The rule sets in type as it is spoken"),
  S("S05.1", 160.0, 163.5, "cut", "object-tag", "The price tag from S02, regraded neutral", { object: "tag", reuse_of: "S02.3", grade: "neutral" }),
  S("S05.2", 163.5, 175.5, "cut", "lot", `The lot from above, unchanged; the plate ${T(v("plate-in"))} to ${T(v("plate-out"))}; ${LOCKED ? T(175.5 - v("plate-out")) + " seconds" : "three seconds"} of waiting`),
  S("S05.3", 175.5, 176.3, "continuous", "lot", "The strike: the lamps go out in 20 frames"),
  S("S05.4", 176.3, 181.5, "continuous", "lot", "Five seconds in which nothing moves and nothing is said"),
  S("S05.5", 181.5, v("move-in"), "continuous", "lot", `Still the lot; the eleven blue lamps pulse once at ${T(v("blue-pulse"))}` + (LOCKED ? `; the figure 30 sets at ${T(on(word("N0503_3", "thirty")))}` : "")),
  S("S05.6", v("move-in"), 202.5, "continuous", "lot", "Slow move in on the lamp at quarter brightness"),
  S("S06.1", 202.5, 206.5, "continuous", "lot", "Close on the quarter lamp"),
  S("S06.2", 206.5, 213.5, "continuous", "lot", LOCKED ? "Step back, up and away along the lens axis: each lamp resolves into a hundred lights" : "Pull back straight up: each lamp resolves into a hundred lights"),
  S("S06.3", 213.5, 220.5, "continuous", "river", "The lit lights let go and run downstream; the embers leave by the top"),
  S("S06.4", 220.5, 227.5, "continuous", "river", "The water levels"),
  S("S06.5", 227.5, 230.0, "continuous", "river", "Hold on the levelled river"),
  S("S07.1", 230.0, v("cut-river-2"), "cut", "object-folder", "The folder from S02, regraded neutral", { object: "folder", reuse_of: "S02.4", grade: "neutral" }),
  S("S07.2", v("cut-river-2"), 254.5, "cut", "river", `The river, travelling; the paper weir ahead; figures at the openings ${T(v("figure-blue"))} to ${T(v("figures-out"))}`),
  S("S07.3", 254.5, 260.0, "continuous", "river", "The water meets the gate"),
  S("S07.4", 260.0, 275.0, "continuous", "river", "Below the gate, before it levels"),
  S("S07.5", 275.0, 286.0, "continuous", "river", "The water levels, no cut, no voice; the readout rides the blue edge"),
  S("S07.6", 286.0, 300.0, "continuous", "river", `Wide and blue on the left, dim; the keys heard at ${T(v("key-2"))}; a trace of warmth from ${T(v("warmth-0"))}`),
  S("S07.7", 300.0, 305.0, "cut", "shotK", "Shot K, third use", { shotK: 3 }),
  S("S08.1", 305.0, 317.0, "cut", "object-card", "The card from S02, regraded neutral; the film stays; the second shadow withdraws", { object: "card", reuse_of: "S02.5", grade: "neutral" }),
  S("S08.2", 317.0, 327.5, "cut", "river", "The river, travelling; the workshop door ahead"),
  S("S08.3", 327.5, 332.5, "continuous", "river", "Two bars: the water approaches the door. Nothing sounds"),
  S("S08.4", 332.5, 335.5, "continuous", "river", "The water meets the door"),
  S("S08.5", 335.5, v("level-3-0"), "continuous", "river", "The dark; the thread through the slit"),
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
  S("S10.3", v("tiles-stop-0"), LOCKED ? v("push-0") : 473.0, "continuous", "door-tiles", LOCKED ? `Eighty-nine tiles stop, ${T(v("tiles-stop-0"))} to ${T(v("tiles-stop-1"))}. THE HUNDRED WITH ELEVEN WARM, HELD TEN SECONDS, no camera move: three in which nothing changes; from ${T(v("tiles-held-1"))} the years go on in all eleven; one stopped tile opens ${T(v("tiles-held-1") + 2.5)} to ${T(v("tiles-held-1") + 4.5)}` : "Eighty-nine tiles stop, 467.5 to 470.0; then three seconds in which nothing changes"),
  S("S10.4", v("push-0"), v("close-ends"), "continuous", "door-tiles", LOCKED ? `The camera pushes toward one warm tile, ${T(v("push-0"))} to ${T(v("push-ends"))}; the years in one house, and something changes that does not change back; the shadow enters at ${T(v("shadow-enters"))} and passes the house` : "The years go on in the eleven warm tiles; the camera pushes toward one"),
  S("S10.5", v("pull-back-0"), 502.5, "continuous", "door-tiles", LOCKED ? `The camera pulls back, ${T(v("pull-back-0"))} to 492.5, until all hundred stand, eleven warm; the long shadow walks on, right to left, across the foot of the whole wall; its last step leaves at 502.2` : "One long shadow walks from right to left across the foot of the frame", LOCKED ? {} : { overlaps: "S10.4" }),
  S("S11.1", 502.5, 505.0, "cut", "black", `Black, ${BLACK}. Room tone`),
  S("S11.2", 505.0, v("gate-shadow"), "continuous", "type", "The sentence sets, four lines, each with its spoken phrase"),
  S("S11.3", v("gate-shadow"), 532.0, "continuous", "type", "A gate's shadow passes down the type; three waves go to embers"),
  S("S11.4", 532.0, 538.5, "continuous", "type", "The two words move to centre and grow; the title stands"),
  S("S11.5", 538.5, 543.5, "cut", "shotK", "Shot K, fourth and last use", { shotK: 4 }),
  S("S11.6", 543.5, v("last-black"), "continuous", "kerb-live", "Live continuation: dusk to night over seven seconds; one lamp's pool on black from 550.5" + (LOCKED ? `, held ${T(v("last-black") - s1("N1104_1"))} s after the last line` : "")),
  ...(LOCKED ? [] : [S("S11.7", 555.5, 557.5, "cut", "black", `Black, ${BLACK}`)]),                                         // the two blacks are one (jury, editor)
  S("S12.1", 557.5, 559.5, LOCKED ? "cut" : "continuous", "black", "Black, with the street bed"),
  S("S12.2", 559.5, v("figure-0"), "cut?", "credits", LOCKED ? `Ground ${GROUND}; the halted roll resumes at the rate it stopped at: both credit lines rise and come to rest at ${T(559.5 + 400 / roll)}` : `Ground ${GROUND}; the halted credit finishes its rise`),
  S("S12.3", v("figure-0"), LOCKED ? v("cases-0") : 573.5, "cut?", "figure", "The silent figure: two paths of the blue edge" + (LOCKED ? `; the lines meet at ${T(v("figure-3"))} and are held one bar` : ""), { via: ["figure-0", "cases-0"] }),
  ...(LOCKED ? [] : [S("S12.4", 573.5, 583.5, "cut?", "page", "The real page, captured, lit as an object; scrolls once")]),   // no interface footage (ruling 39)
  S("S12.5", v("cases-0"), v("delta-0"), "cut", "cases", "The thirteen cases, one every half bar" + (LOCKED ? ", as river shapes" : "")),
  S("S12.6", v("delta-0"), v("last-card-0"), "continuous", "cases", LOCKED ? "The thirteen rivers stand side by side as one delta, and are given time to be looked at" : "The thirteen rivers stand as one delta and fall to the ground colour from the left"),
  S("S12.7", v("last-card-0"), 605.0, "cut?", "last-card", LOCKED ? "The last picture, held: the attributions and, small under them, the address; fade over the last twelve frames" : "The address, the rule in four hues, the attributions; fade over the last twelve frames"),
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

X("T01", "E01", "MECHANIC", "measurement", null, "#101317 on white", v("card-laid"), v("cut-keys"), "printed on the card, a prop inside the picture", { prop: true, also: "the same frames return in the rewind (S03) and at 305.0 to 317.0 (S08)", note: "not a type event; size is the prop's" });
X("T02", "E02", "The End", "judgement", 150, INK, v("end-card"), 107.5, "centred on the warm ground", { note: "stands alone for three seconds; gone in the first half second of the rewind" });
X("T03", "E03", "CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON", "measurement", 24, PALE, v("credit-rises"), v("type-off"), `rises from the bottom edge at ${roll} px a second (of 1080)${LOCKED ? ", one rate, no ease, for four seconds" : ""}; halts at 90.0`, { capitals: true, halts: { ...at(90.0), ...Y(900) }, rise_px_per_s_1080: roll,
  ...(LOCKED ? { enters: { ...at(v("credit-rises")), ...Y(900 + roll * (90 - v("credit-rises"))) }, roll: { lines: 2, spacing_px_1080: 190, seconds: 90 - v("credit-rises"), ease: "none" }, note: "goes with The End in the first half second of the rewind (ruling 39: nothing is printed over the rewind's end)" } : { dims: { ...span(107.0, 115.0), colour: DIM }, note: "cuts out with the picture at 115.0" }) });
if (LOCKED) X("T03b", "E03", "DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE", "measurement", 24, PALE, r3(90 - 3 / FPS), v("type-off"), "the second line of the roll, 190 px (of 1080) under the first: cut off by the bottom edge when the roll halts", { capitals: true, clipped_by: "the bottom edge of the active picture", at_halt: Y(1090), ...ED(39, "jury, editor: at 90.0 the roll stops dead with the top of the second line just broken through the bottom edge. Cut-off type cannot be mistaken for a layout. Its first frame in view is planned as three frames before the halt; the title designer sets it from the type's cap height") });
const RULED33 = LOCKED ? { ruling: 33 } : {};
const counterString = i => LOCKED ? COUNTERS[i] : COUNTERS[i].replace(/^[A-Z]+ LIT/, "WORLDS LIT");   // ruling 33f: the counter says what the voice says (curbs, then lights); the script printed WORLDS
X("T04", "E04", counterString(0), "measurement", 24, GREY, v("counter-first"), v("type-off"), "lower right", { counter: true, lit: 1, of: 1, ...RULED33, ...(LOCKED ? { note: "off the end card until there's only one car has been said (ruling 33f)" } : {}) });
X("T05", "E05", counterString(1), "measurement", 24, GREY, v("lift-ends"), 175.5, "lower right", { counter: true, lit: 100, of: 100, ...RULED33, hidden: [span(160.0, 163.5)], ...D("the script gives the counter in shot S04.2 without an instant; set at the end of the lift, when the lot is whole. Hidden over the full-frame tag: the counter belongs to the lot and the river") });
const groupAt = [v("group-1"), v("group-2"), v("group-3"), v("group-4")];
HYP.forEach((h, i) => {
  X(`T06${"abcd"[i]}`, "E06", String(HUNDRED[0].whole[i]), "measurement", 64, hue[i], groupAt[i], v("counts-go"), `above the ${h.hue} group`, { kind: i, ...D("eight seconds for four groups, from the left: one every two seconds") });
  X(`T06${"efgh"[i]}`, "E06", LOCKED ? CAPTION[i] : h.name, "statement", 32, INK, groupAt[i], v("names-fade"), `below the ${h.hue} group`, { kind: i, ...D("with its count"), ...(LOCKED && i ? { ruling: 33, note: "the caption this kind carries again in S09, set as its group lights on the narrator's naming of it" } : {}) });
});
X("T07", "E07", `ENOUGH TO ACT ${BAR_PCT}`, "measurement", 22, TAG, v("stones-end"), v("stones-tag-out"), `at the foot of the stones, x ${STONES.x}`);
X("T08a", "E08", LOCKED ? "Don't ask what it means." : "Do not ask what it means.", "judgement", 72, INK, v("rule-line-1"), 160.0, "centred, first of two lines, on a soft ground-colour falloff", { spoken_in: "N0404", note: "the printed words are the spoken words" + (LOCKED ? ": since the conversational rewrite the voice says Don't, and so does the card (script/narration.changes.md)" : "") });
X("T08b", "E08", LOCKED ? "Ask at how many curbs it would happen." : "Ask at how many kerbs it would happen.", "judgement", 72, INK, v("rule-line-2"), 160.0, "centred, second of two lines", { spoken_in: "N0404", ...(LOCKED ? { ruling: 34 } : {}), note: LOCKED ? "printed as spoken: curbs (ruling 34)" : "set as kerbs; the voice file spells it curbs" });
X("T09", "E09", "LISTED 15% UNDER", "measurement", 26, INK, v("listed"), 163.5, "lower third, over the tag", D("the script says now, and not before, within 160.0 to 163.5; set with the start of N0501"));
X("T10a", "E10", GATES[0].figures.join("  "), "measurement", 24, "each figure in its group's hue", v("plate-in"), v("plate-out"), "the plate, above the four groups", { figures: GATES[0].figures, colours: hue });
X("T10b", "E10", "HOW OFTEN THE PRICE IS THIS LOW", "measurement", 16, TAG, v("plate-in"), v("plate-out"), "under the plate");
X("T11", "E11", counterString(2), "measurement", 24, GREY, 176.3, v("counter-runs"), "lower right", { counter: true, lit: HUNDRED[1].left, of: 100, ...RULED33, note: "during the strike, 175.5 to 176.3, the counter shows the number of lamps lit on that frame" });
if (LOCKED) X("T41", "E39", `${STAGE_PCT[1][0]}`, "measurement", 64, hue[0], r3(on(word("N0503_3", "thirty"))), v("move-in"), "at the right-hand edge of the blue group, in the place and size the readout takes on the river's blue edge", { figure: true, share_of: [HUNDRED[1].whole[0], HUNDRED[1].left], exact_pct: STAGE_PCT[1][0], ...ED(33, "ruling 33b: eleven of thirty-seven is about thirty in a hundred; the figure sets on the word thirty of That's about thirty out of a hundred, a hundred seconds before Thirty out of a hundred becomes forty-six. It stays until the move in on the quarter lamp begins") });
X("T12", "E12", counterString(3), "measurement", 24, GREY, v("counter-runs"), 254.5, "lower right", { counter: true, lit: LIT[1], of: 10000, ...RULED33, runs_in: { ...span(v("counter-runs"), r3(v("counter-runs") + 18 / FPS)), from: COUNTERS[2] }, hidden: [span(230.0, 236.0)], note: "runs from 37 OF 100 in 18 frames, on Ten thousand" });
GATES[1].figures.forEach((fig, i) => X(`T13${"abcd"[i]}`, "E13", fig, "measurement", 22, hue[i], i ? v("figures-others") : v("figure-blue"), v("figures-out"), `on the paper beside the ${HYP[i].hue} opening`, { kind: i }));
X("T14", "E14", counterString(4), "measurement", 24, GREY, 260.0, 332.5, "lower right", { counter: true, lit: LIT[2], of: 10000, ...RULED33, hidden: [span(300.0, 317.0)], note: "during the gate, 254.5 to 260.0, the counter shows the lights lit on that frame; hidden over Shot K and the card" });
X("T15", "E15", `${STAGE_PCT[1][0]}`, "measurement", 64, hue[0], 275.0, v("readout-out"), "rides the blue edge; exposed with the frame", { readout: true, from: STAGE_PCT[1][0], to: STAGE_PCT[2][0], counts: span(275.0, 286.0), final_string: `${STAGE_PCT[2][0]}`, note: `the whole percent of the blue strand's share of the valley on that frame; stops on the frame of the harp chord at 286.0; holds to ${T(v("readout-out"))}` });
if (LOCKED) X("T42", "E40", `${STAGE_PCT[2][0]}`, "measurement", 64, hue[0], v("level-3-0"), v("S09-starts"), "rides the blue edge; exposed with the frame: the place and size of the readout 30 to 46", { readout: true, from: STAGE_PCT[2][0], to: STAGE_PCT[3][0], counts: span(v("level-3-0"), v("level-3-1")), final_string: `${STAGE_PCT[3][0]}`, legibility: "the charter's floor for readouts in the dark (about 4.5 to 1) applies: this is the darkest frame a figure is set on",
  note: `the whole percent of the blue strand's share of the valley on that frame, falling; arrives at ${STAGE_PCT[3][0]} at ${T(v("level-3-1"))}, inside the word eleven; holds to ${T(v("S09-starts"))}`, ...ED(33, "ruling 33c: forty-six falls to eleven as a counting figure, same place and size as thirty to forty-six. The audience was taught to read the edge with a number and now keeps it at the largest move in the film") });
X("T16", "E16", counterString(5), "measurement", 24, GREY, 335.5, v("exposure-0"), "lower right; exposed with the frame", { counter: true, lit: LIT[3], of: 10000, ...RULED33, note: "during the door, 332.5 to 335.5, the counter shows the lights lit on that frame" });
X("T17", "E17", "ONE HALF", "measurement", 22, INK, v("one-half-in"), v("one-half-out"), `tag on a thin ink rule across the water at the middle of the valley, x ${FRAME.W / 2}`);
if (LOCKED) [[1, "N0904_2"], [2, "N0904_4"], [3, "N0904_6"]].forEach(([k, id]) => X(`T43${"abc"[k - 1]}`, "E41", CAPTION[k], "statement", 32, INK, r3(on(s0(id))), v("white-current"), `on the ${HYP[k].hue} strand, low in the frame`, { kind: k, spoken_in: "N0904", same_string_as: `T06${"efgh"[k]}`, ...ED(33, "ruling 33a: the captions of S04 return on the strands as the narrator names each kind; each stays while its strand gives up its hue and goes when the three are one white current") }));
X("T18", "E18", `${Math.round((1 - STAGE[3][0]) * 100)}`, "measurement", LOCKED ? 64 : 40, INK, v("eighty-nine-in"), v("eighty-nine-out"), `at the stones, x ${STONES.x}, where the white water crosses them`);
const HOLMES = [["When you have eliminated the impossible", v("holmes-1")], ["whatever remains,", v("holmes-2")], ["however improbable,", v("holmes-3")], ["must be the truth.", v("holmes-4")]];
HOLMES.forEach(([s, t], i) => X(`T19${"abcd"[i]}`, "E19", s, "judgement", 64, INK, t, 532.0, `line ${i + 1} of four, broken by sense`, { spoken_in: "N1101" }));
X("T20", "E20", "ARTHUR CONAN DOYLE \u00b7 THE SIGN OF THE FOUR \u00b7 1890", "measurement", 22, GREY, v("doyle"), 532.0, "below the sentence", { capitals: true, note: `goes to ember with the last wave, ${T(v("wave-3"))}` });
X("T21", "E21", "What Remains", "judgement", 160, INK, 532.0, 538.5, "centre: the two lit words move to centre and grow; the title stands once", { note: "formed from the lit words whatever remains; out by 538.5. The script does not say how whatever becomes What: a question for the titles department" });
const creditStops = 559.5 + (900 - 500) / roll;
X("T22", "E22", "CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON", "measurement", 24, `${DIM} brightening to ${PALE}`, 559.5, v("credits-out"), "re-enters at y 900 where it halted and finishes its rise to y 500", { capitals: true, from: Y(900), to: Y(500), rise_px_per_s_1080: roll, stops: { t: r3(creditStops), f: fr(creditStops), src: "derived", why: `400 px at ${roll} px a second` + (LOCKED ? ": the rate at which it halted" : "") } });
X("T23", "E22", "DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE", "measurement", 24, GREY, v("second-credit"), v("credits-out"), "under the first credit", { capitals: true, ...(LOCKED ? { from: Y(1090), to: Y(690), rise_px_per_s_1080: roll, note: "the second line of the roll, 190 px under the first, as it stood cut off at the halt; the layout at rest is the title designer's" } : { at: Y(560) }), ...D("the script gives no instant; set when the first credit comes to rest") });
X("T24", "E23", "ASSUMED: FOR EACH KIND OF CAR, HOW OFTEN A CLUE APPEARS DOES NOT DEPEND ON THE OTHER CLUES", "measurement", 18, GREY, v("figure-0"), v("figure-3"), "lower left, under the figure");
if (!LOCKED) X("T25", "E24", "THE PAGE", "measurement", 22, INK, 573.5, 583.5, "lower left", { note: "the script gives no colour for this tag; ink assumed" });
const CASES = ["Bank text scam", "DNA match", "Screening test", "K2-18b life", "Amelia Earhart", "Rookie quarterback", "Silent recruiter", "Layoffs", "Quiet friend", "Government shutdown", "Walnut headline", "AI essay", "El Nino"];
CASES.forEach((name, i) => { const t0 = v("cases-0") + i * BAR / 2, n = String(i + 1).padStart(2, "0");
  X(`T${26 + i}a`, `E${25 + i}`, name, "statement", 46, INK, t0, t0 + BAR / 2, "lower left", { case: i + 1, via: "cases-0" });
  X(`T${26 + i}b`, `E${25 + i}`, n, "measurement", null, INK, t0, t0 + BAR / 2, "lower left, with the name", { case: i + 1, via: "cases-0", note: "the script gives no size for the index" }); });
X("T39", "E38", "github.com/apollostream/what-remains", "measurement", LOCKED ? 16 : 34, INK, v("last-card-0"), 605.0, LOCKED ? "the last picture: small, under the attributions (ruling 39)" : "the last card", { fade: { ...span(605.0 - 12 / FPS, 605.0), to: BLACK } });
X("T40", "E38", null, "measurement", 16, GREY, v("last-card-0"), 605.0, LOCKED ? "the last picture: above the address" : "below the address", { string_from: "samples/MANIFEST.tsv at build time: the attributions the sample licences require" });

/* ----------------------------------------------------------------- picture */

const picture = [];
const P = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; picture.push(e); return e; };
const strikeEnd = 175.5 + 20 / FPS;

P("shotK-1", 2.5, 7.5, "Shot K, first use, the same 120 frames", { shotK: 1 });
P("drift-in", 15.0, 22.5, LOCKED ? "the camera drifts toward the car at walking pace" : "the camera drifts toward the car at walking pace; dusk gives way to low sun; warm by 22.5");
if (LOCKED) { const you = on(s0("N0201_1"));
  P("hand-over", r3(you - 1.75), r3(you + 0.25), "THE HAND-OVER, one idea: the dusk exposure opens toward paper white and the drawing is found beneath it, its shapes registered to Shot K's (lamp post, car, kerb line stay where they are). No bands, no thresholds", { registered: ["lamp post", "car", "kerb line"], ...ED(36, "ruling 36 and jury, editor: the giving-way was finished 1.1 s before the line it belongs to. It starts 1.75 s before You've already decided, so that the last thing to turn, the car, turns on You've") });
  P("car-turns", you, null, "the car, the last shape to turn, becomes the drawn car on You've", { spoken_in: "N0201", ...ED(36, "on the frame the word begins") }); }
P("shadows-meet", v("shadows-meet"), null, "the two shadows' arms meet for a moment", D("the script gives the shot (33.7 to 35.5) and not the instant: planned one second into it"));
P("card-laid", v("card-laid"), null, "the card is laid on the folder");
P("card-slides", v("card-slide-0"), v("card-slide-1"), "a shadow crosses the bonnet from the right and the card slides back about a hand's width");
P("keys-received", v("cut-keys"), v("cut-door"), "the keys come down into frame on a string and hang there turning");
[["leaves", 0], ["snow light", 2.25], ["blossom", 4.5], ["long evening", 6.75]].forEach(([s, dt], i) => P(`season-${i + 1}`, v("cut-years") + dt, v("cut-years") + dt + 2.25, `the years: ${s}`, { via: "cut-years", ...D("nine seconds through four seasons, a little over two seconds each: 2.25 s apiece") }));
P("end-card", v("end-card"), null, "The End appears; the D major cadence begins");
P("credit-rises", v("credit-rises"), 90.0, LOCKED ? "the credits roll: the first line rises from the bottom edge at one rate, 50 px a second (of 1080), with no ease, for four seconds; the second follows 190 px under it" : "the first credit line rises from the bottom edge at 120 px a second");
P("the-stop", 90.0, 92.5, LOCKED ? "THE FILM STOPS. The roll halts dead at y 900 with the second line cut off by the bottom edge; nothing moves and nothing sounds" : "THE FILM STOPS. The credit halts at y 900; nothing moves and nothing sounds", { stop: true, ...Y(900) });
P("counter-first", v("counter-first"), v("counter-alone"), LOCKED ? "the counter appears for the first time, after there's only one car, and is alone until the question" : "the counter appears for the first time and has two seconds alone", { string: counterString(0) });
P("rewind", 107.0, 115.0, "the first telling runs backwards; the grade drains from amber-rose to neutral; The End is gone by 107.5" + (LOCKED ? ", and the credit and the counter with it: nothing is printed over the rewind" : ""), { grade: { from: "amber-rose", to: "neutral" } });
P("shotK-2", 115.0, 120.0, "Shot K, second use, forwards, exact", { shotK: 2 });
P("lift", 120.0, v("lift-ends"), LOCKED ? "the camera lifts and pulls back in one move to the crane position: a hundred curbs seen as a place, rows receding into haze (ruling 32)" : "the camera lifts and pulls back until it looks straight down on a hundred kerbs");
P("exposure-locks", v("lift-ends"), null, "exposure locks, for the next four minutes", { light: 1, note: "rule 4 says locked from the first frame of S04; shot S04.2 says it locks here. Either way it is fixed from 128.5 to 375.0" });
HYP.forEach((h, i) => P(`group-lights-${h.hue}`, groupAt[i], r3(groupAt[i] + 2), `the ${h.hue} lamps take colour: ${LAMP_PICTURE[i].lamps} lamps, ${LAMP_PICTURE[i].lamps / 5} columns` + (LOCKED && i ? `, as the narrator names the kind: ${CAPTION[i]}` : ""), { kind: i, lamps: LAMP_PICTURE[i].lamps, ...D("130.5 to 138.5 in four equal steps from the left") }));
P("your-kerb", v("your-kerb-in"), v("your-kerb-out"), "one cell in the blue group carries a thin ink frame", { lamp: YOU_LAMP, col: LAMPS[YOU_LAMP].col, row: LAMPS[YOU_LAMP].row });
P("names-fade", v("names-fade"), null, "the four names fade; the counts stay");
P("stones-laid", 142.5, v("stones-end"), LOCKED ? "the stones are laid down the lot from the far row to the near one, twenty groups, each a thing with height, a lit top and a shadow, finishing as the voice reaches the number" : "the stones are laid down the lot from top to bottom, twenty groups, finishing as the voice reaches the number", { x: STONES.x, groups: STONES.groups });
P("counts-go", v("counts-go"), null, LOCKED ? "the four counts go; the stones' tag stays" : "the four counts and the stones' tag go");
if (LOCKED) P("stones-pointed-at", r3(on(s0("N0403_3"))), v("stones-tag-out"), "That's the line of stones: the stones stand complete and alone on the lot, with their tag; nothing new arrives", { x: STONES.x, spoken_in: "N0403", ...ED(33, "ruling 33d: the bar is pointed at once, in words, when it is set, and must read as a line of stones. The lot team gives it the weight of an object here; it may dim afterwards") });
P("rule-clears", 160.0, null, "the rule clears on the cut and is never shown again");
P("tag-neutral", 160.0, 163.5, "the price tag, the same frames regraded neutral");
P("plate", v("plate-in"), v("plate-out"), `the plate of four figures stands above the groups; then ${LOCKED ? T(175.5 - v("plate-out")) : "three"} seconds in which the lot waits`, { figures: GATES[0].figures });
if (LOCKED) { P("plate-sound", r3(on(s0("N0502_2"))), null, "the blue figure of the plate, .20, is lit on One in five", { figure: GATES[0].figures[0], kind: 0, spoken_in: "N0502", ...ED(40, "jury, editor: the plate's figures were specks under the two sentences they carry. Each is lit as it is said") });
  P("plate-others", r3(on(word("N0502_3", "more"))), null, "the three other figures of the plate are lit on more than half", { figures: GATES[0].figures.slice(1), spoken_in: "N0502", ...ED(40, "as above") });
  P("thirty", r3(on(word("N0503_3", "thirty"))), v("move-in"), "the figure 30 stands at the blue group: eleven of thirty-seven", { string: `${STAGE_PCT[1][0]}`, ...ED(33, "ruling 33b") }); }
P("gate-1-strike", 175.5, r3(strikeEnd), "THE STRIKE. The lamps go out at every kerb where the price would have been higher, in 20 frames, seeded scatter", { gate: 1, clue: CLUES[0].key, frames: 20, lamps_out: LAMP_PICTURE.map(p => p.out), lamps_lit: LAMP_PICTURE.map(p => p.lit), lamps_part: LAMP_PICTURE.map(p => p.part), quarter_lamp: QUARTER_LAMP, light_from: EXPOSURE.light[0], light_to: EXPOSURE.light[1], counter_from: COUNTERS[1], counter_to: COUNTERS[2], each_lamp_frames: 8, order: "lamp l starts to go out at frame 175.5 * 24 + LAMPS[l].strike * 12 and is an ember 8 frames later (rule 2), so all are out within the 20", note: "the script writes the end as 176.3; twenty frames end at 176.333" });
P("after-strike", 176.3, 181.5, "five seconds in which nothing moves and nothing is said", { stop: true });
P("blue-pulse", v("blue-pulse"), null, "the eleven blue lamps pulse once, on Eleven of them are sound", { lamps: LAMPS.filter(l => l.kind === 0 && l.lit === 1).map(l => l.lamp) });
P("move-in-quarter", v("move-in"), 202.5, "slow move in toward the green group, ending close on the lamp at quarter brightness", { lamp: QUARTER_LAMP, col: LAMPS[QUARTER_LAMP].col, row: LAMPS[QUARTER_LAMP].row });
P("pull-back", 206.5, 213.5, LOCKED ? "one uncut step back, up and away along the lens axis, never to straight down: each lamp's pool resolves into a hundred lights" : "one uncut pull-back, straight up: each lamp's pool resolves into a hundred lights", { lit: LIT[1], by_kind: STRAND_PX[0].map((_, i) => HUNDRED[1].exact[i] * 100) });
P("counter-runs", v("counter-runs"), r3(v("counter-runs") + 18 / FPS), "the counter runs from 37 OF 100 to 3,725 OF 10,000 in 18 frames", { from: COUNTERS[2], to: COUNTERS[3], frames: 18 });
P("lights-let-go", 213.5, 220.5, "the lit lights run down the picture into the valley; the embers stay on the lot and leave by the top of frame", { embers: 10000 - LIT[1] });
P("level-1", 220.5, 227.5, "THE WATER LEVELS, first time. The blue edge crosses from the lot's width to its share", { level: 1, blue_edge_from: BLUE_EDGE_X[0], blue_edge_to: BLUE_EDGE_X[1], widths_from: STRAND_PX[0], widths_to: STRAND_PX[1], problem_water_to_pct: PROBLEM_WATER[1].reachPct });
P("folder-neutral", 230.0, v("cut-river-2"), "the folder on the bonnet, the same frames regraded neutral");
P("gate-2-in-view", v("cut-river-2"), 254.5, "the paper weir ahead, four openings" + (LOCKED ? ": first seen far downstream on the cut and approached at one rate until the water meets it" : ""), { gate: 2, openings_px: GATES[1].px, ...(LOCKED ? { approach: "approach-weir" } : {}) });
P("gate-2-figures", v("figure-blue"), v("figures-out"), "each opening carries its own figure" + (LOCKED ? `: the blue opening's on Seven, the three others at ${T(v("figures-others"))} on of the others` : ""), { figures: GATES[1].figures });
P("gate-2-contact", 254.5, 260.0, "THE FOLDER GATE. The water meets the paper", { gate: 2, clue: CLUES[1].key, openings_px: GATES[1].px, lit_from: LIT[1], lit_to: LIT[2], light_from: EXPOSURE.light[1], light_to: EXPOSURE.light[2], counter_from: COUNTERS[3], counter_to: COUNTERS[4] });
P("level-2", 275.0, 286.0, "THE WATER LEVELS, second time: one take, no cut, no voice. The blue edge walks out; the readout counts", { level: 2, blue_edge_from: BLUE_EDGE_X[1], blue_edge_to: BLUE_EDGE_X[2], widths_from: STRAND_PX[1], widths_to: STRAND_PX[2], readout_from: STAGE_PCT[1][0], readout_to: STAGE_PCT[2][0], problem_water_to_pct: PROBLEM_WATER[2].reachPct, short_of_middle_px: FRAME.W / 2 - BLUE_EDGE_X[2] });
if (LOCKED) P("count-against-share", r3(on(word("N0705_1", "count"))), 275.0, "COUNT AGAINST SHARE, on its sentence: the frame has thinned to 1,670 lights of 3,725, and the camera rises so that the blue strand's width across the marked near row can be read; the levelling that widens it begins at 275.0", { spoken_in: "N0705", lit_from: LIT[1], lit_to: LIT[2], blue_px_from: STRAND_PX[1][0], blue_px_to: STRAND_PX[2][0], ...ED(33, "ruling 33e: count against share gets its own picture on its sentence: the light thins while the blue visibly widens. The thinning is behind us (the gate); the widening begins a second after the share") });
P("warmth-trace", v("warmth-0"), v("warmth-1"), "the grade takes back a trace of the first telling's warmth, then lets it go");
P("readout-out", v("readout-out"), null, "the readout 46 goes");
P("shotK-3", 300.0, 305.0, "Shot K, third use; it arrives on: and you stand there", { shotK: 3 });
P("card-neutral", 305.0, 317.0, "the card, the same frames regraded neutral; this time the film stays");
P("card-slides-again", v("card-slide-again-0"), v("card-slide-again-1"), "the shadow crosses and the card slides back", { same_frames_as: "card-slides", offset_s: r3(v("card-slide-again-0") - v("card-slide-0")) });
P("shadow-withdraws", v("card-slide-again-1"), 317.0, "in the hold the second shadow shortens and withdraws from frame");
P("gate-3-in-view", 317.0, 327.5, "the workshop door ahead: a band of dark steel, no plate, no figures" + (LOCKED ? "; first seen far downstream on the cut, a thing with height, and approached at one rate" : ""), { gate: 3, openings_px: GATES[2].px, ...(LOCKED ? { approach: "approach-door" } : {}) });
P("approach", 327.5, 332.5, "two bars: the water approaches the door. Nothing else happens and nothing sounds" + (LOCKED ? ". The door grows through the silence at the rate it has kept since 317.0: it is the only thing that moves, and the water reaches it at 332.5" : ""), { stop: true, ...(LOCKED ? { approach: "approach-door" } : {}) });
P("gate-3-contact", 332.5, 335.5, "THE DOOR. Blue stops against steel almost entire; one thread comes through the slit", { gate: 3, clue: CLUES[2].key, openings_px: GATES[2].px, lit_from: LIT[2], lit_to: LIT[3], light_from: EXPOSURE.light[2], light_to: EXPOSURE.light[3], counter_from: COUNTERS[4], counter_to: COUNTERS[5] });
P("level-3", v("level-3-0"), v("level-3-1"), LOCKED ? "THE WATER LEVELS, third time, in the dark. The blue edge falls back and the readout falls with it, 46 to 11" : "THE WATER LEVELS, third time, in the dark. The blue edge falls back; no readouts", { level: 3, blue_edge_from: BLUE_EDGE_X[2], blue_edge_to: BLUE_EDGE_X[3], widths_from: STRAND_PX[2], widths_to: STRAND_PX[3], problem_water_to_pct: PROBLEM_WATER[3].reachPct, past_stones_px: PROBLEM_WATER[3].px });
P("camera-stops", v("camera-stops"), null, "by now, for the first time since the lot, the camera has come to a stop", { stop: true });
P("exposure-opens", v("exposure-0"), v("exposure-1"), "THE ONE RESERVED MOVE. Exposure opens and the camera comes down to 35 degrees, looking downstream. No light is added and none moves", { gain_from: 1, gain_to: EXPOSURE.gain, stops: EXPOSURE.stops, light_from: EXPOSURE.light[3], light_to: 1, lit: LIT[3], camera_angle_deg: 35, dark_since: 332.5, seconds_in_dark: v("exposure-0") - 332.5 });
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
  P("pull-back-out", v("pull-back-0"), 492.5, "the camera pulls back from the one house until all hundred stand again, eleven warm; the shadow keeps its stride across the foot of the frame", { ease: "in and out, 18 frames each", ...ED(38, R38 + ". After the push in, pull back so that the last line is said over all hundred") });
  P("all-hundred", 492.5, 502.5, "all hundred, eleven warm, no camera move; the shadow crosses the foot of the whole wall and its last step leaves at 502.2", { warm: ENDINGS.warm, spoken_over: "N1005", ...ED(38, R38) }); }
P("shadow-walks", v("shadow-enters"), 502.2, "one long shadow enters from the right and walks to the left edge" + (LOCKED ? " with a real stride: past the one house, then across the foot of the whole wall" : "") + "; its last step leaves the frame at 502.2");
P("cut-to-black", 502.5, null, "cut to black on the last footstep");
P("ember-wave-1", v("wave-1"), null, "eliminated the impossible goes to grey embers, on ruled out", { phrase: "eliminated the impossible", spoken_in: "N1102" });
P("ember-wave-2", v("wave-2"), null, "however improbable goes to grey embers, on none lost them all", { phrase: "however improbable", spoken_in: "N1102" });
P("ember-wave-3", v("wave-3"), null, "must be the truth goes to grey embers, on not the truth; the attribution goes with it", { phrase: "must be the truth", spoken_in: "N1102" });
P("title", 532.0, 538.5, "the two lit words move to centre and grow to 160 px; the title stands for the first and only time", { string: "What Remains" });
P("shotK-4", 538.5, 543.5, "Shot K, fourth and last use. The same 120 frames", { shotK: 4 });
P("dusk-to-night", 543.5, 550.5, "the shot continues live; over seven seconds the dusk goes to night; by 550.5 the car cannot be seen");
P("one-pool", 550.5, v("last-black"), "one lamp's pool on the wet kerb, one light on black; the last line is spoken over it" + (LOCKED ? `, and the pool is held ${T(v("last-black") - s1("N1104_1"))} s after it` : ""));
P("last-black", v("last-black"), null, "cut to black without showing whether the light stays on");
P("credit-finishes", 559.5, v("credits-out"), LOCKED ? `the halted roll re-enters where it stopped and resumes at the same rate: the first line from y 900 to y 500, the second 190 px under it; at rest from ${T(559.5 + 400 / roll)}; both go at ${T(v("credits-out"))}` : "the halted credit re-enters at y 900 and finishes its rise to y 500; the second credit under it; both go at 565.5");
P("figure-told", v("figure-0"), v("figure-1"), "the course from above as an ink drawing; the path of the blue edge as one ink line", { x: PATHS.told.x, colour: INK, ...D("three bars: one for the first line, one for the gates changing places, one for the second line") });
P("figure-gates-swap", v("figure-1"), v("figure-2"), "the three gates change places: the door first, then the paper, then the price", D("second of the three bars"));
P("figure-other", v("figure-2"), v("figure-3"), "a second line is drawn; the two lines meet", { x: PATHS.other.x, colour: GREY, meet_x: PATHS.told.x[3], ...D("third of the three bars; the music lands on D as the lines meet, at 573.5") });
if (LOCKED) P("figure-held", v("figure-3"), v("cases-0"), "the two lines, met, are held one bar: It doesn't care what the question is", { spoken_over: "N1201", ...ED(39, "ruling 39 takes the page out; the sentence that was said over it is said over the figure after its lines have met, and the cases answer it") });
else P("page", 573.5, 583.5, "the real page with the used-car case loaded, lit as an object; scrolls once from the question to the decision");
CASES.forEach((name, i) => P(`case-${String(i + 1).padStart(2, "0")}`, v("cases-0") + i * BAR / 2, v("cases-0") + (i + 1) * BAR / 2, `case ${i + 1}: ${name}` + (LOCKED ? ", as a river shape" : ""), { case: i + 1, name, via: i === 12 ? ["cases-0", "delta-0"] : "cases-0" }));
P("delta", v("delta-0"), v("last-card-0"), LOCKED ? "the thirteen rivers stand side by side as one delta: it forms in the first second and is held" : "the thirteen rivers stand side by side as one delta and fall to the ground colour from the left");
P("last-card", v("last-card-0"), 605.0, LOCKED ? "the last picture, held (ruling 39: the final image is a picture); the attributions and, small under them, the address" : "the address; above it one thin rule in the four hues", { rule_shares_pct: ENDINGS.exactShares });
P("final-fade", r3(605.0 - 12 / FPS), 605.0, `fade to ${BLACK} over the last twelve frames`, { frames: 12 });

/** Light at locked exposure and the one exposure change, as a track. light = share of the opening light in the
 *  frame (linear). Between `ramp` ends the value follows the number of lights lit on that frame. */
const exposure = [
  { ...span(v("lift-ends"), 175.5), light: EXPOSURE.light[0], gain: 1 },
  { ...span(175.5, r3(strikeEnd)), ramp: "gate-1-strike", light_from: EXPOSURE.light[0], light_to: EXPOSURE.light[1], gain: 1 },
  { ...span(r3(strikeEnd), 254.5), light: EXPOSURE.light[1], gain: 1, said_as: EXPOSURE.lightShown[1] },
  { ...span(254.5, 260.0), ramp: "gate-2-contact", light_from: EXPOSURE.light[1], light_to: EXPOSURE.light[2], gain: 1 },
  { ...span(260.0, 332.5), light: EXPOSURE.light[2], gain: 1, said_as: EXPOSURE.lightShown[2] },
  { ...span(332.5, 335.5), ramp: "gate-3-contact", light_from: EXPOSURE.light[2], light_to: EXPOSURE.light[3], gain: 1 },
  { ...span(335.5, v("exposure-0")), light: EXPOSURE.light[3], gain: 1, said_as: EXPOSURE.lightShown[3] },
  { ...span(v("exposure-0"), v("exposure-1")), ramp: "exposure-opens", light_from: EXPOSURE.light[3], light_to: 1, gain_from: 1, gain_to: EXPOSURE.gain, stops: EXPOSURE.stops },
  { ...span(v("exposure-1"), v("S10-starts")), light: 1, gain: EXPOSURE.gain, note: `before the strands turn white; the bloom at ${T(v("bloom"))} is brighter` },
];
/** The blue edge, the one boundary that is the reading, as a track across the river. */
const blueEdge = [
  { ...span(v("lift-ends"), 220.5), x: BLUE_EDGE_X[0] }, { ...span(220.5, 227.5), x_from: BLUE_EDGE_X[0], x_to: BLUE_EDGE_X[1], level: 1 },
  { ...span(227.5, 275.0), x: BLUE_EDGE_X[1] }, { ...span(275.0, 286.0), x_from: BLUE_EDGE_X[1], x_to: BLUE_EDGE_X[2], level: 2 },
  { ...span(286.0, v("level-3-0")), x: BLUE_EDGE_X[2] }, { ...span(v("level-3-0"), v("level-3-1")), x_from: BLUE_EDGE_X[2], x_to: BLUE_EDGE_X[3], level: 3 },
  { ...span(v("level-3-1"), v("S10-starts")), x: BLUE_EDGE_X[3] },
];

/* ------------------------------------------------------------------- music */

const music = [];
const M = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; music.push(e); return e; };
const CHORD = [STAGE_PCT[0], STAGE_PCT[1], STAGE_PCT[2], STAGE[3].map(p => round(p * 100, 2))];
const SECTION = ["strings on D", "horns and low brass on F", "woodwinds on A", "harp, celesta and glockenspiel on E"];

M("m-tacet-open", 0, 11.0, "nothing");
M("m-theme-q-viola", 11.0, 22.5, "Theme Q (D, A, F, E, D) once on a solo viola, no vibrato, unaccompanied; the last D hangs into S02; N0102 is spoken over its third note", { theme: "Q" });
M("m-first-telling", 22.5, 90.0, "strings only, D major: Theme Q harmonised with the major third, walking pizzicato bass; mezzo piano", { theme: "Q", key: "D major" });
M("m-door-mf", v("cut-door"), null, "mezzo forte at the door");
M("m-cadence", v("end-card"), 90.0, "a full cadence in D major begins as the end card appears", { theme: "Q" });
M("m-cut-off", 90.0, null, "the cadence is cut off on its dominant, mid-bow");
M("m-tacet-stop", 90.0, 107.0, "nothing");
M("m-reversed", 107.0, 115.0, "the S02 cue itself, the rendered audio reversed and compressed to eight seconds, ending on the viola's first D", { reverse_of: "m-first-telling" });
M("m-last-d", 115.0, 120.0, "under Shot K, nothing but the last D of the reversed cue");
HYP.forEach((h, i) => { if (i) M(`m-section-${h.hue}`, groupAt[i], null, `${SECTION[i]}, heard for the first time as the ${h.hue} group lights`, { kind: i, ...D("with its group: 130.5 to 138.5 in four equal steps") }); });
M("m-belief-chord-0", v("group-1"), 175.5, `the belief chord at its opening balance, complete once the four groups are lit (${T(v("groups-end"))})`, { chord: CHORD[0], density: 100 });
M("m-theme-r", 142.5, null, "Theme R, the ground bass (D, C, B flat, A, one note to a bar), begins in pizzicato basses as the stones are laid; D minor", { theme: "R" });
M("m-strike", 175.5, null, "TUTTI STRIKE: Theme R's fourth bar resolves onto this frame; bass drum, tam-tam, low brass, forte", { theme: "R", hit: "gate-1-strike" });
M("m-decay-1", 176.3, 181.5, "no melody, only the decay of the strike in the hall");
M("m-belief-chord-1", 176.3, 254.5, "a chamber group: the belief chord rebalanced so that the horns' F stands just above the strings' D", { chord: CHORD[1], density: round(EXPOSURE.light[1] * 100, 0) });
M("m-dorian", 202.5, 230.0, "D Dorian, 6/8 inside the same bar; Theme R in bowed cellos; no percussion", { key: "D Dorian", theme: "R" });
M("m-running", 213.5, 220.5, "harp and divided violas in running eighths as the lights run");
M("m-alone-1", v("alone-1-0"), v("alone-1-1"), "clarinet and flute trade one long line: the only thing speaking", { orchestra_alone: true });
M("m-f-major", 230.0, 305.0, "F major, 3/4 inside the bar", { key: "F major" });
M("m-gate-2", 254.5, null, "the gate: a harp chord and one soft timpani stroke, not a blow", { hit: "gate-2-contact", theme: "R" });
M("m-belief-chord-2", 260.0, 332.5, "fewer players, more of them strings", { chord: CHORD[2], density: round(EXPOSURE.light[2] * 100, 0) });
M("m-theme-q-major", 275.0, 286.0, "Theme Q in the major, complete in its notes, in the wrong key and without a cadence, alone with the picture", { theme: "Q", orchestra_alone: true });
M("m-harp-286", 286.0, null, "harp chord: the readout stops on this frame", { hit: "level-2" });
M("m-declines", v("declines"), null, "the harmony declines to close");
M("m-held-chord", 300.0, 305.0, "Shot K plays over a held chord with no bass");
M("m-d-minor", 305.0, 327.5, "D minor, almost empty: bass clarinet, contrabassoon, cellos near the fingerboard; Theme R in low brass; Theme Q with its leap shrunk to E flat", { key: "D minor", theme: "Q, R" });
M("m-stop-on-a", 327.5, null, "the music stops on the held dominant, A");
M("m-zero-2", 327.5, 332.5, "TRUE SILENCE, digital zero, two bars", { digital_zero: true });
M("m-door", 332.5, null, "THE ORCHESTRA IS THE DOOR: full brass, timpani, bass drum, tam-tam; the largest and lowest close in the score", { hit: "gate-3-contact", theme: "R" });
M("m-decay-3", 332.5, v("level-3-0"), "its decay is left alone", { orchestra_alone: true });
M("m-three-players", v("level-3-0"), v("S09-starts"), "one cello, one horn, one harp, on the dominant, unresolved, carried into S09", { density: round(EXPOSURE.light[3] * 100, 1) });
M("m-belief-chord-pp", v("S09-starts"), v("exposure-0"), "from the held A the three players begin the belief chord, pianissimo", { chord: CHORD[3] });
M("m-crescendo", v("exposure-0"), v("exposure-1"), "the ensemble grows from soloists to tutti without one new voice entering: crescendo to forte", { with: "exposure-opens", orchestra_alone: true });
M("m-forte-hold", v("exposure-1"), v("voice-returns"), `${LOCKED ? T(v("voice-returns") - v("exposure-1")) : "four"} more seconds at forte before the voice; then down to piano`);
[[1, v("walk-away-1")], [2, v("walk-away-2")], [3, v("walk-away-3")]].forEach(([k, t]) => M(`m-walk-away-${HYP[k].hue}`, t, null, `on Walk away: the ${["", "horns' F moves to F sharp", "woodwinds land on D", "harp and celesta land on D"][k]}; the three problem choirs take one D in three timbres`, { kind: k, hit: `walk-away-${HYP[k].hue}`, note: "the script gives the three arrivals together; which choir moves on which line is the composer's" }));
M("m-d-major", v("white-current"), v("S10-starts"), "D major, alone for two seconds; Theme R in the major (D, C sharp, B, A); the chord holds without melody under N0906 and through the hold", { key: "D major", theme: "R" });
M("m-one-string-line", v("white-current"), 550.0, "one string line beside the chord: what the sound car is owed", { mix_share_pct: round(STAGE[3][0] * 100, 0), note: "from the verdict; two players alone in S10; under the last Shot K; stops at 550.0" });
M("m-tail", v("S10-starts"), v("cut-door-again"), "nothing under the keys but the D major chord's tail");
M("m-two-players", v("cut-door-again"), v("tiles-stop-1"), "the first telling's string cue thinned to one quiet violin line and a viola under it, D major" + (LOCKED ? "; it enters on the cut to the warm door" : ""), { players: 2 });
M("m-players-stop", v("tiles-stop-1"), v("tiles-held-1"), "the two players stop with the eighty-nine: the hall's reverberation only", { with: "tiles-held" });
M("m-alone-years", v("tiles-held-1"), v("push-ends"), "the two players begin again and have the picture to themselves" + (LOCKED ? ": through seven seconds of the held wall, the tile that opens, and the push" : ""), { orchestra_alone: true, players: 2 });
M("m-room-only", 502.5, v("holmes-2"), "room tone only under the attribution and the first phrase");
M("m-horn-q", v("holmes-2"), 532.0, "a single horn begins Theme Q on whatever remains and holds its second note under N1102", { theme: "Q" });
M("m-theme-q-complete", 532.0, 538.5, "THEME Q COMPLETE, for the only time, on the full orchestra at a low dynamic, with the cadence the first telling took too early; plagal close, G to D", { theme: "Q", orchestra_alone: true });
M("m-glock-1", 538.5, null, "one glockenspiel D");
M("m-line-stops", 550.0, null, "the one string line stops, before the last sentence");
M("m-pizz", 559.5, v("figure-0"), "pizzicato strings alone, piano");
M("m-scherzo", v("figure-0"), v("figure-3"), "Theme R in retrograde, rising A, B, C sharp, D, at twice the pace: a scherzo of three bars that lands on D as the lines meet", { theme: "R" });
if (LOCKED) M("m-figure-held", v("figure-3"), v("cases-0"), "the D on which the lines met, held one bar under the voice; the chaconne begins on the cut to the first case", ED(39, "the page's four bars are gone: one went to the credit roll, one to this hold, two to the delta and the last picture"));
else M("m-page", 573.5, 583.5, "chamber scoring under the page: piano, pizzicato strings, clarinet");
["pizzicato and woodblock", "two clarinets", "oboe", "celesta over harmonics", "distant horn", "trumpets and snare", "muted trumpet with rests", "bassoon", "solo viola", "trombones", "marimba", "piano", "harp glissando"]
  .forEach((c, i) => M(`m-variation-${String(i + 1).padStart(2, "0")}`, v("cases-0") + i * BAR / 2, v("cases-0") + (i + 1) * BAR / 2, `chaconne, variation ${i + 1}: ${c}`, { variation: i + 1, case: CASES[i], theme: "R", via: i === 12 ? ["cases-0", "delta-0"] : "cases-0" }));
if (LOCKED) M("m-delta", v("delta-0"), v("last-card-0"), "under the delta: the chaconne's ground once more, all thirteen colours together, slowing into the final chord", ED(39, "the delta has 4.75 s (script: 1.25); the composer's to fill"));
M("m-final-chord", v("last-card-0"), 605.0, "the D major chord, the belief chord at its final balance, decaying; the reverberation runs to the last frame", { chord: CHORD[3] });
M("m-glock-2", 602.5, null, "the glockenspiel D once more");

/* ------------------------------------------------------------------- sound */

const sound = [];
const Z = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; sound.push(e); return e; };

Z("s-nothing-open", 0, 5.0, "room tone, very low (director's ruling 30); the script has nothing");
Z("s-street-bed-1", 5.0, 22.5, "the street: a lamp ballast humming, traffic a long way off, one drip. Stored, and reused sample for sample", { bed: "street" });
Z("s-first-telling", 22.5, 90.0, "birds late in the day; a tag ticking against glass; paper lifting; the card on paper (soft); no engine");
Z("s-card-on-paper-1", v("card-laid"), null, "the card on paper, soft", { with: "card-laid" });
Z("s-key-1", v("key-1"), null, "KEY SOUND 1 OF 3: the keys touch each other once", { key_sound: 1 });
Z("s-rain", v("cut-rain"), v("cut-years"), "rain on glass for the rain shot only, cut dry at each end");
Z("s-nothing-stop", 90.0, 92.5, "nothing sounds but room tone (director's ruling 30)", { note: "not one of the two digital zeros" });
Z("s-room-tone-1", 92.5, v("zero-1"), "room tone", { bed: "room" });
Z("s-zero-1", v("zero-1"), 107.0, "TRUE SILENCE, digital zero, after Keep your answer", { digital_zero: true, after: "N0302" });
Z("s-rewind", 107.0, 115.0, "under the rewind, nothing but the reversed cue");
Z("s-ballasts-100", 120.0, 175.5, "a hundred lamp ballasts as one soft hum, spread across the stereo field by column", { lamps: 100, ...D("the script gives no start; from the lift, as the lot comes into view") });
Array.from({ length: STONES.groups }, (_, j) => Z(`s-stone-${String(j + 1).padStart(2, "0")}`, r3(142.5 + (j + 1) * (v("stones-end") - 142.5) / STONES.groups), null, `stone click ${j + 1} of ${STONES.groups}, dry, panned left`, { stone: j + 1, pan: "left", x: STONES.x, ...D(`twenty clicks in the ${LOCKED ? T(v("stones-end") - 142.5) : "four"} seconds from 142.5, evenly, the last on ${T(v("stones-end"))} as the voice reaches the number`) }));
Z("s-releases", 175.5, r3(strikeEnd), "sixty-two small releases and one partial release in under a second, each panned to its lamp", { releases: LAMP_PICTURE.reduce((s, p) => s + p.out, 0), partial: 1, order: "as the picture: frame 175.5 * 24 + LAMPS[l].strike * 12; pan from LAMPS[l].cx" });
Z("s-ballasts-37", 176.3, 206.5, "the hum of thirty-seven; nothing else for five seconds", { lamps: HUNDRED[1].left });
Z("s-hiss", 206.5, 213.5, "the ballast hum breaks up into a fine, dry hiss as lamps become lights");
Z("s-water", 213.5, v("S10-starts"), "moving water made only of that hiss, filtered and panned by strand; no recorded water", { bed: "water", note: "not under the object shots, Shot K or the two digital zeros" });
Z("s-paper-close", 230.0, null, "paper, close, for the cut-in");
Z("s-lights-on-paper", 254.5, 260.0, "lights stopping against paper: soft, many, dry", { with: "gate-2-contact", stopped: LIT[1] - LIT[2] });
Z("s-key-2", v("key-2"), null, "KEY SOUND 2 OF 3: the keys touch once, unseen, over the water", { key_sound: 2 });
Z("s-no-street", 300.0, 305.0, "under Shot K, no street sound, only the held chord");
Z("s-card-on-paper-2", v("card-laid-again"), null, "the card on paper, the same recording as S02, now heard alone", { same_recording_as: "s-card-on-paper-1", ...D(`the same frames: ${T(v("card-laid-again") - v("card-laid"))} s after the card is laid in S02, the offset fixed by the slide (${T(v("card-slide-0"))} and ${T(v("card-slide-again-0"))})`) });
Z("s-zero-2", 327.5, 332.5, "TRUE SILENCE, digital zero, for two bars", { digital_zero: true });
Z("s-no-door-effect", 332.5, null, "no sound effect at the door; the orchestra is the door");
Z("s-ticking", 335.5, v("level-3-0"), "a few lights ticking against steel");
Z("s-hiss-rises", v("exposure-0"), v("exposure-1"), "the water hiss rises with the exposure by the same factor it fell", { factor: EXPOSURE.gain, with: "exposure-opens" });
Z("s-key-3", v("key-3"), null, "KEY SOUND 3 OF 3: the keys on metal; the last time they are heard", { key_sound: 3 });
Z("s-footsteps", v("shadow-enters"), 502.2, "footsteps on wet pavement, slow, moving right to left", { with: "shadow-walks" });
Z("s-last-footstep", 502.2, null, "the last footstep falls");
Z("s-room-tone-2", 502.5, 538.5, "room tone", { bed: "room" });
Z("s-street-bed-2", 538.5, 559.5, "the street bed of S01, sample for sample; continues under the night and four seconds into the black", { bed: "street", same_samples_as: "s-street-bed-1" });
Z("s-none", 559.5, 605.0, "none");

/* --------------------------------------------------------------- narration */
// Script build: the planned lines of script/narration.json. Locked build: the placed lines and sentences of
// src/voice/timing3.json, each still carrying the script's plan (script: { t0, t1 }) and how far from it it stands.

const NARR = JSON.parse(fs.readFileSync(path.join(ROOT, "script/narration.json"), "utf8")).lines;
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
  about: "Every timed event of the shooting script, draft 2" + (LOCKED ? ", LOCKED TO THE VOICE AS THE EDITOR PLACED IT (director's rulings 18 and 28)" : "") + ". Written by truth/events.build.mjs; do not edit by hand. t in seconds; f = round(t * 24), the frame on which the event starts; intervals are [f0, f1). bar is 1-based, 2.5 s long; beat_s is seconds into that bar. src: script = the instant is written in the script; derived = planned here, see why" + (LOCKED ? "; voice = cued to a spoken word and moved to where that word now stands: script holds the script's time, cue the words, why the rule (the whole list is src/events.changes.md)" : "") + ". Sequence starts are fixed; inside a sequence the editor places the narration and moves events with it (director's rulings 7 and 28). silences: every stretch of three seconds or more without a voice, and what fills it. x and widths are pixels of the 1920-wide frame; y is given for the script's 1080 and for the 804 active picture.",
  meta: { title: "What Remains: the used car", fps: FPS, seconds: TOTAL, frames: FRAME.FRAMES, bar_seconds: BAR, bars: FRAME.BARS, active: [FRAME.W, FRAME.H], delivery: [FRAME.W, FRAME.DELIVERY_H], script: "script/shooting-script.md, draft 2", truth: ["truth/facts.mjs", "truth/lights.mjs"],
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
function check(B, locked) {
const { out, shots, SHOT_K, text, picture, music, sound, narration, quiet, zeros, exposure, blueEdge, all } = B;
const ok = (c, what) => { n++; if (!c) fails.push((locked ? "locked: " : "script: ") + what); };
ok(sequences.at(-1).t1 === TOTAL && sequences.length === 12 && sequences.at(-1).f1 === FRAME.FRAMES && sequences.at(-1).bar1 === FRAME.BARS, "twelve sequences fill 605 s, 14,520 frames, 242 bars");
ok(sequences.every(s => Number.isInteger(s.t0 / BAR) && Number.isInteger(s.seconds / BAR) && s.bar0 === s.t0 / BAR + 1 && s.bar1 === s.t1 / BAR), "every sequence starts and ends on a bar line");
ok(all.every(e => (e.t ?? e.t0) >= 0 && (e.t1 ?? e.t) <= TOTAL && (e.t1 == null || e.t1 > e.t0)), "every event lies inside the film and runs forwards");
for (const e of all) { const q = sequences.find(q => q.id === e.seq); if (e.t1 != null && e.t1 > q.t1 + 1e-9) e.runs_into = seqOf(e.t1 - 1e-6); }   // seq is where an event starts
ok(all.every(e => e.seq === seqOf(e.t ?? e.t0)), "every event is filed under the sequence in which it starts");
ok(new Set(all.map(e => e.id)).size === all.length, "event ids are unique");
ok(shots.every((s, i) => i === 0 || s.t0 >= shots[i - 1].t0) && shots[0].t0 === 0 && shots.at(-1).t1 === TOTAL, "shots are in order from 0 to 605");
ok(sequences.every(q => shots.find(s => s.seq === q.id).t0 === q.t0 && Math.max(...shots.filter(s => s.seq === q.id).map(s => s.t1)) === q.t1), "each sequence's shots begin and end with it");
ok(SHOT_K.length === 4 && SHOT_K.every(k => k.frames === 120) && JSON.stringify(SHOT_K.map(k => k.f0)) === "[60,2760,7200,12924]", "Shot K: four uses of 120 frames, at frames 60, 2760, 7200, 12924");
const E = id => picture.find(p => p.id === id), spoken = id => narration.find(l => l.id === id);
const onCue = (t, cue) => locked ? t <= cue + 1e-9 && cue - t < 1 / FPS + 1e-6 : t === cue;       // locked: on the frame the word begins
const moved = locked ? VERDICT_EARLIER + DARK_OUT : 0;                                                   // the verdict of S09, in whole bars
ok(zeros.length === 2 && zeros[0].t1 === 107 && zeros[1].t0 === 327.5 && zeros[1].t1 === 332.5 && music.some(m => m.digital_zero && m.t0 === 327.5) && (locked ? zeros[0].t0 >= spoken("N0302").t1 && zeros[0].t0 - spoken("N0302").t1 < 0.1 : zeros[0].t0 === 105.3),
  "digital zero twice only: from the end of Keep your answer (script 105.3) to 107.0, and 327.5 to 332.5");
ok(out.key_sounds.length === 3 && out.key_sounds[0].t === v("key-1") && out.key_sounds[2].t === v("key-3") && (locked ? narration.every(l => l.sentences.every(s => out.key_sounds.every(k => k.t >= s.t1 + 0.4 || k.t <= s.t0 - 0.4))) : out.key_sounds[1].t === 289.8),
  "three key sounds: with the keys of S02 (script 67.5), the second between forty-six and Forty-six (script 289.8), with the keys of S10 (script 449.5); locked, each clear of every sentence by 0.4 s");
ok(out.stone_clicks.length === 20 && out.stone_clicks[0].t > 142.5 && out.stone_clicks.at(-1).t === E("stones-laid").t1 && (locked ? onCue(E("stones-laid").t1, s0("N0403_2") - FR) : E("stones-laid").t1 === 146.5), "twenty stone clicks from 142.5, the last as the voice reaches the number (script 146.5)");
ok(E("gate-1-strike").t0 === 175.5 && E("gate-1-strike").frames === 20 && E("gate-2-contact").t0 === 254.5 && E("gate-3-contact").t0 === 332.5, "the strike at 175.5 (20 frames); the gates at 254.5 and 332.5");
ok([["level-1", 220.5, 227.5], ["level-2", 275, 286], ["level-3", v("level-3-0"), v("level-3-1")]].every(([id, a, b]) => E(id).t0 === a && E(id).t1 === b) && (locked ? E("level-3").t1 - E("level-3").t0 === 3 * BAR : E("level-3").t0 === 341.5 && E("level-3").t1 === 352.5), "the three levellings: 220.5 to 227.5, 275.0 to 286.0, and the third (script 341.5 to 352.5; locked three bars from Still friendly)");
ok(E("exposure-opens").t0 === 375 - (locked ? DARK_OUT : 0) && E("exposure-opens").t1 - E("exposure-opens").t0 === 14 && E("exposure-opens").seconds_in_dark === 42.5 - (locked ? DARK_OUT : 0) && Math.abs(E("exposure-opens").gain_to - 18.31) < .005 && Number.isInteger(E("exposure-opens").t0 / BAR), "the exposure opens once, for fourteen seconds from a bar line (script 375.0 after 42.5 s of dark; locked four bars earlier), by 18.31 times");
const walks = picture.filter(p => p.id.startsWith("walk-away"));
ok(JSON.stringify(walks.map(p => [p.kind, p.frames])) === "[[1,20],[2,20],[3,20]]" && (locked ? walks.every((p, i) => onCue(p.t0, s0("N0904_" + (3 + 2 * i))) && SENT["N0904_" + (3 + 2 * i)].text === "Walk away.") : JSON.stringify(walks.map(p => p.t0)) === "[413.5,416.7,419.9]"),
  "three walk-aways, orange, green, amber, 20 frames each, each on its Walk away (script 413.5, 416.7, 419.9)");
ok(E("bloom-peak").t === 422.5 - moved && E("white-current").t0 === 421.5 - moved && Number.isInteger(E("bloom-peak").t / BAR) && E("tiles-divide-4").t === 456.5 - (locked ? DARK_OUT : 0) && E("tiles-stop").t0 === 467.5 - (locked ? DARK_OUT : 0) && E("tiles-stop").t1 === 470 - (locked ? DARK_OUT : 0) && E("the-stop").t0 === 90, "the bloom on a bar line (script 422.5; locked five bars earlier); the tiles divide from 456.5 and stop 467.5 to 470.0 (locked four bars earlier); the film stops at 90.0");
ok(exposure.every((e, i) => i === 0 || e.t0 === exposure[i - 1].t1) && blueEdge.every((e, i) => i === 0 || e.t0 === blueEdge[i - 1].t1), "the exposure and blue-edge tracks have no gaps");
ok(exposure.filter(e => e.gain_to).length === 1 && exposure.every(e => e.gain_to || e.gain === 1 || e.t0 >= v("exposure-1")), "exposure changes once");
const counters = text.filter(t => t.counter);
ok(JSON.stringify(counters.map(c => c.string)) === JSON.stringify(locked ? COUNTERS : COUNTERS.map(c => c.replace(/^[A-Z]+ LIT/, "WORLDS LIT"))) && counters.every(c => !locked || c.string === counterText(c.lit, c.of)) && (!locked || (counters.slice(0, 3).every(c => /^CURBS LIT /.test(c.string)) && counters.slice(3).every(c => /^LIGHTS LIT /.test(c.string)) && !text.some(t => /world|kerb/i.test(t.string ?? "")))),
  "the six counter strings, in order, each true; locked, they count curbs and then lights, and no string says worlds or kerb (rulings 33f and 34)");
ok(counters.every((c, i) => i === 0 || c.t0 >= counters[i - 1].t1 - 1e-9), "one counter at a time");
ok(narration.length === 53 && narration.every((l, i) => i === 0 || l.t0 >= narration[i - 1].t1 + (locked ? 0.25 : narration[i - 1].pause_after - .051)), locked ? "53 narration lines, none starting less than a quarter of a second after the last has ended" : "53 narration lines, none starting before the last has ended and paused");
ok(text.filter(t => t.spoken_in === "N1101").every(t => spoken("N1101").cues.some(c => onCue(t.t0, c.t))) && walks.every(p => spoken("N0904").cues.some(c => onCue(p.t0, c.t) && c.text === "Walk away.")), "the Holmes lines and the walk-aways start on their spoken cues");
ok(text.filter(t => t.spoken_in === "N0404").every((t, i) => onCue(t.t0, locked ? s0("N0404_" + (i + 2)) : [152.8, 155.8][i])), "the two lines of the rule set as they are spoken");
ok(locked ? onCue(E("blue-pulse").t, word("N0503_2", "eleven")) && onCue(E("counter-runs").t0, word("N0602_1", "ten")) : E("blue-pulse").t === 188.5 && E("counter-runs").t0 === 211.5, "the eleven pulse on eleven of them are sound; the counter runs on ten thousand");
ok(locked ? Math.abs(sound.find(s => s.id === "s-zero-1").t0 - spoken("N0302").t1) < .1 : sound.find(s => s.id === "s-zero-1").t0 >= spoken("N0302").t1, "the first digital zero begins where Keep your answer ends (the script still writes 105.3; since the rewrite its own line is planned to end at 104.62)");
if (locked) {
  const snapped = Object.values(LOCK).filter(l => Math.abs(l.t * FPS - Math.round(l.t * FPS)) > 0.013);
  ok(!snapped.length, "every voice-locked time is on a frame: " + snapped.map(l => l.name).join(", "));
  ok(narration.every(l => { const r = TIMING.lines.find(x => x.id === l.id); return l.t0 === r.start && l.t1 === r.end; }) && narration.reduce((s, l) => s + l.sentences.length, 0) === TIMING.sentences.length, "the narration is timing3.json's, line for line and sentence for sentence");
  ok(E("after-strike").t1 - E("gate-1-strike").t1 >= 5 && spoken("N0503").t0 >= E("after-strike").t1 - 1e-9 && spoken("N0502").t1 <= E("gate-1-strike").t0, "the five seconds after the strike are whole and no line touches them");
  ok(E("gate-1-strike").t0 - E("plate").t1 >= 3 && E("gate-1-strike").t0 - E("plate").t1 <= 3.75, "the lot waits three seconds, and not four, between the plate and the strike");
  const both = SENT["N1004_2"]; ok(both.text === "Both are true." && spoken("N1005").t0 - both.end >= 3 && both.start - SENT["N1004_1"].end >= 0.8, "0.8 s or more are held before Both are true, and three seconds or more after it");
  ok(SENT["N0302_2"].start - SENT["N0302_1"].end >= 1.5, "a second and a half or more are held after Would you have bought it");
  ok(E("tiles-held").t1 - E("tiles-held").t0 === 3 && narration.every(l => l.t1 <= E("tiles-stop").t0 || l.t0 >= E("tiles-held").t1), "three seconds are held after the eighty-nine stop, without a voice");
  // the cuts and turns that the editor placed against a word
  ok(walks.every(p => Number.isInteger(Math.round(p.t0 * 1000) / 2500)) && E("white-current").t0 - walks[2].t1 >= 0.5, "each Walk away begins on a bar line, and the third strand has turned half a second before the white current");
  ok(shots.find(s => s.id === "S02.7a").t0 >= s1("N0207_1") - 1e-9 && shots.find(s => s.id === "S02.7a").t0 <= s0("N0207_2") + 1e-9, "the cut to the door falls in the breath between You drive home. and You park it outside your door.");
  ok(SHOT_K[2].t0 >= wordEnd("N0707_2", "stand") && SHOT_K[2].t0 <= word("N0707_2", "and"), "Shot K's third use arrives in the comma before: and you stand there");
  ok(!shots.some(s => s.id === "S02.2a") && shots.find(s => s.id === "S02.2c").t0 > pause("N0202_1")[0] && shots.find(s => s.id === "S02.2c").t0 < pause("N0202_1")[1], "S02 has two inserts; the cut to the shadows is inside the pause before: and the seller's friendly");
  ok(E("card-slides").t0 >= s1("N0205_2") && E("card-slides").t0 - s1("N0205_2") < 0.5 && E("card-laid").t > s0("N0205_1") && E("card-laid").t < word("N0205_1", "mechanic"), "the card is laid before the word mechanic and slides back just after didn't");
  ok(Math.abs((E("card-slides-again").t0 - picture.find(p => p.id === "card-neutral").t0) - (E("card-slides").t0 - E("card-laid").t) - (LOCK["card-laid-again"].t - 305)) < 1e-6, "the card's frames in S08 are S02's: laid, then 4.5 s, then the slide");
  ok(E("lights-let-go").t0 > word("N0602_2", "let") - 0.25 && E("lights-let-go").t0 < wordEnd("N0602_2", "run"), "the lights let go on: let them run");
  ok(spoken("N0902").t1 <= v("exposure-0") - 0.5 && spoken("N0803").t1 <= 327.5 - 1 && spoken("N0705").t1 <= 275 - 0.5, "the voice is clear of the exposure opening by half a second, of the two bars of zero by a second, of the levelling by half a second");
  // round 3: the rulings after draft 2, each as something the build can see
  const X_ = id => text.find(t => t.id === id), shot = id => shots.find(s => s.id === id);
  ok(X_("T04").t0 >= s1("N0301_1") && X_("T04").t0 - s1("N0301_1") < 0.5 && X_("T04").t1 <= 107.5 && X_("T03").t1 <= 107.5 && !text.some(t => !t.prop && t.t0 < 120 && t.t1 > 107.5 && t.t0 < 115), "33f, 39: the counter is off the end card until there's only one car has been said, and no type is left on the rewind after its first half second");
  ok(E("credit-rises").t1 - E("credit-rises").t0 === 4 && X_("T03").rise_px_per_s_1080 * 4 === X_("T03").enters.y_1080 - X_("T03").halts.y_1080 && X_("T03b").at_halt.y_1080 - X_("T03").halts.y_1080 === X_("T03").roll.spacing_px_1080 && X_("T22").rise_px_per_s_1080 === X_("T03").rise_px_per_s_1080, "39: the credit roll runs four seconds at one rate before the halt at 90.0, and resumes at that rate");
  ok(onCue(E("car-turns").t, s0("N0201_1")) && E("hand-over").t0 < E("car-turns").t && E("hand-over").t1 - E("hand-over").t0 === 2 && spoken("N0102").t1 <= E("hand-over").t0 - 3, "36: the hand-over is two seconds and the car turns on You've; Look at it ends three seconds or more before it starts");
  ok([1, 2, 3].every(k => onCue(E("group-lights-" + HYP[k].hue).t0, word("N0402_1", ["a", "hidden", "or"][k - 1], k === 1 ? 1 : 0)) && X_("T06" + "efgh"[k]).string === X_("T43" + "abc"[k - 1]).string && onCue(X_("T43" + "abc"[k - 1]).t0, s0("N0904_" + 2 * k))) && E("your-kerb").t0 >= E("group-lights-amber").t1, "33a: each kind of wrong lights as it is named in S04, and its caption returns on its strand as it is named in S09");
  ok(onCue(X_("T41").t0, word("N0503_3", "thirty")) && X_("T41").string === "30" && X_("T41").size_px === X_("T15").size_px && X_("T41").t1 < spoken("N0706").t0, "33b: 30 is shown as about thirty is said, in the readout's size, before Thirty out of a hundred becomes forty-six");
  ok(X_("T42").from === 46 && X_("T42").to === 11 && X_("T42").size_px === X_("T15").size_px && X_("T42").counts.t1 >= word("N0805_1", "eleven") && X_("T42").counts.t1 <= wordEnd("N0805_1", "eleven") && X_("T42").counts.t0 === E("level-3").t0 && X_("T42").counts.t1 === E("level-3").t1, "33c: 46 falls to 11 as a counting figure with the third levelling, in the size of 30 to 46, and arrives inside the word eleven");
  ok(E("stones-pointed-at").t0 > E("stones-laid").t1 && E("counts-go").t <= E("stones-pointed-at").t0 && X_("T07").t1 >= s1("N0403_3") && !text.some(t => t.t0 > E("counts-go").t && t.t0 < s1("N0403_3")), "33d: the stones are complete, and nothing new is on the lot, when That's the line of stones is said; their tag stays through it");
  ok(E("count-against-share").t0 >= s0("N0705_1") && E("count-against-share").t1 === E("level-2").t0, "33e: count against share has a picture that begins on its sentence and runs into the levelling");
  ok(X_("T08b").string === "Ask at how many curbs it would happen." && spoken("N0404").text.endsWith(X_("T08b").string), "34: the rule is printed as it is spoken, curbs");
  ok(E("push-in").t0 - E("tiles-stop").t1 >= 8 && E("push-in").t0 - E("tiles-stop").t1 <= 10 && E("tile-opens").t1 - E("tile-opens").t0 === 2 && E("tile-opens").t0 >= E("tiles-held").t1 && E("tile-opens").t1 <= E("push-in").t0 && E("pull-back-out").t1 <= spoken("N1005").t0 - 1 && spoken("N1005").t1 <= E("all-hundred").t1 && E("pull-back-out").t0 > E("push-in").t1
    && narration.every(l => l.t1 <= E("hundred-held").t0 || l.t0 >= E("push-in").t1), "38: the hundred with eleven warm holds eight to ten seconds before the camera moves, without a voice; one stopped tile opens for two seconds inside the hold; the camera pushes in, pulls back, and the last line of S10 is said over all hundred");
  ok(E("last-black").t - spoken("N1104").t1 >= 2 && !shots.some(s => s.kind === "page") && shots.filter(s => s.kind === "black" && s.t0 > 500 && s.t0 > 540).length === 1 && shot("S12.6").frames >= 4 * FPS && shot("S12.7").frames >= 5 * FPS && X_("T39").size_px <= X_("T40").size_px, "39: the lamp's pool is held two seconds or more after the last line; one black; no page; the delta has four seconds or more and the last picture five; the address is no larger than the attributions");
  ok(shot("S02.6").t0 === 62 && E("end-card").t === 83 && E("keys-let-go").t - s1("N1001_1") <= 0.5 + 1e-9 && shot("S10.2").t0 - E("keys-let-go").t === BAR && spoken("N1002").t0 - shot("S10.2").t0 >= 3, "40: the cut to the keys at 62.0 and the end card at 83.0; the keys of S10 are let go within half a second of the word and the warm door has three seconds before the voice");
  ok(out.shot_plan.approaches.every(a => a.reached.t - a.first_seen.t >= 5 && a.marks.every((m, i, all) => m.t > a.first_seen.t && m.t < a.reached.t && (!i || m.distance_left < all[i - 1].distance_left))) && shots.filter(s => /^S0[4-8]/.test(s.id) && s.kind !== "shotK" && !s.object).every(s => s.camera) && !shots.some(s => /straight down|straight up/i.test(s.what + JSON.stringify(s.camera ?? "")) && !/never|not go on/i.test(JSON.stringify(s.camera ?? "") + s.what)), "32: every lot and river shot of S04 to S08 says where the camera is; each approach closes at one rate from first sight to contact; none looks straight down");
  ok(E("exposure-opens").t0 - E("gate-3-contact").t1 <= 30 && sequences.find(q => q.id === "S10").seconds === 60 + DARK_OUT && sequences.find(q => q.id === "S11").t0 === 502.5, "the dark from the door's end to the opening is thirty seconds or less; S10 has the four bars; S11 and S12 start where they did");
}
const noVoice = ["after-strike", "level-2", "approach", "gate-3-contact", "exposure-opens", "tiles-stop", "tiles-held", "title", "gate-2-contact", "lights-let-go", "years-in-eleven", "shotK-1", "shotK-2", "the-stop"];
const over = noVoice.flatMap(id => narration.filter(l => !(l.t1 <= E(id).t0 + (locked ? 1e-9 : .051) || l.t0 >= E(id).t1 - 1e-9)).map(l => ({ id, line: l.id, by: r3(Math.min(l.t1, E(id).t1) - Math.max(l.t0, E(id).t0)) })))
  .filter(o => !(o.id === "lights-let-go" && o.line === "N0602") && !(o.id === "years-in-eleven" && !locked));   // the lights let go under their own sentence; the script's own N1004 starts on the push's last frame
if (locked) B.over = over; else ok(!over.length, "no narration over the strike's aftermath, the gates, the second levelling, the silence, the door, the exposure, the stopping tiles, the years or the title");
const eventsCount = new Set(text.filter(t => !t.prop).map(t => t.event)).size;
ok(eventsCount < 40, `fewer than forty text events (${eventsCount})`);
ok(text.every(t => t.prop || t.string === null || t.size_px || /^T\d\db$/.test(t.id)), "every set string has a size, or says why not");
ok(quiet.filter(q => q.seconds >= 10).length >= 5, "five passages of ten seconds or more without a voice");
B.eventsCount = eventsCount;
}

/* ------------------------------------------------------- the two builds, and the lock */

LOCKED = false; const PLAN = build(); check(PLAN, false);
LOCKED = true; const B = build(); check(B, true);
const { out } = B;

// What moved: every event whose t, t0 or t1 differs between the two builds. Each must be explained by the table.
const KINDS = ["shots", "text", "picture", "music", "sound"], moved = [], added = [];
const lockFor = (a, b) => Object.values(LOCK).filter(l => l.script === a && l.t === b);
const whatOf = e => e.what ?? e.string ?? "";
for (const kind of KINDS) {
  const before = Object.fromEntries(PLAN[kind].map(e => [e.id, e]));
  for (const e of B[kind]) {
    const p = before[e.id], via = e.via ? [].concat(e.via) : []; delete e.via;
    if (!p) { if (e.src !== "edit" || !e.ruling || !e.why) fails.push(`locked: ${kind} ${e.id} is not in the script and does not say which ruling asked for it`); added.push({ kind, id: e.id, seq: e.seq, t: e.t, t0: e.t0, t1: e.t1, ruling: e.ruling, what: whatOf(e) }); continue; }
    const keys = ["t", "t0", "t1"].filter(k => e[k] !== undefined && e[k] !== p[k]);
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
const REMOVED = { "S02.2a": "the door panel: N0202 is one sentence of 3.6 s and holds two inserts, not three (round 2)", "S11.7": "the second black: the lamp's pool is held to 557.5 and one black follows (jury, editor; ruling 39)", "S12.4": "the page: no interface footage (ruling 39)", "T25": "the page's tag, with the page", "page": "the page", "m-page": "the page's cue: its four bars went to the credit roll, the held figure, the delta and the last picture" };
if (removed.map(r => r.id).sort().join() !== Object.keys(REMOVED).sort().join()) fails.push("locked: the edit removes " + Object.keys(REMOVED).join(", ") + " and nothing else: " + removed.map(r => r.id).join(", "));
for (const q of sequences) if (q.script) moved.push({ kind: "sequences", id: q.id, seq: q.id, keys: ["t0", "t1"].filter(k => q[k] !== q.script[k]), from: q.script, to: { t0: q.t0, t1: q.t1 }, locks: [q.t0 !== q.script.t0 && (q.id === "S09" ? "S09-starts" : "S10-starts"), q.t1 !== q.script.t1 && (q.id === "S08" ? "S09-starts" : "S10-starts")].filter(Boolean) });
const unused = Object.values(LOCK).filter(l => l.t !== l.script && !moved.some(m => m.locks.includes(l.name)));
if (unused.length) fails.push("locked: lock entries that move nothing: " + unused.map(l => l.name).join(", "));

/* ------------------------------------------------------- every silence, and what fills it */
// From the end of one piece of voice to the start of the next (pieces, not lines: a held pause inside a line is
// a silence too). Every one of three seconds or more must be named here, or the build fails: a brisk voice over
// an unexplained silence reads as a dropout. `kind`: "wordless" = a passage the script names as the picture's and
// the orchestra's; "held" = a pause the script holds; "beat" = the picture does one thing and the voice waits for it.
const FILL = {
  "start>N0101_c1": ["wordless", "black, then Shot K's first use; the voice enters half a second after the live shot takes over"],
  "N0101_c1>N0102_c1": ["held", "the seven seconds that belong to the car; the viola begins Theme Q at 11.0"],
  "N0102_c1>N0201_c1": ["wordless", "the look: the camera drifts in under the viola's line; at 21.75 the dusk opens toward paper white and the drawing is found beneath it, the car last, on the next words"],
  "N0202_c1>N0203_c1": ["beat", "the second shadow stops, the arms meet at 33.0 and are held; then the cut to the tag, which turns for a second"],
  "N0203_c1>N0204_c1": ["beat", "the tag turns in front of the row of other tags; the cut; the folder falls, lands and settles"],
  "N0204_c1>N0205_c1": ["beat", "the pages turn on their own; the cut to the card half a second before the line"],
  "N0207_c4>N0208_c1": ["wordless", "the years: snow light, blossom, the long evening begins"],
  "N0208_c1>N0301_c1": ["wordless", "The End sets and stands three seconds; the credits roll four seconds; THE FILM STOPS at 90.0 with the second line cut off by the frame's edge, and nothing moves or sounds for six and a half seconds"],
  "N0302_c2>N0303_c1": ["wordless", "a second and a half of digital zero, then the rewind: five and a half seconds of the first telling running backwards before the voice names where it is going"],
  "N0303_c1>N0401_c1": ["wordless", "Shot K, second use, on the viola's last D; then the first frames of the lift"],
  "N0501_c1>N0502_c1": ["beat", "LISTED 15% UNDER on the turning tag; the cut back to the lot; the plate sets"],
  "N0502_c1>N0503_c1": ["wordless", "the plate goes, the lot waits three seconds, THE STRIKE, and the five seconds after it"],
  "N0504_c1>N0601_c1": ["beat", "the approach to the lamp at a quarter (it began under the line, at 196.96): the camera comes down out of the crane position and arrives close on it at the sequence line"],
  "N0602_c1>N0603_c1": ["wordless", "the lights run downhill and the water levels: clarinet and flute"],
  "N0703_c1>N0704_c1": ["wordless", "the figures go; the last two seconds of the approach; the water meets THE FOLDER GATE: harp chord and one timpani stroke; the camera passes through"],
  "N0705_c1>N0706_c1": ["wordless", "the water levels, thirty to forty-six on the readout: Theme Q in the major, alone with the picture"],
  "N0706_c1>N0707_c1": ["beat", "the keys touch once, unseen, at 291.79, and the grade takes back a trace of warmth"],
  "N0707_c1>N0801_c1": ["wordless", "Shot K, third use, over a held chord; it arrived on: and you stand there"],
  "N0802_c1>N0803_c1": ["beat", "the film stays on the card: the slide ends, and the second shadow shortens and withdraws; the cut to the river with the door far ahead"],
  "N0803_c1>N0804_c1": ["wordless", "the last three seconds of music; two bars of digital zero in which the door grows at the rate it has kept since 317.0; THE DOOR; one bar of its decay with the thread through the slit"],
  "N0902_c1>N0903_c1": ["wordless", "THE EXPOSURE OPENS, and seven seconds of the lit river at forte"],
  "N0905_c1>N0906_c1": ["held", "the verdict's full stop: white water, 89 at the stones for these five seconds, Theme R in the major; the figure goes as the voice returns"],
  "N0906_c1>N1001_c1": ["wordless", "white water and a blue thread; the cut to the keys, which hang for two and a half seconds before the line"],
  "N1001_c1>N1002_c1": ["wordless", "the keys are let go half a second after the word, touch the metal (key sound 3), the tag turns once and lies flat; the cut to the warm door, which has three seconds and the two players before the voice"],
  "N1003_c1>N1004_c1": ["wordless", "the eighty-nine stop; THE HUNDRED WITH ELEVEN WARM, held ten seconds (three still; the years begin in all eleven; one stopped tile opens for two seconds); the push into one house; the shadow enters"],
  "N1004_c2>N1005_c1": ["wordless", "the pull-back: one house becomes a hundred again, eleven warm, while the shadow keeps walking; two seconds on the whole wall before the last line"],
  "N1005_c1>N1101_c1": ["wordless", "the shadow crosses the rest of the wall; its last step leaves the frame at 502.2; black and room tone"],
  "N1101_c3>N1102_c1": ["beat", "the sentence stands whole; its attribution sets at 516.79"],
  "N1102_c1>N1103_c1": ["wordless", "two words left lit; the title and Theme Q complete; Shot K's last use arrives"],
  "N1103_c1>N1104_c1": ["wordless", "dusk goes to night; one lamp's pool is left"],
  "N1104_c1>N1201_c1": ["wordless", "the lamp's pool, held three seconds; black; the roll resumes and comes to rest; the silent figure, until its two lines meet"],
  "N1201_c3>N1201_c4": ["wordless", "cases 04 to 08 of the thirteen, a cut every 1.25 s, the chaconne adding a desk at each"],
  "N1201_c4>end": ["wordless", "cases 10 to 13; the delta, held; the last picture, held"],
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
{ const m = TIMING.misfits.filter(x => !/earliest_start|pause_after/.test(x.kind));
  if (m.length) W("placement-misfits", "src/voice/place.py reports " + m.map(x => `${x.id}: ${x.kind}`).join("; "), "the editor to correct src/edit/placement.json"); }
{ const r2 = B.text.find(t => t.id === "T08b"), words = r2.string.split(" ").length, needs = 1.5 + 0.3 * words, has = r3(r2.t1 - r2.t0);
  if (has < needs) W("rule-line-2", `the second line of the rule (${r2.string}) is on screen ${has} s; the charter's reading time for ${words} words is ${T(needs)} s`, "N0404 to start earlier"); }
// Notes: on the record, not for a ruling. Every hard cut against the words.
const notes = [], cutShots = B.shots.filter(s => /^cut/.test(s.in));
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

out.lock = { clock: CLOCK, placement: "src/edit/placement.json", timing_sha256: TIMING_SHA, words: "src/edit/voice.words.json", changes: "src/events.changes.md", notes_file: "src/edit/EDIT_NOTES.md", events_moved: moved.length, events_removed: removed.map(r => r.id), lock_entries: Object.keys(LOCK).length, warnings, notes };
out.silences = silences.map(s => ({ after: s.key.split(">")[0], before: s.key.split(">")[1], ...span(s.t0, s.t1), seconds: s.seconds, kind: s.fill?.[0], filled_by: s.fill?.[1] }));
out.quiet_script = PLAN.quiet;

/* ------------------------------------------------------------- the record of changes */

const frames = d => { const f = Math.round(d * FPS * 10) / 10; return (f > 0 ? "+" : "") + f; };
const fmt = o => o.t !== undefined ? String(o.t) : [o.t0 ?? "", o.t1 ?? ""].map((x, i) => x === "" ? "" : (i ? "to " : "from ") + x).filter(Boolean).join(" ");
const N = id => B.narration.find(l => l.id === id);
const KEPT = [
  ["Sequence starts", "ten of twelve", "on the bar grid, as ruled. S09 and S10 start four bars earlier (the dark), S10 is four bars longer"],
  ["Shot K", "2.5, 115.0, 300.0, 538.5", `four uses of 120 frames, at the same frames as before. The third arrives in the comma before: and you stand there (N0707 is placed for it, at ${N("N0707").t0})`],
  ["The strike and the two gates", "175.5, 254.5, 332.5", "cued to the music: Theme R closes onto them. The approaches arrive on them"],
  ["The five seconds after the strike", "176.333 to 181.5", "whole: N0503 stays at 181.5"],
  ["The two bars of digital zero", "327.5 to 332.5", `whole: N0803 ends at ${N("N0803").t1}, ${T(327.5 - N("N0803").t1)} s before them. Ruling 40 fills them with the door's approach, not with sound`],
  ["The first two levellings", "220.5 to 227.5, 275.0 to 286.0", "cued to the music and the bar grid"],
  ["The opening of the exposure", `${v("exposure-0")} to ${v("exposure-1")}`, "fourteen seconds from a bar line, as the script; four bars earlier"],
  ["The lights let go", "213.5", "on: let them run (N0602 is placed for it)"],
  ["The stones' first click and Theme R", "142.5", "N0403 starts with them, as the script, although S04 now carries 8.4 s more speech"],
  ["The three Walk aways, the white current, the bloom", `${v("walk-away-1")}, ${v("walk-away-2")}, ${v("walk-away-3")}; ${v("white-current")}; ${v("bloom")}`, "exactly ten seconds earlier than in draft 2, on bar lines: the best-cut passage in the film is not touched"],
  ["The tiles' rhythm", `${v("tiles-divide")}, ${r3(v("tiles-divide") + 1.5)}, ${r3(v("tiles-divide") + 3)}; ${v("tiles-stop-0")} to ${v("tiles-stop-1")}`, `as in draft 2, ten seconds earlier; N1002 ends on the frame they first divide, and N1003 ends ${T(v("tiles-stop-0") - N("N1003").t1)} s before the eighty-nine stop`],
  ["The title, the last Shot K, the night", "532.0, 538.5, 543.5", `the music's; N1102 ends ${T(532 - N("N1102").t1)} s before the title forms`],
  ["The thirteen cases", `${v("cases-0")} and every 1.25 s`, "on the half-bar; each spoken example is placed two frames after the cut to its case"],
];
const dev = B.narration.map(l => l.late_by), earlier = dev.filter(d => d < -0.001).length, later = dev.filter(d => d > 0.001).length;
let md = `# events.json: what the edit lock moved

Written by \`truth/events.build.mjs\`; do not edit. The clock for anything cued to a word is \`${CLOCK}\`, which
\`src/voice/place.py\` builds from the editor's \`src/edit/placement.json\` (director's rulings 18 and 28). Every time below is in
film seconds and on a frame at 24 a second; \`+\` is later than the script. The generator builds the film twice, with the
script's times and with the placed ones, and this file is the difference: an event that is not listed here did not move.
The reasons, sequence by sequence, are in \`src/edit/EDIT_NOTES.md\`.

The voice: ${TIMING.summary.sentences} sentences in ${TIMING.summary.lines} lines (${TIMING.summary.pieces} pieces), ${TIMING.summary.voiced_seconds} s of speech, ${TIMING.summary.words_per_minute_while_speaking} words a minute while speaking. Against the script's plan ${earlier} lines start earlier (the earliest by ${-Math.min(...dev)} s) and ${later} later (the latest by ${Math.max(...dev)} s); ${dev.length - earlier - later} start where the script put them.
The lock: ${Object.keys(LOCK).length} cue rules, ${Object.values(LOCK).filter(l => l.t !== l.script).length} of which change a time; ${moved.length} events moved (${KINDS.map(k => `${moved.filter(m => m.kind === k).length} ${k === "shots" ? "shot boundaries" : k}`).join(", ")}); ${added.length} events added by the rulings after draft 2; ${removed.length} removed (${removed.map(r => r.id).join(", ")}).
Two sequence lines moved, in whole bars: S09 starts at ${sequences[8].t0} (script ${SEQ_SCRIPT[8].t0}) and S10 at ${sequences[9].t0} (script ${SEQ_SCRIPT[9].t0}); S08 is ${sequences[7].seconds} s, S09 ${sequences[8].seconds} s, S10 ${sequences[9].seconds} s. The film is ${TOTAL} s.

## 1. The cue rules

| Rule | Script | Placed | Frames | Cued to | Why |
|---|---|---|---|---|---|
${Object.values(LOCK).map(l => `| ${l.name} | ${l.script} | ${l.t === l.script ? "=" : l.t} | ${l.t === l.script ? "0" : frames(l.t - l.script)} | ${l.cue.replaceAll("|", "/")} | ${l.why} |`).join("\n")}

## 2. Every moved event

| Sequence | List | Event | Script | Locked | Frames | Rule |
|---|---|---|---|---|---|---|
${moved.sort((a, b) => (a.to.t ?? a.to.t0 ?? a.to.t1) - (b.to.t ?? b.to.t0 ?? b.to.t1)).map(m => `| ${m.seq} | ${m.kind} | ${m.id} | ${fmt(m.from)} | ${fmt(m.to)} | ${m.keys.map(k => frames(m.to[k] - m.from[k])).join(", ")} | ${m.locks.join(", ")} |`).join("\n")}

## 3. The narration

Every line: where the script planned it, where the editor placed it, and how long the silence after it is. Cued pieces are listed under their line. All ${B.narration.length} lines and ${TIMING.summary.sentences} sentences are in \`events.json\` under \`narration\`, each with \`script: { t0, t1 }\`.

| Line | Script start | Placed start | Moved | Placed end | Silence after | Words |
|---|---|---|---|---|---|---|
${B.narration.map((l, i) => `| ${l.id} | ${l.script.t0} | ${l.t0 === l.script.t0 ? "=" : l.t0} | ${l.late_by ? (l.late_by > 0 ? "+" : "") + l.late_by : ""} | ${l.t1} | ${r3((B.narration[i + 1]?.t0 ?? TOTAL) - l.t1)} | ${l.text} |` + TIMING.takes.filter(t => t.line === l.id && t.cued).map(t => `\n| ${t.id} |  | ${t.sound_start} |  | ${t.sound_end} |  | ${t.text} |`).join("")).join("\n")}

## 4. Every silence of three seconds or more, and what fills it

From the end of one piece of voice to the start of the next. The build fails if a silence of three seconds or more is not
named in the generator's \`FILL\` table. wordless: a passage the script gives to the picture and the orchestra. held: a pause
the script holds. beat: the picture does one thing and the voice waits for it.

| Sequence | From | To | Seconds | Kind | Filled by |
|---|---|---|---|---|---|
${silences.map(s => `| ${s.seq} | ${s.t0} | ${s.t1} | ${s.seconds} | ${s.fill?.[0]} | ${s.fill?.[1]} |`).join("\n")}

${silences.length} silences, ${T(silences.reduce((a, s) => a + s.seconds, 0))} s in all: ${["wordless", "held", "beat"].map(k => `${silences.filter(s => s.fill?.[0] === k).length} ${k} (${T(silences.filter(s => s.fill?.[0] === k).reduce((a, s) => a + s.seconds, 0))} s)`).join(", ")}. The longest beat is ${Math.max(...silences.filter(s => s.fill?.[0] === "beat").map(s => s.seconds))} s.

## 5. The held silences

| Silence | Script | Locked | What gave way |
|---|---|---|---|
| The end card, halted, before a word | 4.5 s | ${T(s0("N0301_1") - 90)} s | The sentence That's how the day felt, which is cut. |
| After Would you have bought it | 0.7 s | ${T(SENT["N0302_2"].start - SENT["N0302_1"].end)} s | Nothing: the lines are shorter, and the time went to the question. |
| After Keep your answer (digital zero) | 105.3 to 107.0, 1.7 s | ${B.zeros[0].t0} to 107.0, ${B.zeros[0].seconds} s | Nothing. |
| The lot waits before the strike | 172.5 to 175.5, 3 s | ${v("plate-out")} to 175.5, ${T(175.5 - v("plate-out"))} s | Nothing: N0502 starts ${T(N("N0502").late_by)} s later than the script so that the wait is three seconds and not ${T(175.5 - (N("N0502").t1 - N("N0502").late_by) - 0.17)}. |
| After the strike | 176.333 to 181.5, 5.17 s | the same | Nothing. It is protected. |
| Two bars before the door (digital zero) | 327.5 to 332.5, 5 s | the same | Nothing: N0803 ends at ${s1("N0803")}, ${T(327.5 - s1("N0803"))} s before it. |
| After the door | 335.5 to 341.5, 6 s | 335.5 to ${v("level-3-0")}, ${T(v("level-3-0") - 335.5)} s | One bar and a half, to the hundred endings: the blow has ${T(v("level-3-0") - 332.5)} s before a word. |
| The dark, from the door's blow to the opening | 332.5 to 375.0, 42.5 s | 332.5 to ${v("exposure-0")}, ${T(v("exposure-0") - 332.5)} s | Four bars, to the hundred endings. |
| After the eighty-nine stop | 470.0 to 473.0, 3 s | ${v("tiles-stop-1")} to ${v("push-0")}, ${T(v("push-0") - v("tiles-stop-1"))} s before the camera moves | Nothing: it is what the four bars were taken for. |
| The lamp's pool after the last line | 0.9 s | ${T(v("last-black") - s1("N1104_1"))} s | The second black. |
| Before Both are true | 0.8 s | ${T(SENT["N1004_2"].start - SENT["N1004_1"].end)} s | Nothing. |
| After Both are true | 3.27 s | ${T(N("N1005").t0 - s1("N1004"))} s | Nothing. |

## 6. What stayed, and why

| What | Where | Why it did not move |
|---|---|---|
${KEPT.map(k => `| ${k.join(" | ")} |`).join("\n")}

## 7. What the lock could not make true

${warnings.map((w, i) => `${i + 1}. **${w.id}.** ${w.what}.\n   Needs: ${w.ask}.`).join("\n") || "Nothing."}

## 8. Every hard cut against the words (on the record; nothing here needs a ruling)

${notes.map(x => `- ${x}.`).join("\n")}

## 9. Reading time of the type, after the lock

Strings held for less than 1.5 s and 0.3 s a word (the counter and the readout are not read once and are left out; the thirteen case names are a metric montage of 1.25 s by the script).

| String | Words | Held, s | Needs, s | Script held, s |
|---|---|---|---|---|
${reading.filter(x => x.held < x.needs - 1e-9 && !/^T(2[6-9]|3[0-8])[ab]$/.test(x.id)).map(x => `| ${x.id} ${x.string} | ${x.words} | ${x.held} | ${x.needs} | ${x.script_held} |`).join("\n") || "| none | | | | |"}

## 10. Added and removed by the rulings after draft 2

Added (each carries \`src: "edit"\`, its ruling and its reason in \`events.json\`):

| Sequence | List | Event | From | To | Ruling | What |
|---|---|---|---|---|---|---|
${added.map(a => `| ${a.seq} | ${a.kind} | ${a.id} | ${a.t ?? a.t0} | ${a.t1 ?? ""} | ${a.ruling} | ${String(a.what).replaceAll("|", "/")} |`).join("\n")}

Removed:

| List | Event | Script | Why |
|---|---|---|---|
${removed.map(r => `| ${r.kind} | ${r.id} | ${r.t0} to ${r.t1} | ${REMOVED[r.id]} |`).join("\n")}

## 11. The approaches (ruling 32: the approach is the clock)

${B.out.shot_plan.approaches.map(a => `**${a.id}**: ${a.target}. First seen ${a.first_seen.t}, reached ${a.reached.t} (${a.seconds} s). ${a.how}.\n\n| At | Seconds to go | Distance left | Size against first sight | What |\n|---|---|---|---|---|\n${a.marks.map(m => `| ${m.t} | ${m.seconds_to_go} | ${Math.round(m.distance_left * 100)}% | ${m.size_times_first_sight} times | ${m.what} |`).join("\n")}`).join("\n\n")}

The camera of every shot from S04.2 to S09.2 is in \`events.json\` under \`shots[].camera\` and, in prose, in \`src/edit/EDIT_NOTES.md\` (Round 3 shot plan).

## 12. For the other departments

- **The book (kerbA, kerbB, kerbC, credits).** The hand-over is ${B.picture.find(p => p.id === "hand-over").t0} to ${B.picture.find(p => p.id === "hand-over").t1} and the car turns at ${B.picture.find(p => p.id === "car-turns").t}. S02's cuts are ${["cut-cluster", "cut-shadows", "cut-tag", "cut-folder", "cut-card", "cut-keys", "cut-door", "cut-rain", "cut-years", "end-card"].map(k => v(k)).join(", ")}: the last five are one bar earlier. The card's shot is ${T(v("cut-keys") - v("cut-card"))} s in S02 (cut during the drift) and still twelve in S08. The roll: first line from y 1100 at ${v("credit-rises")} at 50 px a second (of 1080) to y 900 at 90.0; second line 190 px under it, cut off by the frame's edge at the halt; both go at 107.5. The counter is at ${v("counter-first")}. S10: keys ${v("S10-starts")}, let go ${v("keys-let-go")}, door ${v("cut-door-again")}, divisions from ${v("tiles-divide")}, stop ${v("tiles-stop-0")} to ${v("tiles-stop-1")}, years in eleven from ${v("tiles-held-1")}, a stopped tile opens ${r3(v("tiles-held-1") + 2.5)} to ${r3(v("tiles-held-1") + 4.5)}, push ${v("push-0")} to ${v("push-ends")}, shadow enters ${v("shadow-enters")}, pull-back ${v("pull-back-0")} to 492.5, all hundred to 502.5. S12: black to 559.5, roll to ${v("credits-out")} (at rest from 567.5), figure ${v("figure-0")} to ${v("cases-0")} (lines meet ${v("figure-3")}), cases from ${v("cases-0")}, delta ${v("delta-0")}, last picture ${v("last-card-0")}. The page is not in the film. The case names are still the page's: ruling 39 asks for plain words, and \`CASES\` in \`truth/events.build.mjs\` is where they go.
- **The lot and the river.** The shot plan is section 11 and \`shots[].camera\`. The groups light at ${v("group-1")}, ${v("group-2")}, ${v("group-3")}, ${v("group-4")} (each kind of wrong on its name), the lift ends at ${v("lift-ends")}, the figure 30 sets at ${B.text.find(t => t.id === "T41").t0}. The third levelling is ${v("level-3-0")} to ${v("level-3-1")} with the readout 46 to 11; the camera stops by ${v("camera-stops")}; the exposure opens ${v("exposure-0")} to ${v("exposure-1")}; every time from there to ${v("S10-starts")} is ten seconds earlier than in draft 2. \`src/timeline.d/river.json\` and \`src/river/check.mjs\` type times that moved.
- **Music.** Four bars are out between ${v("level-3-0")} and ${v("exposure-0")} (the decay after the door is one bar; the three players have ${T(v("S09-starts") - v("level-3-0"))} s; the belief chord pianissimo ${T(v("exposure-0") - v("S09-starts"))} s) and four are added in S10 (the two players alone from ${v("tiles-held-1")} to ${v("push-ends")}, and on under the voice to 502.5). In S02 everything from the keys to the cadence is one bar earlier and the cadence runs seven seconds (${v("end-card")} to 90.0). In S04 the three sections enter on the three names (${v("group-2")}, ${v("group-3")}, ${v("group-4")}). The two players enter on the cut to the warm door, ${v("cut-door-again")}. S12: pizzicato ${T(v("figure-0") - 559.5)} s, the scherzo from ${v("figure-0")}, its D held one bar from ${v("figure-3")}, the chaconne from ${v("cases-0")}, the delta ${v("delta-0")}, the final chord ${v("last-card-0")}. N0102 is one second later (17.0).
- **Sound.** Key sounds at ${v("key-1")}, ${v("key-2")}, ${v("key-3")}. The first digital zero begins at ${B.zeros[0].t0}. Footsteps from ${v("shadow-enters")}. Stone clicks are ${T((v("stones-end") - 142.5) / 20 * FPS)} frames apart. The gate at 254.5 fell 11.8 LU when the voice stopped (jury, editor): it needs a body of sound of its own. The voice stems \`out/vo3/narration.wav\` and \`narration_dry.wav\` are rebuilt.
- **Type.** New: T03b (the second credit line, cut off at the halt), T41 (30), T42 (the readout 46 to 11), T43a to c (the captions on the strands). Changed: the counters read CURBS LIT and LIGHTS LIT (\`truth/lights.mjs\` counterText); the rule's second line reads curbs; the captions of S04 are the short ones; 89 is at 64 px; the address is at 16 px under the attributions; T03 and T04 end at 107.5; T25 is gone.
- **Script.** The body of \`script/shooting-script.md\` describes draft 2. \`truth/check_events.py\` compares the script's own times with the script build and lists what the rulings added.
`;

const json = JSON.stringify(out, null, 1) + "\n", target = path.join(ROOT, "src/events.json"), mdTarget = path.join(ROOT, "src/events.changes.md");
if (fails.length) { console.error(`events.build.mjs: ${fails.length} of ${n} checks FAILED\n  ` + fails.join("\n  ")); process.exit(1); }
if (process.argv.includes("--plan")) { fs.writeSync(1, JSON.stringify(PLAN.out, null, 1) + "\n"); process.exit(0); }   // the script's times, as events.json stood before the lock
if (process.argv.includes("--check")) {
  const same = fs.existsSync(target) && fs.readFileSync(target, "utf8") === json && fs.existsSync(mdTarget) && fs.readFileSync(mdTarget, "utf8") === md;
  console.log(same ? `events.json is current and locked to the voice as placed (${n} checks passed on two builds; ${warnings.length} warnings for the director in src/events.changes.md).` : "events.json is STALE: run node truth/events.build.mjs"); process.exit(same ? 0 : 1);
}
fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, json); fs.writeFileSync(mdTarget, md);
const derived = B.all.filter(e => e.src === "derived").length;
console.log(`events.build.mjs: ${n} checks passed on two builds (script, locked). Wrote ${target} and ${mdTarget}`);
console.log(`  ${sequences.length} sequences, ${B.shots.length} shots, ${B.text.length} strings in ${B.eventsCount} text events (and 1 prop), ${B.picture.length} picture cues, ${B.music.length} music cues, ${B.sound.length} sound cues, ${B.narration.length} lines, ${B.quiet.length} quiet passages, ${silences.length} silences of 3 s or more.`);
console.log(`  Locked to ${out.lock.clock}: ${moved.length} events moved by ${Object.values(LOCK).filter(l => l.t !== l.script).length} cue rules; ${removed.length} shot removed; ${derived} still carry a derived time; the rest are the script's.`);
console.log(`  ${warnings.length} warnings for the director:`); for (const w of warnings) console.log(`   - ${w.id}: ${w.what.slice(0, 150)}${w.what.length > 150 ? "..." : ""}`);
