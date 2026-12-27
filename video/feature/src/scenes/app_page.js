// app_page.js : S12, the page (ruling 45; the owner: "the app gets short shrift"). 580.0 to 629.5: the lamp's pool,
// the last river of S09 rising into a map of itself, that map becoming the river of the real page, the page drawn in
// round it, the top held, three clues counted one at a time, the foot held, the page sliding away.
// LOCAL TIME IS FILM TIME: register every shot with offset = start (src/timeline.d/app.json).
//
// What is on the screen and where it comes from:
//   the page     out/page/app/paper.png: index.html with the used-car case, photographed by src/page/capture.cjs --app at
//                two device px to one CSS px, everything but the river. It is laid under a rostrum camera (src/app/plan.js:
//                the framings), square to the lens, its column on the film's left margin, and it is LIT: the page's code
//                values are turned back into light (src/app/unlook.js) and stand in a pool that falls off like the lamp's,
//                on the film's black, under the film's grain. The clue cards are held back until their clue is reached.
//   its river    drawn here on every frame by the page's own routine (src/app/river.js; src/app/check.cjs holds it to the
//                page's canvas pixel for pixel), at the page's own animation clock for each clue: a clue not yet counted
//                leaves the river straight, and counting it is the page's own pinch. The specks are light.
//   the rise     the river scene's frame at S09's hold (white water, the blue thread), re-projected as the camera goes up:
//                the valley floor is a plane, so a rising camera is one homography of that frame. It lands, bank on bank
//                and blue edge on blue edge, on four bands that are the page's river at its mouth (11 / 46 / 30 / 12: the
//                white water IS the three kinds of wrong), which then run back to where the afternoon began (55 / 20 / 15
//                / 10) as the page is drawn in. The film's one top view (rulings 32 and 47).
//   the insets   the story's own frames beside the part of the page that is the same thing: each is its unit's scene at
//                its registered clock and grade (src/timeline.d), at the kit's place and strength (Type.insetAt).
//   the type     the kit's: the caption, the address, the insets' labels. Everything else that can be read is the page.
// opts: none in the film.
import * as Type from '../type/type.js';
import { chain, drawBase, drawSpecks, seedSpecks } from '../app/river.js';
import { unlookTable, UNLOOK, FLOOR } from '../app/unlook.js';
import { T, INSETS, riverTime, poolTime, LEFT, framings, cameraAt, animAt } from '../app/plan.js';
import { DEV } from '../app/dev.js';
import { HORIZON_Y } from '../river/state.js';
import { STAGE } from '../../truth/facts.mjs';
export const id = 'app_page';
export const duration = Infinity;
export const CAPTION = { x: 1264, y: 170 };                 // the kit's caption and the small address: the head of the right-hand column, over the inset's place
const PW = 1920, PH = 804, F = 1 / 24;
const LIGHT = { amb: 0.46, key: 0.78 };                     // the pool the page lies in: ambient and the lamp's share at its centre
const FAR = 5, DEPTH = 200;                                 // the rise: the frame's far reference row is five times as far as its near edge; the map shows 200 px to each such length
let app, F0, plate, cards = [], lut, riverL, speckL, P, pageP, riseP, insetP, night, river, insetSrc = {}, bandLin, hueGlow, model, G, col;

const smooth = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const mixv = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
// The homography that takes four points to four points, as a column-major mat3 for GLSL.
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; } }
  const h = b.map((v, i) => v / A[i][i]);
  return [h[0], h[3], h[6], h[1], h[4], h[7], h[2], h[5], 1];
}
// where the page's river stands in the frame under a framing: [left bank x, width, head y]
const riverRect = c => [LEFT + (app.strata.x + G.x0 - app.ask.x) * c.K, G.W * c.K, (app.strata.y + G.top - c.y0) * c.K];

export async function init(ctx) {
  app = await (await fetch('/out/page/app/app.json')).json(); model = app.usedcar; G = app.G; col = model.colours;
  // the page's case is the film's: the same shares at every stage, or the insets would stand beside other numbers
  app.stages.forEach((s, k) => s.forEach((p, i) => { if (Math.abs(p - STAGE[k][i]) > 1e-9) throw new Error(`app_page: the page's used-car case gives ${p} at stage ${k}, possibility ${i}; truth/facts.mjs gives ${STAGE[k][i]}`); }));
  if (col.paper.toLowerCase() !== Type.C.ground) throw new Error('app_page: the page\'s paper is no longer the ground colour');
  F0 = framings(app);
  // the plate: the paper, with the belief bar as it stands before any clue, and the three clue cards lifted off it
  const load = async f => createImageBitmap(await (await fetch('/out/page/app/' + f)).blob());
  const paper = await load(app.paper.file), now0 = await load(app.now0.file), S = app.scale;
  const cv = new OffscreenCanvas(paper.width, paper.height), g = cv.getContext('2d');
  g.drawImage(paper, 0, 0); g.drawImage(now0, 0, Math.round(app.now0.y * S));
  for (let k = 1; k <= 3; k++) { const c = app.cards[k], x = Math.floor((c.x - 3) * S), y = Math.floor((c.y - 3) * S), w = Math.ceil((c.w + 6) * S), h = Math.ceil((c.h + 6) * S);
    const cc = new OffscreenCanvas(w, h); cc.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, w, h);
    cards.push({ tex: ctx.texture(cc).tex, rect: [x / S, y / S, w / S, h / S] }); }
  g.fillStyle = col.paper; for (const c of cards) g.fillRect(c.rect[0] * S, c.rect[1] * S, c.rect[2] * S, c.rect[3] * S);
  plate = ctx.texture(cv).tex; paper.close(); now0.close();
  lut = unlookTable(ctx); riverL = ctx.layer(); speckL = ctx.layer(); P = seedSpecks(G, 1);
  // a band's colour on the page (the series colour at the page's band alpha over its paper, in code values), as light
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  bandLin = col.s.slice(0, 4).map(s => ctx.sceneFor(toHex(mixv(hx(col.paper), hx(s), col.alpha))));
  hueGlow = col.s.slice(0, 4).map(s => ctx.sceneFor(s));

  const v3 = c => `vec3(${c.map(x => x.toFixed(6)).join(', ')})`, f1 = x => x.toFixed(4);
  const LAMP = `uniform vec3 uLight; uniform vec2 uLevel;
    float lamp(vec2 p){ vec2 d = (p - uLight.xy) * vec2(1.0, 1.25) / uLight.z; return (uLevel.x + uLevel.y / (1.0 + 1.6 * dot(d, d))) * (0.22 + 0.78 * smoothstep(-10.0, 100.0, p.y) * smoothstep(-10.0, 80.0, 804.0 - p.y)); }`;
  pageP = ctx.shader(`uniform sampler2D uPlate, uCard1, uCard2, uCard3, uRiver, uSpeck; uniform vec4 uRect1, uRect2, uRect3; uniform vec3 uShow;
    uniform vec2 uCam; uniform float uPaperH, uSlide, uReveal, uBlur, uAlpha, uSpeckGain; uniform vec2 uBank; uniform int uTaps; ${UNLOOK} ${LAMP}
    const vec3 PAPER = ${v3([1, 3, 5].map(i => parseInt(col.paper.slice(i, i + 2), 16) / 255))};
    vec3 card(vec3 c, vec2 d, sampler2D t, vec4 r, float show){ vec2 u = (d - r.xy) / r.zw; if (show <= 0.0 || u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) return c; return mix(c, texture(t, vec2(u.x, 1.0 - u.y)).rgb, show); }
    vec3 paper(vec2 d){ vec3 c = texture(uPlate, vec2(d.x / 800.0, 1.0 - d.y / uPaperH)).rgb;
      c = card(c, d, uCard1, uRect1, uShow.x); c = card(c, d, uCard2, uRect2, uShow.y); return card(c, d, uCard3, uRect3, uShow.z); }
    vec4 comp(vec2 p, float ss){                                   // the lit page at a frame position: light, and how much of the pane is there
      vec2 d = vec2((p.x - uSlide - ${f1(LEFT)}) / uCam.x + ${f1(app.ask.x)}, p.y / uCam.x + uCam.y);
      float pane = smoothstep(-0.5, 0.5, d.x * uCam.x) * smoothstep(-0.5, 0.5, (800.0 - d.x) * uCam.x) * smoothstep(-0.5, 0.5, d.y * uCam.x) * (1.0 - smoothstep(uPaperH - 60.0, uPaperH - 4.0, d.y));
      vec3 c = PAPER;
      if (pane > 0.0) { float e = 0.25 * ss / uCam.x;               // four places inside the film pixel: the plate has 1.4 to 1.7 px to each
        c = 0.25 * (paper(d + vec2(e, e)) + paper(d + vec2(-e, e)) + paper(d + vec2(e, -e)) + paper(d - vec2(e, e))); }
      vec2 uv = vec2((p.x - uSlide) / ${f1(PW)}, 1.0 - p.y / ${f1(PH)});
      vec4 r = texture(uRiver, uv), s = texture(uSpeck, uv);
      // the page is drawn in round its river: nearest the banks first
      float dx = max(max(uBank.x - (p.x - uSlide), (p.x - uSlide) - uBank.y), 0.0), w = max(smoothstep(0.0, 1.0, uReveal * 2.4 - dx / 800.0), r.a);
      vec3 lit = unlook(c * (1.0 - r.a) + r.rgb) * pane * w + pow(s.rgb, vec3(2.2)) * uSpeckGain * pane;
      return vec4(lit * lamp(p - vec2(uSlide, 0.0)), pane * w); }
    void main(){
      vec4 a = vec4(0.0);
      if (uTaps <= 1) a = comp(PX, 1.0);
      else { for (int i = 0; i < 32; i++) { if (i >= uTaps) break; a += comp(PX + vec2(0.0, (float(i) / float(uTaps - 1) - 0.5) * uBlur), 0.0); } a /= float(uTaps); }
      o = vec4(a.rgb * uAlpha, uAlpha); }`);
  riseP = ctx.shader(`uniform sampler2D uFilm, uPool; uniform mat3 uM, uN; uniform float uPoolMix, uBandMix, uSep, uGlow, uHasFilm, uHasPool, uAlpha, uFilmW, uMask; uniform vec3 uCum, uRect; ${LAMP}
    const vec3 BAND[4] = vec3[4](${bandLin.map(v3).join(', ')}); const vec3 HUE[4] = vec3[4](${hueGlow.map(v3).join(', ')});
    vec3 film(vec2 p){ vec3 q = uM * vec3(p, 1.0); if (q.z <= 1e-5) return vec3(0.0); vec2 l = q.xy / q.z;
      if (l.x < 0.0 || l.x > ${f1(PW)} || l.y < 0.0 || l.y > ${f1(PH)}) return vec3(0.0);
      float edge = smoothstep(0.0, 120.0, l.x) * smoothstep(0.0, 120.0, ${f1(PW)} - l.x) * smoothstep(0.0, 60.0, l.y);      // the frame's own edges never show
      return texture(uFilm, vec2(l.x / ${f1(PW)}, 1.0 - l.y / ${f1(PH)})).rgb * mix(1.0, edge * smoothstep(${f1(HORIZON_Y - 20)}, ${f1(HORIZON_Y + 40)}, l.y), smoothstep(0.0, 0.12, uMask)); }       // nor the sky: a camera that looks down has none
    void main(){
      vec3 c = vec3(0.0);
      if (uHasFilm > 0.5 && uFilmW > 0.0) { for (int j = 0; j < 16; j++) c += film(PX + (vec2(float(j % 4), float(j / 4)) + 0.5) / 4.0 - 0.5); c /= 16.0; }
      // the page's river, on the same plane: four straight bands between the same banks
      vec3 f = uN * vec3(PX, 1.0); vec3 b = vec3(0.0); float keep = 1.0;
      if (f.z > 1e-5 && uBandMix > 0.0) { vec2 q = f.xy / f.z; float s = (q.x - uRect.x) / uRect.y, aa = fwidth(s) + 1e-5;
        float in_ = smoothstep(-aa, aa, s) * smoothstep(-aa, aa, 1.0 - s) * smoothstep(-1.0, 1.0, q.y - uRect.z);
        keep = mix(1.0, smoothstep(-0.30, -0.02, s) * smoothstep(-0.30, -0.02, 1.0 - s), uMask);                    // as the camera rises the land beside the water goes: the river is all there is
        vec3 w = vec3(1.0, 0.8796, 0.6724) * 0.9;                    // the decision light, as the river's shots grade it
        vec3 k = BAND[0] + HUE[0] * uGlow; float gap = 0.0;
        for (int j = 1; j < 4; j++) { float e = smoothstep(-aa, aa, s - uCum[j - 1]); k = mix(k, mix(w * (0.02 + 0.5 * uGlow), BAND[j] + HUE[j] * uGlow, j == 0 ? 1.0 : uSep), e); gap = max(gap, 1.0 - smoothstep(0.0, 1.5 * aa, abs(s - uCum[j - 1]))); }
        b = k * in_ * (1.0 - 0.5 * gap * uSep) * lamp(PX); }
      c = c * keep * uFilmW + b * uBandMix;                           // the film's lights ride on the page's bands, and are its specks when they go
      if (uHasPool > 0.5) c = mix(texture(uPool, vUv).rgb, c, uPoolMix); else c *= uPoolMix;
      o = vec4(c * uAlpha, 1.0); }`);
  insetP = ctx.shader(`uniform sampler2D uTex; uniform vec4 uBox, uCrop; uniform float uMul, uWarm;
    void main(){ vec2 u = (PX - uBox.xy) / uBox.zw; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) { o = vec4(0.0); return; }
      vec3 c = vec3(0.0); for (int j = 0; j < 16; j++) { vec2 q = uCrop.xy + (u + ((vec2(float(j % 4), float(j / 4)) + 0.5) / 4.0 - 0.5) / uBox.zw) * uCrop.zw; c += texture(uTex, vec2(q.x, 1.0 - q.y)).rgb; } c /= 16.0;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, l * vec3(1.0, 0.8796, 0.6724) * 1.15, uWarm * smoothstep(0.5, 2.5, l));      // the verdict's own white, where the river's shots grade it so
      o = vec4(c * uMul, 0.0); }`);

  if (DEV.pool) night = await ctx.use('kA_night');
  if (DEV.river) river = await ctx.use('river');
  if (DEV.insets) {
    const files = {};
    for (const [key, s] of Object.entries(INSETS)) {
      if (s.scene) { insetSrc[key] = { scene: await ctx.use(s.scene), local: Ts => Ts, opts: {}, gain: s.gain || 1, crop: s.crop || [0, 0, 1, 1], warm: !!s.warm, at: T => s.at(T) }; continue; }
      const url = s.file === 'bookB' ? '/src/timeline.d/bookB.json' : '/src/timeline.d/lot.json';      // (named whole, so that the render's keys see them)
      files[url] ??= await (await fetch(url)).json();
      const shot = files[url].shots.find(x => x.id === s.shot); if (!shot) throw new Error(`app_page: ${url} has no shot ${s.shot} for ${key}`);
      const { look, ...opts } = shot.opts || {};
      insetSrc[key] = { scene: await ctx.use(shot.scene), local: Ts => (shot.offset || 0) + (shot.speed || 1) * (Ts - shot.start), opts, gain: (s.gain || 1) * 2 ** (look?.exposure || 0), crop: s.crop || [0, 0, 1, 1], warm: false, at: T => s.at(T, shot) };
    }
  }
}

// The page's own state at film time T: the camera, the clocks of its three clues, what of it is shown.
export function stateAt(ctx, Tm) {
  const cam = cameraAt(F0, Tm, ctx.ease.glide), a = animAt(Tm);
  const show = [0, 1, 2].map(k => smooth(span(Tm, T.moves[k][1] - 0.75, T.moves[k][1] - 0.25)));       // a clue's card arrives as the camera does
  const slide = -ctx.ease.glide(span(Tm, T.slide[0], T.slide[0] + 1.2), 1) * 1500;
  return { cam, a, show, slide, reveal: span(Tm, T.draws[0], T.draws[1] - 0.25) };
}

function drawRise(ctx, Tm, alpha) {
  const u = ctx.ease.glide(span(Tm, T.rise[0], T.rise[1]), 1), cam = cameraAt(F0, Tm, ctx.ease.glide), [rx, rw, ry] = riverRect(cam), [lx, lw] = riverRect(F0.land);
  // four points of the valley floor: both banks, at the frame's near edge and FAR times as far. In the river's low view (state.js: the
  // vanishing point is the frame's middle on HORIZON_Y, and at the bottom row a valley px is a design px); and on the map.
  const low = [], map = [];
  for (const d of [1, FAR]) for (const X of [0, PW]) { low.push([960 + (X - 960) / d, HORIZON_Y + (PH - HORIZON_Y) / d]); map.push([lx + X / PW * lw, PH - (d - 1) * DEPTH]); }
  const now = low.map((p, i) => mixv(p, map[i], u));
  const fin = STAGE[3], pri = STAGE[0], back = ctx.ease.glide(span(Tm, T.rise[0] + 1.6, T.rise[1]), 1), sh = fin.map((p, i) => p + (pri[i] - p) * back);
  const filmT = river ? ctx.renderScene(river, riverTime(Tm), {}) : null, poolT = night && Tm < T.river[1] + F ? ctx.renderScene(night, poolTime(Tm), {}) : null;
  // after the landing the bands follow the page's camera (the pull back): the map is the frame, and the rect is the camera's
  const N = u < 1 ? homography(now, map) : [1, 0, 0, 0, 1, 0, 0, 0, 1];
  ctx.pass(riseP, { uFilm: filmT || plate, uPool: poolT || plate, uHasFilm: filmT ? 1 : 0, uHasPool: poolT ? 1 : 0, uM: homography(now, low), uN: N,
    uPoolMix: smooth(span(Tm, T.river[0], T.river[1])), uBandMix: smooth(span(Tm, T.rise[0] + 0.9, T.rise[1] - 0.7)), uSep: smooth(span(Tm, T.rise[0] + 1.1, T.rise[1] - 0.5)),
    uGlow: 0.3 * (1 - smooth(span(Tm, T.rise[0] + 1.0, T.rise[1] - 0.3))), uFilmW: 1 - 0.92 * smooth(span(Tm, T.rise[0] + 1.3, T.rise[1] + 0.1)), uMask: smooth(span(Tm, T.rise[0], T.rise[0] + 0.9)), uCum: [sh[0], sh[0] + sh[1], sh[0] + sh[1] + sh[2]], uRect: u < 1 ? [lx, lw, -1e4] : [rx, rw, ry],
    uLight: lightAt(Tm), uLevel: [LIGHT.amb, LIGHT.key], uAlpha: alpha });
}
// the pool of light the page lies in: its centre follows what is being looked at, slowly
function lightAt(Tm) {
  const head = [520, 330, 900], stop = [640, 380, 860], foot = [430, 520, 860];
  let l = mixv(head, stop, smooth(span(Tm, T.moves[0][0], T.moves[0][1])));
  return mixv(l, foot, smooth(span(Tm, T.moves[3][0], T.moves[3][1])));
}
function drawPage(ctx, Tm, alpha) {
  const s = stateAt(ctx, Tm), { cam } = s, D = chain(model, s.a), [rx, rw] = riverRect(cam);
  // the river, by the page's routine, through the camera: only the stretch in the frame
  const y0 = cam.y0 - app.strata.y - 30, y1 = y0 + PH / cam.K + 60, lab = smooth(span(Tm, T.draws[0] + 0.4, T.draws[0] + 1.4));
  for (const [L, fn] of [[riverL, g => drawBase(g, model, D, G, col, { y0, y1, labelAlpha: lab, gateNumbers: lab > 0.5 })], [speckL, g => drawSpecks(g, model, D, G, col, P, Tm, { y0, y1, alpha: lab, size: [2.2, 3.6] })]]) {
    L.clear(); L.g.save(); L.g.translate(LEFT + (app.strata.x - app.ask.x) * cam.K, (app.strata.y - cam.y0) * cam.K); L.g.scale(cam.K, cam.K); fn(L.g); L.g.restore(); L.upload(); }
  // the shutter: half a frame of the camera's travel, as a vertical blur of the whole page (the kit's type is not in it)
  const c1 = cameraAt(F0, Tm + F / 4, ctx.ease.glide), c0 = cameraAt(F0, Tm - F / 4, ctx.ease.glide), blur = Math.abs((c1.y0 - c0.y0) * cam.K);
  ctx.pass(pageP, { uPlate: plate, uCard1: cards[0].tex, uCard2: cards[1].tex, uCard3: cards[2].tex, uRect1: cards[0].rect, uRect2: cards[1].rect, uRect3: cards[2].rect, uShow: s.show,
    uRiver: riverL.tex, uSpeck: speckL.tex, uCam: [cam.K, cam.y0], uPaperH: app.paper.h, uSlide: s.slide, uReveal: s.reveal, uBank: [rx - 12, rx + rw + 12],
    uBlur: blur, uTaps: blur < 0.75 ? 1 : Math.min(32, Math.max(3, Math.ceil(blur / 1.25))), uAlpha: alpha * (1 - smooth(span(Tm, T.slide[0] + 0.25, T.slide[0] + 0.95))), uSpeckGain: 1.5, uLut: lut, uFloor: FLOOR, uLight: lightAt(Tm), uLevel: [LIGHT.amb, LIGHT.key] },
    { blend: alpha < 1 || Tm > T.slide[0] ? 'over' : 'none' });
}
export function draw(ctx, t, opts = {}) {
  const X = T.rise[1], w = span(t, X - 0.25, X + 0.25);            // the bands give way to the page's own river over half a second round the landing
  if (w < 1) drawRise(ctx, t, 1);
  if (w > 0) drawPage(ctx, t, smooth(w));
  const s = DEV.insets && t < T.slide[0] + 0.5 ? Type.insetAt(t) : null;
  if (s && insetSrc[s.id]) { const src = insetSrc[s.id], Ts = src.at(t);
    ctx.pass(insetP, { uTex: ctx.renderScene(src.scene, src.local(Ts), src.opts), uBox: s.box, uCrop: src.crop, uMul: s.a * src.gain, uWarm: src.warm ? 1 : 0 }, { blend: 'add' }); }
}
export function type(ctx, g, t, opts = {}) {
  if (opts.type === false) return;
  const o = { haloColour: Type.C.black };
  Type.pageCaption(ctx, g, t, { ...CAPTION, ...o });
  if (t < Type.CUE.address.grow) Type.address(ctx, g, t, { ...CAPTION, ...o });
  if (DEV.insets) Type.inset(ctx, g, t, o);
}
