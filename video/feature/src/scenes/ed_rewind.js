// ed_rewind.js : S03 item 4, the rewind (film 107.0 to 115.0; ruling 30). The first telling read backwards, and the
// hand-over before it: the source runs from 90.0 back to 15.0, where the drift toward the car began, so the last
// frame is the photographed kerb in Shot K's own framing and the cut to Shot K at 115.0 is matched. 75 s in 8 s:
// every frame shown passes over 9.4 source frames, and is their average in linear light across the whole frame
// interval (a 360 degree shutter, so one frame's smear ends where the next begins: that is what reads as speed).
// Nothing is cached: every sample is the source scene itself at its own local time with its own opts.
//   opts.source   the shots of the source (15.0 to 90.0), written by src/edit/merge.mjs from the merged timeline,
//                 so the render key follows any change to S02.
//   opts.samples  samples a frame while the picture is all drawing (default 24: 2.5 for every source frame, so a
//                 thing in cut-out motion leaves a streak and not a row of ghosts).
//   opts.hand     samples a frame while the photograph is under the drawing (default 8); opts.photo: while it is
//                 the photograph alone (default 3: there only the push moves, a twentieth of a percent a sample).
//   opts.quality  the photograph's tier, passed to bA_kerb (draft only). Without it Shot K's own.
// The drain is the book's own (every paint to the grey of its own lightness, opts.drain of each drawn scene): it
// rises from 0 at the end card to 1 where the drawn kerb begins to give way, so the day leaves as grey paper and
// the dusk comes back under it with its own colour. A shot's exposure and gain are applied here (they are linear).
// The last half second (source 20.0 back to 15.0) is the photograph alone, with only the push left to undo. There the
// kerb is drawn as the kerb lead's kA_open gives it for a landing: the same world, rig, quality and push as bA_kerb's,
// but on Shot K's own clock, running down to 0 on the cut, so the haze in the lamp's beam is where Shot K's first
// frame has it (bA_kerb's clock stands 12.5 s later there, and the haze jumped 30 codes at the cut). The price is
// the same jump at source 20.0, inside the rewind, on the frame the dusk closes over the last of the drawing.
// The type over it (The End for its last half second, the halted credit and the counter, standing still) is the
// title designer's: endcard.typeAt, told `on: 'dark'` from the frame the photograph has the lines they stand on.
import * as endcard from './endcard.js';
import * as bA_kerb from './bA_kerb.js';
import * as kA_open from './kA_open.js';
import * as bA_cluster from './bA_cluster.js';
import * as bA_shadows from './bA_shadows.js';
import * as bB_tag from './bB_tag.js';
import * as bB_folder from './bB_folder.js';
import * as bB_card from './bB_card.js';
import * as bB_keys from './bB_keys.js';
import * as bC_door from './bC_door.js';
import * as bC_rain from './bC_rain.js';
import * as bC_years from './bC_years.js';
export const id = 'ed_rewind';
export const duration = 8;
export const FILM0 = 107, SRC1 = 90, SRC0 = bA_kerb.T_PUSH;
export const RATE = (SRC1 - SRC0) / duration;                  // 9.375 source seconds a second
const T_DRAINED = bA_kerb.T_HAND1, T_PHOTO = bA_kerb.T_HAND0, T_ALLDRAWN = bA_kerb.T_DRAWN, T_DARK = 22.3;      // T_DARK: the road under the credit has gone back to the photograph
const used = { endcard, kA_open, bA_kerb, bA_cluster, bA_shadows, bB_tag, bB_folder, bB_card, bB_keys, bC_door, bC_rain, bC_years };
const scenes = {};
export async function init(ctx) { for (const k in used) scenes[k] = await ctx.use(used[k]); }
export const srcTime = t => Math.max(SRC0, SRC1 - RATE * t);
// 0 at the end card, 1 from the frame the source is back at 23.5 (smooth in between)
export const drain = t => { const u = Math.min(1, Math.max(0, t / ((SRC1 - T_DRAINED) / RATE))); return u * u * (3 - 2 * u); };
export function draw(ctx, t, opts) {
  const src = opts.source;
  if (!src) throw new Error('ed_rewind: opts.source (the shots of the first telling) is missing: run node src/edit/merge.mjs');
  const dt = 1 / ctx.fps, Ta = srcTime(t + dt / 2), Tb = srcTime(t - dt / 2);          // the source this frame passes over: Tb down to Ta
  const N = Ta >= T_ALLDRAWN ? opts.samples || 24 : Tb > T_PHOTO ? opts.hand || 8 : opts.photo || 3;
  const d = drain(t);
  for (let k = 0; k < N; k++) {
    const T = Math.min(SRC1 - 1e-6, srcTime(t + ((k + 0.5) / N - 0.5) * dt));
    if (T < T_PHOTO) {                                         // the photograph alone, on Shot K's own clock (see the head)
      ctx.blit(ctx.renderScene(scenes.kA_open, 0, { clock: T - SRC0, push: bA_kerb.pushAt(T), ...(opts.quality ? { quality: opts.quality } : {}) }), { mul: [1 / N, 1 / N, 1 / N, 1 / N], blend: 'add' });
      continue;
    }
    const s = src.find(s => T >= s.start && T < s.end) || src[0];
    const o = { ...(s.opts || {}), drain: d, ...(opts.quality && s.scene === 'bA_kerb' ? { quality: opts.quality } : {}) };
    const lk = o.look || {}, e = Math.pow(2, lk.exposure || 0) / N, g = lk.gain || [1, 1, 1];
    const tex = ctx.renderScene(scenes[s.scene], (s.offset || 0) + (s.speed ?? 1) * (T - s.start), o);
    ctx.blit(tex, { mul: [e * g[0], e * g[1], e * g[2], 1 / N], sat: lk.sat ?? 1, blend: 'add' });
  }
}
export function type(ctx, g, t, opts) {
  endcard.typeAt(ctx, g, FILM0 + t, { on: srcTime(t) > T_DARK ? 'light' : 'dark' });
}
