// _bench.js : one of each kind of pass, switched on by opts, for tools/bench.cjs. Not part of the film.
import * as demo from './_demo.js';
export const id = '_bench';
export const duration = 10;
let fbmP, warpP, pts, quads, layer, show, inner;
export async function init(ctx) {
  fbmP = ctx.shader(`uniform float uT; ${ctx.NOISE} void main(){ o = vec4(vec3(0.05 * fbm(PX / 120.0 + uT)), 1.0); }`);
  warpP = ctx.shader(`uniform float uT; ${ctx.NOISE} void main(){ vec2 p = PX / 200.0; o = vec4(vec3(0.05 * fbm(p + 2.0 * vec2(fbm(p + uT), fbm(p - uT)))), 1.0); }`);
  show = ctx.shader(`uniform sampler2D uTex; void main(){ vec4 t = texture(uTex, vUv); o = vec4(t.rgb * 0.2, t.a); }`);
  pts = ctx.sprites(1000000); quads = ctx.sprites(200000, { shape: 'quad' });
  const rnd = ctx.math.mulberry32(1);
  for (const s of [pts, quads]) for (let i = 0; i < s.max; i++) s.data.set([1920 * rnd(), 804 * rnd(), 0, 4, 0.02, 0.03, 0.05, 1], i * 8);
  layer = ctx.layer();
  inner = await ctx.use(demo);
}
export function draw(ctx, t, o) {
  if (o.flat) ctx.clear([o.flat, o.flat, o.flat, 1]);
  if (o.fbm) ctx.pass(fbmP, { uT: t });
  if (o.warp) ctx.pass(warpP, { uT: t });
  if (o.points) pts.draw(o.points, { sizeMul: (o.size || 4) / 4, keep: !!o.keep });
  if (o.quads) quads.draw(o.quads, { sizeMul: (o.size || 4) / 4 });
  if (o.layer) { layer.clear(); const g = layer.g; g.fillStyle = '#eef1ec'; g.font = '400 40px "Hanken Grotesk"';
    for (let k = 0; k < 12; k++) g.fillText('The quick brown fox, line ' + k + ' at ' + t.toFixed(3), 100, 60 + 60 * k);
    layer.upload(); ctx.pass(show, { uTex: layer }, { blend: 'over' }); }
  if (o.nested) for (let k = 0; k < o.nested; k++) { const tex = ctx.renderScene(inner, t + k, {}, o.small ? { w: ctx.W / 10, h: ctx.H / 10 } : undefined);
    ctx.blit(tex, { rect: [192 * (k % 10), 80.4 * Math.floor(k / 10), o.small ? 192 : 1920, o.small ? 80.4 : 804], blend: o.small ? 'none' : 'add' }); }
}
export function type(ctx, g, t, o) { if (o.type) { g.fillStyle = '#eef1ec'; g.font = '400 30px "Hanken Grotesk"'; g.fillText('One caption line of type', 192, 700); } }
