// ed_rewind.js : S03 item 4, the rewind (film 107.0 to 115.0). The first telling read backwards: 67.5 s of S02 in
// 8 s, so each frame shown is the average, in linear light, of the 8.4 source frames it passes over (a full-frame
// shutter: opts.samples renders spread evenly across that span, 8 by default). Nothing is cached: every sample is the
// S02 scene itself, drawn at its own local time with its own opts, with its shot's exposure, gain and saturation
// applied here (they are linear, so this is what the look would have done). Bloom and halation are this shot's.
// The grade drains from the telling's warmth to neutral across the eight seconds: saturation falls to SAT_END.
// Local time 0 is film 107.0. opts.source is the list of S02's shots, written by src/edit/merge.mjs from the merged
// timeline (so the render key follows any change to S02); opts.per is the number of passes each sample asks of the
// kerb scenes (the average of 8 samples of 4 passes is as clean as one frame of 32).
// The type over it (The End going, the credit dimmed, the counter) is the title designer's: endcard.typeAt.
import { QUALITY } from '../world/world.js';
import * as endcard from './endcard.js';
export const id = 'ed_rewind';
export const duration = 8;
export const FILM0 = 107, SRC1 = 90, SRC0 = 22.5, SAT_END = 0.06;
const RATE = (SRC1 - SRC0) / duration;                         // 8.4375 source seconds a second
const used = ['kA_open', 'kA_shadows', 'kB_door', 'kB_cluster', 'kB_tag', 'kB_folder', 'kB_card', 'kB_keys', 'kC_door', 'kC_rain', 'kC_years', 'endcard'];
const scenes = {};
export async function init(ctx) {
  for (const s of used) scenes[s] = await ctx.use(s);          // ctx.use('kA_open') ctx.use('kA_shadows') ctx.use('kB_door') ctx.use('kB_cluster') ctx.use('kB_tag') ctx.use('kB_folder') ctx.use('kB_card') ctx.use('kB_keys') ctx.use('kC_door') ctx.use('kC_rain') ctx.use('kC_years') ctx.use('endcard') : named for tools/render.cjs
}
const srcTime = t => SRC1 - RATE * t;
export const drain = t => { const u = Math.min(1, Math.max(0, t / duration)); return 1 + (SAT_END - 1) * u * u * (3 - 2 * u); };
export function draw(ctx, t, opts) {
  const N = opts.samples || 8, per = opts.per || 4, src = opts.source;
  if (!src) throw new Error('ed_rewind: opts.source (the shots of S02) is missing: run node src/edit/merge.mjs');
  const sat = drain(t);
  for (let k = 0; k < N; k++) {
    const T = Math.min(SRC1 - 1e-6, Math.max(SRC0, srcTime(t + (k + 0.5) / N / ctx.fps)));
    const s = src.find(s => T >= s.start && T < s.end) || src[0];
    const o = { ...(s.opts || {}), samples: per, quality: { ...(s.scene === 'kA_shadows' ? QUALITY.close : QUALITY.standard), samples: per, haze: 8 } };
    const lk = o.look || {}, e = Math.pow(2, lk.exposure || 0) / N, g = lk.gain || [1, 1, 1];
    const tex = ctx.renderScene(scenes[s.scene], (s.offset || 0) + (s.speed ?? 1) * (T - s.start), o);
    ctx.blit(tex, { mul: [e * g[0], e * g[1], e * g[2], 1 / N], sat: sat * (lk.sat ?? 1), blend: 'add' });
  }
}
export function type(ctx, g, t, opts) {
  endcard.typeAt(ctx, g, FILM0 + t, srcTime(t + 0.5 / ctx.fps) >= endcard.START ? { on: 'light' } : { on: 'dark', halo: 0.5 });
}
