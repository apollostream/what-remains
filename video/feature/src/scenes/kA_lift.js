// kA_lift.js : the lift (rulings 30 and 32; cut list S04.2). From Shot K's own frame, one crane move: the lens rises
// off the road, pulls back and up, and comes to rest in the lot unit's crane position (src/lot/geom.js craneCam),
// the hundred curbs receding into haze. It never looks straight down.
// Local time IS film time (register with offset = start). T0 and T1 are events.json's `lift`: T0 is the frame after
// Shot K's last, T1 the frame the lens has settled on. From T1 on the picture is the lot unit's own scene at that
// instant (lot_hundred, every lamp neutral), so the cut into their first shot changes nothing.
//
//   The camera   an arm about a point: distance, elevation, bearing; no roll. Its first frame is Shot K's lens and
//                its last is craneCam(), exactly. The way along (U) is eased in over the first second and out over
//                the last, and even between. Distance goes out evenly in stops (the place shrinks at one rate, a
//                quarter of its size every 2.6 s); the point the arm turns about leaves the car for the middle of
//                the lot in step with the distance, so the car drifts once, from where Shot K has it to its own
//                kerb in the fourth street; the boom goes up first (the lens is over the hedges by the end of the
//                first second, looking down at the car it has just left) and the head comes round to look up the
//                streets. Tilt never passes 20 degrees a second. Focus and the pupil go with the distance.
//   The place    is the lot unit's (src/lot/lot.js: this kerb world drawn once for the whole frame, each ray given
//                to the kerb it meets first). For the first second and a half the kerb is Shot K's world alone,
//                as shotK.js draws it; the lot is found under it between LOT_IN (the lens then stands 4 m up, over
//                the next street's hedge, and nothing of the lot stands between it and the car) and LOT_ALL. What
//                comes in there is dark on dark: unlit hedges, cars and posts at dusk.
//   The lamps    come on, as street lamps do at dusk: each of the other ninety-nine at its own moment between 0.8
//                and 3.3 s (the near ones a little sooner), warming up over 1.3 s in stops; the last is full at 4.6 s.
//                This kerb's lamp is Shot K's throughout.
//   The light    goes from Shot K's dusk to the lot unit's light of the same dusk (lot.RIG) on one ramp: the dome
//                evenly in stops, the rest evenly; the mist of the fields thins as the lens leaves the ground and
//                the lot's far haze comes in behind it.
//   The iris     is ridden, declared: the lot is graded 1.3 stops under Shot K (lot.json, read here), because a
//                hundred lamps on a wet road put that much more light in the frame. The pull (RIDE) is measured on
//                stills so that the frame's mean stays within about four codes of Shot K's all the way.
//                The look changes by a dissolve between two shots of this scene that draw the same picture
//                (kerbA.json: S04-lift, S04-land; bloom 0.04 to the lot's, exposure 0 to the lot's); this scene
//                reads that dissolve from kerbA.json and takes the look's own exposure back out, frame by frame,
//                so what reaches the display is the ride and nothing else. Each frame is drawn once and kept for
//                its second layer.
//   The landing  over the last frames before T1 the live picture gives way to the lot unit's own (the lens is then
//                within a pixel or two of rest); from T1 it is theirs.
// Motion blur: every pass is drawn through the camera of its own instant across a 180 degree shutter. No subframes.
//   opts.quality: the tier of the first second's kerb (for looking); without it Shot K's own, so T0 is Shot K going on.
//   opts.samples: passes of the lot (default 12; 6 at half size).   opts.ride false: the light as it is, no iris.
import { createWorld } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
import { createLot } from '../lot/lot.js';
import * as G from '../lot/geom.js';
export const id = 'kA_lift';
export let T0 = 145, T1 = 152.5, duration = 8.1667;
const EASE_IN = 1.0, EASE_OUT = 1.5;                     // seconds of ease at each end of the move
export const LOT_IN = 1.10, LOT_ALL = 1.50;              // seconds after T0: the lot is found under Shot K's kerb
const LAMPS_ON = [0.8, 3.3], WARM = 1.3, STOPS = 7;      // the other lamps: first and last to start, seconds to warm up, from how many stops under
const BOOM = 3.2, HEAD = 2.8;                            // how early the boom goes up and the head comes round (1: evenly along the way)
const LAND = 5;                                          // frames over which the lot unit's own picture takes over, ending on T1
export let look = { t0: 1e9, dur: 1, exposure: 0 };      // the dissolve of the look, as kerbA.json has it, and the lot's exposure, as lot.json has it

let world, lot, lotScene, K, CR, D, RIGA, RIGB, M, ease, d0, d1, phi0, phi1, th0, P1, white, state, keep = null, kept = '', mixProg;
export async function init(ctx) {
  M = ctx.math; ease = ctx.ease;
  world = await createWorld(ctx); lot = await createLot(ctx); lotScene = await ctx.use('lot_hundred');
  const events = await (await fetch(new URL('../events.json', import.meta.url))).json();
  const ev = events.picture.find(p => p.id === 'lift'); T0 = ev.f0 / 24; T1 = ev.f1 / 24;
  const mine = await (await fetch(new URL('../timeline.d/kerbA.json', import.meta.url))).json(), theirs = await (await fetch(new URL('../timeline.d/lot.json', import.meta.url))).json();
  const land = mine.shots.find(s => s.id === 'S04-land'), first = theirs.shots[0];
  look = { t0: land.start, dur: land.transition.duration, exposure: first.opts.look.exposure };
  duration = first.start - T0;
  for (const k of ['exposure', 'bloom']) if (land.opts.look[k] !== first.opts.look[k]) throw new Error('kA_lift: kerbA.json S04-land must carry the look of lot.json (' + k + ')');
  if (Math.abs(first.start - land.end) > 1e-6) throw new Error('kA_lift: kerbA.json S04-land must end where lot.json begins');
  K = world.cameras.shotK(); D = world.rigs.DUSK;
  const c = G.craneCam(), s = c.eye[1] / -c.fwd[1];
  P1 = M.v3.add(c.eye, M.v3.scale(c.fwd, s)); d1 = s; phi1 = G.TILT * Math.PI / 180;      // the crane as an arm about the point its axis meets the ground
  CR = { ...arm(P1, d1, phi1, 0, c.tan), focus: c.focus, aperture: c.aperture };
  for (const k of ['eye', 'fwd', 'right', 'up']) for (let i = 0; i < 3; i++) if (Math.abs(CR[k][i] - c[k][i]) > 1e-6 * (k === 'eye' ? 300 : 1)) throw new Error('kA_lift: the crane position is not an arm with no roll (' + k + ')');
  const o = M.v3.sub(K.eye, K.target);                     // Shot K as an arm about its target
  d0 = M.v3.len(o); phi0 = Math.asin(o[1] / d0); th0 = Math.atan2(o[2], o[0]);
  RIGA = { ...D, streak: 0 };                              // Shot K's dusk as the lot draws it: the lantern's image in the road is the world's own (lampGlare), not the lot's
  RIGB = lot.RIG;
  white = D.lampCol;                                       // Shot K's lantern: the lot's neutral lamp (lot_hundred LAMP_Y)
  state = new Float32Array(G.COLS * G.ROWS * 4);
  mixProg = ctx.shader(`uniform sampler2D uA, uB; uniform float uU, uG;
    void main(){ o = vec4(mix(texture(uA, vUv).rgb * uG, texture(uB, vUv).rgb, uU), 1.0); }`);
}
function arm(target, d, phi, th, tan) {                    // a camera on an arm: distance, elevation, bearing. No roll at any elevation.
  const cp = Math.cos(phi), sp = Math.sin(phi), ct = Math.cos(th), st = Math.sin(th), fwd = [-cp * ct, -sp, -cp * st], up = [-sp * ct, cp, -sp * st];
  return { eye: M.v3.add(target, [d * cp * ct, d * sp, d * cp * st]), fwd, up, right: M.v3.cross(fwd, up), tan, focal: 35 };
}
// How far along the way at film time t: eased in over EASE_IN seconds, even, eased out over EASE_OUT. 0 at T0, 1 at T1.
export function progress(t) {
  const Dn = T1 - T0, x = Math.min(Math.max(t - T0, 0), Dn), v = 1 / (Dn - (EASE_IN + EASE_OUT) / 2);
  return x < EASE_IN ? v * x * x / (2 * EASE_IN) : x > Dn - EASE_OUT ? 1 - v * (Dn - x) * (Dn - x) / (2 * EASE_OUT) : v * (x - EASE_IN / 2);
}
const early = (U, k) => 1 - Math.pow(1 - U, k);
// The camera at film time t. At T0 and before it is Shot K's, exactly; from T1 it is the crane position, exactly.
export function cameraAt(t) {
  if (t <= T0) return K;
  if (t >= T1) return CR;
  const U = progress(t), d = d0 * Math.pow(d1 / d0, U), w = (d - d0) / (d1 - d0);
  const phi = phi0 + (phi1 - phi0) * early(U, BOOM), th = th0 * (1 - early(U, HEAD));
  const c = arm(M.v3.mix(K.target, P1, w), d, phi, th, K.tan);
  // focus stays on the car until the lot is the subject; the pupil opens with the distance (the lot unit's declared cheat, reached evenly in stops)
  const fk = K.focus / d0, fc = CR.focus / d1, f = d * (fk + (fc - fk) * ease.glide(U, 0.8));
  return { ...c, focus: f, aperture: f * (K.aperture / K.focus) * Math.pow((CR.aperture / CR.focus) / (K.aperture / K.focus), ease.glide(ease.span(U, 0.3, 0.7))), fstop: K.fstop };
}
// The light at film time t: Shot K's dusk at T0, the lot's at T1. The dome goes evenly in stops.
const lin = (a, b, U) => { const r = Math.log2(b / a); return Math.abs(r) < 1e-6 ? U : (Math.pow(2, r * U) - 1) / (Math.pow(2, r) - 1); };
export function rigAt(t) {
  const U = progress(t), g = ease.glide(ease.span(U, 0.02, 0.9)), rig = world.mixRig(RIGA, RIGB, g);
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  for (const k of ['skyZen', 'skyHor', 'skyGlow']) { const m = lin(lum(RIGA[k]), lum(RIGB[k]), g); rig[k] = RIGA[k].map((x, i) => x + (RIGB[k][i] - x) * m); }
  rig.fog = RIGA.fog * (1 - ease.glide(ease.span(U, 0, 0.5)));        // the mist is the dusk's: it thins as the lens leaves the ground
  // the lantern's sideways skirt is drawn in to the lot's before the lot is found: in the lot a lamp lights its own
  // kerb and no other, and a skirt that reached the next street would be cut off on the line between them
  const sk = ease.glide(ease.span(t, T0 + 0.15, 1.6));
  rig.lampSpill = RIGA.lampSpill + (RIGB.lampSpill - RIGA.lampSpill) * sk; rig.lampCone = RIGA.lampCone.map((x, i) => x + (RIGB.lampCone[i] - x) * sk);
  return rig;
}
// The lot's far haze (lot.comp), coming in behind the mist: how thick, and its colour (the dome's, as the lot has it)
const farAt = t => { const U = progress(t), g = ease.glide(ease.span(U, 0.02, 0.9)); return { far: 0.0075 * ease.glide(ease.span(U, 0.1, 0.7)), hazeCol: D.skyHor.map(x => x * 9 * lin(1 / 60, 1, g)) }; };
// A lamp's level at film time t: this kerb's is Shot K's; each of the others starts at its own moment and warms up in stops.
const h1 = l => ((Math.imul(l + 17, 2654435761) >>> 0) / 4294967296);
export function lampAt(l, t) {
  if (l === G.YOU_LAMP) return 1;
  const h = G.lampHead(l), when = 0.6 * h1(l) + 0.4 * Math.min(Math.hypot(h[0], h[2]) / 90, 1);      // its own moment, the near ones a little sooner: the lens passes over them first
  const u = (t - T0 - (LAMPS_ON[0] + (LAMPS_ON[1] - LAMPS_ON[0]) * when)) / WARM;
  return u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -STOPS * (1 - u) * (1 - u)) * M.smoothstep(0, 0.12, u);
}
function stateAt(t) {
  for (let l = 0; l < G.LAMPS.length; l++) { const a = lampAt(l, t); state[l * 4] = white[0] * a; state[l * 4 + 1] = white[1] * a; state[l * 4 + 2] = white[2] * a; state[l * 4 + 3] = 1; }
  return state;
}
// The iris: stops under Shot K's exposure at film time t (0 at T0, the lot's grade from T1)
// RIDE: stops, every half second from T0 to T1; the last is the lot's grade. Found by measurement, six rounds of half-size
// stills every half second, each knot moved by the stops between the frame's mean code and a straight line from Shot K's
// mean (42.7) to the crane position's (44.3). The knot at 1.5 s is held to +0.7: there the lot has just been found, the
// lantern's skirt is in and few lamps are up, so the frame really is darker (its mean dips about four codes), and
// opening further would lift this kerb's own pool above what it was a half second before (its 99th percentile falls
// evenly through the move: 237, 227, about 213, 203, 162 ... as measured at Shot K's quality).
// If the lot's light, its look or the camera changes, measure again.
export const RIDE = [0, 0.019, 0.18, 0.7, 0.116, -0.769, -1.567, -1.901, -1.956, -1.912, -2.005, -1.954, -1.721, -1.505, -1.365, -1.3];
export function ride(t) {                                // a smooth curve through the knots (Catmull-Rom), scaled so that it ends on the lot's own exposure
  const n = RIDE.length - 1, x = Math.min(Math.max((t - T0) / (T1 - T0), 0), 1) * n, i = Math.min(Math.floor(x), n - 1), u = x - i;
  const p = k => RIDE[Math.min(Math.max(k, 0), n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return (look.exposure / RIDE[n]) * (b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))));
}
// The look's own exposure on the frame at t, as the engine will apply it (kerbA.json's dissolve into S04-land)
const lookAt = t => look.exposure * Math.min(1, Math.max(0, ((t - look.t0) * 24 + 0.5) / (look.dur * 24)));
const landAt = t => M.smoothstep(T1 - (LAND + 0.5) / 24, T1 - 0.5 / 24, t);

// the picture before the iris: scene-linear, in a target
function picture(ctx, t, opts, tg) {
  const cam = cameraAt(t), camS = s => cameraAt(t + s / 48), rig = rigAt(t), tw = 5 + (t - T0);
  const seed = t < T0 + 0.2 ? 0 : Math.round(t * 24), cK = 1 - M.smoothstep(T0 + LOT_IN, T0 + LOT_ALL, t), cL = landAt(t);
  const n = opts.samples ?? (ctx.scale < 1 ? 6 : 12);
  ctx.clear([0, 0, 0, 0], tg);
  if (cL >= 1) { ctx.blit(ctx.renderScene(lotScene, t, { type: false }).tex, { target: tg }); return; }
  if (cK < 1) {
    const live = ctx.temp(); ctx.clear([0, 0, 0, 0], live);
    lot.setState(stateAt(t));
    ctx.into(live, () => lot.live(ctx, { cam, rig, motion: camS, t: tw, samples: n, seed }));
    const f = farAt(t);
    ctx.into(tg, () => lot.comp(ctx, live, { cam, T: t, life: 0, stones: null, far: f.far, hazeCol: f.hazeCol }));
  }
  if (cK > 0) {                                           // Shot K's kerb, going on: its world alone, its quality, its sample pattern until the frame has moved
    const k = ctx.temp(); ctx.clear([0, 0, 0, 0], k);
    ctx.into(k, () => world.draw(ctx, { cam, rig: { ...rig, streak: 1 }, t: tw, quality: opts.quality || QUALITY_K, seed, motion: camS }));
    if (cK >= 1) ctx.blit(k.tex, { target: tg });
    else { const a = ctx.temp(); ctx.blit(tg.tex, { target: a }); ctx.pass(mixProg, { uA: a, uB: k, uU: cK, uG: 1 }, { target: tg }); }
  }
  if (cL > 0) { const a = ctx.temp(); ctx.blit(tg.tex, { target: a }); ctx.pass(mixProg, { uA: a, uB: ctx.renderScene(lotScene, t, { type: false }), uU: cL, uG: 1 }, { target: tg }); }
}
export function draw(ctx, t, opts) {
  if (t <= T0) { world.draw(ctx, { cam: K, rig: D, t: 5 + (t - T0), quality: opts.quality || QUALITY_K, seed: 0 }); return; }
  // a frame is drawn once: the second layer of the look's dissolve asks for the same picture again
  const key = [t, ctx.W, ctx.H, opts.quality, opts.samples].join(' ');
  if (!keep || keep.w !== ctx.W) { keep = ctx.target(ctx.W, ctx.H); keep.w = ctx.W; kept = ''; }
  if (kept !== key) { picture(ctx, t, opts, keep); kept = key; }
  const g = opts.ride === false ? 1 : Math.pow(2, ride(t) - lookAt(t));
  ctx.blit(keep.tex, { mul: [g, g, g, 1] });
}
// The type over the last frames is the lot unit's own (the counter fades in from T1, events.json T05): their hook, so
// that the cut into their first shot changes nothing. Nothing is set over the move itself.
export function type(ctx, g, t, opts) { if (t >= T1 - 1 / 24 && lotScene.type) lotScene.type(ctx, g, t, opts); }
