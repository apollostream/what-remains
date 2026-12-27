// audit.mjs : the checker the crew runs on its own work. It decides nothing; it compares with facts.mjs,
// lights.mjs and src/events.json and says where they differ. The keeper of the mathematics reads the report.
//
//   node video/feature/truth/audit.mjs                     self-test, then audit the script, the narration and events.json
//   node video/feature/truth/audit.mjs --state 262         what must be true of the picture at film time 262 s
//   node video/feature/truth/audit.mjs --frame FILE.json   check what a scene says it displays (format below)
//   node video/feature/truth/audit.mjs --text FILE...      list every number in a text that is not a fact
//   node video/feature/truth/audit.mjs --narration [FILE]  the strict audit of the spoken lines (default script/narration.json)
//
// A FRAME CLAIM is JSON, one object or a list of them. Only t is required; give what your scene draws:
//   { "scene": "river", "t": 262.0,                        film time in seconds (not shot-local time)
//     "texts": ["WORLDS LIT 1,670 OF 10,000"],             every string of type on screen, exactly
//     "lit": 1670, "of": 10000,                            lights (or lamps) alight, and out of how many
//     "lit_by_kind": [770, 420, 330, 150],                 blue, orange, green, amber
//     "widths": [567, 619, 425, 309], "blue_edge": 567,    strand widths and the blue edge, px of 1920
//     "stones_x": 288, "openings": [397, 216, 170, 77],    the stones; a gate's openings, px
//     "light": 0.167, "gain": 1,                           light in the frame as a share of the opening light (linear); exposure gain
//     "readout": 46, "tiles_by_kind": [11, 46, 30, 13],    the S07 readout; the hundred endings
//     "chord": [46, 25, 20, 9],                            the belief chord's balance (music)
//     "numbers": [89] }                                    any other figure shown or spoken: must be a fact
// Exit code 0 if nothing failed, 1 if anything did. WARN lines do not fail.

import fs from "node:fs";
import path from "node:path";
import * as F from "./facts.mjs";
import * as Lg from "./lights.mjs";

const { HYP, CLUES, L, STAGE, STAGE_PCT, LEGAL, round, HUNDRED, TEN_THOUSAND, SURVIVAL, WALK_AWAY, BAR_PCT, JOINT } = F;
const { FRAME, LIT, COUNT, COUNTERS, counterText, STRAND_PX, BLUE_EDGE_X, STONES, GATES, EXPOSURE, PATHS, ENDINGS, LAMP_PICTURE, PROBLEM_WATER, EMBERS } = Lg;
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, "..");
const sum = a => a.reduce((s, x) => s + x, 0);
const key = v => String(round(v, 3));

/* ----------------------------------------------- the legal numbers of the film */

/** FILM_LEGAL: facts.mjs LEGAL, plus every number lights.mjs computes, plus the worked figures of the script's
 *  appendix, each with where it comes from. Numbers about the car and its picture only. */
export const FILM_LEGAL = (() => {
  const m = new Map([...LEGAL].map(([k, v]) => [key(parseFloat(k)), v.slice()]));
  const add = (v, why) => { const k = key(v); if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(why)) m.get(k).push(why); };
  HYP.forEach((h, i) => {
    CLUES.forEach((c, k) => add(L[k][i], `likelihood of clue ${k + 1} if ${h.short}, as a fraction`));
    STAGE.forEach((row, k) => { add(round(row[i] * 100, 2), `belief in ${h.short} after ${k} clues, two decimals`); add(STRAND_PX[k][i], `${h.hue} strand width after ${k} clues, px`); add(Lg.STRAND_X[k][i + 1], `strand boundary after ${k} clues, px`); });
    JOINT.forEach((row, k) => add(round(row[i] * 100, 3), `${h.short} per hundred after ${k} clues`));
    GATES.forEach(g => { add(g.px[i], `opening of gate ${g.clue}, ${h.hue}, px`); add(round(g.exact[i], 1), `opening of gate ${g.clue}, ${h.hue}, exact px`); });
    COUNT.forEach((row, k) => add(row[i], `${h.hue} lights lit after ${k} gates`));
    add(LAMP_PICTURE[i].lit, `${h.hue} lamps lit after the price`); add(LAMP_PICTURE[i].out, `${h.hue} lamps out after the price`); add(LAMP_PICTURE[i].lamps, `${h.hue} lamps`); add(Lg.LOT.colsByKind[i], `${h.hue} columns of the lot`);
    add(ENDINGS.counts[i], `endings of kind ${h.hue}, of a hundred`);
    for (const o of ["told", "other"]) PATHS[o].stages.forEach((s, k) => { add(round(s.share[i] * 100, 2), `${o} order, ${h.short} share after ${k} clues`); add(round(s.perHundred[i], 3), `${o} order, ${h.short} per hundred after ${k} clues`); });
  });
  GATES.forEach(g => { add(g.sumPx, `gate ${g.clue}: sum of drawn openings, px`); add(round(g.sumExact, 1), `gate ${g.clue}: sum of exact openings, px`); add(round(g.passShare * 100, 2), `gate ${g.clue}: share of water that passes`); });
  LIT.forEach((x, k) => { add(x, `lights lit after ${k} gates`); add(EMBERS[k], `embers after ${k} gates`); });
  WALK_AWAY.forEach((p, k) => { add(round(p * 100, 2), `Walk away after ${k} clues, two decimals`); add(Math.abs(PROBLEM_WATER[k].px), `problem water to the stones after ${k} clues, px`); add(Math.abs(PROBLEM_WATER[k].points), `problem water to the stones after ${k} clues, points`); });
  for (const o of ["told", "other"]) PATHS[o].stages.forEach((s, k) => { add(s.blueEdgeX, `${o} order, blue edge after ${k} clues, px`); add(s.soundPct, `${o} order, sound share after ${k} clues, whole percent`); add(round(s.litPerHundred, 3), `${o} order, lit of a hundred after ${k} clues`); add(round(s.walkAway * 100, 2), `${o} order, Walk away after ${k} clues`); });
  add(round(BAR_PCT - PATHS.other.stages[1].walkAway * 100, 2), "other order: short of the stones after the mechanic alone, points");
  add(STONES.x, "the stones, x"); add(STONES.groups, "groups of stones"); add(100 - BAR_PCT, "the stones, percent in from the blue bank"); add(FRAME.W, "the valley: the frame width, px"); add(FRAME.W / 2, "the middle of the valley, px"); add(FRAME.W / 2 - BLUE_EDGE_X[2], "blue edge short of the middle after the folder, px");
  SURVIVAL.forEach((s, k) => { add(round(s, 4), `light at locked exposure after ${k} gates`); add(EXPOSURE.lightShown[k], `light after ${k} gates, as the script says it`); add(round(s * 100, 3), `lit of a hundred after ${k} clues, exact`); });
  add(round(EXPOSURE.gain, 1), "the one exposure change, times"); add(round(EXPOSURE.gain, 2), "the one exposure change, times"); add(round(EXPOSURE.stops, 1), "the one exposure change, stops"); add(round(EXPOSURE.stops, 2), "the one exposure change, stops");
  const out1 = sum(LAMP_PICTURE.map(p => p.out)), notSound = sum(LAMP_PICTURE.slice(1).map(p => p.lit));
  add(out1, "lamps fully out after the price"); add(round(100 - SURVIVAL[1] * 100, 2), "of a hundred dark after the price, exact"); add(notSound, "lit lamps that are not sound"); add(notSound + .25, "lit lamps that are not sound, with the quarter lamp");
  add(Lg.LAMPS[Lg.QUARTER_LAMP].passPrice, "lights the quarter lamp keeps"); add(.25, "the quarter lamp's brightness"); add(Lg.LOT.cols, "columns of the lot"); add(Lg.LOT.rows, "rows of the lot"); add(Lg.LOT.cellW, "lot cell width, px");
  add(ENDINGS.warm, "endings still warm"); add(ENDINGS.stopped, "endings stopped"); add(ENDINGS.tileW, "ending tile width, px");
  // the worked figures of appendix A5: what the three problem kinds do together, as they stand when the clue arrives
  CLUES.forEach((c, k) => { const before = JOINT[k].slice(1), others = sum(before.map((x, i) => x * L[k][i + 1])) / sum(before);
    add(round(others * 100, 1), `clue ${k + 1}: how often it shows with something wrong, weighted`); add(round(others / L[k][0], k === 1 ? 2 : 1), `clue ${k + 1}: likelihood ratio, something wrong against sound`); add(round(others, 3), `clue ${k + 1}: how often it shows with something wrong, as a fraction`);
    add(round(sum(before) * 100, 2), `problem kerbs per hundred before clue ${k + 1}`); add(round((JOINT[k][0] - JOINT[k + 1][0]) * 100, 3), `sound kerbs per hundred lost at clue ${k + 1}`); });
  add(round(sum(JOINT[3].slice(1)) * 100, 3), "problem kerbs per hundred after clue 3");
  add(round(100 / 9, 2), "one in nine, as a percent"); add((100 - BAR_PCT) / 100, "the stones, as a fraction of the valley from the blue bank");
  STAGE.forEach((row, k) => { let c = 0; row.slice(0, 3).forEach((p, i) => { c += p; add(round(c * 100, 1), `strand boundary after ${k} clues, percent of the valley`); }); add(Math.abs(round(WALK_AWAY[k] * 100 - BAR_PCT, 1)), `problem water to the stones after ${k} clues, points, one decimal`); });
  [20, 15, 10].forEach((p, i) => add(F.PRIOR_PCT[i + 1] * 100, `${HYP[i + 1].hue} lights in the lot`)); add(F.PRIOR_PCT[0] * 100, "blue lights in the lot");
  return m;
})();
const legal = v => FILM_LEGAL.has(key(v));

/** Ratios a voice may say as "a in b": likelihoods, the weighted likelihoods of the problem kinds, shares, the bar. */
const RATIOS = (() => {
  const r = [];
  HYP.forEach((h, i) => { CLUES.forEach((c, k) => r.push([L[k][i], `likelihood of clue ${k + 1} if ${h.short}`])); STAGE.forEach((row, k) => r.push([row[i], `belief in ${h.short} after ${k} clues`])); });
  CLUES.forEach((c, k) => { const b = JOINT[k].slice(1); r.push([sum(b.map((x, i) => x * L[k][i + 1])) / sum(b), `clue ${k + 1} with something wrong, weighted`]); r.push([1 - sum(JOINT[k + 1].slice(1)) / sum(b), `problem kerbs lost at clue ${k + 1}`]); r.push([1 - L[k][0], `sound kerbs lost at clue ${k + 1}`]); });
  WALK_AWAY.forEach((p, k) => r.push([p, `Walk away after ${k} clues`]));
  r.push([BAR_PCT / 100, "the bar"], [1 / F.CARS, "one kerb of the hundred"]);
  return r;
})();

/* ------------------------------------------------------------ finding numbers */

const WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const NUM_RE = /(?<![#\w.])(\d+(?:,\d{3})*(?:\.\d+)?)(?![\w])|(?<![\w.#])(\.\d+)(?!\w)|\b((?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?|ten thousand|a hundred thousand|a hundred|one hundred|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)\b/gi;
/** Every number in a text, digits or words: [{ token, value, index, end, word }]. */
export function findNumbers(text) {
  const out = [];
  for (const m of text.matchAll(NUM_RE)) {
    let v;
    if (m[1]) v = parseFloat(m[1].replace(/,/g, "")); else if (m[2]) v = parseFloat(m[2]);
    else { const w = m[3].toLowerCase(); v = w === "ten thousand" ? 10000 : w === "a hundred thousand" ? 100000 : w === "a hundred" || w === "one hundred" ? 100 : sum(w.split(/[- ]/).map(x => WORDS[x])); }
    if (Number.isFinite(v)) out.push({ token: m[0], value: v, index: m.index, end: m.index + m[0].length, word: !!m[3] });
  }
  return out;
}

/** The strict audit, for words that are spoken or set as type: every number must be a fact, or the two halves of a
 *  ratio ("one in five", "seven sound cars in ten", "one time in nine") that is within half a point of a fact, or
 *  within 1.2 points if the sentence says about. The fact it matched is reported, for a person to check that it is the right one.
 *  Returns { hits: [not facts], ratios: [{ phrase, value, fact, exact }], numbers: count }. */
export function auditSpoken(text) {
  const nums = findNumbers(text), hits = [], ratios = [], used = new Set();
  for (let i = 0; i + 1 < nums.length; i++) {
    const between = text.slice(nums[i].end, nums[i + 1].index);
    if (!/^(?:\s+[A-Za-z]+){0,3}\s+in\s+$/.test(between) && !/^\s+of\s+$/.test(between)) continue;
    const v = nums[i].value / nums[i + 1].value, near = RATIOS.map(([x, why]) => [Math.abs(x - v), x, why]).sort((a, b) => a[0] - b[0]), best = near[0];
    used.add(i).add(i + 1);
    const phrase = text.slice(nums[i].index, nums[i + 1].end);
    const sentence = text.slice(Math.max(text.lastIndexOf(".", nums[i].index), text.lastIndexOf("?", nums[i].index)) + 1, nums[i].index), about = /\babout\b/i.test(sentence);
    if (best[0] <= .005 || (about && best[0] <= .012)) ratios.push({ phrase, value: v, fact: best[2], factValue: best[1], exact: best[0] < 1e-9, about, also: near.slice(1).filter(x => x[0] <= (about ? .012 : .005)).map(x => `${x[2]}, ${round(x[1] * 100, 2)}%`) });
    else hits.push({ token: phrase, value: v, index: nums[i].index, why: `${round(v * 100, 1)}% is not within half a point of a fact${about ? " (1.2 points, with about)" : ""}; nearest is ${best[2]} at ${round(best[1] * 100, 2)}%` });
    i++;
  }
  nums.forEach((x, i) => { if (!used.has(i) && !legal(x.value)) hits.push({ token: x.token, value: x.value, index: x.index, why: "not a fact" }); });
  return { hits, ratios, numbers: nums.length };
}

/* ----------------------------------------------------- events.json, if it exists */

const EVENTS_PATH = path.join(ROOT, "src/events.json");
export const EVENTS = fs.existsSync(EVENTS_PATH) ? JSON.parse(fs.readFileSync(EVENTS_PATH, "utf8")) : null;
const TIMES = new Set();
if (EVENTS) (function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if ((k === "t" || k === "t0" || k === "t1" || k === "seconds" || k === "est_duration" || k === "pause_after") && typeof v === "number") { TIMES.add(key(v)); TIMES.add(key(round(v, 1))); } else walk(v); } })(EVENTS);

/** Numbers that are about the film and not about the car, with the reason each is allowed in a script or a bible. */
const PRODUCTION = new Map(Object.entries({
  660: "length of the film, s", 24: "frames a second", 1920: "frame width", 1080: "delivery height", 804: "active picture height", 264: "bars", 2.5: "seconds to a bar", 15840: "frames", 2.39: "aspect ratio", 120: "frames of Shot K; px a second of the credit",
  1890: "year of The Sign of the Four; the seed", 53: "narration lines", 760: "words", 12: "sequences; frames of the last fade", 13: "cases of the page",
}).map(([k, v]) => [key(parseFloat(k)), v]));
if (EVENTS) {
  for (const t of EVENTS.text) if (t.size_px) PRODUCTION.set(key(t.size_px), (PRODUCTION.get(key(t.size_px)) ?? "") + " type size, px");
  for (const l of EVENTS.narration) for (const sp of [l.speed, ...(l.cues ?? []).map(c => c.speed)].flat()) PRODUCTION.set(key(sp), "voice speed (planned; director's ruling 7 supersedes)");
  for (const [v, why] of [[900, "y of the halted credit, of 1080"], [500, "y where the credit stops, of 1080"], [560, "y of the second credit, of 1080"], [108, "tile height, of 1080"], [216, "lot cell height, of 1080"], [1536, "width of the near-full tile"], [864, "height of the near-full tile, of 1080"], [1.25, "half a bar, s"], [35, "camera angle in S09, degrees"]]) PRODUCTION.set(key(v), why);
}
// The script's paragraphs for S01 to S11 are still on the draft 2 script clock: events.json keeps every instant of that build.
if (EVENTS?.script_clock) for (const t of [...EVENTS.script_clock.times, ...EVENTS.script_clock.sequences.flatMap(q => [q.t0, q.t1])]) TIMES.add(key(t));
const LINE_ENDS = EVENTS ? EVENTS.narration.flatMap(l => [l.script?.t1 ?? l.t1, l.t1]) : [];      // planned to the hundredth (kept as script.t1 since the edit lock) and recorded; a script prints them to the tenth
const isTime = v => TIMES.has(key(v)) || LINE_ENDS.some(t => Math.abs(t - v) <= .051);
/** Lines of a script that carry only production numbers: the sequence map's rows and the sequence headers. */
const PRODUCTION_LINE = /^\| (S\d\d|) \||^\*\*Start /;

/** The wide audit, for a script or a bible: every number is a fact, a time in events.json, a production number,
 *  or it is listed. Returns [{ line, token, value, text }]. A report, not a verdict: a person reads every hit, and
 *  a legal number can still be attached to the wrong thing. */
export function auditText(text) {
  const out = [];
  text.split("\n").forEach((line, ln) => {
    for (const x of findNumbers(line)) {
      if (PRODUCTION_LINE.test(line) || legal(x.value) || isTime(x.value) || PRODUCTION.has(key(x.value))) continue;
      out.push({ line: ln + 1, token: x.token, value: x.value, text: line.trim() });
    }
  });
  return out;
}

/* ----------------------------------------------- what must be true at a time */

const ev = id => EVENTS.picture.find(p => p.id === id);
/** The state of the counted picture at film time t, from events.json and the truth. Ranges where it is changing. */
export function stateAt(t) {
  if (!EVENTS) throw new Error("audit.mjs: src/events.json not found; run node truth/events.build.mjs");
  const gates = ["gate-1-strike", "gate-2-contact", "gate-3-contact"].map(ev), levels = ["level-1", "level-2", "level-3"].map(ev);
  const passed = gates.filter(g => t >= g.t1 - 1e-9).length, inGate = gates.findIndex(g => t >= g.t0 - 1e-9 && t < g.t1 - 1e-9);
  const levelled = levels.filter(l => t >= l.t1 - 1e-9).length, inLevel = levels.findIndex(l => t >= l.t0 - 1e-9 && t < l.t1 - 1e-9);
  const seq = EVENTS.sequences.find(s => t >= s.t0 && t < s.t1)?.id ?? null;
  const run = ev("counter-runs"), tenThousand = t >= run.t1 - 1e-9, lotStart = ev("lift").t0, riverEnd = EVENTS.sequences.find(s => s.id === "S09").t1;
  const counted = t >= lotStart && t < riverEnd;                 // the lot and the river: where lights are counted
  const exp = EVENTS.exposure.find(e => t >= e.t0 - 1e-9 && t < e.t1 - 1e-9) ?? null;
  const st = { t, f: Math.round(t * FRAME.FPS), seq, counted, gates_passed: passed, in_gate: inGate + 1 || null, levellings_done: levelled, in_levelling: inLevel + 1 || null };
  if (counted) {
    const of = tenThousand ? 10000 : 100, perLamp = of === 100;
    const whole = k => perLamp ? (k === 0 ? HUNDRED[0].whole : HUNDRED[1].whole) : COUNT[k];
    if (inGate >= 0) { st.lit_range = [sum(whole(inGate + 1)), sum(whole(inGate))]; st.lit_by_kind_range = whole(inGate + 1).map((x, i) => [x, whole(inGate)[i]]); }
    else { st.lit = sum(whole(passed)); st.lit_by_kind = whole(passed); st.counter = counterText(st.lit, of); }
    st.of = t >= run.t0 && t < run.t1 ? [100, 10000] : of;
    if (perLamp && passed >= 1) st.quarter_lamp = { lamp: Lg.QUARTER_LAMP, brightness: .25, note: "37 lamps lit and one at a quarter: 37.25 of a hundred in light" };
    if (inLevel >= 0) { st.widths_range = STRAND_PX[inLevel].map((w, i) => [Math.min(w, STRAND_PX[inLevel + 1][i]), Math.max(w, STRAND_PX[inLevel + 1][i])]); st.blue_edge_range = [BLUE_EDGE_X[inLevel], BLUE_EDGE_X[inLevel + 1]].sort((a, b) => a - b); }
    else { st.widths = STRAND_PX[levelled]; st.blue_edge = BLUE_EDGE_X[levelled]; }
    st.stones_x = t >= ev("stones-laid").t0 ? STONES.x : null;
    if (exp) { if (exp.ramp) { st.light_range = [exp.light_from, exp.light_to].sort((a, b) => a - b); st.gain_range = [exp.gain_from ?? exp.gain, exp.gain_to ?? exp.gain]; } else { st.light = exp.light; st.gain = exp.gain; } }
    st.chord = passed < 3 ? STAGE_PCT[passed] : STAGE[3].map(p => round(p * 100, 2));
  }
  const r = EVENTS.text.find(x => x.readout && t >= x.t0 && t < x.t1);              // 30 to 46 (S07) and, since ruling 33c, 46 to 11 (S08)
  if (r) st.readout = t < r.counts.t1 ? [r.from, r.to].sort((a, b) => a - b) : r.to;
  if (t >= ev("tiles-divide-100").t && seq === "S10") { st.tiles = 100; st.tiles_by_kind = t >= ev("tiles-stop").t1 ? ENDINGS.counts : null; st.warm_tiles = t >= ev("tiles-stop").t1 ? ENDINGS.warm : [ENDINGS.warm, 100]; }
  st.shot_k = EVENTS.shot_k.find(k => t >= k.t0 && t < k.t1)?.use ?? null;
  st.digital_zero = EVENTS.digital_zero.some(z => t >= z.t0 && t < z.t1);
  st.texts = EVENTS.text.filter(x => !x.prop && x.string && t >= x.t0 - 1e-9 && t < x.t1 - 1e-9 && !(x.hidden ?? []).some(h => t >= h.t0 && t < h.t1)).map(x => x.readout ? `${x.from}..${x.to}` : x.string);
  if (st.shot_k) st.texts = [];                                  // nothing is ever laid over Shot K
  return st;
}

/** Check one frame claim against stateAt(t). Returns [{ level: "ok" | "FAIL" | "WARN", what, expected, got }]. */
export function auditFrame(claim) {
  const res = [], st = stateAt(claim.t);
  const say = (level, what, expected, got) => res.push({ level, what, expected, got });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const within = (x, [lo, hi], tol = 0) => x >= lo - tol && x <= hi + tol;
  const cmp = (name, got, exact, range, tol = 0) => {
    if (got === undefined) return;
    if (exact !== undefined && exact !== null) say(typeof got === "number" ? (Math.abs(got - exact) <= tol ? "ok" : "FAIL") : same(got, exact) ? "ok" : "FAIL", name, exact, got);
    else if (range) say(Array.isArray(got) ? (got.every((x, i) => within(x, range[i], tol)) ? "ok" : "FAIL") : within(got, range, tol) ? "ok" : "FAIL", name + " (changing on this frame: must lie between)", range, got);
    else say("WARN", name + ": nothing is counted at this time", null, got);
  };
  cmp("lit", claim.lit, st.lit, st.lit_range);
  cmp("lit_by_kind", claim.lit_by_kind, st.lit_by_kind, st.lit_by_kind_range);
  if (claim.of !== undefined) say(Array.isArray(st.of) ? (st.of.includes(claim.of) ? "ok" : "FAIL") : claim.of === st.of ? "ok" : "FAIL", "of", st.of, claim.of);
  if (claim.lit !== undefined && claim.lit_by_kind) say(sum(claim.lit_by_kind) === claim.lit ? "ok" : "FAIL", "lit is the sum of lit_by_kind", claim.lit, sum(claim.lit_by_kind));
  cmp("widths", claim.widths, st.widths, st.widths_range);
  if (claim.widths) say(sum(claim.widths) === FRAME.W ? "ok" : "FAIL", "widths add to the valley", FRAME.W, sum(claim.widths));
  cmp("blue_edge", claim.blue_edge, st.blue_edge, st.blue_edge_range, .5);
  if (claim.widths && claim.blue_edge !== undefined) say(Math.abs(claim.widths[0] - claim.blue_edge) <= .5 ? "ok" : "FAIL", "the blue edge is the blue strand's width", claim.widths[0], claim.blue_edge);
  if (claim.stones_x !== undefined) say(claim.stones_x === STONES.x && st.stones_x !== null ? "ok" : "FAIL", "stones_x", st.stones_x === null && st.counted ? "not laid yet" : STONES.x, claim.stones_x);
  if (claim.openings) { const g = GATES.find(g => same(g.px, claim.openings)); const want = st.gates_passed < 3 ? GATES[Math.max(1, st.gates_passed)] : GATES[2];
    say(g && g.clue === want.clue ? "ok" : "FAIL", `openings of gate ${want.clue} (${want.key})`, want.px, claim.openings); }
  cmp("light", claim.light, st.light, st.light_range, st.light !== undefined ? st.light * .02 : .002);
  cmp("gain", claim.gain, st.gain, st.gain_range, .01);
  if (claim.light !== undefined && claim.lit !== undefined && st.of === 10000) { const g = claim.gain ?? st.gain ?? 1, want = claim.lit / 10000 * g; say(Math.abs(claim.light - want) <= want * .02 + 1e-6 ? "ok" : "FAIL", "brightness is count: light = lit / 10,000 x gain", round(want, 5), claim.light); }
  if (claim.readout !== undefined) { if (st.readout === undefined) say("FAIL", "readout: none is on screen at this time", null, claim.readout);
    else { cmp("readout", claim.readout, Array.isArray(st.readout) ? undefined : st.readout, Array.isArray(st.readout) ? st.readout : undefined); if (claim.blue_edge !== undefined) say(claim.readout === Math.round(claim.blue_edge / FRAME.W * 100) ? "ok" : "FAIL", "the readout is the blue strand's share on this frame, whole percent", Math.round(claim.blue_edge / FRAME.W * 100), claim.readout); } }
  if (claim.tiles_by_kind) say(same(claim.tiles_by_kind, ENDINGS.counts) ? "ok" : "FAIL", "tiles_by_kind", ENDINGS.counts, claim.tiles_by_kind);
  if (claim.warm_tiles !== undefined) cmp("warm_tiles", claim.warm_tiles, Array.isArray(st.warm_tiles) ? undefined : st.warm_tiles ?? ENDINGS.warm, Array.isArray(st.warm_tiles) ? st.warm_tiles : undefined);
  if (claim.chord) { const want = st.chord ?? (claim.t >= ev("gate-3-contact").t1 ? STAGE[3].map(p => round(p * 100, 2)) : STAGE_PCT[0]); say(claim.chord.every((x, i) => Math.abs(x - want[i]) <= .006) && claim.chord.length === 4 ? "ok" : "FAIL", "belief chord balance", want, claim.chord); }
  for (const v of claim.numbers ?? []) say(legal(v) ? "ok" : "FAIL", `number ${v}` + (legal(v) ? `: ${FILM_LEGAL.get(key(v))[0]}` : " is not a fact"), "a fact", v);
  for (const s of claim.texts ?? []) {
    const sched = EVENTS.text.filter(x => x.string === s || (x.readout && /^\d+$/.test(s) && +s >= Math.min(x.from, x.to) && +s <= Math.max(x.from, x.to) && st.readout !== undefined));
    if (/^(CURBS|LIGHTS|WORLDS) LIT/.test(s)) { say(st.counter === s || (st.lit_range && COUNTERS.length && /^(CURBS|LIGHTS) LIT [\d,]+ OF [\d,]+$/.test(s) && within(+s.split(" ")[2].replace(/,/g, ""), st.lit_range)) ? "ok" : "FAIL", "the counter is true on this frame", st.counter ?? (st.lit_range ? `between ${st.lit_range}` : "no counter"), s); if (!st.texts.some(x => /^(CURBS|LIGHTS) LIT/.test(x)) && !st.lit_range) say("FAIL", "the counter is not on screen at this time", st.texts, s); continue; }
    if (st.shot_k) { say("FAIL", "nothing is ever laid over Shot K", [], s); continue; }
    const a = sched.some(x => x.readout) ? { hits: [], numbers: 0 } : auditSpoken(s);     // a readout's figure is checked against the edge, above
    if (a.hits.length) say("FAIL", `text "${s}" carries a number that is not a fact`, "facts only", a.hits.map(h => h.token).join(", "));
    if (!sched.length) say(a.numbers && st.seq !== "S12" ? "FAIL" : "WARN", `text "${s}" is not a string of events.json` + (a.numbers && st.seq !== "S12" ? ": a figure the script does not set" : ""), st.texts, s);
    else if (!sched.some(x => claim.t >= x.t0 - 1e-9 && claim.t < x.t1 - 1e-9)) say("FAIL", `text "${s}" is not scheduled at ${claim.t}`, sched.map(x => `${x.t0} to ${x.t1}`).join("; "), claim.t);
    else if (!a.hits.length) say("ok", `text "${s}"`, s, s);
  }
  if (claim.texts) for (const s of st.texts) if (!claim.texts.includes(s) && !/\.\./.test(s)) say("WARN", `events.json has "${s}" on screen at ${claim.t}; the claim does not list it`, s, null);
  return res;
}

/* --------------------------------------------------------------- self-test */

export function selfTest() {
  const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) fails.push(what); };
  const bad = r => r.filter(x => x.level === "FAIL").length;
  ok(["Fifty-five are sound cars at a fair price.", "One in five.", "Seven sound cars in ten have a folder like this. Of the others, about one in three.", "Eight in a hundred do.", "About one time in nine, it is the car you wanted.", "The other twenty-six have this price too.", "Three problems. One act. Eighty-nine in a hundred."].every(s => auditSpoken(s).hits.length === 0), "the spoken figures of the script pass");
  ok(auditSpoken("One in six.").hits.length === 1 && auditSpoken("Sixty-four go dark.").hits.length === 1 && auditSpoken("Forty-seven is not enough.").hits.length === 1 && auditSpoken("One time in seven.").hits.length === 1 && auditSpoken("Of the others, one in three.").hits.length === 1, "wrong spoken figures are caught: one in six, sixty-four, forty-seven, one in seven, and one in three without its about");
  ok(auditSpoken("about one in three").ratios[0].exact === false && auditSpoken("One in five").ratios[0].exact === true, "a ratio says whether it is exact or about");
  ok(auditText("blue 567 px, orange 619; openings 397, 216, 170, 77; 18.3 times; 62.75; .70").length === 0 && auditText("blue 568 px; .71; 18.4 times").length === 3, "the wide audit knows the geometry and flags near misses");
  ok(findNumbers("#338ced x 288 .35 1,670 forty-six").map(x => x.value).join() === "288,0.35,1670,46", "numbers are found in digits, leading-dot decimals and words; colours are not numbers");
  if (EVENTS) {
    // sample times come from events.json wherever the edit can move them (the dark, the verdict and S10 moved in round 3)
    // FINAL LOCK OF ROUND 3: the film is 660 s. The sample times typed below are round 3's; cm() carries them onto the film clock by events.json's clock map.
    const cm = t => t + EVENTS.meta.clock_map.steps.filter(x => t >= x.from).at(-1).add;
    const P_ = id => EVENTS.picture.find(p => p.id === id), X_ = id => EVENTS.text.find(x => x.id === id), mid = e => (e.t0 + e.t1) / 2;
    const tDark = (P_("gate-3-contact").t1 + P_("level-3").t0) / 2, tHalf = mid(X_("T17")), t89 = mid(X_("T18")), tTiles = P_("tiles-stop").t1 + 2, l3 = stateAt(mid(P_("level-3")));
    const s = stateAt(cm(262)), d = stateAt(tDark), o = stateAt(tHalf), l = stateAt(cm(280));
    ok(s.lit === 1670 && s.counter === COUNTERS[4] && s.widths.join() === "567,619,425,309" && Math.abs(s.light - .167) < 1e-12 && s.gates_passed === 2 && s.levellings_done === 1, "at 262.0: 1,670 lit, widths still 567, 619, 425, 309, light 0.167");
    ok(d.lit === 546 && d.light === SURVIVAL[3] && d.gain === 1 && d.blue_edge === 885 && o.light === 1 && Math.abs(o.gain - 18.31) < .005 && o.blue_edge === 217 && o.texts.includes("ONE HALF"), "after the door the frame is at 0.0546; under ONE HALF it is back at 1");
    ok(l3.in_levelling === 3 && l3.blue_edge_range.join() === "217,885" && l3.readout.join() === "11,46" && stateAt(P_("level-3").t1 + 1).readout === 11 && stateAt(mid(X_("T41"))).texts.includes("30"), "in the third levelling the readout is between 11 and 46, and rests at 11; 30 stands in the lot after about thirty");
    ok(l.in_levelling === 2 && l.blue_edge_range.join() === "567,885" && l.readout.join() === "30,46", "at 280.0 the water is levelling and the readout is counting");
    ok(stateAt(cm(117)).shot_k === 2 && stateAt(cm(117)).texts.length === 0 && stateAt(cm(330)).digital_zero && stateAt(cm(170)).counter === COUNTERS[1] && stateAt(cm(190)).counter === COUNTERS[2] && stateAt(cm(190)).lit_by_kind.join() === "11,12,8,6", "Shot K carries nothing; 330.0 is digital zero; the lot's counters");
    ok(bad(auditFrame({ t: cm(262), texts: [COUNTERS[4]], lit: 1670, of: 10000, lit_by_kind: [770, 420, 330, 150], widths: [567, 619, 425, 309], blue_edge: 567, stones_x: 288, light: .167, gain: 1, chord: [46, 25, 20, 9] })) === 0, "a true frame passes");
    ok(bad(auditFrame({ t: cm(262), texts: [COUNTERS[3]], lit: 1671, widths: [885, 483, 379, 173], light: .37 })) === 5, "a false frame fails five times: old counter, wrong count, levelled too soon, too bright, and brighter than its count");
    ok(bad(auditFrame({ t: tHalf, texts: ["46"], light: 1, lit: 546, gain: EXPOSURE.gain })) === 1 && bad(auditFrame({ t: t89, texts: ["89"], numbers: [89, 88] })) === 1 && bad(auditFrame({ t: cm(117), texts: [COUNTERS[1]] })) >= 1 && bad(auditFrame({ t: cm(170), texts: ["WORLDS LIT 100 OF 100"] })) >= 1, "a readout out of its time, an 88 and type over Shot K are caught");
    ok(bad(auditFrame({ t: cm(280), blue_edge: 700, readout: 36, widths: [700, 560, 400, 260] })) === 0 && bad(auditFrame({ t: cm(280), blue_edge: 700, readout: 46 })) === 1 && bad(auditFrame({ t: tTiles, tiles_by_kind: [11, 46, 30, 12] })) === 1, "a levelling frame is checked between its ends; the readout follows the edge; 11, 46, 30, 12 is refused");
  }
  return { ok: fails.length === 0, checks: n, fails };
}

/* ----------------------------------------------------------------------- CLI */

function printFrame(claims) {
  let failed = 0;
  for (const c of claims) {
    const res = auditFrame(c), f = res.filter(r => r.level === "FAIL").length; failed += f;
    console.log(`${c.scene ?? "frame"} at ${c.t} s (frame ${Math.round(c.t * FRAME.FPS)}): ${res.length} checks, ${f} failed`);
    for (const r of res) if (r.level !== "ok" || process.argv.includes("--verbose")) console.log(`  ${r.level.padEnd(4)} ${r.what}\n         expected ${JSON.stringify(r.expected)}\n         got      ${JSON.stringify(r.got)}`);
  }
  return failed;
}
function printNarration(file) {
  const lines = JSON.parse(fs.readFileSync(file, "utf8")).lines; let bad = 0, nums = 0; const about = [];
  for (const l of lines) { const a = auditSpoken(l.text); nums += a.numbers; for (const h of a.hits) { bad++; console.log(`  ${l.id}: "${h.token}" ${h.why}  | ${l.text}`); } for (const r of a.ratios) about.push(`${l.id} "${r.phrase}" = ${round(r.value * 100, 1)}%: ${r.fact}, ${round(r.factValue * 100, 2)}%${r.exact ? "" : r.about ? "  (said with about)" : "  (rounded)"}${r.also.length ? "\n        also: " + r.also.join("; ") : ""}`); }
  console.log(`narration: ${lines.length} lines, ${nums} number words, ${bad} not facts.`);
  if (about.length) console.log("  ratios as spoken, with the nearest fact (a person checks that it is the fact the line means):\n    " + about.join("\n    "));
  return bad;
}
function printText(file) {
  const hits = auditText(fs.readFileSync(file, "utf8"));
  for (const h of hits) console.log(`${file}:${h.line}: ${h.token}  | ${h.text.slice(0, 120)}`);
  console.log(`${file}: ${hits.length} number(s) that are not facts, times or production numbers.`);
  return hits.length;
}

const isMain = typeof process !== "undefined" && process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href;
if (isMain) {
  const args = process.argv.slice(2).filter(a => a !== "--verbose"), t = selfTest();
  if (!t.ok) { console.error(`audit.mjs SELF-TEST FAILED: ${t.fails.length} of ${t.checks}\n  ` + t.fails.join("\n  ")); process.exit(1); }
  let failed = 0;
  if (args[0] === "--state") console.log(JSON.stringify(stateAt(parseFloat(args[1])), null, 1));
  else if (args[0] === "--frame") { const c = JSON.parse(fs.readFileSync(args[1], "utf8")); failed = printFrame(Array.isArray(c) ? c : [c]); }
  else if (args[0] === "--text") for (const f of args.slice(1)) failed += printText(f);
  else if (args[0] === "--narration") failed = printNarration(args[1] ?? path.join(ROOT, "script/narration.json"));
  else {
    console.log(`audit.mjs self-test: ${t.checks} checks passed. ${FILM_LEGAL.size} legal numbers.\n`);
    failed += printNarration(path.join(ROOT, "script/narration.json"));
    if (EVENTS) { let bad = 0, nn = 0; for (const x of EVENTS.text) if (x.string) { const a = auditSpoken(x.string.replace(/\b1890\b/, "")); nn += a.numbers; for (const h of a.hits) { bad++; console.log(`  ${x.id}: "${h.token}" ${h.why}  | ${x.string}`); } }
      console.log(`events.json: ${EVENTS.text.length} strings on screen, ${nn} numbers in them, ${bad} not facts.`); failed += bad; }
    console.log(""); printText(path.join(ROOT, "script/shooting-script.md"));          // a report to be read; it does not fail the run
  }
  process.exit(failed ? 1 : 0);
}
