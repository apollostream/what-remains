// kB_keys.js : the keys on a string, twice.
//   take (S02.6, 64.5 to 69.0, the default): a set of keys comes down into frame on the string of a blank paper
//        tag, against the sun, and hangs there turning. The two keys touch once at 3.0 (67.5: key sound 1 of 3).
//   give (S10.1, 442.5 to 452.5; opts.mode 'give', grade 'neutral'): the same framing in neutral dusk light. The keys
//        hang over the bonnet. From 6.5 (449.0) the string is let go: they come down the last hand's width, touch the
//        metal at 7.0 (449.5: key sound 3 of 3) and fall over; the ring follows, the string comes down after it,
//        and the paper tag, which is paper, takes a second longer: it turns once in the air and lies flat.
// 100 mm from over the nose, low along the paint, into the real low sun (the kerb lead's edge view, and LOW_SUN's
// own azimuth 140): the sun lies in the lacquer behind the keys. No hand: the string leaves the top of frame.
//   opts: mode ('take' | 'give'), grade ('warm' | 'neutral'), samples (24), cam {..} (for looking only)
import { createStage, STREET } from '../world/props/stage.js';
import { fitBonnet, tableGLSL } from '../world/props/table.js';
import { keysGLSL, hanging, lying, blend, keyUniforms } from '../world/props/keys.js';
export const id = 'kB_keys';
export const duration = 10;
let stage, fit;
export const T = { down: 1.25, touch: 3.0, letGo: 6.5, metal: 7.0, tagFlat: 8.3 };
const SPOT = [1.50, 0.02, 205], DROP = 0.030, HUNG = 0.120;   // where they come to rest; how far they are let down; the knot's height over the paint while they hang

const GLSL = c => `${STREET}${tableGLSL(c)}${keysGLSL}
vec2 map(vec3 p){ vec2 a = tableMap(p), b = keysMap(p); return b.x < a.x ? b : a; }
void material(vec3 p, vec3 n, float id, inout Mat m){ if (id > 89.5) tableMaterial(p, n, id, m); else keysMaterial(p, n, id, m); }
vec3 backdrop(vec3 pin, vec3 rd){ return tableBackdrop(pin, uEye, 1.0); }
vec3 backdropR(vec3 r){ return street(r); }
`;
export async function init(ctx) { fit = fitBonnet(); stage = await createStage(ctx, { glsl: GLSL(fit.c), steps: 200, gate: true }); }

const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const fall = u => { u = Math.min(Math.max(u, 0), 1); return u * u; };                                   // a thing falling over: slow, then all at once
export function pose(ctx, t, mode) {
  const { v3 } = ctx.math, frame = fit.bonnet.frame(...SPOT), up = [0, 1, 0];
  const knot = v3.add(frame.o, [0, HUNG, 0]);
  if (mode !== 'give') {
    // let down into frame on the string: quick, slowing, and a small bob when the string takes the weight
    const u = ctx.ease.span(t, -0.15, T.down + 0.15), y = 0.24 * Math.pow(1 - u, 2.2) + 0.004 * Math.exp(-Math.max(t - T.down, 0) * 3.2) * Math.sin(Math.max(t - T.down, 0) * 17) * (t > T.down ? 1 : 0);
    return hanging(t + 0.6, v3.add(knot, [0, y, 0]), { touch: T.touch + 0.6 });
  }
  const low = DROP * ss(T.letGo, T.metal, t);
  const H = hanging(t + 9, v3.add(knot, [0, -low, 0]), { touch: -9, calm: 0.72 });
  if (t <= T.metal) return H;
  const b = t - T.metal, B = lying(frame);
  const w = { a: fall(b / 0.34), b: fall((b - 0.05) / 0.40), ring: fall((b - 0.03) / 0.42), tag: ss(0.0, T.tagFlat - T.metal, b),
    string: [fall((b - 0.03) / 0.42), ss(0.02, 0.50, b), ss(0.06, 0.66, b), ss(0.10, 0.80, b), ss(0.12, 0.92, b)] };
  const bounce = (b0, amp) => (b > b0 ? amp * Math.exp(-(b - b0) * 12) * Math.abs(Math.sin((b - b0) * 30)) : 0);
  w.hop = { a: bounce(0.34, 0.004), b: bounce(0.45, 0.003), ring: bounce(0.45, 0.003), tag: 0.012 * Math.sin(Math.PI * w.tag) * (1 - w.tag),
    string: [0, 0.010 * Math.sin(Math.PI * w.string[1]), 0.018 * Math.sin(Math.PI * w.string[2]), 0.012 * Math.sin(Math.PI * w.string[3]), 0] };
  const P = blend(H, B, w, frame.uy);
  // the tag turns once about the upright as it comes down, and slides out a little on the air under it
  const a = 2 * Math.PI * ss(0.05, T.tagFlat - T.metal - 0.1, b), turn = v => { const c = Math.cos(a), s = Math.sin(a), k = v3.dot(frame.uy, v); return v3.add(v3.add(v3.scale(v, c), v3.scale(v3.cross(frame.uy, v), s)), v3.scale(frame.uy, k * (1 - c))); };
  P.tag.y = turn(P.tag.y); P.tag.z = turn(P.tag.z);
  // the string's far end comes down from above the frame under its own weight
  P.string[4] = v3.add(P.string[4], v3.scale(up, Math.max(0, 0.0) ));
  return P;
}
export function draw(ctx, t, opts = {}) {
  const mode = opts.mode === 'give' ? 'give' : 'take', neutral = opts.grade === 'neutral';
  const L = stage.light(neutral ? 'neutral' : 'warm', stage.rigs.LOW_SUN.sunDir, mode === 'give' ? { sun: 0.55, glow: 0.7 } : {});
  const frame = fit.bonnet.frame(...SPOT), { v3 } = ctx.math;
  const br = [ctx.ease.breath(t, 2, 1) * 0.0007, ctx.ease.breath(t, 7, 1) * 0.0007, 0];
  const cam = stage.camera(opts.cam || { eye: [2.534, 0.995, -0.848], target: v3.add(v3.add(frame.o, [0, 0.047, 0]), br), focal: 100, fstop: 2.8, focusAt: v3.add(frame.o, [0, 0.06, 0]) });
  const P = pose(ctx, t, mode);
  stage.draw(ctx, { cam, light: L, t, samples: opts.samples || 24, seed: Math.round(t * 24), hit: 0.00003, far: 30, u: { ...keyUniforms(P), uFig: [0, 0, 0, 0], uArm: [0, 0, 0, 0], uDapple: opts.dapple ?? 0.5 } });
}
