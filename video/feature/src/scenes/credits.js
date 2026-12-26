// credits.js : S12 shots 1 and 2. Black for two seconds (the street bed is still heard). Then, on the ground, the
// credit that halted when the first telling was stopped re-enters where it stopped, at its dimmed colour, and
// finishes its rise at the same speed, brightening to the stones' colour; the second credit sets under it on one
// line; both go when events.json says (T22), before the figure. All of it is Type.creditLine. Local time 0 is film START.
import * as Type from '../type/type.js';
export const id = 'credits';
export const GROUND_AT = Type.CUE.credit.again;                  // the ground comes up with the credit
export const START = Type.sequenceStart('S12');                   // black first, with the street bed
export const duration = Type.CUE.assumption.in - START;           // to the cut to the figure
let flat, ground;
export function init(ctx) { ground = ctx.sceneFor(Type.C.ground); flat = ctx.shader(`uniform vec3 uC; void main(){ o = vec4(uC, 1.0); }`); }
export function draw(ctx, t) { if (START + t >= GROUND_AT - 1e-6) ctx.pass(flat, { uC: ground }); }      // before that nothing: zero light lands on #07090b
export function type(ctx, g, t) { Type.creditLine(ctx, g, START + t); }
