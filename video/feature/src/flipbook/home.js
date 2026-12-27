// FLIPBOOK reel 4, Home: a copy of src/flipbook/table.js (untouched) with two additions.
//   opts.stage 'window': one bus window, whole frame, and a drive passing in it. opts.what: 'sound' (a car in the drive) | 'vacant' (the buyer's own drive: no car, the window dark)
//   opts.stage 'drive': the same drive with no bus round it. opts.ax, opts.zoom: where the house stands and how large; opts.season for the tree is not offered.
// FLIPBOOK copy of src/proof/table/table.js (the original is untouched). Changes, all behind opts.v >= 6 or new opts:
//   opts.stage: 'full' (the lit house alone, whole frame) | 'sound' (buy row, undivided: the first telling's ending; nothing under it)
//               | 'four' (the card divided in four, only the good-car quarter printed) | 'buy' (buy row printed, walk row blank) | 'all' (default)
//   the two bus windows are ONE drawing (no raised hood, no stain: after walking you never find out);
//   the divider's slant defaults to 0.13 (half the proof's 0.26); the walk row is lighter (v >= 6);
//   opts.bar (e.g. 0.85): a white rule across the buy row at that share; opts.bar2: the same on the walk row.
// PROOF "table" (rulings 51 to 53): the owner's payoff table as a picture. Four drawn endings, clean and separate:
// rows are the decision (buy above, walk below), columns the outcome (great car, lemon), and the width of the great
// column is the chance of a great car (truth/facts.mjs STAGE[k][0]).
// opts.mode: 'table' (default), 'cells' (the four cells at equal size, as a model sheet), 'walk' (the walk row alone).
// opts.layout: 'A' upright paper gutters, the walk row as the windows of the bus; 'B' one slanted weather front
//              across two horizons of one street (no bus frame).
// opts.v: iteration of the drawing. opts.p: force the great share (else from t).
// t: 0..3 the four states; 10..17 eight steps of the mechanic's refusal (46.1 to 11.3).
// opts.slices: the lemon column as its three kinds. opts.hue: the possibility hues as a thin edge under the columns.
import { createBook, mix, smooth, ellipse, rect, rrect } from '../book/book.js';
import * as T from '../book/things.js';
import { STAGE, L, HYP } from '../../truth/facts.mjs';
export const id = '../flipbook/table';
export const duration = 20;
let B;
export function init(ctx) { B = createBook(ctx); }

export function shares(t) {                                  // the four shares at "time" t
  if (t < 4) return STAGE[Math.max(0, Math.min(3, Math.round(t)))];
  const u = Math.max(0, Math.min(1, (t - 10) / 7)), w = STAGE[2].map((p, i) => p * (1 + (L[2][i] - 1) * u)), s = w.reduce((a, b) => a + b, 0);
  return w.map(x => x / s);
}

// ---------------------------------------------------------------- home: the house, the drive, the car. Local
// coordinates: x = 0 is the middle of the lit window, y = 0 the foot of the house. what: 'sound' | 'lemon' | 'tow' | 'hood' | 'empty'
function home(B, what, o) {
  const v = o.v, vacant = what === 'vacant', bad = what !== 'sound' && !vacant, hx = 191, cy = 112, S = 104, X0 = -2600, X1 = 2600;
  const skyHi = bad ? mix('taupe', 'stone', v >= 2 ? 0.25 : 0.45) : mix('peach', 'rose', v >= 2 ? 0.12 : 0.3), skyLo = bad ? mix('stone', 'dove', v >= 2 ? 0.1 : 0.35) : mix('paper', 'peach', v >= 2 ? 0.45 : 0.7);
  B.fill(rect(X0, -700, X1 - X0, 760), skyLo, { seed: 1, edge: 0, brush: 0 });
  B.fill(rect(X0, -700, X1 - X0, 420), skyHi, { seed: 2, edge: 2, grain: 0 });
  if (!bad) {
    B.fill(smooth([[-900, -262], [-500, -272], [60, -262], [80, -250], [-500, -256], [-900, -246]], 3), 'cream', { alpha: 0.7, seed: 3, cast: false });
    B.fill(ellipse(-620, -18, 58, 58, 0, 40), 'cream', { seed: 4, edge: 0.6, brush: 0, cast: false });            // the sun, going down behind the far trees
    B.fill(ellipse(-620, -18, 104, 104, 0, 40), 'cream', { seed: 5, edge: 0.8, alpha: 0.35, brush: 0, cast: false });
  }
  B.haze(bad ? (v >= 3 ? 0.8 : v >= 2 ? 0.55 : 0.1) : 0.25, bad ? (v >= 2 ? 'taupe' : 'stone') : 'rose', () => T.backdrop(B, { base: -12, haze: 0, seed: 12, x0: X0, x1: X1 }));
  if (bad && v >= 4) B.fill(rect(X0, -700, X1 - X0, 700), skyHi, { alpha: 0.62, edge: 0, cast: false });               // the far side of the street, lost in the wet
  B.fill(rect(X0, 0, X1 - X0, 52), bad ? mix('dove', 'stone', 0.75) : mix('paper', 'dove', 0.7), { seed: 4, grain: 0 });         // pavement
  B.fill(rect(X0, 52, X1 - X0, 400), bad ? mix('stone', 'taupe', 0.6) : mix('dove', 'stone', 0.8), { seed: 5, grain: 0 });       // road
  B.line([[X0, 52], [X1, 52]], bad ? 'taupe' : 'dove', 2, { alpha: 0.8, seed: 6 });
  B.place(-560, 4, { sx: 1.0 }, () => T.tree(B, { season: bad ? 'bare' : 'evening', sway: 0 }));
  B.place(hx, 0, { sx: 0.92 }, () => T.house(B, { lit: false, dusk: true }));
  if (bad) B.fill([[-368, -213], [-304, -304], [304, -304], [368, -213], [350, -213], [350, 0], [-350, 0], [-350, -213]].map(([x, y]) => [hx + x, y]), 'taupe', { op: 'multiply', alpha: 0.55, edge: 0 });  // the house in the wet: one flat shade
  // the window, redrawn: the lightest thing in the picture, or a dark pane
  const P = rect(-53, -162, 106, 109);
  B.fill(P, bad || vacant ? mix('umber', 'taupe', 0.2) : 'cream', { seed: 201, edge: 0.4, brush: 0, cast: false });
  if (!bad && !vacant) B.fill(rect(-53, -90, 106, 37), mix('cream', 'peach', 0.7), { seed: 202, edge: 0.8, brush: 0, cast: false, alpha: 0.8 });
  [[0, -162, 0, -53], [-53, -108, 53, -108]].forEach(([a, b, c, d]) => B.line([[a, b], [c, d]], bad ? 'taupe' : 'umber', 3, { alpha: 0.8, edge: 0.2 }));
  if (!bad && !vacant) {                                                                                                     // its light, on the pavement and down the drive
    const Lt = mix('cream', 'peach', 0.4);
    B.fill([[-70, 0], [70, 0], [130, 52], [-150, 52]], Lt, { alpha: 0.85, seed: 7, cast: false });
    B.fill([[-150, 52], [130, 52], [300, 400], [-380, 400]], Lt, { alpha: 0.6, seed: 9, cast: false });
  }
  const sh = (cx, a, b, al) => B.shadow(smooth([[a, 1], [a + 120, -6], [b - 120, -6], [b, 1], [b - 120, 9], [a + 120, 9]].map(([x, y]) => [cx + x * S / 150, cy + y]), 2), { alpha: al });
  if (what === 'sound') {
    const cx = 70 - 2.1 * S;                                                                                      // its nose under the window
    sh(cx, -300, 312, 0.75);
    B.place(cx, cy, { sx: S }, () => T.carSide(B, { tones: T.CAR_DUSK }));
  }
  if (what === 'lemon' || what === 'tow') {
    const cx = what === 'tow' ? -60 : 40, tilt = -0.3, hood = what === 'lemon';
    sh(cx, -300, 120, 0.6);
    B.place(cx, cy, { sx: S }, () => T.towed(B, () => { T.carSide(B, { tones: T.CAR_DUSK, glints: 0 }); if (hood) T.bonnetUp(B, { t: 1, steam: 1 }); }, { tilt }));
    const tx = cx + 5.6 * S;                                                                                      // the truck that has it
    B.inside(rect(cx - 3 * S, cy - 4 * S, tx - cx + 3 * S + 30, 5 * S), { edge: 0 }, () => B.place(cx, cy, { sx: S }, () => T.towHook(B, { tilt })));
    B.fill([[tx, cy - 3.05 * S], [tx + 44, cy - 3.05 * S], [tx + 44, cy - 150], [tx, cy - 150]], 'umber', { seed: 142, edge: 0.8, brush: 0.4 });                 // its mast
    B.fill([[tx - 60, cy - 36], [tx - 60, cy - 150], [tx + 250, cy - 150], [tx + 250, cy - 268], [tx + 330, cy - 268], [tx + 420, cy - 150], [tx + 440, cy - 36]], 'umber', { seed: 143, edge: 0.8, brush: 0.5 });
    B.fill([[tx + 272, cy - 246], [tx + 322, cy - 246], [tx + 386, cy - 160], [tx + 272, cy - 160]], mix('stone', 'taupe', 0.5), { seed: 144, edge: 0.5, brush: 0 });
    [tx + 20, tx + 350].forEach((x, i) => { B.fill(ellipse(x, cy - 42, 44, 44, 0, 28), 'umber', { seed: 145 + i, edge: 0.4, brush: 0 }); B.fill(ellipse(x, cy - 42, 19, 19, 0, 18), mix('stone', 'taupe', 0.4), { seed: 147 + i, edge: 0.3, brush: 0 }); });
    B.shadow([[tx - 70, cy], [tx + 450, cy], [tx + 450, cy + 10], [tx - 70, cy + 10]], { alpha: 0.7 });
  }
  if (what === 'hood') {
    const cx = 70 - 2.1 * S;
    sh(cx, -300, 312, 0.7);
    B.place(cx, cy, { sx: S }, () => { T.carSide(B, { tones: T.CAR_DUSK, glints: 0 }); T.bonnetUp(B, { t: 1, steam: 1 }); });
  }
  if (what === 'empty') {                                                                                         // what the car left: a stain
    const cx = -40, y = cy - 6;
    B.fill(smooth([[cx - 70, y - 14], [cx - 20, y - 26], [cx + 50, y - 20], [cx + 86, y - 4], [cx + 60, y + 12], [cx - 10, y + 18], [cx - 64, y + 8]], 3), 'umber', { alpha: 0.78, seed: 31, edge: 1.4, brush: 0.4, cast: false });
    B.fill(ellipse(cx + 118, y + 6, 16, 6, 0.1, 14), 'umber', { alpha: 0.7, seed: 32, edge: 0.6, brush: 0, cast: false });
  }
  if (bad) T.rain(B, 1.3, { colour: 'umber', alpha: 0.8, n: 520, len: 110, seed: 14, x0: X0 + 600, x1: X1 - 300, y0: -520, y1: 300 });
}

// ---------------------------------------------------------------- curb: what the bus leaves behind. Local
// coordinates: x = 0 the lamp post, y = 0 the kerb. lemon: what stands under the lamp is not what it seemed.
function curb(B, lemon, o) {
  const X0 = -2600, X1 = 2600, S = 58, cx = 40, cy = 34;
  B.fill(rect(X0, -700, X1 - X0, 720), o.v >= 2 ? mix('taupe', 'umber', 0.15) : mix('taupe', 'stone', 0.45), { seed: 1, edge: 0, brush: 0 });             // late sky
  B.fill(o.v >= 2 ? rect(X0, -70, X1 - X0, 90) : rect(X0, -150, X1 - X0, 170), o.v >= 3 ? mix('taupe', 'rose', 0.25) : o.v >= 2 ? mix('taupe', 'rose', 0.45) : mix('stone', 'rose', 0.4), { seed: 2, edge: 2, grain: 0 });               // its last band
  B.haze(o.v >= 3 ? 0.82 : o.v >= 2 ? 0.6 : 0.12, o.v >= 3 ? mix('taupe', 'umber', 0.3) : 'taupe', () => T.backdrop(B, { base: -8, haze: 0, seed: 23, x0: X0, x1: X1 }));
  if (o.v >= 4) B.fill(rect(X0, -700, X1 - X0, 700), o.v >= 6 ? mix('taupe', 'stone', 0.5) : mix('taupe', 'umber', 0.15), { alpha: o.v >= 6 ? 0.3 : o.v >= 5 ? 0.45 : 0.6, edge: 0, cast: false });   // night coming on
  B.fill(rect(X0, -6, X1 - X0, 26), mix('stone', 'taupe', 0.35), { seed: 4, grain: 0 });                         // pavement
  B.fill(rect(X0, 20, X1 - X0, 500), o.v >= 6 ? mix('taupe', 'stone', 0.35) : mix('taupe', 'umber', 0.25), { seed: 5, grain: 0 });                        // road, wide and dark: we are across it
  B.line([[X0, 20], [X1, 20]], 'stone', 2, { alpha: 0.7, seed: 6 });
  // the lamp and its pool
  const hd = [62, -236];
  B.fill([[hd[0] - 22, hd[1] + 8], [hd[0] + 22, hd[1] + 8], [cx + 190, cy + 8], [cx - 190, cy + 8]], mix('cream', 'peach', 0.5), { alpha: 0.3, seed: 7, edge: 0.6, cast: false });
  B.fill(ellipse(cx, cy + 4, 205, 30, 0, 40), mix('cream', 'peach', 0.45), { alpha: 0.7, seed: 8, edge: 0.8, brush: 0, cast: false });
  const iron = 'umber';
  B.fill([[-5, 0], [-3.5, -240], [3.5, -240], [5, 0]], iron, { seed: 41, edge: 0.4, brush: 0 });
  B.fill(smooth([[-3, -236], [-3, -252], [20, -262], [84, -262], [84, -252], [22, -250], [4, -240]], 2), iron, { seed: 42, edge: 0.4, brush: 0 });
  B.fill(rect(hd[0] - 20, hd[1] - 14, 40, 9), 'cream', { edge: 0.3, brush: 0, cast: false });
  B.shadow(smooth([[cx - 150, cy + 1], [cx - 90, cy - 4], [cx + 90, cy - 4], [cx + 150, cy + 1], [cx + 90, cy + 7], [cx - 90, cy + 7]], 2), { alpha: 0.8 });
  if (lemon) {                                                                                                    // what it was, showing now that nobody is looking
    B.fill(smooth([[cx + 30, cy + 2], [cx + 80, cy - 3], [cx + 150, cy + 2], [cx + 176, cy + 12], [cx + 120, cy + 22], [cx + 50, cy + 16]], 3), 'umber', { alpha: 0.85, seed: 31, edge: 1.2, brush: 0, cast: false });
  }
  B.place(cx, cy, { sx: S }, () => { T.carSide(B, { tones: T.CAR_DUSK, glints: lemon ? 0 : 1 }); if (lemon) T.bonnetUp(B, { t: 1, steam: 1, open: o.v >= 2 ? 0 : 0.0001 }); });
}

// a cell: a frisket (the polygon), and a picture placed in it with its essential thing at (ax, ay) at scale s
function cell(poly, seed, ax, ay, s, fn) { B.inside(poly, { seed, edge: 1.6 }, () => B.place(ax, ay, { sx: s }, fn)); }

// the windows of the bus: the wall, the opening, the rubber; the picture goes in the opening. Q: the opening's four corners
const round = (Q, r, n = 5) => Q.flatMap((c, i) => { const a = Q[(i + 3) % 4], b = Q[(i + 1) % 4], la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]), ra = Math.min(r, la * 0.45), rb = Math.min(r, lb * 0.45);
  const p0 = [c[0] + (a[0] - c[0]) * ra / la, c[1] + (a[1] - c[1]) * ra / la], p1 = [c[0] + (b[0] - c[0]) * rb / lb, c[1] + (b[1] - c[1]) * rb / lb];
  return Array.from({ length: n + 1 }, (_, j) => { const u = j / n; return [(1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * c[0] + u * u * p1[0], (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * c[1] + u * u * p1[1]]; }); });
let WALL = null;
function busWall(x0, y0, x1, y1) { B.fill(rect(x0, y0, x1 - x0, y1 - y0), WALL || mix('umber', 'taupe', 0.35), { seed: 300, grain: 0, edge: 0 }); }
function busWindow(xl, xr, y0, y1, k, seed, ax, ay, s, fn) {                       // xl(y), xr(y): the cell's sides
  const top = y0 + 22 * k, bot = y1 - 50 * k, w = xr((top + bot) / 2) - xl((top + bot) / 2), m = Math.min(26 * k, w * 0.12), r = Math.min(30 * k, (w - 2 * m) * 0.3);
  const quad = d => [[xl(top - d) + m - d, top - d], [xr(top - d) - m + d, top - d], [xr(bot + d) - m + d, bot + d], [xl(bot + d) + m - d, bot + d]];
  const O = round(quad(0), r);
  B.fill(round(quad(5 * k), r + 5 * k), 'umber', { seed: seed + 1, edge: 0.5, brush: 0 });                         // the rubber
  cell(O, seed, ax, ay, s, fn);
  B.inside(O, { seed, edge: 1.6 }, () => {                                                                         // the glass: one slash
    const gx = xl(y0) + m + (w - 2 * m) * 0.22;
    if (w > 300 * k) B.fill([[gx, y0], [gx + 70 * k, y0], [gx - 80 * k, y1], [gx - 150 * k, y1]], 'cream', { alpha: 0.1, edge: 0.4, cast: false });
  });
}
function seats(y0, y1, k, v) {                                // what says bus: the backs of the seats in front, and the cord
  const c = mix('umber', 'taupe', 0.12), h = (v >= 5 ? 58 : 84) * k;
  for (let x = 300; x < 1920; x += 380) {
    B.fill(rrect(x, y1 - h, 190 * k, h + 40 * k, 26 * k), c, { seed: 310 + x, edge: 0.8, brush: 0.4 });
    B.line([[x + 30 * k, y1 - h], [x + 36 * k, y1 - h - 16 * k], [x + 154 * k, y1 - h - 16 * k], [x + 160 * k, y1 - h]], c, 7 * k, { alpha: 1, edge: 0.2 });
  }
  B.line([[0, y0 + 13 * k], [640, y0 + 17 * k], [1280, y0 + 13 * k], [1920, y0 + 17 * k]], 'stone', 1.6 * k, { alpha: 0.7, edge: 0.3 });
}
export function draw(ctx, t, opts = {}) {
  const o = { v: 6, layout: 'A', mode: 'table', stage: 'all', ...opts }, W = 1920, H = 804;
  WALL = o.v >= 6 ? mix('taupe', 'stone', 0.25) : null;
  const sh = shares(t), p = o.stage === 'sound' ? 1.2 : (o.p ?? sh[0]);
  B.begin({ seed: 6, cam: { x: 960, y: 402, zoom: 1 }, ground: 'paper' });
  B.depth(1);
  const G = 7;                                                    // half a gutter
  if (o.stage === 'drive') { cell(rect(0, 0, W, H), 10, W * (o.ax ?? 0.5), H * 0.74, o.zoom ?? 1.5, () => home(B, o.what || 'vacant', o)); B.end({}); return; }
  if (o.stage === 'window') {
    busWall(0, 0, W, H);
    busWindow(() => 90, () => W - 90, 10, H - 40, 2, 20, W * (o.ax ?? 0.5), H * 0.66, o.zoom ?? 1.25, () => home(B, o.what || 'sound', o));
    seats(0, H, 2, o.v); B.end({}); return;
  }
  if (o.stage === 'full') { cell(rect(0, 0, W, H), 10, W * 0.5, H * 0.74, 1.5, () => home(B, 'sound', o)); B.end({}); return; }
  const blank = P => { B.fill(P, mix('paper', 'dove', 0.55), { seed: 77, edge: 1.2, brush: 0.3, cast: false }); };
  if (o.mode === 'cells') {                                       // the four, each on its own
    const cw = 900, ch = 372, xs = [40, 980], ys = [20, 412], s = 0.8;
    [['sound', 0, 0], ['lemon', 1, 0]].forEach(([k, i, j]) => cell(rect(xs[i], ys[j], cw, ch), 10 + i, xs[i] + cw * (k === 'sound' ? 0.5 : 0.3), ys[j] + ch * 0.75, s, () => home(B, k, o)));
    [0, 1].forEach(i => { busWall(xs[i], ys[1], xs[i] + cw, ys[1] + ch); busWindow(() => xs[i], () => xs[i] + cw, ys[1], ys[1] + ch, 1, 20 + i, xs[i] + cw * 0.46, ys[1] + ch * 0.68, 0.95, () => curb(B, i === 1, o)); });
    B.end({}); return;
  }
  const walkOnly = o.mode === 'walk', bus = o.layout === 'A', sl = o.stage === 'sound' ? 0 : (o.slant ?? 0.13);
  const line = f => y => f * W + sl * (H / 2 - y);                // a column boundary: one line through both rows
  const xd = line(p), lft = () => -60, rgt = () => W + 60;
  const poly = (a, b, y0, y1, ga, gb) => [[a(y0) + ga, y0], [b(y0) - gb, y0], [b(y1) - gb, y1], [a(y1) + ga, y1]];
  if (!walkOnly) {
    const y0 = 0, y1 = H / 2 - (bus ? G : 2), s = 0.82, gy = y0 + (y1 - y0) * 0.74, ym = (y0 + y1) / 2, xm = xd(ym);
    cell(poly(lft, xd, y0, y1, 0, G), 10, o.stage === 'sound' ? W * 0.5 : xm * 0.5, gy, s, () => home(B, 'sound', o));
    if (o.stage === 'sound') { B.end({}); return; }
    if (o.stage === 'four') blank(poly(xd, rgt, y0, y1, G, 0)); else
    if (o.slices) {
      let f = p;
      ['tow', 'hood', 'empty'].forEach((k, i) => { const a = line(f), b = i === 2 ? rgt : line(f + sh[i + 1]), wa = a(ym), wb = Math.min(W, b(ym)); f += sh[i + 1];
        cell(poly(a, b, y0, y1, i ? 2 : G, i === 2 ? 0 : 2), 11 + i, wa + (wb - wa) * (k === 'tow' ? 0.28 : 0.5), gy, s * (o.sliceScale ?? 1), () => home(B, k, o)); });
    } else cell(poly(xd, rgt, y0, y1, G, 0), 11, xm + (W - xm) * 0.26, gy, s, () => home(B, 'lemon', o));
  }
  const y0 = walkOnly ? 0 : H / 2 + (bus ? G : 2), y1 = H, k = walkOnly ? 2 : 1, ym = (y0 + y1) / 2, xm = xd(ym);
  const axL = xm * 0.5, axR = xm + (W - xm) * 0.5;
  if (o.stage === 'four' || o.stage === 'buy') { blank(poly(lft, xd, y0, y1, 0, G)); blank(poly(xd, rgt, y0, y1, G, 0)); }
  else if (bus) {
    const s = 0.95 * k, ay = y0 + (y1 - y0) * 0.68;
    busWall(0, y0, W, y1);
    busWindow(() => 0, xd, y0, y1, k, 20, axL, ay, s, () => curb(B, false, o));
    busWindow(xd, () => W, y0, y1, k, 21, axR, ay, s, () => curb(B, false, o));
    if (o.v >= 2) seats(y0, y1, k, o.v);
  } else {
    const s = 1.0 * k, ay = y0 + (y1 - y0) * 0.72;
    cell(poly(lft, xd, y0, y1, 0, G), 20, axL, ay, s, () => curb(B, false, o));
    cell(poly(xd, rgt, y0, y1, G, 0), 21, axR, ay, s, () => curb(B, false, o));
  }
  if (o.dark) B.fill(rect(0, 0, W, H / 2 - (bus ? G : 2)), 'umber', { op: 'multiply', alpha: o.dark, edge: 0 });   // the decision: the row not taken goes out
  if (o.hue) {                                                    // tried once: the river's strands as a thin edge
    const y = walkOnly ? H - 8 : H / 2 - (bus ? G : 2) - 8; let x = 0;
    HYP.forEach((h, i) => { const w = W * sh[i]; B.fill(rect(x + 1, y, w - 2, 8), h.colour, { edge: 0, brush: 0, cast: false }); x += w; });
  }
  const rule = (f, ya, yb) => { const x = line(f); B.fill([[x(ya) - 4, ya], [x(ya) + 4, ya], [x(yb) + 4, yb], [x(yb) - 4, yb]], 'paper', { edge: 0.3, brush: 0, cast: false }); B.fill([[x(ya) - 26, ya], [x(ya) + 26, ya], [x(ya), ya + 30]], 'paper', { edge: 0.3, brush: 0, cast: false }); };
  if (o.bar) rule(o.bar, 0, H / 2 - G);
  if (o.bar2) rule(o.bar2, H / 2 + G, H);
  B.end({});
}
