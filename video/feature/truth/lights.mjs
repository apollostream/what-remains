// lights.mjs : the ten thousand lights of "What Remains: the used car", and the geometry they live in.
//
// Owner: Keeper of the Mathematics. Every number here is computed from facts.mjs; the figures of the shooting
// script (rule 1, appendix A2, A3, A4, S10) appear only in the self-test, as things to be asserted.
//
//   node video/feature/truth/lights.mjs          self-test, print the tables, write out/truth/lights.json
//   node video/feature/truth/lights.mjs --quiet  self-test and write the JSON, print one line
//
// Nothing here depends on time. A light is an index 0..9999. It is never created and never destroyed.
// What it carries is fixed when this module loads: where it sits in the lot, its kind, how many gates it
// passes, and four seeded random values for motion. Same values on every machine: the generator is integer
// arithmetic (mulberry32) seeded from SEED and a stream name, and nothing depends on sort stability.

import { HYP, N, PRIOR_PCT, CLUES, L, STAGE, SURVIVAL, WALK_AWAY, BAR_PCT, CARS, WORLDS, HUNDRED, TEN_THOUSAND, JOINT_NUM, DEN, wholeCounts, round } from "./facts.mjs";

const sum = a => a.reduce((s, x) => s + x, 0);

/* ------------------------------------------------------------------- seeds */

export const SEED = 1890;                       // the script's seed for S10; used for every stream here

function hashName(str) {                        // xmur3: a 32-bit seed from a string
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
/** rng(name): a stream of uint32, the same for the same name everywhere. */
export function rng(name) {
  let a = hashName(SEED + ":" + name);
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
}
function shuffled(arr, name) {                  // Fisher-Yates on a copy
  const a = arr.slice(), r = rng(name);
  for (let i = a.length - 1; i > 0; i--) { const j = r() % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ------------------------------------------------------------------- frame */

/** Director's ruling 1. Every x and width is in these pixels; y is scaled from the script's 1080 to 804. */
export const FRAME = { W: 1920, H: 804, FPS: 24, SECONDS: 660, FRAMES: 660 * 24, BAR_SECONDS: 2.5, BARS: 264, DELIVERY_H: 1080 };
const W = FRAME.W;

/* ----------------------------------------------------------------- the lot */

const COLS = 20, ROWS = CARS / COLS, SUB = 10;                  // 20 by 5 lamps; each lamp 10 by 10 lights
const COLS_BY_KIND = PRIOR_PCT.map(p => p * COLS / 100);        // 11, 4, 3, 2 : column count is the prior
const KIND_OF_COL = COLS_BY_KIND.flatMap((n, k) => Array(n).fill(k));
export const LOT = {
  cols: COLS, rows: ROWS, sub: SUB, cellW: W / COLS, cellH: FRAME.H / ROWS,      // 96 by 160.8
  colsByKind: COLS_BY_KIND, kindOfCol: KIND_OF_COL,
  kindX0: COLS_BY_KIND.map((_, k) => sum(COLS_BY_KIND.slice(0, k)) * W / COLS),  // 0, 1056, 1440, 1728
  lampOf: (col, row) => row * COLS + col,                                        // lamps read like a page: row by row
};

/* The price is a property of the kerb, so the first flag is decided lamp by lamp: within each kind, a seeded
 * scatter of lamps stays lit, and where the exact count is not a whole number of lamps one lamp keeps part
 * of its hundred lights. With the fixed inputs that is green: 8 lit and one lamp keeping 25. */
const AFTER_PRICE = TEN_THOUSAND[1].whole;                      // lights per kind that pass the price
const LAMPS_FULL = AFTER_PRICE.map(n => Math.floor(n / 100)), LAMP_PART = AFTER_PRICE.map(n => n % 100);

function scatterLamps(attempt) {
  const state = new Array(CARS).fill(0);                        // lights of this lamp that pass the price: 100, 0 or a part
  let quarter = -1;
  for (let k = 0; k < N; k++) {
    // Balanced by column, so that when the lights run off the lot each band of water is even across its width:
    // every column of a kind keeps the same number of lit lamps, or as near as the count allows.
    const cols = []; for (let c = 0; c < COLS; c++) if (KIND_OF_COL[c] === k) cols.push(c);
    const partCol = LAMP_PART[k] ? cols[Math.floor(cols.length / 2)] : -1;          // the part-lit lamp stands in the group's middle column
    const quota = new Map(cols.map(c => [c, Math.floor(LAMPS_FULL[k] / cols.length)]));
    let extra = LAMPS_FULL[k] % cols.length;
    for (const c of shuffled(cols.filter(c => c !== partCol), `price-extra:${k}:${attempt}`)) if (extra > 0) { quota.set(c, quota.get(c) + 1); extra--; }
    if (extra > 0) quota.set(partCol, quota.get(partCol) + extra);
    for (const c of cols) {
      const rows = shuffled([...Array(ROWS).keys()], `price-lamps:${c}:${attempt}`);
      rows.slice(0, quota.get(c)).forEach(r => state[r * COLS + c] = 100);
      if (c === partCol) { quarter = rows[quota.get(c)] * COLS + c; state[quarter] = LAMP_PART[k]; }
    }
  }
  return { state, quarter };
}
const at = (state, c, r) => c < 0 || c >= COLS || r < 0 || r >= ROWS ? -1 : state[r * COLS + c];
/** What the picture needs of the scatter (S05 shot 6, S06 shot 1): the part-lit lamp inside its group with a lit
 *  and a dark neighbour; every kind keeps a lit lamp in every row; and no three lit lamps of neighbouring columns
 *  stand in a straight line, so that a balanced scatter does not read as a pattern. */
function scatterIsFilmable({ state, quarter }) {
  if (quarter >= 0) {
    const c = quarter % COLS, r = Math.floor(quarter / COLS), k = KIND_OF_COL[c];
    const inside = KIND_OF_COL[c - 1] === k && KIND_OF_COL[c + 1] === k && r > 0 && r < ROWS - 1;
    const nb = [at(state, c - 1, r), at(state, c + 1, r), at(state, c, r - 1), at(state, c, r + 1)];
    if (!inside || !nb.includes(100) || !nb.includes(0)) return false;
  }
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < N; k++) {
    const cells = []; for (let c = 0; c < COLS; c++) if (KIND_OF_COL[c] === k) cells.push(state[r * COLS + c]);
    if (cells.every(x => x !== 100)) return false;
  }
  for (let c = 0; c + 2 < COLS; c++) for (let r = 0; r < ROWS; r++) for (const d of [-1, 0, 1])
    if (KIND_OF_COL[c] === 0 && KIND_OF_COL[c + 2] === 0 && at(state, c, r) === 100 && at(state, c + 1, r + d) === 100 && at(state, c + 2, r + 2 * d) === 100) return false;
  return true;
}
let lampScatter, LAMP_ATTEMPT = 0;
for (; LAMP_ATTEMPT < 1000; LAMP_ATTEMPT++) { lampScatter = scatterLamps(LAMP_ATTEMPT); if (scatterIsFilmable(lampScatter)) break; }
if (LAMP_ATTEMPT === 1000) throw new Error("lights.mjs: no filmable scatter of lamps in 1000 attempts");

/** The lamp left part-lit by the price (S05, S06): green, keeping 25 of its 100. */
export const QUARTER_LAMP = lampScatter.quarter;
/** "You are at one of these curbs" (S04, the thin ink frame, 137.5 to 141.5). A blue lamp that the price leaves
 *  lit ("You are not at any of those"), the one nearest the middle of the blue group. */
export const YOU_LAMP = (() => {
  const cx = (COLS_BY_KIND[0] - 1) / 2, cy = (ROWS - 1) / 2; let best = -1, bd = 1e9;
  for (let l = 0; l < CARS; l++) if (KIND_OF_COL[l % COLS] === 0 && lampScatter.state[l] === 100) {
    const d = (l % COLS - cx) ** 2 + (Math.floor(l / COLS) - cy) ** 2; if (d < bd - 1e-9) { bd = d; best = l; }
  }
  return best;
})();

const strikeRand = rng("lamp-strike");
/** The hundred lamps. lit = brightness after the price: 1, 0.25 or 0. strike = when in the 20-frame strike this
 *  lamp goes out, 0..1 (multiply by the strike's length); meaningless for a lamp that stays lit. */
export const LAMPS = Array.from({ length: CARS }, (_, l) => {
  const col = l % COLS, row = Math.floor(l / COLS), kind = KIND_OF_COL[col];
  return { lamp: l, col, row, kind, hue: HYP[kind].hue, x: col * LOT.cellW, y: row * LOT.cellH, cx: (col + .5) * LOT.cellW, cy: (row + .5) * LOT.cellH,
           passPrice: lampScatter.state[l], lit: lampScatter.state[l] / 100, strike: (strikeRand() >>> 16) / 65536, quarter: l === QUARTER_LAMP, you: l === YOU_LAMP };
});

/* --------------------------------------------------------- the ten thousand */

const kind = new Uint8Array(WORLDS), lamp = new Uint8Array(WORLDS), sx = new Uint8Array(WORLDS), sy = new Uint8Array(WORLDS), gates = new Uint8Array(WORLDS);
for (let i = 0; i < WORLDS; i++) { lamp[i] = Math.floor(i / 100); sx[i] = i % SUB; sy[i] = Math.floor(i % 100 / SUB); kind[i] = KIND_OF_COL[lamp[i] % COLS]; }

// flag 1, the price: every light of a lit lamp; a seeded scatter of the part-lit lamp's lights
for (let l = 0; l < CARS; l++) {
  const n = lampScatter.state[l];
  if (n === 100) for (let j = 0; j < 100; j++) gates[l * 100 + j] = 1;
  else if (n > 0) shuffled(Array.from({ length: 100 }, (_, j) => l * 100 + j), `price-lights:${l}`).slice(0, n).forEach(i => gates[i] = 1);
}
// flags 2 and 3, the folder and the door: a seeded scatter among the lights still lit, exact per kind
for (let g = 2; g <= 3; g++) for (let k = 0; k < N; k++) {
  const still = []; for (let i = 0; i < WORLDS; i++) if (kind[i] === k && gates[i] === g - 1) still.push(i);
  shuffled(still, `gate${g}:${k}`).slice(0, TEN_THOUSAND[g].whole[k]).forEach(i => gates[i] = g);
}

// four seeded values per light, 16 bits each, for motion (see README: phase, speed, flicker, size are suggestions)
const RAND_N = 4, rand = Array.from({ length: RAND_N }, (_, j) => { const r = rng(`rand:${j}`), a = new Uint16Array(WORLDS); for (let i = 0; i < WORLDS; i++) a[i] = r() >>> 16; return a; });

// rank[s][i]: place of light i among the lights of its kind that are lit after s gates, counted from the blue
// bank, -1 if dark by then. Ordered by where the light stood across the lot, ties broken by a seeded value,
// so no light ever overtakes another of its kind while the water levels.
const tie = (() => { const r = rng("rank-tie"), a = new Uint32Array(WORLDS); for (let i = 0; i < WORLDS; i++) a[i] = r(); return a; })();
const across = i => (lamp[i] % COLS) * SUB + sx[i];             // 0..199: the light's column of the lot
const rank = [0, 1, 2, 3].map(s => {
  const out = new Int16Array(WORLDS).fill(-1);
  for (let k = 0; k < N; k++) {
    const mine = []; for (let i = 0; i < WORLDS; i++) if (kind[i] === k && gates[i] >= s) mine.push(i);
    mine.sort((a, b) => across(a) - across(b) || tie[a] - tie[b] || a - b).forEach((i, r) => out[i] = r);
  }
  return out;
});

/** The ten thousand, as columns. gates[i] = how many gates light i passes (0..3): the three nested flags. */
export const LIGHTS = { n: WORLDS, kind, lamp, sx, sy, gates, rand, rank };

export const passesPrice = i => gates[i] >= 1, passesFolder = i => gates[i] >= 2, passesDoor = i => gates[i] >= 3;
/** Is light i lit after `stage` gates (0 = the lot before the price, 3 = after the door)? */
export const isLit = (i, stage) => gates[i] >= stage;
/** Seeded value j (0..3) of light i, in (0, 1). */
export const u = (i, j) => (rand[j][i] + .5) / 65536;
/** Where light i sits in the lot, active-picture pixels (centre of its place in the lamp's 10 by 10). */
export const lotXY = i => { const l = lamp[i]; return [(l % COLS + (sx[i] + .5) / SUB) * LOT.cellW, (Math.floor(l / COLS) + (sy[i] + .5) / SUB) * LOT.cellH]; };
/** One light as an object. Slow; for inspection and tests. Scenes should read the columns. */
export const light = i => ({ index: i, lamp: lamp[i], col: lamp[i] % COLS, row: Math.floor(lamp[i] / COLS), sx: sx[i], sy: sy[i], kind: kind[i], hue: HYP[kind[i]].hue,
  price: gates[i] >= 1, folder: gates[i] >= 2, door: gates[i] >= 3, gates: gates[i], rand: rand.map(a => a[i]), rank: rank.map(a => a[i]) });

/** COUNT[stage][kind]: lights lit after `stage` gates, counted from the flags (not copied from facts). */
export const COUNT = [0, 1, 2, 3].map(s => { const c = new Array(N).fill(0); for (let i = 0; i < WORLDS; i++) if (gates[i] >= s) c[kind[i]]++; return c; });
export const LIT = COUNT.map(sum);                              // 10000, 3725, 1670, 546
export const EMBERS = LIT.map(x => WORLDS - x);                 // 0, 6275, 8330, 9454

/** The lamp-level picture after the price, per kind: lamps lit, part-lit, out. */
export const LAMP_PICTURE = HYP.map((h, k) => { const mine = LAMPS.filter(l => l.kind === k); return { kind: k, hue: h.hue, lamps: mine.length, lit: mine.filter(l => l.lit === 1).length, part: mine.filter(l => l.lit > 0 && l.lit < 1).length, out: mine.filter(l => l.lit === 0).length, light: sum(mine.map(l => l.lit)) }; });

/** The counter, rule 8, in the narrator's words (director's ruling 33f): curbs while the film counts a hundred of them (S03 to S05),
 *  lights once each lamp is a hundred (S06 on). counterText(37, 100) = "CURBS LIT 37 OF 100"; counterText(3725, 10000) = "LIGHTS LIT 3,725 OF 10,000".
 *  Nobody says world, so the counter never does. The unit follows `of`: up to a hundred are curbs. */
export const counterUnit = of => of <= CARS ? "CURBS" : "LIGHTS";
export const counterText = (lit, of) => `${counterUnit(of)} LIT ${lit.toLocaleString("en-US")} OF ${of.toLocaleString("en-US")}`;
export const COUNTERS = [counterText(1, 1), counterText(CARS, CARS), counterText(HUNDRED[1].left, CARS), ...LIT.slice(1).map(n => counterText(n, WORLDS))];

/* ---------------------------------------------------------------- geometry */

/** STRAND_PX[stage][kind]: strand widths in whole pixels by largest remainder; each row adds to 1920. */
export const STRAND_PX = STAGE.map(row => wholeCounts(row.map(p => p * W), W));
/** STRAND_X[stage]: the five boundaries, from the blue bank: 0, blue|orange, orange|green, green|amber, 1920. */
export const STRAND_X = STRAND_PX.map(w => [0, w[0], w[0] + w[1], w[0] + w[1] + w[2], W]);
/** The blue edge, the one boundary that is the reading: exact, and as drawn. 1056, 567, 885, 217. */
export const BLUE_EDGE_EXACT = STAGE.map(row => row[0] * W);
export const BLUE_EDGE_X = STRAND_PX.map(w => w[0]);
/** Stage 0 before the price is also the lot: the strands "keep the lot's widths" until the first levelling. */

/** The stones: the bar, measured from the right bank; so (100 - bar)% in from the blue bank. x 288. */
export const STONES = { x: (100 - BAR_PCT) * W / 100, groups: 20, colour: "#c9cfc8", joinAfterColumn: (100 - BAR_PCT) * COLS / 100 };
/** PROBLEM_WATER[stage]: how far the water that asks for one act reaches from the right bank, and its distance
 *  to the stones in points and in drawn pixels (negative = short of them, positive = past them). */
export const PROBLEM_WATER = WALK_AWAY.map((p, s) => ({ stage: s, reach: p, reachPct: round(p * 100, 2), points: round(p * 100 - BAR_PCT, 2), px: STONES.x - BLUE_EDGE_X[s], over: p * 100 >= BAR_PCT }));

/** GATES[k]: the line across the valley for clue k+1. Each opening is the arriving strand's exact width times
 *  that kind's likelihood, drawn rounded to the pixel (the script's figures; the drawn sum can differ from the
 *  rounded exact sum by a pixel). x0 places each opening in the middle of its arriving strand: a convention
 *  of this module, not a ruling of the script. Gate 1 is the price, which the film plays as a strike on the
 *  lot, not as a weir; its openings are given for completeness. */
export const GATES = CLUES.map((c, k) => {
  const exact = STAGE[k].map((p, i) => p * W * L[k][i]), px = exact.map(x => Math.round(x));
  return { clue: k + 1, key: c.key, likelihood: L[k], figures: c.L_PCT.map(x => "." + String(x).padStart(2, "0")),
           arriving: STRAND_PX[k], exact, px, sumPx: sum(px), sumExact: sum(exact), passShare: sum(exact) / W,
           x0: px.map((w, i) => Math.round(STRAND_X[k][i] + (STRAND_PX[k][i] - w) / 2)) };
});

/** Exposure, rule 4. LIGHT[stage] is the frame's light at locked exposure, linear, as a share of the opening
 *  light: 1, .3725, .167, .05461. It is the share of worlds still lit and nothing else. The one exposure change
 *  (S09) multiplies by gain = 1 / LIGHT[3], which brings the frame back to the light of the lot. */
export const EXPOSURE = { light: SURVIVAL.slice(), lightShown: [1, 2, 2, 3].map((d, s) => round(SURVIVAL[s], d)), gain: 1 / SURVIVAL[3], stops: Math.log2(1 / SURVIVAL[3]) };

/** Where light i stands across the valley once the water has levelled after `stage` gates (1..3), in px.
 *  Lights of a kind are spread evenly over their strand in rank order. NaN if the light is dark by then. */
export const levelX = (i, stage) => { const r = rank[stage][i], k = kind[i]; return r < 0 ? NaN : STRAND_X[stage][k] + (r + .5) / COUNT[stage][k] * STRAND_PX[stage][k]; };
/** Where light i goes through gate `stage` (1..3) if it passes: evenly across its kind's opening. NaN if it stops. */
export const gateX = (i, stage) => { const r = rank[stage][i], k = kind[i], g = GATES[stage - 1]; return r < 0 ? NaN : g.x0[k] + (r + .5) / COUNT[stage][k] * g.px[k]; };
/** Where light i stands across the valley just before gate `stage`+1 levels it, i.e. as it arrives at that gate:
 *  for stage 0 its own place in the lot; otherwise levelX(i, stage). */
export const arriveX = (i, stage) => stage === 0 ? lotXY(i)[0] : levelX(i, stage);

/* ------------------------------------------------ the other order (A4, S12) */

function chain(order) {                                         // exact integers, as facts.mjs holds them
  let num = PRIOR_PCT.slice(), den = 100; const rows = [{ after: null, num, den }];
  for (const k of order) { num = num.map((x, i) => x * CLUES[k].L_PCT[i]); den *= 100; rows.push({ after: CLUES[k].key, num, den }); }
  return rows.map(r => { const t = sum(r.num), share = r.num.map(x => x / t);
    return { after: r.after, perHundred: r.num.map(x => x * 100 / r.den), litPerHundred: t * 100 / r.den, share, soundPct: Math.round(share[0] * 100),
             blueEdgeExact: share[0] * W, blueEdgeX: Math.round(share[0] * W), walkAway: 1 - share[0] }; });
}
/** The two paths of the blue edge drawn in the credits. told: 1056, 567, 885, 217. other: 1056, 297, 519, 217.
 *  Only the paths are drawn. The lights cannot play the other order: their flags nest in the order told. */
export const PATHS = {
  told: { order: [0, 1, 2], clues: [0, 1, 2].map(k => CLUES[k].key), stages: chain([0, 1, 2]) },
  other: { order: [2, 1, 0], clues: [2, 1, 0].map(k => CLUES[k].key), stages: chain([2, 1, 0]) },
};
PATHS.told.x = PATHS.told.stages.map(s => s.blueEdgeX); PATHS.other.x = PATHS.other.stages.map(s => s.blueEdgeX);
export const OTHER_ORDER = PATHS.other;

/* ------------------------------------------------- a hundred endings (S10) */

/** A hundred tiles, ten by ten, 192 by 80.4. The final shares allotted by largest remainder: 11 stay warm,
 *  46, 30 and 13 stop, each to an ember of its own hue; seeded scatter. hero is the warm tile the camera pushes
 *  into: left of centre, clear of the grid's edge, every neighbour a stopped tile. stop = when in the stopping
 *  (467.5 to 470.0) a tile stops, 0..1. */
const TILE_COLS = 10, TILE_ROWS = 10;
const END_COUNTS = wholeCounts(STAGE[3].map(p => p * 100), 100);
function scatterTiles(attempt) {
  const k = shuffled(END_COUNTS.flatMap((n, i) => Array(n).fill(i)), `endings:${attempt}`);
  let hero = -1, bd = 1e9;
  for (let t = 0; t < 100; t++) {
    const c = t % TILE_COLS, r = Math.floor(t / TILE_COLS);
    if (k[t] !== 0 || c < 3 || c > 4 || r < 3 || r > 6) continue;
    let alone = true; for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) if ((dc || dr) && k[(r + dr) * TILE_COLS + c + dc] === 0) alone = false;
    const d = (c - 3.5) ** 2 + (r - 4.5) ** 2; if (alone && d < bd - 1e-9) { bd = d; hero = t; }
  }
  const hues = hero < 0 ? 0 : new Set([-11, -10, -9, -1, 1, 9, 10, 11].map(d => k[hero + d])).size;
  return { kinds: k, hero, ok: hero >= 0 && hues === 3 };       // the border shows all three ways it went wrong
}
let tileScatter, TILE_ATTEMPT = 0;
for (; TILE_ATTEMPT < 1000; TILE_ATTEMPT++) { tileScatter = scatterTiles(TILE_ATTEMPT); if (tileScatter.ok) break; }
if (TILE_ATTEMPT === 1000) throw new Error("lights.mjs: no usable scatter of endings in 1000 attempts");
const stopRand = rng("tile-stop");
export const ENDINGS = {
  seed: SEED, cols: TILE_COLS, rows: TILE_ROWS, tileW: W / TILE_COLS, tileH: FRAME.H / TILE_ROWS, counts: END_COUNTS, warm: END_COUNTS[0], stopped: 100 - END_COUNTS[0],
  exactShares: STAGE[3].map(p => round(p * 100, 2)), divideSteps: [1, 4, 25, 100], hero: tileScatter.hero,
  tiles: tileScatter.kinds.map((k, t) => ({ tile: t, col: t % TILE_COLS, row: Math.floor(t / TILE_COLS), x: (t % TILE_COLS) * W / TILE_COLS, y: Math.floor(t / TILE_COLS) * FRAME.H / TILE_ROWS,
    kind: k, hue: HYP[k].hue, warm: k === 0, hero: t === tileScatter.hero, stop: (stopRand() >>> 16) / 65536 })),
};

/* --------------------------------------------------------------- self-test */

export function selfTest() {
  const fails = []; let n = 0;
  const ok = (cond, what) => { n++; if (!cond) fails.push(what); };
  const eq = (a, b) => JSON.stringify(Array.from(a)) === JSON.stringify(b);
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const cnt = f => { const c = [0, 0, 0, 0]; for (let i = 0; i < WORLDS; i++) if (f(i)) c[kind[i]]++; return c; };

  // the lot (A2)
  ok(COLS === 20 && ROWS === 5 && eq(COLS_BY_KIND, [11, 4, 3, 2]) && LOT.cellW === 96 && near(LOT.cellH, 160.8, 1e-9), "the lot is 20 columns by 5 rows; 11 blue, 4 orange, 3 green, 2 amber; cells 96 by 160.8");
  ok(eq(LOT.kindX0, [0, 1056, 1440, 1728]) && eq(LAMPS.map(l => l.kind).slice(0, 20), [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3]), "band order blue, orange, green, amber from the left bank");
  ok(eq(HYP.map((_, k) => LAMPS.filter(l => l.kind === k).length), [55, 20, 15, 10]), "lamps by kind: 55, 20, 15, 10");
  ok(LAMPS.every(l => l.lamp === LOT.lampOf(l.col, l.row)), "lamp index is row * 20 + column");

  // ten thousand lights, tracked by index (rule 1)
  ok(WORLDS === 10000 && [kind, lamp, sx, sy, gates].every(a => a.length === 10000), "ten thousand lights");
  let place = true; const seen = new Set();
  for (let i = 0; i < WORLDS; i++) { if (lamp[i] > 99 || sx[i] > 9 || sy[i] > 9 || i !== lamp[i] * 100 + sy[i] * 10 + sx[i] || kind[i] !== LAMPS[lamp[i]].kind) place = false; seen.add(lamp[i] * 100 + sy[i] * 10 + sx[i]); }
  ok(place && seen.size === 10000, "index = lamp * 100 + sy * 10 + sx; every place in every lamp is one light; a light's kind is its lamp's");
  ok(eq(cnt(() => true), [5500, 2000, 1500, 1000]), "lights by kind: 5,500, 2,000, 1,500, 1,000");

  // the three flags: exact counts per kind (A2) and nesting
  ok(eq(cnt(passesPrice), [1100, 1200, 825, 600]), "pass the price: blue 1,100, orange 1,200, green 825, amber 600");
  ok(eq(cnt(passesFolder), [770, 420, 330, 150]), "pass the folder: 770, 420, 330, 150");
  ok(eq(cnt(passesDoor), [62, 252, 165, 67]), "pass the door: 62, 252, 165, 67");
  let nest = true; for (let i = 0; i < WORLDS; i++) if ((passesDoor(i) && !passesFolder(i)) || (passesFolder(i) && !passesPrice(i)) || gates[i] > 3) nest = false;
  ok(nest, "the flags nest: door implies folder implies price");
  ok(eq(COUNT, [[5500, 2000, 1500, 1000], [1100, 1200, 825, 600], [770, 420, 330, 150], [62, 252, 165, 67]]) && [1, 2, 3].every(s => eq(COUNT[s], TEN_THOUSAND[s].whole)), "COUNT agrees with facts.mjs TEN_THOUSAND at every stage");
  ok(eq(LIT, [10000, 3725, 1670, 546]) && eq(EMBERS, [0, 6275, 8330, 9454]), "lit 10,000, 3,725, 1,670, 546; embers 6,275, 8,330, 9,454");
  ok([0, 1, 2].every(s => COUNT[s + 1].every((c, k) => c <= COUNT[s][k])), "no count rises at any gate; none is created");
  ok(COUNT[3].every(c => c > 0), "none of the four lost them all");

  // the 100-lamp picture agrees with the 10,000-light picture (S05, S06)
  const perLamp = new Array(100).fill(0); for (let i = 0; i < WORLDS; i++) if (passesPrice(i)) perLamp[lamp[i]]++;
  ok(LAMPS.every(l => perLamp[l.lamp] === l.passPrice && l.lit === perLamp[l.lamp] / 100), "each lamp's brightness is the share of its hundred lights that pass the price");
  ok(perLamp.every(x => x === 100 || x === 0 || x === 25) && perLamp.filter(x => x === 25).length === 1, "every lamp is lit, out, or the one at a quarter");
  ok(eq(LAMP_PICTURE.map(p => p.lit), [11, 12, 8, 6]) && eq(LAMP_PICTURE.map(p => p.part), [0, 0, 1, 0]) && eq(LAMP_PICTURE.map(p => p.out), [44, 8, 6, 4]), "lamps lit 11, 12, 8 and a quarter, 6; out 44, 8, 6, 4");
  ok(eq(LAMP_PICTURE.map(p => p.lit), HUNDRED[1].whole) && sum(LAMP_PICTURE.map(p => p.out)) === 62 && sum(LAMP_PICTURE.map(p => p.lit)) === 37 && near(sum(LAMPS.map(l => l.lit)), 37.25, 1e-12), "62 lamps out and one fallen to a quarter: 37 lit, 37.25 of a hundred in light");
  ok(LAMPS[QUARTER_LAMP].kind === 2 && LAMPS[QUARTER_LAMP].lit === .25 && perLamp[QUARTER_LAMP] === 25, "the quarter lamp is green and keeps 25 of its 100");
  ok(LAMPS[YOU_LAMP].kind === 0 && LAMPS[YOU_LAMP].lit === 1 && LAMPS.filter(l => l.you).length === 1, "your kerb is one blue lamp, and the price leaves it lit");
  ok(scatterIsFilmable(lampScatter), "the scatter gives the quarter lamp lit and dark neighbours, and leaves no kind dark in any row");
  const litInCol = c => LAMPS.filter(l => l.col === c && l.lit === 1).length;
  ok(HYP.every((_, k) => { const q = LAMPS.filter(l => l.kind === k && l.row === 0).map(l => litInCol(l.col)); return Math.max(...q) - Math.min(...q) <= 1; }) && eq(Array.from({ length: 20 }, (_, c) => litInCol(c)), [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3, 3, 3, 3, 3, 2, 3, 3, 3]), "lit lamps are balanced by column: one in each blue column, three in each of the others, two and the quarter in the middle green");
  ok(LAMPS.every(l => l.strike >= 0 && l.strike < 1) && new Set(LAMPS.map(l => l.strike)).size > 90, "every lamp has its own moment in the strike");

  // seeded values and ranks
  ok(rand.length === 4 && rand.every(a => a.length === 10000) && rand.every(a => { const m = sum(Array.from(a)) / 10000 / 65536; return m > .48 && m < .52; }), "four seeded values per light, evenly spread");
  ok([0, 1, 2, 3].every(s => HYP.every((_, k) => { const rs = []; for (let i = 0; i < WORLDS; i++) if (kind[i] === k && rank[s][i] >= 0) rs.push(rank[s][i]); rs.sort((a, b) => a - b); return rs.length === COUNT[s][k] && rs.every((r, j) => r === j); })), "ranks are a permutation of the lit lights of each kind at each stage");
  let dark = true, mono = true; for (let i = 0; i < WORLDS; i++) for (let s = 0; s < 4; s++) if ((rank[s][i] < 0) !== (gates[i] < s)) dark = false;
  for (let k = 0; k < N; k++) { const mine = []; for (let i = 0; i < WORLDS; i++) if (kind[i] === k && gates[i] === 3) mine.push(i); for (const a of mine) for (const b of mine) for (let s = 0; s < 3; s++) if ((rank[s][a] < rank[s][b]) !== (rank[3][a] < rank[3][b]) && a !== b) mono = false; }
  ok(dark, "a light has a rank exactly while it is lit");
  ok(mono, "lights of a kind keep their order across the valley at every stage");
  let inside = true; for (let i = 0; i < WORLDS; i++) for (let s = 1; s <= 3; s++) if (gates[i] >= s) { const k = kind[i], x = levelX(i, s), g = gateX(i, s); if (!(x > STRAND_X[s][k] && x < STRAND_X[s][k + 1] && g > GATES[s - 1].x0[k] && g < GATES[s - 1].x0[k] + GATES[s - 1].px[k])) inside = false; }
  ok(inside, "every lit light levels inside its own strand and passes inside its own opening");
  ok(hashName("1890:rand:0") === hashName(SEED + ":rand:0") && rng("a")() === rng("a")() && rng("a")() !== rng("b")(), "streams are named and repeatable");

  // geometry (A3)
  ok(eq(STRAND_PX, [[1056, 384, 288, 192], [567, 619, 425, 309], [885, 483, 379, 173], [217, 886, 580, 237]]) && STRAND_PX.every(r => sum(r) === 1920), "strand widths by largest remainder; every row adds to 1,920");
  ok(eq(STRAND_PX[0], COLS_BY_KIND.map(c => c * 96)), "at the start the strands are the lot's columns");
  ok(eq(BLUE_EDGE_X, [1056, 567, 885, 217]) && BLUE_EDGE_EXACT.every((x, s) => Math.round(x) === BLUE_EDGE_X[s]), "blue edge at x 1,056, 567, 885, 217");
  ok(STONES.x === 288 && STONES.joinAfterColumn === 3 && STONES.x === 3 * LOT.cellW, "the stones stand at x 288, the join between columns 3 and 4");
  ok(eq(PROBLEM_WATER.map(p => p.reachPct), [45, 70.47, 53.89, 88.72]) && eq(PROBLEM_WATER.map(p => p.px), [-768, -279, -597, 71]) && eq(PROBLEM_WATER.map(p => p.points), [-40, -14.53, -31.11, 3.72]) && eq(PROBLEM_WATER.map(p => p.over), [false, false, false, true]), "problem water reaches 45, 70.47, 53.89, 88.72%: short by 768, 279, 597 px, then over by 71");
  ok(W / 2 - BLUE_EDGE_X[2] === 75, "after the folder the blue edge stops 75 px short of the middle of the frame");
  ok(eq(GATES[1].px, [397, 216, 170, 77]) && GATES[1].sumPx === 860 && near(GATES[1].sumExact, 860.8, .05) && near(GATES[1].passShare, .4483, 5e-5), "folder gate openings 397, 216, 170, 77 px (sum 860; exact 860.8, 44.83%)");
  ok(eq(GATES[2].px, [71, 290, 190, 78]) && GATES[2].sumPx === 629 && near(GATES[2].passShare, .3270, 5e-5), "door openings 71, 290, 190, 78 px (sum 629; exact share 32.70%)");
  ok(eq(GATES[1].figures, [".70", ".35", ".40", ".25"]) && eq(GATES[0].figures, [".20", ".60", ".55", ".60"]), "the figures at the gates");
  ok(GATES.every((g, k) => g.px.every((w, i) => g.x0[i] >= STRAND_X[k][i] && g.x0[i] + w <= STRAND_X[k][i + 1])), "every opening lies inside its arriving strand");
  ok(GATES.every((g, k) => near(g.passShare, SURVIVAL[k + 1] / SURVIVAL[k], 1e-12)), "the share of water that passes a gate is the probability of the clue");
  ok(eq(EXPOSURE.light.map(x => round(x, 4)), [1, .3725, .167, .0546]) && eq(EXPOSURE.lightShown, [1, .37, .17, .055]) && near(EXPOSURE.gain, 18.31, .005) && near(EXPOSURE.stops, 4.19, .005), "light 1, .3725, .1670, .0546; the one opening is 18.31 times, 4.19 stops");
  ok(EXPOSURE.light.every((x, s) => near(x, LIT[s] / WORLDS, .5 / WORLDS)) && near(EXPOSURE.light[3] * EXPOSURE.gain, 1, 1e-12), "brightness is count; the opening returns the frame to the light of the lot");

  // the other order (A4)
  ok(eq(PATHS.told.x, [1056, 567, 885, 217]) && eq(PATHS.other.x, [1056, 297, 519, 217]), "the two paths: 1,056, 567, 885, 217 and 1,056, 297, 519, 217");
  ok(eq(PATHS.other.clues, ["mechanic", "records", "price"]) && eq(PATHS.other.stages.map(s => s.soundPct), [55, 15, 27, 11]), "other order: sound 55, 15, 27, 11 (never 16)");
  ok(eq(PATHS.other.stages.map(s => round(s.litPerHundred, 3)), [100, 28.4, 11.405, 5.461]) && eq(PATHS.other.stages[1].perHundred.map(x => round(x, 3)), [4.4, 12, 7.5, 4.5]) && eq(PATHS.other.stages[2].perHundred.map(x => round(x, 3)), [3.08, 4.2, 3, 1.125]), "other order: 28.4, 11.405, 5.461 of a hundred lit");
  ok(near(PATHS.other.stages[1].walkAway * 100, 84.51, .005) && PATHS.other.stages[1].walkAway * 100 < BAR_PCT, "after the mechanic alone the problem water is 0.49 points short of the stones");
  ok(PATHS.other.stages[3].share.every((p, i) => near(p, STAGE[3][i], 1e-15)) && PATHS.told.stages.every((s, k) => s.share.every((p, i) => near(p, STAGE[k][i], 1e-15))), "the two paths meet exactly; the told path is facts.mjs STAGE");

  // a hundred endings (S10)
  ok(eq(ENDINGS.counts, [11, 46, 30, 13]) && ENDINGS.warm === 11 && ENDINGS.stopped === 89 && eq(ENDINGS.exactShares, [11.28, 46.15, 30.21, 12.36]), "a hundred endings: 11 warm, 46, 30, 13; 89 stopped");
  ok(eq(HYP.map((_, k) => ENDINGS.tiles.filter(t => t.kind === k).length), [11, 46, 30, 13]) && ENDINGS.tiles.filter(t => t.warm).length === 11 && ENDINGS.tiles.length === 100, "the tiles carry those counts");
  ok(ENDINGS.seed === 1890 && ENDINGS.tileW === 192 && near(ENDINGS.tileH, 80.4, 1e-9) && eq(ENDINGS.divideSteps, [1, 4, 25, 100]), "seed 1890; tiles 192 by 80.4; one, four, twenty-five, a hundred");
  const h = ENDINGS.tiles[ENDINGS.hero];
  ok(h.warm && h.col < 5 && h.col >= 3 && h.row >= 3 && h.row <= 6 && [-11, -10, -9, -1, 1, 9, 10, 11].every(d => !ENDINGS.tiles[h.tile + d].warm), "the tile the camera enters is warm, left of centre, and every neighbour has stopped");

  // the counter (rule 8, A2)
  ok(eq(COUNTERS, ["CURBS LIT 1 OF 1", "CURBS LIT 100 OF 100", "CURBS LIT 37 OF 100", "LIGHTS LIT 3,725 OF 10,000", "LIGHTS LIT 1,670 OF 10,000", "LIGHTS LIT 546 OF 10,000"]) && counterText(149, 400) === "LIGHTS LIT 149 OF 400", "the six counter strings: curbs, then lights (ruling 33f)");
  ok(FRAME.FRAMES === 15840 && FRAME.BARS * FRAME.BAR_SECONDS === FRAME.SECONDS, "660 s, 15,840 frames, 264 bars (ruling 46)");
  return { ok: fails.length === 0, checks: n, fails };
}

/* -------------------------------------------------------------------- tables */

export function lotPicture(stage = 1) {          // one character per lamp: # lit, + part lit, . out; Y = your kerb
  const rows = [];
  for (let r = 0; r < ROWS; r++) { let s = ""; for (let c = 0; c < COLS; c++) { if (c && KIND_OF_COL[c] !== KIND_OF_COL[c - 1]) s += " | "; const l = LAMPS[r * COLS + c]; s += stage === 0 ? "#" : l.you ? "Y" : l.lit === 1 ? "#" : l.lit > 0 ? "+" : "."; } rows.push(s); }
  return rows.join("\n");
}
export function endingsPicture() {               // W warm, o g a stopped; H the tile the camera enters
  const rows = [];
  for (let r = 0; r < TILE_ROWS; r++) rows.push(ENDINGS.tiles.slice(r * 10, r * 10 + 10).map(t => t.hero ? "H" : "Wega"[t.kind] === "e" ? "o" : "Wega"[t.kind]).join(" "));
  return rows.join("\n");
}
export function tables() {
  const T = [], row = a => "| " + a.join(" | ") + " |", names = HYP.map(h => h.hue), f = (x, d) => x.toFixed(d);
  T.push("**L1. Lights lit, by kind** (counted from the flags)", "", row(["After", ...names, "Lit", "Embers", "Counter"]), row(["---", "--:", "--:", "--:", "--:", "--:", "--:", "---"]),
    ...COUNT.map((c, s) => row([s ? CLUES[s - 1].key : "nothing", ...c.map(x => x.toLocaleString("en-US")), LIT[s].toLocaleString("en-US"), EMBERS[s].toLocaleString("en-US"), counterText(LIT[s], WORLDS)])), "");
  T.push("**L2. The hundred lamps after the price**", "", row(["", ...names, "All"]), row(["---", "--:", "--:", "--:", "--:", "--:"]),
    row(["Lamps", ...LAMP_PICTURE.map(p => p.lamps), 100]), row(["Lit", ...LAMP_PICTURE.map(p => p.lit), sum(LAMP_PICTURE.map(p => p.lit))]), row(["At a quarter", ...LAMP_PICTURE.map(p => p.part), sum(LAMP_PICTURE.map(p => p.part))]),
    row(["Out", ...LAMP_PICTURE.map(p => p.out), sum(LAMP_PICTURE.map(p => p.out))]), row(["Light, in lamps", ...LAMP_PICTURE.map(p => p.light), sum(LAMP_PICTURE.map(p => p.light))]), "",
    "```", lotPicture(1), "```", `# lit, + the quarter lamp (lamp ${QUARTER_LAMP}: column ${QUARTER_LAMP % COLS}, row ${Math.floor(QUARTER_LAMP / COLS)}), . out, Y your kerb (lamp ${YOU_LAMP}). Scatter attempt ${LAMP_ATTEMPT}.`, "");
  T.push("**L3. Strands** (px, largest remainder; boundaries from the blue bank)", "", row(["After", ...names, "Sum", "Boundaries x", "Blue edge exact", "Problem water", "To the stones"]), row(["---", "--:", "--:", "--:", "--:", "--:", "---", "--:", "--:", "---"]),
    ...STRAND_PX.map((w, s) => row([s ? CLUES[s - 1].key : "nothing", ...w, sum(w), STRAND_X[s].join(", "), f(BLUE_EDGE_EXACT[s], 2), f(PROBLEM_WATER[s].reachPct, 2) + "%", PROBLEM_WATER[s].over ? `over by ${f(PROBLEM_WATER[s].points, 2)} points (${PROBLEM_WATER[s].px} px)` : `short by ${f(-PROBLEM_WATER[s].points, 2)} points (${-PROBLEM_WATER[s].px} px)`])), "",
    `Stones at x ${STONES.x} (${100 - BAR_PCT}% in from the blue bank), ${STONES.groups} groups.`, "");
  T.push("**L4. Gate openings** (arriving strand's exact width times the likelihood; drawn = rounded)", "", row(["Gate", "Figures", ...names.map(n => n + ": exact / drawn / from x"), "Sum drawn", "Sum exact", "Share that passes"]), row(["---", "---", "--:", "--:", "--:", "--:", "--:", "--:", "--:"]),
    ...GATES.map(g => row([`${g.clue}, ${g.key}`, g.figures.join(" "), ...g.exact.map((x, i) => `${f(x, 1)} / ${g.px[i]} / ${g.x0[i]}`), g.sumPx, f(g.sumExact, 1), f(g.passShare * 100, 2) + "%"])), "");
  T.push("**L5. Light at locked exposure**", "", row(["After", "Linear light", "As the script says it"]), row(["---", "--:", "--:"]), ...EXPOSURE.light.map((x, s) => row([s ? CLUES[s - 1].key : "nothing", f(x, 5), EXPOSURE.lightShown[s]])), "",
    `The one opening: ${f(EXPOSURE.gain, 2)} times, ${f(EXPOSURE.stops, 2)} stops.`, "");
  T.push("**L6. The two paths of the blue edge**", "", row(["Order", "Clues", "x", "Sound, whole %", "Lit of a hundred"]), row(["---", "---", "---", "---", "---"]),
    ...["told", "other"].map(o => row([o, PATHS[o].clues.join(", "), PATHS[o].x.join(", "), PATHS[o].stages.map(s => s.soundPct).join(", "), PATHS[o].stages.map(s => +f(s.litPerHundred, 3)).join(", ")])), "");
  T.push("**L7. A hundred endings** (seed " + SEED + ", scatter attempt " + TILE_ATTEMPT + ")", "", `Warm ${ENDINGS.counts[0]}; stopped ${ENDINGS.counts.slice(1).join(", ")} = ${ENDINGS.stopped}. The camera enters tile ${ENDINGS.hero} (column ${ENDINGS.tiles[ENDINGS.hero].col}, row ${ENDINGS.tiles[ENDINGS.hero].row}).`, "", "```", endingsPicture(), "```", "W warm, H the warm tile the camera enters, o orange, g green, a amber.", "");
  return T.join("\n");
}

/** Everything, as plain JSON for Python. Columns, not ten thousand objects. */
export function toJSON() {
  return {
    about: "Written by truth/lights.mjs. Do not edit. Light i: lamp[i] (0..99, row * 20 + column), sx[i], sy[i] (0..9 in the lamp's 10 by 10), kind[i] (0 blue, 1 orange, 2 green, 3 amber), gates[i] (how many gates it passes, 0..3: passes price = gates >= 1, folder >= 2, door >= 3). rand[j][i] is a 16-bit seeded value; use (r + 0.5) / 65536. rank[s][i] is the light's place among the lit lights of its kind after s gates, from the blue bank, or -1; levelled x = strandX[s][kind] + (rank + 0.5) / count[s][kind] * strandPx[s][kind].",
    seed: SEED, frame: FRAME, hyp: HYP.map(h => ({ key: h.key, hue: h.hue, colour: h.colour, name: h.name })),
    lot: { cols: COLS, rows: ROWS, sub: SUB, cellW: LOT.cellW, cellH: LOT.cellH, colsByKind: COLS_BY_KIND, kindOfCol: KIND_OF_COL, kindX0: LOT.kindX0, quarterLamp: QUARTER_LAMP, youLamp: YOU_LAMP, scatterAttempt: LAMP_ATTEMPT },
    lamps: LAMPS, lampPicture: LAMP_PICTURE,
    lights: { n: WORLDS, kind: Array.from(kind), lamp: Array.from(lamp), sx: Array.from(sx), sy: Array.from(sy), gates: Array.from(gates), rand: rand.map(a => Array.from(a)), rank: rank.map(a => Array.from(a)) },
    count: COUNT, lit: LIT, embers: EMBERS, counters: COUNTERS,
    strandPx: STRAND_PX, strandX: STRAND_X, blueEdgeX: BLUE_EDGE_X, blueEdgeExact: BLUE_EDGE_EXACT, stones: STONES, problemWater: PROBLEM_WATER,
    gates: GATES, exposure: EXPOSURE, paths: PATHS, endings: { ...ENDINGS, scatterAttempt: TILE_ATTEMPT },
  };
}

/* ----------------------------------------------------------------------- CLI */

const isMain = typeof process !== "undefined" && process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href;
if (isMain) {
  const t = selfTest();
  if (!t.ok) { console.error(`lights.mjs SELF-TEST FAILED: ${t.fails.length} of ${t.checks}\n  ` + t.fails.join("\n  ")); process.exit(1); }
  const fs = await import("node:fs"), path = await import("node:path");
  const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../out/truth/lights.json");
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(toJSON()) + "\n");
  console.log(`lights.mjs self-test: ${t.checks} checks passed. Wrote ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KB).`);
  if (!process.argv.includes("--quiet")) console.log("\n" + tables());
}
