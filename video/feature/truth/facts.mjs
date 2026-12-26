// facts.mjs : the single source of every number in the film "What Remains: the used car".
//
// Owner: Script Supervisor and Keeper of the Mathematics.
// Rule: no department types a number about the car. It imports this module, or it quotes a value printed by it.
//
//   node video/feature/truth/facts.mjs            run the self-test and print the tables
//   node video/feature/truth/facts.mjs --json     print every fact as JSON (for Python: json.loads of the output)
//   node video/feature/truth/facts.mjs --md       print the tables as Markdown (the ones in the craft bible)
//   node video/feature/truth/facts.mjs --audit FILE [FILE...]   list every number in a text file that is not a fact
//
// Inputs are fixed and are the same as the built-in used-car example of the page (index.html) and of the
// first film (video/film.html). Everything else is computed. Inputs are held as whole percents so that the
// self-test can check the arithmetic exactly, in integers, with no floating point.

/* ------------------------------------------------------------------ inputs */

export const HYP = [
  { key: "sound",    short: "Sound",          name: "A sound car at a fair price",     page: "It is a sound car at a fair price",                 action: "Buy it",    colour: "#338ced", hue: "blue" },
  { key: "fault",    short: "Known fault",    name: "A fault the seller knows about",  page: "It has a mechanical fault the seller knows about", action: "Walk away", colour: "#e76624", hue: "orange" },
  { key: "accident", short: "Hidden damage",  name: "Accident damage, covered up",     page: "It has accident damage that was covered up",       action: "Walk away", colour: "#00a888", hue: "green" },
  { key: "other",    short: "Something else", name: "Something else is wrong",         page: "Something else is wrong with the deal",            action: "Walk away", colour: "#d28e05", hue: "amber" },
];
export const N = HYP.length;

export const PRIOR_PCT = [55, 20, 15, 10];                    // what you believe before you look closer

export const CLUES = [                                        // L_PCT[i] = how often you would see this clue if possibility i were true
  { key: "price",    text: "It is priced 15% under similar listings",                      L_PCT: [20, 60, 55, 60] },
  { key: "records",  text: "The seller has a full folder of service records",              L_PCT: [70, 35, 40, 25] },
  { key: "mechanic", text: "The seller would rather I did not take it to my own mechanic", L_PCT: [ 8, 60, 50, 45] },
];
export const CHECKS = [                                       // things you could still go and check (the page's list)
  { key: "inspection", text: "An independent mechanic finds nothing wrong",              L_PCT: [90, 25, 50, 70] },
  { key: "paint",      text: "The paint is thicker on one panel than the others",        L_PCT: [ 5,  6, 75, 10] },
  { key: "claim",      text: "The history report shows an insurance claim",              L_PCT: [ 6, 10, 60, 15] },
  { key: "warm",       text: "The engine is already warm when I arrive for the test drive", L_PCT: [25, 65, 30, 30] },
];
export const BAR_PCT = 85;                                    // "I will act once one action passes"
export const BAR = BAR_PCT / 100;
export const CARS = 100;                                      // "picture a hundred cars that look exactly like this one"
export const WORLDS = 10000;                                  // the larger population, if the film pulls back to one

/* ----------------------------------------------------------------- helpers */

const sum = a => a.reduce((s, x) => s + x, 0);
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const lcm = (a, b) => a / gcd(a, b) * b;
const log10 = Math.log10, log2 = Math.log2;
export const round = (x, d = 0) => { const m = 10 ** d; return Math.round((x + Number.EPSILON) * m) / m; };

/** How the page prints a probability (index.html, `pct`): whole percent, one decimal below 1% and above 99%. */
export const pct = p => p < .01 || p > .99 ? (p * 100).toFixed(1) + "%" : Math.round(p * 100) + "%";
/** One decimal, for the places where whole percents would not add up (see ROUNDING). */
export const pct1 = p => (p * 100).toFixed(1) + "%";
/** How the page prints a weight of evidence (index.html, `db`). */
export const dB = x => (x >= 0 ? "+" : "\u2212") + Math.abs(x).toFixed(1) + " dB";

/** Largest-remainder rounding: whole numbers that add to `total` (default: the rounded sum) and are each within 1 of exact.
 *  Ties go to the earlier possibility. This is THE rule for turning shares into whole cars, worlds or specks. */
export function wholeCounts(exact, total = Math.round(sum(exact) + 1e-9)) {
  const fl = exact.map(x => Math.floor(x + 1e-9));
  let left = total - sum(fl);
  const order = exact.map((x, i) => [x - fl[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const out = fl.slice();
  for (let j = 0; left > 0 && j < order.length; j++, left--) out[order[j][1]]++;
  return out;
}

/* ------------------------------------------------- the arithmetic, exactly */

// JOINT_NUM[k][i] / DEN[k] = P(possibility i AND the first k clues), an exact rational. k = 0..3.
export const DEN = [100, 100 ** 2, 100 ** 3, 100 ** 4];
export const JOINT_NUM = [PRIOR_PCT.slice()];
for (const c of CLUES) JOINT_NUM.push(JOINT_NUM[JOINT_NUM.length - 1].map((x, i) => x * c.L_PCT[i]));

export const PRIOR = PRIOR_PCT.map(x => x / 100);
export const L = CLUES.map(c => c.L_PCT.map(x => x / 100));                  // L[k][i]

/** JOINT[k][i]: share of the ORIGINAL worlds that are of kind i and have survived the first k clues (not renormalised). */
export const JOINT = JOINT_NUM.map((row, k) => row.map(x => x / DEN[k]));
/** SURVIVAL[k]: share of the original worlds still standing after k clues. 1, .3725, .167, .05461 */
export const SURVIVAL = JOINT.map(sum);
/** STAGE[k][i]: what you believe after k clues (renormalised: adds to 1). STAGE[0] is the prior. */
export const STAGE = JOINT_NUM.map(row => row.map(x => x / sum(row)));
/** WAIST[k]: the probability of clue k+1 given everything before it. The narrowest width of gate k+1, as a
 *  fraction of the full river that enters it. .3725, .4483, .3270.  Not the same thing as SURVIVAL. */
export const WAIST = CLUES.map((c, k) => SURVIVAL[k + 1] / SURVIVAL[k]);
/** WAIST_BANDS[k][i]: the height of band i at the waist of gate k+1, as a fraction of the full river. Adds to WAIST[k]. */
export const WAIST_BANDS = CLUES.map((c, k) => STAGE[k].map((p, i) => p * L[k][i]));
/** WIDENING[k]: the factor by which every band grows between the waist and the far side of gate k+1 (renormalisation). */
export const WIDENING = WAIST.map(w => 1 / w);

/** Canonical gate geometry. s = how far gate k (0-based) has closed, 0..1. Returns band heights as fractions of
 *  the full river: entering, at the waist, and leaving. With s = 1 these are STAGE[k], WAIST_BANDS[k], STAGE[k+1]. */
export function gate(k, s = 1) {
  const enter = STAGE[k], waist = enter.map((p, i) => p * (1 + (L[k][i] - 1) * s)), w = sum(waist);
  return { enter, waist, leave: waist.map(x => x / w), waistTotal: w };
}

/* ------------------------------------------------------- rounded for show */

export const STAGE_PCT = STAGE.map(row => row.map(p => Math.round(p * 100)));          // whole percents as the page shows them
export const STAGE_PCT1 = STAGE.map(row => row.map(p => round(p * 100, 1)));           // one decimal
export const STAGE_PCT_SUM = STAGE_PCT.map(sum);                                       // 100, 100, 100, 99 : see ROUNDING
export const WAIST_PCT = WAIST.map(w => Math.round(w * 100));
export const SURVIVAL_PCT1 = SURVIVAL.map(s => round(s * 100, 1));

/* -------------------------------------------------- populations: cars, worlds */

/** A population of n look-alikes carried through the clues. exact = n * JOINT; whole = wholeCounts(exact). */
export function population(n) {
  return JOINT.map((row, k) => {
    const exact = JOINT_NUM[k].map(x => x * n / DEN[k]);
    const whole = wholeCounts(exact), left = sum(whole);
    return { stage: k, exact, exactTotal: sum(exact), whole, left, struck: n - left,
             isExact: exact.every(x => Math.abs(x - Math.round(x)) < 1e-9),
             shareShown: whole.map(x => x / left), shareTrue: STAGE[k],
             worstShareError: Math.max(...whole.map((x, i) => Math.abs(x / left - STAGE[k][i]))) };
  });
}
export const HUNDRED = population(CARS);
export const TEN_THOUSAND = population(WORLDS);
/** Struck at clue 1, of each kind, out of the hundred: [44, 8, 7, 4] = 63. */
export const HUNDRED_STRUCK_AT_1 = HUNDRED[0].whole.map((x, i) => x - HUNDRED[1].whole[i]);
/** The smallest population for which every count at every stage is a whole number, per stage and overall. */
export const MIN_EXACT_N_BY_STAGE = JOINT_NUM.map((row, k) => row.reduce((m, x) => lcm(m, DEN[k] / gcd(x, DEN[k])), 1));
export const MIN_EXACT_N = MIN_EXACT_N_BY_STAGE.reduce(lcm, 1);
export const HUNDRED_THOUSAND = population(MIN_EXACT_N);

/* ----------------------------------------------------- weight of evidence */

/** Evidence (log-odds) for a probability, in decibans: 10 log10(p / (1 - p)). Jaynes's e, Good's and Turing's unit. */
export const logOdds = p => 10 * log10(p / (1 - p));
/** DECIBANS[k][i]: weight of evidence of clue k+1 for possibility i against all the others together, at the moment
 *  the clue arrives: 10 log10( P(clue | i) / P(clue | not i) ). This is what the page shows on each clue (`woe`).
 *  It depends on the belief held when the clue arrives, because "not i" is a mixture. */
export const DECIBANS = CLUES.map((c, k) => STAGE[k].map((p, i) => {
  const pe = WAIST[k], notI = (pe - p * L[k][i]) / (1 - p);
  return 10 * log10(L[k][i] / notI);
}));
/** LOG_ODDS[k][i]: evidence for possibility i after k clues. LOG_ODDS[k+1][i] - LOG_ODDS[k][i] = DECIBANS[k][i]. */
export const LOG_ODDS = STAGE.map(row => row.map(logOdds));
/** DECIBANS_TOTAL[i]: the three clues together. Weights add. */
export const DECIBANS_TOTAL = HYP.map((h, i) => sum(DECIBANS.map(r => r[i])));
/** PAIR_DECIBANS[k][i][j]: clue k+1 for i against j alone: 10 log10(L_i / L_j). Does not depend on belief or order. */
export const PAIR_DECIBANS = L.map(row => row.map(a => row.map(b => 10 * log10(a / b))));
/** PAIR_DECIBANS_TOTAL[i][j]: all three clues, i against j. */
export const PAIR_DECIBANS_TOTAL = HYP.map((_, i) => HYP.map((_, j) => sum(PAIR_DECIBANS.map(m => m[i][j]))));
/** The factor by which a clue multiplies the odds on i. 10 dB is a factor of ten; 3 dB is 1.995. */
export const oddsFactor = db => 10 ** (db / 10);

/* -------------------------------------------------------------- uncertainty */

export const entropyBits = p => -sum(p.map(x => x > 0 ? x * log2(x) : 0));
export const ENTROPY = STAGE.map(entropyBits);                                // over the four possibilities; maximum is 2 bits

/* ----------------------------------------------------------------- actions */

/** Possibilities that call for the same action are counted together (index.html, `groups` and `collapse`). */
export const ACTIONS = [...new Set(HYP.map(h => h.action))].map(label => ({ label, idx: HYP.map((h, i) => h.action === label ? i : -1).filter(i => i >= 0) }));
export const collapse = p => ACTIONS.map(a => sum(a.idx.map(i => p[i])));
/** ACTION_STAGE[k][a]: belief that action a is the right one after k clues. Order: Buy it, Walk away. */
export const ACTION_STAGE = STAGE.map(collapse);
export const ACTION_ENTROPY = ACTION_STAGE.map(entropyBits);                  // maximum is 1 bit
export const BUY = ACTIONS.findIndex(a => a.label === "Buy it"), WALK = ACTIONS.findIndex(a => a.label === "Walk away");
export const WALK_AWAY = ACTION_STAGE.map(r => r[WALK]);                      // .45, .7047, .5389, .8872
export const WALK_AWAY_PCT = WALK_AWAY.map(p => Math.round(p * 100));         // 45, 70, 54, 89
export const WALK_AWAY_DB = WALK_AWAY.map(logOdds);

/** The threshold test, exactly as the page makes it: an action is "enough to act" when p * 100 >= bar. */
export const passes = (p, barPct = BAR_PCT) => p * 100 >= barPct;
export const VERDICT = (() => {
  const p = WALK_AWAY[3];
  return {
    action: ACTIONS[WALK].label, p, shown: pct(p), shown1: pct1(p), barPct: BAR_PCT, passes: passes(p),
    marginPoints: p * 100 - BAR_PCT,                                          // 3.72 points clear of the bar
    db: logOdds(p), barDb: logOdds(BAR), marginDb: logOdds(p) - logOdds(BAR), // 8.96 dB against a bar at 7.53 dB
    oddsToOne: p / (1 - p),                                                   // 7.87 to 1
    passesAtStage: WALK_AWAY.map(q => passes(q)),                             // false, false, false, true
    highestBarStillPassed: Math.floor(p * 100 + 1e-9),                        // 88: at a bar of 89 the page says "Keep looking"
    leader: STAGE[3].indexOf(Math.max(...STAGE[3])), leaderP: Math.max(...STAGE[3]),   // no single problem is more likely than not
    pill: passes(p) ? "Enough to act" : "Keep looking",
  };
})();

/* ------------------------------------------------- the checks still to make */

/** What a check is worth, as the page ranks it (index.html, `testOutlook`): expected fall in the uncertainty about
 *  WHAT TO DO, in bits, measured from the belief after all three clues. */
export const CHECK_OUTLOOK = CHECKS.map(c => {
  const p = STAGE[3], l = c.L_PCT.map(x => x / 100);
  const py = sum(p.map((x, i) => x * l[i]));
  const yes = p.map((x, i) => x * l[i] / py), no = p.map((x, i) => x * (1 - l[i]) / (1 - py));
  const base = entropyBits(collapse(p));
  const gain = Math.max(0, base - py * entropyBits(collapse(yes)) - (1 - py) * entropyBits(collapse(no)));
  return { key: c.key, text: c.text, pYes: py, yes, no, walkIfYes: collapse(yes)[WALK], walkIfNo: collapse(no)[WALK], soundIfYes: yes[0], soundIfNo: no[0], gainBits: gain,
           flipsVerdictIfYes: !passes(collapse(yes)[WALK]), flipsVerdictIfNo: !passes(collapse(no)[WALK]) };
});
export const CHECK_RANK = CHECK_OUTLOOK.map((c, i) => i).sort((a, b) => CHECK_OUTLOOK[b].gainBits - CHECK_OUTLOOK[a].gainBits);

/* -------------------------------------------------------------- rounding law */

export const ROUNDING = {
  rule: "Whole percents are Math.round(p * 100), as on the page. Whole counts are largest-remainder (wholeCounts).",
  traps: [
    `After clue 3 the four whole percents are ${STAGE_PCT[3].join(", ")} and add to ${STAGE_PCT_SUM[3]}, not 100.`,
    `The three problems shown as whole percents add to ${sum(STAGE_PCT[3].slice(1))}; Walk away is ${WALK_AWAY_PCT[3]}%. Never show ${STAGE_PCT[3].slice(1).join(" + ")} = ${WALK_AWAY_PCT[3]}.`,
    `After clue 1 the one-decimal percents (${STAGE_PCT1[1].join(", ")}) add to ${round(sum(STAGE_PCT1[1]), 1)}; the whole percents (${STAGE_PCT[1].join(", ")}) add to 100. Use whole percents there.`,
    `Known fault, decibans: the three clues shown to one decimal add to +5.4; the total is ${dB(DECIBANS_TOTAL[1])}. Do not show that column with its sum; Sound (${DECIBANS.map(r => dB(r[0])).join(", ")}; total ${dB(DECIBANS_TOTAL[0])}) adds correctly.`,
    `If parts and total share a frame, use one decimal: ${STAGE_PCT1[3].slice(1).join(" + ")} = ${round(WALK_AWAY[3] * 100, 1)}.`,
    `Of the hundred, ${round(HUNDRED[1].exactTotal, 2)} cars survive clue 1 exactly; the film shows ${HUNDRED[1].left} (${HUNDRED[1].whole.join(", ")}) and strikes ${HUNDRED[1].struck}. The quarter car is green.`,
    `The hundred cannot be carried in whole cars past clue 1 (${HUNDRED[2].exact.map(x => round(x, 2)).join(", ")} after clue 2). Use ${WORLDS.toLocaleString("en-GB")} or shares from there.`,
    `Waist (${WAIST.map(w => round(w * 100, 1)).join("%, ")}%) is the share of the river entering that gate. Survival (${SURVIVAL.slice(1).map(s => round(s * 100, 1)).join("%, ")}%) is the share of the original worlds. They agree only at gate 1.`,
  ],
};

/* ------------------------------------------- the legal numbers, for auditing text */

const WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** Every number that may appear on screen or be spoken as a quantity about the car, each with where it comes from. */
export const LEGAL = (() => {
  const m = new Map(), add = (v, why) => { const k = String(round(v, 2)); if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(why)) m.get(k).push(why); };
  HYP.forEach((h, i) => {
    add(PRIOR_PCT[i], `prior, ${h.short}`);
    CLUES.forEach((c, k) => { add(c.L_PCT[i], `how often clue ${k + 1} shows if ${h.short}`); add(100 - c.L_PCT[i], `how often clue ${k + 1} is absent if ${h.short}`); });
    STAGE.forEach((row, k) => { add(STAGE_PCT[k][i], `belief in ${h.short} after ${k} clues, whole percent`); add(STAGE_PCT1[k][i], `belief in ${h.short} after ${k} clues, one decimal`); });
    DECIBANS.forEach((row, k) => add(Math.abs(round(row[i], 1)), `decibans of clue ${k + 1} for ${h.short}`));
    add(Math.abs(round(DECIBANS_TOTAL[i], 1)), `decibans of all three clues for ${h.short}`);
    LOG_ODDS.forEach((row, k) => add(Math.abs(round(row[i], 1)), `evidence for ${h.short} after ${k} clues, decibans`));
  });
  for (const P of [HUNDRED, TEN_THOUSAND, HUNDRED_THOUSAND]) P.forEach(s => { s.whole.forEach((x, i) => add(x, `count of ${HYP[i].short} after ${s.stage} clues`)); s.exact.forEach((x, i) => add(x, `exact count of ${HYP[i].short} after ${s.stage} clues`)); add(s.left, `left after ${s.stage} clues`); add(s.exactTotal, `left after ${s.stage} clues, exact`); add(s.struck, `struck after ${s.stage} clues`); });
  HUNDRED_STRUCK_AT_1.forEach((x, i) => add(x, `struck at clue 1, ${HYP[i].short}`));
  WAIST.forEach((w, k) => { add(Math.round(w * 100), `waist of gate ${k + 1}`); add(round(w * 100, 1), `waist of gate ${k + 1}`); add(round(w * 100, 2), `waist of gate ${k + 1}`); });
  SURVIVAL.forEach((s, k) => { add(Math.round(s * 100), `worlds left after ${k} clues`); add(round(s * 100, 1), `worlds left after ${k} clues`); add(round(s * 100, 2), `worlds left after ${k} clues`); add(Math.round(100 - s * 100), `worlds gone after ${k} clues`); add(round(100 - s * 100, 1), `worlds gone after ${k} clues`); });
  WALK_AWAY.forEach((p, k) => { add(Math.round(p * 100), `Walk away after ${k} clues`); add(round(p * 100, 1), `Walk away after ${k} clues`); add(Math.abs(round(logOdds(p), 1)), `Walk away after ${k} clues, decibans`); });
  add(BAR_PCT, "the bar"); add(round(logOdds(BAR), 1), "the bar, decibans"); add(round(VERDICT.marginPoints, 1), "margin over the bar, points"); add(round(VERDICT.marginDb, 1), "margin over the bar, decibans");
  add(CARS, "the hundred cars"); add(WORLDS, "the ten thousand worlds"); add(MIN_EXACT_N, "smallest exact population");
  add(N, "possibilities"); add(CLUES.length, "clues"); add(3, "possibilities that call for walking away"); add(1, "one"); add(2, "two actions");
  add(15, "the clue itself: 15% under similar listings");
  ENTROPY.forEach((h, k) => add(round(h, 2), `uncertainty over what is true after ${k} clues, bits`)); ACTION_ENTROPY.forEach((h, k) => add(round(h, 2), `uncertainty over what to do after ${k} clues, bits`));
  CHECK_OUTLOOK.forEach(c => { add(Math.round(c.pYes * 100), `chance that check '${c.key}' comes out yes`); add(Math.round(c.walkIfYes * 100), `Walk away if '${c.key}' yes`); add(Math.round(c.walkIfNo * 100), `Walk away if '${c.key}' no`); add(Math.round(c.soundIfYes * 100), `Sound if '${c.key}' yes`); add(Math.round(c.soundIfNo * 100), `Sound if '${c.key}' no`); add(round(c.gainBits, 2), `worth of '${c.key}', bits`); });
  return m;
})();

/** Find the numbers in a piece of text (digits, or words up to ninety-nine, "a hundred", "ten thousand") that are not
 *  facts. Returns [{ token, value, index }]. A report, not a verdict: years, timecodes and shot numbers will be listed too,
 *  and a legal number can still be attached to the wrong thing. A person reads every hit and every number line. */
export function auditNumbers(text) {
  const out = [], seen = v => LEGAL.has(String(round(v, 2)));
  const re = /(?<![#\w.])(\d+(?:,\d{3})*(?:\.\d+)?)(?![\w])|\b((?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?|ten thousand|a hundred thousand|a hundred|one hundred|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)\b/gi;
  for (let mt; (mt = re.exec(text));) {
    let v;
    if (mt[1]) v = parseFloat(mt[1].replace(/,/g, ""));
    else { const w = mt[2].toLowerCase(); v = w === "ten thousand" ? 10000 : w === "a hundred thousand" ? 100000 : w === "a hundred" || w === "one hundred" ? 100 : sum(w.split(/[- ]/).map(x => WORDS[x])); }
    if (Number.isFinite(v) && !seen(v)) out.push({ token: mt[0], value: v, index: mt.index });
  }
  return out;
}

/* ------------------------------------------------------------------ all of it */

export const FACTS = {
  HYP, PRIOR_PCT, PRIOR, CLUES, CHECKS, BAR_PCT, BAR, CARS, WORLDS,
  JOINT, SURVIVAL, STAGE, STAGE_PCT, STAGE_PCT1, STAGE_PCT_SUM, WAIST, WAIST_PCT, WAIST_BANDS, WIDENING, SURVIVAL_PCT1,
  HUNDRED, TEN_THOUSAND, HUNDRED_THOUSAND, HUNDRED_STRUCK_AT_1, MIN_EXACT_N, MIN_EXACT_N_BY_STAGE,
  DECIBANS, DECIBANS_TOTAL, LOG_ODDS, PAIR_DECIBANS, PAIR_DECIBANS_TOTAL, ENTROPY,
  ACTIONS, ACTION_STAGE, ACTION_ENTROPY, WALK_AWAY, WALK_AWAY_PCT, WALK_AWAY_DB, VERDICT, CHECK_OUTLOOK, CHECK_RANK, ROUNDING,
};

/* ------------------------------------------------------------------ self-test */

export function selfTest() {
  const fails = []; let n = 0;
  const ok = (cond, what) => { n++; if (!cond) fails.push(what); };
  const near = (a, b, tol = 1e-12) => Math.abs(a - b) <= tol;
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // 1. inputs are probabilities; the possibilities are exhaustive
  ok(sum(PRIOR_PCT) === 100, "priors add to 100");
  ok([...CLUES, ...CHECKS].every(c => c.L_PCT.length === N && c.L_PCT.every(x => Number.isInteger(x) && x > 0 && x < 100)), "every dial is a whole percent strictly between 0 and 100");
  ok(eq(PRIOR_PCT, [55, 20, 15, 10]) && eq(CLUES.map(c => c.L_PCT), [[20, 60, 55, 60], [70, 35, 40, 25], [8, 60, 50, 45]]) && BAR_PCT === 85, "inputs are the fixed inputs of the brief");

  // 2. exact integer arithmetic: joint masses and their totals
  ok(eq(JOINT_NUM[1], [1100, 1200, 825, 600]) && sum(JOINT_NUM[1]) === 3725, "after clue 1: 11, 12, 8.25, 6 of a hundred; 37.25 left");
  ok(eq(JOINT_NUM[2], [77000, 42000, 33000, 15000]) && sum(JOINT_NUM[2]) === 167000, "after clue 2: 7.7, 4.2, 3.3, 1.5 of a hundred; 16.7 left");
  ok(eq(JOINT_NUM[3], [616000, 2520000, 1650000, 675000]) && sum(JOINT_NUM[3]) === 5461000, "after clue 3: 0.616, 2.52, 1.65, 0.675 of a hundred; 5.461 left");

  // 3. Bayes's rule, stage by stage, checked by cross-multiplication in integers (no division, no floats)
  for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++)
    ok(JOINT_NUM[k + 1][i] * sum(JOINT_NUM[k]) * 1 === JOINT_NUM[k][i] * CLUES[k].L_PCT[i] * sum(JOINT_NUM[k]), `posterior is prior times likelihood, clue ${k + 1}, ${HYP[i].key}`);
  STAGE.forEach((row, k) => ok(near(sum(row), 1), `belief after ${k} clues adds to 1`));
  for (let k = 0; k < 3; k++) {
    const direct = STAGE[k].map((p, i) => p * L[k][i]), z = sum(direct);
    ok(near(z, WAIST[k]), `waist of gate ${k + 1} is the probability of the clue`);
    ok(STAGE[k + 1].every((p, i) => near(p, direct[i] / z)), `sequential update equals the stage, clue ${k + 1}`);
    ok(near(sum(WAIST_BANDS[k]), WAIST[k]) && WAIST_BANDS[k].every((b, i) => near(b * WIDENING[k], STAGE[k + 1][i])), `widening after gate ${k + 1} is renormalisation and nothing else`);
    const g = gate(k, 1), g0 = gate(k, 0);
    ok(eq(g.enter, STAGE[k]) && g.leave.every((x, i) => near(x, STAGE[k + 1][i])) && near(g.waistTotal, WAIST[k]) && near(g0.waistTotal, 1) && g0.leave.every((x, i) => near(x, STAGE[k][i])), `gate(${k}) open and closed`);
  }
  ok(near(WAIST[0] * WAIST[1] * WAIST[2], SURVIVAL[3]) && near(SURVIVAL[3], .05461), "the three waists multiply to the share of worlds left: 5.461%");

  // 4. the order of the clues does not matter
  for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
    let p = PRIOR.slice(); for (const k of order) { p = p.map((x, i) => x * L[k][i]); const z = sum(p); p = p.map(x => x / z); }
    ok(p.every((x, i) => near(x, STAGE[3][i], 1e-12)), `order ${order.join("")} reaches the same belief`);
  }

  // 5. the numbers everyone quotes
  ok(eq(STAGE_PCT, [[55, 20, 15, 10], [30, 32, 22, 16], [46, 25, 20, 9], [11, 46, 30, 12]]), "whole percents by stage");
  ok(eq(STAGE_PCT1, [[55, 20, 15, 10], [29.5, 32.2, 22.1, 16.1], [46.1, 25.1, 19.8, 9], [11.3, 46.1, 30.2, 12.4]]), "one-decimal percents by stage");
  ok(eq(STAGE_PCT_SUM, [100, 100, 100, 99]), "whole percents add to 100, 100, 100 and 99");
  ok(eq(STAGE_PCT1.map(r => round(sum(r), 1)), [100, 99.9, 100, 100]), "one-decimal percents add to 100.0 except after clue 1, where they add to 99.9");
  ok(eq(WAIST.map(w => round(w * 100, 2)), [37.25, 44.83, 32.7]), "waists 37.25%, 44.83%, 32.70%");
  ok(eq(SURVIVAL.map(s => round(s * 100, 3)), [100, 37.25, 16.7, 5.461]), "survival 100%, 37.25%, 16.7%, 5.461%");

  // 6. the hundred cars and the larger populations
  ok(eq(HUNDRED[0].whole, [55, 20, 15, 10]) && eq(HUNDRED[1].whole, [11, 12, 8, 6]) && HUNDRED[1].left === 37 && HUNDRED[1].struck === 63 && eq(HUNDRED_STRUCK_AT_1, [44, 8, 7, 4]), "the hundred: 37 left (11, 12, 8, 6), 63 struck (44, 8, 7, 4)");
  ok(HUNDRED[0].isExact && !HUNDRED[1].isExact && near(HUNDRED[1].exact[2], 8.25), "the hundred is exact before clue 1 and a quarter car out after it");
  ok(HUNDRED[1].worstShareError < .006, "shares among the 37 shown cars are within 0.6 of a point of the truth");
  ok(TEN_THOUSAND[1].isExact && TEN_THOUSAND[2].isExact && !TEN_THOUSAND[3].isExact && eq(TEN_THOUSAND[1].whole, [1100, 1200, 825, 600]) && eq(TEN_THOUSAND[2].whole, [770, 420, 330, 150]) && eq(TEN_THOUSAND[3].whole, [62, 252, 165, 67]) && TEN_THOUSAND[3].left === 546 && TEN_THOUSAND[3].struck === 9454, "ten thousand worlds: 3,725 then 1,670 then 546 left; 9,454 gone");
  ok(MIN_EXACT_N === 100000 && HUNDRED_THOUSAND.every(s => s.isExact) && eq(HUNDRED_THOUSAND[3].whole, [616, 2520, 1650, 675]) && HUNDRED_THOUSAND[3].left === 5461, "a hundred thousand is the smallest population that is whole at every stage");
  for (const P of [HUNDRED, TEN_THOUSAND, HUNDRED_THOUSAND]) P.forEach(s => ok(sum(s.whole) === s.left && s.whole.every((x, i) => Math.abs(x - s.exact[i]) < 1) && Math.abs(s.left - s.exactTotal) <= .5, `whole counts are within one of exact, stage ${s.stage}`));
  ok(eq(wholeCounts([1.5, 1.5, 1]), [2, 1, 1]) && eq(wholeCounts([.4, .4, .2], 1), [1, 0, 0]), "largest remainder, ties to the earlier");

  // 7. weight of evidence: weights add, and they are the change in log-odds
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 3; k++) ok(near(LOG_ODDS[k + 1][i] - LOG_ODDS[k][i], DECIBANS[k][i], 1e-9), `decibans of clue ${k + 1} for ${HYP[i].key} equal the change in log-odds`);
    ok(near(DECIBANS_TOTAL[i], LOG_ODDS[3][i] - LOG_ODDS[0][i], 1e-9), `decibans add, ${HYP[i].key}`);
    for (let j = 0; j < N; j++) ok(near(PAIR_DECIBANS_TOTAL[i][j], 10 * log10((STAGE[3][i] / STAGE[3][j]) / (PRIOR[i] / PRIOR[j])), 1e-9), `pairwise decibans, ${i} against ${j}`);
  }
  ok(eq(DECIBANS.map(r => r.map(x => round(x, 1))), [[-4.6, 2.8, 2.1, 2.4], [3.1, -1.5, -.6, -2.9], [-8.3, 4.1, 2.5, 1.6]]), "decibans per clue per possibility, one decimal");
  ok(eq(DECIBANS_TOTAL.map(x => x.toFixed(1)), ["-9.8", "5.3", "3.9", "1.0"]), "decibans in total");
  ok(round(2.8 - 1.5 + 4.1, 1) === 5.4 && DECIBANS_TOTAL[1].toFixed(1) === "5.3", "the deciban rounding trap exists: 2.8 - 1.5 + 4.1 = 5.4, the total shows 5.3");
  ok(near(oddsFactor(10), 10) && Math.abs(oddsFactor(3) - 2) < .01, "ten decibans is ten times; three is about double");
  ok(near(DECIBANS[0][0], -DECIBANS_FOR_WALK(0), 1e-9), "evidence against Sound is evidence for Walk away, to the deciban");

  // 8. the action and the bar
  ok(eq(ACTIONS.map(a => a.label), ["Buy it", "Walk away"]) && eq(ACTIONS[WALK].idx, [1, 2, 3]), "three of the four possibilities call for the same action");
  ACTION_STAGE.forEach((r, k) => ok(near(sum(r), 1) && near(r[BUY], STAGE[k][0]), `actions add to 1 after ${k} clues`));
  ok(eq(WALK_AWAY_PCT, [45, 70, 54, 89]) && eq(WALK_AWAY.map(p => round(p * 100, 2)), [45, 70.47, 53.89, 88.72]), "Walk away: 45, 70, 54, 89");
  ok(eq(VERDICT.passesAtStage, [false, false, false, true]) && VERDICT.passes && VERDICT.pill === "Enough to act" && VERDICT.shown === "89%", "the bar is passed after the third clue and not before");
  ok(5461000 * BAR_PCT < (5461000 - 616000) * 100 && 3725 * BAR_PCT > (3725 - 1100) * 100, "the threshold test, in integers");
  ok(near(VERDICT.marginPoints, 3.72, .005) && VERDICT.highestBarStillPassed === 88 && round(VERDICT.db, 1) === 9 && round(VERDICT.barDb, 1) === 7.5, "margin 3.72 points; 9.0 dB against a bar at 7.5 dB");
  ok(VERDICT.leader === 1 && VERDICT.leaderP < .5, "no single possibility is more likely than not");
  ok(sum(STAGE_PCT[3].slice(1)) === 88 && WALK_AWAY_PCT[3] === 89, "the rounding trap exists: 46 + 30 + 12 = 88, Walk away shows 89");
  ok(near(round(sum(STAGE_PCT1[3].slice(1)), 1), round(WALK_AWAY[3] * 100, 1)), "one decimal is consistent: 46.1 + 30.2 + 12.4 = 88.7");

  // 9. the story the film tells, as claims that must stay true
  ok(STAGE[1][1] > STAGE[1][0], "after the price, a known fault leads a sound car");
  ok(STAGE[2][0] > STAGE[1][0] && STAGE[2][0] === Math.max(...STAGE[2]) && STAGE[2][0] < PRIOR[0], "the records pull belief back toward a sound car, which leads again, below where it started");
  ok(DECIBANS[1][0] > 0 && DECIBANS[0][0] < 0 && DECIBANS[2][0] < DECIBANS[0][0], "clue 2 is the only good news; clue 3 is the heaviest");
  ok(ENTROPY.every(h => h > 0 && h <= 2) && ACTION_ENTROPY[3] < ACTION_ENTROPY[0] && ENTROPY[3] > ENTROPY[0], "you are surer what to do and less sure what is wrong");

  // 10. the checks
  CHECK_OUTLOOK.forEach(c => ok(near(sum(c.yes), 1) && near(sum(c.no), 1) && STAGE[3].every((p, i) => near(c.pYes * c.yes[i] + (1 - c.pYes) * c.no[i], p)) && c.gainBits >= 0, `check '${c.key}': the two outcomes average back to the present belief`));
  ok(CHECK_RANK[0] === 0, "the independent mechanic is the check worth most");

  // 11. the audit recognises facts and flags non-facts
  ok(auditNumbers("63 cars are struck out. Of the 37 that remain, only 11 are sound. Walk away, 89%, past a bar of 85%.").length === 0, "audit passes the first film's captions");
  ok(auditNumbers("eleven in a hundred; forty-six; ten thousand").length === 0, "audit reads numbers in words");
  ok(auditNumbers("A sound car: from 55% to 12%. Orange is 46.2%.").map(x => x.value).join() === "46.2", "audit flags 46.2 (the true value is 46.1); 12 is legal but misattached, which only a reader can catch");

  return { ok: fails.length === 0, checks: n, fails };
}
/** Weight of evidence of clue k+1 for the action "Walk away" against "Buy it". */
export function DECIBANS_FOR_WALK(k) { return WALK_AWAY_DB[k + 1] - WALK_AWAY_DB[k]; }

/* -------------------------------------------------------------------- tables */

export function tables() {
  const f = (x, d = 1) => x.toFixed(d), sg = x => (x >= 0 ? "+" : "\u2212") + Math.abs(x).toFixed(1), T = [];
  const row = a => "| " + a.join(" | ") + " |";
  const names = HYP.map(h => `${h.short} (${h.hue})`);
  T.push("**T1. Inputs**", "", row(["", ...names]), row(["---", "--:", "--:", "--:", "--:"]),
    row(["Prior", ...PRIOR_PCT.map(x => x + "%")]), ...CLUES.map((c, k) => row([`Clue ${k + 1}, ${c.key}: how often seen if true`, ...c.L_PCT.map(x => x + "%")])), row(["If true, I would", ...HYP.map(h => h.action)]), "", `Bar for acting: ${BAR_PCT}%.`, "");
  T.push("**T2. Belief by stage** (exact to three decimals; whole percent as shown; one decimal)", "", row(["After", ...names, "Sum of whole", "Walk away", "Leader"]), row(["---", "--:", "--:", "--:", "--:", "--:", "--:", "---"]),
    ...STAGE.map((r, k) => row([k ? `clue ${k}` : "nothing (prior)", ...r.map((p, i) => `${f(p * 100, 3)} / **${STAGE_PCT[k][i]}** / ${f(STAGE_PCT1[k][i])}`), String(STAGE_PCT_SUM[k]), `${f(WALK_AWAY[k] * 100, 2)} / **${WALK_AWAY_PCT[k]}**`, HYP[r.indexOf(Math.max(...r))].short])), "");
  T.push("**T3. Gates** (band heights as a fraction of the full river entering the gate)", "", row(["Gate", "Waist = P(clue given all before)", ...names.map(n => "waist band, " + n), "Widening", "Worlds left (cumulative)"]), row(["---", "--:", "--:", "--:", "--:", "--:", "--:", "--:"]),
    ...CLUES.map((c, k) => row([`${k + 1}, ${c.key}`, `${f(WAIST[k] * 100, 2)}% (shown ${WAIST_PCT[k]}%)`, ...WAIST_BANDS[k].map(b => f(b * 100, 2) + "%"), "\u00d7" + f(WIDENING[k], 3), f(SURVIVAL[k + 1] * 100, 3) + "%"])), "");
  const popRow = (P, label) => P.map(s => row([`${label}, after ${s.stage ? "clue " + s.stage : "nothing"}`, ...s.exact.map((x, i) => `${+x.toFixed(3)} \u2192 **${s.whole[i]}**`), `${+s.exactTotal.toFixed(3)} \u2192 **${s.left}**`, String(s.struck), s.isExact ? "exact" : `worst share error ${f(s.worstShareError * 100, 2)} pt`]));
  T.push("**T4. Populations** (exact count \u2192 whole count by largest remainder)", "", row(["Population and stage", ...names, "Left", "Gone", "Whole counts are"]), row(["---", "--:", "--:", "--:", "--:", "--:", "--:", "---"]),
    ...popRow(HUNDRED, "100 cars"), ...popRow(TEN_THOUSAND, "10,000 worlds"), ...popRow(HUNDRED_THOUSAND, "100,000 worlds"), "", `Struck at clue 1 out of the hundred: ${HUNDRED_STRUCK_AT_1.join(", ")} = ${sum(HUNDRED_STRUCK_AT_1)}. Smallest population whole at every stage: ${MIN_EXACT_N.toLocaleString("en-GB")}.`, "");
  T.push("**T5. Weight of evidence, decibans** (clue for this possibility against all the others; the page's figure)", "", row(["", ...names, "Walk away against Buy it"]), row(["---", "--:", "--:", "--:", "--:", "--:"]),
    row(["Evidence before any clue", ...LOG_ODDS[0].map(sg), sg(WALK_AWAY_DB[0])]),
    ...CLUES.map((c, k) => row([`Clue ${k + 1}, ${c.key}`, ...DECIBANS[k].map(sg), sg(DECIBANS_FOR_WALK(k))])),
    row(["All three clues", ...DECIBANS_TOTAL.map(sg), sg(WALK_AWAY_DB[3] - WALK_AWAY_DB[0])]), row(["Evidence after all three", ...LOG_ODDS[3].map(sg), sg(WALK_AWAY_DB[3])]), "",
    `The bar of ${BAR_PCT}% is ${sg(logOdds(BAR))} dB. Walk away stands at ${sg(VERDICT.db)} dB, ${f(VERDICT.marginDb)} dB over it; odds ${f(VERDICT.oddsToOne, 2)} to 1.`, "");
  T.push("**T6. Weight of evidence between two possibilities, decibans** (row against Sound; does not depend on belief or order)", "", row(["", ...names.slice(1)]), row(["---", "--:", "--:", "--:"]),
    ...CLUES.map((c, k) => row([`Clue ${k + 1}, ${c.key}`, ...[1, 2, 3].map(i => sg(PAIR_DECIBANS[k][i][0]))])), row(["All three", ...[1, 2, 3].map(i => sg(PAIR_DECIBANS_TOTAL[i][0]))]), "");
  T.push("**T7. Actions and the threshold test**", "", row(["After", "Buy it", "Walk away", `Walk away \u2265 ${BAR_PCT}%?`, "Uncertainty over what is true, bits (max 2)", "Uncertainty over what to do, bits (max 1)"]), row(["---", "--:", "--:", "---", "--:", "--:"]),
    ...ACTION_STAGE.map((r, k) => row([k ? `clue ${k}` : "nothing", f(r[BUY] * 100, 2) + "%", f(r[WALK] * 100, 2) + "%", VERDICT.passesAtStage[k] ? "**yes: enough to act**" : "no: keep looking", f(ENTROPY[k], 3), f(ACTION_ENTROPY[k], 3)])), "",
    `Margin over the bar: ${f(VERDICT.marginPoints, 2)} points. Highest whole-percent bar still passed: ${VERDICT.highestBarStillPassed}%. Leader among the four: ${HYP[VERDICT.leader].short} at ${f(VERDICT.leaderP * 100, 1)}%, short of even odds.`, "");
  T.push("**T8. The checks still to make** (from the belief after three clues; ranked as the page ranks them)", "", row(["Check", "Chance of yes", "Sound if yes / if no", "Walk away if yes / if no", "Worth, bits", "Could it change the verdict?"]), row(["---", "--:", "--:", "--:", "--:", "---"]),
    ...CHECK_RANK.map(j => { const c = CHECK_OUTLOOK[j]; return row([c.text, f(c.pYes * 100) + "%", `${f(c.soundIfYes * 100)}% / ${f(c.soundIfNo * 100)}%`, `${f(c.walkIfYes * 100)}% / ${f(c.walkIfNo * 100)}%`, f(c.gainBits, 3), c.flipsVerdictIfYes || c.flipsVerdictIfNo ? `yes, if ${c.flipsVerdictIfYes ? "it happens" : "it does not"}` : "no"]); }), "");
  T.push("**T9. Rounding traps**", "", ...ROUNDING.traps.map(t => "- " + t), "");
  return T.join("\n");
}

/* ----------------------------------------------------------------------- CLI */

const isMain = typeof process !== "undefined" && process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href;
if (isMain) {
  const args = process.argv.slice(2), t = selfTest();
  if (!t.ok) { console.error(`facts.mjs SELF-TEST FAILED: ${t.fails.length} of ${t.checks}\n  ` + t.fails.join("\n  ")); process.exit(1); }
  if (args[0] === "--json") console.log(JSON.stringify(FACTS, null, 1));
  else if (args[0] === "--md") console.log(tables());
  else if (args[0] === "--audit") {
    const fs = await import("node:fs"); let bad = 0;
    for (const file of args.slice(1)) {
      const text = fs.readFileSync(file, "utf8"), lines = text.split("\n"); let pos = 0;
      lines.forEach((line, ln) => { for (const h of auditNumbers(line)) { bad++; console.log(`${file}:${ln + 1}: ${h.token}  not a fact  | ${line.trim().slice(0, 110)}`); } pos += line.length + 1; });
    }
    console.log(bad ? `${bad} number(s) to explain or correct.` : "Every number found is a fact.");
    process.exit(bad ? 2 : 0);
  } else { console.log(`facts.mjs self-test: ${t.checks} checks passed.\n`); console.log(tables()); }
}
