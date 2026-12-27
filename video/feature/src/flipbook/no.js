// no.js : FLIPBOOK copy of src/proof/shadows/c.js (untouched) with the short shadow removed: there is no child. The buyer asks, the hat does not move, then shakes.
// c.js : PROOF "shadows" (c), "The no" (PLAN.md 4:25 to 5:25, B4). The picture book's daylight shadows frame (the
// pavement of bA_shadows, redrawn here read-only from its recipe: same paving, kerb, car, sun and cast). Three shadows:
// the short one, the tall one, the hat. The tall one asks by holding out a card. The hat does not move for five
// seconds. Leaves cross, a bough's shadow sways, the rostrum camera goes on pushing, the short one shifts its weight
// and looks up; the asking arm tires and is put out again. Then the hat shakes once. No word.
//   node tools/still.cjs --scene ../proof/shadows/c --t 0,0.7,1.4,2.3,3.2,4.1,5,5.9,6.75,7.0,7.25,7.9 --half --out out/proof/shadows/rN
// Local time, eight seconds:
//   0 to 1.1   the card comes up and out, elbow first; the hat settles from a shift of weight and is still by 1.2
//   1.6 to 6.6 THE HAT DOES NOT MOVE. What moves: three leaves (one skitters through the gap between the card and the
//              hat at about 3.4), the bough's shadow at the right, the camera; at 3.0 the short one looks up at the hat and
//              at 4.6 at the tall one; from 2.2 the card sinks a hand's breadth and at 4.2 is put out again, a little farther
//   6.6 to 7.5 the hat shakes: once to each side and home, the brim narrowing as it turns
//   7.5 to 8   the card comes down a little. The short one's head goes down.
//   opts.freeze: true holds everything but the three people from 1.6 to 6.6 (the control: this is what a freeze looks like).
import { createBook, mix, ellipse, rect, smooth, limb } from '../book/book.js';
import * as T from '../book/things.js';
import { person, reach, TALL, SMALL, HAT, lerp, sstep } from '../proof/shadows/kit.js';
export const id = '../flipbook/no';
export const duration = 8;
let B;
export function init(ctx) { B = createBook(ctx); }
const FOOT = 900, XS = 566, SS = 372, XT = 772, ST = 560, XH = 1212, SH = 590;
const to = (p, X, S, lean = 0) => { const u = (p[0] - X) / S, v = (p[1] - FOOT) / S, c = Math.cos(-lean), s = Math.sin(-lean); return [u * c - v * s, u * s + v * c]; };

export function draw(ctx, t, opts = {}) {
  const e = B.ease, s = sstep, TAU = 2 * Math.PI, tw = opts.freeze ? Math.min(Math.max(t, 1.6), 6.6) === t ? 1.6 : t : t;   // tw: the world's clock (leaves, bough, camera)
  const push = e.glide(e.span(tw, -0.6, 9.4), 1);
  B.begin({ seed: 2, cam: { x: 960 - 60 * push, y: 402 + 10 * push, zoom: 1.02 + 0.045 * push }, ground: mix('paper', 'dove', 0.42) });
  B.depth(1);
  B.fill(rect(-40, -40, 2000, 900), mix('paper', 'dove', 0.42), { seed: 1, edge: 0, grain: 0.02 });
  for (let i = -1; i < 9; i++) B.line([[i * 300 - 40, 262], [i * 372 + 150, 830]], 'taupe', 1.3, { alpha: 0.3, seed: i + 9 });
  [[402, 0.3], [560, 0.26], [742, 0.22]].forEach(([y, a], i) => B.line([[-20, y], [1940, y - 8]], 'taupe', 1.2, { alpha: a, seed: i }));
  B.fill([[-40, -40], [1960, -40], [1960, 212], [-40, 222]], mix('dove', 'stone', 0.5), { seed: 3, grain: 0 });
  B.fill([[-40, 222], [1960, 212], [1960, 254], [-40, 264]], mix('paper', 'dove', 0.12), { seed: 4, brush: 0.6 });
  B.fill([[-40, 215], [1960, 205], [1960, 213], [-40, 223]], 'taupe', { seed: 5, alpha: 0.55, edge: 0.5 });
  for (let i = 0; i < 6; i++) B.line([[i * 372 + 60, 218], [i * 372 + 66, 262]], 'taupe', 1.1, { alpha: 0.3, seed: i + 30 });
  B.shadow(smooth([[150, 196], [700, 190], [1340, 192], [1420, 200], [1340, 207], [160, 208]], 2), { alpha: 0.8, seed: 8 });
  B.place(790, 199, { sx: -322, sy: 322 }, () => T.carSide(B));
  // the light keeps moving: a bough's shadow at the right edge (the tree is behind us), each spray a little late
  const sway = k => 13 * Math.sin(TAU * (tw / 5.2 - 0.07 * k)) + 5 * Math.sin(TAU * (tw / 1.9 - 0.11 * k));
  B.shadow(limb(1990, 760 + 0.3 * sway(0), 1690 + sway(1), 610, 13, 5), { alpha: 0.4, seed: 60 });
  B.shadow(limb(1830 + 0.6 * sway(1), 680, 1745 + sway(2), 500, 7, 3), { alpha: 0.4, seed: 61 });
  [[1700, 600, 0.5, 1], [1672, 560, -0.3, 2], [1742, 520, 0.9, 2], [1716, 470, 0.2, 3], [1786, 548, -0.6, 2], [1660, 640, 1.2, 1], [1808, 470, 0.4, 3], [1760, 610, -0.9, 1], [1850, 590, 0.3, 1], [1880, 520, 1.0, 2]]
    .forEach(([x, y, r, k], i) => B.shadow(ellipse(x + sway(k), y + 0.25 * sway(k + 1), 34, 14, r + 0.004 * sway(k), 14), { alpha: 0.4, seed: 62 + i }));
  // three leaves that stay, as in the shot of record, and three that the air moves
  [[330, 590, 0.4], [200, 400, 0.2]].forEach(([x, y, r], i) => { B.shadow(ellipse(x - 24, y - 20, 26, 5, 0.7, 14), { alpha: 0.5, seed: 40 + i }); B.fill(ellipse(x, y, 15, 7, r, 14), i % 2 ? 'rose' : 'clay', { seed: 30 + i, brush: 0 }); });
  [[2080, 596, 232, 0.0, 'clay', 26], [1700, 760, 96, 1.3, 'rose', 12], [2300, 318, 170, 2.2, 'clay', 9]].forEach(([x0, y0, v, ph, paint, hop], i) => {
    const g = tw + 0.35 * Math.sin(TAU * (tw / 2.6 + ph)), x = x0 - v * g, lift = hop * Math.abs(Math.sin(TAU * (g * 0.9 + ph))), y = y0 - 0.04 * v * g, r = 2.3 * g + ph;
    B.shadow(ellipse(x - 20 - 0.7 * lift, y - 17 - lift, 24, 5, 0.7, 14), { alpha: 0.5, seed: 44 + i });
    B.fill(ellipse(x, y - lift, 15, 4 + 5 * Math.abs(Math.cos(r)), 0.5 * Math.sin(r), 14), paint, { seed: 34 + i, brush: 0 });
  });
  // the tall one: the card goes up and out, tires, is put out again, and comes down a little after the no
  const out = e.glide(s(t, 0.1, 1.05), 1), outL = e.glide(s(t, 0.22, 1.1), 1), tire = s(t, 2.2, 4.0) * (1 - s(t, 4.2, 4.7)), again = s(t, 4.2, 4.75), after = s(t, 7.45, 8.0);
  const C = [938 + 26 * again, 566 + 20 * tire - 8 * again + 46 * after], lt = 0.03 * out + 0.022 * again - 0.03 * after;
  const rt = reach(TALL, 1, to(C, XT, ST, lt), { out: false });
  const tall = { lean: lt, head: 0.05 * out - 0.04 * after, card: 'R', armR: [0.08 + (rt[0] - 0.08) * out, 0.04 + (rt[1] - 0.04) * outL], armL: [-0.1, -0.04], legR: [0.07, 0.03], legL: [-0.05, -0.03] };
  // the short one: holds the tall one's coat hand; looks up at the hat, then at the tall one; shifts its weight once; the head goes down
  const lookHat = s(t, 2.9, 3.3) * (1 - s(t, 4.5, 4.9)), lookTall = s(t, 4.6, 5.0) * (1 - s(t, 7.3, 7.7)), shift = s(t, 5.2, 5.9), down = s(t, 7.5, 8.0);
  const Mh = [XT - 0.2 * ST, FOOT - 0.43 * ST], ls = 0.03 - 0.05 * shift;
  const small = { lean: ls, head: 0.08 + 0.22 * lookHat + 0.1 * lookTall - 0.34 * down, drop: 0.015 * down, armR: reach(SMALL, 1, to(Mh, XS, SS, ls)), armL: [-0.1, -0.05],
    legR: lerp([0.1, 0.02], [0.03, 0.02], shift), legL: lerp([-0.03, -0.02], [-0.1, -0.03], shift) };
  // (flipbook: no child; the tall one's other arm hangs)
  // the hat: comes to rest, and then nothing, and then once to each side
  const rest = 1 - s(t, 0.0, 1.1), sh = e.span(t, 6.6, 0.9), shake = Math.sin(TAU * sh) * (1 - 0.25 * sh);
  const hat = { lean: -0.02 * rest, head: 0.085 * shake, turn: 1.5 * shake, armL: [-0.07, 0.1], armR: lerp([0.2, -0.5], [0.1, -0.05], 1 - rest * 0), legR: [0.1, 0.05], legL: [-0.1 - 0.03 * rest, -0.05] };
  hat.armR = [0.26, -0.72];                                                    // a hand in the coat pocket: he is not going to take anything
  B.cast({ y0: FOOT, ax: 963, ky: -1.0, kx: -0.5, cross: [1, 0.05], fade: 0.85, far: 560, edge: 1.7, alpha: 0.7, seed: 9 }, () => {
    B.place(XT, FOOT, { sx: ST }, () => person(B, TALL, tall));
    B.place(XH, FOOT, { sx: SH }, () => person(B, HAT, hat));
  });
  B.end({ drain: opts.drain || 0 });
}
