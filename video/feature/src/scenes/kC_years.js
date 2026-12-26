// kC_years.js : S02 item 7, "the years" (cut list S02.7c). The door framing held while the light goes through four
// seasons, each a slow dissolve: leaves, low snow light, blossom, long evening. Nine seconds end inside the long
// evening; past its duration the year comes round again (one year is 10.47 s), which is what S10 runs on.
//   opts.t0: seconds added to the clock of the air and cloud (so that a later use is not the same weather)
import { createHome, yearPhase } from '../world/home/home.js';
export const id = 'kC_years';
export const duration = 9;
let home;
export async function init(ctx) { home = await createHome(ctx); }
export function draw(ctx, t, opts) { home.draw(ctx, { t: t + (opts.t0 || 20), phase: yearPhase(t), years: 1 }); }
