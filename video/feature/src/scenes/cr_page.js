// cr_page.js : S12 shot 4. The real page (index.html with the used-car case loaded, filmed by src/scenes/cr_capture.cjs
// into out/credits/page/) under a rostrum camera: flat, square to the lens, filling the frame, travelling straight
// down from the question, along the river, to the decision. No card, no tilt, no edge: the page's paper IS the
// film's ground (the same colour), so the page is simply the frame for ten seconds. That move is the capture's own
// (out/credits/shots.json), frame for frame. One tag, THE PAGE. Local time 0 is film START.
//
// The edges are the kit's. The page's column (1120 CSS px; the capture's window is 48 wider each side) stands from
// the left margin to the right margin (x 96 to 1824), 1.543 screen px to one CSS px, so its 16 px body type is 25 px
// on the screen and every left edge of the page is the left edge of the film's type. The window's top stands 36 px
// under the top of the frame, so the page's pinned bar has air above it and the question's eyebrow starts on y 96. At the foot the page goes down into the ground over 64 px (y 660 to 724), so that no row is cut
// through by a hard line and THE PAGE stands on clear ground on the foot line.
// Light: the page's code values go through unlook() (cr_footage.js) to scene light, so the look lands the page's own
// code values. It comes up over 14 frames and is already a third up on the first frame, as a lamp that was switched
// on just before the cut. The scroll is the capture's own frames, sharp on every frame.
// Register it with look { vignette: 0, bloom: 0, halation: 0 }: the page fills the frame and its corners are its own.
import * as Type from '../type/type.js';
import { footage, unlookTable, UNLOOK, FLOOR } from './cr_footage.js';
export const id = 'cr_page';
export const START = Type.CUE.pageTag.in;                        // 573.5
export const duration = Type.CUE.pageTag.out - START;            // 10 s: the capture's 240 body frames
const COLUMN = { wrap: 1160, pad: 20 };                           // index.html: .wrap { max-width: 1160px; padding: 0 20px }
const FOOT = [660, 724], TOP = 36;                                         // the page goes into the ground between these
let film, shot, prog, lut, ground, K, X0;
export async function init(ctx) {
  const all = await (await fetch('/out/credits/shots.json')).json(); shot = all.shots.find(s => s.shot === 'page');
  if (!shot || shot.body !== Math.round(duration * all.fps)) throw new Error(`cr_page: the capture has ${shot && shot.body} body frames and the shot needs ${Math.round(duration * all.fps)}; run src/scenes/cr_capture.cjs`);
  const col = COLUMN.wrap - 2 * COLUMN.pad; X0 = (shot.css[0] - COLUMN.wrap) / 2 + COLUMN.pad;      // the column: 1120 CSS px from CSS x 48
  K = (Type.GRID.right - Type.GRID.left) / col;
  if (TOP + shot.css[1] * K < 804) throw new Error(`cr_page: the capture's window is ${shot.css[1]} CSS px high and the frame needs ${Math.ceil(804 / K)}; run src/scenes/cr_capture.cjs`);
  film = await footage(ctx, n => `/out/credits/${shot.dir}/${String(n).padStart(5, '0')}.png`, Array.from({ length: shot.body }, (_, i) => shot.handleIn + i));
  lut = unlookTable(ctx); ground = ctx.sceneFor(Type.C.ground);
  prog = ctx.shader(`uniform sampler2D uPage; uniform vec3 uGround; uniform float uOn; ${UNLOOK}
    const vec2 CSS = vec2(${shot.css[0].toFixed(1)}, ${shot.css[1].toFixed(1)});
    vec3 page(vec2 px){ vec2 c = vec2(${X0.toFixed(1)} + (px.x - ${Type.GRID.left.toFixed(1)}) / ${K.toFixed(6)}, (px.y - ${TOP.toFixed(1)}) / ${K.toFixed(6)}); vec2 uv = c / CSS;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return uGround;
      return unlook(texture(uPage, vec2(uv.x, 1.0 - uv.y)).rgb); }
    void main(){
      // four taps inside the pixel: the frame is smaller than the capture (1.3 capture px to one), and its type must not crawl as it travels
      vec3 p = 0.25 * (page(PX + vec2(0.25, 0.25)) + page(PX + vec2(-0.25, 0.25)) + page(PX + vec2(0.25, -0.25)) + page(PX + vec2(-0.25, -0.25)));
      float foot = smoothstep(${FOOT[0].toFixed(1)}, ${FOOT[1].toFixed(1)}, PX.y);
      o = vec4(mix(p, uGround, foot) * uOn, 1.0); }`);
}
export function draw(ctx, t) {
  const i = Math.min(shot.body - 1, Math.max(0, Math.round(t * ctx.fps)));
  film.frame(shot.handleIn + i);
  ctx.pass(prog, { uPage: film.tex, uLut: lut, uFloor: FLOOR, uGround: ground, uOn: ctx.ease.settle(ctx.ease.span(t, -3 / 24, 14 / 24)) });
}
export function type(ctx, g, t) { Type.pageTag(ctx, g, START + t, { halo: 0 }); }
