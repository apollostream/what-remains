// kA_night.js : the live shot that Shot K becomes, the last time (script S11 item 6; cut list S11.6). Local time 0
// is Shot K's last frame plus one: the world's clock is 5 + t, the camera and the rig are Shot K's, seed 0.
//   0 to 5    the dusk goes to night, in the script's order (events.json dusk-to-night: five seconds since the final
//             lock of round 3; it was seven, and every time below is the old one times 5/7). The sky closes evenly, to
//             nothing at 5; the lantern's line along the roof is out by 3.9; the body is last: from 2.3 it sinks evenly
//             into what is left of the mist behind it, and at 5 neither is there. No half second changes more than the others.
//   5 on      one light on black: the lantern, its beam, and its pool, for as long as it is asked for (in the film to
//             581.0, local 12.5, across the sequence line; the prologue and the last card run it on from local 9.5).
//             The air in the beam is seen to move: wisps a metre or two across cross it at a child's walking pace
//             (rig.wisp, glsl.js lampHaze; it comes in with the dusk's going, so local 0 is still Shot K), and the
//             lantern's image in the road moves with the road's ripple (glsl.js, uStreak < 1): a held frame, not a still.
// The pool is the pool of the lot (S04): the same lantern with the lot's own beam (34 degrees at 4.2 m: the disc the
// lift shows from above, kA_lift), a heart under the lantern falling away to its rim. From 0.75 m up it is seen
// edge-on, so it is given its near half: the stones of the wet road take the lantern as the paving does (rig.pool),
// and it is the brightest ground in the frame (its body near code 212); the lantern's streak in the road is drawn
// down five stops and broken by the ripple, so its core stays under the pool (about 207).
// At that size the pool reaches behind the car, which is in no light: the car is not seen, but the beam's edge and the
// pool's end stop on the curve of its tail. That edge is the car's, not a matte's (opts.beam: 29 clears it).
import { createWorld } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
export const id = 'kA_night';
export const duration = 12.5;
export const T_NIGHT = 5;
// What is left of the sky when the dusk has gone (dailies, round 4: the ground must go on to the right of the pool).
// Not nothing: enough that the wet road and the kerb's line read three or four codes over black out to the frame's
// edge, and the mist over the fields is a breath paler than the road. The car takes none of it that is seen.
export const SKY_LEFT = 0.07;
const S7 = T_NIGHT / 7;                     // the close was timed over seven seconds; it keeps its proportions
const R = Math.PI / 180;
let world, K;
export async function init(ctx) { world = await createWorld(ctx); K = world.cameras.shotK(); }
export function rigAt(ctx, t, opts = {}) {
  const D = world.rigs.DUSK, e = ctx.ease, m = ctx.math;
  if (t <= 0) return D;
  const u = Math.min(t / T_NIGHT, 1);
  const res = opts.sky ?? SKY_LEFT, sky = res + (1 - res) * (t >= T_NIGHT ? 0 : Math.pow(1 - u, 0.9));                              // down here the display is nearly linear in light: an even fall to nothing at 7, so that the last second is not empty
  // The lamp's catch on the roof is the brightest thing on the car and stands well over white, so it has the furthest to
  // fall: it goes down evenly in stops (S of them in 5.5 s, then nothing: no half second takes more than about 25 codes from it), which on the display is an even fall.
  const S = opts.rim ?? 6, ur = e.span(t, 0, opts.rimT ?? 5.5 * S7), rim = (Math.pow(2, -S * ur) - Math.pow(2, -S)) / (1 - Math.pow(2, -S));
  const body = t >= T_NIGHT ? 0 : Math.pow(1 - m.smoothstep(3.2 * S7, T_NIGHT, t), 1.3);
  const beam = e.glide(e.span(t, 1.0 * S7, T_NIGHT - 1.5 * S7));
  const cone = opts.cone || [Math.cos((opts.beam ?? 34) * R), Math.cos(6 * R)];        // the lot's beam, soft from its heart to its rim
  return { ...D,
    skyZen: D.skyZen.map(x => x * sky), skyHor: D.skyHor.map(x => x * sky), skyGlow: D.skyGlow.map(x => x * sky),
    lampSpill: D.lampSpill * (1 - beam), lampCone: D.lampCone.map((x, i) => x + (cone[i] - x) * beam),
    carFlag: D.carFlag * rim, carGlare: rim, carLamp: body,
    wisp: (opts.wisp ?? 1) * e.glide(e.span(t, 0.5, T_NIGHT - 0.5)),
    pool: (opts.pool ?? 4.6) * beam, streak: Math.pow(opts.streak ?? 0.03, e.span(t, 0.5 * S7, T_NIGHT - 1.0 * S7)),      // the streak goes down evenly in stops: five in 5.5 s
  };
}
export function draw(ctx, t, opts) {
  world.draw(ctx, { cam: K, rig: rigAt(ctx, t, opts), t: 5 + t, quality: opts.quality || QUALITY_K, seed: 0 });
}
