// _type.js : the title designer's test bench. Not in the film. Local time t IS film time, so
//   node tools/still.cjs --scene _type --t 87,89.2 --opts '{"bg":"warm"}'
// shows every text event the kit would draw at that film second, over a stand-in ground:
//   bg: real (the river scene itself, S04 to S09, without its own type) | ground | black | warm | bright | river | lot | white | paper | page
//   light: 1, 0.3725, 0.167, 0.0546 (stand-ins only).   only: ['counter', ...] to draw some components only.
//   stage: 0..3 (stand-in river widths).   caseN: case number (page).   on: 'light' | 'dark' (the end card's polarity).
import * as Type from '../type/type.js';
import { STAGE, SURVIVAL, CARS, WORLDS, HYP } from '../../truth/facts.mjs';
import { makeRiver } from '../river/state.js';
export const id = '_type';
export const duration = 605;
let prog, hue, pages = {}, river = null, rstate = null;
const MODE = { ground: 0, black: 1, warm: 2, bright: 3, river: 4, lot: 5, white: 6, paper: 7, page: 8 };
export async function init(ctx) {
  hue = HYP.map(h => ctx.sceneFor(h.colour));
  try { river = await ctx.use('river'); rstate = makeRiver(await (await fetch(new URL('../events.json', import.meta.url))).json()); } catch (e) { river = null; }   // the river belongs to another department; the bench runs without it
  for (const n of [1, 6, 13]) try { await loadPage(ctx, n); } catch (e) { /* the page capture is a build product; the bench runs without it */ }
  prog = ctx.shader(`uniform float uMode, uLight; uniform vec3 uGround, uWarmA, uWarmB, uKey, uH0, uH1, uH2, uH3, uWhite, uPaper, uStone; uniform vec4 uEdge; ${ctx.NOISE}
    vec3 band(float x){ return x < uEdge.x ? uH0 : x < uEdge.y ? uH1 : x < uEdge.z ? uH2 : uH3; }
    void main(){ vec2 p = PX; vec3 c = vec3(0.0); float n = fbm(p / 260.0);
      if (uMode < 0.5) c = uGround * (0.85 + 0.3 * n);
      else if (uMode < 1.5) c = vec3(0.0);
      else if (uMode < 2.5) { float d = length((p - vec2(960.0, 402.0)) / vec2(1100.0, 560.0)); c = mix(uWarmB, uWarmA, smoothstep(0.0, 1.0, d)) * (0.85 + 0.3 * n); }
      else if (uMode < 3.5) c = uKey * (0.75 + 0.5 * n);
      else if (uMode < 4.5) {                                      // a river: four strands, a glow, specks; all scaled by the light
        vec3 h = band(p.x); c = uGround * 0.8 + h * uLight * (0.10 + 0.16 * fbm(p / vec2(40.0, 220.0)));
        vec2 cell = floor(p / 5.0); float r = hash21(cell); if (r < 0.10 * uLight) c += h * 1.6 * (0.5 + hash21(cell + 17.0));
        if (abs(p.x - 288.0) < 3.0 && mod(p.y, 40.0) < 30.0) c = max(c, uStone * 0.8); }
      else if (uMode < 5.5) {                                      // the lot: twenty by five pools of lamplight
        vec2 cell = vec2(96.0, 160.8), q = mod(p, cell) - cell * 0.5; float col = floor(p.x / 96.0);
        vec3 h = col < 11.0 ? uH0 : col < 15.0 ? uH1 : col < 18.0 ? uH2 : uH3;
        float lit = hash21(floor(p / cell) + 3.0) < uLight ? 1.0 : 0.04;
        float d = length(q / vec2(44.0, 62.0)); c = uGround * 0.9 + h * lit * (1.4 * exp(-d * d * 2.2) + 2.5 * exp(-d * d * 60.0));
        if (abs(p.x - 288.0) < 3.0 && mod(p.y, 40.2) < 30.0) c = max(c, uStone * 0.8); }
      else if (uMode < 6.5) { c = p.x < 217.0 ? uH0 * (0.5 + 0.9 * fbm(p / vec2(30.0, 200.0))) : uWhite * (0.75 + 0.5 * fbm(p / vec2(50.0, 240.0)));
        if (abs(p.x - 288.0) < 3.0 && mod(p.y, 40.0) < 30.0) c = uStone; }
      else if (uMode < 7.5) {                                      // the paper gate across a river
        vec3 h = band(p.x); c = uGround * 0.8 + h * uLight * (0.10 + 0.16 * fbm(p / vec2(40.0, 220.0)));
        if (abs(p.y - 402.0) < 46.0) c = uPaper * uLight * 2.2 * (0.9 + 0.2 * n); }
      o = vec4(c, 1.0); }`);
}
const edges = s => { const w = STAGE[s]; return [w[0] * 1920, (w[0] + w[1]) * 1920, (w[0] + w[1] + w[2]) * 1920, 1920]; };
export function draw(ctx, t, opts) {
  if (opts.bg === 'real') { if (!river) throw new Error('_type: the river scene did not load'); river.draw(ctx, t, { ...opts, type: false }); return; }
  const m = MODE[opts.bg || 'ground'];
  if (m === 8) { const P = pages[opts.caseN || 1]; if (P) ctx.pass(pageProg(ctx), { uTex: P }); return; }
  let e = edges(opts.stage ?? 0); if (opts.edgeX) e = [opts.edgeX, e[1], e[2], e[3]];
  if (opts.bg === 'river' && t >= 275 && t < 300 && !opts.edgeX) e[0] = edgeAt(ctx, t);
  ctx.pass(prog, { uMode: m, uLight: opts.light ?? 1, uGround: ctx.sceneFor('#101317'), uWarmA: ctx.sceneFor('#34211c'), uWarmB: ctx.sceneFor(opts.warm || '#6e4a40'),
    uKey: ctx.sceneFor('#f6c8bc'), uH0: hue[0], uH1: hue[1], uH2: hue[2], uH3: hue[3], uWhite: ctx.sceneFor('#fff1d6').map(v => v * 0.9), uPaper: ctx.sceneFor('#e9e2d0'), uStone: ctx.sceneFor('#c9cfc8'), uEdge: e });
}
let pp; const pageProg = ctx => pp || (pp = ctx.shader(`uniform sampler2D uTex; ${ctx.SRGB} void main(){ o = vec4(toLinear(texture(uTex, vec2(vUv.x, 1.0 - vUv.y)).rgb) * 0.9, 1.0); }`));
async function loadPage(ctx, n) { pages[n] = await ctx.image(`/out/page/${String(n).padStart(2, '0')}/00020.png`); }
const edgeAt = (ctx, T) => { const a = STAGE[1][0] * 1920, b = STAGE[2][0] * 1920; return a + (b - a) * ctx.ease.glide(ctx.ease.span(T, 275, 11)); };
const disp = (ctx, lin) => '#' + ctx.colour.grade(lin, ctx.look).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
export function type(ctx, g, T, opts) {
  const on = k => !opts.only || opts.only.includes(k), real = opts.bg === 'real', st = real ? rstate.state(T) : null;
  const light = real ? Math.min(1, st.light * st.exposure) : opts.light ?? 1, pol = { on: opts.on };
  if (on('endCard')) Type.endCard(ctx, g, T, pol);
  if (on('creditLine')) Type.creditLine(ctx, g, T, pol);
  if (on('counter')) { const s = Type.counterAt(T), c = Type.CUE.counter.find(c => T >= c.t0 && T < c.t1);
    if (s) { const o = { light, ...pol };
      if (real) { const m = st.counter.replace(/,/g, '').match(/(\d+) OF (\d+)/); o.lit = +m[1]; o.of = +m[2]; }      // the scene's own count on this frame
      else if (s.lit === null) o.lit = Math.round(s.of * (SURVIVAL[s.gate - 1] + (SURVIVAL[s.gate] - SURVIVAL[s.gate - 1]) * ctx.ease.strike(ctx.ease.span(T, c.t0, c.t1 - c.t0))));
      Type.counter(ctx, g, T, o); } }
  if (on('groupLabels')) Type.groupLabels(ctx, g, T);
  if (on('stonesTag')) Type.stonesTag(ctx, g, T);
  if (on('rule')) Type.rule(ctx, g, T, { dim: opts.dim });
  if (on('listed')) Type.listed(ctx, g, T, pol);
  if (on('plate')) Type.plate(ctx, g, T);
  if (on('openingFigures')) {
    if (real) { const G = st.gates[0]; Type.openingFigures(ctx, g, T, { x: G.x0.map(x => x + 12), align: 'left', y: Math.round(G.y - st.view.farY + (opts.figY ?? 20)), light }); }      // in the opening, flush to the paper's edge
    else { const e = [0, ...edges(1)]; Type.openingFigures(ctx, g, T, { x: [0, 1, 2, 3].map(i => (e[i] + e[i + 1]) / 2), y: 410, paper: disp(ctx, ctx.sceneFor('#e9e2d0').map(v => v * light * 2.2)) }); }
  }
  if (on('readout') && T >= 275 && T < 296) Type.readout(ctx, g, T, { edgeX: real ? st.blueEdge : opts.edgeX || edgeAt(ctx, T), light, side: opts.side });
  if (on('oneHalf')) Type.oneHalf(ctx, g, T, real ? { y0: 70, y1: 690 } : {});
  if (on('verdict')) Type.verdict(ctx, g, T, { onWhite: opts.onWhite, x: opts.verdictX, y: opts.verdictY });
  if (on('holmes')) Type.holmes(ctx, g, T);
  if (on('assumption')) Type.assumption(ctx, g, T);
  if (on('pageTag')) Type.pageTag(ctx, g, T);
  if (on('caseName')) Type.caseName(ctx, g, T, { n: opts.caseN });
  if (on('attributions')) Type.attributions(ctx, g, T);
  if (on('lastCard')) Type.lastCard(ctx, g, T);
}
