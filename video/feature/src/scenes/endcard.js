// endcard.js : S02 shot 8 and S03 as far as type goes. *The End* on the warm ground (85.5), the director's
// credit rising and halting when the film stops (88.5 to 90.0), the counter's first appearance (92.5), the
// dimming for the rewind (107.0), the cut at 115.0. Local time 0 is film 85.5.
// The ground here is a stand-in for the first telling's last light: its key colour, soft and bright, a little
// deeper toward the corners. Ink cannot stand on it (1.1 to 1), so the type is set in the telling's own shadow
// colour (about 11 to 1). opts.dark = true gives the other answer: the script's ink on a ground darkened to carry it.
// A scene with its own picture passes opts.ground = false, or calls typeAt() from its own type hook.
import * as Type from '../type/type.js';
export const id = 'endcard';
export const START = 85.5;
export const duration = 115.0 - START;
let prog, tone;
export function init(ctx) {
  tone = { light: [ctx.sceneFor('#f6c8bc'), ctx.sceneFor('#e2ada0')], dark: [ctx.sceneFor('#6e4a40'), ctx.sceneFor('#34211c')] };
  prog = ctx.shader(`uniform vec3 uA, uB; ${ctx.NOISE}
    void main(){ float d = length((PX - vec2(960.0, 402.0)) / vec2(1100.0, 560.0));
      o = vec4(mix(uA, uB, smoothstep(0.0, 1.0, d)) * (0.94 + 0.12 * fbm(PX / 320.0)), 1.0); }`);
}
export function draw(ctx, t, opts) { if (opts.ground !== false) { const [a, b] = opts.dark ? tone.dark : tone.light; ctx.pass(prog, { uA: a, uB: b }); } }
export function typeAt(ctx, g, T, o = { on: 'light' }) { Type.endCard(ctx, g, T, o); Type.creditLine(ctx, g, T, o); Type.counter(ctx, g, T, o); }
export function type(ctx, g, t, opts) { typeAt(ctx, g, START + t, { on: opts.dark ? 'dark' : 'light' }); }
