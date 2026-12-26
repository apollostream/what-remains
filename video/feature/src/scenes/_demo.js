// _demo.js : exercises the whole engine. Eight thousand lights in the four hues drift down a dark valley under a
// thin haze; the camera glides down over them (8 sub-frames of motion blur when rendered with --subframes 8);
// one line of type. Not part of the film.
//   node tools/still.cjs --scene _demo --t 1,4,7 --subframes 8
import { HYP, PRIOR_PCT } from '../../truth/facts.mjs';

export const id = '_demo';
export const duration = 10;

const COUNT = 8000, HALF_W = 7, Z0 = -12, DEPTH = 110;
let lights, ground, haze, home;                    // home: per light [x, z, speed, phase, brightness, size]

export function init(ctx) {
  const { mulberry32 } = ctx.math, rnd = mulberry32(20261225);
  lights = ctx.sprites(COUNT);
  home = new Float32Array(COUNT * 6);
  // Width is share: the four kinds keep their order across the valley, blue on the left bank.
  const edges = PRIOR_PCT.reduce((a, p) => a.concat(a[a.length - 1] + p / 100), [0]);
  for (let i = 0; i < COUNT; i++) {
    const kind = edges.findIndex((e, k) => k > 0 && (i + 0.5) / COUNT < e) - 1;
    // The camera looks along +z, so +x is screen left: blue takes the left bank.
    const x = HALF_W - 2 * HALF_W * (edges[kind] + (edges[kind + 1] - edges[kind]) * rnd());
    const hot = rnd() < 0.04 ? 2.5 + 3 * rnd() : 0.5 + 0.9 * rnd() * rnd();    // one in twenty-five burns past its hue toward white
    home.set([x, DEPTH * rnd(), 0.5 + 0.5 * rnd(), 6.2831853 * rnd(), hot, 0.07 + 0.06 * rnd()], i * 6);
    lights.data.set(ctx.sceneFor(HYP[kind].colour), i * 8 + 4);       // the scene value that lands on the token
  }
  ground = ctx.shader(`uniform vec3 uEye, uRight, uUp, uFwd, uGround; uniform vec2 uTan; ${ctx.NOISE}
    void main(){
      vec3 rd = normalize(uFwd + uRight * (vUv.x * 2.0 - 1.0) * uTan.x + uUp * (vUv.y * 2.0 - 1.0) * uTan.y);
      vec3 c = vec3(0.0);
      if (rd.y < -1e-4) { float d = -uEye.y / rd.y; vec2 p = uEye.xz + rd.xz * d;      // the valley floor, y = 0
        float n = fbm(p * 0.35) * 0.7 + fbm(p * 2.1) * 0.3;
        c = uGround * (0.55 + 0.9 * n) * exp(-d * 0.035) * smoothstep(${(HALF_W + 3).toFixed(1)}, ${HALF_W.toFixed(1)}, abs(p.x)); }
      o = vec4(c, 1.0); }`);
  haze = ctx.shader(`uniform float uT; uniform vec3 uTint; ${ctx.NOISE}
    void main(){ vec2 p = PX / 804.0;
      float n = fbm(p * vec2(1.3, 2.6) + vec2(uT * 0.03, 0.0) + 2.0 * fbm(p * 1.1 - vec2(0.0, uT * 0.02)));
      o = vec4(uTint * n * n * smoothstep(0.0, 0.75, vUv.y), 0.0); }`);
}

export function draw(ctx, t, opts) {
  const { camera, v3 } = ctx.math, u = ctx.ease.glide(ctx.ease.span(t, 2, 4));     // one move, 4 seconds, fastest near t = 3.7
  const cam = camera({ eye: v3.mix([0, 13, -11], [1.6, 2.0, -2], u), target: v3.mix([0, 0, 9], [-0.6, 0, 18], u), focal: 32 });
  ctx.pass(ground, { uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uGround: ctx.sceneFor('#1c2026') });
  const d = lights.data, { smoothstep } = ctx.math;
  for (let i = 0; i < COUNT; i++) {                // closed form: where each light is at time t
    const x = home[i * 6], z0 = home[i * 6 + 1], sp = home[i * 6 + 2], ph = home[i * 6 + 3];
    const z = Z0 + ((z0 - sp * 0.6 * t) % DEPTH + DEPTH) % DEPTH;
    d[i * 8] = x + 0.12 * Math.sin(0.4 * t + ph);
    d[i * 8 + 1] = 0.05;
    d[i * 8 + 2] = z;
    d[i * 8 + 3] = home[i * 6 + 5];                // diameter, world units
    d[i * 8 + 7] = home[i * 6 + 4] * (opts.light ?? 1) * smoothstep(Z0, Z0 + 5, z) * smoothstep(Z0 + DEPTH, Z0 + DEPTH - 80, z);   // no light appears: it wraps in the dark
  }
  lights.draw(COUNT, { cam, minPx: 3 });           // a light that must read as a hue is 3 pixels or more
  ctx.pass(haze, { uT: t, uTint: [0.020, 0.024, 0.030] }, { blend: 'add' });
}

export function type(ctx, g, t, opts) {
  g.fillStyle = '#eef1ec'; g.font = '400 30px "Hanken Grotesk"'; g.textBaseline = 'alphabetic';
  g.fillText('Each light is one possible world.', 192, 700);
  g.fillStyle = '#7d857f'; g.font = '400 24px "Spline Sans Mono"'; g.textAlign = 'right';
  g.fillText(`WORLDS LIT ${COUNT.toLocaleString('en-US')} OF ${COUNT.toLocaleString('en-US')}`, 1728, 700);
}
