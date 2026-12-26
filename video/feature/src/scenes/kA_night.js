// kA_night.js : the live shot that Shot K becomes, the last time (script S11 item 6; cut list S11.6). Local time 0
// is Shot K's last frame plus one: the world's clock is 5 + t, the camera and the rig are Shot K's, seed 0.
//   0 to 7    the dusk goes to night, in the script's order. The sky closes evenly, to nothing at 7;
//             the lantern's line along the roof is out by 4.5; the body is last: from 4.5 it sinks evenly into
//             what is left of the mist behind it, and at 7 neither is there. No half second changes more than the others.
//   7 to 12   one light on black: the lantern, its beam, and its pool. Only the haze moves.
// The pool is the pool of the lot (S04): the same lantern, the same white, falling away to nothing at its rim. From
// 0.75 m up it is seen edge-on, so it is given its near half: the stones of the wet road take the lantern as the
// paving does (rig.pool), and the lantern's streak in the road is drawn down to half and broken by the road's own
// ripple (rig.streak: to an eighth, so that its core keeps texture under the ceiling), so that what holds for five seconds is a pool with a reflection in it, not a bar.
import { createWorld } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
export const id = 'kA_night';
export const duration = 12;
export const T_NIGHT = 7;
const R = Math.PI / 180;
let world, K;
export async function init(ctx) { world = await createWorld(ctx); K = world.cameras.shotK(); }
export function rigAt(ctx, t, opts = {}) {
  const D = world.rigs.DUSK, e = ctx.ease, m = ctx.math;
  if (t <= 0) return D;
  const u = Math.min(t / T_NIGHT, 1);
  const sky = t >= T_NIGHT ? 0 : Math.pow(1 - u, 0.9);                              // down here the display is nearly linear in light: an even fall to nothing at 7, so that the last second is not empty
  const rim = Math.pow(1 - e.span(t, 0, 4.5), 2.2);                    // even on the display from the first frame: the lamp's catch on the roof is the brightest thing on the car and has the furthest to fall
  const body = t >= T_NIGHT ? 0 : Math.pow(1 - m.smoothstep(3.2, T_NIGHT, t), 1.3);
  const beam = e.glide(e.span(t, 1.0, T_NIGHT - 1.5));
  const cone = opts.cone || [Math.cos(27 * R), Math.cos(8 * R)];        // drawn in short of the car, and soft from its core to its rim
  return { ...D,
    skyZen: D.skyZen.map(x => x * sky), skyHor: D.skyHor.map(x => x * sky), skyGlow: D.skyGlow.map(x => x * sky),
    lampSpill: D.lampSpill * (1 - beam), lampCone: D.lampCone.map((x, i) => x + (cone[i] - x) * beam),
    carFlag: D.carFlag * rim, carGlare: rim, carLamp: body,
    pool: (opts.pool ?? 1.6) * beam, streak: Math.pow(opts.streak ?? 0.12, e.span(t, 0.5, T_NIGHT - 1.0)),      // the streak goes down evenly in stops: three in 6 s
  };
}
export function draw(ctx, t, opts) {
  world.draw(ctx, { cam: K, rig: rigAt(ctx, t, opts), t: 5 + t, quality: opts.quality || QUALITY_K, seed: 0 });
}
