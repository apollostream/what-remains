// kB_tag.js : S02.3 (36.333 to 43.5) and, drained, S05.1 (160.0 to 163.5). The price tag hanging inside the
// windscreen: macro, 100 mm, the paper lit from behind by the low sun, turning a few degrees on its string. The
// lens is behind the tag: the printed face is the far one, so the figure never faces the lens and shows only as
// its ghost through the fibres. Behind it, out of focus, the trees across the road with the sun in their gaps, and
// a row of other tags.   opts: grade ('warm' | 'neutral'), samples (default 24), cam {..} (for looking only)
// No type here: LISTED 15% UNDER (S05) is the type kit's, set by whoever cuts the shot in.
import { createStage } from '../world/props/stage.js';
export const id = 'kB_tag';
export const duration = 7.25;
let stage;

const SHOT = `
uniform vec3 uTagO; uniform float uYaw, uTilt, uBlurK; uniform vec3 uPaper;
vec3 tagLocal(vec3 p){
  vec3 q = p - uTagO;
  q.xy = rot(uTilt) * q.xy;                                   // the pendulum: a degree or so about the point it hangs from
  q.xz = rot(uYaw) * q.xz;                                    // the twist of the string
  return q;
}
// density of the sheet at a point of its face (metres): flocs a few millimetres across, and fibres lying every way
float fibres(vec2 u){
  float f = 0.0, lone = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 w = u + 0.0016 * vec2(vnoise(u * 330.0 + fi * 13.0), vnoise(u * 330.0 + 50.0 + fi * 29.0));     // no fibre lies straight
    vec2 r = rot(0.37 + 1.13 * fi + 0.5 * hash11(fi + 5.0)) * w;
    f += vnoise(r * vec2(7000.0, 300.0) + fi * 19.0);
    float l = vnoise(r * vec2(4200.0, 140.0) + 40.0 + fi * 7.0); lone += l * l * l * l * l;      // a few long fibres stand out of the felt
  }
  return 0.38 * fbm(u * 240.0) + 0.42 * f / 6.0 + 0.30 * lone / 2.0;
}
float ink(vec2 u){                                            // the printed face: a ruled line, a struck line of small marks, a line of large ones. Marks, not figures.
  vec2 a = (u - vec2(-0.023, -0.068)) / vec2(0.0115, 0.022); vec2 c = floor(a), f = fract(a) - 0.5;
  float hgt = 0.20 + 0.18 * hash11(c.x + 3.0), wid = 0.14 + 0.16 * hash11(c.x + 8.0);
  float big = (c.y == 0.0 && c.x >= 0.0 && c.x < 4.0) ? smoothstep(0.03, -0.03, sdBox2(f + vec2(0.0, 0.38 - hgt), vec2(wid, hgt)) - 0.10) : 0.0;
  vec2 b = (u - vec2(-0.017, -0.034)) / vec2(0.0062, 0.010); vec2 d = floor(b), g = fract(b) - 0.5;
  float small = (d.y == 0.0 && d.x >= 0.0 && d.x < 5.0) ? smoothstep(0.04, -0.04, sdBox2(g, vec2(0.18, 0.26)) - 0.08) : 0.0;
  float strike = smoothstep(0.0007, 0.0003, abs(u.y + 0.029 - 0.10 * u.x)) * step(abs(u.x + 0.001), 0.019);
  float rule = smoothstep(0.0005, 0.0002, abs(u.y + 0.016)) * step(abs(u.x), 0.024);
  return clamp(big + 0.8 * small + strike + 0.7 * rule, 0.0, 1.0);
}
vec2 map(vec3 p){
  vec3 q = tagLocal(p);
  vec3 s = q; s.z -= 1.5 * s.x * s.x + 0.30 * ((s.y + 0.04) * (s.y + 0.04) - 0.0016);          // the card is not flat: a little curl
  vec2 b = vec2(s.x, s.y + 0.0365);
  float d2 = sdBox2(b, vec2(0.031, 0.0485) - 0.0015) - 0.0015;
  d2 = max(d2, dot(vec2(abs(b.x), b.y) - vec2(0.031, 0.0375), vec2(0.70711)));               // the clipped corners
  d2 = max(d2, 0.0022 - length(s.xy));                                                           // the hole
  float tag = max(d2, abs(s.z) - 0.00017) - 0.00004;
  float ring = max(max(abs(length(s.xy) - 0.0043) - 0.0021, abs(s.z) - 0.00034), -1.0) - 0.00003;
  // the string: a loop through the hole, one strand each side of the card, up to a knot, then on up out of frame
  vec3 K = vec3(0.0, 0.034, 0.0);
  float st = min(sdCapsule(q, vec3(0.0, -0.0016, 0.0009), K, 0.00042), sdCapsule(q, vec3(0.0, -0.0016, -0.0009), K, 0.00042));
  st = min(st, sdCapsule(q, vec3(0.0, -0.0016, 0.0009), vec3(0.0, -0.0016, -0.0009), 0.00042));
  st = min(st, min(length(q - K) - 0.0011, sdCapsule(q, K, vec3(0.0, 0.5, 0.0), 0.00055)));
  vec2 r = vec2(tag, 1.0);
  if (ring < r.x) r = vec2(ring, 2.0);
  if (st < r.x) r = vec2(st, 3.0);
  return r;
}
void material(vec3 p, vec3 n, float id, inout Mat m){
  vec3 q = tagLocal(p);
  if (id < 2.5) {
    float f = fibres(q.xy + (id > 1.5 ? 0.31 : 0.0));
    vec3 nl = n; nl.xy = rot(uTilt) * nl.xy; nl.xz = rot(uYaw) * nl.xz; float nz = nl.z;      // the lens side is +z of the card
    float k = ink(q.xy);
    m.alb = uPaper * (0.90 + 0.14 * f);
    m.rough = 0.62; m.F0 = 0.035;
    m.thin = 1.25 * exp(-2.4 * (f - 0.45)) * (1.0 - 0.50 * k); gThin = mix(vec3(1.0), vec3(1.0, 0.845, 0.80), uWarm);              // thick places hold the sun back; so does ink on the far face
    if (nz < -0.3) m.alb = mix(m.alb, vec3(0.03), k * 0.92);
    if (id > 1.5) { m.thin *= 0.80; m.alb *= 1.02; }                       // the paper washer round the hole: two more leaves
    if (abs(nz) < 0.3) { m.alb = uPaper * (0.8 + 0.3 * vnoise(q.xy * 9000.0)); m.thin = 0.0; }   // the cut edge
  } else {
    float tw = fract((q.y * 1.0 + atan(q.z, q.x) * 0.0011) * 900.0);       // two plies, twisted
    m.alb = vec3(0.74, 0.72, 0.68) * (0.72 + 0.28 * smoothstep(0.0, 0.5, abs(tw - 0.5) * 2.0));
    m.rough = 0.8; m.F0 = 0.03; m.fuzz = 0.5; m.thin = 0.15;
  }
}
float softTag(vec2 p, vec2 h, float r){ return smoothstep(h.x + r, h.x - r, abs(p.x)) * smoothstep(h.y + r, h.y - r, abs(p.y)) * smoothstep(r, -r, (abs(p.x) + p.y - h.x - h.y * 0.80) * 0.7071); }
vec3 backdrop(vec3 pin, vec3 rd){
  vec2 a = vec2(pin.x, pin.y) / max(-pin.z, 1e-3);            // the windscreen's view, in tangent units; the frame is +-0.124 by +-0.052
  float R = uBlurK;                                           // the blur disc of anything far away, as a radius in the same units
  // the sky through the glass, a wedge in the upper right: bright and warm toward the sun, a cooler grey higher
  vec3 c = mix(uSkyHor * 1.5 + uSkyGlow * (2.2 + 1.6 * smoothstep(0.16, -0.14, a.x)), uSkyZen * 3.0 + uSkyGlow * 0.5, smoothstep(0.00, 0.085, a.y));
  // the trees across the road: a dark soft mass, cool where the sun does not reach, that fills the left and falls away to the right
  float top = 0.034 + 0.085 * smoothstep(0.12, -0.03, a.x) + 0.022 * (vnoise(vec2(a.x * 9.0, 3.0)) - 0.5) + 0.012 * (vnoise(vec2(a.x * 23.0, 8.0)) - 0.5);
  float trees = smoothstep(top + R * 0.9, top - R * 0.9, a.y);
  float mass = vnoise(a * 11.0 + 3.0), lit = smoothstep(0.55, 0.85, vnoise(a * 7.0 + vec2(uT * 0.02, 9.0)));
  vec3 leaf = uSkyZen * (0.03 + 0.12 * mass) + uSunCol * 0.012 * lit;
  c = mix(c, leaf, trees * 0.985);
  // the sun in the gaps of the leaves: each a disc the size of the lens
  for (int i = 0; i < 40; i++) {
    float fi = float(i);
    vec2 o = vec2(-0.17 + 0.33 * hash11(fi * 3.0 + 1.0) + 0.004 * sin(uT * 0.7 + fi), -0.070 + 0.135 * hash11(fi * 3.0 + 2.0));
    float flick = 0.55 + 0.45 * sin(uT * (0.9 + 0.8 * hash11(fi + 60.0)) + fi * 2.1);          // leaves move: a gap opens and closes
    float rr = R * (0.22 + 0.42 * hash11(fi * 3.0 + 3.0)), d = length(a - o) / rr;
    float disc = smoothstep(1.0, 0.93, d) * (0.70 + 0.30 * smoothstep(0.5, 1.0, d));
    float b = hash11(fi + 30.0);
    c += uSunCol * (0.006 + 0.22 * b * b * b) * flick * disc * smoothstep(top + 0.02, top - 0.03, o.y);
  }
  // the row of other tags: paper lit from behind, each farther and softer than the last
  for (int i = 4; i >= 0; i--) {
    float fi = float(i), dist = 1.30 + 0.50 * fi + 0.10 * fi * fi;
    float r = R * (1.0 - 0.47 / dist) * (0.20 + 0.03 * fi);        // a declared cheat: a quarter of the blur this lens would give them, so that they are still tags
    vec2 o = vec2(0.030 + 0.0215 * fi - 0.0012 * fi * fi, 0.047 - 0.045 / dist + 0.004 * hash11(fi + 11.0));
    float ang = 0.9 + 0.8 * fi + 0.35 * sin(uT * (0.5 + 0.11 * fi) + fi * 1.7), turn = cos(ang);
    vec2 h = vec2(0.031 * (0.30 + 0.70 * abs(turn)), 0.0485) / dist;
    vec2 q = rot(0.03 * sin(uT * 1.3 + fi * 2.0)) * (a - o) + vec2(0.0, h.y);
    float k = softTag(q, h, r);
    vec3 pc = uPaper * (uSunCol * mix(vec3(1.0), vec3(1.0, 0.845, 0.80), uWarm) * 0.26 * (0.35 + 0.65 * abs(turn)) + uSkyZen * 1.2) * (1.0 - 0.10 * fi);
    c = mix(c, pc, k * 0.96);
    float sl = smoothstep(r * 0.6, 0.0, abs(a.x - o.x)) * step(o.y, a.y) * (0.0012 / dist) / (r * 0.6);       // its string, nearly lost
    c = mix(c, pc * 0.7, clamp(sl, 0.0, 1.0) * (1.0 - k));
  }
  // the top of the dashboard, a dark soft edge with the sky lying in it
  float dash = smoothstep(-0.047 + R * 0.6, -0.047 - R * 0.6, a.y + 0.012 * a.x);
  c = mix(c, uSkyZen * 0.22 + uSkyGlow * 0.02, dash);
  return c;
}
vec3 backdropR(vec3 r){ return sky(r, 0.3); }
`;

export async function init(ctx) { stage = await createStage(ctx, { glsl: SHOT, steps: 150 }); }

const D2R = Math.PI / 180;
// the tag at time t: the string's twist (a torsion pendulum, slow, barely damped) and a small swing
export function pose(t) {
  const yaw = 52 + 6.5 * Math.sin(2 * Math.PI * t / 6.4 + 0.5) * Math.exp(-t / 40) + 1.3 * Math.sin(2 * Math.PI * t / 2.3 + 1.0);
  const tilt = 0.9 * Math.sin(2 * Math.PI * t / 1.05) * Math.exp(-t / 9) + 0.35 * Math.sin(2 * Math.PI * t / 0.74 + 1);
  return { yaw: yaw * D2R, tilt: tilt * D2R };
}
export function draw(ctx, t, opts = {}) {
  const neutral = opts.grade === 'neutral';
  const L = stage.light(neutral ? 'neutral' : 'warm', [-0.42, 0.17, -0.89]);
  const u = ctx.ease.glide(ctx.ease.span(t, 0, 7.25));
  const cam = stage.camera(opts.cam || { eye: [0.022 - 0.006 * u, -0.0095, 0.47], target: [0.020 - 0.002 * u, -0.0105, 0], focal: 100, fstop: 4, focusAt: [0.002, -0.014, 0.002] });
  const p = pose(t);
  // it hangs from a point 0.26 m above the hole: the swing moves the hole a millimetre or so
  const hang = [0, 0.26, 0], o = [hang[0] + 0.26 * Math.sin(p.tilt), hang[1] - 0.26 * Math.cos(p.tilt), 0];
  stage.draw(ctx, { cam, light: L, t, samples: opts.samples || 24, seed: Math.round(t * 24), hit: 0.00003, far: 1.2,
    u: { uTagO: o, uYaw: p.yaw, uTilt: p.tilt, uBlurK: cam.aperture / cam.focus, uPaper: neutral ? [0.78, 0.78, 0.78] : [0.80, 0.785, 0.755] } });
}
