// kLamp.js : PROOF (plan items A4, B7). Shot K's own world, camera and rig, drawn at Shot K's quality and seed
// so that the lantern's light can be handled apart from the dusk:
//   A = rigs.DUSK as it stands (the stored Shot K picture at frame 48)
//   C = DUSK with lampCol 0     (no lantern at all: the dusk sky alone).  A - C is everything the lantern does.
//   D = the world's own debug view 4 (which object each pixel sees), for a mask of the road: ground, on the
//       camera's side of the kerb face (dims.js kerbZ), not car, not post.
// The picture is  C + gain * (1 - road) * (A - C) + gain * k * tint(road * (A - C)).  With gain 1, k 1 and no tint it is A.
// On the road nearly all of A - C is the lantern mirrored in the wet film (its highlight, its streak, its beam in
// the haze seen in the water), so "hue only where the reflection is" is the road mask times the lantern's light.
// (Iteration 1 tinted only the renderer's streak term, A - DUSK{streak:0}: it is a small part of the column.)
// tint keeps the luminance and replaces the colour with the hue's.
//   opts.mode 'hues' : t = 0 white, 1..4 the four possibilities (truth/facts.mjs HYP) luminance kept,
//                      5..8 the reflection's light times opts.boost (0.3), 9..12 times opts.boost2 (0.12): NOT luminance kept
//   opts.col 1       : the hue only in the lantern's image (the column), under a knee opts.knee [lo, knee, power] (scene-linear)
//   opts.mode 'on'   : t in seconds across the two seconds of the lamp coming on (gain ramp, one flicker); opts.tint '#hex'
import { createWorld } from '../../world/world.js';
import { HYP } from '../../../truth/facts.mjs';
export const id = 'kLamp';
export const duration = 9;
const KERBZ = -1.15;                                      // dims.js kerbZ: the kerb face
const TK = 2.0, QUALITY_K = 'close';                    // the stored frame (k048) and Shot K's quality
let world, cam, comb, A = null, C = null, D = null, made = false;

export async function init(ctx) {
  world = await createWorld(ctx); cam = world.cameras.shotK();
  comb = ctx.shader(`uniform sampler2D uA, uC, uD; uniform float uGain, uTintOn, uGainS, uKerbZ, uShow, uCol; uniform vec3 uKnee; uniform vec3 uTint, uEye, uRight, uUp, uFwd; uniform vec2 uTan;
    void main(){ vec3 a = texture(uA, vUv).rgb, c = texture(uC, vUv).rgb, d = texture(uD, vUv).rgb;
      vec3 rd = normalize(uFwd + uRight * (vUv.x * 2.0 - 1.0) * uTan.x + uUp * (vUv.y * 2.0 - 1.0) * uTan.y);
      float road = 0.0, hz = 0.0;
      if (rd.y < -1e-4) { vec3 p = uEye + rd * (-uEye.y / rd.y); road = smoothstep(uKerbZ, uKerbZ + 0.06, p.z) * clamp(1.0 - 2.0 * d.b, 0.0, 1.0); hz = smoothstep(uKerbZ + 0.5, uKerbZ + 1.6, p.z); }
      vec3 l = max(a - c, 0.0), r = l * road;                            // the lantern's light; the part of it in the wet road
      float y = dot(r, vec3(0.2126, 0.7152, 0.0722));
      vec3 rt = mix(r, uTint * y, uTintOn);                              // luminance kept, colour replaced
      if (uCol > 0.0 && uTintOn > 0.0) {                                 // iteration 4: the hue lives in the lantern's image only (the bright column); the wide sheen stays white.
        float yy = y * uGain, w = yy * yy / (yy * yy + uKnee.x * uKnee.x) * hz;   // no contour: the hue comes in with the light. Declared: the column is drawn down (a power above a knee) so that the look does not roll the hue off to white.
        float yk = y * uGain, yc = yk < uKnee.y ? yk : uKnee.y * pow(yk / uKnee.y, uKnee.z);
        rt = mix(r, uTint * yc / max(uGain, 1e-4), w); }
      o = vec4(mix(c + uGain * l * (1.0 - road) + uGainS * rt, vec3(road), uShow), 1.0); }`);
}
// the lamp coming on: dark, a strike, a drop (the one flicker), then the slow run-up of an old discharge lantern
export function gainAt(t) {
  const s = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const strike = 0.42 * s(0.25, 0.29, t) * (1 - s(0.44, 0.50, t));       // catches, and fails (the one flicker)
  const ember = 0.04 * s(0.25, 0.29, t);                                 // the arc never quite goes out
  const run = s(0.67, 1.75, t);                                           // catches again and runs up
  return Math.max(strike, ember + (1 - ember) * run * run);
}
const unit = c => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map(x => x / y); };
export function draw(ctx, t, opts) {
  if (!made) {                                                           // a memo of a pure function of nothing: three pictures at TK
    const R = world.rigs.DUSK;
    A = ctx.target(ctx.W, ctx.H); C = ctx.target(ctx.W, ctx.H); D = ctx.target(ctx.W, ctx.H);
    for (const [tg, rig, debug] of [[A, R, 0], [C, { ...R, lampCol: [0, 0, 0] }, 0], [D, R, 4]]) {
      ctx.clear([0, 0, 0, 0], tg); ctx.into(tg, () => world.draw(ctx, { cam, rig, debug, t: TK, quality: opts.quality || QUALITY_K }));
    }
    made = true;
  }
  let gain = 1, tint = opts.tint || null, gs = null;
  if (opts.mode === 'on') { gain = gainAt(t); }
  else { const k = Math.round(t); if (k >= 1) tint = HYP[(k - 1) % 4].colour; if (k >= 9) gs = opts.boost2 || 0.12; else if (k >= 5) gs = opts.boost || 0.3; }
  const tl = tint ? unit(ctx.colour.hexLin(tint)) : [1, 1, 1];
  ctx.pass(comb, { uA: A, uC: C, uD: D, uGain: gain, uGainS: gain * (gs || 1), uTintOn: tint ? 1 : 0, uTint: tl, uShow: opts.mask ? 1 : 0, uCol: opts.col ? 1 : 0, uKnee: opts.knee || [0.10, 0.10, 0.45],
    uKerbZ: opts.kerbZ ?? KERBZ, uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan });
}
