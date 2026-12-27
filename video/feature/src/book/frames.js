// frames.js : the six style frames of the picture book, as one scene. They are the standard every drawn shot of
// S02 is held to, and working examples of the kit: copy a function into a scene and change it.
//   node tools/still.cjs --scene ../book/frames --t 3 --opts '{"frame":1}'            (frames 1 to 6)
//   node tools/still.cjs --scene ../book/frames --t 3 --opts '{"frame":1,"drain":1}'  (the same, drained)
// Each frame moves a little with t (a push, a swing, a breath) so that the motion helpers can be judged too.
import { createBook, anim, mix, smooth, ellipse, rect, rrect, SHADOW } from './book.js';
import * as T from './things.js';
export const id = '../book/frames';
export const duration = 8;
let B;
export function init(ctx) { B = createBook(ctx); }

// 1. The car at the kerb in low sun, with your long shadow. Shot K's framing: at t = 0 the car, the kerb and the
// lamp post sit where Shot K has them (the hand-over). The sun is behind us and to the left, low: every shadow
// runs right and away. Over eight seconds the camera pushes 12% and lets the car go to the right third.
// o.cam: another camera (the kerb team's drift); o.hand: the hand-over, which holds the car's glints back.
export function kerb(B, t, o = {}) {
  const e = B.ease, u = e.glide(e.span(t, 0, 8)), gl = o.under ? 1 - e.span(o.hand ?? 0, 0.25, 0.2) : 1;
  B.begin({ seed: o.seed ?? 1, cam: o.cam ?? { x: 960 - 236 * u, y: 402 + 44 * u, zoom: 1 + 0.12 * u } });
  B.depth(0); T.sky(B, { warm: 0.8 });
  B.depth(0.2); T.birds(B, t);
  B.depth(0.45); T.backdrop(B, { base: 478 });
  B.depth(1); T.ground(B);
  B.cast({ y0: T.kerbY(518) - 12, ax: 518, kx: 2.9, ky: -0.13, fade: 0.75, far: 500 }, () => T.lamp(B));
  T.lamp(B);
  B.cast({ y0: 603, ax: 1000, kx: 2.9, ky: -0.15, cross: [1, 0], seed: 7, edge: 1.5 }, () => T.carQuarter(B, { ground: false }));   // the car's own long shadow, the same sun as the lamp post's
  T.carQuarter(B, { glints: gl });
  [[900, 1.1], [1330, 0.85]].forEach(([x, w], i) =>                            // trees behind us lay their trunks across the road, clear of your shadow
    B.cast({ y0: 900, ax: x, kx: 1.9, ky: -0.5, cross: [0.6, 0.62], taper: 0.0009, fade: 0.85, far: 400, alpha: 0.46, seed: 20 + i }, () => B.fill(rect(x - 9 * w, 480, 18 * w, 420), 'umber')));
  B.depth(1.12);                                                               // you: behind the camera, your shadow thrown up the road toward the car
  B.cast({ y0: 836, ax: 36, kx: 2.25, ky: -0.37, cross: [0.4, 1.02], taper: 0.0007, fade: 0.85, far: 400, edge: 1.6 }, () => B.place(36, 836, { sx: 340 }, () => T.figure(B, { ...T.YOU, armR: [0.07, 0.03], armL: [-0.07, -0.03], legR: [0.1, 0.04], legL: [-0.05, -0.02] })));
  B.end(o);
}

// 2. The two shadows meeting on the pavement. We have walked round to the pavement side and look down at the
// paving: the kerb, the gutter and the car's wheels are at the top of frame (the car is seen from its other side,
// nose to the left). The sun is behind us and to the right: the shadows lie up the paving and lean left.
// Timed for its slot (S02.2c, 2.375 s): the seller is one stride away at the cut, has stopped by 0.6, the hands
// meet at 1.4 (a beat after "friendly"), one small shake, and it holds.
export function shadows(B, t, o = {}) {
  const e = B.ease, come = e.settle(e.span(t, 0, 0.6)), reach = e.settle(e.span(t, 0.7, 0.7)), w = e.span(t, 1.45, 0.5), shake = 0.045 * Math.sin(w * 2 * Math.PI);
  B.begin({ seed: o.seed ?? 2, cam: { x: 960, y: 402 + e.breath(t, 3, 3), zoom: 1.02 }, ground: mix('paper', 'dove', 0.42) });
  B.depth(1);
  B.fill(rect(-40, -40, 2000, 900), mix('paper', 'dove', 0.42), { seed: 1, edge: 0, grain: 0.02 });
  for (let i = -1; i < 9; i++) B.line([[i * 300 - 40, 262], [i * 372 + 150, 830]], 'taupe', 1.3, { alpha: 0.3, seed: i + 9 });          // paving joints
  [[402, 0.3], [560, 0.26], [742, 0.22]].forEach(([y, a], i) => B.line([[-20, y], [1940, y - 8]], 'taupe', 1.2, { alpha: a, seed: i }));
  B.fill([[-40, -40], [1960, -40], [1960, 212], [-40, 222]], mix('dove', 'stone', 0.5), { seed: 3, grain: 0 });                        // the road, beyond the kerb
  B.fill([[-40, 222], [1960, 212], [1960, 254], [-40, 264]], mix('paper', 'dove', 0.12), { seed: 4, brush: 0.6 });                     // the kerb stone, lit
  B.fill([[-40, 215], [1960, 205], [1960, 213], [-40, 223]], 'taupe', { seed: 5, alpha: 0.55, edge: 0.5 });                            // its face, turned from us
  for (let i = 0; i < 6; i++) B.line([[i * 372 + 60, 218], [i * 372 + 66, 262]], 'taupe', 1.1, { alpha: 0.3, seed: i + 30 });
  B.shadow(smooth([[150, 196], [700, 190], [1340, 192], [1420, 200], [1340, 207], [160, 208]], 2), { alpha: 0.8, seed: 8 });           // the car stands on a thin line of its own dark
  B.place(2772, -1095, { sx: -2.05, sy: 2.05 }, () => T.carQuarter(B, { ground: false }));                                             // the car's sill and wheels, cropped by the top of frame
  [[330, 590, 0.4], [1620, 520, -0.7], [1420, 730, 1.1], [200, 400, 0.2]].forEach(([x, y, r], i) => {                                  // a few leaves, each with its own long shadow
    B.shadow(ellipse(x - 24, y - 20, 26, 5, 0.7, 14), { alpha: 0.5, seed: 40 + i });
    B.fill(ellipse(x, y, 15, 7, r, 14), i % 2 ? 'rose' : 'clay', { seed: 30 + i, brush: 0 });
  });
  const lie = { ky: -1.0, kx: -0.5, cross: [1, 0.05], taper: 0.0006, fade: 0.85, far: 560, edge: 1.7, alpha: 0.7 };
  const you = { ...T.YOU, armR: [0.16 + 0.91 * reach, 0.04 + 1.44 * reach + shake] };
  const stride = come < 1 ? T.walk(0.12 + 0.3 * e.span(t, 0, 0.6), 0.62 * (1 - come * come)) : {};
  const them = { ...T.SELLER, armR: [0.18, 0.1 + 0.05 * Math.sin(t * 1.3)], ...stride, armL: [-0.16 * (1 - reach) - 1.1 * reach + (stride.armL ? stride.armL[0] * (1 - reach) : 0), -0.04 - 1.46 * reach - shake], lean: -0.035 * reach };
  B.cast({ y0: 900, ax: 760, ...lie }, () => B.place(760, 900, { sx: 560 }, () => T.figure(B, you)));
  const sx = 1166 + 150 * (1 - come);                                                                                                  // the seller takes the last stride in and stops
  B.cast({ y0: 900, ax: sx, ...lie, seed: 9 }, () => B.place(sx, 900 - 10 * Math.sin(Math.PI * e.span(t, 0, 0.5)) * (1 - come), { sx: 585 }, () => T.figure(B, them)));
  B.end(o);
}

// 3. The price tag in the windscreen. We sit behind the glass; the tag hangs from the mirror in the left third,
// lit from behind, turning so its figure never faces us. Behind it the row of the others runs away toward the
// sun, each with its own tag in its own windscreen. Depth is value and size only: nothing is blurred.
export function priceTag(B, t, o = {}) {
  const e = B.ease, turn = anim.turn(t, 5.3, 0.62, 0.96, 0.6), sw = anim.swing(t, 0.045, 2.3, 6), hz = 446;
  B.begin({ seed: o.seed ?? 3, cam: { x: 960 + 16 * e.glide(e.span(t, 0, 8)), y: 402, zoom: 1.03 } });
  B.depth(0);
  T.sky(B, { warm: 1, horizon: hz - 30, bars: false });
  B.sun(1668, 352, 46, { halo: 2.2, strength: 0.5 });
  B.fill(smooth([[1040, 236], [1400, 226], [1960, 234], [1960, 246], [1400, 242], [1100, 248]], 3), 'rose', { alpha: 0.4, seed: 2, cast: false });
  B.fill(smooth([[-40, 300], [360, 290], [900, 298], [930, 310], [380, 308], [-40, 314]], 3), 'cream', { alpha: 0.6, seed: 3, cast: false });
  B.depth(0.2); B.haze(0.25, 'peach', () => T.backdrop(B, { base: hz + 4, haze: 0.3, seed: 5 }));
  B.depth(0.34);                                                               // the lot: neutral ground, and the others in their row
  B.fill([[-300, hz], [2300, hz], [2300, 900], [-300, 900]], mix('dove', 'stone', 0.3), { seed: 4, grain: 0 });
  B.line([[-300, hz], [2300, hz]], 'cream', 2, { alpha: 0.8, seed: 5 });
  [[1836, 0.2], [1700, 0.27], [1526, 0.36], [1296, 0.48], [1000, 0.64]].forEach(([cx, s], k) => {
    const gy = hz + 250 * s, far = 0.42 - 0.1 * k;
    B.haze(far, 'peach', () => {
      B.cast({ y0: gy, ax: cx, kx: -1.5, ky: 0.42, cross: [1, 0], seed: 60 + k, alpha: 0.5 }, () => B.place(cx - 995 * s, gy - 606 * s, { sx: s }, () => T.carQuarter(B, { ground: false })));
      B.place(cx - 995 * s, gy - 606 * s, { sx: s }, () => {
        T.carQuarter(B, { seed: 50 + k, tones: { ...T.CAR_SUN, flank: T.CAR_SUN.face, face: mix(T.CAR_SUN.flank, 'peach', 0.22), bonnet: mix(T.CAR_SUN.flank, 'peach', 0.45) } });   // the sun is ahead: their noses and bonnets take it, their flanks do not (one car: the same dark hatchback, ruling 35)
        B.line([[1118, 400], [1120, 412]], 'rose', 1.2 / s, { alpha: 0.9, edge: 0 });
        B.fill([[1110, 410], [1130, 413], [1131, 444], [1111, 441]], 'cream', { seed: 70 + k, edge: 0.4, brush: 0 });                   // its tag, in its windscreen
      });
    });
  });
  B.depth(0.8);                                                                // inside the car: the dashboard's curve, the mirror, the pillar
  const dash = smooth([[-300, 900], [-300, 694], [300, 672], [960, 680], [1620, 706], [2300, 742], [2300, 900]], 3);
  B.fill(dash, 'taupe', { seed: 6, grain: 0.03 }); B.shade(dash, 'umber', [0, 700, 0, 830], { a0: 0, a1: 0.55, seed: 6, steps: 1 });
  B.line(smooth([[-300, 696], [300, 674], [960, 682], [1620, 708], [2300, 744]], 3, false), 'peach', 2.4, { alpha: 0.8, seed: 7 });
  B.fill(smooth([[-300, -100], [150, -100], [96, 240], [40, 900], [-300, 900]], 2), mix('stone', 'taupe', 0.7), { seed: 14, grain: 1.5 });
  B.fill(rrect(420, -60, 300, 92, 30), 'taupe', { seed: 8 });
  B.depth(1);
  B.shadow(ellipse(500, 748, 150 * turn, 11, 0.02, 30), { alpha: 0.5 });
  B.place(570, 30, { rot: sw }, () => B.place(0, 96, {}, () => T.tag(B, { turn, string: 96, seed: 12, w: 170, h: 540 })));
  B.depth(1.25);                                                               // the glass itself: one slash of sky
  B.fill([[1210, -40], [1330, -40], [1010, 860], [890, 860]], 'cream', { alpha: 0.1, op: 'screen', edge: 0.5, cast: false });
  B.depth(0); B.flare(1668, 352, { strength: 0.7, to: [1100, 470] });
  B.end(o);
}

// 4. The folder and the card on the bonnet. We stand at the wing and look across the bonnet toward the screen;
// the sun is low on the right and everything on the bonnet throws its shadow to the left.
export function bonnetTable(B) {
  B.depth(0); T.sky(B, { warm: 0.9, bars: false, horizon: 330 });
  B.sun(1764, 196, 30, { halo: 2.4, strength: 0.5 });
  B.depth(0.4); T.backdrop(B, { base: 262, haze: 0.62, seed: 8 });
  B.depth(0.85);                                                               // the screen and the roof, beyond the bonnet
  const glass = smooth([[380, 300], [380, 300], [560, 92], [640, 70], [1500, 70], [1580, 96], [1740, 300], [1740, 300]], 2);
  B.fill(smooth([[330, 310], [540, 60], [640, 34], [1500, 34], [1600, 62], [1790, 310]], 2), T.CAR_SUN.flank, { seed: 2 });
  B.fill(glass, T.CAR_SUN.glass, { seed: 3, grain: 0 }); B.inside(glass, { seed: 3 }, () => B.shade(glass, 'umber', [0, 150, 0, 300], { a0: 0, a1: 0.34, seed: 3, steps: 1 }));
  B.inside(glass, { seed: 3 }, () => { B.fill([[1180, 40], [1420, 40], [1250, 320], [1010, 320]], 'cream', { alpha: 0.3, edge: 0.4 }); B.fill([[1460, 40], [1500, 40], [1330, 320], [1290, 320]], 'cream', { alpha: 0.24, edge: 0.4 }); });
  B.depth(1);
  const bon = smooth([[-300, 1000], [-300, 380], [200, 318], [960, 296], [1720, 316], [2220, 372], [2220, 1000]], 3);
  B.fill(bon, T.CAR_SUN.flank, { seed: 5, grain: 0.03 });                    // the bonnet of the one car: a warm dark (ruling 35)
  B.inside(bon, { seed: 5 }, () => {
    B.fill(smooth([[-300, 300], [960, 250], [2220, 300], [2220, 462], [1500, 418], [960, 408], [420, 424], [-300, 486]], 3), mix(T.CAR_SUN.flank, 'peach', 0.38), { seed: 9, cast: false, grain: 0.03, gap: false });   // the sky lying in the lacquer: one shape, one cut edge following the crown
    B.shade(bon, 'umber', [0, 520, 0, 900], { a0: 0, a1: 0.4, seed: 5, steps: 1 });   // the bonnet falls away from the sky toward us
  });
  B.line(smooth([[-300, 384], [200, 322], [960, 300], [1720, 320], [2220, 376]], 3, false), 'cream', 3, { alpha: 0.95, seed: 6 });
  B.line([[640, 306], [700, 318], [1040, 314]], 'umber', 1.8, { alpha: 0.8, seed: 7 }); B.line([[1110, 312], [1170, 322], [1500, 322]], 'umber', 1.8, { alpha: 0.8, seed: 8 });   // wipers
}
export function folderCard(B, t, o = {}) {
  const e = B.ease, d = anim.drop(t, 0.3, 0.42, 520, 0.03), c = anim.drop(t, 2.2, 0.3, 240, 0.05), u = e.glide(e.span(t, 0, 8));
  const lift = 0.045 * Math.max(0, Math.sin((t - 4.2) * 1.5)) * e.span(t, 4.2, 0.5);                   // the breeze tries the cover
  B.begin({ seed: o.seed ?? 4, cam: { x: 960 - 10 * u, y: 402 + 6 * u, zoom: 1 + 0.03 * u } });
  bonnetTable(B);
  const lay = { rot: -0.15, sx: 1.55, sy: 0.84 }, at = [560, 742], off = 9 + 330 * (1 - d.land) - d.y * 0.5;   // the shadow closes on the folder as it lands: 9 px at rest
  B.place(at[0] - off * 0.8, at[1] + off * 0.45, lay, () => B.shadow([[-6, 6], [448, 6], [448, -304], [-6, -304]], { alpha: 0.3 + 0.34 * d.land, seed: 3, edge: 1.5 }));
  B.place(at[0], at[1] + d.y, { ...lay, rot: lay.rot + d.rot }, () => {
    T.folder(B, { open: lift });
    const cardAt = [300, -96 + c.y / lay.sy], co = 5 + 70 * (1 - c.land);
    if (t > 2.2) B.place(cardAt[0] - co, -96 + co * 0.5, { rot: 0.17 }, () => B.shadow(rrect(-95, -56, 190, 112, 4), { alpha: 0.26 + 0.34 * c.land, seed: 4 }));
    if (t > 2.2) B.place(cardAt[0], cardAt[1], { rot: 0.17 + c.rot * 2 }, () => T.card(B));
  });
  B.depth(1); B.glint(1560, 318, 74, { rot: 0.12 });
  B.depth(0); B.flare(1764, 196, { strength: 0.7, to: [1100, 470] });
  B.end(o);
}

// 5. The keys against the sun. They come down on the string of a blank paper tag and hang there, turning.
export function keysSun(B, t, o = {}) {
  const e = B.ease, down = e.settle(e.span(t, 0.2, 1.3)), a = anim.swing(t - 0.5, 0.16, 2.1, 3), b = anim.swing(anim.lag(t - 0.5, 0.16), 0.3, 1.5, 2.6), c = anim.swing(anim.lag(t - 0.5, 0.09), 0.12, 0.9, 1.8);
  B.begin({ seed: o.seed ?? 5, cam: { x: 960, y: 402 + e.breath(t, 2, 4), zoom: 1.02 }, ground: mix('paper', 'peach', 0.55) });
  B.depth(0);
  B.shade(rect(-100, -100, 2200, 1100), mix('peach', 'rose', 0.22), [0, 180, 0, 720], { a0: 0, a1: 0.8, op: 'source-over', edge: 0, steps: 3, seed: 1 });
  B.sun(1010, 336, 100, { halo: 1.9, strength: 0.5 });
  B.fill(smooth([[-40, 512], [400, 500], [860, 506], [900, 520], [420, 522], [-40, 530]], 3), 'cream', { alpha: 0.5, seed: 2, cast: false });
  B.fill(smooth([[1250, 250], [1500, 242], [1960, 250], [1960, 264], [1500, 260], [1280, 266]], 3), 'cream', { alpha: 0.55, seed: 3, cast: false });
  B.depth(0.4);                                                                // the far hill, grey against the rose, and four trees
  B.fill(smooth([[-300, 900], [-300, 668], [300, 630], [900, 664], [1500, 620], [2300, 652], [2300, 900]], 3), mix('dove', 'stone', 0.35), { seed: 4, grain: 0 });
  B.haze(0.25, 'rose', () => [[160, 250], [330, 190], [1580, 230], [1790, 280]].forEach(([x, h], i) => { const by = 664 - (i > 1 ? 30 : 12); B.fill(rect(x - 2.5, by - h * 0.7, 5, h * 0.7), 'taupe', { edge: 0.3 }); B.fill(ellipse(x, by - h * 0.75, 40 + 6 * i, h * 0.34, 0, 24), mix('clay', 'taupe', 0.3), { seed: 5 + i, grain: Math.PI / 2 }); }));
  B.depth(0.75);                                                               // the roof of the car, low in frame, the sun along it
  B.fill(smooth([[-300, 900], [-300, 760], [500, 716], [1300, 712], [2300, 772], [2300, 900]], 3), T.CAR_SUN.flank, { seed: 9, grain: 0 });
  B.line(smooth([[-300, 762], [500, 718], [1300, 714], [2300, 774]], 3, false), 'cream', 2.6, { alpha: 0.9, seed: 10 });
  B.depth(1);
  B.place(1000, -420 + 620 * down, { sx: 1.75 }, () => T.keys(B, { a, b, c, string: 700 }));
  B.depth(0); B.flare(1010, 336, { strength: 0.8, to: [700, 590] });
  B.end(o);
}

// 6. The car at home by the door at dusk. One window lit. The sun is on the horizon behind the trees on the left,
// and every standing thing throws its shadow long to the right: the tree's along the pavement and up the wall,
// the eaves' on the wall, the house's along the ground, the car's across the road.
// o.ember ('fault' | 'accident' | 'other') with o.stop 1: the stopped ending (frame 7). o.spared ('tow' | 'bonnet'):
// the stopped ending opened (frame 8). o.night, o.lamp, o.stop go to B.end.
export function home(B, t, o = {}) {
  const e = B.ease, u = e.glide(e.span(t, 0, 8)), gy = 590, hx = 1150, cy = 778, sway = o.ember ? 0 : Math.sin(t * 0.9) * 0.4, cx = o.spared ? 1010 : 770;
  B.begin({ seed: o.seed ?? 6, cam: { x: 960, y: 402 - 5 * u, zoom: 1 + 0.035 * u }, ground: mix('paper', 'peach', 0.85) });
  B.depth(0);
  B.shade(rect(-100, -100, 2200, 1100), mix('peach', 'rose', 0.36), [0, 60, 0, 640], { a0: 0, a1: 0.95, op: 'source-over', edge: 0, steps: 3, seed: 1 });
  B.shade(rect(-100, -100, 2200, 1100), 'taupe', [0, 400, 0, -120], { a0: 0, a1: 0.42, edge: 0, steps: 2, seed: 2 });
  B.sun(214, 548, 66, { halo: 1.9, strength: 0.45 });
  B.fill(smooth([[700, 150], [1100, 140], [1960, 150], [1960, 166], [1100, 160], [760, 168]], 3), 'cream', { alpha: 0.45, seed: 2, cast: false });
  B.fill(smooth([[-40, 262], [300, 252], [840, 262], [860, 276], [300, 270], [-40, 280]], 3), 'rose', { alpha: 0.6, seed: 3, cast: false });
  B.depth(0.4); B.haze(0.2, 'rose', () => T.backdrop(B, { base: gy - 14, haze: 0, seed: 12 }));
  B.depth(1);
  B.fill([[-300, gy], [2300, gy], [2300, 646], [-300, 646]], mix('dove', 'stone', 0.6), { seed: 4, grain: 0 });          // pavement
  B.fill([[-300, 646], [2300, 646], [2300, 1000], [-300, 1000]], mix('stone', 'taupe', 0.75), { seed: 5, grain: 0 });    // road
  B.line([[-300, 646], [2300, 646]], 'dove', 2, { alpha: 0.8, seed: 6 });
  const tree = (x, s) => B.place(x, gy + 6, { sx: s }, () => T.tree(B, { season: o.season || 'evening', sway }));
  B.shadow([[412, gy + 2], [hx - 350, gy + 1], [hx - 350, gy + 11], [412, gy + 13]], { alpha: 0.55, seed: 21 });           // the tree's shadow runs along the pavement to the wall ...
  B.shadow([[hx + 350, gy - 2], [2300, gy - 2], [2300, gy + 34], [hx + 350, gy + 12]], { alpha: 0.55, seed: 22 });         // and the house's along the ground
  B.place(hx, gy, { sx: 0.92 }, () => T.house(B, { ember: o.ember, heat: o.heat ?? 1, onWall: () => B.cast({ y0: 0, ax: -306, kx: 0, ky: -1, cross: [1, 0], alpha: 0.5, seed: 23 }, () => B.place(-306, 52, { sx: 0.86 }, () => T.tree(B, { season: 'bare', sway }))) }));   // ... and climbs it
  if (!o.ember) B.fill([[hx - 250, gy], [hx - 132, gy], [hx - 70, 646], [hx - 330, 646]], 'peach', { alpha: 0.5, seed: 7, cast: false });   // the window's light on the pavement
  tree(400, 1.12);
  const car = () => { if (o.spared === 'tow') T.towed(B, () => T.carSide(B, { tones: T.CAR_DUSK })); else T.carSide(B, { tones: T.CAR_DUSK }); if (o.spared === 'bonnet') T.bonnetUp(B, { t }); };
  if (!o.spared) B.cast({ y0: cy, ax: cx, kx: 2.5, ky: -0.15, cross: [1, 0], alpha: 0.6, seed: 24, edge: 1.5 }, () => B.place(cx, cy, { sx: 150 }, () => T.carSide(B)));   // the car's shadow, long across the road
  B.shadow(smooth([[cx - 300, cy + 1], [cx - 170, cy - 6], [cx + 190, cy - 6], [cx + 312, cy + 1], [cx + 190, cy + 8], [cx - 170, cy + 8]], 2), { alpha: 0.75 });
  B.place(cx, cy, { sx: 150 }, car);
  if (o.spared === 'tow') B.place(cx, cy, { sx: 150 }, () => T.towHook(B));
  if (o.spared) { B.depth(1.1); T.rain(B, t, { colour: 'paper', alpha: 0.7, n: 240 }); }        // it rains on what was spared
  B.end(o);
}

// 7. A stopped ending (ruling 38): frame 6 where it stood, every paint gone to deep umber, the lit window gone to a
// coal of its possibility's hue. o.ember: 'fault' (orange) | 'accident' (green) | 'other' (amber). Nothing moves.
export const stopped = (B, t, o = {}) => home(B, 3.4, { ...o, season: o.season || 'bare', ember: o.ember || 'fault', stop: o.stop ?? 1 });
// 8. The stopped ending opened for two seconds (ruling 38): what walking spared you. The same door, the same car
// on a tow hook (or with its bonnet up), in the rain; no hue but the ember. The picture is the stopped one lifted a
// stop and a half by the shot's own look (opts.look.exposure), not repainted.
export const spared = (B, t, o = {}) => home(B, t, { ...o, season: o.season || 'bare', ember: o.ember || 'fault', stop: o.stop ?? 1, lift: o.lift ?? 1, spared: o.spared || 'tow' });

const FRAMES = [kerb, shadows, priceTag, folderCard, keysSun, home, stopped, spared];
export function draw(ctx, t, opts = {}) {
  FRAMES[(opts.frame || 1) - 1](B, t, { drain: opts.drain || 0, tooth: opts.tooth ?? 1, season: opts.season, cam: opts.cam, night: opts.night || 0, lamp: opts.lamp, ...(opts.stop !== undefined ? { stop: opts.stop } : {}), ember: opts.ember, spared: opts.spared, heat: opts.heat, ...(opts.lift !== undefined ? { lift: opts.lift } : {}) });
}
