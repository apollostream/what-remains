// ed_page.js : THE DRAFT ASSEMBLY ONLY. A thin adapter round the credits' cr_page so that the half-size draft can
// be rendered. cr_page throws on one frame of its footage (out/credits/page/00070.png, film frame 13822): that PNG
// holds a stored deflate block, and inflate() in cr_footage.js drops the whole bytes it has already read ahead when
// it meets one. The repair is one line in that file, which is the credits team's:
//     if (kind === 0) { pos -= cnt >> 3; buf = 0; cnt = 0; ...
// Until it is made, this adapter holds the frame before (one frame, 1/24 s, in a scroll). It is named in
// out/render/draft1.timeline.json and never in src/timeline.json: the master cut calls cr_page itself.
import * as page from './cr_page.js';
export const id = 'ed_page';
export const duration = page.duration;
export async function init(ctx) { await ctx.use('cr_page'); }
export function draw(ctx, t, opts) {
  for (let k = 0; k < 4; k++) { try { page.draw(ctx, t - k / ctx.fps, opts); return; } catch (e) { if (k === 3) throw e; ctx.clear(); } }
}
export function type(ctx, g, t, opts) { page.type(ctx, g, t, opts); }
