// bB_card.js : the card laid on the folder (ruling 27; cut list S02.5, and S08.1 drained, where the film stays).
// Drawn with the picture-book kit (src/book/STYLE.md). The bonnet and the folder of bB_folder.js, as that shot left
// them: open at the stamp. Closer, and from a little lower, so that the screen's foot and the wipers answer the
// bonnet across the top of frame. One word, printed on the card itself (T01, a prop: the type kit does not set it).
//   local 0 = the cut at 305.0 (S08). S02 enters this clock at 1.375 (film 52.5). Film time is local + 51.125 in
//   S02 and local + 305 in S08: the same frames.
//   1.80   the card comes in over the near edge of frame, from your side, a finger's height above the paper
//   2.375  it is laid on the turned leaves (the sound: 53.5 and 307.375), and turns a degree as it settles
//   3.35   the air lifts the edge of the stamped page and lets it down
//   5.145  the seller's shadow, hat first, comes across the bonnet from the right ("The seller", 56.27; in S08 it
//          comes as you are asking). The body arrives, then the arm swings out from it, then the hand is on the card.
//   6.875 to 8.875  the hand pushes the card back toward us, a hand's width, until it overhangs the folder's near
//          edge (58.0 to 60.0, "kindly"; 311.875 to 313.875, "would rather you didn't"). The seller steps in with it
//          (his shadow stays parallel to every other), and it lies where your card was, and across the stamp.
//   8.875  from here the two uses part:
//          S02 (opts.leave): the camera rises off the card, over the screen and the roof, to the sun, and ends on
//          the sky and the disc of bB_keys.js, so that the cut at 64.5 is a match (13.375).
//          S08: the camera stays. The body straightens first and the hand leaves the card last (9.0 to 9.9); the
//          card eases back 3 px; the shadow shortens and withdraws, and its last edge is out by about 11.5.
//   opts.drain   0..1 every paint to the grey of its own lightness (S08: 1).
//   opts.leave   true: S02's camera.
import { createBook, smooth, rrect, limb } from '../book/book.js';
import * as T from '../book/things.js';
import { bonnet, folder, lift, BON, LAY, AT, W, H } from './bB_folder.js';
import { sky, SKY_GROUND, SUN } from './bB_keys.js';
export const id = 'bB_card';
export const duration = 13.375;
let B;
export function init(ctx) { B = createBook(ctx); }

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
export const T_IN = 1.8, T_LAID = 2.375, T_SHADOW = 5.145, T_HAND = 6.75, T_SLIDE0 = 6.875, T_SLIDE1 = 8.875, T_PART = 8.875, T_GONE = 11.75, T_LEAVE_END = 13.375;
// The set is the folder shot's, drawn 1.26 times larger about the turned leaves, with the bonnet's far edge brought
// 90 px nearer the folder than that shot has it (DYC): we have stooped to the card.
const S = 1.26, OX = 960 - 830 * S, OY = -160 * S, DYC = -22;
const set = p => [OX + S * p[0], OY + S * p[1]];
// S02's camera leaves by LEAVE: up, and a little to the right, until the roof is a low band under the sun.
const LEAVE = [330, -872], CAR = 0.95, BACK = 0.8;
const CARD0 = [-212, -168], CARD1 = [-226, -14], CARD_ROT = 0.13;             // on the turned leaves, in the folder's own coordinates: where it is laid, where it is left (overhanging the near edge)
// The seller's shadow: a figure standing at the wing, off the right of frame, with the low sun behind, thrown long
// across the bonnet to the left: hat first. HH: the figure's height in pixels; the foot (ax, y0) is where the
// shadow starts. Its right arm is drawn here, not by T.figure: two bones of fixed length on the page, an elbow, and
// a mitten for a hand, so that it reaches by turning at the shoulder and the elbow and never by stretching.
const SH = { kx: -1.1, ky: 0.06, cross: [0.05, 0.62], HH: 1150 }, FOOT = [1992, 149];
const SHOULDER = [0.1156, -0.782], UPPER = 150, FORE = 136;
const BON_D = BON.map(p => set([p[0], p[1] + DYC]));                           // the bonnet, in design pixels
const ease = u => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u));

// The arm on the page: shoulder s, the two bones at angles a1 and a2 (0 points to the right, toward the feet;
// positive turns toward us). Returns its three shapes and where the hand is.
function arm(s, a1, a2) {
  const el = [s[0] + UPPER * Math.cos(a1), s[1] + UPPER * Math.sin(a1)], wr = [el[0] + FORE * Math.cos(a2), el[1] + FORE * Math.sin(a2)];
  const c = Math.cos(a2), n = Math.sin(a2), at = (u, v) => [wr[0] + u * c - v * n, wr[1] + u * n + v * c];
  // the mitten: flat, the thumb on the side away from the head, a notch between
  const hand = smooth([[-6, -15], [16, -18], [40, -16], [54, -8], [57, 3], [50, 13], [30, 15], [25, 17], [34, 27], [30, 35], [18, 33], [2, 16]].map(([u, v]) => at(u, v)), 2);
  return { shapes: [limb(s[0], s[1], el[0], el[1], 27, 20), limb(el[0], el[1], wr[0], wr[1], 20, 15), hand], palm: at(34, 0) };
}
// The two angles that put the palm on p, bones never stretched; if p is out of reach the arm points at it, straight.
function reachFor(s, p) {
  const PALM = 34, L2 = FORE + PALM, dx = p[0] - s[0], dy = p[1] - s[1], d = clamp(Math.hypot(dx, dy), 60, UPPER + L2 - 2), base = Math.atan2(dy, dx);
  const i1 = Math.acos(clamp((UPPER * UPPER + d * d - L2 * L2) / (2 * UPPER * d), -1, 1)), i2 = Math.acos(clamp((UPPER * UPPER + L2 * L2 - d * d) / (2 * UPPER * L2), -1, 1));
  return [base - i1, base - i1 + (Math.PI - i2)];                              // the elbow on the side of the feet
}

export function draw(ctx, t, opts = {}) {
  const e = B.ease, leave = opts.leave ? e.glide(e.span(t, T_PART, T_LEAVE_END - T_PART), 0.9) : 0;
  const slide = e.glide(e.span(t, T_SLIDE0, T_SLIDE1 - T_SLIDE0), 0.9);
  B.begin({ seed: 14, ground: SKY_GROUND, cam: { x: 960 + LEAVE[0] * leave, y: 402 + e.breath(t, 5, 2.5) * (1 - leave) + LEAVE[1] * leave, zoom: 1.0 + 0.03 * e.glide(e.span(t, 0, 9)) - 0.01 * leave } });
  sky(B);                                                                      // the keys' sky and sun: behind the car until the camera leaves
  // the seller's shadow, over the whole clock
  const come = e.settle(e.span(t, T_SHADOW, 1.25)), back = ease((t - 9.0) / 0.75), go = e.glide(e.span(t, 9.3, T_GONE - 9.3), 0.85);
  const lean = 0.03 * come + 0.03 * slide * (1 - back), y0 = FOOT[1] + 132 * slide * (1 - back) - 30 * go, ax = FOOT[0] + 1150 * (1 - come) + 830 * go, kx = SH.kx * (1 - 0.3 * go);
  const glintAt = [1492, 316];
  let cardFar = [0, 0];
  B.place(OX, OY, { sx: S }, () => {
    bonnet(B, { dy: DYC, sky: false, back: BACK, car: CAR, glintAt, glint: (1 - 0.85 * come * (1 - go)) * (1 - leave), backSeed: 17, wide: true });   // the sparkle goes out while the seller stands in the sun
    B.place(AT[0] - 6.4, AT[1] + 3.6, LAY, () => B.shadow([[-W - 6, 6], [W + 8, 6], [W + 8, -H - 4], [-W - 6, -H - 4]], { alpha: 0.64, seed: 3, edge: 1.5 }));
    B.place(AT[0], AT[1], LAY, () => {
      folder(B, { cover: 1, leaves: [1, 1, lift(t, 3.35, 1.25, 0.03), 0] });
      if (t < T_IN) return;
      // the card: brought in low over the paper from the near edge, set down at T_LAID, a degree of turn as it settles
      const inn = ease(Math.pow(clamp((t - T_IN) / (T_LAID - T_IN)), 0.8)), down = clamp((t - T_IN) / (T_LAID - T_IN)), up = 26 * (1 - down * down), s = t - T_LAID;
      const rock = s > 0 ? 0.02 * Math.exp(-s / 0.12) * Math.sin(2 * Math.PI * s / 0.3) : 0, rest = 3 * e.settle(e.span(t, 9.55, 0.5));
      const cx = CARD0[0] + 34 * (1 - inn) + (CARD1[0] - CARD0[0]) * slide, cy = CARD0[1] + 330 * (1 - inn) + (CARD1[1] - CARD0[1]) * slide - rest;
      const rot = CARD_ROT - 0.1 * (1 - inn) + rock + 0.03 * Math.sin(Math.PI * slide) - 0.035 * slide + 0.006 * rest / 3;       // it turns a little as it is pushed, and is left not quite square
      B.place(cx - 4 - up * 0.9, cy + 3 + up * 0.45, { rot }, () => B.shadow(rrect(-95, -56, 190, 112, 4), { alpha: 0.6 - 0.012 * up, seed: 4 }));
      B.place(cx, cy - up * 0.35, { rot }, () => { T.card(B); cardFar = B.at([40, -40]); });
    });
  });
  if (t > T_SHADOW && go < 1) {
    // where the shoulder lies on the page (the cast is linear), and the arm from it. The body leads: it is in
    // place before the arm moves; the elbow folds, then the upper arm swings out; the hand arrives last, and leaves last.
    const HH = SH.HH, c = Math.cos(lean), n = Math.sin(lean), fx = SHOULDER[0] * c - SHOULDER[1] * n, fy = SHOULDER[0] * n + SHOULDER[1] * c;
    const sh = [ax + HH * (SH.cross[0] * fx - kx * fy), y0 + HH * (SH.cross[1] * fx - SH.ky * fy)];
    const w1 = ease((t - 6.08) / 0.67) * (1 - ease((t - 9.3) / 0.6)), w2 = ease((t - 5.9) / 0.6) * (1 - ease((t - 9.5) / 0.6));   // w2, the forearm, folds first: the hand is carried in close to the coat and comes down onto the card's far edge from beyond it
    const REST = [0.22, 0.08], ik = reachFor(sh, cardFar), A = arm(sh, lerp(REST[0], ik[0], w1), lerp(REST[1], ik[1], w2));
    const inv = q => { const X = q[0] - ax, Y = q[1] - y0, det = SH.cross[0] * SH.ky - kx * SH.cross[1], wv = (X * SH.ky - kx * Y) / det, h = (SH.cross[0] * Y - SH.cross[1] * X) / det; return [ax + wv, y0 - h]; };
    B.inside(BON_D, { seed: 5, edge: 0 }, () => B.cast({ y0, ax, kx, ky: SH.ky, cross: SH.cross, alpha: 0.6, edge: 1.7, seed: 9 }, () => {
      B.place(ax, y0, { sx: HH }, () => T.figure(B, { ...T.SELLER, armR: [-0.1, -0.1], lean }));       // its own right arm is folded into the coat; the arm that reaches is ours
      A.shapes.forEach((P, i) => B.fill(P.map(inv), 'umber', { seed: 40 + i, edge: 0.7, brush: 0 }));
    }));                                                                       // it lies on the bonnet and what is on it, and nowhere else
  }
  if (leave > 0) {
    const late = e.glide(e.span(leave, 0.72, 0.28));                           // the sun caught on the roof's edge, under the disc
    B.depth(CAR); B.place(OX, OY, { sx: S }, () => B.glint(1118, 36 + DYC, 70 * late, { rot: 0.12 }));
    B.depth(0); B.flare(SUN[0], SUN[1], { strength: 0.8 * late, to: [700, 590] });
  }
  B.end({ drain: opts.drain || 0 });
}
