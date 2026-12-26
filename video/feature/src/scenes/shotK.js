// shotK.js : Shot K (script rule 9). The car at the kerb at dusk under one street lamp, three-quarter front,
// locked camera, 120 frames (5 seconds). Nothing moves but the haze. Used four times (S01, S04, S07, S11) at the
// same local times with no opts, so the four sets of frame hashes are equal. Nothing is laid over it.
// Hero quality: about 20 s a frame. A live continuation (S01, S11) draws the same world, camera and rig from
// src/world/world.js at standard quality, starting from t = 5.
import { createWorld } from '../world/world.js';
export const id = 'shotK';
export const duration = 5;
let world, cam;
export async function init(ctx) { world = await createWorld(ctx); cam = world.cameras.shotK(); }
export function draw(ctx, t, opts) {
  world.draw(ctx, { cam, rig: world.rigs.DUSK, t, quality: opts.quality || 'hero' });   // opts.quality: for looking only
}
