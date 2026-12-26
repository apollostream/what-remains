// handover.js : the real kerb gives way to the drawn one, and back (STYLE.md, "The hand-over"). A test scene and
// the pattern for the kerb team: the photographed kerb is drawn into a target and handed to B.end as `under`,
// with `hand` falling from 1 (the photograph, untouched) to 0 (the drawing).
//   node tools/still.cjs --scene ../book/handover --t 0 --opts '{"hand":0.5}' --half
// With no opts.hand, t runs the hand-over in `duration` seconds; opts.back true runs it the other way (the rewind).
// opts.push (metres): the photographed camera pushes this far along its own axis during the hand-over and the
// drawing's rostrum camera zooms to match (a push along the axis is, at the car's distance, a zoom about the
// centre of frame): the test of registration under a moving camera. A camera that walks round the car cannot be
// matched by a drawing: the walk belongs to the drawn kerb, after the hand-over.
import { createBook } from './book.js';
import { kerb } from './frames.js';
import { SHOT_K } from '../world/world.js';
export const id = '../book/handover';
export const duration = 3.5;
const CAR_DIST = 15.3;                                                         // metres from Shot K's lens to the car's near flank, along the axis
let B, K, live;
export async function init(ctx) { B = createBook(ctx); K = await ctx.use('shotK'); live = await ctx.use('kerb'); }
export function draw(ctx, t, opts = {}) {
  const u = ctx.ease.glide(ctx.ease.span(t, 0, duration)), hand = opts.hand ?? (opts.back ? u : 1 - u), s = (opts.push || 0) * (opts.back ? 1 - u : u);
  let under, cam;
  if (opts.push) {
    const d = SHOT_K.target.map((x, i) => x - SHOT_K.eye[i]), n = Math.hypot(...d), eye = SHOT_K.eye.map((x, i) => x + d[i] / n * s);
    under = ctx.renderScene(live, opts.kt ?? 4.9, { cam: { ...SHOT_K, eye }, quality: opts.quality || 'standard' });
    cam = { x: 960, y: 402, zoom: CAR_DIST / (CAR_DIST - s) };
  } else under = ctx.renderScene(K, opts.kt ?? 4.9, opts.quality ? { quality: opts.quality } : {});
  kerb(B, 0, { under, hand, cam, drain: opts.drain ?? (opts.back ? 1 : 0) });  // t = 0: the drawn kerb in Shot K's own framing
}
