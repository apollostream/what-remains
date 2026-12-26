// bC_rain.js : the rain (S02.7b, 73.0 to 76.5): "You drive it to work in the rain." A windscreen from inside,
// drawn (ruling 27; src/book/STYLE.md). No driver: the top of the wheel, the dashboard, a pillar and the mirror.
// Beyond the glass a street of the book's own houses on a grey morning, going by: flat fronts with pitched clay
// roofs and chimneys against the sky, rose doors, a few windows lit in peach; the road bears away to the right
// from the driver's side; street lamps still lit as flat discs in warm white and neutral (cream, paper: no hue but
// the page's), each with its light lying broken down the wet road under it; one pair of head lamps coming the
// other way; and one band of the first telling's peach under the cloud, which lies again in the wet road.
// On the glass, which does not move with the street: a film of water, beads of rain of many sizes, runners that
// stick and slip and leave a track, and one sweep of the wiper (0.55 to 1.63 s, then it parks with one small
// overshoot) that clears its fan: inside the fan the street is seen sharp, and the glass beads again from the
// top down. Nothing is blurred, nothing boils: a bead is fixed where it sits; what moves is the street, the
// runners, the blade.
//   opts.drain   0..1 every paint to the grey of its own lightness (the rewind). Nothing moves.
import { createBook, mix, smooth, ellipse, rect, rrect } from '../book/book.js';
export const id = 'bC_rain';
export const duration = 3.5;
let B, BEADS, RUN;
const VP = [690, 366], F = 980, CAM_H = 1.15, SPEED = 6.5, BEND = 0.0011, TAU = Math.PI * 2;
const c01 = u => u < 0 ? 0 : u > 1 ? 1 : u, sm = u => { u = c01(u); return u * u * (3 - 2 * u); };
// ---- the wiper: its pivot under the dash, the blade's span along the arm, its angles. Up in half a second with
// a slow start and a slow top, two frames held, down in half a second, and one small overshoot as it parks.
const PIVOT = [1040, 742], BLADE = [120, 760], A_REST = 3.085, A_TOP = 1.36, W0 = 0.55, UP = 0.5, HOLD = 2 / 24, DOWN = 0.5, W_TOP = W0 + UP, W_DOWN = W_TOP + HOLD, W_END = W_DOWN + DOWN, LAG = 0.05;
const sweep = t => t < W_TOP ? sm((t - W0) / UP) : t < W_DOWN ? 1 : t < W_END ? 1 - sm((t - W_DOWN) / DOWN) : -0.016 * Math.sin(Math.PI * c01((t - W_END) / 0.22));   // 0 at rest, 1 at the top of its stroke
export const wiperAngle = t => A_REST + (A_TOP - A_REST) * sweep(t);

export function init(ctx) {
  B = createBook(ctx);
  const M = ctx.math, rnd = M.mulberry32(73);
  BEADS = [];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 20; i++) {                    // a jittered lattice, so they neither clump nor line up
    const h = rnd(), r = 2.6 + 15 * h * h * h, x = (i + 0.15 + 0.7 * rnd()) * 100 - 30, y = (j + 0.15 + 0.7 * rnd()) * 80 - 20;
    const dx = x - PIVOT[0], dy = PIVOT[1] - y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    BEADS.push({ x, y, r, sq: 0.85 + 0.3 * rnd(), rot: (rnd() - 0.5) * 0.5, wiped: d > BLADE[0] && d < BLADE[1] && a > A_TOP && a < A_REST ? a : null, back: W_END + 0.1 + 1.0 * c01(y / 640) + 0.35 * rnd(), seed: BEADS.length });
  }
  RUN = Array.from({ length: 11 }, (_, k) => ({ x: 90 + 165 * k + 90 * rnd(), y0: -30 + 250 * rnd(), len: 300 + 420 * rnd(), t0: -1.6 + 3.6 * rnd(), ph: TAU * rnd(), r: 9 + 6 * rnd() }));
}
const wig = (R, y) => R.x + 7 * Math.sin(y / 41 + R.ph) + 4 * Math.sin(y / 17 + 2 * R.ph);
// a runner sticks and slips: three slips, each quicker than the wait before it
const runY = (R, t) => { const u = (t - R.t0) / 2.6; if (u <= 0) return R.y0; const k = Math.min(u * 3, 2.999), n = Math.floor(k), f = k - n; return R.y0 + R.len * (n + Math.pow(c01((f - 0.45) / 0.55), 2.2)) / 3; };
const inFan = p => { const dx = p[0] - PIVOT[0], dy = PIVOT[1] - p[1], d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); return d > BLADE[0] && d < BLADE[1] && a > A_TOP && a < A_REST ? a : null; };

// one of the book's houses, seen from the front: 8 m wide, standing on the ground at depth z. px: pixels a metre.
function front(B, cx, gy, px, k, sky, f, lit) {
  const hz = c => mix(c, sky, 0.12 + 0.66 * f), wall = hz(k % 3 === 1 ? mix('dove', 'stone', 0.75) : k % 3 ? mix('stone', 'taupe', 0.3) : 'stone'), roof = hz(mix('clay', 'taupe', 0.3)), X = m => cx + m * px, Y = m => gy - m * px, big = px > 9;
  const ch = k % 2 ? 1.9 : -2.1;
  B.fill([[X(ch - 0.35), Y(6.2)], [X(ch + 0.35), Y(6.2)], [X(ch + 0.35), Y(4.6)], [X(ch - 0.35), Y(4.6)]], wall, { seed: 70 + k, brush: big ? 1 : 0, edge: big ? 1 : 0.4 });
  B.fill([[X(ch - 0.45), Y(6.38)], [X(ch + 0.45), Y(6.38)], [X(ch + 0.45), Y(6.14)], [X(ch - 0.45), Y(6.14)]], roof, { seed: 71 + k, brush: 0, edge: 0.4 });
  const R = [[X(-4.4), Y(3.2)], [X(-3.55), Y(5.3)], [X(3.55), Y(5.3)], [X(4.4), Y(3.2)]];
  B.fill(R, roof, { seed: 30 + k, grain: 0, brush: big ? 1 : 0 });
  if (big) B.shade(R, 'umber', [0, Y(5.3), 0, Y(3.1)], { a0: 0.04, a1: 0.3, seed: 30 + k, steps: 1 });
  B.fill([[X(-4), Y(3.2)], [X(4), Y(3.2)], [X(4), Y(0)], [X(-4), Y(0)]], wall, { seed: 50 + k, grain: 0, brush: big ? 1 : 0 });
  if (big) B.shadow([[X(-4), Y(3.22)], [X(4), Y(3.22)], [X(4), Y(2.9)], [X(-4), Y(2.92)]], { alpha: 0.45, seed: k });                 // the eaves
  const trim = hz(mix('cream', 'dove', 0.3));
  [-2.3, 2.3].forEach((wx, i) => { const on = lit === i;
    if (big) B.fill([[X(wx - 0.85), Y(2.55)], [X(wx + 0.85), Y(2.55)], [X(wx + 0.85), Y(0.95)], [X(wx - 0.85), Y(0.95)]], trim, { edge: 0.5, brush: 0, seed: k + i });
    B.fill([[X(wx - 0.7), Y(2.4)], [X(wx + 0.7), Y(2.4)], [X(wx + 0.7), Y(1.1)], [X(wx - 0.7), Y(1.1)]], on ? mix('peach', sky, 0.35 * f) : hz(mix('taupe', 'umber', 0.2)), { edge: 0.4, brush: 0, seed: k + i + 3 });
    if (on && big) B.fill(rrect(X(wx - 0.5), Y(2.24), px, 0.95 * px, px * 0.12), mix('cream', 'peach', 0.35), { edge: 0.8, brush: 0, seed: k + 5 });
  });
  if (big) B.fill([[X(-0.68), Y(2.3)], [X(0.68), Y(2.3)], [X(0.68), Y(0)], [X(-0.68), Y(0)]], trim, { edge: 0.5, brush: 0, seed: k + 7 });
  B.fill([[X(-0.52), Y(2.14)], [X(0.52), Y(2.14)], [X(0.52), Y(0)], [X(-0.52), Y(0)]], hz('rose'), { edge: 0.4, brush: 0, seed: k + 8 });   // the door, in rose
  if (big) B.fill([[X(-0.9), Y(0.14)], [X(0.9), Y(0.14)], [X(0.9), Y(0)], [X(-0.9), Y(0)]], trim, { edge: 0.4, brush: 0, seed: k + 9 });
}

export function draw(ctx, t, opts = {}) {
  const e = B.ease, M = ctx.math, sky = mix('paper', 'dove', 0.55);
  B.begin({ seed: 8, cam: { x: 960, y: 402 + e.breath(t, 5, 2.5), zoom: 1.02 }, ground: sky });
  // ---- the street, beyond the glass
  B.depth(0);
  const all = rect(-100, -100, 2200, 1100);
  B.shade(all, 'stone', [0, 320, 0, -120], { a0: 0, a1: 0.55, edge: 0, steps: 3, seed: 1 });           // the cloud, heavier toward the top
  B.fill(smooth([[-100, 292], [500, 276], [1300, 268], [2100, 286], [2100, 400], [-100, 400]], 2), 'peach', { seed: 2, alpha: 0.92, cast: false, edge: 2 });   // one band of light under it, the width of the sky
  B.fill(smooth([[240, 300], [800, 288], [1500, 294], [1420, 310], [800, 304], [300, 314]], 3), 'cream', { seed: 3, alpha: 0.6, cast: false });
  B.depth(0.3);
  const bend = z => BEND * z * z, P = (X, Y, z) => [VP[0] + F * (X + bend(z)) / z, VP[1] - F * (Y - CAM_H) / z], far = z => c01((z - 8) / 95);
  B.fill(smooth([[-200, VP[1] + 30], [-200, VP[1] - 16], [500, VP[1] - 30], [1100, VP[1] - 12], [1700, VP[1] - 34], [2200, VP[1] - 14], [2200, VP[1] + 30]], 3), mix('clay', sky, 0.62), { seed: 9, grain: 0 });   // the hill the street ends against
  const ZS = [140, 100, 70, 48, 34, 24, 17, 12, 8, 5, 3, 1.6], edge = X => ZS.map(z => P(X, 0, z)), go = SPEED * t;
  const pave = mix('dove', 'stone', 0.4), road = mix('stone', 'taupe', 0.4);
  B.fill([[-200, VP[1] + 8], [2200, VP[1] + 8], [2200, 900], [-200, 900]], pave, { seed: 4, grain: 0 });                               // the ground the houses stand on, and the pavements
  B.fill([...edge(-5.6), ...edge(2.6).reverse()], road, { seed: 5, grain: 0, edge: 1.4 });                                             // the wet road, bearing right
  [[100, 2.6], [70, 2.9], [50, 3.0], [37, 2.9], [28, 2.6], [21.5, 2.2], [17, 1.7], [13.8, 1.2]].forEach(([z, w], j) => { const a = P(-1.6 - w / 2 + 0.5 * M.hash1(j + 3), 0, z), b = P(-1.6 + w / 2 + 0.5 * M.hash1(j + 9), 0, z), h = Math.max(2.5, F * 0.9 / z * 0.16);   // the light at the street's end lies in the wet road: flat bars of it, coming toward us
    B.fill(smooth([[a[0], a[1]], [(a[0] + b[0]) / 2, a[1] - h], [b[0], b[1]], [(a[0] + b[0]) / 2, a[1] + h]], 2), 'peach', { alpha: 0.78 - 0.05 * j, seed: 110 + j, edge: 0.8, cast: false, brush: 0 }); });
  [[-5.6, 12], [2.6, 13]].forEach(([X, sd]) => B.line(edge(X), mix('cream', 'dove', 0.5), 2, { alpha: 0.7, seed: sd, edge: 0.4 }));        // the kerbs
  // the houses: a row of fronts on each side, far ones first, each a little before the next
  const rows = [];
  for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 12; k++) {
    const z = ((k * 10 + (side < 0 ? 0 : 5) - go) % 120 + 120) % 120 + 4; rows.push({ z, side, k: k + (side < 0 ? 0 : 12) });
  }
  rows.sort((a, b) => b.z - a.z).forEach(({ z, side, k }) => {
    const X = side < 0 ? -13.4 : 10.6, g = P(X, 0, z), px = F / z; if (g[0] + 5 * px < -150 || g[0] - 5 * px > 2070) return;
    const h = M.hash1(k * 13 + 5); front(B, g[0], g[1], px, k, sky, far(z), h < 0.3 ? 0 : h < 0.5 ? 1 : -1);
  });
  [[-9.0, 16], [6.2, 17]].forEach(([X, sd]) => { const zs = ZS.filter(z => z > 2.5 && z < 110);                              // a low clay hedge along the front of the gardens
    B.fill([...zs.map(z => P(X, 0.75, z)), ...zs.slice().reverse().map(z => P(X, 0, z))], mix('clay', sky, 0.3), { seed: sd, grain: 0, edge: 1.2 }); });
  for (let k = 0; k < 9; k++) { const z = ((k * 9 - go) % 81 + 81) % 81 + 3, a = P(-1.5, 0, z), b = P(-1.5, 0, z + 3.2), w = F * 0.09 / z;   // the dashes down the middle
    B.fill([[a[0] - w, a[1]], [a[0] + w, a[1]], [b[0] + w * z / (z + 3.2), b[1]], [b[0] - w * z / (z + 3.2), b[1]]], mix('dove', 'cream', 0.4), { alpha: 0.8, edge: 0.5, brush: 0, seed: k }); }
  const lights = [];
  for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 6; k++) {       // street lamps, still lit: each a post, an arm, a disc
    const z = ((k * 21 + (side < 0 ? 0 : 10.5) - go) % 126 + 126) % 126 + 2.5; lights.push({ z, X: side < 0 ? -4.4 : 1.4, Y: 6.2, R: 0.78, side, post: true, warm: (k + (side > 0 ? 1 : 0)) % 2, k });
  }
  const zc = 150 - 2.1 * SPEED * (t + 2.2);                                     // one car coming the other way: two discs, low
  if (zc > 3) [-4.0, -2.6].forEach(X => lights.push({ z: zc, X, Y: 0.7, R: 0.3, warm: 1, k: 0 }));
  lights.sort((a, b) => b.z - a.z).forEach((L, i) => {
    const p = P(L.X, L.Y, L.z), r = Math.max(F * L.R / L.z, 8), f = far(L.z), c = L.warm ? 'cream' : mix('cream', 'dove', 0.25);
    if (L.post) { const q = P(L.X + L.side * 1.5, 0, L.z), top = P(L.X + L.side * 1.5, L.Y + 0.25, L.z);
      B.line([q, top, [p[0], top[1]]], mix('taupe', sky, 0.7 * f), Math.max(1.2, F * 0.12 / L.z), { alpha: 0.95, edge: 0.2, seed: i }); }
    const g = P(L.X, 0, L.z), len = Math.min(F * (L.post ? 6 : 9) / L.z, 420), w = Math.max(r * 0.9, 5);     // its light lies in the wet road straight under it: short flat bars, fewer and thinner toward us
    if (L.z < 70 || !L.post) for (let j = 0; j < 5; j++) { const y = g[1] + len * (0.06 + 0.9 * Math.pow(j / 4.6, 1.25)), k = 1 - 0.15 * j, h = Math.max(1.6, len * 0.028), dx = (M.hash1(L.k * 7 + j + (L.side || 0) + 2) - 0.5) * w * 0.5;
      B.fill(smooth([[p[0] - w * k + dx, y], [p[0] + dx, y - h], [p[0] + w * k + dx, y], [p[0] + dx, y + h]], 2), c, { alpha: 0.5 - 0.07 * j, edge: 0.6, cast: false, brush: 0, seed: 80 + i + j }); }
    B.fill(ellipse(p[0], p[1], r * 3.1, r * 3.1, 0, 44), c, { alpha: 0.13, seed: 90 + i, edge: 1.6, cast: false });           // seen through wet glass: a disc and two flat rings of its light
    B.fill(ellipse(p[0], p[1], r * 1.9, r * 1.9, 0, 40), c, { alpha: 0.28, seed: 60 + i, edge: 1.6, cast: false });
    B.fill(ellipse(p[0], p[1], r, r, 0, 32), c, { seed: 40 + i, edge: 1, cast: false, gap: false, brush: 0 });
  });
  for (let i = 0; i < 46; i++) {                                               // the rain itself, falling across the street: thin strokes, all one way
    const x = ((M.hash1(i * 5 + 1) * 2300 - 300 * t) % 2300 + 2300) % 2300 - 150, y = ((M.hash1(i * 5 + 2) * 1000 + (1500 + 500 * M.hash1(i + 9)) * t) % 1000 + 1000) % 1000 - 120, l = 34 + 40 * M.hash1(i * 5 + 3);
    B.line([[x, y], [x - l * 0.2, y + l]], 'cream', 1.3, { alpha: 0.34, edge: 0 });
  }
  // ---- the car we sit in
  B.depth(1);
  const aArm = wiperAngle(t), aBl = wiperAngle(t - LAG), arm = (a, d) => [PIVOT[0] + d * Math.cos(a), PIVOT[1] - d * Math.sin(a)];
  const wiping = t > W0, aHi = !wiping ? A_REST : t < W_TOP + LAG ? Math.min(aBl, A_REST) : A_TOP;      // the fan the blade has cleared so far: from its rest up to aHi
  // the film of water on the glass: one flat veil, with the fan cut out of it. Inside the fan the street is sharp.
  { const O = [[-200, -150], [2120, -150], [2120, 950], [-200, 950]], n = Math.max(2, Math.round((A_REST - aHi) * 24)), hole = [];
    if (wiping && A_REST - aHi > 0.02) { for (let i = 0; i <= n; i++) hole.push(arm(A_REST + (aHi - A_REST) * i / n, BLADE[1])); for (let i = n; i >= 0; i--) hole.push(arm(A_REST + (aHi - A_REST) * i / n, BLADE[0])); }
    hole.reverse(); B.fill(hole.length ? [...O, O[0], ...hole, hole[0], O[0]] : O, mix(sky, 'cream', 0.3), { alpha: 0.2, edge: 0, cast: false, seed: 15 }); }
  // ---- the rain on the glass: runners first (their tracks), then the beads
  const gone = a => wiping && a !== null && a > aHi - 0.005;                    // the blade has been over this point
  const backAt = b => !gone(b.wiped) ? 1 : 0.8 * sm((t - b.back) / 0.4);
  RUN.forEach((R, k) => {
    const y = runY(R, t), pts = []; if (y - R.y0 < 6) return;
    for (let yy = R.y0; yy < y; yy += 14) pts.push([wig(R, yy), yy]); pts.push([wig(R, y), y]);
    const fresh = R.t0 > W_END - 0.2, keep = fresh ? pts : pts.filter(p => !gone(inFan(p))); if (keep.length < 2) return;       // what the blade went over is gone for good; a runner that starts after it runs down the clean glass
    for (let i = 1, s = 0; i <= keep.length; i++) if (i === keep.length || keep[i][1] - keep[i - 1][1] > 15) { const seg = keep.slice(s, i); s = i;
      if (seg.length > 1) { B.line(seg, 'cream', 3.2, { alpha: 0.3, edge: 0.3, seed: k }); B.line(seg.map(p => [p[0] + 2.2, p[1]]), 'umber', 1, { alpha: 0.16, edge: 0.3, seed: k }); } }
    const hd = pts[pts.length - 1]; if (!fresh && (keep.length < pts.length)) return;                                           // its head went with it
    B.fill(smooth([[hd[0], hd[1] - R.r * 1.7], [hd[0] + R.r * 0.8, hd[1] - R.r * 0.2], [hd[0] + R.r * 0.7, hd[1] + R.r * 0.8], [hd[0], hd[1] + R.r * 1.1], [hd[0] - R.r * 0.7, hd[1] + R.r * 0.8], [hd[0] - R.r * 0.8, hd[1] - R.r * 0.2]], 2), 'cream', { alpha: 0.5, edge: 0.4, cast: false, seed: k });
    B.line(ellipse(hd[0], hd[1] + R.r * 0.15, R.r * 0.74, R.r * 0.9, 0, 12, 0.25, 2.9), 'umber', 1.3, { alpha: 0.4, edge: 0 });
  });
  BEADS.forEach(b => {
    let s = backAt(b); if (s < 0.06) return;
    for (const R of RUN) { const y = runY(R, t); if (b.y > R.y0 && b.y < y + 8 && Math.abs(b.x - wig(R, b.y)) < b.r + 6) return; }       // a runner has taken it
    const r = b.r * s;
    B.fill(ellipse(b.x, b.y, r * b.sq, r * 1.08, b.rot, r > 7 ? 16 : 9), 'cream', { alpha: r > 5 ? 0.42 : 0.5, edge: r > 7 ? 0.5 : 0, cast: false, seed: b.seed });
    if (r > 5) { B.line(ellipse(b.x, b.y, r * b.sq, r * 1.08, b.rot, 10, 0.3, 2.85), 'umber', 1.2, { alpha: 0.38, edge: 0 }); B.fill(ellipse(b.x - r * 0.3, b.y - r * 0.38, r * 0.2, r * 0.2, 0, 8), 'cream', { edge: 0, brush: 0, cast: false, alpha: 0.95 }); }
  });
  // the wiper: an arm, and a blade hinged at the arm's end that follows it a little late; ahead of the blade,
  // the water it pushes; behind it, a ridge of water along the edge of the fan
  if (wiping && A_REST - aHi > 0.03) { const n = Math.max(3, Math.round((A_REST - aHi) * 22));
    B.line(Array.from({ length: n + 1 }, (_, i) => arm(A_REST + (aHi - A_REST) * i / n, BLADE[1])), 'cream', 4.5, { alpha: 0.5, edge: 0.5, seed: 21 }); }
  const mid = (BLADE[0] + BLADE[1]) / 2, hub = arm(aArm, mid), dir = [Math.cos(aBl), -Math.sin(aBl)], half = (BLADE[1] - BLADE[0]) / 2;
  const tip = [hub[0] + dir[0] * (half + 14), hub[1] + dir[1] * (half + 14)], heel = [hub[0] - dir[0] * (half + 30), hub[1] - dir[1] * (half + 30)];
  const moving = t > W0 && t < W_END, lead = !moving || (t >= W_TOP && t < W_DOWN) ? 0 : t < W_TOP ? -1 : 1, nx = lead * Math.sin(aBl), ny = lead * Math.cos(aBl);
  if (lead) B.line([heel, tip].map(p => [p[0] + 9 * nx, p[1] + 9 * ny]), 'cream', 7, { alpha: 0.62, edge: 0.5, seed: 3 });
  B.line([arm(aArm + 0.03, 0), arm(aArm + 0.012, mid * 0.6), hub], 'umber', 12, { alpha: 0.97, edge: 0.3, seed: 1 });                               // the arm
  B.line([heel, tip], 'umber', 14, { alpha: 0.97, edge: 0.3, seed: 2 });                                                                         // the blade
  B.line([heel, tip].map(p => [p[0] + 5 * Math.sin(aBl), p[1] + 5 * Math.cos(aBl)]), 'taupe', 3, { alpha: 0.8, edge: 0.2, seed: 2 });
  B.fill(ellipse(hub[0], hub[1], 11, 11, 0, 14), 'umber', { edge: 0.3, brush: 0, seed: 4 });
  // ---- inside: the pillar, the mirror, the dashboard's curve with the light along its edge, the top of the wheel
  B.depth(1.06);
  B.fill(smooth([[-300, -100], [130, -100], [84, 240], [30, 900], [-300, 900]], 2), mix('stone', 'taupe', 0.8), { seed: 14, grain: 1.5 });
  B.fill(rrect(1180, -70, 330, 104, 30), 'taupe', { seed: 8 }); B.fill(rrect(1196, -58, 298, 78, 22), mix('taupe', 'dove', 0.35), { seed: 9, edge: 0.6 });
  B.line([[1345, 34], [1345, 60]], 'taupe', 9, { alpha: 1, edge: 0 });
  const dash = smooth([[-300, 900], [-300, 700], [300, 676], [960, 684], [1620, 708], [2300, 744], [2300, 900]], 3);
  B.fill(dash, 'taupe', { seed: 6, grain: 0.03 }); B.shade(dash, 'umber', [0, 704, 0, 830], { a0: 0, a1: 0.55, seed: 6, steps: 1 });
  B.line(smooth([[-300, 702], [300, 678], [960, 686], [1620, 710], [2300, 746]], 3, false), 'peach', 2.4, { alpha: 0.8, seed: 7 });
  const ring = [...ellipse(430, 968, 372, 356, 0, 40, Math.PI * 1.08, Math.PI * 1.92), ...ellipse(430, 968, 322, 306, 0, 40, Math.PI * 1.08, Math.PI * 1.92).reverse()];
  B.fill(ring, 'umber', { seed: 12, edge: 0.8 });
  B.line(ellipse(430, 968, 366, 350, 0, 30, Math.PI * 1.2, Math.PI * 1.8), 'taupe', 2.2, { alpha: 0.7, seed: 13 });
  B.end({ drain: opts.drain || 0 });
}
