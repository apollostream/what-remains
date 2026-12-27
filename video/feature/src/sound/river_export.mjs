// river_export.mjs : what the sound needs from the picture, read from the picture's own state (read-only).
//   node src/sound/river_export.mjs      -> out/sound/river_track.json
// Per frame, from the lift to the end of S09: the frame's light, the strand edges, the exposure gain, the lamps'
// resolve, the three white turns, and the travelling camera of ruling 32: its height over the water, its pitch,
// which way it looks, the valley Y on its marked row, and where the line of stones crosses that row on screen. Per event: when each lamp goes out, when and where each light stops
// against the paper (gate 2) and the steel (gate 3), and every touch of the few lights that tick against the steel
// before they find the slit.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { makeRiver } from '../river/state.js';
import { LIGHTS, LAMPS } from '../../truth/lights.mjs';
const root = new URL('../../', import.meta.url);
const events = JSON.parse(readFileSync(new URL('src/events.json', root)));
const river = makeRiver(events), N = river.N, FPS = 24;
const pic = Object.fromEntries(events.picture.map(e => [e.id, e]));
const r3 = x => Math.round(x * 1000) / 1000;

const frames = [];
const F0 = pic['lift'].f0, F1 = events.shots.find(s => s.id === 'S09.6').f1, run = pic['lights-let-go'];
for (let f = F0; f <= F1; f++) {
  const t = f / FPS, s = river.state(t), v = s.view, trav = t >= run.t0;
  const ms = trav ? v.markScale : 1, my = trav ? s.markY : v.cy;
  // on the marked row a valley X stands at 960 + (X - cx) * markScale design px; the strand edges and the stones as the lens has them there
  const sx = X => r3(960 + (X - v.cx) * ms);
  frames.push([f, r3(s.light), s.lit, ...s.edges.slice(1, 4).map(r3), r3(s.exposure), r3(s.resolve), ...s.white.slice(1).map(r3), r3(v.zoom), r3(v.cx), r3(v.cy), r3(s.runU), r3(s.flow), r3(s.bloom), r3(v.descent),
    r3(trav ? v.height : 0), r3(v.theta * 180 / Math.PI), trav ? v.sig : 0, r3(my), r3(ms), sx(river.barX(my)), sx(river.edge(my, 0)), ...s.edges.slice(1, 4).map(sx), sx(river.edge(my, 4)), r3(s.packTop)]);
}

// stops: scan finely through each contact, note the first sample at which a light reads stopped, and where it lies
const buf = new Float32Array(N * 8), STEP = 1 / 240;
function scan(t0, t1, g) {
  const seen = new Uint8Array(N), out = [], Y = new Map();
  river.lights(t0 - STEP, buf); for (let i = 0; i < N; i++) if (buf[i * 8 + 7] === 1) seen[i] = 1;
  const watch = []; for (let i = 0; i < N; i++) if (LIGHTS.gates[i] === g - 1 && !seen[i]) watch.push(i);
  const ys = watch.map(() => []);
  for (let t = t0; t <= t1; t += STEP) {
    river.lights(t, buf);
    watch.forEach((i, n) => { const o = i * 8; ys[n].push(buf[o + 1]);
      if (!seen[i] && buf[o + 7] === 1) { seen[i] = 1; out.push({ i, kind: LIGHTS.kind[i], t: r3(t), x: r3(buf[o]) }); } });
  }
  return { out, watch, ys };
}
const c2 = pic['gate-2-contact'], c3 = pic['gate-3-contact'];
const g2 = scan(c2.t0 - 0.5, c2.t1 + 1.5, 2), g3 = scan(c3.t0 - 0.5, c3.t1 + 6.5, 3);
// ticks: a few of the blue lights that will pass the door meet the steel beside the slit first: they touch it, back
// off, touch again, and then find the slit (src/river/state.js, round two). A touch is a moment at which such a
// light's Y turns back within a pixel of the door's face. Lights that go straight through never turn back.
const ticks = [];
{ const GY = river.GATE_Y[3], through = []; for (let i = 0; i < N; i++) if (LIGHTS.kind[i] === 0 && LIGHTS.gates[i] === 3) through.push(i);
  const ys = through.map(() => []), xs = through.map(() => []), t0 = c3.t0 - 0.5, t1 = c3.t1 + 8;
  for (let t = t0; t <= t1; t += STEP) { river.lights(t, buf); through.forEach((i, n) => { ys[n].push(buf[i * 8 + 1]); xs[n].push(buf[i * 8]); }); }
  through.forEach((i, n) => { const y = ys[n];
    for (let j = 1; j < y.length - 1; j++) if (y[j] >= y[j - 1] && y[j] > y[j + 1] && Math.abs(y[j] - (GY - 2.5)) < 1.0) ticks.push({ i, t: r3(t0 + j * STEP), x: r3(xs[n][j]) }); });
}
ticks.sort((a, b) => a.t - b.t);
const lampsOut = LAMPS.filter(l => l.lit < 1).map(l => ({ lamp: l.lamp, col: l.col, row: l.row, kind: l.kind, cx: l.cx, cy: l.cy, lit: l.lit,
  t: r3(pic['gate-1-strike'].t0 + l.strike * 12 / FPS) })).sort((a, b) => a.t - b.t);
const out = { about: 'Written by src/sound/river_export.mjs from src/river/state.js and src/events.json. Do not edit.',
  columns: ['f', 'light', 'lit', 'edge1', 'edge2', 'edge3', 'exposure', 'resolve', 'white1', 'white2', 'white3', 'zoom', 'cx', 'cy', 'runU', 'flow', 'bloom', 'descent',
    'height', 'pitch', 'sig', 'markY', 'markScale', 'sxBar', 'sx0', 'sx1', 'sx2', 'sx3', 'sx4', 'packTop'], gateY: river.GATE_Y, stonePitch: 40.2,
  frames, lampsOut, paper: g2.out, steel: g3.out.filter(s => s.t <= c3.t1 + 0.5), ticks };
mkdirSync(new URL('out/sound/', root), { recursive: true });
writeFileSync(new URL('out/sound/river_track.json', root), JSON.stringify(out));
console.log('frames', frames.length, 'lampsOut', lampsOut.length, 'paper', out.paper.length, 'steel', out.steel.length, 'ticks', ticks.length, ticks.map(t => t.t + '@' + Math.round(t.x)).join(' '));
console.log('paper t', out.paper[0].t, out.paper.at(-1).t, 'steel t', out.steel[0].t, out.steel.at(-1).t);
