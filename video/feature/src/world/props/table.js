// table.js : the bonnet as a table top, on the macro stage. The kerb lead's bonnet set (../bonnet.js) says where
// the paint is, where the camera stands and where the sun is cheated to; this file gives the stage the same
// surface as GLSL, in the kerb world's own axes (metres, the car at the origin, nose toward +x, the road on +z):
//   float bonnetY(vec2 xz)            the height of the paint
//   vec2 tableMap(vec3 p)             the bonnet (id 90) and the windscreen behind it (id 91); min it with the props
//   void tableMaterial(p, n, id, m)   lacquer and glass
//   float seller(vec3 p)              the one who is only ever a shadow (for shadowOnly): uFig (x, z, facing, height), uArm (raise, reach, lean, 0)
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

export const tableGLSL = c => `
uniform vec4 uFig, uArm; uniform float uDapple;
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
  return glass < d ? vec2(glass, 91.0) : vec2(d, 90.0);
}
void tableMaterial(vec3 p, vec3 n, float id, inout Mat m){
  if (id < 90.5) lacquer(p.xz, m);
  else { m.alb = vec3(0.010); m.rough = 0.1; m.F0 = 0.04; m.coat = 0.9; }
}
// the seller: a standing figure of capsules, never drawn. uFig: feet (x, z), facing (radians, 0 = toward the nose,
// pi/2 = toward the road), height. uArm: how far the near arm is raised (0 hanging .. 1 level), its reach (0..1 of
// its length), a lean of the whole figure toward where it faces (radians).
float seller(vec3 p){
  if (uFig.w <= 0.0) return 1e3;
  float H = uFig.w;
  vec3 q = p - vec3(uFig.x, 0.0, uFig.y);
  float cf = cos(uFig.z), sf = sin(uFig.z);
  q = vec3(cf * q.x + sf * q.z, q.y, -sf * q.x + cf * q.z);                   // x: where it faces; z: its left
  q.x -= uArm.z * q.y;                                                         // the lean
  float d = sdCapsule(q, vec3(0.0, 0.50 * H, 0.0), vec3(0.0, 0.78 * H, 0.0), 0.150);             // trunk
  d = smin(d, sdCapsule(q, vec3(0.0, 0.80 * H, -0.19), vec3(0.0, 0.80 * H, 0.19), 0.060), 0.08);   // shoulders
  d = min(d, length(q - vec3(0.02, 0.925 * H, 0.0)) - 0.105);                                     // head
  d = min(d, sdCapsule(q, vec3(0.0, 0.02, -0.10), vec3(0.0, 0.50 * H, -0.09), 0.075));            // legs
  d = min(d, sdCapsule(q, vec3(0.0, 0.02, 0.10), vec3(0.0, 0.50 * H, 0.09), 0.075));
  vec3 sh = vec3(0.0, 0.80 * H, -0.21);
  float a = uArm.x * 1.5708, L = 0.33 + 0.33 * uArm.y;
  vec3 hand = sh + vec3(sin(a) * L, -cos(a) * L * (1.0 - 0.3 * uArm.x), 0.03 * uArm.x), elbow = mix(sh, hand, 0.5) + vec3(0.0, -0.10 * (1.0 - uArm.y), -0.03);
  d = min(d, min(sdCapsule(q, sh, elbow, 0.048), sdCapsule(q, elbow, hand, 0.040)));
  d = min(d, sdCapsule(q, hand, hand + normalize(hand - elbow) * 0.09, 0.034));                    // the hand, flat
  d = min(d, sdCapsule(q, vec3(0.0, 0.80 * H, 0.21), vec3(0.0, 0.47 * H, 0.23), 0.045));          // the other arm hangs
  return d;
}
// The low sun comes through the trees across the road (as the kerb world's dapple does): soft leaf shadows lie
// across the bonnet and move a little. uDapple: 0 none .. 1.
float sunGate(vec3 p){
  if (uDapple <= 0.0) return 1.0;
  vec3 q = p + uSunDir * ((12.0 - p.z) / max(uSunDir.z, 0.05));
  vec2 g = vec2(q.x * 0.9 + 0.10 * sin(uT * 0.8 + q.x * 0.6), q.y * 1.5 + 0.05 * sin(uT * 1.3 + q.x)) + 13.0;
  float dens = 0.55 * vnoise(g) + 0.30 * vnoise(g * 2.3 + 7.0) + 0.15 * vnoise(g * 5.1 + 3.0);
  return 1.0 - uDapple * smoothstep(0.50, 0.62, dens);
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
