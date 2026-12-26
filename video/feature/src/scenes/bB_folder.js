// bB_folder.js : the folder set on the bonnet (ruling 27; cut list S02.4, and S07.1 drained).
// Drawn with the picture-book kit (src/book/STYLE.md), after its style frame 4. We stand at the wing and look
// across the bonnet toward the screen; the sun is low on the right and everything on the bonnet throws its shadow
// to the left. Grey board, cream pages (ruling 3: never manila). Nothing in it is legible as a figure: the dates
// are dry strokes, the stamp is a ring and a bar, the receipt is a slip with dabs for its sums.
//   local 0 = the cut at 42.5. Ten seconds; a pure function of (t, opts) at any t.
//   0.00  it is in the air above its place, already falling (never more than 48 px a frame: nothing is blurred)
//   0.46  lands, rocks once, and is still by 0.9
//   1.25  the breeze tries the cover         1.90  the cover lifts, stands, and falls open by 2.9: the column of dates
//   3.50  a leaf turns: the receipt (the word at 4.04)        5.50  a leaf turns: the stamp ("cared", 6.08)
//   6.40 to the cut  the stamp and the signature are what the shot holds. At 7.55 the air lifts the leaf that was
//          turned last, and lets it down again by 8.6. The folder is never shut: the card (bB_card.js) is laid on it open.
//   opts.drain   0..1 every paint to the grey of its own lightness (S07: 1; S07 shows local 1.85 to 8.89).
// The same bonnet and the same folder, open at the stamp, are the set of bB_card.js, which imports them from here.
import { createBook, anim, mix, smooth, ellipse, rect } from '../book/book.js';
import * as T from '../book/things.js';
export const id = 'bB_folder';
export const duration = 10;
let B;
export function init(ctx) { B = createBook(ctx); }

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// place() only turns and scales; a leaf seen turning is sheared. x' = a x + b y, y' = c x + d y, as turn, scale, turn.
export function affine(B, a, b, c, d, fn) {
  const E = (a + d) / 2, F = (a - d) / 2, G = (c + b) / 2, H = (c - b) / 2, q = Math.hypot(E, H), r = Math.hypot(F, G), a1 = Math.atan2(G, F), a2 = Math.atan2(H, E);
  B.place(0, 0, { rot: (a2 + a1) / 2 }, () => B.place(0, 0, { sx: q + r, sy: q - r }, () => B.place(0, 0, { rot: (a2 - a1) / 2 }, fn)));
}

// ------------------------------------------------------------------ the bonnet, looking across it to the screen
export const SUN = [1764, 196], GLINT = [1560, 318];
export const BON = smooth([[-600, 1200], [-600, 400], [200, 318], [960, 296], [1720, 316], [2520, 392], [2520, 1200]], 3);   // the bonnet's shape, for whatever falls on it
// dy, s, ox: where the set is put and how large. sky false: the scene paints its own sky and sun first. back, car:
// the depths of the far street and of the screen (a shot that tilts a long way brings them nearer the bonnet's).
// glintAt: where on the bonnet's edge the sun is caught (it lies under the sun, wherever this shot puts it).
export function bonnet(B, { glint = 1, dy = 0, s = 1, ox = 0, sky = true, back = 0.4, car = 0.85, glintAt = GLINT, backSeed = 8, wide = false } = {}) { B.place(ox, dy, { sx: s }, () => bonnet0(B, glint, sky, back, car, glintAt, backSeed, wide)); B.depth(1); }
function bonnet0(B, glint, sky, back, car, glintAt, backSeed, wide) {
  if (sky) {
    B.depth(0); T.sky(B, { warm: 0.9, bars: false, horizon: 330 });
    B.sun(SUN[0], SUN[1], 30, { halo: 2.4, strength: 0.5 });
    B.fill(smooth([[-40, 118], [300, 110], [720, 116], [740, 126], [320, 126], [-40, 132]], 3), 'cream', { alpha: 0.55, seed: 31, cast: false });
  }
  B.depth(back); T.backdrop(B, { base: 262, haze: 0.62, seed: backSeed, ...(wide ? { x0: -900, x1: 2900 } : {}) });
  B.fill([[-900, 262], [2900, 262], [2900, 700], [-900, 700]], mix('paper', 'dove', 0.5), { seed: 32, grain: 0 });   // the ground beyond the car: a neutral, lit
  B.line([[-900, 262], [2900, 262]], 'cream', 2, { alpha: 0.7, seed: 33 });
  B.depth(car);                                                                // the screen and the roof, beyond the bonnet
  const glass = smooth([[380, 300], [380, 300], [560, 92], [640, 70], [1500, 70], [1580, 96], [1740, 300], [1740, 300]], 2);
  B.fill(smooth([[330, 310], [540, 60], [640, 34], [1500, 34], [1600, 62], [1790, 310]], 2), T.CAR_SUN.flank, { seed: 2 });
  B.fill(glass, 'taupe', { seed: 3, grain: 0 });
  B.inside(glass, { seed: 3 }, () => { B.fill([[1180, 40], [1420, 40], [1250, 320], [1010, 320]], 'cream', { alpha: 0.16, edge: 0.4 }); B.fill([[1460, 40], [1500, 40], [1330, 320], [1290, 320]], 'cream', { alpha: 0.13, edge: 0.4 }); });
  B.depth(1);
  const bon = BON;
  B.fill(bon, mix('dove', 'stone', 0.55), { seed: 5, grain: 0.03 });
  B.inside(bon, { seed: 5 }, () => {
    B.fill(smooth([[-600, 300], [960, 250], [2520, 300], [2520, 470], [1500, 418], [960, 408], [420, 424], [-600, 500]], 3), mix('dove', 'peach', 0.3), { seed: 9, cast: false, grain: 0.03, gap: false });   // the sky lying in the lacquer
    B.shade(bon, 'taupe', [0, 430, 0, 810], { a0: 0, a1: 0.42, seed: 5, steps: 1 });   // the bonnet falls away from the sky toward us: the edge of this step passes behind the folder, clear of its near edge
  });
  B.line(smooth([[-600, 404], [200, 322], [960, 300], [1720, 320], [2520, 396]], 3, false), 'cream', 3, { alpha: 0.95, seed: 6 });
  B.line([[640, 306], [700, 318], [1040, 314]], 'umber', 1.6, { alpha: 0.5, seed: 7 }); B.line([[1110, 312], [1170, 322], [1500, 322]], 'umber', 1.6, { alpha: 0.5, seed: 8 });   // wipers
  B.line([[452, 1100], [540, 640], [640, 372]], 'umber', 1.4, { alpha: 0.2, seed: 12 }); B.line([[1560, 1100], [1440, 640], [1316, 374]], 'umber', 1.4, { alpha: 0.2, seed: 13 });   // the bonnet's two creases, running to the screen
  B.fill(ellipse(772, 352, 9, 3.5, 0, 12), 'taupe', { edge: 0.3, brush: 0 }); B.fill(ellipse(1190, 352, 9, 3.5, 0, 12), 'taupe', { edge: 0.3, brush: 0 });   // washer jets
  if (glint) B.glint(glintAt[0], glintAt[1], 74 * glint, { rot: 0.12 });
}

// ------------------------------------------------------------------ the folder, and what is in it
// Page coordinates: the spine is x = 0, a page runs to x = W and from y = 0 (near) to y = -H (far).
export const W = 440, H = 300, RISE = 0.62, SPILL = 90;
export const BOARD = mix('cream', 'dove', 0.38), BOARD_IN = mix(BOARD, 'stone', 0.22), LEAF = 'cream', LEAF_BACK = mix('cream', 'dove', 0.2);
const h1 = (B, n) => B.ctx.math.hash1(n);
const MARKS = {
  dates(B, sd) {                                                               // a column of dates: a dry stroke, a rule, now and then a tick
    for (let i = 0; i < 9; i++) {
      const y = -H + 44 + i * 26;
      B.line([[46, y], [92, y]], 'umber', 2.2, { alpha: 0.55, seed: sd + i });
      B.line([[118, y], [236 + 70 * h1(B, sd + i), y]], 'umber', 1.3, { alpha: 0.32, seed: sd + 20 + i });
      if (h1(B, sd + 40 + i) < 0.72) B.line([[372, y - 3], [378, y + 4], [391, y - 9]], 'rose', 2, { alpha: 0.85, seed: sd + 60 + i });
    }
  },
  receipt(B, sd) {                                                             // a receipt pinned to the leaf: a narrow slip, a torn foot, dabs for its sums
    for (let i = 0; i < 3; i++) B.line([[46, -H + 44 + i * 26], [46 + 70 + 40 * h1(B, sd + i), -H + 44 + i * 26]], 'umber', 1.3, { alpha: 0.32, seed: sd + i });
    B.place(262, -150, { rot: 0.07 }, () => {
      const foot = []; for (let i = 0; i <= 10; i++) foot.push([84 - 16.8 * i, 118 + (i % 2 ? -7 : 0)]);
      const S = [[-84, -122], [84, -122], ...foot];
      B.shadow(S.map(([x, y]) => [x - 7, y + 4]), { alpha: 0.3, seed: sd + 3 });
      B.fill(S, mix('cream', 'peach', 0.42), { seed: sd + 4, edge: 0.6, grain: Math.PI / 2 });
      B.line([[-40, -98], [40, -98]], 'umber', 2.6, { alpha: 0.6, seed: sd + 5 });
      for (let i = 0; i < 5; i++) { const y = -66 + i * 23; B.line([[-62, y], [-62 + 46 + 30 * h1(B, sd + 9 + i), y]], 'umber', 1.3, { alpha: 0.36, seed: sd + 10 + i }); B.line([[38, y], [62, y]], 'umber', 2.2, { alpha: 0.5, seed: sd + 16 + i }); }
      B.line([[-62, 58], [62, 58]], 'umber', 1.1, { alpha: 0.4, seed: sd + 22 });
      B.fill([[22, 70], [63, 69], [63, 84], [22, 85]], 'umber', { alpha: 0.75, seed: sd + 23, edge: 1.2, brush: 0 });
      B.line([[-26, -132], [-26, -104], [-14, -104], [-14, -138], [-34, -138], [-34, -112]], 'taupe', 2, { alpha: 0.9, seed: sd + 24 });   // the clip
    });
  },
  stamp(B, sd) {                                                               // the garage's stamp, a signature under it
    for (let i = 0; i < 4; i++) { const y = -H + 44 + i * 26; B.line([[46, y], [92, y]], 'umber', 2.2, { alpha: 0.55, seed: sd + i }); B.line([[118, y], [220 + 60 * h1(B, sd + i), y]], 'umber', 1.3, { alpha: 0.32, seed: sd + 20 + i }); }
    B.place(304, -122, { rot: -0.2 }, () => {
      B.line(ellipse(0, 0, 62, 62, 0, 40), 'rose', 4.2, { alpha: 0.8, closed: true, seed: sd + 5 });
      B.line(ellipse(0, 0, 47, 47, 0, 32), 'rose', 1.6, { alpha: 0.7, closed: true, seed: sd + 6 });
      B.fill([[-70, -10], [70, -10], [70, 11], [-70, 11]], LEAF, { edge: 0, brush: 0 });
      B.line([[-66, -10], [66, -10]], 'rose', 2, { alpha: 0.8, seed: sd + 7 }); B.line([[-66, 11], [66, 11]], 'rose', 2, { alpha: 0.8, seed: sd + 8 });
      B.line([[-40, 1], [40, 1]], 'rose', 5, { alpha: 0.7, seed: sd + 9 });
    });
    B.line(smooth([[52, -52], [70, -84], [84, -44], [100, -78], [118, -46], [134, -70], [150, -52], [214, -58]], 2, false), 'umber', 1.8, { alpha: 0.7, seed: sd + 10 });   // signed
  },
  back(B, sd) { for (let i = 0; i < 9; i++) { const y = -H + 44 + i * 26; B.line([[W - 46, y], [W - 150 - 190 * h1(B, sd + i), y]], 'umber', 1.2, { alpha: 0.2, seed: sd + i }); } },   // the back of a leaf: what was written overleaf, faint (drawn mirrored, so it sits at the spine)
  rules(B, sd) { for (let i = 0; i < 9; i++) { const y = -H + 44 + i * 26; B.line([[46, y], [200 + 150 * h1(B, sd + i), y]], 'umber', 1.3, { alpha: 0.3, seed: sd + i }); } },
  label(B, sd) {                                                               // the cover's label
    B.fill(rect(40, -H + 36, 190, 70), 'cream', { seed: sd, edge: 0.6 });
    B.line([[60, -H + 60], [206, -H + 60]], 'umber', 1.6, { alpha: 0.5, seed: sd + 1 }); B.line([[60, -H + 82], [160, -H + 82]], 'umber', 1.3, { alpha: 0.32, seed: sd + 2 });
  },
  pocket(B, sd) {                                                              // inside the cover: a pocket, cut on the slant
    B.fill([[14, -6], [W - 14, -6], [W - 14, -150], [14, -64]], mix(BOARD, 'cream', 0.3), { seed: sd, edge: 0.6 });
    B.line([[14, -64], [W - 14, -150]], 'umber', 1.2, { alpha: 0.35, seed: sd + 1 });
  },
};
const PAGES = ['dates', 'receipt', 'stamp', 'dates', 'rules'];                 // what each leaf carries on its face; the last is the sheet that never turns

// A sheet turned by u about the spine (0 flat on the right, face up; 0.5 upright; 1 flat on the left, back up),
// drawn in the folder's plane. bend: its free half lags the half at the spine by this much of a turn (paper).
function sheet(B, u, { face, back, paper, paperBack = paper, sd, bend = 0, w = W, shadow = true, rise = RISE }) {
  if (u < 0.002 || u > 0.998) bend = 0;
  const half = (ua, x0, x1, ox, oy) => {
    const a = ua * Math.PI, c0 = Math.cos(a), c = Math.abs(c0) < 0.05 ? (c0 < 0 ? -0.05 : 0.05) : c0, s = Math.sin(a), up = c >= 0, P = [[x0, 0], [x1, 0], [x1, -H], [x0, -H]];   // a sheet is never quite edge-on: it has a thickness
    B.place(ox, oy, {}, () => affine(B, c, 0, -s * rise, 1, () => B.place(-x0, 0, {}, () => {
      B.fill(P, up ? paper : paperBack, { seed: sd + (up ? 0 : 1) + (x0 ? 2 : 0), edge: 0.7, grain: Math.PI / 2 });
      if (s > 0.03) B.shade(P, 'taupe', [x0, 0, x1 || 1, 0], up ? { a0: 0.3 * s, a1: 0.3 * s, seed: sd, steps: 1, fringe: 0 } : { a0: 0.12 * s, a1: 0.12 * s, seed: sd, steps: 1, fringe: 0 });
      const m = up ? face : back; if (m && Math.abs(c) > 0.12) B.inside(P, { seed: sd + (up ? 0 : 1) + (x0 ? 2 : 0), edge: 0.7 }, () => m(B, sd + 100));
    })));
    return [ox + (x1 - x0) * c, oy - (x1 - x0) * s * rise];
  };
  if (shadow && u > 0.004 && u < 0.996) {                                      // its shadow on what lies to the left: one tone, kept to the folder and a short spill on the bonnet
    const a = u * Math.PI, tip = w * Math.cos(a) - w * Math.sin(a) * 0.95;
    if (tip < 0) B.inside([[-W - SPILL, 14], [1, 14], [1, -H - 6], [-W - SPILL, -H - 6]], { edge: 0 }, () => B.shadow([[0, 3], [tip, 5 - 0.1 * tip], [tip, -H + 2 - 0.1 * tip], [0, -H]], { alpha: 0.34, seed: sd + 7, edge: 1.4 }));
  }
  if (!bend) { half(u, 0, w, 0, 0); return; }
  const uo = clamp(u - bend * Math.sin(u * Math.PI)), mid = half(u, 0, w / 2, 0, 0);   // the half at the spine leads; the free half follows late
  half(uo, w / 2, w, mid[0], mid[1]);
}

// The folder. cover 0..1 (0 shut, 1 open flat to the left); leaves: how far each of the four leaves has turned.
// A leaf that is only lifted by the air goes up at its free edge; one that is turning is led by the half at the spine.
const bendOf = u => { const k = clamp((u - 0.08) / 0.22), q = k * k * (3 - 2 * k); return 0.075 * q - 0.06 * (1 - q); };
export function folder(B, { cover = 0, leaves = [0, 0, 0, 0], seed = 61 } = {}) {
  B.fill([[-6, 6], [W + 8, 6], [W + 8, -H - 4], [-6, -H - 4]], mix(BOARD, 'stone', 0.25), { seed });                       // the back board
  const page = (n, sd) => { const P = [[4, 0], [W - 2, 0], [W - 2, -H + 4], [4, -H + 4]]; B.fill(P, LEAF, { seed: sd, edge: 0.6, grain: Math.PI / 2 }); B.inside(P, { seed: sd, edge: 0.6 }, () => MARKS[PAGES[n]](B, seed + 200 + 37 * n)); };
  const top = leaves.findIndex(u => u <= 0), next = top < 0 ? 4 : top;       // the first leaf that has not begun to turn lies on the stack
  if (cover > 0.3) {
    page(next, seed + 1);
    B.line([[W - 2, -3], [W + 3, -1], [W + 3, -H + 2]], 'umber', 1, { alpha: 0.3, seed: seed + 2 });                       // the block of pages: its edge
  }
  const turned = leaves.filter(u => u >= 1).length, n1 = leaves.length;
  const coverBack = turned ? b => MARKS.back(b, seed + 300 + 37 * (turned - 1)) : MARKS.pocket;
  // the left side, lowest first: the cover (carrying every leaf that has landed on it), then leaves past upright
  sheet(B, cover, { face: MARKS.label, back: coverBack, paper: BOARD, paperBack: turned ? LEAF_BACK : BOARD_IN, sd: seed + 3 });
  if (cover >= 0.998 && turned) { const P = [[-W + 3, 0], [-5, 0], [-5, -H + 4], [-W + 3, -H + 4]]; B.fill([[-W - 6, 5], [0, 5], [0, -H - 3], [-W - 6, -H - 3]], BOARD_IN, { seed: seed + 5 }); B.fill(P, LEAF_BACK, { seed: seed + 6, edge: 0.6, grain: Math.PI / 2 }); B.inside(P, { seed: seed + 6, edge: 0.6 }, () => B.place(0, 0, { sx: -1, sy: 1 }, () => MARKS.back(B, seed + 300 + 37 * (turned - 1)))); }
  for (let i = 0; i < n1; i++) if (leaves[i] >= 0.5 && leaves[i] < 1) sheet(B, leaves[i], { face: (b, s) => MARKS[PAGES[i]](b, seed + 200 + 37 * i), back: b => MARKS.back(b, seed + 300 + 37 * i), paper: LEAF, paperBack: LEAF_BACK, sd: seed + 10 + 4 * i, bend: bendOf(leaves[i]), w: W - 6, rise: 0.42 });
  for (let i = n1 - 1; i >= 0; i--) if (leaves[i] > 0 && leaves[i] < 0.5) sheet(B, leaves[i], { face: (b, s) => MARKS[PAGES[i]](b, seed + 200 + 37 * i), back: b => MARKS.back(b, seed + 300 + 37 * i), paper: LEAF, paperBack: LEAF_BACK, sd: seed + 10 + 4 * i, bend: bendOf(leaves[i]), w: W - 6, rise: 0.42 });
  B.line([[0, 2], [0, -H - 2]], 'umber', 1.6, { alpha: cover > 0.3 ? 0.4 : 0, seed: seed + 8 });                           // the gutter
}

// ------------------------------------------------------------------ the clock of the shot
const ease = u => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u));
// The cover: the breeze tries it, lets it down, then lifts it to upright, where it hangs a moment and falls open
// (fastest at contact, one small rock). It stays open.
export function coverAt(t) {
  const tryIt = 0.07 * Math.sin(Math.PI * clamp((t - 1.25) / 0.5)) ** 2;
  const x = (t - 1.9) / 1.0, s = t - 2.9;
  const open = x <= 0 ? 0 : x < 0.56 ? 0.52 * ease(x / 0.56) ** 0.9 : x < 1 ? 0.52 + 0.48 * ((x - 0.56) / 0.44) ** 2 : 1 - 0.035 * Math.exp(-s / 0.1) * Math.abs(Math.sin(Math.PI * s / 0.17));
  return Math.max(tryIt, open);
}
// A leaf lifted by the air and let down: up slowly, down on its own weight. 0..amp.
export const lift = (t, t0, dur, amp) => { const x = (t - t0) / dur; return x <= 0 || x >= 1 ? 0 : x < 0.58 ? amp * ease(x / 0.58) : amp * (1 - ((x - 0.58) / 0.42) ** 2); };
export const LEAF_T = [3.5, 5.5], LEAF_DUR = [0.9, 0.9], T_LIFT = 7.55;
// How far each of the four leaves has turned. Two turn; the last of them is tried once more by the air.
export const leavesAt = t => { const L = [0, 0, 0, 0]; LEAF_T.forEach((t0, i) => { const x = (t - t0) / LEAF_DUR[i]; L[i] = x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(x, 0.85)); }); L[1] -= lift(t, T_LIFT, 1.05, 0.13); return L; };
export const LAY = { rot: -0.07, sx: 1.25, sy: 1.0 }, AT = [950, 706], DY = -112;

export function draw(ctx, t, opts = {}) {
  const e = B.ease, d = anim.drop(t, -0.04, 0.5, 300, 0.03), u = e.glide(e.span(t, 1.7, 2.6)), p = e.glide(e.span(t, -1, 12));
  B.begin({ seed: 4, cam: { x: 1120 - 160 * u - 12 * p, y: 404 - 6 * p, zoom: 1.0 + 0.035 * p } });
  bonnet(B, { dy: DY });
  const cover = coverAt(t), leaves = leavesAt(t), off = 8 + 300 * (1 - d.land) - d.y * 0.6;                 // the shadow carries the height, and closes on the folder as it lands: 8 px at rest
  const shadowOf = (x0, x1, a) => B.place(AT[0] - off * 0.8, AT[1] + off * 0.45, LAY, () => B.shadow([[x0, 6], [x1, 6], [x1, -H - 4], [x0, -H - 4]], { alpha: a, seed: 3, edge: 1.5 }));
  shadowOf(-6, W + 8, 0.3 + 0.34 * d.land);
  if (cover > 0.97) shadowOf(-W - 6, 0, 0.64);                                                           // and under the cover once it lies open
  B.place(AT[0], AT[1] + d.y, { ...LAY, rot: LAY.rot + d.rot }, () => folder(B, { cover, leaves }));
  B.depth(0); B.flare(SUN[0], SUN[1] + DY, { strength: 0.7, to: [1100, 470] });
  B.end({ drain: opts.drain || 0 });
}
