// bonnet.js : the bonnet set. The car's bonnet as a table top for the object shots of S02 (the folder, the card,
// the keys' shadow), in LOW_SUN and in NEUTRAL. It is the same car in the same world: this file only knows where
// the bonnet's surface is, so that a prop can be laid on it, and where the camera stands.
//   const b = world.bonnet;
//   b.at(x, z)            -> { p: [x, y, z], n: [nx, ny, nz] }   the paint under (x, z), metres, world axes
//   b.frame(x, z, yaw)    -> { o, ux, uy, uz }   a frame lying on the paint there: uy is the normal, ux is turned
//                            yaw degrees from the car's nose toward the road. For a prop's own coordinates.
//   b.area                -> the usable table: x 1.05 .. 1.80 (cowl to nose), z -0.60 .. 0.60 (kerb side to road side)
//   b.views.table | wide | edge   camera recipes (world.cameras.bonnetTable() and so on)
// Where the light is. Views table and wide are lit with rigs.LOW_SUN_TABLE or NEUTRAL_TABLE (rigs.js: the sun
// cheated round to azimuth 100 and up to 13 degrees, so that it rakes the bonnet). The buyer stands on the pavement
// at the kerb-side wing and has the sun ahead and to the right: things on the bonnet throw long shadows toward the
// lower left, and whoever stands at the road-side wing shades the bonnet from the right. The view `edge` looks
// from the nose back into the real sun (rigs.LOW_SUN or NEUTRAL, azimuth 140), low over the paint: the sun lies in
// the lacquer and flares on the bonnet's edge.
import { CAR, PROFILE } from './dims.js';

const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
function topAt(u) {                                           // the top of the side elevation at distance u back from the nose
  let y = -1;
  for (let i = 0; i < PROFILE.length; i++) {
    const a = PROFILE[i], b = PROFILE[(i + 1) % PROFILE.length];
    if ((a[0] - u) * (b[0] - u) <= 0 && a[0] !== b[0]) y = Math.max(y, a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]));
  }
  return y;
}
// the same shape the shader draws (glsl.js sideCoord): the nose is bowed in plan and the bonnet is crowned
function heightAt(x, z) {
  const u = CAR.L / 2 - x, z2 = Math.min(z * z / (CAR.halfW * CAR.halfW), 1.6);
  const f = ss(1.5, 0, u), r = ss(2.9, 4.0, u), bow = z2 * (0.17 + 0.20 * z2) * f - z2 * (0.07 + 0.11 * z2) * r;
  const top = topAt(u - bow);
  let y = top;
  for (let i = 0; i < 6; i++) y = top - 0.065 * z2 * ss(0.55, 0.95, y);
  return y;
}
const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function makeBonnet() {
  const at = (x, z) => {
    const e = 0.004, y = heightAt(x, z);
    const n = norm([-(heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), 1, -(heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)]);
    return { p: [x, y, z], n };
  };
  const frame = (x, z, yaw = 0) => {
    const { p, n } = at(x, z), a = yaw * Math.PI / 180;
    const uz = norm(cross([Math.cos(a), 0, Math.sin(a)], n)), ux = cross(n, uz);
    return { o: p, ux, uy: n, uz };
  };
  const views = {
    table: { eye: [0.98, 1.58, -1.42], target: [1.62, 0.86, 0.05], focal: 35, fstop: 2.8, focusAt: [1.42, 0.90, 0.05] },      // the buyer's look down at the bonnet, from the pavement by the kerb-side wing: the sun ahead and to the right
    wide:  { eye: [1.05, 1.95, -1.85], target: [1.46, 0.84, 0.12], focal: 25, fstop: 2.8 },      // the whole table from over the kerb-side wing
    edge:  { eye: [2.50, 1.02, -0.98], target: [1.25, 0.885, 0.28], focal: 50, fstop: 2.0, focusAt: [1.55, 0.88, 0.0] },   // from the nose, low, into the sun
  };
  return { at, frame, views, area: { x: [1.05, 1.80], z: [-0.60, 0.60] }, demoProp };
}

// A worked example of a prop (README.md, "A prop in the same light"): a closed folder of cream board lying on the
// bonnet with a white card on it. Not the film's folder: the object team builds that. Coordinates come from
// frame(): uF* is the folder's frame, the card lies on the folder, turned a little.
const demoProp = {
  uniforms: 'uniform vec3 uFO, uFX, uFY, uFZ; uniform vec3 uPaper, uCard; uniform vec4 uCardAt;',
  sdf: `
vec3 propLocal(vec3 p){ vec3 d = p - uFO; return vec3(dot(d, uFX), dot(d, uFY), dot(d, uFZ)); }
float sdProp(vec3 p){
  vec3 q = propLocal(p);
  vec3 a = abs(q - vec3(0.0, 0.0075, 0.0)) - vec3(0.158, 0.0060, 0.118);                      // the folder: 316 by 236 by 15 mm
  float folder = length(max(a, 0.0)) + min(max(a.x, max(a.y, a.z)), 0.0) - 0.0015;
  float cs = cos(uCardAt.z), sn = sin(uCardAt.z); vec2 c = q.xz - uCardAt.xy; c = vec2(cs * c.x + sn * c.y, -sn * c.x + cs * c.y);
  vec3 b = abs(vec3(c.x, q.y - 0.0158, c.y)) - vec3(0.045, 0.0003, 0.0275);                   // the card: 90 by 55 mm
  float card = length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - 0.0003;
  return min(folder, card);
}`,
  surface: `
void propSurface(vec3 p, vec3 n, out vec3 alb, out float rough, out float F0, out float thin){
  vec3 q = propLocal(p);
  float fibre = 0.92 + 0.16 * fbm(q.xz * 220.0) - 0.05 * vnoise(q.xz * vec2(900.0, 60.0));    // board: fibres, a little grain along its length
  alb = uPaper * fibre; rough = 0.55; F0 = 0.035; thin = 0.0;
  if (abs(q.y - 0.0075) < 0.0052 && abs(n.y) < 0.5) alb *= 0.72 + 0.28 * step(0.5, fract(q.y * 900.0));   // the edges: leaves of paper
  if (q.y > 0.0150) { alb = uCard * (0.97 + 0.06 * vnoise(q.xz * 500.0)); rough = 0.40; F0 = 0.04; }
}`,
  box: { c: [1.42, 0.90, 0.05], h: [0.30, 0.08, 0.30] },
};
