// kB_cluster.js : S02.2b (31.25 to 33.958). "The miles are low." The instrument cluster, seen from the driver's
// seat over the top of the wheel, in soft focus: the lens (85 mm, f/2) is focused on the satin ring round the
// lip of each dial, a thumb's width in front of the dial plates, so that the scale is a ring of soft marks and the odometer's
// drums are pale shapes that cannot be read. The low sun comes in through the side window and lies across the
// dial under the shadow of its own rim. Nothing here is a figure: the marks on the dials and drums are marks.
// The wheel's rim, a hand from the lens, is drawn as what it would be: a dark soft veil across the foot of the frame.
//   opts: grade ('warm' | 'neutral'), samples (24), cam {..} (for looking only)
import { createStage } from '../world/props/stage.js';
export const id = 'kB_cluster';
export const duration = 2.75;
let stage, veil;

const SHOT = `
uniform float uNeedle;
const vec2 C0 = vec2(-0.012, 0.0), C1 = vec2(0.132, 0.0);    // the two dials
const float RD = 0.060, DEEP = 0.030;
float dialR(vec2 q){ return min(length(q - C0), length(q - C1)) - RD; }
vec2 map(vec3 p){
  // the binnacle face, with two wells; the lip of each well is rolled
  float well = dialR(p.xy);
  float face = smax(p.z - DEEP, -well, 0.006);
  float back = p.z;                                                         // the dial plates
  // the odometer: a window in the dial, and the drums behind it
  vec2 w = p.xy - (C0 + vec2(0.0, -0.027));
  float win = sdBox2(w, vec2(0.0200, 0.0052)) - 0.0012;
  back = smax(back, -max(win, -(p.z + 0.006)), 0.0008);
  float drum = length(vec2(p.y - C0.y + 0.027, p.z + 0.0125)) - 0.0118;
  drum = max(drum, abs(w.x) - 0.0270);                                                       // the drums run on behind the dial past both ends of the window: no end of them shows
  drum = max(drum, 0.0004 - abs(fract(w.x / 0.0068 + 0.5) - 0.5) * 0.0068);               // the gaps between the drums
  // the needle and its cap
  vec2 n0 = rot(uNeedle) * (p.xy - C0);
  float needle = sdBox(vec3(n0.x - 0.019, n0.y, p.z - 0.0085), vec3(0.027, 0.0009 - 0.0005 * smoothstep(0.0, 0.046, n0.x), 0.0006)) - 0.0003;
  float cap = max(length(p.xy - C0) - 0.0105, p.z - 0.0125) - 0.0012;
  vec2 n1 = rot(2.35) * (p.xy - C1);
  needle = min(needle, sdBox(vec3(n1.x - 0.019, n1.y, p.z - 0.0085), vec3(0.027, 0.0009, 0.0006)) - 0.0003);
  cap = min(cap, max(length(p.xy - C1) - 0.0105, p.z - 0.0125) - 0.0012);
  // a satin ring on each lip
  float ring = min(sdTorus(vec3(p.x - C0.x, p.z - DEEP - 0.0012, p.y - C0.y), RD + 0.0042, 0.0016), sdTorus(vec3(p.x - C1.x, p.z - DEEP - 0.0012, p.y - C1.y), RD + 0.0042, 0.0016));
  // the cowl over the dials
  float hood = sdBox(p - vec3(0.06, 0.150, 0.075), vec3(0.40, 0.062, 0.085)) - 0.012;
  vec2 r = vec2(face, 1.0);
  if (back < r.x) r = vec2(back, 2.0);
  if (drum < r.x) r = vec2(drum, 3.0);
  if (needle < r.x) r = vec2(needle, 4.0);
  if (cap < r.x) r = vec2(cap, 5.0);
  if (ring < r.x) r = vec2(ring, 6.0);
  if (hood < r.x) r = vec2(hood, 1.0);
  return r;
}
float scale(vec2 q, float n, float seedv){                    // a dial's printing: a swept scale of marks, long and short, and a mark where each figure would be
  float r = length(q), a = atan(q.y, q.x);
  float sweep = step(-0.75, cos(a + 1.5708));                 // open at the foot
  float k = a / 6.2832 * n;
  float tp = clamp((0.0550 - r) / 0.0090, 0.0, 1.0);                                           // ticks taper toward the middle of the dial
  float minor = smoothstep(0.10, 0.04, abs(fract(k) - 0.5) * (1.0 + 0.8 * tp)) * smoothstep(0.0025, 0.0018, abs(r - 0.0525));
  float major = smoothstep(0.10, 0.05, abs(fract(k / 5.0) - 0.5) * (1.0 + 1.2 * tp)) * smoothstep(0.0050, 0.0040, abs(r - 0.0500));
  float kk = k / 5.0 + 0.5, cell = floor(kk);
  vec2 g = vec2((fract(kk) - 0.5) * 6.2832 * 5.0 / n * 0.039, r - 0.039);
  float nf = 1.0 + floor(2.99 * hash11(cell + seedv));                // one, two or three marks side by side
  vec2 gg = vec2((fract(clamp(g.x / 0.0030 + nf * 0.5, 0.0, nf - 0.001)) - 0.5) * 0.0030, g.y);
  float fig = smoothstep(0.36, 0.56, vnoise(vec2(g.x * 1500.0 + cell * 13.0, g.y * 950.0 + seedv))) * smoothstep(1.0, 0.5, length(vec2(g.x / (nf * 0.0018), g.y / 0.0027)));      // where a figure would be: a soft broken smudge, one to three marks wide, each different, none a figure or a ring
  float arc = smoothstep(0.0006, 0.0003, abs(r - 0.0565));
  return clamp((minor + major + fig) * sweep + 0.6 * arc, 0.0, 1.0);
}
void material(vec3 p, vec3 n, float id, inout Mat m){
  if (id < 1.5) {                                             // soft-touch plastic, a fine grain
    m.alb = vec3(0.028, 0.029, 0.031) * (0.8 + 0.4 * vnoise(p.xy * 2500.0 + p.z * 1900.0)); m.rough = 0.62; m.F0 = 0.04; m.fuzz = 0.25;
  } else if (id < 2.5) {
    float s = max(scale(p.xy - C0, 60.0, 1.0), scale(p.xy - C1, 40.0, 7.0));
    vec2 w = p.xy - (C0 + vec2(0.0, 0.021));
    s = max(s, smoothstep(0.0003, -0.0003, sdBox2(w, vec2(0.008, 0.0012)) - 0.0004) * 0.6);     // a maker's line of small print
    m.alb = mix(vec3(0.012, 0.012, 0.013), vec3(0.72, 0.71, 0.68), s); m.rough = 0.35; m.F0 = 0.04; m.coat = 0.5;
  } else if (id < 3.5) {                                      // the drums: pale marks on black, one drum light on dark at the end
    vec2 w = p.xy - (C0 + vec2(0.0, -0.027));
    float cell = floor(w.x / 0.0068 + 0.5), fx = fract(w.x / 0.0068 + 0.5) - 0.5;
    float roll = w.y / 0.0092 + 0.5 + 0.08 * hash11(cell + 3.0) + (cell > 2.5 ? 0.31 : 0.0);        // the last drum is between two marks
    vec2 g = vec2(fx * 0.0068, (fract(roll) - 0.5) * 0.0092);
    // a pale broken shape where each figure would be: paint worn off a drum, every one different, none a figure or a ring
    float mark = 0.62 * smoothstep(0.42, 0.60, vnoise(vec2(g.x * 2100.0 + cell * 31.0, g.y * 1500.0 + floor(roll) * 17.0))) * smoothstep(1.0, 0.6, length(g / vec2(0.0024, 0.0034)));
    bool last = false;
    m.alb = mix(last ? vec3(0.70) : vec3(0.014), last ? vec3(0.02) : vec3(0.74, 0.73, 0.70), mark); m.rough = 0.4;
  } else if (id < 4.5) { m.alb = vec3(0.80, 0.78, 0.74); m.rough = 0.5; m.emit = vec3(0.0); }
  else if (id < 5.5) { m.alb = vec3(0.02); m.rough = 0.25; m.coat = 0.6; }
  else { m.alb = vec3(0.62, 0.63, 0.65); m.metal = 1.0; m.rough = 0.28; m.F0 = 0.7; }
}
vec3 backdropR(vec3 r){                                       // what the dial's gloss and the ring see: the cabin, dark, and the windows
  float side = smoothstep(0.35, 0.75, -r.x) * smoothstep(-0.15, 0.25, r.y);              // the driver's window
  float screen = smoothstep(0.25, 0.6, r.y) * smoothstep(0.2, 0.7, r.z);                // the windscreen overhead
  return uSkyZen * 0.10 + (uSkyHor * 2.5 + uSkyGlow * 0.8) * side + uSkyZen * 2.2 * screen;
}
vec3 backdrop(vec3 pin, vec3 rd){ return uSkyZen * 0.05; }
`;
const VEIL = `uniform vec3 uCol; uniform vec2 uC; uniform float uR, uW, uSoft;
void main(){
  vec2 p = PX - uC; float d = abs(length(p * vec2(1.0, 1.25)) - uR) - uW;
  float a = smoothstep(uSoft, -uSoft, d);
  a = a * a * (3.0 - 2.0 * a) * 0.97;
  o = vec4(uCol * a * (1.0 + 0.8 * smoothstep(0.0, -uSoft, d + uW * 0.6) * smoothstep(-900.0, 300.0, p.x)), a);
}`;

export async function init(ctx) { stage = await createStage(ctx, { glsl: SHOT, steps: 150 }); veil = ctx.shader(VEIL); }

export function draw(ctx, t, opts = {}) {
  const neutral = opts.grade === 'neutral';
  const L = stage.light(neutral ? 'neutral' : 'warm', opts.sun || [-0.80, 0.21, 0.56], { sunSize: 0.03, sky: 0.5, glow: 0.3 });
  const u = ctx.ease.glide(ctx.ease.span(t, -0.5, 3.6));
  const cam = stage.camera(opts.cam || { eye: [0.115 - 0.016 * u, 0.075, 0.86], target: [0.040 - 0.005 * u, -0.002, 0.0], focal: 85, fstop: 2.0, focusAt: [0.02, -0.045, 0.0322] });       // on the satin ring of the dial's lip: one crisp arc; the dial 3 cm behind it is soft, the drums 4.5 cm behind it softer
  // the needle rests at the foot of its scale; the engine is off. It trembles as the door is shut somewhere: a hair
  const needle = (215 + 0.25 * Math.sin(t * 9) * Math.exp(-t * 1.5)) * Math.PI / 180;
  stage.draw(ctx, { cam, light: L, t, samples: opts.samples || 24, seed: Math.round(t * 24), hit: 0.00005, far: 2, u: { uNeedle: needle } });
  // the rim of the wheel between the lens and the dials: 0.3 m from the lens its blur disc is wider than the rim
  const sway = ctx.ease.breath(t, 3, 4);
  ctx.pass(veil, { uCol: neutral ? [0.012, 0.012, 0.012] : [0.014, 0.012, 0.012], uC: [1240 - 70 * u + sway, 2010], uR: 1620, uW: 170, uSoft: 170 }, { blend: 'over' });
}
