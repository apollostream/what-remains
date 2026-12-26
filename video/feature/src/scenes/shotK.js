// shotK.js : Shot K (script rule 9; director's ruling 13). The car at the kerb at dusk under one street lamp,
// three-quarter front, locked camera 0.75 m up, 120 frames (5 seconds). Nothing moves but the haze. Used four
// times (S01, S04, S07, S11) at the same local times with no opts, so the four sets of frame hashes are equal.
// Nothing is laid over it. 24 passes (QUALITY_K). A live continuation (S01, S04, S11) draws the same world,
// camera (world.cameras.shotK()) and rig (rigs.DUSK) from src/world/world.js with seed 0, starting from t = 5.
import { createWorld } from '../world/world.js';
export const id = 'shotK';
export const duration = 5;
// The quality of the locked frame. The live continuations (kA_open until its camera moves, kA_night throughout)
// draw at this same quality with the same seed, so that the cut out of Shot K changes nothing, not even the
// glitter in the wet road. Ruling 23 allows 'close' (24 passes), and dailies asked for it for all three together,
// so that the four cuts out of Shot K are exact: change it here only.
export const QUALITY_K = 'close';
let world, cam;
export async function init(ctx) { world = await createWorld(ctx); cam = world.cameras.shotK(); }
export function draw(ctx, t, opts) {
  world.draw(ctx, { cam, rig: world.rigs.DUSK, t, quality: opts.quality || QUALITY_K });   // opts.quality: for looking only
}
