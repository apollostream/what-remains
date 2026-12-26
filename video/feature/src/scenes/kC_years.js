// kC_years.js : S02 item 7, "the years" (cut list S02.7c). The door framing held while the light goes through four
// seasons, each a slow dissolve: leaves, low snow light, blossom, long evening. It begins on the door at dusk
// itself (three frames to know the place again), and nine seconds end inside the long evening; past its duration
// the year comes round again (one year is 10.6 s), a little different each time: the tree is taller, and what
// stands against the wall has changed.
//   opts.t0: seconds added to the clock of the air and cloud (so that a later use is not the same weather)
import { createHome, yearPhase, yearsIn } from '../world/home/home.js';
export const id = 'kC_years';
export const duration = 9;
let home;
export async function init(ctx) { home = await createHome(ctx); }
export function draw(ctx, t, opts) { home.draw(ctx, { t: t + (opts.t0 || 20), phase: yearPhase(t), years: yearsIn(t) }); }
