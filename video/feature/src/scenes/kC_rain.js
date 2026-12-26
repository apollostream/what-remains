// kC_rain.js : S02 item 7, "the rain" (cut list S02.7b, 73.375 to 76.5). A windscreen from inside, no driver:
// the lens is focused on the glass, so the rain on it is sharp and the street beyond is thrown out of focus.
//
// The street is a street: house fronts stepping away on both sides in true perspective and going by at eight
// metres a second, a wet road that narrows to where it is going, a van's dark back in the lane ahead, lanterns at
// their own heights and distances, lit windows, a far cluster of lights, and one pair of head lamps that comes
// the other way and passes during the shot. Every light is neutral or cool white (street lanterns at about
// 5000 K, head lamps): no tail lamps, no signals, nothing in the four hues. A light is drawn as an open lens
// draws it: a disc with a brighter rim and an uneven face, cut to a cat's eye toward the edge of the frame, and
// dragged downward by the water that sheets the glass; on the road it is a broken streak.
//
// The water: beads in four sizes, many small and few large, each with its own outline, each a small strong lens
// that holds the street upside down, with one point of light on the side of the brightest lamp. A few runners go
// down the glass in fits and starts behind a bright head and leave a clear track. Once, the wiper crosses: the
// glass is clean behind it, the street is nothing but discs for a moment, and the rain begins to pepper it again.
// Everything is a closed form of t. Runs on past its duration (the wiper does not come back).
//   opts.t0: seconds added to the street's clock.
export const id = 'kC_rain';
export const duration = 3.125;
const WIPE = { t0: 0.85, dur: 1.15 };                        // the wiper leaves its rest, reaches the pillar and is back
let prog;
export function init(ctx) {
  prog = ctx.shader(`${ctx.NOISE}
uniform float uT, uTL;
const vec2 VP = vec2(985.0, 388.0);                         // where the road runs to
const float FOC = 950.0, EYE = 1.20, SPEED = 8.0, BOKEH = 40.0;
const int NL = 26;
vec3 gCol[NL]; vec2 gPos[NL]; float gRad[NL]; vec2 gBright; float gBrightI;
float h1(float n){ return hash11(n); }
vec2 proj(vec3 w){ return VP + vec2(w.x, -(w.y - EYE)) * FOC / w.z; }
// the street's lights at time t, projected
void lights(float t){
  int n = 0; gBrightI = 0.0; gBright = VP;
  for (int i = 0; i < 10; i++) {                             // lanterns: both kerbs, not quite evenly, not all alike
    float k = float(i), side = mod(k, 2.0) < 0.5 ? -1.0 : 1.0;
    float s = k * 13.0 + 6.0 * h1(k + 3.0) - t * SPEED, lap = floor(s / 130.0), z = s - lap * 130.0 + 7.0;
    float h = h1(k + 17.0 + lap * 7.0), h2 = h1(k + 41.0 + lap * 3.0);
    gPos[n] = proj(vec3(side > 0.0 ? 9.5 + 2.0 * h : -5.6 - 1.5 * h, 5.2 + 1.6 * h2, z));
    gCol[n] = mix(vec3(1.00, 0.985, 0.96), vec3(0.86, 0.93, 1.00), step(0.5, h)) * (1.4 + 3.6 * h2 * h2) * pow(22.0 / z, 0.55) * smoothstep(7.0, 11.0, z) * smoothstep(130.0, 90.0, z);
    gRad[n] = 0.55 + 0.75 * h + 6.0 / z;
    n++;
  }
  for (int i = 0; i < 8; i++) {                              // lit windows and a shop or two: lower, dimmer, wider apart
    float k = float(i), side = mod(k, 2.0) < 0.5 ? -1.0 : 1.0;
    float s = k * 14.0 + 5.0 - t * SPEED, lap = floor(s / 112.0), z = s - lap * 112.0 + 9.0;
    float h = h1(k + 90.0 + lap * 13.0), h2 = h1(k + 190.0 + lap * 5.0);
    gPos[n] = proj(vec3(side > 0.0 ? 13.5 + 2.0 * h : -7.6 - 1.2 * h, 1.0 + 4.0 * h2, z));
    gCol[n] = mix(vec3(1.0, 0.975, 0.95), vec3(0.90, 0.95, 1.0), h2) * (0.6 + 1.5 * h) * pow(22.0 / z, 0.55) * smoothstep(9.0, 13.0, z) * smoothstep(112.0, 80.0, z);
    gRad[n] = 0.42 + 0.5 * h2 + 5.0 / z;
    n++;
  }
  for (int i = 0; i < 4; i++) {                              // a long way down the road: small, close together
    float k = float(i), h = h1(k + 300.0);
    gPos[n] = VP + vec2(-70.0 + 46.0 * k + 30.0 * h, -6.0 - 22.0 * h1(k + 310.0));
    gCol[n] = vec3(0.92, 0.96, 1.0) * (0.25 + 0.35 * h);
    gRad[n] = 0.30 + 0.22 * h;
    n++;
  }
  for (int c = 0; c < 2; c++) {                              // head lamps coming the other way: one car passes in the shot
    float s = float(c) * 95.0 + 266.0 - t * (SPEED + 13.0), lap = floor(s / 190.0), z = s - lap * 190.0 + 5.0, fade = smoothstep(5.0, 8.5, z) * smoothstep(190.0, 150.0, z);
    for (int q = 0; q < 2; q++) {
      gPos[n] = proj(vec3(3.3 + (q == 0 ? -0.62 : 0.62), 0.66, z));
      gCol[n] = vec3(0.90, 0.95, 1.00) * 5.5 * pow(16.0 / z, 0.85) * fade;
      gRad[n] = 0.70 + 7.0 / z;
      float I = gCol[n].g; if (I > gBrightI) { gBrightI = I; gBright = gPos[n]; }
      n++;
    }
  }
}
// a row of fronts along one side: x lateral (signed), stepping in height and tone; returns (coverage, tone)
vec2 fronts(vec2 p, float lat, float t, float soft, float seed){
  float dx = (p.x - VP.x) * sign(lat); if (dx < 2.0) return vec2(0.0);
  float z = abs(lat) * FOC / dx, s = (z + t * SPEED) / 13.0, i = floor(s), f = s - i;
  // the roof line of this front and of the one beyond it, blended over the soft edge between them
  float ha = 6.5 + 7.0 * h1(i + seed), hb = 6.5 + 7.0 * h1(i + 1.0 + seed), blend = smoothstep(1.0 - 0.5 * soft / max(dx, 30.0) * 6.0, 1.0, f);
  float hgt = mix(ha, hb, blend), top = VP.y - (hgt - EYE) * FOC / z, base = VP.y + EYE * FOC / z;
  float cov = smoothstep(top - soft, top + soft, p.y) * smoothstep(base + soft, base - soft, p.y) * smoothstep(2.0, 26.0, dx);
  return vec2(cov, mix(h1(i + seed + 50.0), h1(i + 51.0 + seed), blend));
}
// The street through the lens. p: design pixels. R: the disc a point of light is thrown into. fine: 1 with the
// road's ripple and the discs' faces drawn, 0 without (inside a drop they are smaller than a pixel).
vec3 street(vec2 p, float R, float t, float fine){
  float soft = R * 0.75 + 2.0;
  // sky: a cool grey, the last rose of the first telling low down
  float e = (VP.y - p.y) / 402.0;
  vec3 c = mix(vec3(0.150, 0.118, 0.114), vec3(0.040, 0.044, 0.054), smoothstep(-0.05, 0.80, e)) * 1.2;
  // the fronts
  vec2 fl = fronts(p, -7.2, t, soft, 0.0), fr = fronts(p, 13.0, t, soft, 100.0);
  c = mix(c, vec3(0.010, 0.011, 0.013) + 0.022 * fl.y, fl.x * 0.95);
  c = mix(c, vec3(0.010, 0.011, 0.013) + 0.022 * fr.y, fr.x * 0.95);
  // the ground: where this pixel meets it
  float dy = p.y - VP.y;
  if (dy > -soft) {
    float z = EYE * FOC / max(dy, 1.0), X = (p.x - VP.x) * z / FOC, below = smoothstep(-soft, soft, dy - 2.0);
    vec3 road = vec3(0.016, 0.017, 0.020) + vec3(0.140, 0.112, 0.108) * exp(-dy / 120.0) * 0.60;     // wet: it carries the low sky
    float pave = smoothstep(-0.3, 0.3, -X - 4.0) + smoothstep(-0.3, 0.3, X - 8.6);
    road = mix(road, road * 0.55 + vec3(0.010), clamp(pave, 0.0, 1.0));
    float kerb = exp(-pow((X + 4.0) / (0.10 + soft * z / FOC), 2.0)) + exp(-pow((X - 8.6) / (0.10 + soft * z / FOC), 2.0));
    road += vec3(0.030, 0.031, 0.034) * kerb * exp(-dy / 200.0);
    float dash = exp(-pow((X - 2.3) / (0.09 + soft * z / FOC), 2.0)) * smoothstep(0.35, 0.65, fract((z + t * SPEED) / 9.0)) ;
    road += vec3(0.060, 0.062, 0.066) * dash * smoothstep(250.0, 30.0, dy) * 0.8;
    // every light lies in the road as a streak, broken by the wet and the camber
    for (int i = 0; i < NL; i++) {
      vec2 d = p - vec2(gPos[i].x, 2.0 * VP.y - gPos[i].y + 10.0);
      float w = R * 0.38 * gRad[i] + 5.0 + 22.0 * (1.0 - fine), len = 150.0 + 2.2 * abs(gPos[i].y - VP.y);
      float rip = fine < 0.5 ? 0.62 : 0.35 + 0.65 * vnoise(vec2(p.x / (7.0 + 0.2 * R), p.y / (2.5 + 0.15 * R)) + float(i) * 3.7) * (0.6 + 0.8 * vnoise(vec2(p.x / 31.0, p.y / 13.0)));
      road += gCol[i] * 0.060 * exp(-d.x * d.x / (2.0 * w * w)) * exp(-abs(d.y) / len) * smoothstep(0.0, 26.0, dy) * rip;
    }
    c = mix(c, road, below);
  }
  // the back of a van in the lane ahead: a dark upright mass
  {
    float zv = 26.0 + 3.0 * sin(t * 0.6); vec2 a = proj(vec3(-1.05, 0.25, zv)), b = proj(vec3(1.05, 2.55, zv));
    vec2 q = abs(p - 0.5 * (a + b)) - 0.5 * abs(b - a);
    c = mix(c, vec3(0.007, 0.0075, 0.009), smoothstep(soft, -soft, max(q.x, q.y)) * 0.92);
  }
  // the lights: discs as an open lens draws them
  vec2 ctr = vec2(960.0, 402.0);
  for (int i = 0; i < NL; i++) {
    float r = R * gRad[i]; vec2 d = p - gPos[i]; float dl = length(d);
    if (dl < r + 2.0) {
      vec2 out2 = gPos[i] - ctr; float far = length(out2);
      float eye = smoothstep(1.62 * r, 1.62 * r - 2.0, length(d + out2 / max(far, 1.0) * r * 1.25 * smoothstep(250.0, 1100.0, far)));   // the barrel cuts the disc toward the frame's edge
      float face = 0.62 + 0.50 * smoothstep(0.62 * r, r, dl) + 0.22 * fine * (vnoise(d / max(r, 4.0) * 3.2 + float(i) * 9.1) - 0.5) - 0.10 * smoothstep(0.30 * r, 0.0, dl);
      c += gCol[i] * smoothstep(r, r - 1.5 - 0.05 * r, dl) * eye * face * (BOKEH * BOKEH) / (r * r + 80.0) * 0.20;
    }
    // the water on the glass drags each light downward
    float sx = abs(d.x), w = 0.55 * r + 3.0;
    if (fine > 0.5 && d.y > 0.0 && sx < 3.0 * w) {
      float riv = fine < 0.5 ? 0.6 : 0.25 + 0.75 * vnoise(vec2(p.x / 5.0, p.y / 110.0) + float(i) * 2.3);
      c += gCol[i] * 0.050 * exp(-sx * sx / (w * w)) * exp(-d.y / (3.2 * r + 40.0)) * smoothstep(0.0, r, d.y) * riv * (BOKEH * BOKEH) / (r * r + 80.0);
    }
  }
  return c;
}
// a runner's fixed track down the glass
float trackX(float y, float col){ return (col + 0.5) * 170.0 + 46.0 * (vnoise(vec2(y / 80.0, col * 7.3)) - 0.5) + 14.0 * (vnoise(vec2(y / 23.0, col * 3.1 + 40.0)) - 0.5); }
void main(){
  vec2 p = PX; float t = uT;
  lights(t);
  // ---- the wiper: pivot below the frame, at rest along the dash, one sweep up to the pillar and back
  vec2 piv = vec2(1210.0, 915.0), v = p - piv; float rad = length(v), ang = atan(-v.y, v.x);
  const float A0 = 3.02, A1 = 1.10, R0 = 150.0, R1 = 900.0;
  float sw = clamp((uTL - ${WIPE.t0.toFixed(3)}) / ${WIPE.dur.toFixed(3)}, 0.0, 1.0), th = A0 + (A1 - A0) * sin(3.14159265 * sw) * sin(3.14159265 * sw);
  float inSect = step(R0, rad) * step(rad, R1) * step(A1, ang) * step(ang, A0);
  float fr = clamp((A0 - ang) / (A0 - A1), 0.0, 1.0), sUp = asin(sqrt(fr)) / 3.14159265;
  float tUp = ${WIPE.t0.toFixed(3)} + ${WIPE.dur.toFixed(3)} * sUp, tDn = ${WIPE.t0.toFixed(3)} + ${WIPE.dur.toFixed(3)} * (1.0 - sUp);
  float age = inSect > 0.5 ? (uTL >= tDn ? uTL - tDn : uTL >= tUp ? uTL - tUp : 99.0) : 99.0;     // seconds since the blade last cleared this point
  // ---- the water on the glass. n: which way the surface leans (the lens it makes), m: coverage
  vec2 n = vec2(0.0); float m = 0.0, wet = 0.0, rdrop = 1.0, head = 0.0; vec2 cdrop = p;
  // runners: a few, each on its own track; they go in fits and starts and leave a clear track that dries above them
  if (age > 20.0) for (int k = -1; k <= 1; k++) {
    float col = floor(p.x / 170.0) + float(k), hc = hash11(col + 200.0);
    float speed = 60.0 + 170.0 * hc, cellH = 900.0;
    float fall = t * speed + 30.0 * sin(t * (1.3 + hc) + hc * 40.0) + 12.0 * sin(t * 3.7 + hc * 11.0);        // stick and slip
    float row = floor((p.y - fall) / cellH);
    for (int j = 0; j <= 1; j++) {                             // this cell's drop and the one below it (its trail reaches up into this cell)
      float rr = row + float(j), hh = hash21(vec2(col, rr) + 300.0);
      if (hh > 0.46) continue;
      float hy = (rr + 0.2 + 0.6 * hash21(vec2(col, rr) + 77.0)) * cellH + fall, rd = 13.0 + 9.0 * hash21(vec2(col, rr) + 13.0);
      vec2 c = vec2(trackX(hy, col), hy), d = (p - c) * vec2(1.0, p.y < c.y ? 0.55 : 1.0);                     // a head with a long shoulder above it
      float dl = length(d);
      if (dl < rd) { float a = smoothstep(rd, rd * 0.82, dl); if (a > m) { m = a; n = d / rd; rdrop = rd; cdrop = c; head = 1.0; } }
      float up = c.y - p.y;
      if (up > 0.0 && up < 520.0) {
        float w = rd * 1.05 * (1.0 - up / 800.0), tx = trackX(p.y, col), ax = abs(p.x - tx);
        wet = max(wet, smoothstep(w, w * 0.6, ax) * (1.0 - up / 520.0));
        // what the runner leaves behind: a bead here and there along the track
        float by = floor(p.y / 21.0), bh = hash21(vec2(col, by) + 500.0), br = 1.6 + 3.4 * bh * bh;
        vec2 bc = vec2(trackX((by + 0.5) * 21.0, col) + (bh - 0.5) * w * 0.8, (by + 0.5) * 21.0), bd = p - bc;
        float keep = step(0.62, hash21(vec2(col, by) + 900.0)) * smoothstep(rd * 1.5, rd * 3.0, up);
        if (length(bd) < br && keep > 0.0) { float a = smoothstep(br, br * 0.7, length(bd)); if (a > m) { m = a; n = bd / br; rdrop = br; cdrop = bc; head = 0.0; } }
      }
    }
  }
  // beads: four sizes, many small and few large, each layer on its own turned grid so that no columns show
  for (int L = 0; L < 4; L++) {
    float cell = L == 0 ? 9.0 : L == 1 ? 23.0 : L == 2 ? 60.0 : 170.0, seed = 40.0 * float(L) + 1000.0;
    float ca = L == 0 ? 0.955 : L == 1 ? 0.878 : L == 2 ? 0.622 : 0.980, sa = L == 0 ? 0.296 : L == 1 ? -0.479 : L == 2 ? 0.783 : 0.199;
    vec2 g = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y) / cell, gi = floor(g);
    float h = hash21(gi + seed), h2 = hash21(gi + seed + 17.0), h3 = hash21(gi + seed + 31.0);
    if (h > (L == 0 ? 0.24 : L == 1 ? 0.44 : L == 2 ? 0.52 : 0.42)) continue;
    float rmax = L == 0 ? 0.20 : L == 1 ? 0.22 : L == 2 ? 0.25 : 0.19;
    float born = L == 0 ? 0.05 + 1.3 * h3 : L == 1 ? 0.35 + 3.0 * h3 : L == 2 ? 2.2 + 7.0 * h3 : 9.0;      // how long after the blade a bead of this size is back
    float size = smoothstep(born, born + 0.3, age);
    float r = cell * rmax * (0.38 + 0.62 * h3 * h3) * size;
    if (r < 0.5) continue;
    vec2 cg = gi + 0.5 + (vec2(h2, hash21(gi + seed + 53.0)) - 0.5) * (1.0 - 2.0 * rmax - 0.04);
    vec2 c = vec2(ca * cg.x - sa * cg.y, sa * cg.x + ca * cg.y) * cell, d = p - c;
    d.y *= d.y > 0.0 ? 0.86 : 1.06;                           // heavier below
    float dl = length(d), ro = r * (1.0 + (L >= 1 ? 0.26 : 0.0) * (vnoise(d / max(dl, 0.01) * 1.6 + h2 * 37.0) - 0.5) * 2.0 * smoothstep(1.5, 5.0, r));   // no two outlines alike
    float a = smoothstep(ro, ro - 1.0 - 0.14 * ro, dl) * (1.0 - wet);
    if (a > m) { m = a; n = d / ro; rdrop = ro; cdrop = c; head = 0.0; }
  }
  // ---- the picture
  // the glass between the drops: the street in discs, bent a little by the film of water, and more along a runner's track
  float edge = wet * (1.0 - wet) * 4.0;
  vec2 q = p + 4.0 * (vec2(vnoise(p / 90.0 + t * 0.05), vnoise(p / 90.0 + 31.0)) - 0.5) * smoothstep(0.0, 2.0, age) + vec2(7.0 * edge, 5.0 * wet);
  vec3 c = street(q, BOKEH, t, 1.0) * (1.0 + 0.16 * wet - 0.30 * edge) + vec3(0.020, 0.021, 0.023) * edge * smoothstep(0.3, 0.0, abs(wet - 0.35));
  // a drop is a small strong lens: it holds the whole street, upside down, nearly sharp
  if (m > 0.0) {
    float n2 = min(dot(n, n), 1.0);
    vec2 s = mix(cdrop, vec2(960.0, 402.0), 0.65) - n * vec2(560.0, 330.0) * (0.55 + 0.45 * n2);
    vec3 inside = street(s, max(300.0 / max(rdrop, 3.0) + 9.0, 30.0), t, 0.0) * 1.30;
    inside *= 0.16 + 0.84 * sqrt(1.0 - n2 * 0.97);                                       // the edge of a drop is steep and dark
    vec2 toL = normalize(gBright - cdrop + vec2(0.001, 0.0));
    float spec = smoothstep(0.20, 0.06, length(n - toL * 0.52)) * smoothstep(2.5, 6.0, rdrop);
    inside += vec3(0.90, 0.95, 1.0) * spec * (0.10 + 0.9 * clamp(gBrightI * 0.35, 0.0, 1.0));    // one point of light, on the side of the brightest lamp
    inside += vec3(0.30, 0.31, 0.33) * head * smoothstep(0.55, 0.95, n.y) * (1.0 - n2 * n2);       // a runner's head is full: its lower lip is bright
    c = mix(c, inside, m * (0.45 + 0.55 * smoothstep(1.2, 4.0, rdrop)));                  // the smallest are only a prickle on the glass
  }
  // ---- the blade: rubber on the glass, in focus but moving, so it is smeared along its own arc by the shutter
  if (sw > 0.0 && sw < 1.0 && rad > R0 - 30.0 && rad < R1 + 10.0) {
    float om = (A1 - A0) * 3.14159265 * sin(2.0 * 3.14159265 * sw) / ${WIPE.dur.toFixed(3)};       // radians a second
    float smear = abs(om) / 48.0 + 15.0 / max(rad, 1.0), dAng = abs(ang - th);
    float cov = clamp((15.0 / max(rad, 1.0)) / smear, 0.0, 1.0) * smoothstep(smear * 0.5 + 2.0 / rad, smear * 0.5 - 2.0 / rad, dAng) * smoothstep(R0 - 30.0, R0, rad) * smoothstep(R1 + 10.0, R1 - 6.0, rad);
    c = mix(c, vec3(0.004, 0.0042, 0.005), cov * 0.96);
  }
  // ---- inside the car: the top of the dash, out of focus; the mirror's foot at the top
  float dash = smoothstep(-36.0, 36.0, p.y - (752.0 + 30.0 * (p.x - 960.0) * (p.x - 960.0) / (960.0 * 960.0)));
  vec2 md = (p - vec2(985.0, -22.0)) / vec2(150.0, 62.0);
  float mirror = smoothstep(1.25, 0.70, length(md * md * md * md) + length(md) * 0.9);
  c = mix(c, vec3(0.004, 0.0042, 0.005), max(dash, mirror));
  c += vec3(0.020, 0.018, 0.018) * dash * exp(-max(p.y - 752.0, 0.0) / 14.0) * 0.6;       // the dash's edge takes a little of the sky
  o = vec4(c, 1.0);
}`);
}
export function draw(ctx, t, opts) { ctx.pass(prog, { uT: t + (opts.t0 === undefined ? 40 : opts.t0), uTL: t }); }
