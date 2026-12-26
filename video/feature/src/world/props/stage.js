// stage.js : the macro stage of kerb team B. A small raymarcher for the close-ups of S02 that are not on the bonnet
// (the door panel, the instrument cluster, the price tag): one object a hand's width across, the kit's lenses, a
// real lens disc (every pass draws the frame through another point of the lens, as the kerb world does), and the
// light of the kerb world's rigs (rigs.js, read-only): the same sun colour, the same dome.
//   const stage = await createStage(ctx, { glsl, uniforms });       // in init
//   stage.draw(ctx, { cam, light, t, samples, seed, u: {...} });    // in draw: scene-linear light, added
//   stage.camera({ eye, target, focal, fstop, focusAt })            // a kit lens, as world.camera
//   stage.light('warm' | 'neutral', sunDir)                         // the first telling's light, or the same drained
// The shot supplies GLSL (metres):
//   vec2 map(vec3 p)                        distance and a material number
//   void material(vec3 p, vec3 n, float id, inout Mat m)
//   vec3 backdrop(vec3 rdPin, vec3 rd)      what a ray that hits nothing sees. rdPin is the ray through the middle of
//                                           the lens: draw far things already blurred with it (a far highlight sampled
//                                           through 24 lens points is noise; drawn as a disc it is a photograph)
//   vec3 backdropR(vec3 r)                  what a mirror (a coat) sees beyond the set
// Mat: alb, rough, F0, thin (sun through from behind), coat (a lacquer or glass skin: a traced mirror at F0 0.04),
//      metal (the base lobe takes the albedo's colour), emit, fuzz (a soft rim for cloth and string), cF0 (the skin's reflectance),
//      flake (car paint: a broad metallic lobe of this weight in place of the base's own Fresnel sheen).
import { makeRigs, dirFrom } from '../rigs.js';

export const KIT = [18, 25, 35, 50, 85, 100, 135];

// The far side of the road as a mirror sees it (sky with thin cloud, the warm band of the low sun, a soft skyline of
// gardens and roofs, the road), and the car's paint: steel-grey flake under a clear coat. For the shot's GLSL.
export const STREET = `
// The far side of the road as a mirror sees it. From the top: a cool pale sky with thin cloud, paler and warmer
// toward the low sun; the trees and gardens across the road, a soft uneven dark line 17 to 28 degrees up (the kerb
// world's own skyline), with the sun in their upper leaves; a garden wall; the road, lit, with long shadows.
vec3 street(vec3 r){
  float hl = max(length(r.xz), 1e-4), e = r.y / hl, az = atan(r.z, r.x);
  float toSun = max(dot(vec3(r.x, 0.0, r.z) / hl, uGlowDir), 0.0);
  vec3 c = mix(uSkyHor * 1.55, uSkyZen * 1.15, pow(clamp(e * 0.9, 0.0, 1.0), 0.6));
  c += uSkyGlow * (0.14 + 1.5 * pow(toSun, 4.0)) * exp(-max(e, 0.0) * 2.0);
  c *= 0.90 + 0.20 * fbm(vec2(az * 3.0, e * 5.0) + 2.0);
  float top = 0.31 + 0.20 * vnoise(vec2(az * 2.6, 1.0)) + 0.08 * vnoise(vec2(az * 9.0, 4.0)) + 0.03 * vnoise(vec2(az * 31.0, 7.0));
  float sil = smoothstep(top + 0.022, top - 0.022, e);
  float gaps = smoothstep(0.60, 0.80, vnoise(vec2(az * 38.0, e * 34.0))) * smoothstep(top - 0.16, top, e);          // sky through the upper leaves
  vec3 leaf = uSkyZen * (0.10 + 0.13 * vnoise(vec2(az * 14.0, e * 9.0))) + uSunCol * (0.004 + 0.05 * pow(toSun, 3.0) * smoothstep(top - 0.22, top, e));
  c = mix(c, leaf, sil * (1.0 - 0.55 * gaps));
  c = mix(c, uSkyZen * 0.34 + uSunCol * 0.010, smoothstep(0.078, 0.066, e));                                      // the garden wall
  float g = smoothstep(0.004, -0.012, e);
  float lane = 0.5 + 0.5 * sin(az * 23.0 + 2.0 * vnoise(vec2(az * 6.0, 2.0)));                                    // the trees' shadows lie long across it
  vec3 road = uSkyZen * 0.42 + uSunCol * (0.016 + 0.050 * smoothstep(0.3, 0.7, lane) + 0.10 * pow(toSun, 8.0)) * exp(e * 3.0);
  return mix(c, road, g);
}
// The car's paint: the kerb world's own (glsl.js shadeCar): steel grey that scatters every way, flake under the
// lacquer as a broad lobe (its alphaB 0.26 is this stage's rough 0.51), and the clear coat as a mirror at F0 0.05.
void lacquer(vec2 uv, inout Mat m){
  float fl = hash21(floor(uv * 7000.0));
  m.alb = vec3(0.095, 0.096, 0.099) * (0.94 + 0.12 * fl); m.metal = 0.0; m.rough = 0.47 + 0.08 * fl; m.F0 = 0.04; m.flake = 0.10; m.coat = 1.0; m.cF0 = 0.05;
}`;

const GLSL = (NOISE, shot, steps, extra, gate) => `
#define PI 3.14159265
uniform vec3 uEye, uRight, uUp, uFwd; uniform vec2 uTan; uniform float uFocus, uAperture, uT, uSeed, uInvSamples, uHit, uFar;
uniform int uSample, uSamples;
uniform vec3 uSunDir, uSunCol, uSkyZen, uSkyHor, uSkyGlow, uGlowDir, uGround; uniform float uSunSize, uWarm, uThick, uPix, uReach, uShadowFar, uDisc;      // uReach: how far a mirror looks for the set before it takes the street; uShadowFar: how far away a thing can shade
${NOISE}
struct Mat { vec3 alb; float rough; float F0; float thin; float coat; float metal; vec3 emit; float fuzz; float cF0; float flake; };   // cF0: the skin's own reflectance (0.04 lacquer and glass; 0.6 polished metal, which also takes the albedo's colour)
uint gS; vec3 gThin;                                        // gThin: the colour a sheet gives the light that comes through it (material may set it)
float rnd(){ gS = hashu(gS + 0x9e3779b9U); return float(gS >> 8) / 16777216.0; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdBox2(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float sdTorus(vec3 p, float R, float r){ return length(vec2(length(p.xz) - R, p.y)) - r; }       // axis y
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
// the dome: grey that leans cool overhead, pale at the horizon, the sun's warmth round the sun. blur: 0 sharp .. 1 smooth
vec3 sky(vec3 rd, float blur){
  float e = rd.y;
  vec3 c = mix(uSkyHor, uSkyZen, pow(clamp(e, 0.0, 1.0), 0.45));
  float g = max(dot(normalize(vec3(rd.x, 0.0, rd.z) + 1e-5), uGlowDir), 0.0);
  c += uSkyGlow * pow(g, 6.0) * exp(-max(e, 0.0) * 5.0);
  float below = smoothstep(0.02 + 0.2 * blur, -0.02 - 0.2 * blur, e);
  return mix(c, uGround * (0.6 + 0.4 * g), below);
}
vec3 sunDisc(vec3 rd){                                                    // the sun itself, held under a ceiling: the look's bloom does the rest
  float d = dot(rd, uSunDir);
  float k = 0.012 / uDisc;                                               // uDisc: its radius in a mirror (0.012). A shot whose lacquer is far out of focus may draw it larger and as much dimmer: the same light, less noise
  return uSunCol * (14.0 * k * k * smoothstep(cos(uDisc), cos(uDisc * 0.67), d) + 0.9 * pow(max(d, 0.0), 900.0) + 0.05 * pow(max(d, 0.0), 90.0));
}
${shot}
vec3 calcN(vec3 p){
  vec2 e = vec2(1.0, -1.0) * uHit * 2.0;
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float march(vec3 ro, vec3 rd, float tmax, int n, out float id){
  float t = 0.0; id = -1.0;
  for (int i = 0; i < n; i++) {
    vec2 d = map(ro + rd * t);
    if (d.x < uHit + uPix * t) { id = d.y; return t; }
    t += d.x * 0.9;
    if (t > tmax) break;
  }
  return tmax;
}
${extra ? 'float shadowOnly(vec3 p);' : ''}
${gate ? 'float sunGate(vec3 p);' : ''}
float shadow(vec3 ro, vec3 rd){                                           // the sun is a disc: each pass looks at one point of it
  float a = rnd() * 2.0 * PI, r = sqrt(rnd()) * uSunSize;
  vec3 u = normalize(cross(rd, vec3(0.0, 1.0, 0.0))), v = cross(u, rd);
  rd = normalize(rd + (u * cos(a) + v * sin(a)) * r);
  float t = uHit * 4.0, lit = ${gate ? 'sunGate(ro)' : '1.0'};
  if (lit < 0.002) return 0.0;
  for (int i = 0; i < 56; i++) {
    float d = map(ro + rd * t).x;
    ${extra ? 'd = min(d, shadowOnly(ro + rd * t));' : ''}
    if (d < uHit * 0.5) return 0.0;
    t += max(d, uHit * 2.0);
    if (t > uShadowFar) break;
  }
  return lit;
}
float ao(vec3 p, vec3 n, float s){
  float o = 0.0, w = 1.0;
  for (int i = 1; i <= 5; i++) { float h = s * float(i) * float(i) / 25.0; o += w * max(h - map(p + n * h).x, 0.0) / h; w *= 0.6; }
  return clamp(1.0 - 0.55 * o, 0.0, 1.0);
}
vec3 amb(vec3 n){ return sky(normalize(n + vec3(0.0, 0.35, 0.0)), 1.0) * (0.75 + 0.25 * n.y) ; }
float ggx(vec3 n, vec3 v, vec3 l, float a, float F0){
  vec3 h = normalize(v + l); float nh = max(dot(n, h), 0.0), nl = max(dot(n, l), 0.0), nv = max(dot(n, v), 1e-3), a2 = a * a * a * a;
  float d = a2 / (PI * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0)), k = a * a * 0.5;
  float g = 1.0 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k));
  float F = F0 + (1.0 - F0) * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  return min(d * g * F * 0.25, 60.0) * nl;
}
float schlick(float c, float F0){ return F0 + (1.0 - F0) * pow(1.0 - c, 5.0); }
vec3 shadeLite(vec3 p, vec3 n, vec3 v, Mat m){                             // what a reflection shows of the set
  float nl = dot(n, uSunDir);
  return m.emit + m.alb * (1.0 - m.metal) * (uSunCol * (max(nl, 0.0) + m.thin * max(-nl, 0.0)) / PI * 0.8 + amb(n)) + m.alb * m.metal * sky(reflect(-v, n), 0.6);
}
vec3 shade(vec3 p, vec3 n, vec3 v, Mat m){
  float nl = dot(n, uSunDir), nv = max(dot(n, v), 0.0);
  float sh = (nl > 0.0 || m.thin > 0.0) ? shadow(p + n * (nl > 0.0 ? uHit * 6.0 : -uThick), uSunDir) : 0.0;
  float occ = ao(p, n, uHit * 400.0);
  vec3 r = reflect(-v, n);
  vec3 c = m.emit;
  // the base: diffuse, light through the sheet, and its own broad sheen
  vec3 dif = uSunCol * sh * (max(nl, 0.0) + gThin * m.thin * max(-nl, 0.0)) / PI + amb(n) * occ + gThin * m.thin * amb(-n) * 0.6;
  dif += m.fuzz * uSunCol * sh * pow(1.0 - nv, 3.0) * 0.5;
  float F = schlick(nv, m.F0);
  vec3 tint = mix(vec3(1.0), m.alb, m.metal);
  c += m.alb * dif * (1.0 - m.metal) * (m.flake > 0.0 ? 1.0 : 1.0 - F);
  if (m.flake > 0.0) c += m.flake * (0.62 * sky(r, clamp(m.rough * 1.6, 0.0, 1.0)) * occ + uSunCol * sh * step(0.0, nl) * ggx(n, v, uSunDir, m.rough, 0.6));      // flake under lacquer, as the kerb world's paint: a fixed share of the light, whatever the angle
  else c += tint * (F * sky(r, clamp(m.rough * 1.6, 0.0, 1.0)) * occ + uSunCol * sh * step(0.0, nl) * ggx(n, v, uSunDir, max(m.rough, 0.06), m.F0));
  // the skin: lacquer or glass, a mirror of the set and the sky
  if (m.coat > 0.0) {
    float Fc = schlick(nv, m.cF0) * m.coat, id2;
    float t2 = march(p + n * uHit * 8.0, r, uReach, ${Math.round(steps * 0.5)}, id2);
    vec3 rc;
    if (id2 < 0.0) rc = backdropR(r) + sunDisc(r) * sh;
    else { vec3 p2 = p + n * uHit * 8.0 + r * t2, n2 = calcN(p2); Mat m2 = Mat(vec3(0.5), 0.5, 0.04, 0.0, 0.0, 0.0, vec3(0.0), 0.0, 0.04, 0.0); material(p2, n2, id2, m2); rc = shadeLite(p2, n2, -r, m2); }
    c = c * (1.0 - min(Fc, 1.0)) + rc * Fc * (m.cF0 > 0.3 ? m.alb : vec3(1.0));
  }
  return c;
}
void main(){
  ivec2 px = ivec2(gl_FragCoord.xy);
  gS = hashu(uint(px.x) + hashu(uint(px.y) + hashu(uint(int(uSeed)) * 977U + uint(uSample))));
  uint gP = hashu(uint(px.x) * 7919U + hashu(uint(px.y)) + uint(int(uSeed)) * 31U);          // per pixel, the same for every pass: turns the lens pattern
  vec2 jit = vec2(rnd(), rnd()) - 0.5;
  vec2 uv = (gl_FragCoord.xy + jit) / uRes * 2.0 - 1.0;
  vec3 pin = normalize(uFwd + uRight * uv.x * uTan.x + uUp * uv.y * uTan.y);
  float k = float(uSample) + 0.5, rr = sqrt(k / float(uSamples)), th = k * 2.39996323 + float(gP >> 8) / 16777216.0 * 2.0 * PI;
  vec2 lens = rr * vec2(cos(th), sin(th)) * uAperture;
  vec3 ro = uEye + uRight * lens.x + uUp * lens.y;
  vec3 rd = normalize(uEye + pin * (uFocus / dot(pin, uFwd)) - ro);
  float id; float t = march(ro, rd, uFar, ${steps}, id);
  vec3 c;
  if (id < 0.0) c = backdrop(pin, rd);
  else {
    vec3 p = ro + rd * t, n = calcN(p);
    Mat m = Mat(vec3(0.5), 0.5, 0.04, 0.0, 0.0, 0.0, vec3(0.0), 0.0, 0.04, 0.0);
    gThin = vec3(1.0); material(p, n, id, m);
    c = shade(p, n, -rd, m);
  }
  c = max(c, 0.0); c *= min(1.0, 30.0 / max(max(c.r, c.g), max(c.b, 1e-6)));          // no single ray is brighter than 30: one stray mirror of the sun must not leave a spark
  o = vec4(c * uInvSamples, 0.0);
}`;

// shadowOnly: the shot also defines float shadowOnly(vec3 p): things that are never seen and only shade the sun (the seller)
// gate: the shot also defines float sunGate(vec3 p), 0..1: how much sun reaches p past things far outside the set (trees)
export async function createStage(ctx, { glsl, steps = 160, shadowOnly = false, gate = false }) {
  const tokens = await (await fetch(new URL('../../tokens.json', import.meta.url))).json();
  const rigs = makeRigs(tokens, ctx.colour.hexLin);
  const prog = ctx.shader(GLSL(ctx.NOISE, glsl, steps, shadowOnly, gate));
  const { camera, v3 } = ctx.math;
  const unit = c => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map(x => x / y); };
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  // The first telling's light on the stage (ruling 24: two colours). The key is the rig's sun, unchanged. The dome is
  // the rig's dome at the rig's luminances, leaning cool (a grey, chroma well under the ground token's), so that
  // what the sun does not reach is not the sun's colour. 'neutral' is the rig NEUTRAL: every colour drained.
  function light(grade = 'warm', sunDir = rigs.LOW_SUN.sunDir, k = {}) {
    const R = grade === 'neutral' ? rigs.NEUTRAL : rigs.LOW_SUN, cool = unit([0.975, 0.965, 1.075]), g = grade === 'neutral';
    const sd = v3.norm(sunDir);
    return {
      uSunDir: sd, uSunCol: R.sunCol.map(x => x * (k.sun ?? 1)), uSunSize: k.sunSize ?? R.sunSize, uWarm: g ? 0 : 1,
      uSkyZen: (g ? R.skyZen : cool.map(x => x * lum(R.skyZen))).map(x => x * (k.sky ?? 1) * 1.6),
      uSkyHor: (g ? R.skyHor : unit([1.0, 0.99, 1.0]).map(x => x * lum(R.skyHor))).map(x => x * (k.sky ?? 1) * 2.2),
      uSkyGlow: R.skyGlow.map(x => x * (k.glow ?? 1)), uGlowDir: v3.norm([sd[0], 0, sd[2]]),
      uGround: (g ? [0.05, 0.05, 0.05] : unit(R.bounce).map(x => x * 0.05)).map(x => x * (k.ground ?? 1)),
    };
  }
  function makeCamera({ eye, target, focal = 100, fstop = 4, focusAt = null, up }) {
    if (!KIT.includes(focal)) throw new Error('not a kit lens: ' + focal);
    const cam = camera({ eye, target, focal, up });
    const at = focusAt ?? target, dist = typeof at === 'number' ? at : v3.dot(v3.sub(at, cam.eye), cam.fwd);
    return { ...cam, focal, focus: dist, fstop, aperture: focal / 1000 / fstop / 2 };
  }
  // the diameter in design pixels of the blur disc of a point at `dist` metres along the axis
  const coc = (cam, dist) => 2 * cam.aperture * Math.abs(dist - cam.focus) / Math.max(dist, 1e-4) * cam.focalPx / cam.focus;
  function draw(ctx, { cam, light: L, t = 0, samples = 24, seed = 0, hit = 0.00004, far = 6, thick = 0.0012, reach = 1.5, shadowFar = 3.0, disc = 0.012, u = {} }) {
    const U = { uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uFocus: cam.focus, uAperture: cam.aperture,
      uT: t, uSeed: seed, uInvSamples: 1 / samples, uSamples: samples, uHit: hit, uFar: far, uThick: thick, uReach: reach, uShadowFar: shadowFar, uDisc: disc, uPix: 0.35 * cam.tan[0] / 960, ...L, ...u };
    for (let k = 0; k < samples; k++) { U.uSample = k; ctx.pass(prog, U, { blend: 'add' }); }
  }
  return { draw, camera: makeCamera, light, coc, rigs, dirFrom };
}
