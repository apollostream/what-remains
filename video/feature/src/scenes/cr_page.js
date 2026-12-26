// cr_page.js : S12 shot 4. The real page (index.html with the used-car case loaded, filmed by src/scenes/cr_capture.cjs
// into out/credits/page/) as a lit object on the dark ground: a slab seen from one side, a pool of light on it, its
// near edges catching a little of that light, a hard shadow where it meets the ground and a soft one beyond. Its own
// colours are untouched where the light is full. It scrolls once, slowly, from the question down the river to the
// decision: that move is the capture's own (out/credits/shots.json), frame for frame. One tag, THE PAGE.
// Local time 0 is film START.
//
// The capture is a window only 48 CSS px wider than the page's column each side, at 2 times, so the page fills the
// sheet and its 16 px body type is 20 px on the screen. The sheet is a rectangle in space, turned 12 degrees about its
// upright and tipped 2 degrees back, seen by a 35 mm lens: a homography, solved here from its four corners.
// Light: the page's code values go through unlook() (cr_footage.js) to scene light and are multiplied by the pool.
// Where the pool is 1 the look lands the page's own code values. The pool comes up over 14 frames and is already
// a third up on the first frame, as a lamp that was switched on just before the cut.
// The scroll is photographed, not stepped: each frame is the average of the page over a 180 degree shutter (eight
// samples along the scroll, half the frame's travel). The page's pinned bar does not travel and is not blurred.
import * as Type from '../type/type.js';
import { footage, unlookTable, UNLOOK, FLOOR } from './cr_footage.js';
export const id = 'cr_page';
export const START = Type.CUE.pageTag.in;                        // 573.5
export const duration = Type.CUE.pageTag.out - START;            // 10 s: the capture's 240 body frames
const SHEET = { k: 1.25, yaw: 12.0, pitch: 2.0, focal: 35, cx: 972, cy: 362, thick: [-6, 5] };      // px per CSS px; degrees; mm; design px; the slab's depth as seen
let film, shot, prog, lut, H, ground, size;

// screen px of the sheet's four corners, then the 3 by 3 matrix that takes a screen px to the sheet's uv
function homography() {
  const f = SHEET.focal / 24.89 * 1920, w = size[0] / 2, h = size[1] / 2, d = f;
  const cy = Math.cos(SHEET.yaw * Math.PI / 180), sy = Math.sin(SHEET.yaw * Math.PI / 180), cp = Math.cos(SHEET.pitch * Math.PI / 180), sp = Math.sin(SHEET.pitch * Math.PI / 180);
  const corner = (u, v) => { let x = (u * 2 - 1) * w, y = (v * 2 - 1) * h, z = 0;
    [x, z] = [x * cy + z * sy, -x * sy + z * cy]; [y, z] = [y * cp - z * sp, y * sp + z * cp];
    return [SHEET.cx + f * x / (d + z), SHEET.cy + f * y / (d + z)]; };
  const src = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => corner(u, v)), dst = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const A = [], b = [];                                             // solve for h: dst = H * src
  src.forEach(([x, y], i) => { const [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(u, v); });
  for (let i = 0; i < 8; i++) { let p = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = 0; r < 8; r++) if (r !== i) { const k = A[r][i] / A[i][i]; for (let c = i; c < 8; c++) A[r][c] -= k * A[i][c]; b[r] -= k * b[i]; } }
  const hh = b.map((v, i) => v / A[i][i]);
  return { m: [hh[0], hh[3], hh[6], hh[1], hh[4], hh[7], hh[2], hh[5], 1], corners: src };      // column-major for GLSL
}
export async function init(ctx) {
  const all = await (await fetch('/out/credits/shots.json')).json(); shot = all.shots.find(s => s.shot === 'page');
  if (!shot || shot.body !== Math.round(duration * all.fps)) throw new Error(`cr_page: the capture has ${shot && shot.body} body frames and the shot needs ${Math.round(duration * all.fps)}; run src/scenes/cr_capture.cjs`);
  film = await footage(ctx, n => `/out/credits/${shot.dir}/${String(n).padStart(5, '0')}.png`, Array.from({ length: shot.body }, (_, i) => shot.handleIn + i));
  size = [shot.css[0] * SHEET.k, shot.css[1] * SHEET.k];
  lut = unlookTable(ctx); H = homography(); ground = ctx.sceneFor(Type.C.ground);
  prog = ctx.shader(`uniform sampler2D uPage; uniform mat3 uH; uniform vec3 uGround; uniform float uOn; uniform vec4 uMove; ${UNLOOK}
    const vec2 SIZE = vec2(${size[0].toFixed(1)}, ${size[1].toFixed(1)});
    vec2 sheet(vec2 px){ vec3 q = uH * vec3(px, 1.0); return q.xy / q.z; }
    float box(vec2 uv){ vec2 d = abs(uv - 0.5) * SIZE - 0.5 * SIZE; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }      // signed distance to the sheet, in its own px
    vec3 page(vec2 uv){ return unlook(texture(uPage, vec2(uv.x, 1.0 - uv.y)).rgb); }
    void main(){
      vec2 uv = sheet(PX);
      // the pool: full on the middle of the sheet, falling away toward its corners and beyond
      vec2 c = (PX - vec2(${SHEET.cx.toFixed(1)}, ${SHEET.cy.toFixed(1)})) / vec2(1240.0, 560.0); float r2 = dot(c, c);
      float pool = uOn * mix(0.30, 1.0, exp(-pow(r2, 2.2) * 1.4));
      // the ground: the same paper in less light; on it the slab's shadow, hard where they meet and soft beyond
      float near = box(sheet(PX - vec2(${(-SHEET.thick[0] * 1.6).toFixed(1)}, ${(SHEET.thick[1] * 2.4).toFixed(1)}))), far = box(sheet(PX - vec2(26.0, 46.0)));
      float shade = mix(0.04, 1.0, smoothstep(-2.0, 16.0, near)) * mix(0.30, 1.0, smoothstep(-20.0, 130.0, far));
      vec3 col = uGround * pool * 0.60 * shade;
      // the slab's near edges (left and foot): its depth, seen because it is turned and tipped; they catch the light
      float side = box(sheet(PX - vec2(${SHEET.thick[0].toFixed(1)}, ${SHEET.thick[1].toFixed(1)})));
      col = mix(col, uGround * pool * 2.1, 1.0 - smoothstep(-0.75, 0.75, side));
      float d = box(uv);
      if (d < 0.75) {
        // the shutter: eight samples along the scroll; four places inside the pixel in turn, since the sheet is smaller than the capture
        vec2 du = sheet(PX + vec2(0.25, 0.0)) - uv, dv = sheet(PX + vec2(0.0, 0.25)) - uv; vec3 p = vec3(0.0);
        float v = uv.y * ${'${H}'};
        bool bar = v >= uMove.z && v < uMove.w;
        for (int i = 0; i < 8; i++) {
          float s = (float(i) + 0.5) / 8.0 - 0.5, sx = (i & 1) == 0 ? -1.0 : 1.0, sy = (i & 2) == 0 ? -1.0 : 1.0;
          vec2 q = uv + sx * du + sy * dv; float y = q.y * ${'${H}'} + s * (bar ? uMove.y : uMove.x);
          if (!bar && uMove.z <= 0.0) y = max(y, uMove.w + 0.5);                // the bar is pinned: nothing comes out from under it
          p += page(vec2(q.x, clamp(y / ${'${H}'}, 0.0, 1.0))); }
        p *= 0.125;
        float edge = 1.0 - smoothstep(-1.4, 0.0, d);                               // the lit arris of the slab, a hair wide
        p += uGround * 3.0 * (1.0 - edge) * step(d, 0.0);
        col = mix(col, p * pool, 1.0 - smoothstep(-0.75, 0.75, d));
      }
      o = vec4(col, 1.0); }`.replaceAll('${H}', shot.css[1].toFixed(1)));
}
export function draw(ctx, t) {
  const i = Math.min(shot.body - 1, Math.max(0, Math.round(t * ctx.fps))), f = shot.handleIn + i;
  film.frame(f);
  // CSS px travelled in half a frame interval (the shutter), for the page and for its bar; the bar's top and foot
  const travel = (shot.scrollY[f + 1] - shot.scrollY[f - 1]) / 4, bar = shot.bar[f], barTravel = -(shot.bar[f + 1][0] - shot.bar[f - 1][0]) / 4;
  ctx.pass(prog, { uPage: film.tex, uLut: lut, uFloor: FLOOR, uH: H.m, uGround: ground, uOn: ctx.ease.settle(ctx.ease.span(t, -3 / 24, 14 / 24)),
    uMove: [travel, barTravel, Math.max(0, bar[0]), bar[1]] });
}
export function type(ctx, g, t) { Type.pageTag(ctx, g, START + t, { haloColour: Type.C.black }); }
