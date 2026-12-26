// lastcard.js : S12 shot 7. The address; above it one thin rule in the four hues, as wide as the address, its four
// lengths the unrounded final shares, drawn from the blue end; at the foot the attributions the sample licences ask
// for. Held, then ground and type go to #07090b together over the last twelve frames. Local time 0 is film START.
// Register it with look { vignette: 0 }, as cr_cases is: the delta falls to this ground and the cut must not show.
import * as Type from '../type/type.js';
export const id = 'lastcard';
export const START = Type.CUE.lastCard.in;                       // 601.0
export const duration = Type.CUE.lastCard.end - START;
let flat, ground;
const out = T => Math.min(1, Math.max(0, (Type.CUE.lastCard.end - T - 0.5 / 24) / (Type.CUE.lastCard.end - Type.CUE.lastCard.fade)));
export function init(ctx) { ground = ctx.sceneFor(Type.C.ground); flat = ctx.shader(`uniform vec3 uC; void main(){ o = vec4(uC, 1.0); }`); }
export function draw(ctx, t) { const k = out(START + t); ctx.pass(flat, { uC: ground.map(v => v * k) }); }
export function type(ctx, g, t) { g.globalAlpha *= out(START + t); Type.attributions(ctx, g, START + t, { halo: 0 }); Type.lastCard(ctx, g, START + t); }
