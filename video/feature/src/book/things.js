// things.js : the recurring things of the picture book, each one drawing function. Model sheets: sheets.js.
// Every function takes the book B first and draws at B's current depth and place. Colours are palette names.
// The car's side view is cut from the same profile as the photographed car (src/world/dims.js); its three-quarter
// view is that car seen through Shot K's camera (car_k.js) and drawn in Shot K's own frame coordinates, so at the
// home camera it sits exactly where the car under the lamp sits (the hand-over at the end of S01 and of the rewind).
import { smooth, ellipse, rect, rrect, limb, mix, EMBER } from './book.js';
import { CAR, PROFILE, DLO, PILLAR_B, WHEEL } from '../world/dims.js';
import { K } from './car_k.js';

// ------------------------------------------------------------------ the car
// One car (ruling 35): Shot K's dark five-door hatchback, in every view. It is a warm dark, deep umber-grey, never
// pale: `flank` is the side the low sun reaches, `face` what is turned from it (the nose: one plane of shade with
// nothing drawn on it: no lamp, no grille, no plate, so nothing can be read as a face, ruling 24), `top` the little
// that takes the sky (the roof's edge, the bonnet's lip, the handles). Its features, which every view carries: two
// side windows with a body-colour B pillar and a thick rear pillar; glass lighter than the body (it holds the sky)
// with one cut step where the cabin shows; a line of sun along the shoulder; the sill and the arches in the car's
// own dark; an unlit clay tail lamp; five-spoke wheels whose pale discs are what you read first.
export const CAR_SUN = { flank: mix('taupe', 'umber', 0.26), top: mix('stone', 'dove', 0.3), face: mix('taupe', 'umber', 0.7), glass: mix('stone', 'peach', 0.3), glint: 'peach', shine: 'cream', lens: mix('taupe', 'umber', 0.5), tyre: 'umber', rim: mix('dove', 'stone', 0.35), cut: 'umber' };
export const CAR_DUSK = { flank: mix('taupe', 'umber', 0.58), top: mix('stone', 'taupe', 0.35), face: mix('taupe', 'umber', 0.9), glass: mix('taupe', 'stone', 0.42), glint: 'peach', shine: 'peach', lens: mix('taupe', 'umber', 0.7), tyre: 'umber', rim: mix('stone', 'taupe', 0.4), cut: 'umber' };

function wheel(B, cx, cy, rx, ry, T, { off = 0, seed = 1 } = {}) {          // a tyre, a rim, five spokes, a cap: square on (the side view)
  B.fill(ellipse(cx, cy, rx, ry), T.tyre, { seed, brush: 0.5, gap: false });
  const hx = cx - off, R = [rx * 0.7, ry * 0.7];
  B.fill(ellipse(hx, cy, R[0], R[1]), T.rim, { seed: seed + 1, edge: 0.6, brush: 0 });
  for (let k = 0; k < 5; k++) {                                              // the gaps between the spokes, as dark petals
    const a = -Math.PI / 2 + (k + 0.5) * Math.PI * 2 / 5;
    B.fill(ellipse(hx + R[0] * 0.56 * Math.cos(a), cy + R[1] * 0.56 * Math.sin(a), R[0] * 0.25, R[1] * 0.25, 0, 14), T.tyre, { edge: 0.3, alpha: 0.78, seed: seed + 2 + k, brush: 0 });
  }
  B.fill(ellipse(hx, cy, R[0] * 0.15, R[1] * 0.15, 0, 12), T.tyre, { edge: 0, brush: 0 });
}

// Three-quarter front, nose to the right, from 0.75 m up: Shot K's view. Coordinates are Shot K's frame pixels.
// Nothing here is drawn by eye: car_k.js is the photographed car's own body (dims.js, glsl.js) seen through Shot
// K's camera (tools/trace_car.py), so the silhouette, the glass and the stance are Shot K's to the pixel, and the
// wheels are the true ellipses of that view (a circle on the car, projected), tread and all. CARQ is that data,
// for a scene that must put something behind the glass or on the body: CARQ.glass [rear, front], CARQ.screen,
// CARQ.body, CARQ.wheels[i].wall, CARQ.contact (where the near tyres meet the road).
export const CARQ = K;
const lowered = (P, dy) => P.map(([x, y]) => [x, y + dy]);
// glints 0..1: how much of the drawn light is there (the shoulder, roof and lip lines, the slashes in the glass):
// the hand-over holds them back until the flank has arrived. ground false: no dark under it (when a scene throws
// its own shadow). detail: the two lines a close view asks for (carCorner).
export function carQuarter(B, { tones: T = CAR_SUN, detail = false, seed = 11, ground = true, glints = 1 } = {}) {
  const shine = T.shine ?? T.glint, cut = T.cut ?? 'umber';
  if (ground) B.shadow(smooth([[664, 600], [760, 590], [1000, 598], [1296, 602], [1344, 612], [1300, 628], [1060, 641], [990, 634], [780, 624], [700, 618]], 2), { alpha: 0.8, seed: seed + 40 });   // what it stands on: its own dark
  K.far.forEach((f, i) => B.fill(f, T.tyre, { seed: seed + 30 + i, brush: 0 }));          // the far wheels, under the sill
  B.fill(K.body, T.flank, { seed, grain: 0.02 });
  B.inside(K.body, { seed }, () => {
    B.fill(K.bonnet, T.bonnet ?? mix(T.flank, T.top, 0.5), { seed: seed + 2, grain: 0.02, gap: false });   // the bonnet's crown, which takes the sky
    B.fill(K.face, T.face, { seed: seed + 1, grain: 0.02, gap: false });                 // the nose, turned from the sun: one plane, and nothing on it
    B.fill(K.under, 'umber', { seed: seed + 3, alpha: 0.5, edge: 0.8 });                 // the sill turns under: the car's own dark
    K.wheels.forEach((w, i) => B.fill(w.arch, mix(T.tyre, T.flank, 0.12), { seed: seed + 4 + i, brush: 0 }));
    B.fill(K.tail, 'clay', { seed: seed + 32, edge: 0.4, brush: 0 });                    // the tail lamp, unlit
    if (glints) B.line(lowered(K.roof.filter(p => p[0] > 742 && p[0] < 1088), 2.2), T.top, 3, { alpha: 0.9 * glints, seed: 2 });   // the sky on the roof's edge
    if (glints) B.line(lowered(K.lip, 2), T.top, 2.2, { alpha: 0.75 * glints, seed: 12 });                                          // and on the bonnet's lip
  });
  [...K.glass, K.screen].forEach((G, i) => {
    B.fill(G, i < 2 ? T.glass : mix(T.glass, T.top, 0.3), { seed: seed + 7 + i, grain: 0.03, brush: 0.6 });
    B.inside(G, { seed: seed + 7 + i }, () => {
      B.shade(G, 'umber', [0, 414, 0, 462], { a0: 0, a1: 0.34, seed: seed + 7 + i, steps: 1 });    // the cabin shows in the lower glass: one cut step
      if (glints) B.fill([[[796, 376], [812, 376], [782, 458], [766, 458]], [[914, 372], [944, 372], [908, 458], [878, 458]], [[1084, 380], [1110, 380], [1160, 474], [1130, 474]]][i], shine, { alpha: 0.34 * glints, edge: 0.5 });   // the sky in the glass: one slash
    });
  });
  B.fill(K.mirror, T.face, { seed: seed + 12, edge: 0.5, brush: 0 });                     // the mirror
  B.line([[K.mirror[2][0], K.mirror[2][1] - 14], [K.mirror[7][0], K.mirror[7][1] - 3]], T.top, 1.8, { alpha: 0.7 * glints, edge: 0 });
  K.wheels.forEach((w, i) => {                                                            // the near wheels: true ellipses of this view
    B.fill(w.tyre, T.tyre, { seed: seed + 13 + 7 * i, brush: 0.5, gap: false });
    B.fill(w.rim, T.rim, { seed: seed + 14 + 7 * i, edge: 0.6, brush: 0 });
    w.petals.forEach((p, k) => B.fill(p, T.tyre, { edge: 0.3, alpha: 0.8, seed: seed + 15 + k, brush: 0 }));
    B.fill(w.cap, T.tyre, { edge: 0, brush: 0 });
  });
  if (glints) B.inside(K.body, { seed }, () => B.line(K.shoulder, T.glint, 2.2, { alpha: 0.85 * glints, seed: 3 }));   // the sun along the shoulder
  K.cuts.forEach((c, i) => B.line(c, cut, 1.4, { alpha: 0.7, seed: 4 + i }));              // door cuts: the Xerox line
  K.handles.forEach(h => B.line(h, T.top, 2.4, { alpha: 0.6 }));
  if (detail) {                                                                          // for the front corner, where the nose fills the frame: still no face
    B.line([[1112, 449], [1150, 455], [1186, 458]], cut, 1.6, { alpha: 0.6, seed: 8 });        // a wiper
    B.line([[1108, 549], [1200, 553], [1316, 549]], T.flank, 1.4, { alpha: 0.55, seed: 9 });   // the bumper's one crease
  }
}
// The front corner is the three-quarter view seen closer: place it and scale it. carCorner(B, o) draws the nose
// about (1180, 500) at 2.7 times, with the detail a close view asks for. No shot goes closer than this (ruling 23).
export function carCorner(B, o = {}) { B.place(960 - 1180 * 2.7, 430 - 500 * 2.7, { sx: 2.7 }, () => carQuarter(B, { ...o, detail: true })); }

// Side view, nose to the right. Units: metres, origin on the ground under the middle of the car, y up is negative.
const sidePts = P => P.map(([u, y]) => [CAR.L / 2 - u, -y]);
const SIDE = { body: sidePts(PROFILE.filter((_, i) => i % 2 === 0)), dlo: sidePts(DLO), r: WHEEL / 2 };
export function carSide(B, { tones: T = CAR_SUN, seed = 21, glints = 1 } = {}) {
  const r = SIDE.r, xf = CAR.xFront, xr = CAR.xRear, xb = CAR.L / 2 - PILLAR_B, shine = T.shine ?? T.glint, cut = T.cut ?? 'umber', X = u => CAR.L / 2 - u;
  const edge = (x0, x1, dy) => SIDE.body.filter(p => p[1] < -0.6 && p[0] > x0 && p[0] < x1).sort((a, b) => a[0] - b[0]).map(p => [p[0], p[1] + dy]);
  B.fill(SIDE.body, T.flank, { seed, grain: 0 });
  B.inside(SIDE.body, { seed }, () => {
    B.shade(SIDE.body, 'umber', [0, -0.5, 0, -0.06], { a0: 0, a1: 0.5, seed, steps: 1 });                         // the sill turns under: the car's own dark
    B.fill(ellipse(xf, -r, r * 1.2), mix(T.tyre, T.flank, 0.12), { seed: seed + 3, brush: 0 }); B.fill(ellipse(xr, -r, r * 1.2), mix(T.tyre, T.flank, 0.12), { seed: seed + 4, brush: 0 });
    B.fill(smooth([[X(3.70), -1.00], [X(3.90), -0.97], [X(3.93), -0.78], [X(3.76), -0.82]], 1), 'clay', { edge: 0.4, seed: seed + 7, brush: 0 });   // tail lamp, unlit
    if (glints) B.line(edge(-1.62, 0.5, 0.014), T.top, 3, { alpha: 0.9 * glints, seed: 2 });                      // the sky on the roof's edge
    if (glints) B.line(edge(1.0, 1.98, 0.012), T.top, 2.2, { alpha: 0.75 * glints, seed: 12 });                   // and on the bonnet's lip
  });
  [[X(DLO.reduce((m, p) => Math.max(m, p[0]), 0)) - 0.1, xb - 0.05], [xb + 0.05, X(1.0)]].forEach(([x0, x1], i) => B.inside(rect(x0, -1.6, x1 - x0, 1), { edge: 0 }, () => {   // two windows; the B pillar is the body
    B.fill(SIDE.dlo, T.glass, { seed: seed + 5, grain: 0, brush: 0.6 });
    B.inside(SIDE.dlo, { seed: seed + 5 }, () => {
      B.shade(SIDE.dlo, 'umber', [0, -1.2, 0, -0.93], { a0: 0, a1: 0.34, seed: seed + 5 + i, steps: 1 });         // the cabin shows in the lower glass
      if (glints) B.fill(i ? [[0.26, -1.5], [0.48, -1.5], [0.16, -0.9], [-0.06, -0.9]] : [[-0.82, -1.5], [-0.70, -1.5], [-1.0, -0.9], [-1.12, -0.9]], shine, { alpha: 0.34 * glints, edge: 0.4 });
    });
  }));
  B.fill(ellipse(X(1.335), -1.005, 0.095, 0.062, -0.1, 16), T.face, { edge: 0.3, brush: 0 });                      // the mirror
  wheel(B, xf, -r, r, r, T, { seed: seed + 8 }); wheel(B, xr, -r, r, r, T, { seed: seed + 15 });
  if (glints) B.inside(SIDE.body, { seed }, () => B.line([0.62, 1.4, 2.4, 3.2, 3.98].map(u => [X(u), -(0.79 + 0.016 * u)]), T.glint, 2.2, { alpha: 0.85 * glints, seed: 3 }));   // the sun along the shoulder
  B.line([[xb, -0.95], [xb - 0.01, -0.25]], cut, 1.4, { alpha: 0.7, seed: 4 });
  B.line([[X(1.20), -0.95], [X(1.16), -0.62], [X(1.20), -0.42], [X(1.36), -0.26]], cut, 1.4, { alpha: 0.7, seed: 5 });
  B.line([[X(3.40), -1.02], [X(3.44), -0.80], [X(3.30), -0.70], [X(3.12), -0.66]], cut, 1.4, { alpha: 0.7, seed: 6 });
  [PILLAR_B - 0.33, PILLAR_B + 0.74].forEach(u => B.line([[X(u), -(0.875 + 0.016 * u)], [X(u + 0.17), -(0.875 + 0.016 * u)]], T.top, 2.4, { alpha: 0.6 }));
}

// From above, nose to the right. Metres, origin at the middle of the car. The same parts: body, bonnet (which
// takes the sky), the ring of glass round the roof with its four pillars, the two lamps, the mirrors.
export function carTop(B, { tones: T = CAR_SUN, seed = 31 } = {}) {
  const L = CAR.L / 2, W = CAR.halfW;
  const body = smooth([[-L, -W * 0.72], [-L + 0.25, -W], [0.9, -W], [L - 0.35, -W * 0.9], [L, -W * 0.5], [L, W * 0.5], [L - 0.35, W * 0.9], [0.9, W], [-L + 0.25, W], [-L, W * 0.72]], 3);
  [-1, 1].forEach(s => { B.line([[0.62, s * W], [0.58, s * (W + 0.06)]], T.flank, 4, { alpha: 1, edge: 0 }); B.fill(ellipse(0.55, s * (W + 0.09), 0.11, 0.07, s * 0.5, 14), T.face, { edge: 0.3, brush: 0 }); });
  B.fill(body, T.flank, { seed, grain: 0 });
  B.inside(body, { seed }, () => B.shade(body, 'umber', [0, W * 0.45, 0, W * 1.1], { a0: 0, a1: 0.26, seed, steps: 1 }));   // the far side, turned from the sun
  B.fill(smooth([[0.66, -W * 0.82], [1.86, -W * 0.74], [2.0, 0], [1.86, W * 0.74], [0.66, W * 0.82], [0.8, 0]], 3), mix(T.flank, T.top, 0.3), { seed: seed + 1, grain: 0 });   // bonnet
  const glass = smooth([[-1.86, -W * 0.7], [-1.5, -W * 0.8], [0.5, -W * 0.82], [0.74, -W * 0.7], [0.82, 0], [0.74, W * 0.7], [0.5, W * 0.82], [-1.5, W * 0.8], [-1.86, W * 0.7], [-1.92, 0]], 2);
  B.fill(glass, T.glass, { seed: seed + 2, brush: 0.5 });
  B.inside(glass, { seed: seed + 2 }, () => {
    B.fill([[0.5, -W * 0.2], [0.82, -W * 0.5], [0.82, -W * 0.25], [0.5, W * 0.05]], T.glint, { alpha: 0.2, edge: 0.4 });           // the sky in the screen
    [[0.16, 0.62], [-1.36, -1.72]].forEach(([a, b]) => [-1, 1].forEach(s => B.fill([[a, s * W * 0.6], [b, s * W * 0.95], [b - 0.09, s * W * 0.95], [a - 0.09, s * W * 0.6]], T.flank, { edge: 0.3, brush: 0 })));   // A and C pillars
    [-1, 1].forEach(s => B.fill(rect(-0.5, s * W * 0.78 - 0.1, 0.09, 0.2), T.flank, { edge: 0.3, brush: 0 }));               // B pillars
  });
  B.fill(smooth([[-1.36, -W * 0.66], [0.14, -W * 0.68], [0.2, 0], [0.14, W * 0.68], [-1.36, W * 0.66], [-1.42, 0]], 3), T.flank, { seed: seed + 3, grain: 0 });      // roof
  B.line([[1.32, -W * 0.72], [1.38, 0], [1.32, W * 0.72]], 'umber', 1.1, { alpha: 0.35 });
  B.line([[0.72, -W * 0.84], [0.66, -W * 0.5]], 'umber', 1.2, { alpha: 0.5 }); B.line([[0.72, W * 0.84], [0.66, W * 0.5]], 'umber', 1.2, { alpha: 0.5 });
  [-1, 1].forEach(s => {
    B.fill([[-L + 0.02, s * W * 0.74], [-L + 0.12, s * W * 0.8], [-L + 0.1, s * W * 0.4], [-L + 0.02, s * W * 0.4]], 'clay', { edge: 0.3, brush: 0 });
  });
}

// ------------------------------------------------------------------ the kerb and the street (Shot K's frame)
// The kerb line of Shot K: it climbs a little to the left. Everything on the street stands on these lines.
export const kerbY = x => 551 + 0.036 * x, hedgeY = x => 524 + 0.030 * x;
// sky: paper, a wash of the key toward the horizon, two thin bars of cloud. Depth 0.
export function sky(B, { warm = 0.75, bars = true, horizon = 470 } = {}) {
  B.shade(rect(-200, -200, 2400, 1300), 'peach', [0, horizon - 400, 0, horizon + 60], { a0: 0, a1: warm, op: 'source-over', edge: 0, steps: 3, seed: 1 });   // three cut bands, warmest at the horizon
  if (bars) {
    B.fill(smooth([[1180, 250], [1500, 240], [1960, 246], [1960, 258], [1500, 256], [1240, 262]], 3), 'rose', { alpha: 0.32, seed: 2, cast: false });
    B.fill(smooth([[-40, 322], [260, 314], [640, 320], [660, 330], [300, 331], [-40, 336]], 3), 'cream', { alpha: 0.6, seed: 3, cast: false });
  }
}
// birds: three or four small birds, late in the day, crossing slowly. Two strokes each. Depth 0.2 or so.
export function birds(B, t, { x = 1250, y = 150, n = 4, seed = 7 } = {}) {
  const h = B.ctx.math.hash1;
  for (let i = 0; i < n; i++) {
    const bx = x + 150 * i * (0.6 + 0.6 * h(seed + i)) - 16 * t, by = y + 70 * h(seed + 10 + i) - 14 * i + 5 * Math.sin(t * 0.7 + i), s = 9 + 5 * h(seed + 20 + i), f = 0.45 + 0.4 * Math.sin(t * 5.2 + i * 2.1);
    B.line([[bx - s, by - s * f], [bx - s * 0.4, by - s * f * 0.9], [bx, by], [bx + s * 0.4, by - s * f * 0.9], [bx + s, by - s * f]], 'taupe', 1.8, { alpha: 0.8, edge: 0 });
  }
}
// backdrop: the far side of the street. A low hill, a row of trees on thin trunks, two roofs. Depth about 0.45.
export function backdrop(B, { seed = 3, x0 = -300, x1 = 2300, base = 500, haze = 0.5 } = {}) {
  const rnd = B.ctx.math.mulberry32(seed);
  B.haze(haze + 0.22, 'paper', () => B.fill(smooth([[x0, base + 60], [x0, base - 50], [x0 + 500, base - 78], [x0 + 1100, base - 40], [x0 + 1700, base - 86], [x1, base - 46], [x1, base + 60]], 3), 'clay', { seed: 9 }));
  B.haze(haze, 'paper', () => {
    for (let x = x0 + 40; x < x1; x += 58 + 120 * rnd()) {
      const h = 120 + 150 * rnd(), w = 34 + 30 * rnd(), kind = rnd();
      if (kind < 0.16) {                                                     // a roof with a chimney
        B.fill([[x - 60, base], [x - 60, base - 70], [x, base - 112], [x + 60, base - 70], [x + 60, base]], 'stone', { seed: x | 0 });
        B.fill(rect(x + 22, base - 122, 14, 40), 'stone', { seed: 1 + x | 0 });
      } else {
        B.fill([[x - 2.5, base], [x - 1.5, base - h * 0.7], [x + 1.5, base - h * 0.7], [x + 2.5, base]], 'taupe', { edge: 0.4 });
        B.fill(kind < 0.6 ? ellipse(x, base - h * 0.74, w, h * 0.36, 0, 28) : smooth([[x, base - h * 1.12], [x + w * 0.8, base - h * 0.5], [x, base - h * 0.42], [x - w * 0.8, base - h * 0.5]], 3), kind < 0.6 ? 'clay' : mix('clay', 'taupe', 0.4), { seed: x | 0 });
      }
    }
  });
}
// ground: hedge, pavement, kerb, road, across the whole width. Depth 1. hedge false: open street.
export function ground(B, { hedge = true, x0 = -400, x1 = 2400, road = mix('dove', 'stone', 0.5), pave = mix('paper', 'dove', 0.55) } = {}) {
  if (hedge) {
    const top = []; for (let x = x0; x <= x1; x += 46) top.push([x, hedgeY(x) - 78 - 9 * Math.sin(x * 0.045) - 6 * Math.sin(x * 0.013 + 1)]);
    const H = smooth([[x0, hedgeY(x0) + 6], ...top, [x1, hedgeY(x1) + 6]], 2);
    B.fill(H, 'clay', { seed: 4 });
    B.shade(H, 'umber', [0, 470, 0, 590], { a0: 0, a1: 0.46, seed: 4, steps: 1 });
  }
  B.fill([[x0, hedgeY(x0)], [x1, hedgeY(x1)], [x1, kerbY(x1)], [x0, kerbY(x0)]], pave, { seed: 5 });
  for (let x = x0 + 30; x < x1; x += 148) B.line([[x, hedgeY(x) + 2], [x - 16, kerbY(x - 16) - 2]], 'taupe', 1, { alpha: 0.28, seed: x | 0 });   // slab joints
  B.fill([[x0, kerbY(x0)], [x1, kerbY(x1)], [x1, 1000], [x0, 1000]], road, { seed: 6 });
  B.fill([[x0, kerbY(x0)], [x1, kerbY(x1)], [x1, kerbY(x1) + 9], [x0, kerbY(x0) + 9]], 'taupe', { seed: 7, alpha: 0.75, edge: 0.6 });               // the kerb's face, in shade
  B.line([[x0, kerbY(x0) - 1], [x1, kerbY(x1) - 1]], 'cream', 2.2, { alpha: 0.95, seed: 8 });                                                       // its top edge, in the sun
}
// lamp: the street lamp of Shot K, unlit by day: a column, an arm over the gutter, a head. Stands at x = 518.
export function lamp(B, { x = 518, seed = 41, lit = false } = {}) {
  const y = kerbY(x) - 14, iron = mix('taupe', 'umber', 0.55);                 // cast iron against the sky: an umber dark
  B.fill([[x - 5.5, y], [x - 4, 40], [x + 4, 40], [x + 5.5, y]], iron, { seed, edge: 0.5 });
  B.fill(rrect(x - 9, y - 96, 18, 98, 3), iron, { seed: seed + 1, edge: 0.5 });
  B.fill(smooth([[x + 4, 46], [x + 4, 24], [x - 20, 10], [x - 70, 8], [x - 70, 14], [x - 22, 17], [x - 4, 30], [x - 4, 46]], 2), iron, { seed: seed + 2, edge: 0.4 });
  B.fill(smooth([[x - 116, 12], [x - 100, 4], [x - 66, 6], [x - 64, 16], [x - 84, 24], [x - 112, 22]], 2), iron, { seed: seed + 3, edge: 0.4 });
  B.fill(smooth([[x - 110, 21], [x - 84, 23], [x - 88, 29], [x - 106, 28]], 2), lit ? 'cream' : 'dove', { edge: 0.3, cast: false });
}

// ------------------------------------------------------------------ the paper things
// tag: the price tag on its string. Origin at the eyelet; it hangs down 330. turn: its width factor (anim.turn),
// so the figure never faces us. The "price" is two dry strokes and a rule: a figure, never a readable one.
export function tag(B, { turn = 0.8, blank = false, paper = 'cream', back = mix('cream', 'peach', 0.55), string = 300, seed = 51, w = 104, h = 330 } = {}) {
  B.line([[0, 0], [0.5, -string * 0.5], [0, -string]], 'rose', 2, { alpha: 0.95, seed });
  B.place(0, 0, { sx: turn, sy: 1 }, () => {
    const P = [[-w + 30, -26], [w - 30, -26], [w, 8], [w, h - 26], [-w, h - 26], [-w, 8]];
    B.fill(P, paper, { seed });
    B.shade(P, 'peach', [-w * 0.2, 0, w * 1.6, 0], { a0: 0.0, a1: 0.6 * (1 - turn) + 0.2, seed, steps: 1 });       // it turns from the light: one cut step
    B.fill(ellipse(0, 0, 13, 13, 0, 20), back, { edge: 0.3, cast: false, brush: 0 }); B.fill(ellipse(0, 0, 5.5, 5.5, 0, 12), 'taupe', { edge: 0, cast: false });
    if (!blank) {
      const k = w / 104, q = h / 330, dab = (x, y, ww, hh, a, sd) => B.fill([[x * k, y * q], [(x + ww) * k, (y - 1.5) * q], [(x + ww + 1) * k, (y + hh) * q], [(x + 1) * k, (y + hh + 1.5) * q]], 'umber', { alpha: a, seed: sd, edge: 1.5, brush: 0 });
      // the price as it was (five thin dabs, struck through in rose) and as it is (four bolder ones): a figure, never a numeral
      [0, 1, 2, 3, 4].forEach(i => dab(-70 + 28 * i - (i > 1 ? 0 : 0), 90 - i * 0.8, 20, 15, 0.55, seed + 10 + i));
      B.line([[-80 * k, 107 * q], [78 * k, 87 * q]], 'rose', 3.4, { alpha: 0.95, seed: seed + 6 });
      [0, 1, 2, 3].forEach(i => dab(-70 + 31 * i, 124 - i * 0.8, 23, 27, 0.85, seed + 20 + i));
      [[204, 66, 0.5], [224, 30, 0.38], [244, 52, 0.38]].forEach(([y, x1, a], i) => B.line([[-68 * k, y * q], [x1 * k, (y - 1) * q]], 'umber', 1.5, { alpha: a, seed: seed + 3 + i }));
    }
  });
}
// folder: the service folder, seen from above, 440 by 300, origin at the spine's near end; the cover hinges on
// the spine (x = 0). open 0..1 lifts the cover (0.5 stands upright, 1 lies flat to the left); page 0..1 turns
// one leaf after it (anim.lag). Lay it on a bonnet with B.place(x, y, { rot, sy: 0.5 }).
const FOLDER = mix('cream', 'dove', 0.38);                                   // tokens.objects.folderPaper: cream of low saturation, never manila
export function folder(B, { open = 0, page = 0, seed = 61, w = 440, h = 300, rise = 0.6 } = {}) {
  const leaf = (u, colour, sd, marks) => {                                   // a leaf turned by u about the spine, in the folder's plane
    const a = u * Math.PI, c = Math.cos(a), s = Math.sin(a), P = [[0, 0], [w * c, -w * s * rise], [w * c, -h - w * s * rise], [0, -h]];
    B.fill(P, colour, { seed: sd });
    if (s > 0.02) B.shade(P, 'taupe', [0, 0, w * c || 1, 0], { a0: 0.34 * s, a1: 0.05, seed: sd, steps: 1 });
    if (marks && Math.abs(c) > 0.2) B.place(0, 0, { sx: c, sy: 1 }, () => marks(-s * rise * w));
  };
  B.fill([[-6, 6], [w + 8, 6], [w + 8, -h - 4], [-6, -h - 4]], mix(FOLDER, 'stone', 0.25), { seed });                      // the back board
  B.fill([[4, 0], [w - 2, 0], [w - 2, -h + 4], [4, -h + 4]], 'cream', { seed: seed + 1, edge: 0.6 });                      // the pages
  const lines = (x0, dy, sd) => { for (let i = 0; i < 9; i++) { const y = -h + 46 + i * 24 + dy; B.line([[x0, y], [x0 + 46, y]], 'umber', 2, { alpha: 0.5, seed: sd + i }); B.line([[x0 + 70, y], [x0 + 150 + 60 * B.ctx.math.hash1(sd + i), y]], 'umber', 1.3, { alpha: 0.32, seed: sd + 20 + i }); } };
  if (open > 0.3) { lines(60, 0, 3); B.line(ellipse(340, -76, 34, 34, 0, 24), 'rose', 2.4, { alpha: 0.6, closed: true }); B.line([[318, -76], [362, -76]], 'rose', 2, { alpha: 0.5 }); }
  if (page > 0.01) leaf(page, 'cream', seed + 2, null);
  leaf(open, FOLDER, seed + 3, open < 0.3 ? () => {                                                                       // the cover's label
    B.fill(rect(40, -h + 36, 190, 70), 'cream', { seed: seed + 4, edge: 0.6 });
    B.line([[60, -h + 60], [206, -h + 60]], 'umber', 1.6, { alpha: 0.5 }); B.line([[60, -h + 82], [160, -h + 82]], 'umber', 1.3, { alpha: 0.32 });
  } : null);
}
// card: the mechanic's card, 190 by 112 about its centre. The one word of the first telling's objects.
export function card(B, { seed = 71, word = 'MECHANIC' } = {}) {
  const P = rrect(-95, -56, 190, 112, 4);
  B.fill(P, 'cream', { seed, edge: 0.5 });
  B.text(word, 0, 2, { size: 23, weight: 500, tracking: 0.12, colour: 'umber', alpha: 0.88 });
}
// keys: a car key (a fat fob with one button) and a plain door key with a blank paper tag between them, on a ring,
// hung from a string that leaves the top of frame. Origin where the string meets the ring. a: the swing of the
// whole (anim.swing); b: the tag's swing, a little late; c: the keys'. The tag is the object reused at S10.
export function keys(B, { a = 0, b = 0, c = 0, string = 420, ink = 'umber', paper = 'cream', seed = 81 } = {}) {
  B.line([[Math.sin(a) * -string, -string], [0, 0]], 'clay', 3, { alpha: 0.95, seed, edge: 0 });
  B.place(0, 0, { rot: a }, () => {
    const blade = (len, sd, teeth) => B.fill(teeth ? [[-8, 50], [8, 50], [8, len - 10], [0, len], [-8, len - 10], [-8, len - 30], [-15, len - 36], [-15, len - 52], [-8, len - 58], [-8, len - 74], [-14, len - 80], [-14, len - 92], [-8, len - 98]]
      : [[-9, 50], [9, 50], [9, len - 12], [3, len], [-9, len]], ink, { seed: sd, edge: 0.4, brush: 0 });
    B.place(0, 46, { rot: b - 0.24 }, () => {                                // the blank tag, clear of the keys, on its own short string
      B.line([[0, 0], [-2, 40]], 'rose', 1.8, { alpha: 0.9, edge: 0 });
      const P = [[-50, 54], [-22, 34], [22, 34], [50, 54], [50, 250], [-50, 250]];
      B.fill(P, paper, { seed: seed + 5, grain: Math.PI / 2 }); B.shade(P, 'peach', [-10, 0, 80, 0], { a0: 0, a1: 0.3, seed: seed + 5, steps: 1 });
      B.fill(ellipse(0, 52, 8.5, 8.5, 0, 16), 'rose', { edge: 0.3, cast: false, brush: 0 }); B.fill(ellipse(0, 52, 3.6, 3.6, 0, 10), ink, { edge: 0, alpha: 0.8, cast: false });
    });
    B.place(0, 46, { rot: 0.44 + c }, () => {                                // the car key: a fat fob, one button, a plain blade
      B.fill(rrect(-31, 0, 62, 92, [16, 16, 24, 24]), ink, { seed: seed + 1, brush: 0 }); B.fill(ellipse(0, 12, 8, 6, 0, 14), paper, { edge: 0.2, cast: false, alpha: 0.92, brush: 0 });
      B.fill(ellipse(0, 56, 13, 13, 0, 20), 'taupe', { edge: 0.3, cast: false, brush: 0 }); B.place(0, 30, {}, () => blade(196, seed + 2, false));
    });
    B.place(0, 46, { rot: 0.12 + c * 0.6 }, () => {                        // the door key: a round head, cut teeth
      B.fill(ellipse(0, 28, 25, 25, 0, 28), ink, { seed: seed + 3, brush: 0 }); B.fill(ellipse(0, 16, 8, 7, 0, 14), paper, { edge: 0.2, cast: false, alpha: 0.92, brush: 0 }); blade(170, seed + 4, true);
    });
    B.line(ellipse(0, 24, 25, 25, 0, 30), ink, 4.2, { closed: true, alpha: 1, edge: 0.3 });   // the ring
  });
}

// ------------------------------------------------------------------ home
// house: the front of the house, 760 wide, standing on y = 0 about x = 0. One window lit. dusk true: the walls
// are in shade and the window is the light. onWall: a function that paints on the wall (a shadow cast on it).
export function house(B, { lit = true, dusk = true, seed = 91, onWall = null, ember: coal = null, heat = 1 } = {}) {
  const wall = dusk ? mix('dove', 'stone', 0.55) : mix('cream', 'dove', 0.3), roof = dusk ? mix('clay', 'taupe', 0.45) : 'clay';
  B.fill(rect(-250, -372, 44, 90), wall, { seed: seed + 8 }); B.fill(rect(-256, -380, 56, 12), roof, { seed: seed + 9, edge: 0.5 });      // chimneys
  B.fill(rect(206, -372, 44, 90), wall, { seed: seed + 10 }); B.fill(rect(200, -380, 56, 12), roof, { seed: seed + 11, edge: 0.5 });
  const R = [[-400, -232], [-330, -330], [330, -330], [400, -232]];
  B.fill(R, roof, { seed, grain: 0 }); B.shade(R, 'umber', [0, -330, 0, -225], { a0: 0.05, a1: 0.32, seed, steps: 1 });
  for (let i = 1; i < 4; i++) B.line([[-392 + 17.5 * i, -232 - 24.5 * i], [392 - 17.5 * i, -232 - 24.5 * i]], 'umber', 1, { alpha: 0.22, seed: i });   // courses of tile, inside the roof
  const Wl = rect(-380, -232, 760, 232);
  B.fill(Wl, wall, { seed: seed + 1, grain: 0 }); B.shadow([[-380, -234], [380, -234], [380, -206], [-380, -204]], { seed: seed + 12, alpha: 0.5 });   // the eaves' shadow, cast
  if (onWall) B.inside(Wl, { seed: seed + 1 }, onWall);                                         // what falls on the wall (a tree's shadow), under the windows and the door
  const win = (x, on) => {
    const P = rect(x - 58, -176, 116, 118);
    B.fill(rect(x - 68, -186, 136, 138), 'cream', { seed: seed + 2 + x, edge: 0.6, alpha: dusk ? 0.75 : 1 });
    B.fill(P, on && !coal ? 'peach' : 'taupe', { seed: seed + 3 + x, edge: 0.4 });
    if (on && coal) ember(B, [x - 58, -176, 116, 118], coal, { heat, seed: seed + 7 });                                                  // the lit window gone to a coal (ruling 38)
    else if (on) B.fill(rrect(x - 44, -164, 88, 94, 10), mix('cream', 'peach', 0.3), { seed: seed + 7, edge: 1.2, brush: 0.6, gap: false });   // the lamp inside: one lighter shape, not a glow
    else B.fill([[x - 58, -176], [x + 2, -176], [x - 58, -100]], 'dove', { alpha: 0.2, edge: 0.3 });
    [[x, -176, x, -58], [x - 58, -117, x + 58, -117]].forEach(([a, b, c, d]) => B.line([[a, b], [c, d]], on ? 'umber' : 'cream', 3.2, { alpha: on ? (coal ? 0.95 : 0.75) : 0.6, edge: 0.2 }));
    B.fill(rect(x - 74, -58, 148, 10), 'cream', { edge: 0.5, alpha: dusk ? 0.75 : 1 });
  };
  win(-208, lit || !!coal); win(208, false);
  B.fill(rect(-62, -196, 124, 196), 'cream', { seed: seed + 4, edge: 0.6, alpha: dusk ? 0.75 : 1 });                                      // the door, in rose
  const D = rect(-48, -182, 96, 182); B.fill(D, 'rose', { seed: seed + 5, edge: 0.5 }); B.shade(D, 'umber', [0, -182, 0, 0], { a0: 0.4, a1: 0.16, seed: seed + 5, steps: 1 });
  B.fill(rect(-32, -166, 64, 42), mix('rose', 'umber', 0.45), { edge: 0.4 }); B.fill(ellipse(32, -92, 4.5, 4.5, 0, 10), 'cream', { edge: 0 });
  B.fill(rect(-84, -8, 168, 12), 'cream', { seed: seed + 6, edge: 0.5, alpha: dusk ? 0.8 : 1 });                                         // the step
}
// ember (ruling 38): what is left of the lit window when an ending stops: a coal in its possibility's own hue, the one
// colour of a drawn frame that is not a paint. pane: [x, y, w, h], the window's glass. kind: 'fault' | 'accident' |
// 'other' (palette.js EMBER, the tokens' hues). Three flat shapes: the pane holding a last dull heat, the bed of the
// coal, and its heart at the token's own value (so that orange, green and amber are told apart at a tile 192 wide,
// where the heart is about 7 by 4 pixels). heat 1..0: the heart shrinks into the bed. Use it with B.end({ stop: 1 }),
// which takes every paint to umber and leaves this alone.
export function ember(B, [x, y, w, h], kind, { heat = 1, seed = 5 } = {}) {
  const hue = EMBER[kind] || kind, q = (u, v) => [x + w * u, y + h * v];
  B.fill(rect(x, y, w, h), mix(hue, '#000000', 0.8), { seed, edge: 0.4, brush: 0, cast: false });                       // the glass keeps a last dull heat
  const k = 0.6 + 0.4 * heat;
  B.fill(smooth([q(0.06, 1), q(0.06, 1 - 0.34 * k), q(0.3, 1 - 0.56 * k), q(0.62, 1 - 0.5 * k), q(0.94, 1 - 0.3 * k), q(0.94, 1)], 2), mix(hue, '#000000', 0.3), { seed: seed + 1, edge: 0.8, brush: 0, cast: false });   // the bed of the coal
  B.fill(smooth([q(0.16, 1), q(0.18, 1 - 0.2 * k), q(0.4, 1 - 0.36 * k), q(0.66, 1 - 0.3 * k), q(0.84, 1 - 0.16 * k), q(0.84, 1)], 2), hue, { seed: seed + 2, edge: 0.6, brush: 0, cast: false });                   // its heart, at the token's value
}
// What walking spared you (ruling 38, the opened dark tile): the same car, drawn as simply, in two misfortunes.
// Both are in carSide's metres (nose to +x, y up negative, the ground at 0) and are drawn with it in one B.place.
// bonnetUp: the bonnet standing open on its stay. Draw it after carSide. open 0..1.
export function bonnetUp(B, { tones: T = CAR_DUSK, open = 1, seed = 131, steam = 1, t = 0 } = {}) {
  const hx = CAR.L / 2 - 1.04, hy = -0.955, a = 0.2 + 0.86 * open, len = 0.98, c = Math.cos(a), s = Math.sin(a), tip = [hx + len * c, hy - len * s];
  const nx = s, ny = c, th = 0.13;                                                                                                      // the panel's thickness, across it
  B.fill(smooth([[hx - 0.03, hy + 0.02], [hx - 0.03, hy + 0.02], tip, tip, [tip[0] + 0.05 * nx, tip[1] + 0.05 * ny], [hx + 0.55 * len * c + th * nx, hy - 0.55 * len * s + th * ny], [hx + 0.06, hy + 0.12], [hx + 0.06, hy + 0.12]], 2), T.face, { seed, edge: 0.5, brush: 0 });   // the panel, its underside to us: the car's own dark against the wall
  B.line([[hx, hy], tip], T.top, 2.2, { alpha: 0.7, seed });                                                                           // its edge takes what light there is
  B.line([[CAR.L / 2 - 0.3, -0.80], [hx + 0.62 * len * c, hy - 0.62 * len * s + 0.03]], T.cut ?? 'umber', 1.6, { alpha: 0.9, seed: seed + 1 });   // the stay
  if (steam) [[0.5, -1.25, 0.2], [0.62, -1.62, 0.27], [0.5, -2.05, 0.34]].forEach(([dx, y, r], i) =>                                  // what comes off the engine: three flat puffs, drifting
    B.fill(ellipse(hx + dx + 0.05 * Math.sin(t * 0.9 + i * 1.7), y - 0.04 * Math.sin(t * 0.6 + i), r * 1.25, r, 0.2, 20), 'paper', { alpha: 0.42 * steam * (1 - 0.22 * i), edge: 1.2, seed: seed + 5 + i, cast: false }));
  B.fill([[hx + 0.02, hy + 0.02], [CAR.L / 2 - 0.12, -0.80], [CAR.L / 2 - 0.12, -0.74], [hx + 0.02, hy + 0.09]], 'umber', { seed: seed + 2, edge: 0.4, brush: 0, alpha: 0.9 });   // the open bay
}
// towHook: the truck is out of frame to the right; its boom, its cable and its hook are what we see, and the car
// hangs from the hook by its nose. Wrap carSide in towed() so that it tilts about its rear wheels.
export const TOW = { tilt: -0.15 };
export function towed(B, fn, { tilt = TOW.tilt } = {}) { B.place(CAR.xRear, 0, { rot: tilt }, () => B.place(-CAR.xRear, 0, {}, fn)); }
export function towHook(B, { seed = 141, tilt = TOW.tilt } = {}) {
  const nx = CAR.xRear + (CAR.L / 2 - 0.1 - CAR.xRear) * Math.cos(tilt) + 0.3 * Math.sin(tilt), ny = (CAR.L / 2 - 0.1 - CAR.xRear) * Math.sin(tilt) - 0.3 * Math.cos(tilt);   // the towing eye under the lifted nose
  const top = [nx + 0.5, -2.3];
  B.fill([[top[0] - 0.06, top[1] - 0.04], [9, -3.3], [9, -3.06], [top[0] + 0.02, top[1] + 0.1]], 'umber', { seed, edge: 0.6, brush: 0.5 });     // the boom
  B.line([[top[0] + 1.1, top[1] - 0.14], [9, -1.9]], 'umber', 5, { alpha: 1, edge: 0.3 });                                                          // and its ram
  B.fill(ellipse(top[0], top[1] + 0.02, 0.11, 0.11, 0, 16), 'umber', { seed: seed + 1, edge: 0.3, brush: 0 });                                    // its sheave
  B.line([[top[0], top[1]], [nx + 0.06, ny - 0.2]], 'umber', 3.2, { alpha: 1, edge: 0.2 });                                                        // the cable, taut
  B.line(ellipse(nx + 0.02, ny - 0.1, 0.08, 0.11, 0, 12, -0.4, Math.PI + 0.9), 'umber', 4.4, { alpha: 1, edge: 0 });                                // the hook
}
// rain: long thin strokes, all on one slant, falling fast. A pure function of t. x0..x1, y0..y1: the box they fall in.
export function rain(B, t, { n = 150, x0 = -100, x1 = 2020, y0 = -60, y1 = 870, slant = -0.26, len = 64, speed = 1500, colour = 'dove', alpha = 0.34, seed = 3 } = {}) {
  const h = B.ctx.math.hash1, H = y1 - y0;
  for (let i = 0; i < n; i++) {
    const far = h(seed + i * 3 + 2), l = len * (0.45 + 0.75 * far), y = y0 + ((h(seed + i * 3 + 1) * H + speed * (0.6 + 0.5 * far) * t) % H), x = x0 + h(seed + i * 3) * (x1 - x0) + slant * (y - y0);
    B.line([[x, y], [x + slant * l, y + l]], colour, 0.9 + 1.1 * far, { alpha: alpha * (0.5 + 0.5 * far), edge: 0 });
  }
}

// tree: a street tree on a thin trunk, standing on y = 0. season: 'leaf', 'bare', 'blossom', 'evening'.
// The crown is three large lobes and a scatter of single leaves along its sunny side; the branches show through.
export function tree(B, { season = 'evening', h = 420, seed = 101, sway = 0 } = {}) {
  const rnd = B.ctx.math.mulberry32(seed), tips = [], sx = sway * 5;
  const crown = { leaf: ['clay', mix('clay', 'rose', 0.45), 'rose'], blossom: ['rose', mix('rose', 'cream', 0.5), 'cream'], evening: [mix('clay', 'taupe', 0.55), mix('clay', 'taupe', 0.25), 'clay'] }[season];
  if (crown) {
    [[-0.2, -0.86, 0.3, 0.22, -0.2], [0.2, -0.9, 0.3, 0.23, 0.25], [0, -1.02, 0.27, 0.2, 0]].forEach(([x, y, a, b, r], i) =>
      B.fill(ellipse(x * h + sx, y * h, a * h, b * h, r, 40), crown[i === 2 ? 1 : 0], { seed: seed + i, edge: 1.6 }));
  }
  B.fill([[-8, 0], [-4.5, -h * 0.52], [4.5, -h * 0.52], [8, 0]], mix('taupe', 'umber', 0.5), { seed, edge: 0.5 });
  const branch = (x, y, a, len, w, d) => {
    const x1 = x + Math.sin(a) * len + sx * (3 - d) * 0.3, y1 = y - Math.cos(a) * len;
    B.fill(limb(x, y, x1, y1, w, w * 0.6, 3), mix('taupe', 'umber', 0.5), { edge: 0.3, seed: seed + d });
    if (d > 0) { branch(x1, y1, a - 0.36 - 0.2 * rnd(), len * 0.7, w * 0.62, d - 1); branch(x1, y1, a + 0.33 + 0.2 * rnd(), len * 0.68, w * 0.62, d - 1); } else tips.push([x1, y1, a]);
  };
  branch(0, -h * 0.5, -0.52, h * 0.2, 4.5, 2); branch(0, -h * 0.5, 0.46, h * 0.21, 4.5, 2); branch(0, -h * 0.48, -0.03, h * 0.27, 4.5, 2);
  if (!crown) return;
  for (let i = 0; i < 26; i++) {                                              // single leaves: small exact ovals, all leaning the same way
    const a = rnd() * 6.283, r = Math.sqrt(rnd()), x = Math.cos(a) * r * 0.42 * h + sx, y = (-0.93 + Math.sin(a) * r * 0.27) * h;
    B.fill(ellipse(x, y, 0.034 * h, 0.017 * h, -0.6 + 0.3 * rnd(), 12), crown[2], { edge: 0.3, alpha: season === 'evening' ? 0.75 : 0.95, seed: seed + 30 + i });
  }
}

// ------------------------------------------------------------------ people, who are only ever their shadows
// figure: a person one unit tall, feet at the origin, drawn to be thrown as a shadow by B.cast and never shown.
// Proportions: seven and a half heads; chin 0.875, shoulders 0.81, hips 0.52, knees 0.265. pose: armR, armL and
// legR, legL are [upper, lower] angles in radians from hanging straight down (positive swings toward +x); lean;
// build (1 slight .. 1.2 broad); coat: half-width of the hem; hem: its height (0.36 a long coat, 0.47 a jacket);
// hat. "You" are slight, bare-headed, in a jacket and trousers (never a long coat: its hem reads as a skirt); the
// seller is broader, in a hat: two shadows, told apart at once.
export function figure(B, { armR = [0.16, 0.04], armL = [-0.16, -0.04], legR = [0.07, 0.03], legL = [-0.07, -0.03], lean = 0, build = 1, coat = 0.13, hem = 0.36, hat = 0 } = {}) {
  const b = build, sh = 0.112 * b, f = (pts, s) => B.fill(pts, 'umber', { seed: s, edge: 0.7, brush: 0 });
  B.place(0, 0, { rot: lean }, () => {
    [[-1, legL], [1, legR]].forEach(([side, [a, k]], i) => {
      const hx = side * 0.05 * b, hy = -0.5, kx = hx + Math.sin(a) * 0.245, ky = hy + Math.cos(a) * 0.245, ax = kx + Math.sin(k) * 0.235, ay = ky + Math.cos(k) * 0.235;
      f(limb(hx, hy, kx, ky, 0.052 * b, 0.037), 1 + i); f(limb(kx, ky, ax, ay, 0.037, 0.022), 3 + i);
      f(limb(ax - side * 0.008, ay + 0.012, ax + side * 0.052 + Math.sin(k) * 0.03, ay + 0.02, 0.02, 0.013), 5 + i);                       // the foot, turned out
    });
    const so = sh + 0.026 * b;                                                 // the shoulder's outer edge: the arm hangs from inside it, so the line runs unbroken into the sleeve
    f(smooth([[-0.03, -0.857], [0.03, -0.857], [sh * 0.62, -0.842], [so - 0.012, -0.812], [so, -0.77], [so - 0.006, -0.7], [0.09 * b, -0.61], [0.1 * b, -0.52], [coat, -hem], [coat, -hem], [-coat, -hem], [-coat, -hem], [-0.1 * b, -0.52], [-0.09 * b, -0.61], [-so + 0.006, -0.7], [-so, -0.77], [-so + 0.012, -0.812], [-sh * 0.62, -0.842]], 2), 7);
    f(limb(0, -0.885, 0, -0.83, 0.026), 8); f(ellipse(0, -0.937, 0.049, 0.063, 0, 24), 9);                                               // neck, head
    if (hat) { f(smooth([[-0.092, -0.972], [-0.05, -0.982], [0.05, -0.982], [0.092, -0.972], [0.088, -0.962], [-0.088, -0.962]], 1), 10); f(smooth([[-0.05, -0.975], [-0.046, -1.02], [0.046, -1.02], [0.05, -0.975]], 1), 11); }
    [[-1, armL], [1, armR]].forEach(([side, [a, e]], i) => {
      const sx = side * (so - 0.04 * b), sy = -0.782, ex = sx + Math.sin(a) * 0.165, ey = sy + Math.cos(a) * 0.165, hx = ex + Math.sin(e) * 0.15, hy = ey + Math.cos(e) * 0.15;
      f(ellipse(sx, sy, 0.04 * b, 0.04 * b, 0, 16), 18 + i);                                                                              // the shoulder, round
      f(limb(sx, sy, ex, ey, 0.039 * b, 0.028), 12 + i); f(limb(ex, ey, hx, hy, 0.028, 0.02), 14 + i);
      f(limb(hx, hy, hx + Math.sin(e) * 0.045, hy + Math.cos(e) * 0.045, 0.021, 0.014), 16 + i);                                          // the hand
    });
  });
}
// The two people of the film. Spread one into figure(): T.figure(B, { ...T.YOU, armR: [...] }).
export const YOU = { coat: 0.108, hem: 0.445 }, SELLER = { build: 1.18, coat: 0.115, hem: 0.47, hat: 1, legR: [0.1, 0.05], legL: [-0.1, -0.05] };
// A walking stride for the one who walks past: u is the phase (0..1 a full stride). Returns leg and arm angles.
export const walk = (u, amp = 1) => { const s = amp * Math.sin(u * 2 * Math.PI); return { legR: [0.36 * s, 0.36 * s - 0.3 * Math.max(0, -s) - 0.08 * amp], legL: [-0.36 * s, -0.36 * s - 0.3 * Math.max(0, s) - 0.08 * amp], armR: [-0.3 * s, -0.3 * s + 0.2 * amp], armL: [0.3 * s, 0.3 * s + 0.2 * amp] }; };
