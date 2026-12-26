// cr_cases.js : S12 shots 5 and 6. The thirteen cases, one every half bar: thirteen cuts, each the real page's
// river for that case and nothing of the page but the river (out/credits/river/01 to 13, filmed by
// src/scenes/cr_capture.cjs: the page's own two canvases over its own paper; no card, no button, and none of the
// page's own lettering: the film sets the name and nothing else). The river is a plate inset by the kit's margin on
// three sides (x 684 to 1824, y 96 to 708), 2.47 times the page's size; at its head and its foot it goes into the
// ground over 56 px, as a river does that is longer than the plate, so there is no hard cut through its banks and
// it never touches the frame. The window is on the gate where that case's shares change most, and travels downstream
// one canvas pixel a frame, as the film's camera always has: the gate crosses the middle of the plate in the middle
// of the shot, and the case's name stands on that line (cap height centred on y 402), index and name from the kit.
// The specks are the page's own drifting worlds.
// Then the thirteen whole rivers stand side by side as one delta (out/credits/delta: bands only). It is one shape:
// a fan. Every river runs the whole height of it, spring to mouth; the springs stand side by side on a head as wide
// as the last card's rule and directly above where that rule will be (x 463 to 1457, y 96), the mouths on one
// baseline from margin to margin (x 96 to 1824, y 708). Across any one river the scale is the same from bank to
// bank at every height, so width is still share. The head comes out of the dark. It stands whole for 14 frames
// with nothing moving, and then falls, as one body, into the rule: the mouths draw in and rise, the head comes
// down, thirteen rivers narrow into one line 4 px high, and in the last frames their colours gather into the four
// lengths of the final shares. The last frame of this shot is the rule and nothing else; the last card cuts in on
// it. Local time 0 is film START.
// The film sets no figure and no colour here: whatever is in the picture is the page's own.
// The thirteen rivers are not light. The look cannot land the page's deep tints (its green band 9, 78, 67 comes out
// 21, 78, 67 and its amber 93, 68, 15 comes out 93, 68, 28: the glare floor and the shadow saturation), so the
// footage is laid on the type layer, where a code value lands as itself, as the silent figure's ink does; it takes
// the grain and nothing else. The delta is light.
// Register it with look { vignette: 0, bloom: 0, halation: 0 }: the ground under the footage must be the page's paper.
import * as Type from '../type/type.js';
import { footage, decodePNG, unlookTable, UNLOOK, FLOOR } from './cr_footage.js';
import { STAGE } from '../../truth/facts.mjs';
export const id = 'cr_cases';
export const START = Type.CUE.cases.in;                          // 583.5
export const duration = Type.CUE.delta.out - START;              // to 601.0
const N = Type.CASES.length, F = 1 / 24;
export const RIVER = { x: 684, right: Type.GRID.right, top: Type.GRID.left, foot: 804 - Type.GRID.left, soft: 56, name: 418 };      // the plate; the longest name (Government shutdown) ends at x 627
// the delta: a fan from the head (as wide as the rule) to the mouths (margin to margin); a gutter of ground between
// rivers (10 px at the mouths). 30 frames: whole for 14, then 15 to fall into the rule, which the last frame is.
export const DELTA = { top: RIVER.top, foot: RIVER.foot, left: Type.GRID.left, right: Type.GRID.right, gutter: 10, tex: [3072, 1024], hold: 14 * F, fall: 15 * F, level: 0.92, head: 0.34 };
let films = [], shots, prog, lut, ground, delta, K, plate, img, RULE;
export async function init(ctx) {
  const all = await (await fetch('/out/credits/shots.json')).json(), frames = Math.round(Type.CUE.cases.each * all.fps);
  shots = Array.from({ length: N }, (_, i) => all.shots.find(s => s.index === i + 1));
  if (shots.some(s => !s || !s.whole || s.frames < frames)) throw new Error('cr_cases: a case is missing from out/credits/shots.json or is too short; run src/scenes/cr_capture.cjs');
  if (shots.some(s => s.paper.toLowerCase() !== Type.C.ground)) throw new Error('cr_cases: the page\'s paper is no longer the ground colour');
  films = await Promise.all(shots.map(s => footage(ctx, n => `/out/credits/${s.dir}/${String(n).padStart(5, '0')}.png`, Array.from({ length: frames }, (_, i) => i))));
  lut = unlookTable(ctx); ground = ctx.sceneFor(Type.C.ground);
  K = (RIVER.right - RIVER.x) / shots[0].canvas.W;               // design px per CSS px of the page: 2.517
  // the delta: every river whole, spring to mouth, each in its own column
  const [TW, TH] = DELTA.tex, gut = DELTA.gutter * TW / (DELTA.right - DELTA.left), colW = (TW - (N - 1) * gut) / N;
  delta = ctx.layer(TW, TH); const g = delta.g; g.fillStyle = Type.C.ground; g.fillRect(0, 0, TW, TH); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (let k = 0; k < N; k++) {
    const s = shots[k], c = s.canvas, { w, h, rgb } = decodePNG(await (await fetch('/out/credits/' + s.whole.file)).arrayBuffer()), img = new ImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0, o = (h - 1 - y) * w * 3, p = y * w * 4; x < w; x++, o += 3, p += 4) { img.data[p] = rgb[o]; img.data[p + 1] = rgb[o + 1]; img.data[p + 2] = rgb[o + 2]; img.data[p + 3] = 255; }
    // halve until the last step is under two to one, so that every canvas pixel is weighed (a single long reduction skips rows)
    let bmp = await createImageBitmap(img), sw = w, sh = h; const q = colW / (c.W * s.scale);
    while (q * w / sw < 0.45) { const cv = new OffscreenCanvas(Math.ceil(sw / 2), Math.ceil(sh / 2)), x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, sw, sh, 0, 0, cv.width, cv.height); bmp.close(); bmp = cv.transferToImageBitmap(); sw = cv.width; sh = cv.height; }
    const fx = sw / w * s.scale, fy = sh / h * s.scale;        // reduced px per CSS px
    g.drawImage(bmp, c.x0 * fx, c.top * fy, c.W * fx, (c.bot - c.top) * fy, k * (colW + gut), 0, colW, TH); bmp.close();
  }
  delta.upload();
  const probe = new OffscreenCanvas(8, 8).getContext('2d'); RULE = Type.lastRuleBox(probe);      // where the last card's rule stands
  const hue = Type.C.hue.map(h => ctx.sceneFor(h)), joins = STAGE[3].reduce((a, p) => [...a, a[a.length - 1] + p], [0]);
  const v3 = c => `vec3(${c.map(x => x.toFixed(6)).join(', ')})`;
  prog = ctx.shader(`uniform sampler2D uPage, uDelta; uniform vec3 uGround; uniform float uMode, uU; ${UNLOOK}
    void main(){
      if (uMode < 0.5) { o = vec4(uGround, 1.0); return; }               // under the thirteen: the page's paper, which is the ground
      // the fan on this frame: its head and its mouths' line, each going to the rule as uU goes to 1
      float yt = mix(${DELTA.top.toFixed(1)}, ${RULE.y.toFixed(1)}, uU), yb = mix(${DELTA.foot.toFixed(1)}, ${(RULE.y + RULE.h).toFixed(1)}, uU);
      float xl = mix(${DELTA.left.toFixed(1)}, ${RULE.x.toFixed(1)}, uU), xr = mix(${DELTA.right.toFixed(1)}, ${(RULE.x + RULE.w).toFixed(1)}, uU);
      const float COLS = ${N.toFixed(1)}, GUT = ${(DELTA.gutter / (DELTA.right - DELTA.left)).toFixed(6)};
      float gather = smoothstep(0.62, 1.0, uU);
      vec3 sum = vec3(0.0);
      for (int j = 0; j < 9; j++) {                                    // nine places inside the pixel
        vec2 p = PX + (vec2(float(j % 3), float(j / 3)) - 1.0) / 3.0;
        float v = (p.y - yt) / (yb - yt), a = mix(${RULE.x.toFixed(1)}, xl, v), b = mix(${(RULE.x + RULE.w).toFixed(1)}, xr, v), u = (p.x - a) / (b - a);
        if (v < 0.0 || v > 1.0 || u < 0.0 || u > 1.0) { sum += uGround; continue; }
        vec3 c = unlook(texture(uDelta, vec2(u, 1.0 - v)).rgb);
        float river = smoothstep(0.0, 0.004, distance(c, uGround));       // only what is not ground is dimmed: the gutters are the card's ground
        float head = mix(smoothstep(0.0, ${DELTA.head.toFixed(2)}, v), 1.0, uU);  // the head comes out of the dark; as it falls the dark lets go
        c = mix(c, mix(uGround, c * ${DELTA.level.toFixed(2)}, head), river);
        vec3 rule = u < ${joins[1].toFixed(6)} ? ${v3(hue[0])} : u < ${joins[2].toFixed(6)} ? ${v3(hue[1])} : u < ${joins[3].toFixed(6)} ? ${v3(hue[2])} : ${v3(hue[3])};
        sum += mix(c, rule, gather); }
      o = vec4(sum / 9.0, 1.0); }`);
}
const fallAt = T => { const p = Math.min(1, Math.max(0, (T - Type.CUE.delta.in - DELTA.hold) / DELTA.fall)); return Math.pow(p, 2.2); };      // it falls: slow off the mark, fast onto the line
export function draw(ctx, t) {
  const T = START + t;
  ctx.pass(prog, { uDelta: delta, uLut: lut, uFloor: FLOOR, uGround: ground, uMode: Type.caseAt(T) ? 0 : 1, uU: fallAt(T) });
}
export function type(ctx, g, t) {
  const T = START + t, n = Type.caseAt(T);
  if (n) {
    // the river: the capture's pixels, 1.26 to one (the canvas's high-quality filter). Canvas px 0 stands at
    // RIVER.x less the canvas's own 3 px of margin; the window's middle is the frame's middle.
    const s = shots[n - 1], i = Math.min(s.frames - 1, Math.max(0, Math.round((T - Type.CUE.cases.at[n - 1][0]) * ctx.fps))), { w, h, rgb } = films[n - 1].pixels(i);
    if (!plate || plate.width !== w || plate.height !== h) { plate = new OffscreenCanvas(w, h); img = new ImageData(w, h); }
    for (let y = 0; y < h; y++) for (let x = 0, o = (h - 1 - y) * w * 3, p = y * w * 4; x < w; x++, o += 3, p += 4) { img.data[p] = rgb[o]; img.data[p + 1] = rgb[o + 1]; img.data[p + 2] = rgb[o + 2]; img.data[p + 3] = 255; }
    plate.getContext('2d').putImageData(img, 0, 0);
    const k = K / s.scale, dh = h * k, x0 = RIVER.x - s.canvas.x0 * K;
    g.save(); g.beginPath(); g.rect(x0, RIVER.top, w * k, RIVER.foot - RIVER.top); g.clip();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(plate, 0, 0, w, h, x0, 402 - dh / 2, w * k, dh);
    const [r, gg, b] = [1, 3, 5].map(j => parseInt(Type.C.ground.slice(j, j + 2), 16));      // head and foot go into the ground (which is under the plate already)
    for (const [ya, yb] of [[RIVER.top, RIVER.top + RIVER.soft], [RIVER.foot, RIVER.foot - RIVER.soft]]) {
      const gr = g.createLinearGradient(0, ya, 0, yb);
      for (let j = 0; j <= 8; j++) { const u = j / 8; gr.addColorStop(u, `rgba(${r},${gg},${b},${(1 - u * u * (3 - 2 * u)).toFixed(4)})`); }
      g.fillStyle = gr; g.fillRect(x0 - 1, Math.min(ya, yb) - 1, w * k + 2, RIVER.soft + 2); }
    g.restore();
  }
  Type.caseName(ctx, g, T, { y: RIVER.name, halo: 0, maxWidth: RIVER.x - 24 - (Type.GRID.left + Type.CASE_NAME_X) });
  const u = fallAt(T); if (u > 0.9) Type.lastRule(ctx, g, (u - 0.9) / 0.1);      // the rule itself takes the place of what has fallen into it
}
