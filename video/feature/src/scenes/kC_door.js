// kC_door.js : S02 item 7, "the door" (cut list S02.7a), and the frames S10 tiles a hundred times.
// The car parked outside a front door at dusk, one window lit warm. A locked frame; what moves is the cloud, the
// crown of the street tree and the air. Runs on past its duration (S10 holds it for twenty seconds).
import { createHome } from '../world/home/home.js';
export const id = 'kC_door';
export const duration = 4.375;
let home;
export async function init(ctx) { home = await createHome(ctx); }
export function draw(ctx, t, opts) { home.draw(ctx, { t, phase: 0, years: 0 }); }
