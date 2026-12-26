// kA_night.js : the live shot that Shot K becomes, the last time (script S11 item 6; cut list S11.6). Local time 0
// is Shot K's last frame plus one: the world's clock is 5 + t, the camera and the rig are Shot K's, seed 0.
//   0 to 7    the dusk goes to night. The sky closes first; the lantern's line along the roof goes next; the body
//             is last, when there is no sky left for it to stand against. By 7 the car cannot be seen.
//   7 to 12   one light on black: the lantern, its beam, and its pool on the wet kerb. Only the haze moves.
// The pool is the pool of the lot (S04): the same lantern, the same white, falling away to nothing at its rim.
import { createWorld } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
export const id = 'kA_night';
export const duration = 12;
export const T_NIGHT = 7;
let world, K;
export async function init(ctx) { world = await createWorld(ctx); K = world.cameras.shotK(); }
export function rigAt(ctx, t, opts = {}) {
  const D = world.rigs.DUSK, N = world.rigs.NIGHT, e = ctx.ease, m = ctx.math;
  const s = e.span(t, 0, T_NIGHT - 0.5), sky = Math.pow(1 - s, 3);                      // three stops down by half way, then out
  const rim = Math.pow(1 - m.smoothstep(2.0, 6.0, t), 2), body = Math.pow(1 - m.smoothstep(3.5, T_NIGHT, t), 2);
  const beam = e.glide(e.span(t, 1.5, T_NIGHT - 1.5));
  const cone = opts.cone || N.lampCone;
  return { ...D,
    skyZen: D.skyZen.map(x => x * sky), skyHor: D.skyHor.map(x => x * sky), skyGlow: D.skyGlow.map(x => x * sky),
    lampSpill: D.lampSpill * (1 - beam), lampCone: D.lampCone.map((x, i) => x + (cone[i] - x) * beam),
    carFlag: D.carFlag * rim, carLamp: body,
  };
}
export function draw(ctx, t, opts) {
  world.draw(ctx, { cam: K, rig: rigAt(ctx, t, opts), t: 5 + t, quality: opts.quality || QUALITY_K, seed: 0 });
}
