// cr_cases.js : S12 shots 5 and 6. The thirteen cases, one every half bar: thirteen cuts, each the real page's
// river for that case, full frame and untouched (out/page/01 to 13, the capture's own 30 body frames, so the specks
// move), with its name and index from the kit. Then the thirteen rivers stand side by side as one delta and fall to
// the ground colour from the left, each going out over 8 frames as a struck world does. Local time 0 is film START.
// The film sets no figure and no colour here: whatever is in the picture is the page's own.
// Register it with look { vignette: 0, bloom: 0, halation: 0 }: the page is to land on its own code values.
import * as Type from '../type/type.js';
import { footage, unlookTable, UNLOOK, FLOOR } from './cr_footage.js';
export const id = 'cr_cases';
export const START = Type.CUE.cases.in;                          // 583.5
export const duration = Type.CUE.delta.out - START;              // to 601.0
const N = Type.CASES.length, F = 1 / 24;
const DELTA = { hold: 8 * F, step: 1.25 * F, fall: 8 * F };      // the delta stands 8 frames whole; then one river every frame and a quarter, from the left
let films = [], shots, prog, lut, ground, delta;
export async function init(ctx) {
  const all = await (await fetch('/out/page/shots.json')).json();
  shots = Array.from({ length: N }, (_, i) => all.shots.find(s => s.index === i + 1));
  if (shots.some((s, i) => !s || s.body < Math.round(Type.CUE.cases.each * all.fps))) throw new Error('cr_cases: a case is missing from out/page/shots.json or is too short');
  films = await Promise.all(shots.map(s => footage(ctx, n => `/out/page/${s.dir}/${String(n).padStart(5, '0')}.png`, Array.from({ length: s.body }, (_, i) => s.handleIn + i))));
  lut = unlookTable(ctx); ground = ctx.sceneFor(Type.C.ground);
  // the delta: each case's river as it stands on its last frame, the visible part of it, set into a thirteenth of the frame
  delta = ctx.layer(1920, 804); const g = delta.g; g.fillStyle = Type.C.ground; g.fillRect(0, 0, 1920, 804); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (let k = 0; k < N; k++) {
    const s = shots[k], { w, h, rgb } = films[k].pixels(s.handleIn + s.body - 1), img = new ImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0, o = (h - 1 - y) * w * 3, p = y * w * 4; x < w; x++, o += 3, p += 4) { img.data[p] = rgb[o]; img.data[p + 1] = rgb[o + 1]; img.data[p + 2] = rgb[o + 2]; img.data[p + 3] = 255; }
    const bmp = await createImageBitmap(img), r = s.riverVisible, x0 = Math.round(k * 1920 / N), x1 = Math.round((k + 1) * 1920 / N);
    g.drawImage(bmp, r.x, r.y, r.w, r.h, x0 + 3, 0, x1 - x0 - 6, 804); bmp.close();
  }
  delta.upload();
  prog = ctx.shader(`uniform sampler2D uPage, uDelta; uniform vec3 uGround; uniform float uMode, uT; ${UNLOOK}
    void main(){
      if (uMode < 0.5) { o = vec4(unlook(texelFetch(uPage, ivec2(PX.x, 803.5 - PX.y + 0.5), 0).rgb), 1.0); return; }      // one capture pixel to one design pixel
      float k = floor(PX.x * ${N.toFixed(1)} / 1920.0), a = clamp((uT - ${DELTA.hold.toFixed(5)} - k * ${DELTA.step.toFixed(5)}) / ${DELTA.fall.toFixed(5)}, 0.0, 1.0);
      o = vec4(mix(unlook(texture(uDelta, vUv).rgb), uGround, a), 1.0); }`);
}
export function draw(ctx, t) {
  const T = START + t, n = Type.caseAt(T);
  if (n) { const s = shots[n - 1], i = Math.min(s.body - 1, Math.max(0, Math.round((T - Type.CUE.cases.at[n - 1][0]) * ctx.fps)));
    ctx.pass(prog, { uPage: films[n - 1].frame(s.handleIn + i).tex, uDelta: delta, uLut: lut, uFloor: FLOOR, uGround: ground, uMode: 0, uT: 0 }); }
  else ctx.pass(prog, { uPage: films[0].tex, uDelta: delta, uLut: lut, uFloor: FLOOR, uGround: ground, uMode: 1, uT: Math.max(0, T - Type.CUE.delta.in) });
}
export function type(ctx, g, t) { Type.caseName(ctx, g, START + t); }
