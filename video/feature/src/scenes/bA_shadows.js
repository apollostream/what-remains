// bA_shadows.js : the two shadows on the pavement (script S02 item 2, third cut; cut list S02.2c, 57.125 to 60.625).
// We have walked round to the pavement and look down at the paving: the kerb, the gutter and the car's sill and
// wheels are along the top of the frame (the car from its other side, nose to the left: the kerb between says
// so). The sun is behind us and to the right, so both shadows lie up the paving and lean left. The seller is only
// ever this shadow: broader, in a hat. Both are thrown by one cast, so where they cross they are one tone.
// Local time 0 is the cut (film 57.125, in the voice's one pause before "and the seller couldn't be nicer"):
//   0.00  the second shadow is well into the frame from the right, at a walk (two steps a second, the head
//         bobbing and the shoulders swaying against the legs): he arrives as he is named
//   0.60 to 0.92  you look round: the shoulders turn to him and the weight comes off the pocket side
//   0.90 to 1.46  his free hand goes to the brim (the forearm folds up against the coat, then the upper arm lifts),
//         the hat lifts and tips forward with a small nod, and the arm goes home the way it came: on "nicer"
//   1.15  he stops beside you: the body runs a little past its feet and rocks back once
//   1.45  his other arm goes out, the hat arm home (the offer comes first)
//   1.50  your arm answers, the elbow first: the upper arm two frames ahead of the forearm, eleven frames
//   T_MEET = 1.958 (film 59.083, the editor's cue shadows-meet, in the silence after "nicer")  the hands meet, as
//         one shape
//   1.98 to 2.40  one pump of the hands (ten frames): the elbows give, the seller's shoulders follow two frames late
//   2.40 to 3.50  it holds, and only the camera goes on: "And the price?" (59.75) is asked over the held hands,
//         and the cut to the tag comes in the breath after the question.
// A pure function of t at any t: before 0 the walk runs back off the frame, past the end the hold goes on.
//   opts.drain 0..1 (the rewind); opts.meet: another local time for the meeting (everything moves with it).
import { createBook, mix, smooth, ellipse, rect } from '../book/book.js';
import * as T from '../book/things.js';
export const id = 'bA_shadows';
export const duration = 3.5;
export const T_MEET = 1.958;
let B;
export function init(ctx) { B = createBook(ctx); }

const YOU_X = 760, YOU_S = 560, THEM_X = 1166, THEM_S = 585, FOOT = 900, ARRIVE = 1.15, SLOW = 0.35, SPEED = 732;
const UP = 0.165, FORE = 0.15, HAND = 0.045;                                  // the kit figure's arm (things.js, figure)
// The figure's arm as two angles [upper, lower] (the kit's: from hanging, positive toward +x) that put the hand's
// middle (or `reach` along it) on the point p; s: the shoulder; both in the figure's own units. The elbow hangs,
// or with `out` stands away from the body (toward +x).
function arm(s, p, reach = FORE + HAND / 2, out = false) {
  const dx = p[0] - s[0], dy = p[1] - s[1], d = Math.min(Math.hypot(dx, dy), (UP + reach) * 0.999), th = Math.atan2(dx, dy);
  const al = Math.acos(Math.min(1, Math.max(-1, (UP * UP + d * d - reach * reach) / (2 * UP * d))));
  const el = [th + al, th - al].map(a => [a, s[0] + UP * Math.sin(a), s[1] + UP * Math.cos(a)]).sort((a, b) => out ? b[1] - a[1] : b[2] - a[2])[0];   // the lower elbow, or the outer
  const k = d / Math.hypot(dx, dy), q = [s[0] + dx * k, s[1] + dy * k];
  return [Math.atan2(Math.sin(el[0]), Math.cos(el[0])), Math.atan2(q[0] - el[1], q[1] - el[2])];                              // both within a half turn of hanging
}
// a point of the page (before the cast) in a figure's own units: the figure stands at x, is S tall and leans by `lean`
const into = (p, x, S, lean) => { const u = (p[0] - x) / S, v = (p[1] - FOOT) / S, c = Math.cos(-lean), s = Math.sin(-lean); return [u * c - v * s, u * s + v * c]; };
const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

export function draw(ctx, t, opts = {}) {
  const e = B.ease, t0 = (opts.meet ?? T_MEET) - T_MEET, s = t - t0, TAU = 2 * Math.PI;   // s: time on the scene's own clock
  // the walk in: a steady pace that slows only in its last step (and runs back before 0)
  const left = s >= ARRIVE ? 0 : s >= ARRIVE - SLOW ? SPEED * (ARRIVE - s) ** 2 / (2 * SLOW) : SPEED * (SLOW / 2 + ARRIVE - SLOW - s);
  const amp = 0.8 * Math.min(1, Math.max(0, (ARRIVE - s) / SLOW)), ph = 0.1 + s, st = amp > 0 ? T.walk(ph, amp) : null;
  const w1 = e.span(s, ARRIVE - 0.14, 0.33), over = 7 * Math.sin(Math.PI * w1), rock = -0.016 * Math.sin(Math.PI * e.span(s, ARRIVE - 0.1, 0.33));   // the stop: past the feet, and back
  const sx = THEM_X + left - over, bob = -13 * amp * Math.abs(Math.sin(TAU * ph));
  const offer = e.glide(e.span(s, 1.45, T_MEET - 1.45), 0.9);
  // you: you look round as he comes (0.6 to 0.9: the shoulders turn to him and the weight comes off the pocket side); your arm answers his,
  // the elbow first: the upper arm is two frames ahead of the forearm, eleven frames in all
  const ack = e.glide(e.span(s, 0.6, 0.32), 1), ansU = e.glide(e.span(s, 1.5, T_MEET - 1.5 - 0.04), 0.9), ansL = e.glide(e.span(s, 1.583, T_MEET - 1.583), 0.9), answer = ansL;
  const pw = e.span(s, T_MEET + 0.02, 0.42), pump = Math.sin(TAU * pw), pw2 = e.span(s, T_MEET + 0.103, 0.42);   // one pump; the shoulders two frames behind
  const H = 0.9;                                                              // the hat: the hand starts for the brim here
  const tip = e.glide(e.span(s, H + 0.09, 0.2), 1) * (1 - e.glide(e.span(s, H + 0.36, 0.14), 1)), fore = e.glide(e.span(s, H, 0.15), 1) * (1 - e.glide(e.span(s, H + 0.44, 0.12), 1));   // up: the forearm folds, then the upper arm lifts; down: the upper arm first, then the forearm unfolds against the coat
  const lift = e.glide(e.span(s, H + 0.22, 0.09), 1) * (1 - e.glide(e.span(s, H + 0.4, 0.085), 1)), nod = Math.sin(Math.PI * e.span(s, H + 0.17, 0.38));
  const push = e.glide(e.span(s, -0.4, 4.6), 1);
  B.begin({ seed: 2, cam: { x: 960 - 70 * push, y: 402 + 12 * push, zoom: 1.02 + 0.05 * push }, ground: mix('paper', 'dove', 0.42) });
  B.depth(1);
  B.fill(rect(-40, -40, 2000, 900), mix('paper', 'dove', 0.42), { seed: 1, edge: 0, grain: 0.02 });
  for (let i = -1; i < 9; i++) B.line([[i * 300 - 40, 262], [i * 372 + 150, 830]], 'taupe', 1.3, { alpha: 0.3, seed: i + 9 });          // paving joints
  [[402, 0.3], [560, 0.26], [742, 0.22]].forEach(([y, a], i) => B.line([[-20, y], [1940, y - 8]], 'taupe', 1.2, { alpha: a, seed: i }));
  B.fill([[-40, -40], [1960, -40], [1960, 212], [-40, 222]], mix('dove', 'stone', 0.5), { seed: 3, grain: 0 });                        // the road, beyond the kerb
  B.fill([[-40, 222], [1960, 212], [1960, 254], [-40, 264]], mix('paper', 'dove', 0.12), { seed: 4, brush: 0.6 });                     // the kerb stone, lit
  B.fill([[-40, 215], [1960, 205], [1960, 213], [-40, 223]], 'taupe', { seed: 5, alpha: 0.55, edge: 0.5 });                            // its face, turned from us
  for (let i = 0; i < 6; i++) B.line([[i * 372 + 60, 218], [i * 372 + 66, 262]], 'taupe', 1.1, { alpha: 0.3, seed: i + 30 });
  B.shadow(smooth([[150, 196], [700, 190], [1340, 192], [1420, 200], [1340, 207], [160, 208]], 2), { alpha: 0.8, seed: 8 });           // the car stands on a thin line of its own dark
  B.place(790, 199, { sx: -322, sy: 322 }, () => T.carSide(B));                                                                         // the car's sill and wheels, in the kit's side view, cropped by the top of frame
  [[330, 590, 0.4], [905, 772, -0.7], [200, 400, 0.2]].forEach(([x, y, r], i) => {                                                     // a few leaves, each with its own long shadow, clear of where the shadows go
    B.shadow(ellipse(x - 24, y - 20, 26, 5, 0.7, 14), { alpha: 0.5, seed: 40 + i });
    B.fill(ellipse(x, y, 15, 7, r, 14), i % 2 ? 'rose' : 'clay', { seed: 30 + i, brush: 0 });
  });
  // where the hands meet, on the page before the cast: it dips and comes back once, and both elbows give to it
  const M = [962, 556 + 15 * pump];
  // you: standing, one hand in your jacket pocket as at the kerb; you turn a little to meet them, and your arm answers theirs
  const yl = 0.055 * ack + 0.012 * answer, ys = [0.094, -0.782], yt = arm(ys, into(M, YOU_X, YOU_S, yl));
  const you = { ...T.YOU, lean: yl, armR: [0.09 + (yt[0] - 0.09) * ansU, 0.05 + (yt[1] - 0.05) * ansL], armL: [-0.62, 0.74],
    legR: lerp([0.13, -0.03], [0.06, 0.03], ack), legL: lerp([-0.05, -0.03], [-0.12, 0.03], ack) };
  // the seller: walks in, stops, offers a hand, one pump, a touch of the hat
  const sway = st ? 0.04 * amp * Math.sin(TAU * ph) : 0, tl = -0.035 * offer + rock + sway - 0.006 * Math.sin(TAU * pw2) - 0.02 * nod, b = T.SELLER.build;
  const ts = [-(0.112 * b + 0.026 * b - 0.04 * b), -0.782], fs = [-ts[0], -0.782];                                                      // their shoulders: the offering arm, the free arm
  const hang = st ? st.armL : [-0.12, -0.03], brim = [0.094, -0.967 - 0.024 * lift];
  // the free arm: tucked against the coat; for the hat the forearm folds up across the chest ahead of the upper arm,
  // so the hand comes up inside the body's own shadow and shows first at the shoulder: no wing
  const free0 = st ? lerp([0.05, -0.03], st.armR, Math.min(1, amp / 0.5)) : [0.05, -0.03], freeT = arm(fs, brim, FORE + HAND * 0.8, true);
  const them = { ...T.SELLER, ...(st || {}), hat: 0, lean: tl, armL: lerp(hang, arm(ts, into(M, sx, THEM_S, tl)), offer),
    armR: [free0[0] + (freeT[0] - free0[0]) * tip, free0[1] + (-Math.PI - free0[1]) * fore + (freeT[1] - 2 * Math.PI * (freeT[1] > 0) + Math.PI) * tip] };
  const hat = () => B.place(brim[0], brim[1], { rot: -0.2 * lift }, () => B.place(-0.094, 0.967, {}, () => {                           // the kit's hat as its own piece: it lifts and tips about the hand
    B.fill(smooth([[-0.092, -0.972], [-0.05, -0.982], [0.05, -0.982], [0.092, -0.972], [0.088, -0.962], [-0.088, -0.962]], 1), 'umber', { seed: 10, edge: 0.7, brush: 0 });
    B.fill(smooth([[-0.05, -0.975], [-0.046, -1.02], [0.046, -1.02], [0.05, -0.975]], 1), 'umber', { seed: 11, edge: 0.7, brush: 0 });
  }));
  B.cast({ y0: FOOT, ax: 963, ky: -1.0, kx: -0.5, cross: [1, 0.05], fade: 0.85, far: 560, edge: 1.7, alpha: 0.7, seed: 9 }, () => {
    B.place(YOU_X, FOOT, { sx: YOU_S }, () => T.figure(B, you));
    B.place(sx, FOOT + bob, { sx: THEM_S }, () => { T.figure(B, them); B.place(0, 0, { rot: tl }, hat); });
  });
  B.end({ drain: opts.drain || 0 });
}
