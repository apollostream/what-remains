// PROOF "sheet" (plan items A1, B1): the plates of the one registered drawing of home.
// opts.layer: 'base' (what every ending shares, with the window lit and the drive empty: the paper state),
//             'sound' (the car stands in the drive), 'tow' (hidden damage: a boom takes it), 'hood' (known fault:
//             the hood up, in rain), 'empty' (something else: the drive empty, an oil stain).
// opts.v: the iteration of the drawing (1..). Overprinting is done from these plates by print.py.
import { createBook, mix, smooth, ellipse, rect } from '../../book/book.js';
import * as T from '../../book/things.js';
export const id = '../proof/sheet/sheet';
export const duration = 8;
let B;
export function init(ctx) { B = createBook(ctx); }

const KIND = { tow: 'fault', hood: 'accident', empty: 'other', dark: 'none' };   // 'dark': the unlit state with nothing in the drive (v2+)
export function draw(ctx, t, opts = {}) {
  const layer = opts.layer || 'base', v = opts.v || 1, wrong = KIND[layer], gy = 590, hx = 1150, cy = opts.cy ?? 772;
  const coal = (opts.coal === false || v >= 2) ? null : wrong;
  B.begin({ seed: 6, cam: { x: 960, y: 402, zoom: 1 }, ground: mix('paper', 'peach', 0.85) });
  B.depth(0);
  B.shade(rect(-100, -100, 2200, 1100), mix('peach', 'rose', 0.36), [0, 60, 0, 640], { a0: 0, a1: 0.95, op: 'source-over', edge: 0, steps: 3, seed: 1 });
  B.shade(rect(-100, -100, 2200, 1100), 'taupe', [0, 400, 0, -120], { a0: 0, a1: 0.42, edge: 0, steps: 2, seed: 2 });
  B.sun(214, 548, 66, { halo: 1.9, strength: 0.45 });
  B.fill(smooth([[700, 150], [1100, 140], [1960, 150], [1960, 166], [1100, 160], [760, 168]], 3), 'cream', { alpha: 0.45, seed: 2, cast: false });
  B.fill(smooth([[-40, 262], [300, 252], [840, 262], [860, 276], [300, 270], [-40, 280]], 3), 'rose', { alpha: 0.6, seed: 3, cast: false });
  B.depth(0.4); B.haze(0.2, 'rose', () => T.backdrop(B, { base: gy - 14, haze: 0, seed: 12 }));
  B.depth(1);
  B.fill([[-300, gy], [2300, gy], [2300, 646], [-300, 646]], v >= 3 ? mix('paper', 'dove', 0.8) : mix('dove', 'stone', 0.6), { seed: 4, grain: 0 });          // pavement
  B.fill([[-300, 646], [2300, 646], [2300, 1000], [-300, 1000]], v >= 3 ? mix('dove', 'stone', 0.85) : mix('stone', 'taupe', 0.75), { seed: 5, grain: 0 });    // road
  // the drive: a pale slab let into the road in front of the house, where the differences live
  const DR = opts.drive || [430, 1250];
  B.fill([[DR[0] + 40, 646], [DR[1] - 40, 646], [DR[1] + 30, 1000], [DR[0] - 30, 1000]], mix('paper', 'dove', opts.driveTone ?? (v >= 3 ? 0.3 : 0.5)), { seed: 8, grain: 0 });
  B.line([[-300, 646], [2300, 646]], 'dove', 2, { alpha: 0.8, seed: 6 });
  const tree = (x, s) => B.place(x, gy + 6, { sx: s }, () => T.tree(B, { season: 'evening', sway: 0 }));
  B.shadow([[412, gy + 2], [hx - 350, gy + 1], [hx - 350, gy + 11], [412, gy + 13]], { alpha: 0.55, seed: 21 });
  B.shadow([[hx + 350, gy - 2], [2300, gy - 2], [2300, gy + 34], [hx + 350, gy + 12]], { alpha: 0.55, seed: 22 });
  B.place(hx, gy, { sx: 0.92 }, () => T.house(B, { ember: coal, heat: 1, lit: !wrong, onWall: () => B.cast({ y0: 0, ax: -306, kx: 0, ky: -1, cross: [1, 0], alpha: 0.5, seed: 23 }, () => B.place(-306, 52, { sx: 0.86 }, () => T.tree(B, { season: 'bare', sway: 0 }))) }));
  if (v >= 3) {                                                                                  // the window, redrawn for this use: the lightest thing on the sheet, or a dark pane
    const wx = hx - 208 * 0.92, P = rect(wx - 53, gy - 162, 106, 109), light = mix('cream', 'peach', 0.18);
    B.fill(P, wrong ? (v >= 4 ? mix('umber', 'clay', 0.3) : mix('umber', 'taupe', 0.25)) : (v >= 4 ? 'cream' : light), { seed: 201, edge: 0.4, brush: wrong ? 0.5 : 0, cast: false });
    if (wrong && v >= 4) {                                                                       // a coal: the bed and its heart, in the book's own clay and rose (no possibility hue)
      const q = (a, b) => [wx - 53 + 106 * a, gy - 53 - 109 * b];
      B.fill(smooth([q(0.06, 0), q(0.06, 0.3), q(0.3, 0.5), q(0.62, 0.44), q(0.94, 0.26), q(0.94, 0)], 2), mix('clay', 'umber', 0.35), { seed: 203, edge: 0.8, brush: 0, cast: false });
      B.fill(smooth([q(0.2, 0), q(0.22, 0.14), q(0.42, 0.26), q(0.66, 0.2), q(0.8, 0.1), q(0.8, 0)], 2), mix('clay', 'rose', 0.5), { seed: 204, edge: 0.6, brush: 0, cast: false });
    }
    if (!wrong) B.fill(rect(wx - 53, gy - 90, 106, 37), mix('cream', 'peach', 0.7), { seed: 202, edge: 0.8, brush: 0, cast: false, alpha: 0.8 });   // the sill of warmth: one cut step
    [[wx, gy - 162, wx, gy - 53], [wx - 53, gy - 108, wx + 53, gy - 108]].forEach(([a, b, c, d]) => B.line([[a, b], [c, d]], wrong ? 'taupe' : 'umber', 3, { alpha: 0.8, edge: 0.2 }));
    if (!wrong) {
      const L = mix('cream', 'peach', 0.45);
      B.fill([[hx - 262, gy], [hx - 122, gy], [hx - 40, 646], [hx - 350, 646]], L, { alpha: 0.8, seed: 7, cast: false });
      B.fill([[hx - 350, 646], [hx - 40, 646], [hx + 110, 1000], [hx - 520, 1000]], L, { alpha: 0.55, seed: 9, cast: false });
    }
  } else if (!wrong) {                                                                           // the window's light, on the pavement and down the drive
    B.fill([[hx - 250, gy], [hx - 132, gy], [hx - 70, 646], [hx - 330, 646]], 'peach', { alpha: 0.55, seed: 7, cast: false });
    if (v >= 2) B.fill([[hx - 330, 646], [hx - 70, 646], [hx + 40, 1000], [hx - 470, 1000]], 'peach', { alpha: 0.3, seed: 9, cast: false });
  }
  tree(400, 1.12);
  const S = opts.carScale ?? (v >= 2 ? 122 : 150);
  if (layer === 'sound') {
    const cx = opts.cxSound ?? (v >= 2 ? 830 : 800);
    B.cast({ y0: cy, ax: cx, kx: 2.5, ky: -0.15, cross: [1, 0], alpha: 0.6, seed: 24, edge: 1.5 }, () => B.place(cx, cy, { sx: S }, () => T.carSide(B)));
    B.shadow(smooth([[-300, 1], [-170, -6], [190, -6], [312, 1], [190, 8], [-170, 8]].map(([a, b]) => [cx + a * S / 150, cy + b]), 2), { alpha: 0.75 });
    B.place(cx, cy, { sx: S }, () => T.carSide(B, { tones: T.CAR_DUSK }));
  }
  if (layer === 'tow') {
    const cx = opts.cxTow ?? (v >= 3 ? 1330 : v >= 2 ? 1370 : 1085), tilt = opts.tilt ?? (v >= 3 ? -0.3 : -0.2);
    B.shadow(smooth([[-300, 1], [-170, -5], [60, -5], [120, 1], [60, 7], [-170, 7]].map(([a, b]) => [cx + a * S / 150, cy + b]), 2), { alpha: 0.6 });
    B.place(cx, cy, { sx: S }, () => T.towed(B, () => T.carSide(B, { tones: T.CAR_DUSK, glints: 0 }), { tilt }));
    B.place(cx, cy, { sx: S }, () => T.towHook(B, { tilt }));
    if (v >= 3) {                                                                                // the truck that has it: its boom thick, its back end standing in the frame's edge
      const nose = [cx + S * 2.3, cy - S * 2.3];
      B.fill([[nose[0] - 20, nose[1] - 16], [1960, cy - 420], [1960, cy - 372], [nose[0] - 6, nose[1] + 14]], 'umber', { seed: 142, edge: 0.8, brush: 0.4 });
      B.fill([[1650, cy - 150], [1700, cy - 215], [1960, cy - 215], [1960, cy - 34], [1650, cy - 34]], 'umber', { seed: 143, edge: 0.8, brush: 0.5 });
      B.fill([[1790, cy - 215], [1830, cy - 330], [1960, cy - 330], [1960, cy - 215]], mix('umber', 'taupe', 0.3), { seed: 144, edge: 0.8, brush: 0.5 });
      B.fill(ellipse(1760, cy - 40, 46, 46, 0, 28), 'umber', { seed: 145, edge: 0.4, brush: 0 }); B.fill(ellipse(1760, cy - 40, 20, 20, 0, 18), mix('stone', 'taupe', 0.4), { seed: 146, edge: 0.3, brush: 0 });
      B.shadow([[1640, cy], [1960, cy], [1960, cy + 10], [1640, cy + 10]], { alpha: 0.7 });
    }
  }
  if (layer === 'hood') {
    const cx = opts.cxHood ?? (v >= 2 ? 300 : 660);
    B.shadow(smooth([[-312, 1], [-190, -6], [170, -6], [300, 1], [170, 8], [-190, 8]].map(([a, b]) => [cx + a * S / 150, cy + b]), 2), { alpha: 0.7 });
    B.place(cx, cy, { sx: -S, sy: S }, () => { T.carSide(B, { tones: T.CAR_DUSK, glints: 0 }); T.bonnetUp(B, { t: 1, steam: opts.steam ?? 1 }); });
  }
  if (layer === 'empty') {                                                                       // what the car left: a stain, and the marks of its going
    const cx = opts.cxStain ?? 830;
    B.fill(smooth([[cx - 70, cy - 14], [cx - 20, cy - 26], [cx + 50, cy - 20], [cx + 86, cy - 4], [cx + 60, cy + 12], [cx - 10, cy + 18], [cx - 64, cy + 8]], 3), 'umber', { alpha: 0.78, seed: 31, edge: 1.4, brush: 0.4, cast: false });
    B.fill(ellipse(cx + 118, cy + 6, 16, 6, 0.1, 14), 'umber', { alpha: 0.7, seed: 32, edge: 0.6, brush: 0, cast: false });
    B.fill(ellipse(cx - 104, cy - 10, 10, 4, 0, 12), 'umber', { alpha: 0.6, seed: 33, edge: 0.6, brush: 0, cast: false });
  }
  if (wrong && layer !== 'dark' && opts.rain !== false) {                                                             // the rain is ink: dark thin strokes on one slant
    B.depth(1.1);
    T.rain(B, 1 + 0.37 * Object.keys(KIND).indexOf(layer), { colour: opts.rainInk || 'umber', alpha: opts.rainAlpha ?? (v >= 2 ? 1 : 0.55), n: opts.rainN ?? (v >= 2 ? 340 : 260), len: v >= 2 ? 120 : 90, seed: 3 + 11 * Object.keys(KIND).indexOf(layer) });
  }
  B.end({});
}
