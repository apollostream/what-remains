// bC_years.js : the years (S02.7c, 76.5 to 85.5): the door's framing held while four seasons pass, a little over
// two seconds each: leaves, low snow light, blossom, the long evening (events season-1 to season-4), and at the
// end the dusk again and the lamp indoors switched on. Drawn (ruling 27): nothing dissolves; the year arrives as
// drawing (bC_home). It runs on past its nine seconds for as many years as it is asked for.
//   opts.drain   0..1 every paint to the grey of its own lightness (the rewind). Nothing moves.
import { createBook } from '../book/book.js';
import { drawHome, yearsPhase, doorCam } from './bC_home.js';
export const id = 'bC_years';
export const duration = 9;
let B;
export function init(ctx) { B = createBook(ctx); }
export function draw(ctx, t, opts = {}) {
  drawHome(B, { phase: yearsPhase(t), clock: t + 4, cam: doorCam(B, 9), phaseOf: c => yearsPhase(c - 4) });
  B.end({ drain: opts.drain || 0 });
}
