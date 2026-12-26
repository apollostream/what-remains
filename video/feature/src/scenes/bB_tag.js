// bB_tag.js : the price tag hanging inside the windscreen (ruling 27; cut list S02.3, and S05.1 drained).
// Drawn with the picture-book kit (src/book/STYLE.md), after its style frame 3. We sit behind the glass. The tag
// hangs from the mirror in the left third and turns on its string, so that its figure never faces us; beyond the
// glass the others stand in their row toward the low sun, each with its own tag turning in its own windscreen.
//   local 0 = the cut at 35.0. The shot runs 7.5 s and is a pure function of (t, opts) at any t.
//   0.0   the tag is still swinging from whatever set it going
//   1.0   "And it's priced fifteen percent under the others": it turns toward us and away, never past 0.9
//   2.6   its swing carries it against the glass, once (37.6: the tick), and it comes off at half the speed and dies down
//   4.9   the line has ended: one breath of air through the car turns it the other way; the far tags answer late
//   opts.drain   0..1 every paint to the grey of its own lightness (S05: 1). Nothing moves.
//   opts.film0   the film time of this scene's zero: only then is type set (S05: LISTED 15% UNDER, the kit's T09).
import { createBook, anim, mix, smooth, ellipse, rrect } from '../book/book.js';
import * as T from '../book/things.js';
import { listed } from '../type/type.js';
export const id = 'bB_tag';
export const duration = 7.5;
let B;
export function init(ctx) { B = createBook(ctx); }

const TAU = Math.PI * 2;
// The turn of the hero tag: its width factor. A slow turn (5.9 s) with a second, quicker one from the breath of
// air at 4.9; held between 0.5 and 0.93, so the face is always seen at a slant.
export function turnAt(t) {
  const gust = Math.exp(-Math.max(t - 4.9, 0) / 1.3) * (t > 4.9 ? Math.sin((t - 4.9) * 2.6) : 0);
  const s = t - 2.6, tick = s > 0 ? 0.045 * Math.exp(-s / 0.22) * Math.sin(TAU * s / 0.42) : 0;                 // the knock against the glass shivers it
  return Math.min(0.9, Math.max(0.5, 0.72 + 0.185 * Math.sin(TAU * (t + 0.35) / 5.9) - 0.13 * gust - tick));
}
// A cut-out turned about its string is drawn narrower and sheared: its far edge rides up, as a card seen from a
// little above does. place() only turns and scales, so the shear is made of a turn, a scale and a turn.
export function sheared(B, sx, k, fn) {                                        // x' = sx * x, y' = y + k * x
  const E = (sx + 1) / 2, F = (sx - 1) / 2, G = k / 2, q = Math.hypot(E, G), r = Math.hypot(F, G), a1 = Math.atan2(G, F), a2 = Math.atan2(G, E);
  B.place(0, 0, { rot: (a2 + a1) / 2 }, () => B.place(0, 0, { sx: q + r, sy: q - r }, () => B.place(0, 0, { rot: (a2 - a1) / 2 }, fn)));
}
// The swing: a pendulum of 1.7 s that meets the glass at T_TICK, going outward, and comes off it at under half the
// speed: the one frame in the shot where something stops. It never reaches the glass again.
export const T_TICK = 2.6;
const OM = TAU / 1.7, GLASS = 0.075, AMP = 0.09, PH = -Math.acos(GLASS / AMP), V = AMP * OM * Math.sin(-PH);
const swingAt = t => {
  const s = t - T_TICK, gust = 0.018 * Math.exp(-Math.max(t - 4.9, 0) / 1.5) * (t > 4.9 ? Math.sin((t - 4.9) * 2.73) : 0);
  return s < 0 ? AMP * Math.cos(OM * s + PH) : Math.exp(-s / 1.9) * (GLASS * Math.cos(OM * s) - 0.36 * V / OM * Math.sin(OM * s)) + gust;
};
export function draw(ctx, t, opts = {}) {
  const e = B.ease, u = e.glide(e.span(t, -0.5, 9)), turn = turnAt(t), sw = swingAt(t), hz = 446;
  B.begin({ seed: 3, cam: { x: 950 + 34 * u, y: 402 - 4 * u, zoom: 1.03 + 0.035 * u } });
  B.depth(0);
  T.sky(B, { warm: 1, horizon: hz - 30, bars: false });
  B.sun(1668, 352, 46, { halo: 2.2, strength: 0.5 });
  B.fill(smooth([[1040, 236], [1400, 226], [1960, 234], [1960, 246], [1400, 242], [1100, 248]], 3), 'rose', { alpha: 0.4, seed: 2, cast: false });
  B.fill(smooth([[-40, 300], [360, 290], [900, 298], [930, 310], [380, 308], [-40, 314]], 3), 'cream', { alpha: 0.6, seed: 3, cast: false });
  B.depth(0.12); T.birds(B, t + 3, { x: 1180, y: 96, n: 3, seed: 4 });
  B.depth(0.2); B.haze(0.25, 'peach', () => T.backdrop(B, { base: hz + 4, haze: 0.3, seed: 5 }));
  B.depth(0.34);                                                               // the lot: neutral ground, and the others in their row
  B.fill([[-300, hz], [2300, hz], [2300, 900], [-300, 900]], mix('dove', 'stone', 0.3), { seed: 4, grain: 0 });
  B.line([[-300, hz], [2300, hz]], 'cream', 2, { alpha: 0.8, seed: 5 });
  [[1836, 0.2], [1700, 0.27], [1526, 0.36], [1296, 0.48], [1000, 0.64]].forEach(([cx, s], k) => {
    const gy = hz + 250 * s, far = 0.42 - 0.1 * k, n = 4 - k;                 // n: 0 the nearest
    const tt = anim.lag(t, 0.35 + 0.3 * n), tn = 0.74 + 0.2 * Math.sin(TAU * tt / (4.3 + 0.5 * n) + 1.7 * n) - 0.1 * Math.exp(-Math.max(tt - 4.9, 0) / 1.2) * (tt > 4.9 ? Math.sin((tt - 4.9) * 3) : 0);
    const sway = anim.swing(tt + 1.1 * n, 0.07, 1.7, 5, n);
    B.haze(far, 'peach', () => {
      B.cast({ y0: gy, ax: cx, kx: -1.5, ky: 0.42, cross: [1, 0], seed: 60 + k, alpha: 0.5 }, () => B.place(cx - 995 * s, gy - 606 * s, { sx: s }, () => T.carQuarter(B, { ground: false })));
      B.place(cx - 995 * s, gy - 606 * s, { sx: s }, () => {
        T.carQuarter(B, { seed: 50 + k, tones: { ...T.CAR_SUN, flank: mix('dove', 'stone', 0.45), face: mix('dove', 'peach', 0.2) } });   // the sun is ahead: their noses are lit, their flanks are not
        B.place(1108, 398, { rot: sway }, () => T.tag(B, { turn: tn, string: 10, seed: 70 + k, w: 22, h: 74 }));   // its tag, in its windscreen, on its string: the same cut of tag as ours, turning as ours does
      });
    });
  });
  B.depth(0.8);                                                                // inside the car: the dashboard's curve, the mirror, the pillar
  const dash = smooth([[-300, 900], [-300, 694], [300, 672], [960, 680], [1620, 706], [2300, 742], [2300, 900]], 3);
  B.fill(dash, 'taupe', { seed: 6, grain: 0.03 }); B.shade(dash, 'umber', [0, 700, 0, 830], { a0: 0, a1: 0.55, seed: 6, steps: 1 });
  B.line(smooth([[-300, 696], [300, 674], [960, 682], [1620, 708], [2300, 744]], 3, false), 'peach', 2.4, { alpha: 0.8, seed: 7 });
  B.inside(dash, { seed: 6 }, () =>                                            // the tag's shadow, thrown toward us along the dashboard by the sun ahead: it narrows as the tag turns
    B.shadow([[400 - 140 * turn, 690], [400 + 140 * turn, 690], [70 + 180 * turn + 60 * sw * 9, 900], [70 - 180 * turn + 60 * sw * 9, 900]], { alpha: 0.5, seed: 9 }));   // (it runs off to the left, clear of where S05's line of type stands)
  B.fill(smooth([[-300, -100], [150, -100], [96, 240], [40, 900], [-300, 900]], 2), mix('stone', 'taupe', 0.7), { seed: 14, grain: 1.5 });
  B.fill(rrect(420, -60, 300, 92, 30), 'taupe', { seed: 8 });
  B.depth(1);
  B.place(552, 30, { rot: sw }, () => B.place(0, 96, {}, () => sheared(B, 1, -0.24 * (1 - turn), () => T.tag(B, { turn, string: 96, seed: 12, w: 170, h: 540 }))));
  B.depth(1.25);                                                               // the glass itself: one slash of sky
  B.fill([[1210, -40], [1330, -40], [1010, 860], [890, 860]], 'cream', { alpha: 0.1, op: 'screen', edge: 0.5, cast: false });
  B.depth(0); B.flare(1668, 352, { strength: 0.7, to: [1100, 470] });
  B.end({ drain: opts.drain || 0 });
}
// S05 only: LISTED 15% UNDER, set by the type kit under the tag, in ink on the dark of the dashboard, on the kit's
// foot line (756) and its fifth column line (480), wholly inside one tone and clear of the tag's shadow. No halo:
// the dashboard, at S05's exposure, is dark enough to carry it.
export function type(ctx, g, t, opts = {}) { if (opts.film0 != null) listed(ctx, g, opts.film0 + t, { x: 480, y: 756, halo: 0, ...(opts.listed || {}) }); }
