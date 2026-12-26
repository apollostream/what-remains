// look.js : the look of the film, applied once to the finished scene-linear frame. Nothing here may be done
// inside a scene. In order:
//   lens    halation (a small warm-weighted blur, blended, so no light is added)
//           bloom (a pyramid of halvings, no threshold, blended at look.bloom, so no light is added)
//           vignette (look.vignette stops down at the corner)
//   grade   exposure, gain, glare floor, the tone curve ON LUMINANCE, roll-off to a neutral white along a
//           straight line in OKLab, saturation by lightness, sRGB encoding (colour.md stages G1 to G7)
//   type    the 2D type layer laid over the graded picture in display code values
//   medium  grain (which is also the dither), rounding to 8 bits
import { program, target, pass } from './gl.js';

const DOWN = `uniform sampler2D uTex;      // 13 samples (Jimenez): halves the picture without aliasing or flicker
void main(){ vec2 h = 0.5 / uRes; vec2 uv = vUv;
  vec3 a = texture(uTex, uv + h * vec2(-2, -2)).rgb, b = texture(uTex, uv + h * vec2(0, -2)).rgb, c = texture(uTex, uv + h * vec2(2, -2)).rgb;
  vec3 d = texture(uTex, uv + h * vec2(-2, 0)).rgb,  e = texture(uTex, uv).rgb,                   f = texture(uTex, uv + h * vec2(2, 0)).rgb;
  vec3 g = texture(uTex, uv + h * vec2(-2, 2)).rgb,  i = texture(uTex, uv + h * vec2(0, 2)).rgb,  j = texture(uTex, uv + h * vec2(2, 2)).rgb;
  vec3 k = texture(uTex, uv + h * vec2(-1, -1)).rgb, l = texture(uTex, uv + h * vec2(1, -1)).rgb;
  vec3 m = texture(uTex, uv + h * vec2(-1, 1)).rgb,  n = texture(uTex, uv + h * vec2(1, 1)).rgb;
  o = vec4(e * 0.125 + (a + c + g + j) * 0.03125 + (b + d + f + i) * 0.0625 + (k + l + m + n) * 0.125, 1.0); }`;

const UP = `uniform sampler2D uTex, uSame; uniform float uWeight, uGain;   // tent of the smaller level + this level's share
void main(){ vec2 r = 1.0 / uRes; vec3 s = 4.0 * texture(uTex, vUv).rgb;
  s += texture(uTex, vUv + r * vec2(-1, -1)).rgb + texture(uTex, vUv + r * vec2(1, -1)).rgb + texture(uTex, vUv + r * vec2(-1, 1)).rgb + texture(uTex, vUv + r * vec2(1, 1)).rgb;
  s += 2.0 * (texture(uTex, vUv + r * vec2(0, -1)).rgb + texture(uTex, vUv + r * vec2(0, 1)).rgb + texture(uTex, vUv + r * vec2(-1, 0)).rgb + texture(uTex, vUv + r * vec2(1, 0)).rgb);
  o = vec4(uGain * s / 16.0 + uWeight * texture(uSame, vUv).rgb, 1.0); }`;

// The display transform. A copy of out/colour/grade.glsl with the constants as uniforms; colour.js has the
// same arithmetic in JavaScript. The curve is applied to luminance and the colour keeps its ratios: a curve
// per channel would turn bright orange into amber (director's ruling 4).
export const GRADE = `
uniform float uEv, uSat, uCeil, uKnee; uniform vec3 uGain, uWhite, uFloor;
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
vec3 oklab(vec3 c){
  vec3 lms = pow(max(mat3(0.4122214708, 0.2119034982, 0.0883024619, 0.5363325363, 0.6806995451, 0.2817188376,
                          0.0514459929, 0.1073969566, 0.6299787005) * c, 0.0), vec3(1.0 / 3.0));
  return mat3(0.2104542553, 1.9779984951, 0.0259040371, 0.7936177850, -2.4285922050, 0.7827717662,
              -0.0040720468, 0.4505937099, -0.8086757660) * lms; }
vec3 oklabInv(vec3 lab){
  vec3 lms = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.2914855480) * lab;
  lms = lms * lms * lms;
  return mat3(4.0767416621, -1.2684380046, -0.0041960863, -3.3077115913, 2.6097574011, -0.7034186147,
              0.2309699292, -0.3413193965, 1.7076147010) * lms; }
float curve(float x){ return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 encode(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 grade(vec3 lin){
  vec3 c = lin * exp2(uEv) * uGain + uFloor;                        // G1 exposure, G2 balance, G3 glare floor
  float y = max(dot(c, LUMA), 1e-9);                                // G4 the curve acts on luminance, ratios kept
  float t = curve(y) * uCeil;
  vec3 d = c * (t / y);
  vec3 wn = uWhite / max(uWhite.r, max(uWhite.g, uWhite.b));        // G5 what will not fit gives way to white
  vec3 wt = wn * min(t / dot(wn, LUMA), uCeil);
  float m = max(d.r, max(d.g, d.b)) / uCeil;
  float m2 = uCeil * (m > uKnee ? uKnee + (1.0 - uKnee) * tanh((m - uKnee) / (1.0 - uKnee)) : m);
  float s = 1.0;
  for (int i = 0; i < 3; i++) if (d[i] > m2) s = min(s, (m2 - wt[i]) / (d[i] - wt[i]));
  vec3 mixed = wt + (d - wt) * clamp(s, 0.0, 1.0);
  vec3 ld = oklab(d), lw = oklab(wt), lm = oklab(max(mixed, 0.0));
  float q = length(lm.yz - lw.yz) / max(length(ld.yz - lw.yz), 1e-9);
  q = min(q, 1.0 - smoothstep(0.36, 0.97, t / uCeil));              //    every hue alike gives way with brightness
  vec3 lab = vec3(lm.x, lw.yz + (ld.yz - lw.yz) * clamp(q, 0.0, 1.0));
  lab.yz *= uSat * (0.80 + 0.20 * smoothstep(0.20, 0.45, lab.x) - 0.15 * smoothstep(0.88, 1.00, lab.x));   // G6
  return encode(clamp(oklabInv(lab), 0.0, uCeil));                  // G7
}`;

const FINAL = `uniform sampler2D uScene, uBloom, uHal, uType;
uniform float uBloomAmt, uHalAmt, uVig, uHasType, uGrain, uGrainMid, uGrainFloor, uGrainChroma;
uniform vec3 uHalTint; uniform int uSeed;
${GRADE}
uint hashu(uint x){ x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x; }
float rnd(ivec2 p, uint s){ return float(hashu(uint(p.x) + hashu(uint(p.y) + hashu(s))) >> 8) / 16777216.0 - 0.5; }
void main(){
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);                               // drawn upside down: readPixels then returns rows top first
  vec3 c = texture(uScene, uv).rgb;
  c = mix(c, texture(uHal, uv).rgb, uHalAmt * uHalTint);            // halation: the source's own colour, red travels farthest
  c = mix(c, texture(uBloom, uv).rgb, uBloomAmt);                   // bloom: blended, not added
  vec2 q = (uv - 0.5) * vec2(ASPECT, 1.0);
  c *= exp2(-uVig * dot(q, q) / (0.25 * (ASPECT * ASPECT + 1.0)));  // vignette: uVig stops at the corner
  vec3 code = grade(max(c, 0.0)) * 255.0;
  if (uHasType > 0.5) { vec4 t = texture(uType, uv); code = t.rgb * 255.0 + code * (1.0 - t.a); }   // type, over, in code values
  if (uGrain > 0.0) {
    ivec2 p = ivec2(gl_FragCoord.xy); uint s = uint(uSeed);
    float n = 0.0;                                                  // shared field, Gaussian-filtered at 0.6 pixel
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++)
      n += (i == 0 ? 1.0 : 0.249) * (j == 0 ? 1.0 : 0.249) * rnd(p + ivec2(i, j), s);
    n *= 3.0817;                                                    // to unit variance: 1 / (0.2887 * 1.124)
    vec3 own = vec3(rnd(p, s + 101u), rnd(p, s + 202u), rnd(p, s + 303u)) * 3.4641;
    float lum = clamp(dot(code, LUMA) / 255.0, 0.0, 1.0);
    float sd = uGrainFloor + (uGrainMid - uGrainFloor) * pow(sin(3.14159265 * lum), 0.7);
    code += uGrain * sd * (sqrt(1.0 - uGrainChroma * uGrainChroma) * n + uGrainChroma * own);
  }
  o = vec4(floor(clamp(code, 0.0, 255.0) + 0.5) / 255.0, 1.0);      // grain is the dither; there is no other
}`;

// The keys of look.json that a shot may override (and that a dissolve interpolates).
export const LOOK_KEYS = ['exposure', 'gain', 'white', 'sat', 'bloom', 'halation', 'vignette', 'grain'];

export function createLook(gl, W, H, base) {
  const down = program(gl, DOWN), up = program(gl, UP), fin = program(gl, FINAL);
  const levels = Math.max(2, Math.floor(Math.log2(H / 12.5)));      // 6 at 804 lines, 5 at 402: same widest blur
  const D = [], U = [];
  for (let i = 0, w = W, h = H; i < levels; i++) { w /= 2; h /= 2; D.push(target(gl, w, h)); U.push(target(gl, w, h)); }
  const wts = D.map((_, i) => Math.pow(base.bloomFalloff, i)), wsum = wts.reduce((a, b) => a + b, 0);
  const eotf = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

  // merged(shotLook) -> the full set of look values for a shot
  const merged = o => Object.assign({}, base, o || {});

  // apply(sceneTex, look, typeTex or null, seed, out): draw the finished 8-bit picture into out (null = the canvas)
  function apply(sceneTex, look, typeTex, seed, out = null) {
    let src = sceneTex;
    for (let i = 0; i < levels; i++) { pass(gl, down, D[i], { uTex: src }); src = D[i].tex; }
    for (let i = levels - 2; i >= 0; i--) {                         // back up the pyramid, adding each level's share
      const last = i === levels - 2;
      pass(gl, up, U[i], { uTex: last ? D[i + 1] : U[i + 1], uGain: last ? wts[i + 1] / wsum : 1, uSame: D[i], uWeight: wts[i] / wsum });
    }
    pass(gl, fin, out, { uScene: sceneTex, uBloom: U[0], uHal: D[1], uType: typeTex || sceneTex, uHasType: typeTex ? 1 : 0,
      uBloomAmt: look.bloom, uHalAmt: look.halation, uHalTint: look.halationTint, uVig: look.vignette,
      uEv: look.exposure, uGain: look.gain, uWhite: look.white, uSat: look.sat, uFloor: look.floor,
      uCeil: eotf(look.ceilingCode / 255), uKnee: look.knee,
      uGrain: look.grain, uGrainMid: look.grainMid, uGrainFloor: look.grainFloor, uGrainChroma: look.grainChroma, uSeed: seed | 0 });
  }
  return { apply, merged, levels };
}
