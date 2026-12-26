// kB_card.js : the small thing. S08.1 (305.0 to 317.0, drained, from local 0) and S02.5 (52.875 to 64.5, warm,
// from local 1.25 with opts.leave). The folder lies open where kB_folder left it. A white card comes in low from
// the lens's side (it is yours), its far edge down; that edge touches the receipt, the card falls flat at 2.25
// (the sound), slides a few millimetres and is still: MECHANIC. It rests. From 6.75 to 8.75 the seller's shadow
// comes across the bonnet from the right: a head and a shoulder beside the folder, an arm, and a flat hand whose
// shadow lies on the card; as the hand goes out the card slides back toward the lens about a hand's width.
//   leave (S02): the lens does not stay. From 8.75 it drifts off the card, along the bonnet toward the screen, to
//                where the sun lies in the lacquer, and the focus goes with it.
//   stay  (S08, the default): the shot holds; the hand goes back, the figure straightens, steps back from the car
//                (its shadow shortens) and goes the way it came.
// The seller is never drawn: table.js seller() only shades the sun.   opts: grade, leave, samples, cam
import { createStage } from '../world/props/stage.js';
import { fitBonnet } from '../world/props/table.js';
import { makePrint, restPose, uniformsFor } from '../world/props/folder.js';
import { SET, SUN, sceneGLSL } from './kB_folder.js';
export const id = 'kB_card';
export const duration = 12.875;
let stage, fit, print;
export const T = { touch: 2.25 - 4 / 24, laid: 2.25, shadowIn: 6.75, push0: 7.55, push1: 8.55, shadowAcross: 8.75, gone: 12.0 };

export async function init(ctx) {
  fit = fitBonnet();
  stage = await createStage(ctx, { glsl: sceneGLSL(fit.c), steps: 200, shadowOnly: true, gate: true });
  print = makePrint(ctx);
}
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const REST = { a: 0.150, z: -0.012, rot: 0.14 }, HALF = 0.0275, SLIDE = 0.092, TILT = 0.11;      // it flies nearly flat, as a card put down is: the lens sees its face all the way
// the card: where its middle is on the page (a from the spine, z toward the reader), its turn, its height and tilt
export function cardPose(t) {
  const f = T.touch - t;
  if (f > 0.62) return null;
  const push = ss(T.push0, T.push1, t), slide = SLIDE * (push * push * (3 - 2 * push) * 0.6 + 0.4 * push);       // pushed: it starts with the hand and stops when the hand stops
  const edge0 = REST.z - HALF + 0.003;                        // where the far edge first touches the paper
  if (f > 0) {                                                // in the air: low, slowing, far edge down, its shadow closing on it
    const th = TILT + 0.03 * Math.sin(f * 11);
    return { a: REST.a + 0.012 * f, z: edge0 + 0.25 * f + 0.9 * f * f + HALF * Math.cos(th), rot: REST.rot + 0.22 * f,
      lift: 0.0002 + HALF * Math.sin(th) + 0.012 * f + 0.05 * f * f, tiltA: 0.04 * Math.sin(f * 9), tiltZ: th };
  }
  const u = Math.min((t - T.touch) / (T.laid - T.touch), 1), th = TILT * (1 - u * u);       // the far edge is down: the rest falls on the air under it
  const b = Math.max(t - T.laid, 0), go = 0.003 * (1 - Math.exp(-b * 13)) * (t > T.laid ? 1 : 0);
  return { a: REST.a - 0.006 * push, z: edge0 + HALF * Math.cos(th) - go + slide, rot: REST.rot + 0.10 * push, lift: 0.0002 * (1 - u) + HALF * Math.sin(th), tiltA: 0, tiltZ: th };
}
// the seller, standing in the road off the road-side wing, facing the car. He comes along it from the screen,
// puts a flat hand out over the wing, and (stay) takes it back, steps back and goes. Returned in world terms and
// as uniforms. `tip`: the point on the page where the shadow of his fingertips is to lie.
const HAND_Y = 1.215, FEET = [0.70, 1.52], HGT = 1.76;
export function sellerPose(ctx, t, leave, frame, sun) {
  const { v3 } = ctx.math;
  const come = ss(T.shadowIn - 0.1, T.push0 - 0.05, t), reach = ss(T.shadowIn + 0.45, T.push0, t), back = ss(T.shadowAcross + 0.25, T.shadowAcross + (leave ? 1.3 : 2.65), t);
  const away = leave ? 0 : ss(T.shadowAcross + 1.85, T.gone, t), step = leave ? 0 : ss(T.shadowAcross + 1.0, T.shadowAcross + 2.9, t);
  const walk = (1 - come) + away;                                                                  // he bobs a little while he walks
  const fx = FEET[0] - 1.55 * (1 - come) - 1.9 * away * away, fz = FEET[1] + 0.06 * (1 - come) + 0.42 * step + 0.3 * away;
  const H = HGT + 0.012 * walk * Math.sin(t * 11.5);
  const k = reach * (1 - back), lean = 0.05 + 0.20 * k * (0.55 + 0.45 * ss(T.push0, T.push1, t));
  // the fingertips' shadow: 30 mm short of the card's far edge when the hand arrives, on it as the push begins, and with it to the end
  const card = cardPose(t), cz = (card ? card.z : REST.z) - 0.010 - 0.040 * (1 - ss(T.push0 - 0.25, T.push0 + 0.05, t));
  const P = (a, z) => v3.add(frame.o, v3.add(v3.scale(frame.ux, a - 0.1125), v3.add(v3.scale(frame.uy, 0.0075), v3.scale(frame.uz, z + 0.012))));
  const sp = P((card ? card.a : REST.a) + 0.004, cz), tip = v3.add(sp, v3.scale(sun, (HAND_Y - sp[1]) / sun[1]));       // the fingertips themselves: up the sun's ray to the hand's height
  // into his own axes (he faces the car: ahead is -z, his side is +x), undoing the lean; the wrist is 0.17 behind the tips
  const lx = -(tip[2] - fz) - lean * (HAND_Y - 0.55 * H), lz = tip[0] - fx, sh = [0, 0.80 * H, 0.205];
  const dir = v3.norm([lx - sh[0], 0, lz - sh[2]]), out = [lx - 0.17 * dir[0], HAND_Y, lz - 0.17 * dir[2]];
  const hang = [0.05, 0.80 * H - 0.565, 0.235];
  const w = v3.mix(hang, out, k);
  w[1] += 0.05 * Math.sin(Math.PI * k);                                                             // the hand comes up in an arc
  return { uFig: [fx, fz, -Math.PI / 2, H], uArm: [w[0], w[1], w[2], lean], uHandA: Math.atan2(dir[2], dir[0]) };
}
export function draw(ctx, t, opts = {}) {
  const neutral = opts.grade === 'neutral', leave = !!opts.leave;
  const sun = stage.dirFrom(...SUN.dir);
  const L = stage.light(neutral ? 'neutral' : 'warm', sun, { sunSize: SUN.size });
  const V = fit.bonnet.views.table, { v3 } = ctx.math;
  const frame = fit.bonnet.frame(...SET.at), card = cardPose(t);
  // the card's place in the world, for the lens
  const at = (a, z) => v3.add(frame.o, v3.add(v3.scale(frame.ux, a - 0.1125), v3.add(v3.scale(frame.uy, 0.007), v3.scale(frame.uz, z + 0.012))));
  const rest = at(REST.a, REST.z), held = card && t > T.touch ? at(card.a, card.z) : rest;
  const breathe = [ctx.ease.breath(t, 5, 1) * 0.0006, ctx.ease.breath(t, 9, 1) * 0.0006, 0];
  let target = v3.add(at(0.166, 0.020), breathe), focusAt = v3.mix(rest, held, 0.9), eye = V.eye;
  if (leave) {
    const u = ctx.ease.glide(ctx.ease.span(t, T.shadowAcross, 4.1));
    target = v3.mix(target, LEAVE.target, u); focusAt = v3.mix(focusAt, LEAVE.focus, ctx.ease.glide(ctx.ease.span(t, T.shadowAcross + 0.4, 3.4)));
    eye = v3.mix(eye, LEAVE.eye, u);
  }
  const cam = stage.camera(opts.cam || { eye, target, focal: 85, fstop: 2.8, focusAt });
  stage.draw(ctx, { cam, light: L, t, samples: opts.samples || 24, seed: Math.round(t * 24), hit: 0.00003, far: 30,
    u: { ...uniformsFor(ctx, frame, restPose(t), card, print, neutral), ...sellerPose(ctx, t, leave, frame, sun), uDapple: opts.dapple ?? SUN.dapple } });
}
// where the lens goes when it leaves: a step along the wing toward the nose, looking back across the bonnet to the
// screen. From there the sun lies in the lacquer at (1.26, 0.863, 0.46) (the mirror point of the table's sun on the
// bonnet's crown, found from bonnet.at); the frame is set with that streak on its left third, and the cowl, the
// wipers and the foot of the windscreen on its right.
const LEAVE = { eye: [1.75, 1.60, -0.85], target: [1.16, 0.885, 0.44], focus: [1.26, 0.863, 0.46] };
