// table.js : the bonnet as a table top, on the macro stage. The kerb lead's bonnet set (../bonnet.js) says where
// the paint is, where the camera stands and where the sun is cheated to; this file gives the stage the same
// surface as GLSL, in the kerb world's own axes (metres, the car at the origin, nose toward +x, the road on +z):
//   float bonnetY(vec2 xz)            the height of the paint
//   vec2 tableMap(vec3 p)             the bonnet (id 90) and the windscreen behind it (id 91); min it with the props
//   void tableMaterial(p, n, id, m)   lacquer and glass
//   float seller(vec3 p)              the one who is only ever a shadow (for shadowOnly): uFig (x, z, facing, height), uArm (the wrist in the figure's axes, lean)
//   vec3 tableBackdrop(pin, rd)       what lies beyond the bonnet's edge, already out of focus
// The side elevation is fitted from bonnet.at(x, 0) (a polynomial; the residual is returned as fit.rms); the plan
// bow and the crown are the lead's own formulas.
import { makeBonnet } from '../bonnet.js';
import { CAR } from '../dims.js';

export function fitBonnet() {
  const b = makeBonnet(), N = 7, xs = [], ys = [];
  for (let x = 0.96; x <= 1.90001; x += 0.01) { xs.push(x - 1.45); ys.push(b.at(x, 0).p[1]); }
  const A = Array.from({ length: N }, () => new Array(N + 1).fill(0));
  xs.forEach((x, k) => { const pw = Array.from({ length: N }, (_, i) => x ** i); for (let i = 0; i < N; i++) { for (let j = 0; j < N; j++) A[i][j] += pw[i] * pw[j]; A[i][N] += pw[i] * ys[k]; } });
  for (let i = 0; i < N; i++) {                                 // Gauss-Jordan, with pivoting
    let m = i; for (let r = i + 1; r < N; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]];
    for (let r = 0; r < N; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= N; c++) A[r][c] -= f * A[i][c]; }
  }
  const c = A.map((r, i) => r[N] / r[i]);
  const rms = Math.sqrt(xs.reduce((s, x, k) => s + (c.reduce((a, ci, i) => a + ci * x ** i, 0) - ys[k]) ** 2, 0) / xs.length);
  return { c, rms, bonnet: b };
}

// The same surface in JavaScript, exactly as the stage's shader draws it (bonnetY below), so that a thin thing can
// be laid on the paint to a tenth of a millimetre: the fit differs from bonnet.at by 0.6 mm rms, which is more than
// a string is thick.   surface(c).at(x, z) -> { p, n }
export function surface(c) {
  const sst = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  const top = s => { const x = Math.min(Math.max(s, 0.96), 1.90) - 1.45, o = Math.max(s - 1.90, 0); return c.reduce((a, ci, i) => a + ci * x ** i, 0) - 0.30 * o - 6.0 * o * o - 180.0 * o * o * o * o; };
  const h = (x, z) => { const z2 = Math.min(z * z / (CAR.halfW * CAR.halfW), 1.6), t = top(x + z2 * (0.17 + 0.20 * z2)); let y = t; for (let i = 0; i < 3; i++) y = t - 0.065 * z2 * sst(0.55, 0.95, y); return y - 2.5 * Math.max(Math.abs(z) - 0.80, 0) ** 2; };
  const at = (x, z) => { const e = 0.002, n = [-(h(x + e, z) - h(x - e, z)) / (2 * e), 1, -(h(x, z + e) - h(x, z - e)) / (2 * e)], l = Math.hypot(...n); return { p: [x, h(x, z), z], n: n.map(v => v / l) }; };
  return { at };
}

export const tableGLSL = c => `
uniform vec4 uFig, uArm; uniform float uDapple, uHandA;
float bonnetTop(float s){                                     // the side elevation from the cowl to the leading edge, then the roll of the nose
  float x = clamp(s, 0.96, 1.90) - 1.45;
  float y = ${c.map((v, i) => `${v.toExponential(8)}${i ? ' * ' + Array(i).fill('x').join(' * ') : ''}`).join(' + ')};
  float o = max(s - 1.90, 0.0);
  return y - 0.30 * o - 6.0 * o * o - 180.0 * o * o * o * o;
}
float bonnetY(vec2 xz){
  float z2 = min(xz.y * xz.y / ${(CAR.halfW * CAR.halfW).toFixed(6)}, 1.6);
  float top = bonnetTop(xz.x + z2 * (0.17 + 0.20 * z2));
  float y = top;
  for (int i = 0; i < 3; i++) y = top - 0.065 * z2 * smoothstep(0.55, 0.95, y);
  return y - 2.5 * pow(max(abs(xz.y) - 0.80, 0.0), 2.0);       // the wing's edge rolls away
}
vec2 tableMap(vec3 p){
  float d = p.y > 1.06 ? (p.y - 1.0) * 0.72 : (p.y - bonnetY(p.xz)) * 0.72;      // above the cowl's height nothing of the bonnet is near
  float glass = dot(p - vec3(1.015, 0.935, 0.0), vec3(0.5150, 0.8572, 0.0));     // the screen, raked 31 degrees
  vec2 r = glass < d ? vec2(glass, 91.0) : vec2(d, 90.0);
  if (p.x < 1.12) {                                                              // the wipers at rest on the glass, and the black scuttle they park on
    vec3 w = vec3(dot(p - vec3(1.015, 0.935, 0.0), vec3(-0.8572, 0.5150, 0.0)), glass, p.z);      // (up the glass, off it, across)
    float wp = min(sdCapsule(w, vec3(0.050, 0.009, -0.56), vec3(0.074, 0.009, 0.06), 0.0045), sdCapsule(w, vec3(0.046, 0.009, 0.13), vec3(0.082, 0.009, 0.66), 0.0045));
    wp = min(wp, min(sdCapsule(w, vec3(0.060, 0.016, -0.25), vec3(0.012, 0.014, 0.02), 0.0050), sdCapsule(w, vec3(0.064, 0.016, 0.40), vec3(0.012, 0.014, 0.62), 0.0050)));       // their arms
    wp = min(wp, sdBox(w - vec3(0.006, 0.0, 0.0), vec3(0.020, 0.006, 0.80)) - 0.004);
    if (wp < r.x) r = vec2(wp, 92.0);
  }
  return r;
}
void tableMaterial(vec3 p, vec3 n, float id, inout Mat m){
  if (id < 90.5) lacquer(p.xz, m);
  else if (id < 91.5) { m.alb = vec3(0.010); m.rough = 0.1; m.F0 = 0.04; m.coat = 0.9; }
  else { m.alb = vec3(0.016, 0.016, 0.017); m.rough = 0.55; m.F0 = 0.04; }
}
// the seller: a standing figure, never drawn: it only shades the sun. uFig: feet (x, z), facing (radians, 0 = toward
// the nose, pi/2 = toward the road), height. uArm: where the wrist of the near arm is, in the figure's own axes
// (x: ahead of it, y: up from the road, z: to its side, the nose's side when it faces the car); w: a lean from the waist.
// The hand is held flat, palm down, fingers a little apart: over a level surface a level hand throws its own shape.
float seller(vec3 p){
  if (uFig.w <= 0.0) return 1e3;
  float H = uFig.w;
  vec3 q = p - vec3(uFig.x, 0.0, uFig.y);
  float bd = length(q.xz) - 1.0; if (bd > 0.25) return bd;
  float cf = cos(uFig.z), sf = sin(uFig.z);
  q = vec3(cf * q.x + sf * q.z, q.y, -sf * q.x + cf * q.z);
  q.x -= uArm.w * max(q.y - 0.55 * H, 0.0);
  float d = sdCapsule(q, vec3(0.0, 0.56 * H, 0.0), vec3(0.0, 0.75 * H, 0.0), 0.135);                 // trunk
  d = smin(d, sdCapsule(q, vec3(0.0, 0.805 * H, -0.165), vec3(0.0, 0.805 * H, 0.165), 0.052), 0.09);  // shoulders
  d = smin(d, sdCapsule(q, vec3(0.0, 0.80 * H, 0.0), vec3(0.012, 0.875 * H, 0.0), 0.048), 0.03);       // neck
  vec3 hq = q - vec3(0.02, 0.928 * H, 0.0);
  d = min(d, (length(hq * vec3(1.0, 0.84, 1.14)) - 0.098));                                             // head
  d = min(d, sdCapsule(q, vec3(0.0, 0.80 * H, -0.205), vec3(0.03, 0.47 * H, -0.235), 0.045));         // the far arm hangs
  vec3 sh = vec3(0.0, 0.80 * H, 0.205), wr = uArm.xyz, ds = wr - sh;
  float slack = sqrt(max(0.0841 - 0.25 * dot(ds, ds), 0.0));                                          // upper arm and forearm are 0.29 m each: the elbow goes where the slack lets it
  vec3 el = mix(sh, wr, 0.5) + normalize(vec3(-0.15, -0.80, 0.58)) * slack;
  d = min(d, min(sdCapsule(q, sh, el, 0.047), sdCapsule(q, el, wr, 0.037)));
  vec3 f = vec3(cos(uHandA), 0.0, sin(uHandA)), sd = vec3(-f.z, 0.0, f.x), nP = vec3(0.0, 1.0, 0.0);      // the hand is level whatever the forearm does: uHandA, the way its fingers point
  vec3 h = vec3(dot(q - wr, f), dot(q - wr, sd), dot(q - wr, nP));
  if (length(h - vec3(0.09, 0.0, 0.0)) < 0.16) {
    d = min(d, sdBox(h - vec3(0.048, 0.0, 0.0), vec3(0.040, 0.036, 0.007)) - 0.008);                 // the palm
    for (int i = 0; i < 4; i++) {
      float fi = float(i) - 1.5, len = 0.080 - 0.008 * fi * fi - 0.004 * fi;
      d = min(d, sdCapsule(h, vec3(0.088, 0.0225 * fi, 0.0), vec3(0.088 + len, 0.0335 * fi, -0.006), 0.0082));
    }
    d = min(d, sdCapsule(h, vec3(0.030, -0.040, 0.0), vec3(0.082, -0.082, -0.004), 0.0105));           // the thumb
  }
  return d;
}
// The low sun comes through the trees across the road (as the kerb world's dapple does): the soft shadows of leaves
// lie across the bonnet, a hand or two across, and move as the leaves do. uDapple: 0 none .. 1 (how dark).
float sunGate(vec3 p){
  if (uDapple <= 0.0) return 1.0;
  vec3 q = p + uSunDir * ((12.0 - p.z) / max(uSunDir.z, 0.05));                                       // where this ray passed through the crowns
  vec2 g = vec2(q.x * 6.0 + 0.22 * sin(uT * 0.9 + q.x * 0.6) + 0.10 * sin(uT * 2.3 + q.y * 2.0), q.y * 11.0 + 0.14 * sin(uT * 1.3 + q.x)) + 13.0;
  float dens = 0.58 * vnoise(g) + 0.42 * vnoise(g * 2.1 + 7.0);
  return 1.0 - uDapple * smoothstep(0.42, 0.62, dens);
}
// Beyond the bonnet: the road in the low sun with the long shadows of the trees across it, the far kerb, the gardens.
// Everything there is metres behind the focus: it is drawn soft (blur: 0 .. 1) through the middle of the lens.
vec3 tableBackdrop(vec3 pin, vec3 ro, float blur){
  if (pin.y > -0.01) return street(pin);
  float t = -ro.y / pin.y; vec2 g = ro.xz + pin.xz * t;
  float sh = 0.5 + 0.5 * sin(g.x * 1.3 + 0.6 * sin(g.x * 0.37) + g.y * 0.22);                    // tree shadows lie long across the road
  sh = smoothstep(0.35 - 0.3 * blur, 0.65 + 0.3 * blur, sh);
  float kerb = smoothstep(0.15 + blur, -0.15 - blur, abs(g.y + 1.15) - 0.07);
  vec3 tar = vec3(0.060, 0.061, 0.064) * (uSkyZen * 9.0 + uSunCol * 0.22 * sh) ;
  vec3 pav = vec3(0.20, 0.20, 0.20) * (uSkyZen * 9.0 + uSunCol * 0.22 * sh);
  return mix(g.y > -1.15 ? tar : pav, vec3(0.16) * uSkyZen * 9.0, kerb * 0.5);
}`;
