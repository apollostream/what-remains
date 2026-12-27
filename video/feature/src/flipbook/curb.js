// curb.js : FLIPBOOK stills for "The curb" (0:28 to 0:55), after src/proof/shadows/a.js (untouched). There is no child:
// the seller's shadow, in its hat, is already standing by the car; ONE more shadow (the buyer) walks in from the
// bus-stop side (screen left), stops short, goes once round the car, and stands still.
// Underneath: Shot K's own stored frame; the shadows are drawn (proof kit) and laid on it.
//   node tools/still.cjs --scene ../flipbook/curb --half --out out/flipbook/stills --t 2 --name curb_X --opts '{"bx":-3,"walk":0.3}'
// opts.bx: where the buyer stands, metres across the stage (0 = the lamp's image in the road; + is toward the car);
//          null: no buyer yet. opts.walk: a stride phase (omit to stand). opts.hx: the seller (default 1.5). opts.hand: the buyer's hand out to the car.
import { SHOT_K } from '../world/world.js';
import { createLay, TALL, HAT, stride } from '../proof/shadows/kit.js';
export const id = '../flipbook/curb';
export const duration = 8;
let K, cam, lay;
export async function init(ctx) { K = await ctx.use('shotK'); cam = ctx.math.camera({ eye: SHOT_K.eye, target: SHOT_K.target, focal: SHOT_K.focal }); lay = createLay(ctx, cam); }
export function draw(ctx, t, opts = {}) {
  const k = ((Math.round(t * 24) % 120) + 120) % 120, under = ctx.renderScene(K, k / 24, {});
  const P = [];
  if (opts.hx !== null) P.push({ S: HAT, X: opts.hx ?? 1.5, scale: 0.96, pose: { lean: -0.01, armL: [-0.1, -0.02], armR: [0.1, 0.03], legR: [0.09, 0.05], legL: [-0.09, -0.05], face: -1 } });
  if (opts.bx != null) {
    const w = opts.walk != null ? stride(opts.walk, 0.62, opts.dir ?? 1) : { legR: [0.05, 0.03], legL: [-0.05, -0.03], armL: [-0.08, -0.03], armR: opts.hand ? [1.1, 1.3] : [0.08, 0.03], bob: 0, face: opts.dir ?? 1 };
    P.push({ S: TALL, X: opts.bx, lift: w.bob * TALL.h, pose: { ...w, lean: opts.walk != null ? 0.03 * (opts.dir ?? 1) : 0 } });
  }
  lay.clear();
  lay.cast(P, [-2.7, 1.9], { tip: opts.tip ?? 0.31, ease: 0.22, flare: 0.4, soft: [0.6, 6], alpha: [1, 0.86] });
  lay.comp(under, { a: 1, pow: 2.2, ripple: 2.2, tint: [1, 1, 1], seed: 3 });
}
