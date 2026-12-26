// kB_door.js : S02.2a (29.0 to 31.25). "It's clean." A door panel with the sky in it: steel-grey lacquer, the
// shoulder crease holding the sun as a hot line, under it the evening sky grading down to the soft line of the far
// side of the road, and the road. 50 mm, low, close along the flank; focus on the handle; a slow slide.
// The panel is built here, on the macro stage, for the lacquer: a mirror traced through every point of the lens,
// so that what lies in the paint is as far out of focus as it would be. The light is the kerb world's LOW_SUN.
//   opts: grade ('warm' | 'neutral'), samples (24), cam {..} (for looking only)
import { createStage, STREET } from '../world/props/stage.js';
export const id = 'kB_door';
export const duration = 2.25;
let stage;

const SHOT = `${STREET}
const float XS = 0.22;                                        // the shut line
float panelZ(vec2 q){                                         // the skin: a barrel of 0.7 m radius; over the shoulder it rolls away to the glass on a radius, so that the far side of the road bends along the crease
  float u = q.y - 0.088;
  float z = -q.y * q.y / 1.4 - 0.42 * 0.5 * (u + sqrt(u * u + 0.0007));
  z -= 0.0075 * (1.0 - smoothstep(0.0013, 0.0042, abs(q.x - XS)));             // the gap between door and wing, its edges rolled
  z += 0.000012 * (vnoise(q * 230.0) - 0.5) + 0.000004 * (vnoise(q * 610.0 + 9.0) - 0.5);      // lacquer is never flat: orange peel
  return z;
}
// the handle: the kerb world's own (glsl.js: a flush strip 140 by 26 mm in the band above the crease): a slim bar
// in the body's colour standing 6 mm proud, a dark slot under it for the fingers
const vec3 HC = vec3(-0.06, 0.136, 0.0);
float handle(vec3 p){
  vec3 q = p - HC; q.z -= panelZ(HC.xy) - 0.40 * (p.y - HC.y);
  return sdBox(q - vec3(0.0, 0.0, 0.0035), vec3(0.064, 0.0075, 0.0012)) - 0.0042;
}
float slot(vec2 q){ return sdBox2(q - HC.xy - vec2(0.0, -0.0105), vec2(0.060, 0.0030)) - 0.0030; }
vec2 map(vec3 p){
  float skin = (p.z - panelZ(p.xy) + 0.0045 * smoothstep(0.0016, -0.0016, slot(p.xy))) * mix(0.30, 0.85, smoothstep(0.004, 0.02, abs(p.x - XS)));
  float h = handle(p);
  return h < skin ? vec2(h, 2.0) : vec2(skin, 1.0);
}
void material(vec3 p, vec3 n, float id, inout Mat m){
  lacquer(p.xy, m);                                           // the car's paint (stage.js): steel grey, flake, clear coat
  float gap = 1.0 - smoothstep(0.0017, 0.0036, abs(p.x - XS));
  if (id < 1.5) gap = max(gap, smoothstep(0.0012, -0.0008, slot(p.xy)));
  if (id < 1.5 && gap > 0.0) { m.alb *= 1.0 - 0.96 * gap; m.coat = 1.0 - gap; m.flake *= 1.0 - gap; }
}
vec3 backdropR(vec3 r){ return street(r); }
vec3 backdrop(vec3 pin, vec3 rd){ return street(rd); }
`;

export async function init(ctx) { stage = await createStage(ctx, { glsl: SHOT, steps: 140 }); }

export function draw(ctx, t, opts = {}) {
  const L = stage.light(opts.grade === 'neutral' ? 'neutral' : 'warm', stage.dirFrom(opts.sunAz ?? 29, opts.sunEl ?? 9), { sunSize: 0.012 });
  const u = ctx.ease.glide(ctx.ease.span(t, -0.4, 3.0));     // the slide is already under way at the cut, and still going at the next
  const x = -0.78 + 0.07 * u;
  const cam = stage.camera(opts.cam || { eye: [x, 0.070, 0.24], target: [x + 1.0, 0.092, -0.12], focal: 50, fstop: 2.8, focusAt: [-0.03, 0.125, 0.0] });
  stage.draw(ctx, { cam, light: L, t, samples: opts.samples || 36, seed: Math.round(t * 24), hit: 0.00006, far: 9, disc: 0.03 });
}
