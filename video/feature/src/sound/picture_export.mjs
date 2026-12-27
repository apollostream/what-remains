// picture_export.mjs : what the sound needs from the pictures that are not the river (read-only).
//   node src/sound/picture_export.mjs      -> out/sound/picture_track.json
// The lot is a place now (ruling 32): the sound stands where the lens stands. Per frame, from the lift to the
// lights letting go: the lens (eye, forward, right) from the kerb lead's arm (src/scenes/kA_lift.js, whose formula
// is repeated here because that scene only loads in the render page) and the lot unit's cameraAt (src/lot/geom.js).
// Per lamp: where its head is, when it comes on in the lift, when it goes out. The stones' places. The hundred
// endings: when each tile stops and where it stands. The walker's footfalls. The tag's one tick.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as G from '../lot/geom.js';
import { ENDINGS, LAMPS, YOU_LAMP, QUARTER_LAMP } from '../../truth/lights.mjs';
import { SHOT_K_EYE, SHOT_K_TARGET } from './shotk.mjs';
const root = new URL('../../', import.meta.url);
const events = JSON.parse(readFileSync(new URL('src/events.json', root)));
const pic = Object.fromEntries(events.picture.map(e => [e.id, e])), FPS = 24;
const r3 = x => Math.round(x * 1000) / 1000, r4 = x => Math.round(x * 1e4) / 1e4;
const src = p => readFileSync(new URL(p, root), 'utf8');
const num = (text, re, what) => { const m = text.match(re); if (!m) throw new Error('picture_export: cannot read ' + what); return m.slice(1).map(Number); };

// ---- the lift (kA_lift.js): an arm about a point, from Shot K's lens to the crane position
const lift = pic['lift'], T0 = lift.f0 / FPS, T1 = lift.f1 / FPS;
const kl = src('src/scenes/kA_lift.js');
const [EASE] = num(kl, /const EASE = ([\d.]+)/, 'EASE'), [BOOM, HEAD] = num(kl, /const BOOM = ([\d.]+), HEAD = ([\d.]+)/, 'BOOM, HEAD');
const [ON0, ON1, WARM, STOPS] = num(kl, /const LAMPS_ON = \[([\d.]+), ([\d.]+)\], WARM = ([\d.]+), STOPS = ([\d.]+)/, 'LAMPS_ON');
const v = { add: (a, b) => a.map((x, i) => x + b[i]), sub: (a, b) => a.map((x, i) => x - b[i]), scale: (a, k) => a.map(x => x * k), len: a => Math.hypot(...a),
  mix: (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
const crane = G.craneCam(), s1 = crane.eye[1] / -crane.fwd[1], P1 = v.add(crane.eye, v.scale(crane.fwd, s1)), d1 = s1, phi1 = G.TILT * Math.PI / 180;
const o = v.sub(SHOT_K_EYE, SHOT_K_TARGET), d0 = v.len(o), phi0 = Math.asin(o[1] / d0), th0 = Math.atan2(o[2], o[0]);
const arm = (target, d, phi, th) => { const cp = Math.cos(phi), sp = Math.sin(phi), ct = Math.cos(th), st = Math.sin(th), fwd = [-cp * ct, -sp, -cp * st], up = [-sp * ct, cp, -sp * st];
  return { eye: v.add(target, [d * cp * ct, d * sp, d * cp * st]), fwd, right: v.cross(fwd, up) }; };
const progress = t => { const Dn = T1 - T0, x = Math.min(Math.max(t - T0, 0), Dn), w = 1 / (Dn - EASE);
  return x < EASE ? w * x * x / (2 * EASE) : x > Dn - EASE ? 1 - w * (Dn - x) * (Dn - x) / (2 * EASE) : w * (x - EASE / 2); };
const early = (U, k) => 1 - Math.pow(1 - U, k);
function liftCam(t) {
  const U = progress(t), d = d0 * Math.pow(d1 / d0, U), w = (d - d0) / (d1 - d0);
  return arm(v.mix(SHOT_K_TARGET, P1, w), d, phi0 + (phi1 - phi0) * early(U, BOOM), th0 * (1 - early(U, HEAD)));
}
{ const a = liftCam(T1), e = Math.max(...a.eye.map((x, i) => Math.abs(x - crane.eye[i])), ...a.fwd.map((x, i) => 300 * Math.abs(x - crane.fwd[i])));
  if (e > 1e-3) throw new Error('picture_export: the lift does not land on the crane position (' + e + ')'); }
const h1 = l => ((Math.imul(l + 17, 2654435761) >>> 0) / 4294967296);
const lampOnAt = l => l === YOU_LAMP ? T0 : T0 + ON0 + (ON1 - ON0) * h1(l);          // each of the others starts at its own moment and warms up over WARM s

// ---- the lot (geom.js): crane, the approach to the quarter lamp, the close view, the step back
const lamps = G.makeLamps(events), times = lamps.times;
const run = pic['lights-let-go'];
const frames = [];
for (let f = lift.f0; f <= run.f0; f++) {
  const t = f / FPS, c = t < T1 ? liftCam(t) : G.cameraAt(t, times);
  frames.push([f, ...c.eye.map(r3), ...c.fwd.map(r4), ...c.right.map(r4), r4(G.resolved(t, times))]);
}
const lampList = LAMPS.map((L, l) => ({ lamp: l, col: L.col, row: L.row, kind: L.kind, lit: L.lit, quarter: !!L.quarter, head: G.lampHead(l).map(r3), on: r3(lampOnAt(l)), goes: L.lit < 1 ? r3(lamps.goes(l)) : null,
  craneX: r3(crane.project(G.lampHead(l))[0]) }));
const stones = Array.from({ length: G.STONE.n }, (_, i) => G.stoneAt(i).map(r3));

// ---- the hundred endings (bC_endings.js): each stopped tile's own instant, and where it stands on the wall
const be = src('src/scenes/bC_endings.js');
const [SETN, SETD] = num(be, /SETTLE = (\d+) \/ (\d+)/, 'SETTLE'), [NSTEP] = num(be, /const NSTEP = (\d+)/, 'NSTEP'), [OPEN_TILE] = num(be, /OPEN_TILE = (\d+)/, 'OPEN_TILE');
const ts = pic['tiles-stop'], STOP_SPAN = ts.t1 - ts.t0 - SETN / SETD;
const tiles = ENDINGS.tiles.map(t => ({ tile: t.tile, col: t.col, row: t.row, kind: t.kind, warm: !!t.warm, t: t.warm ? null : r3(ts.t0 + Math.round(t.stop * STOP_SPAN * FPS) / FPS) }));
const walk = pic['shadow-walks'], STEP_T = (walk.t1 - walk.t0) / NSTEP;
const footfalls = Array.from({ length: NSTEP + 1 }, (_, n) => r3(walk.t1 - (NSTEP - n) * STEP_T));

// ---- the tag (bB_tag.js): it meets the glass once
const [tn, td] = num(src('src/scenes/bB_tag.js'), /T_TICK = (\d+) \/ (\d+)/, 'T_TICK');

const out = { about: 'Written by src/sound/picture_export.mjs from src/lot/geom.js, src/scenes/kA_lift.js, bC_endings.js, bB_tag.js, truth/lights.mjs and src/events.json. Do not edit.',
  columns: ['f', 'ex', 'ey', 'ez', 'fx', 'fy', 'fz', 'rx', 'ry', 'rz', 'resolved'], frames, lamps: lampList, stones, tan: G.TAN, you: YOU_LAMP, quarter: QUARTER_LAMP,
  crane: { eye: crane.eye.map(r3), fwd: crane.fwd.map(r4), right: crane.right.map(r4) },
  tiles, openTile: OPEN_TILE, tileW: ENDINGS.tileW, tileH: ENDINGS.tileH, footfalls, stepT: r4(STEP_T), tagTickLocal: r4(tn / td) };
mkdirSync(new URL('out/sound/', root), { recursive: true });
writeFileSync(new URL('out/sound/picture_track.json', root), JSON.stringify(out));
const dist = (c, p) => Math.hypot(...v.sub(p, c));
const dq = t => { const fr = frames.find(r => r[0] === Math.round(t * FPS)); return dist(fr.slice(1, 4), G.lampHead(QUARTER_LAMP)); };
console.log('lot frames', frames.length, 'crane eye', crane.eye.map(r3).join(' '), 'lamp distances at the crane', r3(Math.min(...lampList.map(l => dist(crane.eye, l.head)))), 'to', r3(Math.max(...lampList.map(l => dist(crane.eye, l.head)))));
console.log('Shot K lens to its lamp', r3(dist(SHOT_K_EYE, G.lampHead(YOU_LAMP))), 'm; close on the quarter lamp', r3(dq(times.push[1])), 'm');
console.log('tiles stopped', tiles.filter(t => !t.warm).length, 'from', Math.min(...tiles.filter(t => !t.warm).map(t => t.t)), 'to', Math.max(...tiles.filter(t => !t.warm).map(t => t.t)), '; open tile', OPEN_TILE, tiles[OPEN_TILE].col, tiles[OPEN_TILE].row,
  '; footfalls', footfalls.length, footfalls[0], footfalls.at(-1), 'every', r3(STEP_T), '; tag tick local', r4(tn / td));
