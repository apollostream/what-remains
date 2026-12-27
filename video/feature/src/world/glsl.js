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

export const WORLD_GLSL = (NOISE, prop = null, mainKind = 'picture') => `
${prop ? '#define HAS_PROP 1' : ''}
uniform vec3 uEye, uRight, uUp, uFwd; uniform vec2 uTan;
uniform float uFocus, uAperture, uT;
uniform int uSample, uSeed, uSteps, uShadowSteps, uHazeSteps, uReflSteps;
uniform float uInvSamples;
uniform sampler2D uProf;
uniform vec3 uSkyZen, uSkyHor, uSkyGlow, uGlowDir;          // the dome
uniform vec3 uSunDir, uSunCol, uBounce; uniform float uSunSize;   // low sun (irradiance at normal incidence); the warm light the road sends back up; the sun's radius in radians (soft shadows)
uniform vec3 uLampCol; uniform vec2 uLampCone; uniform float uLampSpill, uLampHead, uLampGlare, uGlow;   // radiant intensity; cos of the outer and inner edge of the beam; the lantern's wide skirt
uniform float uFog, uHaze, uWet, uNear, uSkyline, uTrees, uDapple, uDappleShift, uAureole;                      // uNear: how high the dark houses on the camera's side stand (tan of elevation)
uniform float uCarLamp, uCarFlag;
uniform float uCarGlare, uPool, uStreak, uStreet, uWorn, uSheen, uWisp;   // opt-in, all 0 (uCarGlare, uStreak: 1) in the rigs that do not name them: the lantern's line on the car; the lantern's pool taken up by the road; its streak; the far side of the street; a worn pavement; the car dressed for the first telling
uniform vec4 uFigA0, uFigB0, uFigA1, uFigB1;                             // figures that only cast shadows: (x, z, heading, height; 0 = none), (arm raise, arm azimuth, lean, stride)
uniform vec3 uPropC, uPropH;                                 // the prop's bounding box
${prop && prop.uniforms || ''} uniform int uDebug, uTop;            // uCarLamp: 1; 0 takes the car out of all light (NIGHT, a declared cheat). uTop 1: the plan view of the lot

${NOISE}
const float PI = 3.14159265;
const float CL = ${f(CAR.L)}, HW = ${f(CAR.halfW)}, RW = ${f(CAR.H / 2.3 / 2)}, XF = ${f(CAR.xFront)}, XR = ${f(CAR.xRear)};
const float ZW = ${f(CAR.track)}, TW = ${f(CAR.tyreHalfW)}, RIM = ${f(CAR.rimR)}, RA = RW + 0.05;
const float KZ = ${f(STREET.kerbZ)}, KH = ${f(STREET.kerbH)}, KW = ${f(STREET.kerbW)};
const float HZ = ${f(STREET.hedgeZ)}, HH = ${f(STREET.hedgeH)}, HD = ${f(STREET.hedgeD)}, SLAB = ${f(STREET.slab)};
const vec3 LAMP_K = vec3(${f(LAMP.x)}, ${f(LAMP.headY)}, ${f(LAMP.headZ)}), LAMP_PLAN = vec3(${f(LAMP.x)}, ${f(LAMP.planY)}, ${f(LAMP.headZ)});
#define LAMP (uTop == 1 ? LAMP_PLAN : LAMP_K)
const vec3 POST = vec3(${f(LAMP.x)}, 0.0, ${f(LAMP.postZ)}); const float POST_R = ${f(LAMP.postR)};
const float PILLAR_B = ${f(PILLAR_B)};
const float FZ = 6.4, WZ = 9.2, TZ = 12.0;                    // the far side of the street (uStreet): its kerb, its hedge, its trees (the trees whose shadows dapple() lays on the road)

ivec2 gPix; vec3 gSun;                                    // gSun: this sample's point on the sun's disc (shadow rays go there)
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
const float NSPOKE = 7.0;
float sdWheel(vec3 p){
  vec2 wc = vec2(p.x > 0.0 ? XF : XR, RW), q = p.xy - wc;
  float rr = length(q), tz = abs(p.z) - ZW;
  float tyre = smax(rr - RW, abs(tz) - TW, 0.07);                                   // a round shoulder
  tyre = max(tyre, -(length(vec2(rr - (RIM + 0.030), tz - TW - 0.004)) - 0.012));   // the groove where the wall meets the rim guard
  if (rr > RIM + 0.05 || tz < -0.02) return tyre;                                   // the face of the wheel is worked out only near it
  float cavity = max(rr - (RIM - 0.014), 0.012 - tz);                               // the wheel is a barrel, open to the road side
  float da = (fract(atan(q.y, q.x) / (2.0 * PI) * NSPOKE + 0.5) - 0.5) * 2.0 * PI / NSPOKE;
  float face = 0.088 - 0.030 * smoothstep(0.04, RIM, rr);                           // the spokes fall back from the hub to the rim
  float spoke = max(smax(abs(da) * rr - (0.017 + 0.050 * rr), tz - face, 0.012), rr - RIM + 0.004);
  float hub = smax(rr - 0.058, tz - 0.094, 0.012);
  float disc = max(rr - 0.150, tz - 0.030);                                         // the brake disc behind them
  return min(max(tyre, -cavity), min(min(spoke, hub), disc));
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
float sdBowl(vec3 p){                                        // the lantern's glass: a shallow bowl under the luminaire
  vec3 q = (p - vec3(LAMP.x, LAMP.y + 0.012, LAMP.z - 0.03)) / vec3(0.115, 0.095, 0.26);
  return (length(q) - 1.0) * 0.085;
}
// the same three panes, for a ray leaving the cabin: told by place alone (the normal of the inner skin is not to be trusted)
bool glassFar(vec3 p){
  float az = abs(p.z), u = CL * 0.5 - p.x, w = halfWidth(u, p.y); vec2 sc = sideCoord(p).xy;
  if (az > w - 0.11) return prof(vec2(u, p.y)).y < 0.0 && abs(u - PILLAR_B) > 0.05;
  return (sc.x > 1.115 && sc.x < 1.765 && sc.y > 0.93) || (sc.x > 3.59 && sc.x < 3.865 && sc.y > 0.99);
}
float sdPost(vec3 p){
  float post = max(length(p.xz - POST.xz) - (POST_R - 0.004 * p.y), p.y - (LAMP.y + 0.25));
  float base = max(length(p.xz - POST.xz) - (POST_R + 0.028 + 0.02 * smoothstep(0.25, 0.0, p.y)), p.y - 1.1);     // the base section with its door
  vec3 a = p - vec3(POST.x, LAMP.y + 0.2, 0.0); a.z = a.z - clamp(a.z, POST.z, LAMP.z);          // the arm
  vec3 h = abs(p - vec3(LAMP.x, LAMP.y + 0.10, LAMP.z - 0.05)) - vec3(0.14, 0.035, 0.32);        // the luminaire
  return min(min(min(min(post, base), length(a) - 0.035), length(max(h, 0.0)) - 0.03), sdBowl(p));
}

// A standing figure, for its shadow only (no figure is ever seen): legs with knees and feet, hips, a waist, a chest,
// square shoulders, a neck, a head, two arms with elbows.
// One arm can be raised (b.x: 0 hanging, 1 level) toward b.y (radians from that arm's own side, round to the front).
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r; }
float sdFigure(vec3 p, vec4 a, vec4 b){
  vec3 q = p - vec3(a.x, 0.0, a.y); float c = cos(a.z), s = sin(a.z);
  q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z) / (a.w / 1.75);            // x: its right, z: its front; scaled to its height
  float mir = step(1.5, b.x); b.x -= 2.0 * mir; q.x *= 1.0 - 2.0 * mir;             // left: true (arm + 2): the figure mirrored, so the other arm is the one that rises
  q.z -= b.z * 0.25 * max(q.y - 0.9, 0.0);                                          // lean
  float st = 0.5 * b.w, bend = 0.03 + 0.16 * abs(st);                               // stride: the feet apart along its front; a walking knee leads
  // legs: thigh, shin and a foot each, so that the shadow has knees and stands on something
  vec3 hR = vec3(0.100, 0.90, 0.0), hL = vec3(-0.100, 0.90, 0.0), aR = vec3(0.120, 0.075, st), aL = vec3(-0.120, 0.075, -st);
  vec3 kR = 0.5 * (hR + aR) + vec3(0.0, 0.0, bend), kL = 0.5 * (hL + aL) + vec3(0.0, 0.0, bend);
  float d = min(min(sdCap(q, hR, kR, 0.076), sdCap(q, kR, aR, 0.056)), min(sdCap(q, hL, kL, 0.076), sdCap(q, kL, aL, 0.056)));
  d = min(d, min(sdCap(q, aR - vec3(0.0, 0.03, 0.03), aR + vec3(0.0, -0.035, 0.17), 0.042), sdCap(q, aL - vec3(0.0, 0.03, 0.03), aL + vec3(0.0, -0.035, 0.17), 0.042)));
  // trunk: hips, a waist, a chest, square shoulders
  d = smin(d, sdCap(vec3(q.x * 0.86, q.y, q.z * 1.15), vec3(0.0, 0.95, 0.0), vec3(0.0, 1.03, 0.0), 0.140), 0.03);     // hips
  d = smin(d, sdCap(vec3(q.x * 0.95, q.y, q.z * 1.20), vec3(0.0, 1.10, 0.0), vec3(0.0, 1.18, 0.0), 0.118), 0.05);     // a waist
  d = smin(d, sdCap(vec3(q.x * 0.90, q.y, q.z * 1.20), vec3(0.0, 1.25, 0.0), vec3(0.0, 1.33, 0.0), 0.150), 0.06);     // a chest
  d = smin(d, min(sdCap(q, vec3(0.0, 1.455, 0.0), vec3(0.185, 1.405, 0.0), 0.052), sdCap(q, vec3(0.0, 1.455, 0.0), vec3(-0.185, 1.405, 0.0), 0.052)), 0.04);   // shoulders that fall from the neck
  d = min(d, sdCap(q, vec3(0.0, 1.46, 0.0), vec3(0.0, 1.57, 0.01), 0.043));         // neck
  vec3 hd = (q - vec3(0.0, 1.655, 0.015)) / vec3(0.088, 0.112, 0.100);              // head: longer than it is wide
  d = min(d, (length(hd) - 1.0) * 0.088);
  // the left arm hangs a little clear of the hip, bent at the elbow; the right can be raised (b.x) toward b.y
  d = min(d, min(sdCap(q, vec3(-0.215, 1.40, 0.0), vec3(-0.300, 1.12, -0.01), 0.046), sdCap(q, vec3(-0.300, 1.12, -0.01), vec3(-0.300, 0.86, 0.06), 0.040)));
  d = min(d, length(q - vec3(-0.300, 0.80, 0.07)) - 0.048);                          // its hand
  vec3 sh = vec3(0.215, 1.40, 0.0);
  float ph = b.x * 1.75; vec3 out_ = vec3(cos(b.y), 0.0, sin(b.y));
  vec3 hand = sh + 0.60 * (out_ * sin(ph) - vec3(0.0, 1.0, 0.0) * cos(ph)) + vec3(0.075, 0.0, 0.04) * (1.0 - b.x);
  vec3 el = mix(sh, hand, 0.47) + vec3(0.0, -0.045 * sin(ph), -0.01);                             // an arm held out to be shaken is nearly straight
  d = min(d, min(sdCap(q, sh, el, 0.046), sdCap(q, el, hand, 0.040)));
  d = min(d, length(q - hand) - 0.050);                                              // the hand
  return d * (a.w / 1.75) * 0.9;                                                     // the scaled parts are not exact distances: step short
}
#ifdef HAS_PROP
${prop ? prop.sdf : ''}
${prop ? prop.surface : ''}
#endif
// ray against an axis-aligned box: (near, far), far < near when missed
vec2 boxSpan(vec3 ro, vec3 rd, vec3 c, vec3 h){
  vec3 inv = 1.0 / (rd + vec3(equal(rd, vec3(0.0))) * 1e-9), t0 = (c - h - ro) * inv, t1 = (c + h - ro) * inv;
  vec3 a = min(t0, t1), b = max(t0, t1);
  return vec2(max(max(a.x, a.y), max(a.z, 0.0)), min(b.x, min(b.y, b.z)));
}
const vec3 CAR_C = vec3(0.0, 0.72, 0.0), CAR_H = vec3(2.12, 0.76, 1.08);
const vec3 POST_C = vec3(${f(LAMP.x)}, ${f((LAMP.headY + 0.4) / 2)}, ${f((LAMP.postZ + LAMP.headZ) / 2 - 0.1)}), POST_H = vec3(0.2, ${f((LAMP.headY + 0.4) / 2 + 0.05)}, ${f((LAMP.headZ - LAMP.postZ) / 2 + 0.45)});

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
#ifdef HAS_PROP
  s = boxSpan(ro, rd, uPropC, uPropH);
  if (s.x < s.y && s.x < best) {
    float t = s.x;
    for (int i = 0; i < 96; i++) {
      float d = sdProp(ro + rd * t);
      if (d < 0.0002 * (1.0 + t)) { if (t < best) { best = t; obj = 3; } break; }
      t += d * 0.9;
      if (t > s.y || t > best) break;
    }
  }
#endif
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
    float t = max(s.x, 0.02), end = min(s.y, tmax), ph = 1e9;
    for (int i = 0; i < uShadowSteps && t < end; i++) {
      float d = sdCar(ro + rd * t);
      if (d < 0.0005) { res = 0.0; break; }
      float y = d * d / (2.0 * ph), dd = sqrt(max(d * d - y * y, 0.0));          // the nearest the ray came between this step and the last: no bands in the soft edge
      res = min(res, k * dd / max(t - y, 1e-3));
      ph = d;
      if (res < 0.004) break;
      t += clamp(d * 0.8, 0.006, 0.35);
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
  for (int f = 0; f < 2; f++) {
    vec4 fa = f == 0 ? uFigA0 : uFigA1, fb = f == 0 ? uFigB0 : uFigB1;
    if (fa.w <= 0.0) continue;
    vec2 fs = boxSpan(ro, rd, vec3(fa.x, 0.95, fa.y), vec3(1.0, 1.0, 1.0));
    if (fs.x < fs.y && fs.x < tmax) {
      float t = max(fs.x, 0.02), end = min(fs.y, tmax);
      for (int i = 0; i < 40 && t < end; i++) {
        float d = sdFigure(ro + rd * t, fa, fb);
        res = min(res, k * d / t);
        if (res < 0.004) break;
        t += clamp(d, 0.012, 0.3);
      }
    }
  }
#ifdef HAS_PROP
  s = boxSpan(ro, rd, uPropC, uPropH);
  if (s.x < s.y && s.x < tmax) {
    float t = max(s.x, 0.004), end = min(s.y, tmax);
    for (int i = 0; i < 40 && t < end; i++) {
      float d = sdProp(ro + rd * t);
      res = min(res, k * d / t);
      if (res < 0.004) break;
      t += clamp(d, 0.003, 0.1);
    }
  }
#endif
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}
// One row of avenue trees (uStreet), x along the row, y up: a trunk every 7.3 m and a crown on it, round, ragged at
// its edge, with sky in it toward the rim. Returns (trunk, crown, thin): thin is the rim of the crown, where leaves are few.
vec3 treeAt(float x, float y, float sway, float wide, out vec2 dd){     // wide: a crown is a ball, not a card: seen along the row it keeps its width (1 / sine of the angle to the row)
  float cell = floor(x / 7.3); vec3 r = vec3(0.0); dd = vec2(0.0);
  vec2 qr = mat2(0.80, 0.60, -0.60, 0.80) * vec2(x / wide, y);
  float n1 = fbm2o(qr * 0.42 + 5.0), n2 = vnoise(qr * 1.9 + 9.0);                 // two octaves and one: a row seen along its length must not turn to streaks
  for (int k = -1; k <= 1; k++) {
    float c = cell + float(k), h1 = hash11(c + 40.0), h2 = hash11(c + 71.0);
    float cx = (c + 0.5 + 0.25 * (h1 - 0.5)) * 7.3;
    vec2 d = vec2(x - cx - sway * max(y - 3.0, 0.0) * 0.25, y - (5.9 + 1.4 * h2)) / vec2((3.2 + 1.2 * h2) * wide, 2.9 + 0.9 * h1);
    float rr = length(d) + 0.55 * (n1 - 0.5) + 0.16 * (n2 - 0.5);
    float crown = smoothstep(1.0, 0.90, rr) * (1.0 - 0.8 * smoothstep(0.62, 0.74, n2 + 0.2 * rr) * smoothstep(0.70, 1.0, rr));
    if (crown > r.y) { r.y = crown; dd = d; }
    r.z = max(r.z, crown * smoothstep(0.60, 0.98, rr));
    if (k == 0) r.x = smoothstep(0.20, 0.12, abs(x - cx) / wide + 0.02 * (vnoise(vec2(y * 2.0, c)) - 0.5)) * smoothstep(6.0, 5.0, y);
  }
  return r;
}
// The low sun comes through the trees and gardens across the road (never in frame): trunks, and crowns with gaps.
// 1 where a ray of sun gets through. The pattern lies long across the road and moves a little, as leaves do.
float dapple(vec3 p){
  if (uDapple <= 0.0 || gSun.z < 0.05) return 1.0;
  vec3 q = p + gSun * ((12.0 - p.z) / gSun.z);
  float x = q.x + uDappleShift, sway = 0.10 * sin(uT * 0.8 + x * 0.6) + 0.05 * sin(uT * 1.9 + x * 2.3);
  if (uStreet > 0.0) { vec2 dd; vec3 tr = treeAt(x, q.y, sway, 1.0, dd); return 1.0 - uDapple * clamp(max(tr.x, tr.y), 0.0, 1.0); }      // the trees that are seen are the trees that shade
  float cell = floor(x / 7.3), tx = (fract(x / 7.3) - 0.5 - 0.25 * (hash11(cell + 40.0) - 0.5)) * 7.3;
  float trunk = smoothstep(0.20, 0.12, abs(tx)) * smoothstep(5.5, 4.5, q.y);
  float top = 7.5 + 3.0 * vnoise(vec2(x * 0.15, 1.0));
  vec2 g = vec2(x * 0.20 + sway, q.y * 0.34) + 13.0;
  float dens = 0.55 * vnoise(g) + 0.28 * vnoise(g * 2.3 + 7.0) + 0.17 * vnoise(g * 5.9 + 3.0);
  float crown = smoothstep(0.57, 0.67, dens) * smoothstep(2.0, 3.0, q.y) * smoothstep(top, top - 2.0, q.y);
  return 1.0 - uDapple * clamp(max(trunk, crown), 0.0, 1.0);
}
float shadow(vec3 ro, vec3 rd, float tmax, float k);
float sunShadeK(vec3 p, float tmax, float k){ float d = dapple(p); return d > 0.004 ? d * shadow(p, gSun, tmax, k) : 0.0; }
float sunShade(vec3 p, float tmax){ return sunShadeK(p, tmax, 72.0); }
float occl(vec3 p, vec3 n){                                  // how much of the sky a point sees past the car
  if (length(max(abs(p - CAR_C) - CAR_H, 0.0)) > 0.8) return 1.0;
  float o = 0.0, sca = 1.0;
  for (int i = 0; i < 6; i++) {
    float h = 0.015 + 0.105 * float(i);
    float dd = sdCar(p + n * h);
#ifdef HAS_PROP
    if (all(lessThan(abs(p - uPropC), uPropH + 0.25))) dd = min(dd, sdProp(p + n * h));
#endif
    o += max(h - dd, 0.0) * sca; sca *= 0.82;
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
  c *= 1.0 + uAureole * pow(0.5 + 0.5 * dot(d, uSunDir), 3.0);                     // the whole sky is brighter toward a low sun
  if (uStreet > 0.0) {                                        // the last hour: the air lies bright and warm along the horizon on the sun's side, and the sky deepens quickly above it
    float band = exp(-e * 9.0);
    c *= 1.0 + uStreet * (1.5 * band - 0.40 * (1.0 - exp(-e * 5.0)));
    c = mix(c, lum(c) * uSkyGlow / max(lum(uSkyGlow), 1e-6), uStreet * 0.75 * az * az * band);
  }
  c += uSunCol * (0.05 * pow(s, 24.0) + 0.012 * pow(s, 3.0));                      // the sun's glow; its disc is the specular term
  float azn = atan(d.x, d.z), roofs = 0.55 + 0.9 * vnoise(vec2(azn * 5.0, 3.0)) + 0.35 * vnoise(vec2(azn * 17.0, 8.0));          // gardens and trees across the road: a soft, uneven line
  float nr = max(uNear, 1e-3) * mix(1.0, roofs, uSkyline), wall = (1.0 - smoothstep(nr * mix(0.88, 0.75, uSkyline), nr * mix(1.12, 1.25, uSkyline), d.y / hl)) * smoothstep(0.05, 0.30, d.z / hl) * step(2e-3, uNear);
  return c * (1.0 - 0.94 * wall);
}
vec3 skyAmb(vec3 n){                                         // the dome's light on a surface facing n, over pi
  vec3 up = uSkyZen * 0.5 + uSkyHor * 0.42 + uSkyGlow * (0.10 + 0.22 * max(dot(n, uGlowDir), 0.0));
  return mix(up * 0.05, up, 0.5 + 0.5 * n.y) * (1.0 - 0.6 * min(uNear * 2.5, 1.0) * max(n.z, 0.0) * (1.0 - max(n.y, 0.0))) + uBounce * (0.5 - 0.5 * n.y);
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
float hedgeTop(float x){
  float h = HH + 0.11 * (vnoise(vec2(x * 0.23, 3.0)) - 0.5) + 0.06 * (vnoise(vec2(x * 1.1, 9.0)) - 0.5) + 0.05 * (vnoise(vec2(x * 2.6, 7.0)) - 0.5);
  if (uStreet > 0.0) h += uStreet * (0.20 * (vnoise(vec2(x * 0.71, 21.0)) - 0.5) + 0.10 * (vnoise(vec2(x * 5.3, 13.0)) - 0.5) + 0.07 * (vnoise(vec2(x * 13.0, 17.0)) - 0.5));   // a hedge nobody has cut this year: shoots and gaps
  return h;
}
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
    // From a lens low on the road the hedge's shoulder is turned up to the sky and the lamp (the clipped top catching
    // light). From a crane (the lens over 3 m up: the lift, the lot) that same turned-up band, with dark ground behind
    // it, was a pale drawn line along every street; there it is let go, evenly between 3 and 6 m. Under 3 m nothing changes.
    // (A branch of its own, so that the low lens runs the very statement it always ran: Shot K's bits do not change.)
    if (t > 0.0 && p.y < top) { tb = t; edge = smoothstep(0.0, 0.10, top - p.y); n = normalize(vec3(0.0, 0.9 * smoothstep(0.45, 0.0, top - p.y), 1.0)); }
    if (uEye.y > 3.0 && t > 0.0 && p.y < top) { float hi = smoothstep(3.0, 6.0, uEye.y);
      edge = smoothstep(0.0, 0.10 + 0.25 * hi, top - p.y); n = normalize(vec3(0.0, 0.9 * smoothstep(0.45, 0.0, top - p.y) * (1.0 - hi), 1.0)); }
  }
  if (uStreet > 0.0 && rd.z > 1e-6) {                         // the hedge across the road, a little taller
    float t = (WZ - ro.z) / rd.z; vec3 p = ro + rd * t; float top = hedgeTop(p.x + 57.0) + 0.30;
    if (t > 0.0 && p.y < top) { tb = t; edge = smoothstep(0.0, 0.10, top - p.y) * uStreet; n = normalize(vec3(0.0, 0.9 * smoothstep(0.45, 0.0, top - p.y), -1.0)); }
  }
  return tb;
}
vec3 hedgeCol(vec3 p, vec3 n){
  vec2 q = p.xy * vec2(1.0, 1.25);
  float clump = fbm2o(q * 1.15 + 4.0), mass = vnoise(q * 0.45 + 31.0);
  float body = 0.62 + 0.55 * clump * mass + 0.25 * mass;                            // a few large soft clumps
  vec3 alb = vec3(0.058, 0.059, 0.057) * body;
  vec3 nn = normalize(n + vec3(0.0, 0.35, 0.0) + 1.1 * vec3(clump - 0.5, mass - 0.5, 0.0));
  if (uStreet > 0.0) {                                        // leaves: each takes the low sun or misses it
    vec2 lq = mat2(0.80, 0.60, -0.60, 0.80) * p.xy * 9.0; float lf = fbm(lq + 2.0), lg = vnoise(lq * 3.1 + 40.0);
    nn = normalize(nn + uStreet * 1.6 * vec3(lf - 0.5, 0.6 * (lg - 0.5), 0.0));
    alb *= 1.0 + uStreet * (0.9 * (lg - 0.4) + 0.5 * (lf - 0.5)) - uStreet * 0.45 * smoothstep(0.5, 0.0, p.y);   // and the foot of the hedge is deep
  }
  vec3 l; vec3 Li = lampAt(p, l);
  vec3 Ls = uSunCol;
  if (dot(Ls, vec3(1.0)) > 1e-4) Ls *= sunShade(p + n * 0.02, 40.0);       // the car's long shadow climbs the hedge
  if (dot(Li, vec3(1.0)) > 1e-4) Li *= shadow(p + n * 0.02, l, length(LAMP - p), 10.0);
  return alb * (Li * max(dot(nn, l), 0.0) / PI + Ls * max(dot(nn, uSunDir), 0.0) / PI + skyAmb(nn) * smoothstep(-0.2, 0.9, p.y / HH));
}
// A row of trees on the plane z = pz, seen (uStreet). At pz = TZ they are the very trunks and crowns whose shadows
// dapple() lays on the road. front 0: against the low sun, so the bodies are dark and the thin edge of every mass
// burns. front 1: taking the sun full on, each clump lit on its sunward shoulder. air: how much of the row is haze.
vec3 treeRow(vec3 ro, vec3 rd, vec3 s, float pz, float off, float air, float front){
  float tt = (pz - ro.z) / rd.z; vec3 q = ro + rd * tt;
  float x = q.x + uDappleShift + off, sway = 0.10 * sin(uT * 0.8 + x * 0.6) + 0.05 * sin(uT * 1.9 + x * 2.3);
  vec2 dd; vec3 tr = treeAt(x, q.y, sway, 1.0 / max(abs(rd.z) / length(rd.xz), 0.14), dd);      // seen along the row the crowns close into one canopy
  float cover = clamp(max(tr.x, tr.y), 0.0, 1.0);
  if (cover <= 0.0) return s;
  float toSun = pow(max(dot(rd, uSunDir), 0.0), 2.0);
  // front-lit: a crown is a ball of leaves, bright on the shoulder it turns to the sun, deep underneath, with a little of both everywhere
  float ball = clamp(0.55 + 0.30 * dd.x * sign(uSunDir.x) + 0.16 * dd.y, 0.0, 1.0);
  float clump = 0.70 + 0.7 * (vnoise(vec2(x, q.y) * 1.3 + 3.0) - 0.5) + 0.5 * (vnoise(vec2(x, q.y) * 3.9) - 0.5);                // leaves in masses, not a cloud's one shoulder
  vec3 sunOn = uSunCol * mix(0.012 + 0.75 * tr.z * (0.25 + toSun) * (1.0 - tr.x), max(abs(uSunDir.z), 0.3) * (0.06 + 0.94 * ball * ball) * clump * (1.0 - 0.6 * tr.x), front) / PI;
  vec3 lit = vec3(0.066, 0.072, 0.060) * mix(1.0, 1.7, front) * (0.8 * skyAmb(vec3(0.0, 0.3, front > 0.5 ? 1.0 : -1.0)) + sunOn);
  return mix(s, mix(lit, s, 1.0 - (1.0 - air) * exp(-0.006 * tt)), cover * uStreet);
}
// what a ray sees when it meets no object and no ground: the hedge or the sky
vec3 backdrop(vec3 ro, vec3 rd){
  vec3 n; float edge; float t = hedgeHit(ro, rd, n, edge);
  vec3 s = sky(rd);
  if (uStreet > 0.0 && rd.z > 1e-4 && uTop == 0) { s = treeRow(ro, rd, s, 27.0, 41.3, 0.55, 0.0); s = treeRow(ro, rd, s, TZ, 0.0, 0.10, 0.0); }
  if (rd.z < -1e-4 && uTop == 0 && uTrees < 1.0) {            // beyond the field a bank of mist: no tips, no edge
    float tt = (-34.0 - ro.z) / rd.z; vec3 q = ro + rd * tt;
    float top = 4.6 + 1.6 * (vnoise(vec2(q.x * 0.02, 1.0)) - 0.5);
    float k = 0.8 * smoothstep(-2.0, 4.5, top - q.y);
    s = mix(s, mix(fogged(skyAmb(vec3(0.0, 0.3, 1.0)) * 0.05, ro, rd, tt), fogCol(rd), 0.65), k * (1.0 - uTrees));
  }
  if (rd.z < -1e-4 && uTrees > 0.0) {                         // a line of trees across the field, taking the low sun full on
    float tt = (-30.0 - ro.z) / rd.z; vec3 q = ro + rd * tt;
    float crown = vnoise(vec2(q.x * 0.11, 5.0)), top = 5.0 + 9.0 * crown * crown + 1.6 * vnoise(vec2(q.x * 0.45, 2.0)) + 0.7 * vnoise(vec2(q.x * 1.7, 8.0));
    vec2 qr = mat2(0.80, 0.60, -0.60, 0.80) * q.xy;                 // turned off the lattice, so that leaves do not come in squares
    float leaf = fbm(qr * vec2(0.55, 0.7) + 3.0), fine = 0.5 * fbm(qr * 1.9 + 11.0) + 0.5 * fbm(qr.yx * 4.3 + 5.0);
    float cover = smoothstep(-0.6, 2.4, top - q.y - 2.4 * (leaf - 0.5)) * smoothstep(0.18, 0.40, leaf + 0.6 * smoothstep(0.5, 4.0, top - q.y));
    float sunny = smoothstep(0.30, 0.75, leaf + 0.25 * (fine - 0.5) + 0.25 * smoothstep(3.0, 0.0, top - q.y));        // the crowns' outsides take the sun; their insides are deep
    vec3 lit = vec3(0.085, 0.070, 0.056) * (0.6 + 0.8 * fine) * (uSunCol * max(uSunDir.z, 0.0) * sunny * sunny / PI + 0.6 * skyAmb(vec3(0.0, 0.4, 1.0)));
    s = mix(s, fogged(lit, ro, rd, tt), cover * uTrees * (1.0 - uStreet));
  }
  if (uStreet > 0.0 && rd.z < -1e-4 && uTop == 0) { s = treeRow(ro, rd, s, -62.0, 17.0, 0.72, 1.0); s = treeRow(ro, rd, s, -34.0, 83.0, 0.38, 1.0); }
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
  alb = mix(vec3(0.058, 0.059, 0.061) * (0.85 + 0.3 * fine) * (0.9 + 0.2 * agg) * mix(2.4, 1.0, uWet) * (1.0 + 0.35 * damp), vec3(0.022, 0.023, 0.024), water);
  if (uStreet > 0.0 && p.z > FZ - 0.07) {                     // the other kerb and its pavement, drawn on the flat: a dark gutter, a pale kerb stone, slabs
    vec2 g = vec2(p.x + 0.37 * SLAB * floor((p.z - FZ) / SLAB), p.z - FZ) / SLAB, fr = abs(fract(g) - 0.5);
    float kb = step(p.z, FZ + KW), joint = smoothstep(0.480, 0.497, max(fr.x, fr.y)) * (1.0 - kb);
    vec3 st = mix(vec3(0.105, 0.105, 0.103), vec3(0.135, 0.135, 0.133), kb) * (0.8 + 0.4 * fine) * (1.0 - 0.7 * joint) * mix(1.8, 1.0, uWet);
    st *= 1.0 - 0.75 * smoothstep(0.0, -0.07, p.z - FZ) - 0.55 * smoothstep(0.05, 0.0, p.z - FZ);                    // the kerb's face is turned from the sun
    alb = mix(alb, st, uStreet); alpha = mix(alpha, 0.30, uStreet); water *= 1.0 - uStreet;
  }
}
void paveMat(vec3 p, out vec3 alb, out float alpha, out float water){
  float kerb = step(KZ - KW, p.z);
  vec2 g = kerb > 0.5 ? vec2(p.x / 0.915, 0.5) : vec2(p.x + 0.37 * SLAB * floor((p.z - KZ + KW) / SLAB), p.z - KZ + KW) / SLAB;   // each course of slabs set off from the last
  vec2 c = floor(g), fr = abs(fract(g) - 0.5);
  float joint = kerb > 0.5 ? smoothstep(0.494, 0.499, fr.x) : smoothstep(0.487, 0.497, max(fr.x, fr.y));
  float tone = 0.86 + 0.28 * hash21(c + vec2(11.0, kerb * 40.0));
  float mott = fbm(p.xz * 6.0);
  alb = mix(vec3(0.105, 0.105, 0.103), vec3(0.135, 0.135, 0.133), kerb) * tone * (0.8 + 0.4 * mott) * (1.0 - 0.7 * joint) * mix(1.8, 1.0, uWet);   // dry stone is paler
  water = smoothstep(0.56, 0.70, fbm(p.xz * 0.9 + 21.0) + 0.1 * (mott - 0.5)) * (1.0 - kerb) * uWet * (1.0 - 0.9 * uWorn);     // a worn pavement drains: it dries before the road does
  alpha = mix(0.24 + 0.12 * mott, 0.035, water);
  alb *= mix(1.0, 0.6, water);
  if (uWorn > 0.0 && kerb < 0.5) {                            // thirty years of feet: joints that have opened, corners gone, grit, a few dead leaves
    float h1 = hash21(c + 5.0), h2 = hash21(c + 9.0);
    float open = smoothstep(0.487 - 0.014 * h1, 0.497, max(fr.x, fr.y) + 0.006 * (vnoise(p.xz * 14.0) - 0.5));
    float chip = step(0.55, h2) * smoothstep(0.065 + 0.07 * h1, 0.0, length(0.5 - fr) + 0.02 * (vnoise(p.xz * 23.0) - 0.5));
    float stain = smoothstep(0.42, 0.5, max(fr.x, fr.y)) * (0.5 + 0.5 * vnoise(p.xz * 3.0 + 9.0));
    float grit = smoothstep(0.80, 0.86, vnoise(p.xz * 170.0)) * smoothstep(0.35, 0.65, vnoise(p.xz * 2.1 + 5.0));
    alb *= 1.0 - uWorn * (0.7 * max(open, chip) * (1.0 - joint) + 0.16 * stain + 0.45 * grit);
    alb *= 1.0 + uWorn * 0.22 * (vnoise(p.xz * 0.9 + 70.0) - 0.5);                                   // and no two slabs weathered alike
    vec2 lc = floor(p.xz / 0.43), lp = p.xz - (lc + 0.25 + 0.5 * vec2(hash21(lc + 1.0), hash21(lc + 2.0))) * 0.43;
    if (hash21(lc + 3.0) > 0.80) {
      float a = 6.2832 * hash21(lc + 4.0); vec2 ax = vec2(cos(a), sin(a));
      vec2 sdw = lp + normalize(uSunDir.xz + vec2(1e-5, 0.0)) * 0.022;                                // its shadow lies away from the sun
      float lf = smoothstep(1.0, 0.8, length(vec2(dot(lp, ax) / 0.026, dot(lp, vec2(-ax.y, ax.x)) / 0.013)));
      float ls = smoothstep(1.0, 0.55, length(vec2(dot(sdw, ax) / 0.029, dot(sdw, vec2(-ax.y, ax.x)) / 0.016)));
      alb *= 1.0 - uWorn * 0.6 * ls * (1.0 - lf);
      alb = mix(alb, vec3(0.115, 0.108, 0.096) * (0.7 + 0.6 * hash21(lc + 6.0)), lf * uWorn);
    }
  }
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
  if (dot(uSunCol, vec3(1.0)) > 1e-4) { ss = sunShade(p + n * 0.01, 40.0); c += uSunCol * ss * (alb * max(dot(n, uSunDir), 0.0) / PI + ggx(n, v, uSunDir, max(alpha, 0.08), 0.022)); }
  return c + F * mix(0.45, 0.7, water) * sky(reflect(-v, n)) * mix(0.5, 1.0, ss);
}
vec3 lampHaze(vec3 ro, vec3 rd, float tmax, int steps, float xi);
vec3 shadeProp(vec3 p, vec3 v);
// the surroundings as a mirror on the car sees them: ground or backdrop, the lit air, no objects
vec3 envLite(vec3 p, vec3 r){
#ifdef HAS_PROP
  vec2 ps = boxSpan(p, r, uPropC, uPropH);                      // a thing laid on the car is seen in its lacquer
  if (ps.x < ps.y) {
    float tp = ps.x;
    for (int i = 0; i < 40; i++) {
      float d = sdProp(p + r * tp);
      if (d < 0.0006) return shadeProp(p + r * tp, -r);
      tp += d;
      if (tp > ps.y) break;
    }
  }
#endif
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
  const vec2 e = vec2(0.0045, -0.0045);
  return normalize(e.xyy * sdCar(p + e.xyy) + e.yyx * sdCar(p + e.yyx) + e.yxy * sdCar(p + e.yxy) + e.xxx * sdCar(p + e.xxx));
}
// Through the cabin: the far windows show what is beyond the car; the seats stand against it. Nothing inside is lit.
vec3 trim(vec3 q){ return 0.6 * vec3(0.030, 0.028, 0.027) * (0.25 * skyAmb(vec3(0.0, 1.0, 0.0)) + uSunCol * 0.025); }   // cloth and trim, in whatever comes through the glass
vec3 throughCabin(vec3 p, vec3 rd){
  float t = 0.02; vec3 q = p;
  float tin = t;
  for (int i = 0; i < 56; i++) {
    q = p + rd * t;
    float dc = sdBody(q);
    if (dc > 0.0) break;
    float ds = sdCabin(q);
    if (ds < 0.004 || i == 55) return trim(q);
    tin = t; t += max(min(-dc, ds) * 0.9, 0.016);
  }
  for (int i = 0; i < 5; i++) { float tm = 0.5 * (tin + t); if (sdBody(p + rd * tm) > 0.0) t = tm; else tin = tm; }   // land on the far skin
  q = p + rd * t;
  if (sdCabin(q) < 0.012 || !glassFar(q)) return trim(q);                  // the inside of a panel: the same dark trim, so no edge shows where the march gave up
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
  vec3 alb = vec3(0.095, 0.096, 0.099);                        // steel grey: what the flakes scatter every way
  float flake = 0.10, alphaB = 0.26, coatF0 = 0.05, alphaC = 0.085, catchK = 0.0;
  bool glass = false;
  if (dWheel < dBody && dWheel < dMir) {
    vec2 wc = vec2(p.x > 0.0 ? XF : XR, RW); vec2 q = p.xy - wc; float rr = length(q);
    float tz = az - ZW;
    if (rr > RIM + 0.002) {                                    // tyre: black rubber, a ring of raised lettering on the wall
      alb = vec3(0.011) * (1.0 + 0.5 * smoothstep(0.012, 0.006, abs(rr - (RIM + 0.055))) * step(0.45, vnoise(vec2(atan(q.y, q.x) * 26.0, 3.0))));
      flake = 0.0; coatF0 = 0.012; alphaC = 0.45;
    } else if (tz < 0.034 && rr < 0.152) { alb = vec3(0.05); flake = 0.35 * (0.8 + 0.4 * vnoise(vec2(rr * 400.0, 1.0))); alphaB = 0.25; coatF0 = 0.0; alphaC = 0.4; }   // the disc, turned steel
    else if (tz < 0.02) { alb = vec3(0.006); flake = 0.0; coatF0 = 0.01; alphaC = 0.6; }                                // the barrel behind the spokes
    else { alb = vec3(0.05, 0.052, 0.055) * mix(1.0, 0.32, uSheen); flake = mix(0.50, 0.07, uSheen); alphaB = 0.24; coatF0 = 0.04; alphaC = 0.06;                 // alloy, lacquered (uSheen: gunmetal, so that a wheel in the sun is a glint on its rim and no more)
      if (rr < 0.022) { alb = vec3(0.01); flake = 0.0; }                                                               // the cap's badge
      else if (rr < 0.058 && abs(length(vec2(abs(fract(atan(q.y, q.x) / (2.0 * PI) * 4.0) - 0.5) * 2.0 * PI / 4.0 * rr, rr - 0.041)) ) < 0.007) { alb = vec3(0.01); flake = 0.1; }   // four bolts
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
      float lampLo = 0.612 + 0.050 * t - 0.03 * t * t, lampHi = 0.752 + 0.070 * t;
      bool inLamp = az > 0.36 && yq > lampLo && yq < lampHi && n.y < 0.93 && ue < 0.21 + 0.62 * smoothstep(0.55, 0.86, az) * smoothstep(lampLo, lampHi, yq + 0.02);
      float plate = box2(vec2(p.z, yq), vec2(0.0, 0.49), vec2(0.26, 0.056), 0.008);
      if (inLamp) {                                             // head lamps, unlit: a clear lens over a bright bowl and one dark projector
        float pr = length(vec2(az - 0.565, yq - 0.697));
        float edge = min(min(yq - lampLo, lampHi - yq), az - 0.36);
        float rib = mix(0.75 + 0.5 * step(0.5, fract(az * 42.0)), 0.8, uSheen);                           // the bowl is fluted: it gathers what light there is
        alb = vec3(0.06) * rib; flake = 0.30; alphaB = 0.30; coatF0 = 0.07; alphaC = 0.03; catchK = 0.36 * rib * smoothstep(0.0, 0.03, edge) * mix(1.0, 0.35, uSheen);
        if (pr < 0.040) { alb = vec3(0.010); flake = 0.0; catchK = 0.9 * smoothstep(0.030, 0.036, pr) + 0.25 * smoothstep(0.016, 0.0, length(vec2(az - 0.573, yq - 0.702))); }   // one projector: a bright ring, a dark eye, a point of light in it
        if (edge < 0.006) { alb = vec3(0.010); flake = 0.0; catchK = 0.0; }
      } else if (ue < 0.3 && az < 0.352 && yq > 0.635 && yq < 0.722 && n.x > 0.2 && length(vec2(az, yq - 0.679)) < 0.052) {   // the badge: a bright ring on black
        alb = vec3(0.008); flake = 0.0; alphaC = 0.05; coatF0 = 0.05; catchK = 0.7 * smoothstep(0.008, 0.004, abs(length(vec2(az, yq - 0.679)) - 0.040));
      } else if (ue < 0.3 && az < 0.352 && yq > 0.635 && yq < 0.722 && n.x > 0.2) {                         // the grille between them
        alb = vec3(0.008); flake = 0.0; alphaC = 0.04; coatF0 = 0.05;                                       // black gloss
        catchK = 0.10 * step(0.55, fract(yq * 46.0)) + 0.55 * smoothstep(0.0040, 0.0018, abs(yq - 0.716));   // slats, and one bright strip along its top
      } else if (ue < 0.3 && n.x > 0.3 && box2(vec2(az, yq), vec2(0.0, 0.335), vec2(0.50 + 0.45 * (0.40 - yq), 0.075), 0.03) < 0.0) {   // one lower intake
        alb = vec3(0.007); flake = 0.0; alphaC = 0.2; coatF0 = 0.03; catchK = 0.07 * step(0.6, fract(yq * 36.0));
      } else if (ue < 0.45 && box2(vec2(az, yq), vec2(0.735, 0.345), vec2(0.065, 0.040), 0.02) < 0.0) {       // fog lamp recesses
        alb = vec3(0.008); flake = 0.0; alphaC = 0.3; coatF0 = 0.03;
      } else if (ue < 0.2 && n.x > 0.3 && plate < 0.012) {                                                  // the plate: blank, in a dark surround
        if (plate < 0.0) { alb = vec3(0.46, 0.47, 0.46) * mix(1.0, 0.4, uSheen); flake = 0.0; alphaC = 0.5; coatF0 = 0.015; }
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
  if (dBody <= dWheel && dBody <= dMir && alb.g > 0.09) { alb *= mix(1.0, 0.50, uSheen); flake = mix(flake, 0.055, uSheen); alphaB = mix(alphaB, 0.17, uSheen); }   // uSheen: the paint polished: less of it scatters, more of it mirrors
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
  if (dot(Ls, vec3(1.0)) > 1e-4 && dot(n, uSunDir) > 0.0) Ls *= sunShadeK(p + n * 0.012, 30.0, mix(72.0, 20.0, uSheen));   // uSheen: where the body turns from the sun the light leaves it gradually, as it does a real panel
  if (uDebug == 5) return vec3(lum(Li) * ggx(n, v, l, alphaC, coatF0), sh, lum(Li) * 0.1);
  vec3 r = reflect(-v, n);
  if (uDebug == 6) return vec3(lum(Ls) / max(lum(uSunCol), 1e-6), ao, flake * lum(envRough(p, r)) * 4.0);
  vec3 c = alb * (Li * uCarFlag * max(dot(n, l), 0.0) / PI + Ls * max(dot(n, uSunDir), 0.0) / PI + skyAmb(n) * ao);
  // flake: a broad metallic lobe under the lacquer
  // the flakes that lie flat: a tight metallic lobe under the lacquer
  if (flake > 0.0) c += flake * (Li * uCarFlag * ggx(n, v, l, alphaB, 0.6) + Ls * ggx(n, v, uSunDir, alphaB, 0.6) + 0.62 * envRough(p, r) * ao);
  // lacquer or glass: a mirror
  float F = schlick(nv, coatF0);
  vec3 env = lite ? sky(vec3(r.x, abs(r.y), r.z)) * (r.y > 0.0 ? 1.0 : 0.25) : (alphaC > 0.15 ? envRough(p, r) : envLite(p + n * 0.01, r));   // a dull surface mirrors no picture
  float aoS = clamp(ao + 0.35 * (ao + nv) * (ao + nv) - 0.35, 0.0, 1.0);
  if (glass && !lite) c += throughCabin(p - n * 0.01, -v);
  if (catchK > 0.0) c += catchK * ao * sky(normalize(vec3(v.x, 0.55, v.z)));           // bright metal behind glass: it finds the sky wherever the sky is
  // the lantern's glass is half a metre long: the lacquer holds it as a short bright line wherever a panel turns to it
  vec3 dl = LAMP - p; vec3 Lg = uLampCol * (uLampGlare * 4.0 * sh / max(dot(dl, dl), 1.0)) * uCarGlare;
  c = c * (1.0 - F) + F * env * mix(aoS, 1.0, 0.25) + Li * uCarFlag * ggx(n, v, l, max(alphaC, 0.24), coatF0) + Lg * ggx(n, v, l, max(alphaC, 0.06), max(coatF0, 0.03))
    + Ls * ggx(n, v, uSunDir, clamp(alphaC * mix(0.55, 0.26, uSheen), mix(0.03, 0.015, uSheen), 0.2), mix(coatF0, max(coatF0, 0.13), uSheen));   // uSheen: a fresh polish, so the sun is a line and not a band
  return c * uCarLamp;
}
vec3 shadePost(vec3 p){
  const vec2 e = vec2(0.002, -0.002);
  vec3 n = normalize(e.xyy * sdPost(p + e.xyy) + e.yyx * sdPost(p + e.yyx) + e.yxy * sdPost(p + e.yxy) + e.xxx * sdPost(p + e.xxx));
  vec3 l; vec3 Li = lampAt(p, l);
  if (sdBowl(p) < 0.004) return uLampCol * uLampHead * (0.55 + 0.45 * max(-n.y, 0.0)) + 0.04 * skyAmb(n);   // the lit glass of the lantern
  vec3 alb = vec3(0.045, 0.047, 0.050) * mix(1.0, 2.6, uSheen);  // galvanised steel gone grey (uSheen: pale enough to take the low sun down one side)
  if (p.y < 1.1 && p.y > 0.45 && abs(p.y - 0.75) > 0.24 && p.z > POST.z) alb *= 0.5;                // the seam of the door in the base
  Li *= 0.30 * smoothstep(0.2, 2.6, LAMP.y - p.y);                // the luminaire shades its own column: lit low down, dark under the arm
  float ss = dot(uSunCol, vec3(1.0)) > 1e-4 ? sunShade(p + n * 0.02, 30.0) : 1.0;
  return alb * (Li * max(dot(n, l), 0.0) / PI + uSunCol * ss * max(dot(n, uSunDir), 0.0) / PI + skyAmb(n));
}

#ifdef HAS_PROP
// A prop in the same light as everything else: lamp, sun (with every shadow), dome, a sheen. thin: how much sun
// comes through it from behind (paper: 0.5; card, metal: 0).
vec3 shadeProp(vec3 p, vec3 v){
  const vec2 e = vec2(0.0005, -0.0005);
  vec3 n = normalize(e.xyy * sdProp(p + e.xyy) + e.yyx * sdProp(p + e.yyx) + e.yxy * sdProp(p + e.yxy) + e.xxx * sdProp(p + e.xxx));
  vec3 alb; float rough, F0, thin; propSurface(p, n, alb, rough, F0, thin);
  vec3 l; vec3 Li = lampAt(p, l);
  if (dot(Li, vec3(1.0)) > 1e-4) Li *= shadow(p + n * 0.003, l, length(LAMP - p), 14.0);
  float nls = dot(n, uSunDir);
  vec3 Ls = uSunCol;
  if (dot(Ls, vec3(1.0)) > 1e-4) Ls *= sunShade(p + n * (nls > 0.0 ? 0.003 : -0.003), 30.0);
  float ao = occl(p, n), F = schlick(max(dot(n, v), 0.0), F0);
  vec3 c = alb * (Li * max(dot(n, l), 0.0) / PI + Ls * (max(nls, 0.0) + thin * max(-nls, 0.0)) / PI + skyAmb(n) * ao);
  return c * (1.0 - F) + F * envRough(p, reflect(-v, n)) * ao + Li * ggx(n, v, l, max(rough, 0.05), F0) + Ls * step(0.0, nls) * ggx(n, v, uSunDir, max(rough, 0.05), F0);
}
#endif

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
    if (uWisp > 0.0) {                                           // opt-in (rig.wisp; the night close): the air in the beam is seen to move, in wisps a metre or two across at a walking child's pace
      float w = vnoise3(p * vec3(0.9, 1.5, 0.9) + vec3(uT * 0.30, -uT * 0.07, uT * 0.12)) * 0.6 + vnoise3(p * vec3(2.3, 3.4, 2.3) + vec3(-uT * 0.42, -uT * 0.16, 4.0 + uT * 0.10)) * 0.4;
      drift = max(mix(drift, drift + 1.3 * (smoothstep(0.30, 0.74, w) - 0.5), uWisp), -0.115);      // never less than a trace of air
    }
    float dens = uHaze * (0.22 + 1.56 * drift) * exp(-max(p.y, 0.0) * 0.06) * smoothstep(R, 0.5 * R, length(p - vec3(LAMP.x, 2.4, LAMP.z)));
    float mu = dot(rd, -l), g = 0.55;
    float phase = (1.0 - g * g) / (4.0 * PI * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
    sum += min(Li, uLampCol * 0.6) * dens * phase * dt;          // the air a hand from the lantern is not allowed to spark
  }
  gSpill = 1.0;
  return sum;
}

// The lantern seen through damp air: a small halo round the glass, brightest at the glass and gone within a metre.
// It is light scattered by the haze (it goes with uHaze), not a blur of the picture.
vec3 lampGlow(vec3 ro, vec3 rd, float tmax){
  if (uGlow <= 0.0 || uTop == 1) return vec3(0.0);
  vec3 oc = LAMP_K + vec3(0.0, -0.03, -0.03) - ro; float tc = clamp(dot(oc, rd), 0.0, tmax), d = length(oc - rd * tc);
  return uLampCol * (uGlow * uHaze * 0.0028 / (d * d + 0.0022)) * smoothstep(1.5, 0.0, d);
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
  if (dot(uSunCol, vec3(1.0)) > 1e-4) ss = sunShade(p + n * 0.01, 40.0);
  float ao = occl(p, n);
  vec3 c = alb * (Li * sh * max(dot(nb, l), 0.0) / PI + uSunCol * ss * max(dot(nb, uSunDir), 0.0) / PI + skyAmb(n) * ao);
  if (m == 1 && uPool > 0.0) c += uPool * vec3(0.105, 0.105, 0.103) * Li * sh * max(dot(nb, l), 0.0) / PI;   // the stones that stand proud of the film take the lantern as the paving does: its pool does not stop at the kerb
  float F0 = 0.022;
  float gloss = m == 1 ? mix(0.6, 1.0, water) : 1.0;            // the stones of a wet road shade part of its sheen
  if (uTop == 1) return c;                                      // no glint of the lantern in a plan
  c += (Li * sh * ggx(nb, v, l, max(alpha, 0.03), F0) + uSunCol * ss * ggx(nb, v, uSunDir, max(alpha, 0.03), F0)) * gloss;
  if (m == 1 && uLampGlare > 0.0) {                              // the lantern's glass lying in the wet road: a long streak toward the eye
    vec3 dl = LAMP - p; float r2 = dot(dl, dl);
    // Declared: the lobe is drawn out toward the eye (0.035 across, 0.30 along), as a road polished along its length holds a lamp.
    vec3 ax = normalize(vec3(l.x, 0.0, l.z)), ay = vec3(-ax.z, 0.0, ax.x), h = normalize(v + l);
    float grain = 0.75 + 0.5 * vnoise(p.xz * vec2(3.0, 3.0) + 5.0) + 0.25 * (vnoise(p.xz * 30.0) - 0.5);
    if (uStreak < 1.0) grain *= uStreak * mix(1.0, 0.25 + 1.5 * vnoise(p.xz * vec2(1.1, 6.0) + vec2(3.0, 3.0 + uT * 0.11)) * vnoise(p.xz * vec2(4.0, 19.0) + vec2(8.0, 8.0 - uT * 0.23)) * 1.6, min((1.0 - uStreak) * 2.0, 1.0));   // drawn down, and broken by the road's own ripple, which a breath of air moves (S11: the held frame is not a still)
    vec2 sl = vec2(dot(h, ay) / 0.035, dot(h, ax) / 0.30) / max(h.y, 1e-3);
    float D = 1.0 / (PI * 0.035 * 0.30 * pow(1.0 + dot(sl, sl), 2.0));
    float Fs = F0 + (1.0 - F0) * pow(1.0 - clamp(dot(v, h), 0.0, 1.0), 5.0);
    c += uLampCol * (uLampGlare * sh / max(r2, 4.0)) * D * Fs * 0.25 / max(v.y, 0.03) * grain * mix(1.0, 0.25, water);
  }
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
#ifdef HAS_PROP
  else if (obj == 3) rc = shadeProp(q + r * tr, -r);
#endif
  else { rc = envLite(q, r); tr = 0.0; }
  if (tr > 0.0) rc += lampHaze(q, r, tr, uHazeSteps / 4, rnd2(5).x);
  rc += lampGlow(q, r, obj == 0 ? 60.0 : tr);
  float rough = smoothstep(0.07, 0.16, am);                     // a film this rough shows no picture, only where the light is
  if (rough > 0.0) { vec3 r0 = reflect(-v, nb); rc = mix(rc, envRough(p, normalize(vec3(r0.x, max(r0.y, 0.03), r0.z))) * (obj == 1 ? 0.5 : 1.0), rough); F = mix(F, schlick(dot(v, nb), F0) * mix(0.16, 0.55, uWet), rough); }
  float top = 0.7 * max(lum(uLampCol) / 300.0, 0.0) + 4.0 * lum(uSkyHor + uSkyGlow) + 0.4 * lum(uSunCol);     // no one sample of the mirror may outshine the pool
  rc *= min(1.0, top / max(lum(rc), 1e-6));
  if (uStreet > 0.0) rc *= mix(1.0, mix(0.40, 1.0, ss), uStreet);   // declared: under a low sun most of a wet road's shine is the sun's own scatter, so a shadow lies in it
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
#ifdef HAS_PROP
  else if (obj == 3) { t = to; c = fogged(shadeProp(ro + rd * t, -rd), ro, rd, t); }
#endif
  else if (th < tg) { t = th; c = backdrop(ro, rd); }
  else if (m != 0) { t = tg; c = fogged(shadeGround(ro + rd * t, m, n, -rd, t), ro, rd, t); }
  else { t = 400.0; c = backdrop(ro, rd) + uSunCol * 60.0 * smoothstep(0.99985, 0.99995, dot(rd, uSunDir)); }   // the sun's own disc, for a lens that looks at it
  return c + lampHaze(ro, rd, t, uHazeSteps, rnd2(4).x) + lampGlow(ro, rd, t);
}

${mainKind === 'sunvis' ? `
// How much of the sun's disc the lens itself can see (for the flare): one value, drawn into a single pixel.
void main(){
  gPix = ivec2(0); float vis = 0.0;
  vec3 s1 = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0))), s2 = cross(s1, uSunDir);
  for (int i = 0; i < 24; i++) {
    float a = 2.39996 * float(i), r = sqrt((float(i) + 0.5) / 24.0) * max(uSunSize, 0.006);
    gSun = normalize(uSunDir + (s1 * cos(a) + s2 * sin(a)) * r);
    vis += sunShade(uEye, 80.0) / 24.0;
  }
  o = vec4(vis);
}` : `
void main(){
  gPix = ivec2(gl_FragCoord.xy);
  vec2 uv = (vec2(gPix) + rnd2(0)) / uRes;
  vec3 d0 = uFwd + uRight * (uv.x * 2.0 - 1.0) * uTan.x + uUp * (uv.y * 2.0 - 1.0) * uTan.y;   // d0 . fwd = 1
  vec2 lx = rnd2(1); lx = sqrt(lx.x) * vec2(cos(2.0 * PI * lx.y), sin(2.0 * PI * lx.y)) * uAperture;
  vec3 ro = uEye + uRight * lx.x + uUp * lx.y;
  vec3 rd = normalize(uEye + d0 * uFocus - ro);
  vec2 ss = rnd2(7); float sr = sqrt(ss.x) * uSunSize, sa = 2.0 * PI * ss.y;
  vec3 s1 = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0))), s2 = cross(s1, uSunDir);
  gSun = normalize(uSunDir + (s1 * cos(sa) + s2 * sin(sa)) * sr);
  vec3 c = radiance(ro, rd);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);            // one bad sample would poison the bloom of the whole frame
  o = vec4(clamp(c, vec3(0.0), vec3(8.0)) * uInvSamples, uInvSamples);
}`}
`;
