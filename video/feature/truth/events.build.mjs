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
// THE EDIT LOCK (director's rulings 7 and 18). The film is built twice from the same lines of this file: once
// with the script's times, once with every word-cued time taken from the recorded voice (src/voice/timing.json,
// and src/edit/voice.words.json for the few instants inside a sentence). The table LOCK below is the whole edit:
// a name, the script's time, the rule that gives the recorded time, and why. Nothing else in the file knows the
// difference; an event that uses v("name") follows the voice. The second build is written to src/events.json;
// the difference between the two builds is written to src/events.changes.md, so no move can go unrecorded.
// Sequence starts, the bar grid and everything cued to the music stay where the script put them.
// To re-lock after the voice is recorded or placed again:
//   out/venv/bin/python src/edit/voice_words.py && node truth/events.build.mjs && node src/edit/cutlist.mjs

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
let clock = 0;
const sequences = SEQ_LIST.map(([id, title, seconds]) => { const s = { id, title, seconds, ...span(clock, clock + seconds), bars: Math.round(seconds / BAR) }; clock += seconds; return s; });
const seqOf = t => sequences.find(s => t >= s.t0 - 1e-9 && t < s.t1 - 1e-9)?.id ?? (Math.abs(t - TOTAL) < 1e-9 ? "S12" : null);

/* ------------------------------------------------- the recorded voice, and the lock */

const TIMING_RAW = fs.readFileSync(path.join(ROOT, "src/voice/timing.json"));
const TIMING = JSON.parse(TIMING_RAW), TIMING_SHA = crypto.createHash("sha256").update(TIMING_RAW).digest("hex");
const WORDS = JSON.parse(fs.readFileSync(path.join(ROOT, "src/edit/voice.words.json"), "utf8"));
if (WORDS.timing_sha256 !== TIMING_SHA) { console.error("events.build.mjs: src/edit/voice.words.json was measured from another timing.json. Run: out/venv/bin/python src/edit/voice_words.py"); process.exit(1); }
const SENT = Object.fromEntries(TIMING.sentences.map(s => [s.id, s]));
const need = (x, what) => { if (x === undefined || x === null) throw new Error("events.build.mjs: the lock needs " + what); return x; };
/** Recorded start and end of a sentence (N0904_3) or, with no suffix, of a line's first and last sentence. */
const s0 = id => need(SENT[id] ?? TIMING.lines.find(l => l.id === id), id).start, s1 = id => need(SENT[id] ?? TIMING.lines.find(l => l.id === id), id).end;
/** The k-th pause inside a sentence, [from, to], and the recognised onset of a word in it. */
const pause = (id, k = 0) => need(WORDS.sentences[id]?.pauses[k], `a pause in ${id}`);
const word = (id, w) => need(WORDS.sentences[id]?.words.find(x => x[0].replace(/[^a-z]/gi, "").toLowerCase() === w), `the word ${w} in ${id}`)[1];
/** To a frame. on: the frame the word begins in (the picture is never after its word). after: the first frame not before t. near: the nearest. */
const on = t => Math.floor(t * FPS + 1e-6) / FPS, after = t => Math.ceil(t * FPS - 1e-6) / FPS, near = t => Math.round(t * FPS) / FPS;
const T = t => { const r = Math.round(t * 100) / 100; return Number.isInteger(Math.round(r * 100) / 10) ? r.toFixed(1) : r.toFixed(2); };

const LOCK = {}, FR = 1 / FPS;
/** name, the script's time, the recorded time, the words it is cued to, the rule. */
const L = (name, script, t, cue, why) => { if (LOCK[name]) throw new Error("lock: " + name + " twice"); LOCK[name] = { name, script, t: r3(t), cue, why }; };
let LOCKED = false;
const v = name => { const l = need(LOCK[name], "an entry called " + name); return LOCKED ? l.t : l.script; };

// S02. The first telling. Its cuts were planned between sentences; the sentences run longer than planned.
L("cut-miles", 31.3, on(s0("N0202_2") - 9 * FR), "N0202_2 The miles are low.", "one cut to a sentence: the picture leads its sentence by nine frames, in the middle of the 0.8 s the voice leaves between the two");
L("cut-seller", 33.7, on(s0("N0202_3") - 9 * FR), "N0202_3 The seller is friendly.", "one cut to a sentence: nine frames ahead of it, clear of low. by ten");
L("cut-tag", 35.5, after(s1("N0202_3") + 0.1), "N0202_3 The seller is friendly.", "the script cuts 0.1 s after the line; the line now ends at " + T(s1("N0202_3")) + ", and a cut at 35.5 would fall inside friendly");
L("cut-card", 52.0, after(s1("N0204_3") + 0.1), "N0204_3 Somebody cared for this car.", "the first frame 0.1 s after the line, which now ends at " + T(s1("N0204_3")) + "; a cut at 52.0 would fall inside the sentence");
L("card-laid", 53.0, LOCK["cut-card"].t + 1.0, "N0205_1 You ask to take it to your own mechanic.", "one second into its shot, as the script: the whole card shot moves with its cut, 21 frames");
L("card-slide-0", 57.5, LOCK["card-laid"].t + 4.5, "N0205_2 The seller would rather you did not.", "4.5 s after the card is laid: the shot is one piece of film, reused in S08, and moves whole");
L("card-slide-1", 59.5, LOCK["card-slide-0"].t + 2.0, "N0205_2, N0205_3", "the slide is two seconds; the camera drifts off from here");
L("cut-rain", 73.0, after(s1("N0207_2") + 0.1), "N0207_2 You park it outside your door. / N0207_3 You drive it to work in the rain.", "door was still being said at 73.0 (the piece ends at " + T(s1("N0207_2")) + "); the cut and the rain sound go to the gap before the rain is named at " + T(s0("N0207_3")));
// S03.
L("zero-1", 105.3, after(s1("N0302_2") + 0.02), "N0302_2 Keep your answer.", "the silence begins where the line ends, as the script (0.02 s after); the line ends earlier than planned, so the zero is longer, not shorter");
// S04. The line that names the kinds starts late; the line with the number and the rule start later still.
L("group-1", 130.5, on(s0("N0402_1") - 0.5), "N0402_1 Fifty-five are sound cars at a fair price.", "the blue group lights half a second before Fifty-five, as the script; N0401 is still speaking at 130.5");
L("group-2", 132.5, LOCK["group-1"].t + 2, "N0402", "two seconds a group, from the left");
L("group-3", 134.5, LOCK["group-1"].t + 4, "N0402", "two seconds a group, from the left");
L("group-4", 136.5, LOCK["group-1"].t + 6, "N0402_2 The rest have something wrong.", "two seconds a group; all four are lit before the last of them is called wrong");
L("groups-end", 138.5, LOCK["group-1"].t + 8, "N0402", "eight seconds for the four groups");
L("your-kerb-in", 137.5, Math.max(LOCK["groups-end"].t, near(s0("N0402_3") + 0.21)), "N0402_3 You are at one of these curbs, and you do not know which.", "0.21 s into its sentence, as the script, and not before the last group has lit");
L("your-kerb-out", 141.5, near(s1("N0402_3") - 0.24), "N0402_3", "it goes just before the sentence ends, as the script");
L("names-fade", 142.0, after(s1("N0402_3") + 0.26), "N0402_3", "0.26 s after the line that needed the names, as the script");
L("stones-end", 146.5, on(s0("N0403_2") - FR), "N0403_2 Eighty-five in a hundred, to buy or to leave.", "the last stone lands on the frame before the number is spoken, clear of the word. The first stone stays at 142.5 with Theme R, so the twenty are laid a little slower");
L("counts-go", 150.0, near(s1("N0403_2") + 0.39), "N0403_2", "the counts and the tag go 0.39 s after the line, as the script; the line now ends at " + T(s1("N0403_2")));
L("rule-shot", 150.5, on(s0("N0404_1")), "N0404_1 There is one rule.", "the script's item begins with the line");
L("rule-line-1", 152.8, on(s0("N0404_2")), "N0404_2 Do not ask what it means.", "the printed words set on the frame the spoken words begin");
L("rule-line-2", 155.8, on(s0("N0404_3")), "N0404_3 Ask at how many curbs it would happen.", "the printed words set on the frame the spoken words begin");
// S05.
L("listed", 160.5, on(s0("N0501_1")), "N0501_1 First, the price.", "set with the start of the line");
L("plate-out", 172.5, after(s1("N0502_3") + 0.17), "N0502_3 With something wrong, more than half.", "the plate carries the figures being spoken and stays 0.17 s past the line, as the script; the line now ends at " + T(s1("N0502_3")));
L("blue-pulse", 188.5, on(s0("N0503_4")), "N0503_4 Eleven of them are sound.", "the pulse is on the frame the sentence begins");
L("move-in", 196.5, near(s1("N0504_2") + 0.37), "N0504_2 Luck is eleven of these curbs.", "the move begins 0.37 s after eleven of these curbs, as the script, and before the other twenty-six");
// S06.
L("counter-runs", 211.5, on(s0("N0602_2")), "N0602_2 Ten thousand.", "the counter begins to run on the frame Ten thousand begins, and lands as the word ends");
L("alone-1-0", 215.8, after(s1("N0602_3")), "N0602_3 ... and find their level.", "the passage alone begins where the voice stops");
L("alone-1-1", 226.0, on(s0("N0603_1")), "N0603_1 You know more than you did, and you are less sure.", "and ends where it begins again: still ten seconds");
// S07.
L("cut-river-2", 236.0, near((pause("N0702_2")[0] + pause("N0702_2")[1]) / 2), "N0702_2 Notice that you wanted it, | and ask anyway.", "236.0 falls inside wanted. The cut goes to the comma, so the river arrives on: and ask anyway");
L("figures-out", 254.0, after(s1("N0703_3") + 0.23), "N0703_3 Of the others, about one in three.", "the figures stay 0.23 s past the line that reads them, as the script");
L("key-2", 289.8, near((s1("N0706_1") + s0("N0707_1")) / 2), "between N0706 ... becomes forty-six. and N0707 Forty-six is not enough to buy.", "forty-six now ends at " + T(s1("N0706_1")) + "; at 289.8 the keys would touch on the tail of the word. They go to the middle of the pause");
L("warmth-0", 290.0, near(LOCK["key-2"].t + 0.2), "the key sound", "the warmth answers the keys 0.2 s later, as the script");
L("warmth-1", 294.0, LOCK["warmth-0"].t + 4, "the key sound", "four seconds");
L("declines", 291.0, on(s0("N0707_1")), "N0707_1 Forty-six is not enough to buy.", "the harmony declines to close as the line begins");
L("readout-out", 296.0, after(s1("N0707_2") + 0.1), "N0707_2 It is not enough to leave.", "46 is what both sentences are about: it stays until the second has been said, and goes in the breath before the uncomfortable place");
// S08. The same frames as S02's card; here their place is fixed by the end of Then the small thing.
L("card-laid-again", 307.0, after(s1("N0801_1") + 0.04), "N0801_1 Then the small thing.", "the card is heard alone: it is laid on the first frame after the line, not under its last word (the line ends at " + T(s1("N0801_1")) + ")");
L("card-slide-again-0", 311.5, LOCK["card-laid-again"].t + 4.5, "N0802_2 The seller would rather you did not.", "the same frames as S02: 4.5 s after the card is laid. It now begins with its sentence (" + T(s0("N0802_2")) + ")");
L("card-slide-again-1", 313.5, LOCK["card-slide-again-0"].t + 2.0, "N0802_2", "two seconds; the second shadow withdraws from here");
// S09.
L("walk-away-1", 413.5, on(s0("N0904_3")), "N0904_3 Walk away. (first)", "the strand begins to turn on the frame the words begin");
L("walk-away-2", 416.7, on(s0("N0904_5")), "N0904_5 Walk away. (second)", "the strand begins to turn on the frame the words begin");
L("walk-away-3", 419.9, on(s0("N0904_7")), "N0904_7 Walk away. (third)", "the strand begins to turn on the frame the words begin");
L("eighty-nine-in", 427.0, on(s0("N0905_3") - 0.09), "N0905_3 Eighty-nine in a hundred.", "the figure is set 0.09 s before it is said, as the script: within two or three frames, never on the same one");
L("eighty-nine-out", 434.0, LOCK["eighty-nine-in"].t + 7, "N0905_3, N0906_1", "held seven seconds, as the script");
// S11.
L("holmes-1", 508.4, on(s0("N1101_2")), "N1101_2 when you have eliminated the impossible,", "each line of type arrives on the frame its phrase begins");
L("holmes-2", 511.8, on(s0("N1101_3")), "N1101_3 whatever remains,", "each line of type arrives on the frame its phrase begins; the horn begins Theme Q here");
L("holmes-3", 514.1, on(s0("N1101_4")), "N1101_4 however improbable,", "each line of type arrives on the frame its phrase begins");
L("holmes-4", 516.4, on(s0("N1101_5")), "N1101_5 must be the truth.", "each line of type arrives on the frame its phrase begins");
L("wave-1", 521.5, on(word("N1102_1", "ruled")), "N1102_1 ... ruled out. (the word ruled, recognised)", "the wave begins on the frame the words begin");
L("wave-2", 525.0, on(pause("N1102_2")[1]), "N1102_2 Each lost lights, | and none lost them all. (the end of the pause before none)", "the wave begins on the frame the words begin");
L("wave-3", 528.0, on(word("N1102_3", "not")), "N1102_3 ... not the truth. (the word not, recognised)", "the wave begins on the frame the words begin");

function build() {
/* ------------------------------------------------------------------- shots */
// The script's numbered VISUAL items. `in` says how the picture arrives: "cut" (the script says so), "cut?" (a cut is
// implied, not stated), "continuous" (no cut). A beat's picture holds until the next beat begins.

const K = "Shot K";
const S = (id, t0, t1, how, kind, what, extra = {}) => ({ id, seq: id.slice(0, 3), ...span(t0, t1), in: how, kind, what, ...extra });
const shots = [
  S("S01.1", 0, 2.5, "start", "black", `Black, ${BLACK}`),
  S("S01.2", 2.5, 7.5, "cut", "shotK", "Shot K, first use", { shotK: 1 }),
  S("S01.3", 7.5, 22.5, "continuous", "kerb-live", "Live continuation matched to Shot K's last frame; from 15.0 the camera drifts in and the dusk gives way to low sun; warm by 22.5"),
  S("S02.1", 22.5, 29.0, "continuous", "first-telling", "The car in low sun, camera round the front quarter; your shadow"),
  S("S02.2a", 29.0, v("cut-miles"), "cut", "first-telling", "A door panel with the sky in it"),
  S("S02.2b", v("cut-miles"), v("cut-seller"), "cut", "first-telling", "The instrument cluster, soft"),
  S("S02.2c", v("cut-seller"), v("cut-tag"), "cut", "first-telling", "The pavement: the second shadow comes in and stops beside yours"),
  S("S02.3", v("cut-tag"), 43.5, "cut?", "object-tag", "The price tag, macro, turning on its string", { object: "tag" }),
  S("S02.4", 43.5, v("cut-card"), "cut?", "object-folder", "The folder set on the bonnet; pages turn", { object: "folder" }),
  S("S02.5", v("cut-card"), 64.5, "cut?", "object-card", `The card laid on the folder at ${T(v("card-laid"))}; slides back ${T(v("card-slide-0"))} to ${T(v("card-slide-1"))}; camera drifts off from ${T(v("card-slide-1"))}`, { object: "card" }),
  S("S02.6", 64.5, 69.0, "cut?", "keys", "The keys, first time, on the string of a blank tag"),
  S("S02.7a", 69.0, v("cut-rain"), "cut", "door", "The door: the car outside a front door at dusk, one window lit"),
  S("S02.7b", v("cut-rain"), 76.5, "cut", "rain", "The rain: windscreen from inside"),
  S("S02.7c", 76.5, 85.5, "cut", "years", "The years: the door framing through four seasons, slow dissolves"),
  S("S02.8", 85.5, 90.0, "cut?", "end-card", "The end card on the warm ground; the credit line rises from 88.5"),
  S("S03.1", 90.0, 92.5, "continuous", "end-card", "The credit line halts at y 900. Nothing moves and nothing sounds"),
  S("S03.2", 92.5, 94.5, "continuous", "end-card", "The counter appears, alone for two seconds"),
  S("S03.3", 94.5, 107.0, "continuous", "end-card", "The end card holds, static and warm"),
  S("S03.4", 107.0, 115.0, "cut?", "rewind", "S02 read backwards, 67.5 s in 8 s, frames averaged; grade drains to neutral", { reverse_of: "S02", source_t0: 22.5, source_t1: 90.0, source_frames_per_frame: round(67.5 / 8, 4) }),
  S("S04.1", 115.0, 120.0, "cut", "shotK", "Shot K, second use", { shotK: 2 }),
  S("S04.2", 120.0, 128.5, "continuous", "lot", "Lift and pull back to straight down: the lot of a hundred. Exposure locks"),
  S("S04.3", v("group-1"), 142.5, "continuous", "lot", `The lamps take colour group by group, ${T(v("group-1"))} to ${T(v("groups-end"))}; counts and names; your kerb framed ${T(v("your-kerb-in"))} to ${T(v("your-kerb-out"))}`),
  S("S04.4", 142.5, v("rule-shot"), "continuous", "lot", `The stones are laid, 142.5 to ${T(v("stones-end"))}; the tag to ${T(v("counts-go"))}`),
  S("S04.5", v("rule-shot"), 160.0, "continuous", "lot", "The rule sets in type as it is spoken"),
  S("S05.1", 160.0, 163.5, "cut", "object-tag", "The price tag from S02, regraded neutral", { object: "tag", reuse_of: "S02.3", grade: "neutral" }),
  S("S05.2", 163.5, 175.5, "cut", "lot", `The lot from above, unchanged; the plate 165.0 to ${T(v("plate-out"))}; ${LOCKED ? T(175.5 - v("plate-out")) + " seconds" : "three seconds"} of waiting`),
  S("S05.3", 175.5, 176.3, "continuous", "lot", "The strike: the lamps go out in 20 frames"),
  S("S05.4", 176.3, 181.5, "continuous", "lot", "Five seconds in which nothing moves and nothing is said"),
  S("S05.5", 181.5, v("move-in"), "continuous", "lot", `Still the lot; the eleven blue lamps pulse once at ${T(v("blue-pulse"))}`),
  S("S05.6", v("move-in"), 202.5, "continuous", "lot", "Slow move in on the lamp at quarter brightness"),
  S("S06.1", 202.5, 206.5, "continuous", "lot", "Close on the quarter lamp"),
  S("S06.2", 206.5, 213.5, "continuous", "lot", "Pull back straight up: each lamp resolves into a hundred lights"),
  S("S06.3", 213.5, 220.5, "continuous", "river", "The lit lights let go and run downstream; the embers leave by the top"),
  S("S06.4", 220.5, 227.5, "continuous", "river", "The water levels"),
  S("S06.5", 227.5, 230.0, "continuous", "river", "Hold on the levelled river"),
  S("S07.1", 230.0, v("cut-river-2"), "cut", "object-folder", "The folder from S02, regraded neutral", { object: "folder", reuse_of: "S02.4", grade: "neutral" }),
  S("S07.2", v("cut-river-2"), 254.5, "cut", "river", `The river, travelling; the paper weir ahead; figures at the openings 245.0 to ${T(v("figures-out"))}`),
  S("S07.3", 254.5, 260.0, "continuous", "river", "The water meets the gate"),
  S("S07.4", 260.0, 275.0, "continuous", "river", "Below the gate, before it levels"),
  S("S07.5", 275.0, 286.0, "continuous", "river", "The water levels, no cut, no voice; the readout rides the blue edge"),
  S("S07.6", 286.0, 300.0, "continuous", "river", `Wide and blue on the left, dim; the keys heard at ${T(v("key-2"))}; a trace of warmth from ${T(v("warmth-0"))}`),
  S("S07.7", 300.0, 305.0, "cut", "shotK", "Shot K, third use", { shotK: 3 }),
  S("S08.1", 305.0, 317.0, "cut", "object-card", "The card from S02, regraded neutral; the film stays; the second shadow withdraws", { object: "card", reuse_of: "S02.5", grade: "neutral" }),
  S("S08.2", 317.0, 327.5, "cut", "river", "The river, travelling; the workshop door ahead"),
  S("S08.3", 327.5, 332.5, "continuous", "river", "Two bars: the water approaches the door. Nothing sounds"),
  S("S08.4", 332.5, 335.5, "continuous", "river", "The water meets the door"),
  S("S08.5", 335.5, 341.5, "continuous", "river", "The dark; the thread through the slit"),
  S("S08.6", 341.5, 352.5, "continuous", "river", "The water levels; no readouts"),
  S("S08.7", 352.5, 357.5, "continuous", "river", "Hold, in the dark"),
  S("S09.1", 357.5, 375.0, "continuous", "river", "The river at locked exposure, nearly black; the camera has stopped by 366.0"),
  S("S09.2", 375.0, 389.0, "continuous", "river", "Exposure opens and the camera comes down to 35 degrees"),
  S("S09.3", 389.0, 408.5, "continuous", "river-low", "Hold the low view; the ONE HALF rule 394.5 to 407.5"),
  S("S09.4", 408.5, 421.5, "continuous", "river-low", "The three strands give up their hue, one at a time"),
  S("S09.5", 421.5, 430.0, "continuous", "river-low", "One warm white current; the bloom; 89 at the stones"),
  S("S09.6", 430.0, 442.5, "continuous", "river-low", "Hold: white water and a blue thread"),
  S("S10.1", 442.5, 452.5, "cut", "keys", "The keys, third time, neutral dusk; the string let go at 449.0"),
  S("S10.2", 452.5, 461.0, "cut", "door-tiles", "The door from S02 in its warm grade, full frame; divides from 456.5", { reuse_of: "S02.7a", grade: "own warm" }),
  S("S10.3", 467.5, 473.0, "continuous", "door-tiles", "Eighty-nine tiles stop, 467.5 to 470.0; then three seconds in which nothing changes"),
  S("S10.4", 473.0, 486.5, "continuous", "door-tiles", "The years go on in the eleven warm tiles; the camera pushes toward one"),
  S("S10.5", 484.0, 502.5, "continuous", "door-tiles", "One long shadow walks from right to left across the foot of the frame", { overlaps: "S10.4" }),
  S("S11.1", 502.5, 505.0, "cut", "black", `Black, ${BLACK}. Room tone`),
  S("S11.2", 505.0, 519.5, "continuous", "type", "The sentence sets, four lines, each with its spoken phrase"),
  S("S11.3", 519.5, 532.0, "continuous", "type", "A gate's shadow passes down the type; three waves go to embers"),
  S("S11.4", 532.0, 538.5, "continuous", "type", "The two words move to centre and grow; the title stands"),
  S("S11.5", 538.5, 543.5, "cut", "shotK", "Shot K, fourth and last use", { shotK: 4 }),
  S("S11.6", 543.5, 555.5, "continuous", "kerb-live", "Live continuation: dusk to night over seven seconds; one lamp's pool on black from 550.5"),
  S("S11.7", 555.5, 557.5, "cut", "black", `Black, ${BLACK}`),
  S("S12.1", 557.5, 559.5, "continuous", "black", "Black, with the street bed"),
  S("S12.2", 559.5, 566.0, "cut?", "credits", `Ground ${GROUND}; the halted credit finishes its rise`),
  S("S12.3", 566.0, 573.5, "cut?", "figure", "The silent figure: two paths of the blue edge"),
  S("S12.4", 573.5, 583.5, "cut?", "page", "The real page, captured, lit as an object; scrolls once"),
  S("S12.5", 583.5, 599.75, "cut", "cases", "The thirteen cases, one every half bar"),
  S("S12.6", 599.75, 601.0, "continuous", "cases", "The thirteen rivers stand as one delta and fall to the ground colour from the left"),
  S("S12.7", 601.0, 605.0, "cut?", "last-card", "The address, the rule in four hues, the attributions; fade over the last twelve frames"),
];
const SHOT_K = shots.filter(s => s.shotK).map(s => ({ use: s.shotK, shot: s.id, t0: s.t0, t1: s.t1, f0: s.f0, f1: s.f1, frames: s.frames }));

/* -------------------------------------------------------------------- text */
// role: judgement = Bodoni Moda italic; statement = Hanken Grotesk; measurement = Spline Sans Mono (rule 10).
// `event` groups strings that arrive as one thing; the director's limit (fewer than forty) counts those.

const FONT = { judgement: "Bodoni Moda italic", statement: "Hanken Grotesk", measurement: "Spline Sans Mono" };
const text = [];
const X = (id, event, string, role, size, colour, t0, t1, where, extra = {}) => { const e = { id, event, seq: seqOf(t0), string, role, font: FONT[role], size_px: size, colour, ...span(t0, t1), where, src: "script", ...extra }; text.push(e); return e; };
const D = why => ({ src: "derived", why });

X("T01", "E01", "MECHANIC", "measurement", null, "#101317 on white", v("card-laid"), 64.5, "printed on the card, a prop inside the picture", { prop: true, also: "the same frames return in the rewind (S03) and at 305.0 to 317.0 (S08)", note: "not a type event; size is the prop's" });
X("T02", "E02", "The End", "judgement", 150, INK, 85.5, 107.5, "centred on the warm ground", { note: "stands alone for three seconds; gone in the first half second of the rewind" });
X("T03", "E03", "CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON", "measurement", 24, PALE, 88.5, 115.0, "rises from the bottom edge at 120 px a second (of 1080); halts at 90.0", { capitals: true, halts: { ...at(90.0), ...Y(900) }, rise_px_per_s_1080: 120, dims: { ...span(107.0, 115.0), colour: DIM }, note: "cuts out with the picture at 115.0" });
X("T04", "E04", COUNTERS[0], "measurement", 24, GREY, 92.5, 115.0, "lower right", { counter: true, lit: 1, of: 1 });
X("T05", "E05", COUNTERS[1], "measurement", 24, GREY, 128.5, 175.5, "lower right", { counter: true, lit: 100, of: 100, hidden: [span(160.0, 163.5)], ...D("the script gives the counter in shot S04.2 without an instant; set at the end of the lift, when the lot is whole. Hidden over the full-frame tag: the counter belongs to the lot and the river") });
const groupAt = [v("group-1"), v("group-2"), v("group-3"), v("group-4")];
HYP.forEach((h, i) => {
  X(`T06${"abcd"[i]}`, "E06", String(HUNDRED[0].whole[i]), "measurement", 64, hue[i], groupAt[i], v("counts-go"), `above the ${h.hue} group`, { kind: i, ...D("eight seconds for four groups, from the left: one every two seconds") });
  X(`T06${"efgh"[i]}`, "E06", h.name, "statement", 32, INK, groupAt[i], v("names-fade"), `below the ${h.hue} group`, { kind: i, ...D("with its count") });
});
X("T07", "E07", `ENOUGH TO ACT ${BAR_PCT}`, "measurement", 22, TAG, v("stones-end"), v("counts-go"), `at the foot of the stones, x ${STONES.x}`);
X("T08a", "E08", "Do not ask what it means.", "judgement", 72, INK, v("rule-line-1"), 160.0, "centred, first of two lines, on a soft ground-colour falloff", { spoken_in: "N0404", note: "the printed words are the spoken words" });
X("T08b", "E08", "Ask at how many kerbs it would happen.", "judgement", 72, INK, v("rule-line-2"), 160.0, "centred, second of two lines", { spoken_in: "N0404", note: "set as kerbs; the voice file spells it curbs" });
X("T09", "E09", "LISTED 15% UNDER", "measurement", 26, INK, v("listed"), 163.5, "lower third, over the tag", D("the script says now, and not before, within 160.0 to 163.5; set with the start of N0501"));
X("T10a", "E10", GATES[0].figures.join("  "), "measurement", 24, "each figure in its group's hue", 165.0, v("plate-out"), "the plate, above the four groups", { figures: GATES[0].figures, colours: hue });
X("T10b", "E10", "HOW OFTEN THE PRICE IS THIS LOW", "measurement", 16, TAG, 165.0, v("plate-out"), "under the plate");
X("T11", "E11", COUNTERS[2], "measurement", 24, GREY, 176.3, v("counter-runs"), "lower right", { counter: true, lit: HUNDRED[1].left, of: 100, note: "during the strike, 175.5 to 176.3, the counter shows the number of lamps lit on that frame" });
X("T12", "E12", COUNTERS[3], "measurement", 24, GREY, v("counter-runs"), 254.5, "lower right", { counter: true, lit: LIT[1], of: 10000, runs_in: { ...span(v("counter-runs"), r3(v("counter-runs") + 18 / FPS)), from: COUNTERS[2] }, hidden: [span(230.0, 236.0)], note: "runs from 37 OF 100 in 18 frames, on Ten thousand" });
GATES[1].figures.forEach((fig, i) => X(`T13${"abcd"[i]}`, "E13", fig, "measurement", 22, hue[i], 245.0, v("figures-out"), `on the paper beside the ${HYP[i].hue} opening`, { kind: i }));
X("T14", "E14", COUNTERS[4], "measurement", 24, GREY, 260.0, 332.5, "lower right", { counter: true, lit: LIT[2], of: 10000, hidden: [span(300.0, 317.0)], note: "during the gate, 254.5 to 260.0, the counter shows the lights lit on that frame; hidden over Shot K and the card" });
X("T15", "E15", `${STAGE_PCT[1][0]}`, "measurement", 64, hue[0], 275.0, v("readout-out"), "rides the blue edge; exposed with the frame", { readout: true, from: STAGE_PCT[1][0], to: STAGE_PCT[2][0], counts: span(275.0, 286.0), final_string: `${STAGE_PCT[2][0]}`, note: `the whole percent of the blue strand's share of the valley on that frame; stops on the frame of the harp chord at 286.0; holds to ${T(v("readout-out"))}` });
X("T16", "E16", COUNTERS[5], "measurement", 24, GREY, 335.5, 375.0, "lower right; exposed with the frame", { counter: true, lit: LIT[3], of: 10000, note: "during the door, 332.5 to 335.5, the counter shows the lights lit on that frame" });
X("T17", "E17", "ONE HALF", "measurement", 22, INK, 394.5, 407.5, `tag on a thin ink rule across the water at the middle of the valley, x ${FRAME.W / 2}`);
X("T18", "E18", `${Math.round((1 - STAGE[3][0]) * 100)}`, "measurement", 40, INK, v("eighty-nine-in"), v("eighty-nine-out"), `at the stones, x ${STONES.x}, where the white water crosses them`);
const HOLMES = [["When you have eliminated the impossible", v("holmes-1")], ["whatever remains,", v("holmes-2")], ["however improbable,", v("holmes-3")], ["must be the truth.", v("holmes-4")]];
HOLMES.forEach(([s, t], i) => X(`T19${"abcd"[i]}`, "E19", s, "judgement", 64, INK, t, 532.0, `line ${i + 1} of four, broken by sense`, { spoken_in: "N1101" }));
X("T20", "E20", "ARTHUR CONAN DOYLE \u00b7 THE SIGN OF THE FOUR \u00b7 1890", "measurement", 22, GREY, 518.5, 532.0, "below the sentence", { capitals: true, note: `goes to ember with the last wave, ${T(v("wave-3"))}` });
X("T21", "E21", "What Remains", "judgement", 160, INK, 532.0, 538.5, "centre: the two lit words move to centre and grow; the title stands once", { note: "formed from the lit words whatever remains; out by 538.5. The script does not say how whatever becomes What: a question for the titles department" });
const creditStops = 559.5 + (900 - 500) / 120;
X("T22", "E22", "CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON", "measurement", 24, `${DIM} brightening to ${PALE}`, 559.5, 565.5, "re-enters at y 900 where it halted and finishes its rise to y 500", { capitals: true, from: Y(900), to: Y(500), rise_px_per_s_1080: 120, stops: { t: r3(creditStops), f: fr(creditStops), src: "derived", why: "400 px at 120 px a second" } });
X("T23", "E22", "DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE", "measurement", 24, GREY, r3(creditStops), 565.5, "under the first credit", { capitals: true, at: Y(560), ...D("the script gives no instant; set when the first credit comes to rest") });
X("T24", "E23", "ASSUMED: FOR EACH KIND OF CAR, HOW OFTEN A CLUE APPEARS DOES NOT DEPEND ON THE OTHER CLUES", "measurement", 18, GREY, 566.0, 573.5, "lower left, under the figure");
X("T25", "E24", "THE PAGE", "measurement", 22, INK, 573.5, 583.5, "lower left", { note: "the script gives no colour for this tag; ink assumed" });
const CASES = ["Bank text scam", "DNA match", "Screening test", "K2-18b life", "Amelia Earhart", "Rookie quarterback", "Silent recruiter", "Layoffs", "Quiet friend", "Government shutdown", "Walnut headline", "AI essay", "El Nino"];
CASES.forEach((name, i) => { const t0 = 583.5 + i * BAR / 2, n = String(i + 1).padStart(2, "0");
  X(`T${26 + i}a`, `E${25 + i}`, name, "statement", 46, INK, t0, t0 + BAR / 2, "lower left", { case: i + 1 });
  X(`T${26 + i}b`, `E${25 + i}`, n, "measurement", null, INK, t0, t0 + BAR / 2, "lower left, with the name", { case: i + 1, note: "the script gives no size for the index" }); });
X("T39", "E38", "github.com/apollostream/what-remains", "measurement", 34, INK, 601.0, 605.0, "the last card", { fade: { ...span(605.0 - 12 / FPS, 605.0), to: BLACK } });
X("T40", "E38", null, "measurement", 16, GREY, 601.0, 605.0, "below the address", { string_from: "samples/MANIFEST.tsv at build time: the attributions the sample licences require" });

/* ----------------------------------------------------------------- picture */

const picture = [];
const P = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; picture.push(e); return e; };
const strikeEnd = 175.5 + 20 / FPS;

P("shotK-1", 2.5, 7.5, "Shot K, first use, the same 120 frames", { shotK: 1 });
P("drift-in", 15.0, 22.5, "the camera drifts toward the car at walking pace; dusk gives way to low sun; warm by 22.5");
P("card-laid", v("card-laid"), null, "the card is laid on the folder");
P("card-slides", v("card-slide-0"), v("card-slide-1"), "a shadow crosses the bonnet from the right and the card slides back about a hand's width");
P("keys-received", 64.5, 69.0, "the keys come down into frame on a string and hang there turning");
[["leaves", 76.5], ["snow light", 78.75], ["blossom", 81.0], ["long evening", 83.25]].forEach(([s, t], i) => P(`season-${i + 1}`, t, t + 2.25, `the years: ${s}`, D("nine seconds through four seasons, a little over two seconds each: 2.25 s apiece")));
P("end-card", 85.5, null, "The End appears; the D major cadence begins");
P("credit-rises", 88.5, 90.0, "the first credit line rises from the bottom edge at 120 px a second");
P("the-stop", 90.0, 92.5, "THE FILM STOPS. The credit halts at y 900; nothing moves and nothing sounds", { stop: true, ...Y(900) });
P("counter-first", 92.5, 94.5, "the counter appears for the first time and has two seconds alone", { string: COUNTERS[0] });
P("rewind", 107.0, 115.0, "the first telling runs backwards; the grade drains from amber-rose to neutral; The End is gone by 107.5", { grade: { from: "amber-rose", to: "neutral" } });
P("shotK-2", 115.0, 120.0, "Shot K, second use, forwards, exact", { shotK: 2 });
P("lift", 120.0, 128.5, "the camera lifts and pulls back until it looks straight down on a hundred kerbs");
P("exposure-locks", 128.5, null, "exposure locks, for the next four minutes", { light: 1, note: "rule 4 says locked from the first frame of S04; shot S04.2 says it locks here. Either way it is fixed from 128.5 to 375.0" });
HYP.forEach((h, i) => P(`group-lights-${h.hue}`, groupAt[i], groupAt[i] + 2, `the ${h.hue} lamps take colour: ${LAMP_PICTURE[i].lamps} lamps, ${LAMP_PICTURE[i].lamps / 5} columns`, { kind: i, lamps: LAMP_PICTURE[i].lamps, ...D("130.5 to 138.5 in four equal steps from the left") }));
P("your-kerb", v("your-kerb-in"), v("your-kerb-out"), "one cell in the blue group carries a thin ink frame", { lamp: YOU_LAMP, col: LAMPS[YOU_LAMP].col, row: LAMPS[YOU_LAMP].row });
P("names-fade", v("names-fade"), null, "the four names fade; the counts stay");
P("stones-laid", 142.5, v("stones-end"), "the stones are laid down the lot from top to bottom, twenty groups, finishing as the voice reaches the number", { x: STONES.x, groups: STONES.groups });
P("counts-go", v("counts-go"), null, "the four counts and the stones' tag go");
P("rule-clears", 160.0, null, "the rule clears on the cut and is never shown again");
P("tag-neutral", 160.0, 163.5, "the price tag, the same frames regraded neutral");
P("plate", 165.0, v("plate-out"), `the plate of four figures stands above the groups; then ${LOCKED ? T(175.5 - v("plate-out")) : "three"} seconds in which the lot waits`, { figures: GATES[0].figures });
P("gate-1-strike", 175.5, r3(strikeEnd), "THE STRIKE. The lamps go out at every kerb where the price would have been higher, in 20 frames, seeded scatter", { gate: 1, clue: CLUES[0].key, frames: 20, lamps_out: LAMP_PICTURE.map(p => p.out), lamps_lit: LAMP_PICTURE.map(p => p.lit), lamps_part: LAMP_PICTURE.map(p => p.part), quarter_lamp: QUARTER_LAMP, light_from: EXPOSURE.light[0], light_to: EXPOSURE.light[1], counter_from: COUNTERS[1], counter_to: COUNTERS[2], each_lamp_frames: 8, order: "lamp l starts to go out at frame 175.5 * 24 + LAMPS[l].strike * 12 and is an ember 8 frames later (rule 2), so all are out within the 20", note: "the script writes the end as 176.3; twenty frames end at 176.333" });
P("after-strike", 176.3, 181.5, "five seconds in which nothing moves and nothing is said", { stop: true });
P("blue-pulse", v("blue-pulse"), null, "the eleven blue lamps pulse once, on Eleven of them are sound", { lamps: LAMPS.filter(l => l.kind === 0 && l.lit === 1).map(l => l.lamp) });
P("move-in-quarter", v("move-in"), 202.5, "slow move in toward the green group, ending close on the lamp at quarter brightness", { lamp: QUARTER_LAMP, col: LAMPS[QUARTER_LAMP].col, row: LAMPS[QUARTER_LAMP].row });
P("pull-back", 206.5, 213.5, "one uncut pull-back, straight up: each lamp's pool resolves into a hundred lights", { lit: LIT[1], by_kind: STRAND_PX[0].map((_, i) => HUNDRED[1].exact[i] * 100) });
P("counter-runs", v("counter-runs"), r3(v("counter-runs") + 18 / FPS), "the counter runs from 37 OF 100 to 3,725 OF 10,000 in 18 frames", { from: COUNTERS[2], to: COUNTERS[3], frames: 18 });
P("lights-let-go", 213.5, 220.5, "the lit lights run down the picture into the valley; the embers stay on the lot and leave by the top of frame", { embers: 10000 - LIT[1] });
P("level-1", 220.5, 227.5, "THE WATER LEVELS, first time. The blue edge crosses from the lot's width to its share", { level: 1, blue_edge_from: BLUE_EDGE_X[0], blue_edge_to: BLUE_EDGE_X[1], widths_from: STRAND_PX[0], widths_to: STRAND_PX[1], problem_water_to_pct: PROBLEM_WATER[1].reachPct });
P("folder-neutral", 230.0, v("cut-river-2"), "the folder on the bonnet, the same frames regraded neutral");
P("gate-2-in-view", v("cut-river-2"), 254.5, "the paper weir ahead, four openings", { gate: 2, openings_px: GATES[1].px });
P("gate-2-figures", 245.0, v("figures-out"), "each opening carries its own figure", { figures: GATES[1].figures });
P("gate-2-contact", 254.5, 260.0, "THE FOLDER GATE. The water meets the paper", { gate: 2, clue: CLUES[1].key, openings_px: GATES[1].px, lit_from: LIT[1], lit_to: LIT[2], light_from: EXPOSURE.light[1], light_to: EXPOSURE.light[2], counter_from: COUNTERS[3], counter_to: COUNTERS[4] });
P("level-2", 275.0, 286.0, "THE WATER LEVELS, second time: one take, no cut, no voice. The blue edge walks out; the readout counts", { level: 2, blue_edge_from: BLUE_EDGE_X[1], blue_edge_to: BLUE_EDGE_X[2], widths_from: STRAND_PX[1], widths_to: STRAND_PX[2], readout_from: STAGE_PCT[1][0], readout_to: STAGE_PCT[2][0], problem_water_to_pct: PROBLEM_WATER[2].reachPct, short_of_middle_px: FRAME.W / 2 - BLUE_EDGE_X[2] });
P("warmth-trace", v("warmth-0"), v("warmth-1"), "the grade takes back a trace of the first telling's warmth, then lets it go");
P("readout-out", v("readout-out"), null, "the readout 46 goes");
P("shotK-3", 300.0, 305.0, "Shot K, third use; it arrives on: and you stand there", { shotK: 3 });
P("card-neutral", 305.0, 317.0, "the card, the same frames regraded neutral; this time the film stays");
P("card-slides-again", v("card-slide-again-0"), v("card-slide-again-1"), "the shadow crosses and the card slides back", { same_frames_as: "card-slides", offset_s: r3(v("card-slide-again-0") - v("card-slide-0")) });
P("shadow-withdraws", v("card-slide-again-1"), 317.0, "in the hold the second shadow shortens and withdraws from frame");
P("gate-3-in-view", 317.0, 327.5, "the workshop door ahead: a band of dark steel, no plate, no figures", { gate: 3, openings_px: GATES[2].px });
P("approach", 327.5, 332.5, "two bars: the water approaches the door. Nothing else happens and nothing sounds", { stop: true });
P("gate-3-contact", 332.5, 335.5, "THE DOOR. Blue stops against steel almost entire; one thread comes through the slit", { gate: 3, clue: CLUES[2].key, openings_px: GATES[2].px, lit_from: LIT[2], lit_to: LIT[3], light_from: EXPOSURE.light[2], light_to: EXPOSURE.light[3], counter_from: COUNTERS[4], counter_to: COUNTERS[5] });
P("level-3", 341.5, 352.5, "THE WATER LEVELS, third time, in the dark. The blue edge falls back; no readouts", { level: 3, blue_edge_from: BLUE_EDGE_X[2], blue_edge_to: BLUE_EDGE_X[3], widths_from: STRAND_PX[2], widths_to: STRAND_PX[3], problem_water_to_pct: PROBLEM_WATER[3].reachPct, past_stones_px: PROBLEM_WATER[3].px });
P("camera-stops", 366.0, null, "by now, for the first time since the lot, the camera has come to a stop", { stop: true });
P("exposure-opens", 375.0, 389.0, "THE ONE RESERVED MOVE. Exposure opens and the camera comes down to 35 degrees, looking downstream. No light is added and none moves", { gain_from: 1, gain_to: EXPOSURE.gain, stops: EXPOSURE.stops, light_from: EXPOSURE.light[3], light_to: 1, lit: LIT[3], camera_angle_deg: 35, dark_since: 332.5, seconds_in_dark: 375.0 - 332.5 });
P("one-half-rule", 394.5, 407.5, "a thin ink rule stands across the water at the middle of the valley", { x: FRAME.W / 2, widest_strand: { kind: 1, from_pct: round(STRAND_X[3][1] / FRAME.W * 100, 1), to_pct: round((STAGE[3][0] + STAGE[3][1]) * 100, 1), wide_pct: round(STAGE[3][1] * 100, 1), from_x: STRAND_X[3][1], to_x: STRAND_X[3][2] } });
[[1, v("walk-away-1")], [2, v("walk-away-2")], [3, v("walk-away-3")]].forEach(([k, t]) => P(`walk-away-${HYP[k].hue}`, t, LOCKED ? r3((fr(t) + 20) / FPS) : r3(t + 20 / FPS), `WALK AWAY. The ${HYP[k].hue} strand gives up its hue in place, over 20 frames`, { kind: k, from: hue[k], to: WARM_WHITE, frames: 20, x0: STRAND_X[3][k], x1: STRAND_X[3][k + 1], spoken_in: "N0904" }));
P("white-current", 421.5, 430.0, "one warm white current from the right bank to the blue edge, over the stones", { x0: BLUE_EDGE_X[3], x1: FRAME.W, blue_thread_px: BLUE_EDGE_X[3] });
P("bloom-peak", 422.5, null, "THE BLOOM. The brightest frame of the film");
P("eighty-nine", v("eighty-nine-in"), v("eighty-nine-out"), "one figure at the stones", { string: `${Math.round((1 - STAGE[3][0]) * 100)}`, x: STONES.x });
P("keys-third", 442.5, 452.5, "the keys hang on their string over the bonnet, neutral dusk");
P("keys-let-go", 449.0, null, "the string is let go: the keys settle on the metal and the tag turns once and lies flat");
P("door-full-frame", 452.5, 456.5, "the door from the first telling in its own warm grade, held full frame for four seconds");
[[4, 456.5], [25, 458.0], [100, 459.5]].forEach(([n, t]) => P(`tiles-divide-${n}`, t, null, `THE TILES DIVIDE: ${n} copies of the shot`, { copies: n, side: Math.sqrt(n), ...(n === 4 ? { src: "script" } : D("the script says in step, from 456.5, and the grid of a hundred stands by 461.0; steps set 1.5 s apart")) }));
P("tiles-stand", 461.0, 467.5, "a hundred copies, ten by ten", { tile_w: ENDINGS.tileW, tile_h_804: ENDINGS.tileH, tile_h_1080: 108 });
P("tiles-stop", 467.5, 470.0, "THE EIGHTY-NINE STOP. Each settles to an ember tinted with its own hue; eleven stay warm", { stop: true, counts: ENDINGS.counts, warm: ENDINGS.warm, stopped: ENDINGS.stopped, seed: ENDINGS.seed, order: "lights.mjs ENDINGS.tiles[t].stop * 2.5 s" });
P("tiles-held", 470.0, 473.0, "three seconds in which nothing changes", { stop: true });
P("years-in-eleven", 473.0, 486.5, "in the eleven warm tiles the shot goes on into the years; the camera pushes toward one warm tile until it nearly fills the frame", { hero_tile: ENDINGS.hero, col: ENDINGS.tiles[ENDINGS.hero].col, row: ENDINGS.tiles[ENDINGS.hero].row, ends_w_px: 1536, ends_h_1080: 864, ends_h_804: round(864 * FRAME.H / FRAME.DELIVERY_H, 1) });
P("shadow-walks", 484.0, 502.2, "one long shadow enters from the right and walks to the left edge; its last step leaves the frame at 502.2");
P("cut-to-black", 502.5, null, "cut to black on the last footstep");
P("ember-wave-1", v("wave-1"), null, "eliminated the impossible goes to grey embers, on ruled out", { phrase: "eliminated the impossible", spoken_in: "N1102" });
P("ember-wave-2", v("wave-2"), null, "however improbable goes to grey embers, on none lost them all", { phrase: "however improbable", spoken_in: "N1102" });
P("ember-wave-3", v("wave-3"), null, "must be the truth goes to grey embers, on not the truth; the attribution goes with it", { phrase: "must be the truth", spoken_in: "N1102" });
P("title", 532.0, 538.5, "the two lit words move to centre and grow to 160 px; the title stands for the first and only time", { string: "What Remains" });
P("shotK-4", 538.5, 543.5, "Shot K, fourth and last use. The same 120 frames", { shotK: 4 });
P("dusk-to-night", 543.5, 550.5, "the shot continues live; over seven seconds the dusk goes to night; by 550.5 the car cannot be seen");
P("one-pool", 550.5, 555.5, "one lamp's pool on the wet kerb, one light on black; the last line is spoken over it");
P("last-black", 555.5, null, "cut to black without showing whether the light stays on");
P("credit-finishes", 559.5, 565.5, "the halted credit re-enters at y 900 and finishes its rise to y 500; the second credit under it; both go at 565.5");
P("figure-told", 566.0, 568.5, "the course from above as an ink drawing; the path of the blue edge as one ink line", { x: PATHS.told.x, colour: INK, ...D("three bars: one for the first line, one for the gates changing places, one for the second line") });
P("figure-gates-swap", 568.5, 571.0, "the three gates change places: the door first, then the paper, then the price", D("second of the three bars"));
P("figure-other", 571.0, 573.5, "a second line is drawn; the two lines meet", { x: PATHS.other.x, colour: GREY, meet_x: PATHS.told.x[3], ...D("third of the three bars; the music lands on D as the lines meet, at 573.5") });
P("page", 573.5, 583.5, "the real page with the used-car case loaded, lit as an object; scrolls once from the question to the decision");
CASES.forEach((name, i) => P(`case-${String(i + 1).padStart(2, "0")}`, 583.5 + i * BAR / 2, 583.5 + (i + 1) * BAR / 2, `case ${i + 1}: ${name}`, { case: i + 1, name }));
P("delta", 599.75, 601.0, "the thirteen rivers stand side by side as one delta and fall to the ground colour from the left");
P("last-card", 601.0, 605.0, "the address; above it one thin rule in the four hues", { rule_shares_pct: ENDINGS.exactShares });
P("final-fade", r3(605.0 - 12 / FPS), 605.0, `fade to ${BLACK} over the last twelve frames`, { frames: 12 });

/** Light at locked exposure and the one exposure change, as a track. light = share of the opening light in the
 *  frame (linear). Between `ramp` ends the value follows the number of lights lit on that frame. */
const exposure = [
  { ...span(128.5, 175.5), light: EXPOSURE.light[0], gain: 1 },
  { ...span(175.5, r3(strikeEnd)), ramp: "gate-1-strike", light_from: EXPOSURE.light[0], light_to: EXPOSURE.light[1], gain: 1 },
  { ...span(r3(strikeEnd), 254.5), light: EXPOSURE.light[1], gain: 1, said_as: EXPOSURE.lightShown[1] },
  { ...span(254.5, 260.0), ramp: "gate-2-contact", light_from: EXPOSURE.light[1], light_to: EXPOSURE.light[2], gain: 1 },
  { ...span(260.0, 332.5), light: EXPOSURE.light[2], gain: 1, said_as: EXPOSURE.lightShown[2] },
  { ...span(332.5, 335.5), ramp: "gate-3-contact", light_from: EXPOSURE.light[2], light_to: EXPOSURE.light[3], gain: 1 },
  { ...span(335.5, 375.0), light: EXPOSURE.light[3], gain: 1, said_as: EXPOSURE.lightShown[3] },
  { ...span(375.0, 389.0), ramp: "exposure-opens", light_from: EXPOSURE.light[3], light_to: 1, gain_from: 1, gain_to: EXPOSURE.gain, stops: EXPOSURE.stops },
  { ...span(389.0, 442.5), light: 1, gain: EXPOSURE.gain, note: "before the strands turn white; the bloom at 422.5 is brighter" },
];
/** The blue edge, the one boundary that is the reading, as a track across the river. */
const blueEdge = [
  { ...span(128.5, 220.5), x: BLUE_EDGE_X[0] }, { ...span(220.5, 227.5), x_from: BLUE_EDGE_X[0], x_to: BLUE_EDGE_X[1], level: 1 },
  { ...span(227.5, 275.0), x: BLUE_EDGE_X[1] }, { ...span(275.0, 286.0), x_from: BLUE_EDGE_X[1], x_to: BLUE_EDGE_X[2], level: 2 },
  { ...span(286.0, 341.5), x: BLUE_EDGE_X[2] }, { ...span(341.5, 352.5), x_from: BLUE_EDGE_X[2], x_to: BLUE_EDGE_X[3], level: 3 },
  { ...span(352.5, 442.5), x: BLUE_EDGE_X[3] },
];

/* ------------------------------------------------------------------- music */

const music = [];
const M = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; music.push(e); return e; };
const CHORD = [STAGE_PCT[0], STAGE_PCT[1], STAGE_PCT[2], STAGE[3].map(p => round(p * 100, 2))];
const SECTION = ["strings on D", "horns and low brass on F", "woodwinds on A", "harp, celesta and glockenspiel on E"];

M("m-tacet-open", 0, 11.0, "nothing");
M("m-theme-q-viola", 11.0, 22.5, "Theme Q (D, A, F, E, D) once on a solo viola, no vibrato, unaccompanied; the last D hangs into S02; N0102 is spoken over its third note", { theme: "Q" });
M("m-first-telling", 22.5, 90.0, "strings only, D major: Theme Q harmonised with the major third, walking pizzicato bass; mezzo piano", { theme: "Q", key: "D major" });
M("m-door-mf", 69.0, null, "mezzo forte at the door");
M("m-cadence", 85.5, 90.0, "a full cadence in D major begins as the end card appears", { theme: "Q" });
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
M("m-decay-3", 332.5, 341.5, "its decay is left alone", { orchestra_alone: true });
M("m-three-players", 341.5, 357.5, "one cello, one horn, one harp, on the dominant, unresolved, carried into S09", { density: round(EXPOSURE.light[3] * 100, 1) });
M("m-belief-chord-pp", 357.5, 375.0, "from the held A the three players begin the belief chord, pianissimo", { chord: CHORD[3] });
M("m-crescendo", 375.0, 389.0, "the ensemble grows from soloists to tutti without one new voice entering: crescendo to forte", { with: "exposure-opens", orchestra_alone: true });
M("m-forte-hold", 389.0, 393.0, "four more seconds at forte before the voice; then down to piano");
[[1, v("walk-away-1")], [2, v("walk-away-2")], [3, v("walk-away-3")]].forEach(([k, t]) => M(`m-walk-away-${HYP[k].hue}`, t, null, `on Walk away: the ${["", "horns' F moves to F sharp", "woodwinds land on D", "harp and celesta land on D"][k]}; the three problem choirs take one D in three timbres`, { kind: k, hit: `walk-away-${HYP[k].hue}`, note: "the script gives the three arrivals together; which choir moves on which line is the composer's" }));
M("m-d-major", 421.5, 442.5, "D major, alone for two seconds; Theme R in the major (D, C sharp, B, A); the chord holds without melody under N0906 and through the hold", { key: "D major", theme: "R" });
M("m-one-string-line", 421.5, 550.0, "one string line beside the chord: what the sound car is owed", { mix_share_pct: round(STAGE[3][0] * 100, 0), note: "from the verdict; two players alone in S10; under the last Shot K; stops at 550.0" });
M("m-tail", 442.5, 452.5, "nothing under the keys but the D major chord's tail");
M("m-two-players", 452.5, 470.0, "the first telling's string cue thinned to one quiet violin line and a viola under it, D major", { players: 2 });
M("m-players-stop", 470.0, 473.0, "the two players stop with the eighty-nine: the hall's reverberation only", { with: "tiles-held" });
M("m-alone-years", 473.0, 486.5, "the two players begin again and have the picture to themselves", { orchestra_alone: true, players: 2 });
M("m-room-only", 502.5, v("holmes-2"), "room tone only under the attribution and the first phrase");
M("m-horn-q", v("holmes-2"), 532.0, "a single horn begins Theme Q on whatever remains and holds its second note under N1102", { theme: "Q" });
M("m-theme-q-complete", 532.0, 538.5, "THEME Q COMPLETE, for the only time, on the full orchestra at a low dynamic, with the cadence the first telling took too early; plagal close, G to D", { theme: "Q", orchestra_alone: true });
M("m-glock-1", 538.5, null, "one glockenspiel D");
M("m-line-stops", 550.0, null, "the one string line stops, before the last sentence");
M("m-pizz", 559.5, 566.0, "pizzicato strings alone, piano");
M("m-scherzo", 566.0, 573.5, "Theme R in retrograde, rising A, B, C sharp, D, at twice the pace: a scherzo of three bars that lands on D as the lines meet", { theme: "R" });
M("m-page", 573.5, 583.5, "chamber scoring under the page: piano, pizzicato strings, clarinet");
["pizzicato and woodblock", "two clarinets", "oboe", "celesta over harmonics", "distant horn", "trumpets and snare", "muted trumpet with rests", "bassoon", "solo viola", "trombones", "marimba", "piano", "harp glissando"]
  .forEach((c, i) => M(`m-variation-${String(i + 1).padStart(2, "0")}`, 583.5 + i * BAR / 2, 583.5 + (i + 1) * BAR / 2, `chaconne, variation ${i + 1}: ${c}`, { variation: i + 1, case: CASES[i], theme: "R" }));
M("m-final-chord", 601.0, 605.0, "the D major chord, the belief chord at its final balance, decaying; the reverberation runs to the last frame", { chord: CHORD[3] });
M("m-glock-2", 602.5, null, "the glockenspiel D once more");

/* ------------------------------------------------------------------- sound */

const sound = [];
const Z = (id, t0, t1, what, extra = {}) => { const e = { id, seq: seqOf(t0), ...(t1 == null ? at(t0) : span(t0, t1)), what, src: "script", ...extra }; sound.push(e); return e; };

Z("s-nothing-open", 0, 5.0, "nothing");
Z("s-street-bed-1", 5.0, 22.5, "the street: a lamp ballast humming, traffic a long way off, one drip. Stored, and reused sample for sample", { bed: "street" });
Z("s-first-telling", 22.5, 90.0, "birds late in the day; a tag ticking against glass; paper lifting; the card on paper (soft); no engine");
Z("s-card-on-paper-1", v("card-laid"), null, "the card on paper, soft", { with: "card-laid" });
Z("s-key-1", 67.5, null, "KEY SOUND 1 OF 3: the keys touch each other once", { key_sound: 1 });
Z("s-rain", v("cut-rain"), 76.5, "rain on glass for the rain shot only, cut dry at each end");
Z("s-nothing-stop", 90.0, 92.5, "nothing sounds", { note: "not one of the two digital zeros: the motif table says every other quiet passage holds room tone, a bed or a reverberation tail. Here that can only be the tail of the cut-off cadence. A question for the director" });
Z("s-room-tone-1", 92.5, v("zero-1"), "room tone", { bed: "room" });
Z("s-zero-1", v("zero-1"), 107.0, "TRUE SILENCE, digital zero, after Keep your answer", { digital_zero: true, after: "N0302" });
Z("s-rewind", 107.0, 115.0, "under the rewind, nothing but the reversed cue");
Z("s-ballasts-100", 120.0, 175.5, "a hundred lamp ballasts as one soft hum, spread across the stereo field by column", { lamps: 100, ...D("the script gives no start; from the lift, as the lot comes into view") });
Array.from({ length: STONES.groups }, (_, j) => Z(`s-stone-${String(j + 1).padStart(2, "0")}`, r3(142.5 + (j + 1) * (v("stones-end") - 142.5) / STONES.groups), null, `stone click ${j + 1} of ${STONES.groups}, dry, panned left`, { stone: j + 1, pan: "left", x: STONES.x, ...D(`twenty clicks in the ${LOCKED ? T(v("stones-end") - 142.5) : "four"} seconds from 142.5, evenly, the last on ${T(v("stones-end"))} as the voice reaches the number`) }));
Z("s-releases", 175.5, r3(strikeEnd), "sixty-two small releases and one partial release in under a second, each panned to its lamp", { releases: LAMP_PICTURE.reduce((s, p) => s + p.out, 0), partial: 1, order: "as the picture: frame 175.5 * 24 + LAMPS[l].strike * 12; pan from LAMPS[l].cx" });
Z("s-ballasts-37", 176.3, 206.5, "the hum of thirty-seven; nothing else for five seconds", { lamps: HUNDRED[1].left });
Z("s-hiss", 206.5, 213.5, "the ballast hum breaks up into a fine, dry hiss as lamps become lights");
Z("s-water", 213.5, 442.5, "moving water made only of that hiss, filtered and panned by strand; no recorded water", { bed: "water", note: "not under the object shots, Shot K or the two digital zeros" });
Z("s-paper-close", 230.0, null, "paper, close, for the cut-in");
Z("s-lights-on-paper", 254.5, 260.0, "lights stopping against paper: soft, many, dry", { with: "gate-2-contact", stopped: LIT[1] - LIT[2] });
Z("s-key-2", v("key-2"), null, "KEY SOUND 2 OF 3: the keys touch once, unseen, over the water", { key_sound: 2 });
Z("s-no-street", 300.0, 305.0, "under Shot K, no street sound, only the held chord");
Z("s-card-on-paper-2", v("card-laid-again"), null, "the card on paper, the same recording as S02, now heard alone", { same_recording_as: "s-card-on-paper-1", ...D(`the same frames: ${T(v("card-laid-again") - v("card-laid"))} s after the card is laid in S02, the offset fixed by the slide (${T(v("card-slide-0"))} and ${T(v("card-slide-again-0"))})`) });
Z("s-zero-2", 327.5, 332.5, "TRUE SILENCE, digital zero, for two bars", { digital_zero: true });
Z("s-no-door-effect", 332.5, null, "no sound effect at the door; the orchestra is the door");
Z("s-ticking", 335.5, 341.5, "a few lights ticking against steel");
Z("s-hiss-rises", 375.0, 389.0, "the water hiss rises with the exposure by the same factor it fell", { factor: EXPOSURE.gain, with: "exposure-opens" });
Z("s-key-3", 449.5, null, "KEY SOUND 3 OF 3: the keys on metal; the last time they are heard", { key_sound: 3 });
Z("s-footsteps", 484.0, 502.2, "footsteps on wet pavement, slow, moving right to left", { with: "shadow-walks" });
Z("s-last-footstep", 502.2, null, "the last footstep falls");
Z("s-room-tone-2", 502.5, 538.5, "room tone", { bed: "room" });
Z("s-street-bed-2", 538.5, 559.5, "the street bed of S01, sample for sample; continues under the night and four seconds into the black", { bed: "street", same_samples_as: "s-street-bed-1" });
Z("s-none", 559.5, 605.0, "none");

/* --------------------------------------------------------------- narration */
// Script build: the planned lines of script/narration.json. Locked build: the recorded lines and sentences of
// src/voice/timing.json, each still carrying the script's plan (script: { t0, t1 }) and how late it runs.

const NARR = JSON.parse(fs.readFileSync(path.join(ROOT, "script/narration.json"), "utf8")).lines;
const planned = l => ({ t0: l.earliest_start, t1: r3(l.earliest_start + l.est_duration) });
const narration = NARR.map(l => {
  const rec = TIMING.lines.find(x => x.id === l.id), ss = TIMING.sentences.filter(x => x.line === l.id);
  if (LOCKED && (!rec || rec.text !== l.text || !ss.length)) throw new Error(`events.build.mjs: ${l.id} in timing.json is not the line in narration.json`);
  const head = { id: l.id, seq: l.seq, text: l.text, ...(LOCKED ? span(rec.start, rec.end) : span(planned(l).t0, planned(l).t1)) };
  const plan = { est_duration: l.est_duration, pause_after: l.pause_after, speed: l.speed, sentence_gap: l.sentence_gap };
  if (!LOCKED) return { ...head, ...plan, ...(l.cues ? { cues: l.cues.map(c => ({ text: c.text, speed: c.speed, ...at(c.at) })) } : {}), src: "narration.json" };
  return { ...head, script: planned(l), late_by: r3(rec.start - l.earliest_start), runs_over_by: r3(rec.end - planned(l).t1), ...plan,
    sentences: ss.map(x => ({ id: x.id, text: x.text, ...span(x.start, x.end), speed: x.speed })),
    ...(l.cues ? { cues: l.cues.map((c, i) => { if (ss[i].text !== c.text) throw new Error(`events.build.mjs: cue ${i + 1} of ${l.id} is not sentence ${ss[i].id}`); return { text: c.text, speed: c.speed, ...at(ss[i].start), sentence: ss[i].id, script: { t: c.at } }; }) } : {}),
    src: "voice/timing.json" };
});
/** Passages with no voice of five seconds or more, from the end of one line to the start of the next. */
const quietOf = lines => lines.slice(0, -1).map((l, i) => ({ after: l.id, before: lines[i + 1].id, ...span(l.t1, lines[i + 1].t0), seconds: r3(lines[i + 1].t0 - l.t1) })).filter(q => q.seconds >= 5);
const quiet = quietOf(narration);

/* ----------------------------------------------------------------- collect */

const byTime = (a, b) => (a.t ?? a.t0) - (b.t ?? b.t0);
const zeros = sound.filter(e => e.digital_zero).map(e => ({ id: e.id, t0: e.t0, t1: e.t1, seconds: r3(e.t1 - e.t0), sample0_48k: Math.round(e.t0 * 48000), sample1_48k: Math.round(e.t1 * 48000) }));
const out = {
  about: "Every timed event of the shooting script, draft 2" + (LOCKED ? ", LOCKED TO THE RECORDED VOICE (director's ruling 18)" : "") + ". Written by truth/events.build.mjs; do not edit by hand. t in seconds; f = round(t * 24), the frame on which the event starts; intervals are [f0, f1). bar is 1-based, 2.5 s long; beat_s is seconds into that bar. src: script = the instant is written in the script; derived = planned here, see why" + (LOCKED ? "; voice = cued to a spoken word and moved to where that word was recorded: script holds the script's time, cue the words, why the rule (the whole list is src/events.changes.md)" : "") + ". Sequence starts are fixed; inside a sequence the editor moves events with the recorded narration (director's ruling 7). x and widths are pixels of the 1920-wide frame; y is given for the script's 1080 and for the 804 active picture.",
  meta: { title: "What Remains: the used car", fps: FPS, seconds: TOTAL, frames: FRAME.FRAMES, bar_seconds: BAR, bars: FRAME.BARS, active: [FRAME.W, FRAME.H], delivery: [FRAME.W, FRAME.DELIVERY_H], script: "script/shooting-script.md, draft 2", truth: ["truth/facts.mjs", "truth/lights.mjs"],
    colours: { ground: GROUND, ink: INK, black: BLACK, ember: EMBER, stones: PALE, counter: GREY, tag: TAG, dimmed_credit: DIM, decision: WARM_WHITE, kinds: hue },
    fonts: FONT },
  sequences, shots, shot_k: SHOT_K, text, picture: picture.sort(byTime), exposure, blue_edge: blueEdge, music: music.sort(byTime), sound: sound.sort(byTime), digital_zero: zeros,
  key_sounds: sound.filter(e => e.key_sound).map(e => ({ n: e.key_sound, t: e.t, f: e.f, bar: e.bar })), stone_clicks: sound.filter(e => e.stone).map(e => ({ n: e.stone, t: e.t, f: e.f })),
  narration, quiet,
};
return { out, shots, SHOT_K, text, picture, music, sound, narration, quiet, zeros, exposure, blueEdge, strikeEnd, all: [...shots, ...text, ...picture, ...music, ...sound] };
}

/* ------------------------------------------------------------------ checks */
// Run on both builds. Where a check names a script time it is the script build that must show it; the locked
// build must show the same event on its recorded cue.

const fails = []; let n = 0;
function check(B, locked) {
const { out, shots, SHOT_K, text, picture, music, sound, narration, quiet, zeros, exposure, blueEdge, all } = B;
const ok = (c, what) => { n++; if (!c) fails.push((locked ? "locked: " : "script: ") + what); };
ok(clock === TOTAL && sequences.length === 12 && sequences.at(-1).f1 === FRAME.FRAMES && sequences.at(-1).bar1 === FRAME.BARS, "twelve sequences fill 605 s, 14,520 frames, 242 bars");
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
ok(zeros.length === 2 && zeros[0].t1 === 107 && zeros[1].t0 === 327.5 && zeros[1].t1 === 332.5 && music.some(m => m.digital_zero && m.t0 === 327.5) && (locked ? zeros[0].t0 >= spoken("N0302").t1 && zeros[0].t0 - spoken("N0302").t1 < 0.1 : zeros[0].t0 === 105.3),
  "digital zero twice only: from the end of Keep your answer (script 105.3) to 107.0, and 327.5 to 332.5");
ok(out.key_sounds.length === 3 && out.key_sounds[0].t === 67.5 && out.key_sounds[2].t === 449.5 && (locked ? narration.every(l => l.sentences.every(s => out.key_sounds[1].t >= s.t1 + 0.4 || out.key_sounds[1].t <= s.t0 - 0.4)) : out.key_sounds[1].t === 289.8),
  "three key sounds: 67.5, the second between forty-six and Forty-six (script 289.8) and clear of both by 0.4 s, 449.5");
ok(out.stone_clicks.length === 20 && out.stone_clicks[0].t > 142.5 && out.stone_clicks.at(-1).t === E("stones-laid").t1 && (locked ? onCue(E("stones-laid").t1, s0("N0403_2") - FR) : E("stones-laid").t1 === 146.5), "twenty stone clicks from 142.5, the last as the voice reaches the number (script 146.5)");
ok(E("gate-1-strike").t0 === 175.5 && E("gate-1-strike").frames === 20 && E("gate-2-contact").t0 === 254.5 && E("gate-3-contact").t0 === 332.5, "the strike at 175.5 (20 frames); the gates at 254.5 and 332.5");
ok([["level-1", 220.5, 227.5], ["level-2", 275, 286], ["level-3", 341.5, 352.5]].every(([id, a, b]) => E(id).t0 === a && E(id).t1 === b), "the three levellings: 220.5 to 227.5, 275.0 to 286.0, 341.5 to 352.5");
ok(E("exposure-opens").t0 === 375 && E("exposure-opens").t1 === 389 && E("exposure-opens").seconds_in_dark === 42.5 && Math.abs(E("exposure-opens").gain_to - 18.31) < .005, "the exposure opens once, 375.0 to 389.0, by 18.31 times, after 42.5 s of dark");
const walks = picture.filter(p => p.id.startsWith("walk-away"));
ok(JSON.stringify(walks.map(p => [p.kind, p.frames])) === "[[1,20],[2,20],[3,20]]" && (locked ? walks.every((p, i) => onCue(p.t0, s0("N0904_" + (3 + 2 * i))) && SENT["N0904_" + (3 + 2 * i)].text === "Walk away.") : JSON.stringify(walks.map(p => p.t0)) === "[413.5,416.7,419.9]"),
  "three walk-aways, orange, green, amber, 20 frames each, each on its Walk away (script 413.5, 416.7, 419.9)");
ok(E("bloom-peak").t === 422.5 && E("tiles-divide-4").t === 456.5 && E("tiles-stop").t0 === 467.5 && E("tiles-stop").t1 === 470 && E("the-stop").t0 === 90, "the bloom at 422.5; the tiles divide from 456.5 and stop 467.5 to 470.0; the film stops at 90.0");
ok(exposure.every((e, i) => i === 0 || e.t0 === exposure[i - 1].t1) && blueEdge.every((e, i) => i === 0 || e.t0 === blueEdge[i - 1].t1), "the exposure and blue-edge tracks have no gaps");
ok(exposure.filter(e => e.gain_to).length === 1 && exposure.every(e => e.gain_to || e.gain === 1 || e.t0 >= 389), "exposure changes once");
const counters = text.filter(t => t.counter);
ok(JSON.stringify(counters.map(c => c.string)) === JSON.stringify(COUNTERS) && counters.every(c => c.string === counterText(c.lit, c.of)), "the six counter strings, in order, each true");
ok(counters.every((c, i) => i === 0 || c.t0 >= counters[i - 1].t1 - 1e-9), "one counter at a time");
ok(narration.length === 53 && narration.every((l, i) => i === 0 || l.t0 >= narration[i - 1].t1 + (locked ? 0 : narration[i - 1].pause_after - .051)), locked ? "53 narration lines, none starting before the last has ended" : "53 narration lines, none starting before the last has ended and paused");
ok(text.filter(t => t.spoken_in === "N1101").every(t => spoken("N1101").cues.some(c => onCue(t.t0, c.t))) && walks.every(p => spoken("N0904").cues.some(c => onCue(p.t0, c.t) && c.text === "Walk away.")), "the Holmes lines and the walk-aways start on their spoken cues");
ok(text.filter(t => t.spoken_in === "N0404").every((t, i) => onCue(t.t0, locked ? s0("N0404_" + (i + 2)) : [152.8, 155.8][i])), "the two lines of the rule set as they are spoken");
ok(locked ? onCue(E("blue-pulse").t, s0("N0503_4")) && onCue(E("counter-runs").t0, s0("N0602_2")) : E("blue-pulse").t === 188.5 && E("counter-runs").t0 === 211.5, "the eleven pulse on Eleven of them are sound; the counter runs on Ten thousand");
ok(Math.abs(sound.find(s => s.id === "s-zero-1").t0 - spoken("N0302").t1) < (locked ? .1 : .051), "the first digital zero begins where Keep your answer ends");
if (locked) {
  const snapped = Object.values(LOCK).filter(l => Math.abs(l.t * FPS - Math.round(l.t * FPS)) > 0.013);
  ok(!snapped.length, "every voice-locked time is on a frame: " + snapped.map(l => l.name).join(", "));
  ok(narration.every(l => { const r = TIMING.lines.find(x => x.id === l.id); return l.t0 === r.start && l.t1 === r.end; }) && narration.reduce((s, l) => s + l.sentences.length, 0) === TIMING.sentences.length, "the narration is timing.json's, line for line and sentence for sentence");
  ok(E("after-strike").t1 - E("gate-1-strike").t1 >= 5 && spoken("N0503").t0 >= E("after-strike").t1 - 1e-9 && spoken("N0502").t1 <= E("gate-1-strike").t0, "the five seconds after the strike are whole and no line touches them");
  const both = SENT["N1004_3"]; ok(both.text === "Both are true." && spoken("N1005").t0 - both.end >= 3, "three seconds or more are held after Both are true");
  ok(E("tiles-held").t1 - E("tiles-held").t0 === 3 && narration.every(l => l.t1 <= E("tiles-stop").t0 || l.t0 >= E("tiles-held").t1), "three seconds are held after the eighty-nine stop, without a voice");
}
const noVoice = ["after-strike", "level-2", "approach", "gate-3-contact", "exposure-opens", "tiles-stop", "tiles-held", "title"];
const over = noVoice.flatMap(id => narration.filter(l => !(l.t1 <= E(id).t0 + (locked ? 1e-9 : .051) || l.t0 >= E(id).t1 - 1e-9)).map(l => ({ id, line: l.id, by: r3(Math.min(l.t1, E(id).t1) - Math.max(l.t0, E(id).t0)) })));
if (locked) B.over = over; else ok(!over.length, "no narration over the strike's aftermath, the second levelling, the silence, the door, the exposure, the stopping tiles or the title");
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
const KINDS = ["shots", "text", "picture", "music", "sound"], moved = [];
const lockFor = (a, b) => Object.values(LOCK).filter(l => l.script === a && l.t === b);
for (const kind of KINDS) {
  const before = Object.fromEntries(PLAN[kind].map(e => [e.id, e]));
  for (const e of B[kind]) {
    const p = before[e.id], keys = ["t", "t0", "t1"].filter(k => e[k] !== undefined && e[k] !== p[k]);
    if (!keys.length) continue;
    let locks = [...new Set(keys.flatMap(k => lockFor(p[k], e[k])))];
    if (!locks.length && e.stone) locks = [LOCK["stones-end"]];
    if (!locks.length) fails.push(`locked: ${kind} ${e.id} moved (${keys.map(k => `${k} ${p[k]} to ${e[k]}`).join(", ")}) and no entry of the lock table says why`);
    e.script = Object.fromEntries(keys.map(k => [k, p[k]]));
    if (e.src) e.src = "voice";
    e.cue = [...new Set(locks.map(l => l.cue))].join(" / "); e.locked_by = locks.map(l => l.name);
    if (e.why === undefined) e.why = locks.map(l => l.why).join("; "); else e.why = locks.map(l => l.why).join("; ") + ". Before the lock: " + e.why;
    moved.push({ kind, id: e.id, seq: e.seq, keys, from: e.script, to: Object.fromEntries(keys.map(k => [k, e[k]])), locks: locks.map(l => l.name) });
  }
}
const unused = Object.values(LOCK).filter(l => l.t !== l.script && !moved.some(m => m.locks.includes(l.name)));
if (unused.length) fails.push("locked: lock entries that move nothing: " + unused.map(l => l.name).join(", "));

// What the lock could not make true. These are not failures of the build: they are for the director.
const warnings = [];
const W = (id, what, ask) => warnings.push({ id, what, ask });
const sentAt = t => TIMING.sentences.find(s => t > s.start + 1e-9 && t < s.end - 1e-9);
for (const o of B.over ?? []) { const l = B.narration.find(x => x.id === o.line), e = B.picture.find(p => p.id === o.id);
  W("voice-over-" + o.id, `${o.line} ends at ${l.t1}, ${o.by} s (${Math.ceil(o.by * FPS - 1e-6)} frames) inside ${o.id} (${e.t0} to ${e.t1}), where the script has no voice${o.id === "approach" ? " and the track at digital zero. The silence keeps its two bars; the last consonant of the line hangs over its first frames" : ""}`,
    `the voice to end ${o.line} by ${e.t0}: its ${l.sentences.length - 1} inner gaps closed by ${T(Math.ceil((o.by + 0.05) / (l.sentences.length - 1) * 100) / 100)} s each would do it`); }
{ const k3 = B.SHOT_K[2], s = sentAt(k3.t0), p = s && WORDS.sentences[s.id].pauses[0];
  if (s) W("shot-k-3", `Shot K's third use begins at ${k3.t0} (bar line; it must end on S08's start at ${k3.t1}) and the script wants it to arrive on: and you stand there. The line runs ${B.narration.find(l => l.id === s.line).late_by} s late, so ${k3.t0} falls inside ${s.id}` + (p ? `, ${T(p[0] - k3.t0)} s before its comma (${p[0]} to ${p[1]}): the cut lands in the first stand, not on the second` : ""),
    p ? `the voice to start ${s.line} between ${T(p[1] - k3.t0 - 0.04)} and ${T(p[0] - k3.t0 + 0.04)} s earlier (its script time, 291.0, does it), so that the comma straddles ${k3.t0}; the key sound and the warmth follow by rule` : "a ruling"); }
{ const r2 = B.text.find(t => t.id === "T08b"), words = r2.string.split(" ").length, needs = 1.5 + 0.3 * words, has = r3(r2.t1 - r2.t0);
  if (has < needs) W("rule-line-2", `the second line of the rule (${r2.string}) is on screen ${has} s, from ${r2.t0} to the cut at ${r2.t1}; the script gave it ${r3(r2.script.t1 ?? 160 - r2.script.t0)} s and the charter's reading time for ${words} words is ${T(needs)} s. The line ends ${r3(r2.t1 - s1("N0404_3"))} s before the cut`,
    `S04's voice to be placed ${T(needs - has)} s tighter before N0404_3 (S04 has ten inner gaps of 0.6 to 0.8 s), or the director to accept the shorter hold of a line that is also spoken`); }
{ const wait = r3(175.5 - v("plate-out")); if (wait < 3) W("wait-before-strike", `the lot waits ${wait} s between the plate and the strike; the script names three. N0502 ends at ${s1("N0502")}; the strike stays on the music and the five seconds after it are whole`,
    `nothing, or the voice to start N0502 at 164.0 (12 frames after its cut) in place of 164.5, which gives the wait ${r3(wait + 0.5)} s`); }
// Notes: on the record, not for a ruling. Every hard cut against the words.
const notes = [], cutShots = B.shots.filter(s => /^cut/.test(s.in));
const inPause = (s, t) => WORDS.sentences[s.id].pauses.some(p => t >= p[0] - 1e-9 && t <= p[1] + 1e-9);
for (const c of cutShots) { const s = sentAt(c.t0); if (!s) continue;
  if (inPause(s, c.t0)) notes.push(`${c.id} at ${c.t0} is inside ${s.id}, in its comma: ${s.text}`);
  else if (c.id === "S02.7a") notes.push(`${c.id} at ${c.t0} is ${r3(c.t0 - s.start)} s into ${s.id} (${s.text}) by the script: the sentence brings the cut to the door`);
  else if (c.id !== "S07.7") fails.push(`locked: the cut ${c.id} at ${c.t0} falls inside a word of ${s.id} (${s.start} to ${s.end}): ${s.text}`); }
for (const c of cutShots) for (const s of TIMING.sentences) if (s.start >= c.t0 - 1e-9 && s.start - c.t0 < 12 / FPS - 1e-9)
  notes.push(`${s.id} begins ${Math.round((s.start - c.t0) * FPS * 10) / 10} frames after the cut ${c.id} at ${c.t0} (the editing bible asks for 12)` + (s.start - c.t0 < 1e-6 ? ": the script puts this line on its cut" : ": the voice leaves " + r3(s.start - Math.max(...TIMING.sentences.filter(x => x.end <= s.start + 1e-9).map(x => x.end))) + " s between the two sentences, and the cut is in it"));
// Reading time (charter criterion 26: 1.5 s and 0.3 s a word), for every string, after the lock.
const reading = B.text.filter(t => !t.prop && t.string && !t.counter && !t.readout).map(t => { const words = t.string.trim().split(/\s+/).length; return { id: t.id, string: t.string, words, held: r3(t.t1 - t.t0), needs: r3(1.5 + 0.3 * words), script_held: r3((t.script?.t1 ?? t.t1) - (t.script?.t0 ?? t.t0)) }; });

out.lock = { clock: "src/voice/timing.json", timing_sha256: TIMING_SHA, words: "src/edit/voice.words.json", changes: "src/events.changes.md", events_moved: moved.length, lock_entries: Object.keys(LOCK).length, warnings, notes };
out.quiet_script = PLAN.quiet;

/* ------------------------------------------------------------- the record of changes */

const frames = d => { const f = Math.round(d * FPS * 10) / 10; return (f > 0 ? "+" : "") + f; };
const fmt = o => o.t !== undefined ? String(o.t) : [o.t0 ?? "", o.t1 ?? ""].map((x, i) => x === "" ? "" : (i ? "to " : "from ") + x).filter(Boolean).join(" ");
const KEPT = [
  ["Sequence starts", "all twelve", "on the bar grid, as ruled"],
  ["Shot K", "2.5, 115.0, 300.0, 538.5", "four uses of 120 frames; the third cannot follow the voice without moving S08's start (see the warnings)"],
  ["The strike and the two gates", "175.5, 254.5, 332.5", "cued to the music: Theme R closes onto them"],
  ["The five seconds after the strike", "176.333 to 181.5", "whole: N0503 was recorded at its script time"],
  ["The two bars of digital zero", "327.5 to 332.5", "on the bar grid; see the warnings"],
  ["The three levellings and the exposure", "220.5, 275.0, 341.5; 375.0 to 389.0", "cued to the music and the bar grid"],
  ["The lights let go", "213.5", "the script's time now falls on the first frame of: Let them run downhill. It is on its word without moving"],
  ["The pull-back, the camera's stop, ONE HALF, the white current, the bloom", "206.5, 366.0, 394.5 to 407.5, 421.5, 422.5", "their lines were recorded at the script's times, or they are cued to the music"],
  ["The tiles", "456.5, 458.0, 459.5; 467.5 to 470.0; 473.0", "in step with the bar; N1003 ends 0.29 s before the eighty-nine stop"],
  ["Three seconds after Both are true", "493.815 to 498.0", "4.185 s: the line was recorded shorter than planned, so the hold grew"],
  ["Key sounds 1 and 3", "67.5, 449.5", "their lines end earlier than planned"],
  ["The attribution, the title, the night, the last line", "518.5, 532.0, 543.5 to 555.5", "N1101 to N1104 start at the script's times and end inside them"],
  ["The thirteen cases", "583.5 and every 1.25 s", "on the half-bar; the three examples were recorded on their cases"],
];
let md = `# events.json: what the edit lock moved

Written by \`truth/events.build.mjs\`; do not edit. The clock for anything cued to a word is \`src/voice/timing.json\`
(director's ruling 18). Every time below is in film seconds and on a frame at 24 a second; \`+\` is later than the script.
The generator builds the film twice, with the script's times and with the recorded ones, and this file is the difference:
an event that is not listed here did not move.

Recorded voice: ${TIMING.summary.sentences} sentences in ${TIMING.summary.lines} lines, ${TIMING.summary.voiced_seconds} s of voice. ${B.narration.filter(l => l.late_by > 0.001).length} lines start later than the script planned (the latest by ${Math.max(...B.narration.map(l => l.late_by))} s); ${B.narration.filter(l => l.runs_over_by > 0.05).length} end more than a frame later.
The lock: ${Object.keys(LOCK).length} cue rules, ${Object.values(LOCK).filter(l => l.t !== l.script).length} of which change a time; ${moved.length} events moved (${KINDS.map(k => `${moved.filter(m => m.kind === k).length} ${k === "shots" ? "shot boundaries" : k}`).join(", ")}).

## 1. The cue rules

| Rule | Script | Recorded | Frames | Cued to | Why |
|---|---|---|---|---|---|
${Object.values(LOCK).map(l => `| ${l.name} | ${l.script} | ${l.t === l.script ? "=" : l.t} | ${l.t === l.script ? "0" : frames(l.t - l.script)} | ${l.cue} | ${l.why} |`).join("\n")}

## 2. Every moved event

| Sequence | List | Event | Script | Locked | Frames | Rule |
|---|---|---|---|---|---|---|
${moved.sort((a, b) => (a.to.t ?? a.to.t0 ?? a.to.t1) - (b.to.t ?? b.to.t0 ?? b.to.t1)).map(m => `| ${m.seq} | ${m.kind} | ${m.id} | ${fmt(m.from)} | ${fmt(m.to)} | ${m.keys.map(k => frames(m.to[k] - m.from[k])).join(", ")} | ${m.locks.join(", ")} |`).join("\n")}

## 3. The narration

Lines whose recorded start or end differs from the script's plan by more than a frame. All 53 lines and 129 sentences are in \`events.json\` under \`narration\`, each with \`script: { t0, t1 }\`.

| Line | Script start | Recorded start | Script end | Recorded end | Ends later by |
|---|---|---|---|---|---|
${B.narration.filter(l => Math.abs(l.late_by) > 0.042 || Math.abs(l.runs_over_by) > 0.042).map(l => `| ${l.id} | ${l.script.t0} | ${l.t0 === l.script.t0 ? "=" : l.t0} | ${l.script.t1} | ${l.t1} | ${l.runs_over_by > 0 ? "+" : ""}${l.runs_over_by} |`).join("\n")}

## 4. The held silences

| Silence | Script | Locked | What gave way |
|---|---|---|---|
| After Keep your answer (digital zero) | 105.3 to 107.0, 1.7 s | ${B.zeros[0].t0} to 107.0, ${B.zeros[0].seconds} s | Nothing: the line ends earlier than planned and the zero begins where it ends. |
| The lot waits before the strike | 172.5 to 175.5, 3 s | ${v("plate-out")} to 175.5, ${T(175.5 - v("plate-out"))} s | This wait. N0502 ends at ${s1("N0502")}, ${r3(s1("N0502") - 172.33)} s later than planned, and the plate stays for its last words. |
| After the strike | 176.333 to 181.5, 5.17 s | the same | Nothing. It is protected: the strike stays on the music, and N0503 was recorded at 181.5. The squeeze was taken before the strike, by the wait above. |
| Two bars before the door (digital zero) | 327.5 to 332.5, 5 s | the same | Not yet whole: N0803 ends at ${s1("N0803")}, ${r3(s1("N0803") - 327.5)} s inside it. The silence was not shortened; the voice has to give (warnings). |
| After the door | 335.5 to 341.5; no voice from ${s1("N0803")} to 341.5 | the same | Nothing. |
| After the eighty-nine stop | 470.0 to 473.0, 3 s | the same | Nothing. |
| After Both are true | 494.73 to 498.0, 3.27 s | ${s1("N1004")} to 498.0, ${r3(498 - s1("N1004"))} s | Nothing: the hold grew. |

## 5. What stayed, and why

| What | Where | Why it did not move |
|---|---|---|
${KEPT.map(k => `| ${k.join(" | ")} |`).join("\n")}

## 6. What the lock could not make true

${warnings.map((w, i) => `${i + 1}. **${w.id}.** ${w.what}.\n   Needs: ${w.ask}.`).join("\n")}

## 7. Every hard cut against the words (on the record; nothing here needs a ruling)

${notes.map(x => `- ${x}.`).join("\n")}

## 8. Reading time of the type, after the lock

Strings held for less than 1.5 s and 0.3 s a word (the counter and the readout are not read once and are left out; the thirteen case names are a metric montage of 1.25 s by the script).

| String | Words | Held, s | Needs, s | Script held, s |
|---|---|---|---|---|
${reading.filter(x => x.held < x.needs - 1e-9 && !/^T(2[6-9]|3[0-8])[ab]$/.test(x.id)).map(x => `| ${x.id} ${x.string} | ${x.words} | ${x.held} | ${x.needs} | ${x.script_held} |`).join("\n")}

## 9. For the other departments

- \`src/type/type.js\` holds its own copy of the cue times (\`CUE\`). Those that moved: the rule's two lines, the group counts and names, the stones' tag, LISTED 15% UNDER, the plate, the counter's run, the figures at the openings, the readout's exit, 89, the Holmes lines and the three ember waves. \`node src/type/check.mjs\` lists each difference.
- \`src/timeline.json\`: the cut from the folder to the river (S07-folder / S07-weir-ahead) is now ${v("cut-river-2")}, not 236.0. The river reads every other time from \`events.json\` by id and follows without a change.
- Sound and music: every cue above is in \`events.json\` under \`sound\` and \`music\` with \`src: "voice"\`; the stone clicks are ${T((v("stones-end") - 142.5) / 20 * FPS)} frames apart, not 4.8.
- The card (kerbB): S02's shot starts at ${v("cut-card")} and its frames are the script's, ${T(v("cut-card") - 52)} s later; S08 shows the same frames ${T(v("card-slide-again-0") - v("card-slide-0"))} s after S02 (the script planned 254.0).
`;

const json = JSON.stringify(out, null, 1) + "\n", target = path.join(ROOT, "src/events.json"), mdTarget = path.join(ROOT, "src/events.changes.md");
if (fails.length) { console.error(`events.build.mjs: ${fails.length} of ${n} checks FAILED\n  ` + fails.join("\n  ")); process.exit(1); }
if (process.argv.includes("--plan")) { fs.writeSync(1, JSON.stringify(PLAN.out, null, 1) + "\n"); process.exit(0); }   // the script's times, as events.json stood before the lock
if (process.argv.includes("--check")) {
  const same = fs.existsSync(target) && fs.readFileSync(target, "utf8") === json && fs.existsSync(mdTarget) && fs.readFileSync(mdTarget, "utf8") === md;
  console.log(same ? `events.json is current and locked to the voice (${n} checks passed on two builds; ${warnings.length} warnings for the director in src/events.changes.md).` : "events.json is STALE: run node truth/events.build.mjs"); process.exit(same ? 0 : 1);
}
fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, json); fs.writeFileSync(mdTarget, md);
const derived = B.all.filter(e => e.src === "derived").length;
console.log(`events.build.mjs: ${n} checks passed on two builds (script, locked). Wrote ${target} and ${mdTarget}`);
console.log(`  ${sequences.length} sequences, ${B.shots.length} shots, ${B.text.length} strings in ${B.eventsCount} text events (and 1 prop), ${B.picture.length} picture cues, ${B.music.length} music cues, ${B.sound.length} sound cues, ${B.narration.length} lines, ${B.quiet.length} quiet passages.`);
console.log(`  Locked to ${out.lock.clock}: ${moved.length} events moved by ${Object.values(LOCK).filter(l => l.t !== l.script).length} cue rules; ${derived} still carry a derived time; the rest are the script's.`);
console.log(`  ${warnings.length} warnings for the director:`); for (const w of warnings) console.log(`   - ${w.id}: ${w.what.slice(0, 150)}${w.what.length > 150 ? "..." : ""}`);
