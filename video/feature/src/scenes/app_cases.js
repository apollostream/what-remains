// app_cases.js : S12, the other cases and the invitation (627.0 to 647.5, and on under the credits' dissolve).
// LOCAL TIME IS FILM TIME: register with offset = start (src/timeline.d/app.json).
//
//   627.0   the used-car page slides away to the left (app_page draws it; this scene lays it under its own picture).
//           The thirteen other cases of the page arrive, left to right, each as its own river: the page's routine
//           (src/app/river.js) run on that case as the page's library holds it (out/page/app/app.json: its
//           possibilities, its clues, its colours), so every pinch is that case's own arithmetic. Each flows in from
//           its head. Under each, its name in plain words (the kit's caseLabel).
//   629.5   three are brought forward on their words, each for the two and a half seconds events.json gives it: its
//           river grows from its foot and the others go down; the kit sets its name and the page's question.
//   637.0   the delta stands back. In front, from the real page at four device px to one, three of its headings with
//           the small line the page sets over each, at one scale, on their words: What could be true? / New evidence /
//           What remains. They are the page's ink, lifted off its paper (the photograph's lightness is the opacity).
//   644.0   they go as the address grows to reading size (the kit's), which holds to the end of the film.
// The credits' shot takes a two-second dissolve from this one: the delta running on under it IS the delta falling back.
import * as Type from '../type/type.js';
import { chain, drawBase, drawSpecks, seedSpecks, geometry } from '../app/river.js';
import { unlookTable, UNLOOK, FLOOR } from '../app/unlook.js';
import { T } from '../app/plan.js';
export const id = 'app_cases';
export const duration = Infinity;
const PW = 1920, PH = 804, N = 13;
export const DELTA = { left: Type.GRID.left, right: Type.GRID.right, top: 262, h: 320, w: 94, label: 618, grow: 1.32 };      // thirteen columns between the margins; the names on y 618 and 640
export const HEADS = { y: 108, k: 2.0, x: [96, 688, 1280] };          // film px to one CSS px of the page: the page's 24 px heading is 48
const cx = i => DELTA.left + (i + 0.5) * (DELTA.right - DELTA.left) / N;
const smooth = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
let app, page, rivL, spkL, cases, compP, headP, heads, lut;

export async function init(ctx) {
  app = await (await fetch('/out/page/app/app.json')).json();
  if (app.cases.length !== N) throw new Error('app_cases: out/page/app/app.json does not hold thirteen cases; run node src/page/capture.cjs --app');
  app.cases.forEach((c, i) => { if (c.page !== Type.PAGE_CASES[i].page) throw new Error(`app_cases: case ${i + 1} of the capture is ${c.page}, the kit's is ${Type.PAGE_CASES[i].page}`); });
  page = await ctx.use('app_page');
  cases = app.cases.map((c, i) => { const G = geometry(DELTA.w, DELTA.h, c.ev.length); return { model: c, G, D: chain(c), P: seedSpecks(G, 11 + i, 1), col: c.colours }; });
  rivL = ctx.layer(); spkL = ctx.layer(); lut = unlookTable(ctx);
  const load = async f => { const b = await createImageBitmap(await (await fetch('/out/page/app/' + f)).blob()); return { tex: ctx.texture(b).tex, w: b.width, h: b.height }; };
  heads = [];
  for (const k of ['could', 'evidence', 'remains']) { const h = app.headings[k], im = await load(h.file); heads.push({ ...im, cssW: h.width, cssH: h.height }); }
  compP = ctx.shader(`uniform sampler2D uRiv, uSpk; uniform float uLevel, uSpeck; ${UNLOOK}
    void main(){ vec4 r = texture(uRiv, vUv), s = texture(uSpk, vUv);
      float lamp = 0.62 + 0.5 / (1.0 + 1.6 * dot((PX - vec2(960.0, 400.0)) / vec2(1150.0, 800.0), (PX - vec2(960.0, 400.0)) / vec2(1150.0, 800.0)));
      vec3 c = r.a > 0.003 ? unlook(r.rgb / r.a) * r.a : vec3(0.0);
      o = vec4((c * 1.9 + pow(s.rgb, vec3(2.2)) * uSpeck) * lamp * uLevel, 0.0); }`);
  // a heading of the page: its ink, lifted off its paper. The photograph is light type on the page's dark; how far a pixel is from the paper is how much ink is there.
  headP = ctx.shader(`uniform sampler2D uTex; uniform vec4 uBox; uniform float uA, uCut; uniform vec3 uInk; ${UNLOOK}
    void main(){ vec2 u = (PX - uBox.xy) / uBox.zw; if (u.x < 0.0 || u.x > uCut || u.y < 0.0 || u.y > 1.0) { o = vec4(0.0); return; }
      vec3 c = texture(uTex, u).rgb, bg = texture(uTex, vec2(0.004, 0.01)).rgb;                  // (an ImageBitmap is not flipped on upload: its first row is v = 0)
      float a = smoothstep(0.17, 0.80, dot(c - bg, vec3(0.2126, 0.7152, 0.0722)) / (0.93 - dot(bg, vec3(0.2126, 0.7152, 0.0722))));
      o = vec4(unlook(uInk * a) * uA, 0.0); }`);                     // the ink is mixed with the dark in code values, as the page's browser does it, so thin strokes keep the ink's colour
}

// how far forward case n (1..13) is at T, 0..1; and whether any is
const fwd = (n, Tm) => { const f = T.forward.find(f => f.n === n); return f ? smooth(span(Tm, f.t0, f.t0 + 0.4)) * (1 - smooth(span(Tm, f.t1 - 0.35, f.t1 + 0.05))) : 0; };
const anyFwd = Tm => Math.max(...T.forward.map(f => fwd(f.n, Tm)));
const back = Tm => smooth(span(Tm, T.headings[0][0] - 2.0, T.headings[0][0] - 0.8));       // the delta stands back for the invitation

export function draw(ctx, t, opts = {}) {
  if (t < T.slide[0] + 1.25) ctx.blit(ctx.renderScene(page, t, {}));
  const any = anyFwd(t), bk = back(t);
  for (const [L, specks] of [[rivL, false], [spkL, true]]) {
    L.clear(); const g = L.g;
    cases.forEach((c, i) => {
      const u = span(t, T.cases[i], T.cases[i] + 1.0); if (u <= 0) return;
      const f = fwd(i + 1, t), s = 1 + (DELTA.grow - 1) * f, a = (1 - 0.55 * any * (1 - f)) * (1 - 0.45 * bk), flow = ctx.ease.settle(u) * DELTA.h;
      g.save(); g.translate(cx(i), DELTA.top + DELTA.h); g.scale(s, s); g.translate(-DELTA.w / 2, -DELTA.h);
      if (specks) drawSpecks(g, c.model, c.D, c.G, c.col, c.P, t, { y1: flow - 6, alpha: a * smooth(u * 1.5 - 0.3), size: [1.7, 3.0], seed: 11 + i });
      else {
        g.beginPath(); g.rect(-4, 0, DELTA.w + 8, flow); g.clip();
        drawBase(g, c.model, c.D, c.G, c.col, { labels: false, gateNumbers: false, y1: Math.min(DELTA.h, flow + 2), mouth: flow >= DELTA.h - 1 });
        if (a < 1) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1 - a; g.fillRect(-6, -2, DELTA.w + 12, DELTA.h + 4); }      // the river goes down whole (the page's routine sets its own opacities)
      }
      g.restore();
    });
    L.upload();
  }
  ctx.pass(compP, { uRiv: rivL.tex, uSpk: spkL.tex, uLevel: 1, uSpeck: 1.4, uLut: lut, uFloor: FLOOR }, { blend: 'add' });
  const ink = [1, 3, 5].map(i => parseInt(app.usedcar.colours.ink.slice(i, i + 2), 16) / 255);      // the page's own ink
  heads.forEach((h, i) => {
    const a = smooth(span(t, T.headings[i][0], T.headings[i][0] + 8 / 24)) * (1 - smooth(span(t, T.headings[0][1] - 8 / 24, T.headings[0][1])));
    if (a > 0) ctx.pass(headP, { uTex: h.tex, uBox: [HEADS.x[i], HEADS.y, h.cssW * HEADS.k, h.cssH * HEADS.k], uA: a, uCut: Math.min(1, 560 / (h.cssW * HEADS.k)), uInk: ink, uLut: lut, uFloor: FLOOR }, { blend: 'add' });
  });
}
export function type(ctx, g, t, opts = {}) {
  if (opts.type === false) return;
  const o = { haloColour: Type.C.black }, any = anyFwd(t), bk = back(t);
  for (let n = 1; n <= N; n++) Type.caseLabel(ctx, g, t, { n, x: Math.round(cx(n - 1)), y: DELTA.label, alpha: (1 - 0.55 * any * (1 - fwd(n, t))) * (1 - 0.35 * bk), maxWidth: 132, ...o });
  Type.caseForward(ctx, g, t, o);
  Type.address(ctx, g, t, o);
}
