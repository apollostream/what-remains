// liftPath.js : where the lens is, and when each lamp comes on, during the lift (kA_lift.js; cut list S04.2).
// Pure JavaScript: runs in the render page and in Node, so the picture and the sound read the same move.
//
//   import { makeLift } from '../world/liftPath.js';
//   const L = makeLift({ K, T0, T1 });      K: Shot K's lens { eye, target } (world.js SHOT_K, or world.cameras.shotK())
//   L.armAt(t)     { eye, fwd, up, right, d, phi, th, target }   the arm at film time t (Shot K's at T0, the crane position at T1)
//   L.lampOn(l)    film time at which lamp l begins to warm (this kerb's lamp: T0, it is already on)
//   L.lampAt(l, t) its level, 0 to 1
//
// THE MOVE (dailies, round 4: one dominant axis at a time; tilt under 12 degrees a second; the head's turn done
// before the pull-back; time spent where posts are posts and cars are cars).
// An arm about a point: distance d, elevation phi, bearing th; no roll. x is seconds after T0, the move lasts 7.5 s.
//   the boom    phi goes along PK (seconds, degrees below the horizontal) from Shot K's (the lens looks up a little,
//               -1.85 degrees): up to 16 degrees by 2.4 s (never faster than 12 degrees a second), all but level
//               through the slow draw-back (so the frame's top edge is a hundred metres up the streets, in the
//               haze, and the nearest posts stand tall), then on to the crane's tilt as the arm goes out.
//   the swing   th goes from Shot K's bearing (46.5 degrees off the street) to none: the arm comes round over the
//               kerb's own street and looks up it. From TH[0] for TH[1] seconds, eased 0.8 s each end: over before
//               the lens is 12 m up, so the streets are upright in the frame for the whole pull-back and never twist.
//   the reach   d goes out along DK (seconds, metres): a smooth curve through the knots in stops, level at both ends.
//               Up and round to 36 m by 2.4 s; from there to 5 s the arm only draws back slowly (a third of a stop a
//               second), three or four streets in frame, near posts tall, far rows going soft:
//               the frame the jury asked to stay in, held under "you couldn't tell apart: the same paint, the same
//               miles"; then out to the crane position in the last two and a half seconds, at rest on T1.
//   the point   the arm turns about leaves the car for the point the crane's axis meets the ground, in step with d.
import * as G from '../lot/geom.js';

export const DK = [[0, null], [2.4, 36], [5.0, 64], [7.5, null]];      // the reach: [seconds after T0, metres]; null: Shot K's, the crane's
export const PK = [[0, null], [2.4, 16], [5.0, 18.5], [7.5, null]];     // the boom: [seconds after T0, degrees]
export const TH = [0.4, 2.6, 0.8, 0.8];                                 // the swing: start, length, ease in, ease out (seconds)
export const LAMPS_ON = [0.8, 2.2], WARM = 1.3, STOPS = 7;              // the other lamps: first and last to start (s after T0), seconds to warm up, from how many stops under
export const NEAR_SIDE = 3.3, NEAR_ON = 1.1;                            // lamps on the lens's side of this street (z over NEAR_SIDE) start no sooner than NEAR_ON: they are found already warming (kA_lift NEAR)

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mixv = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// 0 to 1 over [a, a + L], at one rate between an ease in (ei seconds) and an ease out (eo seconds)
export const trap = (x, a, L, ei, eo) => { x = Math.min(Math.max(x - a, 0), L); const v = 1 / (L - (ei + eo) / 2);
  return x < ei ? v * x * x / (2 * ei) : x > L - eo ? 1 - v * (L - x) * (L - x) / (2 * eo) : v * (x - ei / 2); };
// a smooth curve through knots that never turns back between them (monotone cubic), level at both ends
export function curve(X, Y) {
  const n = X.length, sl = X.slice(1).map((x, i) => (Y[i + 1] - Y[i]) / (x - X[i])), m = X.map((_, i) => i === 0 || i === n - 1 || sl[i - 1] * sl[i] <= 0 ? 0 : 2 * sl[i - 1] * sl[i] / (sl[i - 1] + sl[i]));
  return x => { let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], u = (x - X[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * Y[i + 1] + (u3 - u2) * h * m[i + 1]; };
}
// an arm: distance, elevation, bearing about a point. No roll at any elevation.
export function arm(target, d, phi, th) {
  const cp = Math.cos(phi), sp = Math.sin(phi), ct = Math.cos(th), st = Math.sin(th), fwd = [-cp * ct, -sp, -cp * st], up = [-sp * ct, cp, -sp * st];
  return { eye: add(target, [d * cp * ct, d * sp, d * cp * st]), fwd, up, right: cross(fwd, up), d, phi, th, target };
}
export function makeLift({ K, T0, T1 }) {
  const c = G.craneCam(), d1 = c.eye[1] / -c.fwd[1], P1 = add(c.eye, c.fwd.map(x => x * d1)), phi1 = G.TILT * Math.PI / 180;      // the crane as an arm about the point its axis meets the ground
  const o = sub(K.eye, K.target), d0 = Math.hypot(...o), phi0 = Math.asin(o[1] / d0), th0 = Math.atan2(o[2], o[0]);                // Shot K as an arm about its target
  const S = (T1 - T0) / 7.5;                                             // the knots are written for a move of 7.5 s
  const logd = curve(DK.map(k => k[0]), DK.map((k, i) => Math.log(k[1] ?? (i === 0 ? d0 : d1))));
  const tilt = curve(PK.map(k => k[0]), PK.map((k, i) => k[1] === null ? (i === 0 ? phi0 : phi1) : k[1] * Math.PI / 180));
  const Y0 = Math.log(d0), Y1 = Math.log(d1);
  function armAt(t) {
    const x = Math.min(Math.max((t - T0) / S, 0), 7.5), d = Math.exp(logd(x)), w = (d - d0) / (d1 - d0);
    const a = arm(mixv(K.target, P1, w), d, tilt(x), th0 * (1 - trap(x, ...TH)));
    a.u = (Math.log(d) - Y0) / (Y1 - Y0);                    // how far out, in stops, 0 to 1
    return a;
  }
  const h1 = l => ((Math.imul(l + 17, 2654435761) >>> 0) / 4294967296), you = G.lampHead(G.YOU_LAMP);
  // each lamp's own moment: a wave leaving this kerb (six parts distance, four parts its own), so the lens sees the nearest strike first
  function lampOn(l) {
    if (l === G.YOU_LAMP) return T0;
    const h = G.lampHead(l), when = 0.6 * Math.min(Math.hypot(h[0] - you[0], h[2] - you[2]) / 130, 1) + 0.4 * h1(l);
    return T0 + S * Math.max(LAMPS_ON[0] + (LAMPS_ON[1] - LAMPS_ON[0]) * when, h[2] > NEAR_SIDE ? NEAR_ON : 0);
  }
  function lampAt(l, t) {
    if (l === G.YOU_LAMP) return 1;
    const u = (t - lampOn(l)) / (WARM * S);
    return u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -STOPS * (1 - u) * (1 - u)) * Math.min(Math.max(u / 0.12, 0), 1) ** 2 * (3 - 2 * Math.min(u / 0.12, 1));
  }
  return { armAt, lampOn, lampAt, d0, d1, phi0, phi1, th0, P1, crane: c };
}
