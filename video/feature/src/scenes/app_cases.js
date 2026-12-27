// app_cases.js : S12, the other cases and the invitation (627.0 to 647.5, and on under the credits' dissolve).
// LOCAL TIME IS FILM TIME: register with offset = start (src/timeline.d/app.json).
//
//   627.0   the lamp goes off the used-car page (app_page draws it; this scene lays it under its own picture). Nothing
//           else is on the frame until it is dark.
//   627.75  the thirteen other cases of the page arrive, left to right, each as its own river: the page's routine
//           (src/app/river.js) run on that case as the page's library holds it (out/page/app/app.json: its
//           possibilities, its clues, its colours), so every pinch is that case's own arithmetic. Each FLOWS in from
//           its head: its specks come first and the water follows behind a soft front. Under each, its name in plain
//           words (the kit's caseLabel, which comes up as its river reaches its foot).
//   629.5   three are brought forward on their words, each for the two and a half seconds events.json gives it: its
//           river grows from its foot, the others go down by four tenths with their specks still alight, and the kit
//           sets its name large directly under it (in place of its small label).
//   639.0   the invitation: the page's three headings as the narrator says them, as events.json gives them, set by the
//           kit's Bodoni at one size on one baseline under the delta, each arriving on its words and all three staying.
//   644.0   the address comes up at reading size above the delta (the kit's), and holds.
// The credits' shot takes a two-second dissolve from this one: the delta running on under it IS the delta falling back.
import * as Type from '../type/type.js';
import { chain, drawBase, drawSpecks, seedSpecks, geometry } from '../app/river.js';
import { unlookTable, UNLOOK, FLOOR } from '../app/unlook.js';
import { T, X, caseIn, CASE_FLOW } from '../app/plan.js';
export const id = 'app_cases';
export const duration = Infinity;
const PW = 1920, PH = 804, N = 13;
export const DELTA = { left: Type.GRID.left, right: Type.GRID.right, top: 250, h: 330, w: 112, label: 616, grow: 1.2, name: 716 };      // thirteen channels between the margins, 21 px of bank between them; the names on y 616 and 638; the forward name on 716
export const HEADS = { y: 728, x: Type.GRID.left, gap: 96 };          // the three headings: one baseline, ranged left on the margin, one gap between them, clear of the small address in the corner
const cx = i => DELTA.left + (i + 0.5) * (DELTA.right - DELTA.left) / N;
const smooth = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
let app, page, rivL, spkL, cases, compP, lut;

export async function init(ctx) {
  app = await (await fetch('/out/page/app/app.json')).json();
  if (app.cases.length !== N) throw new Error('app_cases: out/page/app/app.json does not hold thirteen cases; run node src/page/capture.cjs --app');
  app.cases.forEach((c, i) => { if (c.page !== Type.PAGE_CASES[i].page) throw new Error(`app_cases: case ${i + 1} of the capture is ${c.page}, the kit's is ${Type.PAGE_CASES[i].page}`); });
  page = await ctx.use('app_page');
  cases = app.cases.map((c, i) => { const G = geometry(DELTA.w, DELTA.h, c.ev.length); return { model: c, G, D: chain(c), P: seedSpecks(G, 11 + i, 1.5), col: c.colours }; });
  rivL = ctx.layer(); spkL = ctx.layer(); lut = unlookTable(ctx);
  compP = ctx.shader(`uniform sampler2D uRiv, uSpk; uniform float uLevel, uSpeck; ${UNLOOK}
    void main(){ vec4 r = texture(uRiv, vUv), s = texture(uSpk, vUv);
      float lamp = 0.62 + 0.5 / (1.0 + 1.6 * dot((PX - vec2(960.0, 400.0)) / vec2(1150.0, 800.0), (PX - vec2(960.0, 400.0)) / vec2(1150.0, 800.0)));
      vec3 c = r.a > 0.02 ? unlook(r.rgb / r.a) * r.a * smoothstep(0.02, 0.10, r.a) : vec3(0.0);      // (the last few codes of a fading edge have no colour left to un-premultiply)
      o = vec4((c * 1.9 + pow(s.rgb, vec3(2.2)) * uSpeck) * lamp * uLevel, 0.0); }`);
}

// how far forward case n (1..13) is at T, 0..1; and whether any is
const fwd = (n, Tm) => { const f = T.forward.find(f => f.n === n); return f ? smooth(span(Tm, f.t0, f.t0 + 0.4)) * (1 - smooth(span(Tm, f.t1 - 0.35, f.t1 + 0.05))) : 0; };
const anyFwd = Tm => Math.max(...T.forward.map(f => fwd(f.n, Tm)));
const back = Tm => smooth(span(Tm, T.headings[0][0] - 2.0, T.headings[0][0] - 0.8));       // the delta stands back for the invitation
const FRONT = 70;                                                     // the soft front of the arriving water, px

export function draw(ctx, t, opts = {}) {
  if (t < X.out[1] + 1 / 24) ctx.blit(ctx.renderScene(page, t, {}));
  if (t < caseIn(0)) return;
  const any = anyFwd(t), bk = back(t), order = cases.map((_, i) => i).sort((a, b) => fwd(a + 1, t) - fwd(b + 1, t));      // the forward one is drawn last, over its neighbours
  for (const [L, specks] of [[rivL, false], [spkL, true]]) {
    L.clear(); const g = L.g;
    for (const i of order) { const c = cases[i];
      const u = span(t, caseIn(i), caseIn(i) + CASE_FLOW); if (u <= 0) continue;
      const f = fwd(i + 1, t), s = 1 + (DELTA.grow - 1) * f, a = (1 - 0.42 * any * (1 - f)) * (1 - 0.4 * bk), flow = ctx.ease.glide(u, 1) * (DELTA.h + FRONT);
      g.save(); g.translate(cx(i), DELTA.top + DELTA.h); g.scale(s, s); g.translate(-DELTA.w / 2, -DELTA.h);
      if (specks) drawSpecks(g, c.model, c.D, c.G, c.col, c.P, t, { y1: Math.min(DELTA.h, flow + 24), alpha: 0.55 + 0.45 * a, size: [1.9, 3.2], seed: 11 + i });
      else {
        g.beginPath(); g.rect(-6, -2, DELTA.w + 12, DELTA.h + 4); g.clip();
        if (f > 0.02) { g.globalCompositeOperation = 'destination-out'; g.fillRect(-6, -2, DELTA.w + 12, DELTA.h + 4); g.globalCompositeOperation = 'source-over'; }      // (its neighbours are behind it)
        drawBase(g, c.model, c.D, c.G, c.col, { labels: false, gateNumbers: false });
        g.globalCompositeOperation = 'destination-out';
        if (flow < DELTA.h + FRONT) { const gr = g.createLinearGradient(0, flow - FRONT, 0, flow); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(-6, flow - FRONT, DELTA.w + 12, DELTA.h + 4 - flow + FRONT); }
        if (a < 1) { g.globalAlpha = 1 - a; g.fillStyle = '#000'; g.fillRect(-6, -2, DELTA.w + 12, DELTA.h + 4); }      // the river goes down whole (the page's routine sets its own opacities)
      }
      g.restore();
    }
    L.upload();
  }
  ctx.pass(compP, { uRiv: rivL.tex, uSpk: spkL.tex, uLevel: 1, uSpeck: 1.5, uLut: lut, uFloor: FLOOR }, { blend: 'add' });
}
// where the forward case's name stands: under its river, as near centred on it as the margins allow
const nameX = (g, n) => { const w = Type.hanken(g, Type.PAGE_CASES[n - 1].name, 0, 0, Type.SIZE.lead, { weight: 500, measure: true }).w; return Math.round(Math.min(Type.GRID.right - w, Math.max(Type.GRID.left, cx(n - 1) - w / 2))); };
export function type(ctx, g, t, opts = {}) {
  if (opts.type === false) return;
  const o = { haloColour: Type.C.black }, any = anyFwd(t), bk = back(t);
  for (let n = 1; n <= N; n++) { const up = smooth(span(t, caseIn(n - 1) + CASE_FLOW - 0.3, caseIn(n - 1) + CASE_FLOW)), f = fwd(n, t); if (up <= 0) continue;
    Type.caseLabel(ctx, g, Math.max(t, Type.CUE.cases.at[n - 1][0] + 0.5), { n, x: Math.round(cx(n - 1)), y: DELTA.label, alpha: up * (1 - f) * (1 - 0.5 * any) * (1 - 0.35 * bk), maxWidth: 132, ...o }); }
  const fw = Type.caseForwardAt(t); if (fw) Type.caseForward(ctx, g, t, { x: nameX(g, fw), y: DELTA.name, ...o });
  let hx = HEADS.x;
  T.headingText.forEach((s, i) => { const a = smooth(span(t, T.headings[i][0], T.headings[i][0] + 10 / 24)), m = Type.bodoni(g, s, hx, HEADS.y, Type.SIZE.lead, { weight: 500, measure: true });
    if (a > 0) Type.bodoni(g, s, hx, HEADS.y, Type.SIZE.lead, { weight: 500, alpha: a, halo: 1, ...o }); hx = Math.round(hx + m.r + HEADS.gap); });
  Type.address(ctx, g, t, o);
}
