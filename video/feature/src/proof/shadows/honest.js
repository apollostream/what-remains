// honest.js : PROOF "shadows", round 1. The physically honest reference: two unseen figures of the kerb world
// (src/world/README.md section 7) shading Shot K's own lamp, through Shot K's own camera and rig. Nothing drawn.
//   node tools/still.cjs --scene ../proof/shadows/honest --t 0,1,2 --half --out out/proof/shadows/r1
// t picks where they stand: s metres from the lamp's foot along the line toward the lens (t 0: 3.5, t 1: 6, t 2: 10).
import { createWorld } from '../../world/world.js';
export const id = '../proof/shadows/honest';
export const duration = 3;
let world, cam;
export async function init(ctx) { world = await createWorld(ctx); cam = world.cameras.shotK(); }
export function draw(ctx, t, opts = {}) {
  const s = [3.5, 6, 10][Math.round(t)] ?? 3.5, ax = [0.814, 0.579], side = [-0.579, 0.814];
  const at = k => [-6.5 + ax[0] * s + side[0] * k, -0.75 + ax[1] * s + side[1] * k];
  const face = Math.atan2(-ax[0], ax[1]) * 180 / Math.PI + 180;                 // their backs to the lens: they look at the lamp
  world.draw(ctx, { cam, rig: world.rigs.DUSK, t: 0, quality: opts.quality || 'standard', seed: 0,
    figures: [{ at: at(-0.3), facing: face, height: 1.7, arm: 0.12, armTo: 0 }, { at: at(0.3), facing: face, height: 1.15, arm: 0.5, armTo: 0, left: true }] });
}
