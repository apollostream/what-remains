// kC_endings.js : S10 from shot 2 on, "a hundred endings" (cut list S10.2 to S10.5; film 452.5 to 502.5).
// Local time 0 is film 452.5. One take, one pass a frame: every pixel finds its tile and asks the door for its
// picture there (src/world/home/home.js), so a hundred copies cost what one does.
//
//    0.0  the door from the first telling, full frame, in its own warm grade (the frames of kC_door)
//    4.0  the frame divides, in step: 4 copies; 5.5: 25; 7.0: a hundred, ten by ten, tiles 192 by 80.4
//   15.0  to 17.5: eighty-nine tiles lose the warm grade and stop where they stand, each at its own instant
//         (truth/lights.mjs ENDINGS, seed 1890), settling to an ember tinted with its own hue: 46 orange, 30 green,
//         13 amber. Eleven stay warm. Then three seconds in which nothing changes (to 20.5).
//   20.5  in the eleven the years go on (leaves, snow light, blossom, long evening, and round again) while the
//         camera pushes toward the one warm tile lights.mjs names (ENDINGS.hero), which at 34.0 is 1,536 wide,
//         drawn from the full-size plates, with its stopped neighbours as a border
//   31.5  to 49.7: one long shadow comes in from the right across the foot of the frame and walks to the left
//         edge at the pace of someone leaving. It is yours. A footfall every 0.65 s; the last at 49.7 (film 502.2).
// Nothing here is typed: tile kinds, the hero, the stop instants and the frame are lights.mjs's; the hues are tokens.
import { ENDINGS, FRAME } from '../../truth/lights.mjs';
import { HYP } from '../../truth/facts.mjs';
import { createHome, yearPhase, HOME_GLSL } from '../world/home/home.js';
export const id = 'kC_endings';
export const duration = 50;

// ---- the cut (local seconds)
const DIVIDE = [{ t: 4.0, from: 1, to: 2 }, { t: 5.5, from: 2, to: 5 }, { t: 7.0, from: 5, to: 10 }], DIVIDE_DUR = 1.0;
const STOP0 = 15.0, STOP_SPAN = 2.5, SETTLE = 10 / 24;            // the eighty-nine stop over 2.5 s; each settles over ten frames
const YEARS0 = 20.5, YEARS_IN = 2.0;                              // the years begin; the door's dusk dissolves into them
const PUSH0 = 20.5, PUSH1 = 34.0, ZOOM = 8;                       // 192 x 8 = 1,536
const WALK0 = 31.5, WALK1 = 49.7;                                 // film 484.0 to 502.2
export const stopFrame = tile => Math.round(tile.stop * STOP_SPAN * 24);      // frames after STOP0

// ---- the walker (metres; d forward along the way walked, h up). A gait, not a pose: each foot is planted and
// stays planted while the body passes over it, the other swings through, and the knees come from the legs' lengths.
const GAIT = { v: 0.70, T: 1.30, duty: 0.62, thigh: 0.46, shin: 0.45, reach: 0.23 };
export const FOOTFALLS = Array.from({ length: 29 }, (_, n) => WALK1 - n * GAIT.T / 2).reverse();   // local seconds; film = 452.5 + these
function walker(tau) {                                            // tau: seconds, 0 at a heel strike of leg 0
  const { v, T, duty, thigh, shin, reach } = GAIT, sm = u => u * u * (3 - 2 * u), cl = u => Math.max(0, Math.min(1, u));
  const px = v * tau, ph = 0.905 - 0.020 * Math.cos(4 * Math.PI * tau / T);      // pelvis: lowest as a heel strikes
  const J = { pelvis: [0, ph] };
  for (let i = 0; i < 2; i++) {
    const c = tau / T + i * 0.5, n = Math.floor(c), f = c - n;
    const plant = k => v * T * (k - i * 0.5) + reach;             // where this foot lands in cycle k
    let ax, ah, pitch;
    if (f < duty) {                                               // stance: planted; late on the heel comes up and the ankle rolls forward over the toe
      const off = sm(cl((f - 0.42) / (duty - 0.42)));
      ax = plant(n) + 0.05 * off; ah = 0.08 + 0.06 * off;
      pitch = f < 0.10 ? 0.26 * (1 - f / 0.10) : -0.52 * off;
    } else {                                                      // swing
      const s = (f - duty) / (1 - duty), e = sm(s);
      ax = plant(n) + 0.05 + (plant(n + 1) - plant(n) - 0.05) * e; ah = 0.08 + 0.06 * (1 - s) * (1 - s) + 0.085 * Math.sin(Math.PI * s);
      pitch = -0.52 + 0.78 * sm(cl(s * 1.15));
    }
    const hx = px, hh = ph, dx = ax - hx, dy = ah - hh, D = Math.min(Math.hypot(dx, dy), thigh + shin - 0.004);
    const base = Math.atan2(dy, dx), al = Math.acos((thigh * thigh + D * D - shin * shin) / (2 * thigh * D));
    const ka = base + al;                                         // the knee bends forward
    J['knee' + i] = [hx + thigh * Math.cos(ka) - px, hh + thigh * Math.sin(ka)];
    J['ankle' + i] = [ax - px, ah];
    J['toe' + i] = [ax - px + 0.17 * Math.cos(pitch), ah - 0.055 + 0.17 * Math.sin(pitch)];
    // the arm of the same side swings against its leg; the elbow gives more on the way forward
    const A = -0.34 * Math.cos(2 * Math.PI * f + 0.25), flex = 0.22 + 0.30 * cl(A / 0.34 * 0.5 + 0.5);
    const sh = [0.035, ph + 0.50];
    const el = [sh[0] + 0.30 * Math.sin(A), sh[1] - 0.30 * Math.cos(A)];
    J['elbow' + i] = el; J['hand' + i] = [el[0] + 0.33 * Math.sin(A + flex), el[1] - 0.33 * Math.cos(A + flex)];
  }
  J.chest = [0.035, ph + 0.47]; J.neck = [0.050, ph + 0.60]; J.head = [0.075, ph + 0.735];
  return J;
}

const EMBER_CHROMA = 0.074;                                       // enough to be counted as its hue, not enough to be a light
// This dark, the look's toe and its halation pull every hue toward red. These are the degrees each ember is turned
// the other way so that, measured on the finished frame (out/tmp/kerbC/tiles.py), a tile's mean hue is its token's.
const EMBER_TURN = [0, 24, 5, 18];
let home, prog, tiles, emberLin, hueLin, emberTint;
export async function init(ctx) {
  home = await createHome(ctx);
  const gl = ctx.gl, data = new Uint8Array(400);
  if (ENDINGS.cols !== 10 || ENDINGS.rows !== 10 || ENDINGS.tiles.filter(t => t.warm).length !== ENDINGS.warm) throw new Error('kC_endings: the hundred tiles are not ten by ten');
  ENDINGS.tiles.forEach((t, i) => { data[i * 4] = t.kind * 60; data[i * 4 + 1] = stopFrame(t); data[i * 4 + 2] = t.hero ? 255 : 0; data[i * 4 + 3] = 255; });
  tiles = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tiles);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 10, 10, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  const tokens = await (await fetch(new URL('../tokens.json', import.meta.url))).json();
  emberLin = ctx.sceneFor(tokens.ember.value);
  hueLin = HYP.map(h => ctx.sceneFor(h.colour));                  // blue (unused: the eleven keep their own light), orange, green, amber
  // An ember of a kind: the ember token's lightness, a little chroma, the kind's own hue angle (all in OKLCH, so
  // the hue is the token's and not a mixture's).
  const lin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4), enc = c => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)));
  const hexRgb = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const toLab = ([r, g, b]) => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * q, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * q]; };
  const fromLab = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, q = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * q]; };
  const emberL = toLab(hexRgb(tokens.ember.value))[0];
  emberTint = HYP.map((h, i) => { const [, a0, b0] = toLab(hexRgb(h.colour)), k = EMBER_CHROMA / Math.hypot(a0, b0), w = EMBER_TURN[i] * Math.PI / 180;
    const a = a0 * Math.cos(w) - b0 * Math.sin(w), b = a0 * Math.sin(w) + b0 * Math.cos(w);
    return ctx.sceneFor('#' + fromLab([emberL, a * k, b * k]).map(c => enc(c).toString(16).padStart(2, '0')).join('')); });
  prog = ctx.shader(`${ctx.NOISE}\n${HOME_GLSL}
    uniform sampler2D uTiles;
    uniform float uT, uPhase, uYears, uN1, uN2, uS, uKeep1, uZoom, uStop0, uSettle, uShadow;
    uniform vec2 uCamC, uFeet, uWalk, uCast;
    uniform vec3 uEmber, uHue1, uHue2, uHue3, uTint1, uTint2, uTint3;
    uniform vec4 uJ0, uJ1, uJ2, uJ3, uJ4, uJ5, uJ6, uJ7;
    float seg(vec2 p, vec2 a, vec2 b, float r){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r; }
    float seg2(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - mix(ra, rb, h); }
    float sminf(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
    // the walker's side elevation (metres): d forward, h up
    float figure(vec2 p){
      vec2 pel = uJ0.xy, chest = uJ0.zw, neck = uJ1.xy, head = uJ1.zw;
      float d = seg2(p, pel + vec2(0.0, 0.02), chest, 0.125, 0.150);
      d = sminf(d, seg2(p, chest + vec2(0.0, 0.03), neck, 0.105, 0.052), 0.07);
      d = sminf(d, length((p - head) * vec2(1.0, 0.90)) - 0.100, 0.035);
      for (int i = 0; i < 2; i++) {
        vec4 a = i == 0 ? uJ2 : uJ4, b = i == 0 ? uJ3 : uJ5, c = i == 0 ? uJ6 : uJ7;
        float leg = sminf(seg2(p, pel, a.xy, 0.095, 0.070), seg2(p, a.xy, a.zw, 0.068, 0.050), 0.03);
        leg = sminf(leg, seg2(p, a.zw + vec2(-0.03, -0.040), b.xy, 0.046, 0.032), 0.03);
        d = sminf(d, leg, 0.05);
        float arm = sminf(seg2(p, chest + vec2(0.0, 0.03), c.xy, 0.058, 0.048), seg2(p, c.xy, c.zw, 0.046, 0.040), 0.02);
        d = min(d, arm);
      }
      return d;
    }
    void main(){
      vec2 q = uCamC + (PX - vec2(960.0, 402.0)) / uZoom, x = q / vec2(1920.0, 804.0);
      vec3 L = vec3(0.0);
      if (x.x >= 0.0 && x.x < 1.0 && x.y >= 0.0 && x.y < 1.0) {
        vec2 a1 = fract(x * uN1), a2 = fract(x * uN2), uv = mix(a1, a2, uS);
        float n = mix(uN1, uN2, uS), lod = max(log2(n / uZoom), 0.0);
        // the gaps between tiles: 3 pixels on the grid, growing with the camera
        vec2 e1 = min(a1, 1.0 - a1) * vec2(1920.0, 804.0) / uN1 * uZoom, e2 = min(a2, 1.0 - a2) * vec2(1920.0, 804.0) / uN2 * uZoom;
        float gw = 1.5 * uZoom;
        float g1 = uN1 > 1.5 ? 1.0 - smoothstep(gw - 0.6, gw + 0.6, min(e1.x, e1.y)) : 0.0, g2 = uN2 > 1.5 ? 1.0 - smoothstep(gw * uS - 0.6, gw * uS + 0.6, min(e2.x, e2.y)) : 0.0;
        float gap = max(g1 * mix(1.0 - uS, 1.0, uKeep1), g2 * step(0.001, uS));
        if (gap < 1.0) {
          ivec2 cell = ivec2(clamp(floor(x * 10.0), 0.0, 9.0));
          vec4 st = texelFetch(uTiles, cell, 0);
          float kind = floor(st.r * 255.0 / 60.0 + 0.5), tstop = uStop0 + floor(st.g * 255.0 + 0.5) / 24.0;
          if (kind > 0.5 && uT >= tstop) {                       // one of the eighty-nine: stopped where it stood
            vec3 img = homeImage(uv, tstop, 0.0, 0.0, lod);
            float u = clamp((uT - tstop) / uSettle, 0.0, 1.0), e = 1.0 - (1.0 - u) * (1.0 - u) * (1.0 - u);
            vec3 hue = kind < 1.5 ? uHue1 : kind < 2.5 ? uHue2 : uHue3;
            float lum = hLum(img);
            vec3 tint = kind < 1.5 ? uTint1 : kind < 2.5 ? uTint2 : uTint3;
            vec3 ember = tint * 0.88 * clamp(pow(lum / 0.11, 0.50), 0.42, 1.40) + hue * 0.55 * smoothstep(0.7, 3.0, lum);   // the picture's own darks as a coal; its window is the coal's last heat
            L = mix(img, ember, e);
          } else L = homeImage(uv, uT, uPhase, uYears, lod);
          L *= 1.0 - gap;
        }
      }
      // your shadow: the walker's elevation laid along the ground by a low light behind
      if (uShadow > 0.0) {
        vec2 r = PX - uFeet; float det = uWalk.x * uCast.y - uWalk.y * uCast.x;
        vec2 p = vec2(r.x * uCast.y - r.y * uCast.x, uWalk.x * r.y - uWalk.y * r.x) / det;    // (d, h) in metres
        if (p.y > -0.3 && p.y < 2.2 && abs(p.x) < 1.6) {
          float pen = 0.004 + 0.013 * max(p.y, 0.0);            // the edge softens with the distance the shadow is thrown
          float sh = smoothstep(pen, -pen, figure(p)) * (0.92 - 0.14 * clamp(p.y / 1.8, 0.0, 1.0));
          L *= mix(vec3(1.0), vec3(0.085, 0.092, 0.110), sh * uShadow);
        }
      }
      o = vec4(L, 1.0);
    }`);
}

export function draw(ctx, t, opts) {
  const E = ctx.ease, v2 = (a, b) => [a, b];
  // the division
  let n1 = 1, n2 = 1, s = 0;
  for (const d of DIVIDE) if (t >= d.t) { n1 = d.from; n2 = d.to; s = E.settle(E.span(t, d.t, DIVIDE_DUR)); }
  // the push toward the hero tile
  const hero = ENDINGS.tiles[ENDINGS.hero], hc = [hero.x + ENDINGS.tileW / 2, hero.y + ENDINGS.tileH / 2], fc = [FRAME.W / 2, FRAME.H / 2];
  const u = E.glide(E.span(t, PUSH0, PUSH1 - PUSH0)), zoom = Math.pow(ZOOM, u);
  const camC = [hc[0] - (hc[0] - fc[0]) * (1 - u) / zoom, hc[1] - (hc[1] - fc[1]) * (1 - u) / zoom];
  // the years
  const years = E.span(t, YEARS0, YEARS_IN), yy = years * years * (3 - 2 * years);
  // the walker: a footfall of leg 0 at WALK1; the body is over that foot's reach then, just inside the left edge
  // The shadow lies 32 degrees off the way walked, 420 px from heel to crown: long, and low enough to stay on the
  // road and the border under the car, where there is light for it to take away. The scale of the ground follows
  // from the head's shadow touching the right edge at WALK0.
  const lean = 32 * Math.PI / 180, LEN = 420, HEIGHT = 1.86;
  const ppm = (FRAME.W + LEN * Math.cos(lean)) / (GAIT.reach + (WALK1 - WALK0) * GAIT.v), speed = GAIT.v * ppm, cast = LEN / HEIGHT;
  const feetX = t => GAIT.reach * ppm + (WALK1 - t) * speed;
  const J = walker(t - WALK1), j = k => J[k];
  ctx.pass(prog, { ...home.uniforms(), uTiles: tiles, uT: t, uPhase: yearPhase(Math.max(t - YEARS0, 0)), uYears: yy,
    uN1: n1, uN2: n2, uS: s, uKeep1: n2 % n1 === 0 ? 1 : 0, uZoom: zoom, uCamC: camC, uStop0: STOP0, uSettle: SETTLE,
    uEmber: emberLin, uHue1: hueLin[1], uHue2: hueLin[2], uHue3: hueLin[3], uTint1: emberTint[1], uTint2: emberTint[2], uTint3: emberTint[3],
    uShadow: t >= WALK0 - 0.5 ? 1 : 0, uFeet: v2(feetX(t), FRAME.H + 8), uWalk: v2(-ppm, 0), uCast: v2(-cast * Math.cos(lean), -cast * Math.sin(lean)),
    uJ0: [...j('pelvis'), ...j('chest')], uJ1: [...j('neck'), ...j('head')],
    uJ2: [...j('knee0'), ...j('ankle0')], uJ3: [...j('toe0'), 0, 0], uJ4: [...j('knee1'), ...j('ankle1')], uJ5: [...j('toe1'), 0, 0],
    uJ6: [...j('elbow0'), ...j('hand0')], uJ7: [...j('elbow1'), ...j('hand1')] });
}
