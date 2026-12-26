// keys.js : the keys on a string. A prop for the macro stage. A split ring, two keys (a car key with a moulded
// head, a small steel door key), a blank paper tag on its own short loop, and the string they hang from, which
// leaves the top of the frame: no hand is ever seen.
//   keysGLSL                    vec2 keysMap(vec3 p); void keysMaterial(p, n, id, m)   (ids 20 .. 25)
//   hanging(t, anchor)          the set hanging from `anchor` (the knot on the ring), turning and swinging
//   lying(frame)                the set lying on the paint at a frame of the bonnet
//   blend(a, b, w)              from one to the other, part by part (w: {ring, keyA, keyB, tag, string[4]})
//   keyUniforms(pose)           uniform values
// A part's pose is { o, y, z }: where its origin is, the way its long axis points, the way its flat face looks.
// Keys: origin at the hole in the head, blade toward -y, 2 mm thick, bevelled, with a groove and cuts.
export const KEY_TIP = 0.058;                                // hole to tip, metres
export const RING_R = 0.0125;

export const keysGLSL = `
uniform vec3 uRO, uAO, uBO, uTO; uniform mat3 uRB, uAB, uBB, uTB; uniform vec3 uS0, uS1, uS2, uS3, uS4, uKC;
float extrude(float d2, float z, float h, float bevel){ float d = max(d2, abs(z) - h); return max(d, (d2 + abs(z) - h + bevel) * 0.70711); }
float cuts(float y, float seedv){                             // the bitting: a row of flat-bottomed notches, each its own depth
  float k = (-y - 0.022) / 0.0042, c = floor(k), f = fract(k);
  float depth = (c >= 0.0 && c < 7.0) ? 0.0006 + 0.0017 * hash11(c + seedv) : 0.0;
  return depth * smoothstep(0.0, 0.28, f) * smoothstep(1.0, 0.72, f);
}
float sdKey(vec3 q, float kind){
  // head: the car key's is moulded plastic, thick and soft-edged; the door key's is a steel disc
  float head = kind < 0.5 ? extrude(sdBox2(q.xy + vec2(0.0, 0.0085), vec2(0.0085, 0.0090)) - 0.0045, q.z, 0.0034, 0.0016)
                          : extrude(length(q.xy + vec2(0.0, 0.0060)) - 0.0105, q.z, 0.0010, 0.0004);
  head = max(head, 0.0027 - length(q.xy));                                                   // the hole
  float w = kind < 0.5 ? 0.0041 : 0.0034, L = kind < 0.5 ? 0.0580 : 0.0500;
  float b2 = sdBox2(q.xy + vec2(0.0, 0.5 * (L + 0.016)), vec2(w, 0.5 * (L - 0.016)));
  b2 = max(b2, q.x - (w - cuts(q.y, kind * 9.0 + 2.0)));                                       // cuts along one edge
  b2 = max(b2, dot(vec2(abs(q.x), -q.y) - vec2(0.0, L), vec2(0.8944, 0.4472)));               // the point
  float groove = 0.00034 * smoothstep(0.0011, 0.0005, abs(q.x + 0.0009));
  float blade = extrude(b2, q.z, 0.0010 - groove, 0.0004);
  return min(head, blade) - 0.00008;
}
float sdTag(vec3 q){                                           // 28 by 48 mm, the corners at the hole end clipped; origin at the hole
  vec2 b = vec2(q.x, q.y + 0.0185);
  float d2 = sdBox2(b, vec2(0.014, 0.024) - 0.001) - 0.001;
  d2 = max(d2, dot(vec2(abs(b.x), b.y) - vec2(0.014, 0.018), vec2(0.70711)));
  d2 = max(d2, 0.0016 - length(q.xy));
  float z = q.z - 0.9 * q.x * q.x - 0.5 * q.y * q.y;                                          // paper that has been in a pocket
  return max(d2, abs(z) - 0.00016) - 0.00005;
}
vec2 keysMap(vec3 p){
  float bd = length(p - uKC) - 0.12;
  // the string: from the top of frame to the knot on the ring, and a short loop to the tag
  float st = min(min(sdCapsule(p, uS0, uS1, 0.00055), sdCapsule(p, uS1, uS2, 0.00055)), min(sdCapsule(p, uS2, uS3, 0.00055), sdCapsule(p, uS3, uS4, 0.00055)));
  st = min(st, sdCapsule(p, uS0, uTO, 0.00042));
  st = min(st, length(p - uS0) - 0.0013);                                                     // the knot
  vec2 r = vec2(st, 24.0);
  if (bd > 0.03) return bd < r.x ? vec2(bd, 20.0) : r;
  vec3 q = (p - uRO) * uRB;
  float ring = min(sdTorus(vec3(q.x, q.z - 0.00055, q.y), ${RING_R.toFixed(4)}, 0.00052), sdTorus(vec3(q.x, q.z + 0.00055, q.y), ${RING_R.toFixed(4)}, 0.00052));
  if (ring < r.x) r = vec2(ring, 20.0);
  float a = sdKey((p - uAO) * uAB, 0.0);
  if (a < r.x) r = vec2(a, 21.0);
  float b = sdKey((p - uBO) * uBB, 1.0);
  if (b < r.x) r = vec2(b, 22.0);
  float t = sdTag((p - uTO) * uTB);
  if (t < r.x) r = vec2(t, 23.0);
  return r;
}
void keysMaterial(vec3 p, vec3 n, float id, inout Mat m){
  if (id < 22.5) {                                            // steel: brushed along the blade, polished where it has worn
    vec3 q = id < 20.5 ? (p - uRO) * uRB : (id < 21.5 ? (p - uAO) * uAB : (p - uBO) * uBB);
    float brush = vnoise(vec2(q.x * 9000.0, q.y * 300.0)), wear = fbm(q.xy * 500.0);
    m.alb = vec3(0.78, 0.79, 0.81) * (0.92 + 0.12 * brush); m.metal = 1.0; m.F0 = 0.70; m.rough = 0.20 + 0.14 * brush + 0.10 * wear; m.coat = 1.0; m.cF0 = 0.75;
    if (id > 20.5 && id < 21.5 && q.y > -0.0215) {            // the moulded head: black, a fine spark-eroded grain, gone shiny at the edges
      m.alb = vec3(0.022, 0.022, 0.024) * (0.8 + 0.4 * vnoise(q.xy * 6000.0)); m.metal = 0.0; m.F0 = 0.045; m.rough = 0.42; m.coat = 0.25; m.cF0 = 0.04;
    }
  } else if (id < 23.5) {                                     // the tag: blank
    vec3 q = (p - uTO) * uTB;
    float f = 0.0;
    for (int i = 0; i < 4; i++) { vec2 r = rot(0.4 + 1.1 * float(i)) * (q.xy + 0.0015 * vec2(vnoise(q.xy * 330.0), vnoise(q.xy * 330.0 + 50.0))); f += vnoise(r * vec2(6500.0, 300.0) + float(i) * 19.0); }
    f = 0.5 * fbm(q.xy * 250.0) + 0.5 * f / 4.0;
    m.alb = vec3(0.80, 0.79, 0.765) * (0.90 + 0.14 * f); m.rough = 0.64; m.F0 = 0.035;
    m.thin = 0.85 * exp(-2.2 * (f - 0.45)); gThin = mix(vec3(1.0), vec3(1.0, 0.845, 0.80), uWarm);
  } else {                                                    // the string: two plies of cotton
    float tw = fract(dot(p, vec3(310.0, 900.0, 270.0)));
    m.alb = vec3(0.70, 0.68, 0.64) * (0.72 + 0.28 * smoothstep(0.0, 0.5, abs(tw - 0.5) * 2.0)); m.rough = 0.8; m.F0 = 0.03; m.fuzz = 0.5; m.thin = 0.15;
  }
}`;

// ---- poses
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / Math.hypot(...a));
const rotY = (v, a) => [Math.cos(a) * v[0] + Math.sin(a) * v[2], v[1], -Math.sin(a) * v[0] + Math.cos(a) * v[2]];
// a part hanging: long axis up, swung by (sx, sz) radians, its face turned yaw about the vertical
const hang = (o, yaw, sx, sz) => ({ o, y: norm([Math.sin(sx), Math.cos(sx) * Math.cos(sz), Math.sin(sz)]), z: rotY([0, 0, 1], yaw) });

// The set hanging from the knot `anchor`. t drives the turning and the small swings; touch: the instant the two keys meet.
export function hanging(t, anchor, { touch = 3.0, calm = 0 } = {}) {
  const d = Math.exp(-t / 6) * (1 - calm);
  const yaw = 0.55 + 0.42 * t * (0.35 + 0.65 * Math.exp(-t / 5)) + 0.5 * Math.sin(2 * Math.PI * t / 3.7 + 1) * (0.4 + 0.6 * d);       // the string unwinds, and winds a little back
  const sx = 0.055 * d * Math.sin(2 * Math.PI * t / 0.78), sz = 0.03 * d * Math.sin(2 * Math.PI * t / 0.83 + 1);
  const ring = hang(add(anchor, mul(norm([Math.sin(sx), Math.cos(sx) * Math.cos(sz), Math.sin(sz)]), -RING_R)), yaw, sx, sz);
  const foot = add(ring.o, mul(ring.y, -RING_R + 0.0008));                                    // where the keys ride on the ring
  // each key swings on the ring with its own period; they close on each other once, at `touch`, and part again
  const close = Math.exp(-Math.pow((t - touch) / 0.16, 2));
  const a = hang(add(foot, mul(ring.z, 0.0015)), yaw + 0.42 - 0.30 * close, sx * 1.6 + 0.12 * (1 - close) + 0.02 * Math.sin(t * 7.1), sz * 1.4);
  const b = hang(add(foot, mul(ring.z, -0.0016)), yaw - 0.50 + 0.35 * close, sx * 1.9 - 0.15 * (1 - close) + 0.025 * Math.sin(t * 8.3 + 2), sz * 1.2);
  // the tag on its own loop of string: paper, so it turns more than steel does
  const ty = yaw * 0.45 + 1.9 + 0.9 * Math.sin(2 * Math.PI * t / 2.9) * (0.35 + 0.65 * d) + 0.25 * Math.sin(t * 4.4);
  const side = rotY([1, 0, 0], yaw);
  const tag = hang(add(anchor, add(mul(side, 0.019), [0.004 * Math.sin(t * 2.6), -0.030, 0])), ty, -0.10 + sx * 2.2, 0.06 + sz * 2 + 0.05 * Math.sin(t * 3.1));
  const up = [anchor[0] - 0.5 * sx * 0.02, anchor[1] + 0.5, anchor[2]];
  return { ring, a, b, tag, string: [anchor, mix(anchor, up, 0.25), mix(anchor, up, 0.5), mix(anchor, up, 0.75), up] };
}
// The set lying on the paint. frame: { o, ux, uy, uz } of the bonnet where the ring comes to rest.
export function lying(frame) {
  const P = (x, z, h) => add(frame.o, add(mul(frame.ux, x), add(mul(frame.uz, z), mul(frame.uy, h))));
  const D = (x, z) => norm(add(mul(frame.ux, x), mul(frame.uz, z)));
  // a key lies with its head toward the ring: its long axis (+y, tip to head) points from tip to ring
  const key = (hx, hz, dx, dz, h) => ({ o: P(hx, hz, h), y: D(-dx, -dz), z: frame.uy });
  return {
    ring: { o: P(0, 0, 0.0011), y: D(0.3, 1), z: frame.uy },
    a: key(0.010, 0.004, 1, 0.28, 0.0036), b: key(0.006, -0.009, 0.55, -1, 0.0012),
    tag: { o: P(0.022, -0.052, 0.0005), y: D(-0.5, 0.85), z: frame.uy },
    string: [P(-0.0125 * 0.29, -0.0125 * 0.96, 0.002), P(-0.022, -0.040, 0.0007), P(-0.050, -0.058, 0.0007), P(-0.083, -0.062, 0.0007), P(-0.113, -0.050, 0.0007)],
  };
}
const part = (a, b, w, hop = 0, n = [0, 1, 0]) => ({ o: add(mix(a.o, b.o, w), mul(n, hop)), y: norm(mix(a.y, b.y, w)), z: norm(mix(a.z, b.z, w)) });
// w: { ring, a, b, tag, string: [5], hop: {...} } in 0..1; hop: metres off the paint along n (a bounce, a flutter)
export function blend(A, B, w, n) {
  const h = w.hop || {};
  return { ring: part(A.ring, B.ring, w.ring, h.ring || 0, n), a: part(A.a, B.a, w.a, h.a || 0, n), b: part(A.b, B.b, w.b, h.b || 0, n), tag: part(A.tag, B.tag, w.tag, h.tag || 0, n),
    string: A.string.map((p, i) => add(mix(p, B.string[i], w.string[i]), mul(n, (h.string || [])[i] || 0))) };
}
const basis = p => { const y = norm(p.y), x = norm(cross(y, p.z)), z = cross(x, y); return [...x, ...y, ...z]; };   // columns x, y, z (as GL wants a mat3)
export function keyUniforms(pose) {
  return { uRO: pose.ring.o, uRB: basis(pose.ring), uAO: pose.a.o, uAB: basis(pose.a), uBO: pose.b.o, uBB: basis(pose.b), uTO: pose.tag.o, uTB: basis(pose.tag),
    uS0: pose.string[0], uS1: pose.string[1], uS2: pose.string[2], uS3: pose.string[3], uS4: pose.string[4], uKC: pose.ring.o };
}
