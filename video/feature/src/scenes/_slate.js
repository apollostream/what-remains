// _slate.js : placeholder for a sequence that has not been shot. Shows the sequence id, its name and the
// running timecode of the film, so the whole film is renderable from the first day.
// opts: { seq: 'S04', name: 'A hundred kerbs' }. This is the only scene allowed to read ctx.film.
export const id = '_slate';
export const duration = Infinity;

let ground, ink;
export function init(ctx) {
  ground = ctx.shader(`uniform vec3 uGround;
    void main(){ float d = length((vUv - 0.5) * vec2(ASPECT, 1.0)); o = vec4(uGround * (1.6 - 1.1 * smoothstep(0.0, 1.1, d)), 1.0); }`);
  ink = ctx.sceneFor('#101317');
}
export function draw(ctx, t, opts) {
  ctx.pass(ground, { uGround: ink });
}
export function type(ctx, g, t, opts) {
  const T = ctx.film ? ctx.film.time : t, fr = ctx.film ? ctx.film.frame : Math.round(t * ctx.fps);
  const tc = `${Math.floor(T / 60)}:${String(Math.floor(T) % 60).padStart(2, '0')}:${String(fr % ctx.fps).padStart(2, '0')}`;
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#eef1ec'; g.font = 'italic 500 132px "Bodoni Moda"'; g.fillText(opts.seq || '', 192, 400);
  g.font = '400 44px "Hanken Grotesk"'; g.fillText(opts.name || '', 192, 470);
  g.fillStyle = '#7d857f'; g.font = '400 24px "Spline Sans Mono"';
  g.fillText(`PLACEHOLDER   ${tc}   FRAME ${fr}   LOCAL ${t.toFixed(2)} S`, 192, 540);
}
