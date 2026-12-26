// kB_keys.js : the keys on a string, twice. Both from where you stand, at the kerb-side wing, looking across the
// bonnet toward the road, under the kerb lead's table sun (rigs.js: azimuth 100, elevation 13).
//   take (S02.6, 64.5 to 69.0, the default): low, 100 mm, along the sun's own line: the sun lies in the lacquer as a
//        disc of glare, and a set of keys comes down into frame on the string of a blank paper tag in front of it
//        and hangs there turning: steel with the light on its edges, the paper lit through. The two keys touch
//        once at 3.0 (67.5: key sound 1 of 3). No hand: the string leaves the top of frame.
//   give (S10.1, 442.5 to 452.5; opts.mode 'give', grade 'neutral'): the same place from higher (85 mm, looking down
//        29 degrees from 1.7 m: your own eye), in neutral dusk light, so that what lies on the paint can be seen lying. The keys hang over
//        the bonnet. At 6.5 (449.0) the string is let slip: they go down the last hand's breadth, their points touch
//        the metal at 7.0 (449.5: key sound 3 of 3) and they go over toward you; the string comes down after them
//        and lies in a loose curve; and the paper tag, which is paper, takes a second longer: it turns once as it
//        tips and lies flat on your side of the keys.
//   opts: mode ('take' | 'give'), grade ('warm' | 'neutral'), samples (24), cam {..} (for looking only)
import { createStage, STREET } from '../world/props/stage.js';
import { fitBonnet, tableGLSL, surface } from '../world/props/table.js';
import { keysGLSL, hanging, layout, settle, keyUniforms } from '../world/props/keys.js';
export const id = 'kB_keys';
export const duration = 10;
let stage, fit, S;
export const T = { down: 1.25, touch: 3.0, letGo: 6.5, metal: 7.0, tagFlat: 8.35 };
const SUN = [100, 13], EYE0 = [1.838, 1.207, -1.387];         // the table sun; about where the take's lens stands (init puts it exactly on the sun's mirror line)
const HUNG = { take: 0.125, give: 0.107 }, TIPS = 0.0825;      // the knot's height over the paint while they hang; knot to the car key's point

const GLSL = c => `${STREET}${tableGLSL(c)}${keysGLSL}
vec2 map(vec3 p){ vec2 a = tableMap(p), b = keysMap(p); return b.x < a.x ? b : a; }
void material(vec3 p, vec3 n, float id, inout Mat m){ if (id > 89.5) tableMaterial(p, n, id, m); else keysMaterial(p, n, id, m); }
vec3 backdrop(vec3 pin, vec3 rd){ return tableBackdrop(pin, uEye, 1.0); }
vec3 backdropR(vec3 r){ return street(r); }
`;
export async function init(ctx) {
  fit = fitBonnet(); stage = await createStage(ctx, { glsl: GLSL(fit.c), steps: 200, gate: true });
  const { v3 } = ctx.math, surf = surface(fit.c), sun = stage.dirFrom(...SUN);
  // where the sun lies in the lacquer for the take's lens: the point of the bonnet whose mirror shows it the sun
  let best = null;
  const tryAt = (x, z) => { const { p, n } = surf.at(x, z), v = v3.norm(v3.sub(p, EYE0)), r = v3.sub(v, v3.scale(n, 2 * v3.dot(v, n))), k = v3.dot(r, sun); if (!best || k > best.k) best = { k, p }; };
  for (let x = 1.0; x <= 1.9; x += 0.01) for (let z = -0.8; z <= 0.8; z += 0.01) tryAt(x, z);
  const c0 = best.p; for (let x = c0[0] - 0.012; x <= c0[0] + 0.012; x += 0.001) for (let z = c0[2] - 0.012; z <= c0[2] + 0.012; z += 0.001) tryAt(x, z);
  // the keys hang on the line from the lens to that point, 0.30 m short of it: against the sun
  const dir = v3.norm(v3.sub(best.p, EYE0)), K = v3.sub(best.p, v3.scale(dir, 0.30)), eye = v3.sub(K, v3.scale(dir, 1.02));      // 1.02 m from the keys, on the same line: the mirror point does not move
  const right = v3.norm([-dir[2], 0, dir[0]]), lens = v3.norm([-dir[0], 0, -dir[2]]);            // screen right, and toward the lens, along the ground
  const ground = (r, n) => surf.at(K[0] + right[0] * r + lens[0] * n, K[2] + right[2] * r + lens[2] * n);
  S = { sun, eye, glint: best.p, dir, right, lens, ground, lay: layout(ground), spot: ground(0, 0) };
}

const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export function pose(ctx, t, mode) {
  const { v3 } = ctx.math, o = S.spot.p;
  if (mode !== 'give') {
    // let down into frame on the string: quick, slowing, and a small bob when the string takes the weight
    const u = ctx.ease.span(t, -0.15, T.down + 0.15), y = 0.24 * Math.pow(1 - u, 2.2) + 0.004 * Math.exp(-Math.max(t - T.down, 0) * 3.2) * Math.sin(Math.max(t - T.down, 0) * 17) * (t > T.down ? 1 : 0);
    return hanging(t + 0.6, v3.add(o, [0, HUNG.take + y, 0]), { touch: T.touch + 0.6 });
  }
  // the string slips through the fingers that hold it: slowly, then faster, and the points meet the paint at T.metal
  const u = ctx.ease.span(t, T.letGo, T.metal - T.letGo), low = (HUNG.give - TIPS) * u * u;
  const H = hanging(Math.min(t, T.metal) + 9, v3.add(o, [0, HUNG.give - low, 0]), { touch: -9, calm: 0.8 });
  if (t <= T.metal) return H;
  return settle(H, S.lay, t - T.metal, { tagT: T.tagFlat - T.metal - 0.05 });
}
export function draw(ctx, t, opts = {}) {
  const give = opts.mode === 'give', neutral = opts.grade === 'neutral', { v3 } = ctx.math;
  const L = stage.light(neutral ? 'neutral' : 'warm', S.sun, give ? { sun: 0.55, glow: 0.7, sunSize: 0.012 } : { sunSize: 0.010 });
  const br = [ctx.ease.breath(t, 2, 1) * 0.0007, ctx.ease.breath(t, 7, 1) * 0.0007, 0], o = S.spot.p;
  let cam;
  if (opts.cam) cam = opts.cam;
  else if (!give) cam = { eye: S.eye, target: v3.add(v3.add(o, [0, 0.070, 0]), br), focal: 100, fstop: 2.8, focusAt: v3.add(o, [0, 0.075, 0]) };
  else {                                                        // from higher: 1.7 m off, 29 degrees down; the place where the points touch sits just under the middle, so the knot is in frame above and the tag below
    const eye = v3.add(o, v3.add(v3.scale(S.lens, 1.487), [0, 0.824, 0]));
    const u = ss(T.letGo + 0.2, T.metal + 0.5, t);                                                  // the focus goes down with them
    cam = { eye, target: v3.add(v3.add(o, v3.add(v3.scale(S.lens, -0.004), [0, 0.012, 0])), br), focal: 85, fstop: 4, focusAt: v3.add(o, v3.add(v3.scale(S.lens, 0.045 * u), [0, 0.06 * (1 - u), 0])) };
  }
  const P = pose(ctx, t, give ? 'give' : 'take');
  stage.draw(ctx, { cam: stage.camera(cam), light: L, t, samples: opts.samples || 24, seed: Math.round(t * 24), hit: 0.00003, far: 30, u: { ...keyUniforms(P), uFig: [0, 0, 0, 0], uArm: [0, 0, 0, 0], uDapple: opts.dapple ?? (give ? 0.3 : 0.0) } });
}
