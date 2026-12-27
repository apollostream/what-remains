// bA_kerb.js : the real kerb gives way to the drawn one, and the first picture of the first telling (rulings 27,
// 35, 36; STYLE.md; cut list S01.3 from the drift-in at 40.0, and S02.1). One take, no cut. Local time IS film
// time: register it with offset = start.
//   40.0  to 46.75   the photographed kerb: the kerb world under Shot K's own rig, clock and sample pattern, carried
//                    on from kA_open's frame at 40.0. The camera pushes along its own axis and does nothing else (a
//                    drawing can follow a push, and cannot follow a walk round the car): 0.6 m by 48.75.
//   46.75 to 48.75   THE HAND-OVER (ruling 36), one idea and one control: the exposure opens. Nothing is wiped, cut
//                    out or thresholded; every pixel goes by its own light. The photograph is printed through the
//                    film's own tone curve with its exposure rising (0 to 15.5 stops), so the lamp's light spreads
//                    until it is the white of the page; and as each part of the frame lifts, what it lifts to is
//                    the paper, with the drawing on it. The lamp's pool and the haze round it open first, then the
//                    wall and the sky, then the road; the dark things are last. The lamp post, the kerb line and the
//                    car are registered to Shot K's, so they stand where they stood while the light changes round
//                    them. The car is held back (it is dodged, as a printer holds back a shadow: 3.2 stops, under a
//                    soft matte of its own drawn silhouette) so that it is the last shape to turn: at 48.5, on
//                    "You've", the dark photographed car opens into the dark drawn one, shape on shape.
//   48.75 to 55.708  the drawn kerb in low sun. We come round the front quarter: the camera trucks toward the nose
//                    and pushes in, so the far street, the car and a bough near the lens slide at three rates and
//                    the car settles on the left third with the road open in front of it. Your shadow comes with
//                    you: it lies up the road toward the car, walks four slow steps and stops as the camera stops
//                    (53.3, after "make sure"); a beat, and it settles its weight onto one leg under "Well, why
//                    wouldn't you?" (53.6 to 54.3). The sun
//                    comes along the bonnet's lip from 49.6; at 55.2, on "clean", the sky slides once across the
//                    side glass, a slash of cream, and is gone in ten frames. The cut is at 55.708.
// It is a pure function of (t, opts) at any t, in any order; before 40.0 it is the photograph at Shot K's camera,
// past 55.708 the held frame goes on.
//   opts.drain    0..1: every paint to the grey of its own lightness (the rewind).
//   opts.drawn    true: the drawing only, at every t (no photograph is rendered: for the rewind's samples).
//   opts.hand     a number: force the hand-over's value (1 the photograph, 0 the drawing; linear in its clock:
//                 hand = 1 - (clock - T_HAND0) / (T_HAND1 - T_HAND0)).
//   opts.home     true: the home camera (Shot K's framing) and Shot K itself underneath at its time opts.kt
//                 (default 0): the rewind's return. With hand 1 the output is Shot K's frame.
//   opts.quality  the photograph's tier (for looking: 'preview'). Without it Shot K's own.
//   opts.mask     true: the car's drawn silhouette alone, light on black (for measuring registration).
import { createBook, mix, smooth, limb } from '../book/book.js';
import * as T from '../book/things.js';
import { createWorld, SHOT_K } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
import { GRADE } from '../engine/look.js';
import EV from '../events.json' with { type: 'json' };
export const id = 'bA_kerb';
export const duration = 55.708;
// The editor's clock (src/events.json): Shot K's first use, the drift-in, the hand-over, the word the car turns on.
const pic = id => EV.picture.find(p => p.id === id);
export const T_K0 = EV.shot_k[0].t0, T_PUSH = pic('drift-in').t0, T_HAND0 = pic('hand-over').t0, T_HAND1 = pic('hand-over').t1, T_CAR = pic('car-turns').t;
export const T_DRAWN = T_HAND1, T_STOP = 53.3, T_GLINT = 55.2, T_END = 55.708;
const CAR_DIST = 15.3;                       // metres from Shot K's lens to the car's near flank, along the axis
const DX = 250, DY = 40;                     // where the rostrum camera has gone by T_STOP: the car on the left third

// The distance run at time t by something whose speed goes in straight lines through the knots [t, speed]:
// at rest before the first knot, at the last knot's speed after it. Every move here is one of these.
const run = (K, t) => { let s = 0;
  for (let i = 0; i + 1 < K.length && t > K[i][0]; i++) { const [a, va] = K[i], [b, vb] = K[i + 1], x = Math.min(t, b); s += (va + (va + (vb - va) * (x - a) / (b - a))) / 2 * (x - a); }
  const L = K[K.length - 1]; return t > L[0] ? s + L[1] * (t - L[0]) : s; };
// The push: slow while the photograph is on screen (zoom 1.040 at 48.75 is 0.59 m of camera: the art director's
// tested figure for registration), quicker once the drawing has taken over, all but at rest by T_STOP with the frame 14% in.
const VP = 0.04 / (T_HAND1 - T_PUSH - 1);
const ZK = [[T_PUSH, 0], [T_PUSH + 2, VP], [T_HAND1, VP], [T_HAND1 + 1.45, 0.0294], [T_STOP - 1.2, 0.0294], [T_STOP, 0.0035]];   // (it never quite stops: a third of a percent a second to the cut)
const TK = [[T_HAND1, 0], [T_HAND1 + 1.1, 1], [T_STOP - 1.3, 1], [T_STOP, 0]], TRUCK = run(TK, T_STOP);   // the truck round the front quarter
export const zoomAt = t => 1 + run(ZK, t);
export const pushAt = t => CAR_DIST * (1 - 1 / zoomAt(t));          // metres along Shot K's axis: what the photographed camera does
export const truckAt = t => run(TK, t) / TRUCK;                      // 0 at home, 1 where we stop
export function camAt(t) { const k = truckAt(t); return { x: 960 + DX * k, y: 402 + DY * k, zoom: zoomAt(t) }; }

// The photograph is the kerb lead's world itself, made as shotK.js and kA_open.js make it and drawn with their rig,
// clock, quality and seed, so that 15.0 here is kA_open's 15.0 to the pixel (the look scene `kerb` is not: its
// world carries a prop and its sample pattern differs).
const AXIS = (() => { const d = SHOT_K.target.map((x, i) => x - SHOT_K.eye[i]), n = Math.hypot(...d); return d.map(x => x / n); })();
let B, world, BOUGH, open, CODE;
// The hand-over's one pass. uP: the photograph (scene-linear). uD: the drawing (scene-linear, as B.end gives it).
// uM: the dodge (the car's drawn silhouette, feathered here). uEv: the exposure, in stops. Worked in the light of
// the finished picture (display-linear), where the page is a white and the paints are what the viewer sees:
//   t  the photograph printed at this exposure through the film's own curve, as a share of its white: how far
//      this pixel has opened (0 the dark, 1 blown to white). The look's roll-off does the blowing out.
//   w  how much of what it opens to is the page: 1 - (1 - t)^4. It runs ahead of t, so that a dark drawn thing
//      under a dark photographed one (the car, the post) goes from dark to dark and never flashes pale between.
//   picture = t * mix(white, drawing, w): the drawing in the light the exposure has let through.
// At uEv 0 it is the photograph; when everything has opened it is the drawing; between, no edge is made that
// is not in one of the two pictures.
const OPEN = ctx => `uniform sampler2D uP, uD, uM; uniform float uStops, uLag, uIn, uOut, uCeilB, uPage, uDodge, uSky, uWet, uRing, uFlat, uP0; uniform vec3 uFloorB, uCam;
${ctx.SRGB}${GRADE}
vec3 unlook(vec3 D){                                                 // book.js PAPER: the scene value that lands on a display colour
  vec3 lab = oklab(D); vec3 d = D; float t = max(dot(D, LUMA), 1e-5);
  for (int i = 0; i < 3; i++) {
    float q = 1.0 - smoothstep(0.36, 0.97, t / uCeilB);
    float k = (0.80 + 0.20 * smoothstep(0.20, 0.45, lab.x) - 0.15 * smoothstep(0.88, 1.00, lab.x));
    d = max(oklabInv(vec3(lab.x, lab.yz / max(q * k, 0.16))), 0.0); t = max(dot(d, LUMA), 1e-5);
  }
  float T = min(t / uCeilB, 0.995), a = 2.51 - 2.43 * T, b = 0.03 - 0.59 * T, c = -0.14 * T;
  float y = (-b + sqrt(b * b - 4.0 * a * c)) / (2.0 * a);
  return max(d * (y / t) - uFloorB, 0.0);
}
void main(){
  vec3 P = texture(uP, vUv).rgb, D = texture(uD, vUv).rgb; vec2 px = 1.0 / uRes; float m = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++)       // the car's own drawn silhouette, its edge softened by a pixel and a half and no more
    m += dot(texture(uM, vUv + uRes.x / 1920.0 * 0.75 * px * vec2(float(i), float(j))).rgb, LUMA) / 9.0;
  m = clamp((m / uDodge - 0.5) / 0.4, 0.0, 1.0);                     // and a pixel inside the drawn outline: nothing of the street is held back with it
  vec2 q = (PX - vec2(960.0, 402.0)) / uCam.z + uCam.xy;             // this pixel on the drawing's own page
  float sky = 1.0 - smoothstep(40.0, 430.0, q.y);                    // the graduated filter: the top of the sky is given more, so no lid of dusk is left over the page
  float wet = 0.0, ring = 0.0;
  for (int j = 0; j < 4; j++) for (int i = -2; i <= 2; i++) {       // the car's reflection in the wet road (its silhouette turned over about the line it stands on and smeared): dodged up, so it leaves with the road
    vec2 r = (vec2(q.x + 16.0 * float(i), 2.0 * 616.0 - q.y + 22.0 * float(j) - 30.0) - uCam.xy) * uCam.z + vec2(960.0, 402.0);
    wet += dot(texture(uM, vec2(r.x / 1920.0, 1.0 - r.y / 804.0)).rgb, LUMA) / uDodge / 20.0; }
  wet = smoothstep(0.0, 0.8, wet) * smoothstep(598.0, 640.0, q.y);
  for (int i = 0; i < 12; i++) { float a = 0.5236 * float(i), rr = (i & 1) == 0 ? 5.0 : 11.0;   // and a hand's breadth round the car, so that what of the photographed car stands outside the drawn one (a mirror, the roof's rim of lamp light, the tyres' feet) opens early and is gone
    ring += dot(texture(uM, vUv + uRes.x / 1920.0 * rr * px * vec2(cos(a), sin(a))).rgb, LUMA) / uDodge / 12.0; }
  ring = smoothstep(0.0, 0.5, ring) * (1.0 - m);
  float ev = uStops + uSky * sky + uWet * wet * (1.0 - m) + uRing * ring - uLag * m;   // and the car is held back a little: it opens with the street, last
  vec3 t3 = toLinear(grade(P * exp2(max(ev, 0.0)))) / uCeil;        // the photograph, printed at this exposure
  float t = clamp(dot(t3, LUMA), 0.0, 1.0);
  t3 = mix(t3, vec3(1.0), uOut);  t = mix(t, 1.0, uOut);            // the last frames: whatever has not opened by its own light is let go
  float w = (1.0 - pow(1.0 - t, mix(2.0, 16.0, m))) * mix(uPage, 1.0, m);   // the street's light leads its page; the car's page leads its light
  t3 = mix(t3, vec3(t), w);                                          // the light that is let through loses the dusk's own cast as the page takes it
  vec3 Dd = toLinear(grade(D));
  vec3 pic = t3 * mix(vec3(uCeil), Dd, w);
  // The car. Its own highlights (the lamps, the grille, the wheels) are not printed up into the day: from before it
  // begins to lift, the car is one dark of the photograph's flank, and that dark is opened by the same exposure
  // onto the drawn car: dark to dark, shape on shape.
  float tc = clamp(dot(toLinear(grade(vec3(uP0 * exp2(max(ev, 0.0))))), LUMA) / uCeil, 0.0, 1.0);
  pic = mix(pic, mix(tc, 1.0, uOut) * Dd, m * uFlat);
  o = vec4(mix(P, unlook(max(pic, 0.0)), uIn), 1.0);                // uIn: the first frames ease the print in over the photograph itself
}`;
export async function init(ctx) {
  B = createBook(ctx); world = await createWorld(ctx);
  open = ctx.shader(OPEN(ctx));
  CODE = h => { const c = ctx.sceneFor(h); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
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

// ---------------------------------------------------------------- the hand-over (ruling 36)
// u: 0 at T_HAND0, 1 at T_HAND1. The exposure, in stops, and the three eases that go with it.
const STOPS = 12, LAG = 1.3, SKY = 3, WET = 1.6, RING = 3, P0 = 0.004, DODGE = '#b0b0b0';
const sm = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const stopsAt = u => STOPS * (0.25 * u * u + 0.75 * u);        // it starts from rest and runs at a steady rate: 0.3 stop a frame
const openAt = u => ({ uStops: stopsAt(u), uLag: LAG, uSky: SKY * sm(u, 0.05, 0.35), uWet: WET * sm(u, 0.2, 0.5), uRing: RING * sm(u, 0.38, 0.52), uFlat: sm(u, 0.12, 0.36), uP0: P0, uIn: sm(u, 0, 0.1), uPage: sm(u, 0.25, 0.65), uOut: sm(u, 0.86, 1) });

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
// ones (the car is the photographed car's own body through Shot K's lens: things.js carQuarter, ruling 35). The sun
// is behind us and to the left, 12 degrees up: every shadow runs right and a little away.
//   o.mask  true: the dodge for the hand-over and nothing else: the car's silhouette, light on black.
function kerb(t, cam, o) {
  const e = B.ease, k = truckAt(t), K = T.CARQ;
  if (o.mask) {
    B.begin({ seed: 1, cam, ground: '#000000' }); B.depth(1);
    B.haze(1, DODGE, () => T.carQuarter(B, { ground: false, glints: 0 }));
    return B.end({ tooth: 0 });
  }
  const gl = e.settle(e.span(t, T_CAR + 0.1, 0.55));                          // the car's drawn light: it comes once the car has turned
  B.begin({ seed: 1, cam });
  B.depth(0); T.sky(B, { warm: 0.8 });
  B.depth(0.2); T.birds(B, t - 45, { x: 1010 + 40 * k, y: 150 });
  B.depth(0.45); T.backdrop(B, { base: 478 });
  B.depth(1); T.ground(B);
  B.cast({ y0: T.kerbY(518) - 12, ax: 518, kx: 2.9, ky: -0.13, fade: 0.75, far: 500 }, () => T.lamp(B));
  T.lamp(B);
  B.cast({ y0: 603, ax: 1000, kx: 2.9, ky: -0.15, cross: [1, 0], seed: 7, edge: 1.5 }, () => T.carQuarter(B, { ground: false }));
  T.carQuarter(B, { glints: gl });
  // the sun along the bonnet's lip: a drawn line of light that arrives once, as we begin to come round
  const s = e.settle(e.span(t, T_HAND1 + 0.85, 1.1));
  if (s > 0) B.line(K.lip.map(([x, y]) => [x, y + 1]), 'cream', 2.4, { alpha: 0.92 * s, seed: 12 });
  // and on "clean" the evening sky slides once across the side glass: one slash, ten frames, then gone. It is
  // painted inside the two panes (the kit's own outlines), so the pillar between them stays in front of it.
  const g = (t - T_GLINT) / 0.417;
  if (g > 0 && g < 1) {
    const x = 706 + 300 * (1 - Math.pow(1 - g, 1.5)), w = 34 * Math.sin(Math.PI * Math.pow(g, 0.7)) + 4;
    K.glass.forEach((G, i) => B.inside(G, { seed: 18 + i }, () => {
      B.fill([[x + 40, 370], [x + 40 + w, 370], [x + w, 456], [x, 456]], 'cream', { alpha: 0.9, seed: 13, edge: 0.5, brush: 0, cast: false });
      B.fill([[x - 16, 370], [x - 8, 370], [x - 48, 456], [x - 56, 456]], 'cream', { alpha: 0.9, seed: 14, edge: 0.4, brush: 0, cast: false });
    }));
  }
  // you, behind the camera: your shadow comes with you, so it is fixed to the frame while the road slides under it
  const sh = e.settle(e.span(t, T_STOP + 0.3, 0.6)), sh2 = e.settle(e.span(t, T_STOP + 0.425, 0.6)), v = Math.min(1, 1.25 * (run(TK, t + 0.02) - run(TK, t - 0.02)) / 0.04), ph = 2 * k;
  B.depth(0);
  B.cast({ y0: 822, ax: -150, kx: 2.2, ky: -0.44, cross: [0.4, 1.02], taper: 0.0006, fade: 0.85, far: 460, edge: 1.6 }, () =>
    B.place(-150 - 11 * sh, 822 - 5 * v * Math.abs(Math.sin(2 * Math.PI * ph)), { sx: 384 }, () => T.figure(B, you(v, ph, sh, sh2))));
  if (!o.home && t > T_HAND1) { B.depth(2.6); bough(t); }                // off the frame at the home camera and all through the hand-over: the truck brings it in
  B.end(o.end);
}

export function draw(ctx, t, opts = {}) {
  const drain = opts.drain || 0, home = !!opts.home, LEN = T_HAND1 - T_HAND0;
  const hand = opts.drawn ? 0 : opts.hand ?? 1 - Math.min(1, Math.max(0, (t - T_HAND0) / LEN));
  const cam = home ? { x: 960, y: 402, zoom: 1 } : camAt(t), td = home ? Math.max(t, T_HAND1) : t;
  if (opts.mask) return kerb(td, cam, { home, mask: true });                   // (for checking registration: the dodge alone)
  if (hand <= 0) return kerb(td, cam, { home, end: { drain } });                // all drawing: no photograph is rendered
  // The photograph. At home: Shot K as shotK.js draws it. Else the world's own clock (Shot K is 0 to 5 of it and
  // begins at T_K0), Shot K's sample pattern until the frame has moved, then a new one every frame, as grain is;
  // each pass is drawn through the camera of its own instant.
  const q = opts.quality || QUALITY_K;
  const P = home ? photo(ctx, { cam: world.cameras.shotK(), t: opts.kt ?? 0, quality: q }, hand >= 1)
    : photo(ctx, { cam: t <= T_PUSH ? world.cameras.shotK() : photoCam(t), t: t - T_K0, quality: q, seed: t < T_PUSH + 0.25 ? 0 : Math.round(t * 24), motion: t <= T_PUSH ? null : s => photoCam(t + s / 48) }, hand >= 1);
  if (hand >= 1) return;                                                        // the photograph, untouched
  const D = ctx.into(ctx.temp(), () => kerb(td, cam, { home, end: { drain } }));
  const M = ctx.into(ctx.temp(), () => kerb(td, cam, { home, mask: true }));
  const lk = ctx.look, eotf = ctx.colour.eotf;
  ctx.pass(open, { uP: P, uD: D, uM: M, ...openAt(1 - hand), uDodge: CODE(DODGE), uCam: [cam.x, cam.y, cam.zoom],
    uEv: 0, uSat: 1, uGain: [1, 1, 1], uWhite: [1, 1, 1], uFloor: lk.floor, uCeil: eotf(lk.ceilingCode / 255), uKnee: lk.knee, uCeilB: eotf(lk.ceilingCode / 255), uFloorB: lk.floor });
}
