// kA_open.js : the live shot that Shot K becomes, the first time (script S01 item 3 and S02 item 1; cut list S01.3
// and S02.1). One take, no cut. Local time is film time: register it with offset = start.
//    7.5 to 15.0   Shot K's own camera, rig and clock, carried on (the world's time is 5 + (t - 7.5)): nothing
//                  changes but the haze. Seed 0, so the sample pattern is Shot K's.
//   15.0 to 22.5   the camera walks toward the car (1.4 m/s at most) while the dusk gives way to a low sun that
//                  comes up where the first telling has it, behind the car's tail and over the road. Warm by 22.5.
//   22.5 to 29.0   the same move slows into an arc round the front quarter, lower and a little toward the front, a fifth of a
//                  metre a second, so that the sun's line slides along the shoulder and the wing. It keeps its distance (ruling 23).
// The sun's azimuth never moves: it rises from the horizon to nine degrees as its light comes up, so the shadows
// shorten as a day does, backwards. Every pass of a moving frame is drawn through the camera of its own instant
// (world.draw's motion), which is the motion blur.
//   opts.quality: one tier for the whole take (for looking). Without it: Shot K's own quality while the camera is locked, 24 passes while the lamp is still the light,
//   16 as the sun comes up, 8 (standard) in the sun.
import { createWorld } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
export const id = 'kA_open';
export const duration = 29;
export const T_K = 7.5, T_DRIFT = 15.0, T_WARM = 22.5, T_END = 29.0;

// eye and target at the three moments the path is hung from
const P1 = { eye: [6.30, 1.00, 6.60], target: [0.20, 0.82, -0.1] };
const P2 = { eye: [6.90, 0.86, 5.50], target: [0.40, 0.78, 0.0] };
const hermite = (u, m0, m1) => (-2 * u * u * u + 3 * u * u) + (u * u * u - 2 * u * u + u) * m0 + (u * u * u - u * u) * m1;
// how far along the path at film time t: 0 at Shot K's place, 1 at 22.5, 2 at 29.0. The speed is continuous at 22.5.
export function along(t) {
  if (t <= T_DRIFT) return 0;
  if (t <= T_WARM) return hermite((t - T_DRIFT) / (T_WARM - T_DRIFT), 0, 0.50);
  return 1 + hermite((t - T_WARM) / (T_END - T_WARM), 0.50 * (T_END - T_WARM) / (T_WARM - T_DRIFT), 0.85);
}
const crom = (a, b, c, d, u) => a.map((_, i) => 0.5 * ((2 * b[i]) + (-a[i] + c[i]) * u + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * u * u + (-a[i] + 3 * b[i] - 3 * c[i] + d[i]) * u * u * u));
function onPath(pts, w) {
  const ext0 = pts[0].map((x, i) => 2 * x - pts[1][i]), ext1 = pts[2].map((x, i) => 2 * x - pts[1][i]);
  const P = [ext0, ...pts, ext1], k = Math.min(Math.floor(w), 1);
  return crom(P[k], P[k + 1], P[k + 2], P[k + 3], w - k);
}

let world, K, eyes, targets, dusk, sun;
export async function init(ctx) {
  world = await createWorld(ctx);
  K = world.cameras.shotK();
  eyes = [K.eye, P1.eye, P2.eye]; targets = [K.target, P1.target, P2.target];
  // DUSK has no sun (its sunCol is zero), so giving it the first telling's azimuth changes no pixel of it
  const up0 = world.dirFrom(140, 1.5), L = world.rigs.LOW_SUN;
  dusk = { ...world.rigs.DUSK, sunDir: up0, sunSize: L.sunSize };
  sun = L;
}
function cameraAt(t) {
  if (t <= T_DRIFT) return K;
  const w = along(t);
  return world.camera({ eye: onPath(eyes, w), target: onPath(targets, w), focal: 35, fstop: 2.8, focusAt: [0.6, 0.7, 0.5] });
}
// how far the light has gone from dusk to low sun: in stops it is even, so the eye sees a steady dawn
export function lightAt(ease, t) { const g = ease.glide(ease.span(t, T_DRIFT, T_WARM - T_DRIFT), 0.5); return g >= 1 ? 1 : (Math.pow(2, 10 * g) - 1) / 1023; }

export function draw(ctx, t, opts) {
  const tw = 5 + (t - T_K);                                   // the world's clock: Shot K ended at 5
  if (t <= T_DRIFT) {                                          // Shot K, going on
    world.draw(ctx, { cam: K, rig: world.rigs.DUSK, t: tw, quality: opts.quality || QUALITY_K, seed: 0 });
    return;
  }
  const u = lightAt(ctx.ease, t);
  const rig = u >= 1 ? sun : world.mixRig(dusk, sun, u);
  const quality = opts.quality || (u < 0.12 ? 'close' : u < 1 ? { ...world.QUALITY.standard, samples: 16, haze: 16 } : 'standard');
  const cam = cameraAt(t);
  world.draw(ctx, { cam, rig, t: tw, quality, seed: Math.round(t * 24), motion: s => cameraAt(t + s / 48) });
  if (u > 0) world.flare(ctx, { cam, rig, t: tw });
}
