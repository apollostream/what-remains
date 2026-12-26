// kC_look.js : look development for the house (not a shot of the film). The kerb world with the house prop, live.
//   node tools/still.cjs --scene kC_look --t 0 --half --opts '{"quality":"draft"}'
//   opts: rig (DUSK ...), set {rig fields}, mode (0 | 1 | 2), cam {eye, target, focal, fstop, focusAt}, quality, debug
import { createWorld } from '../world/world.js';
import { houseProp, houseBox, spillBox } from '../world/home/house.js';
import { DOOR_CAM } from '../world/home/set.js';
export const id = 'kC_look';
export const duration = 5;
let world;
export async function init(ctx) { world = await createWorld(ctx, { prop: houseProp }); }
export function draw(ctx, t, opts) {
  let rig = world.rigs[opts.rig || 'DUSK'];
  if (opts.set) rig = { ...rig, ...opts.set };
  const cam = world.camera(opts.cam || DOOR_CAM), mode = opts.mode || 0;
  world.draw(ctx, { cam, rig, t, quality: opts.quality || 'preview', debug: opts.debug || 0, seed: 0, prop: { uHMode: mode, box: mode === 2 ? spillBox : houseBox } });
}
