// kA_shadows.js : S02 shot 2, third cut (script S02 item 2; cut list S02.2c). The pavement ahead of the car's nose,
// seen from where you stand, looking down along your own shadow. A second long shadow walks in from the right,
// stops beside yours, and the two shadows' arms meet for a moment. The seller is only ever this shadow.
// No figure is drawn: both are world figures that only shade the sun (src/world/README.md section 7).
// The sun stands at 25 degrees for this shot (ruling 24), so that a 1.78 m figure throws 3.8 m of shadow and the
// two heads lie on the paving, short of the hedge. Its azimuth is the film's (140).
// Local time (the scene is a pure function of it, before 0 and after the end as well, so the editor can slide it):
//   before T_STOP  he walks, 1.2 m/s, side-on to the sun: legs, a swinging arm, a lean. At 0 he is 1.44 m short.
//   T_STOP  1.50   he has stopped beside you. Both turn a little toward each other.
//   T_HANDS 1.85   the hands have met, at hip height, over clear stone. One shake, dying away; then they hold.
// Cue: put T_HANDS on the word the cut is for ("friendly"), and keep at least 0.8 s after it.
//   opts.quality: a tier of the world (default close: the soft edges want the 24 passes). opts.look.exposure belongs in the timeline.
import { createWorld } from '../world/world.js';
export const id = 'kA_shadows';
export const duration = 3.0;
export const T_STOP = 1.5, T_HANDS = 1.85;

const D2R = Math.PI / 180;
const S = [Math.cos(320 * D2R), Math.sin(320 * D2R)];        // the way the shadows lie, in (x, z): away from azimuth 140
const R = [Math.cos(50 * D2R), Math.sin(50 * D2R)];          // screen right, looking along them
const YOU = [4.0 - 0.2 * R[0], -1.95 - 0.2 * R[1]], H_YOU = 1.78, H_SEL = 1.70, RAISE = 0.30;
const WALK = 266, V = 1.2, STEP = 0.72;                      // the way he walks (compass), metres a second, metres a step
const HOLD = { youFace: 338, selFace: 290, youArm: 22, selArm: 202 };        // compass (azimuth) of the two fronts and of the two arms at the handshake

// The figure of src/world/glsl.js, in JavaScript: where its raised hand is. facing is the shader's (front = (-sin f, cos f)).
const facingOf = az => az - 90;
function hand(f) {
  const k = (f.height ?? 1.75) / 1.75, a = (f.facing ?? 0) * D2R, m = f.left ? -1 : 1, ph = (f.arm ?? 0) * 1.75, to = (f.armTo ?? 0) * D2R;
  const lx = 0.215 + 0.60 * Math.cos(to) * Math.sin(ph) + 0.075 * (1 - (f.arm ?? 0)), lz = 0.60 * Math.sin(to) * Math.sin(ph) + 0.04 * (1 - (f.arm ?? 0));
  const x = m * lx * k, z = lz * k;
  return [f.at[0] + x * Math.cos(a) - z * Math.sin(a), k * (1.40 - 0.60 * Math.cos(ph)), f.at[1] + x * Math.sin(a) + z * Math.cos(a)];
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
const selRaise = Math.acos((1.40 - hy[1] * 1.75 / H_SEL) / 0.60) / 1.75;
const selHold = { at: [0, 0], height: H_SEL, facing: facingOf(HOLD.selFace), arm: selRaise, armTo: armTo(facingOf(HOLD.selFace), false, HOLD.selArm) };
const hs = hand(selHold);
export const STOP = [hy[0] - hs[0], hy[2] - hs[2]];          // where the seller stops
export const _check = { hy, selRaise, STOP, gap: Math.hypot(STOP[0] - YOU[0], STOP[1] - YOU[1]) };

let world, rig;
export async function init(ctx) {
  world = await createWorld(ctx);
  const sd = world.dirFrom(140, 25), l = Math.hypot(sd[0], sd[2]);
  // The frame is nothing but pale stone in full sun, so the key's colour is the frame's colour: it is taken part of the
  // way back to white here, or the stone reads as the orange of a known fault (ruling 3). The two colours of the frame
  // are then the stone and its shadows, which the dome fills cool: the dome is two and a half times the wide shot's,
  // because level ground at 25 degrees takes four times the sun it takes at nine.
  const G = world.rigs.GOLDEN, y = 0.2126 * G.sunCol[0] + 0.7152 * G.sunCol[1] + 0.0722 * G.sunCol[2];
  rig = { ...G, sunDir: sd, glowDir: [sd[0] / l, 0, sd[2] / l], dappleShift: 0, wet: 0.3,
    sunCol: G.sunCol.map(x => x + (y - x) * 0.25), skyZen: G.skyZen.map(x => x * 2.5), skyHor: G.skyHor.map(x => x * 2.5) };
}

// the two figures at local time t
export function figuresAt(ease, t) {
  const u = (t - (T_STOP - 0.6)) / 0.6;                                   // the last 0.6 s is his stopping
  const dist = u < 0 ? 0.36 - V * u * 0.6 : u < 1 ? 0.36 * (1 - u) * (1 - u) : 0;
  const going = Math.min(dist / 0.30, 1), gone = -dist;
  const ph = Math.PI * gone / STEP + 0.4, sw = Math.sin(ph);
  const turn = ease.settle(ease.span(t, T_STOP - 0.35, 0.7));            // both turn a little toward each other as he arrives
  const up = ease.settle(ease.span(t, T_HANDS - 0.5, 0.5));
  const ts = Math.max(t - T_HANDS - 0.05, 0), shake = Math.sin(ts * 2 * Math.PI * 2.4) * Math.exp(-ts * 2.6) * (ts > 0 ? 1 : 0);
  const youFace = facingOf(320 + (HOLD.youFace - 320) * turn), selAz = WALK + (HOLD.selFace - WALK) * turn, selFace = facingOf(selAz);
  const w = [Math.cos(WALK * D2R), Math.sin(WALK * D2R)];
  const you = { at: YOU, height: H_YOU, facing: youFace, left: true, arm: RAISE * up + 0.03 * shake * up, armTo: armTo(youFace, true, HOLD.youArm), lean: 0.08 * up };
  const swing = 0.17 * Math.abs(sw) * going * (1 - up);                   // his arm swings against the leg on its side, until it has something to do
  const sel = { at: [STOP[0] - w[0] * dist, STOP[1] - w[1] * dist], height: H_SEL * (1 - 0.012 * Math.abs(Math.cos(ph)) * going), facing: selFace,
    arm: swing + selRaise * up + 0.03 * shake * up, armTo: up > 0.02 ? armTo(selFace, false, HOLD.selArm) : (sw > 0 ? -90 : 90),
    stride: 0.60 * sw * going, lean: 0.22 * going + 0.08 * up };
  return [you, sel];
}

export function draw(ctx, t, opts) {
  const figures = figuresAt(ctx.ease, t);
  const b = ctx.ease.breath(t, 31, 1) * 0.004;                           // you are standing, not a tripod: a breath, under half a pixel a frame
  const tgt = [YOU[0] + S[0] * 2.25 + R[0] * 0.70 + b, 0, YOU[1] + S[1] * 2.25 + R[1] * 0.70];
  const cam = world.camera({ eye: [YOU[0], 1.62 * H_YOU / 1.75, YOU[1]], target: tgt, focal: 18, fstop: 1.4, focusAt: [YOU[0] + S[0] * 2.0 + R[0] * 0.5, 0, YOU[1] + S[1] * 2.0 + R[1] * 0.5] });
  const r = { ...rig, ...(opts.rig || {}) };                              // opts.rig: for looking only
  world.draw(ctx, { cam, rig: r, t, quality: opts.quality || 'close', seed: Math.round(t * 24), figures, figureMotion: s => figuresAt(ctx.ease, t + s / 48) });
}
