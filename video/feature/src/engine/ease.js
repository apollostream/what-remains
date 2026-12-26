// ease.js : the seven easings of out/crew/animation.md (principle 3), and nothing else.
// Each takes u from 0 to 1 (clamped) and returns 0 at u = 0 and exactly 1 at u = 1, except breath, which takes
// seconds. Linear interpolation of a position is allowed only as `indifferent` and for constant-velocity flow.
import { hash1 } from './math.js';

const c01 = u => u < 0 ? 0 : u > 1 ? 1 : u;

// u for an event that starts at t0 and lasts dur seconds: ease.settle(span(t, 2.0, 0.5))
export const span = (t, t0, dur) => c01((t - t0) / dur);

// Settle: critically damped spring. Arrivals of facts, cards landing. Certainty: facts do not bounce.
const WT = 6.64, SETTLE_END = 1 - (1 + WT) * Math.exp(-WT);
export const settle = u => { u = c01(u); return (1 - (1 + WT * u) * Math.exp(-WT * u)) / SETTLE_END; };

// Strike: u cubed, fastest on the frame before contact. The gate value and the strike of the 63, nothing else.
export const strike = u => { u = c01(u); return u * u * u; };

// Glide: quintic with zero velocity and acceleration at both ends, skewed by p (0.75 to 1) so the settle is
// longer than the start. Every camera move and focus pull.
export const glide = (u, p = 0.8) => { const v = Math.pow(c01(u), p); return v * v * v * (v * (6 * v - 15) + 10); };

// Release: one long exhalation. The verdict only (96 frames).
export const release = u => { u = c01(u); return 1 - (1 - u) * (1 - u) * (1 - u); };

// Indifferent: linear. Eliminations (8 frames). The evidence does not care.
export const indifferent = u => c01(u);

// Overshoot: under-damped spring, damping ratio 0.5. The seller's price tag and the cursor only.
const Z = 0.5, OW = 12, WD = OW * Math.sqrt(1 - Z * Z);
const os = u => 1 - Math.exp(-Z * OW * u) * (Math.cos(WD * u) + Z / Math.sqrt(1 - Z * Z) * Math.sin(WD * u));
export const overshoot = u => os(c01(u)) / os(1);

// Breath: the life of a held frame. Three seeded sines with periods of 8 to 21 seconds; the sum stays inside
// plus or minus amp (6 design pixels by default). t in seconds. Use two seeds for x and y.
export function breath(t, seed = 0, amp = 6) {
  let s = 0;
  for (let k = 0; k < 3; k++) {
    const period = 8 + 13 * hash1(seed * 6 + 2 * k), phase = 6.2831853 * hash1(seed * 6 + 2 * k + 1);
    s += [0.5, 0.3, 0.2][k] * Math.sin(6.2831853 * t / period + phase);
  }
  return amp * s;
}
