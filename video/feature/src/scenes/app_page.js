// app_page.js : S12, the page (ruling 45; the owner: "the app gets short shrift"). 580.0 to 627.7: the lamp's pool,
// the last river of S09, the whole river of the afternoon seen from above as a map of lights with its three gorges,
// that map becoming the river of the real page, the page drawn in round it, the top held, three clues counted one at
// a time in one frame, the decision held, the lamp going off the page.
// LOCAL TIME IS FILM TIME: register every shot with offset = start (src/timeline.d/app.json).
//
// What is on the screen and where it comes from:
//   the page     out/page/app/paper.png: index.html with the used-car case, photographed by src/page/capture.cjs --app at
//                two device px to one CSS px, everything but the river. It lies under a rostrum camera (src/app/plan.js:
//                three framings, and the camera never travels: one framing dissolves into the next), its column on the
//                film's left margin, and it is LIT as the film lights things: the page's code values are turned back
//                into light (src/app/unlook.js) and stand in the lamp's pool on the film's black, and the pool is on
//                what is being spoken of (the river and the clue's own line; the decision box): the rest of the page is
//                there, in the dark round it. Nothing of the page is changed; only how much light falls on it.
//   its river    drawn here on every frame by the page's own routine (src/app/river.js; src/app/check.cjs holds it to the
//                page's canvas pixel for pixel), at the page's own animation clock for each clue: a clue not yet counted
//                leaves the river straight, and counting it is the page's own pinch. The specks are light.
//   the map      rulings 32 and 47, the film's one top view. The page's river IS the afternoon's (the same shares and the
//                same survivals at every gate: checked in init against truth/facts.mjs), so the map of the film's river
//                is drawn by the page's routine with the film's lights on it: every speck a round light of its strand's
//                hue on dark water, going out at the gorge that takes it. The camera looks back up the valley from over
//                the mouth and rises until it looks straight down; the lights are projected as places, never as shapes,
//                so they stay round. When it is square the lights shrink in place to the page's specks, the water takes
//                the page's four colours, and the page is drawn in round it: no frame without its lights.
//   the insets   the story's own frames beside the part of the page that is the same thing, level with it: each is its
//                unit's scene at its registered clock (src/timeline.d), at full strength under a lamp of its own.
//   the type     the kit's: the caption, the address, the insets' frames and labels; and, set with the kit's mono at
//                the size of the film's own figures (Type.SIZE.line, as Type.thirty and Type.verdict), the number the
//                narrator says at each stop, counted by the page's own arithmetic, between the page and the story.
// opts: none in the film.
import * as Type from '../type/type.js';
import { insetStones } from '../type/stones.js';
import { chain, drawBase, drawSpecks, seedSpecks } from '../app/river.js';
import { unlookTable, UNLOOK, FLOOR } from '../app/unlook.js';
import { T, X, INSETS, riverTime, poolTime, LEFT, framings, viewAt, animAt, lampAt } from '../app/plan.js';
import { DEV } from '../app/dev.js';
import { HORIZON_Y } from '../river/state.js';
import { STAGE, WAIST, BAR_PCT, WALK_AWAY_PCT } from '../../truth/facts.mjs';
export const id = 'app_page';
export const duration = Infinity;
export const CAPTION = { x: 1264, y: 170 };                 // the kit's caption and the small address: the head of the right-hand column
export const FIGURE_X = 1012;                               // the figures stand between the page (to x 985) and the story (from x 1264)
const PW = 1920, PH = 804, F = 1 / 24;
const LIGHT = { amb: 0.40, key: 0.86 };                     // the pool the page lies in: ambient and the lamp's share at its centre
const TILT = 1.2, FOCAL = 700, PIVOT = 770, NEAR = 2.9;               // the map's camera at its lowest: 69 degrees off the vertical, so that the valley lies where S09's river lay in the frame; its lens; the frame row it turns about; how much nearer it starts
let app, F0, plate, lut, layers, mapL, sprites, P, pageP, riseP, insetP, night, river, insetSrc = {}, model, G, col, Dfull;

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
// a place of the document (CSS px) in the frame under a framing
const fx = (c, x) => LEFT + (x - app.ask.x) * c.K, fy = (c, y) => (y - c.y0) * c.K;
const box = (c, x, y, w, h) => [fx(c, x), fy(c, y), fx(c, x + w), fy(c, y + h)];
export const gateY = k => fy(F0.gates, app.strata.y + G.yw[k]);          // the frame row of clue k's gate while the three clues are in the frame
// where each inset stands (the top of its box): level with the part of the page it is the story of
export function insetY(id) {
  const g = k => Math.round(Math.min(PH - 352, Math.max(40, gateY(k) - Type.INSET.h / 2)));      // (352: the box and its label, a line clear of the address in the corner)
  return { 'inset-lot': Math.round(fy(F0.top, app.now.y + 28)), 'inset-tag': g(0), 'inset-folder': g(1), 'inset-card': g(2),
           'inset-stones': Math.round(Math.max(40, rowY('bar') - Type.INSET.h / 2)), 'inset-white-river': Math.round(rowY('walk') - Type.INSET.h / 2) }[id];
}
// the decision box's two rows, as the capture measures the box: the slider's line (the bar) and Walk away's
const rowY = r => fy(F0.foot, app.decide.y + app.decide.h * (r === 'bar' ? 0.13 : 0.49));

export async function init(ctx) {
  app = await (await fetch('/out/page/app/app.json')).json(); model = app.usedcar; G = app.G; col = model.colours;
  // the page's case is the film's: the same shares at every stage and the same narrows, or the map would be another river
  app.stages.forEach((s, k) => s.forEach((p, i) => { if (Math.abs(p - STAGE[k][i]) > 1e-9) throw new Error(`app_page: the page's used-car case gives ${p} at stage ${k}, possibility ${i}; truth/facts.mjs gives ${STAGE[k][i]}`); }));
  app.gates.forEach((g, k) => { if (Math.abs(g.pe - WAIST[k]) > 1e-9) throw new Error(`app_page: the page's gate ${k + 1} is ${g.pe} wide; the film's gorge is ${WAIST[k]}`); });
  if (col.paper.toLowerCase() !== Type.C.ground) throw new Error('app_page: the page\'s paper is no longer the ground colour');
  F0 = framings(app); Dfull = chain(model);
  // the plate: the paper, with the belief bar as it stands before any clue
  const load = async f => createImageBitmap(await (await fetch('/out/page/app/' + f)).blob());
  const paper = await load(app.paper.file), now0 = await load(app.now0.file), S = app.scale;
  const cv = new OffscreenCanvas(paper.width, paper.height), g = cv.getContext('2d');
  g.drawImage(paper, 0, 0); g.drawImage(now0, 0, Math.round(app.now0.y * S));
  plate = ctx.texture(cv).tex; paper.close(); now0.close();
  lut = unlookTable(ctx); layers = [0, 1].map(() => ({ r: ctx.layer(), s: ctx.layer() })); mapL = ctx.layer(); P = seedSpecks(G, 1);
  // a light of each strand: a hot heart in a glow of its hue
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  sprites = col.s.slice(0, 4).map(h => { const c = new OffscreenCanvas(64, 64), q = c.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32), [r, gg, b] = hx(h), w = v => Math.round(v + (255 - v) * 0.7);
    gr.addColorStop(0, `rgba(${w(r)},${w(gg)},${w(b)},1)`); gr.addColorStop(0.16, `rgba(${r},${gg},${b},0.85)`); gr.addColorStop(0.45, `rgba(${r},${gg},${b},0.16)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    q.fillStyle = gr; q.fillRect(0, 0, 64, 64); return c; });

  const v3 = c => `vec3(${c.map(x => x.toFixed(6)).join(', ')})`, f1 = x => x.toFixed(4);
  const LAMP = `uniform vec3 uLight; uniform vec2 uLevel;
    float lamp(vec2 p){ vec2 d = (p - uLight.xy) * vec2(1.0, 1.25) / uLight.z; return (uLevel.x + uLevel.y / (1.0 + 1.6 * dot(d, d))) * (0.3 + 0.7 * smoothstep(-10.0, 46.0, p.y) * smoothstep(-10.0, 40.0, 804.0 - p.y)); }`;
  pageP = ctx.shader(`uniform sampler2D uPlate, uRiver, uSpeck; uniform vec2 uCam, uBank; uniform float uPaperH, uReveal, uAlpha, uSpeckGain, uDim, uWarm;
    uniform vec4 uS0, uS1, uS2, uS3, uS4, uWarmR, uRiv; uniform float uText; uniform vec4 uLv; uniform float uLv4; ${UNLOOK} ${LAMP}
    const vec3 PAPER = ${v3([1, 3, 5].map(i => parseInt(col.paper.slice(i, i + 2), 16) / 255))};
    float inbox(vec2 p, vec4 r, float s){ return smoothstep(r.x - s, r.x + s, p.x) * smoothstep(r.z + s, r.z - s, p.x) * smoothstep(r.y - s, r.y + s, p.y) * smoothstep(r.w + s, r.w - s, p.y); }
    vec3 paper(vec2 d){ return texture(uPlate, vec2(d.x / 800.0, 1.0 - d.y / uPaperH)).rgb; }
    void main(){
      vec2 p = PX, d = vec2((p.x - ${f1(LEFT)}) / uCam.x + ${f1(app.ask.x)}, p.y / uCam.x + uCam.y);
      float pane = smoothstep(-0.5, 0.5, d.x * uCam.x) * smoothstep(-0.5, 0.5, (800.0 - d.x) * uCam.x) * smoothstep(-0.5, 0.5, d.y * uCam.x) * (1.0 - smoothstep(uPaperH - 60.0, uPaperH - 4.0, d.y));
      vec3 c = PAPER;
      if (pane > 0.0) { float e = 0.25 / uCam.x;               // four places inside the film pixel
        c = 0.25 * (paper(d + vec2(e, e)) + paper(d + vec2(-e, e)) + paper(d + vec2(e, -e)) + paper(d - vec2(e, e))); }
      vec2 uv = vec2(p.x / ${f1(PW)}, 1.0 - p.y / ${f1(PH)});
      vec4 r = texture(uRiver, uv), s = texture(uSpeck, uv);
      // the page is drawn in round its river: nearest the banks first
      float dx = max(max(uBank.x - p.x, p.x - uBank.y), 0.0), w = max(smoothstep(0.0, 1.0, uReveal * 2.4 - dx / 800.0), r.a);
      // where the light is: the whole page stands in uDim of it, and what is spoken of in all of it
      float f = max(max(max(uLv.x * inbox(p, uS0, 14.0), uLv.y * inbox(p, uS1, 26.0)), max(uLv.z * inbox(p, uS2, 26.0), uLv.w * inbox(p, uS3, 26.0))), uLv4 * inbox(p, uS4, 30.0));
      f = mix(uDim, 1.0, f) * mix(uText, 1.0, inbox(p, uRiv, 14.0));          // through a dissolve the words go down and come up; the river stays
      vec3 lit = unlook(c * (1.0 - r.a) + r.rgb) * pane * w * f + pow(s.rgb, vec3(2.2)) * uSpeckGain * pane;
      lit *= 1.0 + uWarm * inbox(p, uWarmR, 22.0) * vec3(1.5, 1.05, 0.5);                       // the decision light, on the figure as it is said
      lit += vec3(0.010, 0.011, 0.012) * w * f * smoothstep(3.0, 0.0, abs((800.0 - d.x) * uCam.x));                 // the sheet's edge catches the lamp
      o = vec4(lit * lamp(p) * uAlpha, pane * w * uAlpha); }`);
  riseP = ctx.shader(`uniform sampler2D uFilm, uPool, uMap; uniform mat3 uM; uniform float uPoolMix, uHasFilm, uHasPool, uFilmW, uMapW, uMask; ${LAMP}
    vec3 film(vec2 p){ vec3 q = uM * vec3(p, 1.0); if (q.z <= 1e-5) return vec3(0.0); vec2 l = q.xy / q.z;
      if (l.x < 0.0 || l.x > ${f1(PW)} || l.y < 0.0 || l.y > ${f1(PH)}) return vec3(0.0);
      float edge = smoothstep(0.0, 160.0, l.x) * smoothstep(0.0, 160.0, ${f1(PW)} - l.x) * smoothstep(0.0, 90.0, l.y) * smoothstep(0.0, 60.0, ${f1(PH)} - l.y);      // the frame's own edges never show
      return texture(uFilm, vec2(l.x / ${f1(PW)}, 1.0 - l.y / ${f1(PH)})).rgb * mix(1.0, edge, uMask); }
    void main(){
      vec3 c = vec3(0.0);
      if (uHasFilm > 0.5 && uFilmW > 0.0) { for (int j = 0; j < 4; j++) c += film(PX + (vec2(float(j % 2), float(j / 2)) + 0.5) / 2.0 - 0.5); c *= 0.25 * uFilmW; }
      if (uMapW > 0.0) { vec4 m = texture(uMap, vUv); c += pow(m.rgb, vec3(2.2)) * 1.6 * uMapW * lamp(PX); }
      if (uHasPool > 0.5) c = mix(texture(uPool, vUv).rgb, c, uPoolMix); else c *= uPoolMix;
      o = vec4(c, 1.0); }`);
  insetP = ctx.shader(`uniform sampler2D uTex; uniform vec4 uBox, uCrop; uniform float uMul, uWarm;
    void main(){ vec2 u = (PX - uBox.xy) / uBox.zw; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) { o = vec4(0.0); return; }
      vec3 c = vec3(0.0); for (int j = 0; j < 16; j++) { vec2 q = uCrop.xy + (u + ((vec2(float(j % 4), float(j / 4)) + 0.5) / 4.0 - 0.5) / uBox.zw) * uCrop.zw; c += texture(uTex, vec2(q.x, 1.0 - q.y)).rgb; } c /= 16.0;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, l * vec3(1.0, 0.8796, 0.6724) * 1.15, uWarm * smoothstep(0.5, 2.5, l));      // the verdict's own white, where the river's shots grade it so
      vec2 v = (u - 0.5) * vec2(1.0, 0.6); c *= 0.62 + 0.5 / (1.0 + 5.0 * dot(v, v));              // under a lamp of its own
      o = vec4(c * uMul, uMul); }`);

  if (DEV.pool) night = await ctx.use('kA_night');
  if (DEV.river) river = await ctx.use('river');
  const files = {};
  for (const [key, s] of Object.entries(INSETS)) {
    if (s.scene) { if (DEV.river) insetSrc[key] = { scene: river, local: Ts => Ts, opts: {}, gain: s.gain || 1, crop: s.crop || [0, 0, 1, 1], warm: !!s.warm, at: T => s.at(T) }; continue; }
    if (s.file === 'lot' ? !DEV.lot : !DEV.insets) continue;
    const url = s.file === 'bookB' ? '/src/timeline.d/bookB.json' : '/src/timeline.d/lot.json';      // (named whole, so that the render's keys see them)
    files[url] ??= await (await fetch(url)).json();
    const shot = files[url].shots.find(x => x.id === s.shot); if (!shot) throw new Error(`app_page: ${url} has no shot ${s.shot} for ${key}`);
    const { look, ...opts } = shot.opts || {};
    if (s.night !== undefined) opts.night = s.night;
    insetSrc[key] = { scene: await ctx.use(shot.scene), local: Ts => (shot.offset || 0) + (shot.speed || 1) * (Ts - shot.start), opts, gain: (s.gain || 1) * 2 ** (look?.exposure || 0), crop: s.crop || [0, 0, 1, 1], warm: false, at: T => s.at(T, shot) };
  }
}

/* ---- the map: the valley from above, by the page's routine, with the film's lights */
// the map's camera at s (0: low over the mouth, looking back up the valley; 1: straight down, square on the gates' framing)
function mapCam(s) {
  const c = F0.gates, th = TILT * (1 - s), sn = Math.sin(th), cs = Math.cos(th), cxR = fx(c, app.strata.x + G.cx), dx = (960 - cxR) * (1 - smooth(s * 1.25)), z = 1 + (NEAR - 1) * (1 - s);
  return (x, y) => { const sx = fx(c, app.strata.x + x), Y = fy(c, app.strata.y + y) - PIVOT, k = FOCAL / Math.max(120, FOCAL - Y * sn); return [cxR + dx + (sx - cxR) * k * z, PIVOT + Y * cs * k * z, k * z]; };
}
function drawMap(ctx, Tm, s, m) {
  const g = mapL.g, cam = mapCam(s); mapL.clear();
  // the water: the page's bands, through the camera (a 2D context that only knows how to fill a path)
  const via = { save() {}, restore() {}, beginPath() { g.beginPath(); }, closePath() { g.closePath(); }, fill() { g.fill(); },
    moveTo(x, y) { const q = cam(x, y); g.moveTo(q[0], q[1]); }, lineTo(x, y) { const q = cam(x, y); g.lineTo(q[0], q[1]); },
    set globalAlpha(v) { g.globalAlpha = v * (0.30 + 0.25 * m); }, set fillStyle(v) { g.fillStyle = v; }, set globalCompositeOperation(v) {} };
  g.save(); drawBase(via, model, Dfull, G, { ...col, paper: 'rgba(0,0,0,0)' }, { ghosts: false, labels: false, gateNumbers: false, mouth: false, step: 6 }); g.restore();
  // the lights: each of the page's specks, a round light at its place
  g.save(); g.globalCompositeOperation = 'lighter';
  const r0 = 8 - 4 * m;
  drawSpecks({ save() {}, restore() {} }, model, Dfull, G, col, P, Tm, { emit(x, y, j, a) { const q = cam(x, y); if (q[1] < -20 || q[1] > PH + 20) return; const r = Math.max(2.0, r0 * Math.min(q[2], 2.2)); g.globalAlpha = Math.min(1, a * 0.85); g.drawImage(sprites[j], q[0] - r, q[1] - r, 2 * r, 2 * r); } });
  g.restore(); mapL.upload();
}
function drawRise(ctx, Tm) {
  const r0 = T.rise[0], lift = 0;                                  // (the river's frame is left as it is: tipped, its lights smear)
  const s = ctx.ease.glide(span(Tm, r0 + 0.9, T.rise[1] - 0.1), 1), mapW = smooth(span(Tm, r0 + 0.15, r0 + 1.0)), m = smooth(span(Tm, T.draws[0] - 0.15, T.draws[0] + 0.85));
  if (mapW > 0) drawMap(ctx, Tm, s, m);
  // the river's last frame tips a little as the camera leaves it (the valley floor is a plane: one homography of that frame)
  const low = [], up = [];
  for (const d of [1, 5]) for (const Xp of [0, PW]) { low.push([960 + (Xp - 960) / d, HORIZON_Y + (PH - HORIZON_Y) / d]); up.push([Xp, PH - (d - 1) * 200]); }
  const now = low.map((p, i) => mixv(p, up[i], lift));
  const filmT = river ? ctx.renderScene(river, riverTime(Tm), {}) : null, poolT = night && Tm < T.river[1] + F ? ctx.renderScene(night, poolTime(Tm), {}) : null;
  ctx.pass(riseP, { uFilm: filmT || plate, uPool: poolT || plate, uMap: mapL.tex, uHasFilm: filmT ? 1 : 0, uHasPool: poolT ? 1 : 0, uM: homography(now, low),
    uPoolMix: smooth(span(Tm, T.river[0], T.river[1])), uFilmW: 1 - smooth(span(Tm, r0 + 0.3, r0 + 1.3)), uMapW: mapW, uMask: smooth(span(Tm, r0, r0 + 0.5)),
    uLight: [fx(F0.gates, app.strata.x + G.cx) + 200 * (1 - s), 400, 900], uLevel: [LIGHT.amb + 0.3, LIGHT.key] });
}

/* ---- the page under one framing, lit for what it is there to show */
function lighting(c, kind, Tm) {
  const none = [0, 0, 0, 0], riv = [fx(c, app.strata.x + G.x0) - 10, fy(c, app.strata.y + G.top) - 6, fx(c, app.strata.x + G.x0 + G.W) + 34, fy(c, app.strata.y + G.bot)];
  const L = { uDim: 1, uRiv: riv, uS0: riv, uS1: none, uS2: none, uS3: none, uS4: none, uLv: [1, 0, 0, 0], uLv4: 0, uWarm: 0, uWarmR: none, uLight: [520, 330, 900] };
  if (kind === 'land') { L.uDim = 0.55; L.uLight = [fx(c, app.strata.x + G.cx), 400, 900]; }
  if (kind === 'gates') {
    const at = lampAt(Tm), k = Math.round(at), near = j => Math.max(0, 1 - Math.abs(at - j)), title = j => { const cd = app.cards[j + 1]; return box(c, cd.x + 6, cd.y + 10, cd.w - 12, j === 0 ? 50 : 72); };
    const cd = app.cards[k + 1];
    L.uDim = 0.24; L.uS1 = title(0); L.uS2 = title(1); L.uS3 = title(2); L.uS4 = box(c, cd.x, cd.y, cd.w, cd.h);
    L.uLv = [1, ...[0, 1, 2].map(j => Math.max(smooth(near(j)), at > j ? 0.42 : 0))]; L.uLv4 = 0.40 * smooth(near(k) * 1.6);
    L.uLight = [560, gateY(0) + (gateY(2) - gateY(0)) * at / 2, 760];
  }
  if (kind === 'foot') {
    const d = app.decide, on85 = smooth(span(Tm, T.foot[0] + 1.9, T.foot[0] + 2.3)) * (1 - smooth(span(Tm, T.foot[0] + 4.6, T.foot[0] + 5.6))), on89 = smooth(span(Tm, T.foot[0] + 6.0, T.foot[0] + 6.4));
    L.uDim = 0.16; L.uS0 = box(c, d.x, d.y, d.w, d.h); L.uLv = [1, 0, 0, 0]; L.uLight = [470, 330, 780];
    L.uWarm = Math.max(on85, on89) * 0.4; L.uWarmR = on89 > 0 ? box(c, d.x + 14, d.y + d.h * 0.425, d.w - 28, d.h * 0.13) : box(c, d.x + 14, d.y + d.h * 0.045, d.w - 28, d.h * 0.19);
  }
  return L;
}
function drawPage(ctx, Tm, c, kind, n, alpha, blend, text = 1) {
  const a = animAt(Tm), D = chain(model, a), Lr = layers[n];
  const y0 = c.y0 - app.strata.y - 30, y1 = y0 + PH / c.K + 60, lab = kind === 'land' ? smooth(span(Tm, T.draws[0] + 0.5, T.draws[0] + 1.5)) : 1;
  const inFrame = y1 > G.top && y0 < G.bot;
  for (const [L, fn] of [[Lr.r, g => drawBase(g, model, D, G, col, { y0, y1, labelAlpha: lab, gateNumbers: lab > 0.5 })], [Lr.s, g => drawSpecks(g, model, D, G, col, P, Tm, { y0, y1, alpha: kind === 'land' ? smooth(span(Tm, T.draws[0] + 0.3, T.draws[0] + 0.9)) : 1, size: [2.2, 3.6] })]]) {
    L.clear(); if (inFrame) { L.g.save(); L.g.translate(LEFT + (app.strata.x - app.ask.x) * c.K, (app.strata.y - c.y0) * c.K); L.g.scale(c.K, c.K); fn(L.g); L.g.restore(); } L.upload(); }
  const rx = fx(c, app.strata.x + G.x0), out = 1 - smooth(span(Tm, X.out[0], X.out[1]));
  ctx.pass(pageP, { uPlate: plate, uRiver: Lr.r.tex, uSpeck: Lr.s.tex, uCam: [c.K, c.y0], uPaperH: app.paper.h, uReveal: kind === 'land' ? span(Tm, T.draws[0] + 0.25, T.draws[1] - 0.2) : 1, uBank: [rx - 12, rx + G.W * c.K + 12],
    uAlpha: alpha * out, uText: text, uSpeckGain: 1.5, uLut: lut, uFloor: FLOOR, uLevel: [LIGHT.amb, LIGHT.key], ...lighting(c, kind, Tm) }, { blend });
}
export function draw(ctx, t, opts = {}) {
  const w = smooth(span(t, T.draws[0], T.draws[0] + 0.9));         // the map gives way to the page's own river as its lights become specks
  if (w < 1) drawRise(ctx, t);
  if (w > 0) { const v = viewAt(F0, t);
    drawPage(ctx, t, v.a, v.ia, 0, v.b ? 1 : w, w < 1 || t > X.out[0] ? 'over' : 'none', 1 - smooth(v.w * 2));
    if (v.b) drawPage(ctx, t, v.b, v.ib, 1, v.w, 'over', smooth(v.w * 2 - 1)); }
  const s = t < X.out[1] ? Type.insetAt(t) : null;
  if (s && insetSrc[s.id]) { const src = insetSrc[s.id], Ts = src.at(t), b = [s.box[0], insetY(s.id), s.box[2], s.box[3]];
    ctx.pass(insetP, { uTex: ctx.renderScene(src.scene, src.local(Ts), src.opts), uBox: b, uCrop: src.crop, uMul: s.k * src.gain, uWarm: src.warm ? 1 : 0 }, { blend: 'over' }); }
}
// The numbers the narrator says, where the page shows them, as the film set its own (mono 72): the blue share after each
// clue, counted by the page's arithmetic as the river counts it; then the line and the verdict.
export function figuresAt(t) {
  const a = animAt(t), D = chain(model, a), out = [], gone = 1 - smooth(span(t, X.toFoot[0], X.toFoot[0] + 0.5)), at = lampAt(t);
  if (t > X.toGates[1] - 0.3) [0, 1, 2].forEach(k => { const up = smooth(span(t, T.count[k][0] - 0.5, T.count[k][0] - 0.1)) * gone; if (up > 0) out.push({ text: String(Math.round(D.stages[k + 1][0] * 100)), y: gateY(k), colour: Type.C.hue[0], alpha: up * (0.5 + 0.5 * Math.max(0, 1 - Math.abs(at - k))) }); });
  const f = T.foot[0], end = 1 - smooth(span(t, X.out[0], X.out[0] + 0.4));
  const a85 = smooth(span(t, f + 1.9, f + 2.3)) * end, a89 = smooth(span(t, f + 6.0, f + 6.4)) * end;
  if (a85 > 0) out.push({ text: String(BAR_PCT), y: rowY('bar'), colour: Type.C.stones, alpha: a85 * (1 - 0.5 * a89) });
  if (a89 > 0) out.push({ text: String(WALK_AWAY_PCT[3]), y: rowY('walk'), colour: Type.C.decision, alpha: a89 });
  return out;
}
export function type(ctx, g, t, opts = {}) {
  if (opts.type === false) return;
  const o = { haloColour: Type.C.black };
  Type.pageCaption(ctx, g, t, { ...CAPTION, ...o });
  if (t < Type.CUE.address.grow) Type.address(ctx, g, t, { ...CAPTION, ...o });
  const s = t < X.out[1] ? Type.insetAt(t) : null, iy = s ? insetY(s.id) : 0;
  if (s) (s.id === 'inset-stones' ? insetStones : Type.inset)(ctx, g, t, { y: iy, ...o });      // (the stones' label says two lines: D3-5)
  const figs = figuresAt(t);
  for (const f of figs) {
    const m = Type.mono(g, f.text, FIGURE_X, Math.round(f.y + 26), Type.SIZE.line, { colour: f.colour, alpha: f.alpha, track: -0.02, weight: 500, halo: 1, haloSpread: 8, ...o });
    // one thin rule in the figure's colour, from the figure to the story, while its inset is up
    // (where the story's box cannot come down to the figure's row, the rule turns up to the box's corner)
    if (s && f.y >= iy - 2 && f.y <= iy + Type.INSET.h + 50) { const x1 = s.box[0] - 8, y = Math.round(f.y) - 1, yb = iy + Type.INSET.h; g.save(); g.globalAlpha *= 0.7 * s.k * f.alpha; g.fillStyle = f.colour;
      g.fillRect(FIGURE_X + 112, y, x1 - (FIGURE_X + 112), 2); if (y > yb) g.fillRect(x1 - 2, yb, 2, y - yb); g.restore(); }
  }
}
