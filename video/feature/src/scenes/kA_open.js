// kA_open.js : the live shot that Shot K becomes, the first time (script S01 item 3 and S02 item 1; cut list S01.3
// and S02.1). One take, no cut, one lens (35 mm). Local time is film time: register it with offset = start.
//    7.5 to 15.0   Shot K's own camera, rig and clock, carried on (the world's time is 5 + (t - 7.5)): nothing
//                  changes but the haze. Seed 0, so the sample pattern is Shot K's.
//   15.0 to 22.5   the camera walks toward the car (1.4 m/s at most) while the night ends. The sky leads; the
//                  lantern goes out as a street lamp does at dawn (gone by 18.7); the sun follows the sky from
//                  17.5, coming up where the first telling has it, behind the car's tail and over the road.
//                  The road stays wet. Warm by 22.5.
//   22.5 to 29.0   the walk slows and rounds the front quarter until the lens looks down the sunlit flank and the
//                  street, the sun 61 degrees off its axis, ahead and to the left. The face of the car leaves the
//                  frame by 24.5 and the wheels are under it (ruling 24); the focus goes to the shoulder at the
//                  rear door and the iris opens to f/2. What the script asks of this shot is here as: the sun as a
//                  line on the shoulder and the roof's edge; the trees' long shadows coming down the wet road
//                  toward the lens; the trees themselves against the light, in the road and in the lacquer.
//                  Your own shadow is not: with the sun ahead of the lens it lies behind you (see kA_shadows).
// The sun's azimuth never moves: it rises from the horizon to nine degrees as its light comes up. Every pass of a
// moving frame is drawn through the camera of its own instant (world.draw's motion), which is the motion blur.
//   opts.quality: one tier for the whole take (for looking). Without it: Shot K's own quality while the camera is
//   locked and while the lantern is lit; then 16 passes (the f/2 blur discs want them).
import { createWorld } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
export const id = 'kA_open';
export const duration = 29;
export const T_K = 7.5, T_DRIFT = 15.0, T_WARM = 22.5, T_END = 29.0, T_LAMP_OUT = 18.7;

// eye and target at the three moments the path is hung from
const P1 = { eye: [5.60, 1.00, 6.40], target: [-0.50, 0.95, 0.00] };
const P2 = { eye: [4.20, 1.00, 3.60], target: [-2.27, 1.20, 0.01] };
const FOCUS_K = [0.6, 0.7, 0.5], FOCUS_DOOR = [-1.0, 0.86, 0.89];       // Shot K's; the shoulder at the rear door
const hermite = (u, m0, m1) => (-2 * u * u * u + 3 * u * u) + (u * u * u - 2 * u * u + u) * m0 + (u * u * u - u * u) * m1;
// how far along the path at film time t: 0 at Shot K's place, 1 at 22.5, 2 at 29.0. The speed is continuous at 22.5.
export function along(t) {
  if (t <= T_DRIFT) return 0;
  if (t <= T_WARM) return hermite((t - T_DRIFT) / (T_WARM - T_DRIFT), 0, 0.62);
  return 1 + hermite(Math.min((t - T_WARM) / (T_END - T_WARM), 1.2), 0.62 * 7.1 / 3.13 * (T_END - T_WARM) / (T_WARM - T_DRIFT), 0.50);
}
const crom = (a, b, c, d, u) => a.map((_, i) => 0.5 * ((2 * b[i]) + (-a[i] + c[i]) * u + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * u * u + (-a[i] + 3 * b[i] - 3 * c[i] + d[i]) * u * u * u));
function onPath(pts, w) {
  const ext0 = pts[0].map((x, i) => 2 * x - pts[1][i]), ext1 = pts[2].map((x, i) => 2 * x - pts[1][i]);
  const P = [ext0, ...pts, ext1], k = Math.min(Math.floor(w), 1);
  return crom(P[k], P[k + 1], P[k + 2], P[k + 3], w - k);
}

let world, K, eyes, targets, D, G, ctxMath, ctxEase;
export async function init(ctx) {
  world = await createWorld(ctx);
  K = world.cameras.shotK();
  eyes = [K.eye, P1.eye, P2.eye]; targets = [K.target, P1.target, P2.target];
  D = world.rigs.DUSK; G = world.rigs.GOLDEN; ctxMath = ctx.math; ctxEase = ctx.ease;
}
export function cameraAt(t) {
  if (t <= T_DRIFT) return K;
  const w = along(t), m = ctxMath, e = ctxEase;
  const pull = e.glide(e.span(t, 21.0, 5.0)), iris = e.glide(e.span(t, T_DRIFT, T_WARM - T_DRIFT));
  return world.camera({ eye: onPath(eyes, w), target: onPath(targets, w), focal: 35, fstop: 2.8 - 0.8 * iris, focusAt: m.v3.mix(FOCUS_K, FOCUS_DOOR, pull) });
}
// The light at film time t. Three clocks: the sky (even in stops over 7 s from 15.0), the sun (even in stops, from
// 17.5), the lantern (out between 16.0 and 18.7). Exactly DUSK at 15.0 and before; exactly GOLDEN from 22.5.
export function lightAt(t, G = world.rigs.GOLDEN) {
  const e = ctxEase, m = ctxMath;
  if (t <= T_DRIFT) return D;
  if (t >= T_WARM) return G;
  const gs = e.span(t, T_DRIFT, 7.0), sky = (Math.pow(2, 5 * gs) - 1) / 31;           // five stops of sky, a stop every 1.4 s, from the first frame
  const gk = e.span(t, T_DRIFT + 2.5, 5.0), key = (Math.pow(2, 7 * gk) - 1) / 127;    // seven stops of sun in the last five seconds: the sky is light before the sun touches anything
  const lamp = Math.pow(1 - m.smoothstep(16.0, T_LAMP_OUT, t), 1.5), dress = m.smoothstep(T_DRIFT, 19.0, t);
  const mix = (a, b, u) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u;
  const sd = world.dirFrom(140, 1.5 + 7.5 * gk), gl = mix(D.glowDir, G.glowDir, m.smoothstep(0, 0.25, sky)), n = Math.hypot(...gl);
  return { ...D,
    skyZen: mix(D.skyZen, G.skyZen, sky), skyHor: mix(D.skyHor, G.skyHor, sky), skyGlow: mix(D.skyGlow, G.skyGlow, sky), glowDir: gl.map(x => x / n),
    aureole: G.aureole * sky, fog: mix(D.fog, G.fog, gs), near: mix(D.near, G.near, gs), skyline: gs,
    sunDir: sd, sunSize: G.sunSize, sunCol: G.sunCol.map(x => x * key), bounce: G.bounce.map(x => x * key), dapple: G.dapple,
    lampCol: D.lampCol.map(x => x * lamp),
    trees: dress, street: dress, worn: dress, sheen: dress, wet: 1,
  };
}

export function draw(ctx, t, opts) {
  const tw = 5 + (t - T_K);                                   // the world's clock: Shot K ended at 5
  if (t <= T_DRIFT) {                                          // Shot K, going on
    world.draw(ctx, { cam: K, rig: D, t: tw, quality: opts.quality || QUALITY_K, seed: 0 });
    return;
  }
  const rig = lightAt(t, opts.G ? { ...G, ...opts.G } : G), cam = cameraAt(t);                 // opts.G: for looking only
  const quality = opts.quality || (t < T_LAMP_OUT ? QUALITY_K : { ...world.QUALITY.standard, samples: 16, haze: 8 });
  // the sample pattern stays Shot K's until the frame has moved by a pixel, then goes with the frame, as grain does
  world.draw(ctx, { cam, rig, t: tw, quality, seed: t < 15.25 ? 0 : Math.round(t * 24), motion: s => cameraAt(t + s / 48) });
  if (rig.sunCol[1] > 0) world.flare(ctx, { cam, rig, t: tw });
}
