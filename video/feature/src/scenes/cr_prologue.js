// cr_prologue.js : S00, the prologue (0 to 30.0; ruling 42). Black. At 1.5 the Holmes sentence stands whole, in the
// place and setting S11 will give it again, with four seconds to be read before the narrator answers it. From 14.08,
// under "a handful of explanations, a few clues", the black behind it opens very slowly, from the road upward, to
// one street lamp's pool of light on wet ground with nothing under it: the picture the story ends on (S11.6) and the
// film closes on (S13.2). It is the kerb team's own scene (kA_night after the car has gone, Shot K's framing), running.
// On "with a used car" the type goes; the pool holds alone; the cut to Shot K is the same lamp at dusk with the car.
// While the sentence stands, only the road is lit: the pool's bright line (y 585) and the lantern's image in the wet
// road under it, 43 px under the attribution; the beam above them is held in the dark, so the sentence is on black
// from its first frame to its last. When the type has gone the light climbs the beam to the lantern, in 1.6 s: the
// eye is taken from the road up to the lamp, and the cut puts the car under it.
// All the type is Type.prologue. Local time 0 is film 0. opts.quality: the kerb world's tier, for looking only.
import * as Type from '../type/type.js';
export const id = 'cr_prologue';
export const START = Type.sequenceStart('S00');
export const duration = Type.sequenceStart('S01') - START;
export const NIGHT_T = 9.5;
const C = Type.CUE.prologue, clamp = x => Math.min(1, Math.max(0, x));
const ROAD = { line: 596, soft: 34 };                            // px: above this row nothing is lit while the type stands (a soft edge, 34 px either side)
export const openAt = T => clamp((T - C.pool) / (C.goes - C.pool));      // 0 at 14.08, 1 as the type goes: the road comes up
export const climbAt = T => clamp((T - C.out) / 1.6);                    // 0 on the frame the type has gone, 1 a second and a half later: the beam and the lantern; then the cut
let night, lift;
export async function init(ctx) {
  night = await ctx.use('kA_night');
  lift = ctx.shader(`uniform sampler2D uTex; uniform float uLine, uSoft, uK;
    void main(){ float m = smoothstep(uLine - uSoft, uLine + uSoft, PX.y); o = vec4(texture(uTex, vUv).rgb * m * uK, 1.0); }`);
}
export function draw(ctx, t, opts = {}) {
  const T = START + t, u = openAt(T); if (u <= 0) return;                // nothing: zero light lands on #07090b
  const e = ctx.ease.glide(u, 0.5), c = ctx.ease.glide(climbAt(T), 0.5), tex = ctx.renderScene(night, NIGHT_T + (T - C.pool), opts.quality ? { quality: opts.quality } : {});
  ctx.pass(lift, { uTex: tex, uLine: ROAD.line - c * (ROAD.line + 200), uSoft: ROAD.soft + c * 160, uK: e * e });      // in light, squared: on the display the road comes up evenly
}
export function type(ctx, g, t) { Type.prologue(ctx, g, START + t, { haloColour: Type.C.black }); }
