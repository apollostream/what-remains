// kerbCell.js : one kerb seen from straight above, and a hundred of them (the lot of S04). For looking, and as the
// worked example for the lot: the river team lays the same two baked textures with its own lamp colours.
//   node tools/still.cjs --scene kerbCell --t 0                          the lot, 20 by 5, every lamp white
//   node tools/still.cjs --scene kerbCell --t 0 --opts '{"close":true}'  one cell, drawn live, filling the height
//   opts.out: [indices of lamps that are out]   opts.lamp, opts.sky: multipliers of the two layers (2.1, 2.3)
import { createWorld } from '../world/world.js';
export const id = 'kerbCell';
export const duration = 5;
let world, bake;
export async function init(ctx) { world = await createWorld(ctx); bake = world.bakeCell(ctx, { scale: 4 }); }
export function draw(ctx, t, opts) {
  const { CELL } = world, lamp = opts.lamp ?? 2.1, sky = opts.sky ?? 2.3;      // the plan is exposed for its own pools: peak near code 210
  if (opts.close) {                                  // the live world from above: the frame is 804 px for one cell height
    const halfH = CELL.h / 2, halfW = halfH * ctx.PW / ctx.PH, D = world.lotRig(), k = (c, m) => c.map(x => x * m);
    const rig = { ...D, lampCol: k(D.lampCol, lamp), skyZen: k(D.skyZen, sky), skyHor: k(D.skyHor, sky) };
    world.draw(ctx, { cam: world.cameras.cell({ halfW, halfH }), rig, t, quality: opts.quality || 'standard', top: 1 });
    return;
  }
  const out = new Set(opts.out || []), mul = world.lampUnit.map(x => x * lamp);
  for (let i = 0; i < 100; i++) {
    const col = i % 20, row = Math.floor(i / 20);
    world.drawCell(ctx, bake, [col * CELL.pxW, row * CELL.pxH, CELL.pxW, CELL.pxH], { lampMul: out.has(i) ? [0, 0, 0] : mul, skyMul: sky });
  }
}
