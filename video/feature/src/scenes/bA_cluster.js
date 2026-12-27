// bA_cluster.js : the instrument cluster, drawn (script S02 item 2, second cut; cut list S02.2b, 28.5 to 30.958:
// "a dial at rest, no figure legible"). The picture of "the miles are low". We sit in the driver's seat, close:
// one big dial fills most of the height of the frame, its needle lying at rest on the stop, and under the needle
// the window of little drums that count the miles: four pale and empty, two with a dab of paint (a figure, never
// a numeral). The last drum is caught between two dabs and rolls home once, on "the miles" (local 1.5 to 1.95):
// the one living thing in the frame. A small gauge beside it; the rim of the wheel is one dark arc across the
// near corner; through the top of the windscreen the evening, the far hill and the edge of the bonnet.
// The sun comes low through the side glass on the left: one slab of peach lies across the top of the dash and
// over the cowl, the rest of the dash is in the car's own shade behind one cut edge, and the cowl's brow throws
// one hard shadow across the top third of each dial.
// Nothing else moves but the rostrum camera (a slow glide left and in) and three birds, far off.
// A pure function of t at any t. Local time 0 is the cut.   opts.drain 0..1 (the rewind).
import { createBook, mix, smooth, ellipse, rrect } from '../book/book.js';
import * as T from '../book/things.js';
export const id = 'bA_cluster';
export const duration = 1.417;
export const T_ROLL = 0.8;
let B;
export function init(ctx) { B = createBook(ctx); }

const TAU = Math.PI * 2, ring = (cx, cy, r0, r1, a0 = 0, a1 = TAU, n = 72) => [...ellipse(cx, cy, r1, r1, 0, n, a0, a1), ...ellipse(cx, cy, r0, r0, 0, n, a0, a1).reverse()];
const polar = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

// A dial: a cream face in a dark bezel, ticks with no numerals, a needle. a0..a1: the scale's sweep (radians,
// clockwise on the page from +x); at: where the needle lies (0..1 along the sweep); brow: the cowl's shadow, a
// line across the face given by its height at the face's left and right edges (in radii from the centre);
// roll: 0..1, the last drum's turn home (drums only where it is given).
function dial(cx, cy, r, { a0, a1, majors, at, seed, brow, roll = null }) {
  const face = ellipse(cx, cy, r, r, 0, 72);
  B.fill(ellipse(cx, cy, r * 1.09, r * 1.09, 0, 72), mix('taupe', 'umber', 0.7), { seed, edge: 0.8, brush: 0.5 });
  B.fill(face, 'cream', { seed: seed + 1, edge: 0.7, grain: 0.5 });
  for (let i = 0; i <= (majors - 1) * 4; i++) {                                 // ticks: every fourth is long
    const a = a0 + (a1 - a0) * i / ((majors - 1) * 4), big = i % 4 === 0, p = polar(cx, cy, r * 0.93, a), q = polar(cx, cy, r * (big ? 0.79 : 0.87), a);
    B.line([p, q], 'umber', big ? 3.6 : 1.5, { alpha: big ? 0.85 : 0.5, edge: 0 });
  }
  B.fill(ring(cx, cy, r * 0.70, r * 0.73, a0 + (a1 - a0) * 0.8, a1, 20), 'rose', { seed: seed + 2, edge: 0.4, brush: 0 });   // the far end of the scale, where this needle has seldom been
  if (roll !== null) {                                                         // the drums: six in a window, never a numeral
    const w = r * 1.14, h = r * 0.36, x = cx - w / 2, y = cy + r * 0.385, P = rrect(x, y, w, h, 7), cw = w / 6;
    B.fill(rrect(x - 5, y - 5, w + 10, h + 10, 10), mix('taupe', 'umber', 0.7), { seed: seed + 3, edge: 0.5, brush: 0 });
    B.fill(P, mix('paper', 'dove', 0.4), { seed: seed + 4, edge: 0.4, brush: 0.6, grain: Math.PI / 2 });
    B.inside(P, { seed: seed + 4, edge: 0.4 }, () => {
      const dab = (i, yy, sd) => { const dx = x + cw * (i + 0.5), ww = cw * (i === 4 ? 0.3 : 0.2), hh = h * (i === 4 ? 0.34 : 0.56), k = i === 4 ? -2 : 5;   // a squat dab and a leaning one: paint, not digits
        B.fill([[dx - ww + k, yy - hh / 2], [dx + ww + k, yy - hh / 2 - 2], [dx + ww + 1.5, yy + hh / 2], [dx - ww + 1.5, yy + hh / 2 + 2]], 'umber', { alpha: 0.82, seed: seed + 50 + sd, edge: 1.4, brush: 0 }); };
      for (let i = 0; i < 4; i++) B.fill(rrect(x + cw * i + 3, y + 3, cw - 6, h - 6, 3), mix('paper', 'cream', 0.6), { seed: seed + 30 + i, edge: 0.5, brush: 0, alpha: 0.9 });   // empty
      dab(4, y + h / 2, 1);
      const off = h * 0.36 * (1 - roll);                                        // the last drum: caught half a step short, then home
      dab(5, y + h / 2 + off, 2); dab(5, y + h / 2 + off - h, 3);
      for (let i = 1; i < 6; i++) B.line([[x + cw * i, y], [x + cw * i, y + h]], 'taupe', 1.6, { alpha: 0.6, edge: 0 });
      B.shadow([[x, y], [x + w, y], [x + w, y + h * 0.17], [x, y + h * 0.2]], { alpha: 0.42, seed: seed + 8, edge: 0.6 });   // the drums turn away at the top and the bottom of the window
      B.shadow([[x, y + h * 0.86], [x + w, y + h * 0.84], [x + w, y + h], [x, y + h]], { alpha: 0.3, seed: seed + 9, edge: 0.6 });
    });
  }
  if (brow) B.inside(face, { seed: seed + 1, edge: 0.7 }, () => B.shadow([[cx - r * 1.2, cy - r * 1.3], [cx + r * 1.2, cy - r * 1.3], [cx + r * 1.2, cy + r * brow[1]], [cx - r * 1.2, cy + r * brow[0]]], { seed: seed + 10, edge: 1.8, alpha: 0.5 }));
  const a = a0 + (a1 - a0) * at, c = Math.cos(a), s = Math.sin(a), N = (u, v) => [cx + u * c - v * s, cy + u * s + v * c];
  B.fill([N(-r * 0.18, 5.5), N(r * 0.82, 1.4), N(r * 0.82, -1.4), N(-r * 0.18, -5.5)], 'rose', { seed: seed + 6, edge: 0.3, brush: 0 });
  B.fill(ellipse(cx, cy, r * 0.105, r * 0.105, 0, 28), 'umber', { seed: seed + 7, edge: 0.4, brush: 0 });
  B.fill(ellipse(cx - r * 0.025, cy - r * 0.03, r * 0.03, r * 0.03, 0, 12), 'dove', { edge: 0.2, brush: 0, alpha: 0.8 });
}

export function draw(ctx, t, opts = {}) {
  const e = B.ease, u = e.glide(e.span(t, -0.5, 2.6), 1), roll = e.settle(e.span(t, T_ROLL, 0.36));
  B.begin({ seed: 8, cam: { x: 846 - 22 * u, y: 436 + 6 * u, zoom: 1.2 + 0.035 * u } });   // close: the one dial is three quarters of the frame's height and stands at its middle
  // through the windscreen: the evening, the far side of the street (its trees kept clear of the cowl's crown), the bonnet
  B.depth(0); T.sky(B, { warm: 0.95, horizon: 196, bars: false });
  B.fill(smooth([[1240, 52], [1560, 44], [1960, 50], [1960, 62], [1560, 60], [1300, 66]], 3), 'rose', { alpha: 0.36, seed: 2, cast: false });
  B.depth(0.12); T.birds(B, t + 3, { x: 930, y: 58, n: 3 });
  B.depth(0.25);
  const far = fn => B.place(960 * 0.38, 170 * 0.38, { sx: 0.62 }, fn), x0 = -900, x1 = 2900, base = 170;
  far(() => B.haze(0.57, 'paper', () => B.fill(smooth([[x0, base + 60], [x0, base - 50], [x0 + 500, base - 78], [x0 + 1100, base - 40], [x0 + 1700, base - 86], [x1, base - 46], [x1, base + 60]], 3), 'clay', { seed: 9 })));   // the kit's far hill, all the way across
  [[-900, 452], [1322, 2800]].forEach(([a, b]) => B.inside([[a, -400], [b, -400], [b, 400], [a, 400]], { edge: 0 }, () => far(() => T.backdrop(B, { base, haze: 0.35, seed: 14, x0, x1 }))));   // its trees and roofs to either side only
  B.depth(0.6);
  const bon = smooth([[-300, 420], [-300, 212], [400, 186], [960, 180], [1520, 188], [2300, 218], [2300, 420]], 3);
  B.fill(bon, mix('dove', 'peach', 0.22), { seed: 3, grain: 0.02 });
  B.line(smooth([[-300, 214], [400, 188], [960, 182], [1520, 190], [2300, 220]], 3, false), 'cream', 2.6, { alpha: 0.95, seed: 4 });
  // the dash: one flat grey; the slab of sun across its top; the car's own shade to the right of one slanting edge
  B.depth(1);
  const dash = smooth([[-400, 1000], [-400, 268], [200, 240], [960, 232], [1720, 242], [2320, 272], [2320, 1000]], 3);
  const slab = [[-400, 200], [1010, 200], [1420, 420], [-400, 420]], shade = [[1590, 0], [2400, 0], [2400, 1000], [2060, 1000]];
  B.fill(dash, mix('dove', 'stone', 0.42), { seed: 7, grain: 0.02 });
  B.inside(dash, { seed: 7 }, () => { B.fill(slab, mix('peach', 'dove', 0.22), { seed: 18, edge: 1.6, grain: 0.02, gap: false }); B.shadow(shade, { seed: 11, edge: 1.6 }); });
  B.line(smooth([[-400, 270], [200, 242], [960, 234], [1720, 244], [2320, 274]], 3, false), 'cream', 2.2, { alpha: 0.8, seed: 8 });
  // the cowl over the dials: its top takes the same slab of sun, a step higher; under its brow, the dark panel
  const cowl = smooth([[250, 900], [250, 900], [268, 470], [372, 262], [600, 150], [900, 122], [1240, 136], [1530, 216], [1700, 400], [1730, 900], [1730, 900]], 3);
  const panel = smooth([[318, 900], [318, 900], [336, 486], [430, 306], [630, 202], [900, 176], [1220, 190], [1490, 262], [1640, 420], [1668, 900], [1668, 900]], 3);
  B.fill(cowl, 'stone', { seed: 9, grain: 0.02 });
  B.inside(cowl, { seed: 9 }, () => { B.fill([[-400, 80], [960, 80], [1330, 300], [300, 520], [-400, 520]], mix('peach', 'dove', 0.34), { seed: 19, edge: 1.6, grain: 0.02, gap: false }); });
  B.fill(panel, mix('stone', 'taupe', 0.58), { seed: 10, grain: 0.02, brush: 0.55 });
  dial(800, 462, 232, { a0: TAU * 158 / 360, a1: TAU * 382 / 360, majors: 9, at: -0.012, seed: 20, brow: [-0.62, -0.3], roll });
  dial(1392, 548, 122, { a0: TAU * 0.5, a1: TAU, majors: 5, at: 0.76, seed: 60, brow: [-0.5, -0.12] });
  // the wheel's rim: one arc across the near corner, with the sun along it
  B.depth(1.3);
  B.fill(ring(1300, 1420, 1512, 1606, TAU * 0.56, TAU * 0.72, 80), mix('taupe', 'umber', 0.72), { seed: 13, edge: 1.2, grain: 0 });
  B.line(ellipse(1300, 1420, 1592, 1592, 0, 60, TAU * 0.585, TAU * 0.69), mix('stone', 'peach', 0.45), 3, { alpha: 0.85, seed: 14 });
  B.end({ drain: opts.drain || 0 });
}
