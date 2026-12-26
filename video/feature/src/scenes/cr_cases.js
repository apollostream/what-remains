// cr_cases.js : S12 shots 5 and 6. The thirteen cases, one every half bar: thirteen cuts, each the real page's
// river for that case and nothing of the page but the river (out/credits/river/01 to 13, filmed by
// src/scenes/cr_capture.cjs: the page's own two canvases over its own paper, no card, no button). The river stands
// from x 656 to the right margin, 2.52 times the page's size, and runs off the top and the foot of the frame; the
// window is on the gate where that case's shares change most, and travels downstream one canvas pixel a frame, as the
// film's camera always has. The specks are the page's own drifting worlds. Name and index from the kit, lower left.
// Then the thirteen whole rivers stand side by side as one delta (out/credits/delta: bands only, at one scale, so
// the longer questions are the longer rivers; a gutter of ground between them). They lie on the ground and are seen
// from above and behind their springs, as the film has looked down its own river: they open toward the viewer like a
// fan, which is what a delta is. Across any one river the scale is the same from bank to bank, so width is still
// share. They fall to the ground colour from the left, each going out over 8 frames as a struck world does.
// Local time 0 is film START.
// The film sets no figure and no colour here: whatever is in the picture is the page's own.
// The thirteen rivers are not light. The look cannot land the page's deep tints (its green band 9, 78, 67 comes out
// 21, 78, 67 and its amber 93, 68, 15 comes out 93, 68, 28: the glare floor and the shadow saturation), so the
// footage is laid on the type layer, where a code value lands as itself, as the silent figure's ink does; it takes
// the grain and nothing else. The delta is light (it is seen in perspective and is dimmed with distance).
// Register it with look { vignette: 0, bloom: 0, halation: 0 }: the ground under the footage must be the page's paper.
import * as Type from '../type/type.js';
import { footage, decodePNG, unlookTable, UNLOOK, FLOOR } from './cr_footage.js';
export const id = 'cr_cases';
export const START = Type.CUE.cases.in;                          // 583.5
export const duration = Type.CUE.delta.out - START;              // to 601.0
const N = Type.CASES.length, F = 1 / 24;
export const RIVER = { x: 656, right: Type.GRID.right };         // the river's banks on the frame: the longest name (Government shutdown) ends at x 627
// the delta: 13 rivers with a gutter of ground between them (12 px at the near edge), their springs on one line. The
// near edge runs from margin to margin at y 632, clear of the fine print; the springs are at y 112; the vanishing
// point is above the frame. It stands 7 frames whole, then one river goes every frame and a fifth, from the left.
// Its level is a third of a stop under the page's own at the near edge and falls a little with distance.
export const DELTA = { left: Type.GRID.left, right: Type.GRID.right, gutter: 12, far: 112, near: 632, horizon: -520, tex: [3072, 880], hold: 7 * F, step: 1.2 * F, fall: 8 * F, level: 0.9, haze: 0.8 };
let films = [], shots, prog, lut, ground, delta, K, plate, img;
export async function init(ctx) {
  const all = await (await fetch('/out/credits/shots.json')).json(), frames = Math.round(Type.CUE.cases.each * all.fps);
  shots = Array.from({ length: N }, (_, i) => all.shots.find(s => s.index === i + 1));
  if (shots.some(s => !s || !s.whole || s.frames < frames)) throw new Error('cr_cases: a case is missing from out/credits/shots.json or is too short; run src/scenes/cr_capture.cjs');
  if (shots.some(s => s.paper.toLowerCase() !== Type.C.ground)) throw new Error('cr_cases: the page\'s paper is no longer the ground colour');
  films = await Promise.all(shots.map(s => footage(ctx, n => `/out/credits/${s.dir}/${String(n).padStart(5, '0')}.png`, Array.from({ length: frames }, (_, i) => i))));
  lut = unlookTable(ctx); ground = ctx.sceneFor(Type.C.ground);
  K = (RIVER.right - RIVER.x) / shots[0].canvas.W;               // design px per CSS px of the page: 2.517
  // the delta: every river whole, at one scale
  const [TW, TH] = DELTA.tex, gut = DELTA.gutter * TW / (DELTA.right - DELTA.left), colW = (TW - (N - 1) * gut) / N;
  if (Math.max(...shots.map(x => (x.canvas.bot - x.canvas.top) * colW / x.canvas.W)) > TH) throw new Error('cr_cases: a river is longer than the delta\'s texture');
  delta = ctx.layer(TW, TH); const g = delta.g; g.fillStyle = Type.C.ground; g.fillRect(0, 0, TW, TH); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (let k = 0; k < N; k++) {
    const s = shots[k], c = s.canvas, { w, h, rgb } = decodePNG(await (await fetch('/out/credits/' + s.whole.file)).arrayBuffer()), img = new ImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0, o = (h - 1 - y) * w * 3, p = y * w * 4; x < w; x++, o += 3, p += 4) { img.data[p] = rgb[o]; img.data[p + 1] = rgb[o + 1]; img.data[p + 2] = rgb[o + 2]; img.data[p + 3] = 255; }
    // halve until the last step is under two to one, so that every canvas pixel is weighed (a single long reduction skips rows)
    let bmp = await createImageBitmap(img), sw = w, sh = h; const q = colW / (c.W * s.scale);
    while (q * w / sw < 0.45) { const cv = new OffscreenCanvas(Math.ceil(sw / 2), Math.ceil(sh / 2)), x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, sw, sh, 0, 0, cv.width, cv.height); bmp.close(); bmp = cv.transferToImageBitmap(); sw = cv.width; sh = cv.height; }
    const fx = sw / w * s.scale, fy = sh / h * s.scale;        // reduced px per CSS px
    g.drawImage(bmp, c.x0 * fx, c.top * fy, c.W * fx, (c.bot - c.top) * fy, k * (colW + gut), 0, colW, (c.bot - c.top) * colW / c.W); bmp.close();
  }
  delta.upload();
  prog = ctx.shader(`uniform sampler2D uPage, uDelta; uniform vec3 uGround; uniform float uMode, uT; ${UNLOOK}
    void main(){
      if (uMode < 0.5) { o = vec4(uGround, 1.0); return; }               // under the thirteen: the page's paper, which is the ground
      // the delta: the ground plane under the frame. s is the distance below the horizon; across a row the scale is 1 / s
      const float SF = ${(DELTA.far - DELTA.horizon).toFixed(1)}, SN = ${(DELTA.near - DELTA.horizon).toFixed(1)}, WN = ${(DELTA.right - DELTA.left).toFixed(1)}, COLS = ${N.toFixed(1)}, GUT = ${(DELTA.gutter / (DELTA.right - DELTA.left)).toFixed(6)};
      vec3 sum = vec3(0.0);
      for (int j = 0; j < 9; j++) {                                    // nine places inside the pixel: far off, a river is a few pixels wide
        vec2 p = PX + (vec2(float(j % 3), float(j / 3)) - 1.0) / 3.0; float s = p.y - (${DELTA.horizon.toFixed(1)});
        float u = 0.5 + (p.x - 960.0) / s * SN / WN, v = (1.0 / SF - 1.0 / s) / (1.0 / SF - 1.0 / SN);
        if (s < SF || u < 0.0 || u > 1.0 || v > 1.0) { sum += uGround; continue; }
        float k = clamp(floor((u + 0.5 * GUT) / ((1.0 - (COLS - 1.0) * GUT) / COLS + GUT)), 0.0, COLS - 1.0);
        float a = clamp((uT - ${DELTA.hold.toFixed(5)} - k * ${DELTA.step.toFixed(5)}) / ${DELTA.fall.toFixed(5)}, 0.0, 1.0);
        vec3 c = unlook(texture(uDelta, vec2(u, 1.0 - v)).rgb);
        // only what is not ground is dimmed: the ground between and beyond the rivers is the card's ground
        float river = smoothstep(0.0, 0.004, distance(c, uGround));
        sum += mix(mix(c, c * ${DELTA.level.toFixed(2)} * mix(${DELTA.haze.toFixed(2)}, 1.0, v), river), uGround, a); }
      o = vec4(sum / 9.0, 1.0); }`);
}
export function draw(ctx, t) {
  const T = START + t;
  ctx.pass(prog, { uDelta: delta, uLut: lut, uFloor: FLOOR, uGround: ground, uMode: Type.caseAt(T) ? 0 : 1, uT: Math.max(0, T - Type.CUE.delta.in) });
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
    const k = K / s.scale, dh = h * k;
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(plate, 0, 0, w, h, RIVER.x - s.canvas.x0 * K, 402 - dh / 2, w * k, dh); g.restore();
  }
  Type.caseName(ctx, g, T, { maxWidth: RIVER.x - 24 - (Type.GRID.left + Type.CASE_NAME_X) }); Type.attributions(ctx, g, T, { halo: 0 });
}
