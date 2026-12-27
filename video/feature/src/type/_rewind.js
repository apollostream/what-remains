// _rewind.js : the title designer's bench for the type that stays over the rewind. Not in the film.
//   node tools/still.cjs --scene ../type/_rewind --t 132.1,132.3,132.6,136 --opts '{"frame":3}'
// Local time IS film time. The picture is one of the art director's six style frames (opts.frame, 1 to 6; by
// default they change every 1.3 s, last first), draining as the rewind drains; over it, endcard.typeAt.
import { createBook } from '../book/book.js';
import * as F from '../book/frames.js';
import * as endcard from '../scenes/endcard.js';
import * as Type from './type.js';
export const id = '../type/_rewind';
export const duration = Type.FILM.seconds;
const FR = [F.home, F.keysSun, F.folderCard, F.priceTag, F.shadows, F.kerb];
let B;
export function init(ctx) { B = createBook(ctx); }
export function draw(ctx, t, opts = {}) {
  const u = Math.min(1, Math.max(0, (t - Type.CUE.credit.back) / 8));
  const k = opts.frame ? 6 - opts.frame : Math.min(5, Math.floor(u * 6));
  FR[k](B, 3.4, { drain: opts.drain ?? u * u * (3 - 2 * u) });
}
export function type(ctx, g, t, opts = {}) { endcard.typeAt(ctx, g, t, { on: opts.on }); }
