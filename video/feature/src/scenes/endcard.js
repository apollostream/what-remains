// endcard.js : S02 shot 8 and S03 as far as type and ground go. *The End* on the warm ground of the first telling,
// the director's credit rising and halting when the film stops, the counter's first appearance WORLDS LIT 1 OF 1,
// the hold to the rewind. Local time 0 is film START (the end card's own cue in src/events.json).
//
// The ground is not a colour of its own. It is the sky of the first telling: the kerb world's LOW_SUN rig
// (src/world/rigs.js) looked at toward its sun, out of focus, with nothing in front of it. Its three lights are the
// rig's: the neutral dome (skyZen, skyHor), the warm glow round the sun (skyGlow) and a breath of the sun itself
// (sunCol). So the card stands in the same light as the afternoon it ends, and if the rig is relit the card follows.
// Ink cannot stand on it (1.1 to 1): the type is set in the telling's own shadow colour (director's ruling 17).
// opts.dark = true is the other answer, kept for comparison: the same light four stops down, with the script's ink.
// The rewind (to the cut at 115.0) is the first telling's own frames: that scene calls typeAt() from its type hook.
import * as Type from '../type/type.js';
import { makeRigs } from '../world/rigs.js';
export const id = 'endcard';
export const START = Type.CUE.endCard.in;
export const duration = Type.CUE.credit.cut - START;
// Where the sun stands for this card: low and to the right, outside the frame (the rig's sun is 9.5 degrees up).
// LEVEL is how much of each of the rig's lights reaches the card. The air is thick with the low sun: the rig's glow
// is laid twice, once close round the sun and once wide across the whole frame (warm haze), so that the corner
// furthest from the sun is still warm and no part of the card falls to the dome's grey. The lower right lands on
// the first telling's key token and the far corner about three quarters of a stop under it: light arriving from
// the lower right, not a vignette. (Dailies 2: the dome alone left the upper left a grey mauve.)
const SUN = [2240, 1010], LEVEL = { glow: 0.70, air: 0.55, sun: 0.030, dome: 0.30 };
let prog, rig;
export async function init(ctx) {
  const tokens = await (await fetch(new URL('../tokens.json', import.meta.url))).json();
  rig = makeRigs(tokens, ctx.colour.hexLin).LOW_SUN;
  prog = ctx.shader(`uniform vec3 uZen, uHor, uGlow, uAir, uSun; uniform vec2 uAt; uniform float uGain; ${ctx.NOISE}
    void main(){
      vec2 q = (PX - uAt) / 804.0; float r = length(q * vec2(0.62, 1.0));          // distance from the sun, wider than tall: haze spreads along the horizon
      float up = clamp(1.0 - PX.y / 804.0, 0.0, 1.0);
      vec3 dome = mix(uHor, uZen, smoothstep(0.0, 1.0, up * 0.85));
      float glow = exp(-r * r * 0.30), wide = exp(-r * r * 0.055), core = exp(-r * r * 2.6);
      float air = 0.985 + 0.03 * fbm(PX / vec2(900.0, 420.0));                    // air is never perfectly even
      o = vec4((dome + uGlow * glow + uAir * wide + uSun * core) * air * uGain, 1.0); }`);
}
export function draw(ctx, t, opts) {
  if (opts.ground === false) return;
  const L = { ...LEVEL, ...(opts.level || {}) };
  ctx.pass(prog, { uZen: rig.skyZen.map(v => v * L.dome), uHor: rig.skyHor.map(v => v * L.dome), uGlow: rig.skyGlow.map(v => v * L.glow), uAir: rig.skyGlow.map(v => v * L.air),
    uSun: rig.sunCol.map(v => v * L.sun), uAt: SUN, uGain: opts.dark ? 1 / 16 : 1 });
}
export function typeAt(ctx, g, T, o = { on: 'light' }) { Type.endCard(ctx, g, T, o); Type.creditLine(ctx, g, T, o); Type.counter(ctx, g, T, o); }
export function type(ctx, g, t, opts) { typeAt(ctx, g, START + t, { on: opts.dark ? 'dark' : 'light' }); }
