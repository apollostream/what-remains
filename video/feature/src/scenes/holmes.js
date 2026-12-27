// holmes.js : S11 shots 1 to 4. Black. The Holmes sentence sets in four lines with the voice, the attribution
// under it, the gate's shadow passes down the type three times and what it strikes goes to embers, and the two words
// left lit become the title as the shadow passes a fourth time. Every time is Type.CUE.holmes, from src/events.json.
// All the type is Type.holmes. Local time 0 is film START, the first frame of S11.
//
// The ground. Until the sentence begins the frame is black, #07090b: zero light. With the first line a breath of
// light comes up under the sentence (half the house ground at its middle, falling away to nothing well inside the
// frame), so that the black has something to lose: the shadow's bars (Type.holmesShade, the same bars the kit puts
// on the letters) take it back to black as they pass, and the bar is seen travelling between the lines and not
// only on them. It stays under the title to the cut to Shot K.
import * as Type from '../type/type.js';
export const id = 'holmes';
export const START = Type.sequenceStart('S11');              // the cut to black
export const duration = Type.CUE.holmes.out - START;
const POOL = { at: [960, Math.round((Type.holmesRows().y[0] - 52 + Type.holmesRows().yAttr) / 2)], r: [760, 330], level: 0.5 };      // under the middle of the block, wherever the kit sets it      // design px; share of the ground's light at the middle
let prog, ground;
export function init(ctx) {
  ground = ctx.sceneFor(Type.C.ground);
  prog = ctx.shader(`uniform vec3 uGround; uniform float uOn; uniform mat4 uBar; uniform vec4 uDepth;
    void main(){
      vec2 q = (PX - vec2(${POOL.at[0].toFixed(1)}, ${POOL.at[1].toFixed(1)})) / vec2(${POOL.r[0].toFixed(1)}, ${POOL.r[1].toFixed(1)});
      float pool = exp(-dot(q, q) * 1.6) * uOn, light = 1.0;
      for (int i = 0; i < 4; i++) {                                   // a column of uBar: y0, y1, penumbra, slope; uDepth: share of light taken
        float y = PX.y - (PX.x - 960.0) * uBar[i].w;
        float s = smoothstep(uBar[i].x, uBar[i].x + uBar[i].z, y) * (1.0 - smoothstep(uBar[i].y - uBar[i].z, uBar[i].y, y));
        light *= 1.0 - uDepth[i] * s; }
      o = vec4(uGround * pool * light, 1.0); }`);
}
export function draw(ctx, t, opts) {
  const T = START + t, c = Type.CUE.holmes;
  const on = ctx.ease.settle(ctx.ease.span(T, c.in[0], 1.0));        // it stays under the title to the cut: the title's last frame is the title standing, not a fade
  if (on <= 0) return;                                             // nothing: zero light lands on #07090b
  const bars = Type.holmesShade(ctx, T, opts.holmes || {}), uBar = [], uDepth = [];
  for (let i = 0; i < 4; i++) { const b = bars[i]; uBar.push(...(b ? [b.y0, b.y1, b.pen, b.tilt] : [-9999, -9998, 1, 0])); uDepth.push(b ? b.depth : 0); }
  ctx.pass(prog, { uGround: ground, uOn: on * POOL.level, uBar, uDepth });
}
export function type(ctx, g, t, opts) { Type.holmes(ctx, g, START + t, opts.holmes || {}); }
