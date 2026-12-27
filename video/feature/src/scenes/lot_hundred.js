// lot_hundred.js : the hundred curbs as a place (ruling 32). S04.3 to S06.2: the cut list's shots of the lot team.
// Local time IS film time (register with offset = start): from the frame the lift lands on to the frame the lights
// let go. The place, the cameras and the lamps of every instant are src/lot/geom.js; the picture is src/lot/lot.js
// (the kerb world itself, once for the whole frame). Every time is read from src/events.json and every count from
// truth/lights.mjs; nothing is typed here.
//
//   to move-in-quarter    the crane position, a living hold: the crane goes on rising about the marked row (two
//                          degrees in seventy seconds; the widths on the marked row are exact on every frame), the
//                          lamps breathe, banks of air cross the cones, the wet road stirs. Its layers are drawn
//                          once; each frame is those layers times the lamps of that instant, seen through the
//                          camera of that instant, with the light each kerb borrows from its neighbours, the stones,
//                          the far haze and the few lights of the streets beyond.
//   move-in-quarter        the approach to the quarter lamp: a straight line at one rate, the head only lifting,
//                          drawn through the camera of every instant of the open shutter. It arrives at speed.
//   to pull-back           BY A CUT on the sequence line: close on the quarter lamp, a longer lens, low over the road.
//                          Two pictures drawn once (everything but that lamp; that lamp alone), added with the
//                          lamp's guttering level; the lens goes on closing through the hold.
//   pull-back              the step back to the head of the valley, tilting only; each lamp gives way to its hundred
//                          lights, each with its own small pool, drawn through the shutter. It comes to rest and
//                          holds (the river's first shot dissolves from it).
// Before this scene's first shot (the lift's last seconds) it draws the crane position with every lamp neutral:
// the kerb lead's lift lands on ctx.renderScene('lot_hundred', T, { type: false }).
//   opts.type false: no type.   opts.samples: { bake, air, close, live } (for looking; the defaults are the film's).
//   opts.rig: fields of the lot's light to change (for looking).
import { makeStandin } from '../lot/type_standin.js';
import { createLot } from '../lot/lot.js';
import * as G from '../lot/geom.js';
import { LAMPS, QUARTER_LAMP, YOU_LAMP, LIGHTS } from '../../truth/lights.mjs';
import { HYP, PRIOR_PCT } from '../../truth/facts.mjs';
export const id = 'lot_hundred';
export const duration = 660;
export const LAMP_Y = 300;                    // the luminance of every lamp, neutral or in its hue: Shot K's lantern (rigs.js DUSK)
const COAL = 0.09;                             // a coal: this much of a lit lamp's glass
const TOWN = 16;                               // lights of the streets beyond the lot (not lamps of the hundred: small, far, without colour)
let coals, tenK, town, lot, lamps, events, white, hue, M, ease, Kit = null, Standin = null;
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
  coals = ctx.sprites(LAMPS.length); tenK = ctx.sprites(LIGHTS.n); town = ctx.sprites(TOWN);
  white = unit(lot.rigs.DUSK.lampCol); hue = HYP.map(h => unit(ctx.sceneFor(h.colour)));
  // the streets beyond: a few windows and far lanterns, 30 to 190 m beyond the far row and out to the sides, seeded
  const rnd = M.mulberry32(3207), w = G.COLS * G.CELL.w;
  for (let i = 0; i < TOWN; i++) { const d = 24 + 80 * Math.pow(rnd(), 0.9), z = G.Z_LEFT + 0.25 * w - 1.5 * w * rnd(), y = 3 + 4 * rnd(), k = 0.4 + rnd();
    town.data.set([G.FAR_X - d, y, z, 1.6, white[0], white[1] * 0.93, white[2] * 0.80, k], i * 8); }
}
// the hundred lamp colours at T. sel: l => multiplier (to draw some lamps only); fixed: l => level (instead of the level at T); glass: how much of the lantern's glass stays when its light is taken down (the step back)
function stateAt(T, sel = null, fixed = null, glass = null) {
  const d = new Float32Array(G.COLS * G.ROWS * 4);
  for (let l = 0; l < LAMPS.length; l++) {
    const k = LAMPS[l].kind, m = lamps.hueMix(l, T), v0 = fixed ? fixed(l) : lamps.level(l, T), v = v0 * (sel ? sel(l) : 1);
    for (let i = 0; i < 3; i++) d[l * 4 + i] = (white[i] + (hue[k][i] - white[i]) * m) * v;
    d[l * 4 + 3] = Math.max(glass === null ? v : v0 * glass, sel && sel(l) === 0 ? 0 : COAL) / Math.max(v, 1e-4);          // the glass of a lamp that is out stays a coal
  }
  return d;
}
const samplesOf = (ctx, opts) => ({ ...(ctx.scale < 1 ? { bake: 12, air: 8, close: 32, live: 8 } : { bake: 24, air: 12, close: 64, live: 16 }), ...(opts.samples || {}) });
const stonesOf = () => ({ t0: lamps.times.stones[0], dt: (lamps.times.stones.at(-1) - lamps.times.stones[0]) / (lamps.times.stones.length - 1), n: lamps.times.stones.length });
// the lot falls back under the rule (script S04 item 5), by the rule's own fade
const dimAt = T => { const [a, b] = lamps.times.rule; return T < a - 1 || T >= b ? 1 : 1 - 0.45 * M.smoothstep(a - 1, a + 0.5, T); };
const rigOf = opts => opts.rig ? { ...lot.RIG, ...opts.rig } : lot.RIG;
// CLOSE ON THE LAMP THE AIR IS SEEN (declared): from 25 m on a long lens the damp air round a lantern shows as a halo
// at its glass and a beam under it, as it does in Shot K; from the crane the same air is the thin cones of the lot.
// The step back lets it go in its first second and a half.
const CLOSE_AIR = { haze: 2.2, glow: 3.0 };
const closeRig = (rig, k) => k <= 0 ? rig : { ...rig, haze: rig.haze * Math.pow(CLOSE_AIR.haze, k), glow: rig.glow * Math.pow(CLOSE_AIR.glow, k) };
const eng = cam => M.camera({ eye: cam.eye, target: M.v3.add(cam.eye, cam.fwd), focal: cam.focal ?? G.FOCAL });
const farOf = cam => { const from = G.hazeFrom(cam); return p => Math.exp(-lot.FAR * Math.max(Math.hypot(p[0] - cam.eye[0], p[1] - cam.eye[1], p[2] - cam.eye[2]) - from, 0)); };
// the lights of the streets beyond, through the haze
function drawTown(cam, mul) { return;   // (tried, round 4: against the pale air they read as stars over a horizon; the streets beyond stay dark)
  if (mul <= 0) return; town.draw(TOWN, { cam: eng(cam), minPx: 5, brightMul: 0.0011 * mul }); }

export function draw(ctx, t, opts) {
  const T = t, tm = lamps.times, N = samplesOf(ctx, opts), cam = G.cameraAt(T, tm), [p0, p1] = tm.push, [b0, b1] = tm.back, rig = rigOf(opts), rk = opts.rig ? JSON.stringify(opts.rig) : '';
  if (T < p0 - 1e-6) {                                                        // the crane position
    const L = lot.bake(ctx, 'crane' + rk, G.bakeCam(), { samples: N.bake, air: N.air, rig });
    lot.setState(stateAt(T));
    const dim = dimAt(T);
    lot.comp(ctx, L, { cam, T, life: 1 - M.smoothstep(p0 - 2.5, p0 - 0.25, T), dim, stones: stonesOf() });   // the air settles before the lens moves: a drawn frame has no drift to carry on
    // the coals: each lamp that has gone out keeps one in its glass, in its hue
    let n = 0; const tr = farOf(cam);
    for (let l = 0; l < LAMPS.length; l++) { const v = lamps.level(l, T); if (LAMPS[l].lit === 1 || v > 0.5) continue;
      const h = G.lampHead(l), c = hue[LAMPS[l].kind], k = rig.lampHead * COAL * (1 - v / 0.5) * (LAMPS[l].quarter ? 0 : 1) * dim * tr(h);
      coals.data.set([h[0], h[1] - 0.05, h[2] - 0.03, 0.62, c[0], c[1], c[2], k * 2.2], n * 8); n++; }
    if (n) coals.draw(n, { cam: eng(cam), minPx: 3 });
    drawTown(cam, dim);
    return;
  }
  if (T >= p1 - 1e-6 && T <= b0 + 1e-6) {                                     // close on the quarter lamp
    // (the air is the same air; from 25 m and a long lens its halo round the glass and the beam under it are seen, as in Shot K)
    const wide = G.closeCam(null), steady = l => { const L = LAMPS[l]; return L.lit === 1 ? 1 : Math.max(L.lit, G.EMBER); };
    lot.setState(stateAt(T, l => l === QUARTER_LAMP ? 0 : 1, steady));
    const cr = closeRig(rig, 1);
    const A = bakeFull(ctx, 'closeA' + rk, wide, N.close, cr);
    lot.setState(stateAt(T, l => l === QUARTER_LAMP ? 1 : 0, () => 1));
    const B = bakeFull(ctx, 'closeQ' + rk, wide, N.close, { ...cr, skyZen: [0, 0, 0], skyHor: [0, 0, 0], skyGlow: [0, 0, 0] });
    const k = wide.tan[0] / cam.tan[0], src = [0.5 - 0.5 / k, 0.5 - 0.5 / k, 1 / k, 1 / k];      // the lens of this instant: the middle of the wider picture
    const tmp = ctx.temp();
    ctx.clear([0, 0, 0, 0], tmp);
    ctx.blit(A.tex, { target: tmp, src }); const q = lamps.level(QUARTER_LAMP, T);
    ctx.blit(B.tex, { target: tmp, src, mul: [q, q, q, 0], blend: 'add' });
    lot.comp(ctx, tmp, { cam, T, life: 0 });
    drawTown(cam, 1);
    return;
  }
  // a moving lens: the picture through the camera of every instant of the shutter
  const res = G.resolved(T, tm), motion = s => G.cameraAt(T + s / 48, tm);    // S06.2: each lamp gives way to its hundred lights
  // the lamp's one pool gives way to a hundred small ones: its beam goes down as its whole kerb takes the glow (the same light, spread); the glass stays a beat longer
  lot.setState(stateAt(T, res > 0 ? () => 1 - 0.94 * res : null, null, res > 0 ? 1 - 0.9 * M.smoothstep(0.55, 1, res) : null));
  const tmp = ctx.temp(); ctx.clear([0, 0, 0, 0], tmp);
  ctx.into(tmp, () => lot.live(ctx, { cam, rig: T > b0 ? closeRig(rig, 1 - M.smoothstep(b0, b0 + 1.5, T)) : rig, motion, t: 5, samples: N.live, seed: Math.round(T * 24), stones: stonesOf(), T, spread: res > 0 ? 0.075 * res / (1 - 0.94 * res) : 0 }));
  lot.comp(ctx, tmp, { cam, T, life: 0 });
  drawTown(cam, 1);
  if (res > 0) {
    // the ten thousand, where truth/lights.mjs puts each in its curb: 3,725 lit in their hues, the rest coals. Each
    // lit one has its point and, under it, its own small pool on the wet road; all through the shutter (three instants).
    const tr = farOf(cam);
    for (let i = 0; i < LIGHTS.n; i++) { const p = G.lightWorld(i), c = hue[LIGHTS.kind[i]], on = LIGHTS.gates[i] >= 1;
      tenK.data.set([p[0], p[1], p[2], on ? 0.62 : 0.5, c[0], c[1], c[2], res * (on ? 0.0080 : 0.00036) * tr(p)], i * 8); }
    const moving = T < b1 - 1e-6, K = moving ? 3 : 1;
    for (let k = 0; k < K; k++) { const ec = eng(moving ? motion((k + 0.5) / K - 0.5) : cam);
      tenK.draw(LIGHTS.n, { cam: ec, minPx: 2.0, brightMul: 1 / K, keep: k > 0 });
      tenK.draw(LIGHTS.n, { cam: ec, minPx: 5.0, sizeMul: 3.6, brightMul: 0.07 / K, keep: true }); }
  }
}
const fulls = new Map();
function bakeFull(ctx, key, cam, samples, rig) {
  const k = key + ':' + ctx.W + ':' + samples;
  if (!fulls.has(k)) { const tg = ctx.target(ctx.W, ctx.H); ctx.clear([0, 0, 0, 0], tg); ctx.into(tg, () => lot.live(ctx, { cam, rig, t: 5, samples, seed: 0 })); fulls.set(k, tg); }
  return fulls.get(k);
}

// ---- type: every text of S04 and S05 over the lot, from the kit, placed clear of the lamps.
// The counts and the plate's figures stand on the haze just above the far row's lanterns, each over its own columns
// as the far row has them; the names stand over the counts (the last one a line higher, so that the two narrow
// groups' names do not meet); the rule stands in the air beyond the lot; the tag, the counter and the figure 30
// stand in the road this side of the marked row.
const TX = id => events.text.find(e => e.id === id);
export function type(ctx, g, T, opts) {
  const Type = opts.standin ? Standin : Kit;
  if (opts.type === false || !Type) return;
  const tm = lamps.times, cam = G.craneCam(T, tm), kit = Type === Kit;
  counter(Type, ctx, g, T);
  // "30": eleven of thirty-seven. Inside the blue group's edge on the marked row, under the blue lamps it counts; it
  // is gone before the lens moves (a figure does not hang over a moving shot).
  const e30 = TX('T41');
  if (e30 && kit && Type.thirty) Type.thirty(ctx, g, T, { edgeX: PRIOR_PCT[0] * 19.2, y: 748, side: 'in', out: Math.min(e30.f1 / 24, tm.push[0] - 1 / 24) });
  if (T >= tm.push[0]) return;
  // where the far row stood when the counts were set, and when the plate was (the crane creeps: type does not ride it)
  const at = t0 => { const c = G.craneCam(t0, tm), far = k => c.project([G.FAR_X + G.CELL.h * 0.5 + G.LAMP.x - G.CELL.cx, G.LAMP.headY, G.zOfLotX(k * 96)]), edges = [0, 11, 15, 18, 20];
    return { x: [0, 1, 2, 3].map(i => Math.round((far(edges[i])[0] + far(edges[i + 1])[0]) / 2)), y: Math.round(far(0)[1]) }; };
  const A = at(tm.groups[3][0]), yC = A.y - 22;
  Type.groupLabels(ctx, g, T, { x: A.x, yCount: yC, yName: [yC - 74, yC - 74, yC - 74, yC - 110] });
  const P = at(TX('T10a').f0 / 24), yP = P.y - 24;
  Type.plate(ctx, g, T, { x: P.x, y: yP, cx: Math.round((P.x[0] + P.x[3]) / 2), cy: yP - 62 });
  Type.stonesTag(ctx, g, T, { x: G.STONE.lotX, y: 748 });
  const R = at(tm.rule[0]);
  Type.rule(ctx, g, T, { y: [R.y - 158, R.y - 66], dim: 0, halo: 0.5 });
  // your curb: a thin ink frame round the cell the lift rose from (events.json your-kerb)
  const f = Type.fade(T, tm.you[0], tm.you[1]);
  if (f.a > 0) {
    const o = G.cellOff(LAMPS[YOU_LAMP].col, LAMPS[YOU_LAMP].row), C = G.CELL, x0 = o[0] + C.cx - C.h / 2 + 0.5, x1 = o[0] + C.cx + C.h / 2 - 0.5, z0 = o[2] + C.cz - C.w / 2 + 0.75, z1 = o[2] + C.cz + C.w / 2 - 0.45;
    const P4 = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([px, pz]) => cam.project([px, 0, pz]));
    g.save(); g.globalAlpha *= f.a; g.strokeStyle = Type.C.ink; g.lineWidth = 1.5; g.lineJoin = 'miter';
    g.beginPath(); P4.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); g.restore();
  }
}
function counter(Type, ctx, g, T) {
  const s = Type.counterAt(T); if (!s) return;
  Type.counter(ctx, g, T, s.lit === null ? { lit: lamps.litCount(T) } : {});
}
