// sheets.js : the model sheets of the picture book, as one scene. One sheet per opts.sheet:
//   node tools/still.cjs --scene ../book/sheets --t 0 --opts '{"sheet":"car"}'     car | things | street | people | palette | ending
// opts.drain, opts.night (with opts.lamp), opts.stop and opts.lift go to B.end.
// t moves what moves (the tag turns, the keys swing, the folder opens, the arm reaches), for checking motion.
import { createBook, anim, mix, smooth, ellipse, rect, rrect, PAL, SHADOW } from './book.js';
import { ROLES } from './palette.js';
import * as T from './things.js';
export const id = '../book/sheets';
export const duration = 8;
let B;
export function init(ctx) { B = createBook(ctx); }
const label = (s, x, y, o = {}) => B.text(s, x, y, { size: 15, weight: 500, tracking: 0.1, colour: 'taupe', align: 'left', alpha: 0.9, ...o });
const floor = (x0, x1, y) => B.line([[x0, y], [x1, y]], 'taupe', 1.2, { alpha: 0.5, edge: 0.4 });

const SHEETS = {
  // The car: the same plain five-door hatchback as Shot K. Side (cut from the photographed car's own profile),
  // three-quarter front (traced from Shot K), front corner, from above; and the dusk paints.
  car(t) {
    B.begin({ seed: 11 });
    floor(60, 760, 372); B.shadow(ellipse(410, 376, 330, 9), { alpha: 0.5 });
    B.place(410, 372, { sx: 150 }, () => T.carSide(B)); label('SIDE  (PROFILE OF src/world/dims.js)', 60, 404); label('ONE CAR, SHOT K\'S: A WARM DARK. TWO WINDOWS, B PILLAR, SHOULDER LINE, THE SILL IN ITS OWN DARK, PALE WHEEL DISCS, CLAY TAIL LAMP. NOTHING ON THE NOSE.', 60, 40);
    floor(60, 760, 742); B.shadow(ellipse(410, 746, 330, 9), { alpha: 0.5 });
    B.place(410, 742, { sx: 150 }, () => T.carSide(B, { tones: T.CAR_DUSK })); label('SIDE, DUSK PAINTS', 60, 774);
    B.place(150, -226, { sx: 1.0 }, () => T.carQuarter(B)); floor(800, 1490, 384); label('THREE-QUARTER FRONT  (SHOT K\'S CAR, SHOT K\'S CAMERA)', 800, 416);
    B.place(1700, 250, { sx: 82 }, () => T.carTop(B)); label('FROM ABOVE', 1530, 404);
    B.inside(rect(830, 470, 1030, 290), { edge: 0 }, () => { B.fill(rect(830, 470, 1030, 290), mix('paper', 'peach', 0.5), { edge: 0 }); B.place(385, 176, { sx: 1 }, () => B.place(0, 0, {}, () => T.carCorner(B))); });
    label('FRONT CORNER  (NO CLOSER THAN THIS)', 830, 782);
    B.end(this.o);
  },
  // The paper things. The tag turns; the folder's cover lifts and a leaf follows it; the card; the keys swing.
  things(t) {
    B.begin({ seed: 12 });
    [0.95, 0.7, 0.45].forEach((turn, i) => B.place(150 + 215 * i, 110, {}, () => T.tag(B, { turn: i ? turn : anim.turn(t, 5.3, 0.62, 0.96, 0.6), string: 130, blank: i === 2 })));
    label('PRICE TAG: IT TURNS, THE FIGURE NEVER FACES US; BLANK', 60, 470);
    const open = 0.5 + 0.5 * Math.sin(t * 0.8 - 1.2);
    [[60, 760, 0], [560, 760, 0.38 * open + 0.1], [1060, 760, 0.86]].forEach(([x, y, o], i) => B.place(x + (i === 2 ? 330 : 0), y, { sx: 0.82, sy: 0.6 }, () => { B.place(-26, 12, {}, () => B.shadow(rect(0, -300, 440, 306), { alpha: 0.4 })); T.folder(B, { open: o, page: i === 2 ? 0.45 : 0 }); }));
    label('FOLDER: SHUT, THE COVER LIFTING, OPEN WITH A LEAF TURNING', 60, 790);
    B.place(900, 180, {}, () => { B.place(-8, 6, {}, () => B.shadow(rrect(-95, -56, 190, 112, 4), { alpha: 0.5 })); T.card(B); });
    B.place(900, 370, { rot: -0.2, sx: 1.2, sy: 0.6 }, () => { B.place(-8, 6, {}, () => B.shadow(rrect(-95, -56, 190, 112, 4), { alpha: 0.5 })); T.card(B); });
    label('CARD: SQUARE ON, AND LYING', 780, 470);
    const a = anim.swing(t, 0.2, 2.1, 3), b = anim.swing(anim.lag(t, 0.16), 0.3, 1.5, 2.6), c = anim.swing(anim.lag(t, 0.09), 0.12, 0.9, 1.8);
    B.place(1330, 110, {}, () => T.keys(B, { a: 0, b: 0, c: 0, string: 130 })); B.place(1660, 110, {}, () => T.keys(B, { a, b, c, string: 130 }));
    label('KEYS: AT REST; SWINGING (TAG AND KEYS A LITTLE LATE)', 1200, 470);
    B.end(this.o);
  },
  // The street of Shot K, drawn, without the car; and home.
  street(t) {
    B.begin({ seed: 13 });
    B.inside(rect(40, 30, 900, 377), { edge: 0 }, () => B.place(40, 30, { sx: 900 / 1920 }, () => {
      T.sky(B); T.backdrop(B, { base: 478 }); T.ground(B);
      B.cast({ y0: T.kerbY(518) - 12, ax: 518, kx: 2.9, ky: -0.13, fade: 0.75, far: 500 }, () => T.lamp(B)); T.lamp(B);
    }));
    label('THE KERB, THE STREET AND THE LAMP POST  (SHOT K\'S FRAME, EMPTY)', 40, 430);
    B.place(1330, 400, { sx: 0.78 }, () => { T.house(B, { dusk: false, lit: false }); }); floor(980, 1880, 400); label('THE HOUSE BY DAY', 980, 430);
    B.place(330, 770, { sx: 0.62 }, () => T.house(B)); floor(40, 660, 770); label('AT DUSK, ONE WINDOW LIT', 40, 794);
    ['leaf', 'bare', 'blossom', 'evening'].forEach((s, i) => { B.place(860 + 280 * i, 770, { sx: 0.66 }, () => T.tree(B, { season: s, sway: Math.sin(t) })); label(s.toUpperCase(), 820 + 280 * i, 794); });
    floor(720, 1880, 770);
    B.end(this.o);
  },
  // People are only ever shadows. Top: the two figures as they would stand (drawn to be cast, never shown), with
  // the gestures. Bottom: the same figures cast long, as they appear.
  people(t) {
    const reach = 0.5 + 0.5 * Math.sin(t * 1.2 - 1.5);
    B.begin({ seed: 14 });
    const you = T.YOU, them = T.SELLER;
    const poses = [[you, {}], [you, { armR: [1.07, 1.48] }], [them, {}], [them, { armL: [-1.1, -1.5], lean: -0.035 }], [them, { armL: [-0.75, -1.75] }], [you, { armR: [0.7, 1.7] }], [you, T.walk(0.2)], [you, T.walk(0.7)]];
    poses.forEach(([p, g], i) => B.place(120 + 172 * i + (i > 5 ? 60 : 0), 350, { sx: 290 }, () => T.figure(B, { ...p, ...g })));
    floor(40, 1580, 352); label('YOU (JACKET, TROUSERS): STANDING, REACHING.   THE SELLER (BROADER, HAT): STANDING, REACHING, HOLDING THE KEYS OUT.   YOU TAKE THEM.   A STRIDE.   (NEVER SHOWN: ONLY CAST)', 40, 384);
    floor(40, 1880, 720);
    B.cast({ y0: 720, ax: 150, kx: 2.25, ky: -0.37, cross: [0.4, 1.02], fade: 0.85, far: 300 }, () => B.place(150, 720, { sx: 250 }, () => T.figure(B, you)));
    B.cast({ y0: 720, ax: 950, kx: 0.5, ky: -1.0, cross: [1, 0.06], taper: 0.0006, alpha: 0.7 }, () => B.place(950, 720, { sx: 290 }, () => T.figure(B, { ...you, armR: [0.35 + 0.72 * reach, 0.5 + 0.98 * reach] })));
    B.cast({ y0: 720, ax: 1195, kx: 0.5, ky: -1.0, cross: [1, 0.06], taper: 0.0006, alpha: 0.7, seed: 9 }, () => B.place(1195, 720, { sx: 303 }, () => T.figure(B, { ...them, armL: [-0.3 - 0.8 * reach, -0.4 - 1.1 * reach], lean: -0.035 * reach })));
    B.cast({ y0: 720, ax: 1800, kx: -1.7, ky: -0.42, cross: [0.5, -0.6], alpha: 0.7, seed: 12 }, () => B.place(1800, 720, { sx: 250 }, () => T.figure(B, { ...you, ...T.walk((t * 0.9) % 1) })));
    label('CAST: LOW AND LONG ALONG THE ROAD;   THE TWO MEETING, ARMS OUT;   THE ONE WHO WALKS PAST', 40, 752);
    B.end(this.o);
  },
  // The stopped ending (ruling 38): the ember in its three hues at three heats, and what was spared.
  ending(t) {
    B.begin({ seed: 16 });
    ['fault', 'accident', 'other'].forEach((k, i) => [1, 0.5, 0].forEach((heat, j) => {
      const x = 70 + 300 * i + 92 * j, y = 90;
      B.fill(rect(x - 6, y - 6, 88, 90), 'cream', { seed: i * 3 + j, edge: 0.6 }); B.fill(rect(x, y, 76, 78), 'taupe', { edge: 0.4 }); T.ember(B, [x, y, 76, 78], k, { heat, seed: 7 + i });
      [[x + 38, y, x + 38, y + 78], [x, y + 39, x + 76, y + 39]].forEach(([a, b, c, d]) => B.line([[a, b], [c, d]], 'umber', 3, { alpha: 0.95, edge: 0.2 }));
    }));
    label('THE EMBER: A KNOWN FAULT (ORANGE), HIDDEN DAMAGE (GREEN), SOMETHING ELSE (AMBER); HEAT 1, 0.5, 0. THE HEART IS THE TOKEN\'S VALUE.', 60, 216, { colour: 'cream' });
    floor(60, 900, 640); B.place(470, 640, { sx: 190 }, () => { T.carSide(B, { tones: T.CAR_DUSK }); T.bonnetUp(B, { t }); }); label('THE BONNET UP, STEAM', 60, 672, { colour: 'cream' });
    floor(1000, 1880, 640); B.place(1380, 640, { sx: 190 }, () => { T.towed(B, () => T.carSide(B, { tones: T.CAR_DUSK })); T.towHook(B); }); label('ON THE HOOK', 1000, 672, { colour: 'cream' });
    T.rain(B, t, { colour: 'paper', alpha: 0.6, n: 200 });
    B.end({ stop: 1, lift: 1, ...this.o });
  },
  // The nine paints, the shadow plate over each, and each drained.
  palette(t) {
    B.begin({ seed: 15 });
    Object.keys(PAL).forEach((k, i) => {
      const x = 60 + 202 * i;
      B.fill(rrect(x, 90, 180, 300, 6), k, { seed: i, edge: 1.2 });
      B.shadow([[x - 10, 300], [x + 190, 240], [x + 190, 400], [x - 10, 400]], { seed: i });
      B.fill(ellipse(x + 90, 560, 70, 70), k, { seed: 20 + i }); B.shade(ellipse(x + 90, 560, 70, 70), 'umber', [x + 50, 520, x + 150, 620], { a0: 0, a1: 0.45, seed: 20 + i });
      label(k.toUpperCase(), x, 60, { size: 17 }); label(PAL[k], x, 420, {}); label(ROLES[k].toUpperCase(), x, 446, { size: 12 });
    });
    label('EACH PAINT FLAT, UNDER THE SHADOW PLATE (' + SHADOW.colour + ' MULTIPLIED AT ' + SHADOW.alpha + '), AND WITH ITS ONE SHADE: TWO CUT STEPS, DRY-BRUSHED', 60, 680);
    B.end(this.o);
  },
};
export function draw(ctx, t, opts = {}) { SHEETS.o = { drain: opts.drain || 0, tooth: opts.tooth ?? 1, night: opts.night || 0, lamp: opts.lamp, ...(opts.stop !== undefined ? { stop: opts.stop } : {}), ...(opts.lift !== undefined ? { lift: opts.lift } : {}) }; SHEETS[opts.sheet || 'car'].call(SHEETS, t); }
