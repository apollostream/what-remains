// bC_home.js : the picture of home, drawn (ruling 27; src/book/STYLE.md, after style frame 6). One picture for the
// door (S02.7a), the years (S02.7c) and every tile of the hundred endings (S10): the car at the kerb outside the
// front door, one window lit, a street tree, a low sun on the right, every shadow thrown long to the left.
//
//   drawHome(B, { phase, clock, cam, walker })   then the caller calls B.end()
//     phase   the years, in years. 0 is the dusk of the door; 0.125 leaves; 0.375 low snow light; 0.625 blossom;
//             0.875 the long evening; 1 the dusk again. It may run on for ever: the tree grows a little each year.
//     clock   seconds, for what is alive in the picture (the smoke, the crown's stir, what falls). A stopped tile
//             is this picture with its clock stopped.
//     walker  a function that paints on the road before the car is drawn (the one who walks past, in S10)
//     phaseOf a function clock -> phase, so that a puff of smoke knows whether the fire was lit when it left the pot
//     life    one household's years (S10, ruling 38): what changes and does not change back. { grow: [from, to] the
//             tree's size across the years, bike: the part of the years at which a child's bicycle is wheeled out
//             to stand by the door (or null), door: { at, to } the part at which the door is given a new coat of
//             paint and the paint (or null), man: whether a snowman is built }. Without it: the first telling's
//             years (the ball by the step, the tree a little taller each year). bike may also be { at, t0 } and
//             door { at, t0, to }: t0 is the clock second at which the act begins, and the act then runs by the
//             clock (the bicycle 1.6 s: the door opens, the front wheel comes out first, it is rolled to its
//             place with its wheels turning, leans, rocks once; the door closes. The paint 1.3 s: four strokes
//             from the top down, each wet for a second).
//     stop    'fault' | 'accident' | 'other': the ending stopped where it stood. The lit window is the kit's ember
//             (things.js ember); nothing of the lamp is left on the pavement or the car. The caller ends with
//             B.end({ stop: 1 }) and holds the clock.
//     spared  'bonnet': what walking spared you (the opened tile): the same car with its bonnet up, in the rain.
//     rain    0..1 how hard it rains on what was spared (the rain comes once the tile has opened)
// The frame is style frame 6 mirrored, so that the shadows run left (the walker of S10 comes from the right with
// the sun behind, and the shadow goes before). The whole sheet (the home camera) has a band of road at its foot
// for that shadow to cross; the door and the years are framed closer (doorCam), on the house, the car and the tree,
// and S10 widens to the whole sheet as it goes back to its one tile. The sun goes down behind the street tree. Nothing here is a cross-dissolve: a season arrives as drawing (paints mixed on the
// palette, a crown that thins as its leaves fall, snow that lies deeper, blossom that opens, a lamp switched on).
// As a scene it is the model sheet: node tools/still.cjs --scene bC_home --t 0 --opts '{"phase":0.375}'
import { createBook, mix, smooth, ellipse, rect, rrect, limb } from '../book/book.js';
import * as T from '../book/things.js';
import { CAR, PROFILE, WHEEL } from '../world/dims.js';
export const id = 'bC_home';
export const duration = 9;

export const GY = 540, KERB = 574, CY = 628, HX = 620, HS = 1.08, TREE_X = 1672, CAR_X = 1272, CAR_S = 150, SUN_X = 1702;
const TAU = Math.PI * 2, c01 = u => u < 0 ? 0 : u > 1 ? 1 : u, sm = u => { u = c01(u); return u * u * (3 - 2 * u); }, ramp = (x, a, b) => sm((x - a) / (b - a));

// ---- the four seasons and the dusk, as paints and a few numbers. Between two of them every paint is mixed on
// the palette and every number moves: there is no tenth colour and no dissolve. Autumn is keyed in clay and umber
// under a paler sky; blossom is the only pink season; the dusk is reached a little before the year turns, so the
// wall has its evening tone before the lamp indoors is switched on.
const K = (at, o) => ({ at, ...o });
const DUSK = { skyG: mix('paper', 'peach', 0.85), band: 'rose', bandA: 0.90, top: 'taupe', topA: 0.42, sunY: 468, sunR: 62, halo: 0.45, hazeC: 'rose', hazeU: 0.20, cloud: 0.5,
    wall: mix('dove', 'stone', 0.55), roof: mix('clay', 'taupe', 0.45), trim: mix('cream', 'stone', 0.25), pave: mix('dove', 'stone', 0.6), road: mix('stone', 'taupe', 0.75), kerb: 'dove', day: 0, kx: -2.5, shA: 0.78,
    c0: mix('clay', 'taupe', 0.55), c1: mix('clay', 'taupe', 0.25), c2: 'clay', door: 'rose', smokeC: mix('cream', 'peach', 0.3) };
const KEYS = [
  K(0.000, DUSK),
  K(0.125, { skyG: mix('paper', 'cream', 0.4), band: 'peach', bandA: 0.42, top: 'stone', topA: 0.16, sunY: 372, sunR: 50, halo: 0.5, hazeC: 'paper', hazeU: 0.30, cloud: 0.7,
    wall: mix('cream', 'dove', 0.34), roof: mix('clay', 'umber', 0.12), trim: 'cream', pave: mix('paper', 'dove', 0.6), road: mix('dove', 'stone', 0.55), kerb: 'cream', day: 1, kx: -2.0, shA: 0.60,
    c0: mix('clay', 'umber', 0.30), c1: 'clay', c2: mix('clay', 'peach', 0.45), door: 'rose', smokeC: 'cream' }),
  K(0.375, { skyG: mix('paper', 'dove', 0.30), band: 'peach', bandA: 0.50, top: 'stone', topA: 0.30, sunY: 446, sunR: 40, halo: 0.34, hazeC: 'paper', hazeU: 0.62, cloud: 0.0,
    wall: mix('dove', 'stone', 0.42), roof: mix('clay', 'taupe', 0.35), trim: mix('cream', 'dove', 0.2), pave: mix('cream', 'paper', 0.5), road: mix('paper', 'dove', 0.72), kerb: 'cream', day: 0.45, kx: -3.1, shA: 0.50,
    c0: 'rose', c1: mix('rose', 'cream', 0.5), c2: 'cream', door: 'rose', smokeC: mix('cream', 'dove', 0.25) }),
  K(0.625, { skyG: 'cream', band: 'peach', bandA: 0.34, top: 'taupe', topA: 0.0, sunY: 330, sunR: 46, halo: 0.5, hazeC: 'cream', hazeU: 0.56, cloud: 0.8,
    wall: mix('cream', 'dove', 0.26), roof: mix('clay', 'rose', 0.12), trim: 'cream', pave: mix('paper', 'dove', 0.52), road: mix('dove', 'stone', 0.45), kerb: 'cream', day: 1, kx: -1.7, shA: 0.56,
    c0: 'rose', c1: mix('rose', 'cream', 0.5), c2: 'cream', door: 'rose', smokeC: 'cream' }),
  K(0.875, { skyG: mix('paper', 'peach', 0.72), band: 'rose', bandA: 0.62, top: 'taupe', topA: 0.16, sunY: 456, sunR: 58, halo: 0.5, hazeC: 'rose', hazeU: 0.22, cloud: 0.6,
    wall: mix('cream', 'dove', 0.62), roof: mix('clay', 'taupe', 0.2), trim: 'cream', pave: mix('dove', 'stone', 0.28), road: mix('dove', 'stone', 0.8), kerb: 'cream', day: 0.6, kx: -3.2, shA: 0.68,
    c0: mix('clay', 'taupe', 0.5), c1: mix('clay', 'taupe', 0.22), c2: 'clay', door: 'rose', smokeC: 'cream' }),
  K(0.945, DUSK), K(1, DUSK),
];
export const LAMP_ON = 0.952;                                                 // the part of the year at which the lamp indoors is switched on
const fireLit = ph => { const y = ph - Math.floor(ph); return y >= 0.5 ? y >= 0.80 : (y < 0.06 || (y > 0.27 && y < 0.47)); };
export function seasonAt(phase) {
  const y = phase - Math.floor(phase); let i = 0; while (i < KEYS.length - 2 && y >= KEYS[i + 1].at) i++;
  const a = KEYS[i], b = KEYS[i + 1], u = sm((y - a.at) / (b.at - a.at)), S = { y, phase };
  for (const k in a) if (k !== 'at') S[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * u : (a[k] === b[k] ? a[k] : mix(a[k], b[k], u));
  S.crown = 1 - ramp(y, 0.06, 0.25) + ramp(y, 0.515, 0.665);                // how much crown the tree carries
  S.leaf = y < 0.5 ? 1 - c01((y - 0.05) / 0.16) : ramp(y, 0.50, 0.64);      // and how many of its single leaves
  S.build = ramp(y, 0.245, 0.36); S.melt = ramp(y, 0.42, 0.56);             // snow comes, and goes: each takes two thirds of a second
  S.snow = S.build * (1 - S.melt);                                          // snow lying, 0..1
  S.flakes = ramp(y, 0.225, 0.29) * (1 - ramp(y, 0.38, 0.45));              // snow falling
  S.petals = ramp(y, 0.60, 0.65) * (1 - ramp(y, 0.70, 0.76));               // blossom letting go
  S.lit = y >= 0.5 ? (y >= LAMP_ON ? 1 : 0) : (y < 0.055 || (y > 0.30 && y < 0.46) ? 1 : 0);   // the lamp indoors: on at dusk and on winter afternoons, switched on one frame
  S.man = ramp(y, 0.33, 0.40) * (1 - ramp(y, 0.445, 0.54));                 // the snowman by the step
  S.grow = 0.76 + 0.03 * Math.min(Math.max(phase, 0), 4);                   // the tree is a little taller each year
  return S;
}

// ---- the tree: the kit's street tree (things.js tree: same trunk, same boughs, same three lobes, same single
// leaves, from the same seed) with its year made continuous. In full leaf it is the kit's tree. It comes into
// leaf as many small dabs, the inner ones first, which the three lobes then grow out under; it thins the same
// way backwards. Stands on y = 0; h = 420 before it is placed.
const LOBES = [[-0.2, -0.86, 0.3, 0.22, -0.2], [0.2, -0.9, 0.3, 0.23, 0.25], [0, -1.02, 0.27, 0.2, 0]];
let DABS = null;
function tree(B, S, { sway = 0, seed = 101, ground = true } = {}) {
  const h = 420, M = B.ctx.math, rnd = M.mulberry32(seed), sx = sway * 5, segs = [], cols = [S.c0, S.c1, S.c2], c = S.crown;
  if (!DABS) DABS = Array.from({ length: 96 }, (_, i) => { const li = i % 3, L = LOBES[li], a = M.hash1(i * 5 + 11) * TAU, r = Math.sqrt(M.hash1(i * 5 + 12)) * 0.9, u = Math.cos(a) * r * L[2], v = Math.sin(a) * r * L[3], cr = Math.cos(L[4]), sr = Math.sin(L[4]);
    return { li, x: (L[0] + u * cr - v * sr) * h, y: (L[1] + u * sr + v * cr) * h, rx: (0.05 + 0.04 * M.hash1(i * 5 + 13)) * h, rot: L[4] + (M.hash1(i * 5 + 14) - 0.5), th: 0.5 * M.hash1(i * 5 + 15) + 0.5 * r / 0.9 }; });
  const lobeS = LOBES.map((_, i) => sm((c - 0.42) / 0.5 - 0.05 * i));
  LOBES.forEach(([x, y, a, b, r], i) => { const s = lobeS[i];
    if (s > 0.05) B.fill(ellipse(x * h + sx, y * h, a * h * s, b * h * s, r, 40), cols[i === 2 ? 1 : 0], { seed: seed + i, edge: 1.6 }); });
  if (c > 0.01 && lobeS[2] < 0.999) DABS.forEach((d, i) => { const s = sm((c * 1.3 - d.th) / 0.3);
    if (s > 0.06) B.fill(ellipse(d.x + sx, d.y, d.rx * s, d.rx * 0.62 * s, d.rot, 14), cols[d.li === 2 ? 1 : 0], { seed: seed + 60 + i, edge: 0.8, brush: 0 }); });
  B.fill([[-8, 0], [-4.5, -h * 0.52], [4.5, -h * 0.52], [8, 0]], 'taupe', { seed, edge: 0.5 });
  const branch = (x, y, a, len, w, d) => {
    const x1 = x + Math.sin(a) * len + sx * (3 - d) * 0.3, y1 = y - Math.cos(a) * len;
    B.fill(limb(x, y, x1, y1, w, w * 0.6, 3), 'taupe', { edge: 0.3, seed: seed + d });
    segs.push([x, y, x1, y1, w, a]);
    if (d > 0) { branch(x1, y1, a - 0.36 - 0.2 * rnd(), len * 0.7, w * 0.62, d - 1); branch(x1, y1, a + 0.33 + 0.2 * rnd(), len * 0.68, w * 0.62, d - 1); }
  };
  branch(0, -h * 0.5, -0.52, h * 0.2, 4.5, 2); branch(0, -h * 0.5, 0.46, h * 0.21, 4.5, 2); branch(0, -h * 0.48, -0.03, h * 0.27, 4.5, 2);
  if (S.snow > 0.03) segs.forEach(([x0, y0, x1, y1, w, a], i) => {            // snow along the top of every bough that leans
    if (Math.abs(a) > 0.3) B.line([[x0, y0 - w - 1], [x1, y1 - w * 0.6 - 1]], 'cream', (2 + w * 0.7) * S.snow, { alpha: 0.95, edge: 0.3, seed: i });
  });
  const keep = S.y < 0.5 ? 1 - ramp(S.snow, 0.05, 0.6) : 0;                   // fallen leaves lie until the snow covers them
  for (let i = 0; i < 26; i++) {                                              // single leaves: small exact ovals, all leaning the same way
    const a = rnd() * 6.283, r = Math.sqrt(rnd()), x = Math.cos(a) * r * 0.42 * h, y = (-0.93 + Math.sin(a) * r * 0.27) * h, rot = -0.6 + 0.3 * rnd(), th = M.hash1(seed * 7 + i);
    const o = { edge: 0.3, alpha: 0.95, seed: seed + 30 + i, brush: 0 };
    if (S.y >= 0.5 || S.leaf >= th) {                                         // on the tree (opening, in spring, one after another)
      const s = S.y >= 0.5 ? sm((S.leaf - th * 0.8) / 0.2) : 1;
      if (s > 0.05) B.fill(ellipse(x + sx, y, 0.034 * h * s, 0.017 * h * s, rot, 12), cols[2], o);
    } else if (ground && keep > 0.02) {                                       // let go: it falls to the pavement, a little down wind, and lies there
      const p = c01((S.y - (0.05 + (1 - th) * 0.16)) / 0.07), q = p * p * (3 - 2 * p), lx = x - 50 - 250 * M.hash1(seed * 11 + i), ly = 10 + 40 * M.hash1(seed * 13 + i);
      const fx = x + (lx - x) * q + 26 * Math.sin(p * 8 + i) * (1 - p), fy = y + (ly - y) * Math.pow(p, 1.5), flat = 1 - 0.45 * q;
      B.fill(ellipse(fx, fy, 0.034 * h * keep, 0.017 * h * keep * flat, rot + 5 * p * (1 - q) + (i % 3 - 1) * 0.5 * q, 12), cols[2], o);
    }
  }
}

// ---- the house: the kit's house (things.js house), the lit window on the right, with paints that can change
// through the year and snow that can lie on it. 760 wide, standing on y = 0 about x = 0.
function house(B, S, onWall, coal = null) {
  const seed = 91, q = S.snow, snowC = mix('cream', 'paper', 0.25);
  [[-250, 8], [206, 10]].forEach(([x, sd]) => {                                // chimneys
    B.fill(rect(x, -372, 44, 90), S.wall, { seed: seed + sd }); B.fill(rect(x - 6, -380, 56, 12), S.roof, { seed: seed + sd + 1, edge: 0.5 });
    if (q > 0.05) B.fill(smooth([[x - 8, -379], [x - 8, -381 - 9 * q], [x + 22, -384 - 12 * q], [x + 52, -381 - 9 * q], [x + 52, -379]], 2), snowC, { seed: seed + 40 + sd, edge: 0.5, brush: 0 });
  });
  const R = [[-400, -232], [-330, -330], [330, -330], [400, -232]];
  B.fill(R, S.roof, { seed, grain: 0 }); B.shade(R, 'umber', [0, -330, 0, -225], { a0: 0.05, a1: 0.32, seed, steps: 1 });
  for (let i = 1; i < 4; i++) B.line([[-392 + 17.5 * i, -232 - 24.5 * i], [392 - 17.5 * i, -232 - 24.5 * i]], 'umber', 1, { alpha: 0.22, seed: i });
  if (S.build > 0.02 && S.melt < 0.98) {                                      // snow on the roof: it lies deeper from the ridge down; when it goes, the sheet thins and slides down off the eaves
    const b = S.build, m = S.melt, thick = b * (1 - m), yt = -330 + 100 * m * m, yl = Math.min(-330 + 88 * b + 16 * m, -228), hw = y => 330 + (y + 330) * 70 / 98;
    if (yl - yt > 3) {
      const P = [[-hw(yt) - 3, yt], [-326, yt - 4 - 9 * thick], [0, yt - 7 - 11 * thick], [326, yt - 4 - 9 * thick], [hw(yt) + 3, yt]];
      for (let i = 0; i <= 12; i++) { const x = hw(yl) + 2 - i * (2 * hw(yl) + 4) / 12; P.push([x, yl + (i % 2 ? 5 : -3) * b + (i === 0 || i === 12 ? -4 * b : 0)]); }
      B.fill(smooth(P, 2), snowC, { seed: seed + 30, edge: 1.2, gap: false });
    }
  }
  const Wl = rect(-380, -232, 760, 232);
  B.fill(Wl, S.wall, { seed: seed + 1, grain: 0 }); B.shadow([[-380, -234], [380, -234], [380, -204], [-380, -206]], { seed: seed + 12, alpha: 0.5 });   // the eaves' shadow
  if (onWall) B.inside(Wl, { seed: seed + 1 }, onWall);
  const win = (x, lit) => {
    const P = rect(x - 58, -176, 116, 118), on = lit > 0.5;
    B.fill(rect(x - 68, -186, 136, 138), S.trim, { seed: seed + 2 + x, edge: 0.6 });
    B.fill(P, on && !coal ? 'peach' : 'taupe', { seed: seed + 3 + x, edge: 0.4 });
    if (on && coal) T.ember(B, [x - 58, -176, 116, 118], coal, { heat: 1, seed: seed + 7 });                                  // the lit window gone to a coal (ruling 38)
    else if (on) B.fill(rrect(x - 44, -164, 88, 94, 10), mix('cream', 'peach', 0.3), { seed: seed + 7, edge: 1.2, brush: 0.6, gap: false });   // the lamp inside: one lighter shape
    else B.fill([[x + 58, -176], [x - 2, -176], [x + 58, -100]], 'dove', { alpha: 0.2, edge: 0.3 });
    [[x, -176, x, -58], [x - 58, -117, x + 58, -117]].forEach(([a, b, c, d]) => B.line([[a, b], [c, d]], on ? 'umber' : S.trim, 3.2, { alpha: on ? (coal ? 0.95 : 0.75) : 0.7, edge: 0.2 }));
    B.fill(rect(x - 74, -58, 148, 10), S.trim, { edge: 0.5 });
    if (q > 0.05) B.fill(smooth([[x - 75, -57], [x - 75, -59 - 5 * q], [x, -60 - 7 * q], [x + 75, -59 - 5 * q], [x + 75, -57]], 2), snowC, { edge: 0.5, brush: 0, seed: seed + 50 });
  };
  win(208, S.lit); win(-208, 0);
  B.fill(rect(-62, -196, 124, 196), S.trim, { seed: seed + 4, edge: 0.6 });                                              // the door, in rose
  const dq = S.doorQ || 0, op = S.doorOpen || 0, age = S.doorAge ?? 9, leafW = 1 - 0.72 * op;
  if (op > 0.004) B.fill(rect(-48, -182, 96, 182), mix('umber', 'taupe', 0.3), { seed: seed + 16, edge: 0.4, brush: 0 });   // the door stands open: the dark of the hall
  B.place(48, 0, { sx: leafW, sy: 1 }, () => {                                                                         // the leaf, hung on its right: it opens inward and is seen narrower
    const D = rect(-96, -182, 96, 182); B.fill(D, S.door, { seed: seed + 5, edge: 0.5 });
    if (dq >= 1 && age > 2.4) B.fill(D, S.doorTo, { seed: seed + 15, edge: 0.5 });                                     // a new coat of paint: it does not come off again
    else if (dq > 0.004) B.inside(D, { seed: seed + 5 }, () => { for (let i = 0; i < 4; i++) {                         // laid in four strokes from the top down, each over the edge of the last, wet for a second
      const p = sm(dq * 4.6 - 1.2 * i); if (p <= 0) continue;
      const x0 = -98 + 24 * i - (i ? 3 : 0), x1 = -96 + 24 * (i + 1) + 3, y = -184 + 186 * p, lip = p < 1 ? 1 : 0;
      B.fill([[x0, -184], [x1, -184], [x1, y - 5 * lip], [x1 - 7, y + 2 * lip], [x0 + 9, y - 3 * lip], [x0, y + 3 * lip]], S.doorTo, { seed: seed + 15 + i, edge: 0.8, brush: 0.7, gap: false });
      const wet = c01(1 - (age - (1.2 * i + 1) / 4.6 * 1.3) / 1.0) * (p > 0.1 ? 1 : 0);
      if (wet > 0.02) B.fill([[x0 + 7, -180], [x0 + 15, -180], [x0 + 12, y - 12], [x0 + 6, y - 12]], 'cream', { alpha: 0.5 * wet, edge: 0.5, seed: seed + 25 + i, cast: false });   // the wet of it: one slash, drying
    } });
    B.shade(D, 'umber', [0, -182, 0, 0], { a0: 0.4 - 0.25 * S.day, a1: 0.16 - 0.1 * S.day, seed: seed + 5, steps: 1 });
    B.fill(rect(-80, -166, 64, 42), mix(dq * 4.6 > 1.6 ? S.doorTo : S.door, 'umber', dq * 4.6 > 1.6 ? 0.3 : 0.45), { edge: 0.4 }); B.fill(ellipse(-80, -92, 4.5, 4.5, 0, 10), 'cream', { edge: 0 });
  });
  B.fill(rect(-84, -8, 168, 12), mix(S.trim, snowC, sm(q * 2)), { seed: seed + 6, edge: 0.5 });                        // the step
}

// ---- the car's top line, for the snow that lies on it (metres, as things.js carSide: nose to +x, y up negative)
const TOP = PROFILE.filter((_, i) => i % 2 === 0).map(([u, y]) => [CAR.L / 2 - u, -y]).filter(p => p[1] < -0.74 && p[0] > -1.95 && p[0] < 1.98).sort((a, b) => a[0] - b[0]);
function carSnow(B, q) {
  if (q < 0.04) return;
  const up = TOP.map((p, i) => { const a = TOP[Math.max(i - 2, 0)], b = TOP[Math.min(i + 2, TOP.length - 1)], slope = Math.abs((b[1] - a[1]) / (b[0] - a[0] || 1e-6)); return [p[0], p[1] - 0.085 * q * c01(1.15 - slope / 0.42) * (0.8 + 0.2 * Math.sin(p[0] * 9))]; });
  const run = (x0, x1, sd) => { const idx = TOP.map((p, i) => i).filter(i => TOP[i][0] >= x0 && TOP[i][0] <= x1); if (idx.length < 3) return;
    B.fill([...idx.map(i => [TOP[i][0], TOP[i][1] + 0.006]), ...idx.reverse().map(i => up[i])], mix('cream', 'paper', 0.25), { seed: sd, edge: 0.6, brush: 0 }); };
  run(-1.72, 0.62, 301); run(0.86, 1.96, 302);                                 // the roof, the bonnet
}
const tones = d => Object.fromEntries(Object.keys(T.CAR_DUSK).map(k => [k, mix(T.CAR_DUSK[k], T.CAR_SUN[k], d)]));

// the far side of the street: the kit's backdrop (things.js backdrop: a low hill, trees on thin trunks, two roofs),
// with a gap left in the row where the sun goes down
function backdrop(B, { seed = 3, x0 = -300, x1 = 2300, base = 500, skip = [0, 0] } = {}) {
  const rnd = B.ctx.math.mulberry32(seed);
  B.haze(0.22, 'paper', () => B.fill(smooth([[x0, base + 60], [x0, base - 50], [x0 + 500, base - 78], [x0 + 1100, base - 40], [x0 + 1700, base - 86], [x1, base - 46], [x1, base + 60]], 3), 'clay', { seed: 9 }));
  for (let x = x0 + 40; x < x1; x += 58 + 120 * rnd()) {
    const h = 120 + 150 * rnd(), w = 34 + 30 * rnd(), kind = rnd();
    if (x > skip[0] && x < skip[1]) continue;
    if (kind < 0.16) {
      B.fill([[x - 60, base], [x - 60, base - 70], [x, base - 112], [x + 60, base - 70], [x + 60, base]], 'stone', { seed: x | 0 });
      B.fill(rect(x + 22, base - 122, 14, 40), 'stone', { seed: 1 + x | 0 });
    } else {
      B.fill([[x - 2.5, base], [x - 1.5, base - h * 0.7], [x + 1.5, base - h * 0.7], [x + 2.5, base]], 'taupe', { edge: 0.4 });
      B.fill(kind < 0.6 ? ellipse(x, base - h * 0.74, w, h * 0.36, 0, 28) : smooth([[x, base - h * 1.12], [x + w * 0.8, base - h * 0.5], [x, base - h * 0.42], [x - w * 0.8, base - h * 0.5]], 3), kind < 0.6 ? 'clay' : mix('clay', 'taupe', 0.4), { seed: x | 0 });
    }
  }
}

// a child's bicycle, standing on y = 0 about x = 0, its front wheel to the left: two wheels, a frame in the door's
// rose, a saddle, a bar. s: its size (1 is a small child's; it is 80 long)
function bike(B, s = 1, turn = 0) {                                           // turn: how far its wheels have rolled, in radians
  const r = 15 * s, ax = 23 * s, P = (x, y) => [x * s, y * s], ring = (cx) => { const e = ellipse(cx, -r, r - 1.5, r - 1.5, 0, 22); return [...e, e[0]]; };
  [ax, -ax].forEach((cx, i) => { B.line(ring(cx), 'umber', 3 * s, { alpha: 0.95, edge: 0.2, seed: 70 + i });
    for (let k = 0; k < 3; k++) { const a = turn + i * 0.5 + k * Math.PI / 3, c = Math.cos(a) * (r - 3), d = Math.sin(a) * (r - 3); B.line([[cx - c, -r - d], [cx + c, -r + d]], 'umber', 0.9 * s, { alpha: 0.6, edge: 0 }); }   // spokes
    B.fill(ellipse(cx + Math.cos(turn + i * 0.5) * (r - 4.5), -r + Math.sin(turn + i * 0.5) * (r - 4.5), 1.7 * s, 1.7 * s, 0, 8), 'cream', { edge: 0, brush: 0, cast: false });   // the valve: it goes round
    B.fill(ellipse(cx, -r, 2.4 * s, 2.4 * s, 0, 8), 'umber', { edge: 0, brush: 0 }); });
  const A = P(23, -15), Bk = P(3, -13), St = P(10, -37), Hd = P(-15, -38), F = P(-23, -15);
  [[A, Bk], [Bk, St], [St, Hd], [Bk, Hd], [A, St]].forEach((L, i) => B.line(L, 'rose', 3.4 * s, { alpha: 1, edge: 0.2, seed: 80 + i }));
  B.line([P(-14, -41), F], 'umber', 2.6 * s, { alpha: 0.95, edge: 0.2 });                  // the fork
  B.line([P(-14, -40), P(-16, -49), P(-10, -51)], 'umber', 3 * s, { alpha: 0.95, edge: 0.2 });   // the bar
  B.line([P(4, -41), P(16, -41)], 'umber', 5 * s, { alpha: 1, edge: 0.2 });               // the saddle
}

export function drawHome(B, { phase = 0, clock = 0, cam = {}, seed = 6, walker = null, phaseOf = null, life = null, stop = null, spared = null, rain = 1 } = {}) {
  const S = seasonAt(phase), M = B.ctx.math, sway = stop ? 0 : Math.sin(clock * 0.9) * 0.4, sh = 0.85 + 0.25 * (S.shA - 0.5) / 0.28, snowC = mix('cream', 'paper', 0.25);
  if (life) { const a = c01(phase / 0.95);
    S.grow = life.grow[0] + (life.grow[1] - life.grow[0]) * a;
    if (!life.man) S.man = 0;
    if (life.door && phase > life.door.at) { const d = life.door, by = d.t0 != null; S.doorQ = by ? c01((clock - d.t0) / 1.3) : c01((phase - d.at) / 0.05); S.doorAge = by ? clock - d.t0 : 9; S.doorTo = d.to; }
    S.bikeT = -1;
    if (life.bike != null) { const b = life.bike, at = b.at ?? b, ut = b.t0 != null ? clock - b.t0 : (phase - at) / 0.07 * 1.6; if (phase >= at) S.bikeT = Math.max(ut, 0);
      if (S.bikeT >= 0) S.doorOpen = sm(S.bikeT / 0.3) * (1 - sm((S.bikeT - 1.25) / 0.35)); } }
  B.begin({ seed, cam, ground: S.skyG });
  B.depth(0);
  const all = rect(-100, -100, 2200, 1100);
  B.shade(all, S.band, [0, 10, 0, 560], { a0: 0, a1: S.bandA, op: 'source-over', edge: 0, steps: 3, seed: 1 });
  if (S.topA > 0.015) B.shade(all, S.top, [0, 330, 0, -150], { a0: 0, a1: S.topA, edge: 0, steps: 2, seed: 2 });
  B.sun(SUN_X, S.sunY, S.sunR, { halo: 1.9, strength: S.halo });
  if (S.cloud > 0.02) {
    const dx = -5 * clock;
    B.fill(smooth([[-40, 120], [820, 110], [1220, 120], [1160, 138], [820, 130], [-40, 136]], 3).map(p => [p[0] + dx * 0.6 + 40, p[1]]), 'cream', { alpha: 0.45 * S.cloud, seed: 2, cast: false });
    B.fill(smooth([[1000, 262], [1500, 252], [1960, 262], [1960, 280], [1500, 270], [1020, 276]], 3).map(p => [p[0] + dx + 30, p[1]]), S.band === 'peach' ? 'cream' : 'rose', { alpha: 0.5 * S.cloud, seed: 3, cast: false });
  }
  B.depth(0.4); B.haze(S.hazeU, S.hazeC, () => backdrop(B, { base: GY - 14, seed: 12, skip: [SUN_X - 124, SUN_X + 124] }));
  B.depth(1);
  B.fill([[-300, GY], [2300, GY], [2300, KERB], [-300, KERB]], S.pave, { seed: 4, grain: 0 });
  B.fill([[-300, KERB], [2300, KERB], [2300, 1000], [-300, 1000]], S.road, { seed: 5, grain: 0 });
  B.fill([[HX - 62, GY + 3], [HX + 62, GY + 3], [HX + 104, KERB - 1], [HX - 104, KERB - 1]], mix(S.pave, 'cream', 0.5), { seed: 8, edge: 0.8, cast: false });   // the path from the step to the kerb
  B.line([[-300, KERB], [2300, KERB]], S.kerb, 2, { alpha: 0.8, seed: 6 });
  for (let x = -260; x < 2300; x += 236) B.fill([[x, 722], [x + 132, 722], [x + 134, 730], [x + 2, 730]], mix(S.road, 'cream', 0.42 * (1 - S.snow)), { seed: 300 + x, edge: 0.8, brush: 0 });   // the middle of the road
  if (S.snow > 0.05) [[0, 9], [30, 10]].forEach(([dy, sd]) =>                 // where the car came in: two lines in the snow on the road
    B.line(smooth([[2300, CY + 58 + dy], [1900, CY + 52 + dy], [1720, CY + 30 + dy], [CAR_X + 236, CY + 2 + dy * 0.2]], 3, false), mix(S.road, 'stone', 0.5), 5, { alpha: 0.5 * S.snow, seed: sd }));
  const fallen = S.y < 0.5 ? (1 - S.leaf) * (1 - ramp(S.snow, 0.05, 0.6)) : 0;   // the leaves that have come down lie along the pavement and the gutter, down wind of the tree, until the snow
  if (fallen > 0.01) for (let i = 0; i < 64; i++) {
    const h1 = M.hash1(i * 3 + 500), h2 = M.hash1(i * 3 + 501), s = sm((fallen * 1.25 - h1 * 0.9) / 0.2); if (s < 0.05) continue;
    const x = TREE_X + 150 - 1000 * Math.pow(h2, 1.5) + 60 * (h1 - 0.5), y = GY + 8 + (KERB - GY + 22) * M.hash1(i * 3 + 502);
    B.fill(ellipse(x, y, 12 * s, 5 * s, (h1 - 0.5) * 1.6, 10), i % 3 ? S.c2 : S.c1, { edge: 0.3, brush: 0, seed: i, cast: false });
  }
  const hw = 380 * HS;
  B.shadow([[HX - hw, GY - 2], [-300, GY - 2], [-300, GY + 34], [HX - hw, GY + 12]], { alpha: 0.55 * sh, seed: 22 });           // the house's shadow along the ground
  B.shadow([[TREE_X - 6, GY + 2], [HX + hw, GY + 1], [HX + hw, GY + 11], [TREE_X - 6, GY + 13]], { alpha: 0.55 * sh, seed: 21 });   // the tree's, along the pavement to the wall ...
  B.place(HX, GY, { sx: HS }, () => house(B, S, () =>
    B.cast({ y0: 0, ax: 318, kx: 0, ky: -1, cross: [1, 0], alpha: 0.5 * sh, seed: 23 }, () => B.place(318, 44, { sx: 0.58 * S.grow / 0.76 }, () => tree(B, S, { sway, ground: false }))), stop));   // ... and up it, crown and all
  if (S.lit > 0.5 && !stop) B.fill([[HX + 152, GY], [HX + 298, GY], [HX + 372, KERB], [HX + 96, KERB]], 'peach', { alpha: 0.5, seed: 7, cast: false });   // the window's light on the pavement
  // what the years leave by the step: a snowman in the winters, and from the first spring a ball
  if (S.man > 0.02) { const mx = HX - 122, my = GY + 26, g = 1.5 * sm(S.man / 0.6), hd = sm((S.man - 0.45) / 0.55), sq = S.melt > 0.05 ? 0.35 + 0.65 * S.man : 1;
    B.cast({ y0: my, ax: mx, kx: -1.6, ky: -0.1, cross: [1, 0], alpha: 0.5 * sh, seed: 26 }, () => B.fill(ellipse(mx, my - 22 * g * sq, 24 * g, 24 * g * sq, 0, 20), 'umber'));
    B.fill(ellipse(mx, my - 21 * g * sq, 25 * g, 23 * g * sq, 0, 24), snowC, { seed: 61, edge: 0.8 });
    if (hd > 0.05) { B.fill(ellipse(mx + 1, my - (44 * sq + 12) * g, 15 * hd, 14 * hd * (0.5 + 0.5 * sq), 0, 20), snowC, { seed: 62, edge: 0.6 });
      B.line([[mx - 20, my - 30 * sq], [mx - 40 * hd, my - 46 * sq]], 'taupe', 2, { alpha: 0.9 * hd, edge: 0 }); B.line([[mx + 20, my - 30 * sq], [mx + 38 * hd, my - 50 * sq]], 'taupe', 2, { alpha: 0.9 * hd, edge: 0 });
      B.line([[mx - 12 * hd, my - 34 * sq * g - 2], [mx + 13 * hd, my - 34 * sq * g - 2]], 'rose', 4, { alpha: 0.95, edge: 0.2 }); }             // its scarf
  }
  if (life && S.bikeT >= 0) {                                                                                           // a child's bicycle is wheeled out of the door, front wheel first, and stands by the wall from then on
    const ut = S.bikeT, sz = life.bikeSize || 1, p = B.ease.glide(c01((ut - 0.2) / 1.05), 0.9), x0 = HX + 21 * HS + 44 * sz, x1 = HX - 34 - 122, bx = x0 + (x1 - x0) * p;
    const by = GY + 5 + 10 * sm((p - 0.3) / 0.25), s = ut - 1.25, rock = s > 0 ? 1 - Math.exp(-s / 0.13) * Math.cos(TAU * s / 0.34) : 0;      // down off the step; then it leans to the wall, rocks once, and is still
    B.inside(rect(-300, GY - 260, HX + 21 * HS + 300, 330), { edge: 0 }, () => {                                       // what has not yet come through the door is not seen
      B.shadow([[bx + 40 * sz, by + 1], [bx - 44 * sz, by + 1], [bx - 44 * sz - 60, by - 12], [bx + 40 * sz - 60, by - 12]], { alpha: 0.5 * sh * sm(p * 3), seed: 28 });
      B.place(bx, by, { rot: -0.07 * rock }, () => bike(B, sz, (bx - x0) / (15 * sz))); });
  }
  if (!life && phase >= 0.555) { const u = B.ease.settle(c01((phase - 0.555) / 0.06)), bx = HX + 78 + 62 * u, by = GY + 27, r = 17;                                  // the ball: it rolls out from the step, and stays
    B.shadow(ellipse(bx - 9, by + 1, 17, 4, 0, 14), { alpha: 0.6 * sh, seed: 27 });
    B.fill(ellipse(bx, by - r, r, r, 0, 22), 'rose', { seed: 63, edge: 0.5, brush: 0 });
    const a = (bx - HX) / r; B.line([[bx - r * 0.86 * Math.cos(a), by - r - r * 0.86 * Math.sin(a)], [bx + r * 0.86 * Math.cos(a), by - r + r * 0.86 * Math.sin(a)]], 'cream', 3.4, { alpha: 0.95, edge: 0.2 });
    if (S.snow > 0.1) B.fill(ellipse(bx, by - 2 * r + 2, r * 0.8 * S.snow, 5 * S.snow, 0, 12), snowC, { edge: 0.4, brush: 0 });
  }
  const fire = phaseOf || (() => phase);
  for (let k = 0; k < 9; k++) {                                               // the fire is lit: nine puffs, each born at the pot, rising, growing, thinning to nothing
    const a = (((clock / 4.8 + k / 9) % 1) + 1) % 1; if (!fireLit(fire(clock - a * 4.8))) continue;
    const cx = HX + 228 * HS, r = (9 + 30 * Math.sqrt(a)) * (1 - sm((a - 0.72) / 0.28)) * sm(a / 0.06);
    if (r > 1) B.fill(ellipse(cx - 150 * Math.pow(a, 1.4) + 9 * Math.sin(a * 9 + k * 2.4), GY - 384 * HS - 14 - 150 * a, r, r * 0.86, 0, 20), S.smokeC, { alpha: 0.9, seed: 200 + k, edge: 0.8, brush: 0, cast: false });
  }
  B.place(TREE_X, GY + 6, { sx: S.grow }, () => tree(B, S, { sway }));
  const carAt = fn => B.place(CAR_X, CY, { sx: -CAR_S, sy: CAR_S }, fn);
  if (walker) walker(B, S);                                                   // the one who walks past: on the road, in front of the car
  B.inside(rect(-300, GY + 2, 2600, 500), { seed: 4 }, () =>                  // the car's shadow, a car's length across the road, the path and the pavement to the foot of the wall
    B.cast({ y0: CY, ax: CAR_X, kx: S.kx * 0.9, ky: -0.5, cross: [1, 0], alpha: S.shA, seed: 24, edge: 1.5 }, () => carAt(() => T.carSide(B))));
  const cl = 285 * CAR_S / 160;
  B.shadow(smooth([[CAR_X + cl, CY + 1], [CAR_X + cl * 0.57, CY - 6], [CAR_X - cl * 0.63, CY - 6], [CAR_X - cl * 1.04, CY + 1], [CAR_X - cl * 0.63, CY + 8], [CAR_X + cl * 0.57, CY + 8]], 2), { alpha: 0.75 });
  carAt(() => { T.carSide(B, { tones: { ...tones(S.day), ...(S.lit > 0.5 && S.snow < 0.3 && !stop ? { top: mix(tones(S.day).top, 'peach', 0.55) } : {}) }, glints: 1 });   // the window's light lies on the bonnet
    if (S.y > 0.13 && S.y < 0.5 && S.snow < 0.6) { const p = c01((S.y - 0.13) / 0.05), q = p * p * (3 - 2 * p);                                                   // one leaf comes down on the bonnet, and lies there until the snow
      B.fill(ellipse(0.98 + 0.9 * (1 - q) - 0.1 * Math.sin(p * 9) * (1 - p), -0.955 - 1.5 * (1 - Math.pow(p, 1.4)), 0.085, 0.036, 0.3 + 4 * (1 - q), 12), S.c2, { edge: 0.3, brush: 0, seed: 64, cast: false }); }
    if (spared === 'bonnet') { T.bonnetUp(B, { t: clock, steam: 0 });                                                                                              // the bonnet up: the kit's, and over it the panel as one dark slab against the sky
      const hx = CAR.L / 2 - 1.04, hy = -0.955, a = 1.06, c = Math.cos(a), sn = Math.sin(a); B.fill(smooth([[hx - 0.05, hy + 0.04], [hx + 1.0 * c - 0.07, hy - 1.0 * sn - 0.03], [hx + 1.04 * c + 0.06, hy - 1.04 * sn + 0.02], [hx + 0.2, hy + 0.1]], 1), 'umber', { seed: 133, edge: 0.6, brush: 0 }); }
    carSnow(B, S.snow); });
  if (spared) {                                                                                                         // what was spared: the engine has let go, and it rains
    const bx = CAR_X - 1.03 * CAR_S, byy = CY - 0.97 * CAR_S;
    for (let k = 0; k < 7; k++) { const a = (((clock / 2.6 + k / 7) % 1) + 1) % 1, r = (16 + 58 * Math.sqrt(a)) * sm(a / 0.08) * (1 - sm((a - 0.7) / 0.3));                                 // a plume off the engine, rising and leaning with the rain
      if (r > 1) B.fill(ellipse(bx + 16 - 120 * Math.pow(a, 1.3) + 10 * Math.sin(a * 8 + k * 2.1), byy - 16 - 300 * a, r, r * 0.84, 0, 20), 'cream', { alpha: 0.85, seed: 210 + k, edge: 1, brush: 0, cast: false }); }
    if (rain > 0.01) { B.depth(1.1); T.rain(B, clock, { colour: 'cream', alpha: 0.95 * rain, n: 420, len: 92, speed: 1700 }); T.rain(B, clock + 0.37, { colour: 'cream', alpha: 0.95 * rain, n: 260, len: 120, speed: 1900, seed: 77 }); B.depth(1);
      for (let i = 0; i < 46; i++) { const ph = (((clock * 2.6 + M.hash1(i * 7 + 900)) % 1) + 1) % 1, n = Math.floor(clock * 2.6 + M.hash1(i * 7 + 900)), x = -40 + 2000 * M.hash1(i * 7 + 901 + n * 13), y = KERB + 6 + 230 * M.hash1(i * 7 + 902 + n * 17), w = (7 + 22 * ph) * (0.6 + 0.4 * (y - KERB) / 230);   // where it lands on the road: a ring that opens and is gone
        B.line(ellipse(x, y, w, w * 0.3, 0, 12, Math.PI, TAU), 'cream', 2.6, { alpha: rain * (1 - ph * ph), edge: 0 }); } }
  }
  if (S.flakes > 0.01) for (let i = 0; i < 70; i++) {                         // snow falling: slow, a little down wind
    const s = c01(S.flakes * 70 - i * 0.6) , v = 46 + 50 * M.hash1(i * 3 + 1), x = ((M.hash1(i * 3 + 2) * 2100 - 18 * clock - 0.25 * v * clock) % 2100 + 2100) % 2100 - 90, y = ((M.hash1(i * 3 + 3) * 900 + v * clock) % 900 + 900) % 900 - 50;
    if (s > 0.05) B.fill(ellipse(x + 7 * Math.sin(clock * 1.3 + i), y, (2 + 2.6 * M.hash1(i + 400)) * s, (2 + 2.6 * M.hash1(i + 400)) * s, 0, 8), 'cream', { edge: 0, brush: 0, cast: false, alpha: 0.95 });
  }
  if (S.petals > 0.01) for (let i = 0; i < 16; i++) {                         // blossom letting go: a few petals down wind of the crown
    const p = (((clock / (2.6 + 1.2 * M.hash1(i + 50)) + M.hash1(i + 60)) % 1) + 1) % 1, s = S.petals * sm(p / 0.1) * (1 - sm((p - 0.85) / 0.15));
    const x = TREE_X + (M.hash1(i + 70) - 0.5) * 300 - 330 * p + 22 * Math.sin(p * 10 + i), y = GY - 400 * S.grow + 150 * M.hash1(i + 80) + (330 + 160 * M.hash1(i + 90)) * p;
    if (s > 0.05) B.fill(ellipse(x, y, 7 * s, 3.6 * s, i + 6 * p, 10), i % 3 ? 'cream' : 'rose', { edge: 0.2, brush: 0, cast: false, alpha: 0.95 });
  }
  return S;
}

// The clock of the years, for the shot of the years and for the eleven tiles: a year is nine seconds (the script's
// four seasons in nine), and it dwells in each season and moves on between them, so that each is seen and held.
// the car where it stands, in design pixels at the home camera, for something that has to fall across it (S10's shadow)
export const carOutline = () => ({ body: PROFILE.filter((_, i) => i % 2 === 0).map(([u, y]) => [CAR_X - CAR_S * (CAR.L / 2 - u), CY - CAR_S * y]),
  wheels: [CAR.xFront, CAR.xRear].map(x => [CAR_X - CAR_S * x, CY - CAR_S * WHEEL / 2, CAR_S * WHEEL / 2]), ground: CY });
export const YEAR = 9;
export function yearsPhase(s) { const x = 4 * s / YEAR - 0.5; return (x - 0.5 * Math.sin(TAU * x) / TAU + 0.5) / 4; }
// The cameras. HOME is the whole sheet (the tile of S10 at its end). The door and the years are framed closer:
// the camera arrives with a push of three per cent that has settled by four seconds.
export const HOME = { x: 960, y: 402, zoom: 1 };
export const doorCam = (B, t) => { const u = B.ease.glide(B.ease.span(t, -0.4, 4.4)); return { x: 1012, y: 384 + 5 * (1 - u), zoom: 1.085 + 0.035 * u }; };

let B;
export function init(ctx) { B = createBook(ctx); }
export function draw(ctx, t, opts = {}) {
  drawHome(B, { phase: opts.phase ?? yearsPhase(t), clock: opts.clock ?? t, cam: opts.wide ? HOME : doorCam(B, 9), life: opts.life || null, stop: opts.stop || null, spared: opts.spared || null, rain: opts.rain ?? 1 });
  B.end({ drain: opts.drain || 0, stop: opts.stop ? 1 : 0, lift: opts.lift || 0 });
}
