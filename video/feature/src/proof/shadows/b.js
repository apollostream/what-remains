// b.js : PROOF "shadows" (b), "The hand let go" (PLAN.md 6:20 to 6:50). Night at the same curb. Three shadows in the
// lamp's image in the wet road: the seller (a hat) holds the keys out; the tall one almost takes them, and does not;
// the short one pulls once, lets go of the tall one's hand, and walks to the rim of the light. No word.
// Underneath: the kerb world through Shot K's own camera with the rig of kA_night at 1.8 s of its close (the sky
// nearly shut, the car a shape against the mist, the lamp's streak still broad). Read-only: kA_night's rigAt.
//   node tools/still.cjs --scene ../proof/shadows/b --t 0,1,2,3,4,5,6,7,8,9,10,11 --half --out out/proof/shadows/rN
// Local time, twelve seconds (the twelve poses are the whole seconds):
//   0    the keys are out, and jingle once. The short one is on its toes toward them.
//   1.5  the seller leans in. The tall one's hand starts up
//   2.6  and stops half way. Held 0.8 s.
//   3.4  the hand goes back, and she gives half a step
//   3.6  the short one pulls her arm toward the keys, once
//   4.6  and gives up: the shoulders and the head go down
//   5.2  lets go. Her hand stays where his was.
//   5.7  he turns, and walks away from the car: five small steps, head down, no swing in the arms
//   6.3  her empty hand goes out after him, and stays out. The seller's arm begins to come down
//   9.4  the short one stops at the rim, back to them
//   10.3 hands into the pockets. Her hand comes down, not all the way. The hat dips. Held.
import { createWorld, SHOT_K } from '../../world/world.js';
import { createLay, TALL, SMALL, HAT, reach, into, stride, lerp, sstep } from './kit.js';
export const id = '../proof/shadows/b';
export const duration = 12;
let N, world, cam, lay, plate = null;
export async function init(ctx) { N = await ctx.use('kA_night'); world = await createWorld(ctx); cam = world.cameras.shotK(); lay = createLay(ctx, cam); }

const XH = 0.8, XT = 0.0, XS0 = -0.58, XS1 = -1.62;
export function people(t) {
  const s = sstep;
  // the seller
  const jingle = Math.sin((t - 0.25) * 9) * s(t, 0.25, 0.45) * (1 - s(t, 0.9, 1.5)), inn = s(t, 1.5, 2.3) * (1 - s(t, 3.6, 4.6)), down = s(t, 6.3, 8.6), dip = s(t, 10.2, 10.8);
  const leanH = -0.045 * inn + 0.02 * down, kHand = lerp(lerp([XH - 0.5, 1.06], [XH - 0.6, 1.1], inn), [XH - 0.2, 0.84], down);
  const hat = { S: HAT, X: XH, scale: 0.96, pose: { lean: leanH, keys: 'L', big: 1.7, swing: 0.35 * jingle - 0.5 * inn * 0 , head: -0.05 * inn - 0.1 * dip, hatRot: 0,
    armL: lerp(reach(HAT, -1, into(kHand, XH, HAT.h, leanH), { out: false }), [-0.1, -0.02], s(t, 7.6, 9.0)), armR: [0.1, 0.03], legR: [0.09, 0.05], legL: [-0.09, -0.05] } };
  // the tall one
  const up = s(t, 1.5, 2.6), back = s(t, 3.4, 4.4), step = s(t, 3.4, 4.2), after = s(t, 6.3, 7.3), lower = s(t, 9.6, 11.2);
  const Xt = XT - 0.07 * step, leanT = 0.02 * up * (1 - back) - 0.02 * back - 0.05 * after + 0.02 * lower;
  const take = lerp([Xt + 0.2, 0.74], [Xt + 0.3, 0.98], up), pull = s(t, 3.6, 4.1) * (1 - s(t, 4.3, 4.8));
  const M = [Xt - 0.29 + 0.07 * pull, 0.76 + 0.03 * pull], gone = s(t, 5.2, 5.5);
  const open = lerp(lerp(M, [Xt - 0.47, 0.9], after), [Xt - 0.36, 0.76], lower);
  const tall = { S: TALL, X: Xt, pose: { lean: leanT, head: 0.07 * up * (1 - back) - 0.16 * after,
    armR: lerp(reach(TALL, 1, into(take, Xt, TALL.h, leanT)), [-0.02, -0.12], back),
    armL: reach(TALL, -1, into(open, Xt, TALL.h, leanT), { out: after > 0.3 }), legR: [0.05, 0.03], legL: [-0.05, -0.03] } };
  // the short one
  const sag = s(t, 4.6, 5.2), turn = s(t, 5.6, 6.0), wt = Math.min(Math.max(t - 6.0, 0), 3.4), going = s(t, 5.9, 6.3) * (1 - s(t, 9.1, 9.5));
  const Xs = XS0 + (XS1 - XS0) * (wt / 3.4 - 0.03 * Math.sin(wt / 3.4 * 6.2832)), pockets = s(t, 10.2, 10.8);
  const ws = stride(wt * 0.74 + 0.05, 0.36 * going, -1), toes = (1 - s(t, 2.5, 3.0)) * (0.03 + 0.012 * Math.sin(t * 6.3));
  const leanS = 0.09 * (1 - sag) + 0.06 * pull - 0.05 * going * turn - 0.02 * pockets, drop = 0.022 * sag, lift = toes * SMALL.h + ws.bob * SMALL.h;
  const hang = lerp([0.1, 0.03], [-0.04, -0.06], turn);
  const small = { S: SMALL, X: Xs, lift, pose: { ...ws, face: turn > 0.5 ? -1 : 0, lean: leanS, drop, head: 0.12 * (1 - sag) * (1 - 0.6 * up * (1 - back)) - 0.3 * sag - 0.08 * pockets,
    armR: lerp(lerp(reach(SMALL, 1, into(M, Xs, SMALL.h, leanS, lift), { drop }), hang, gone), [0.3, -0.75], pockets),
    armL: lerp(lerp([-0.22, -0.3], [-0.06, -0.02], sag), [-0.3, 0.75], pockets),
    legR: going > 0.02 ? ws.legR : lerp([0.08, 0.04], [0.045, 0.02], turn), legL: going > 0.02 ? ws.legL : lerp([-0.08, -0.04], [-0.045, -0.02], turn) } };
  return [hat, tall, small];
}
export const STAGE = [-6.5 + 0.814 * 4.3, -0.75 + 0.579 * 4.3];           // 4.3 m from the lamp's foot, toward the lens

export function draw(ctx, t, opts = {}) {
  if (!plate || plate.w !== ctx.W) {                                         // the night frame, drawn once: the rig is fixed, and the proof holds the haze still
    plate = ctx.target(ctx.W, ctx.H); plate.w = ctx.W;
    ctx.into(plate, () => { ctx.clear(); world.draw(ctx, { cam, rig: N.rigAt(ctx, opts.night ?? 1.8, {}), t: 5, quality: opts.quality || 'close', seed: 0 }); });
  }
  lay.clear();
  lay.cast(people(t), STAGE, { tip: opts.tip ?? 0.31, ease: opts.ease ?? 0.22, flare: opts.flare ?? 0.5, soft: opts.soft || [0.6, 6], alpha: opts.alpha || [1, 0.86] });
  lay.comp(plate, { a: opts.a ?? 1, pow: opts.pow ?? 2.2, ripple: opts.ripple ?? 2.2, seed: 5 });
}
