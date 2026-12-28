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
//   push-in           to the one warm tile, until it is CLOSE_W wide, low and left in the frame, with the tiles over
//                     it and beside it seen down to their coals. In it the years are one pass through the seasons,
//                     none of them twice (leaves, snow, blossom, the long evening, the dusk and the lamp), and three
//                     things change that do not change back: the tree grows by a quarter; as the snow goes a child's
//                     bicycle is wheeled out of the door and stays; in the blossom the door is given a new coat.
//   shadow-walks      one long shadow comes in from the right along the road of the one house, stops with its head
//                     on the car, stands while the camera pulls back, and walks on across the foot of the wall and
//                     out of the left edge (see "the one who walks past", below).
//   pull-back-out     back to all hundred, eleven warm, for the last line.
// For sound: FOOTFALLS (local seconds; film = T0_FILM + these) and STAND (the seconds between which it stands).
import { ENDINGS, FRAME } from '../../truth/lights.mjs';
import EV from '../events.json' with { type: 'json' };
import { createBook, mix, smooth, ellipse, limb, SHADOW, PAL } from '../book/book.js';
import { drawHome, doorCam, carOutline, HX, HS, GY, CAR_S } from './bC_home.js';
export const id = 'bC_endings';

// ---- the cut (local seconds), from the events
const ev = k => EV.picture.find(e => e.id === k);
export const T0_FILM = EV.shots.find(s => s.id === 'S10.2').t0;
const T0 = T0_FILM, END = EV.sequences.find(s => s.id === 'S10').t1 - T0;
export const duration = END;
const DIVIDE = ['tiles-divide-4', 'tiles-divide-25', 'tiles-divide-100'].map(k => ev(k).t - T0), DIVIDE_DUR = 0.9;
const STOP0 = ev('tiles-stop').t0 - T0, SETTLE = 14 / 24, STOP_SPAN = ev('tiles-stop').t1 - ev('tiles-stop').t0 - SETTLE;
const YEARS0 = ev('years-in-eleven').t0 - T0;
const OPEN0 = ev('tile-opens').t0 - T0, OPEN1 = ev('tile-opens').t1 - T0, OPEN_DUR = 8 / 24, OPEN_TILE = 65, OPEN_KIND = 'fault';
const PUSH0 = ev('push-in').t0 - T0, PUSH1 = ev('push-in').t1 - T0, PULL0 = ev('pull-back-out').t0 - T0, PULL1 = ev('pull-back-out').t1 - T0;
const WALK0 = ev('shadow-walks').t0 - T0, WALK1 = ev('shadow-walks').t1 - T0;
const NSNAP = 2, KINDS = [null, 'fault', 'accident', 'other'];
export const stopFrame = tile => Math.round(tile.stop * STOP_SPAN * 24);       // frames after STOP0
const snapOf = tile => (tile.kind - 1) + 3 * Math.min(NSNAP - 1, Math.floor(tile.stop * NSNAP)), snapClock = k => STOP0 + (k + 0.5) / NSNAP * STOP_SPAN;
const c01 = u => u < 0 ? 0 : u > 1 ? 1 : u, sm = u => { u = c01(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;

// ---- the camera. The push ends with the one house CLOSE_W wide, low and left of the middle of the frame, so that
// the tiles over it and the tile to its right are seen down to their windows: three coals round the living house.
// [left, top, width] of the view in pixels of the sheet of a hundred.
const HERO = ENDINGS.tiles[ENDINGS.hero], CLOSE_W = 1176, CLOSE_X = 200, CLOSE_B = 778, ZOOM = CLOSE_W / ENDINGS.tileW;
const CLOSE = [HERO.x - CLOSE_X / ZOOM, HERO.y + ENDINGS.tileH - CLOSE_B / ZOOM, FRAME.W / ZOOM];
const FIX = [CLOSE[0] * FRAME.W / (FRAME.W - CLOSE[2]), CLOSE[1] * FRAME.W / (FRAME.W - CLOSE[2])];   // the point of the wall that the push and the pull-back are about
function viewAt(E, t) {
  const Tn = ENDINGS, c2 = [HERO.col, Math.max(HERO.row - 1, 0)], c5 = [Math.min(Math.max(HERO.col - 1, 0), 5), Math.min(Math.max(HERO.row - 3, 0), 5)];
  const R = [[HERO.x, HERO.y, Tn.tileW], [c2[0] * Tn.tileW, c2[1] * Tn.tileH, 2 * Tn.tileW], [c5[0] * Tn.tileW, c5[1] * Tn.tileH, 5 * Tn.tileW], [0, 0, FRAME.W]];
  let view = R[0];
  DIVIDE.forEach((t0, k) => {                                                   // four nested views for the division: the one tile; it and three neighbours; twenty-five; all hundred
    if (t < t0) return;
    const s = E.settle(E.span(t, t0, DIVIDE_DUR)), a = R[k], b = R[k + 1], w = a[2] * Math.pow(b[2] / a[2], s);
    const fix = i => (b[i] * a[2] - a[i] * b[2]) / (a[2] - b[2]);                // the point both views agree on: the step back is about it
    view = [fix(0) + (a[0] - fix(0)) * w / a[2], fix(1) + (a[1] - fix(1)) * w / a[2], w];
  });
  const u = E.glide(E.span(t, PUSH0, PUSH1 - PUSH0)) * (1 - E.glide(E.span(t, PULL0, PULL1 - PULL0)));
  if (t >= PUSH0) { const w = FRAME.W * Math.pow(CLOSE[2] / FRAME.W, u); view = [FIX[0] * (1 - w / FRAME.W), FIX[1] * (1 - w / FRAME.W), w]; }
  return { view, u };
}

// ---- the years in the one house: one pass through the seasons, each held and none repeated, timed to the camera.
// [local second, part of the year]: 0 the dusk of the door, 0.125 leaves, 0.375 snow, 0.625 blossom, 0.875 the long
// evening, 0.952 the lamp indoors is switched on (bC_home LAMP_ON). Between knots it eases, and never stands still.
const KNOTS = [[YEARS0, 0], [YEARS0 + 4.4, 0.125], [PUSH0 + 4.4, 0.375], [PUSH1 + 3.3, 0.625], [PULL0 + 1.4, 0.875], [WALK1 - 3.4, 0.956], [END + 1, 0.985]];
function yearOfHero(t) {
  if (t <= KNOTS[0][0]) return 0;
  for (let i = 1; i < KNOTS.length; i++) if (t < KNOTS[i][0]) { const a = KNOTS[i - 1], b = KNOTS[i], u = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (0.45 * u + 0.55 * sm(u)); }
  return KNOTS[KNOTS.length - 1][1];
}
// What changes in the one house and does not change back, each when the eye is free for it: the bicycle is wheeled
// out as the push comes to rest (the thaw), before the shadow; the door is painted while the shadow is still only
// a head at the edge of the picture (the blossom); the tree grows all the while.
const BIKE_T = PUSH1 - 0.25, PAINT_T = WALK0 + 0.9, FRESH = mix('peach', 'cream', 0.12);
const HERO_LIFE = { grow: [0.76, 0.95], bike: { at: yearOfHero(BIKE_T), t0: BIKE_T }, bikeSize: 1.95, door: { at: yearOfHero(PAINT_T), t0: PAINT_T, to: FRESH }, man: true };
// the households. The first is the tile the camera enters; the other ten are the other warm tiles in order. pace and
// late: its years against the first's. None goes round twice: a household that is quick comes to its evening early
// and waits there, lamp lit, with what it has kept.
const DOORS = [FRESH, 'clay', mix('cream', 'peach', 0.45), mix('stone', 'cream', 0.5)];
const PACE = [1.25, 0.62, 1.1, 0.8, 1.2, 0.7, 0.92, 1.05, 0.75, 1.15], LATE = [0.5, 1.5, 0.1, 1.1, 0.0, 1.9, 0.4, 1.3, 0.8, 1.7];
const LIVES = PACE.map((p, i) => ({ pace: p, late: LATE[i], grow: [0.76, 0.86 + 0.03 * (i % 4)], bike: i % 3 === 1 ? null : 0.58 + 0.04 * (i % 4), bikeSize: 1.4 + 0.15 * (i % 3),
  door: i % 4 === 2 ? null : { at: 0.72 + 0.05 * (i % 3), to: DOORS[i % 4] }, man: i % 2 === 0 }));
const yearOf = k => k < 0 ? yearOfHero : t => { const L = LIVES[k], s = (t - YEARS0 - L.late) * L.pace; if (s <= 0) return 0; const over = YEARS0 + s - (WALK1 - 3.4); return over > 0 ? 0.956 + 0.036 * (1 - Math.exp(-over / 9)) : yearOfHero(YEARS0 + s); };

// ---- the one who walks past. People are shadows (STYLE rule 6), and this one is yours. It is worked out in pixels
// of the frame and is the same size from first to last: WH, the height of a person standing on the road of the one
// house when that house is CLOSE_W wide.
//   In the close view it lies in the world of the house: thrown from the road at the foot of the picture, up the
// road and away to the left as the car's own shadow is, cut by the picture's edge (the walker is out of the picture,
// below it), and where it reaches the car it stands up on the flank: a head and shoulders on the door of the good car.
//   It comes in at a slow walk (the head at WALK0; a step every STEP_T / SLOW_IN s), and with its head on the car it stops: you may have walked away from
// a good car. It stands while the camera pulls back and the house becomes one of a hundred. The picture falls away
// from under it (the head slides down off the car as the car goes), and it is left lying across the foot of the
// wall, two rows high. Then it walks on, quicker (a step every STEP_T s: the pace of someone leaving), and out of
// the left edge at WALK1, under the last line. Where it lies on a
// stopped tile the coal goes out, and comes alight again behind it.
//   The stride (gait): a planted foot stays where it was planted while the body passes over it, the knees come from
// the lengths of the legs, the arms answer the legs, the pelvis dips as each heel comes down. The stop is made at
// the instant one foot is passing the other: it is set down beside it. The first step away is that foot's.
// A point of the walker (f forward, h up, w across, in heights) is thrown to X - f + KX h, Y + KY h + w on the
// ground: the shadow is the walker drawn out to 2.9 times its length along a line 18 degrees from the level, its
// width kept. On the flank of the car it stands at its own size.
const STEP_T = 0.5, STRIDE = 0.52, SLOW_IN = 0.8, V = STRIDE / STEP_T, GAIT = { T: 2 * STEP_T, duty: 0.61, thigh: 0.25, shin: 0.245 };
const KX = -2.8, KY = -0.9, DOOR_Z = 1.12, WH = 1.75 * CAR_S * DOOR_Z * CLOSE_W / FRAME.W, VPX = V * WH;
// The standing rule (owner and director, draft 4): the feet of a shadow are never in the frame when its person is
// not drawn. On the wall the foot line stands far enough below the frame for the far leg's shoe, lifted in its
// swing, to stay below it too: the frame's edge cuts the legs at about the knee. (In the close view the line is
// where it was: lower, and the head and shoulders on the car's door become a head alone.)
const FOOT_CLOSE = CLOSE_B + 17, FOOT_WIDE = FRAME.H + 56, X_GONE = -0.34 * WH, STEPS_OUT = 2 * (7.5 - 0.305);   // the steps from where it stood to the last heel
const X_STAND = X_GONE + STEPS_OUT * STRIDE * WH, X_IN = CLOSE_X + CLOSE_W - KX * 1.01 * WH;
const T_DEC = 0.55, T_ACC = 0.5, T_GO = WALK1 - STEPS_OUT * STEP_T - T_ACC / 2, T_SLOW = WALK0 + (X_IN - X_STAND) / VPX / SLOW_IN - T_DEC / 2;
const ramp = u => { u = c01(u); return u * u * u - u * u * u * u / 2; };          // the integral of an eased start
const tauOf = t => SLOW_IN * (Math.min(t, T_SLOW) - WALK0 + (t > T_SLOW ? T_DEC * (c01((t - T_SLOW) / T_DEC) - ramp((t - T_SLOW) / T_DEC)) : 0)) + (t > T_GO ? T_ACC * ramp((t - T_GO) / T_ACC) + Math.max(t - T_GO - T_ACC, 0) : 0);
const TAU_END = tauOf(WALK1);
export const walkerX = t => X_GONE + VPX * (TAU_END - tauOf(t));
export const STAND = [T_SLOW + T_DEC, T_GO];                                    // it stands between these (local seconds)
const standing = t => sm((t - T_SLOW - 0.2) / (T_DEC - 0.1)) * (1 - sm((t - T_GO + 0.05) / 0.3));
const timeOfTau = tau => { let a = WALK0 - 1, b = WALK1 + 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (tauOf(m) < tau) a = m; else b = m; } return b; };
// For sound: the heels (local seconds; film = T0_FILM + these). Seven as it comes in, the foot set down as it stops
// (soft), fourteen as it walks on; the last is the heel that leaves the left edge at shadow-walks.t1.
export const FOOTFALLS = [...Array.from({ length: 40 }, (_, n) => TAU_END - n * STEP_T).filter(x => x > 0.2).map(timeOfTau), T_SLOW + T_DEC - 0.08].sort((a, b) => a - b);
function gait(tau, st) {                                                       // tau: seconds of walking; 0 is a heel strike of leg 0. st: 0 walking .. 1 standing
  const { T: P, duty, thigh, shin } = GAIT, r0 = STRIDE / 2, J = {}, s3 = sm;
  const w = 4 * Math.PI * tau / P;
  const ph = lerp(0.462 - 0.022 * Math.cos(w), 0.478, st), px = V * tau + 0.012 * Math.sin(w) * (1 - st);   // the pelvis: lowest as a heel strikes, and it checks a little on each
  J.ph = ph; J.lean = lerp(0.085 + 0.02 * Math.sin(w - 0.6), 0.02, st); J.nod = 0.012 * Math.cos(w - 0.9) * (1 - st);
  for (let i = 0; i < 2; i++) {
    const c = tau / P + i * 0.5, n = Math.floor(c), f = c - n, plant = k => V * P * (k - i * 0.5) + r0;
    let ax, ah, pitch;
    if (f < duty) { const off = s3((f - 0.42) / (duty - 0.42)); ax = plant(n) + 0.035 * off; ah = 0.032 + 0.06 * off; pitch = f < 0.1 ? 0.4 * (1 - f / 0.1) : -0.8 * off; }      // planted: heel, flat, then the heel peels
    else { const s = (f - duty) / (1 - duty); ax = plant(n) + 0.035 + (plant(n + 1) - plant(n) - 0.035) * s3(s); ah = 0.032 + 0.06 * (1 - s) * (1 - s) + 0.075 * Math.sin(Math.PI * s); pitch = -0.8 + 1.2 * s3(s * 1.15);
      ax = lerp(ax, V * tau + 0.035, st); ah = lerp(ah, 0.032, st); pitch = lerp(pitch, 0, st); }                                                                             // swung through; or, stopping, set down beside the other
    const dx = ax - (V * tau), dy = ah - ph, D = Math.min(Math.hypot(dx, dy), thigh + shin - 0.002), base = Math.atan2(dy, dx), al = Math.acos((thigh * thigh + D * D - shin * shin) / (2 * thigh * D)), ka = base + al;
    const A = lerp(-0.7 * Math.cos(2 * Math.PI * f + 0.25), i ? 0.05 : -0.03, st), flex = lerp(0.16 + 0.34 * c01(A / 1.4 + 0.5), 0.12, st);                  // the arm of the same side swings against its leg
    J['leg' + i] = { knee: [thigh * Math.cos(ka), ph + thigh * Math.sin(ka)], ankle: [dx, ah], toe: [dx + 0.082 * Math.cos(pitch), ah - 0.012 + 0.082 * Math.sin(pitch)], heel: [dx - 0.03 * Math.cos(pitch), ah - 0.012 - 0.03 * Math.sin(pitch)], A, flex };
  }
  J.dx = px - V * tau;
  return J;
}
// The shadow's shapes at t, in pixels of the frame. flank: null, or { y: the line on which the car stands, in the
// frame }: then `up` holds the same figure as it stands on the flank (the caller keeps it inside the car).
function walkerPolys(t, footY, flank) {
  const st = standing(t), J = gait(tauOf(t) - TAU_END, st), X0 = walkerX(t), up = J.ph - 0.462;
  const breath = st * 0.004 * Math.sin(t * 1.9), go = sm((t - T_GO + 0.25) / 0.3) * (1 - sm((t - T_GO - 0.25) / 0.5)) * 0.03;      // standing, it breathes; before the first step away it leans into it
  const lean = h => (J.lean + go) * (h - 0.45) + J.dx, R = WH;
  const G = (f, h, w) => [X0 - f * R + KX * h * R + 0.06 * w * R, footY + KY * h * R + w * R];
  const h0 = flank ? (footY - flank.y) / -KY : 1e9, F = (f, h, w) => [X0 + KX * h0 - 0.35 * f * R + w * R, flank ? flank.y - (h * R - h0) : 0];
  const make = M => { const out = [], cap = (a, b, r0, r1) => { const p = M(...a), q = M(...b); out.push(limb(p[0], p[1], q[0], q[1], r0 * R, r1 * R, 7)); }, shape = pts => out.push(pts.map(p => M(...p)));
    for (let i = 0; i < 2; i++) {
      const z = i ? -1 : 1, L = J['leg' + i], hip = [0, J.ph, z * 0.052], kn = [L.knee[0], L.knee[1], z * 0.058], an = [L.ankle[0], L.ankle[1], z * 0.062];
      cap(hip, kn, 0.06, 0.047); cap(kn, an, 0.047, 0.032); cap([L.heel[0], L.heel[1], z * 0.064], [L.toe[0], L.toe[1], z * 0.074], 0.034, 0.027);                       // thigh, shin, shoe
      const sh = [lean(0.79), 0.79 + up + breath, z * 0.128], a = L.A, e = [sh[0] + 0.168 * Math.sin(a), sh[1] - 0.168 * Math.cos(a), z * 0.142], hd = [e[0] + 0.152 * Math.sin(a + L.flex), e[1] - 0.152 * Math.cos(a + L.flex), z * 0.138];
      cap(sh, e, 0.043, 0.032); cap(e, hd, 0.032, 0.024); cap(hd, [hd[0] + 0.045 * Math.sin(a + L.flex), hd[1] - 0.045 * Math.cos(a + L.flex), z * 0.136], 0.024, 0.016);   // sleeve, forearm, hand
      shape(ellipse(z * 0.128, 0.79 + up + breath, 0.042, 0.042, 0, 14).map(p => [lean(p[1]), p[1], p[0]]));                                                                 // the shoulder, round
    }
    // the jacket, seen square (the light is behind the walker): shoulders, waist, hem; the neck; the head
    shape(smooth([[-0.03, 0.86], [0.03, 0.86], [0.085, 0.845], [0.152, 0.815], [0.166, 0.77], [0.158, 0.7], [0.112, 0.61], [0.118, 0.52], [0.126, 0.435], [0.126, 0.435], [-0.126, 0.435], [-0.126, 0.435], [-0.118, 0.52], [-0.112, 0.61], [-0.158, 0.7], [-0.166, 0.77], [-0.152, 0.815], [-0.085, 0.845]], 2).map(([w, h]) => [lean(h), h + up + breath * (h > 0.6 ? 1 : 0), w]));
    cap([lean(0.84), 0.84 + up, 0], [lean(0.9), 0.9 + up + breath, 0], 0.03, 0.028);
    shape(ellipse(0, 0.946 + up + breath, 0.056, 0.07, 0, 24).map(p => [lean(0.94) + J.nod + 0.012, p[1], p[0]]));
    return out; };
  return { down: make(G), up: flank && h0 < 1.02 * R ? make(F) : null, st, X0 };
}

let B, B2, prog, down, tilesTex, tiles2, t2data, gl, snaps = null, lives = null, WIN, DOORC, CARO;
const SLOT_COLS = 4, SLOT_ROWS = 3;
export function init(ctx) {
  B = createBook(ctx); B2 = createBook(ctx);
  gl = ctx.gl; const data = new Uint8Array(400), Tn = ENDINGS;
  if (Tn.cols !== 10 || Tn.rows !== 10 || Tn.tiles.filter(t => t.warm).length !== 11) throw new Error('bC_endings: the hundred tiles are not ten by ten with eleven warm');
  const nb = [-11, -10, -9, -1, 0, 1, 9, 10, 11].map(d => Tn.tiles[OPEN_TILE + d]);
  if (nb.some(t => t.warm) || Tn.tiles[OPEN_TILE].kind !== 1 || Math.abs(Tn.tiles[OPEN_TILE].col - HERO.col) < 2) throw new Error('bC_endings: the tile that opens must be orange, clear of the warm tiles and of the one the camera enters');
  if ([-10, -9, 1].some(d => Tn.tiles[Tn.hero + d].warm)) throw new Error('bC_endings: the tiles over and beside the one house must be stopped ones');
  let nw = 0; Tn.tiles.forEach((t, i) => { data[i * 4] = t.kind * 60; data[i * 4 + 1] = stopFrame(t); data[i * 4 + 2] = t.warm ? 0 : snapOf(t) * 40; data[i * 4 + 3] = t.warm ? (i === Tn.hero ? 250 : 20 * nw++) : 255; });
  const tex = d => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 10, 10, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); return x; };
  tilesTex = tex(data); t2data = new Uint8Array(400); tiles2 = tex(t2data);
  DOORC = doorCam(B, 9); CARO = carOutline();
  if (Math.abs(DOORC.zoom - DOOR_Z) > 1e-6) throw new Error('bC_endings: the door camera has moved; the walker is sized to it');
  const c = DOORC, wx = x => ((HX + x * HS - c.x) * c.zoom + 960) / 1920, wy = y => ((GY + y - c.y) * c.zoom + 402) / 804;
  WIN = [wx(208 - 58), wy(-176), wx(208 + 58), wy(-58)];                       // the lit window's glass, in the tile (for the coal's flare as a tile stops)
  down = ctx.shader(`uniform sampler2D uA; void main(){ vec2 d = 0.5 / vec2(textureSize(uA, 0));
    o = 0.25 * (texture(uA, vUv + d * vec2(-1.0, -1.0)) + texture(uA, vUv + d * vec2(1.0, -1.0)) + texture(uA, vUv + d * vec2(-1.0, 1.0)) + texture(uA, vUv + d)); }`);
  prog = ctx.shader(`uniform sampler2D uTiles, uTiles2, uH0, uH1, uH2, uH3, uS0, uS1, uS2, uS3, uL0, uL1, uL2, uO0, uO1, uShadow;
    uniform float uT, uGut, uStop0, uSettle, uYears, uOpen, uShA, uPaper, uFree;
    uniform vec3 uView, uPlate; uniform vec4 uWin, uOpenR, uHero; uniform vec2 uOpenCell;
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
      vec3 L = vec3(0.0); float lod = max(log2(10.0 * uView.z), 0.0), dead = 0.0;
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
            vec4 s2 = texelFetch(uTiles2, cell, 0);                              // the walker's shadow: this coal is under it (r), or has just come out from under it (g)
            img *= 1.0 + wd.x * wd.y * (1.6 * (1.0 - u) * (1.0 - u) + 1.5 * s2.g - 0.93 * s2.r);   // the coal flares as the warmth leaves, and settles; under the shadow it is out
            float w = u * u * (3.0 - 2.0 * u);
            L = u < 1.0 ? mix(pick(uH0, uH1, uH2, uH3, tuv, lod), img, w) : img; dead = w;
          } else if (kind < 0.5 && a255 < 240.0 && uT > uYears) {                  // one of the ten other households: its own years
            float k = floor(a255 / 20.0 + 0.5), ll = max(lod - 1.0, 0.0), l = clamp(ll - 0.25, 0.0, 2.0);
            vec2 suv = slot(uv, k, vec2(${SLOT_COLS}.0, ${SLOT_ROWS}.0), ll + 1.0, 1920.0); suv.y = 1.0 - suv.y;
            L = l < 1.0 ? mix(texture(uL0, suv).rgb, texture(uL1, suv).rgb, l) : mix(texture(uL1, suv).rgb, texture(uL2, suv).rgb, l - 1.0);
          } else L = pick(uH0, uH1, uH2, uH3, tuv, lod);                          // the picture itself: every tile before it stops, and the tile the camera enters
          L *= 1.0 - gap;
        }
      }
      if (uGut > 0.0) L += vec3(0.0015, 0.0012, 0.0012);                          // the dark between the tiles is the page's umber, not a hole
      float sh = clamp(1.0 - dot(texture(uShadow, vUv).rgb, LUMA) / uPaper, 0.0, 1.0);   // the one who walks past
      vec2 hin = smoothstep(vec2(-0.5), vec2(0.5), (q - uHero.xy) / uView.z) * smoothstep(vec2(-0.5), vec2(0.5), (uHero.xy + uHero.zw - q) / uView.z);
      sh = smoothstep(0.06, 0.8, sh) * uShA * max(hin.x * hin.y, uFree);          // in the one house it is cut by the picture's edge; on the wall it lies across them all
      // it darkens what it lies on as the book's shadow plate does on the page: by the picture's shown lightness,
      // not its light (a multiply in light would turn the white of the sky orange), and toward the plate's colour.
      // It takes more from a dark thing than from a light one (the kit's plate takes about half from the road), so that
      // it is seen on the car and on a stopped picture.
      float v = max(dot(L, LUMA), 1e-5), v2 = min(v, 1.3) * mix(0.2, 0.47, smoothstep(0.07, 0.3, v)) * mix(1.0, 0.8, dead);
      vec3 base = mix(vec3(1.0), L / v, 1.0 - 0.65 * smoothstep(0.15, 1.5, v));
      o = vec4(mix(L, mix(base, uPlate, 0.4) * v2, sh), 1.0);
    }`);
}

// a picture and its halvings, in targets of the caller's
function halve(ctx, t0, levels) { let src = t0; levels.forEach(dst => { ctx.pass(down, { uA: src }, { target: dst }); src = dst; }); }
// the walker's foot line, and how far the shadow has come free of the one picture
// (the foot line goes down to the wide one in the first 0.9 s of the pull, ahead of the shadow's coming free of the
// one picture, so that no shoe is seen on the wall beneath the picture's foot)
const footAt = (E, t) => lerp(FOOT_CLOSE, FOOT_WIDE, sm((t - PULL0) / 0.9)), freeAt = t => sm((t - PULL0) / 1.1);
// a point of the home picture (design pixels at the home camera), in the frame, when the view is `view`
const homeToFrame = view => { const k = FRAME.W / view[2], tw = ENDINGS.tileW * k, th = ENDINGS.tileH * k, tx = (HERO.x - view[0]) * k, ty = (HERO.y - view[1]) * k;
  return p => [tx + ((p[0] - DOORC.x) * DOORC.zoom + 960) / 1920 * tw, ty + ((p[1] - DOORC.y) * DOORC.zoom + 402) / 804 * th]; };
// is this tile's coal under the shadow at t? (the shadow's middle line and its half-width there, along the row)
function coalUnder(E, tile, t) {
  if (t < PULL0 || t > WALK1 + 0.5) return false;
  const { view } = viewAt(E, t), k = FRAME.W / view[2], sx = (tile.x + (WIN[0] + WIN[2]) / 2 * ENDINGS.tileW - view[0]) * k, sy = (tile.y + (1 - (WIN[1] + WIN[3]) / 2) * ENDINGS.tileH - view[1]) * k;
  const h = (footAt(E, t) - sy) / -KY / WH; if (h < -0.03 || h > 1.03) return false;
  const half = (h < 0.45 ? 0.1 : h < 0.86 ? 0.15 : 0.07) * WH * KX / KY + 10 * k / 10;
  return Math.abs(sx - (walkerX(t) + KX * h * WH)) < half;
}

export function draw(ctx, t, opts = {}) {
  const E = ctx.ease, Tn = ENDINGS, hero = HERO, W = ctx.W, Hh = ctx.H, out = ctx.out;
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

  const { view, u } = viewAt(E, t);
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
  // ---- the tile that opens: what was spared. It grows in eight frames, a little past its size, and settles; the
  // rain comes as it settles
  const og = t < (OPEN0 + OPEN1) / 2 ? E.span(t, OPEN0, OPEN_DUR) : 1 - E.span(t, OPEN1 - OPEN_DUR, OPEN_DUR), open = sm(og), grow = open + 0.09 * Math.sin(Math.PI * c01(og * 1.0)) * (t < (OPEN0 + OPEN1) / 2 ? 1 : 0) * og;
  let oT = [mips[0], mips[1]], ot = Tn.tiles[OPEN_TILE], oR = [ot.x, ot.y, Tn.tileW, Tn.tileH];
  if (open > 0) {
    const full = ctx.temp(W, Hh), h1 = ctx.temp(Math.round(W / 2), Math.round(Hh / 2)), h2 = ctx.temp(Math.round(W / 4), Math.round(Hh / 4));
    ctx.into(full, () => { drawHome(B, { phase: 0, clock: t - OPEN0 + 3, cam, stop: OPEN_KIND, spared: 'bonnet', rain: sm((t - OPEN0 - OPEN_DUR * 0.7) / 0.3) }); B.end({ stop: 1, lift: 1.45 * open }); });
    halve(ctx, full, [h1, h2]); oT = [h1, h2];
    const g = 1 + 2 * grow; oR = [ot.x - Tn.tileW * (g - 1) / 2, ot.y - Tn.tileH * (g - 1) / 2, Tn.tileW * g, Tn.tileH * g];
  }
  // ---- the one who walks past
  const shT = ctx.temp(W, Hh), walking = t > WALK0 - 0.2 && t < WALK1 + 0.6, free = freeAt(t);
  ctx.into(shT, () => { B2.begin({ seed: 31, ground: 'paper' });
    if (walking) {
      const toF = homeToFrame(view), yCar = toF([0, CARO.ground])[1], foot = footAt(E, t), P = walkerPolys(t, foot, { y: yCar });
      const body = CARO.body.map(toF), cast = (polys, sd) => B2.cast({ y0: 0, ax: 0, kx: 0, ky: -1, cross: [1, 0], alpha: 1, colour: '#000000', edge: 1.4, seed: sd }, () => polys.forEach((Q, i) => B2.fill(Q, 'umber', { seed: i })));
      cast(P.down, 31);
      if (free < 1) {                                                           // the car stands in it: what would lie behind the car is on its flank
        B2.fill(body, 'paper', { edge: 0, brush: 0, cast: false }); CARO.wheels.forEach(([x, y, r]) => { const c = toF([x, y]), e = toF([x + r, y]); B2.fill(ellipse(c[0], c[1], e[0] - c[0]), 'paper', { edge: 0, brush: 0, cast: false }); });
        if (P.up) B2.inside(body, { edge: 0 }, () => cast(P.up, 57));
      }
    }
    B2.end({ tooth: 0 }); });
  // the coals the shadow lies on go out, and come alight again behind it
  for (let i = 0; i < 100; i++) { const tile = Tn.tiles[i]; let r = 0, g = 0;
    if (walking && !tile.warm && free > 0) { const on = [0, 1, 2].map(k => coalUnder(E, tile, t - k / 24)); r = (on[0] + on[1] + on[2]) / 3 * free;
      if (!on[0]) for (let k = 1; k <= 14; k++) if (coalUnder(E, tile, t - k / 24)) { g = (1 - (k - 1) / 14) ** 2 * free; break; } }
    t2data[i * 4] = Math.round(255 * r); t2data[i * 4 + 1] = Math.round(255 * g); }
  gl.bindTexture(gl.TEXTURE_2D, tiles2); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 10, 10, gl.RGBA, gl.UNSIGNED_BYTE, t2data);
  const S = snaps || [live, ...mips], Lv = lives || mips, C = ctx.colour, plate = C.hexLin(SHADOW.colour);
  const paper = ctx.sceneFor(PAL.paper, ctx.look), pLum = 0.2126 * paper[0] + 0.7152 * paper[1] + 0.0722 * paper[2];
  ctx.pass(prog, { uTiles: tilesTex, uTiles2: tiles2, uH0: live, uH1: mips[0], uH2: mips[1], uH3: mips[2], uS0: S[0], uS1: S[1], uS2: S[2], uS3: S[3], uL0: Lv[0], uL1: Lv[1], uL2: Lv[2], uO0: oT[0], uO1: oT[1], uShadow: shT,
    uT: t, uView: [view[0], view[1], view[2] / FRAME.W], uGut: gut, uStop0: STOP0, uSettle: SETTLE, uYears: lives ? YEARS0 : 1e9, uOpen: open, uOpenR: oR, uOpenCell: [ot.col, ot.row], uWin: WIN,
    uHero: [hero.x, hero.y, Tn.tileW, Tn.tileH], uFree: free,
    uShA: opts.shadow ?? 1, uPlate: plate.map(v => v / (0.2126 * plate[0] + 0.7152 * plate[1] + 0.0722 * plate[2])), uPaper: pLum * 0.93 }, { target: out });
}
