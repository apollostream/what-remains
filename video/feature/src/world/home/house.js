// house.js : the house the car is parked outside (S02 "the door", "the years"; the hundred tiles of S10).
// Kerb team C. A prop of the kerb world (src/world/README.md section 6), so it stands in the same light as the
// car: it takes the dusk, the lantern and the low sun, it is seen in the lacquer and in the wet road, and the
// car's shadow climbs it. It stands at the back of the pavement in front of the hedge, to the right of the car's
// nose, so the lantern (4.5 m behind the tail) is out of the frame.
//
// A lime-rendered cottage of three bays: a sash window, a door under a flat stone hood, a sash window; slate roof
// with its ridge along the street; a brick stack at each gable. Proportions: bays 2.35 m apart, windows 1.00 by
// 1.37 (1 : 1.37), door 0.95 by 2.00 with a fanlight, eaves at 2.95, ridge at 4.70.
//
// uHMode: 0 the house as it stands (every pane is dark glass).
//         1 the same, but the pane of the lit window is a bright sheet (its light is taken as the difference
//           between a mode 1 and a mode 0 plate: the window as seen, and as mirrored in paint and wet road).
//         2 only the front wall, made very wide and high, with the lit window an open hole: a "sun" placed behind
//           it then comes out through the window alone, which is the light the room throws on the pavement, the
//           car and the road.
export const HOUSE = {
  x0: 0.40, x1: 8.20, zf: -4.30, zb: -8.70, base: 0.125, eaves: 2.92, tanP: 0.62,
  winL: 1.95, winR: 6.65, winY: 1.735, winHW: 0.50, winHH: 0.685,      // the lit window is the left one, over the bonnet
  door: 4.30, doorY: 1.3825, doorHW: 0.475, doorHH: 1.1375,
};
const H = HOUSE, f = x => Number(x).toFixed(4);
HOUSE.ridgeZ = (H.zf + H.zb) / 2; HOUSE.ridgeY = H.eaves + 0.02 + (H.zf + 0.28 - HOUSE.ridgeZ) * H.tanP;
// the lit window's opening, corners in world space (for the compositor)
HOUSE.litRect = { x0: H.winL - H.winHW, x1: H.winL + H.winHW, y0: H.winY - H.winHH, y1: H.winY + H.winHH, z: H.zf - 0.125 };

export const houseBox = { c: [(H.x0 + H.x1) / 2, 3.0, (H.zf + H.zb) / 2 + 0.25], h: [(H.x1 - H.x0) / 2 + 0.35, 3.0, (H.zf - H.zb) / 2 + 0.60] };
export const spillBox = { c: [(H.x0 + H.x1) / 2, 30.0, H.zf - 0.10], h: [60.0, 30.0, 0.75] };

export const houseProp = {
  uniforms: 'uniform float uHMode;',
  sdf: `
const float HX0 = ${f(H.x0)}, HX1 = ${f(H.x1)}, HZF = ${f(H.zf)}, HZB = ${f(H.zb)}, HEAVE = ${f(H.eaves)}, HTAN = ${f(H.tanP)}, HBASE = ${f(H.base)};
const float HXC = ${f((H.x0 + H.x1) / 2)}, HHW = ${f((H.x1 - H.x0) / 2)}, HRZ = ${f(HOUSE.ridgeZ)};
const float HWL = ${f(H.winL)}, HWR = ${f(H.winR)}, HWY = ${f(H.winY)}, HWW = ${f(H.winHW)}, HWH = ${f(H.winHH)};
const float HDX = ${f(H.door)}, HDY = ${f(H.doorY)}, HDW = ${f(H.doorHW)}, HDH = ${f(H.doorHH)};
float hsBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float hsBox2(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
// the roof's two planes: distance above the front slope, above the back slope
vec2 hsRoof(vec3 p){
  float k = inversesqrt(1.0 + HTAN * HTAN);
  float df = (p.y - (HEAVE + 0.02) - (HZF + 0.28 - p.z) * HTAN) * k;
  float db = (p.y - (HEAVE + 0.02) - (p.z - (HZB - 0.28)) * HTAN) * k;
  return vec2(df, db);
}
// a sash window, six over six: the joinery (frame, bars, meeting rail) and the glass
vec2 hsSash(vec3 q){
  float o = hsBox2(q.xy, vec2(HWW, HWH));
  float ring = max(o, -hsBox2(q.xy, vec2(HWW - 0.055, HWH - 0.055)));
  float frame = max(ring, abs(q.z + 0.100) - 0.035);
  float bx = min(abs(q.x - 0.150), abs(q.x + 0.150)) - 0.011, by = min(abs(q.y - 0.335), abs(q.y + 0.335)) - 0.011;
  float bars = max(max(min(min(bx, by), abs(q.y) - 0.024), o), abs(q.z + 0.108) - 0.017);
  float pane = max(o, abs(q.z + 0.130) - 0.010);
  return vec2(min(frame, bars), pane);
}
float sdProp(vec3 p){
  bool spill = uHMode > 1.5;
  vec2 rf = hsRoof(p); float under = max(rf.x, rf.y);
  // the walls: a block under the roof; the plinth stands 3 cm proud
  float body = max(hsBox(p - vec3(HXC, 2.6, 0.5 * (HZF + HZB)), vec3(HHW, 2.6, 0.5 * (HZF - HZB))), under + 0.14);
  body = min(body, hsBox(p - vec3(HXC, 0.225, HZF - 0.47), vec3(HHW + 0.03, 0.225, 0.50)));
  if (spill) body = hsBox(p - vec3(HXC, 30.0, HZF - 0.30), vec3(60.0, 30.0, 0.30));
  vec3 ql = p - vec3(HWL, HWY, HZF), qr = p - vec3(HWR, HWY, HZF), qd = p - vec3(HDX, HDY, HZF);
  body = max(body, -hsBox(ql, vec3(HWW, HWH, spill ? 2.0 : 0.40)));
  body = max(body, -hsBox(qr, vec3(HWW, HWH, 0.40)));
  body = max(body, -hsBox(qd, vec3(HDW, HDH, 0.40)));
  float d = body;
  // sashes
  vec2 sl = hsSash(ql), sr = hsSash(qr);
  d = min(d, min(sl.x, sr.x)); d = min(d, sr.y); if (!spill) d = min(d, sl.y);
  // sills: stone, 7 cm proud, a hand wider than the opening each side
  d = min(d, hsBox(vec3(abs(p.x - 0.5 * (HWL + HWR)) - 0.5 * (HWR - HWL), p.y - (HWY - HWH - 0.035), p.z - (HZF + 0.005)), vec3(HWW + 0.09, 0.035, 0.075)) - 0.004);
  // the door: leaf with four sunk panels, transom, fanlight with one bar, knob, letter plate
  float leaf = hsBox(qd - vec3(0.0, -0.1375, -0.130), vec3(HDW, 1.0, 0.020));
  leaf = max(leaf, -hsBox(vec3(abs(qd.x) - 0.215, qd.y + 0.6575, qd.z + 0.110), vec3(0.145, 0.325, 0.012)));
  leaf = max(leaf, -hsBox(vec3(abs(qd.x) - 0.215, qd.y - 0.2575, qd.z + 0.110), vec3(0.145, 0.420, 0.012)));
  d = min(d, leaf);
  d = min(d, hsBox(qd - vec3(0.0, 0.89, -0.105), vec3(HDW, 0.0275, 0.045)));                       // transom
  d = min(d, max(hsBox2(qd.xy - vec2(0.0, 1.0275), vec2(HDW, 0.11)), abs(qd.z + 0.130) - 0.010));   // fanlight glass
  d = min(d, hsBox(qd - vec3(0.0, 1.0275, -0.112), vec3(0.011, 0.11, 0.015)));                      // its bar
  d = min(d, length(qd - vec3(0.365, -0.1325, -0.088)) - 0.030);                                    // knob
  d = min(d, hsBox(qd - vec3(0.0, -0.2325, -0.107), vec3(0.125, 0.028, 0.004)));                    // letter plate
  // stone: the door's surround, the hood on two brackets, the step
  float sur = max(max(hsBox2(qd.xy, vec2(HDW + 0.115, HDH + 0.115)), -hsBox2(qd.xy, vec2(HDW, HDH))), abs(qd.z + 0.01) - 0.035);
  d = min(d, sur);
  d = min(d, hsBox(qd - vec3(0.0, HDH + 0.145, 0.235), vec3(0.82, 0.030, 0.255)) - 0.004);
  float br = max(hsBox(vec3(abs(qd.x) - 0.68, qd.y - (HDH - 0.045), qd.z - 0.19), vec3(0.032, 0.16, 0.19)), 0.6 * qd.z - 0.8 * (qd.y - (HDH - 0.205)));
  d = min(d, br);
  d = min(d, hsBox(p - vec3(HDX, HBASE + 0.06, HZF + 0.19), vec3(0.72, 0.06, 0.19)) - 0.004);
  if (spill) return d;
  // the roof: a slab of slate on the two planes, oversailing the walls; fascia at the eaves
  float roof = max(max(under, -(under + 0.13)), hsBox(p - vec3(HXC, 4.0, 0.5 * (HZF + HZB)), vec3(HHW + 0.17, 1.2, 0.5 * (HZF - HZB) + 0.30)));
  d = min(d, roof);
  // gutter along the eaves, a downpipe at the right-hand corner
  vec3 g = p - vec3(HXC, HEAVE - 0.035, HZF + 0.325); g.x = max(abs(g.x) - (HHW + 0.17), 0.0);
  d = min(d, length(g) - 0.050);
  vec3 dp = p - vec3(HX1 - 0.16, 0.0, HZF + 0.055); dp.y = max(abs(dp.y - 1.5) - 1.40, 0.0);
  d = min(d, length(dp) - 0.036);
  // a brick stack at each gable, on the ridge, with an oversailing course and two pots
  vec3 c = vec3(abs(p.x - HXC) - (HHW - 0.46), p.y, p.z - HRZ);
  float stack = hsBox(c - vec3(0.0, 4.35, 0.0), vec3(0.29, 0.62, 0.22));
  stack = min(stack, hsBox(c - vec3(0.0, 4.93, 0.0), vec3(0.33, 0.045, 0.26)));
  vec3 pt = vec3(abs(c.x) - 0.14, c.y - 5.11, c.z);
  stack = min(stack, max(length(pt.xz) - 0.085 + 0.05 * (pt.y + 0.15), abs(pt.y) - 0.15));
  d = min(d, stack);
  return d;
}`,
  surface: `
// what the room shows through the lit window: nets, curtains drawn back, a lamp, the sill's things. x, y from the window's middle.
float hsRoom(vec2 q){
  float net = 0.62 + 0.10 * sin(q.x * 58.0 + 2.0 * sin(q.y * 3.0)) + 0.05 * sin(q.x * 131.0);
  float side = smoothstep(0.24, 0.33, abs(q.x) + 0.05 * (q.y + 0.2) * (q.y + 0.2));               // curtains, held back
  float cur = 0.30 + 0.12 * sin(q.x * 150.0) * sin(q.x * 150.0);
  float v = mix(net, cur, side);
  v += 1.25 * exp(-dot(q - vec2(0.13, -0.16), q - vec2(0.13, -0.16)) / 0.040);                     // the lamp's shade
  v *= mix(1.0, 0.55, smoothstep(0.50, 0.62, q.y)) * (0.80 + 0.20 * smoothstep(-0.7, 0.2, q.y));   // a pelmet above; dimmer toward the floor
  vec2 pl = q - vec2(-0.20, -0.56); float plant = smoothstep(0.012, 0.0, dot(pl, pl) - 0.008 - 0.004 * sin(atan(pl.y, pl.x) * 7.0));
  return v * (1.0 - 0.75 * plant * (1.0 - side));
}
void propSurface(vec3 p, vec3 n, out vec3 alb, out float rough, out float F0, out float thin){
  thin = 0.0; rough = 0.85; F0 = 0.03;
  // lime render: mottled, a little streaked under sills and eaves, darker in the splash zone
  float mott = fbm(p.xy * 2.3 + 5.0), grain = vnoise(p.xy * 61.0), streak = vnoise(vec2(p.x * 7.0, p.y * 0.55 + 3.0));
  vec3 render = vec3(0.560, 0.535, 0.490) * (0.80 + 0.26 * mott + 0.05 * grain - 0.10 * streak * smoothstep(1.0, 2.9, p.y))
              * (0.86 + 0.14 * smoothstep(0.45, 1.3, p.y));
  alb = render;
  vec2 rf = hsRoof(p); float under = max(rf.x, rf.y);
  vec3 ql = p - vec3(HWL, HWY, HZF), qr = p - vec3(HWR, HWY, HZF), qd = p - vec3(HDX, HDY, HZF);
  vec3 stone = vec3(0.40, 0.39, 0.365) * (0.86 + 0.24 * fbm(p.xy * 9.0 + p.z * 4.0));
  vec3 paint = vec3(0.60, 0.59, 0.56);
  vec3 iron = vec3(0.022, 0.023, 0.025);
  bool inL = hsBox2(ql.xy, vec2(HWW, HWH)) < 0.002, inR = hsBox2(qr.xy, vec2(HWW, HWH)) < 0.002;
  if (p.y < 0.455 && p.z > HZF + 0.012 && hsBox2(qd.xy, vec2(HDW + 0.12, HDH + 0.12)) > 0.0) {      // the plinth: tarred
    alb = vec3(0.060, 0.060, 0.062) * (0.8 + 0.4 * mott); rough = 0.6;
  }
  if ((inL || inR) && p.z < HZF - 0.04) {                                                            // inside a window opening
    vec3 q = inL ? ql : qr;
    if (q.z > -0.145 && hsSash(q).y < 0.004 && hsSash(q).x > 0.003) {                                          // glass
      alb = vec3(0.012); rough = 0.04; F0 = 0.09;
      if (inL && uHMode > 0.5 && uHMode < 1.5) { alb = vec3(4.0 * hsRoom(q.xy)); rough = 1.0; F0 = 0.0; }
    } else if (q.z < -0.06) { alb = paint; rough = 0.45; F0 = 0.04; }
  }
  // sills
  if (abs(p.y - (HWY - HWH - 0.035)) < 0.041 && p.z > HZF - 0.075 && (abs(p.x - HWL) < HWW + 0.10 || abs(p.x - HWR) < HWW + 0.10)) { alb = stone; rough = 0.7; }
  // the door and its stone
  if (hsBox2(qd.xy, vec2(HDW + 0.12, HDH + 0.12)) < 0.002 || (abs(qd.x) < 0.83 && qd.y > HDH + 0.10 && qd.y < HDH + 0.185 && p.z > HZF) || (abs(qd.x) < 0.73 && p.y < HBASE + 0.13 && p.z > HZF)) {
    alb = stone; rough = 0.7;
    if (hsBox2(qd.xy, vec2(HDW, HDH)) < 0.001 && p.z < HZF - 0.05) {
      if (qd.y > 0.917) {                                                                            // fanlight
        if (abs(qd.x) > 0.012 && qd.z < -0.115) { alb = vec3(0.012); rough = 0.04; F0 = 0.09; } else { alb = paint; rough = 0.45; F0 = 0.04; }
      } else if (qd.y > 0.8625) { alb = paint; rough = 0.45; F0 = 0.04; }
      else {                                                                                         // the leaf: old gloss paint, near black
        alb = vec3(0.020, 0.021, 0.023) * (0.9 + 0.2 * vnoise(p.xy * vec2(140.0, 9.0))); rough = 0.22; F0 = 0.05;
        if (length(qd - vec3(0.365, -0.1325, -0.088)) < 0.034 || (abs(qd.x) < 0.127 && abs(qd.y + 0.2325) < 0.030 && qd.z > -0.1095)) { alb = vec3(0.16, 0.155, 0.15); rough = 0.3; F0 = 0.55; }
      }
    }
  }
  // roof, gutter, stacks
  vec3 c = vec3(abs(p.x - HXC) - (HHW - 0.46), p.y, p.z - HRZ);
  if (p.y > 3.7 && abs(c.x) < 0.36 && abs(c.z) < 0.29 && under > -0.02) {                            // a stack
    vec2 b = vec2((p.x + p.z) / 0.225 + 0.5 * floor(p.y / 0.075), p.y / 0.075), bi = floor(b), bf = fract(b);
    float joint = smoothstep(0.0, 0.10, min(bf.y, 1.0 - bf.y)) * smoothstep(0.0, 0.04, min(bf.x, 1.0 - bf.x));
    alb = mix(vec3(0.20, 0.19, 0.18), vec3(0.150, 0.105, 0.090) * (0.7 + 0.6 * hash21(bi + 40.0)), joint); rough = 0.9;
    if (p.y > 4.98) alb = vec3(0.13, 0.095, 0.08);
  } else if (under > -0.135 && p.y > HEAVE - 0.14) {
    if (n.y > 0.25) {                                                                                // slates: courses up the slope, broken bond
      float s = (n.z > 0.0 ? (HZF + 0.28 - p.z) : (p.z - (HZB - 0.28))) * sqrt(1.0 + HTAN * HTAN) / 0.21, row = floor(s);
      float xs = p.x / 0.30 + 0.5 * mod(row, 2.0), col = floor(xs);
      float tone = 0.72 + 0.56 * hash21(vec2(col, row) + 300.0);
      float edge = smoothstep(0.0, 0.10, fract(s)) * smoothstep(0.0, 0.04, min(fract(xs), 1.0 - fract(xs)));
      alb = vec3(0.058, 0.062, 0.070) * tone * (0.55 + 0.45 * edge) * (0.85 + 0.3 * mott); rough = 0.38; F0 = 0.045;
    } else { alb = vec3(0.05, 0.05, 0.052); rough = 0.5; }                                           // fascia and verge
  }
  vec3 g = p - vec3(HXC, HEAVE - 0.035, HZF + 0.325);
  if (length(g.yz) < 0.058 || length(p.xz - vec2(HX1 - 0.16, HZF + 0.055)) < 0.042) { alb = iron; rough = 0.35; F0 = 0.04; }
}`,
  box: houseBox,
};
