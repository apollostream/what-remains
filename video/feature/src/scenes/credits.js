// credits.js : S12 shot 2. On the ground, the halted credit re-enters where it stopped and finishes its rise,
// brightening; the second credit sets under it in two lines; both go on the cut at 566.0. Local time 0 is film 559.5.
import * as Type from '../type/type.js';
export const id = 'credits';
export const START = 559.5;
export const duration = 566.0 - START;
let flat, ground;
export function init(ctx) { ground = ctx.sceneFor(Type.C.ground); flat = ctx.shader(`uniform vec3 uC; void main(){ o = vec4(uC, 1.0); }`); }
export function draw(ctx) { ctx.pass(flat, { uC: ground }); }
export function type(ctx, g, t) { Type.creditLine(ctx, g, START + t); }
