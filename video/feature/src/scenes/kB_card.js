// kB_card.js : the small thing. S08.1 (305.0 to 317.0, drained, from local 0) and S02.5 (52.875 to 64.5, warm,
// from local 1.25 with opts.leave). The folder lies open where kB_folder left it. A white card comes down on the
// receipt at 2.25: MECHANIC. It rests. From 6.75 to 8.75 the seller's shadow comes across the bonnet from the
// right, its arm goes out over the paper, and the card slides back toward the lens about a hand's width.
//   leave (S02): the lens does not stay. From 8.75 it drifts off the card to the sun lying in the lacquer at the
//                bonnet's far edge, and the focus goes with it.
//   stay  (S08, the default): the shot holds; the arm goes back, the figure straightens and steps away, and its
//                shadow shortens and leaves the frame the way it came.
// The seller is never drawn: table.js seller() only shades the sun.   opts: grade, leave, samples, cam
import { createStage } from '../world/props/stage.js';
import { fitBonnet } from '../world/props/table.js';
import { makePrint, restPose, uniformsFor } from '../world/props/folder.js';
import { SET, sceneGLSL } from './kB_folder.js';
export const id = 'kB_card';
export const duration = 12.875;
let stage, fit, print;
export const T = { laid: 2.25, shadowIn: 6.75, push0: 7.55, push1: 8.55, shadowAcross: 8.75, gone: 12.0 };

export async function init(ctx) {
  fit = fitBonnet();
  stage = await createStage(ctx, { glsl: sceneGLSL(fit.c), steps: 220, shadowOnly: true, gate: true });
  print = makePrint(ctx);
}
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
// the card: where it is on the page (a from the spine, z toward the reader), its turn, its height and tilt
export function cardPose(t) {
  if (t < T.laid - 0.62) return null;
  const f = Math.max(T.laid - t, 0), b = Math.max(t - T.laid, 0), land = t >= T.laid ? Math.exp(-b * 16) : 0;
  const push = ss(T.push0, T.push1, t), slide = 0.092 * (push * push * (3 - 2 * push) * 0.6 + 0.4 * push);       // pushed: it starts with the hand and stops when the hand stops
  return { a: 0.150 - 0.006 * push + 0.003 * f, z: -0.012 + slide - 0.05 * f, rot: 0.14 + 0.10 * push + 0.5 * f,
    lift: 0.20 * f + 0.22 * f * f + 0.0008 * land * Math.abs(Math.sin(b * 38)),
    tiltA: 0.30 * Math.sin(f * 8.5) * f / 0.62 + 0.02 * land * Math.cos(b * 40), tiltZ: -0.22 * f / 0.62 };
}
// the seller, by the road-side wing. He comes along the car from the screen, leans in, reaches, and (stay) goes back.
export function sellerPose(t, leave) {
  const come = ss(T.shadowIn, T.push0 + 0.15, t), reach = ss(T.shadowIn + 0.55, T.push0 + 0.1, t), back = ss(T.shadowAcross, T.shadowAcross + 0.9, t);          // the arm goes back in both; only in the stay does he step away
  const away = leave ? 0 : ss(T.shadowAcross + 0.7, T.gone, t);
  const x = -0.25 + 1.30 * come - 1.55 * away * away, z = 1.02 + 0.10 * (1 - come) + 1.5 * away;
  const k = reach * (1 - back);
  return { uFig: [x, z, -Math.PI / 2 - 0.25 * away, 1.76], uArm: [0.05 + 0.60 * k, 0.25 + 0.75 * k, 0.34 * k, 0] };
}
export function draw(ctx, t, opts = {}) {
  const neutral = opts.grade === 'neutral', leave = !!opts.leave;
  const L = stage.light(neutral ? 'neutral' : 'warm', stage.dirFrom(...SET.sun));
  const V = fit.bonnet.views.table, { v3 } = ctx.math;
  const frame = fit.bonnet.frame(...SET.at), card = cardPose(t);
  // the card's place in the world, for the lens
  const at = (a, z) => v3.add(frame.o, v3.add(v3.scale(frame.ux, a - 0.1125), v3.add(v3.scale(frame.uy, 0.007), v3.scale(frame.uz, z + 0.012))));
  const rest = at(0.150, -0.012), held = card ? at(card.a, card.z) : rest;
  const breathe = [ctx.ease.breath(t, 5, 1) * 0.0006, ctx.ease.breath(t, 9, 1) * 0.0006, 0];
  let target = v3.add(at(0.128, 0.022), breathe), focusAt = v3.mix(rest, held, 0.9), eye = V.eye;
  if (leave) {
    const u = ctx.ease.glide(ctx.ease.span(t, T.shadowAcross, 4.1));
    const edge = [1.25, 0.85, 0.62];                          // by the road-side edge of the bonnet: from where the lens ends up, the sun lies in the lacquer exactly here
    target = v3.mix(target, edge, u); focusAt = v3.mix(focusAt, edge, ctx.ease.glide(ctx.ease.span(t, T.shadowAcross + 0.4, 3.4)));
    eye = v3.mix(eye, [1.75, 1.60, -0.85], u);               // a step along the wing toward the nose
  }
  const cam = stage.camera(opts.cam || { eye, target, focal: 85, fstop: 2.8, focusAt });
  stage.draw(ctx, { cam, light: L, t, samples: opts.samples || 24, seed: Math.round(t * 24), hit: 0.00003, far: 30,
    u: { ...uniformsFor(ctx, frame, restPose(t), card, print, neutral), ...sellerPose(t, leave), uDapple: opts.dapple ?? 0.45 } });
}
