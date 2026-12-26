// kA_open.js : the photographed kerb at dusk, outside Shot K's own 120 frames. Two uses, one function.
//
// 1. S01's live continuation (script S01 item 3; cut list S01.3). Local time is film time: register it with
//    offset = start. From 7.5 it is Shot K's own camera, rig, quality, sample pattern and clock, carried on (the
//    world's time is 5 + (t - 7.5)): nothing changes but the haze, and the cut at 7.5 changes nothing. It holds
//    for as long as it is asked for. In the film that is until 15.0 (events.json: drift-in). There the picture-book
//    team's take begins (src/scenes/bA_kerb.js, ruling 27): it draws this same world with the same rig, clock,
//    quality and seed, so its 15.0 is this scene's 15.0 to the pixel, and from there the drift toward the car is a
//    push along the lens's own axis, photographed and at dusk, until the drawn kerb takes it over. The day no
//    longer comes up in the kerb world, and the camera no longer walks round the car: a drawing cannot follow that.
// 2. The kerb as Shot K has it, for anyone (the rewind's landing of ruling 30, a hand-over, a test):
//         kA = await ctx.use('kA_open')                                        // in init
//         under = ctx.renderScene(kA, 0, { clock: film - 115, push: metres })  // in draw
//    opts.clock is the world's own time, on which Shot K is 0 to 5. opts.push moves the lens that many metres
//    along Shot K's axis (the one move a drawing can follow: zoom the drawing by CAR_DIST / (CAR_DIST - push)).
//    With no push, a clock on the 24 fps grid inside 0 to 5 IS Shot K's frame: the same bits, read from its bake
//    when there is one. Before 0 it is the same kerb a moment earlier, so a shot that shows clock -1/24 on its
//    last frame (114.958) cuts to Shot K's first frame at 115.0 as one frame follows the next, haze and all.
//   opts.quality: a tier (for looking). Without it Shot K's own.
import { createWorld, SHOT_K } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
export const id = 'kA_open';
export const duration = 7.5;
export const T_K = 7.5, T_DRIFT = 15.0;
export const CAR_DIST = 15.3;                 // metres from Shot K's lens to the car's near flank, along the axis: the plane a drawing's zoom is true on
const AXIS = (() => { const d = SHOT_K.target.map((x, i) => x - SHOT_K.eye[i]), n = Math.hypot(...d); return d.map(x => x / n); })();
let world, K, shotK;
export async function init(ctx) { world = await createWorld(ctx); K = world.cameras.shotK(); shotK = await ctx.use('shotK'); }
// Shot K's camera, pushed s metres along its own axis; its focus stays on the car's near corner
export const cameraPushed = s => s ? world.camera({ ...SHOT_K, eye: SHOT_K.eye.map((x, i) => x + AXIS[i] * s) }) : K;

export function draw(ctx, t, opts) {
  const rig = world.rigs.DUSK, quality = opts.quality || QUALITY_K;
  if (opts.clock === undefined) { world.draw(ctx, { cam: K, rig, t: 5 + (t - T_K), quality, seed: 0 }); return; }    // Shot K, going on
  const s = opts.push || 0, k = opts.clock * 24;
  if (!s && !opts.quality && Math.abs(k - Math.round(k)) < 1e-4 && k > -0.5 && k < 119.5) shotK.draw(ctx, Math.round(k) / 24, {});   // Shot K itself
  else world.draw(ctx, { cam: cameraPushed(s), rig, t: opts.clock, quality, seed: 0 });
}
