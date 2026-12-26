// credits.js : S12 shots 1 and 2. Black for two seconds (the street bed is still heard). Then, on the ground, the
// credit that halted when the first telling was stopped re-enters where it stopped, at its dimmed colour, and
// finishes its rise at the same speed, brightening to the stones' colour; the second credit sets under it in two
// lines; both hold and go before the figure. All of it is Type.creditLine. Local time 0 is film START.
import * as Type from '../type/type.js';
export const id = 'credits';
export const GROUND_AT = Type.CUE.credit.again;                  // 559.5
export const START = GROUND_AT - 2.0;                            // 557.5, the start of S12
export const duration = Type.CUE.credit.out - START;
let flat, ground;
export function init(ctx) { ground = ctx.sceneFor(Type.C.ground); flat = ctx.shader(`uniform vec3 uC; void main(){ o = vec4(uC, 1.0); }`); }
export function draw(ctx, t) { if (START + t >= GROUND_AT - 1e-6) ctx.pass(flat, { uC: ground }); }      // before that nothing: zero light lands on #07090b
export function type(ctx, g, t) { Type.creditLine(ctx, g, START + t); }
