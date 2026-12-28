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
// degrees below the horizontal, from about 130 m up and 200 m back. Because there is no yaw, every row of lamps
// is level in the frame and evenly spaced; rows shrink with distance (the far row is about 0.77 of the near one).
// The streets run on for a hundred metres beyond the far row before the top of the frame, into the haze.
import { CELL, LAMP, CAR } from '../world/dims.js';
import { LAMPS, YOU_LAMP, QUARTER_LAMP, LOT, lotXY, u as seeded } from '../../truth/lights.mjs';
import { HYP, BAR_PCT, PRIOR_PCT, wholeCounts } from '../../truth/facts.mjs';

export const W = 1920, H = 804, FPS = 24;
export const SENSOR_W = 24.89, FOCAL = 35;
// a lens: tan of the half angles, focal length in mm and in design pixels
export const lens = mm => ({ tan: [SENSOR_W / (2 * mm), SENSOR_W / (2 * mm) * H / W], focal: mm, focalPx: mm / SENSOR_W * W });
export const TAN = lens(FOCAL).tan, FOCAL_PX = lens(FOCAL).focalPx;
export const TILT = 28;                                   // degrees below the horizontal on the frame the lift lands on
export const CREEP = 2.0;                                 // the crane goes on rising: degrees more by the time the lens leaves (S04.3 to S05.5)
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
function makeCam(eye, fwd, { focus, aperture = 0, upHint = [0, 1, 0], focal = FOCAL } = {}) {
  fwd = norm(fwd); const right = norm(cross(fwd, upHint)), up = cross(right, fwd), L = lens(focal);
  const cam = { eye, fwd, right, up, tan: L.tan, focal, focalPx: L.focalPx, focus: focus ?? 200, aperture };
  cam.project = p => { const q = sub(p, eye), z = dot(q, fwd); return [W / 2 * (1 + dot(q, right) / z / L.tan[0]), H / 2 * (1 - dot(q, up) / z / L.tan[1]), z]; };
  return cam;
}
export const lookAt = (eye, target, o) => makeCam(eye, sub(target, eye), o);
// EVERY CAMERA OF THIS UNIT LOOKS UP THE STREETS: no yaw and no roll, ever. It may only tilt: `pitch` degrees below
// the horizontal (negative: above it). So every row of lamps is level in every frame, and no move turns its head.
const tilted = deg => [-Math.cos(deg * R), -Math.sin(deg * R), 0];
export const pitched = (eye, deg, o) => makeCam(eye, tilted(deg), o);

// ---- the crane position
// A camera of the crane's family: looking up the streets, `tilt` degrees down, standing so that the lot's near edge is
// level across the frame at y = markY and `width` design pixels wide (1920: the widths are exact on it), whatever the tilt.
function over(tilt, markY, width, o) {
  const f = tilted(tilt), up = [-Math.sin(tilt * R), Math.cos(tilt * R), 0];
  const D = COLS * CELL.w * (W / width) / (2 * TAN[0]), k = (markY - H / 2) / (H / 2) * TAN[1] * D;      // depth of the marked row along the axis; how far below the axis it stands
  const M = [NEAR_X, 0, Z_LEFT - COLS * CELL.w / 2];
  return makeCam(add(add(M, mul(f, -D)), mul(up, k)), f, o);
}
// THE HOLD CREEPS (ruling 32: a living hold). From the first frame of S04.3 to the frame the lens leaves, the crane
// rises on an arc about the marked row: its tilt goes from TILT to TILT + CREEP at one rate (after a three-second
// ease), and it stands at every instant where the marked row is level at y = 670 and 1920 px wide. So the far rows
// climb the frame by about twenty-five pixels in seventy seconds, and the widths are exact on every frame, not only
// on the first. The cut to the tag and back (S05.1) does not stop it: the crane went on rising.
export const tiltAt = (T, times) => { if (!times || T === undefined) return TILT; const t0 = times.hold0, L = times.push[0] - t0, E = 3, x = clamp(T - t0, 0, L);
  return TILT + CREEP * (x < E ? x * x / (2 * E) : x - E / 2) / (L - E / 2); };
// Focus on the near row; the pupil is far larger than a 35 mm lens has (DECLARED: at 200 m a real lens holds
// everything sharp; here the far row is let go soft, by two or three pixels).
export const CRANE_APERTURE = 1.9;
const craneOf = tilt => { const c = over(tilt, MARK_Y, W); return { ...c, tilt, focus: dot(sub([NEAR_X - 0.6 * CELL.h, 0, c.eye[2]], c.eye), c.fwd), aperture: CRANE_APERTURE }; };
export const craneCam = (T, times) => craneOf(tiltAt(T, times));          // craneCam(): the frame the lift lands on
export const bakeCam = () => craneOf(TILT + CREEP / 2);                    // the hold is drawn once from the middle of the creep (lot.js)
// The head of the valley (S06.2 ends here, S06.3 leaves from here): the crane's own line of sight, higher and
// further back, a little steeper, the whole lot in the upper part of the frame. (The river unit's travel() is built on
// these three numbers: do not change them without the river lead.)
export const headCam = () => { const c = over(40, 470, 1400); return { ...c, focus: dot(sub([NEAR_X - 2 * CELL.h, 0, c.eye[2]], c.eye), c.fwd), aperture: 0.4 }; };

// ---- the quarter lamp
const QH = lampHead(QUARTER_LAMP), QO = cellOff(LAMPS[QUARTER_LAMP].col, LAMPS[QUARTER_LAMP].row);
// S05.6 ends here: the approach's last frame, at speed. 35 mm, over the street in front of the lamp's own car,
// looking up the street and ARRIVE.pitch degrees down, the lantern at (ARRIVE.sx, ARRIVE.sy) in the frame.
export const ARRIVE = { d: 46, pitch: 15, sx: 1150, sy: 330 };
export const arriveCam = () => { const f = tilted(ARRIVE.pitch), up = [-Math.sin(ARRIVE.pitch * R), Math.cos(ARRIVE.pitch * R), 0], rt = [0, 0, -1];
  const eye = add(add(add(QH, mul(f, -ARRIVE.d)), mul(rt, -(ARRIVE.sx - W / 2) / FOCAL_PX * ARRIVE.d)), mul(up, (ARRIVE.sy - H / 2) / FOCAL_PX * ARRIVE.d));
  return pitched(eye, ARRIVE.pitch, { focus: ARRIVE.d, aperture: 0.25 }); };
// S06.1: close on the quarter lamp, BY A CUT on the sequence line (the approach arrives at speed and the cut is the
// stop: the editor's "one rate, no ease, no hold"). A longer lens (DECLARED: CLOSE.focal mm, the one lens change of
// the unit), low over the road in front of the lamp's own car, on the approach's line of sight: the lantern's glass
// sharp in the upper third; the hatchback's roof across the foot of the frame against the lantern's pool, soft; the
// wet road beside it; one lit lantern of the same hue far beyond, out of focus, to say what a whole lamp is.
// The hold is not still: the lens goes on closing, CLOSE.zoom of the frame's width in the ten seconds.
export const CLOSE = { eye: add(QO, [21.0, 1.5, 2.7]), focal: 58, sy: 178, aperture: 0.085, zoom: 0.035, over: 1.05 };
const closePitch = (() => { const L = lens(CLOSE.focal), d = sub(QH, CLOSE.eye), el = Math.atan2(d[1], -d[0]); return -(el / R - Math.atan((H / 2 - CLOSE.sy) / L.focalPx) / R); })();
// u: 0 on the first frame of the hold, 1 on its last (the lens has closed by CLOSE.zoom); null: the frame the hold is drawn from (wider by CLOSE.over)
export const closeCam = (u = 0) => { const mm = u === null ? CLOSE.focal / CLOSE.over : CLOSE.focal * (1 + CLOSE.zoom * u);
  const c = pitched(CLOSE.eye, closePitch, { focal: mm, aperture: CLOSE.aperture }); return { ...c, focus: dot(sub(QH, c.eye), c.fwd) }; };
export const closeU = (T, times) => clamp((T - times.push[1]) / (times.back[0] - times.push[1]));

// ---- the camera of every instant (film seconds), S04.3 to S06.2
// times: from makeLamps(events).times (src/events.json: move-in-quarter, pull-back, the first group's light).
const pitchOf = c => Math.asin(-c.fwd[1]) / R;
export function cameraAt(T, times) {
  const [p0, p1] = times.push, [b0, b1] = times.back;
  if (T <= p0) return craneCam(T, times);
  if (T < p1) {
    // The approach: a straight line through the air at one rate from the crane position to arriveCam(), no ease and
    // no hold. The head does not turn; it lifts so that the lantern it is going to rides smoothly from where it
    // stood in the crane's frame to where it stands on the last frame, and is never out of the picture.
    const A = craneCam(p0, times), B = arriveCam(), u = (T - p0) / (p1 - p0), e = mix(A.eye, B.eye, u);
    const el = c => Math.atan2(c[1] - QH[1], c[0] - QH[0]) / R, ya = Math.tan((el(A.eye) - pitchOf(A)) * R), yb = Math.tan((el(B.eye) - pitchOf(B)) * R);
    const pitch = el(e) - Math.atan(lerp(ya, yb, smooth(u))) / R;
    return pitched(e, pitch, { focus: lerp(A.focus, B.focus, smooth(u / 0.8)), aperture: A.aperture * Math.pow(B.aperture / A.aperture, smooth(u / 0.8)) });
  }
  if (T <= b0) return closeCam(closeU(T, times));
  // The step back (S06.2): up and away. The lens keeps looking up the streets and only tilts; it leaves the lantern
  // at a rate that is even in the frame (the distance to the lantern grows by the same factor every second: the
  // editor's one rate, read in the picture, after a 12-frame ease) and comes to rest on the head of the valley
  // (eased over the last second: the river's first shot dissolves from a frame that stands). The lens opens back
  // to 35 mm in the first two seconds.
  const A = closeCam(1), Hd = headCam(), L = b1 - b0, tau = clamp(T - b0, 0, L), Ei = 0.5, Eo = 1.25, v = 1 / (L - (Ei + Eo) / 2);
  const s = tau < Ei ? v * tau * tau / (2 * Ei) : tau > L - Eo ? 1 - v * (L - tau) * (L - tau) / (2 * Eo) : v * (tau - Ei / 2);
  const a = sub(A.eye, QH), b = sub(Hd.eye, QH), da = Math.hypot(...a), db = Math.hypot(...b), d = da * Math.pow(db / da, s), w = (d - da) / (db - da);
  const dir = norm(mix(mul(a, 1 / da), mul(b, 1 / db), smooth(s / 0.8))), e = add(QH, mul(dir, d));
  const mm = A.focal * Math.pow(FOCAL / A.focal, smooth(tau / 2.0));
  const c = pitched(e, lerp(pitchOf(A), pitchOf(Hd), smooth(s / 0.85)), { focal: mm });
  const far = add(Hd.eye, mul(Hd.fwd, Hd.focus)), fp = mix(QH, far, smooth(s / 0.7));
  return { ...c, focus: Math.max(dot(sub(fp, e), c.fwd), 5), aperture: A.aperture * Math.pow(Hd.aperture / A.aperture, smooth(s / 0.6)) };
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
  const times = { hold0: groups[0].f0 * F, push: [push.f0 * F, push.f1 * F], back: [back.f0 * F, back.f1 * F], strike: [strike.f0 * F, strike.f1 * F], pulse: pulse.f * F, stones,
    you: [you.f0 * F, you.f1 * F], rule: [rule.f0 * F, rule.f1 * F], groups: groups.map(g => [g.f0 * F, g.f1 * F]) };
  const ph = l => [((l * 2654435761) >>> 0) / 4294967296, ((l * 40503 + 977) * 2246822519 >>> 0) / 4294967296];
  const goes = l => times.strike[0] + LAMPS[l].strike * 12 * F;                      // when lamp l starts to go out
  const hueMix = (l, T) => { const [a, b] = times.groups[LAMPS[l].kind]; const u = clamp((T - a) / (b - a)); return 1 - Math.pow(1 - u, 3); };
  const h3 = n => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  function gutter(T) {
    let g = 0;
    for (let k = Math.floor(T / 0.8) - 1; k <= Math.floor(T / 0.8); k++) { if (h3(k * 3 + 1) > 0.62) continue;
      const t0 = (k + 0.8 * h3(k * 3 + 2)) * 0.8, d = T - t0, deep = 0.45 + 0.25 * h3(k * 3 + 3), len = 0.10 + 0.22 * h3(k * 3 + 4);
      if (d < 0 || d > len + 0.5) continue;
      g += d < 0.04 ? -deep * d / 0.04 : d < len ? -deep * (0.85 + 0.15 * Math.cos(40 * d)) : (-deep * Math.exp(-(d - len) / 0.05) + 0.34 * Math.exp(-(d - len) / 0.16) * (1 - Math.exp(-(d - len) / 0.03))); }
    return Math.max(g, -0.75);
  }
  function level(l, T) {
    const L = LAMPS[l], [p, q] = ph(l);
    let v = 1;
    if (L.lit < 1) { const u = clamp((T - goes(l)) / (8 * F)); v = 1 - (1 - Math.max(L.lit, EMBER)) * u * u * u; }
    if (pulse.lamps.includes(l)) { const d = T - times.pulse; if (d > 0 && d < 1.6) v *= 1 + 0.85 * (d < 0.125 ? smooth(d / 0.125) : Math.exp(-(d - 0.125) / 0.32)); }
    // breath: every lamp drifts by six to nine percent, each at its own slow pace (a living hold: ruling 32)
    let b = 0.055 * Math.sin(2 * Math.PI * (0.11 * T + p)) + 0.032 * Math.sin(2 * Math.PI * (0.37 * T + q));
    // the lamp at a quarter is not steady: it gutters. Every 0.8 s it may sink by a half to two thirds for a few
    // frames (to nearly out) and catch again too bright, at moments of its own (seeded), with a fast small tremor between.
    if (L.quarter && T > times.strike[1]) b = gutter(T) + 0.035 * Math.sin(2 * Math.PI * (5.3 * T + p)) * Math.sin(2 * Math.PI * (0.61 * T + q));
    return v * (1 + b);
  }
  // the number of curbs lit on the frame at T (for the counter during the strike): a lamp counts until it is half gone
  const litCount = T => LAMPS.reduce((n, L, l) => n + (L.lit === 1 || T < goes(l) + 4 * F ? 1 : 0), 0);
  return { times, level, hueMix, litCount, goes, gutter };
}

// ---- the stones (script S04; events.json stones-laid, stone_clicks). THE BAR IS ONE NUMBER AND TWO LINES (the owner's
// note D3-5 on draft 3: one line, for walking away only, gave the ending away). What the lines measure is where the
// blue group's edge (the boundary between the sound cars and the three kinds of wrong: lot x = the sound share times
// the lot's width, 1056 at the start) would have to stand for an action to pass the bar:
//   line 0, to WALK AWAY: the walk-away share reaches the bar when the sound share has fallen to 100 - bar, so the
//           edge stands at lot x (100 - BAR_PCT) / 100 of the width: 288, a hedge line three columns in from the blue side;
//   line 1, to BUY: the sound share reaches the bar when the edge stands at lot x BAR_PCT / 100 of the width: 1632, the
//           same measure from the other side, a hedge line three columns in from the amber side.
// Twenty stones to a line, laid together stone for stone on the same clicks from the far row to the near one. Each
// is a block that stands in the hedge and above it. Between the lines: keep looking.
export const STONE = { n: 20, lotX: (100 - BAR_PCT) * W / 100, buyX: BAR_PCT * W / 100, w: 1.7, l: 2.0, h: 1.6 };
export const STONE_LINES = [{ act: 'walk', lotX: STONE.lotX }, { act: 'buy', lotX: STONE.buyX }];
export const stoneAt = (i, line = 0) => [FAR_X + (i + 0.5) * (NEAR_X - FAR_X) / STONE.n, 0, zOfLotX(STONE_LINES[line].lotX)];

// ---- "one of these curbs, with no way of knowing which" (S04.3, events.json your-kerb; the owner's notes D3-4 on
// draft 3: the frame sat on one blue curb, which says you are at a sound car; and on draft 4: eight landings in three
// seconds only flickered). The frame HOPS, slowly enough to be read: HOP.landings curbs, each held HOP.hold frames
// (0.54 s), with HOP.air frame between two of them on which the one frame is seen half way across. There is never
// more than one frame in the picture: no fade, no trail (it is cut on, and it leaves its last curb as it left the
// others: one frame in the air, then gone; the last curb is held no longer than any other).
// The kinds: every kind is landed on once, and the landings left over go by truth's priors (truth's rule for whole
// numbers), which with five landings is one more blue: 2, 1, 1, 1. It comes in on the curb the lift rose from (blue);
// the blues are spread evenly and the last landing is not blue.
export const HOP = { landings: 5, hold: 13, air: 1 };
export const HOP_STROKE = 2.75;                           // design px: the frame's line (it was 1.5 and did not register at half size)
export function makeHop(times) {
  const n = HOP.landings, K = HYP.length, extra = wholeCounts(PRIOR_PCT.map(p => p * (n - K) / 100), n - K), want = extra.map(x => x + 1);
  const k0 = LAMPS[YOU_LAMP].kind, kinds = new Array(n).fill(-1), others = [];
  for (let j = 0; j < want[k0]; j++) kinds[Math.floor(j * (n - 1) / want[k0])] = k0;                // the first kind: from the first landing, spread evenly, never the last
  want.forEach((w, k) => { if (k !== k0) for (let j = 0; j < w; j++) others.push(k); });
  for (let s = 0, j = 0; s < n; s++) if (kinds[s] < 0) kinds[s] = others[j++];
  const h = l => ((l * 2654435761) >>> 0) / 4294967296, stops = [YOU_LAMP];
  const pick = (kind, s) => { const prev = LAMPS[stops[s - 1]];      // a curb of that kind not yet visited, inside the picture's sides, in another row and at least two streets off (a hop is seen), by a seeded order
    const free = LAMPS.filter(L => L.kind === kind && !stops.includes(L.lamp) && !(L.row === ROWS - 1 && (L.col === 0 || L.col === COLS - 1))), far =      // (not the two near corners of the lot: the frame's corner would touch the side of the picture)
    free.filter(L => L.row !== prev.row && Math.abs(L.col - prev.col) >= 2);
    return (far.length ? far : free).sort((a, b) => h(b.lamp * 7 + s) - h(a.lamp * 7 + s))[0].lamp; };
  for (let s = 1; s < n; s++) stops.push(pick(kinds[s], s));
  const bound = pick(k0, n);                                                                        // where it is bound when it leaves its last curb (it never lands there)
  const f0 = Math.round(times.you[0] * FPS), per = HOP.hold + HOP.air, frames = n * per;
  if (f0 + frames > Math.round(times.you[1] * FPS)) throw new Error('lot: the hop does not fit events.json your-kerb');
  /** The one frame at T, or null when there is none: { from, to: lamps; u: 0 on the curb `from`, else how far across to `to`; off: the cell offset to draw it at (cellOff's) } */
  function at(T) {
    const f = Math.floor(T * FPS + 1e-6) - f0; if (f < 0 || f >= frames) return null;
    const k = Math.floor(f / per), r = f - k * per; if (k === n - 1 && r >= HOP.hold) return null;   // it goes out on its last curb: no frame in the air over another colour
    const from = stops[k], to = k + 1 < n ? stops[k + 1] : bound, u = r < HOP.hold ? 0 : (r - HOP.hold + 1) / (HOP.air + 1);
    const a = cellOff(LAMPS[from].col, LAMPS[from].row), b = cellOff(LAMPS[to].col, LAMPS[to].row);
    return { from, to, u, off: mix(a, b, u) };
  }
  return { stops, bound, want, kinds, at, f0, frames, rate: FPS / per };
}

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
