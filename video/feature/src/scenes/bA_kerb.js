// bA_kerb.js : the real kerb gives way to the drawn one, and the first picture of the first telling (ruling 27;
// STYLE.md "The hand-over"; cut list S01.3 from 15.0, and S02.1). One take, no cut. Local time IS film time:
// register it with offset = start.
//   15.0 to 20.0   the photographed kerb (the kerb world under Shot K's own rig, clock and sample pattern, carried
//                  on from kA_open's locked frame at 15.0). The camera pushes along its own axis and does nothing
//                  else: a drawing can follow a push, and cannot follow a walk round the car. The push is 0.6 m
//                  by 22.5 (the art director's tested figure), which is as long as the photograph is on screen.
//   20.0 to 23.5   the hand-over, ending on "You've already decided" (23.5). The dusk gathers into flat bands and
//                  the sky comes in as the kit brings it (three bands, lightest first: 20.5 to 21.4). Then the day
//                  arrives as cut paper, each thing whole and in its final paint behind one slanting dry edge that
//                  crosses from the lamp's side: the far trees (21.15), the hedge and the lamp post (21.4), the
//                  pavement (21.6), the car as one cut-out (the edge crosses it in four frames at about 22.0 to 22.15), the road (done on the bar line, 22.5).
//                  From there the picture is all drawing. The long shadows then grow out of the things that
//                  throw them (22.45 to 23.05), and the lines of sun on the car come last (22.95 to 23.45).
//   23.5 to 28.5   the drawn kerb in low sun. We come round the front quarter: the camera trucks toward the nose
//                  and pushes in, so the far street, the car and a bough near the lens slide at three rates and
//                  the car settles on the left third with the road open in front of it. Your shadow comes with
//                  you: it lies up the road toward the car, walks four slow steps and stops as the camera stops
//                  (27.5, on the end of "make sure"), settling its weight. The sun lies along the bonnet's edge
//                  from 24.3; at 27.75 the sky slides once across the side glass, a slash of cream, and is gone in ten frames.
// It is a pure function of (t, opts) at any t, in any order; before 15.0 it is the photograph at Shot K's camera,
// past 28.5 the held frame goes on.
//   opts.drain    0..1: every paint to the grey of its own lightness (the rewind).
//   opts.drawn    true: the drawing only, at every t (no photograph is rendered: for the rewind's samples).
//   opts.hand     a number: force the hand-over's value (1 the photograph, 0 the drawing; linear in its clock:
//                 hand = 1 - (clock - 20.0) / 3.5).
//   opts.home     true: the home camera (Shot K's framing) and Shot K itself underneath at its time opts.kt
//                 (default 0): the rewind's return. With hand 1 the output is Shot K's frame.
//   opts.quality  the photograph's tier (for looking: 'preview'). Without it Shot K's own.
import { createBook, mix, smooth, limb } from '../book/book.js';
import * as T from '../book/things.js';
import { createWorld, SHOT_K } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
export const id = 'bA_kerb';
export const duration = 28.5;
export const T_PUSH = 15.0, T_HAND0 = 20.0, T_DRAWN = 22.5, T_HAND1 = 23.5, T_STOP = 27.5, T_END = 28.5;
const CAR_DIST = 15.3;                       // metres from Shot K's lens to the car's near flank, along the axis
const DX = 250, DY = 40;
export const T_GLINT = 27.75;
// the car's side glass, as things.js draws it (the kit keeps its outlines to itself)
const DLO = smooth([[1080, 446], [1080, 446], [1058, 412], [1039, 391], [1039, 391], [960, 387], [884, 389], [836, 396], [800, 408], [772, 422], [752, 436], [738, 448], [738, 448], [806, 449], [960, 449]], 2);                     // where the rostrum camera has gone by T_STOP: the car on the left third

// The distance run at time t by something whose speed goes in straight lines through the knots [t, speed]:
// at rest before the first knot, at the last knot's speed after it. Every move here is one of these.
const run = (K, t) => { let s = 0;
  for (let i = 0; i + 1 < K.length && t > K[i][0]; i++) { const [a, va] = K[i], [b, vb] = K[i + 1], x = Math.min(t, b); s += (va + (va + (vb - va) * (x - a) / (b - a))) / 2 * (x - a); }
  const L = K[K.length - 1]; return t > L[0] ? s + L[1] * (t - L[0]) : s; };
// The push: slow while the photograph is on screen (zoom 1.040 at 22.5 is 0.59 m of camera), quicker once the
// drawing has taken over, at rest by 27.5 with the frame 15% in.
const ZK = [[T_PUSH, 0], [17, 0.0062], [T_DRAWN, 0.0062], [24.2, 0.0294], [26.3, 0.0294], [T_STOP, 0]];
const TK = [[23.3, 0], [24.6, 1], [26.2, 1], [T_STOP, 0]], TRUCK = run(TK, T_STOP);   // the truck round the front quarter
export const zoomAt = t => 1 + run(ZK, t);
export const pushAt = t => CAR_DIST * (1 - 1 / zoomAt(t));          // metres along Shot K's axis: what the photographed camera does
export const truckAt = t => run(TK, t) / TRUCK;                      // 0 at home, 1 where we stop
export function camAt(t) { const k = truckAt(t); return { x: 960 + DX * k, y: 402 + DY * k, zoom: zoomAt(t) }; }

// The photograph is the kerb lead's world itself, made as shotK.js and kA_open.js make it and drawn with their rig,
// clock, quality and seed, so that 15.0 here is kA_open's 15.0 to the pixel (the look scene `kerb` is not: its
// world carries a prop and its sample pattern differs).
const AXIS = (() => { const d = SHOT_K.target.map((x, i) => x - SHOT_K.eye[i]), n = Math.hypot(...d); return d.map(x => x / n); })();
let B, world, BOUGH, join;
export async function init(ctx) {
  B = createBook(ctx); world = await createWorld(ctx);
  // Where the mask is not black the drawing has arrived; elsewhere the photograph (already flattened) still shows.
  join = ctx.shader(`uniform sampler2D uX, uD, uM;
void main(){ float m = smoothstep(0.004, 0.03, dot(texture(uM, vUv).rgb, vec3(0.2126, 0.7152, 0.0722))); o = vec4(mix(texture(uX, vUv).rgb, texture(uD, vUv).rgb, m), 1.0); }`);
  // The bough of the tree we come round, far nearer than anything else in the picture. Built once: a spine, five
  // twigs, leaves in pairs along each twig, all leaning one way.
  const rnd = ctx.math.mulberry32(23), twigs = [], leaves = [];
  const spine = smooth([[-640, 196], [-470, 206], [-330, 232], [-200, 250], [-90, 284], [-8, 300], [46, 330]], 3, false);
  [[0.30, 1.05, 150], [0.44, -0.95, 120], [0.58, 1.0, 170], [0.72, -0.8, 110], [0.86, 0.9, 120], [0.985, 0.25, 90]].forEach(([u, a, len], k) => {
    const p = spine[Math.round(u * (spine.length - 1))], q = spine[Math.min(spine.length - 1, Math.round(u * (spine.length - 1)) + 2)];
    const dir = Math.atan2(q[1] - p[1], q[0] - p[0]) + a, n = Math.round(len / 34), end = [p[0] + Math.cos(dir) * len, p[1] + Math.sin(dir) * len];
    twigs.push([p, end]);
    for (let i = 1; i <= n; i++) for (const side of [-1, 1]) {
      if (i === n && side === 1) continue;
      const f = (i - (side > 0 ? 0.35 : 0)) / n, x = p[0] + (end[0] - p[0]) * f, y = p[1] + (end[1] - p[1]) * f, la = dir + side * (0.75 + 0.2 * rnd()), L = 27 + 9 * rnd();
      leaves.push({ x: x + Math.cos(la) * L, y: y + Math.sin(la) * L, a: la, L, w: 10.5 + 3 * rnd(), c: rnd(), k });
    }
    leaves.push({ x: end[0] + Math.cos(dir) * 26, y: end[1] + Math.sin(dir) * 26, a: dir, L: 30, w: 12, c: rnd(), k });
  });
  BOUGH = { spine, twigs, leaves };
}
// It hangs in from the right (the drawing is made facing left and mirrored), in clay and rose with a few darker
// leaves: it frames the open road and does not weigh against the car.
function bough(t) {
  const sw = 0.007 * Math.sin(t * 0.9) + 0.004 * Math.sin(t * 2.3 + 1), wood = mix('taupe', 'clay', 0.25), dark = mix('clay', 'taupe', 0.45);
  B.place(1975, 0, { sx: -1, sy: 1 }, () => B.place(-640, 168, { rot: sw }, () => B.place(640, -196, {}, () => {
    const S = BOUGH.spine, n = S.length, top = S.map((p, i) => [p[0], p[1] - (11 - 9 * i / n)]), bot = S.map((p, i) => [p[0], p[1] + (11 - 9 * i / n)]).reverse();
    B.fill([...top, ...bot], wood, { seed: 31, edge: 0.8, grain: 0.2 });
    BOUGH.twigs.forEach(([p, q], i) => B.fill(limb(p[0], p[1], q[0], q[1], 3.6, 1.6, 3), wood, { seed: 32 + i, edge: 0.4, brush: 0 }));
    BOUGH.leaves.forEach((l, i) => {                                           // a leaf: a pointed oval; one in five is the accent
      const c = Math.cos(l.a), s = Math.sin(l.a), P = smooth([[-l.L, 0], [-l.L, 0], [-l.L * 0.2, -l.w], [l.L * 0.55, -l.w * 0.8], [l.L, 0], [l.L, 0], [l.L * 0.55, l.w * 0.8], [-l.L * 0.2, l.w]], 2)
        .map(([x, y]) => [l.x + x * c - y * s + 3 * Math.sin(t * 1.7 + i) * 0.4, l.y + x * s + y * c]);
      B.fill(P, l.c < 0.2 ? 'rose' : l.c < 0.72 ? 'clay' : dark, { seed: 40 + i, edge: 0.6, brush: 0.7, gap: false });
    });
  })));
}
const photoCam = t => { const s = pushAt(t); return world.camera({ ...SHOT_K, eye: SHOT_K.eye.map((x, i) => x + AXIS[i] * s) }); };
// straight true: into the current target, with nothing between the world and the look (the photograph untouched)
const photo = (ctx, o, straight) => straight ? world.draw(ctx, { rig: world.rigs.DUSK, ...o }) : ctx.into(ctx.temp(), () => { ctx.clear(); world.draw(ctx, { rig: world.rigs.DUSK, ...o }); });

// The hand-over's clock `c` (20.0 to 23.5) and what has arrived at it.
const sp = (x, a, d) => Math.min(1, Math.max(0, (x - a) / d));
function arrived(c, e) {
  const u = sp(c, T_HAND0, 1.5);
  return { kit: 1 - 0.55 * (0.45 * u + 0.55 * e.glide(u, 1)),                // the kit's own value: the dusk into bands, then the sky; it stops at 0.45
    far: sp(c, 21.15, 0.6), hedge: sp(c, 21.4, 0.55), pave: sp(c, 21.6, 0.5), car: sp(c, 21.8, 0.5), road: sp(c, 22.0, 0.5),
    long: 1 - Math.pow(1 - sp(c, 22.45, 0.6), 2.2), glints: e.settle(sp(c, 22.95, 0.5)) };
}
// Everything to the left of one slanting edge (the slant of the kit's own wipe), at p of its way across the frame.
const wipe = p => { const E = -420 + 2900 * p; return [[-3000, -600], [E + 450, -600], [E - 405, 1300], [-3000, 1300]]; };
// A long shadow grown to p of its length from the foot at x = ax: everything on the near side of an edge square to it.
const grown = (p, ax, len) => { const E = ax - 60 + (len + 60) * p; return [[-3000, -600], [E + 60, -600], [E - 110, 1300], [-3000, 1300]]; };

// You, as the shadow knows you: slight, one hand in a jacket pocket (the elbow stands out and light shows through
// the crook), the legs a little apart. w 0..1: how much of a walk is in it; ph: the stride's phase; sh 0..1: the
// weight gone over onto one leg (hips first; the shoulders and head follow three frames late: sh2).
function you(w, ph, sh, sh2) {
  const s = T.walk(ph, 0.55), m = (a, b) => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
  return { ...T.YOU, lean: 0.03 * sh - 0.05 * sh2,
    legR: m([0.13 - 0.1 * sh, 0.05 - 0.03 * sh], s.legR), legL: m([-0.10 - 0.09 * sh, -0.03 + 0.1 * sh], s.legL),
    armR: m([0.09 + 0.05 * sh2, 0.05 + 0.08 * sh2], s.armR), armL: [-0.62 + 0.05 * w * Math.sin(ph * 2 * Math.PI), 0.74] };
}

// The drawn kerb. Shot K's framing at the home camera: the car, the kerb and the lamp post lie on the photographed
// ones. The sun is behind us and to the left, 12 degrees up: every shadow runs right and a little away.
//   o.mode  'final' the picture; 'sky' the sky alone with every nearer thing blacked out (what the kit's hand-over
//           is given, so that it brings in the sky and nothing else); 'mask' what has arrived, as not-black.
function kerb(t, cam, o) {
  const e = B.ease, mode = o.mode, fin = mode === 'final', A = o.at, k = truckAt(t);
  // one thing or group of things: in the picture as it is; in the mask black where it will stand and white (or its
  // own paint, for the far trees, which the kit hazes itself) where the edge has passed
  const G = (p, sd, fn, own) => {
    if (fin) return fn();
    if (!own) B.haze(1, '#000000', fn);
    if (mode === 'mask' && p > 0) B.inside(wipe(p), { seed: sd, edge: 4 }, () => own ? fn() : B.haze(1, '#ffffff', fn));
  };
  const X0 = -400, X1 = 2400, hY = T.hedgeY, kY = x => T.kerbY(x) - 3;       // the ground's three bands (it is one function in the kit)
  const band = (y0, y1) => [[X0 - 200, y0(X0 - 200)], [X1 + 200, y0(X1 + 200)], [X1 + 200, y1(X1 + 200)], [X0 - 200, y1(X0 - 200)]];
  B.begin({ seed: 1, cam, ground: mode === 'mask' ? '#000000' : 'paper' });
  if (mode !== 'mask') { B.depth(0); T.sky(B, { warm: 0.8, bars: fin }); }      // the bars of cloud are darker than the sky they lie on: they come with the far trees, not before
  if (mode !== 'sky') G(A.far, 51, () => { if (!fin) { B.depth(0); T.sky(B, { warm: 0.8 }); } B.depth(0.2); T.birds(B, t - 20, { x: 1010 + 40 * k, y: 150 }); B.depth(0.45); T.backdrop(B, { base: 478 }); }, true);
  B.depth(1);
  if (fin) T.ground(B);
  else {
    G(A.hedge, 52, () => B.inside(band(() => -600, hY), { edge: 0 }, () => T.ground(B)));
    G(A.pave, 53, () => B.inside(band(hY, kY), { edge: 0 }, () => T.ground(B)));
    G(A.road, 54, () => B.inside(band(kY, () => 1400), { edge: 0 }, () => T.ground(B)));
  }
  if (fin && A.long > 0) B.inside(grown(A.long, 518, 1500), { seed: 61, edge: 3 }, () =>
    B.cast({ y0: T.kerbY(518) - 12, ax: 518, kx: 2.9, ky: -0.13, fade: 0.75, far: 500 }, () => T.lamp(B)));
  G(A.hedge, 52, () => T.lamp(B));
  if (fin && A.long > 0) B.inside(grown(A.long, 700, 2000), { seed: 62, edge: 3 }, () =>
    B.cast({ y0: 603, ax: 1000, kx: 2.9, ky: -0.15, cross: [1, 0], seed: 7, edge: 1.5 }, () => T.carQuarter(B, { ground: false })));
  G(A.car, 55, () => T.carQuarter(B, { glints: A.glints }));
  if (fin) {
    // the sun on the bonnet's edge: a drawn line of light that arrives once, as we begin to come round
    const s = e.settle(e.span(t, 24.3, 1.1)) * A.glints;
    if (s > 0) B.line([[1104, 448], [1199, 453.5], [1252, 468], [1296, 482], [1318, 494]], 'cream', 2.4, { alpha: 0.92 * s, seed: 12 });
    // and, when we have stopped, the evening sky slides once across the side glass: one slash, ten frames, then gone
    const g = (t - T_GLINT) / 0.417;
    if (g > 0 && g < 1 && A.glints > 0) {
      const x = 700 + 420 * (1 - Math.pow(1 - g, 1.5)), w = 34 * Math.sin(Math.PI * Math.pow(g, 0.7)) + 4;
      B.inside(DLO, { seed: 18 }, () => {
        B.fill([[x + 40, 380], [x + 40 + w, 380], [x + w, 452], [x, 452]], 'cream', { alpha: 0.9, seed: 13, edge: 0.5, brush: 0, cast: false });
        B.fill([[x - 16, 380], [x - 8, 380], [x - 48, 452], [x - 56, 452]], 'cream', { alpha: 0.9, seed: 14, edge: 0.4, brush: 0, cast: false });
        B.fill([[947, 380], [962, 380], [960, 452], [945, 452]], T.CAR_SUN.flank, { edge: 0.4, brush: 0 });      // the pillars stay in front of it
        B.fill([[822, 392], [829, 392], [813, 452], [806, 452]], T.CAR_SUN.flank, { edge: 0.4, brush: 0 });
      });
    }
    // you, behind the camera: your shadow comes with you, so it is fixed to the frame while the road slides under it
    if (A.long > 0) {
      const sh = e.settle(e.span(t, 27.05, 0.6)), sh2 = e.settle(e.span(t, 27.175, 0.6)), v = Math.min(1, 1.25 * (run(TK, t + 0.02) - run(TK, t - 0.02)) / 0.04), ph = 2 * k;
      B.depth(0);
      B.inside(grown(A.long, -150, 1000), { seed: 63, edge: 3 }, () =>
        B.cast({ y0: 822, ax: -150, kx: 2.2, ky: -0.44, cross: [0.4, 1.02], taper: 0.0006, fade: 0.85, far: 460, edge: 1.6 }, () =>
          B.place(-150 - 11 * sh, 822 - 5 * v * Math.abs(Math.sin(2 * Math.PI * ph)), { sx: 384 }, () => T.figure(B, you(v, ph, sh, sh2)))));
    }
    if (!o.home && t > T_DRAWN) { B.depth(2.6); bough(t); }                    // off the frame at the home camera and all through the hand-over: the truck brings it in
  }
  B.end(o.end);
}

export function draw(ctx, t, opts = {}) {
  const e = ctx.ease, drain = opts.drain || 0, home = !!opts.home, LEN = T_HAND1 - T_HAND0;
  const hand = opts.drawn ? 0 : opts.hand ?? 1 - e.span(t, T_HAND0, LEN), c = T_HAND0 + (1 - hand) * LEN, A = arrived(c, e);
  const cam = home ? { x: 960, y: 402, zoom: 1 } : camAt(t), td = home ? Math.max(t, T_HAND1) : t;
  if (c >= T_DRAWN - 1e-6) return kerb(td, cam, { mode: 'final', at: A, home, end: { drain } });       // all drawing: no photograph is rendered
  // The photograph. At home: Shot K as shotK.js draws it. Else the world's clock (Shot K ended at 5 when the film
  // stood at 7.5), Shot K's sample pattern until the frame has moved, then a new one every frame, as grain is;
  // each pass is drawn through the camera of its own instant.
  const q = opts.quality || QUALITY_K;
  const P = home ? photo(ctx, { cam: world.cameras.shotK(), t: opts.kt ?? 0, quality: q }, hand >= 1)
    : photo(ctx, { cam: t <= T_PUSH ? world.cameras.shotK() : photoCam(t), t: t - 2.5, quality: q, seed: t < T_PUSH + 0.25 ? 0 : Math.round(t * 24), motion: t <= T_PUSH ? null : s => photoCam(t + s / 48) }, hand >= 1);
  if (hand >= 1) return;                                                        // the photograph, untouched
  const X = ctx.into(ctx.temp(), () => kerb(td, cam, { mode: 'sky', at: A, home, end: { under: P, hand: A.kit, drain } }));
  if (A.far <= 0) return ctx.blit(X);                                           // nothing has arrived but the sky
  const D = ctx.into(ctx.temp(), () => kerb(td, cam, { mode: 'final', at: A, home, end: { drain } }));
  const M = ctx.into(ctx.temp(), () => kerb(td, cam, { mode: 'mask', at: A, home, end: { tooth: 0 } }));
  ctx.pass(join, { uX: X, uD: D, uM: M });
}
