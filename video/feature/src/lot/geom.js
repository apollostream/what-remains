// geom.js : the lot of a hundred curbs as a place (ruling 32). Pure JavaScript: runs in the render page and in Node.
// Owner: the lot unit. The kerb lead's lift lands on craneCam(); the river lead leaves from headCam().
//
// THE PLACE. The kerb world's own street (src/world), twenty times side by side and five lamps long. The cell of
// "your curb" (truth/lights.mjs YOU_LAMP: column 4, row 2) IS the kerb world at its origin, so Shot K's car stands
// where it stands. A lamp of column c and row r is the same kerb moved by cellOff(c, r): columns are parallel
// streets, one cell (8.4 m) apart along -z, each with its hedge; rows are the same street going on to the next
// lamp, one cell (14.07 m) along +x. Row 4 is the near row, row 0 the far one (the lot reads like a page).
// The streets run on beyond the lot at both ends and there are dark streets either side: only the lamps and the
// cars are a hundred.
//
// THE GROUPS. By columns, left to right, as truth/lights.mjs has them: 11 columns blue (55 lamps), 4 orange (20),
// 3 green (15), 2 amber (10). Every row of five streets shows the widths; they are EXACT on the marked row.
//
// THE MARKED ROW (ruling 32, the editor's shot plan). The lot's near edge: the ground line x = NEAR_X, the front of
// the near row of cells. From the crane position it lies level across the frame at y = 670 (one sixth of the
// frame's height above the bottom edge) and the boundary between columns c - 1 and c crosses it at x = 96 c
// exactly: 0, 1056, 1440, 1728, 1920 for the four groups. A boundary is the middle of a hedge (the hedge's own
// ground is 0.6 m either side of it). src/lot/check.mjs checks it by projection and in rendered pixels.
//
// THE CRANE POSITION. 35 mm (Shot K's lens), no roll, no yaw: the lens looks straight up the streets and TILT
// degrees below the horizontal, from about 150 m up and 200 m back. Because there is no yaw, every row of lamps
// is level in the frame and evenly spaced; rows shrink with distance (the far row is about 0.8 of the near one).
import { CELL, LAMP, CAR } from '../world/dims.js';
import { LAMPS, YOU_LAMP, QUARTER_LAMP, LOT, lotXY, u as seeded } from '../../truth/lights.mjs';
import { HYP, BAR_PCT } from '../../truth/facts.mjs';

export const W = 1920, H = 804, FPS = 24;
export const SENSOR_W = 24.89, FOCAL = 35, TAN = [SENSOR_W / (2 * FOCAL), SENSOR_W / (2 * FOCAL) * H / W], FOCAL_PX = FOCAL / SENSOR_W * W;
export const TILT = 33;                                   // degrees below the horizontal at the crane position
export const MARK_Y = H - H / 6;                          // 670: the marked row in the frame
const YL = LAMPS[YOU_LAMP];
export const COLS = LOT.cols, ROWS = LOT.rows;
export const HB = -5.1, HF = -3.9;                        // this kerb's hedge: back and front (as kA_lift has them)
export const cellOff = (c, r) => [(r - YL.row) * CELL.h, 0, -(c - YL.col) * CELL.w];
export const Z_LEFT = CELL.cz + CELL.w / 2 + YL.col * CELL.w;           // world z of the lot's left edge (lot x = 0)
export const NEAR_X = CELL.cx + CELL.h / 2 + (ROWS - 1 - YL.row) * CELL.h, FAR_X = CELL.cx - CELL.h / 2 - YL.row * CELL.h;
export const lotX = z => (Z_LEFT - z) / CELL.w * LOT.cellW;             // lot pixels (0..1920) of a world z
export const zOfLotX = X => Z_LEFT - X / LOT.cellW * CELL.w;
export const lampHead = l => { const o = cellOff(LAMPS[l].col, LAMPS[l].row); return [o[0] + LAMP.x, LAMP.headY, o[2] + LAMP.headZ]; };
export const lampFoot = l => { const o = cellOff(LAMPS[l].col, LAMPS[l].row); return [o[0] + LAMP.x, 0, o[2] + LAMP.postZ]; };
export const carAt = l => { const o = cellOff(LAMPS[l].col, LAMPS[l].row); return [o[0], CAR.H / 2, o[2]]; };
export const poolAt = l => { const o = cellOff(LAMPS[l].col, LAMPS[l].row); return [o[0] + LAMP.x, 0, o[2] + LAMP.headZ]; };

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / Math.hypot(...a)), mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), lerp = (a, b, u) => a + (b - a) * u;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const R = Math.PI / 180;

// A camera as the kerb world takes it: eye, fwd, right, up, tan, focus (metres along the axis), aperture (pupil radius, metres).
function makeCam(eye, fwd, { focus, aperture = 0, upHint = [0, 1, 0] } = {}) {
  fwd = norm(fwd); const right = norm(cross(fwd, upHint)), up = cross(right, fwd);
  const cam = { eye, fwd, right, up, tan: TAN, focal: FOCAL, focalPx: FOCAL_PX, focus: focus ?? 200, aperture };
  cam.project = p => { const q = sub(p, eye), z = dot(q, fwd); return [W / 2 * (1 + dot(q, right) / z / TAN[0]), H / 2 * (1 - dot(q, up) / z / TAN[1]), z]; };
  return cam;
}
export const lookAt = (eye, target, o) => makeCam(eye, sub(target, eye), o);

// ---- the crane position
const tilted = deg => [-Math.cos(deg * R), -Math.sin(deg * R), 0];
// A camera of the crane's family: looking up the streets, `tilt` degrees down, standing so that the lot's near edge is
// level across the frame at y = markY and `width` design pixels wide (1920: the widths are exact on it).
function over(tilt, markY, width, o) {
  const f = tilted(tilt), up = [-Math.sin(tilt * R), Math.cos(tilt * R), 0];
  const D = COLS * CELL.w * (W / width) / (2 * TAN[0]), k = (markY - H / 2) / (H / 2) * TAN[1] * D;      // depth of the marked row along the axis; how far below the axis it stands
  const M = [NEAR_X, 0, Z_LEFT - COLS * CELL.w / 2];
  return makeCam(add(add(M, mul(f, -D)), mul(up, k)), f, o);
}
// Focus on the second row from the camera; the pupil is far larger than a 35 mm lens has (DECLARED: at 200 m a
// real lens holds everything sharp; the far rows are let go soft by about three pixels, as ruling 32 asks).
export const CRANE_APERTURE = 1.4;
export const craneCam = () => { const c = over(TILT, MARK_Y, W); return { ...c, focus: dot(sub([NEAR_X - 1.2 * CELL.h, 0, c.eye[2]], c.eye), c.fwd), aperture: CRANE_APERTURE }; };
// The head of the valley (S06.2 ends here, S06.3 leaves from here): the crane's own line of sight, higher and
// further back, a little steeper, the whole lot in the upper part of the frame.
export const headCam = () => { const c = over(40, 470, 1400); return { ...c, focus: dot(sub([NEAR_X - 2 * CELL.h, 0, c.eye[2]], c.eye), c.fwd), aperture: 0.4 }; };

// ---- the quarter lamp, close (S05.6 arrives here; S06.1 holds it)
// Three-quarter, from the road side and ahead of its car, as Shot K looks at its own lamp, a little above the
// lantern: the lantern near the centre, sharp; its own car low in the frame in front of it with the lantern's line
// along its roof; the road and the lamps beyond soft. The pupil is that of a fast lens (DECLARED: T1.0).
const QH = lampHead(QUARTER_LAMP), QO = cellOff(LAMPS[QUARTER_LAMP].col, LAMPS[QUARTER_LAMP].row);
export const CLOSE = { eye: add(QO, [9.3, 9.0, 12.2]), target: add(QH, [0.4, -1.75, 0.2]), aperture: 0.07 };
export const closeCam = () => { const c = lookAt(CLOSE.eye, CLOSE.target); return { ...c, focus: dot(sub(QH, c.eye), c.fwd), aperture: CLOSE.aperture }; };

// ---- the camera of every instant (film seconds), S04.3 to S06.2
// times: { push: [t0, t1], back: [t0, t1] } from src/events.json (move-in-quarter, pull-back).
export function cameraAt(T, times) {
  const A = craneCam(), B = closeCam(), [p0, p1] = times.push, [b0, b1] = times.back;
  if (T <= p0) return A;
  if (T < p1) {
    // The approach: one rate in the world from first sight to contact, no ease and no hold (the editor's
    // approach-quarter-lamp). The lens travels a straight line over the ground; it comes down early, so that it
    // arrives level and does not swing up at the end; the head turns to the lamp over the first part of the way.
    const u = (T - p0) / (p1 - p0), e = mix(A.eye, B.eye, u);
    e[1] = B.eye[1] + (A.eye[1] - B.eye[1]) * Math.pow(1 - u, 1.7);
    const aim0 = add(A.eye, mul(A.fwd, A.focus)), tgt = mix(aim0, CLOSE.target, smooth(u / 0.55));
    const c = lookAt(e, tgt);
    return { ...c, focus: dot(sub(mix(aim0, QH, smooth(u / 0.55)), e), c.fwd), aperture: lerp(A.aperture, B.aperture, Math.pow(u, 0.5)) };
  }
  if (T <= b0) return B;
  // The step back: up and away, at one rate after a 12-frame ease (the editor's S06.2), to the head of the valley.
  const Hd = headCam(), tau = Math.min(T, b1) - b0, E = 0.5, s = (tau < E ? tau * tau / (2 * E) : tau - E / 2) / (b1 - b0 - E / 2);
  const e = mix(B.eye, Hd.eye, s), tgt = mix(CLOSE.target, add(Hd.eye, mul(Hd.fwd, Hd.focus)), smooth(s / 0.7));
  const c = lookAt(e, tgt);
  return { ...c, focus: dot(sub(mix(QH, add(Hd.eye, mul(Hd.fwd, Hd.focus)), smooth(s / 0.7)), e), c.fwd), aperture: lerp(B.aperture, Hd.aperture, smooth(s)) };
}

// ---- the lamps at every instant
// level(l, T): the brightness of lamp l, 1 = the opening light. hueMix(l, T): 0 the neutral lamp of Shot K, 1 its hue.
// Every count is truth/lights.mjs's; every time is src/events.json's.
export const EMBER = 0.012;                               // a lamp that is out keeps a coal in its glass (script rule 2); it lights nothing
export function makeLamps(events) {
  const pic = id => { const e = events.picture.find(p => p.id === id); if (!e) throw new Error('lot: src/events.json has no picture event ' + id); return e; };
  const groups = ['blue', 'orange', 'green', 'amber'].map(n => pic('group-lights-' + n)), strike = pic('gate-1-strike'), pulse = pic('blue-pulse');
  const stones = events.stone_clicks.map(s => s.f / FPS), you = pic('your-kerb'), rule = events.text.find(t => t.id === 'T08a');
  const push = pic('move-in-quarter'), back = pic('pull-back'), F = 1 / FPS;
  const times = { push: [push.f0 * F, push.f1 * F], back: [back.f0 * F, back.f1 * F], strike: [strike.f0 * F, strike.f1 * F], pulse: pulse.f * F, stones,
    you: [you.f0 * F, you.f1 * F], rule: [rule.f0 * F, rule.f1 * F], groups: groups.map(g => [g.f0 * F, g.f1 * F]) };
  const ph = l => [((l * 2654435761) >>> 0) / 4294967296, ((l * 40503 + 977) * 2246822519 >>> 0) / 4294967296];
  const goes = l => times.strike[0] + LAMPS[l].strike * 12 * F;                      // when lamp l starts to go out
  const hueMix = (l, T) => { const [a, b] = times.groups[LAMPS[l].kind]; const u = clamp((T - a) / (b - a)); return 1 - Math.pow(1 - u, 3); };
  function level(l, T) {
    const L = LAMPS[l], [p, q] = ph(l);
    let v = 1;
    if (L.lit < 1) { const u = clamp((T - goes(l)) / (8 * F)); v = 1 - (1 - Math.max(L.lit, EMBER)) * u * u * u; }
    if (pulse.lamps.includes(l)) { const d = T - times.pulse; if (d > 0 && d < 1.6) v *= 1 + 0.85 * (d < 0.125 ? smooth(d / 0.125) : Math.exp(-(d - 0.125) / 0.32)); }
    // breath: every lamp drifts a few percent, each at its own slow pace; the quarter lamp is less steady than the rest
    let b = 0.022 * Math.sin(2 * Math.PI * (0.083 * T + p)) + 0.012 * Math.sin(2 * Math.PI * (0.29 * T + q));
    if (L.quarter && T > times.strike[1]) b += 0.05 * Math.sin(2 * Math.PI * (1.7 * T + p)) * Math.sin(2 * Math.PI * (0.23 * T + q)) + 0.03 * Math.sin(2 * Math.PI * (3.1 * T));
    return v * (1 + b);
  }
  // the number of curbs lit on the frame at T (for the counter during the strike): a lamp counts until it is half gone
  const litCount = T => LAMPS.reduce((n, L, l) => n + (L.lit === 1 || T < goes(l) + 4 * F ? 1 : 0), 0);
  return { times, level, hueMix, litCount, goes };
}

// ---- the stones (script S04; events.json stones-laid, stone_clicks): twenty, on the boundary at the 85 mark
// (lot x 288, between columns 2 and 3: a hedge line), laid from the far row to the near one. Each is a block that
// stands in the hedge and above it.
export const STONE = { n: 20, lotX: (100 - BAR_PCT) * W / 100, w: 1.7, l: 2.0, h: 1.6 };
export const stoneAt = i => [FAR_X + (i + 0.5) * (NEAR_X - FAR_X) / STONE.n, 0, zOfLotX(STONE.lotX)];

// ---- the ten thousand on the lot (S06.2): light i lies on the ground of its own curb, where truth/lights.mjs lotXY(i)
// puts it in the plan of the lot (x across the columns, y down the rows), a hand above the road.
// It is off the lattice by a third of the pitch exactly as src/river/state.js has it (seeded streams 0 and 2), so the
// river's lights can start from these places.
export const lightWorld = i => { let [X, Y] = lotXY(i); X += (seeded(i, 0) - 0.5) * 0.7 * LOT.cellW / LOT.sub; Y += (seeded(i, 2) - 0.5) * 0.7 * LOT.cellH / LOT.sub;
  return [FAR_X + Y / H * (NEAR_X - FAR_X), 0.12, zOfLotX(X)]; };
// how far the lamps have given way to their lights at T (0 before the step back; 1 on its last frame)
export const resolved = (T, times) => { const [b0, b1] = times.back; return smooth((T - b0) / (b1 - b0) / 0.7 - 0.36); };
// the distance at which the far haze begins for a camera: just short of where its axis meets the ground
export const hazeFrom = cam => cam.fwd[1] < -0.02 ? Math.max(12, 0.83 * cam.eye[1] / -cam.fwd[1]) : 12;

export { CELL, LAMP, LAMPS, YOU_LAMP, QUARTER_LAMP, LOT, HYP };
