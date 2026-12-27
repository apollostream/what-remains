// cr_prologue.js : S00, the prologue (0 to 30.0; ruling 42). Black. At 1.5 the Holmes sentence stands whole, in the
// place and setting S11 will give it again. From 14.08, under "a handful of explanations, a few clues", the black
// behind it opens very slowly, from the road upward, to one street lamp's pool of light on wet ground with nothing
// under it: the picture the story ends on (S11.6) and the film closes on (S13.2). It is the kerb team's own scene
// (kA_night, Shot K's framing), running, with the beam that clears the car (its opts.beam: 29): at the lot's beam
// the unlit car cuts a car-shaped notch out of the pool, and the car must not be in the frame before the narrator
// has said "a used car" (dailies, round 3).
// While the sentence stands, only the road is lit, and at HELD of its light: the pool's line (y 585) and the lantern's
// image in the wet road, 59 px under the attribution and low enough in value not to rule it off; the beam above them
// is held in the dark, so the sentence is on black from its first frame to its last. On "with a used car" the type
// goes (twelve frames); when it has gone the light climbs the beam to the lantern and the road comes up to full,
// in CLIMB seconds: the eye is taken from the road up to the lamp, the lamp stands whole for 1.1 s, and the cut puts
// the car under it.
// All the type is Type.prologue. Local time 0 is film 0. opts.quality: the kerb world's tier, for looking only.
import * as Type from '../type/type.js';
export const id = 'cr_prologue';
export const START = Type.sequenceStart('S00');
export const duration = Type.sequenceStart('S01') - START;
export const NIGHT_T = 9.5;
const C = Type.CUE.prologue, clamp = x => Math.min(1, Math.max(0, x));
const ROAD = { line: 596, soft: 34 };                            // px: above this row nothing is lit while the type stands (a soft edge, 34 px either side)
export const openAt = T => clamp((T - C.pool) / (C.goes - C.pool));      // 0 at 14.08, 1 as the type goes: the road comes up
const HELD = 0.55, CLIMB = 0.9, WHOLE = 1.1, BEAM = 29;
export const climbAt = T => clamp((T - (START + duration - WHOLE - CLIMB)) / CLIMB);      // 0 on the frame the type has gone (28.0), 1 at 28.9: the beam and the lantern; then 1.1 s whole; then the cut
let night, lift;
export async function init(ctx) {
  night = await ctx.use('kA_night');
  lift = ctx.shader(`uniform sampler2D uTex; uniform float uLine, uSoft, uK;
    void main(){ float m = smoothstep(uLine - uSoft, uLine + uSoft, PX.y); o = vec4(texture(uTex, vUv).rgb * m * uK, 1.0); }`);
}
export function draw(ctx, t, opts = {}) {
  const T = START + t, u = openAt(T); if (u <= 0) return;                // nothing: zero light lands on #07090b
  const e = ctx.ease.glide(u, 0.5), c = ctx.ease.glide(climbAt(T), 0.5), tex = ctx.renderScene(night, NIGHT_T + (T - C.pool), { beam: BEAM, ...(opts.quality ? { quality: opts.quality } : {}) });
  ctx.pass(lift, { uTex: tex, uLine: ROAD.line - c * (ROAD.line + 200), uSoft: ROAD.soft + c * 160, uK: e * e * (HELD + (1 - HELD) * c) });      // in light, squared: on the display the road comes up evenly
}
export function type(ctx, g, t) { Type.prologue(ctx, g, START + t, { haloColour: Type.C.black }); }
