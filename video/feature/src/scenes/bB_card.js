// bB_card.js : the card laid on the folder (ruling 27; cut list S02.5, and S08.1 drained, where the film stays).
// Drawn with the picture-book kit (src/book/STYLE.md). The bonnet and the folder of bB_folder.js, as that shot left
// them: open at the stamp. Closer, and from a little lower, so that the screen's foot and the wipers answer the
// bonnet across the top of frame. One word, printed on the card itself (T01, a prop: the type kit does not set it).
//   local 0 = the cut at 335.0 (S08.1; 12.0 s). S02.5 enters this clock at 2.0417 (film 76.5) and stays to 17.0417 (91.5). Film time is
//   local + 74.4583 in S02 and local + 335 in S08: the same frames.
//   0.5    (S08 only) the air lifts the edge of the stamped page and lets it down: "the small thing. Remember?"
//   2.458  the card comes in over the near edge of frame, from your side, a finger's height above the paper. No
//          hand and no shadow of one brings it: the sun is ahead of us, so your shadow falls behind you, off the
//          near edge of frame. (The seller stands beyond the car, and his falls toward us.)
//   3.0417 it is laid on the turned leaves (the sound: 77.5 and 338.042): on that frame it is pressed down (its
//          shadow closes altogether, and comes back to its own 2 px), and it turns a degree as it settles
//   4.0    the air lifts the edge of the stamped page again
//   opts.seller { come, hand, push: [from, to], part }: the seller's cue, in local seconds, so that each use is timed
//          to its own line. S08 (the defaults): 5.9, 7.4, 7.5417 to 9.5417, 9.64 (comes at 340.9 under 'to your own
//          mechanic', hand on the card 342.4, pushes on 'The seller would rather you didn't', 342.54). S02: 5.2,
//          6.5417, 6.7417 to 8.1417, 8.25 (comes at 79.66, hand 81.0, pushes 81.2 to 82.6 on 'would rather you
//          didn't', and is drawn back under 'But they say it kindly').
//   come   the seller's shadow comes down the car from the top of frame, hat first, as the two shadows on the
//          pavement lay (bA_shadows): he stands beyond the far wing with the low sun behind him. His body lies on
//          the screen and his head on the bonnet's band of sky; only his arm crosses the paper. The body arrives
//          and settles; the forearm unfolds, the upper arm swings out; the hand (a cuff, four fingers in one
//          wedge) is on the card's far edge at `hand`, last of all.
//   push   the hand pushes the card back toward us until its near edge is just over the folder's near edge, well
//          inside the frame: a push, an all-but-pause, a second push. The seller leans in a little with it.
//   part   the body straightens first and the hand leaves the card last; the card eases back 3 px; the shadow
//          draws back up the car, and its last edge is out two seconds after it parts.
//   9.5417 S02 only (opts.leave; film 84.0): the camera rises off the card, over the screen and the roof, toward the
//          sun, and comes to rest at 13.14 (87.6) with the roof a low band under the disc. The sky and the disc
//          are at depth 0 and do not move.
//   11.84  (86.3; T_KEYS - 0.7) the keys are let down toward that frame on their string (their shadow comes up the
//          screen first; their tips enter at about 87.0): bB_keys.js drawTake, on the
//          keys' clock (0 = T_KEYS = film 87.0). They hang by 88.1; their shadow lies on the roof and down the
//          screen; your hand's shadow comes up the screen and takes hold; they knock once at 90.0 (key sound 1).
//          There is no cut at 87.0: the timeline's S02-keys is this scene, continued. duration 17.05 covers it.
//   opts.drain   0..1 every paint to the grey of its own lightness (the rewind).
//   opts.night   0..1 the drained page under Shot K's street lamp (ruling 37; S08: 1), opts.lamp its aim.
//   opts.leave   true: S02's camera.
import { createBook, smooth, rrect, limb } from '../book/book.js';
import * as T from '../book/things.js';
import { bonnet, folder, lift, BON, LAY, AT, W, H } from './bB_folder.js';
import { sky, SKY_GROUND, SUN, drawTake } from './bB_keys.js';
export const id = 'bB_card';
export const duration = 17.05;
let B;
export function init(ctx) { B = createBook(ctx); }

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
export const T_LAID = 73 / 24, T_IN = T_LAID - 14 / 24, T_RISE = T_LAID + 6.5, T_LEAVE = 3.6, T_KEYS = 301 / 24;
// The seller's cue (opts.seller): each use is timed to its own line. come: the shadow starts down the bonnet; hand:
// the hand is on the card; push: the push, from and to; part: the hand begins to leave.
export const SELLER = { come: 5.9, hand: 7.4, push: [T_LAID + 4.5, T_LAID + 6.5], part: T_LAID + 6.6 };
// The set is the folder shot's, drawn 1.26 times larger about the turned leaves, with the bonnet's far edge brought
// 90 px nearer the folder than that shot has it (DYC): we have stooped to the card.
const S = 1.26, OX = 960 - 830 * S, OY = -160 * S, DYC = -22;
const set = p => [OX + S * p[0], OY + S * p[1]];
// S02's camera leaves by LEAVE: up, and a little to the right, until the roof is a low band under the sun.
const LEAVE = [330, -770], CAR = 0.95, BACK = 0.8;
const CARD0 = [-150, -168], CARD1 = [-164, -56], CARD_ROT = 0.13;             // on the turned leaves, in the folder's own coordinates: where it is laid, where it is left (overhanging the near edge)
// The seller's shadow. The sun is ahead of us, behind the car; he stands at the far wing, beyond the top of frame,
// and his shadow comes down the bonnet toward us, leaning a little to the left, as every shadow in this frame
// does (DIR). HH: the figure's height in pixels; FOOT: where the shadow starts (off the top of frame). Width goes
// across the frame, mirrored, so that the arm that reaches is on the card's side. That arm is drawn here, not by
// T.figure: two bones of fixed length on the page, an elbow, and a mitten for a hand, so that it reaches by turning
// at the shoulder and the elbow and never by stretching.
const DIR = [-0.47, 0.88], SH = { kx: DIR[0], ky: DIR[1], cross: [-1, -0.06], HH: 900 }, FOOT = [1654, -511], COME = 640, STEP = 34, GO = 400;
const SHOULDER = [0.1156, -0.782], UPPER = 205, FORE = 190, PALM = 108, REST = [-1.24, -1.1];
const CAR_OUT = [...smooth([[330, 310], [540, 60], [640, 34], [1500, 34], [1600, 62], [1790, 310]], 2), [2600, 420], [2600, 1400], [-700, 1400], [-700, 420]];   // the car as we see it: roof, screen, bonnet, in the set's own pixels
const BON_D = CAR_OUT.map(p => set([p[0], p[1] + DYC]));                       // in design pixels: what the seller's shadow can lie on
const ease = u => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u)), smoother = u => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };
// The push: two efforts of one hand, the second smaller, with the card all but stopping between them.
export const pushAt = u => 0.64 * smoother(u / 0.56) + 0.36 * smoother((u - 0.44) / 0.56);

// The arm on the page: shoulder s, the two bones at angles a1 and a2 (0 points to the right; positive turns
// clockwise on the page). Returns its three shapes and where the hand is.
function arm(s, a1, a2) {
  const el = [s[0] + UPPER * Math.cos(a1), s[1] + UPPER * Math.sin(a1)], wr = [el[0] + FORE * Math.cos(a2), el[1] + FORE * Math.sin(a2)];
  const c = Math.cos(a2), n = Math.sin(a2), at = (u, v) => [wr[0] + u * c - v * n, wr[1] + u * n + v * c];
  // the jacket's cuff, wider than the wrist; the hand flat: four fingers in one wedge, the forefinger leading, and
  // the thumb on the side toward the body
  const cuff = [[-22, -25], [4, -24], [4, 24], [-22, 26]].map(([u, v]) => at(u, v));
  const hand = smooth([[2, -14], [34, -17], [66, -14], [90, -8], [98, 0], [88, 8], [62, 12], [36, 14], [30, 15], [44, 28], [42, 36], [30, 35], [8, 15]].map(([u, v]) => at(1.25 * u, 1.25 * v)), 2);
  return { shapes: [limb(s[0], s[1], el[0], el[1], 42, 30), limb(el[0], el[1], wr[0], wr[1], 30, 19), cuff, hand], palm: at(PALM, 0) };
}
// The two angles that put the palm on p, bones never stretched; if p is out of reach the arm points at it, straight.
// The elbow is kept on the far side, so that the forearm comes down onto the card and points the way it will push.
function reachFor(s, p) {
  const L2 = FORE + PALM, dx = p[0] - s[0], dy = p[1] - s[1], d = clamp(Math.hypot(dx, dy), 60, UPPER + L2 - 2), base = Math.atan2(dy, dx) - (dy > 0 || dx < 0 ? 2 * Math.PI : 0);
  const i1 = Math.acos(clamp((UPPER * UPPER + d * d - L2 * L2) / (2 * UPPER * d), -1, 1)), i2 = Math.acos(clamp((UPPER * UPPER + L2 * L2 - d * d) / (2 * UPPER * L2), -1, 1));
  return [base + i1, base + i1 - (Math.PI - i2)];
}

export function draw(ctx, t, opts = {}) {
  const e = B.ease, leave = opts.leave ? e.glide(e.span(t, T_RISE, T_LEAVE), 0.9) : 0, night = opts.night || 0;
  const Q = { ...SELLER, ...(opts.seller || {}) }, T_SHADOW = Q.come, T_HAND = Q.hand, T_SLIDE0 = Q.push[0], T_SLIDE1 = Q.push[1], T_PART = Q.part, T_GONE = T_PART + 2.0;
  const slide = pushAt((t - T_SLIDE0) / (T_SLIDE1 - T_SLIDE0));
  const cam = { x: 960 + LEAVE[0] * leave, y: 402 + e.breath(t, 5, 2.5) * (1 - leave) + LEAVE[1] * leave, zoom: 1.0 + 0.03 * e.glide(e.span(t, 0, 10)) - 0.01 * leave };
  B.begin({ seed: 14, ground: SKY_GROUND, cam });
  sky(B);                                                                      // the keys' sky and sun: behind the car until the camera leaves
  // the seller's shadow, over the whole clock: it comes down its own axis, leans in with the push, and goes back up
  const come = e.settle(e.span(t, T_SHADOW, Math.max(0.7, T_HAND - T_SHADOW - 0.35))), back = ease((t - T_PART - 0.1) / 0.75), gu = e.span(t, T_PART + 0.6, T_GONE - T_PART - 0.6), go = gu < 0.3 ? gu * gu / 0.51 : (gu - 0.15) / 0.85;   // drawn back at one rate once it has started: the last of the hat is off the bonnet two seconds after the hand parts
  const along = -COME * (1 - come) + STEP * slide * (1 - back) - GO * go, lean = 0.025 * come * (1 - go) + 0.03 * slide * (1 - back);
  const ax = FOOT[0] + SH.kx * along, y0 = FOOT[1] + SH.ky * along;
  const glintAt = [1492, 316];
  let cardFar = [0, 0];
  B.place(OX, OY, { sx: S }, () => {
    bonnet(B, { dy: DYC, sky: false, back: BACK, car: CAR, glintAt, glint: (1 - 0.85 * come * (1 - go)) * (1 - leave) * (1 - night), lit: 1 - night, backSeed: 17, wide: true });   // the sparkle goes out while the seller stands in the sun
    B.place(AT[0] + 4.2 * DIR[0], AT[1] + 4.2 * DIR[1], LAY, () => B.shadow([[-W - 6, 6], [W + 8, 6], [W + 8, -H - 4], [-W - 6, -H - 4]], { alpha: 0.64, seed: 3, edge: 1.5 }));
    B.place(AT[0], AT[1], LAY, () => {
      folder(B, { cover: 1, leaves: [1, 1, lift(t, 0.5, 1.25, 0.03) + lift(t, 4.0, 1.25, 0.03), 0] });
      if (t < T_IN) return;
      // the card: brought in low over the paper from the near edge, set down at T_LAID, a degree of turn as it settles
      const inn = ease(Math.pow(clamp((t - T_IN) / (T_LAID - T_IN)), 0.8)), down = clamp((t - T_IN) / (T_LAID - T_IN)), up = 26 * (1 - down * down), s = t - T_LAID;
      const rock = s > 0 ? 0.02 * Math.exp(-s / 0.12) * Math.sin(2 * Math.PI * s / 0.3) : 0, rest = 3 * e.settle(e.span(t, T_PART + 0.85, 0.5));
      const cx = CARD0[0] + 34 * (1 - inn) + (CARD1[0] - CARD0[0]) * slide, cy = CARD0[1] + 330 * (1 - inn) + (CARD1[1] - CARD0[1]) * slide - rest;
      const rot = CARD_ROT - 0.1 * (1 - inn) + rock + 0.03 * Math.sin(Math.PI * slide) - 0.035 * slide + 0.006 * rest / 3;       // it turns a little as it is pushed, and is left not quite square
      const so = (1 + up * 0.2) * (s > 0 ? 1 - Math.exp(-s / 0.07) : 1);                                                 // its shadow stands off along the frame's one direction of shadow, closes as it is set down, is pressed out altogether on the frame it lands, and comes back to its own 2 px
      B.place(cx + 2.4 * DIR[0] * so, cy + 2.4 * DIR[1] * so + up * 0.45, { rot }, () => B.shadow(rrect(-95, -56, 190, 112, 4), { alpha: 0.6 - 0.012 * up, seed: 4 }));
      B.place(cx, cy - up * 0.35, { rot }, () => { T.card(B); cardFar = B.at([16, -50]); });
    });
  });
  if (t > T_SHADOW && gu < 1) {
    // where the shoulder lies on the page (the cast is linear), and the arm from it. The body leads: it is in
    // place before the arm moves; the forearm unfolds, then the upper arm swings out; the hand arrives last, and leaves last.
    const HH = SH.HH, c = Math.cos(lean), n = Math.sin(lean), fx = SHOULDER[0] * c - SHOULDER[1] * n, fy = SHOULDER[0] * n + SHOULDER[1] * c;
    const sh = [ax + HH * (SH.cross[0] * fx - SH.kx * fy), y0 + HH * (SH.cross[1] * fx - SH.ky * fy)];
    const w1 = ease((t - T_HAND + 0.82) / 0.72) * (1 - ease((t - T_PART - 0.4) / 0.6)), w2 = ease((t - T_HAND + 0.6) / 0.6) * (1 - ease((t - T_PART - 0.55) / 0.6));   // on the way out the upper arm is taken back first and the forearm after it: the hand leaves the card last
    const ik = reachFor(sh, cardFar), A = arm(sh, lerp(REST[0], ik[0], w1), lerp(REST[1], ik[1], w2));
    const inv = q => { const X = q[0] - ax, Y = q[1] - y0, det = SH.cross[0] * SH.ky - SH.kx * SH.cross[1], wv = (X * SH.ky - SH.kx * Y) / det, h = (SH.cross[0] * Y - SH.cross[1] * X) / det; return [ax + wv, y0 - h]; };
    B.inside(BON_D, { seed: 5, edge: 0 }, () => B.cast({ y0, ax, kx: SH.kx, ky: SH.ky, cross: SH.cross, alpha: 0.6, edge: 1.7, seed: 9 }, () => {
      B.place(ax, y0, { sx: HH }, () => T.figure(B, { ...T.SELLER, armR: [-0.1, -0.1], lean }));       // its own right arm is folded into the coat; the arm that reaches is ours
      A.shapes.forEach((P, i) => B.fill(P.map(inv), 'umber', { seed: 40 + i, edge: 0.7, brush: 0 }));
    }));                                                                       // it lies on the bonnet and what is on it, and nowhere else
  }
  if (leave > 0) {
    const late = e.glide(e.span(leave, 0.5, 0.4));                             // the sun caught on the roof's edge, under the disc
    B.depth(CAR); B.place(OX, OY, { sx: S }, () => B.glint(1118, 36 + DYC, 70 * late * (1 - e.span(t, T_KEYS - 0.2, 0.9)), { rot: 0.12 }));   // until the keys come between it and the sun
    B.depth(0); B.flare(SUN[0], SUN[1], { strength: 0.8 * late, to: [700, 590] });
    // the keys (bB_keys.js) are let down into this same frame, before the sun and over the roof: no cut. They are
    // drawn where the sun is, on the plane that does not move, and their shadow lies on the car: on the roof,
    // down the screen, toward us. `scr` puts a point of the car into that plane.
    if (t > T_KEYS - 0.7) {
      const z = 1 + (cam.zoom - 1) * CAR, scr = ([x, y]) => [960 + z * (OX + S * x - 960 - (cam.x - 960) * CAR), 402 + z * (OY + S * (y + DYC) - 402 - (cam.y - 402) * CAR)];
      const car = CAR_OUT.map(scr);
      drawTake(B, t - T_KEYS, { clip: car, y0: scr([1000, 34])[1] + 5 });
    }
  }
  B.end({ drain: opts.drain || 0, night, lamp: opts.lamp || {} });
}
