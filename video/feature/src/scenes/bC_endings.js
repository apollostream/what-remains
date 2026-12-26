// bC_endings.js : S10 from its second shot, "a hundred endings" (cut list S10.2 to S10.5; film 452.5 to 502.5), drawn
// (ruling 27). Local time 0 is film 452.5 and every time below is read from src/events.json. One take.
//
//   door-full-frame   the door of the first telling, the very frames of bC_door, full frame. It is one tile of a
//                     hundred (the one truth/lights.mjs names, ENDINGS.hero) held so close that it is the picture.
//   tiles-divide-*    the camera steps back, in step: 4 copies, 25, a hundred, ten by ten, tiles 192 by 80.4. Each
//                     step is a pull-back about the one picture, so no copy is ever cut but by the frame's edge.
//   tiles-stop        eighty-nine stop where they stand, each at its own instant (ENDINGS.tiles[i].stop, seed 1890):
//                     the smoke halts over the roof, the warmth drains, and what is left is an ember with its own
//                     hue: 46 orange, 30 green, 13 amber. Here and only here the possibility hues touch the picture
//                     book, and only as embers. Eleven stay warm, their smoke still rising. Three seconds held.
//   years-in-eleven   in the eleven the years go on (bC_home: a year is nine seconds) while the camera goes back
//                     to the tile it came out of, until it is 1,536 wide with its stopped neighbours as a border.
//   shadow-walks      one long shadow comes in from the right across the foot of that picture and walks out of its
//                     left edge. It is yours: the figure of the kit (things.js figure, YOU), thrown by a sun low
//                     behind and to the right, so the shadow goes before. The walker is never seen: the feet come
//                     down on the picture's lower edge. The steps are heard from shadow-walks.t0 (484.0), one every
//                     0.569 s (exported: FOOTFALLS, 33 local times; film = 452.5 + these; the last is
//                     shadow-walks.t1); the shadow's head comes into the picture at about 487.3, the whole figure
//                     is on the open road, clear of every other shadow, and the last of it has left the picture's
//                     left edge by 500.5. The last four steps are heard over the empty street. The years end where
//                     they began, at the dusk of the door, and the lamp indoors is switched on after it has gone.
// The picture is drawn once a frame (bC_home) and laid a hundred times by one pass; a stopped tile is the picture
// at the instant it stopped, drawn once and kept (six instants across the two seconds: a stopped tile is never
// more than a fifth of a second from its own). The eleven do not keep one clock: from years-in-eleven on they
// are three households whose years run at three paces (the tile the camera goes back to keeps the picture's own).
// The door and the tiles are framed as the door of S02 is (bC_home doorCam); as the camera goes back to its one
// tile the picture widens to the whole sheet (HOME), which has the road at its foot that the shadow crosses.
import { ENDINGS, FRAME } from '../../truth/lights.mjs';
import { HYP } from '../../truth/facts.mjs';
import EV from '../events.json' with { type: 'json' };
import { createBook, smooth, ellipse, limb } from '../book/book.js';
import * as T from '../book/things.js';
import { drawHome, doorCam, yearsPhase, YEAR, HOME, LAMP_ON } from './bC_home.js';
export const id = 'bC_endings';
export const duration = 50;

// ---- the cut (local seconds), from the events
const ev = k => EV.picture.find(e => e.id === k), T0 = EV.shots.find(s => s.id === 'S10.2').t0;
const DIVIDE = ['tiles-divide-4', 'tiles-divide-25', 'tiles-divide-100'].map(k => ev(k).t - T0), DIVIDE_DUR = 0.9;
const STOP0 = ev('tiles-stop').t0 - T0, SETTLE = 12 / 24, STOP_SPAN = ev('tiles-stop').t1 - ev('tiles-stop').t0 - SETTLE;
const YEARS0 = ev('years-in-eleven').t0 - T0, PUSH1 = ev('years-in-eleven').t1 - T0, ZOOM = ev('years-in-eleven').ends_w_px / ENDINGS.tileW;
const WALK0 = ev('shadow-walks').t0 - T0, WALK1 = ev('shadow-walks').t1 - T0;
const NSNAP = 6;
export const stopFrame = tile => Math.round(tile.stop * STOP_SPAN * 24);       // frames after STOP0
const snapOf = tile => Math.min(NSNAP - 1, Math.floor(tile.stop * NSNAP)), snapClock = k => STOP0 + (k + 0.5) / NSNAP * STOP_SPAN;

// ---- the years in the eleven: three years, and the third ends at the dusk it began from; the lamp indoors is
// switched on at LAMP_AT, after the shadow has left the picture
const LAST = 2.875, S_LAST = LAST * YEAR, LAMP_AT = WALK1 - 1.3, GONE = WALK1 - 1.7;
const K_IN = (yearsPhase(S_LAST + 0.01) - yearsPhase(S_LAST - 0.01)) / 0.02;    // the pace the years arrive with
export function phaseAt(t) {
  const s = t - YEARS0; if (s <= 0) return 0; if (s < S_LAST) return yearsPhase(s);
  const d = s - S_LAST, D = LAMP_AT - YEARS0 - S_LAST, need = LAMP_ON - 0.875 + 0.0005, c = (need - K_IN * D) / (D * D);   // a parabola from the evening to the switch, then on at its own pace
  return LAST + Math.min(d < D ? K_IN * d + c * d * d : need + Math.max(K_IN + 2 * c * D, 0.004) * (d - D), 0.12);
}
// the other households' years: the same year, at another pace
const PACE = [1, 1.24, 0.8], phaseOfGroup = g => t => g ? (t <= YEARS0 ? 0 : yearsPhase((t - YEARS0) * PACE[g])) : phaseAt(t);
// the camera inside the tile: the door's, and from years-in-eleven it widens to the whole sheet
const camIn = (B, t) => { if (t <= YEARS0) return doorCam(B, t); const a = doorCam(B, YEARS0), u = B.ease.glide(B.ease.span(t, YEARS0, WALK0 - YEARS0)); return { x: a.x + (HOME.x - a.x) * u, y: a.y + (HOME.y - a.y) * u, zoom: a.zoom * Math.pow(HOME.zoom / a.zoom, u) }; };

// ---- the one who walks past. Figure units: one is the walker's height. The gait is a walk and not a pose: a
// foot is planted and stays where it was planted while the body passes over it, the other swings through, the
// knees come from the lengths of the legs, the arms answer the legs, the head dips as each heel comes down. The
// pace is that of someone leaving: a step every 0.57 s, each 0.43 of the walker's height (about 1.3 m/s).
const NSTEP = 32, STEP_T = (WALK1 - WALK0) / NSTEP, GAIT = { T: 2 * STEP_T, duty: 0.60, thigh: 0.245, shin: 0.235 };
const H = 265, KX = -2.2, KY = -0.55, CRX = -0.22, CRY = 0.92, TAPER = 0.0005, FOOT_Y = 801;   // pixels of the sheet; where a unit of height, and of width, goes on the road
const X_GONE = -0.34 * H, X_IN = 1920 - KX * H * 1.0, T_IN = WALK0 + 2.7;       // where the pelvis is when the last of it has left; and when its head comes in
const V = (X_IN - X_GONE) / H / (GONE - T_IN), STRIDE = V * STEP_T;            // figure units a second; and a step
export const FOOTFALLS = Array.from({ length: NSTEP + 1 }, (_, n) => WALK1 - (NSTEP - n) * STEP_T);
function gait(tau) {                                                           // tau: seconds; 0 is a heel strike of leg 0
  const { T: P, duty, thigh, shin } = GAIT, r0 = STRIDE / 2, J = {}, cl = u => Math.max(0, Math.min(1, u)), s3 = u => u * u * (3 - 2 * u);
  const ph = 0.452 - 0.02 * Math.cos(4 * Math.PI * tau / P), px = V * tau;     // the pelvis: lowest as a heel strikes
  J.ph = ph; J.lean = 0.07 + 0.015 * Math.sin(4 * Math.PI * tau / P);
  for (let i = 0; i < 2; i++) {
    const c = tau / P + i * 0.5, n = Math.floor(c), f = c - n, plant = k => V * P * (k - i * 0.5) + r0;
    let ax, ah, pitch;
    if (f < duty) { const off = s3(cl((f - 0.40) / (duty - 0.40))); ax = plant(n) + 0.03 * off; ah = 0.03 + 0.05 * off; pitch = f < 0.1 ? 0.35 * (1 - f / 0.1) : -0.7 * off; }
    else { const s = (f - duty) / (1 - duty); ax = plant(n) + 0.03 + (plant(n + 1) - plant(n) - 0.03) * s3(s); ah = 0.03 + 0.05 * (1 - s) * (1 - s) + 0.06 * Math.sin(Math.PI * s); pitch = -0.7 + 1.05 * s3(cl(s * 1.15)); }
    const dx = ax - px, dy = ah - ph, D = Math.min(Math.hypot(dx, dy), thigh + shin - 0.002), base = Math.atan2(dy, dx), al = Math.acos((thigh * thigh + D * D - shin * shin) / (2 * thigh * D)), ka = base + al;
    const A = -0.62 * Math.cos(2 * Math.PI * f + 0.3), flex = 0.2 + 0.45 * cl(A / 1.2 + 0.5);                   // the arm of the same side swings against its leg
    J['leg' + i] = { knee: [thigh * Math.cos(ka), ph + thigh * Math.sin(ka)], ankle: [dx, ah], toe: [dx + 0.066 * Math.cos(pitch), ah - 0.012 + 0.066 * Math.sin(pitch)], A, flex };
  }
  return J;
}
// The shadow, as polygons on the road, in the sheet's pixels. A point of the walker (f forward, z to the side
// nearest us, h up) lies at pelvis - f + (CRX, CRY) z + (KX, KY) h: the kit's cast, with the stride added.
function walkerShadow(B, t, alpha) {
  const tau = t - WALK1, J = gait(tau), X0 = X_GONE - V * H * (t - GONE), up = J.ph - 0.5, W = 0.96 * H;
  if (X0 > 1920 + 700 || X0 < -200) return;
  const P = (f, z, h) => { const w = z / (1 + TAPER * h * H); return [X0 - f * H + CRX * w * H + KX * h * H, FOOT_Y + CRY * w * H + KY * h * H]; };
  const body = (z, y) => P(J.lean * (-y - 0.5), z, -y + up);                   // a point of the kit's standing figure (x across, y up negative), leaning into the walk
  const sh = 0.112, so = sh + 0.026, coat = T.YOU.coat, hem = T.YOU.hem, polys = [];
  for (let i = 0; i < 2; i++) {
    const z = (i ? -1 : 1) * 0.055, L = J['leg' + i], hip = P(0, z, J.ph), kn = P(L.knee[0], z, L.knee[1]), an = P(L.ankle[0], z, L.ankle[1]), toe = P(L.toe[0], z, L.toe[1]);
    polys.push(limb(hip[0], hip[1], kn[0], kn[1], 0.052 * W, 0.037 * W), limb(kn[0], kn[1], an[0], an[1], 0.037 * W, 0.024 * W), limb(an[0], an[1], toe[0], toe[1], 0.022 * W, 0.015 * W));
    const sz = (i ? -1 : 1) * (so - 0.03), s = [J.lean * 0.28, 0.782 + up], e = [s[0] + 0.165 * Math.sin(L.A), s[1] - 0.165 * Math.cos(L.A)], hd = [e[0] + 0.15 * Math.sin(L.A + L.flex), e[1] - 0.15 * Math.cos(L.A + L.flex)];
    const ps = P(s[0], sz, s[1]), pe = P(e[0], sz, e[1]), pd = P(hd[0], sz, hd[1]), pt = P(hd[0] + 0.045 * Math.sin(L.A + L.flex), sz, hd[1] - 0.045 * Math.cos(L.A + L.flex));
    polys.push(limb(ps[0], ps[1], pe[0], pe[1], 0.039 * W, 0.028 * W), limb(pe[0], pe[1], pd[0], pd[1], 0.028 * W, 0.02 * W), limb(pd[0], pd[1], pt[0], pt[1], 0.021 * W, 0.014 * W));
  }
  polys.push(smooth([[-0.03, -0.857], [0.03, -0.857], [sh * 0.62, -0.842], [so - 0.012, -0.812], [so, -0.77], [so - 0.006, -0.7], [0.09, -0.61], [0.1, -0.52], [coat, -hem], [coat, -hem], [-coat, -hem], [-coat, -hem], [-0.1, -0.52], [-0.09, -0.61], [-so + 0.006, -0.7], [-so, -0.77], [-so + 0.012, -0.812], [-sh * 0.62, -0.842]].map(p => body(p[0], p[1])), 2));
  const n0 = body(0, -0.83), n1 = body(0, -0.885); polys.push(limb(n0[0], n0[1], n1[0], n1[1], 0.026 * W));
  polys.push(ellipse(0, -0.937, 0.049, 0.063, 0, 24).map(p => body(p[0], p[1])));
  B.cast({ y0: 0, ax: 0, kx: 0, ky: -1, cross: [1, 0], alpha, edge: 1.5, seed: 31 }, () => polys.forEach((Q, i) => B.fill(Q, 'umber', { seed: i })));
}

// ---- the embers. A stopped tile is its own picture gone dark: the tree, the car and the house are still there to
// be seen, at the lightness of a coal, with only as much of its kind's hue as tells the kinds apart. This dark,
// the look's toe turns every hue toward red: EMBER_TURN is the degrees each is turned the other way so that,
// measured on the finished frame (out/tmp/bookC/tiles.py), a tile's mean hue is its token's.
const EMBER_L = [0, 0.275, 0.215, 0.285], EMBER_CHROMA = [0, 0.07, 0.024, 0.055], EMBER_TURN = [0.0, 36.8, 1.6, 17.5];
let B, prog, down, tilesTex, emberTint, snaps = null;
export function init(ctx) {
  B = createBook(ctx);
  const gl = ctx.gl, data = new Uint8Array(400), C = ctx.colour;
  if (ENDINGS.cols !== 10 || ENDINGS.rows !== 10 || ENDINGS.tiles.filter(t => t.warm).length !== ENDINGS.warm) throw new Error('bC_endings: the hundred tiles are not ten by ten');
  let nw = 0; ENDINGS.tiles.forEach((t, i) => { data[i * 4] = t.kind * 60; data[i * 4 + 1] = stopFrame(t); data[i * 4 + 2] = snapOf(t) * 40; data[i * 4 + 3] = 255 - 40 * (t.warm && i !== ENDINGS.hero ? [1, 2, 0][nw++ % 3] : 0); });   // alpha: which household's clock a warm tile keeps
  tilesTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tilesTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 10, 10, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  const lk = ctx.look, sceneOf = target => {                                   // colour.js sceneFor, without the rounding to a code value
    let x = target.map((v, i) => Math.max(v - lk.floor[i], 1e-6));
    for (let n = 0; n < 200; n++) { const out = C.grade(x, lk).map(C.eotf); x = x.map((v, i) => Math.max(v * Math.pow(target[i] / Math.max(out[i], 1e-9), 0.6), 0)); }
    return x;
  };
  emberTint = HYP.map((h, i) => {                                              // the kind's own hue angle at an ember's lightness and chroma (OKLCH)
    const [, , hue] = C.lch(C.hexLin(h.colour)), w = (hue + EMBER_TURN[i]) * Math.PI / 180;
    return sceneOf(C.oklabInv([EMBER_L[i], EMBER_CHROMA[i] * Math.cos(w), EMBER_CHROMA[i] * Math.sin(w)]).map(c => Math.max(c, 1e-5))).map((c, k) => c + lk.floor[k]);   // with the look's floor in it: see the pass
  });
  down = ctx.shader(`uniform sampler2D uA; void main(){ vec2 d = 0.5 / vec2(textureSize(uA, 0));
    o = 0.25 * (texture(uA, vUv + d * vec2(-1.0, -1.0)) + texture(uA, vUv + d * vec2(1.0, -1.0)) + texture(uA, vUv + d * vec2(-1.0, 1.0)) + texture(uA, vUv + d)); }`);
  prog = ctx.shader(`uniform sampler2D uTiles, uL0, uL1, uL2, uL3, uS0, uS1, uS2, uS3, uB0, uB1, uC0, uC1;
    uniform float uT, uGut, uStop0, uSettle, uNS;
    uniform vec3 uView, uTint1, uTint2, uTint3, uFloor;
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    vec3 pick(sampler2D a, sampler2D b, sampler2D c, sampler2D d, vec2 uv, float lod){
      float l = clamp(lod - 0.3, 0.0, 3.0), f = fract(l);
      vec3 x = l < 1.0 ? texture(a, uv).rgb : l < 2.0 ? texture(b, uv).rgb : texture(c, uv).rgb;
      vec3 y = l < 1.0 ? texture(b, uv).rgb : l < 2.0 ? texture(c, uv).rgb : texture(d, uv).rgb;
      return mix(x, y, l >= 3.0 ? 1.0 : f);
    }
    void main(){
      vec2 q = uView.xy + PX * uView.z, x = q / vec2(1920.0, 804.0);
      vec3 L = vec3(0.0);
      if (x.x >= 0.0 && x.x < 1.0 && x.y >= 0.0 && x.y < 1.0) {
        vec2 uv = fract(x * 10.0); ivec2 cell = ivec2(clamp(floor(x * 10.0), 0.0, 9.0));
        float lod = max(log2(10.0 * uView.z), 0.0);
        vec2 e = min(uv, 1.0 - uv) * vec2(192.0, 80.4) / uView.z;                // pixels of the screen to the tile's edge
        float gap = uGut > 0.0 ? 1.0 - smoothstep(uGut - 0.6, uGut + 0.6, min(e.x, e.y)) : 0.0;
        if (gap < 1.0) {
          vec4 st = texelFetch(uTiles, cell, 0);
          float kind = floor(st.r * 255.0 / 60.0 + 0.5), tstop = uStop0 + floor(st.g * 255.0 + 0.5) / 24.0, sn = floor(st.b * 255.0 / 40.0 + 0.5);
          vec2 tuv = vec2(uv.x, 1.0 - uv.y);
          if (kind > 0.5 && uT >= tstop) {                                       // one of the eighty-nine: stopped where it stood
            float m = 0.5 * exp2(min(lod, 3.0)) / 1920.0;
            vec3 img = pick(uS0, uS1, uS2, uS3, vec2((sn + clamp(tuv.x, m, 1.0 - m)) / uNS, tuv.y), lod);
            float u = clamp((uT - tstop) / uSettle, 0.0, 1.0), lum = dot(img, LUMA);
            float v = clamp((log2(max(lum, 1e-4) / 0.18) + 2.6) / 5.2, 0.0, 1.0);  // the picture's own lights and darks, as the look will show them
            vec3 tint = kind < 1.5 ? uTint1 : kind < 2.5 ? uTint2 : uTint3;
            vec3 ember = max(tint * (0.55 + 1.15 * pow(v, 1.6)) - uFloor, 0.0);   // scaled with the floor in and taken out again, so the dark of it keeps its hue
            float a = smoothstep(0.0, 0.45, u), b = smoothstep(0.2, 1.0, u);     // the warmth goes first, then the light
            L = mix(mix(img, vec3(lum), a), ember, b * b * (3.0 - 2.0 * b));
          } else { float grp = floor((1.0 - st.a) * 255.0 / 40.0 + 0.5);            // one of the eleven: its own household's years
            L = grp < 0.5 ? pick(uL0, uL1, uL2, uL3, tuv, lod) : grp < 1.5 ? pick(uB0, uB0, uB1, uB1, tuv, lod) : pick(uC0, uC0, uC1, uC1, tuv, lod); }
          L *= 1.0 - gap;
        }
      }
      o = vec4(L + vec3(0.0015, 0.0012, 0.0012) , 1.0);
    }`);
}

// a picture and its three halvings, in targets of the caller's
function halve(ctx, t0, levels) { let src = t0; levels.forEach(dst => { ctx.pass(down, { uA: src }, { target: dst }); src = dst; }); }

export function draw(ctx, t, opts = {}) {
  const E = ctx.ease, Tn = ENDINGS, hero = Tn.tiles[Tn.hero], W = ctx.W, Hh = ctx.H, out = ctx.out;
  // ---- the eighty-nine, each as it stood when it stopped: drawn once, the first time they are asked for
  if (t >= STOP0 && !snaps) {
    snaps = [0, 1, 2, 3].map(l => ctx.target(Math.round(W * NSNAP / (1 << l)), Math.round(Hh / (1 << l))));
    const one = ctx.target(W, Hh);
    for (let k = 0; k < NSNAP; k++) {
      ctx.into(one, () => { drawHome(B, { phase: 0, clock: snapClock(k), cam: camIn(B, snapClock(k)) }); B.end({}); });
      ctx.blit(one.tex, { rect: [k * 1920 / NSNAP, 0, 1920 / NSNAP, 804], target: snaps[0] });
    }
    halve(ctx, snaps[0], snaps.slice(1));
  }
  // ---- the picture, alive: the door, then the years; and in the one tile the camera goes back to, the walker
  const live = ctx.temp(W, Hh), walking = t > T_IN - 0.5 && t < GONE + 0.5, cam = camIn(B, t);
  ctx.into(live, () => {
    const S = drawHome(B, { phase: phaseAt(t), clock: t, cam, phaseOf: phaseAt, walker: walking ? (b, S) => walkerShadow(b, t, Math.max(S.shA, 0.7)) : null });
    B.end({ drain: opts.drain || 0 });
  });
  const mips = [1, 2, 3].map(l => ctx.temp(Math.round(W / (1 << l)), Math.round(Hh / (1 << l))));
  halve(ctx, live, mips);
  // ---- the other two households, while they can be seen living (small: half size and its quarter)
  let others = [[mips[0], mips[2]], [mips[0], mips[2]]];
  if (t > YEARS0 && t < PUSH1) others = [1, 2].map(g => {
    const a = ctx.temp(Math.round(W / 2), Math.round(Hh / 2)), q = ctx.temp(Math.round(W / 4), Math.round(Hh / 4)), b = ctx.temp(Math.round(W / 8), Math.round(Hh / 8)), f = phaseOfGroup(g);
    ctx.into(a, () => { drawHome(B, { phase: f(t), clock: t, cam, phaseOf: f }); B.end({ drain: opts.drain || 0 }); });
    halve(ctx, a, [q, b]); return [a, b];
  });
  // ---- the camera: what part of the ten-by-ten sheet the frame shows, as [left, top, width] in design pixels.
  // Four nested views: the one tile; it and three neighbours; twenty-five; all hundred.
  const c2 = [hero.col, Math.max(hero.row - 1, 0)], c5 = [Math.min(Math.max(hero.col - 1, 0), 5), Math.min(Math.max(hero.row - 3, 0), 5)];
  const R = [[hero.x, hero.y, Tn.tileW], [c2[0] * Tn.tileW, c2[1] * Tn.tileH, 2 * Tn.tileW], [c5[0] * Tn.tileW, c5[1] * Tn.tileH, 5 * Tn.tileW], [0, 0, FRAME.W]];
  let view = R[0];
  DIVIDE.forEach((t0, k) => {
    if (t < t0) return;
    const s = E.settle(E.span(t, t0, DIVIDE_DUR)), a = R[k], b = R[k + 1], w = a[2] * Math.pow(b[2] / a[2], s);
    const fix = i => (b[i] * a[2] - a[i] * b[2]) / (a[2] - b[2]);                // the point both views agree on: the step back is about it
    view = [fix(0) + (a[0] - fix(0)) * w / a[2], fix(1) + (a[1] - fix(1)) * w / a[2], w];
  });
  const hc = [hero.x + Tn.tileW / 2, hero.y + Tn.tileH / 2], fc = [FRAME.W / 2, FRAME.H / 2];
  const u = E.glide(E.span(t, YEARS0, PUSH1 - YEARS0)), zoom = Math.pow(ZOOM, u);
  if (t >= YEARS0) { const c = [hc[0] - (hc[0] - fc[0]) * (1 - u) / zoom, hc[1] - (hc[1] - fc[1]) * (1 - u) / zoom]; view = [c[0] - fc[0] / zoom, c[1] - fc[1] / zoom, FRAME.W / zoom]; }
  const gut = (2.0 + 2.5 * u) * E.settle(E.span(t, DIVIDE[0], 0.3));              // half the gap between tiles, in pixels of the screen
  const S = snaps || [live, ...mips];
  ctx.pass(prog, { uTiles: tilesTex, uL0: live, uL1: mips[0], uL2: mips[1], uL3: mips[2], uS0: S[0], uS1: S[1], uS2: S[2], uS3: S[3], uB0: others[0][0], uB1: others[0][1], uC0: others[1][0], uC1: others[1][1], uNS: NSNAP,
    uT: t, uView: [view[0], view[1], view[2] / FRAME.W], uGut: gut, uStop0: STOP0, uSettle: SETTLE, uTint1: emberTint[1], uTint2: emberTint[2], uTint3: emberTint[3], uFloor: ctx.look.floor }, { target: out });
}
