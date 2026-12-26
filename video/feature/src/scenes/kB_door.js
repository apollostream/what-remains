// kB_door.js : S02.2a (29.0 to 31.25). "It's clean." A door panel with the sky in it: steel-grey lacquer, the
// shoulder crease holding the sun as a hot line, under it the evening sky grading down to the soft line of the far
// side of the road, and the road. 50 mm, low, close along the flank; focus on the shut line; a slow slide.
// The panel is built here, on the macro stage, for the lacquer: a mirror traced through every point of the lens,
// so that what lies in the paint is as far out of focus as it would be. The light is the kerb world's LOW_SUN.
//   opts: grade ('warm' | 'neutral'), samples (24), cam {..} (for looking only)
import { createStage, STREET } from '../world/props/stage.js';
export const id = 'kB_door';
export const duration = 2.25;
let stage;

const SHOT = `${STREET}
const float XS = 0.22;                                        // the shut line
float panelZ(vec2 q){                                         // the skin: a barrel of 0.7 m radius, and above the shoulder it leans away to the glass
  float u = q.y - 0.088;
  float z = -q.y * q.y / 1.4 - 0.34 * 0.5 * (u + sqrt(u * u + 0.00012));
  z -= 0.0075 * (1.0 - smoothstep(0.0013, 0.0042, abs(q.x - XS)));             // the gap between door and wing, its edges rolled
  z += 0.000012 * (vnoise(q * 230.0) - 0.5) + 0.000004 * (vnoise(q * 610.0 + 9.0) - 0.5);      // lacquer is never flat: orange peel
  return z;
}
float handle(vec3 p){
  vec3 q = p - vec3(-0.06, 0.050, 0.0);
  float cup = length(q * vec3(0.55, 1.0, 1.0) - vec3(0.0, 0.0, 0.018)) - 0.036;        // the dish behind it
  float bar = sdBox(q - vec3(0.0, 0.004, 0.008), vec3(0.052, 0.0055, 0.0020)) - 0.0058;
  return bar;
}
float cupZ(vec3 p){ vec3 q = p - vec3(-0.06, 0.050, 0.0); return 0.016 * (1.0 - smoothstep(0.3, 1.0, length(q.xy * vec2(1.0 / 0.062, 1.0 / 0.030)))); }
vec2 map(vec3 p){
  float skin = (p.z - panelZ(p.xy) + cupZ(p)) * mix(0.30, 0.85, smoothstep(0.004, 0.02, abs(p.x - XS)));
  float h = handle(p);
  return h < skin ? vec2(h, 2.0) : vec2(skin, 1.0);
}
void material(vec3 p, vec3 n, float id, inout Mat m){
  // steel-grey metallic under a clear coat: flake carries the sun as a broad band, the coat carries the sky
  lacquer(p.xy, m);                                           // steel-grey metallic under a clear coat: flake carries the sun as a broad band, the coat carries the sky
  float gap = 1.0 - smoothstep(0.0017, 0.0036, abs(p.x - XS));
  if (id < 1.5 && gap > 0.0) { m.alb *= 1.0 - 0.96 * gap; m.coat = 1.0 - gap; m.F0 = mix(0.42, 0.03, gap); }
}
vec3 backdropR(vec3 r){ return street(r); }
vec3 backdrop(vec3 pin, vec3 rd){ return street(rd); }
`;

export async function init(ctx) { stage = await createStage(ctx, { glsl: SHOT, steps: 140 }); }

export function draw(ctx, t, opts = {}) {
  const L = stage.light(opts.grade === 'neutral' ? 'neutral' : 'warm', stage.dirFrom(opts.sunAz ?? 29, opts.sunEl ?? 9), { sunSize: 0.012 });
  const u = ctx.ease.glide(ctx.ease.span(t, -0.4, 3.0));     // the slide is already under way at the cut, and still going at the next
  const x = -0.78 + 0.07 * u;
  const cam = stage.camera(opts.cam || { eye: [x, 0.058, 0.24], target: [x + 1.0, 0.074, -0.12], focal: 50, fstop: 2.8, focusAt: [-0.03, 0.062, 0.012] });
  stage.draw(ctx, { cam, light: L, t, samples: opts.samples || 24, seed: Math.round(t * 24), hit: 0.00006, far: 9 });
}
