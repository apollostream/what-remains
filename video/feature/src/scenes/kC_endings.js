// kC_endings.js : S10 from shot 2 on, "a hundred endings" (cut list S10.2 to S10.5; film 452.5 to 502.5).
// Local time 0 is film 452.5. One take, one pass a frame: every pixel finds its tile and asks the door for its
// picture there (src/world/home/home.js), so a hundred copies cost what one does.
//
//    0.0  the door from the first telling, full frame, in its own warm light (the frames of kC_door). It is one
//         tile of a hundred, the one lights.mjs names (ENDINGS.hero), seen so close that it is the whole picture.
//    4.0  the camera steps back, in step with the music: 4 copies; 5.5: 25; 7.0: a hundred, ten by ten, tiles
//         192 by 80.4. Each step is a pull-back, so no picture is ever cut by anything but the frame's own edge.
//   15.0  to 17.5: eighty-nine tiles stop where they stand, each at its own instant (truth/lights.mjs ENDINGS,
//         seed 1890): the smoke over the roof halts in mid-air, the warm light goes out of the picture over ten
//         frames, and what is left is an ember tinted with its own hue: 46 orange, 30 green, 13 amber. Eleven stay
//         warm. Then three seconds in which nothing changes but the smoke in the eleven (to 20.5).
//   20.5  in the eleven the years go on (leaves, snow light, blossom, long evening, and round again) while the
//         camera goes back toward the tile it came out of, which at 34.0 is 1,536 wide, drawn from the full-size
//         plates, with its stopped neighbours as a border
//   31.5  to 49.7: one long shadow comes in from the right along the foot of that picture and walks to the left
//         edge at the pace of someone leaving. It is yours. It is a real shadow in that tile's world: a walker of
//         capsules on the near side of the road, just below the frame, and a low sun at the long evening's own
//         azimuth (140, behind the car's tail), raised to 24 degrees as ruling 24 allows so that the shadow stays
//         on the road in front of the car. So it lies behind the walker (you are walking into the light), it is
//         drawn in the picture's own perspective, soft under the snow sky and hard in the long evening. A footfall
//         every 0.65 s, each one a foot planted at the picture's lower edge: the first at 31.5 on the right edge,
//         the last at 49.7 (film 502.2), 60 px inside the left edge.
// Nothing here is typed: tile kinds, the hero, the stop instants and the frame are lights.mjs's; the hues are tokens.
//   opts.shadowOnCar: 0 keeps the shadow to the road and pavement and lets the car hide it (the dailies' instruction).
//         By default it also climbs the car's side, taken as the upright plane of its doors: see the report.
//   opts.walkDebug: the hero picture's ground is drawn plain and pale, so the shadow can be looked at as a shape.
import { ENDINGS, FRAME } from '../../truth/lights.mjs';
import { HYP } from '../../truth/facts.mjs';
import { createHome, yearPhase, HOME_GLSL } from '../world/home/home.js';
export const id = 'kC_endings';
export const duration = 50;

// ---- the cut (local seconds)
const DIVIDE = [4.0, 5.5, 7.0], DIVIDE_DUR = 1.0;                 // film 456.5, 458.0, 459.5
const STOP0 = 15.0, SETTLE = 10 / 24, STOP_SPAN = 2.5 - SETTLE;   // the eighty-nine stop and settle (ten frames each) inside 2.5 s
const YEARS0 = 20.5, YEARS_IN = 2.0;                              // the years begin; the door's dusk dissolves into them
const PUSH0 = 20.5, PUSH1 = 34.0, ZOOM = 8;                       // 192 x 8 = 1,536
const WALK0 = 31.5, WALK1 = 49.7;                                 // film 484.0 to 502.2
export const stopFrame = tile => Math.round(tile.stop * STOP_SPAN * 24);      // frames after STOP0
// the years in the eleven: the leaves are held as the dusk leaves them (2.2 s in); a year is nine seconds; and when
// the third long evening comes (46.5) the years slow almost to a stop, so that the take ends in that light
const YEAR_RATE = (2.82 - 0.185) / (46.5 - YEARS0 - 2.2);
const yearsAt = t => t < 46.5 ? yearPhase(Math.max(t - YEARS0, 0), 2.2, YEAR_RATE) : 2.82 + 0.085 * (1 - Math.exp(-(t - 46.5) * YEAR_RATE / 0.085));

// ---- the walker (metres; d forward along the way walked, h up). A gait, not a pose: each foot is planted and
// stays planted while the body passes over it, the other swings through, and the knees come from the legs' lengths.
// The pace is the sound's (a footfall every 0.65 s) and the distance is the picture's (twenty-eight steps from its
// right edge to its left), so the step is short: someone in no hurry to be gone.
const GAIT = { T: 1.30, duty: 0.62, thigh: 0.46, shin: 0.45, reach: 0.12 };
export const FOOTFALLS = Array.from({ length: 29 }, (_, n) => WALK1 - n * GAIT.T / 2).reverse();   // local seconds; film = 452.5 + these
// The declared cheat: seen from 1.25 m up, a true shadow on the road is a streak a few pixels deep, and no one would
// know it for a person. So the road is read as if it were seen from higher: distances away from the walker's line
// count for 1 / DEPTH (2.4, in the shader) of what they are. Everything else is the world's: the perspective along
// the road, the kerb's step, the car in front of it.
const SUN = { az: 140, el: 24 }, WALK_Z = 3.80, LAST_IN = 60;    // the walker's line along the road; the last footfall, screen pixels inside the picture
function walker(tau, v) {                                         // tau: seconds, 0 at a heel strike of leg 0
  const { T, duty, thigh, shin, reach } = GAIT, sm = u => u * u * (3 - 2 * u), cl = u => Math.max(0, Math.min(1, u));
  const px = v * tau, ph = 0.950 - 0.018 * Math.cos(4 * Math.PI * tau / T);      // pelvis: lowest as a heel strikes
  const lean = 0.03 + 0.010 * Math.sin(4 * Math.PI * tau / T);                   // the trunk leans into the walk
  const J = { pelvis: [0, ph] };
  for (let i = 0; i < 2; i++) {
    const c = tau / T + i * 0.5, n = Math.floor(c), f = c - n;
    const plant = k => v * T * (k - i * 0.5) + reach;             // where this foot lands in cycle k
    let ax, ah, pitch;
    if (f < duty) {                                               // stance: planted; late on the heel comes up and the ankle rolls forward over the toe
      const off = sm(cl((f - 0.42) / (duty - 0.42)));
      ax = plant(n) + 0.04 * off; ah = 0.075 + 0.06 * off;
      pitch = f < 0.10 ? 0.26 * (1 - f / 0.10) : -0.52 * off;
    } else {                                                      // swing
      const s = (f - duty) / (1 - duty), e = sm(s);
      ax = plant(n) + 0.04 + (plant(n + 1) - plant(n) - 0.04) * e; ah = 0.075 + 0.06 * (1 - s) * (1 - s) + 0.11 * Math.sin(Math.PI * s);
      pitch = -0.52 + 0.78 * sm(cl(s * 1.15));
    }
    const dx = ax - px, dy = ah - ph, D = Math.min(Math.hypot(dx, dy), thigh + shin - 0.004);
    const base = Math.atan2(dy, dx), al = Math.acos((thigh * thigh + D * D - shin * shin) / (2 * thigh * D));
    const ka = base + al;                                         // the knee bends forward
    J['knee' + i] = [thigh * Math.cos(ka), ph + thigh * Math.sin(ka)];
    J['ankle' + i] = [ax - px, ah];
    J['toe' + i] = [ax - px + 0.19 * Math.cos(pitch), ah - 0.040 + 0.19 * Math.sin(pitch)];
    // the arm of the same side swings against its leg; the elbow gives more on the way forward
    const A = -0.50 * Math.cos(2 * Math.PI * f + 0.25), flex = 0.18 + 0.34 * cl(A / 0.50 * 0.5 + 0.5);
    const sh = [lean, ph + 0.515], el = [sh[0] + 0.31 * Math.sin(A), sh[1] - 0.31 * Math.cos(A)];
    J['sh' + i] = sh; J['elbow' + i] = el; J['hand' + i] = [el[0] + 0.30 * Math.sin(A + flex), el[1] - 0.30 * Math.cos(A + flex)];
  }
  J.chest = [0.02 + lean, ph + 0.47]; J.neck = [0.035 + lean, ph + 0.62]; J.head = [0.060 + lean, ph + 0.765];
  return J;
}

// An ember is the stopped picture gone dark and cold: its own darks and lights (the tree, the car and the house are
// still there to be seen), the lightness of a coal, and only as much of its kind's hue as tells the kinds apart.
// Amber is kept a little lighter than orange, so the two differ in value as well as in hue.
const EMBER_L = [0, 0.215, 0.215, 0.250], EMBER_CHROMA = 0.052;
// This dark, the look's toe pulls every hue toward red. These are the degrees each ember is turned the other way
// so that, measured on the finished frame (out/tmp/kerbC/tiles.py), a tile's mean hue is its token's.
const EMBER_TURN = [0, 46, 9, 22];
let home, prog, tiles, emberTint;
export async function init(ctx) {
  home = await createHome(ctx);
  const gl = ctx.gl, data = new Uint8Array(400);
  if (ENDINGS.cols !== 10 || ENDINGS.rows !== 10 || ENDINGS.tiles.filter(t => t.warm).length !== ENDINGS.warm) throw new Error('kC_endings: the hundred tiles are not ten by ten');
  ENDINGS.tiles.forEach((t, i) => { data[i * 4] = t.kind * 60; data[i * 4 + 1] = stopFrame(t); data[i * 4 + 2] = t.hero ? 255 : 0; data[i * 4 + 3] = 255; });
  tiles = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tiles);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 10, 10, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  const tokens = await (await fetch(new URL('../tokens.json', import.meta.url))).json();
  // An ember of a kind: the ember token's lightness, a little chroma, the kind's own hue angle (all in OKLCH, so
  // the hue is the token's and not a mixture's).
  const lin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4), enc = c => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)));
  const hexRgb = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const toLab = ([r, g, b]) => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * q, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * q]; };
  const fromLab = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, q = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * q]; };
  emberTint = HYP.map((h, i) => { const [, a0, b0] = toLab(hexRgb(h.colour)), k = EMBER_CHROMA / Math.hypot(a0, b0), w = EMBER_TURN[i] * Math.PI / 180;
    const a = a0 * Math.cos(w) - b0 * Math.sin(w), b = a0 * Math.sin(w) + b0 * Math.cos(w);
    return ctx.sceneFor('#' + fromLab([EMBER_L[i], a * k, b * k]).map(c => enc(c).toString(16).padStart(2, '0')).join('')); });
  prog = ctx.shader(`${ctx.NOISE}\n${HOME_GLSL}
    uniform sampler2D uTiles;
    uniform float uT, uPhase, uYears, uGut, uStop0, uSettle, uShadow, uDbg, uOnCar;
    uniform vec2 uHero, uWalkAt;
    uniform vec3 uView, uTint1, uTint2, uTint3, uSun;
    const float DEPTH = 2.4;                                     // see SUN, below
    uniform mat4 uJA, uJB;                                       // sixteen joints, (d, h) each, two to a column
    vec2 jt(int k){ vec4 c = k < 8 ? uJA[k / 2] : uJB[(k - 8) / 2]; return mod(float(k), 2.0) < 0.5 ? c.xy : c.zw; }
    vec3 wp(int k, float lat){ vec2 j = jt(k); return vec3(uWalkAt.x - j.x, j.y, uWalkAt.y + lat); }      // walking toward -x
    // how far the ray from g toward the sun passes outside a tapered capsule (a, b); s: how far along the ray
    float cap(vec3 g, vec3 a, vec3 b, float ra, float rb, inout float sNear){
      vec3 r = a - g, e = b - a; float ee = dot(e, e), b1 = dot(e, uSun), c = dot(e, r), f = dot(uSun, r);
      float u = clamp((b1 * f - c) / max(ee - b1 * b1, 1e-6), 0.0, 1.0), s = dot(r + u * e, uSun);
      if (s < 0.0) return 1.0e3;
      float d = length(r + u * e - s * uSun) - mix(ra, rb, u);
      if (d < 0.05) sNear = min(sNear, s);
      return d;
    }
    // the walker, as the ground sees them against the sun: a long coat, a head, two arms that swing, two legs
    float walkerShade(vec3 g, out float sNear){
      sNear = 1.0e3;
      float d = cap(g, wp(1, 0.0) + vec3(0.0, 0.02, 0.0), wp(0, 0.0) + vec3(0.03, -0.16, 0.0), 0.185, 0.215, sNear);    // the coat, to mid thigh
      d = min(d, cap(g, wp(1, -0.205) + vec3(0.0, 0.065, 0.0), wp(1, 0.205) + vec3(0.0, 0.065, 0.0), 0.105, 0.105, sNear));  // the shoulders
      d = min(d, cap(g, wp(0, -0.13) + vec3(0.03, -0.14, 0.0), wp(0, 0.13) + vec3(0.03, -0.14, 0.0), 0.150, 0.150, sNear));    // the hem
      d = min(d, cap(g, wp(1, 0.0) + vec3(0.0, 0.08, 0.0), wp(2, 0.0), 0.100, 0.072, sNear));
      d = min(d, cap(g, wp(3, 0.0), wp(3, 0.0) + vec3(0.0, 0.03, 0.0), 0.138, 0.130, sNear));
      for (int i = 0; i < 2; i++) {
        int kn = i == 0 ? 4 : 7, an = i == 0 ? 5 : 8, to = i == 0 ? 6 : 9, sh = i == 0 ? 10 : 13;
        float lat = i == 0 ? 0.120 : -0.120, al = i == 0 ? 0.315 : -0.315;
        d = min(d, cap(g, wp(0, lat), wp(kn, lat), 0.110, 0.085, sNear));
        d = min(d, cap(g, wp(kn, lat), wp(an, lat), 0.080, 0.058, sNear));
        d = min(d, cap(g, wp(an, lat) + vec3(0.03, -0.03, 0.0), wp(to, lat), 0.056, 0.042, sNear));
        d = min(d, cap(g, wp(sh, al), wp(sh + 1, al), 0.070, 0.060, sNear));
        d = min(d, cap(g, wp(sh + 1, al), wp(sh + 2, al), 0.058, 0.050, sNear));
      }
      return d;
    }
    void main(){
      vec2 q = uView.xy + PX * uView.z, x = q / vec2(1920.0, 804.0);
      vec3 L = vec3(0.0);
      if (x.x >= 0.0 && x.x < 1.0 && x.y >= 0.0 && x.y < 1.0) {
        vec2 uv = fract(x * 10.0); ivec2 cell = ivec2(clamp(floor(x * 10.0), 0.0, 9.0));
        float lod = max(log2(10.0 * uView.z), 0.0);
        // the gaps between tiles
        vec2 e = min(uv, 1.0 - uv) * vec2(192.0, 80.4) / uView.z;
        float gap = uGut > 0.0 ? 1.0 - smoothstep(uGut - 0.6, uGut + 0.6, min(e.x, e.y)) : 0.0;
        if (gap < 1.0) {
          vec4 st = texelFetch(uTiles, cell, 0);
          float kind = floor(st.r * 255.0 / 60.0 + 0.5), tstop = uStop0 + floor(st.g * 255.0 + 0.5) / 24.0;
          if (kind > 0.5 && uT >= tstop) {                       // one of the eighty-nine: stopped where it stood
            vec3 img = homeImage(uv, tstop, 0.0, 0.0, lod);
            float u = clamp((uT - tstop) / uSettle, 0.0, 1.0), s = 1.0 - (1.0 - u) * (1.0 - u) * (1.0 - u);
            vec3 tint = kind < 1.5 ? uTint1 : kind < 2.5 ? uTint2 : uTint3;
            vec3 ember = tint * clamp(pow(hLum(img) / 0.075, 0.5), 0.38, 1.30);    // the picture's own darks and lights, as a coal; the window is no light now
            L = mix(img, ember, s);
          } else {
            L = homeImage(uv, uT, uPhase, uYears, lod);
            // your shadow, on this tile's own road (and, if asked, up the side of the car, taken as the upright plane of its doors)
            float onCar = uOnCar * step(0.5, gHCar);
            if (uShadow > 0.0 && cell.x == int(uHero.x) && cell.y == int(uHero.y) && (gHGround > 0.0 || onCar > 0.0)) {
              if (uDbg > 0.5) L = vec3(0.30);
              vec3 gp = gHPoint;
              if (onCar > 0.0) gp = uHEye + gHRay * ((0.89 - uHEye.z) / gHRay.z);
              gp.z = uWalkAt.y + (gp.z - uWalkAt.y) / DEPTH;
              float sN, d = walkerShade(gp, sN);
              if (d < 0.3) {
                vec4 w = gHSeason; float dkw = clamp(1.0 - w.x - w.y - w.z - w.w, 0.0, 1.0);
                float dens = 0.62 * dkw + 0.82 * w.x + 0.78 * w.y + 0.86 * w.z + 0.95 * w.w;       // soft under the snow sky, hard in the long evening
                float pen = (0.004 + 0.012 * min(sN, 6.0)) * (1.0 + 1.5 * w.y + 1.0 * dkw + 0.4 * w.x);   // and its edge softens with the distance it is thrown
                L *= mix(vec3(1.0), vec3(0.085, 0.095, 0.120), smoothstep(pen, -pen, d) * dens * max(gHGround, 0.8 * onCar) * uShadow);
              }
            }
          }
          L *= 1.0 - gap;
        }
      }
      o = vec4(L, 1.0);
    }`);
}

export function draw(ctx, t, opts) {
  const E = ctx.ease, T = ENDINGS, hero = T.tiles[T.hero];
  // ---- the camera: what part of the ten-by-ten world the frame shows, as [left, top, width] in design pixels
  // Four nested views: the hero tile; it and three neighbours; twenty-five; all hundred.
  const c2 = [hero.col, Math.max(hero.row - 1, 0)], c5 = [Math.min(Math.max(hero.col - 1, 0), 5), Math.min(Math.max(hero.row - 3, 0), 5)];
  const R = [[hero.x, hero.y, T.tileW], [c2[0] * T.tileW, c2[1] * T.tileH, 2 * T.tileW], [c5[0] * T.tileW, c5[1] * T.tileH, 5 * T.tileW], [0, 0, FRAME.W]];
  let view = R[0];
  DIVIDE.forEach((t0, k) => {
    if (t < t0) return;
    const s = E.settle(E.span(t, t0, DIVIDE_DUR)), A = R[k], B = R[k + 1], w = A[2] * Math.pow(B[2] / A[2], s);
    const fix = i => (B[i] * A[2] - A[i] * B[2]) / (A[2] - B[2]);                // the point both views agree on: the step back is about it
    view = [fix(0) + (A[0] - fix(0)) * w / A[2], fix(1) + (A[1] - fix(1)) * w / A[2], w];
  });
  const hc = [hero.x + T.tileW / 2, hero.y + T.tileH / 2], fc = [FRAME.W / 2, FRAME.H / 2];
  const u = E.glide(E.span(t, PUSH0, PUSH1 - PUSH0)), zoom = Math.pow(ZOOM, u);
  if (t >= PUSH0) { const camC = [hc[0] - (hc[0] - fc[0]) * (1 - u) / zoom, hc[1] - (hc[1] - fc[1]) * (1 - u) / zoom]; view = [camC[0] - fc[0] / zoom, camC[1] - fc[1] / zoom, FRAME.W / zoom]; }
  const gut = 2.0 * E.settle(E.span(t, DIVIDE[0], DIVIDE_DUR)) * zoom;           // half the gap between tiles, in pixels on the screen
  // ---- the years
  const years = E.span(t, YEARS0, YEARS_IN), yy = years * years * (3 - 2 * years);
  // ---- the walker: on the near side of the road, crossing the picture from its right edge to its left in
  // twenty-eight steps. The last footfall (leg 0, at WALK1) lands LAST_IN screen pixels inside the left edge.
  const cam = home.cam, half = (cam.eye[2] - WALK_Z) * cam.tan[0], pxm = FRAME.W / (2 * half);     // the picture is this many pixels to a metre there
  const xL = cam.eye[0] - half + LAST_IN / (ZOOM / 10) / pxm, step = (cam.eye[0] + half - xL) / (FOOTFALLS.length - 1), v = step / (GAIT.T / 2);
  const J = walker(t - WALK1, v), j = k => J[k];
  const az = SUN.az * Math.PI / 180, el = SUN.el * Math.PI / 180;
  ctx.pass(prog, { ...home.uniforms(), uTiles: tiles, uT: t, uPhase: yearsAt(t), uYears: yy,
    uView: [view[0], view[1], view[2] / FRAME.W], uGut: gut, uStop0: STOP0, uSettle: SETTLE, uHero: [hero.col, hero.row],
    uTint1: emberTint[1], uTint2: emberTint[2], uTint3: emberTint[3], uDbg: opts.walkDebug ? 1 : 0, uOnCar: opts.shadowOnCar === 0 ? 0 : 1,
    uShadow: t >= WALK0 - 1 ? 1 : 0, uWalkAt: [xL + GAIT.reach - v * (t - WALK1), WALK_Z], uSun: [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)],
    uJA: [...j('pelvis'), ...j('chest'), ...j('neck'), ...j('head'), ...j('knee0'), ...j('ankle0'), ...j('toe0'), ...j('knee1')],
    uJB: [...j('ankle1'), ...j('toe1'), ...j('sh0'), ...j('elbow0'), ...j('hand0'), ...j('sh1'), ...j('elbow1'), ...j('hand1')] });
}
