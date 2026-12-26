// kA_shadows.js : S02 shot 2, third cut (script S02 item 2; cut list S02.2c). The pavement ahead of the car's nose,
// seen from where you stand, looking down along your own shadow. A second long shadow walks in from the right,
// stops beside yours, and the two shadows' arms meet for a moment. The seller is only ever this shadow.
// No figure is drawn: both are world figures that only shade the sun (src/world/README.md section 7).
// The sun stands at 25 degrees for this shot (ruling 24), so that a 1.78 m figure throws 3.8 m of shadow and the
// two heads lie on the paving, short of the hedge. Its azimuth is the film's (140).
//   opts.quality: a tier of the world (default close: the soft edges of the shadows want the 24 passes). opts.look.exposure +1 belongs in the timeline (level ground under a low sun).
import { createWorld } from '../world/world.js';
export const id = 'kA_shadows';
export const duration = 2.375;

const D2R = Math.PI / 180;
const S = [Math.cos(320 * D2R), Math.sin(320 * D2R)];        // the way the shadows lie, in (x, z): away from azimuth 140
const R = [Math.cos(50 * D2R), Math.sin(50 * D2R)];          // screen right, looking along them
const YOU = [4.0, -1.95], H_YOU = 1.78, H_SEL = 1.70, RAISE = 0.44;
const HOLD = { youFace: 340, selFace: 294, youArm: 14, selArm: 198 };        // compass (azimuth) of the two fronts and of the two arms at the handshake

// The figure of src/world/glsl.js, in JavaScript: where its raised hand is. facing is the shader's (front = (-sin f, cos f)).
const facingOf = az => az - 90;
function hand(f) {
  const k = (f.height ?? 1.75) / 1.75, a = (f.facing ?? 0) * D2R, m = f.left ? -1 : 1, ph = (f.arm ?? 0) * 1.75, to = (f.armTo ?? 0) * D2R;
  const lx = 0.225 + 0.60 * Math.cos(to) * Math.sin(ph) + 0.04 * (1 - (f.arm ?? 0)), lz = 0.60 * Math.sin(to) * Math.sin(ph) + 0.04 * (1 - (f.arm ?? 0));
  const x = m * lx * k, z = lz * k;
  return [f.at[0] + x * Math.cos(a) - z * Math.sin(a), k * (1.42 - 0.60 * Math.cos(ph)), f.at[1] + x * Math.sin(a) + z * Math.cos(a)];
}
// armTo for an arm that must point along a compass azimuth
function armTo(facing, left, az) {
  const a = facing * D2R, d = [Math.cos(az * D2R), Math.sin(az * D2R)], m = left ? -1 : 1;
  return Math.atan2(-d[0] * Math.sin(a) + d[1] * Math.cos(a), m * (d[0] * Math.cos(a) + d[1] * Math.sin(a))) / D2R;
}
// The handshake, solved once: your hand is where it is; the seller's arm is raised until his hand is as high as
// yours, and he stops where it is in yours.
const youHold = { at: YOU, height: H_YOU, facing: facingOf(HOLD.youFace), left: true, arm: RAISE, armTo: armTo(facingOf(HOLD.youFace), true, HOLD.youArm) };
const hy = hand(youHold);
const selRaise = Math.acos((1.42 - hy[1] * 1.75 / H_SEL) / 0.60) / 1.75;
const selHold = { at: [0, 0], height: H_SEL, facing: facingOf(HOLD.selFace), arm: selRaise, armTo: armTo(facingOf(HOLD.selFace), false, HOLD.selArm) };
const hs = hand(selHold);
export const STOP = [hy[0] - hs[0], hy[2] - hs[2]];          // where the seller stops
export const _check = { hy, selRaise, STOP, gap: Math.hypot(STOP[0] - YOU[0], STOP[1] - YOU[1]) };

let world, rig, shift;
export async function init(ctx) {
  world = await createWorld(ctx);
  const sd = world.dirFrom(140, 25), l = Math.hypot(sd[0], sd[2]);
  // The frame is nothing but pale stone in full sun, so the key's colour is the frame's colour. It is taken a third
  // of the way back to white here, or a quarter of the frame reads as the orange of a known fault (ruling 3).
  const L = world.rigs.LOW_SUN, y = 0.2126 * L.sunCol[0] + 0.7152 * L.sunCol[1] + 0.0722 * L.sunCol[2];
  rig = { ...L, sunDir: sd, glowDir: [sd[0] / l, 0, sd[2] / l], dappleShift: 0, sunCol: L.sunCol.map(x => x + (y - x) * 0.35) };
  shift = null;
}

// the two figures at local time t
export function figuresAt(ease, t) {
  const walk = ease.glide(ease.span(t, -0.45, 1.55), 0.7);               // he is already walking on the cut; he has stopped by 1.1
  const dist = 2.05 * (1 - walk), gone = 2.05 - dist;
  const going = Math.min(dist / 0.35, 1);
  const turn = ease.settle(ease.span(t, 0.75, 0.6));                     // both turn a little toward each other as he arrives
  const up = ease.settle(ease.span(t, 0.95, 0.5)), shake = Math.sin(Math.max(t - 1.45, 0) * 2 * Math.PI * 2.6) * Math.exp(-Math.max(t - 1.45, 0) * 2.2) * (t > 1.45 ? 1 : 0);
  const youFace = facingOf(320 + (HOLD.youFace - 320) * turn), selFace = facingOf(232 + (HOLD.selFace - 232) * turn);
  const you = { at: YOU, height: H_YOU, facing: youFace, left: true, arm: RAISE * up + 0.035 * shake * up, armTo: armTo(youFace, true, HOLD.youArm), lean: 0.10 * up };
  const sel = { at: [STOP[0] + R[0] * dist, STOP[1] + R[1] * dist], height: H_SEL, facing: selFace, arm: selRaise * up + 0.035 * shake * up, armTo: armTo(selFace, false, HOLD.selArm),
    stride: 0.62 * Math.sin(Math.PI * gone / 0.66 + 0.6) * going, lean: 0.25 * going + 0.10 * up };
  return [you, sel];
}

export function draw(ctx, t, opts) {
  const figures = figuresAt(ctx.ease, t);
  const b = ctx.ease.breath(t, 31, 1) * 0.004;                           // you are standing, not a tripod: a breath, under half a pixel a frame
  const tgt = [YOU[0] + S[0] * 2.25 + R[0] * 0.62 + b, 0, YOU[1] + S[1] * 2.25 + R[1] * 0.62];
  const cam = world.camera({ eye: [YOU[0], 1.62 * H_YOU / 1.75, YOU[1]], target: tgt, focal: 18, fstop: 4, focusAt: tgt });
  world.draw(ctx, { cam, rig: opts.shift === undefined ? rig : { ...rig, dappleShift: opts.shift }, t, quality: opts.quality || 'close', seed: Math.round(t * 24), figures });
}
