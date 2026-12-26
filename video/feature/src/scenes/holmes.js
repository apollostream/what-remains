// holmes.js : S11 shots 2 to 4. Black. The Holmes sentence sets in four lines with the voice (508.4 to 516.4),
// the attribution (518.5), the gate's shadow passes down the type in three waves (521.5, 525.0, 528.0) and the
// two words left lit become the title (532.0 to 538.5). Local time 0 is film 505.0. All of it is Type.holmes.
import * as Type from '../type/type.js';
export const id = 'holmes';
export const START = 505.0;
export const duration = 538.5 - START;
export function draw() {}                                        // nothing: zero light lands on #07090b
export function type(ctx, g, t, opts) { Type.holmes(ctx, g, START + t, opts.holmes || {}); }
