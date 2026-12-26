// lastcard.js : S12 shot 7. The address, the rule in the four hues above it (lengths: the unrounded final
// shares), and at the foot the attributions, which arrived at 599.75 under the delta (Type.attributions). Held, then ground and type go to #07090b together over the last
// twelve frames. Local time 0 is film 601.0.
import * as Type from '../type/type.js';
export const id = 'lastcard';
export const START = 601.0;
export const duration = 605.0 - START;
let flat, ground;
const out = T => Math.min(1, Math.max(0, (Type.CUE.lastCard.end - T - 0.5 / 24) / (Type.CUE.lastCard.end - Type.CUE.lastCard.fade)));
export function init(ctx) { ground = ctx.sceneFor(Type.C.ground); flat = ctx.shader(`uniform vec3 uC; void main(){ o = vec4(uC, 1.0); }`); }
export function draw(ctx, t) { const k = out(START + t); ctx.pass(flat, { uC: ground.map(v => v * k) }); }
export function type(ctx, g, t) { g.globalAlpha *= out(START + t); Type.attributions(ctx, g, START + t); Type.lastCard(ctx, g, START + t); }
