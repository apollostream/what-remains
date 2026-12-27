// lot_hundred.js : the hundred curbs as a place (ruling 32). S04.3 to S06.2: the cut list's shots of the lot team.
// Local time IS film time (register with offset = start): one take, from the frame the lift lands on to the frame
// the lights let go. The place, the cameras and the lamps of every instant are src/lot/geom.js; the picture is
// src/lot/lot.js (the kerb world itself, once for the whole frame). Every time is read from src/events.json and
// every count from truth/lights.mjs; nothing is typed here.
//
//   to move-in-quarter    the crane position, standing still: the layers are drawn once and each frame is those
//                          layers times the lamps of that instant (colour by group, the strike, the pulse, breath),
//                          with air that drifts through the cones, pools that stir, the stones, the far haze.
//   move-in-quarter        the approach to the quarter lamp at one rate: drawn through the camera of every instant
//                          of the open shutter.
//   to pull-back           close on the quarter lamp: two pictures drawn once (everything but that lamp; that lamp
//                          alone), added with the lamp's unsteady level.
//   pull-back              the step back to the head of the valley; each lit lamp gives way to its hundred lights.
// Before this scene's first shot (the lift's last seconds) it draws the crane position with every lamp neutral:
// the kerb lead's lift lands on ctx.renderScene('lot_hundred', T, { type: false }).
//   opts.type false: no type.   opts.samples: { bake, air, close, live } (for looking; the defaults are the film's).
import { makeStandin } from '../lot/type_standin.js';
import { createLot } from '../lot/lot.js';
import * as G from '../lot/geom.js';
import { LAMPS, QUARTER_LAMP, YOU_LAMP, LIGHTS } from '../../truth/lights.mjs';
import { HYP, PRIOR_PCT } from '../../truth/facts.mjs';
export const id = 'lot_hundred';
export const duration = 660;
export const LAMP_Y = 300;                    // the luminance of every lamp, neutral or in its hue: Shot K's lantern (rigs.js DUSK)
const COAL = 0.09;                             // a coal: this much of a lit lamp's glass
let coals, tenK, lot, lamps, events, white, hue, M, ease, Kit = null, Standin = null;
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
export async function init(ctx) {
  lot = await createLot(ctx);
  events = await (await fetch(new URL('../events.json', import.meta.url))).json();
  lamps = G.makeLamps(events); M = ctx.math; ease = ctx.ease;
  // The film's type is the kit's (ruling 17). If the kit cannot be loaded against this events.json the scene still draws
  // its picture, says so, and sets no type; opts.standin (for looking only) shows where the kit's texts will stand.
  try { Kit = await import('../type/type.js'); } catch (e) { console.warn('lot_hundred: the type kit did not load (' + e.message + '): no type is set over the lot'); }
  Standin = makeStandin(events);
  const unit = c => c.map(x => x * LAMP_Y / lum(c));
  coals = ctx.sprites(LAMPS.length); tenK = ctx.sprites(LIGHTS.n);
  white = unit(lot.rigs.DUSK.lampCol); hue = HYP.map(h => unit(ctx.sceneFor(h.colour)));
}
// the hundred lamp colours at T. sel: l => multiplier (to draw some lamps only); steady: without breath
function stateAt(T, sel = null, fixed = null) {
  const d = new Float32Array(G.COLS * G.ROWS * 4);
  for (let l = 0; l < LAMPS.length; l++) {
    const k = LAMPS[l].kind, m = lamps.hueMix(l, T), v = (fixed ? fixed(l) : lamps.level(l, T)) * (sel ? sel(l) : 1);
    for (let i = 0; i < 3; i++) d[l * 4 + i] = (white[i] + (hue[k][i] - white[i]) * m) * v;
    d[l * 4 + 3] = Math.max(v, COAL) / Math.max(v, 1e-4);                     // the glass of a lamp that is out stays a coal (live pictures; the baked crane position lays coals as lights)
  }
  return d;
}
const samplesOf = (ctx, opts) => ({ ...(ctx.scale < 1 ? { bake: 12, air: 8, close: 24, live: 6 } : { bake: 24, air: 12, close: 48, live: 12 }), ...(opts.samples || {}) });
const stonesOf = () => ({ t0: lamps.times.stones[0], dt: (lamps.times.stones.at(-1) - lamps.times.stones[0]) / (lamps.times.stones.length - 1), n: lamps.times.stones.length });
// the lot falls back under the rule (script S04 item 5), by the rule's own fade
const dimAt = T => { const [a, b] = lamps.times.rule; return T < a - 1 || T >= b ? 1 : 1 - 0.45 * M.smoothstep(a - 1, a + 0.5, T); };

// THE DOME IS RIDDEN (declared). From the crane the wet lot sends up enough of the dusk for a car under a dead lamp to
// be a car; among the lamps the same dome would be a grey day. It comes down by SKY_CLOSE as the lens comes down
// (evenly in stops along the approach) and goes back up with the step back. The lamps, and the exposure, never change.
const SKY_CLOSE = 0.15;
function rigAt(T) {
  const [p0, p1] = lamps.times.push, [b0, b1] = lamps.times.back, R = lot.RIG;
  const u = T <= p0 ? 0 : T < p1 ? (T - p0) / (p1 - p0) : T <= b0 ? 1 : 1 - M.smoothstep(b0, b1, T), k = Math.pow(SKY_CLOSE, u);
  return k === 1 ? R : { ...R, skyZen: R.skyZen.map(x => x * k), skyHor: R.skyHor.map(x => x * k), skyGlow: R.skyGlow.map(x => x * k) };
}
export function draw(ctx, t, opts) {
  const T = t, tm = lamps.times, N = samplesOf(ctx, opts), cam = G.cameraAt(T, tm), [p0, p1] = tm.push, [b0, b1] = tm.back, F = 1 / 24;
  if (T < p0 - 1e-6) {                                                        // the crane position
    const L = lot.bake(ctx, 'crane', G.craneCam(), { samples: N.bake, air: N.air });
    lot.setState(stateAt(T));
    lot.comp(ctx, L, { cam: L.cam, T, life: 1 - M.smoothstep(p0 - 2.5, p0 - 0.25, T), dim: dimAt(T), stones: stonesOf() });   // the air settles before the lens moves: a drawn frame has no drift to carry on
    // the coals: each lamp that has gone out keeps one in its glass, in its hue
    let n = 0; const ec = M.camera({ eye: L.cam.eye, target: M.v3.add(L.cam.eye, L.cam.fwd), focal: G.FOCAL });
    for (let l = 0; l < LAMPS.length; l++) { const v = lamps.level(l, T); if (LAMPS[l].lit === 1 || v > 0.5) continue;
      const h = G.lampHead(l), c = hue[LAMPS[l].kind], k = lot.RIG.lampHead * COAL * (1 - v / 0.5) * (LAMPS[l].quarter ? 0 : 1);
      coals.data.set([h[0], h[1] - 0.05, h[2] - 0.03, 0.62, c[0], c[1], c[2], k * 2.2], n * 8); n++; }
    if (n) coals.draw(n, { cam: ec, minPx: 3 });
    return;
  }
  if (T >= p1 - 1e-6 && T <= b0 + 1e-6) {                                     // close on the quarter lamp
    const c = G.closeCam(), steady = l => { const L = LAMPS[l]; return L.lit === 1 ? 1 : Math.max(L.lit, G.EMBER); };
    lot.setState(stateAt(T, l => l === QUARTER_LAMP ? 0 : 1, steady));
    const A = bakeFull(ctx, 'closeA', c, N.close, rigAt(T));
    lot.setState(stateAt(T, l => l === QUARTER_LAMP ? 1 : 0, () => 1));
    const B = bakeFull(ctx, 'closeQ', c, N.close, { ...rigAt(T), skyZen: [0, 0, 0], skyHor: [0, 0, 0], skyGlow: [0, 0, 0] });
    const tmp = ctx.temp();
    ctx.clear([0, 0, 0, 0], tmp);
    ctx.blit(A.tex, { target: tmp }); const q = lamps.level(QUARTER_LAMP, T);
    ctx.blit(B.tex, { target: tmp, mul: [q, q, q, 1], blend: 'add' });
    lot.comp(ctx, tmp, { cam: c, T, life: 0, stones: stonesOf() });
    return;
  }
  // a moving lens: the picture through the camera of every instant of the shutter
  const res = G.resolved(T, tm);                                              // S06.2: each lamp gives way to its hundred lights
  lot.setState(stateAt(T, res > 0 ? () => 1 - 0.88 * res : null));
  const rig = rigAt(T);
  const tmp = ctx.temp(); ctx.clear([0, 0, 0, 0], tmp);
  ctx.into(tmp, () => lot.live(ctx, { cam, rig, motion: s => G.cameraAt(T + s / 48, tm), t: T, samples: N.live, seed: Math.round(T * 24) }));
  lot.comp(ctx, tmp, { cam, T, life: 0, stones: stonesOf() });
  if (res > 0) {
    // the ten thousand, where truth/lights.mjs puts each in its curb: 3,725 lit in their hues, the rest coals
    const ec = M.camera({ eye: cam.eye, target: M.v3.add(cam.eye, cam.fwd), focal: G.FOCAL }), tr = d => Math.exp(-0.0075 * Math.max(d - G.hazeFrom(cam), 0));
    for (let i = 0; i < LIGHTS.n; i++) { const p = G.lightWorld(i), c = hue[LIGHTS.kind[i]], on = LIGHTS.gates[i] >= 1;
      const k = res * (on ? 0.0040 : 0.00028) * tr(Math.hypot(p[0] - cam.eye[0], p[1] - cam.eye[1], p[2] - cam.eye[2]));
      tenK.data.set([p[0], p[1], p[2], on ? 0.62 : 0.5, c[0], c[1], c[2], k], i * 8); }
    tenK.draw(LIGHTS.n, { cam: ec, minPx: 2.2 });
  }
}
const fulls = new Map();
function bakeFull(ctx, key, cam, samples, rig) {
  const k = key + ':' + ctx.W + ':' + samples;
  if (!fulls.has(k)) { const tg = ctx.target(ctx.W, ctx.H); ctx.clear([0, 0, 0, 0], tg); ctx.into(tg, () => lot.live(ctx, { cam, rig, t: 5, samples, seed: 0 })); fulls.set(k, tg); }
  return fulls.get(k);
}

// ---- type: every text of S04 and S05 over the lot, from the kit, placed clear of the lamps.
// The counts and the plate stand in the dark beyond the far row, each over its own group as the far row has it; the
// names stand under the counts; the tag, the counter and the figure 30 stand in the road this side of the marked row.
const TX = id => events.text.find(e => e.id === id);
export function type(ctx, g, T, opts) {
  const Type = Kit || (opts.standin ? Standin : null);
  if (opts.type === false || !Type) return;
  const tm = lamps.times, cam = G.craneCam();
  counter(Type, ctx, g, T);
  // "30": eleven of thirty-seven, at the blue group's edge on the marked row (events.json T41), in the readout's own style.
  // It stands where it stood in the frame while the lens begins to move (a figure, not a thing on the lot).
  const e = TX('T41');
  if (e) { const f = Type.fade(T, e.f0 / 24, e.f1 / 24);
    if (f.a > 0) Type.mono(g, e.string, Math.round(PRIOR_PCT[0] * 19.2) + 16, 748 + f.rise, Type.SIZE.line, { colour: Type.C.hue[0], alpha: f.a, track: -0.02, weight: 500, halo: 0.9 }); }
  if (T >= tm.push[0]) return;
  const far = c => cam.project([G.FAR_X, 0, G.zOfLotX(c * 96)]), yFar = far(0)[1];
  const edges = [0, 11, 15, 18, 20], x = [0, 1, 2, 3].map(i => Math.round((far(edges[i])[0] + far(edges[i + 1])[0]) / 2));
  Type.groupLabels(ctx, g, T, { x, yCount: Math.round(yFar - 150), yName: Math.round(yFar - 92) });
  Type.plate(ctx, g, T, { x, y: Math.round(yFar - 120) });
  Type.stonesTag(ctx, g, T, {});
  Type.rule(ctx, g, T, { y: [Math.round(yFar - 150), Math.round(yFar - 62)], dim: 0, halo: 0.5 });
  // your curb: a thin ink frame round the cell the lift rose from (events.json your-kerb)
  const f = Type.fade(T, tm.you[0], tm.you[1]);
  if (f.a > 0) {
    const o = G.cellOff(LAMPS[YOU_LAMP].col, LAMPS[YOU_LAMP].row), C = G.CELL, x0 = o[0] + C.cx - C.h / 2 + 0.5, x1 = o[0] + C.cx + C.h / 2 - 0.5, z0 = o[2] + C.cz - C.w / 2 + 0.75, z1 = o[2] + C.cz + C.w / 2 - 0.45;
    const P = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([px, pz]) => cam.project([px, 0, pz]));
    g.save(); g.globalAlpha *= f.a; g.strokeStyle = Type.C.ink; g.lineWidth = 1.5; g.lineJoin = 'miter';
    g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); g.restore();
  }
}
function counter(Type, ctx, g, T) {
  const s = Type.counterAt(T); if (!s) return;
  Type.counter(ctx, g, T, s.lit === null ? { lit: lamps.litCount(T) } : {});
}
