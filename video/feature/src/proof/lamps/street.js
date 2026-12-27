// street.js : PROOF (plan item B6, with A4). The long street that would replace the lot: eight curbs side-on in a
// row, in the picture book's night hand. Every lamp is white; the kind of each curb shows only as colour in the
// wet road under it. Then the tag shot in unison: at some curbs a hand (a shadow, as people are in the book)
// marks the price down; at the others it does not, and those lamps tick out.
//
// How it is made, honestly:
//   - The drawing is the kit's (book.js, things.js: carSide in CAR_DUSK, the nine paints, gouache edges, paper).
//   - It is drained by the kit's own night drain, B.end({ night: 1 }), asked for flat (lamp level 0, amb 1): the
//     kit's drain takes one lamp and no hue, so the eight pools are laid by this file's own pass with the kit's law
//     (1 / (1 + (d / h)^2)^fall about each pool, plus amb), multiplied in scene-linear light, not in display values
//     as the kit does. Production needs the kit's night to take a list of lamps with a gain each.
//   - The lamps' own light (lens, beam) and their images in the road are a second kit drawing on black, used as
//     light: white above the kerb line, the curb's hue (truth/facts.mjs HYP colours, through ctx.sceneFor) below.
//   - Numbers: eight curbs split by facts.wholeCounts of the prior; the survivors of the price by the count of
//     truth/lights.mjs LIT[1] over WORLDS, split by the posterior shares (facts.JOINT[1]).
// t: seconds, 0..6 (twelve frames at t = 0.25 + 0.5 k). opts.still 1: the establishing still (no tags' motion, all lit).
import { createBook, mix, smooth, ellipse, rect, limb } from '../../book/book.js';
import * as T from '../../book/things.js';
import { HYP, PRIOR_PCT, JOINT, WORLDS, wholeCounts } from '../../../truth/facts.mjs';
import { LIT } from '../../../truth/lights.mjs';
export const id = 'street';
export const duration = 6;

const NC = 8, CELL = 232, X0 = (1920 - NC * CELL) / 2, PXM = 48;               // eight curbs; pixels per metre
const YG = 484, YK = 464, YH = 236, YW = 268;                                   // the road under the wheels; the kerb's top; the lantern; the wire the tags hang from
export const SPLIT = wholeCounts(PRIOR_PCT.map(p => p * NC / 100), NC);        // 55/20/15/10 of eight -> 4, 2, 1, 1
export const LEFT = Math.round(LIT[1] / WORLDS * NC);                            // 3725 of 10000 -> 3 of 8
const post = JOINT[1], ps = post.reduce((a, b) => a + b, 0);
export const SURV = wholeCounts(post.map(p => p / ps * LEFT), LEFT);            // 30/33/23/16 of three -> 1, 1, 1, 0
// scattered, not sorted (fixed by hand so that no two of a kind but blue stand together): kind of each curb, left to right
export const ORDER = [0, 2, 0, 1, 3, 0, 1, 0];
// which curbs' tags are marked down: the first SURV[k] of each kind, in a fixed scatter
export const MARKED = (() => { const left = SURV.slice(), pick = [2, 1, 6, 3, 4, 0, 5, 7], m = new Array(NC).fill(false);
  for (const i of pick) if (left[ORDER[i]] > 0) { left[ORDER[i]]--; m[i] = true; } return m; })();
const OUT_ORDER = [4, 0, 7, 3, 5, 1, 2, 6].filter(i => !MARKED[i]);             // the order the unmarked lamps tick out
const T_HAND = 1.0, T_STRIKE = 1.5, T_NEW = 2.3, T_AWAY = 2.8, T_OUT = 3.5, D_OUT = 0.5;
export const outAt = i => T_OUT + D_OUT * OUT_ORDER.indexOf(i);                 // the tick of curb i (if it is not marked)

let B, B2, comb;
export function init(ctx) {
  B = createBook(ctx); B2 = createBook(ctx);
  comb = ctx.shader(`uniform sampler2D uArt, uLight; uniform float uGain[8]; uniform vec3 uHue[8]; uniform vec4 uPool; uniform vec3 uFall; uniform float uX0, uCell, uYK, uWhite, uHueK, uPoolY;
    void main(){ vec3 a = texture(uArt, vUv).rgb; float l = dot(texture(uLight, vUv).rgb, vec3(0.2126, 0.7152, 0.0722));
      float I = uFall.y;
      for (int i = 0; i < 8; i++) { vec2 d = (PX - vec2(uX0 + (float(i) + uPool.x) * uCell, uPoolY)) / (uPool.z * vec2(1.0, uPool.y)); I += uGain[i] * uPool.w / pow(1.0 + dot(d, d), uFall.x); }
      int k = int(clamp(floor((PX.x - uX0) / uCell), 0.0, 7.0));
      vec3 c = PX.y < uYK ? vec3(0.93, 0.975, 1.02) * uWhite : uHue[k] * uHueK;        // white above, true below
      o = vec4(a * I + c * l * uGain[k], 1.0); }`);
}
const hash = (i, k) => { let h = Math.imul(i * 374761393 + k * 668265263 + 1013, 1274126177); h ^= h >>> 15; return ((h >>> 0) % 10007) / 10007; };
const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

// the tag: the kit's cut of tag (things.js tag), with the price as it was; struck and rewritten by `m` (0..1)
function tag(Bk, { m = 0, seed = 51, w = 40, h = 122 }) {
  const P = [[-w + 12, -11], [w - 12, -11], [w, 4], [w, h - 11], [-w, h - 11], [-w, 4]];
  Bk.fill(P, 'cream', { seed });
  Bk.fill(ellipse(0, 0, 5, 5, 0, 12), 'taupe', { edge: 0, cast: false, brush: 0 });
  const dab = (x, y, ww, hh, a, sd) => Bk.fill([[x, y], [x + ww, y - 1], [x + ww + 1, y + hh], [x + 1, y + hh + 1]], 'umber', { alpha: a, seed: sd, edge: 0.8, brush: 0 });
  [0, 1, 2, 3, 4].forEach(i => dab(-33 + 13.4 * i, 26 - i * 0.4, 9.5, 17, 0.8, seed + 10 + i));                 // the price as it was: five dabs
  const s = ss(0, 0.45, m), n = ss(0.55, 1, m);
  if (s > 0) Bk.line([[-39, 40], [-39 + 78 * s, 40 - 9 * s]], 'umber', 5, { alpha: 1, seed: seed + 6 });           // struck through
  for (let i = 0; i < 4; i++) if (n > i / 4) dab(-30 + 15.5 * i, 62 - i * 0.4, 11, 30, 0.95, seed + 20 + i);       // and as it is: four bolder ones, lower
  [[104, 26], [113, 8]].forEach(([y, x1], i) => Bk.line([[-30, y], [x1, y - 0.5]], 'umber', 1.5, { alpha: 0.4, seed: seed + 3 + i }));
}
// the hand: a forearm and a hand holding a stub of pencil, as a shadow across the tag (people are shadows). (px, py): the pencil's point.
function hand(Bk, px, py, a = 1) {
  const sh = (pts, sd) => Bk.shadow(pts, { alpha: 0.95 * a, colour: '#2e211e', seed: sd, edge: 0.7 });
  sh(limb(px + 170, py - 120, px + 72, py - 34, 22, 13), 9);                                  // the sleeve, from above right, out of the dark (it never crosses the car)
  sh(limb(px + 76, py - 38, px + 54, py - 20, 10, 10), 10);                                   // the wrist
  sh(smooth([[px + 62, py - 30], [px + 62, py - 8], [px + 48, py + 6], [px + 30, py + 6], [px + 20, py - 8], [px + 26, py - 26], [px + 44, py - 34]], 2), 11);   // the hand, closed on the pencil
  sh(limb(px + 30, py + 2, px + 14, py - 6, 6, 5), 12);                                       // the thumb, laid along it
  sh(limb(px + 40, py - 30, px + 1, py + 1, 3.2, 1.2), 13);                                   // the pencil, its point on the paper
}

export function draw(ctx, t, opts = {}) {
  const still = !!opts.still, gain = [], xs = i => X0 + i * CELL;
  for (let i = 0; i < NC; i++) gain.push(still || MARKED[i] ? 1 : (t >= outAt(i) ? 0 : 1));
  // ---- the drawing
  B.begin({ seed: 23, ground: mix('stone', 'taupe', 0.5) });
  B.depth(1);
  const wall = []; for (let x = -40; x <= 1960; x += 58) wall.push([x, 372 - 7 * Math.sin(x * 0.031) - 5 * Math.sin(x * 0.011 + 1)]);
  B.fill(smooth([[-40, 450], ...wall, [1960, 450]], 2), mix('stone', 'dove', 0.35), { seed: 4 });                    // the wall behind, pale, so that the car is a shape against it
  B.fill(rect(-40, 446, 2000, YK - 446 + 2), mix('paper', 'dove', 0.55), { seed: 5 });                              // the pavement, side-on: a strip
  B.fill(rect(-40, YK, 2000, 400), mix('taupe', 'umber', 0.72), { seed: 6, grain: 0 });                             // the wet road: the darkest ground, so that it can hold a light
  B.fill(rect(-40, YK, 2000, 7), 'taupe', { seed: 7, edge: 0.6 });                                                  // the kerb's face
  B.line([[-40, YK], [1960, YK]], 'cream', 2.2, { alpha: 0.95, seed: 8 });
  const rnd = ctx.math.mulberry32(77);
  for (let k = 0; k < 46; k++) { const x = -20 + 1960 * rnd(), y = YG + 26 + 300 * rnd() * rnd(), w = 30 + 110 * rnd();     // the wet: a few slivers of the sky lying in it
    B.fill([[x, y], [x + w, y - 0.5], [x + w - 6, y + 2.4], [x + 5, y + 2.6]], 'stone', { alpha: 0.5, seed: 100 + k, edge: 0.5, brush: 0, cast: false }); }
  const iron = mix('taupe', 'umber', 0.55);
  B.line(Array.from({ length: 81 }, (_, j) => { const x = -40 + 25 * j, u = ((x - X0 - 18) / CELL % 1 + 1) % 1; return [x, YW - 14 + 44 * u * (1 - u)]; }), 'dove', 1.3, { alpha: 0.6, seed: 31 });   // the wire, post to post
  for (let i = 0; i < NC; i++) {
    const x = xs(i), cx = x + 126, px = x + 10, hx = x + 46, m = MARKED[i] && !still ? ss(T_STRIKE, T_NEW + 0.3, t) : 0;
    B.fill([[px - 3.5, YK], [px - 2.5, YH - 12], [px + 2.5, YH - 12], [px + 3.5, YK]], iron, { seed: 41 + i, edge: 0.5 });   // the lamp: a column, an arm, a head
    B.fill(rect(px - 6, YK - 54, 12, 54), iron, { seed: 51 + i, edge: 0.5 });
    B.fill(smooth([[px - 2, YH - 6], [px - 2, YH - 14], [px + 14, YH - 20], [hx + 14, YH - 20], [hx + 16, YH - 10], [hx - 16, YH - 10], [hx - 14, YH - 15], [px + 14, YH - 15]], 1), iron, { seed: 61 + i, edge: 0.4 });
    B.cast({ y0: YG, ax: cx, kx: 0.0, ky: 0.16, cross: [1, 0], seed: 70 + i, alpha: 0.7 }, () => B.place(cx, YG, { sx: PXM }, () => T.carSide(B, { tones: T.CAR_DUSK, glints: 0 })));
    B.place(cx, YG, { sx: PXM }, () => T.carSide(B, { tones: T.CAR_DUSK, seed: 21 + i, glints: 0.8 }));              // the one car, eight times
    const tx = cx + 22, ty = YW + 14, sway = still ? 0.02 * Math.sin(i * 2.1) : 0.03 * Math.sin(t * 1.9 + i * 2.1) * Math.exp(-t / 4);
    B.line([[tx, YW - 4], [tx, ty]], 'dove', 1.5, { alpha: 0.9, seed: 80 + i });
    B.place(tx, ty, { rot: sway }, () => {
      tag(B, { m, seed: 90 + i });
      if (MARKED[i] && !still) {                                                 // the hand comes in, strikes, writes, and goes
        const inn = ss(T_HAND, T_STRIKE, t), s = ss(T_STRIKE, T_STRIKE + 0.36 * (T_NEW + 0.3 - T_STRIKE), t), n = ss(T_STRIKE + 0.45 * (T_NEW + 0.3 - T_STRIKE), T_NEW + 0.3, t), away = ss(T_AWAY, T_AWAY + 0.6, t);
        const hxp = -39 + 78 * s - 69 * n * (1 - 0) + 62 * n * ss(0.2, 1, n), hyp = 40 - 9 * s + 44 * n;
        if (inn > 0 && away < 1) hand(B, hxp + (1 - inn) * 110 + away * 130, hyp - (1 - inn) * 120 - away * 150, 1);
      }
    });
  }
  const art = ctx.temp(ctx.W, ctx.H);
  ctx.into(art, () => B.end({ night: 1, lamp: { level: 0, amb: 1 } }));          // the kit's drain, flat: the pools are laid below
  // ---- the lamps' own light, drawn in the same hand on black
  B2.begin({ seed: 29, ground: '#000000' });
  for (let i = 0; i < NC; i++) {
    const hx = xs(i) + 46, sd = 200 + 10 * i;
    B2.fill([[hx - 12, YH - 9], [hx + 12, YH - 9], [hx + 62, YK - 1], [hx - 62, YK - 1]], '#3b3b3b', { seed: sd, edge: 1.4, brush: 0.5, cast: false });   // the beam: one flat step
    B2.fill(smooth([[hx - 13, YH - 10], [hx + 13, YH - 10], [hx + 10, YH - 3], [hx - 10, YH - 3]], 1), '#ffffff', { seed: sd + 1, edge: 0.3, brush: 0, cast: false });   // the lens
    // its image in the wet road: bars of light, cut flat, that part and thin toward us as a lamp does in water
    const r2 = ctx.math.mulberry32(900 + i);
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < 11; k++) {
      const y = YG + 16 + (k ? 46 + (k - 1) * (17 + 1.5 * k) : 0), hh = k ? 12 + 0.5 * k : 40, w = (pass ? 20 + 7 * hash(i, k) : 40 + 10 * hash(i, k + 20)) * (1 - 0.055 * k), dx = k ? 9 * (hash(i, k + 40) - 0.5) : 0;
      B2.fill([[hx + dx - w, y], [hx + dx + w, y - 1.5], [hx + dx + w - 3, y + hh], [hx + dx - w + 4, y + hh + 1.5]], pass ? '#ffffff' : '#8a8a8a', { seed: sd + 4 + k + 20 * pass, edge: 1.4, brush: 0.7, grain: 0, cast: false });
    }
  }
  const light = ctx.temp(ctx.W, ctx.H);
  ctx.into(light, () => B2.end({ night: 1, lamp: { level: 0, amb: 1 }, tooth: 0.6 }));
  const hue = []; for (let i = 0; i < NC; i++) hue.push(...ctx.sceneFor(HYP[ORDER[i]].colour));
  ctx.pass(comb, { uArt: art, uLight: light, uGain: gain, uHue: hue, uPool: [100 / CELL, opts.squash ?? 1.15, opts.h ?? 96, opts.level ?? 1.0], uFall: [opts.fall ?? 2, opts.amb ?? 0.02, 0],
    uX0: X0, uCell: CELL, uYK: YK, uWhite: opts.white ?? 0.5, uHueK: opts.hueK ?? 0.16, uPoolY: opts.poolY ?? 400 });
}
