// lastcard.js : S13.2, the last picture, held (655.5 to 660.0). The same picture and the same type as credits.js,
// from the frame the roll has come to rest: the lamp, its beam and its pool at night to the left; low on the right
// the two credits, the fine print and the address. After 2.5 s the type leaves and the lamp holds alone for a second.
// Nothing moves but the haze in the beam and the lamp's image in the road. The picture goes to #07090b over the last
// twelve frames. Local time 0 is film START.
import * as Type from '../type/type.js';
import * as credits from './credits.js';
export const id = 'lastcard';
export const START = Type.CUE.lastCard.in;
export const duration = Type.CUE.lastCard.end - START;
export async function init(ctx) { await ctx.use(credits); }
export function draw(ctx, t, opts) { credits.drawAt(ctx, START + t, opts); }
export function type(ctx, g, t, opts) { credits.typeAt(ctx, g, START + t, opts); }
