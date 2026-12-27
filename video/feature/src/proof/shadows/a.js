// a.js : PROOF "shadows" (a). Two shadows, one tall and one small, hand in hand, walk into the lamp's light on the road
// of Shot K. The picture underneath is Shot K's own stored frame, untouched (ctx.renderScene of scene shotK on the
// 24 fps grid); the shadows are drawn (kit.js) and laid on it: they take away the lamp's light and nothing else.
//   node tools/still.cjs --scene ../proof/shadows/a --t 0,1,2,3,4,5,6,7 --half --out out/proof/shadows/rN
// Local time, eight seconds:
//   0 to 5    they come along the road from the left, the short one half a step ahead and pulling; five steps a second
//             between them; the shadows swing round and lengthen as the two pass the lamp's foot
//   5 to 5.5  they stop in the lamp's image in the wet road: the tall one a little late, rocked forward by the pull
//   6         the short one points at the car with the free arm
//   7         and looks back up; the tall one looks down. Held.
//   opts.tip (0: the true lens, a sliver), opts.a, opts.soft, opts.ripple, opts.tint: the look of the lay, for looking.
import { SHOT_K } from '../../world/world.js';
import { createLay, TALL, SMALL, reach, into, stride, lerp, sstep } from './kit.js';
export const id = '../proof/shadows/a';
export const duration = 8;
let K, cam, lay;
export async function init(ctx) { K = await ctx.use('shotK'); cam = ctx.math.camera({ eye: SHOT_K.eye, target: SHOT_K.target, focal: SHOT_K.focal }); lay = createLay(ctx, cam); }

export function people(t) {
  const w = sstep(t, 5.0, 5.6), amp = 1 - w, go = t < 5 ? t : 5 + 0.3 * sstep(t, 5, 5.6);               // go: seconds of walking done
  const point = sstep(t, 5.8, 6.3) * (1 - sstep(t, 6.75, 7.1)), look = sstep(t, 6.7, 7.15);
  const ws = stride(go * 1.25 + 0.1, 0.62 * amp + 0.0, 1), wt = stride(go * 0.9 + 0.55, 0.5 * amp, 1);
  const XT = -0.32, XS = 0.3 + 0.07 * w, leanS = 0.04 + 0.05 * w - 0.04 * look, leanT = 0.025 + 0.03 * w * (1 - look);
  const M = [0.0 + 0.05 * w, 0.76 + 0.012 * Math.sin(go * 7.85)];                                          // where the hands are joined (metres)
  const small = { S: SMALL, X: XS, lift: ws.bob * SMALL.h, pose: { ...ws, lean: leanS, head: -0.3 * look + 0.06,
    armL: reach(SMALL, -1, into(M, XS, SMALL.h, leanS, ws.bob * SMALL.h)),
    armR: lerp(ws.armR, [1.5, 1.42], point) } };
  const tall = { S: TALL, X: XT, lift: wt.bob * TALL.h, pose: { ...wt, lean: leanT, head: 0.2 * look + 0.03,
    armR: reach(TALL, 1, into(M, XT, TALL.h, leanT, wt.bob * TALL.h)) } };
  if (amp < 0.02) { small.pose.legR = [0.16, 0.1]; small.pose.legL = [-0.1, -0.12]; tall.pose.legR = [0.05, 0.03]; tall.pose.legL = [-0.05, -0.03]; tall.pose.armL = [-0.08, -0.03]; }
  return [tall, small];
}
export const stage = t => { const u = (t < 5 ? t : 5 + 0.3 * sstep(t, 5, 5.6)) / 5.3; return [-5.7 + 3.0 * u, 1.9]; };   // along the road at z = 2 m, 0.62 m/s

export function draw(ctx, t, opts = {}) {
  const k = ((Math.round(t * 24) % 120) + 120) % 120, under = ctx.renderScene(K, k / 24, {});
  lay.clear();
  lay.cast(people(t), stage(t), { tip: opts.tip ?? 0.31, ease: opts.ease ?? 0.22, flare: opts.flare ?? 0.4, soft: opts.soft || [0.6, 6], alpha: opts.alpha || [1, 0.86] });
  lay.comp(under, { a: opts.a ?? 1, pow: opts.pow ?? 2.2, ripple: opts.ripple ?? 2.2, tint: opts.tint || [1, 1, 1], seed: 3 });
}
