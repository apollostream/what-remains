// ed_rewind.js : S03, the rewind (final lock of round 3: film 132.0 to 140.0; rulings 30, 39, 41). The first telling
// read backwards, and the hand-over before it, so that the last frame is the photographed kerb in Shot K's own
// framing and the cut to Shot K at 140.0 is matched. Every time is read from src/events.json.
//   0 to 7 s (132 to 139)   the drawn telling, from the halted end card (source 115.0) back to the first drawn frame
//                 (source 48.75, the end of the hand-over): 66.25 s in 7 s, so every frame shown passes over 9.5
//                 source frames and is their average in linear light across the whole frame interval (a 360 degree
//                 shutter: one frame's smear ends where the next begins; that is what reads as speed). Nothing is
//                 cached (ruling 41 was tried and not adopted, see src/edit/EDIT_NOTES.md): every sample is the
//                 source scene itself at its own local time with its own opts.
//   7 to 8 s (139 to 140)   THE RETURN, as the book's STYLE.md gives it: the drawn kerb, already grey, at the home
//                 camera, and over it the hand-over run back (bA_kerb's opts.home and opts.hand: 0 the drawing, 1
//                 Shot K's own first frame, read from its bake). The drawn kerb's push (zoom 1.109 at 48.75) is
//                 undone here by enlarging the home frame about its centre, 1.109 easing to exactly 1, so the
//                 picture does not jump where the camera goes home and is Shot K's framing before the dusk is back.
//                 Draft 2 drew this second through the pushed photograph (10 to 40 s a frame); the bake costs
//                 nothing, and that saving is what pays for the samples.
//   opts.source   the shots of the source, written by src/edit/merge.mjs from the merged timeline, so the render
//                 key follows any change to S02.
//   opts.samples  samples a frame in the drawn telling (default 32: 3.4 for every source frame, so a thing in
//                 cut-out motion leaves a streak and not a row of ghosts). opts.hand: in the return (default 6).
//   opts.grid     true: every sample is snapped to the source's own 24 fps frame grid. Not for the film: it is what
//                 the rewind would be if it read stored frames of S02, for the side-by-side check of ruling 41.
// The drain is the book's own (every paint to the grey of its own lightness, opts.drain of each drawn scene): it
// rises from 0 at the end card to 1 where the return begins, so the day leaves as grey paper and the dusk comes
// back under it with its own colour. A shot's exposure and gain are applied here (they are linear).
// The type over it is the title designer's (endcard.typeAt): The End, the halted credit and the counter leave in the
// first half second; after that nothing is printed over the rewind or over Shot K's framing (ruling 39).
import * as endcard from './endcard.js';
import * as bA_kerb from './bA_kerb.js';
import * as bA_cluster from './bA_cluster.js';
import * as bA_shadows from './bA_shadows.js';
import * as bB_tag from './bB_tag.js';
import * as bB_folder from './bB_folder.js';
import * as bB_card from './bB_card.js';
import * as bB_keys from './bB_keys.js';
import * as bC_door from './bC_door.js';
import * as bC_rain from './bC_rain.js';
import * as bC_years from './bC_years.js';
import EV from '../events.json' with { type: 'json' };
export const id = 'ed_rewind';
const REW = EV.picture.find(p => p.id === 'rewind');
export const FILM0 = REW.t0, duration = REW.t1 - REW.t0;                      // 132.0, 8 s
export const SRC1 = EV.sequences.find(q => q.id === 'S03').t0, SRC0 = bA_kerb.T_DRAWN;      // 115.0 back to 48.75
export const RETURN = 1, T_RETURN = duration - RETURN;                        // the last second is the return (src/edit/merge.mjs splits the take there for the look)
export const RATE = (SRC1 - SRC0) / T_RETURN;                                 // 9.46 source seconds a second
const Z0 = bA_kerb.zoomAt(SRC0);                                               // the drawn kerb's push where the drawing begins
const used = { endcard, bA_kerb, bA_cluster, bA_shadows, bB_tag, bB_folder, bB_card, bB_keys, bC_door, bC_rain, bC_years };
const scenes = {};
export async function init(ctx) { for (const k in used) scenes[k] = await ctx.use(used[k]); }
export const srcTime = t => Math.max(SRC0, SRC1 - RATE * t);
// 0 at the end card, 1 from the frame the return begins (smooth in between)
export const drain = t => { const u = Math.min(1, Math.max(0, t / T_RETURN)); return u * u * (3 - 2 * u); };
// the return: hand 0 to 1, quick at first and settling (the first third of bA_kerb's hand-over run back changes little:
// run linearly, ten frames stood as a still drawing before anything opened); the push undone, starting at the rate
// the drawn kerb's own push runs back at (1.3 * 0.109 = 0.142 a second against 0.134) and coming to rest
const backAt = t => Math.min(1, Math.max(0, (t - T_RETURN) / RETURN));
export const handAt = t => Math.pow(backAt(t), 0.6);
export const zoomAt = t => 1 + (Z0 - 1) * Math.pow(1 - backAt(t), 1.3);
export function draw(ctx, t, opts) {
  const src = opts.source;
  if (!src) throw new Error('ed_rewind: opts.source (the shots of the first telling) is missing: run node src/edit/merge.mjs');
  const dt = 1 / ctx.fps, back = t + dt / 2 > T_RETURN;
  const N = back ? opts.hand || 6 : opts.samples || 32;
  for (let k = 0; k < N; k++) {
    const ts = t + ((k + 0.5) / N - 0.5) * dt, w = [1 / N, 1 / N, 1 / N, 1 / N];
    if (ts >= T_RETURN) {                                      // the return
      const z = zoomAt(ts), tex = ctx.renderScene(scenes.bA_kerb, SRC0, { home: true, hand: handAt(ts), kt: 0, drain: 1 });
      ctx.blit(tex, { src: [0.5 - 0.5 / z, 0.5 - 0.5 / z, 1 / z, 1 / z], mul: w, blend: 'add' });
      continue;
    }
    let T = Math.min(SRC1 - 1e-6, srcTime(ts));
    if (opts.grid) T = Math.floor(T * ctx.fps + 1e-6) / ctx.fps;
    const s = src.find(s => T >= s.start && T < s.end) || src[0];
    const o = { ...(s.opts || {}), drain: drain(ts) };
    const lk = o.look || {}, e = Math.pow(2, lk.exposure || 0) / N, g = lk.gain || [1, 1, 1];
    const tex = ctx.renderScene(scenes[s.scene], (s.offset || 0) + (s.speed ?? 1) * (T - s.start), o);
    ctx.blit(tex, { mul: [e * g[0], e * g[1], e * g[2], 1 / N], sat: lk.sat ?? 1, blend: 'add' });
  }
}
export function type(ctx, g, t, opts) { endcard.typeAt(ctx, g, FILM0 + t, { on: 'light' }); }
