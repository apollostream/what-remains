// render.js : draws the river world of state.js. The lot of a hundred pools, ten thousand lights, the stones, the
// paper weir, the steel door, haze, the low view. Scene-linear light only; the look belongs to the engine.
//
// Everything in the frame is the lights' own light, and every light is drawn the same way at every moment:
//   flame    a small hot core and a skirt three times as wide, drawn sharp in screen space. In the low view a light
//            out of focus opens into a disc of the same total (depth of field).
//   halo     the same light again about ten cores wide, at quarter size.
//   water    two wider pools of its light lying on the water, drawn into a MAP of the valley (not the screen), so
//            the camera sees them in perspective and so that stones, paper and steel can ask what light reaches
//            them. The water's surface (a bed fixed to the valley, a travelling swell, fine ripples with glints)
//            multiplies this light, mean 1.
//   streak   in the low view only: the light's reflection, a streak toward the camera broken by the ripples.
// The five shares add to 1 for every light on every frame, so the light of the frame is the count of lit worlds
// times the exposure (script rule 4). Nothing else gives light: stones, paper and steel reflect what the map says
// reaches them; an ember is a grey body a few pixels across.
// The lot is the kerb team's cell (src/world, baked once: what the lamp does, what the dusk does), laid a hundred
// times: the lamp layer in each lamp's colour and level, the dusk layer as the scatter of all the lamps still lit.
// The exposure change of S09 is state.exposure (from the truth module), multiplied into the lights here. That is
// arithmetically the same as look.exposure (the look multiplies before its floor and curve) and keeps the meter's
// scene-linear mean as the one instrument for rule 4.
// opts: { only: 'lights' } the possibility light alone, for the meter; { type: false } no type.
import { HYP } from '../../truth/facts.mjs';
import { LIGHTS, LAMPS, LOT, STONES, u as seeded } from '../../truth/lights.mjs';
import { makeRiver, depthMap, H0, LP, HORIZON_Y } from './state.js';
import { createWorld } from '../world/world.js';
import * as Type from '../type/type.js';

export const duration = Infinity;
const N = LIGHTS.n;
export const M0 = 0.10;                             // mean scene-linear level of the lot with every lamp lit
const L0 = M0 * 1920 * 804 / N;                     // one light's whole output, in design px^2 of scene light
const SHARE = { core: 0.26, skirt: 0.22, halo: 0.18, pool: 0.16, wide: 0.18 };          // overhead; in the low view 0.21 of pool and wide goes to the streak
const STREAK = 0.15, STREAK_ASPECT = 0.6;
const SKIRT_K = 3.3, HALO_K = 9.5, D_POOL = 56, D_WIDE = 150;                           // diameters: in cores, and across the valley in px
const ALONG = 2.7;                                  // from overhead a pool of light lies this much longer along the current than across it
const DUSK_SHARE = 0.10;                            // of the lot's light, the part that is every lamp's scatter over the whole lot
const P_LOW = 1.0;                                  // low view: a light's share of the frame's light falls as 1 / distance^P_LOW (the sum stays the count)
const ELONG = 2.6;                                  // low view: on screen a pool of light on the water is this much taller than wide
const FOCUS = 2.0, COC_NEAR = 34, COC_FAR = 3;      // focus at twice the near edge's distance; circle of confusion in px, nearer and farther
const EMBER = 0.9, STONE_K = 14.0, STONE_FLOOR = 0.008, PAPER_K = 40.0, STEEL_K = 9.0;
const HAZE_K = 0.96, WATER_NORM = 1.0;                             // the water's surface multiplies the glow by this on average (measured: see check)
const EDGE = 12, POOL_GAMMA = 1.35;                 // (and its far spill is drawn down a little: seen from above the pool should read as a pool)
                                    // a lamp's light is faded out over this many px at its cell's edge, so that kerbs meet in dark and not at a seam
const BAND = [63, 91];                             // the dark across a kerb cell between the pool and the car (design px down the cell): where lot type stands

let taxProg, taxBuf, river, world, bake, cell, sharp, disc, halo, mapS, mapW, lampU, streak, embers, lampEmbers, comp, stoneLayer;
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
    vec3 lightAt(vec2 XY){ vec2 uv = (XY - uWin.xy) * uWin.zw; uv.y = 1.0 - uv.y; return texture(uGm, uv).rgb + texture(uGw, uv).rgb; }   // the light lying on the valley at a place
    vec4 gates(float X, float Y, out float shadow){
      vec4 r = vec4(0.0); shadow = 1.0;
      // the paper weir: sheets standing on edge. Lit only by the light that reaches its upstream face.
      float gy = Y - uGate2.x;
      if (gy > -1.0 && gy < uGate2.y + 30.0) {
        float so = solid(X, uG2x, uG2w);
        vec3 Lp = lightAt(vec2(X, uGate2.x - 8.0)) + 0.7 * lightAt(vec2(X, uGate2.x - 40.0)) + 0.7 * lightAt(vec2(X, uGate2.x - 90.0));
        float u = (X + gy * 0.14) / 21.0 + 1.3 * vnoise(vec2(X / 41.0, 5.0)), si = floor(u), f = fract(u), hh = hash21(vec2(si, 3.0));
        float deep = uGate2.y * (0.72 + 0.28 * hh), lab = 0.0;
        for (int k = 0; k < 4; k++) lab = max(lab, smoothstep(-uPx, uPx, X - uLab[k]) * smoothstep(-uPx, uPx, uLab[k] + 68.0 - X) * smoothstep(8.0 - uPx, 8.0 + uPx, gy) * smoothstep(36.0 + uPx, 36.0 - uPx, gy));
        float body = max(smoothstep(-uPx, uPx, gy) * smoothstep(deep + uPx, deep - uPx, gy), lab) * so;
        float shade = max(1.4 * smoothstep(0.11, 0.03, f), mix(0.36, 0.2, f)) * (1.0 - 0.75 * smoothstep(0.88, 0.99, f)) * (0.72 + 0.56 * hh) * (0.9 + 0.2 * vnoise(vec2(X, gy) * 0.7));   // a sheet: its lit edge, its face, the dark where the next one stands
        shade = shade * mix(1.0, 0.5, smoothstep(0.0, deep, gy)) + 0.9 * smoothstep(2.6, 0.6, gy);   // the edge against the water catches the most
        shade = mix(shade, 1.25, lab);                                     // a plain face beside each opening, for its figure
        shadow = 1.0 - 0.6 * so * (1.0 - body) * smoothstep(uGate2.y + 30.0, uGate2.y - 4.0, gy) * step(0.0, gy);   // its shadow on the water below
        vec3 Lq = uKp * mix(vec3(dot(Lp, LUMA)), Lp, 0.08);                // cream paper: it takes the light's amount and only a trace of its colour
        r = vec4(uPaper * shade * Lq / (1.0 + 1.3 * dot(Lq, LUMA)), body);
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
        r = vec4(uSteel * (uKs * Lp * (0.07 * brush * seam * mix(1.0, 0.4, gy / uGate3.y) + 1.0 * rail * (0.6 + 0.8 * vnoise(vec2(X / 5.0, 2.0)))) + 0.005 * brush * seam), body);   // (a trace of its own, so the slit can be found in the dark)
      }
      return r;
    }`;

export async function init(ctx) {
  const events = await (await fetch(new URL('../events.json', import.meta.url))).json();
  river = makeRiver(events);
  world = await createWorld(ctx); bake = world.bakeCell(ctx, { scale: 4 }); cell = measureCell(ctx, bake);
  sharp = ctx.sprites(N); disc = ctx.sprites(N); halo = ctx.sprites(N); embers = ctx.sprites(N); lampEmbers = ctx.sprites(LAMPS.length);
  mapS = ctx.sprites(N, { shape: 'quad' }); mapW = ctx.sprites(N, { shape: 'quad' }); lampU = new Float32Array(LAMPS.length * 4); streak = ctx.sprites(N, { shape: 'quad' });
  stoneLayer = ctx.layer();
  out8 = new Float32Array(N * 8); dep = new Float32Array(N); bri = new Float32Array(N); size = new Float32Array(N); flick = new Float32Array(N * 2);
  lampSum = new Float32Array(LAMPS.length); lampCnt = new Float32Array(LAMPS.length);
  // No two lights are alike: about a stop either way in brightness (and the brighter are a little larger). The
  // mean is exactly 1 inside every class of lights that go out together, so the light of any stage is its count.
  const cls = new Map();
  for (let i = 0; i < N; i++) { bri[i] = Math.pow(2, 1.5 * (seeded(i, 0) + seeded(i, 1) + seeded(i, 3) - 1.5)); const k = LIGHTS.kind[i] * 4 + LIGHTS.gates[i], c = cls.get(k) || [0, 0]; c[0] += bri[i]; c[1]++; cls.set(k, c); }
  for (let i = 0; i < N; i++) { const c = cls.get(LIGHTS.kind[i] * 4 + LIGHTS.gates[i]); bri[i] *= c[1] / c[0];
    size[i] = (3.1 + 1.5 * seeded(i, 2)) * Math.pow(bri[i], 0.3); flick[i * 2] = 0.6 + 1.7 * seeded(i, 3); flick[i * 2 + 1] = 6.2831853 * seeded(i, 0); }
  // every kind gives the same luminance, so that brightness is count whatever the mix of kinds
  const unit = c => c.map(v => v / lum(c));
  pal = { hue: HYP.map(h => unit(ctx.sceneFor(h.colour))), lamp: world.lampUnit, white: unit(ctx.colour.hexLin('#fff1d6')) };   // the lamp of Shot K; the decision light at its own chromaticity
  emberC = ctx.sceneFor('#2c333b'); stoneC = ctx.sceneFor('#c9cfc8'); paperC = ctx.colour.hexLin('#e9e2d0'); steelC = ctx.sceneFor('#8d949b');
  taxProg = ctx.shader(`${ctx.NOISE} ${GATES}
    void main(){ float sh; vec4 g = gates(uWin.x + vUv.x / uWin.z, uWin.y + (1.0 - vUv.y) / uWin.w, sh); o = vec4(dot(g.rgb, LUMA) * g.a, 0.0, 0.0, 1.0); }`);
  taxBuf = new Float32Array(480 * 201 * 4);
  comp = ctx.shader(`
    uniform vec3 uEye, uRight, uUp, uFwd, uStone, uStoneAmb; uniform vec2 uTan, uStoneBR;
    uniform float uRef, uNearY, uZs, uT, uHaze, uShareK, uOnly, uLow, uStoneK, uLotK, uNorm, uKap, uSpan, uLen, uTax, uFlat;
    uniform vec4 uLamp[100]; uniform sampler2D uC, uH, uS, uStones, uBakeL, uBakeD; uniform vec3 uDusk;
    ${ctx.NOISE}
    ${GATES}
    void main(){
      vec3 rd = normalize(uFwd + uRight * (vUv.x * 2.0 - 1.0) * uTan.x + uUp * (vUv.y * 2.0 - 1.0) * uTan.y);
      float gnd = step(rd.y, -1e-5);                                       // 0 above the horizon
      vec3 p = uEye + rd * (uEye.y / max(-rd.y, 1e-5));
      float X = -p.x, Yw = uNearY - p.z;                                   // Yw: along the valley in the camera's units (equal to Y from overhead)
      float Y = uNearY - (uKap > 1e-6 ? log(max(1.0 + p.z / uSpan * (exp(uKap) - 1.0), 1e-6)) / uKap * uLen : p.z / uZs);   // the inverse of depthMap()
      vec2 q = vec2(X, Yw); float fw = max(fwidth(Yw), fwidth(X)) + 1e-3;  // valley covered by one pixel
      vec2 muv = (vec2(X, Y) - uWin.xy) * uWin.zw; muv.y = 1.0 - muv.y;
      vec3 gp = texture(uGm, muv).rgb * gnd, gw = texture(uGw, muv).rgb * gnd, hl = texture(uH, vUv).rgb;
      vec3 dir = texture(uC, vUv).rgb + hl, rf = texture(uS, vUv).rgb;
      float inX = smoothstep(-uPx, uPx, X) * smoothstep(-uPx, uPx, 1920.0 - X);
      float lot = step(0.0, Y) * step(Y, 804.0) * inX;
      vec3 lamps = vec3(0.0);                                               // the lot: the kerb team's cell under each lamp, and the scatter of all of them
      if (uLotK > 0.0 && lot > 0.5) {
        vec2 c = vec2(mod(X, 96.0), mod(Y, 160.8)), uv = vec2(c.x / 96.0, 1.0 - c.y / 160.8);
        vec4 L = uLamp[int(clamp(floor(X / 96.0), 0.0, 19.0)) + 20 * int(clamp(floor(Y / 160.8), 0.0, 4.0))];
        float wnd = smoothstep(0.0, ${EDGE.toFixed(1)}, min(c.x, 96.0 - c.x)) * smoothstep(0.0, ${EDGE.toFixed(1)}, min(c.y, 160.8 - c.y));
        vec3 lt = texture(uBakeL, uv).rgb; lt *= pow(max(dot(lt, LUMA), 1e-9) / uRef, ${(1.35 - 1).toFixed(2)});
        lamps = uLotK * (lt * L.rgb * wnd + dot(texture(uBakeD, uv).rgb, LUMA) * uDusk);
      }
      if (uOnly > 0.5) { o = vec4(dir + rf + gp + gw + lamps, 1.0); return; }

      // the water's surface: lines of current fixed to the bed (the camera travels over them), a swell that runs
      // downstream, fine ripples that catch the light. Mean 1. Detail finer than a pixel is let go, not aliased.
      float bed = fbm(q * vec2(1.0, 0.2) / 60.0);
      float swell = vnoise(q * vec2(1.0, 1.7) / 64.0 + vec2(0.0, -uT * 0.55));
      float f1 = vnoise(q / vec2(3.6, 5.5) + vec2(uT * 0.5, -uT * 1.4)), f2 = vnoise(q / vec2(9.0, 14.0) + vec2(-uT * 0.25, -uT * 0.6));
      float keep = smoothstep(7.0, 1.8, fw), fine = mix(0.25, f1 * f2, keep), glint = mix(0.065, smoothstep(0.78, 0.96, f1), keep);
      float A = (0.6 + 0.8 * smoothstep(0.32, 0.68, bed)) * (0.7 + 0.6 * swell) * (0.62 + 1.2 * fine + 1.2 * glint) * uNorm;
      A = mix(A, 0.7 + 0.6 * fbm(q / 37.0), lot);                          // the lot is tarmac, not water
      A = mix(0.25 + 0.5 * fbm(q / vec2(60.0, 200.0)), A, inX);            // the banks: dry ground, a little of the water's light on it
      float hz = min(uHaze * 2.0 * fbm(q / 340.0 + vec2(uT * 0.021, -uT * 0.013)), 0.9);   // haze: part of each flame's light goes into the wide veil; none is lost
      A = mix(A, 1.0, uFlat);
      vec3 col = (gp + gw) * A * uTax + gw * (uShareK * hz) + lamps;     // uTax: the light the paper and the steel catch is light the water does not get
      dir *= 1.0 - hz;
      float rb = (0.25 + 1.5 * smoothstep(0.2, 0.8, vnoise(vec2(X / 13.0, Yw / 30.0 - uT * 1.7)))) * (0.4 + 1.2 * vnoise(vec2(X / 5.0, Yw / 85.0 + uT * 0.8)));
      vec2 sp = vec2(vUv.x * 1920.0, (1.0 - vUv.y) * 804.0);
      float rl = 2.1 * smoothstep(0.3, 0.7, vnoise(vec2(sp.x / 26.0 + 5.0 * vnoise(vec2(sp.y / 7.0, uT * 0.9 + sp.x / 90.0)), sp.y / 2.4 - uT * 2.6)));   // seen low the ripples cut it across, in the frame
      col += rf * mix(mix(1.0, rb, smoothstep(90.0, 20.0, fw)), rl, uLow);   // the reflection, broken into dashes by the ripples

      float shadow; vec4 gt = gnd > 0.5 ? gates(X, Y, shadow) : vec4(0.0);  // the paper weir and the steel door
      if (gnd > 0.5) col = mix(col * shadow, gt.rgb, gt.a);
      vec3 all = col + dir;
      // the stones: lit by the light around them (so they take the colour of the water they stand in); seen low
      // and against the light they are dark bodies with a lit rim
      vec4 s = texture(uStones, vUv);
      if (s.a > 0.003) {
        vec3 Ls = uStoneK * (gp + gw + hl) + uStoneAmb;
        all = mix(all, uStone * (uStoneBR.x + uStoneBR.y * s.r / s.a) * Ls / (1.0 + dot(Ls, LUMA)), s.a);
      }
      o = vec4(all, 1.0);
    }`);
}

// The stones (script rule 5): three to a group, a group every 40.2 px down the lot and on down the bed, at x 288.
function drawStones(ctx, st, v, cam, low, dm) {
  const g = stoneLayer.g, laid = st.stonesLaid, { hash2 } = ctx.math; stoneLayer.clear();
  if (laid > 0) {
    const y0 = Math.max(0, low > 0 ? Math.min(v.top, st.packTop - 30) : v.top - 8), y1 = Math.max(v.bottom, v.nearY) + 8, sin = Math.sin(v.theta);
    for (let gi = Math.floor(y0 / 40.2); gi <= Math.floor(y1 / 40.2); gi++) {
      const a = gi < STONES.groups ? Math.min(1, Math.max(0, laid - gi)) : laid >= STONES.groups ? 1 : 0; if (a <= 0) continue;
      for (let j = 0; j < 3; j++) {
        const X = STONES.x + (hash2(gi, j, 7001) - 0.5) * 9, Y = (gi + 0.2 + 0.3 * j + (hash2(gi, j, 7002) - 0.5) * 0.12) * 40.2, rad = (2.4 + 2.0 * hash2(gi, j, 7003)) * (1 + 1.7 * low);
        const p = cam.project([-X, 0, dm.wz(Y)]); if (!(p[2] > 1)) continue;
        const rx = rad * cam.focalPx / p[2], ry = rx * (0.55 + 0.45 * sin), cy = p[1] - 0.5 * ry * low; if (rx < 0.25) continue;
        g.globalAlpha = a * Math.min(1, rx / 0.8); g.fillStyle = '#000'; g.beginPath(); g.ellipse(p[0], cy, rx, ry, 0, 0, 6.2832); g.fill();
        g.fillStyle = '#f00'; g.beginPath();                                // red: where it is lit. From above, the side toward the upper left; from low, the top
        if (low > 0.5) g.ellipse(p[0], cy - 0.5 * ry, 0.86 * rx, 0.42 * ry, 0, 0, 6.2832); else g.ellipse(p[0] - 0.22 * rx, cy - 0.26 * ry, 0.6 * rx, 0.56 * ry, 0, 0, 6.2832);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  stoneLayer.upload();
}

export function draw(ctx, t, opts) {
  const st = river.lights(t, out8), v = st.view, { camera } = ctx.math;
  const cam = camera({ eye: v.eye, target: v.target, up: v.up, focal: v.focal, near: 20, far: 1e6 });
  const only = opts.only === 'lights', R = st.resolve, low = v.descent, ex = st.exposure, z = v.zoom, zs = v.zs;
  const ex0 = v.eye[0], ey = v.eye[1], ez = v.eye[2], fy = v.fwd[1], fz = v.fwd[2], kinds = LIGHTS.kind, lamps = LIGHTS.lamp;
  const dm = depthMap(v), depthOf = Y => (dm.wz(Y) - ez) * fz - ey * fy, E = st.edges;
  // the valley map: the frame itself from overhead; in the low view the pack and its banks
  const wq = sstep(0, 0.06, low), wx0 = mix(v.cx - v.width / 2, -400, wq), wx1 = mix(v.cx + v.width / 2, 2320, wq), wy0 = mix(v.top, st.packTop + LP / 2 - 569.5, wq), wy1 = mix(v.bottom, st.packTop + LP / 2 + 569.5, wq);
  const sm = 1920 / (wx1 - wx0), squash = mix(ALONG, ELONG / (dm.stretch(v.nearY) * Math.sin(v.theta + 0.1477)), low);   // map px per valley px; a pool of light is squash times as long as wide in the valley (0.1477: half the vertical field of view)
  const sPool = SHARE.pool, sWide = SHARE.wide, sStreak = STREAK * low, sFlame = 1 - sStreak / (SHARE.core + SHARE.skirt);   // low: the streak's light is taken from the flame
  // 1. how far each light is, and what share of the frame's light a light at that distance gets
  const pw = P_LOW * low; let sw = 0, sg = 0;
  for (let i = 0; i < N; i++) { const d = depthOf(out8[i * 8 + 1]), lv = Math.min(out8[i * 8 + 2], 1); dep[i] = d; if (lv > 0.003 && d > 30) { sw += lv; sg += lv * (pw > 0 ? Math.pow(H0 / d, pw) : 1); } }
  const gn = sg > 0 ? sw / sg : 1, dFocus = FOCUS * depthOf(st.packTop + LP);
  const sd = sharp.data, dd = disc.data, hd = halo.data, md = mapS.data, wd = mapW.data, kd = streak.data, ed = embers.data;
  let ns = 0, nd = 0, nh = 0, nm = 0, nk = 0, ne = 0, glowSum = 0;
  lampSum.fill(0); lampCnt.fill(0);
  for (let i = 0; i < N; i++) {
    const o = i * 8, lvl = out8[o + 2], k = kinds[i], la = lamps[i], d = dep[i];
    lampSum[la] += Math.min(lvl, 1); lampCnt[la]++;
    if (R <= 0 || d < 30) continue;
    let X = out8[o], Y = out8[o + 1];
    if (R < 1) { const l = LAMPS[la], px = l.x + cell.px, py = l.y + cell.py; X = px + (X - px) * mix(0.42, 1, R); Y = py + (Y - py) * mix(0.3, 1, R); }   // a pool opening out into its hundred lights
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
    const coc = low > 0 ? low * (d < dFocus ? COC_NEAR * (dFocus / d - 1) / (FOCUS - 1) : COC_FAR * (1 - dFocus / d)) : 0, m = sstep(3, 10, coc);
    const ds = size[i] * sc;                                            // core diameter on screen
    let q = ns * 8; sd[q] = -X; sd[q + 1] = 0; sd[q + 2] = wz; sd[q + 3] = Math.hypot(ds, 0.6 * coc) / sc; sd[q + 4] = r; sd[q + 5] = g; sd[q + 6] = b; sd[q + 7] = F * (1 - m) * sFlame; ns++;
    if (m > 0) { q = nd * 8; dd[q] = -X; dd[q + 1] = 0; dd[q + 2] = wz; dd[q + 3] = Math.max(coc, 1.6 * ds) / sc; dd[q + 4] = r; dd[q + 5] = g; dd[q + 6] = b; dd[q + 7] = F * m * (SHARE.core + SHARE.skirt) * sFlame; nd++; }
    q = nh * 8; hd[q] = -X; hd[q + 1] = 0; hd[q + 2] = wz; hd[q + 3] = (HALO_K * ds + coc) / sc; hd[q + 4] = r; hd[q + 5] = g; hd[q + 6] = b; hd[q + 7] = F * SHARE.halo; nh++;
    // its light lying on the water, into the valley map. J: screen px^2 that one valley px^2 covers at this light.
    // It is kept inside its own strand (two kinds of light on one patch of water would make a third colour).
    glowSum += lum([r, g, b]) * F * (sPool + sWide);
    const rho = Math.hypot(-X - ex0, ey, wz - ez), J = (H0 / rho) * (H0 / rho) * (ey / rho) * dm.stretch(Y), B = F / J * sm * sm * squash;
    const inK = (m0) => { const a = E[k] + m0 - 14, c = E[k + 1] - m0 + 14; return a < c ? Math.min(c, Math.max(a, X)) : (E[k] + E[k + 1]) / 2; };
    q = nm * 8; md[q] = (inK(0.24 * D_POOL) - wx0) * sm; md[q + 1] = (Y - wy0) * sm; md[q + 2] = 0; md[q + 3] = squash * sm; md[q + 4] = r; md[q + 5] = g; md[q + 6] = b; md[q + 7] = B;
    wd[q] = (inK(0.26 * D_WIDE) - wx0) * sm; wd[q + 1] = md[q + 1]; wd[q + 2] = 0; wd[q + 3] = md[q + 3]; wd[q + 4] = r; wd[q + 5] = g; wd[q + 6] = b; wd[q + 7] = B; nm++;
    if (sStreak > 0) {                                                  // seen low, the light lies in the water toward the camera
      const p = cam.project([-X, 0, wz]), len = Math.max(ds, 0.5 * coc) * (6 + 5 * seeded(i, 1)) * (1 + 0.25 * Math.sin(0.7 * flick[i * 2] * t + 2 * flick[i * 2 + 1])) * low;
      q = nk * 8; kd[q] = p[0]; kd[q + 1] = p[1] + 0.78 * len; kd[q + 2] = 0; kd[q + 3] = len; kd[q + 4] = r; kd[q + 5] = g; kd[q + 6] = b; kd[q + 7] = F * sStreak / STREAK_ASPECT; nk++;
    }
  }
  const C = ctx.temp(ctx.W, ctx.H), Hq = ctx.temp(ctx.W / 4, ctx.H / 4), Sh = ctx.temp(ctx.W / 2, ctx.H / 2), Gm = ctx.temp(ctx.W / 4, ctx.H / 4), Gw = ctx.temp(ctx.W / 8, ctx.H / 8);
  ctx.into(C, () => { ctx.clear();
    if (ne) embers.draw(ne, { cam, minPx: 2.5 });
    if (ns) { sharp.draw(ns, { cam, energy: true, minPx: 2, brightMul: SHARE.core }); sharp.draw(ns, { cam, energy: true, minPx: 3, sizeMul: SKIRT_K, brightMul: SHARE.skirt }); }
    if (nd) disc.draw(nd, { cam, energy: true, hard: 0.85 });
  });
  ctx.into(Hq, () => { ctx.clear(); if (nh) halo.draw(nh, { cam, energy: true, minPx: 3 }); });
  ctx.into(Sh, () => { ctx.clear(); if (nk) streak.draw(nk, { energy: true, aspect: STREAK_ASPECT, minPx: 2 }); });
  ctx.into(Gm, () => { ctx.clear(); if (nm) mapS.draw(nm, { energy: true, sizeMul: D_POOL, aspect: 1 / squash, brightMul: sPool }); });
  ctx.into(Gw, () => { ctx.clear(); if (nm) mapW.draw(nm, { energy: true, sizeMul: D_WIDE, aspect: 1 / squash, brightMul: sWide }); });

  // the lot's own light, for the stones that stand on it: every lamp's scatter, in the mean colour of the lamps lit
  let ar = 0, ag = 0, ab = 0, an = 0;
  if (R < 1) for (const l of LAMPS) { const lv = lampSum[l.lamp] / lampCnt[l.lamp]; if (lv <= 0) continue; const ti = st.tintOf(l.lamp), h = pal.hue[l.kind];
    ar += lv * mix(pal.lamp[0], h[0], ti); ag += lv * mix(pal.lamp[1], h[1], ti); ab += lv * mix(pal.lamp[2], h[2], ti); an++; }
  const dusk = [ar, ag, ab].map(c => c / LAMPS.length * (1 - R));        // luminance: the share of lamps lit
  if (R < 1) for (const l of LAMPS) { const lv = lampSum[l.lamp] / lampCnt[l.lamp] * lvlPulse(l) * M0 * (1 - DUSK_SHARE) / cell.lampMean, ti = st.tintOf(l.lamp), h = pal.hue[l.kind], q = l.lamp * 4;
    lampU[q] = lv * mix(pal.lamp[0], h[0], ti); lampU[q + 1] = lv * mix(pal.lamp[1], h[1], ti); lampU[q + 2] = lv * mix(pal.lamp[2], h[2], ti); lampU[q + 3] = lv; }
  if (!only) drawStones(ctx, st, v, cam, low, dm); else { stoneLayer.clear(); stoneLayer.upload(); }
  const gates = st.gates, whiteNow = Math.max(...st.white), lab = [gates[0].x0[0] + gates[0].px[0] + 9, gates[0].x0[1] - 77, gates[0].x0[2] - 77, gates[0].x0[3] - 77];
  const gateU = { uPaper: paperC, uSteel: steelC, uKp: PAPER_K, uKs: STEEL_K, uGate2: [gates[0].y, gates[0].deep], uGate3: [gates[1].y, gates[1].deep], uPx: 0.7 * v.width / 1920,
    uG2x: gates[0].x0, uG2w: gates[0].px, uG3x: gates[1].x0, uG3w: gates[1].px, uLab: lab, uWin: [wx0, wy0, 1 / (wx1 - wx0), 1 / (wy1 - wy0)], uGm: Gm, uGw: Gw };
  // What the gates catch is measured (their own code, over the frame, at a quarter size) and taken off the water's
  // glow, so a gate in frame does not add to the light of the frame.
  let tax = 1;
  if (!only && low === 0 && R === 1 && gates.some(G => G.y + G.deep + 2 > v.top && G.y - 2 < v.bottom) && glowSum > 0) {
    const T = ctx.temp(480, 201), gl = ctx.gl; ctx.pass(taxProg, gateU, { target: T });
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo); gl.readPixels(0, 0, 480, 201, gl.RGBA, gl.FLOAT, taxBuf); gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.out ? ctx.out.fbo : null);
    let e = 0; for (let o = 0; o < taxBuf.length; o += 4) e += taxBuf[o];
    tax = Math.max(0.4, 1 - e * (1920 * 804 / (480 * 201)) / glowSum);
  }
  ctx.pass(comp, { ...gateU, uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uNearY: v.nearY, uZs: zs, uT: t, uTax: tax, uFlat: opts.water === false ? 1 : 0,
    uHaze: opts.haze === false ? 0 : st.haze * (1 - low), uShareK: HAZE_K * (SHARE.core + SHARE.skirt + SHARE.halo) / SHARE.wide, uOnly: only ? 1 : 0, uLow: low, uNorm: WATER_NORM,
    uStone: stoneC, uStoneK: STONE_K, uStoneAmb: dusk.map(c => 5 * M0 * c + STONE_FLOOR), uStoneBR: [mix(1, mix(0.5, 0.14, whiteNow), low), mix(0.3, mix(1.1, 1.5, whiteNow), low)],
    uC: C, uH: Hq, uS: Sh, uStones: stoneLayer.tex, uKap: v.kap, uSpan: v.zspan, uLen: v.nearY - v.farY,
    uLotK: 1 - R, uRef: cell.ref, uLamp: lampU, uDusk: dusk.map(c => c / (1 - R || 1) * M0 * DUSK_SHARE / cell.duskMean), uBakeL: bake.lamp, uBakeD: bake.sky });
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
// Every letter is set by the type kit (src/type/type.js). This hook only tells it where the picture is: the lot's
// dark lanes (between each row's pools and its cars), the paper's plain faces, the blue edge, the stones.
const hex = c => '#' + c.map(x => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('');
export function type(ctx, g, t, opts) {
  if (opts.type === false) return;
  const st = river.state(t), ev = river.ev, v = st.view, lot = t < ev.run.t0, overhead = v.descent === 0 && v.zoom === 1;
  const lane = r => r * LOT.cellH + BAND[1] - 2;                                  // a baseline in the dark lane of lot row r
  const yFoot = Math.round(lane(4) - 2);
  if (t < ev.open.t0 && (overhead || lot) && Type.counterAt(t)) Type.counter(ctx, g, t, { lit: st.count.lit, of: st.count.of, light: Math.min(1, st.light), y: yFoot });
  if (t < 152) {                                                                   // the four counts and names
    const c = Type.CUE.groups;
    HYP.forEach((h, k) => {
      const x = Type.GRID.group[k], wide = LOT.colsByKind[k] * LOT.cellW - 20, fc = Type.fade(t, c.in[k], c.countsOut), fn = Type.fade(t, c.in[k], c.namesOut);
      Type.mono(g, T06(k), x, Math.round(lane(0)) + fc.rise, Type.SCRIPT_SIZE.verdict, { align: 'centre', colour: Type.C.hue[k], alpha: fc.a, track: -0.02, weight: 500, halo: 0.9 });
      if (fn.a > 0) { const words = river.txt['T06' + 'efgh'[k]].string.split(' '), lines = []; let cur = '';
        for (const w of words) { const tr = cur ? cur + ' ' + w : w; if (cur && Type.hanken(g, tr, 0, 0, Type.SIZE.tag, { measure: true }).w > wide) { lines.push(cur); cur = w; } else cur = tr; }
        lines.push(cur);
        const w = Math.max(...lines.map(s => Type.hanken(g, s, 0, 0, Type.SIZE.tag, { measure: true }).w)), cx = Math.min(x, 1920 - 16 - w / 2);
        lines.forEach((s, j) => Type.hanken(g, s, cx, Math.round(lane(4)) - 24 * (lines.length - 1 - j) - (lines.length === 1 ? 12 : 0) + fn.rise, Type.SIZE.tag, { align: 'centre', alpha: fn.a, halo: 0.9 })); }
    });
    Type.stonesTag(ctx, g, t, { y: yFoot });
  }
  Type.rule(ctx, g, t, { y: [1, 2].map(r => Type.midBaseline(Type.SIZE.line, r * LOT.cellH + (BAND[0] + BAND[1]) / 2)) });
  Type.plate(ctx, g, t, { y: Math.round(BAND[0] + 19) });
  if (t >= Type.CUE.openings.in && t < Type.CUE.openings.out) {                    // the figures on the paper: a deep tone of the strand's hue on the plain face beside its opening
    const G = st.gates[0], x = [G.x0[0] + G.px[0] + 9 + 34, G.x0[1] - 77 + 34, G.x0[2] - 77 + 34, G.x0[3] - 77 + 34];
    Type.openingFigures(ctx, g, t, { x, y: Math.round(G.y - v.top + 30), colours: Type.C.hue.map(h => Type.atLuminance(h, 0.012)), paper: '#808080' });
  }
  if (t >= Type.CUE.readout.in && t < Type.CUE.readout.out) Type.readout(ctx, g, t, { edgeX: st.blueEdge, light: st.light });
  if (v.descent === 1) {
    const sAt = y => (y - HORIZON_Y) / (804 - HORIZON_Y);                           // how far down the water a screen row is: 1 at the near edge
    Type.oneHalf(ctx, g, t, { x: 960, y0: Math.round(HORIZON_Y + 60), y1: yFoot });
    Type.verdict(ctx, g, t, { x: Math.round(960 + (STONES.x - 960) * sAt(yFoot)) + 22, y: yFoot });
  }
}
const T06 = k => river.txt['T06' + 'abcd'[k]].string;
