// bB_keys.js : the keys on the string of a blank paper tag (ruling 27; cut list S02.6, and S10.1 in neutral dusk).
// Drawn with the picture-book kit (src/book/STYLE.md), after its style frame 5 and its model sheet: a fat fob key,
// a door key with cut teeth, a ring, a blank cream tag with a rose eyelet. No hand: the string leaves the top of
// frame. We are low at the nose and look along the bonnet at the sun.
//   S02.6 (no mode): local 0 = the cut at 64.5; 4.5 s.
//     0.15  the keys come down into frame against the sun and are hanging by 1.45 ("the keys", 66.0)
//     3.00  the two keys swing together and touch once (key sound 1, 67.5), and part
//           all the while the bunch turns slowly on its string; its long shadow lies down the bonnet toward us
//   S10.1 (opts.mode 'give'): local 0 = the cut at 442.5; 10 s. The same place, the sun gone (opts.dusk).
//     The camera is tilted down a little from S02's, so that there is a bonnet to fall to: 250 px under the keys.
//     0.0   the keys hang over the bonnet, all but still       2.6 to 3.9  "hold out": they are brought toward us, a sixth larger,
//                                                               and their shadow slides down the bonnet with them
//     6.50  the string is let go (449.0): for six frames the hand opens, the string slackens, the keys dip
//     6.75  they fall, on gravity's spacing                    7.00  the fob's tip is on the metal (key sound 3, 449.5)
//     7.0 to 7.3  the keys fall over, rock once and lie        7.05 to 8.1  the tag, which trailed 35 degrees behind them, comes
//                                                               down after them, turns once and lies flat; the string follows
// No subframes anywhere: nothing in a drawn frame is blurred (STYLE.md rule 8).
//   opts.drain   0..1 every paint to the grey of its own lightness (S10: 1).
//   opts.dusk    0..1 the sun has set: no disc, no flare, no line of sun on the bonnet, the sky a step darker (S10: 1).
// The bunch is the kit's T.keys, redrawn here part by part because the parts must come apart when they land
// (T.keys turns them together and cannot turn the tag over).
import { createBook, anim, mix, smooth, ellipse, rect, rrect } from '../book/book.js';
export const id = 'bB_keys';
export const duration = 10;
let B;
export function init(ctx) { B = createBook(ctx); }

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
const K = 1.6, LINE = 704, LF = 226;                                         // S02: scale of the bunch; where its shadow starts on the bonnet. LF: hinge to the fob's tip
const TILT = 64, K0 = 1.3, K1 = 1.5, LINE0 = 704, LINE1 = 752, FALL = 250, LIE = 0.45;   // S10: the camera's tilt; the bunch before and after it is held out; the line it lies on; its fall; how flat a lying thing is seen
export const T_TOUCH = 3.0, T_HOLD = 2.6, T_GO = 6.5, T_METAL = 7.0;
const BONNET = smooth([[-300, 900], [-300, 668], [500, 620], [1300, 614], [2300, 680], [2300, 900]], 3);

// ------------------------------------------------------------------ the parts, each with the hinge (the foot of the ring) at its origin
const PART = {
  tag(B, paper, ink) {
    B.line([[0, 0], [-2, 40]], 'rose', 1.8, { alpha: 0.9, edge: 0 });
    const P = [[-50, 54], [-22, 34], [22, 34], [50, 54], [50, 250], [-50, 250]];
    B.fill(P, paper, { seed: 86, grain: Math.PI / 2 }); B.shade(P, 'peach', [-10, 0, 80, 0], { a0: 0, a1: 0.3, seed: 86, steps: 1 });
    B.fill(ellipse(0, 52, 8.5, 8.5, 0, 16), 'rose', { edge: 0.3, cast: false, brush: 0 }); B.fill(ellipse(0, 52, 3.6, 3.6, 0, 10), ink, { edge: 0, alpha: 0.8, cast: false });
  },
  fob(B, paper, ink) {                                                         // the car key: a fat fob, one button, a plain blade
    B.fill(rrect(-31, 0, 62, 92, [16, 16, 24, 24]), ink, { seed: 82, brush: 0 }); B.fill(ellipse(0, 12, 8, 6, 0, 14), paper, { edge: 0.2, cast: false, alpha: 0.92, brush: 0 });
    B.fill(ellipse(0, 56, 13, 13, 0, 20), 'taupe', { edge: 0.3, cast: false, brush: 0 });
    B.fill([[-9, 80], [9, 80], [9, 214], [3, 226], [-9, 226]], ink, { seed: 83, edge: 0.4, brush: 0 });
  },
  door(B, paper, ink) {                                                        // the door key: a round head, cut teeth
    B.fill(ellipse(0, 28, 25, 25, 0, 28), ink, { seed: 84, brush: 0 }); B.fill(ellipse(0, 16, 8, 7, 0, 14), paper, { edge: 0.2, cast: false, alpha: 0.92, brush: 0 });
    const len = 170; B.fill([[-8, 50], [8, 50], [8, len - 10], [0, len], [-8, len - 10], [-8, len - 30], [-15, len - 36], [-15, len - 52], [-8, len - 58], [-8, len - 74], [-14, len - 80], [-14, len - 92], [-8, len - 98]], ink, { seed: 85, edge: 0.4, brush: 0 });
  },
  ring(B, paper, ink) { B.line(ellipse(0, -22, 25, 25, 0, 30), ink, 4.2, { closed: true, alpha: 1, edge: 0.3 }); },
};
// The bunch at hinge H. Each part: rot (0 hangs straight down; positive swings it to the left), flat (1 upright
// in the picture, less as it lies down on the bonnet), turn (its width, as a cut-out turned on its string).
function bunch(B, H, p, { paper = 'cream', ink = 'umber' } = {}) {
  const K = p.K;
  const one = (name, q) => B.place(H[0], H[1], { sx: K, sy: K * (q.flat ?? 1) }, () => B.place(0, 0, { rot: q.rot }, () => B.place(0, 0, { sx: q.turn ?? 1, sy: 1 }, () => PART[name](B, paper, ink))));
  if (p.tagUnder) one('tag', p.tag);
  one('fob', p.fob); one('door', p.door); one('ring', p.ring);
  if (!p.tagUnder) one('tag', p.tag);
}

// ------------------------------------------------------------------ the two clocks
// S02: come down, hang, turn, touch once.
function take(t, e) {
  const down = e.settle(e.span(t, 0.15, 1.3)), s = t - 0.55;
  const a = anim.swing(s, 0.05, 2.2, 3.2, 0.4), tw = 0.86 + 0.13 * Math.sin(TAU * (t - 0.3) / 5.2);
  const w = clamp((t - 2.5) / 0.5), sT = Math.max(t - T_TOUCH - 2 / 24, 0), hit = t >= T_TOUCH ? Math.exp(-(t - T_TOUCH) / 0.13) : 0, CLOSE = 0.36;
  // the keys close on each other, meet at 3.0 a little short of covering one another (both blades are seen), stay
  // together two frames, and spring apart; the ring is knocked and the tag answers
  const c = t < T_TOUCH ? anim.swing(anim.lag(s, 0.09), 0.13, 0.9, 1.8) * (1 - w) - CLOSE * w * w : -CLOSE * Math.exp(-sT / 0.2) * Math.cos(TAU * sT / 0.62);
  const kick = hit * Math.sin(TAU * (t - T_TOUCH) / 0.26);
  const b = anim.swing(anim.lag(s, 0.16), 0.3, 1.5, 2.2) + 0.07 * kick;
  const P = [1004, -660], L = 790 - 520 * (1 - down), ring = [P[0] + L * Math.sin(a), P[1] + L * Math.cos(a)];
  return { P, H: [ring[0] - 46 * K * Math.sin(-a), ring[1] + 46 * K * Math.cos(a)], top: ring, string: null, line: LINE,
    part: { K, tag: { rot: -a + b - 0.24, turn: tw }, fob: { rot: -a + 0.44 + c, turn: tw }, door: { rot: -a + 0.12 + 0.6 * c, turn: tw }, ring: { rot: -a + 0.09 * kick, turn: tw }, tagUnder: true } };
}
// S10: hang, hold out, let go, land, lie.
function give(t, e) {
  const hold = e.glide(e.span(t, T_HOLD, 1.3)), sh = t - T_HOLD - 0.25, Kg = lerp(K0, K1, hold), line = lerp(LINE0, LINE1, hold);
  const a = 0.012 * Math.sin(TAU * t / 2.3 + 1) + (sh > 0 ? -0.045 * Math.exp(-sh / 1.5) * Math.sin(TAU * sh / 2.3) : 0);     // all but still; then the lag of being carried
  const b0 = 0.035 * Math.sin(TAU * t / 1.7) + (sh > 0 ? 0.16 * Math.exp(-sh / 1.2) * Math.sin(TAU * (sh - 0.12) / 1.5) : 0);
  const c0 = sh > 0 ? 0.06 * Math.exp(-sh / 0.9) * Math.sin(TAU * (sh - 0.08) / 0.9) : 0, tw0 = 0.9 + 0.08 * Math.sin(TAU * t / 6.1 + 0.5);
  // the hinge hangs so that the fob's tip is FALL above the line it will lie on once the keys are held out
  const Hy = lerp(LINE0 - 262, LINE1 - FALL, hold) - LF * Kg * Math.cos(0.44), L = 790, P = [lerp(880, 985, hold), Hy - 46 * Kg - L];
  const ring0 = [P[0] + L * Math.sin(a), P[1] + L * Math.cos(a)], H0 = [ring0[0] + 46 * Kg * Math.sin(a), ring0[1] + 46 * Kg * Math.cos(a)];
  if (t <= T_GO) return { H: H0, top: ring0, P, string: null, line, part: { K: Kg, tag: { rot: -a + b0 - 0.24, turn: tw0 }, fob: { rot: -a + 0.44 + c0, turn: tw0 }, door: { rot: -a + 0.12 + 0.6 * c0, turn: tw0 }, ring: { rot: -a, turn: tw0 }, tagUnder: true } };
  // let go. Six frames in which the hand opens (the string slackens, the keys dip 10 px), then six of falling, each
  // step longer than the last, fastest at contact. The bunch falls as it hung.
  const tau = clamp((t - T_GO) / (T_METAL - T_GO)), f = tau < 0.5 ? 0.04 * (2 * tau) ** 2 : 0.04 + 0.16 * (tau - 0.5) + 3.52 * (tau - 0.5) ** 2, s = t - T_METAL;
  const tipX = H0[0] - LF * Kg * Math.sin(0.44), tipY = line - FALL * (1 - f);
  // on the metal the keys fall over to the left about the fob's tip (seven frames, quickening), rock once and lie
  const o = s / 0.29, over = s <= 0 ? 0 : o < 1 ? o * o : 1 - 0.045 * Math.exp(-(s - 0.29) / 0.09) * Math.abs(Math.sin(Math.PI * (s - 0.29) / 0.17));
  const thF = lerp(0.44, 1.42, over), flat = lerp(1, LIE, over);
  const H = [tipX + LF * Kg * Math.sin(thF), tipY - LF * Kg * Math.cos(thF) * flat];
  // the tag: paper. It trails the falling ring by 35 degrees at most, then comes over to the right after the keys,
  // turning once, and lies flat with one small lift of its far end
  const dn = clamp((s - 0.05) / 1.0), fall = dn * dn * (3 - 2 * dn), sl = s - 1.05;
  const up = clamp(s / 0.29), tagRot = s <= 0 ? lerp(-0.24 + b0 - a, -0.85, f) : lerp(lerp(-0.85, -2.05, up * (2 - up)), -Math.PI / 2 - 0.12, fall) + (sl > 0 ? 0.045 * Math.exp(-sl / 0.14) * Math.sin(TAU * sl / 0.34) : 0);   // as the ring goes down under it the tag is left standing up, then sinks
  const cs = Math.cos(TAU * fall), tagTurn = s <= 0 ? lerp(tw0, 1, tau) : Math.abs(cs) < 0.07 ? (cs < 0 ? -0.07 : 0.07) : cs, tagFlat = s <= 0 ? 1 : lerp(1, 0.5, fall * fall);
  const doorRot = lerp(0.12, 1.86, over) - (s > 0.31 ? 0.06 * Math.exp(-(s - 0.31) / 0.1) * Math.sin(TAU * (s - 0.31) / 0.22) : 0);
  // the string: slack from the first frame. Its top end is free and falls slower than the keys (it is only string),
  // so it bows; every point of it goes on down until it reaches the bonnet, and lies where it came down, in a
  // loose curve to the left behind the keys.
  const top = [H[0] - 46 * Kg * flat * Math.sin(lerp(0, 0.5, over)), H[1] - 46 * Kg * flat], str = [], g = t - T_GO;
  for (let i = 0; i <= 40; i++) {
    const q = i / 40, hs = 760 * q;
    const lieX = top[0] - 40 * q - 640 * Math.pow(q, 1.3) + 26 * Math.sin(8 * q) * q, lieY = line - 62 - 52 * Math.sin(Math.PI * Math.pow(q, 0.8)) * (1 - 0.45 * q) + 24 * q;
    const loose = Math.min(1, g / 0.42), slack = loose * (26 + 96 * q) * Math.sin(Math.PI * q * 2.6 + 2.2 * g) * Math.min(1, 3 * q);   // it buckles as it falls: more toward the free end
    let x = top[0] + (P[0] - top[0]) * q * Math.max(0, 1 - g / 0.5) + slack, y = top[1] - hs * (1 - 0.42 * loose * (0.4 + 0.6 * q));
    if (s > 0) {
      const fallen = (line - 46 * Kg - hs * 0.9) + (520 + 300 * q) * s + 500 * s * s;                                // each point's own fall after the keys have stopped
      y = Math.max(y, Math.min(fallen, lieY)); const near = clamp(1 - (lieY - y) / 220); x = x + (lieX - x) * near * near;
    }
    str.push([x, y]);
  }
  str[0] = top;
  return { H, top, P, string: str, line, landed: clamp(s / 0.29), lain: clamp((s - 0.2) / 0.9), part: { K: Kg, tag: { rot: tagRot, turn: tagTurn, flat: tagFlat }, fob: { rot: thF, flat }, door: { rot: doorRot, flat }, ring: { rot: lerp(0, 0.5, over), flat }, tagUnder: s < 0.55 } };
}

// The sky of the keys' shot: three cut bands of rose on a peach ground, the sun, two bars of cloud. bB_card.js ends
// its move on this same sky, so that the cut at 64.5 is a match on the disc.
export const SKY_GROUND = mix('paper', 'peach', 0.55), SUN = [1010, 318, 96];
export function sky(B, dusk = 0, sun = 1) {
  B.depth(0);
  B.shade(rect(-100, -100, 2200, 1100), 'rose', [0, 110, 0, 640], { a0: 0, a1: 0.55, op: 'source-over', edge: 0, steps: 3, seed: 1 });
  if (dusk) B.shade(rect(-100, -100, 2200, 1100), 'taupe', [0, 520, 0, -60], { a0: 0.12 * dusk, a1: 0.5 * dusk, edge: 0, steps: 2, seed: 2 });
  if (dusk < 1 && sun) B.sun(SUN[0], SUN[1], SUN[2], { halo: 1.9, strength: 0.5 * (1 - dusk) });
  B.fill(smooth([[-40, 452], [400, 440], [860, 446], [900, 460], [420, 462], [-40, 470]], 3), 'cream', { alpha: 0.5, seed: 2, cast: false });
  B.fill(smooth([[1250, 226], [1500, 218], [1960, 226], [1960, 240], [1500, 236], [1280, 242]], 3), 'cream', { alpha: 0.55, seed: 3, cast: false });
}

export function draw(ctx, t, opts = {}) {
  const e = B.ease, dusk = opts.dusk || 0, giveMode = opts.mode === 'give', k = giveMode ? give(t, e) : take(t, e), G = giveMode ? 1 : 0;
  B.begin({ seed: 5, cam: { x: 960, y: 402 + TILT * G + e.breath(t, 2, 3), zoom: 1.02 + 0.012 * e.glide(e.span(t, 0, duration)) }, ground: SKY_GROUND });
  sky(B, dusk);
  B.depth(0.4);                                                                // the far hill, grey against the rose, and four trees
  B.fill(smooth([[-300, 900], [-300, 584], [300, 546], [900, 580], [1500, 536], [2300, 568], [2300, 900]], 3), mix(mix('dove', 'stone', 0.35), mix('stone', 'taupe', 0.3), dusk), { seed: 4, grain: 0 });
  B.haze(0.25, 'rose', () => [[160, 250], [330, 190], [1580, 230], [1790, 280]].forEach(([x, h], i) => { const by = 580 - (i > 1 ? 30 : 12); B.fill(rect(x - 2.5, by - h * 0.7, 5, h * 0.7), 'taupe', { edge: 0.3 }); B.fill(ellipse(x, by - h * 0.75, 40 + 6 * i, h * 0.34, 0, 24), mix('clay', 'taupe', 0.3), { seed: 5 + i, grain: Math.PI / 2 }); }));
  B.depth(1);                                                                  // the bonnet, low in frame, the sun along its edge
  B.fill(BONNET, mix('stone', 'taupe', 0.45), { seed: 9, grain: 0 });
  const low = 70 * G;                                                          // S10 looks down on more of it: the sky in the lacquer reaches further toward us
  B.inside(BONNET, { seed: 9 }, () => B.fill(smooth([[-300, 560], [1000, 540], [2300, 580], [2300, 742 + low], [1500, 752 + low], [900, 760 + low], [300, 748 + low], [-300, 728 + low]], 3), dusk ? mix(mix('dove', 'peach', 0.3), mix('stone', 'dove', 0.55), dusk) : mix('dove', 'peach', 0.3), { seed: 11, cast: false, grain: 0.02, gap: false }));   // the sky lying in the lacquer: one shape, where the keys will lie
  B.line(smooth([[-300, 670], [500, 622], [1300, 616], [2300, 682]], 3, false), dusk ? mix('cream', 'stone', 0.5 * dusk) : 'cream', 2.6, { alpha: 0.9, seed: 10 });
  const paint = { paper: 'cream', ink: 'umber' };
  // what the bunch throws on the bonnet. In the air: a long shadow toward us (the sun is behind it); in S10, with
  // only the sky for a light, a squat one almost under them, which slides toward us as they are held out and closes
  // on them as they come down. Lying: each part keeps its own dark close under it.
  const lying = k.landed || 0;
  B.inside(BONNET, { seed: 9 }, () => {
    if (lying < 1) B.cast(giveMode ? { y0: k.line + 4, ax: k.H[0], kx: -0.05, ky: 0.11, cross: [1, 0.02], alpha: 0.4 * (1 - lying), seed: 12, edge: 1.5 }
      : { y0: LINE - 96, ax: k.H[0], kx: -0.12, ky: 0.56, cross: [1, 0.02], alpha: 0.6 - 0.34 * dusk, seed: 12, edge: 1.5 }, () => bunch(B, k.H, k.part, paint));
    if (lying > 0) B.cast({ y0: 0, ax: 0, kx: 0, ky: -1, cross: [1, 0], alpha: 0.5 * lying, seed: 13, edge: 1.2 }, () => B.place(-7, 7, {}, () => bunch(B, k.H, k.part, paint)));
    if (k.string && k.lain > 0) B.line(k.string.filter(p => p[1] >= k.line - 130).map(p => [p[0] - 4, p[1] + 5]), 'umber', 3, { alpha: 0.3 * k.lain, edge: 0 });
  });
  const cord = k.string ? mix('clay', 'umber', 0.7 * k.lain) : 'clay';        // lying, the string is a dark line on the lacquer
  if (k.string) B.line(k.string, cord, 3 - 0.6 * k.lain, { alpha: 0.95, seed: 81, edge: 0 });
  else B.line([k.P, k.top], 'clay', 3, { alpha: 0.95, seed: 81, edge: 0 });
  bunch(B, k.H, k.part, paint);
  if (dusk < 1) { B.depth(0); B.flare(SUN[0], SUN[1], { strength: 0.8 * (1 - dusk), to: [700, 590] }); }
  B.end({ drain: opts.drain || 0 });
}
