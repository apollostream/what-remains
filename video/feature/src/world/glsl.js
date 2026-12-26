// glsl.js : the kerb world as one fragment shader. A car (signed distance field), a wet road, a kerb, a pavement,
// a hedge, one street lamp with its cone of haze, a sky. One sample of the picture per pass; world.js adds passes.
// Everything is scene-linear light. Lengths come from dims.js; light comes from a rig (rigs.js).
import { CAR, PROFILE, DLO, PILLAR_B, PROF_BOX, STREET, LAMP } from './dims.js';

const f = x => (Number.isInteger(x) ? x.toFixed(1) : String(+x.toFixed(5)));
const poly = (name, pts) => `const int N_${name} = ${pts.length};
const vec2 ${name}[${pts.length}] = vec2[${pts.length}](${pts.map(([u, y]) => `vec2(${f(u)}, ${f(y)})`).join(', ')});
float sd${name}(vec2 p){
  float d = dot(p - ${name}[0], p - ${name}[0]), s = 1.0;
  for (int i = 0, j = N_${name} - 1; i < N_${name}; j = i, i++) {
    vec2 e = ${name}[j] - ${name}[i], w = p - ${name}[i], b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= ${name}[i].y, p.y < ${name}[j].y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) s = -s;
  }
  return s * sqrt(d);
}`;

// The side elevation and the side glass, as distances, drawn once into a texture (world.js): r profile, g glass.
// x of the texture is the distance back from the nose, y the height.
export const PROFILE_GLSL = `
${poly('PR', PROFILE)}
${poly('DL', DLO)}
void main(){
  vec2 q = vec2(mix(${f(PROF_BOX.u0)}, ${f(PROF_BOX.u1)}, vUv.x), mix(${f(PROF_BOX.y0)}, ${f(PROF_BOX.y1)}, vUv.y));
  o = vec4(sdPR(q), sdDL(q), 0.0, 1.0);
}`;

export const WORLD_GLSL = NOISE => `
uniform vec3 uEye, uRight, uUp, uFwd; uniform vec2 uTan;
uniform float uFocus, uAperture, uT;
uniform int uSample, uSeed, uSteps, uShadowSteps, uHazeSteps, uReflSteps;
uniform float uInvSamples;
uniform sampler2D uProf;
uniform vec3 uSkyZen, uSkyHor, uSkyGlow, uGlowDir;          // the dome
uniform vec3 uSunDir, uSunCol;                              // low sun (irradiance at normal incidence)
uniform vec3 uLampCol; uniform vec2 uLampCone; uniform float uLampSpill;   // radiant intensity; cos of the outer and inner edge of the beam; the lantern's wide skirt
uniform float uFog, uHaze, uWet, uNear;                      // uNear: how high the dark houses on the camera's side stand (tan of elevation)
uniform float uCarLamp; uniform int uDebug, uTop;            // uCarLamp: 1; 0 takes the car out of all light (NIGHT, a declared cheat). uTop 1: the plan view of the lot

${NOISE}
const float PI = 3.14159265;
const float CL = ${f(CAR.L)}, HW = ${f(CAR.halfW)}, RW = ${f(CAR.H / 2.3 / 2)}, XF = ${f(CAR.xFront)}, XR = ${f(CAR.xRear)};
const float ZW = ${f(CAR.track)}, TW = ${f(CAR.tyreHalfW)}, RIM = ${f(CAR.rimR)}, RA = RW + 0.05;
const float KZ = ${f(STREET.kerbZ)}, KH = ${f(STREET.kerbH)}, KW = ${f(STREET.kerbW)};
const float HZ = ${f(STREET.hedgeZ)}, HH = ${f(STREET.hedgeH)}, HD = ${f(STREET.hedgeD)}, SLAB = ${f(STREET.slab)};
const vec3 LAMP = vec3(${f(LAMP.x)}, ${f(LAMP.headY)}, ${f(LAMP.headZ)});
const vec3 POST = vec3(${f(LAMP.x)}, 0.0, ${f(LAMP.postZ)}); const float POST_R = ${f(LAMP.postR)};
const float PILLAR_B = ${f(PILLAR_B)};

ivec2 gPix;
vec2 rnd2(int dim){                                         // a low-discrepancy pair per pixel, per sample, per use
  uint h = hashu(uint(gPix.x) + hashu(uint(gPix.y) + hashu(uint(dim) + 77u + uint(uSeed) * 7919u)));
  vec2 b = vec2(float(h >> 8), float(hashu(h) >> 8)) / 16777216.0;
  return fract(b + float(uSample) * fract(vec2(0.7548776662, 0.5698402910) * float(dim + 1)));
}
float vnoise3(vec3 p){
  vec3 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
  return mix(mix(mix(hash31(i), hash31(i + vec3(1,0,0)), u.x), mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), u.x), u.y),
             mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), u.x), mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), u.x), u.y), u.z);
}
float fbm2o(vec2 p){ return (vnoise(p) + 0.5 * vnoise(p * 2.03 + 19.0)) / 1.5; }
float smax(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * 0.25; }
float smin(float a, float b, float k){ return -smax(-a, -b, k); }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

// ---------------------------------------------------------------- the car
// q: (distance back from the nose, height). x: side profile, y: side glass. Metres, negative inside.
vec2 prof(vec2 q){ return textureLod(uProf, (q - vec2(${f(PROF_BOX.u0)}, ${f(PROF_BOX.y0)})) / vec2(${f(PROF_BOX.u1 - PROF_BOX.u0)}, ${f(PROF_BOX.y1 - PROF_BOX.y0)}), 0.0).xy; }
float creaseY(float u){ return 0.790 + 0.016 * u; }          // the shoulder line, rising to the tail
// The cross-section: sills tucked under, a door crowned below the shoulder crease, above the crease the panel
// leans in to the belt, and the glasshouse leans in more. In plan the nose and tail draw in.
float halfWidth(float u, float y){
  float yc = creaseY(u), dy = y - 0.58;
  float w = HW - 0.075 * smoothstep(0.44, 0.19, y) - 0.17 * dy * dy * step(y, yc) - 0.17 * (yc - 0.58) * (yc - 0.58) * step(yc, y)
          - 0.30 * max(y - yc, 0.0) - 0.16 * smax(y - yc - 0.17, 0.0, 0.04);
  w -= 0.045 * smoothstep(2.3, 3.9, u) * smoothstep(0.95, 1.3, y);                 // the roof narrows to the tail
  return w * (1.0 - 0.055 * smoothstep(1.0, 0.0, u) - 0.04 * smoothstep(3.3, 4.1, u));
}
// Plan shape: the nose and tail are bowed (corners set back), the roof and bonnet are crowned.
// Returns the side-elevation point (distance back from the nose, height) the body is measured at.
// z: how much the bow stretches distances there (the profile's distance is divided by it, so that a step of the
// march never lands inside the body: without it the corners of the nose were entered by 3 cm and shaded themselves).
vec3 sideCoord(vec3 p){
  float u = CL * 0.5 - p.x, z2 = min(p.z * p.z / (HW * HW), 1.6);
  float f = smoothstep(1.5, 0.0, u), r = smoothstep(2.9, 4.0, u);
  float bow = z2 * (0.17 + 0.20 * z2) * f - z2 * (0.07 + 0.11 * z2) * r;
  float bz = 2.0 * abs(p.z) / (HW * HW) * ((0.17 + 0.40 * z2) * f + (0.07 + 0.22 * z2) * r);
  return vec3(u - bow, p.y + 0.065 * z2 * smoothstep(0.55, 0.95, p.y), sqrt(1.0 + bz * bz));
}
float sdSide(vec3 p){ vec3 sc = sideCoord(p); return prof(sc.xy).x / sc.z; }
float sdBody(vec3 p){
  float az = abs(p.z), u = CL * 0.5 - p.x, w = halfWidth(u, p.y);
  float d = smax(sdSide(p), az - w, 0.075), skin = d;
  vec2 wc = vec2(p.x > 0.0 ? XF : XR, RW);
  float rr = length(p.xy - wc);
  d = smax(d, -max(rr - RA, 0.40 - az), 0.012);                                     // wheel arches
  float lip = max(length(vec2(rr - (RA + 0.014), skin + 0.006)) - 0.013, 0.60 - az);                 // their rolled edge, on the outer skin
  return p.y > 0.21 ? smin(d, lip, 0.03) : d;
}
float sdWheel(vec3 p){
  vec2 wc = vec2(p.x > 0.0 ? XF : XR, RW);
  float rr = length(p.xy - wc), tz = abs(p.z) - ZW;
  float tyre = smax(rr - RW, abs(tz) - TW, 0.07);                                   // a round shoulder
  float dish = max(rr - RIM, 0.062 - tz);                                           // the rim sits in from the tyre wall
  return max(tyre, -dish);
}
float sdMirror(vec3 p){
  vec3 q = vec3(p.x - (CL * 0.5 - 1.335), p.y - 1.005, abs(p.z) - 0.925) / vec3(0.085, 0.062, 0.105);
  return (length(q) - 1.0) * 0.062;
}
float sdCar(vec3 p){
  vec3 q = abs(p - vec3(0.0, 0.72, 0.0)) - vec3(2.10, 0.74, 1.06);                 // a box first: most rays never come near
  float b = length(max(q, 0.0));
  if (b > 0.25) return b;
  return min(min(sdBody(p), sdWheel(p)), sdMirror(p));
}
// what stands in the cabin against the light: two front seats, the rear bench, the wheel, the mirror
float rbox(vec3 q, vec3 h, float r){ return length(max(abs(q) - h, 0.0)) - r; }
float sdCabin(vec3 p){
  float az = abs(p.z), xs = CL * 0.5 - 2.02 - 0.25 * (p.y - 0.45), xb = CL * 0.5 - 2.98 - 0.25 * (p.y - 0.45);
  float d = rbox(vec3(p.x - xs, p.y - 0.76, az - 0.37), vec3(0.045, 0.29, 0.20), 0.045);
  d = min(d, rbox(vec3(p.x - xs, p.y - 1.185, az - 0.37), vec3(0.03, 0.075, 0.10), 0.04));
  d = min(d, rbox(vec3(p.x - xb, p.y - 0.72, p.z), vec3(0.05, 0.27, 0.62), 0.045));
  d = min(d, rbox(vec3(p.x - xb, p.y - 1.10, az - 0.36), vec3(0.03, 0.065, 0.10), 0.04));
  vec3 q = p - vec3(CL * 0.5 - 1.58, 1.00, 0.37); q.xy = vec2(0.90 * q.x + 0.44 * q.y, -0.44 * q.x + 0.90 * q.y);   // right-hand drive
  d = min(d, length(vec2(length(q.yz) - 0.175, q.x)) - 0.017);
  d = min(d, rbox(p - vec3(CL * 0.5 - 1.60, 1.285, 0.0), vec3(0.012, 0.028, 0.095), 0.01));
  return min(d, p.y - 0.93 + 0.012 * (CL * 0.5 - p.x));                                // everything under the sills of the glass
}
// side glass, windscreen and rear window
bool glassAt(vec3 p, vec3 n){
  float az = abs(p.z), u = CL * 0.5 - p.x, w = halfWidth(u, p.y); vec2 sc = sideCoord(p).xy;
  if (abs(n.z) > 0.475) return prof(vec2(u, p.y)).y < 0.0 && abs(u - PILLAR_B) > 0.05;
  if (n.x > 0.15) return sc.x > 1.115 && sc.x < 1.765 && az < w - 0.085 && sc.y > 0.93;
  if (n.x < -0.15) return sc.x > 3.59 && sc.x < 3.865 && az < w - 0.095 && sc.y > 0.99;
  return false;
}
float sdPost(vec3 p){
  float post = max(length(p.xz - POST.xz) - (POST_R - 0.004 * p.y), p.y - (LAMP.y + 0.25));
  float base = max(length(p.xz - POST.xz) - (POST_R + 0.028 + 0.02 * smoothstep(0.25, 0.0, p.y)), p.y - 1.1);     // the base section with its door
  vec3 a = p - vec3(POST.x, LAMP.y + 0.2, 0.0); a.z = a.z - clamp(a.z, POST.z, LAMP.z);          // the arm
  vec3 h = abs(p - vec3(LAMP.x, LAMP.y + 0.10, LAMP.z - 0.05)) - vec3(0.14, 0.035, 0.32);        // the luminaire
  return min(min(min(post, base), length(a) - 0.035), length(max(h, 0.0)) - 0.03);
}

// ray against an axis-aligned box: (near, far), far < near when missed
vec2 boxSpan(vec3 ro, vec3 rd, vec3 c, vec3 h){
  vec3 inv = 1.0 / (rd + vec3(equal(rd, vec3(0.0))) * 1e-9), t0 = (c - h - ro) * inv, t1 = (c + h - ro) * inv;
  vec3 a = min(t0, t1), b = max(t0, t1);
  return vec2(max(max(a.x, a.y), max(a.z, 0.0)), min(b.x, min(b.y, b.z)));
}
const vec3 CAR_C = vec3(0.0, 0.72, 0.0), CAR_H = vec3(2.12, 0.76, 1.08);
const vec3 POST_C = vec3(${f(LAMP.x)}, 3.0, ${f((LAMP.postZ + LAMP.headZ) / 2 - 0.1)}), POST_H = vec3(0.2, 3.05, ${f((LAMP.headZ - LAMP.postZ) / 2 + 0.45)});

// nearest object along the ray before tmax. obj: 1 car, 2 post.
float marchObj(vec3 ro, vec3 rd, float tmax, int steps, out int obj){
  float best = tmax; obj = 0;
  vec2 s = boxSpan(ro, rd, CAR_C, CAR_H);
  if (s.x < s.y && s.x < best) {
    float t = s.x;
    for (int i = 0; i < steps; i++) {
      float d = sdCar(ro + rd * t);
      if (d < 0.0004 * (1.0 + t)) { t += d; t += sdCar(ro + rd * t); if (t < best) { best = t; obj = 1; } break; }   // settle on the skin
      t += d * 0.8;
      if (t > s.y || t > best) break;
    }
  }
  if (uTop == 1) return best;
  s = boxSpan(ro, rd, POST_C, POST_H);
  if (s.x < s.y && s.x < best) {
    float t = s.x;
    for (int i = 0; i < 48; i++) {
      float d = sdPost(ro + rd * t);
      if (d < 0.0004 * (1.0 + t)) { if (t < best) { best = t; obj = 2; } break; }
      t += d;
      if (t > s.y || t > best) break;
    }
  }
  return best;
}
// soft shadow toward a light: 1 lit, 0 dark. k: sharpness (the lamp is small, the sun smaller).
float shadow(vec3 ro, vec3 rd, float tmax, float k){
  float res = 1.0;
  vec2 s = boxSpan(ro, rd, CAR_C, CAR_H);
  if (s.x < s.y && s.x < tmax) {
    float t = max(s.x, 0.02), end = min(s.y, tmax);
    for (int i = 0; i < uShadowSteps && t < end; i++) {
      float d = sdCar(ro + rd * t);
      res = min(res, k * d / t);
      if (res < 0.004) break;
      t += clamp(d * 0.8, 0.012, 0.35);
    }
  }
  s = boxSpan(ro, rd, POST_C, POST_H);
  if (uTop == 0 && s.x < s.y && s.x < tmax) {
    float t = max(s.x, 0.02), end = min(s.y, tmax - 0.6);       // the lantern does not shade its own light
    for (int i = 0; i < 24 && t < end; i++) {
      vec3 q = ro + rd * t;
      float d = max(length(q.xz - POST.xz) - POST_R - 0.03 * step(q.y, 1.1), q.y - LAMP.y);     // the pole alone: the lantern does not shade its own light
      res = min(res, k * d / t);
      if (res < 0.004) break;
      t += clamp(d, 0.01, 0.5);
    }
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}
float occl(vec3 p, vec3 n){                                  // how much of the sky a point sees past the car
  if (length(max(abs(p - CAR_C) - CAR_H, 0.0)) > 0.8) return 1.0;
  float o = 0.0, sca = 1.0;
  for (int i = 0; i < 6; i++) {
    float h = 0.015 + 0.105 * float(i);
    o += max(h - sdCar(p + n * h), 0.0) * sca; sca *= 0.82;
  }
  return clamp(1.0 - 1.35 * o, 0.0, 1.0);
}

// ---------------------------------------------------------------- light
// The dome. Low on the camera's side of the street (+z) stand dark houses that are never in frame: they are what
// the flank of the car mirrors, so the paint is dark below the shoulder and carries the sky above it.
vec3 sky(vec3 d){
  float e = max(d.y, 0.0), hl = length(d.xz) + 1e-5;
  float az = dot(vec3(d.x, 0.0, d.z) / hl, uGlowDir) * 0.5 + 0.5;
  vec3 hor = uSkyHor + uSkyGlow * az * az * exp(-e * 1.5);
  vec3 c = mix(hor, uSkyZen, 1.0 - exp(-e * 2.4));
  float s = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (0.05 * pow(s, 24.0) + 0.012 * pow(s, 3.0));                      // the sun's glow; its disc is the specular term
  float nr = max(uNear, 1e-3), wall = (1.0 - smoothstep(nr * 0.88, nr * 1.12, d.y / hl)) * smoothstep(0.05, 0.30, d.z / hl) * step(2e-3, uNear);
  return c * (1.0 - 0.94 * wall);
}
vec3 skyAmb(vec3 n){                                         // the dome's light on a surface facing n, over pi
  vec3 up = uSkyZen * 0.5 + uSkyHor * 0.42 + uSkyGlow * (0.10 + 0.22 * max(dot(n, uGlowDir), 0.0));
  return mix(up * 0.05, up, 0.5 + 0.5 * n.y) * (1.0 - 0.6 * min(uNear * 2.5, 1.0) * max(n.z, 0.0) * (1.0 - max(n.y, 0.0)));
}
float gSpill = 1.0;                                          // the haze is given less of the skirt than surfaces are
vec3 lampAt(vec3 p, out vec3 l){                              // the lamp's irradiance toward p, and the way to it
  vec3 d = LAMP - p; float r2 = dot(d, d); l = d * inversesqrt(r2);
  float c = max(l.y, 0.0);                                    // cosine from straight down
  // the beam, soft at its edge, and the wide skirt a street lantern throws out to near the horizontal
  float cone = smoothstep(uLampCone.x, uLampCone.y, c) + uLampSpill * gSpill * smoothstep(0.04, 0.70, c);
  return uLampCol * cone * pow(max(c, 0.25), -1.2) / max(r2, 0.2);
}
float ggx(vec3 n, vec3 v, vec3 l, float a, float F0){        // specular reflectance times n.l
  vec3 h = normalize(v + l + vec3(0.0, 1e-6, 0.0));
  float nh = max(dot(n, h), 0.0), nv = max(dot(n, v), 1e-3), nl = max(dot(n, l), 0.0), a2 = a * a;
  float q = nh * nh * (a2 - 1.0) + 1.0;
  float vis = 0.5 / (nl * sqrt(nv * nv * (1.0 - a2) + a2) + nv * sqrt(nl * nl * (1.0 - a2) + a2) + 0.01);
  float F = F0 + (1.0 - F0) * pow(clamp(1.0 - dot(v, h), 0.0, 1.0), 5.0);
  return a2 / (PI * q * q) * vis * F * nl;
}
float schlick(float c, float F0){ return F0 + (1.0 - F0) * pow(clamp(1.0 - c, 0.0, 1.0), 5.0); }
vec3 fogCol(vec3 rd){ return 0.6 * sky(normalize(vec3(rd.x, 0.03, min(rd.z, -0.01)))) + 0.9 * skyAmb(vec3(0.0, 1.0, 0.0)); }   // mist takes its light from the whole dome
// Mist lies over the fields beyond the hedge; the street itself has only a trace. t: length of the ray from ro.
vec3 fogged(vec3 c, vec3 ro, vec3 rd, float t){
  float far = rd.z < -1e-5 ? max(t - max((HZ - ro.z) / rd.z, 0.0), 0.0) : (ro.z < HZ ? t : 0.0);
  float tr = exp(-uFog * (0.12 * t + far));
  return c * tr + fogCol(rd) * (1.0 - tr);
}

// ---------------------------------------------------------------- the street
// The hedge is clipped: its top wanders a hand's width over several metres.
float hedgeTop(float x){ return HH + 0.11 * (vnoise(vec2(x * 0.23, 3.0)) - 0.5) + 0.06 * (vnoise(vec2(x * 1.1, 9.0)) - 0.5) + 0.05 * (vnoise(vec2(x * 2.6, 7.0)) - 0.5); }
// ground: t of the nearest of road, pavement and kerb face. m: 1 road, 2 pavement, 3 kerb face, 4 verge. 0: none.
float groundHit(vec3 ro, vec3 rd, out int m, out vec3 n){
  float tb = 1e9; m = 0; n = vec3(0.0, 1.0, 0.0);
  if (rd.y < -1e-6) {
    float t = -ro.y / rd.y, z = ro.z + rd.z * t;
    if (t > 0.0 && (z > KZ || uTop == 1)) { tb = t; m = 1; }
    if (uTop == 1) return tb;                                 // the plan of the lot is one ground
    t = (KH - ro.y) / rd.y; z = ro.z + rd.z * t;
    if (t > 0.0 && z <= KZ && t < tb) { tb = t; m = z < HZ ? 4 : 2; }
  }
  if (rd.z < -1e-6) {
    float t = (KZ - ro.z) / rd.z, y = ro.y + rd.y * t;
    if (t > 0.0 && y > 0.0 && y < KH && t < tb) { tb = t; m = 3; n = vec3(0.0, 0.0, 1.0); }
  }
  return tb;
}
// the hedge: its front face and its top. Returns t or 1e9.
float hedgeHit(vec3 ro, vec3 rd, out vec3 n, out float edge){
  float tb = 1e9; edge = 1.0; n = vec3(0.0, 0.0, 1.0);
  if (uTop == 1) return tb;
  if (rd.z < -1e-6) {
    float t = (HZ - ro.z) / rd.z; vec3 p = ro + rd * t; float top = hedgeTop(p.x);
    if (t > 0.0 && p.y < top) { tb = t; edge = smoothstep(0.0, 0.10, top - p.y); n = normalize(vec3(0.0, 0.9 * smoothstep(0.45, 0.0, top - p.y), 1.0)); }
  }
  return tb;
}
vec3 hedgeCol(vec3 p, vec3 n){
  vec2 q = p.xy * vec2(1.0, 1.25);
  float clump = fbm2o(q * 1.15 + 4.0), mass = vnoise(q * 0.45 + 31.0);
  float body = 0.62 + 0.55 * clump * mass + 0.25 * mass;                            // a few large soft clumps
  vec3 alb = vec3(0.058, 0.059, 0.057) * body;
  vec3 nn = normalize(n + vec3(0.0, 0.35, 0.0) + 1.1 * vec3(clump - 0.5, mass - 0.5, 0.0));
  vec3 l; vec3 Li = lampAt(p, l);
  vec3 Ls = uSunCol;
  if (dot(Ls, vec3(1.0)) > 1e-4) Ls *= shadow(p + n * 0.02, uSunDir, 40.0, 40.0);       // the car's long shadow climbs the hedge
  if (dot(Li, vec3(1.0)) > 1e-4) Li *= shadow(p + n * 0.02, l, length(LAMP - p), 10.0);
  return alb * (Li * max(dot(nn, l), 0.0) / PI + Ls * max(dot(nn, uSunDir), 0.0) / PI + skyAmb(nn) * smoothstep(-0.2, 0.9, p.y / HH));
}
// what a ray sees when it meets no object and no ground: the hedge or the sky
vec3 backdrop(vec3 ro, vec3 rd){
  vec3 n; float edge; float t = hedgeHit(ro, rd, n, edge);
  vec3 s = sky(rd);
  if (rd.z < -1e-4 && uTop == 0) {                            // beyond the field a bank of mist: no tips, no edge
    float tt = (-34.0 - ro.z) / rd.z; vec3 q = ro + rd * tt;
    float top = 4.6 + 1.6 * (vnoise(vec2(q.x * 0.02, 1.0)) - 0.5);
    float k = 0.8 * smoothstep(-2.0, 4.5, top - q.y);
    s = mix(s, mix(fogged(skyAmb(vec3(0.0, 0.3, 1.0)) * 0.05, ro, rd, tt), fogCol(rd), 0.65), k);
  }
  if (t > 1e8) return s;
  return mix(s, fogged(hedgeCol(ro + rd * t, n), ro, rd, t), edge);
}

// road and pavement materials. alpha: roughness; water: 1 where water stands.
void roadMat(vec3 p, out vec3 alb, out float alpha, out float water){
  float broad = fbm(p.xz * 0.42 + 7.3), fine = fbm2o(p.xz * 5.0), dk = p.z - KZ;
  float ribbon = smoothstep(0.125, 0.085, dk + 0.02 * (vnoise(vec2(p.x * 1.3, 4.0)) - 0.5));   // the thread of water in the gutter
  water = max(ribbon, smoothstep(0.60, 0.68, broad + 0.08 * (fine - 0.5))) * uWet * (1.0 - float(uTop));    // and a few true puddles
  float agg = vnoise(p.xz * 90.0);
  float damp = smoothstep(2.0, 0.2, dk) * (1.0 - float(uTop));                        // by the kerb the road is damp, not flooded
  float film = 0.050 + 0.016 * (fine - 0.5) + 0.008 * agg + 0.05 * damp;             // one wet film
  alpha = mix(mix(0.36, film, uWet), 0.012, water);
  alb = mix(vec3(0.058, 0.059, 0.061) * (0.85 + 0.3 * fine) * (0.9 + 0.2 * agg) * mix(2.0, 1.0, uWet) * (1.0 + 0.35 * damp), vec3(0.022, 0.023, 0.024), water);
}
void paveMat(vec3 p, out vec3 alb, out float alpha, out float water){
  float kerb = step(KZ - KW, p.z);
  vec2 g = kerb > 0.5 ? vec2(p.x / 0.915, 0.5) : vec2(p.x + 0.3 * floor((p.z - KZ) / SLAB), p.z - KZ + KW) / SLAB;
  vec2 c = floor(g), fr = abs(fract(g) - 0.5);
  float joint = kerb > 0.5 ? smoothstep(0.494, 0.499, fr.x) : smoothstep(0.487, 0.497, max(fr.x, fr.y));
  float tone = 0.86 + 0.28 * hash21(c + vec2(11.0, kerb * 40.0));
  float mott = fbm(p.xz * 6.0);
  alb = mix(vec3(0.105, 0.105, 0.103), vec3(0.135, 0.135, 0.133), kerb) * tone * (0.8 + 0.4 * mott) * (1.0 - 0.7 * joint);
  water = smoothstep(0.56, 0.70, fbm(p.xz * 0.9 + 21.0) + 0.1 * (mott - 0.5)) * (1.0 - kerb) * uWet;
  alpha = mix(0.24 + 0.12 * mott, 0.035, water);
  alb *= mix(1.0, 0.6, water);
}

// A cheap look at the ground for rays that are already a reflection: lamp, dome, a flat sheen. No further bounce.
vec3 groundLite(vec3 p, int m, vec3 n, vec3 v){
  vec3 alb; float alpha, water;
  if (m == 1) roadMat(p, alb, alpha, water); else if (m == 4) { alb = vec3(0.02); alpha = 0.6; water = 0.0; } else paveMat(p, alb, alpha, water);
  vec3 l; vec3 Li = lampAt(p, l);
  float sh = 1.0;
  if (dot(Li, vec3(1.0)) > 1e-4) sh = shadow(p + n * 0.01, l, length(LAMP - p), 10.0);
  float F = schlick(dot(n, v), 0.022);
  vec3 c = alb * (Li * sh * max(dot(n, l), 0.0) / PI + skyAmb(n) * occl(p, n)) + Li * sh * ggx(n, v, l, max(alpha, 0.08), 0.022);
  float ss = 1.0;
  if (dot(uSunCol, vec3(1.0)) > 1e-4) { ss = shadow(p + n * 0.01, uSunDir, 40.0, 40.0); c += uSunCol * ss * (alb * max(dot(n, uSunDir), 0.0) / PI + ggx(n, v, uSunDir, max(alpha, 0.08), 0.022)); }
  return c + F * mix(0.45, 1.0, water) * sky(reflect(-v, n)) * mix(0.5, 1.0, ss);
}
vec3 lampHaze(vec3 ro, vec3 rd, float tmax, int steps, float xi);
// the surroundings as a mirror on the car sees them: ground or backdrop, the lit air, no objects
vec3 envLite(vec3 p, vec3 r){
  int m; vec3 n; float t = groundHit(p, r, m, n);
  vec3 hn; float edge; float th = hedgeHit(p, r, hn, edge);
  vec3 c;
  if (th < t || m == 0) { c = backdrop(p, r); t = min(th, 60.0); }
  else c = fogged(groundLite(p + r * t, m, n, -r), p, r, t);
  return c + lampHaze(p, r, t, uHazeSteps / 4, rnd2(6).x);
}

// the surroundings as flake paint sees them: no detail, only where the light is. Three heights, for a broad lobe.
vec3 envRough(vec3 p, vec3 r){
  vec3 fl = normalize(vec3(r.x, 0.0, r.z) + vec3(1e-5, 0.0, 0.0));
  vec3 l; vec3 Li = lampAt(vec3(p.x, 0.0, p.z) + fl * 1.5, l);
  // below the horizon the wet road is a dim mirror of the low sky, plus what the lamp and sun leave on it
  vec3 low = sky(normalize(vec3(fl.x, 0.06, fl.z)));
  vec3 dn = low * 0.10 * uWet + (Li * max(l.y, 0.0) + uSunCol * uSunDir.y) * 0.06 / PI + skyAmb(vec3(0.0, 1.0, 0.0)) * 0.05;
  vec3 c = vec3(0.0);
  for (int k = -1; k <= 1; k++) {
    float ey = clamp(r.y + 0.26 * float(k), -1.0, 1.0);
    vec3 up = sky(normalize(vec3(fl.x * sqrt(1.0 - ey * ey), max(ey, 0.02), fl.z * sqrt(1.0 - ey * ey))));
    c += mix(dn + low * 0.6 * uWet * pow(1.0 - clamp(-ey, 0.0, 1.0), 6.0), up, smoothstep(-0.05, 0.05, ey)) * (k == 0 ? 0.5 : 0.25);
  }
  return c;
}
// ---------------------------------------------------------------- the car's surfaces
vec3 carNormal(vec3 p){
  const vec2 e = vec2(0.0025, -0.0025);
  return normalize(e.xyy * sdCar(p + e.xyy) + e.yyx * sdCar(p + e.yyx) + e.yxy * sdCar(p + e.yxy) + e.xxx * sdCar(p + e.xxx));
}
// Through the cabin: the far windows show what is beyond the car; the seats stand against it. Nothing inside is lit.
vec3 throughCabin(vec3 p, vec3 rd){
  float t = 0.02; vec3 q = p;
  float tin = t;
  for (int i = 0; i < 48; i++) {
    q = p + rd * t;
    float dc = sdBody(q);
    if (dc > 0.0) break;
    float ds = sdCabin(q);
    if (ds < 0.004 || i == 47) return vec3(0.0);
    tin = t; t += max(min(-dc, ds) * 0.9, 0.014);
  }
  for (int i = 0; i < 5; i++) { float tm = 0.5 * (tin + t); if (sdBody(p + rd * tm) > 0.0) t = tm; else tin = tm; }   // land on the far skin
  q = p + rd * t;
  if (!glassAt(q, carNormal(q))) return vec3(0.0);
  return 0.36 * envLite(q, rd);                                   // two panes of tinted glass, seen aslant
}
float box2(vec2 p, vec2 c, vec2 h, float r){ vec2 q = abs(p - c) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// lite: for a car seen in the road's reflection (no shadow march, no ground in its own reflections)
vec3 shadeCar(vec3 p, vec3 v, bool lite){
  vec3 n = carNormal(p);
  float az = abs(p.z), u = CL * 0.5 - p.x;
  vec2 sc = sideCoord(p).xy; float ue = sc.x, yq = sc.y;
  float w = halfWidth(u, p.y);
  // which part
  float dBody = sdBody(p), dWheel = sdWheel(p), dMir = sdMirror(p);
  vec3 alb = vec3(0.050, 0.052, 0.054);                        // silver: metal flake under lacquer, little of it diffuse
  float flake = 0.56, alphaB = 0.40, coatF0 = 0.045, alphaC = 0.085;
  bool glass = false;
  if (dWheel < dBody && dWheel < dMir) {
    vec2 wc = vec2(p.x > 0.0 ? XF : XR, RW); vec2 q = p.xy - wc; float rr = length(q);
    if (rr > RIM + 0.004) { alb = vec3(0.012); flake = 0.0; coatF0 = 0.010; alphaC = 0.6; }            // tyre
    else {                                                     // a plain wheel: ten slim spokes, steel, dark between
      float a = atan(q.y, q.x) / (2.0 * PI) * 10.0, sp = abs(fract(a + 0.25) - 0.5) * rr / RIM;
      float spoke = smoothstep(0.17, 0.13, sp) * smoothstep(0.050, 0.062, rr);
      float metal = max(max(spoke, smoothstep(RIM - 0.030, RIM - 0.020, rr)), smoothstep(0.058, 0.048, rr));
      alb = mix(vec3(0.006), vec3(0.07, 0.074, 0.078), metal); flake = 0.22 * metal; alphaB = 0.35; coatF0 = 0.02 * metal; alphaC = 0.3;
    }
  } else if (dMir < dBody) {
    if (n.x < -0.25) { alb = vec3(0.004); flake = 0.0; coatF0 = 0.6; alphaC = 0.02; }   // the mirror glass faces back
  } else {
    float side = smoothstep(0.35, 0.6, abs(n.z));
    float dl = prof(vec2(u, p.y)).y;
    float line = 0.0;
    if (glassAt(p, n)) {                                                                                    // side glass, windscreen, rear window
      glass = true;
      float wip = abs(yq - 0.985 - 0.075 * fract((p.z + 0.64) / 0.66));                                    // wipers at rest
      if (n.x > 0.15 && abs(n.z) <= 0.475 && wip < 0.006 && az < 0.64) { glass = false; alb = vec3(0.008); flake = 0.0; alphaC = 0.4; }
    }
    else if (side > 0.5 && dl < 0.02) { alb = vec3(0.010); flake = 0.0; alphaC = 0.12; }                    // its rubber and the B pillar: black
    else if (ue < 0.72 && n.y < 0.93 && yq < 0.80) {                                                                     // the face
      float t = clamp((az - 0.40) / 0.44, 0.0, 1.0);
      float lampLo = 0.628 + 0.030 * t, lampHi = 0.742 + 0.058 * t;
      bool inLamp = az > 0.385 && yq > lampLo && yq < lampHi && n.y < 0.93 && ue < 0.21 + 0.50 * smoothstep(0.60, 0.86, az) * smoothstep(lampLo, lampHi, yq + 0.03);
      float plate = box2(vec2(p.z, yq), vec2(0.0, 0.49), vec2(0.26, 0.056), 0.008);
      if (inLamp) {                                             // head lamps, unlit: a clear lens over a bright bowl and one dark projector
        float pr = length(vec2(az - 0.565, yq - 0.692));
        float edge = min(min(yq - lampLo, lampHi - yq), az - 0.385);
        alb = vec3(0.20) * (0.88 + 0.24 * step(0.5, fract(az * 42.0))); flake = 0.42; alphaB = 0.30; coatF0 = 0.09; alphaC = 0.035;
        if (pr < 0.036) { alb = vec3(0.012); flake = 0.10 + 0.5 * smoothstep(0.024, 0.034, pr); alphaB = 0.12; }
        if (edge < 0.007) { alb = vec3(0.012); flake = 0.0; }
      } else if (ue < 0.3 && az < 0.375 && yq > 0.655 && yq < 0.698 && n.x > 0.2) {                         // the slot between them
        alb = vec3(0.008) + 0.012 * step(0.5, fract(yq * 80.0)); flake = 0.0; alphaC = 0.3; coatF0 = 0.03;
      } else if (ue < 0.3 && n.x > 0.3 && box2(vec2(az, yq), vec2(0.0, 0.325), vec2(0.50 + 0.25 * (0.385 - yq), 0.058), 0.03) < 0.0) {   // one lower intake
        alb = vec3(0.007) + 0.010 * step(0.6, fract(yq * 36.0)); flake = 0.0; alphaC = 0.4; coatF0 = 0.02;
      } else if (ue < 0.45 && box2(vec2(az, yq), vec2(0.70, 0.335), vec2(0.075, 0.035), 0.02) < 0.0) {       // fog lamp recesses
        alb = vec3(0.008); flake = 0.0; alphaC = 0.3; coatF0 = 0.03;
      } else if (ue < 0.2 && n.x > 0.3 && plate < 0.012) {                                                  // the plate: blank, in a dark surround
        if (plate < 0.0) { alb = vec3(0.46, 0.47, 0.46); flake = 0.0; alphaC = 0.5; coatF0 = 0.015; }
        else { alb = vec3(0.008); flake = 0.0; alphaC = 0.4; }
      } else if (p.y < 0.232) { alb = vec3(0.010); flake = 0.0; alphaC = 0.5; coatF0 = 0.03; }
      else {
        float lw = 0.0045;
        if (n.y > 0.45) line = max(line, smoothstep(lw, lw * 0.4, abs(az - (w - 0.125))) * step(0.16, ue));              // bonnet edges
        line = max(line, smoothstep(lw, lw * 0.4, abs(ue - 0.135 - 0.10 * az * az)) * step(az, 0.40) * step(0.70, yq)); // bonnet front
      }
    }
    else if (ue > 3.62 && n.y < 0.7 && yq < 1.0) {                                                           // the tail
      float t = clamp((az - 0.42) / 0.42, 0.0, 1.0);
      float plate = box2(vec2(p.z, yq), vec2(0.0, 0.625), vec2(0.26, 0.056), 0.008);
      if (az > 0.42 && yq > 0.795 - 0.02 * t && yq < 0.965 && ue > 3.70 + 0.2 * (1.0 - t)) {                 // tail lamps: unlit, smoked, no colour
        alb = vec3(0.022); flake = 0.12; alphaB = 0.2; coatF0 = 0.07; alphaC = 0.04;
      } else if (ue > 3.9 && plate < 0.012) {
        if (plate < 0.0) { alb = vec3(0.46, 0.47, 0.46); flake = 0.0; alphaC = 0.5; coatF0 = 0.015; }
        else { alb = vec3(0.008); flake = 0.0; alphaC = 0.4; }
      } else if (p.y < 0.30) { alb = vec3(0.010); flake = 0.0; alphaC = 0.5; coatF0 = 0.03; }
      else {
        float lw = 0.0045;
        if (side > 0.5) line = max(line, smoothstep(lw, lw * 0.4, abs(ue - 3.69 - 0.3 * max(0.80 - p.y, 0.0))));           // tailgate shut
        line = max(line, smoothstep(lw, lw * 0.4, abs(yq - 0.52)) * step(3.9, ue));                                       // bumper split
      }
    }
    else if (p.y < 0.232 || (az > 0.42 && az < w - 0.02 && length(p.xy - vec2(p.x > 0.0 ? XF : XR, RW)) < RA + 0.004)) { alb = vec3(0.008); flake = 0.0; alphaC = 0.6; coatF0 = 0.02; } // valance, arch liners
    else {
      // shut lines: doors, sill. A line is 7 mm of shadow.
      float lw = 0.0045;
      float doors = min(min(abs(u - 1.25 - 0.30 * max(0.0, 0.55 - p.y)), abs(u - PILLAR_B)), abs(u - 3.27 - 1.1 * max(0.0, 0.70 - p.y) * max(0.0, 0.70 - p.y) * 4.0));
      if (side > 0.5 && p.y > 0.275 && p.y < 0.99) line = max(line, smoothstep(lw, lw * 0.4, doors));
      if (side > 0.5 && u > 1.22 && u < 3.0) line = max(line, smoothstep(lw, lw * 0.4, abs(p.y - 0.275)));
      if (side > 0.5) {                                          // door handles, in the band above the crease
        float h = min(box2(vec2(u, p.y), vec2(2.17, 0.895), vec2(0.07, 0.013), 0.01), box2(vec2(u, p.y), vec2(3.08, 0.91), vec2(0.07, 0.013), 0.01));
        line = max(line, 0.75 * smoothstep(0.003, -0.003, h));
        float flap = abs(length(vec2(u - 3.52, p.y - 0.86)) - 0.075);                                       // the filler flap, kerb side only
        if (p.z < 0.0) line = max(line, smoothstep(lw, lw * 0.4, flap));
      }
      // twelve years: the lacquer has gone dull along the roof edge on the kerb side
      if (p.z < -0.30 && p.y > 1.30 && u > 2.45 && u < 3.25) alphaC = mix(alphaC, 0.20, smoothstep(0.0, 0.12, min(u - 2.45, 3.25 - u)));
    }
    alb *= 1.0 - 0.9 * line; flake *= 1.0 - line; coatF0 *= 1.0 - 0.8 * line;
  }
  if (glass) { alb = vec3(0.002); flake = 0.0; coatF0 = 0.05; alphaC = 0.03; }

  if (uDebug == 1) return n * 0.5 + 0.5;
  if (uDebug == 2) return glass ? vec3(0.0, 0.1, 0.4) : alb + flake * 0.3;
  if (uDebug == 3) return (alb + flake * 0.4) * (0.15 + 0.85 * max(dot(n, normalize(vec3(0.5, 0.7, 0.6))), 0.0)) * occl(p, n);
  float nv = max(dot(n, v), 0.0);
  float ao = lite ? 1.0 : occl(p, n);
  ao *= smoothstep(0.02, 0.32, p.y + 0.25 * max(n.y, -0.2) + 0.12);                 // the road closes in on the sills
  vec3 l; vec3 Li = lampAt(p, l);
  float sh = 1.0;
  if (dot(Li, vec3(1.0)) > 1e-4 && dot(n, l) > 0.0) sh = shadow(p + n * 0.012, l, length(LAMP - p), 14.0);
  Li *= sh;
  vec3 Ls = uSunCol;
  if (dot(Ls, vec3(1.0)) > 1e-4 && dot(n, uSunDir) > 0.0) Ls *= shadow(p + n * 0.012, uSunDir, 30.0, 48.0);
  if (uDebug == 5) return vec3(lum(Li) * ggx(n, v, l, alphaC, coatF0), sh, lum(Li) * 0.1);
  vec3 r = reflect(-v, n);
  if (uDebug == 6) return vec3(lum(Ls) / max(lum(uSunCol), 1e-6), ao, flake * lum(envRough(p, r)) * 4.0);
  vec3 c = alb * (Li * max(dot(n, l), 0.0) / PI + Ls * max(dot(n, uSunDir), 0.0) / PI + skyAmb(n) * ao);
  // flake: a broad metallic lobe under the lacquer
  if (flake > 0.0) c += flake * (Li * ggx(n, v, l, alphaB, 0.6) + Ls * ggx(n, v, uSunDir, alphaB, 0.6) + 0.62 * envRough(p, r) * ao);
  // lacquer or glass: a mirror
  float F = schlick(nv, coatF0);
  vec3 env = lite ? sky(vec3(r.x, abs(r.y), r.z)) * (r.y > 0.0 ? 1.0 : 0.25) : (alphaC > 0.15 ? envRough(p, r) : envLite(p + n * 0.01, r));   // a dull surface mirrors no picture
  float aoS = clamp(ao + 0.35 * (ao + nv) * (ao + nv) - 0.35, 0.0, 1.0);
  if (glass && !lite) c += throughCabin(p - n * 0.01, -v);
  // the lantern is half a metre long: its image in the lacquer is never a point
  c = c * (1.0 - F) + F * env * mix(aoS, 1.0, 0.25) + Li * ggx(n, v, l, max(alphaC, 0.24), coatF0) + Ls * ggx(n, v, uSunDir, max(alphaC, 0.05), coatF0);
  return c * uCarLamp;
}
vec3 shadePost(vec3 p){
  const vec2 e = vec2(0.002, -0.002);
  vec3 n = normalize(e.xyy * sdPost(p + e.xyy) + e.yyx * sdPost(p + e.yyx) + e.yxy * sdPost(p + e.yxy) + e.xxx * sdPost(p + e.xxx));
  vec3 l; vec3 Li = lampAt(p, l);
  vec3 alb = vec3(0.045, 0.047, 0.050);                         // galvanised steel gone grey
  if (p.y < 1.1 && p.y > 0.45 && abs(p.y - 0.75) > 0.24 && p.z > POST.z) alb *= 0.5;                // the seam of the door in the base
  float ss = dot(uSunCol, vec3(1.0)) > 1e-4 ? shadow(p + n * 0.02, uSunDir, 30.0, 48.0) : 1.0;
  return alb * (Li * max(dot(n, l), 0.0) / PI + uSunCol * ss * max(dot(n, uSunDir), 0.0) / PI + skyAmb(n));
}

// the lamp's light scattered toward the eye by the haze between 0 and tmax along the ray
vec3 lampHaze(vec3 ro, vec3 rd, float tmax, int steps, float xi){
  if (uHaze <= 0.0 || steps == 0 || dot(uLampCol, vec3(1.0)) < 1e-4) return vec3(0.0);
  vec3 oc = ro - vec3(LAMP.x, 2.4, LAMP.z); float R = 7.5;                        // the lit air is near the lamp
  float b = dot(oc, rd), c = dot(oc, oc) - R * R, h = b * b - c;
  if (h < 0.0) return vec3(0.0);
  h = sqrt(h);
  float t0 = max(-b - h, 0.0), t1 = min(-b + h, tmax);
  if (t1 <= t0) return vec3(0.0);
  float dt = (t1 - t0) / float(steps); vec3 sum = vec3(0.0);
  gSpill = 0.12;
  for (int i = 0; i < steps; i++) {
    float t = t0 + (float(i) + xi) * dt; vec3 p = ro + rd * t;
    vec3 l; vec3 Li = lampAt(p, l);
    float drift = vnoise3(p * 0.55 + vec3(uT * 0.13, -uT * 0.05, uT * 0.07)) * 0.62 + vnoise3(p * 1.7 + vec3(-uT * 0.20, -uT * 0.10, 9.0 + uT * 0.06)) * 0.38;   // air at about a quarter of a metre a second
    float dens = uHaze * (0.22 + 1.56 * drift) * exp(-max(p.y, 0.0) * 0.06) * smoothstep(R, 0.5 * R, length(p - vec3(LAMP.x, 2.4, LAMP.z)));
    float mu = dot(rd, -l), g = 0.55;
    float phase = (1.0 - g * g) / (4.0 * PI * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
    sum += min(Li, uLampCol * 0.6) * dens * phase * dt;          // the air a hand from the lantern is not allowed to spark
  }
  gSpill = 1.0;
  return sum;
}

// ---------------------------------------------------------------- the ground under a camera ray
vec3 shadeGround(vec3 p, int m, vec3 n, vec3 v, float tView){
  vec3 alb; float alpha, water;
  if (m == 1) roadMat(p, alb, alpha, water); else if (m == 4) { alb = vec3(0.02); alpha = 0.6; water = 0.0; } else paveMat(p, alb, alpha, water);
  if (m == 3) { water = 0.0; alpha = 0.3; }
  // the surface is not flat: a slow swell, and for the mirror ray a facet drawn from the roughness
  vec3 nb = n;
  if (m == 1 || m == 2) nb = normalize(n + 0.012 * vec3(vnoise(p.xz * 2.3) - 0.5, 0.0, vnoise(p.xz * 2.3 + 40.0) - 0.5));
  vec3 l; vec3 Li = lampAt(p, l);
  float sh = 1.0;
  if (dot(Li, vec3(1.0)) > 1e-4) sh = shadow(p + n * 0.01, l, length(LAMP - p), 10.0);
  float ss = 1.0;
  if (dot(uSunCol, vec3(1.0)) > 1e-4) ss = shadow(p + n * 0.01, uSunDir, 40.0, 40.0);
  float ao = occl(p, n);
  vec3 c = alb * (Li * sh * max(dot(nb, l), 0.0) / PI + uSunCol * ss * max(dot(nb, uSunDir), 0.0) / PI + skyAmb(n) * ao);
  float F0 = 0.022;
  float gloss = m == 1 ? mix(0.6, 1.0, water) : 1.0;            // the stones of a wet road shade part of its sheen
  if (uTop == 1) return c;                                      // no glint of the lantern in a plan
  c += (Li * sh * ggx(nb, v, l, max(alpha, 0.03), F0) + uSunCol * ss * ggx(nb, v, uSunDir, max(alpha, 0.03), F0)) * gloss;
  if (m == 4) return c;
  // the mirror ray: a microfacet normal sampled from GGX at this roughness
  vec2 xi = rnd2(3);
  float am = water > 0.5 ? alpha : max(alpha, 0.03);
  float a2 = am * am, ct = sqrt((1.0 - xi.x) / (1.0 + (a2 - 1.0) * xi.x)), st = sqrt(1.0 - ct * ct), ph = 2.0 * PI * xi.y;
  vec3 tx = abs(nb.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0); vec3 bx = normalize(cross(nb, tx)); tx = cross(bx, nb);
  vec3 hv = normalize(tx * st * cos(ph) + bx * st * sin(ph) + nb * ct);
  vec3 r = reflect(-v, hv);
  if (dot(r, n) < 0.02) r = normalize(r - n * (dot(r, n) - 0.02));
  float F = schlick(dot(v, hv), F0) * mix(0.55, 1.0, water);
  int obj; vec3 q = p + n * 0.004;
  float tr = marchObj(q, r, 60.0, uReflSteps, obj);
  vec3 rc;
  if (obj == 1) rc = shadeCar(q + r * tr, -r, true);
  else if (obj == 2) rc = shadePost(q + r * tr);
  else { rc = envLite(q, r); tr = 0.0; }
  if (tr > 0.0) rc += lampHaze(q, r, tr, uHazeSteps / 4, rnd2(5).x);
  float rough = smoothstep(0.07, 0.16, am);                     // a film this rough shows no picture, only where the light is
  if (rough > 0.0) { vec3 r0 = reflect(-v, nb); rc = mix(rc, envRough(p, normalize(vec3(r0.x, max(r0.y, 0.03), r0.z))) * (obj == 1 ? 0.5 : 1.0), rough); F = mix(F, schlick(dot(v, nb), F0) * 0.55, rough); }
  float top = 0.7 * max(lum(uLampCol) / 300.0, 0.0) + 4.0 * lum(uSkyHor + uSkyGlow) + 0.4 * lum(uSunCol);     // no one sample of the mirror may outshine the pool
  rc *= min(1.0, top / max(lum(rc), 1e-6));
  return c * (1.0 - F) + F * rc;
}

vec3 radiance(vec3 ro, vec3 rd){
  int m, obj; vec3 n, hn; float edge;
  float tg = groundHit(ro, rd, m, n), th = hedgeHit(ro, rd, hn, edge);
  float to = marchObj(ro, rd, min(min(tg, th), 400.0), uSteps, obj);
  vec3 c; float t;
  if (uDebug == 4) return vec3(th / 40.0, tg / 40.0, float(obj) * 0.5);
  if (obj == 1) { t = to; c = fogged(shadeCar(ro + rd * t, -rd, false), ro, rd, t); }
  else if (obj == 2) { t = to; c = fogged(shadePost(ro + rd * t), ro, rd, t); }
  else if (th < tg) { t = th; c = backdrop(ro, rd); }
  else if (m != 0) { t = tg; c = fogged(shadeGround(ro + rd * t, m, n, -rd, t), ro, rd, t); }
  else { t = 400.0; c = backdrop(ro, rd); }
  return c + lampHaze(ro, rd, t, uHazeSteps, rnd2(4).x);
}

void main(){
  gPix = ivec2(gl_FragCoord.xy);
  vec2 uv = (vec2(gPix) + rnd2(0)) / uRes;
  vec3 d0 = uFwd + uRight * (uv.x * 2.0 - 1.0) * uTan.x + uUp * (uv.y * 2.0 - 1.0) * uTan.y;   // d0 . fwd = 1
  vec2 lx = rnd2(1); lx = sqrt(lx.x) * vec2(cos(2.0 * PI * lx.y), sin(2.0 * PI * lx.y)) * uAperture;
  vec3 ro = uEye + uRight * lx.x + uUp * lx.y;
  vec3 rd = normalize(uEye + d0 * uFocus - ro);
  vec3 c = radiance(ro, rd);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);            // one bad sample would poison the bloom of the whole frame
  o = vec4(clamp(c, vec3(0.0), vec3(8.0)) * uInvSamples, uInvSamples);
}
`;
