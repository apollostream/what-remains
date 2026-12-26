// math.js : seeded random, hash noise, vec3, mat4 and the camera. Plain arrays, column-major matrices (as GL).

// ---- random. Nothing in the film may call Math.random (the page replaces it with a function that throws).
export function mulberry32(seed) {                 // const rnd = mulberry32(7); rnd() -> [0, 1)
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashInt(n) {                        // integer -> 32-bit integer
  n = Math.imul((n | 0) ^ ((n | 0) >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
export const hash1 = n => hashInt(n) / 4294967296;                                   // integer -> [0, 1)
export const hash2 = (i, j, seed = 0) => hashInt(i + hashInt(j + hashInt(seed))) / 4294967296;
const fade = u => u * u * (3 - 2 * u);
export function noise2(x, y, seed = 0) {            // value noise, [0, 1), one feature per unit
  const i = Math.floor(x), j = Math.floor(y), u = fade(x - i), v = fade(y - j);
  const a = hash2(i, j, seed), b = hash2(i + 1, j, seed), c = hash2(i, j + 1, seed), d = hash2(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm2(x, y, octaves = 5, seed = 0) { // [0, 1)
  let s = 0, a = 0.5;
  for (let k = 0; k < octaves; k++) { s += a * noise2(x, y, seed + k); x *= 2.02; y *= 2.02; a *= 0.5; }
  return s / (1 - Math.pow(0.5, octaves));
}

// ---- scalars and vec3
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a, b, u) => a + (b - a) * u;
export const smoothstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u],
};

// ---- mat4
export const m4 = {
  identity: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) {                                       // a * b : b is applied first
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  translate: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  scale: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rotateX: a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  rotateY: a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rotateZ: a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  lookAt(eye, target, up = [0, 1, 0]) {             // view matrix: camera at eye, looking at target, -z forward
    const f = v3.norm(v3.sub(target, eye)), s = v3.norm(v3.cross(f, up)), u = v3.cross(s, f);
    return [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -v3.dot(s, eye), -v3.dot(u, eye), v3.dot(f, eye), 1];
  },
  // Projection for a lens of focal length f (mm) on the film's sensor: Super 35, 24.89 mm wide, cropped to 2.39:1.
  perspective(focalMM, near = 0.1, far = 1000, aspect = 1920 / 804) {
    const sx = 2 * focalMM / SENSOR_W, sy = sx * aspect;
    return [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
  },
  transformPoint(m, p) {                            // -> [x, y, z, w]
    return [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
  },
};
export const SENSOR_W = 24.89;                      // mm

// camera({eye, target, up, focal, near, far}) -> { view, proj, viewProj, eye, right, up, fwd, tan, focalPx, project(p) }
// focalPx is the focal length in design pixels: a thing of width w at distance d is w * focalPx / d pixels wide.
// right, up, fwd and tan = [tanHalfFovX, tanHalfFovY] are for raymarchers: the ray through vUv is
//   normalize(fwd + right * (vUv.x * 2 - 1) * tan.x + up * (vUv.y * 2 - 1) * tan.y)
// project(p) gives [x, y, depth] in design pixels (1920 by 804, y down); depth is distance along the view axis.
export function camera({ eye, target, up = [0, 1, 0], focal = 35, near = 0.1, far = 1000 }) {
  const view = m4.lookAt(eye, target, up), proj = m4.perspective(focal, near, far), viewProj = m4.mul(proj, view);
  const fwd = v3.norm(v3.sub(target, eye)), right = v3.norm(v3.cross(fwd, up)), tx = SENSOR_W / (2 * focal);
  return { view, proj, viewProj, eye, fwd, right, up: v3.cross(right, fwd), tan: [tx, tx * 804 / 1920], focalPx: focal / SENSOR_W * 1920,
    project(p) { const c = m4.transformPoint(viewProj, p); return [(c[0] / c[3] * 0.5 + 0.5) * 1920, (0.5 - c[1] / c[3] * 0.5) * 804, c[3]]; } };
}
