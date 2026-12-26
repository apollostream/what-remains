// kerb.js : the kerb world under any rig, for looking at it. Not a shot of the film.
//   node tools/still.cjs --scene kerb --t 0 --opts '{"rig":"LOW_SUN"}'
//   opts: rig (DUSK | NIGHT | LOW_SUN | NEUTRAL), to + mix (a second rig and how far toward it), quality, cam {eye, target, focal, fstop}
import { createWorld } from '../world/world.js';
export const id = 'kerb';
export const duration = 5;
let world;
export async function init(ctx) { world = await createWorld(ctx); }
export function draw(ctx, t, opts) {
  let rig = world.rigs[opts.rig || 'DUSK'];
  if (opts.to) rig = world.mixRig(rig, world.rigs[opts.to], opts.mix ?? 1);
  if (opts.set) rig = { ...rig, ...opts.set };
  const cam = opts.cam ? world.camera(opts.cam) : world.cameras.shotK();
  world.draw(ctx, { cam, rig, t, quality: opts.quality || 'standard', debug: opts.debug || 0 });
}
