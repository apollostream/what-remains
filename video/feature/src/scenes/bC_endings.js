// bC_endings.js : S10 from its second shot, "a hundred endings" (cut list S10.2 to S10.5), drawn (rulings 27, 38).
// Local time 0 is the cut to the warm door (events shot S10.2) and every time below is read from src/events.json.
// One take; the image the film leaves.
//
//   door-full-frame   the door of the first telling, the very frames of bC_door, full frame. It is one tile of a
//                     hundred (the one truth/lights.mjs names, ENDINGS.hero) held so close that it is the picture.
//   tiles-divide-*    the camera steps back, in step: 4 copies, 25, a hundred, ten by ten, tiles 192 by 80.4. Each
//                     step is a pull-back about the one picture, so no copy is ever cut but by the frame's edge.
//   tiles-stop        eighty-nine stop where they stand, each at its own instant (ENDINGS.tiles[i].stop): the smoke
//                     halts, every paint goes straight to deep umber (the kit's B.end({ stop: 1 })), and the lit
//                     window is left as a coal of its possibility's hue (things.js ember), which flares as the tile
//                     stops and settles: 46 orange, 30 green, 13 amber. No tint lies over a stopped tile.
//   hundred-held      the hundred with eleven warm, ten seconds with no camera move. From years-in-eleven the years
//                     go on in the eleven, and they are eleven households (LIVES): each keeps its own pace and its
//                     own start, grows its own tree, and has or has not a snowman, a child's bicycle, a new coat of
//                     paint on the door. No two of them show the same picture.
//   tile-opens        one stopped tile (OPEN_TILE: orange, a known fault; lower centre, clear of every warm tile and
//                     of the tile the camera enters) opens to three tiles by three for two seconds and shows what
//                     was spared: the same car outside the same door with its bonnet up, in the rain, the picture's
//                     lights lifted (B.end({ lift })). Then it closes to its coal.
//   push-in           to the one warm tile, until it is 1,536 wide with a rim of its stopped neighbours. In it the
//                     years are one pass through the seasons, none of them twice (leaves, snow, blossom, the long
//                     evening, the dusk and the lamp), and three things change that do not change back: the tree
//                     grows by a quarter; in the spring a child's bicycle is wheeled out and stays; in the summer
//                     the door is painted dark.
//   shadow-walks      one long shadow comes in from the right across the foot of the frame and walks out of its
//                     left edge. It is yours, and it is not in any of the pictures: it lies across them, thrown from
//                     in front by a light behind us, as the shadows of the first telling lay across the page. So it
//                     keeps its size and its pace while the camera pulls back and the wall of a hundred comes to
//                     stand behind it. It strides (gait): a planted foot stays where it was planted while the body
//                     passes over it, the knees come from the lengths of the legs, the arms answer the legs, the
//                     head dips as each heel comes down; NSTEP steps, one every STEP_T s, each 0.52 of the walker's
//                     height. Its light is across the walk, so the figure is in profile and the stride is seen.
//   pull-back-out     back to all hundred, eleven warm, for the last line; the shadow crosses the foot of the wall
//                     and its last step leaves the frame at shadow-walks.t1.
// For sound: FOOTFALLS (local seconds; film = T0_FILM + these), one heel a step; the head enters the frame on the
// first, the feet about 1.2 s later, and the last is the heel that leaves the left edge.
import { ENDINGS, FRAME } from '../../truth/lights.mjs';
import EV from '../events.json' with { type: 'json' };
import { createBook, mix, smooth, ellipse, limb, SHADOW, PAL } from '../book/book.js';
import { drawHome, doorCam, HX, HS, GY } from './bC_home.js';
export const id = 'bC_endings';

// ---- the cut (local seconds), from the events
const ev = k => EV.picture.find(e => e.id === k);
export const T0_FILM = EV.shots.find(s => s.id === 'S10.2').t0;
const T0 = T0_FILM, END = EV.sequences.find(s => s.id === 'S10').t1 - T0;
export const duration = END;
const DIVIDE = ['tiles-divide-4', 'tiles-divide-25', 'tiles-divide-100'].map(k => ev(k).t - T0), DIVIDE_DUR = 0.9;
const STOP0 = ev('tiles-stop').t0 - T0, SETTLE = 14 / 24, STOP_SPAN = ev('tiles-stop').t1 - ev('tiles-stop').t0 - SETTLE;
const YEARS0 = ev('years-in-eleven').t0 - T0, ZOOM = ev('years-in-eleven').ends_w_px / ENDINGS.tileW;
const OPEN0 = ev('tile-opens').t0 - T0, OPEN1 = ev('tile-opens').t1 - T0, OPEN_DUR = 10 / 24, OPEN_TILE = 65, OPEN_KIND = 'fault';
const PUSH0 = ev('push-in').t0 - T0, PUSH1 = ev('push-in').t1 - T0, PULL0 = ev('pull-back-out').t0 - T0, PULL1 = ev('pull-back-out').t1 - T0;
const WALK0 = ev('shadow-walks').t0 - T0, WALK1 = ev('shadow-walks').t1 - T0;
const NSNAP = 2, KINDS = [null, 'fault', 'accident', 'other'];
export const stopFrame = tile => Math.round(tile.stop * STOP_SPAN * 24);       // frames after STOP0
const snapOf = tile => (tile.kind - 1) + 3 * Math.min(NSNAP - 1, Math.floor(tile.stop * NSNAP)), snapClock = k => STOP0 + (k + 0.5) / NSNAP * STOP_SPAN;
const c01 = u => u < 0 ? 0 : u > 1 ? 1 : u, sm = u => { u = c01(u); return u * u * (3 - 2 * u); };

// ---- the years in the one house: one pass through the seasons, each held and none repeated, timed to the camera.
// [local second, part of the year]: 0 the dusk of the door, 0.125 leaves, 0.375 snow, 0.625 blossom, 0.875 the long
// evening, 0.952 the lamp indoors is switched on (bC_home LAMP_ON). Between knots it eases, and never stands still.
const KNOTS = [[YEARS0, 0], [YEARS0 + 4.4, 0.125], [PUSH0 + 5.0, 0.375], [PUSH1 + 3.3, 0.625], [PULL0 + 1.4, 0.875], [WALK1 - 3.4, 0.956], [END + 1, 0.985]];
function yearOfHero(t) {
  if (t <= KNOTS[0][0]) return 0;
  for (let i = 1; i < KNOTS.length; i++) if (t < KNOTS[i][0]) { const a = KNOTS[i - 1], b = KNOTS[i], u = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (0.45 * u + 0.55 * sm(u)); }
  return KNOTS[KNOTS.length - 1][1];
}
// the households. The first is the tile the camera enters; the other ten are the other warm tiles in order. pace and
// late: its years against the first's. A household that is quick goes round again, with what it has kept.
const DARK = mix('taupe', 'umber', 0.4), DOORS = [DARK, 'clay', mix('cream', 'peach', 0.45), mix('stone', 'taupe', 0.5)];
const HERO_LIFE = { grow: [0.76, 0.95], rate: 1, bike: 0.605, bikeSize: 1.7, door: { at: 0.765, to: DARK }, man: true };
const PACE = [1.6, 0.62, 1.25, 0.8, 1.45, 0.7, 0.92, 1.12, 0.75, 1.35], LATE = [0.5, 1.5, 0.1, 1.1, 0.0, 1.9, 0.4, 1.3, 0.8, 1.7];
const LIVES = PACE.map((p, i) => ({ pace: p, late: LATE[i], grow: [0.76, 0.86 + 0.03 * (i % 4)], rate: 0.6 + 0.1 * (i % 5), bike: i % 3 === 1 ? null : 0.58 + 0.04 * (i % 4), bikeSize: 1.3 + 0.12 * (i % 3),
  door: i % 4 === 2 ? null : { at: 0.72 + 0.05 * (i % 3), to: DOORS[i % 4] }, man: i % 2 === 0 }));
const yearOf = k => k < 0 ? yearOfHero : t => { const L = LIVES[k], s = (t - YEARS0 - L.late) * L.pace; if (s <= 0) return 0; const y = yearOfHero(YEARS0 + s), over = YEARS0 + s - (WALK1 - 3.4); return over > 0 ? 0.956 + over / 30 : y; };

// ---- the one who walks past, in pixels of the frame. Figure units: one is the walker's height. A point of the
// walker (f forward of the pelvis, h up, z toward us) throws its shadow at
//   [X0 - f H + KX h H + CRX z H,  FOOT_Y + KY h H + CRY z H]
// The light is low, behind us and to the right, and across the walk: the shadow is the walker's profile, laid up
// the frame and leaning the way it goes, 2.8 times as long as the walker is tall.
// The shadow lies on a plane of its own, DEPTH of the way from the frame to the wall in the book's sense (book.js
// depth: 0 does not move with the camera, 1 is the wall): when the wall is eight times nearer the shadow is 1.7
// times larger, and as the camera pulls back the wall falls away behind it faster than it does. H: the walker's
// height in pixels of that plane; it follows from the pace (a step of 0.5 every STEP_T) and the two instants.
const NSTEP = 34, STEP_T = (WALK1 - WALK0) / NSTEP, GAIT = { T: 2 * STEP_T, duty: 0.61, thigh: 0.25, shin: 0.245 };
const DEPTH = 0.10, STRIDE = 0.5, V = STRIDE / STEP_T, KX = -1.0, KY = -2.8, CRX = 1.25, CRY = -0.35, FOOT_Y = 796;
const HERO_X = ENDINGS.tiles[ENDINGS.hero].x + ENDINGS.tileW / 2, S_IN = 1 + (ZOOM - 1) * DEPTH, C_IN = 960 + (HERO_X - 960) * DEPTH;
const XI_IN = C_IN + 960 / S_IN + 4, H = XI_IN / (V * (WALK1 - WALK0) + KX - 0.33);   // the head touches the right edge at WALK0; the last heel leaves the left at WALK1
const X_GONE = -0.33 * H;
export const FOOTFALLS = Array.from({ length: NSTEP + 1 }, (_, n) => WALK1 - (NSTEP - n) * STEP_T);
function gait(tau) {                                                           // tau: seconds; 0 is a heel strike of leg 0
  const { T: P, duty, thigh, shin } = GAIT, r0 = STRIDE / 2, J = {}, s3 = sm;
  const w = 4 * Math.PI * tau / P;
  const ph = 0.462 - 0.022 * Math.cos(w), px = V * tau + 0.012 * Math.sin(w);   // the pelvis: lowest as a heel strikes, and it checks a little on each
  J.ph = ph; J.lean = 0.085 + 0.02 * Math.sin(w - 0.6); J.nod = 0.012 * Math.cos(w - 0.9);
  for (let i = 0; i < 2; i++) {
    const c = tau / P + i * 0.5, n = Math.floor(c), f = c - n, plant = k => V * P * (k - i * 0.5) + r0;
    let ax, ah, pitch;
    if (f < duty) { const off = s3((f - 0.42) / (duty - 0.42)); ax = plant(n) + 0.035 * off; ah = 0.032 + 0.06 * off; pitch = f < 0.1 ? 0.4 * (1 - f / 0.1) : -0.8 * off; }      // planted: heel, flat, then the heel peels
    else { const s = (f - duty) / (1 - duty); ax = plant(n) + 0.035 + (plant(n + 1) - plant(n) - 0.035) * s3(s); ah = 0.032 + 0.06 * (1 - s) * (1 - s) + 0.075 * Math.sin(Math.PI * s); pitch = -0.8 + 1.2 * s3(s * 1.15); }   // swung through
    const dx = ax - (V * tau), dy = ah - ph, D = Math.min(Math.hypot(dx, dy), thigh + shin - 0.002), base = Math.atan2(dy, dx), al = Math.acos((thigh * thigh + D * D - shin * shin) / (2 * thigh * D)), ka = base + al;
    const A = -0.7 * Math.cos(2 * Math.PI * f + 0.25), flex = 0.16 + 0.34 * c01(A / 1.4 + 0.5);                  // the arm of the same side swings against its leg
    J['leg' + i] = { knee: [thigh * Math.cos(ka), ph + thigh * Math.sin(ka)], ankle: [dx, ah], toe: [dx + 0.075 * Math.cos(pitch), ah - 0.014 + 0.075 * Math.sin(pitch)], heel: [dx - 0.022 * Math.cos(pitch), ah - 0.014 - 0.022 * Math.sin(pitch)], A, flex };
  }
  J.dx = px - V * tau;
  return J;
}
export const walkerX = t => X_GONE + V * H * (WALK1 - t);
function walkerPolys(t, s, cx) {                                               // s, cx: the shadow plane's size and the point of it at the middle of the frame
  const J = gait(t - WALK1), X0 = walkerX(t), up = J.ph - 0.462, polys = [];
  const P = (f, h, z = 0) => [960 + (X0 - f * H + KX * h * H + CRX * z * H - cx) * s, 804 + (FOOT_Y + KY * h * H + CRY * z * H - 804) * s];
  const cap = (a, b, r0, r1, z) => limb(a[0], a[1], b[0], b[1], r0, r1, 6).map(p => P(p[0], p[1], z));                 // a limb, drawn in the walker's own profile and then thrown
  const lean = h => J.lean * (h - 0.45), body = (f, h) => P(f + lean(h) + J.dx, h + up);
  for (let i = 0; i < 2; i++) {
    const z = i ? -0.065 : 0.065, L = J['leg' + i], hip = [lean(J.ph) * 0, J.ph];
    polys.push(cap(hip, L.knee, 0.062, 0.046, z), cap(L.knee, L.ankle, 0.046, 0.03, z), cap(L.heel, L.toe, 0.03, 0.02, z));
    const s = [lean(0.795) + 0.004, 0.795 + up], e = [s[0] + 0.172 * Math.sin(L.A), s[1] - 0.172 * Math.cos(L.A)], hd = [e[0] + 0.155 * Math.sin(L.A + L.flex), e[1] - 0.155 * Math.cos(L.A + L.flex)];
    const tip = [hd[0] + 0.04 * Math.sin(L.A + L.flex), hd[1] - 0.04 * Math.cos(L.A + L.flex)];
    polys.push(cap(s, e, 0.043, 0.033, z * 1.5), cap(e, hd, 0.033, 0.025, z * 1.5), cap(hd, tip, 0.024, 0.016, z * 1.5));
  }
  // the coat, in profile: back, hem, front; the neck; the head, which nods a little after each heel
  polys.push(smooth([[-0.035, 0.875], [-0.105, 0.84], [-0.125, 0.75], [-0.11, 0.6], [-0.118, 0.47], [-0.128, 0.4], [0.122, 0.4], [0.108, 0.5], [0.1, 0.62], [0.118, 0.75], [0.098, 0.84], [0.035, 0.875]].map(p => body(p[0], p[1])), 2));
  polys.push(cap([lean(0.85), 0.85 + up], [lean(0.9) + 0.006, 0.9 + up], 0.03, 0.028, 0));
  polys.push(ellipse(0.014 + lean(0.94) + J.nod, 0.94 + up, 0.06, 0.062, 0, 24).map(p => P(p[0], p[1])));
  return polys;
}

let B, B2, prog, down, tilesTex, snaps = null, lives = null, WIN;
const SLOT_COLS = 4, SLOT_ROWS = 3;
export function init(ctx) {
  B = createBook(ctx); B2 = createBook(ctx);
  const gl = ctx.gl, data = new Uint8Array(400), Tn = ENDINGS;
  if (Tn.cols !== 10 || Tn.rows !== 10 || Tn.tiles.filter(t => t.warm).length !== 11) throw new Error('bC_endings: the hundred tiles are not ten by ten with eleven warm');
  const nb = [-11, -10, -9, -1, 0, 1, 9, 10, 11].map(d => Tn.tiles[OPEN_TILE + d]);
  if (nb.some(t => t.warm) || Tn.tiles[OPEN_TILE].kind !== 1 || Math.abs(Tn.tiles[OPEN_TILE].col - Tn.tiles[Tn.hero].col) < 2) throw new Error('bC_endings: the tile that opens must be orange, clear of the warm tiles and of the one the camera enters');
  let nw = 0; Tn.tiles.forEach((t, i) => { data[i * 4] = t.kind * 60; data[i * 4 + 1] = stopFrame(t); data[i * 4 + 2] = t.warm ? 0 : snapOf(t) * 40; data[i * 4 + 3] = t.warm ? (i === Tn.hero ? 250 : 20 * nw++) : 255; });
  tilesTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tilesTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 10, 10, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  const c = doorCam(B, 9), wx = x => ((HX + x * HS - c.x) * c.zoom + 960) / 1920, wy = y => ((GY + y - c.y) * c.zoom + 402) / 804;
  WIN = [wx(208 - 58), wy(-176), wx(208 + 58), wy(-58)];                       // the lit window's glass, in the tile (for the coal's flare as a tile stops)
  down = ctx.shader(`uniform sampler2D uA; void main(){ vec2 d = 0.5 / vec2(textureSize(uA, 0));
    o = 0.25 * (texture(uA, vUv + d * vec2(-1.0, -1.0)) + texture(uA, vUv + d * vec2(1.0, -1.0)) + texture(uA, vUv + d * vec2(-1.0, 1.0)) + texture(uA, vUv + d)); }`);
  prog = ctx.shader(`uniform sampler2D uTiles, uH0, uH1, uH2, uH3, uS0, uS1, uS2, uS3, uL0, uL1, uL2, uO0, uO1, uShadow;
    uniform float uT, uGut, uStop0, uSettle, uYears, uOpen, uShA, uPaper;
    uniform vec3 uView, uPlate; uniform vec4 uWin, uOpenR; uniform vec2 uOpenCell;
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    vec3 pick(sampler2D a, sampler2D b, sampler2D c, sampler2D d, vec2 uv, float lod){
      float l = clamp(lod - 0.25, 0.0, 3.0), f = fract(l);
      vec3 x = l < 1.0 ? texture(a, uv).rgb : l < 2.0 ? texture(b, uv).rgb : texture(c, uv).rgb;
      vec3 y = l < 1.0 ? texture(b, uv).rgb : l < 2.0 ? texture(c, uv).rgb : texture(d, uv).rgb;
      return mix(x, y, l >= 3.0 ? 1.0 : f);
    }
    // a picture out of a sheet of cols by rows pictures, kept clear of its neighbours at every level
    vec2 slot(vec2 tuv, float k, vec2 grid, float lod, float w){ vec2 m = 0.6 * exp2(min(lod, 3.0)) / vec2(w, w * 804.0 / 1920.0);
      return (vec2(mod(k, grid.x), floor(k / grid.x)) + clamp(tuv, m, 1.0 - m)) / grid; }
    vec3 stopped(vec2 tuv, float sn, float lod){ vec2 uv = slot(tuv, sn, vec2(3.0, ${NSNAP}.0), lod, 1920.0); uv.y = 1.0 - uv.y; return pick(uS0, uS1, uS2, uS3, uv, lod); }
    void main(){
      vec2 q = uView.xy + PX * uView.z, x = q / vec2(1920.0, 804.0);
      vec3 L = vec3(0.0); float lod = max(log2(10.0 * uView.z), 0.0);
      bool done = false;
      if (uOpen > 0.0 && q.x >= uOpenR.x && q.y >= uOpenR.y && q.x < uOpenR.x + uOpenR.z && q.y < uOpenR.y + uOpenR.w) {    // the tile that opens: above its neighbours
        vec2 tuv = (q - uOpenR.xy) / uOpenR.zw; vec2 e = min(tuv, 1.0 - tuv) * uOpenR.zw / uView.z;
        float gap = 1.0 - smoothstep(uGut - 0.6, uGut + 0.6, min(e.x, e.y)), lo = max(log2(1920.0 / uOpenR.z * uView.z), 0.0);
        vec4 st = texelFetch(uTiles, ivec2(uOpenCell), 0);
        vec3 was = stopped(tuv, floor(st.b * 255.0 / 40.0 + 0.5), lo);
        vec2 uv = vec2(tuv.x, 1.0 - tuv.y);
        vec3 now = mix(texture(uO0, uv).rgb, texture(uO1, uv).rgb, clamp(lo - 1.0, 0.0, 1.0));
        L = mix(was, now, smoothstep(0.0, 0.55, uOpen)) * (1.0 - gap); done = true;
      }
      if (!done && x.x >= 0.0 && x.x < 1.0 && x.y >= 0.0 && x.y < 1.0) {
        vec2 uv = fract(x * 10.0); ivec2 cell = ivec2(clamp(floor(x * 10.0), 0.0, 9.0));
        vec2 e = min(uv, 1.0 - uv) * vec2(192.0, 80.4) / uView.z;                // pixels of the screen to the tile's edge
        float gap = uGut > 0.0 ? 1.0 - smoothstep(uGut - 0.6, uGut + 0.6, min(e.x, e.y)) : 0.0;
        if (gap < 1.0) {
          vec4 st = texelFetch(uTiles, cell, 0);
          float kind = floor(st.r * 255.0 / 60.0 + 0.5), tstop = uStop0 + floor(st.g * 255.0 + 0.5) / 24.0, a255 = floor(st.a * 255.0 + 0.5);
          vec2 tuv = vec2(uv.x, 1.0 - uv.y);
          if (kind > 0.5 && uT >= tstop) {                                       // one of the eighty-nine: stopped where it stood
            vec3 img = stopped(uv, floor(st.b * 255.0 / 40.0 + 0.5), lod);
            float u = clamp((uT - tstop) / uSettle, 0.0, 1.0);
            vec2 wd = smoothstep(vec2(0.0), vec2(0.012, 0.03), uv - uWin.xy) * smoothstep(vec2(0.0), vec2(0.012, 0.03), uWin.zw - uv);
            img *= 1.0 + 2.2 * wd.x * wd.y * (1.0 - u) * (1.0 - u);               // the coal flares as the warmth leaves, and settles
            float w = u * u * (3.0 - 2.0 * u);
            L = u < 1.0 ? mix(pick(uH0, uH1, uH2, uH3, tuv, lod), img, w) : img;
          } else if (kind < 0.5 && a255 < 240.0 && uT > uYears) {                  // one of the ten other households: its own years
            float k = floor(a255 / 20.0 + 0.5), ll = max(lod - 1.0, 0.0), l = clamp(ll - 0.25, 0.0, 2.0);
            vec2 suv = slot(uv, k, vec2(${SLOT_COLS}.0, ${SLOT_ROWS}.0), ll + 1.0, 1920.0); suv.y = 1.0 - suv.y;
            L = l < 1.0 ? mix(texture(uL0, suv).rgb, texture(uL1, suv).rgb, l) : mix(texture(uL1, suv).rgb, texture(uL2, suv).rgb, l - 1.0);
          } else L = pick(uH0, uH1, uH2, uH3, tuv, lod);                          // the picture itself: every tile before it stops, and the tile the camera enters
          L *= 1.0 - gap;
        }
      }
      if (uGut > 0.0) L += vec3(0.0015, 0.0012, 0.0012);                          // the dark between the tiles is the page's umber, not a hole
      float sh = clamp(1.0 - dot(texture(uShadow, vUv).rgb, LUMA) / uPaper, 0.0, 1.0);   // the one who walks past: a shadow across the pictures
      sh = smoothstep(0.06, 0.8, sh) * uShA;
      // it darkens what it lies on as the book's shadow plate does on the page: by the picture's shown lightness,
      // not its light (a multiply in light would turn the white of the sky orange), and toward the plate's colour
      float v = max(dot(L, LUMA), 1e-5), d = v / (v + 0.6), d2 = d * 0.42, v2 = 0.72 * 0.6 * d2 / (1.0 - d2);
      vec3 base = mix(vec3(1.0), L / v, 1.0 - 0.65 * smoothstep(0.15, 1.5, v));
      o = vec4(mix(L, mix(base, uPlate, 0.4) * v2, sh), 1.0);
    }`);
}

// a picture and its halvings, in targets of the caller's
function halve(ctx, t0, levels) { let src = t0; levels.forEach(dst => { ctx.pass(down, { uA: src }, { target: dst }); src = dst; }); }

export function draw(ctx, t, opts = {}) {
  const E = ctx.ease, Tn = ENDINGS, hero = Tn.tiles[Tn.hero], W = ctx.W, Hh = ctx.H, out = ctx.out;
  // ---- the eighty-nine, each as it stood when it stopped: three kinds at NSNAP instants, drawn once, the first
  // time they are asked for (a pure function of nothing: the same pixels whenever it is made)
  if (t >= STOP0 && !snaps) {
    snaps = [0, 1, 2, 3].map(l => ctx.target(Math.round(W * 3 / (1 << l)), Math.round(Hh * NSNAP / (1 << l))));
    const one = ctx.temp(W, Hh);
    for (let n = 0; n < NSNAP; n++) for (let k = 1; k <= 3; k++) {
      ctx.into(one, () => { drawHome(B, { phase: 0, clock: snapClock(n), cam: doorCam(B, snapClock(n)), stop: KINDS[k] }); B.end({ stop: 1 }); });
      ctx.blit(one.tex, { rect: [(k - 1) * 1920 / 3, n * 804 / NSNAP, 1920 / 3, 804 / NSNAP], target: snaps[0] });
    }
    halve(ctx, snaps[0], snaps.slice(1));
  }
  if (t > YEARS0 && !lives) lives = [1, 2, 3].map(l => ctx.target(Math.round(W * SLOT_COLS / (1 << l)), Math.round(Hh * SLOT_ROWS / (1 << l))));

  // ---- the camera: what part of the ten-by-ten sheet the frame shows, as [left, top, width] in design pixels.
  // Four nested views for the division: the one tile; it and three neighbours; twenty-five; all hundred.
  const c2 = [hero.col, Math.max(hero.row - 1, 0)], c5 = [Math.min(Math.max(hero.col - 1, 0), 5), Math.min(Math.max(hero.row - 3, 0), 5)];
  const R = [[hero.x, hero.y, Tn.tileW], [c2[0] * Tn.tileW, c2[1] * Tn.tileH, 2 * Tn.tileW], [c5[0] * Tn.tileW, c5[1] * Tn.tileH, 5 * Tn.tileW], [0, 0, FRAME.W]];
  let view = R[0];
  DIVIDE.forEach((t0, k) => {
    if (t < t0) return;
    const s = E.settle(E.span(t, t0, DIVIDE_DUR)), a = R[k], b = R[k + 1], w = a[2] * Math.pow(b[2] / a[2], s);
    const fix = i => (b[i] * a[2] - a[i] * b[2]) / (a[2] - b[2]);                // the point both views agree on: the step back is about it
    view = [fix(0) + (a[0] - fix(0)) * w / a[2], fix(1) + (a[1] - fix(1)) * w / a[2], w];
  });
  const hc = [hero.x + Tn.tileW / 2, hero.y + Tn.tileH / 2], fc = [FRAME.W / 2, FRAME.H / 2];
  const u = E.glide(E.span(t, PUSH0, PUSH1 - PUSH0)) * (1 - E.glide(E.span(t, PULL0, PULL1 - PULL0))), zoom = Math.pow(ZOOM, u);
  if (t >= PUSH0) { const c = [hc[0] - (hc[0] - fc[0]) * (1 - u) / zoom, hc[1] - (hc[1] - fc[1]) * (1 - u) / zoom]; view = [c[0] - fc[0] / zoom, c[1] - fc[1] / zoom, FRAME.W / zoom]; }
  const gut = (2.0 + 2.5 * u) * E.settle(E.span(t, DIVIDE[0], 0.3));              // half the gap between tiles, in pixels of the screen
  const seen = tile => tile.x + Tn.tileW > view[0] && tile.x < view[0] + view[2] && tile.y + Tn.tileH > view[1] && tile.y < view[1] + view[2] * FRAME.H / FRAME.W;

  if (t < DIVIDE[0]) { drawHome(B, { phase: 0, clock: t, cam: doorCam(B, t) }); B.end({ drain: opts.drain || 0 }); return; }   // the door, full frame: the frames of bC_door, pixel for pixel
  // ---- the picture, alive: the door, then the years in the one house
  const live = ctx.temp(W, Hh), cam = doorCam(B, Math.min(t, 9));
  ctx.into(live, () => { drawHome(B, { phase: yearOfHero(t), clock: t, cam, phaseOf: yearOfHero, life: t > YEARS0 ? HERO_LIFE : null }); B.end({ drain: opts.drain || 0 }); });
  const mips = [1, 2, 3].map(l => ctx.temp(Math.round(W / (1 << l)), Math.round(Hh / (1 << l))));
  halve(ctx, live, mips);
  // ---- the ten other households, each drawn for itself while it can be seen
  if (lives) {
    const one = ctx.temp(W, Hh); let k = 0;
    Tn.tiles.forEach((tile, i) => { if (!tile.warm || i === Tn.hero) return; const n = k++, f = yearOf(n);
      if (!seen(tile)) return;
      ctx.into(one, () => { drawHome(B, { phase: f(t), clock: t + 7.3 * n, cam, phaseOf: c => f(c - 7.3 * n), life: LIVES[n], seed: 6 }); B.end({ drain: opts.drain || 0 }); });
      ctx.blit(one.tex, { rect: [(n % SLOT_COLS) * 1920 / SLOT_COLS, Math.floor(n / SLOT_COLS) * 804 / SLOT_ROWS, 1920 / SLOT_COLS, 804 / SLOT_ROWS], target: lives[0] }); });
    halve(ctx, lives[0], lives.slice(1));
  }
  // ---- the tile that opens: what was spared
  const open = Math.min(E.settle(E.span(t, OPEN0, OPEN_DUR)), 1 - E.settle(E.span(t, OPEN1 - OPEN_DUR, OPEN_DUR)));
  let oT = [mips[0], mips[1]], ot = Tn.tiles[OPEN_TILE], oR = [ot.x, ot.y, Tn.tileW, Tn.tileH];
  if (open > 0) {
    const full = ctx.temp(W, Hh), h1 = ctx.temp(Math.round(W / 2), Math.round(Hh / 2)), h2 = ctx.temp(Math.round(W / 4), Math.round(Hh / 4));
    ctx.into(full, () => { drawHome(B, { phase: 0, clock: t - OPEN0 + 3, cam, stop: OPEN_KIND, spared: 'bonnet' }); B.end({ stop: 1, lift: open }); });
    halve(ctx, full, [h1, h2]); oT = [h1, h2];
    const g = 1 + 2 * open; oR = [ot.x - Tn.tileW * (g - 1) / 2, ot.y - Tn.tileH * (g - 1) / 2, Tn.tileW * g, Tn.tileH * g];
  }
  // ---- the one who walks past
  const shT = ctx.temp(W, Hh), walking = t > WALK0 - 0.2 && t < WALK1 + 0.6;
  ctx.into(shT, () => { B2.begin({ seed: 31, ground: 'paper' });
    if (walking) { const polys = walkerPolys(t, 1 + (zoom - 1) * DEPTH, 960 + ((t >= PUSH0 ? view[0] + view[2] / 2 : 960) - 960) * DEPTH); B2.cast({ y0: 0, ax: 0, kx: 0, ky: -1, cross: [1, 0], alpha: 1, colour: '#000000', edge: 1.4, seed: 31 }, () => polys.forEach((Q, i) => B2.fill(Q, 'umber', { seed: i }))); }
    B2.end({ tooth: 0 }); });
  const S = snaps || [live, ...mips], Lv = lives || mips, C = ctx.colour, pl = C.hexLin(PAL.paper), plate = C.hexLin(SHADOW.colour);
  const paper = ctx.sceneFor(PAL.paper, ctx.look), pLum = 0.2126 * paper[0] + 0.7152 * paper[1] + 0.0722 * paper[2];
  ctx.pass(prog, { uTiles: tilesTex, uH0: live, uH1: mips[0], uH2: mips[1], uH3: mips[2], uS0: S[0], uS1: S[1], uS2: S[2], uS3: S[3], uL0: Lv[0], uL1: Lv[1], uL2: Lv[2], uO0: oT[0], uO1: oT[1], uShadow: shT,
    uT: t, uView: [view[0], view[1], view[2] / FRAME.W], uGut: gut, uStop0: STOP0, uSettle: SETTLE, uYears: lives ? YEARS0 : 1e9, uOpen: open, uOpenR: oR, uOpenCell: [ot.col, ot.row], uWin: WIN,
    uShA: opts.shadow ?? 1, uPlate: plate.map(v => v / (0.2126 * plate[0] + 0.7152 * plate[1] + 0.0722 * plate[2])), uPaper: pLum * 0.93 }, { target: out });
}
