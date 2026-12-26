// kC_bake.js : draws one plate of the home set and leaves its scene-linear pixels where src/world/home/bake.cjs
// can fetch them. Not a shot of the film (the film reads the baked plates through src/world/home/home.js).
//   opts: rig (a name in set.js homeRigs), mode (the house's uHMode), debug, noProp, samples
import { createWorld } from '../world/world.js';
import { houseProp, houseBox, spillBox } from '../world/home/house.js';
import { DOOR_CAM, homeRigs } from '../world/home/set.js';
export const id = 'kC_bake';
export const duration = 1;
let world, rigs;
export async function init(ctx) { world = await createWorld(ctx, { prop: houseProp }); rigs = homeRigs(world); }
export function draw(ctx, t, opts) {
  const mode = opts.mode || 0, q = { samples: opts.samples || 48, steps: 140, shadow: 56, haze: 24, refl: 72, scale: 1 };
  const box = opts.noProp ? { c: [0, -9, 0], h: [0, 0, 0] } : mode === 2 ? spillBox : houseBox;
  world.draw(ctx, { cam: world.camera(opts.cam || DOOR_CAM), rig: rigs[opts.rig || 'dusk'], t: 0, quality: q, debug: opts.debug || 0, seed: 0, prop: { uHMode: mode, box } });
  if (opts.read) {
    const gl = ctx.gl, buf = new Float32Array(ctx.W * ctx.H * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.out.fbo); gl.readPixels(0, 0, ctx.W, ctx.H, gl.RGBA, gl.FLOAT, buf);
    globalThis.__kCplate = { w: ctx.W, h: ctx.H, buf };
  }
}
