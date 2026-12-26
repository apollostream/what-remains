// render.js : draws the river world of state.js. The lot of a hundred pools, ten thousand lights, the stones, the
// paper weir, the steel door, the water, the haze, the low view. Scene-linear light only; the look is the engine's.
//
// Everything in the frame is the lights' own light. Each light is drawn as
//   flame    a small hot core and a skirt three times as wide. Out of focus it opens into a scope lens's oval
//            (bokeh.js): in the low view by its distance from the plane of focus, from overhead a little toward the
//            edges of the frame (the lens's field is not flat).
//   halo     the same light again about ten cores wide, at quarter size.
//   water    two pools of its light lying on the water, drawn into a MAP of the valley (not the screen), so the
//            camera sees them in perspective and stones, paper, steel and banks can ask what light reaches them.
//   streak   in the low view: its reflection lying on the water toward the camera, broken by the ripples.
// and the water, the bed under it, the banks, the far haze and the sky show only that light: the surface is a
// field of ripples that run downstream; from overhead it carries caustics on the bed (which lies deeper, so it
// slides against the lights as the camera travels) and glints; seen low it mirrors the glow that the far lights
// put into the haze above the horizon. Nothing else gives light (the stones keep a small floor so the bar of 85 can
// be found in the dark: script rule 4).
// RULE 4 (brightness is count) is kept by measurement, not by hoping the shares add up: once the lights run, the
// finished frame is measured (its mean, exactly, at a quarter size) and scaled so that its mean scene-linear light
// is M0 * (lights lit / 10,000) * exposure. The gain is a pure function of the frame, so of the time.
// The lot is the kerb team's cell (src/world, baked once), laid a hundred times.
// opts: { only: 'lights' } the possibility light alone, for the meter; { type: false } no type; { norm: false } the
// frame before it is scaled to its count (to see how far the scaling has to reach: tools/meter.cjs gives its mean).
import { HYP } from '../../truth/facts.mjs';
import { LIGHTS, LAMPS, LOT, STONES, u as seeded } from '../../truth/lights.mjs';
import { makeRiver, depthMap, H0, LP, HORIZON_Y, DECISION_GAIN } from './state.js';
import { createBokeh } from './bokeh.js';
import { createWorld } from '../world/world.js';
import * as Type from '../type/type.js';

export const duration = Infinity;
const N = LIGHTS.n;
export const M0 = 0.10;                             // mean scene-linear level of the lot with every lamp lit
const L0 = M0 * 1920 * 804 / N;                     // one light's whole output, in design px^2 of scene light
const SHARE = { core: 0.26, skirt: 0.22, halo: 0.18, pool: 0.16, wide: 0.18 };          // overhead
const LOW = { flame: 0.36, pool: 0.10, wide: 0.12, streak: 0.24 };                      // the low view: a quarter of the light lies in the reflections
const SKIRT_K = 3.3, HALO_K = 9.5, D_POOL = 56, D_WIDE = 150;                           // diameters: in cores, and across the valley in px
const ALONG = 2.7;                                  // from overhead a pool of light lies this much longer along the current than across it
const DUSK_SHARE = 0.10;                            // of the lot's light, the part that is every lamp's scatter over the whole lot
const P_LOW = 1.0;                                  // low view: a light's share of the frame's light falls as 1 / distance^P_LOW
const ELONG = 2.6;                                  // low view: on screen a pool of light on the water is this much taller than wide
const FOCUS = 2.3, COC_NEAR = 46, COC_FAR = 4.5;    // low view: focus at 2.3 times the near edge's distance; circle of confusion in px, nearer and farther
const LIFT = 16;                                    // low view: a light rides this far above the water (valley px), so its reflection is a thing apart from it
const OVAL = 0.74;                                  // a scope lens: the out-of-focus light is this wide for its height
const FALL = 10;                                   // overhead: circle of confusion in the corner of the frame, px
const WHITE_POOL = 0.3;                             // of the decision light's extra brightness, the part that goes into halo, pools and reflection: the rest stays in the flame, so the white water is still lights
const EMBER = 0.9, STONE_K = 14.0, STONE_FLOOR = 0.008, PAPER_K = 40.0, STEEL_K = 9.0;
const HAZE_K = 0.96;
const SKY_K = 2.4, AIR = 17000, BANK_K = 10.0;      // low view: the glow over the horizon, the length of the air, the light the banks take
const EDGE = 12, POOL_GAMMA = 1.35;                 // a lamp's light is faded out over EDGE px at its cell's edge, so that kerbs meet in dark and not at a seam
const LOT_DY = -36;                                 // type on the lot: from the kit's lanes (on the row lines) up into the dark of the cell, over its car
const OV = { rx: 45, ry: 43 };                      // the hundred lights of one lamp stand in an oval about its pool, thick in the middle: no rectangle for the eye

let river, world, bake, cell, sharp, disc, halo, mapS, mapW, lampU, streak, embers, lampEmbers, comp, profProg, meanProg, gainProg, meanBuf, stoneLayer, ovx, ovy;
let out8, dep, bri, size, flick, pal, emberC, stoneC, paperC, steelC, lampSum, lampCnt;
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const sstep = (a, b, x) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };
const mix = (a, b, v) => a + (b - a) * v;

// The baked cell, measured once: mean luminance of each layer and where the lamp's pool lies. Nothing about the
// cell is typed here, so when the kerb team changes it the lot keeps its light.
function measureCell(ctx, bake) {
  const gl = ctx.gl, w = bake.w, h = bake.h, px = new Float32Array(w * h * 4);
  const read = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  const ss = v => v * v * (3 - 2 * v), win = (x, y) => ss(Math.min(1, Math.min(x, w - x) / w * LOT.cellW / EDGE)) * ss(Math.min(1, Math.min(y, h - y) / h * LOT.cellH / EDGE));   // as in the shader
  read(bake.lamp); let s = 0, sx = 0, sy = 0, peak = 0, REF = 0;
  for (let o = 0; o < w * h * 4; o += 4) REF = Math.max(REF, lum([px[o], px[o + 1], px[o + 2]]));                 // the pool's brightest point keeps its value
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, L0_ = lum([px[o], px[o + 1], px[o + 2]]), L = Math.pow(L0_ / REF, POOL_GAMMA) * REF * win(x + 0.5, y + 0.5); s += L; sx += L * x; sy += L * y; if (L > peak) peak = L; }
  const lampMean = s / (w * h), cx = (sx / s + 0.5) / w * LOT.cellW, cy = (1 - (sy / s + 0.5) / h) * LOT.cellH;   // rows are read bottom first
  read(bake.sky); let d = 0; for (let o = 0; o < w * h * 4; o += 4) d += lum([px[o], px[o + 1], px[o + 2]]);
  return { lampMean, duskMean: d / (w * h), px: cx, py: cy, peak, ref: REF };
}

// The gates, for the picture and for the measure of the light they catch (the same code in both).
// gates(X, Y, shadow) -> rgb and coverage of paper or steel at a place in the valley; shadow: what it leaves of the water's light just below it.
const GATES = `
    uniform vec3 uPaper, uSteel; uniform vec2 uGate2, uGate3; uniform float uPx, uKp, uKs;
    uniform vec4 uG2x, uG2w, uG3x, uG3w, uWin, uLab; uniform sampler2D uGm, uGw;
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    float solid(float X, vec4 x0, vec4 w){ float open = 0.0;
      for (int k = 0; k < 4; k++) open = max(open, smoothstep(-uPx, uPx, X - x0[k]) * smoothstep(-uPx, uPx, x0[k] + w[k] - X));
      return 1.0 - open; }
    vec3 lightAt(vec2 XY){ vec2 uv = (XY - uWin.xy) * uWin.zw; uv.y = 1.0 - uv.y; if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0); return texture(uGm, uv).rgb + texture(uGw, uv).rgb; }   // the light lying on the valley at a place
    vec4 gates(float X, float Y, out float shadow){
      vec4 r = vec4(0.0); shadow = 1.0;
      // the paper weir: sheets standing on edge. Lit only by the light that reaches its upstream face.
      float gy = Y - uGate2.x;
      if (gy > -22.0 && gy < uGate2.y + 30.0) {
        float so = solid(X, uG2x, uG2w);
        vec3 Lp = lightAt(vec2(X, uGate2.x - 8.0)) + 0.7 * lightAt(vec2(X, uGate2.x - 40.0)) + 0.7 * lightAt(vec2(X, uGate2.x - 90.0));
        float u = (X + gy * 0.14) / 21.0 + 1.3 * vnoise(vec2(X / 41.0, 5.0)), si = floor(u), f = fract(u), hh = hash21(vec2(si, 3.0));
        float deep = uGate2.y * (0.72 + 0.28 * hh), lab = 0.0;
        for (int k = 0; k < 4; k++) lab = max(lab, smoothstep(-uPx, uPx, X - uLab[k]) * smoothstep(-uPx, uPx, uLab[k] + 68.0 - X) * smoothstep(8.0 - uPx, 8.0 + uPx, gy) * smoothstep(36.0 + uPx, 36.0 - uPx, gy));
        float body = max(smoothstep(-uPx, uPx, gy) * smoothstep(deep + uPx, deep - uPx, gy), lab) * so;
        float shade = max(1.4 * smoothstep(0.11, 0.03, f), mix(0.36, 0.2, f)) * (1.0 - 0.75 * smoothstep(0.88, 0.99, f)) * (0.72 + 0.56 * hh) * (0.9 + 0.2 * vnoise(vec2(X, gy) * 0.7));   // a sheet: its lit edge, its face, the dark where the next one stands
        shade = shade * mix(1.0, 0.5, smoothstep(0.0, deep, gy)) + 0.9 * smoothstep(2.6, 0.6, gy);   // the edge against the water catches the most
        shade = mix(shade, 1.25, lab);                                     // a plain face beside each opening, for its figure: a card set to face the water coming, so it is lit from far up the valley
        if (lab > 0.0) Lp += lab * 2.0 * (lightAt(vec2(X, uGate2.x - 150.0)) + lightAt(vec2(X, uGate2.x - 230.0)) + lightAt(vec2(X, uGate2.x - 320.0)) + lightAt(vec2(X, uGate2.x - 420.0)));
        shadow = 1.0 - 0.6 * so * (1.0 - body) * smoothstep(uGate2.y + 30.0, uGate2.y - 4.0, gy) * step(0.0, gy);   // its shadow on the water below
        shade *= 1.0 - 0.5 * smoothstep(2.4, 4.0, gy) * smoothstep(11.0, 5.0, gy);   // wet at the foot, where the water stands against it
        vec3 Lq = uKp * mix(vec3(dot(Lp, LUMA)), Lp, 0.42);                // cream paper: it takes the colour of the strand that lights it
        r = vec4(uPaper * shade * Lq / (1.0 + 1.3 * dot(Lq, LUMA)), body);
        if (gy < -uPx) r = vec4(uPaper * 0.55 * Lq / (1.0 + 1.3 * dot(Lq, LUMA)), 0.5 * so * smoothstep(-22.0, -1.0, gy) * (0.15 + 0.85 * smoothstep(0.3, 0.7, vnoise(vec2(X / 30.0, gy * 0.5 - uT * 1.6)))));   // and lies in the water in front of it, broken by the ripples
      }
      // the workshop door: dark steel, found by the light it stops and by the line of light along its upstream edge
      gy = Y - uGate3.x;
      if (gy > -1.0 && gy < uGate3.y + 30.0) {
        float so = solid(X, uG3x, uG3w);
        vec3 Lp = lightAt(vec2(X, uGate3.x - 8.0)) + 0.5 * lightAt(vec2(X, uGate3.x - 36.0));
        float body = smoothstep(-uPx, uPx, gy) * smoothstep(uGate3.y + uPx, uGate3.y - uPx, gy) * so;
        float brush = 0.55 + 0.6 * vnoise(vec2(X / 70.0, gy * 0.9)) + 0.25 * vnoise(vec2(X / 3.0, gy * 0.15));
        float seam = 1.0 - 0.7 * smoothstep(1.5, 0.5, abs(fract(X / 147.0) - 0.5) * 147.0);
        float rail = smoothstep(2.4, 0.7, abs(gy - 1.5)) + 0.12 * smoothstep(1.6, 0.4, abs(gy - uGate3.y + 2.0));
        shadow = 1.0 - 0.75 * so * (1.0 - body) * smoothstep(uGate3.y + 30.0, uGate3.y - 4.0, gy) * step(0.0, gy);
        r = vec4(uSteel * (uKs * Lp * (1.1 * brush * seam * mix(1.0, 0.12, smoothstep(0.0, uGate3.y, gy)) * (0.6 + 0.8 * vnoise(vec2(X / 2.0, gy * 0.08))) + 1.0 * rail * (0.6 + 0.8 * vnoise(vec2(X / 5.0, 2.0)))) + 0.005 * brush * seam), body);   // (a trace of its own, so the slit can be found in the dark)
      }
      return r;
    }`;

export async function init(ctx) {
  const events = await (await fetch(new URL('../events.json', import.meta.url))).json();
  river = makeRiver(events);
  world = await createWorld(ctx); bake = world.bakeCell(ctx, { scale: 4 }); cell = measureCell(ctx, bake);
  sharp = ctx.sprites(N); halo = ctx.sprites(N); embers = ctx.sprites(N); lampEmbers = ctx.sprites(LAMPS.length);
  disc = createBokeh(ctx.gl, N); streak = createBokeh(ctx.gl, N);
  mapS = ctx.sprites(N, { shape: 'quad' }); mapW = ctx.sprites(N, { shape: 'quad' }); lampU = new Float32Array(LAMPS.length * 4);
  stoneLayer = ctx.layer();
  out8 = new Float32Array(N * 8); dep = new Float32Array(N); bri = new Float32Array(N); size = new Float32Array(N); flick = new Float32Array(N * 2);
  lampSum = new Float32Array(LAMPS.length); lampCnt = new Float32Array(LAMPS.length);
  // No two lights are alike: about a stop either way in brightness (and the brighter are a little larger). The
  // mean is exactly 1 inside every class of lights that go out together, so the light of any stage is its count.
  const cls = new Map();
  for (let i = 0; i < N; i++) { bri[i] = Math.pow(2, 1.5 * (seeded(i, 0) + seeded(i, 1) + seeded(i, 3) - 1.5)); const k = LIGHTS.kind[i] * 4 + LIGHTS.gates[i], c = cls.get(k) || [0, 0]; c[0] += bri[i]; c[1]++; cls.set(k, c); }
  for (let i = 0; i < N; i++) { const c = cls.get(LIGHTS.kind[i] * 4 + LIGHTS.gates[i]); bri[i] *= c[1] / c[0];
    size[i] = (3.1 + 1.5 * seeded(i, 2)) * Math.pow(bri[i], 0.3); flick[i * 2] = 0.6 + 1.7 * seeded(i, 3); flick[i * 2 + 1] = 6.2831853 * seeded(i, 0); }
  // On the lot a lamp's hundred lights stand in an oval about its pool, thick in the middle and thinning outward
  // (seeded, like everything here). ovx, ovy: from its place in the square to
  // its place in the oval. The oval is narrower than the cell, so no light leaves its own column of the lot.
  ovx = new Float32Array(N); ovy = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const l = LAMPS[LIGHTS.lamp[i]], x = river.lot.x[i], y = river.lot.y[i];
    const rr = Math.pow(seeded(i, 0), 0.78), ph = 6.2831853 * seeded(i, 2), cy = Math.min(LOT.cellH - OV.ry - 2, Math.max(cell.py, OV.ry + 1));   // thick in the middle, no rings, no rows
    ovx[i] = l.x + cell.px + OV.rx * rr * Math.cos(ph) - x; ovy[i] = l.y + cy + OV.ry * rr * Math.sin(ph) - y;
  }
  // every kind gives the same luminance, so that brightness is count whatever the mix of kinds
  const unit = c => c.map(v => v / lum(c));
  pal = { hue: HYP.map(h => unit(ctx.sceneFor(h.colour))), lamp: world.lampUnit, white: unit(ctx.colour.hexLin('#fff1d6')) };   // the lamp of Shot K; the decision light at its own chromaticity
  emberC = ctx.sceneFor('#2c333b'); stoneC = ctx.sceneFor('#c9cfc8'); paperC = ctx.colour.hexLin('#e9e2d0'); steelC = ctx.sceneFor('#8d949b');
  meanBuf = new Float32Array(480 * 201 * 4);
  // the frame's mean, exactly: each of 480 by 201 pixels is the box average of the pixels it covers (4 by 4 at full size, 2 by 2 at half)
  meanProg = ctx.shader(`uniform sampler2D uTex; const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    void main(){ vec2 d = 0.25 / uRes; vec3 c = texture(uTex, vUv + d).rgb + texture(uTex, vUv - d).rgb + texture(uTex, vUv + vec2(d.x, -d.y)).rgb + texture(uTex, vUv + vec2(-d.x, d.y)).rgb;
      o = vec4(dot(c, LUMA) * 0.25, 0.0, 0.0, 1.0); }`);
  gainProg = ctx.shader(`uniform sampler2D uTex; uniform float uGain; void main(){ o = vec4(texture(uTex, vUv).rgb * uGain, 1.0); }`);
  // what the far water gives, across the frame: the halos in a band under the horizon, 64 columns. It lights the haze.
  profProg = ctx.shader(`uniform sampler2D uH; uniform float uHorV;
    void main(){ vec3 s = vec3(0.0); float n = 0.0, h = min(uHorV, 1.0);
      for (int i = -3; i <= 3; i++) for (int j = 0; j < 6; j++) { float w = (1.0 - 0.13 * float(j)) * (1.0 - 0.2 * abs(float(i)));
        s += w * texture(uH, vec2(vUv.x + float(i) * 0.014, h - 0.012 - 0.034 * float(j))).rgb; n += w; }
      o = vec4(s / n, 1.0); }`);
  comp = ctx.shader(`
    uniform vec3 uEye, uRight, uUp, uFwd, uStone, uStoneAmb; uniform vec2 uTan, uStoneBR, uCen;
    uniform float uRef, uNearY, uZs, uT, uHaze, uShareK, uOnly, uLow, uStoneK, uLotK, uKap, uSpan, uLen, uFlat, uSkyK, uAir, uBankK, uWs, uWhite;
    uniform vec4 uLamp[100]; uniform sampler2D uC, uH, uS, uStones, uBakeL, uBakeD, uProf; uniform vec3 uDusk;
    ${ctx.NOISE}
    ${GATES}
    float valleyY(float z){ return uNearY - (uKap > 1e-6 ? log(max(1.0 + z / uSpan * (exp(uKap) - 1.0), 1e-6)) / uKap * uLen : z / uZs); }   // the inverse of depthMap()
    // The water's surface: three trains of ripples, crests across the valley, all running downstream (+y). 0..1, mean 0.5.
    // f: how much of the water one pixel covers; a train finer than that is let go (to its mean), not aliased.
    float wave(vec2 q, float f){
      float kA = smoothstep(80.0, 28.0, f), k0 = smoothstep(26.0, 9.0, f), k1 = smoothstep(9.5, 3.2, f), k2 = smoothstep(4.2, 1.4, f), k3 = smoothstep(2.3, 0.8, f);
      return 0.5 + 0.30 * kA * (1.0 - 0.5 * k1) * (vnoise(q / vec2(430.0, 150.0) + vec2(0.02 * uT, -0.16 * uT) + 63.0) - 0.5)
           + 0.30 * k0 * (1.0 - 0.4 * k2) * (vnoise(q / vec2(150.0, 52.0) + vec2(0.05 * uT, -0.42 * uT) + 41.0) - 0.5) + 0.40 * k1 * (vnoise(q / vec2(52.0, 19.0) + vec2(0.11 * uT, -0.95 * uT)) - 0.5)
           + 0.30 * k2 * (vnoise(q / vec2(21.0, 8.5) + vec2(-0.2 * uT, -1.8 * uT) + 7.0) - 0.5) + 0.18 * k3 * (vnoise(q / vec2(8.0, 4.6) + vec2(0.3 * uT, -2.9 * uT) + 19.0) - 0.5);
    }
    vec3 prof(float u){ return 0.25 * texture(uProf, vec2(u - 0.035, 0.5)).rgb + 0.5 * texture(uProf, vec2(u, 0.5)).rgb + 0.25 * texture(uProf, vec2(u + 0.035, 0.5)).rgb; }
    // The far end. The lights far down the water light the haze above them: a glow over the horizon in the colours of
    // the strands under it, a line of land against it (the far bank; the valley's sides rise toward the frame's edges),
    // and mist lying where the land meets the water. d: a direction in the world; rough: how much the glow is smeared
    // in height (for its reflection in rippled water).
    vec3 sky(vec3 d, float rough, vec3 Pm){
      float az = d.x / max(d.z, 1e-3), e = max(d.y, 0.0);
      vec3 P = prof(clamp(0.5 - 0.5 * az / uTan.x, 0.0, 1.0));
      vec3 g = P * (0.95 * exp(-e / (0.010 + rough))) + mix(P, Pm, 0.6) * (0.40 * exp(-e / (0.042 + rough))) + Pm * (0.16 * exp(-e / 0.2));
      g *= 0.75 + 0.5 * fbm(vec2(az * 5.0 + uT * 0.003, e * 46.0 - uT * 0.002));
      float ridge = 0.0032 + 0.034 * smoothstep(0.06, 0.40, abs(az)) * (0.5 + 1.0 * vnoise(vec2(az * 6.5 + 3.0, 1.0))) + 0.0030 * vnoise(vec2(az * 41.0, 2.0)) + 0.0012 * vnoise(vec2(az * 160.0, 5.0));
      float land = smoothstep(ridge + 0.0007 + rough, ridge - 0.0007 - rough, d.y);
      return mix(g, g * (0.07 + 0.55 * exp(-e / 0.0035)), land);
    }
    void main(){
      vec3 rd = normalize(uFwd + uRight * (vUv.x * 2.0 - 1.0) * uTan.x + uUp * (vUv.y * 2.0 - 1.0) * uTan.y);
      float gnd = step(rd.y, -1e-5);                                       // 0 above the horizon
      vec3 p = uEye + rd * (uEye.y / max(-rd.y, 1e-5));
      float X = -p.x, Yw = uNearY - p.z;                                   // Yw: along the valley in the camera's units (equal to Y from overhead)
      float Y = valleyY(p.z);
      vec2 q = vec2(X, Yw); float fw = max(fwidth(Yw), fwidth(X)) + 1e-3;  // valley covered by one pixel
      vec2 muv = (vec2(X, Y) - uWin.xy) * uWin.zw; muv.y = 1.0 - muv.y;
      float inMap = gnd * smoothstep(0.0, 0.04, muv.y) * smoothstep(1.0, 0.96, muv.y) * mix(1.0, smoothstep(0.0, 0.03, muv.x) * smoothstep(1.0, 0.97, muv.x), uLow);   // (the map ends: no light beyond it)
      vec3 gp = texture(uGm, muv).rgb * inMap, gw = texture(uGw, muv).rgb * inMap, hl = texture(uH, vUv).rgb;
      vec3 dir = texture(uC, vUv).rgb + hl, rf = texture(uS, vUv).rgb;
      float inX = smoothstep(-uPx, uPx, X) * smoothstep(-uPx, uPx, 1920.0 - X);
      float lot = step(0.0, Y) * step(Y, 804.0) * inX;
      vec3 lamps = vec3(0.0);                                               // the lot: the kerb team's cell under each lamp, and the scatter of all of them
      if (uLotK > 0.0 && lot > 0.5) {
        vec2 c = vec2(mod(X, 96.0), mod(Y, 160.8)), uv = vec2(c.x / 96.0, 1.0 - c.y / 160.8);
        vec4 L = uLamp[int(clamp(floor(X / 96.0), 0.0, 19.0)) + 20 * int(clamp(floor(Y / 160.8), 0.0, 4.0))];
        float wnd = smoothstep(0.0, ${EDGE.toFixed(1)}, min(c.x, 96.0 - c.x)) * smoothstep(0.0, ${EDGE.toFixed(1)}, min(c.y, 160.8 - c.y));
        vec3 lt = texture(uBakeL, uv).rgb; lt *= pow(max(dot(lt, LUMA), 1e-9) / uRef, ${(POOL_GAMMA - 1).toFixed(2)});
        lamps = uLotK * (lt * L.rgb * wnd + dot(texture(uBakeD, uv).rgb, LUMA) * uDusk);
      }
      if (uOnly > 0.5) { o = vec4(dir + rf + gp + gw + lamps, 1.0); return; }

      vec3 Pm = vec3(0.0);                                                  // the mean of the far glow
      if (uLow > 0.0) { for (int i = 0; i < 6; i++) Pm += texture(uProf, vec2((float(i) + 0.5) / 6.0, 0.5)).rgb / 6.0; }
      if (gnd < 0.5) { o = vec4(sky(rd, 0.0, Pm) * (uSkyK * uLow) + dir, 1.0); return; }

      vec3 pool = gp + gw, col = vec3(0.0); float dist = length(p - uEye), keep = smoothstep(7.0, 1.8, fw);
      float outside = max(-X, X - 1920.0);
      if (uLow > 0.001 && outside > 0.0) {
        // The banks. Ground that rises from the water's edge to a low top and runs back level: lit along its lip by
        // the strand beside it, and beyond that only by the glow of the sky. The water's edge itself is ruled straight.
        float sg = X < 0.0 ? 1.0 : -1.0, c0 = X < 0.0 ? 0.0 : 1920.0;
        float s = 0.40 * (0.65 + 0.7 * vnoise(vec2(p.z / 2600.0, 3.0 + sg))), BH = 170.0 * (0.5 + 1.0 * vnoise(vec2(p.z / 4200.0, 9.0 + sg)));
        float tau = (s * (sg * uEye.x - c0) - uEye.y) / (rd.y - s * sg * rd.x);
        vec3 hp = uEye + rd * tau; float d = sg * hp.x - c0, top = 0.0;
        if (s * d > BH) { tau = (BH - uEye.y) / rd.y; hp = uEye + rd * tau; d = sg * hp.x - c0; top = 1.0; }
        d = max(d, 0.0);
        float Yb = valleyY(hp.z);
        vec3 Lr = lightAt(vec2(sg > 0.0 ? 34.0 : 1886.0, Yb)) + 0.6 * lightAt(vec2(sg > 0.0 ? 120.0 : 1800.0, Yb));
        vec2 bq = vec2(d, hp.z);
        float n1 = fbm(bq / vec2(60.0, 260.0)), n2 = vnoise(bq / vec2(11.0, 70.0)), n3 = fbm(bq / vec2(420.0, 1700.0) + 4.0);
        float wet = smoothstep(16.0, 2.0, d), lip = mix(1.0, 0.35, top);
        vec3 alb = vec3(0.085, 0.092, 0.08) * (0.8 + 0.4 * n2) * (0.45 + 1.1 * n1) * mix(1.0, 0.45, wet);
        col = alb * Lr * uBankK * lip * (1.0 / (1.0 + d * d / 5000.0) + 0.08 / (1.0 + d * d / 300000.0));
        col += Lr * 0.9 * wet * smoothstep(0.62, 0.92, vnoise(bq / vec2(4.0, 30.0)));                // the wet edge catches points of the water's light
        col += alb * Pm * (2.2 * uSkyK) * (0.25 + 0.75 * top) * (0.4 + 1.2 * n3);   // the sky's glow on the land
        dist = length(hp - uEye);
      } else {
        float A = 1.0;
        if (uLow < 1.0) {
          // From overhead. Black water. A light's glow lies on it in the crests of the ripples, which run downstream
          // under the lights; lines of current, long down the valley, carry more of it or less.
          vec2 qv = vec2(X, Y);
          vec2 qb = uCen + (qv - uCen) * 1.07;                                // the lines of current are the bed's: it lies deeper, so they slide against the lights as the camera travels
          float cur = 0.5 * fbm(qb * vec2(1.0, 0.16) / 46.0) + 0.5 * fbm(qv * vec2(0.22, 1.0) / 85.0 + vec2(0.0, -0.11 * uT) + 9.0);   // lines of current, long down the valley, and a slow swell across it that travels downstream
          vec2 qr = qv + vec2(0.0, 9.0 * (vnoise(qv / vec2(19.0, 70.0) + 5.0) - 0.5) + 22.0 * (vnoise(qv / vec2(64.0, 170.0) + 2.0) - 0.5));   // no crest is ruled straight across
          float w0 = wave(qr, fw), sy = (wave(qr + vec2(0.0, 1.3), fw) - w0) / 1.3;                // the face of a ripple that leans upstream carries the glow
          float rip = clamp(0.55 + 11.0 * sy, 0.0, 2.4), fleck = smoothstep(0.035, 0.06, sy) * smoothstep(0.55, 0.85, vnoise(qv / vec2(5.0, 2.4) + vec2(0.5 * uT, -3.6 * uT)));
          A = (0.36 + 1.28 * smoothstep(0.34, 0.66, cur)) * (0.42 + 0.58 * rip + 1.2 * fleck * keep);
          A = mix(A, 0.7 + 0.6 * fbm(q / 37.0), lot);                      // the lot is tarmac, not water
          A = mix(0.25 + 0.5 * fbm(q / vec2(60.0, 200.0)), A, inX);        // (the banks from above: dry ground)
          A = mix(A, 1.0, uFlat);
          vec2 qh = uCen + (qv - uCen) * 0.88;                              // the haze hangs above the water: it slides the other way
          float hz = min(uHaze * 2.2 * smoothstep(0.22, 0.78, fbm(qh / 300.0 + vec2(uT * 0.021, uT * 0.03))), 0.9);   // it lies in banks, which drift over strand and edge alike   // part of each flame's light goes into the wide veil; none is lost
          col = pool * A + gw * (uShareK * hz) + rf;
          dir *= 1.0 - hz * (1.0 - uLow);
        }
        if (uLow > 0.0) {
          // Seen low. The water is dark and mirrors what is above it: the glow over the horizon, more of it the
          // shallower the look (so the far water is bright and the near water black), drawn out by the ripples.
          vec2 qw = vec2(X, Yw / uWs); float fq = max(fwidth(X), fwidth(Yw) / uWs) + 1e-3, kl = smoothstep(6.0, 1.4, fq), e = max(fq, 1.0);
          float w0 = wave(qw, fq), wx = wave(qw + vec2(e, 0.0), fq), wy = wave(qw + vec2(0.0, e), fq);
          vec2 sl = vec2(wx - w0, wy - w0) / e * vec2(9.0, 9.0 / uWs);
          vec3 n = normalize(vec3(sl.x, 1.0, sl.y));
          vec3 rr = reflect(rd, n); rr.y = abs(rr.y);
          float fres = 0.02 + 0.98 * pow(1.0 - clamp(dot(-rd, n), 0.0, 1.0), 5.0);
          vec3 mir = sky(rr, 0.004 + 0.03 * (1.0 - kl), Pm) * (uSkyK * fres) * mix(0.4, 1.0, inMap);   // (beyond the lights the water is hidden in the mist that lies on it)
          float kd = smoothstep(80.0, 28.0, fq), dash = mix(1.0, 0.06 + 2.6 * smoothstep(0.45, 0.58, w0), kd);   // crests carry the light, troughs do not
          float sheet = mix(1.0, 0.35 + 1.5 * smoothstep(0.38, 0.62, wave(qw * 0.45 + 31.0, fq * 0.45)), kd);
          vec3 rfl = texture(uS, vUv + vec2((wave(qw * vec2(0.7, 1.3) + 13.0, fq) - 0.5) * 26.0 * min(1.0, 2.5 / fq) / 1920.0, 0.0)).rgb;   // and a reflection wanders from side to side as they pass under it
          vec3 lowc = mir + Pm * (0.035 * uSkyK) * (0.3 + 0.7 * sheet) * (0.4 + 0.6 * dash) + pool * sheet * (0.45 + 0.55 * dash) + rfl * dash;   // (and all of it carries a little of the glow that hangs over the lights)
          col = mix(col, lowc, uLow);
        }
      }
      float shadow; vec4 gt = gates(X, Y, shadow);                          // the paper weir and the steel door
      col = mix(col * shadow, gt.rgb, gt.a);
      if (uLow > 0.0) {                                                     // the air between: far things go to the colour of the glow
        float T = exp(-max(dist - 2600.0, 0.0) / uAir);
        col = mix(col, mix(sky(normalize(vec3(rd.x, 0.0015, rd.z)), 0.006, Pm) * (0.8 * uSkyK), col, T), uLow);
      }
      vec3 all = col + dir + lamps;
      // the stones: lit by the light around them (so they take the colour of the water they stand in), wet on top,
      // each with its shadow on the water; seen low and against the light they are dark bodies with a lit rim, and
      // each lays a dark reflection toward the camera, which is how the bar is found where the white water crosses it
      vec4 s = texture(uStones, vUv);
      if (s.a > 0.003) {
        float sh = s.g, body = clamp(s.a - s.g, 0.0, 1.0);
        float cut = mix(1.0, 0.25 + 1.5 * smoothstep(0.35, 0.65, wave(vec2(X, Yw / uWs) + 3.0, max(fwidth(X), fwidth(Yw) / uWs))), uLow * smoothstep(6.0, 1.4, max(fwidth(X), fwidth(Yw) / uWs)));
        all *= 1.0 - mix(0.62, 0.80 + 0.12 * uWhite, uLow) * sh * clamp(cut, 0.0, 1.0);
        vec3 Ls = uStoneK * (pool + hl) + uStoneAmb;
        vec3 lit = uStone * (uStoneBR.x + uStoneBR.y * s.r / max(s.a, 1e-3)) * Ls / (1.0 + dot(Ls, LUMA));
        lit += 1.6 * s.b * (pool + 0.6 * hl + 0.5 * uStoneAmb);            // wet: a point of the water's light on its crown
        all = mix(all, lit, body);
      }
      o = vec4(all, 1.0);
    }`);
}

// The stones (script rule 5): three to a group, a group every 40.2 px down the lot and on down the bed, at x 288.
// Drawn as masks: alpha the stone and its shadow, green the shadow alone (from above: where it keeps the light off
// the water; seen low: its dark reflection toward the camera), red where the stone is lit, blue the wet point.
function drawStones(ctx, st, v, cam, low, dm) {
  const g = stoneLayer.g, laid = st.stonesLaid, { hash2 } = ctx.math; stoneLayer.clear();
  if (laid > 0) {
    const y0 = Math.max(0, low > 0 ? Math.min(v.top, st.packTop - 30) : v.top - 8), y1 = Math.max(v.bottom, v.nearY) + 8, sin = Math.sin(v.theta), list = [];
    for (let gi = Math.floor(y0 / 40.2); gi <= Math.floor(y1 / 40.2); gi++) {
      const a = gi < STONES.groups ? Math.min(1, Math.max(0, laid - gi)) : laid >= STONES.groups ? 1 : 0; if (a <= 0) continue;
      for (let j = 0; j < 3; j++) {
        const X = STONES.x + (hash2(gi, j, 7001) - 0.5) * 9, Y = (gi + 0.2 + 0.3 * j + (hash2(gi, j, 7002) - 0.5) * 0.12) * 40.2, rad = (2.6 + 2.0 * hash2(gi, j, 7003)) * (1 + 2.6 * low);
        const p = cam.project([-X, 0, dm.wz(Y)]); if (!(p[2] > 1)) continue;
        const rx = rad * cam.focalPx / p[2], ry = rx * (0.44 + 0.56 * sin), cy = p[1] - 0.5 * ry * low; if (rx < 0.25) continue;
        list.push([p[0], cy, rx, ry, a * Math.min(1, rx / 0.8), hash2(gi, j, 7004)]);
      }
    }
    g.fillStyle = '#0f0';                                                 // shadows first, so no stone is shaded by its neighbour's
    for (const [x, cy, rx, ry, a] of list) { g.globalAlpha = a; g.beginPath();
      if (low > 0.5) g.ellipse(x, cy + ry * (1.0 + 2.4), rx * 0.92, ry * 3.0, 0, 0, 6.2832); else g.ellipse(x + 0.5 * rx, cy + 0.75 * ry, 1.5 * rx, 1.5 * ry, 0, 0, 6.2832);
      g.fill(); }
    for (const [x, cy, rx, ry, a, h] of list) {
      g.globalAlpha = a; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, cy, rx, ry, 0, 0, 6.2832); g.fill();
      g.fillStyle = '#f00'; g.beginPath();                                // red: where it is lit. From above, the side toward the upper left; from low, the top
      if (low > 0.5) g.ellipse(x, cy - 0.62 * ry, 0.8 * rx, 0.3 * ry, 0, 0, 6.2832); else g.ellipse(x - 0.22 * rx, cy - 0.26 * ry, 0.6 * rx, 0.56 * ry, 0, 0, 6.2832);
      g.fill();
      if (rx > 1.2) { g.fillStyle = '#f0f'; g.beginPath(); g.ellipse(x - (0.3 - 0.5 * h) * rx, cy - (low > 0.5 ? 0.62 : 0.34) * ry, 0.22 * rx, 0.14 * ry, 0, 0, 6.2832); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  stoneLayer.upload();
}

const ALPHA_V = Math.atan(24.89 / 70 * 804 / 1920);
export function draw(ctx, t, opts) {
  const st = river.lights(t, out8), v = st.view, { camera } = ctx.math;
  const cam = camera({ eye: v.eye, target: v.target, up: v.up, focal: v.focal, near: 20, far: 1e6 });
  const only = opts.only === 'lights', R = st.resolve, low = v.descent, ex = st.exposure, z = v.zoom, zs = v.zs, runU = st.runU;
  const ey = v.eye[1], ez = v.eye[2], fy = v.fwd[1], fz = v.fwd[2], kinds = LIGHTS.kind, lamps = LIGHTS.lamp, ex0 = v.eye[0];
  const dm = depthMap(v), depthOf = Y => (dm.wz(Y) - ez) * fz - ey * fy, E = st.edges;
  // the valley map: the frame itself from overhead; in the low view the pack and its banks
  const wq = sstep(0, 0.06, low), wx0 = mix(v.cx - v.width / 2, -400, wq), wx1 = mix(v.cx + v.width / 2, 2320, wq), wy0 = mix(v.top, st.packTop + LP / 2 - 569.5, wq), wy1 = mix(v.bottom, st.packTop + LP / 2 + 569.5, wq);
  const sm = 1920 / (wx1 - wx0), squash = mix(ALONG, ELONG / (dm.stretch(v.nearY) * Math.sin(v.theta + 0.1477)), low);   // map px per valley px; a pool of light is squash times as long as wide in the valley (0.1477: half the vertical field of view)
  const sFlame = mix(SHARE.core + SHARE.skirt, LOW.flame, low) / (SHARE.core + SHARE.skirt), sPool = mix(SHARE.pool, LOW.pool, low), sWide = mix(SHARE.wide, LOW.wide, low), sStreak = LOW.streak * low;
  const others = SHARE.halo + sPool + sWide + sStreak;
  // 1. how far each light is, and what share of the frame's light a light at that distance gets
  const pw = P_LOW * low; let sw = 0, sg = 0;
  for (let i = 0; i < N; i++) { const d = depthOf(out8[i * 8 + 1]), lv = Math.min(out8[i * 8 + 2], 1); dep[i] = d; if (lv > 0.003 && d > 30) { sw += lv; sg += lv * (pw > 0 ? Math.pow(H0 / d, pw) : 1); } }
  const gn = sg > 0 ? sw / sg : 1, dFocus = FOCUS * depthOf(st.packTop + LP);
  const sd = sharp.data, dd = disc.data, hd = halo.data, md = mapS.data, wd = mapW.data, kd = streak.data, ed = embers.data;
  let ns = 0, nd = 0, nh = 0, nm = 0, nk = 0, ne = 0;
  lampSum.fill(0); lampCnt.fill(0);
  for (let i = 0; i < N; i++) {
    const o = i * 8, lvl = out8[o + 2], k = kinds[i], la = lamps[i], d = dep[i];
    lampSum[la] += Math.min(lvl, 1); lampCnt[la]++;
    if (R <= 0 || d < 30) continue;
    let X = out8[o], Y = out8[o + 1];
    if (runU < 1) { X += ovx[i] * (1 - runU); Y += ovy[i] * (1 - runU); }                 // on the lot: an oval about its lamp's pool
    if (R < 1) { const l = LAMPS[la], px = l.x + cell.px, py = l.y + cell.py; X = px + (X - px) * mix(0.42, 1, R); Y = py + (Y - py) * mix(0.42, 1, R); }   // a pool opening out into its hundred lights
    const wz = dm.wz(Y), sc = H0 / d;                         // sc: screen px per valley px across, at this light
    if (lvl < 1 && !only) {                                             // an ember: a grey body where a world went dark
      const q = ne * 8; ed[q] = -X; ed[q + 1] = 0; ed[q + 2] = wz; ed[q + 3] = 3.3 + 1.5 * seeded(i, 3);
      ed[q + 4] = emberC[0]; ed[q + 5] = emberC[1]; ed[q + 6] = emberC[2]; ed[q + 7] = EMBER * (1 - Math.min(lvl, 1)) * R * (0.7 + 0.6 * seeded(i, 1)); ne++;
    }
    if (lvl <= 0.003) continue;
    const ti = out8[o + 3], wh = out8[o + 4], h = pal.hue[k];
    let r = pal.lamp[0] + (h[0] - pal.lamp[0]) * ti, g = pal.lamp[1] + (h[1] - pal.lamp[1]) * ti, b = pal.lamp[2] + (h[2] - pal.lamp[2]) * ti;
    if (wh > 0) { r += (pal.white[0] - r) * wh; g += (pal.white[1] - g) * wh; b += (pal.white[2] - b) * wh; }
    const fl = z * z * (pw > 0 ? Math.pow(sc, pw) : 1) * gn;            // its share of the frame's light: all equal from overhead
    const F = L0 * lvl * bri[i] * (1 + 0.13 * Math.sin(flick[i * 2] * t + flick[i * 2 + 1])) * ex * fl * R;   // its whole light in the frame, design px^2
    // the decision light is brighter than the hue it replaces: most of what it adds stays in the flame
    const gW = wh > 0 ? 1 + (DECISION_GAIN * (1 + st.bloom) - 1) * wh : 1, Fo = F / gW * (1 + WHITE_POOL * (gW - 1)), Ff = F * (SHARE.core + SHARE.skirt) * sFlame + (F - Fo) * others;
    const hL = LIFT * low, p = cam.project([-X, hL, wz]), pw0 = low > 0 ? cam.project([-X, -hL, wz]) : p, rr2 = ((p[0] - 960) * (p[0] - 960) + (p[1] - 402) * (p[1] - 402)) / (1040 * 1040);
    const coc = Math.max(low * (d < dFocus ? COC_NEAR * (dFocus / d - 1) / (FOCUS - 1) : COC_FAR * (1 - dFocus / d)), (1 - low) * FALL * rr2 * Math.min(1, z)), m = sstep(3, 9, coc);
    const ds = size[i] * sc;                                            // core diameter on screen
    let q = ns * 8; sd[q] = -X; sd[q + 1] = hL; sd[q + 2] = wz; sd[q + 3] = Math.hypot(ds, 0.6 * coc) / sc; sd[q + 4] = r; sd[q + 5] = g; sd[q + 6] = b; sd[q + 7] = Ff * (1 - m) / (SHARE.core + SHARE.skirt); ns++;
    if (m > 0) { const hgt = Math.max(coc, 1.6 * ds); q = nd * 8; dd[q] = p[0]; dd[q + 1] = p[1]; dd[q + 2] = hgt * mix(1, OVAL, low); dd[q + 3] = hgt; dd[q + 4] = r; dd[q + 5] = g; dd[q + 6] = b; dd[q + 7] = Ff * m; nd++; }
    q = nh * 8; hd[q] = -X; hd[q + 1] = hL; hd[q + 2] = wz; hd[q + 3] = (HALO_K * ds + coc) / sc; hd[q + 4] = r; hd[q + 5] = g; hd[q + 6] = b; hd[q + 7] = Fo * SHARE.halo; nh++;
    // its light lying on the water, into the valley map. J: screen px^2 that one valley px^2 covers at this light.
    // It is kept inside its own strand (two kinds of light on one patch of water would make a third colour).
    const rho = Math.hypot(-X - ex0, ey, wz - ez), J = (H0 / rho) * (H0 / rho) * (ey / rho) * dm.stretch(Y), B = Fo / J * sm * sm * squash;
    const inK = (m0) => { const a = E[k] + m0 - 14, c = E[k + 1] - m0 + 14; return a < c ? Math.min(c, Math.max(a, X)) : (E[k] + E[k + 1]) / 2; };
    q = nm * 8; md[q] = (inK(0.24 * D_POOL) - wx0) * sm; md[q + 1] = (Y - wy0) * sm; md[q + 2] = 0; md[q + 3] = squash * sm; md[q + 4] = r; md[q + 5] = g; md[q + 6] = b; md[q + 7] = B;
    wd[q] = (inK(0.26 * D_WIDE) - wx0) * sm; wd[q + 1] = md[q + 1]; wd[q + 2] = 0; wd[q + 3] = md[q + 3]; wd[q + 4] = r; wd[q + 5] = g; wd[q + 6] = b; wd[q + 7] = B; nm++;
    if (sStreak > 0) {                                                  // seen low, the light lies in the water toward the camera
      const len = sc * (62 + 80 * seeded(i, 1)) * (1 + 0.22 * Math.sin(0.7 * flick[i * 2] * t + 2 * flick[i * 2 + 1])) * (0.25 + 0.75 * low);
      q = nk * 8; kd[q] = pw0[0]; kd[q + 1] = pw0[1]; kd[q + 2] = Math.max(3, 2.3 * ds, 0.6 * coc); kd[q + 3] = Math.max(len, 5); kd[q + 4] = r; kd[q + 5] = g; kd[q + 6] = b; kd[q + 7] = Fo * sStreak; nk++;
    }
  }
  const C = ctx.temp(ctx.W, ctx.H), Hq = ctx.temp(ctx.W / 4, ctx.H / 4), Sh = ctx.temp(ctx.W / 2, ctx.H / 2), Gm = ctx.temp(ctx.W / 4, ctx.H / 4), Gw = ctx.temp(ctx.W / 8, ctx.H / 8);
  ctx.into(C, () => { ctx.clear();
    if (ne) embers.draw(ne, { cam, minPx: 2.5 });
    if (ns) { sharp.draw(ns, { cam, energy: true, minPx: 2, brightMul: SHARE.core }); sharp.draw(ns, { cam, energy: true, minPx: 3, sizeMul: SKIRT_K, brightMul: SHARE.skirt }); }
    disc.draw(nd, ctx.W, ctx.H, 0);
  });
  ctx.into(Hq, () => { ctx.clear(); if (nh) halo.draw(nh, { cam, energy: true, minPx: 3 }); });
  ctx.into(Sh, () => { ctx.clear(); streak.draw(nk, ctx.W, ctx.H, 1); });
  ctx.into(Gm, () => { ctx.clear(); if (nm) mapS.draw(nm, { energy: true, sizeMul: D_POOL, aspect: 1 / squash, brightMul: sPool }); });
  ctx.into(Gw, () => { ctx.clear(); if (nm) mapW.draw(nm, { energy: true, sizeMul: D_WIDE, aspect: 1 / squash, brightMul: sWide }); });
  const horV = 1 - cam.project([-960, 0, dm.wz(v.farY)])[1] / 804 + 0.07, Pf = ctx.temp(64, 1);   // the band of the frame where the far end of the water is
  if (low > 0) ctx.pass(profProg, { uH: Hq, uHorV: horV }, { target: Pf });

  // the lot's own light, for the stones that stand on it: every lamp's scatter, in the mean colour of the lamps lit
  let ar = 0, ag = 0, ab = 0;
  if (R < 1) for (const l of LAMPS) { const lv = lampSum[l.lamp] / lampCnt[l.lamp]; if (lv <= 0) continue; const ti = st.tintOf(l.lamp), h = pal.hue[l.kind];
    ar += lv * mix(pal.lamp[0], h[0], ti); ag += lv * mix(pal.lamp[1], h[1], ti); ab += lv * mix(pal.lamp[2], h[2], ti); }
  const dusk = [ar, ag, ab].map(c => c / LAMPS.length * (1 - R));        // luminance: the share of lamps lit
  if (R < 1) for (const l of LAMPS) { const lv = lampSum[l.lamp] / lampCnt[l.lamp] * lvlPulse(l) * M0 * (1 - DUSK_SHARE) / cell.lampMean, ti = st.tintOf(l.lamp), h = pal.hue[l.kind], q = l.lamp * 4;
    lampU[q] = lv * mix(pal.lamp[0], h[0], ti); lampU[q + 1] = lv * mix(pal.lamp[1], h[1], ti); lampU[q + 2] = lv * mix(pal.lamp[2], h[2], ti); lampU[q + 3] = lv; }
  if (!only) drawStones(ctx, st, v, cam, low, dm); else { stoneLayer.clear(); stoneLayer.upload(); }
  const gates = st.gates, whiteNow = Math.max(...st.white), lab = [gates[0].x0[0] + gates[0].px[0] + 9, gates[0].x0[1] - 77, gates[0].x0[2] - 77, gates[0].x0[3] - 77];
  const U = { uPaper: paperC, uSteel: steelC, uKp: PAPER_K, uKs: STEEL_K, uGate2: [gates[0].y, gates[0].deep], uGate3: [gates[1].y, gates[1].deep], uPx: 0.7 * v.width / 1920,
    uG2x: gates[0].x0, uG2w: gates[0].px, uG3x: gates[1].x0, uG3w: gates[1].px, uLab: lab, uWin: [wx0, wy0, 1 / (wx1 - wx0), 1 / (wy1 - wy0)], uGm: Gm, uGw: Gw,
    uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uNearY: v.nearY, uZs: zs, uT: t, uFlat: opts.water === false ? 1 : 0, uCen: [v.cx, v.cy],
    uHaze: opts.haze === false ? 0 : st.haze * (1 - low), uShareK: HAZE_K * (SHARE.core + SHARE.skirt + SHARE.halo) / SHARE.wide, uOnly: only ? 1 : 0, uLow: low,
    uSkyK: SKY_K, uAir: AIR, uBankK: BANK_K, uWs: mix(1, 2.2, low), uWhite: whiteNow, uProf: Pf,
    uStone: stoneC, uStoneK: STONE_K, uStoneAmb: dusk.map(c => 5 * M0 * c + STONE_FLOOR), uStoneBR: [mix(1, mix(0.5, 0.10, whiteNow), low), mix(0.3, mix(1.1, 1.3, whiteNow), low)],
    uC: C, uH: Hq, uS: Sh, uStones: stoneLayer.tex, uKap: v.kap, uSpan: v.zspan, uLen: v.nearY - v.farY,
    uLotK: 1 - R, uRef: cell.ref, uLamp: lampU, uDusk: dusk.map(c => c / (1 - R || 1) * M0 * DUSK_SHARE / cell.duskMean), uBakeL: bake.lamp, uBakeD: bake.sky };
  // Rule 4, by measurement: once the lights run the frame is the whole valley, and its mean light is the count.
  const wN = only || opts.norm === false || z !== 1 || R < 1 ? 0 : sstep(river.ev.run.t0, river.ev.run.t0 + 2, t), lead = ctx.out;
  if (wN > 0 && st.lightSum > 0) {
    const Fr = ctx.temp(ctx.W, ctx.H), Mn = ctx.temp(480, 201), gl = ctx.gl;
    ctx.pass(comp, U, { target: Fr }); ctx.pass(meanProg, { uTex: Fr }, { target: Mn });
    gl.bindFramebuffer(gl.FRAMEBUFFER, Mn.fbo); gl.readPixels(0, 0, 480, 201, gl.RGBA, gl.FLOAT, meanBuf); gl.bindFramebuffer(gl.FRAMEBUFFER, lead ? lead.fbo : null);
    let e = 0; for (let o = 0; o < meanBuf.length; o += 4) e += meanBuf[o];
    const mean = e / (480 * 201), want = M0 * st.lightSum * ex, gain = Math.min(2.5, Math.max(0.4, want / Math.max(mean, 1e-9)));
    ctx.pass(gainProg, { uTex: Fr, uGain: 1 + (gain - 1) * wN });
  } else ctx.pass(comp, U);
  if (R < 1 && !only && t > river.ev.strike.t0) {                    // each dark kerb keeps a grey ember, where its lamp stands
    let n = 0; const ld = lampEmbers.data;
    for (const l of LAMPS) { const dark = 1 - Math.min(1, lampSum[l.lamp] / lampCnt[l.lamp]); if (dark < 0.01) continue;
      ld.set([-(l.x + cell.px), 0, dm.wz(l.y + cell.py), 9, emberC[0], emberC[1], emberC[2], 1.5 * dark * (1 - R) * (l.lit > 0 ? 0.6 : 1)], n * 8); n++; }
    if (n) lampEmbers.draw(n, { cam, minPx: 3 });
  }
}
// the blue pulse lifts a lamp above 1: lampSum is capped at 1 a light, so take the lift from one of its lights
const lvlPulse = l => l.kind === 0 && l.lit === 1 ? Math.max(1, out8[l.lamp * 100 * 8 + 2]) : 1;

/* ---------------------------------------------------------------------------------------------------- type */
// Every letter is set by the type kit (src/type/type.js), by its own overlay functions, at its own positions. This
// hook passes only what the kit asks the scene for: the count on this frame, the light of the frame, where the
// paper's plain faces are, where the blue edge is, where the water and the stones are in the low view.
export function type(ctx, g, t, opts) {
  if (opts.type === false) return;
  const st = river.state(t), ev = river.ev, v = st.view, lot = t < ev.run.t0, overhead = v.descent === 0 && v.zoom === 1;
  if (t < ev.open.t0 && (overhead || lot) && Type.counterAt(t)) Type.counter(ctx, g, t, { lit: st.count.lit, of: st.count.of, light: Math.min(1, st.light) });
  if (lot) {                                                                        // the kit's lanes are centred on the lot's row lines; the kerb cell's dark lies LOT_DY above them (its pool is at the top of the cell)
    const G = Type.GRID, S = Type.SIZE;
    Type.groupLabels(ctx, g, t, { yCount: Math.round(G.row + 26) + LOT_DY, yName: Math.round(4 * G.row - 9) + LOT_DY });
    Type.stonesTag(ctx, g, t);
    Type.rule(ctx, g, t, { y: [2, 3].map(r => Type.midBaseline(S.line, r * G.row) + LOT_DY) });
    Type.plate(ctx, g, t, { y: Math.round(G.row - 6) + LOT_DY });
  }
  if (t >= Type.CUE.openings.in && t < Type.CUE.openings.out) {                    // the figures on the paper: a deep tone of the strand's hue on the plain face beside its opening
    const G = st.gates[0], x = [G.x0[0] + G.px[0] + 9 + 34, G.x0[1] - 77 + 34, G.x0[2] - 77 + 34, G.x0[3] - 77 + 34];
    Type.openingFigures(ctx, g, t, { x, y: Math.round(G.y - v.top + 30), colours: Type.C.hue.map(h => Type.atLuminance(h, 0.012)), paper: '#808080' });
  }
  if (t >= Type.CUE.readout.in && t < Type.CUE.readout.out) Type.readout(ctx, g, t, { edgeX: st.blueEdge, light: st.light });
  if (v.descent === 1) {
    const sAt = y => (y - HORIZON_Y) / (804 - HORIZON_Y);                           // how far down the water a screen row is: 1 at the near edge
    Type.oneHalf(ctx, g, t, { y0: Math.round(HORIZON_Y + 60) });
    Type.verdict(ctx, g, t, { x: Math.round(960 + (STONES.x - 960) * sAt(Type.GRID.foot)) + 22 });
  }
}
