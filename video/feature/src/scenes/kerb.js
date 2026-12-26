// kerb.js : the kerb world under any rig, from any camera, for looking at it. Not a shot of the film. It is also
// the worked example of everything src/world/README.md describes.
//   node tools/still.cjs --scene kerb --t 0 --opts '{"rig":"LOW_SUN","view":"threeQuarter","flare":1}'
//   opts: rig (DUSK | NIGHT | LOW_SUN | NEUTRAL), to + mix (a second rig and how far toward it), set {rig fields},
//         view (shotK | threeQuarter | lowCorner | flank | wheel | bonnetTable | bonnetWide | bonnetEdge) or
//         cam {eye, target, focal, fstop, focusAt}; focusAt (a point or metres) and fstop refocus the view;
//         quality (a tier's name or its object), seed, flare (amount), figures [..], debug,
//         prop (true: the demo folder and card on the bonnet), propAt [x, z, yaw]
import { createWorld } from '../world/world.js';
import { makeBonnet } from '../world/bonnet.js';
export const id = 'kerb';
export const duration = 5;
let world;
export async function init(ctx) { world = await createWorld(ctx, { prop: makeBonnet().demoProp }); }
export function draw(ctx, t, opts) {
  const w = world;
  let rig = w.rigs[opts.rig || 'DUSK'];
  if (opts.to) rig = w.mixRig(rig, w.rigs[opts.to], opts.mix ?? 1);
  if (opts.set) rig = { ...rig, ...opts.set };
  let cam = opts.cam ? w.camera(opts.cam) : w.cameras[opts.view || 'shotK']();
  if (opts.focusAt !== undefined || opts.fstop) cam = w.focus(cam, opts.focusAt ?? cam.focus, opts.fstop ?? cam.fstop);
  let prop = { box: { c: [0, -9, 0], h: [0, 0, 0] } };            // no prop: its box is nowhere, and costs nothing
  if (opts.prop) {
    const [x, z, yaw] = opts.propAt || [1.42, 0.05, 20], f = w.bonnet.frame(x, z, yaw);
    prop = { uFO: f.o, uFX: f.ux, uFY: f.uy, uFZ: f.uz, uPaper: ctx.colour.hexLin('#e9e2d0'), uCard: [0.80, 0.80, 0.78], uCardAt: [0.03, 0.02, 0.35, 0],
      box: { c: [f.o[0], f.o[1] + 0.03, f.o[2]], h: [0.22, 0.06, 0.22] } };
  }
  w.draw(ctx, { cam, rig, t, quality: opts.quality || 'standard', debug: opts.debug || 0, seed: opts.seed || 0, figures: opts.figures || [], prop });
  if (opts.flare) w.flare(ctx, { cam, rig, t, amount: opts.flare, figures: opts.figures || [], prop });
}
