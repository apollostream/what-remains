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

export const NS = 40;                                       // points of the string
export const keysGLSL = `
#define NS ${NS}
uniform vec3 uRO, uAO, uBO, uTO; uniform mat3 uRB, uAB, uBB, uTB; uniform vec3 uS[NS]; uniform vec3 uSBc, uSBh, uKC;
float sdSeg(vec3 p, vec3 a, vec3 b){ vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-12), 0.0, 1.0)); }
float sdString(vec3 p){                                       // a curve, not a wire: NS points, no straight run longer than a few millimetres where it bends
  float bd = sdBox(p - uSBc, uSBh);
  if (bd > 0.010) return bd;
  float d = 1e3;
  for (int i = 0; i < NS - 1; i++) d = min(d, sdSeg(p, uS[i], uS[i + 1]));
  return d - 0.00055;
}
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
  // the string: from the knot on the ring up out of frame (or lying where it fell), and the tag's own short loop,
  // which goes through the hole in the tag: a strand down each face, joined through the paper
  float st = sdString(p);
  vec3 tz = uTB[2] * 0.0007, th = uTO - uTB[1] * 0.0002;
  st = min(st, min(sdSeg(p, uS[0], th + tz), sdSeg(p, uS[0], th - tz)) - 0.00042);
  st = min(st, sdSeg(p, th + tz, th - tz) - 0.00042);
  st = min(st, length(p - uS[0]) - 0.0013);                                                   // the knot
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
    m.alb = vec3(0.84, 0.85, 0.87) * (0.92 + 0.12 * brush); m.metal = 1.0; m.F0 = 0.78; m.rough = 0.16 + 0.12 * brush + 0.10 * wear; m.coat = 1.0; m.cF0 = 0.80;
    if (id > 20.5 && id < 21.5 && q.y > -0.0215) {            // the moulded head: black, a fine spark-eroded grain, gone shiny at the edges
      m.alb = vec3(0.022, 0.022, 0.024) * (0.8 + 0.4 * vnoise(q.xy * 6000.0)); m.metal = 0.0; m.F0 = 0.045; m.rough = 0.42; m.coat = 0.25; m.cF0 = 0.04;
    }
  } else if (id < 23.5) {                                     // the tag: blank
    vec3 q = (p - uTO) * uTB;
    float f = 0.0;
    for (int i = 0; i < 4; i++) { vec2 r = rot(0.4 + 1.1 * float(i)) * (q.xy + 0.0015 * vec2(vnoise(q.xy * 330.0), vnoise(q.xy * 330.0 + 50.0))); f += vnoise(r * vec2(6500.0, 300.0) + float(i) * 19.0); }
    f = 0.5 * fbm(q.xy * 250.0) + 0.5 * f / 4.0;
    m.alb = vec3(0.80, 0.79, 0.765) * (0.90 + 0.14 * f); m.rough = 0.64; m.F0 = 0.035;
    m.thin = 1.15 * exp(-2.4 * (f - 0.45)); gThin = mix(vec3(1.0), vec3(1.0, 0.845, 0.80), uWarm);      // as the price tag: the sun comes through it, and what hangs behind it is a soft dark shape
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
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const perp = (v, y) => norm(sub(v, mul(y, dot(v, y))));       // v made square to y
export const STRING_L = 0.30;                                 // knot to the fingers that hold it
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
  const up = [anchor[0] - sx * STRING_L * 0.35, anchor[1] + STRING_L, anchor[2] - sz * STRING_L * 0.35];
  return { ring, a, b, tag, string: Array.from({ length: NS }, (_, i) => mix(anchor, up, i / (NS - 1))) };
}

// Where everything comes to rest. ground(r, n) -> { p, n }: the paint r metres to screen right and n metres toward
// the lens from where the keys' points touch it. The keys go over toward the lens and a little left, so the ring
// lies nearer the lens than the points; the tag lies beyond the ring, nearer still, clear of the steel; the string
// runs off to the right of the ring in a loose S and ends in a loop.
const FALL = norm([-0.42, 0.91]), TAGDIR = norm([-0.93, 0.36]), LEN = { a: 0.058, b: 0.050 };
const turn2 = (v, a) => [Math.cos(a) * v[0] - Math.sin(a) * v[1], Math.sin(a) * v[0] + Math.cos(a) * v[1]];
export function layout(ground) {
  const G = (q, h = 0) => { const g = ground(q[0], q[1]); return add(g.p, mul(g.n, h)); };
  const W = d => { const e = 0.01, g = ground(0, 0); return perp(sub(G([d[0] * e, d[1] * e]), g.p), g.n); };          // a direction on the paint, in the world
  const up = ground(0, 0).n;
  const R0 = mul(FALL, 0.071), dA = turn2(FALL, 0.20), dB = turn2(FALL, -0.26);                 // tip -> head, each key
  const hA = sub(R0, mul(turn2(FALL, 0.75), RING_R)), hB = sub(R0, mul(turn2(FALL, -0.80), RING_R));
  const knot = add(R0, mul(turn2(FALL, 0.5), RING_R)), tagHole = add(knot, mul(TAGDIR, 0.034));
  // the string's resting curve from the knot: its heading swings about screen right, and the last of it turns a loop
  const pts = [knot.slice()], n = 300; let th = Math.atan2(0.50, 0.87), q = knot.slice();
  for (let i = 1; i <= n; i++) {
    const s = STRING_L * i / n;
    th = Math.atan2(0.02, 1) + 1.15 * Math.sin(2 * Math.PI * s / 0.150 + 0.55) * (1 - 0.6 * ss(0.20, 0.27, s)) + 5.6 * ss(0.185, 0.30, s);
    q = [q[0] + Math.cos(th) * STRING_L / n, q[1] + Math.sin(th) * STRING_L / n]; pts.push(q.slice());
  }
  const curve = s => { const x = Math.min(Math.max(s / STRING_L, 0), 1) * n, i = Math.min(Math.floor(x), n - 1), f = x - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
  return { G, W, up, R0, dA, dB, hA, hB, knot, tagHole, curve,
    tipA: sub(hA, mul(dA, LEN.a)), tipB: sub(hB, mul(dB, LEN.b)) };
}
// The let-go. H: the set as it hangs at this instant (keys' points on the paint). b: seconds since they touched.
// Each key goes over about its own point; the ring rides the car key's head down; the string, let go, comes down
// on itself and lays its curve from the knot outward; the tag, paper, takes a second longer: it stands, slips,
// turns once about the upright as it tips, and lies flat. tagT: how long the tag takes.
export function settle(H, Lay, b, { tagT = 1.3, release = 0.04 } = {}) {
  const { G, W, up } = Lay;
  const over = (b0, T) => { const u = Math.min(Math.max((b - b0) / T, 0), 1), w = u * u;                 // a thing falling over: slow, then all at once; one small rebound
    return w - (b > b0 + T ? 0.07 * Math.exp(-(b - b0 - T) * 13) * Math.abs(Math.sin((b - b0 - T) * 30)) : 0); };
  const key = (Hk, tipRest, d, len, hHole, hTip, w) => {
    const tip0 = sub(Hk.o, mul(Hk.y, len)), tip = mix(tip0, G(tipRest, hTip), Math.min(w * 1.5, 1));
    const th = (Math.PI / 2 - Math.atan2(hHole - hTip, len)) * w, y = norm(add(mul(Hk.y, Math.cos(th)), mul(W(d), Math.sin(th))));
    return { o: add(tip, mul(y, len)), y, z: perp(mix(Hk.z, up, ss(0.15, 0.9, w)), y) };
  };
  const wa = over(0, 0.34), wb = over(0.05, 0.38), wr = over(0.03, 0.40);
  const a = key(H.a, Lay.tipA, Lay.dA, LEN.a, 0.0036, 0.0012, wa), bk = key(H.b, Lay.tipB, Lay.dB, LEN.b, 0.0013, 0.0012, wb);
  const thr = Math.PI / 2 * wr, ry = norm(add(mul(H.ring.y, Math.cos(thr)), mul(W(sub(Lay.R0, Lay.hA)), Math.sin(thr))));
  const ringO = mix(add(mix(a.o, bk.o, 0.5), mul(ry, RING_R - 0.0008)), G(Lay.R0, 0.0012), ss(0.6, 1, wr));
  const ring = { o: ringO, y: ry, z: perp(mix(H.ring.z, up, ss(0.1, 0.9, wr)), ry) };
  const knot = mix(add(ring.o, mul(ry, RING_R)), G(Lay.knot, 0.0022), ss(0.5, 1, wr));
  // the string
  const tau = Math.max(b - release, 0), sL = Math.min(0.5 * 6.5 * tau * tau, STRING_L + 0.05), soft = 0.010;
  const string = Array.from({ length: NS }, (_, i) => {
    const s = STRING_L * i / (NS - 1), x = (s - sL) / soft, h = soft * (x > 20 ? x : Math.log(1 + Math.exp(x)));       // how high this point still stands: zero once it is down, rounded where it meets the paint
    const g = Math.max(s - h, 0), c = Lay.curve(g), c2 = Lay.curve(g + 0.004), tan = W(sub(c2, c));
    let p = add(G(c, 0.0007), add(mul([0, 1, 0], h), mul(tan, 0.45 * Math.min(tau * 7, 1) * h * h / STRING_L + 0.010 * Math.min(tau * 7, 1) * Math.sin(h * 30 + b * 9) * Math.min(h * 8, 1))));     // the standing part leans the way it is being laid, and sways
    return add(p, mul(sub(knot, G(Lay.knot, 0.0007)), Math.exp(-g / 0.022)));                                       // what has not yet been laid stands over the knot, wherever the ring has taken it; the first of what lies is drawn after it
  });
  // the tag
  const u = Math.min(Math.max((b - 0.05) / tagT, 0), 1), tip_ = Math.pow(ss(0.10, 1, u), 1.25), phi = Math.PI / 2 * tip_;
  const psi1 = Math.atan2(-TAGDIR[1], -TAGDIR[0]), d0 = perp(H.tag.z, up);                                        // its long axis at rest: from its tip back to the hole
  const psi0 = Math.atan2(dot(d0, W([0, 1])), dot(d0, W([1, 0])));
  const psi = psi1 + (psi0 - psi1 + 2 * Math.PI) * (1 - ss(0.0, 0.92, u)), d = add(mul(W([1, 0]), Math.cos(psi)), mul(W([0, 1]), Math.sin(psi)));
  const hole0 = H.tag.o, rest = G(Lay.tagHole, 0.0005), air = 0.014 * Math.sin(Math.PI * Math.min(u * 1.15, 1)) * (1 - u) + 0.006 * Math.sin(u * 19) * (1 - u) * u;
  const path = add(mix(add(G(Lay.knot, 0), mul(up, dot(sub(hole0, G(Lay.knot, 0)), up))), rest, ss(0.05, 0.85, u)), mul(up, 0));
  const hgt = 0.043 * Math.cos(phi) + 0.0006 + air;                                                                // its lower end must clear the paint whatever its tilt
  const base = add(mix(G(Lay.knot, 0), G(Lay.tagHole, 0), ss(0.05, 0.85, u)), mul(up, hgt));
  const o = mix(hole0, base, ss(0, 0.22, u));
  const y = norm(mix(H.tag.y, add(mul(up, Math.cos(phi)), mul(d, Math.sin(phi))), ss(0, 0.15, u)));
  const tag = { o, y, z: perp(add(mul(up, -Math.sin(phi)), mul(d, Math.cos(phi))), y) };
  return { ring, a, b: bk, tag, string: [knot, ...string.slice(1)] };
}
const basis = p => { const y = norm(p.y), x = norm(cross(y, p.z)), z = cross(x, y); return [...x, ...y, ...z]; };   // columns x, y, z (as GL wants a mat3)
export function keyUniforms(pose) {
  const S = pose.string, lo = [0, 1, 2].map(k => Math.min(...S.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...S.map(p => p[k])));
  return { uRO: pose.ring.o, uRB: basis(pose.ring), uAO: pose.a.o, uAB: basis(pose.a), uBO: pose.b.o, uBB: basis(pose.b), uTO: pose.tag.o, uTB: basis(pose.tag),
    uS: S.flat(), uSBc: lo.map((v, k) => (v + hi[k]) / 2), uSBh: lo.map((v, k) => (hi[k] - v) / 2 + 0.001), uKC: pose.ring.o };
}
