// credits.js : S13, the credits and the last picture (647.5 to 660.0). One scene for both shots of the cut list
// (S13.1 and S13.2 are continuous; lastcard.js is the same picture and type for S13.2, so the timeline can cut there).
//
// The picture. The delta of thirteen is the app unit's: register this shot with a two-second dissolve
// ("transition": { "type": "dissolve", "duration": 2 }), and the delta runs on under it and falls back to the ground
// colour in the two seconds events.json gives it (delta-falls-back). The ground holds. Then, over the two seconds
// before the roll comes to rest (last-card.pool_fades_up), the ground gives way to the film's last picture (ruling 39:
// the final image is a picture, and is held): the street lamp, its beam and its pool on the wet road, at night, with
// nothing under it. It is the kerb team's own scene (kA_night, after the car has gone: Shot K's framing), running,
// not a still: the haze drifts in the beam and the lamp's image moves in the road. Held 4.5 s; picture and type go to
// #07090b together over the last twelve frames.
//
// The type is all the kit's (Type.lastCard): the address and its rule, standing since S12; the roll that halted when
// the first telling was stopped, coming in again where it stopped and finishing its rise at the rate it stopped at;
// the fine print. The lamp fills the left third of the frame, so the card is one column to the right of it, ranged
// left on x 830 and right on the margin. During the dissolve this shot's type is set at full strength, not at the
// dissolve's: the address is on both shots in the same place, and the outgoing one fades under it, so it never dips.
// Local time 0 is film START. opts.quality: the kerb world's tier for looking (draft, preview); none in the film.
import * as Type from '../type/type.js';
export const id = 'credits';
export const START = Type.sequenceStart('S13');
export const duration = Type.CUE.lastCard.end - START;
export const NIGHT_T = 9.5;                                      // kA_night's local time when the lamp begins to come up: the car has been gone 2.5 s
const C = Type.CUE.lastCard, clamp = x => Math.min(1, Math.max(0, x)), smooth = u => u * u * (3 - 2 * u);
export const lampAt = T => smooth(clamp((T - C.pool[0]) / (C.pool[1] - C.pool[0])));                 // 0: the ground. 1: the last picture
export const outAt = T => clamp((C.end - T - 0.5 / 24) / (C.end - C.fade));                          // 1, then to 0 over the last twelve frames
let flat, ground, night;
export async function init(ctx) {
  ground = ctx.sceneFor(Type.C.ground); flat = ctx.shader(`uniform vec3 uC; void main(){ o = vec4(uC, 1.0); }`);
  night = await ctx.use('kA_night');
}
export function drawAt(ctx, T, opts = {}) {
  const k = lampAt(T), out = outAt(T);
  if (k < 1) ctx.pass(flat, { uC: ground.map(v => v * (1 - k) * out) });
  if (k > 0) ctx.blit(ctx.renderScene(night, NIGHT_T + (T - C.pool[0]), opts.quality ? { quality: opts.quality } : {}), { mul: [k * out, k * out, k * out, 1], blend: 'add' });
}
export function typeAt(ctx, g, T, opts = {}) {
  if (T < Type.CUE.cases.out) g.globalAlpha = 1;                 // the dissolve from the delta: see the head
  g.globalAlpha *= outAt(T);
  Type.lastCard(ctx, g, T, { haloColour: Type.C.black });
}
export function draw(ctx, t, opts) { drawAt(ctx, START + t, opts); }
export function type(ctx, g, t, opts) { typeAt(ctx, g, START + t, opts); }
