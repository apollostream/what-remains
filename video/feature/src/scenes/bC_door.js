// bC_door.js : the door (S02.7a, 69.0 to 73.0): the car parked outside the front door at dusk, one window lit.
// Arriving home. Drawn (ruling 27): the picture is bC_home at the dusk it begins from, the smoke rising, and the
// camera arrives with a push of three and a half per cent that has settled by four seconds. These are the frames
// S10 opens on (bC_endings draws the same picture with the same camera at the same times).
//   opts.drain   0..1 every paint to the grey of its own lightness (the rewind). Nothing moves.
import { createBook } from '../book/book.js';
import { drawHome, doorCam } from './bC_home.js';
export const id = 'bC_door';
export const duration = 4;
let B;
export function init(ctx) { B = createBook(ctx); }
export function draw(ctx, t, opts = {}) {
  drawHome(B, { phase: 0, clock: t, cam: doorCam(B, t) });
  B.end({ drain: opts.drain || 0 });
}
