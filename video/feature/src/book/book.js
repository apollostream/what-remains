// book.js : the picture-book kit (DIRECTOR.md ruling 27; rules in STYLE.md). Drawn scenes for the first telling:
// flat gouache shapes on paper, long cast shadows, a low sun, cut-outs that move with weight, a rostrum camera.
//
//   const B = createBook(ctx)                       in a scene's init
//   B.begin({ cam: { x, y, zoom, rot }, seed })     in draw: clear to paper, set the camera for this frame
//   B.depth(0.4)                                    choose a layer: 0 is the sky (does not move), 1 the hero plane, above 1 the foreground
//   B.fill(points, 'stone')                         a flat shape with a gouache edge; B.shade, B.line, B.cast, B.sun ... below
//   B.end({ drain })                                paper, tooth and fibre, then scene-linear light for the engine's look
//
// Everything is drawn in display colours (palette.js) on one Canvas2D and turned into scene-linear light by
// inverting the look, so a paint lands on its palette value (measured: STYLE.md). Points are design pixels at the
// home camera (x 960, y 402, zoom 1). All of it is a pure function of what the scene passes in.
import { PAL, SHADOW } from './palette.js';
import TOK from '../tokens.json' with { type: 'json' };
// The one exception to the nine paints (ruling 38): the ember of a stopped ending is its possibility's own hue, the
// token value, and nothing else in a drawn frame ever is. Keys are HYP keys (truth/facts.mjs); there is no ember
// for `sound`: a sound car's ending does not stop. LAMP_COLD: Shot K's lantern, the key of the night drain (ruling 37).
export const EMBER = { fault: TOK.hues.fault.value, accident: TOK.hues.accident.value, other: TOK.hues.other.value };
export const LAMP_COLD = TOK.objects.lamp.value;
import { GRADE } from '../engine/look.js';
export { PAL, SHADOW };

const CX = 960, CY = 402, TAU = Math.PI * 2;
const col = c => PAL[c] || c;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// A paint between two paints (u = 0: a, 1: b). Mixed in code values, as wet gouache mixes on the palette.
export const mix = (a, b, u) => { const A = rgb(col(a)), Bc = rgb(col(b)); return '#' + A.map((v, i) => Math.round(v + (Bc[i] - v) * u).toString(16).padStart(2, '0')).join(''); };

// ---------------------------------------------------------------- geometry: every shape is a list of [x, y]
// Corner cutting: a control polygon becomes a smooth curve that touches the middle of every side. Two control
// points close together make a crisp corner; a long side stays a flat edge. The designer's curve.
export function smooth(pts, n = 3, closed = true) {
  for (let k = 0; k < n; k++) {
    const o = [], N = pts.length;
    if (!closed) o.push(pts[0]);
    for (let i = 0; i < (closed ? N : N - 1); i++) {
      const a = pts[i], b = pts[(i + 1) % N];
      o.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    if (!closed) o.push(pts[N - 1]);
    pts = o;
  }
  return pts;
}
export const ellipse = (cx, cy, rx, ry = rx, rot = 0, n = 48, a0 = 0, a1 = TAU) => Array.from({ length: n + (a1 - a0 < TAU - 1e-6 ? 1 : 0) }, (_, i) => {
  const a = a0 + (a1 - a0) * i / n, x = rx * Math.cos(a), y = ry * Math.sin(a), c = Math.cos(rot), s = Math.sin(rot);
  return [cx + x * c - y * s, cy + x * s + y * c];
});
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function rrect(x, y, w, h, r) {                       // rounded rectangle; r may be [tl, tr, br, bl]
  const R = Array.isArray(r) ? r : [r, r, r, r], o = [], q = 6;
  [[x + w - R[1], y + R[1], R[1], -0.25], [x + w - R[2], y + h - R[2], R[2], 0], [x + R[3], y + h - R[3], R[3], 0.25], [x + R[0], y + R[0], R[0], 0.5]]
    .forEach(([cx, cy, rr, a]) => { for (let i = 0; i <= q; i++) { const t = (a + 0.25 * i / q) * TAU; o.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]); } });
  return o;
}
export function limb(x0, y0, x1, y1, r0, r1 = r0, q = 8) {   // a tapered capsule: an arm, a leg, a key's blade
  const a = Math.atan2(y1 - y0, x1 - x0), o = [];
  for (let i = 0; i <= q; i++) { const t = a + Math.PI / 2 + Math.PI * i / q; o.push([x0 + r0 * Math.cos(t), y0 + r0 * Math.sin(t)]); }
  for (let i = 0; i <= q; i++) { const t = a - Math.PI / 2 + Math.PI * i / q; o.push([x1 + r1 * Math.cos(t), y1 + r1 * Math.sin(t)]); }
  return o;
}
const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

// ---------------------------------------------------------------- motion: cut-outs with weight (closed forms of t)
// Easing comes from ctx.ease (settle for arrivals, glide for the camera). These add what paper needs: a fall
// that lands and rocks once, a thing on a string, and overlap (a child repeats its parent's motion a little late).
export const anim = {
  // A cut-out dropped from `h` above its place, arriving at t0 + dur. Returns { y, rot, land }: y offset (negative
  // is up), a rock in radians that dies in a third of a second, land 0..1 for its shadow closing up.
  drop(t, t0, dur, h = 300, rock = 0.035) {
    const u = (t - t0) / dur;
    if (u <= 0) return { y: -h, rot: -rock * 2, land: 0 };
    if (u < 1) return { y: -h * (1 - u * u), rot: -rock * 2 * (1 - u), land: u * u };       // gravity: fastest at contact
    const s = t - t0 - dur, d = Math.exp(-s / 0.11);
    return { y: -h * 0.035 * d * Math.abs(Math.sin(Math.PI * s / 0.19)), rot: rock * d * Math.sin(TAU * s / 0.27), land: 1 };
  },
  // A thing on a string let down and left to swing: the angle in radians. Never quite still (amp * 0.12 remains).
  swing(t, amp = 0.2, period = 1.9, decay = 2.4, phase = 0) {
    return amp * (0.88 * Math.exp(-Math.max(t, 0) / decay) + 0.12) * Math.cos(TAU * t / period + phase);
  },
  // Overlap: the child's time. A tag follows its string by 0.08 s, a page follows its cover by 0.15 s.
  lag: (t, delay) => t - delay,
  // A turn in the breeze for a hanging card: slow, never facing the lens. Returns the width factor (cos of the turn).
  turn: (t, period = 5.3, lo = 0.55, hi = 0.96, phase = 0) => lo + (hi - lo) * (0.5 + 0.5 * Math.sin(TAU * t / period + phase)),
};

// ---------------------------------------------------------------- the paper and the way out to scene-linear light
const PAPER = ctx => `uniform sampler2D uArt, uUnder; uniform float uHand, uStreak, uNight, uStop, uLift; uniform vec4 uLampB; uniform vec3 uColdB, uUmberB; uniform vec3 uLampC; uniform float uDrain, uSeedB, uZoomB, uRotB, uCeilB, uTooth; uniform vec2 uCamB; uniform vec3 uFloorB, uPaperB;
${ctx.NOISE}${ctx.SRGB}${GRADE}
// The inverse of the base look (look.js G1 to G7, exposure 0, sat 1) for colours that do not clip: the scene value
// that lands on a display colour. A shot's own exposure or sat in opts.look then acts on the drawing as on any shot.
vec3 unlook(vec3 D){
  vec3 lab = oklab(D); vec3 d = D; float t = max(dot(D, LUMA), 1e-5);
  for (int i = 0; i < 3; i++) {                                    // the look takes chroma away with brightness: give it back first
    float q = 1.0 - smoothstep(0.36, 0.97, t / uCeilB);
    float k = (0.80 + 0.20 * smoothstep(0.20, 0.45, lab.x) - 0.15 * smoothstep(0.88, 1.00, lab.x));
    d = max(oklabInv(vec3(lab.x, lab.yz / max(q * k, 0.16))), 0.0); t = max(dot(d, LUMA), 1e-5);
  }
  float T = min(t / uCeilB, 0.995), a = 2.51 - 2.43 * T, b = 0.03 - 0.59 * T, c = -0.14 * T;
  float y = (-b + sqrt(b * b - 4.0 * a * c)) / (2.0 * a);            // the tone curve, backwards
  return max(d * (y / t) - uFloorB, 0.0);
}
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
void main(){
  vec2 q = (PX - vec2(960.0, 402.0)) / uZoomB; float cr = cos(-uRotB), sr = sin(-uRotB);
  vec2 w = uCamB + vec2(q.x * cr - q.y * sr, q.x * sr + q.y * cr) + uSeedB * vec2(131.0, 57.0);   // the paper travels with the hero plane
  vec3 D = toLinear(texture(uArt, vUv).rgb);
  float tooth = 0.55 * vnoise(w / 2.3) + 0.45 * vnoise(w / 1.1 + 40.0);       // the paper's tooth, a pixel or two across
  float mott = fbm(w / 190.0 + 9.0);                                           // slow unevenness of the wash
  float fib = 0.0;                                                             // fibres: short hairs, light and dark
  vec2 cell = floor(w / 44.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = cell + vec2(float(i), float(j)); float h = hash21(c + 500.0);
    if (h > 0.45) continue;
    vec2 m = (c + vec2(hash21(c + 17.0), hash21(c + 91.0))) * 44.0; float a = 6.2832 * hash21(c + 233.0), len = 5.0 + 16.0 * hash21(c + 311.0);
    vec2 dir = vec2(cos(a), sin(a)) * len;
    fib += smoothstep(1.1, 0.25, seg(w, m - dir, m + dir)) * (hash21(c + 77.0) < 0.6 ? -1.0 : 0.8);
  }
  float lum = dot(D, LUMA), plum = dot(uPaperB, LUMA);
  float thin = clamp((plum - lum) / plum, 0.0, 1.0);                            // paint over paper: the tooth shows through dark paint
  float tk = mix(0.115, 0.05, thin);                                            // stronger on the lights (it must hold under the film's grain), gentle on the darks
  D *= 1.0 + uTooth * (tk * (tooth - 0.5) - 0.05 * thin * smoothstep(0.70, 0.95, tooth) + 0.06 * (mott - 0.5) + 0.035 * fib * (1.0 - 0.6 * thin));
  vec2 v = (PX - vec2(960.0, 402.0)) / 960.0; D *= 1.0 - 0.035 * dot(v, v);     // the page darkens a little to its edge
  D = mix(D, vec3(dot(D, LUMA)), uDrain);                                       // drain: the same shapes, no colour
  if (uStop > 0.0) {                                                            // stop (ruling 38): every paint goes to deep umber by its own lightness, straight
    vec3 lb = oklab(D); float c = length(lb.yz), keep = max(smoothstep(0.092, 0.118, c), smoothstep(0.02, 0.05, -lb.y));   // there (no grey, no blue on the way); only the ember, the one thing in a drawn
    float l = pow(clamp(dot(D, LUMA) / plum, 0.0, 1.0), 0.85);                  // frame over chroma 0.09, keeps its hue: a light in a dark picture, not a tint over it
    D = mix(D, mix(uUmberB * mix(0.34 + 0.5 * uLift, 2.0 + 3.4 * uLift, l), D, keep), uStop);
  }
  if (uNight > 0.0) {                                                           // night (ruling 37): the page under Shot K's street lamp. One cold key from above:
    vec2 dl = (PX - uLampB.xy) / (uLampB.z * vec2(1.0, uLampC.x));              // a lantern a height uLampB.z over the page lights it as 1 / (1 + (d/h)^2)^fall; the
    float I = uLampC.y + uLampB.w / pow(1.0 + dot(dl, dl), uLampC.z);                // rest is the little the night gives back. The paper keeps its tooth and its values
    D = mix(D, uColdB * dot(D, LUMA) * I, uNight);                              // keep their order (paper is still the lightest thing); the colour is the lamp's.
  }
  vec3 art = unlook(D);
  if (uHand > 0.0) {                                                            // the hand-over from a photographed frame (STYLE.md)
    vec3 k = texture(uUnder, vUv).rgb; vec2 px = 1.0 / uRes; float lg = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) lg += log2(max(dot(texture(uUnder, vUv + 7.0 * px * vec2(float(i), float(j))).rgb, LUMA), 2e-4)) / 9.0;
    float flat_ = clamp((1.0 - uHand) * 2.4, 0.0, 1.0), own = log2(max(dot(k, LUMA), 2e-4));
    float band = floor(lg / 1.3 + 0.5) * 1.3;                                   // 1. its tones gather into flat bands, as cut paper
    k *= exp2((band - own) * flat_ * 0.6);
    vec3 warm = uPaperB * vec3(1.0, 0.86, 0.80);                                // 2. the warmth comes into its lights first
    k = mix(k, dot(k, LUMA) * warm / dot(warm, LUMA), flat_ * 0.5 * smoothstep(-5.0, -1.0, band));
    vec2 wd = w - uSeedB * vec2(131.0, 57.0);                                    // design pixels of the drawing under this pixel
    float road = smoothstep(0.0, 6.0, wd.y - (551.0 + 0.036 * wd.x)) * uStreak;   // 3. the lamp's streak in the wet road goes out by hand 0.5:
    float thr = mix(-7.0, 5.0, clamp((1.0 - uHand) / 0.5, 0.0, 1.0));              //    a flat shape that shrinks to its core, never a gloss on a drawn road
    k *= mix(1.0, min(1.0, exp2(-5.6) / max(dot(k, LUMA), 1e-5)), road * (1.0 - smoothstep(thr - 0.12, thr + 0.12, lg)));
    // 4. the day arrives as cut paper, lightest paint first: each flat paint comes in whole, wiped from the lamp's
    // side along a slanting dry edge (the brush streaks in the paint lead and trail it). No cross-fade, no mottle.
    float f = 0.90 * pow(dot(toLinear(texture(uArt, vUv).rgb), LUMA), 0.6) + 0.10 * (1.0 - clamp((PX.x + 0.45 * PX.y) / 2282.0, 0.0, 1.0)) + 0.012 * (vnoise(w / 70.0) - 0.5);
    float a = mix(-0.03, 1.03, uHand);
    art = mix(k, art, smoothstep(a - 0.012, a + 0.012, f));
  }
  o = vec4(art, 1.0);
}`;

export const NIGHT_LAMP = { x: 960, y: 340, h: 300, squash: 0.7, level: 0.9, amb: 0.012, fall: 2 };
export function createBook(ctx) {
  const L = ctx.layer(), L2 = ctx.layer(), prog = ctx.shader(PAPER(ctx)), { noise2, hash1 } = ctx.math;
  let g = L.g, cam, seed, m, stack, zoomD, shadow, haze, reg, clipped = 0;
  const B = { PAL, ctx, ease: ctx.ease };
  const tp = p => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
  const paint = c => haze ? mix(c, haze.c, haze.u) : col(c);

  // The gouache edge: the outline is resampled every few pixels and pushed along its normal by a slow wobble and
  // a fine tremor. It is worked out in the shape's own coordinates (k: design pixels per local unit), so it is
  // fixed to the shape: it travels with a moving cut-out, grows with a push as artwork does, and never boils.
  const scaleOf = () => Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) || 1;
  function rough(P, { seed: s = 0, edge = 1, closed = true } = {}, k = 1) {
    if (!edge) return P;
    const o = [], N = P.length, step = 6 / k, sd = (s * 7919 + seed * 131 + N) | 0;
    let per = 0; const lens = [];
    for (let i = 0; i < (closed ? N : N - 1); i++) { const a = P[i], b = P[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); lens.push(l); per += l; }
    const amp = edge * Math.min(1, per * k / 90) / k;                           // small shapes keep their drawing
    let at = 0;
    for (let i = 0; i < lens.length; i++) {
      const a = P[i], b = P[(i + 1) % N], l = lens[i]; if (l < 1e-9) continue;
      const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, n = Math.max(1, Math.ceil(l / step));
      for (let j = 0; j < (closed ? n : n + (i === lens.length - 1 ? 1 : 0)); j++) {
        const u = j / n, sPx = (at + u * l) * k, seam = closed ? Math.min(1, sPx / 24, (per * k - sPx) / 24) : 1;
        const dsp = amp * seam * (0.75 * (noise2(sPx / 9, 0.5, sd) - 0.5) + 2.3 * (noise2(sPx / 85, 7.5, sd + 1) - 0.5));
        o.push([a[0] + (b[0] - a[0]) * u + nx * dsp, a[1] + (b[1] - a[1]) * u + ny * dsp]);
      }
      at += l;
    }
    return o;
  }
  const edged = (pts, o) => rough(pts, o, scaleOf()).map(tp);                  // local points in, design points out
  const lumOf = hex => { const c = rgb(hex); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
  // The brush: what makes a flat fill gouache and not vector. Three things, all fixed to the shape (worked out in
  // its own coordinates from its own seed): dry-brush streaks along its long axis, a rim where the paint pooled,
  // and (in fill) slivers of bare paper where two shapes do not quite meet. R: the shape's edged local outline.
  function brush(R, hex, o) {
    const k = scaleOf(), n = R.length; let mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0;
    for (const p of R) { mx += p[0] / n; my += p[1] / n; }
    for (const p of R) { const x = p[0] - mx, y = p[1] - my; sxx += x * x; syy += y * y; sxy += x * y; }
    const ang = o.grain ?? 0.5 * Math.atan2(2 * sxy, sxx - syy), ca = Math.cos(ang), sa = Math.sin(ang);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const p of R) { const x = p[0] - mx, y = p[1] - my, u = x * ca + y * sa, v = -x * sa + y * ca; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const W = (u1 - u0) * k, H = (v1 - v0) * k; if (H < 9) return;
    const rnd = ctx.math.mulberry32(((o.seed || 0) * 977 + seed * 131 + n) | 0), lum = lumOf(hex), amt = o.brush ?? 1;
    const back = (u, v) => tp([mx + u * ca - v * sa, my + u * sa + v * ca]);
    g.save(); trace(R.map(tp)); g.clip();
    if (H >= 16 && W * H >= 2600) {
      const paths = [[], []];                                                  // dark streaks, light streaks
      for (let v = v0 * k - 4 * rnd(); v < v1 * k;) {
        const h = 4 + 10 * rnd() * rnd() + 3 * rnd();
        for (let u = u0 * k - 260 * rnd(); u < u1 * k;) {
          const L = 70 + 420 * rnd(), q = rnd(), t = 5 + 14 * rnd(), dv = 3 * (rnd() - 0.5);
          if (q < 0.66) paths[q < 0.36 ? 0 : 1].push([[u, v + h / 2], [u + t, v], [u + L - t, v + dv], [u + L, v + h / 2 + dv], [u + L - t, v + h + dv], [u + t, v + h]].map(([a, b]) => back(a / k, b / k)));
          u += L * (0.9 + 0.5 * rnd());
        }
        v += h;
      }
      [[paint('umber'), 0.05 * amt * (0.4 + 0.9 * lum * (1 - lum)) * (lum > 0.8 ? 0.55 : 1)], [paint('paper'), (0.025 + 0.11 * lum * (1 - lum)) * amt]].forEach(([c, a], i) => {
        g.beginPath(); paths[i].forEach(Q => { Q.forEach((p, j) => j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); });
        g.globalAlpha = a; g.fillStyle = c; g.fill();
      });
    }
    // the rim: a darker edge two or three pixels wide where the wet paint stopped, broken along a quarter of its length
    trace(R.map(tp)); const lw = Math.min(5.5, H / 3);
    g.lineCap = 'round'; g.strokeStyle = paint('umber'); g.globalAlpha = 0.05 * amt * (0.4 + 0.6 * lum) * (lum > 0.8 ? 0.6 : 1);
    for (let i = 0; i < 2; i++) {                                              // twice, out of step, so that it thins and thickens and no dash ends hard
      g.setLineDash([60 + 150 * rnd(), 14 + 30 * rnd(), 26 + 90 * rnd(), 10 + 26 * rnd(), 90 + 200 * rnd(), 22 + 40 * rnd()]); g.lineDashOffset = 300 * rnd();
      g.lineWidth = lw * (i ? 0.55 : 1); g.stroke();
    }
    g.lineCap = 'butt';
    g.restore(); g.setLineDash([]);
    if (!clipped && H >= 24 && o.gap !== false) {                              // bare paper where this shape does not quite meet its neighbour
      trace(R.map(tp));
      g.setLineDash([14 + 44 * rnd(), 130 + 260 * rnd(), 8 + 30 * rnd(), 200 + 420 * rnd()]); g.lineDashOffset = 500 * rnd();
      g.lineWidth = 1.2 + 0.6 * rnd(); g.lineCap = 'round'; g.globalAlpha = 0.6 * amt * (lum > 0.86 ? 0 : 1); g.strokeStyle = paint('paper'); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
    }
    done();
  }
  const trace = (P, closed = true) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (closed) g.closePath(); };
  const done = () => { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };

  // begin: clear to the ground paint and set the camera. cam: where the centre of frame looks (design pixels at
  // home), zoom, rot (radians; a few degrees at most). seed: the shot's seed; it fixes the registration wobble
  // (the whole drawing sits up to 1.5 px and 0.06 degrees off true, held still for the shot) and every edge.
  B.begin = ({ cam: c = {}, seed: s = 1, ground = 'paper' } = {}) => {
    cam = { x: CX, y: CY, zoom: 1, rot: 0, ...c }; seed = s; m = [1, 0, 0, 1, 0, 0]; stack = []; shadow = null; haze = null; clipped = 0;
    reg = { x: 3 * (hash1(s * 3 + 1) - 0.5), y: 3 * (hash1(s * 3 + 2) - 0.5), r: 0.002 * (hash1(s * 3 + 3) - 0.5),
      px: 1.6 * (hash1(s * 3 + 4) - 0.5), py: 1.6 * (hash1(s * 3 + 5) - 0.5) };
    g = L.g; L.clear(); g.filter = 'none'; done(); g.fillStyle = col(ground); g.fillRect(0, 0, 1920, 804);
    return B.depth(1);
  };
  // depth: 0 does not move with the camera (sky, sun); 1 is the hero plane; between, the distance; above 1, the
  // foreground. A push (zoom) grows each layer by its depth, so a push has parallax as a pan does.
  B.depth = d => {
    const z = 1 + (cam.zoom - 1) * d, r = cam.rot + reg.r, a = z * Math.cos(r), b = z * Math.sin(r), s = ctx.scale;
    const ox = CX + (cam.x - CX) * d, oy = CY + (cam.y - CY) * d;
    g.setTransform(s * a, s * b, -s * b, s * a, s * (CX + reg.x - (a * ox - b * oy)), s * (CY + reg.y - (b * ox + a * oy)));
    zoomD = z; return B;
  };
  // place: draw fn moved to (x, y), turned by rot, scaled by sx, sy (a negative sx mirrors). Nest freely.
  B.place = (x, y, { rot = 0, sx = 1, sy = sx } = {}, fn) => {
    stack.push(m); const c = Math.cos(rot), s = Math.sin(rot), n = [c * sx, s * sx, -s * sy, c * sy, x, y];
    m = [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
    try { fn(); } finally { m = stack.pop(); }
    return B;
  };
  B.at = p => tp(p);                                             // a local point in design pixels (for placing a sun on a bonnet edge)

  // fill: one flat shape of paint. colour: a palette name or a mix(). o.edge: gouache edge in pixels (default 1;
  // 0 for a ruled edge, which also takes no brush); o.seed: so two like shapes differ; o.alpha; o.op ('multiply',
  // 'screen'); o.cast false: throws no shadow. Opaque shapes are brushed (streaks, pooled rim, paper slivers):
  // o.brush scales it (0 none), o.grain sets the stroke direction (radians, in the shape's coordinates; default
  // its long axis), o.gap false keeps the paper slivers off.
  B.fill = (pts, colour, o = {}) => {
    if (shadow) { if (o.cast !== false && !o.op && (o.alpha ?? 1) > 0.5) shadow.polys.push(pts.map(tp).map(shadow.map)); return B; }
    const R = rough(pts, o, scaleOf()), c = paint(colour), a = o.alpha ?? 1;
    trace(R.map(tp)); g.globalAlpha = a; g.globalCompositeOperation = o.op || 'source-over'; g.fillStyle = c; g.fill(); done();
    if (!o.op && a > 0.5 && (o.edge ?? 1) > 0 && o.brush !== 0) brush(R, c, o);
    return B;
  };
  // inside: whatever fn paints stays inside this shape (a frisket). Give the seed the shape was filled with.
  B.inside = (pts, o, fn) => {
    if (shadow) { fn(); return B; }
    g.save(); trace(edged(pts, o || {})); g.clip(); clipped++; try { fn(); } finally { clipped--; g.restore(); done(); }
    return B;
  };
  // shade: the one soft layer a shape may carry, painted as gouache is: not a ramp but `steps` flat tones (2 by
  // default) with cut edges and a dry-brushed fringe. One paint, clipped to the shape, from alpha a0 at (x0, y0) to
  // a1 at (x1, y1) in the shape's own coordinates (or radial: [x, y, r0, r1]). Multiply by default.
  B.shade = (pts, colour, [x0, y0, x1, y1], { a0 = 0, a1 = 0.5, op = 'multiply', radial = false, seed: s = 0, edge, steps = 2, fringe = 1 } = {}) => {
    if (shadow) return B;
    const c = paint(colour), k = scaleOf(), up = a1 >= a0, A = j => a0 + (a1 - a0) * j / steps, rnd = ctx.math.mulberry32((s * 613 + seed * 29 + 7) | 0);
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; for (const p of pts) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
    const R = Math.hypot(bx1 - bx0, by1 - by0) + 10 / k;
    g.save(); trace(edged(pts, { seed: s, edge })); g.clip(); clipped++; g.globalCompositeOperation = op; g.fillStyle = c;
    let prev = up ? a0 : a1;
    if (prev > 0) { g.globalAlpha = prev; g.fillRect(-1e5, -1e5, 2e5, 2e5); }
    for (let i = 1; i <= steps; i++) {
      const j = up ? i : steps + 1 - i, u = j / (steps + 1), next = A(up ? j : j - 1), b = Math.min(1, Math.max(0, (next - prev) / (1 - prev))); prev = next;
      g.globalAlpha = b;
      if (radial) {
        const r = x1 + (y1 - x1) * u, E = edged(ellipse(x0, y0, Math.max(r, 1e-6), Math.max(r, 1e-6), 0, 64), { seed: s + 31 * j, edge: 2.2 });
        g.beginPath(); if (up) g.rect(-1e5, -1e5, 2e5, 2e5); E.forEach((p, n) => n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill('evenodd');
        continue;
      }
      const l = Math.hypot(x1 - x0, y1 - y0) || 1, ax = (x1 - x0) / l, ay = (y1 - y0) / l, sg = up ? 1 : -1, qx = x0 + (x1 - x0) * u, qy = y0 + (y1 - y0) * u;
      const cut = rough([[qx + ay * R, qy - ax * R], [qx - ay * R, qy + ax * R]], { seed: s + 31 * j, edge: 2.4, closed: false }, k);
      trace([...cut, [qx - ay * R + sg * ax * 2 * R, qy + ax * R + sg * ay * 2 * R], [qx + ay * R + sg * ax * 2 * R, qy - ax * R + sg * ay * 2 * R]].map(tp)); g.fill();
      if (fringe) {                                                           // the dry brush dragged along the cut: broken strokes on the lighter side
        g.beginPath();
        for (let row = 1; row <= 2; row++) {
          const off = ((row - 1) * 3.6 + 1.0 + 1.0 * rnd()) * fringe / k;
          for (let t = -R - 200 * rnd() / k; t < R;) {
            const Ln = (row === 1 ? 70 + 300 * rnd() : 30 + 110 * rnd()) / k, th = (1.1 + 1.0 * rnd()) / row / k, on = rnd() < (row === 1 ? 0.8 : 0.3), e0 = 8 / k;
            if (on) [[t, 0], [t + e0, -th], [t + Ln - e0, -th], [t + Ln, 0], [t + Ln - e0, th], [t + e0, th]].forEach(([e, f], n) => {
              const w = off + f, P = tp([qx - ay * e - sg * ax * w, qy + ax * e - sg * ay * w]); n ? g.lineTo(P[0], P[1]) : g.moveTo(P[0], P[1]); });
            if (on) g.closePath();
            t += Ln * (1.05 + 0.5 * rnd());
          }
        }
        g.fill();
      }
    }
    clipped--; g.restore(); done();
    return B;
  };
  // line: the Xerox line. A thin dry stroke of umber, w pixels at the home camera, printed a touch off the paint.
  B.line = (pts, colour = 'umber', w = 1.5, o = {}) => {
    if (shadow) return B;
    const P = edged(pts, { edge: 0.6, ...o, closed: !!o.closed });
    g.save(); g.translate(reg.px, reg.py); trace(P, !!o.closed);
    g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.globalAlpha = o.alpha ?? 0.85; g.strokeStyle = paint(colour); g.stroke(); g.restore(); done();
    return B;
  };
  // text: type printed on a drawn object (the card). Local coordinates; it turns and moves with the object.
  B.text = (str, x, y, { size = 20, font = '"Spline Sans Mono"', weight = 500, colour = 'umber', align = 'center', alpha = 0.9, tracking = 0 } = {}) => {
    if (shadow) return B;
    g.save(); g.transform(...m); g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle';
    g.letterSpacing = `${tracking * size}px`; g.globalAlpha = alpha; g.fillStyle = paint(colour); g.fillText(str, x, y); g.restore(); done();
    return B;
  };
  // cast: the long shadow of whatever fn draws, as one flat piece on the shadow plate (multiplied, so it takes the
  // colour of what it falls on). The thing stands on the line y = y0 (design pixels, after place); a point h
  // above the line lands at (x + kx * h, y0 + ky * h): kx is the shadow's run to the right per unit of height, ky
  // its run down the page (negative: away from us, up the page). taper narrows it with distance about x = ax;
  // cross is where one pixel of the thing's width goes: [1, 0] for a short shadow, [0.3, 0.5] by default for a long
  // one lying along the page (its width is then depth, seen foreshortened). Give ax, the thing's foot, with it.
  // fade: alpha falls to this share at the shadow's far end (length `far` pixels of height).
  B.cast = ({ y0, kx = 2, ky = 0.2, ax = null, taper = 0, cross = null, alpha = SHADOW.alpha, colour = SHADOW.colour, fade = 1, far = 300, edge = 1.2, seed: s = 5 }, fn) => {
    if (!cross) cross = Math.abs(kx) > 1.5 ? [0.3, 0.5] : [1, 0];
    const A = ax ?? 0, map = p => { const h = y0 - p[1], w = (p[0] - A) / (1 + taper * Math.max(h, 0)); return [A + w * cross[0] + kx * h, y0 + w * cross[1] + ky * h]; };
    const keep = shadow; shadow = { map, polys: [] };
    try { fn(); } finally { var polys = shadow.polys; shadow = keep; }
    if (shadow) { shadow.polys.push(...polys.map(P => P.map(shadow.map))); return B; }
    g.save(); g.translate(reg.px, reg.py); g.beginPath();
    polys.forEach((P, i) => { if (area(P) < 0) P = P.slice().reverse(); rough(P, { seed: s + i, edge }).forEach((p, j) => j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); });
    const c = rgb(col(colour));
    if (fade < 1) { const a = map([ax ?? 0, y0]), b = map([ax ?? 0, y0 - far]), gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
      gr.addColorStop(0, `rgba(${c},${alpha})`); gr.addColorStop(1, `rgba(${c},${alpha * fade})`); g.fillStyle = gr; }
    else g.fillStyle = `rgba(${c},${alpha})`;
    g.globalCompositeOperation = 'multiply'; g.fill('nonzero'); g.restore(); done();
    return B;
  };
  // shadow: a shadow drawn by hand, on the same plate (a contact shadow, a flat thing's shadow beside it).
  B.shadow = (pts, { alpha = SHADOW.alpha, colour = SHADOW.colour, seed: s = 6, edge = 1.2 } = {}) => {
    if (shadow) return B;
    g.save(); g.translate(reg.px, reg.py); trace(edged(pts, { seed: s, edge })); g.globalAlpha = alpha; g.globalCompositeOperation = 'multiply'; g.fillStyle = col(colour); g.fill(); g.restore(); done();
    return B;
  };
  // glint: the sun caught on an edge, drawn: a four-pointed star of cream and a small disc. r: the long points.
  B.glint = (x, y, r = 60, { colour = 'cream', alpha = 0.95, rot = 0 } = {}) => {
    if (shadow) return B;
    const star = (R, w, a) => [0, 1, 2, 3].flatMap(k => { const t = a + k * Math.PI / 2; return [[x + R * Math.cos(t), y + R * Math.sin(t)], [x + w * Math.cos(t + Math.PI / 4), y + w * Math.sin(t + Math.PI / 4)]]; });
    B.fill(ellipse(x, y, r * 0.5), colour, { alpha: 0.22, op: 'screen', cast: false, edge: 0.8, seed: 70 });
    B.fill(star(r, r * 0.07, rot), colour, { alpha, cast: false, edge: 0.4, seed: 71 });
    B.fill(star(r * 0.45, r * 0.06, rot + Math.PI / 4), colour, { alpha: alpha * 0.8, cast: false, edge: 0.3, seed: 72 });
    return B.fill(ellipse(x, y, r * 0.13, r * 0.13, 0, 16), colour, { cast: false, edge: 0.3 });
  };
  // soft: a soft layer in place of depth of field. Whatever fn draws is blurred by px pixels. For the nearest
  // and the farthest layers only, and gently (2 to 7): this is paper under glass, not a lens.
  B.soft = (px, fn) => {
    if (shadow || g !== L.g) { fn(); return B; }                              // (not nested)
    const tr = g.getTransform(); L2.clear(); L2.g.setTransform(tr); g = L2.g;  // the layer is painted on its own sheet, then laid down once, softened
    try { fn(); } finally { g = L.g; }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = `blur(${px * ctx.scale * zoomD}px)`; g.drawImage(L2.canvas, 0, 0); g.restore(); g.filter = 'none';
    return B;
  };
  // haze: everything fn draws is mixed toward one paint by u: distance by value, not by blur.
  B.haze = (u, colour, fn) => { const k = haze; haze = { u, c: col(colour) }; try { fn(); } finally { haze = k; } return B; };

  // sun: a drawn sun: one disc of cream and one pale halo, both flat with a painted edge. r: the disc; halo: the
  // halo's radius in disc radii; strength: the halo's opacity. The warmth round it is the sky's own bands
  // (B.shade), not a glow. Draw it at depth 0.
  B.sun = (x, y, r = 46, { halo = 2.1, strength = 0.5, disc = 'cream', warm = 'cream' } = {}) => {
    if (shadow) return B;
    B.fill(ellipse(x, y, r * halo, r * halo, 0, 64), warm, { alpha: Math.min(strength, 0.5), seed: 41, edge: 2.2, cast: false });
    return B.fill(ellipse(x, y, r), disc, { seed: 40, edge: 1, cast: false, gap: false });
  };
  // flare: restrained. Three flat discs of light on the line from the sun through the centre of frame, the
  // largest a tenth of the frame high, none over 14% strong. For shots against the sun only.
  B.flare = (x, y, { strength = 1, to = [CX, CY] } = {}) => {
    if (shadow) return B;
    [[0.55, 20, 0.12, 'cream'], [1.25, 44, 0.07, 'peach'], [1.62, 13, 0.14, 'cream']].forEach(([u, r, a, c], i) =>
      B.fill(ellipse(x + (to[0] - x) * u, y + (to[1] - y) * u, r), c, { alpha: a * strength, op: 'screen', seed: 60 + i, edge: 0.6, cast: false }));
    return B;
  };

  // end: lay the drawing on the paper and hand scene-linear light to the engine. drain 0..1 takes every paint to
  // the grey of its own lightness without moving a shape ("regraded neutral": the rewind).
  // night 0..1 (ruling 37): the drained page under Shot K's street lamp, for the book's objects in the counted
  // telling (S05, S07, S08, S10): one cold key from above, the mean near Shot K's, paper still paper. lamp: { x, y:
  // the point of the frame under the lamp (design pixels; it is fixed to the frame, not to the page), h: its height
  // over the page in pixels (the pool's size), squash: the pool's height over its width, level: the light at its
  // centre (1: paper lands near code 185), amb: what the night gives everywhere else }. Defaults: NIGHT_LAMP.
  // stop 0..1 (ruling 38): a stopped ending. Every paint goes to deep umber by its own lightness and the ember
  // (things.js ember: the one colour over chroma 0.09) is left as it is. lift 0..1 opens a stopped picture (the
  // one tile that shows what was spared): the same umber, its lights raised so that the drawing can be read.
  // tooth: strength of the paper (1; 0 for a flat proof). under, hand: the hand-over. under is a scene-linear
  // picture of the same framing (a target from ctx.renderScene); hand 1 shows it untouched, hand 0 the drawing;
  // between, the photograph flattens and warms and the drawing arrives through it as cut paper, lightest paint
  // first. streak 1: the photograph is Shot K, whose lamp streak below the kerb line is taken out by hand 0.5.
  B.end = ({ drain = 0, tooth = 1, under = null, hand = 0, streak = 1, night = 0, lamp = {}, stop = 0, lift = 0 } = {}) => {
    L.upload(); const lk = ctx.look, e = ctx.colour.eotf, lp = { ...NIGHT_LAMP, ...lamp }, cold = ctx.colour.hexLin(LAMP_COLD), cl = 0.2126 * cold[0] + 0.7152 * cold[1] + 0.0722 * cold[2];
    ctx.pass(prog, { uNight: +night, uStop: stop, uLift: lift, uLampB: [lp.x, lp.y, lp.h, lp.level], uLampC: [lp.squash, lp.amb, lp.fall], uColdB: cold.map(v => v / cl), uUmberB: ctx.colour.hexLin(PAL.umber), uArt: L.tex, uUnder: under || L.tex, uHand: under ? hand : 0, uStreak: streak, uDrain: drain, uTooth: tooth, uSeedB: seed % 64, uZoomB: cam.zoom, uRotB: cam.rot + reg.r, uCamB: [cam.x - reg.x, cam.y - reg.y],
      uCeilB: e(lk.ceilingCode / 255), uFloorB: lk.floor, uPaperB: ctx.colour.hexLin(PAL.paper) });
  };
  return B;
}
