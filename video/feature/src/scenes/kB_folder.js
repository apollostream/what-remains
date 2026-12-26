// kB_folder.js : S02.4 (43.5 to 52.875) and, drained, S07.1 (230.0 to 236.75, from local 2.5). The folder set on
// the bonnet from above frame: it enters already falling, lands, settles; the cover lifts in the breeze, fails,
// lifts again and falls open; two leaves turn on their own (a column of dates, the stamps), and a third (the
// receipt) starts and is let go. 50 mm from where the buyer stands (the kerb lead's table view), the sun ahead and
// to the right, cheated round as the lead's table rig cheats it.
//   opts: grade ('warm' | 'neutral'), samples (24), cam {..} (for looking only)
import { createStage, STREET } from '../world/props/stage.js';
import { fitBonnet, tableGLSL } from '../world/props/table.js';
import { folderGLSL, makePrint, folderPose, uniformsFor } from '../world/props/folder.js';
export const id = 'kB_folder';
export const duration = 9.375;
let stage, fit, print;

export const SET = { at: [1.37, 0.03, 166] };                       // where the folder lies (x, z, yaw of bonnet.frame)
// The table's sun: the kerb lead's cheat (azimuth 100) raised to 23 degrees (ruling 24: 20 to 25 for the shadow shots),
// so that the seller's head and hand, not only his trunk, throw their shadows as far as the page; its disc is the
// real sun's half degree, so a hand a metre off still has fingers. One sun for the folder and the card: they cut together.
export const SUN = { dir: [100, 23], size: 0.0045, dapple: 0.5 };
export const sceneGLSL = c => `${STREET}${tableGLSL(c)}${folderGLSL}
vec2 map(vec3 p){
  vec2 a = tableMap(p);
  float bd = length(p - uFO) - 0.40;
  if (bd > 0.06) return bd < a.x ? vec2(bd, 10.0) : a;
  vec2 b = folderMap(p);
  return b.x < a.x ? b : a;
}
void material(vec3 p, vec3 n, float id, inout Mat m){ if (id > 89.5) tableMaterial(p, n, id, m); else folderMaterial(p, n, id, m); }
vec3 backdrop(vec3 pin, vec3 rd){ return tableBackdrop(pin, uEye, 1.0); }
vec3 backdropR(vec3 r){ return street(r); }
float shadowOnly(vec3 p){ return seller(p); }
`;
export async function init(ctx) {
  fit = fitBonnet();
  stage = await createStage(ctx, { glsl: sceneGLSL(fit.c), steps: 200, shadowOnly: true, gate: true });
  print = makePrint(ctx);
}
export function draw(ctx, t, opts = {}) {
  const neutral = opts.grade === 'neutral';
  const L = stage.light(neutral ? 'neutral' : 'warm', stage.dirFrom(...SUN.dir), { sunSize: SUN.size });
  const u = ctx.ease.glide(ctx.ease.span(t, 0, 9.375));
  const V = fit.bonnet.views.table, m = ctx.math.v3.mix;
  const cam = stage.camera(opts.cam || { eye: m(V.eye, V.target, 0.05 * u), target: [1.50, 0.86, 0.02], focal: 50, fstop: 2.0, focusAt: [1.42, 0.87, 0.02] });
  const frame = fit.bonnet.frame(...SET.at);
  stage.draw(ctx, { cam, light: L, t, samples: opts.samples || 24, seed: Math.round(t * 24), hit: 0.00003, far: 30,
    u: { ...uniformsFor(ctx, frame, folderPose(t), null, print, neutral), uFig: [0, 0, 0, 0], uArm: [0, 0, 0, 0], uDapple: opts.dapple ?? SUN.dapple } });
}
