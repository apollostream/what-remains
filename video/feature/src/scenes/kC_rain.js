// kC_rain.js : S02 item 7, "the rain" (cut list S02.7b, 73.375 to 76.5). A windscreen from inside, no driver:
// the lens is focused on the glass, so the rain on it is sharp and the street beyond is thrown into discs.
// The lights are neutral and cool white only (street lanterns at about 5000 K, oncoming head lamps); the sky
// keeps a trace of the first telling's rose low down. No tail lamps, no signals, nothing in the four hues.
// Everything is a closed form of t: lamps come toward the car and pass, beads swell and are swept away, runners
// go down the glass in fits and starts along fixed tracks and wipe the beads they cross. Runs on past its duration.
//   opts.t0: seconds added to the clock.
export const id = 'kC_rain';
export const duration = 3.125;
let prog;
export function init(ctx) {
  prog = ctx.shader(`${ctx.NOISE}
uniform float uT;
const vec2 VP = vec2(1010.0, 372.0);                        // where the road runs to
const float FOC = 900.0, BOKEH = 46.0;
vec3 gLights[46]; vec2 gPos[46]; float gRad[46]; int gN;
// the street's lights at time t, projected. Lanterns stand on both kerbs every 22 m; three cars come the other way.
void lights(float t){
  gN = 0;
  for (int i = 0; i < 28; i++) {
    float side = i < 14 ? -1.0 : 1.0, k = float(i < 14 ? i : i - 14);
    float z = mod(k * 16.0 + (side > 0.0 ? 8.0 : 0.0) - t * 9.0, 224.0) + 6.0;          // nine metres a second: a street in the rain
    vec3 w = vec3(side > 0.0 ? 9.0 : -6.5, 5.4, z);
    float h = hash11(k + (side > 0.0 ? 50.0 : 0.0) + floor((k * 16.0 + (side > 0.0 ? 8.0 : 0.0) - t * 9.0) / 224.0) * 7.0);
    gPos[gN] = VP + vec2(w.x, -(w.y - 1.15)) * FOC / z;
    float near = smoothstep(6.0, 10.0, z);                                               // a lantern leaves the top of the screen as it passes
    gLights[gN] = mix(vec3(1.00, 0.985, 0.96), vec3(0.86, 0.93, 1.00), step(0.55, h)) * 2.6 * pow(20.0 / z, 0.85) * near * (0.7 + 0.6 * h) * smoothstep(210.0, 70.0, z);
    gRad[gN] = 0.42 + 11.0 / z + 0.15 * h;
    gN++;
  }
  for (int i = 0; i < 12; i++) {                                                          // lit windows along the street: dimmer, neutral
    float k = float(i), side = mod(k, 2.0) < 0.5 ? -1.0 : 1.0;
    float z = mod(k * 19.0 + 3.0 - t * 9.0, 228.0) + 8.0, lap = floor((k * 19.0 + 3.0 - t * 9.0) / 228.0);
    float h = hash11(k + 90.0 + lap * 13.0), h2 = hash11(k + 190.0 + lap * 5.0);
    gPos[gN] = VP + vec2(side * (12.5 + 3.0 * h), -(1.6 + 4.5 * h2 - 1.15)) * FOC / z;
    gLights[gN] = mix(vec3(1.0, 0.97, 0.94), vec3(0.90, 0.95, 1.0), h2) * 0.85 * pow(20.0 / z, 0.8) * smoothstep(8.0, 12.0, z) * (0.5 + h) * smoothstep(200.0, 60.0, z);
    gRad[gN] = 0.34 + 8.0 / z + 0.12 * h2;
    gN++;
  }
  for (int c = 0; c < 3; c++) {
    float z = mod(float(c) * 61.0 + 30.0 - t * 19.0, 183.0) + 7.0, fade = smoothstep(7.0, 12.0, z) * smoothstep(190.0, 150.0, z);
    for (int s = 0; s < 2; s++) {
      gPos[gN] = VP + vec2(-3.1 + (s == 0 ? -0.62 : 0.62), -(0.66 - 1.15)) * FOC / z;
      gLights[gN] = vec3(0.90, 0.95, 1.00) * 4.5 * pow(18.0 / z, 0.9) * fade;
      gRad[gN] = 0.45 + 12.0 / z;
      gN++;
    }
  }
}
// The street through the lens. p: design pixels. R: the disc a point of light is thrown into.
vec3 street(vec2 p, float R){
  float soft = R * 0.8 + 2.0;
  // sky: a cool grey, the last rose of the first telling low down; houses stand against it on both sides
  float e = (VP.y - p.y) / 402.0;
  vec3 sky = mix(vec3(0.170, 0.128, 0.122), vec3(0.036, 0.040, 0.050), smoothstep(-0.05, 0.85, e)) * 1.25;
  float dx = (p.x - VP.x) / 960.0, roof = 0.10 + 0.58 * abs(dx) * (0.75 + 0.5 * vnoise(vec2(p.x / 150.0, 3.0))) + 0.05 * vnoise(vec2(p.x / 61.0, 9.0));
  float wall = smoothstep(roof + soft / 402.0, roof - soft / 402.0, e) * smoothstep(0.02, 0.10, abs(dx) + 0.03);
  vec3 c = mix(sky, vec3(0.014, 0.015, 0.018), wall * 0.93);
  // the road: wet, carrying the low sky and a long smear under every light
  float below = smoothstep(-soft, soft, p.y - VP.y - 6.0);
  vec3 road = vec3(0.020, 0.021, 0.025) + vec3(0.150, 0.118, 0.112) * exp(-max(p.y - VP.y, 0.0) / 150.0) * 0.55;
  for (int i = 0; i < gN; i++) {
    vec2 d = p - vec2(gPos[i].x, 2.0 * VP.y - gPos[i].y + 14.0);
    road += gLights[i] * 0.030 * exp(-d.x * d.x / (2.0 * (R * 0.45 + 6.0) * (R * 0.45 + 6.0))) * exp(-abs(d.y) / 230.0) * smoothstep(0.0, 30.0, p.y - VP.y);
  }
  c = mix(c, road, below);
  // the lights: discs, a little brighter at the rim, as an open lens draws them
  for (int i = 0; i < gN; i++) {
    float d = length(p - gPos[i]), r = R * gRad[i];
    c += gLights[i] * smoothstep(r, r - 1.5 - 0.04 * r, d) * (0.70 + 0.30 * smoothstep(0.55 * r, r, d)) * (46.0 * 46.0) / (r * r + 60.0) * 0.15;
  }
  return c;
}
// a runner's fixed track down the glass
float trackX(float y, float col){ return (col + 0.5) * 118.0 + 30.0 * (vnoise(vec2(y / 70.0, col * 7.3)) - 0.5) + 12.0 * (vnoise(vec2(y / 23.0, col * 3.1 + 40.0)) - 0.5); }
void main(){
  vec2 p = PX; float t = uT;
  lights(t);
  // ---- the water on the glass. n: which way the surface leans (the lens it makes), m: coverage
  vec2 n = vec2(0.0); float m = 0.0, wet = 0.0, rdrop = 1.0; vec2 cdrop = p;
  // runners: one track a column; drops go down it in fits and starts, each leaving a wet trail that dries above it
  for (int k = -1; k <= 1; k++) {
    float col = floor(p.x / 118.0) + float(k), hc = hash11(col + 200.0);
    float speed = 70.0 + 150.0 * hc, cellH = 560.0;
    float fall = t * speed + 26.0 * sin(t * (1.3 + hc) + hc * 40.0) + 11.0 * sin(t * 3.7 + hc * 11.0);        // stick and slip
    float row = floor((p.y - fall) / cellH), h = hash21(vec2(col, row) + 300.0);
    for (int j = 0; j <= 1; j++) {                             // this cell's drop and the one below it (its trail reaches up into this cell)
      float rr = row + float(j), hh = hash21(vec2(col, rr) + 300.0);
      if (hh > 0.62) continue;
      float hy = (rr + 0.25 + 0.5 * hash21(vec2(col, rr) + 77.0)) * cellH + fall, rad = 8.0 + 9.0 * hash21(vec2(col, rr) + 13.0);
      vec2 c = vec2(trackX(hy, col), hy), d = (p - c) * vec2(1.0, p.y < c.y ? 0.72 : 1.0);                     // a head with a shoulder above it
      float dl = length(d);
      if (dl < rad) { float a = smoothstep(rad, rad * 0.78, dl); if (a > m) { m = a; n = d / rad; rdrop = rad; cdrop = c; } }
      float up = c.y - p.y;
      if (up > 0.0 && up < 420.0) {
        float w = rad * 0.95 * (1.0 - up / 620.0), tx = trackX(p.y, col), tr = smoothstep(w, w * 0.5, abs(p.x - tx)) * (1.0 - up / 420.0);
        wet = max(wet, tr);
        // what the runner leaves behind: beads strung along the trail
        float by = floor(p.y / 15.0), bh = hash21(vec2(col, by) + 500.0), br = 2.0 + 3.2 * bh;
        vec2 bc = vec2(trackX((by + 0.5) * 15.0, col) + (bh - 0.5) * w, (by + 0.5) * 15.0), bd = p - bc;
        float keep = step(0.45, hash21(vec2(col, by) + 900.0)) * smoothstep(420.0, 300.0, up) * smoothstep(rad, rad * 2.0, up);
        if (length(bd) < br && keep > 0.0) { float a = smoothstep(br, br * 0.7, length(bd)); if (a > m) { m = a; n = bd / br; rdrop = br; cdrop = bc; } }
      }
    }
  }
  // beads: three sizes; each swells, holds, and goes; a runner's trail wipes them
  for (int L = 0; L < 3; L++) {
    float cell = L == 0 ? 38.0 : L == 1 ? 70.0 : 128.0, seed = 40.0 * float(L) + 1000.0;
    vec2 g = p / cell, gi = floor(g), gf = fract(g) - 0.5;
    float h = hash21(gi + seed), h2 = hash21(gi + seed + 17.0), h3 = hash21(gi + seed + 31.0);
    if (h < (L == 0 ? 0.50 : L == 1 ? 0.42 : 0.55)) continue;
    float life = fract(h2 + t * 0.10 * (0.4 + h3)), size = smoothstep(0.0, 0.10, life) * (1.0 - smoothstep(0.86, 1.0, life));
    float r = cell * (0.08 + 0.24 * h3 * h3) * size;
    vec2 c = (gi + 0.5 + (vec2(h2, h3) - 0.5) * 0.5) * cell, d = (p - c) * vec2(1.0, 0.92);
    float a = smoothstep(r, r * 0.74, length(d)) * (1.0 - wet);
    if (r > 0.6 && a > m) { m = a; n = d / r; rdrop = r; cdrop = c; }
  }
  // ---- the picture
  // the glass between the drops: the street in discs, bent a little where the glass is wet
  vec2 q = p + 5.0 * (vec2(vnoise(p / 90.0 + t * 0.05), vnoise(p / 90.0 + 31.0)) - 0.5) + vec2(0.0, 6.0) * wet;
  vec3 c = street(q, BOKEH * (1.0 - 0.62 * wet)) * (1.0 - 0.22 * wet * (1.0 - wet) * 4.0 * 0.5 + 0.12 * wet);
  // a drop is a small strong lens: it holds the whole street, upside down, nearly sharp
  if (m > 0.0) {
    float n2 = min(dot(n, n), 1.0);
    vec2 s = VP + (cdrop - VP) * 0.30 - n * vec2(760.0, 430.0) * (0.65 + 0.35 * n2);
    vec3 inside = street(s, 420.0 / max(rdrop, 3.0) + 14.0) * 1.25;
    inside *= 0.22 + 0.78 * sqrt(1.0 - n2 * 0.96);                                       // the edge of a drop is steep and dark
    inside += vec3(0.190, 0.165, 0.165) * pow(n2, 4.0) * smoothstep(0.0, 0.9, n.y) + vec3(0.45) * smoothstep(0.16, 0.05, length(n - vec2(-0.38, -0.42))) * smoothstep(5.0, 9.0, rdrop);   // its lower lip catches the sky; a point of the cabin's own dim light sits high on it     // and its lower lip catches the sky
    c = mix(c, inside, m);
  }
  // ---- inside the car: the top of the dash and a wiper at rest, out of focus; the mirror's foot at the top
  float dash = smoothstep(-34.0, 34.0, p.y - (742.0 + 26.0 * (p.x - 960.0) * (p.x - 960.0) / (960.0 * 960.0)));
  vec2 wa = vec2(250.0, 778.0), wb = vec2(1560.0, 716.0), pa = p - wa, ba = wb - wa;
  float wd = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
  float wiper = smoothstep(22.0, 4.0, wd) * 0.9;
  vec2 md = (p - vec2(985.0, -14.0)) / vec2(170.0, 74.0);
  float mirror = smoothstep(1.25, 0.75, length(md * md * md * md) + length(md) * 0.9);
  c = mix(c, vec3(0.004, 0.0042, 0.005), max(max(dash, wiper), mirror));
  c += vec3(0.020, 0.018, 0.018) * dash * exp(-max(p.y - 742.0, 0.0) / 14.0) * 0.6;       // the dash's edge takes a little of the sky
  o = vec4(c, 1.0);
}`);
}
export function draw(ctx, t, opts) { ctx.pass(prog, { uT: t + (opts.t0 || 40) }); }
