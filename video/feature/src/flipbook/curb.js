// curb.js : FLIPBOOK stills for "The curb" (0:28 to 0:55), after src/proof/shadows/a.js (untouched). There is no child:
// the seller's shadow, in its hat, is already standing by the car; ONE more shadow (the buyer) walks in from the
// bus-stop side (screen left), stops short, goes once round the car, and stands still.
// Underneath: Shot K's own stored frame; the shadows are drawn (proof kit) and laid on it.
//   node tools/still.cjs --scene ../flipbook/curb --half --out out/flipbook/stills --t 2 --name curb_X --opts '{"bx":-3,"walk":0.3}'
// opts.bx: where the buyer stands, metres across the stage (0 = the lamp's image in the road; + is toward the car);
// opts.fig: 1 = ALSO draw the people themselves, standing where their shadows start: plain dark silhouettes, back-lit by
//          the lamp (a thin rim of its light on the side toward it). Director's ruling: in a wide shot the casters are seen.
//          opts.rim (default 1): the rim's strength. opts.body (default 0.5): the silhouette's darkness against the road's floor.
//          Without opts.fig every other option draws exactly what it drew before.
//          null: no buyer yet. opts.walk: a stride phase (omit to stand). opts.hx: the seller (default 1.5). opts.hand: the buyer's hand out to the car.
import { SHOT_K } from '../world/world.js';
import { createLay, TALL, HAT, stride, person, recorder } from '../proof/shadows/kit.js';
import { LAMP } from '../world/dims.js';
// opts.buyer: 'trousers' = the buyer as BUYER below (a hip-length coat, two legs in trousers, short hair, no hat), to match
//          reel 3's buyer (silhouettes.py). Default: the proof kit's TALL (a knee coat), exactly as before.
const BUYER = { ...HAT, name: 'buyer', h: 1.7, hat: 0, sh: 0.118, so: 0.145, waist: [0.1, -0.61], hip: [0.105, -0.52], coat: 0.108, hem: 0.5,
  legX: 0.055, legW: [0.052, 0.04, 0.026], armW: [0.042, 0.031, 0.022, 0.023] };
export const id = '../flipbook/curb';
export const duration = 8;
let K, cam, lay, FL, figComp;
export async function init(ctx) {
  K = await ctx.use('shotK'); cam = ctx.math.camera({ eye: SHOT_K.eye, target: SHOT_K.target, focal: SHOT_K.focal }); lay = createLay(ctx, cam);
  FL = ctx.layer();
  // the kit's lay (the shadow takes away the lamp's light), and then the figures over it: body in R, the lamp's rim in G
  figComp = ctx.shader(`uniform sampler2D uBase, uMask, uFig; uniform vec3 uFloor; uniform float uRip, uKerb, uSeed, uPow, uRim, uBody; ${ctx.NOISE}
    void main(){
      vec3 b = texture(uBase, vUv).rgb;
      float below = max(PX.y - uKerb, 0.0);
      float rip = (vnoise(vec2(PX.x * 0.013 + uSeed, PX.y * 0.3)) - 0.5) * 2.0 + 0.4 * (vnoise(vec2(PX.x * 0.05 + 7.0, PX.y * 0.9 + uSeed)) - 0.5);
      vec2 uv = vUv + vec2(rip * uRip * (0.25 + below / 110.0), 0.0) / vec2(${ctx.PW.toFixed(1)}, ${ctx.PH.toFixed(1)});
      float m = texture(uMask, uv).r;
      vec3 lamp = max(b - uFloor, 0.0);
      vec3 c = (b - lamp) + lamp * pow(1.0 - m, uPow);
      vec4 f = texture(uFig, vUv);
      c = mix(c, uFloor * uBody, f.r);
      c += vec3(0.85, 0.92, 1.0) * uRim * f.g * (1.0 - f.r) * 0.5;
      o = vec4(c, 1.0); }`);
}
export function draw(ctx, t, opts = {}) {
  const k = ((Math.round(t * 24) % 120) + 120) % 120, under = ctx.renderScene(K, k / 24, {});
  const P = [];
  if (opts.hx !== null) P.push({ S: HAT, X: opts.hx ?? 1.5, scale: 0.96, pose: { lean: -0.01, armL: [-0.1, -0.02], armR: [0.1, 0.03], legR: [0.09, 0.05], legL: [-0.09, -0.05], face: -1 } });
  if (opts.bx != null) {
    const w = opts.walk != null ? stride(opts.walk, 0.62, opts.dir ?? 1) : { legR: [0.05, 0.03], legL: [-0.05, -0.03], armL: [-0.08, -0.03], armR: opts.hand ? [1.1, 1.3] : [0.08, 0.03], bob: 0, face: opts.dir ?? 1 };
    const BS = opts.buyer === 'trousers' ? BUYER : TALL;
    P.push({ S: BS, X: opts.bx, lift: w.bob * BS.h, pose: { ...w, lean: opts.walk != null ? 0.03 * (opts.dir ?? 1) : 0 } });
  }
  lay.clear();
  lay.cast(P, [-2.7, 1.9], { tip: opts.tip ?? 0.31, ease: 0.22, flare: 0.4, soft: [0.6, 6], alpha: [1, 0.86] });
  if (!opts.fig) { lay.comp(under, { a: 1, pow: 2.2, ripple: 2.2, tint: [1, 1, 1], seed: 3 }); return; }
  const g = FL.g, G0 = [-2.7, 1.9], f0 = lay.P(G0[0], G0[1]), f1 = lay.P(G0[0] + lay.right[0], G0[1] + lay.right[1]), pxm = Math.hypot(f1[0] - f0[0], f1[1] - f0[1]);
  const lampPx = cam.project([LAMP.x, LAMP.headY, LAMP.headZ]);
  FL.clear(); g.fillStyle = '#000'; g.fillRect(0, 0, ctx.PW, ctx.PH);
  const path = polys => { g.beginPath(); for (const q of polys) { q.forEach((v, j) => j ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); } };
  const figs = P.map(p => { const R = recorder(); person(R, p.S, p.pose); const h = p.S.h * (p.scale || 1) * pxm * (opts.tall ?? 1);
    return { p, h, polys: R.polys.map(q => q.map(([u, v]) => [p.at[0] + u * h, p.at[1] + 2 * ctx.scale + v * h - (p.lift || 0) * pxm])) }; });
  g.save(); g.filter = `blur(${(0.8 * ctx.scale).toFixed(2)}px)`; g.globalCompositeOperation = 'lighten';
  for (const f of figs) {                                              // the rim: the figure, moved a little toward the lantern
    const c = [f.p.at[0], f.p.at[1] - 0.7 * f.h], d = [lampPx[0] - c[0], lampPx[1] - c[1]], l = Math.hypot(d[0], d[1]), r = (opts.rimPx ?? 5) * ctx.scale;
    g.fillStyle = 'rgb(0,255,0)'; path(f.polys.map(q => q.map(v => [v[0] + d[0] / l * r, v[1] + d[1] / l * r]))); g.fill('nonzero');
  }
  g.restore(); g.save(); g.filter = `blur(${(0.5 * ctx.scale).toFixed(2)}px)`; g.globalCompositeOperation = 'lighten';
  for (const f of figs) { g.fillStyle = 'rgb(255,0,0)'; path(f.polys); g.fill('nonzero'); }
  g.restore();
  lay.L.upload(); FL.upload();
  ctx.pass(figComp, { uBase: under, uMask: lay.L.tex, uFig: FL.tex, uFloor: [0.004, 0.0045, 0.005], uPow: 2.2, uRip: 2.2, uKerb: 596, uSeed: 3, uRim: opts.rim ?? 1, uBody: opts.body ?? 0.5 });
}
