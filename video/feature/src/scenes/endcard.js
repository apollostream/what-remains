// endcard.js : S02 shot 8 and S03 as far as the rewind. *The End*: the last page of the picture book (DIRECTOR.md
// ruling 27; src/book/STYLE.md). The first telling is the story you tell yourself, so it ends as such stories end:
// the sun going down, very large, behind the house where the car now stands, the title printed inside the sun.
// Three seconds after it the credits begin to roll, at one rate (2 px a frame, on whole pixels), for four seconds. Then the film stops: the birds
// hang where they were, the sun does not finish setting, the roll halts with its second line cut off by the bottom
// edge. Nothing else is printed until the narrator has said "there's only one car in it"; then the counter answers,
// CURBS LIT 1 OF 1 (ruling 33f). Local time 0 is film START (T02 in events.json); the shot ends where the rewind begins.
//
// Everything is the book's: its paper, its nine paints, its brush, its cast shadows (one sun, behind the things, so
// every shadow comes down the page toward us and away from the sun's foot). Nothing is blurred or graded here.
// The page is composed for its type. The title stands inside the sun's disc, on the lightest paint (umber on cream,
// 13 to 1); the roll's halt line (y 670), the counter's foot line (y 756) and the foot of the frame where the second
// credit breaks through cross open pavement and road only: no shape and no shadow comes within 40 px of them.
// Motion, until the stop: the sun sinks 14 px, the birds cross, the rostrum camera pushes in 1.2%. All three run at
// constant speed and are cut dead on the frame of the stop: a film that is stopped does not ease.
// The rewind is another team's picture; its type hook calls typeAt() below for its first half second, in which the
// roll runs back out of the foot of the frame and The End and the counter leave. After that typeAt draws nothing:
// nothing is printed over the rewind or over Shot K (ruling 39).
import * as Type from '../type/type.js';
import { createBook, mix, smooth, rect, ellipse } from '../book/book.js';
import * as T from '../book/things.js';
export const id = 'endcard';
export const START = Type.CUE.endCard.in;
export const duration = Type.CUE.credit.back - START;            // to the rewind
const STOP = Type.CUE.credit.halt - START;                       // local time of the stop
const CAR_X = 606, HORIZON = 556, ROAD = 712, SUN = { x: 960, y: 566, r: 398, sink: 14 }; // the disc's top stands at y 168; the title's ink runs from y 304 to 424
let B;
export function init(ctx) { B = createBook(ctx); }
export function draw(ctx, t, opts = {}) {
  if (opts.ground === false) return;
  const run = Math.max(0, Math.min(t, STOP)), u = run / STOP;    // 0..1 across the 4.5 s the page is alive
  B.begin({ seed: opts.seed ?? 8, cam: { x: 960, y: 402 + 3 * u, zoom: 1 + 0.012 * u }, ground: mix('paper', 'peach', 0.85) });
  // the sky of the last evening (the same washes as the house at dusk): rose gathering toward the horizon, a breath of taupe at the top
  B.depth(0);
  B.shade(rect(-100, -100, 2200, 1100), 'rose', [0, 40, 0, 640], { a0: 0, a1: 0.9, op: 'source-over', edge: 0, steps: 3, seed: 1 });
  B.shade(rect(-100, -100, 2200, 1100), 'taupe', [0, 236, 0, -150], { a0: 0, a1: 0.36, edge: 0, steps: 2, seed: 2 });      // its cuts stand well above the sun's top: no tangent
  B.sun(SUN.x, SUN.y + SUN.sink * u, SUN.r, { halo: 1.26, strength: 0.38 });
  B.fill(smooth([[-40, 232], [240, 224], [470, 230], [486, 242], [240, 240], [-40, 248]], 3), 'rose', { alpha: 0.6, seed: 3, cast: false });      // two bars of cloud, clear of the sun
  B.fill(smooth([[1460, 196], [1700, 188], [1960, 194], [1960, 208], [1700, 204], [1500, 210]], 3), 'cream', { alpha: 0.5, seed: 4, cast: false });
  B.depth(0.2); T.birds(B, run * 1.6, { x: 1500, y: 300, n: 3, seed: 11 });
  // the far side: one low hill across the frame, hazed; it cuts the sun
  B.depth(0.5);
  B.haze(0.3, 'rose', () => B.fill(smooth([[-300, HORIZON + 40], [-300, HORIZON - 34], [300, HORIZON - 58], [900, HORIZON - 22], [1500, HORIZON - 50], [2300, HORIZON - 26], [2300, HORIZON + 40]], 3), 'clay', { seed: 9 }));
  // the near ground: open pavement to the foot of the page (the neutral that answers the peach), one kerb line
  B.depth(1);
  const gy = HORIZON + 8;
  B.fill([[-300, gy], [2300, gy], [2300, ROAD], [-300, ROAD]], mix('paper', 'dove', 0.62), { seed: 5, grain: 0 });
  B.fill([[-300, ROAD], [2300, ROAD], [2300, 1000], [-300, 1000]], mix('dove', 'stone', 0.08), { seed: 7, grain: 0 });      // the road: the counter's line lies in it
  // home, small and far to the left: the house, its tree, the car at the door. Against the light they are dark paper;
  // their shadows come down the page and away from the sun's foot, and stop short of the type's lines.
  // the sun's light lies down the pavement toward us as one long wedge of lighter paper, from the sun's foot to the
  // foot of the page: the lower third's one event. The credit halts inside it; its edges pass 90 px outside the
  // credit's ends and 40 px short of the counter.
  B.fill([[730, gy], [1190, gy], [1462, 1000], [458, 1000]], 'cream', { alpha: 0.38, seed: 31, edge: 1.0, cast: false });
  B.line([[-300, ROAD], [2300, ROAD]], 'paper', 2, { alpha: 0.7, seed: 6 });                                                // the kerb catches the last light
  const home = () => {
    B.place(372, gy, { sx: 0.36 }, () => T.house(B, { lit: true, dusk: true }));
    B.place(168, gy + 2, { sx: 0.40 }, () => T.tree(B, { season: 'evening', sway: 0 }));
    B.place(CAR_X, gy + 20, { sx: 44 }, () => T.carSide(B, { tones: T.CAR_DUSK }));
  };
  // Their shadows are drawn from plain silhouettes, not from the things: a house is wall and roof (its chimneys fall
  // inside the roof's shadow), a tree is a trunk that reaches its crown. The car stands clear of the house, so a
  // sliver of lit ground lies between the two shadows.
  const crownTree = (x, s) => B.place(x, gy + 2, { sx: s }, () => { const h = 420;
    B.fill([[-9, 0], [-7, -h * 0.8], [7, -h * 0.8], [9, 0]], 'umber');
    [[-0.2, -0.86, 0.3, 0.22, -0.2], [0.2, -0.9, 0.3, 0.23, 0.25], [0, -1.02, 0.27, 0.2, 0]].forEach(([cx, cy, a, b, r]) => B.fill(ellipse(cx * h, cy * h, a * h, b * h, r, 40), 'umber')); });
  B.cast({ y0: gy + 2, ax: 372, kx: -1.3, ky: 0.86, cross: [1, 0.0], alpha: 0.5, seed: 21, edge: 1.4 }, () => {
    B.place(372, gy, { sx: 0.36 }, () => { B.fill(rect(-380, -232, 760, 232), 'umber'); B.fill([[-400, -232], [-330, -330], [330, -330], [400, -232]], 'umber'); });
    crownTree(168, 0.40); });
  B.cast({ y0: gy + 22, ax: CAR_X, kx: -1.3, ky: 0.86, cross: [1, 0.0], alpha: 0.5, seed: 23, edge: 1.2 }, () => B.place(CAR_X, gy + 20, { sx: 44 }, () => T.carSide(B, { tones: T.CAR_DUSK })));
  home();
  // and to the right three far trees on thin trunks, as the street has them, with their shadows the other way
  const TREES = [[1562, 0.30], [1668, 0.24], [1756, 0.33]];
  B.cast({ y0: gy + 2, ax: 1660, kx: 1.3, ky: 0.86, cross: [1, 0.0], alpha: 0.5, seed: 22, edge: 1.4 }, () => TREES.forEach(([x, s]) => crownTree(x, s)));
  TREES.forEach(([x, s], i) => B.place(x, gy + 2, { sx: s }, () => T.tree(B, { season: 'evening', seed: 111 + i, sway: 0 })));
  B.end({ drain: opts.drain || 0 });
}
// The type of S02 shot 8 and of S03, over this card and over the first half second of the rewind (T is film time).
// o.on: 'light' (the book's page, the default) or 'dark'.
export function typeAt(ctx, g, T, o = {}) {
  const on = o.on ?? 'light';
  Type.endCard(ctx, g, T, { on }); Type.creditLine(ctx, g, T, { on }); if (T < Type.CUE.credit.cut) Type.counter(ctx, g, T, { on, halo: 0 });
}
export function type(ctx, g, t) { typeAt(ctx, g, START + t); }
