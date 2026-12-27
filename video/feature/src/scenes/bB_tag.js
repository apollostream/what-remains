// bB_tag.js : the price tag hanging inside the windscreen (ruling 27; cut list S02.3, and S05.1 drained).
// Drawn with the picture-book kit (src/book/STYLE.md), after its style frame 3. We sit behind the glass. The tag
// hangs from the mirror in the left third and turns on its string, so that its figure never faces us; beyond the
// glass the others stand in their row toward the low sun, each with its own tag turning in its own windscreen.
//   local 0 = the cut at 60.625 (S02.3; 6.875 s). A pure function of (t, opts) at any t.
//   0.0   the tag only stirs on its string
//   0.3   "Fifteen percent under everything else you've seen": it turns toward us and away, never past 0.9
//   2.18  a breath of air through the car carries it out toward the screen, quickening
//   2.96  in the breath between the two sentences its near corner meets the glass, once (63.585: the tick). The
//         glass is drawn there: one slash of sky, and the corner stops on its edge. It stays, dead, for three
//         frames; the eyelet and the string carry on 10 px and come back (the card leans, the string kinks);
//         then it comes off at a third of the speed it came with and swings down
//   4.9   "luck" has been said: one breath of air through the car turns it the other way; the far tags answer late
//   opts.drain   0..1 every paint to the grey of its own lightness (the rewind). Nothing moves.
//   opts.night   0..1 the drained page under Shot K's street lamp (ruling 37; S05: 1), opts.lamp its aim. The sun's
//                sparkle in the glass is not drawn then: it is the same tag, and the day has gone.
//   opts.film0   the film time of this scene's zero: only then is type set (S05: LISTED 15% UNDER, the kit's T09).
//   S05.1 shows local 0.56 to 4.06 (190.0 to 193.5): the tick falls at 192.4, after "Start with the price".
import { createBook, anim, mix, smooth, ellipse, rrect } from '../book/book.js';
import * as T from '../book/things.js';
import { listed } from '../type/type.js';
export const id = 'bB_tag';
export const duration = 6.875;
let B;
export function init(ctx) { B = createBook(ctx); }

const TAU = Math.PI * 2;
// The others in their row: the sun is ahead, so their noses and bonnets take it and their flanks do not (frames.js priceTag).
const ROW = { ...T.CAR_SUN, flank: T.CAR_SUN.face, face: mix(T.CAR_SUN.flank, 'peach', 0.22), bonnet: mix(T.CAR_SUN.flank, 'peach', 0.45) };
export const T_TICK = 71 / 24, T_GUST = 4.9;
// The turn of the hero tag: its width factor. A slow turn (5.9 s); the knock against the glass spins it a little
// and it shivers back; a second, quicker turn from the breath of air. Held between 0.5 and 0.9, so the face is
// always seen at a slant.
export function turnAt(t) {
  const g = t - T_GUST, gust = g > 0 ? Math.exp(-g / 1.3) * Math.sin(g * 2.6) : 0;
  const s = t - T_TICK - 3 / 24, tick = s > 0 ? 0.03 * Math.exp(-s / 0.3) * Math.sin(TAU * s / 0.46) : 0;
  return Math.min(0.9, Math.max(0.5, 0.72 + 0.185 * Math.sin(TAU * (t + 0.6) / 5.9) - 0.13 * gust - tick));
}
// A cut-out turned about its string is drawn narrower and sheared: its far edge rides up, as a card seen from a
// little above does. place() only turns and scales, so the shear is made of a turn, a scale and a turn.
export function sheared(B, sx, k, fn) {                                        // x' = sx * x, y' = y + k * x
  const E = (sx + 1) / 2, F = (sx - 1) / 2, G = k / 2, q = Math.hypot(E, G), r = Math.hypot(F, G), a1 = Math.atan2(G, F), a2 = Math.atan2(G, E);
  B.place(0, 0, { rot: (a2 + a1) / 2 }, () => B.place(0, 0, { sx: q + r, sy: q - r }, () => B.place(0, 0, { rot: (a2 - a1) / 2 }, fn)));
}
// The swing. Until 2.2 the tag only stirs. Then a breath of air through the car carries it out toward the screen
// (T_PUSH), quickening, and at T_TICK its foot meets the glass at 11 px a frame: the slash of sky drawn there is
// the glass, and the tag's near corner stops on its edge. It stays there, dead, for three frames (DWELL), while the
// eyelet and the string, which lead the card by a twentieth of a second and have not yet heard of the glass, carry
// on 12 px and come back: the card leans into the glass and the string, slack, kinks. Then it comes off at a
// quarter of the speed it came with and swings down; it never reaches the glass again. The one place in the shot
// where something stops. Returns the card's angle, the string's, and how slack the string is (0..1).
const OM = TAU / 1.9, GLASS = 0.15, T_PUSH = 0.78, V = 2.2 * GLASS / T_PUSH, REST = 0.25, LEAD = 0.05, DWELL = 3 / 24, L1 = 96, TW = 170, TH = 514, PIVOT = [552, 30], OVER = 0.13;
const stir = s => 0.045 * Math.exp(-(s + 3) / 9) * Math.cos(OM * s + 1.0);
const pre = s => { const x = Math.max((s + T_PUSH) / T_PUSH, 0); return stir(s) * Math.max(1 - x, 0) + GLASS * Math.pow(x, 2.2); };   // before the glass (and what the string still believes a moment after)
const free = s => { const d = Math.exp(-s / 2.0), c = Math.cos(OM * s), n = Math.sin(OM * s), card = d * (GLASS * c - REST * V / OM * n); return [card, d * (-GLASS * OM * n - REST * V * c) - card / 2.0]; };
const pulse = s => (s / 0.065) * Math.exp(1 - s / 0.065);                      // the overshoot of the eyelet: out by 1.5 frames, back by five
const stringAt = s => { const [c, v] = free(Math.max(s - DWELL, 0)); return c + LEAD * v + LEAD * (1 + REST) * V * Math.exp(-s / 0.1) + OVER * pulse(s); };
// where the card's near (left) corner is, for a card angle, a string angle and a turn
export function footAt(card, string, turn) {
  const ex = PIVOT[0] - L1 * Math.sin(string), ey = PIVOT[1] + L1 * Math.cos(string), x = -TW * turn, y = TH + 0.24 * (1 - turn) * TW * turn;
  return [ex + x * Math.cos(card) - y * Math.sin(card), ey + x * Math.sin(card) + y * Math.cos(card)];
}
const TURN0 = () => turnAt(T_TICK), FOOT0 = () => footAt(GLASS, pre(LEAD), TURN0());
const pinned = (s, turn, off = 0) => { const X = FOOT0()[0] + off; let lo = -0.2, hi = 0.5; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (footAt(m, stringAt(s), turn)[0] > X) lo = m; else hi = m; } return (lo + hi) / 2; };   // the card's angle while its corner is held where it met the glass
export function swingAt(t) {
  const s = t - T_TICK, g = t - T_GUST, gust = g > 0 ? 0.016 * Math.exp(-g / 1.5) * Math.sin(g * 2.73) : 0;
  if (s < 0) return { card: pre(s), string: pre(s + LEAD), slack: 0 };
  const slack = Math.min(1, pulse(s)) * Math.exp(-Math.max(s - 0.065, 0) / 0.12);
  if (s < DWELL) return { card: pinned(s, turnAt(t)), string: stringAt(s), slack };
  // off the glass: the corner leaves at 2.5 px a frame and gathers speed as a thing does that falls back; over
  // half a second that hands over to the pendulum
  const u = s - DWELL, k = Math.min(u / 0.5, 1), w = k * k * (3 - 2 * k), held = u < 0.5 ? pinned(s, turnAt(t), 60 * u + 420 * u * u) : 0;
  return { card: held * (1 - w) + free(u)[0] * w + gust, string: stringAt(s) + gust, slack };
}
// The hero tag: the kit's T.tag, cut for cut, but for its shade. Paper has no side: the kit's one step of peach is
// 50 px wide at this size and reads as the flank of a slab, so here it is the paper's own edge, 6 px, and the kit's
// string is not drawn (the scene draws its own, in two joints).
function heroTag(B, { turn, seed = 12, w = TW, h = 540 }) {
  B.place(0, 0, { sx: turn, sy: 1 }, () => {
    const P = [[-w + 30, -26], [w - 30, -26], [w, 8], [w, h - 26], [-w, h - 26], [-w, 8]];
    B.fill(P, 'cream', { seed });
    B.shade(P, 'peach', [w - 14 / turn, 0, w + 1, 0], { a0: 0, a1: 0.42, seed, steps: 1 });
    B.fill(ellipse(0, 0, 13, 13, 0, 20), mix('cream', 'peach', 0.55), { edge: 0.3, cast: false, brush: 0 }); B.fill(ellipse(0, 0, 5.5, 5.5, 0, 12), 'taupe', { edge: 0, cast: false });
    const k = w / 104, q = h / 330, dab = (x, y, ww, hh, a, sd) => B.fill([[x * k, y * q], [(x + ww) * k, (y - 1.5) * q], [(x + ww + 1) * k, (y + hh) * q], [(x + 1) * k, (y + hh + 1.5) * q]], 'umber', { alpha: a, seed: sd, edge: 1.5, brush: 0 });
    [0, 1, 2, 3, 4].forEach(i => dab(-70 + 28 * i, 90 - i * 0.8, 20, 15, 0.55, seed + 10 + i));
    B.line([[-80 * k, 107 * q], [78 * k, 87 * q]], 'rose', 3.4, { alpha: 0.95, seed: seed + 6 });
    [0, 1, 2, 3].forEach(i => dab(-70 + 31 * i, 124 - i * 0.8, 23, 27, 0.85, seed + 20 + i));
    [[204, 66, 0.5], [224, 30, 0.38], [244, 52, 0.38]].forEach(([y, x1, a], i) => B.line([[-68 * k, y * q], [x1 * k, (y - 1) * q]], 'umber', 1.5, { alpha: a, seed: seed + 3 + i }));
  });
}
export function draw(ctx, t, opts = {}) {
  const e = B.ease, u = e.glide(e.span(t, -0.5, 8.4)), turn = turnAt(t), sw = swingAt(t), hz = 446, night = opts.night || 0;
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
        T.carQuarter(B, { seed: 50 + k, tones: ROW });                       // the one car (ruling 35), five times: Shot K's dark hatchback in the kit's own tones for this light
        B.inside(T.CARQ.screen, { edge: 0 }, () => B.place(1062, 400, { rot: sway }, () => T.tag(B, { turn: tn, string: 14, seed: 70 + k, w: 15, h: 62 })));   // its tag, inside its windscreen, hung from its mirror: the same cut of tag as ours, turning as ours does
      });
    });
  });
  B.depth(0.8);                                                                // inside the car: the dashboard's curve, the mirror, the pillar
  const dash = smooth([[-300, 900], [-300, 694], [300, 672], [960, 680], [1620, 706], [2300, 742], [2300, 900]], 3);
  B.fill(dash, 'taupe', { seed: 6, grain: 0.03 }); B.shade(dash, 'umber', [0, 700, 0, 830], { a0: 0, a1: 0.55, seed: 6, steps: 1 });
  B.line(smooth([[-300, 696], [300, 674], [960, 682], [1620, 708], [2300, 744]], 3, false), 'peach', 2.4, { alpha: 0.8, seed: 7 });
  B.inside(dash, { seed: 6 }, () =>                                            // the tag's shadow, thrown toward us along the dashboard by the sun ahead: it narrows as the tag turns
    B.shadow([[400 - 140 * turn - 300 * sw.card, 690], [400 + 140 * turn - 300 * sw.card, 690], [70 + 180 * turn - 540 * sw.card, 900], [70 - 180 * turn - 540 * sw.card, 900]], { alpha: 0.5, seed: 9 }));   // (it runs off to the left, clear of where S05's line of type stands)
  B.fill(smooth([[-300, -100], [150, -100], [96, 240], [40, 900], [-300, 900]], 2), mix('stone', 'taupe', 0.7), { seed: 14, grain: 1.5 });
  B.fill(rrect(420, -60, 300, 92, 30), 'taupe', { seed: 8 });
  B.depth(1);
  // the glass where the tag will meet it: one slash of sky, leaning as the screen leans, its edge on the tag's corner
  const F = FOOT0(), gx = y => F[0] + 1 - 0.36 * (y - F[1]);
  B.fill([[gx(-40) - 150, -40], [gx(-40), -40], [gx(F[1] + 30), F[1] + 30], [gx(F[1] + 30) - 150, F[1] + 30]], 'cream', { alpha: 0.26 * (1 - 0.6 * night), edge: 0.5, cast: false, seed: 15 });
  B.place(PIVOT[0], PIVOT[1], { rot: sw.string }, () => {                     // the string from the mirror, and the card on its eyelet: two joints
    B.line([[0, 0], [7 * sw.slack, 40], [-5 * sw.slack, 70], [0, L1]], 'rose', 2, { alpha: 0.95, seed: 12 });   // slack, it kinks
    B.place(0, L1, { rot: sw.card - sw.string }, () => sheared(B, 1, -0.24 * (1 - turn), () => heroTag(B, { turn })));
  });
  B.depth(1.25);                                                               // the glass itself: one slash of sky
  B.fill([[1210, -40], [1330, -40], [1010, 860], [890, 860]], 'cream', { alpha: 0.1 * (1 - night), op: 'screen', edge: 0.5, cast: false });
  B.depth(0); B.flare(1668, 352, { strength: 0.7 * (1 - night), to: [1100, 470] });
  B.end({ drain: opts.drain || 0, night, lamp: opts.lamp || {} });
}
// S05 only: LISTED 15% UNDER, set by the type kit under the tag, in ink on the dark of the dashboard, on the kit's
// foot line (756) and its fifth column line (480), wholly inside one tone and clear of the tag's shadow. No halo:
// the dashboard, at S05's exposure, is dark enough to carry it.
export function type(ctx, g, t, opts = {}) { if (opts.film0 != null) listed(ctx, g, opts.film0 + t, { x: 480, y: 756, halo: 0, ...(opts.listed || {}) }); }
