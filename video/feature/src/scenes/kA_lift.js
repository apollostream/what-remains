// kA_lift.js : the lift (rulings 30 and 32; cut list S04.2). From Shot K's own frame, one crane move: the lens rises
// off the road, comes round over the kerb's own street, draws back and comes to rest in the lot unit's crane position
// (src/lot/geom.js craneCam), the hundred curbs receding into haze. It never looks straight down.
// Local time IS film time (register with offset = start). T0 and T1 are events.json's `lift`: T0 is the frame after
// Shot K's last, T1 the frame the lens has settled on. From T1 on the picture is the lot unit's own scene at that
// instant (lot_hundred, every lamp neutral), so the cut into their first shot changes nothing.
//
//   The camera   src/world/liftPath.js (pure: the sound reads the same move): the boom up, the swing over by 3 s, a
//                slow draw-back from 36 to 64 m between 2.4 and 5 s at 16 to 18 degrees down, then out and up to
//                the crane position. Focus and the pupil go with the distance.
//   The place    is the lot unit's (src/lot/lot.js: this kerb world drawn once for the whole frame, each ray given
//                to the kerb it meets first), found without a dissolve of the frame. Two pictures are drawn through
//                the same lens: Shot K's world alone (A: this kerb, its hedge, the mist of the fields) and the lot
//                (B). Which one a pixel shows is decided by WHERE IN THE WORLD the lot's ray landed (vis, below):
//                  this street      (between its own hedge and the next street's): the lot from the first half
//                                   second. It is the same kerb in both, so nothing is seen to change; the next
//                                   lamps along the street stand outside Shot K's frame and enter by the move.
//                  beyond the hedge the streets on the far side stand in Shot K's mist, and the mist clears from
//                                   this kerb outward as the lens rises out of it (CLEAR: the distance at which a
//                                   thing is seen at 1/e doubles every 0.22 s from 0.55 s): the nearest hedge and
//                                   post first and faint, the far lamps as glows before their posts are read.
//                  the lens's side  Shot K's lens stands in the next street but one, behind that street's hedge; a
//                                   lot seen from there would hide the car. Those streets clear by the same law
//                                   from NEAR (1.7 s) in a third of a second, outward from this street: by then the lens is seven metres
//                                   up and coming over this street, the hedge it has crossed is seen edge-on,
//                                   and the post it swung past has left the frame (that post and its lamp enter
//                                   again from the left edge at 4 s, by the move).
//                Nothing is dissolved across the frame; what is seen to come is seen to come out of mist.
//   The lamps    come on, as street lamps do at dusk: a wave leaving this kerb (liftPath.js lampOn), each warming
//                over 1.3 s in stops; every one is at least half up by 3 s. This kerb's lamp is Shot K's throughout.
//                Over the last seconds each takes the slow breath the lot unit's lamps have (geom.js level).
//   The light    goes from Shot K's dusk to the lot unit's light of the same dusk (lot.RIG) on one ramp: the dome
//                evenly in stops, the rest evenly; the far haze comes in to the lot's own (lot.FAR, lot.HAZE_COL).
//   The iris     is ridden, declared: the lot is graded under Shot K (lot.json, read here), because a hundred lamps
//                on a wet road put that much more light in the frame. RIDE is measured on stills (below).
//                The look changes by a dissolve between two shots of this scene that draw the same picture
//                (kerbA.json: S04-lift, S04-land; bloom 0.04 to the lot's, exposure 0 to the lot's); this scene
//                reads that dissolve from kerbA.json and takes the look's own exposure back out, frame by frame,
//                so what reaches the display is the ride and nothing else. Each frame is drawn once and kept.
//   The landing  over LAND frames before T1 the live picture gives way to the lot unit's held picture (their
//                layers, drawn here with their own bake and comp, through the lens of each instant, so the two
//                are in register while the lens is still moving); from T1 it is their scene itself.
// Motion blur: every pass is drawn through the camera of its own instant across a 180 degree shutter. No subframes.
//   opts.quality: the tier of Shot K's world (for looking); without it Shot K's own, so T0 is Shot K going on.
//   opts.samples: passes of the lot (default 12; 6 at half size).   opts.ride false: the light as it is, no iris; 'alone': the iris without the look's part (for measuring as a scene).
//   opts.only: 'A' Shot K's world alone, 'B' the lot alone, 'held' the lot unit's layers through this lens, 'vis' the matte (for looking).
import { createWorld } from '../world/world.js';
import { makeLift } from '../world/liftPath.js';
import { QUALITY_K } from './shotK.js';
import { createLot } from '../lot/lot.js';
import * as G from '../lot/geom.js';
export const id = 'kA_lift';
export let T0 = 145, T1 = 152.5, duration = 8.1667;
const LOT_IN = [0.25, 0.65];                             // seconds after T0: this street is given to the lot's picture (the same kerb in both)
const CLEAR = { t0: 0.55, len: 1.5, rate: 3.2, all: [2.6, 3.3] };     // the mist beyond the hedge: seen at 1/e at len * (exp(rate * (x - t0)) - 1) metres; nothing is left of it by all[1]
const NEAR = { t0: 1.7, rate: 8 };                       // the streets on the lens's side clear by the same law, later and faster: in a third of a second
const FOG_GONE = 2.5;
const A_FULL = 0.7, A_MIST = { samples: 4, steps: 80, shadow: 20, haze: 8, refl: 32, scale: 1 };      // until A_FULL Shot K's world is drawn at Shot K's own quality; after it only its mist is seen
const MORE = 3.6;                                        // until here the lot is drawn with twice the passes: lanterns warming up close to the lens
const LAND = 14, LAND_OWN = 2;                           // frames over which the lot unit's held picture takes over; the last of them are theirs alone
const BREATH = [4.5, 6.5];                               // the lamps take the lot's slow breath
export let look = { t0: 1e9, dur: 1, exposure: 0 };      // the dissolve of the look, as kerbA.json has it, and the lot's exposure, as lot.json has it

let world, lot, lotScene, lamps, path, K, CR, D, RIGA, RIGB, M, ease, white, state, keep = null, kept = '', mixProg, visProg;
export async function init(ctx) {
  M = ctx.math; ease = ctx.ease;
  world = await createWorld(ctx); lot = await createLot(ctx); lotScene = await ctx.use('lot_hundred');
  const events = await (await fetch(new URL('../events.json', import.meta.url))).json();
  const ev = events.picture.find(p => p.id === 'lift'); T0 = ev.f0 / 24; T1 = ev.f1 / 24;
  lamps = G.makeLamps(events);
  const mine = await (await fetch(new URL('../timeline.d/kerbA.json', import.meta.url))).json(), theirs = await (await fetch(new URL('../timeline.d/lot.json', import.meta.url))).json();
  const land = mine.shots.find(s => s.id === 'S04-land'), first = theirs.shots[0];
  look = { t0: land.start, dur: land.transition.duration, exposure: first.opts.look.exposure };
  duration = first.start - T0;
  for (const k of ['exposure', 'bloom']) if (land.opts.look[k] !== first.opts.look[k]) throw new Error('kA_lift: kerbA.json S04-land must carry the look of lot.json (' + k + ')');
  if (Math.abs(first.start - land.end) > 1e-6) throw new Error('kA_lift: kerbA.json S04-land must end where lot.json begins');
  K = world.cameras.shotK(); D = world.rigs.DUSK;
  path = makeLift({ K, T0, T1 });
  const c = G.craneCam(), a = path.armAt(T1);
  CR = { ...a, tan: c.tan, focal: 35, focus: c.focus, aperture: c.aperture };
  for (const k of ['eye', 'fwd', 'right', 'up']) for (let i = 0; i < 3; i++) if (Math.abs(CR[k][i] - c[k][i]) > 1e-6 * (k === 'eye' ? 300 : 1)) throw new Error('kA_lift: the crane position is not an arm with no roll (' + k + ')');
  { const b = path.armAt(T0); for (let i = 0; i < 3; i++) if (Math.abs(b.eye[i] - K.eye[i]) > 1e-6) throw new Error('kA_lift: the arm does not start on Shot K\'s lens'); }
  RIGA = { ...D, streak: 0 };                              // Shot K's dusk as the lot draws it: the lantern's image in the road is the world's own (lampGlare), not the lot's
  RIGB = lot.RIG;
  white = D.lampCol;                                       // Shot K's lantern: the lot's neutral lamp (lot_hundred LAMP_Y)
  state = new Float32Array(G.COLS * G.ROWS * 4);
  mixProg = ctx.shader(`uniform sampler2D uA, uB; uniform float uU, uG;
    void main(){ o = vec4(mix(texture(uA, vUv).rgb * uG, texture(uB, vUv).rgb, uU), 1.0); }`);
  // which picture a pixel shows: by where in the world the lot's ray landed (uD.a: how far, as lot.live leaves it)
  visProg = ctx.shader(`uniform sampler2D uA, uB, uD; uniform vec3 uEye, uRight, uUp, uFwd; uniform vec2 uTan, uZ; uniform vec3 uVis; uniform int uShow;
    float visAt(vec2 uv){
      vec3 rd = normalize(uFwd + uRight * (uv.x * 2.0 - 1.0) * uTan.x + uUp * (uv.y * 2.0 - 1.0) * uTan.y);
      float z = (uEye + rd * (texture(uD, uv).a * 900.0)).z;
      float ell = max(max(uZ.x - z, z - uZ.y), 0.0);                    // metres outside this street, either side
      float L = z > uZ.y ? uVis.z : uVis.y;
      return uVis.x * (ell <= 0.0 || L > 1e5 ? 1.0 : L <= 0.0 ? 0.0 : exp(-ell / L)); }
    void main(){
      // the least of the matte over a small disc (24 design pixels): a thing not yet found is blurred by the lens and
      // the shutter, and its soft edge must go with it (the post the lens swings past in the first second and a half)
      float v = visAt(vUv); vec2 px = (uRes.y / 804.0) / uRes;
      for (int k = 0; k < 24; k++) { int ring = k / 8; float a = 0.7854 * float(k - 8 * ring) + 0.3927 * float(ring), r = 8.0 * float(ring + 1); v = min(v, visAt(vUv + r * vec2(cos(a), sin(a)) * px)); }
      o = uShow == 1 ? vec4(vec3(v), 1.0) : vec4(mix(texture(uA, vUv).rgb, texture(uB, vUv).rgb, v), 1.0); }`);
}
// The camera at film time t. At T0 and before it is Shot K's, exactly; from T1 it is the crane position, exactly.
export function cameraAt(t) {
  if (t <= T0) return K;
  if (t >= T1) return CR;
  const a = path.armAt(t), U = a.u, d = a.d;
  // focus stays on the car until the lot is the subject; the pupil opens with the distance (the lot unit's declared cheat, reached evenly in stops)
  const fk = K.focus / path.d0, fc = CR.focus / path.d1, f = d * (fk + (fc - fk) * ease.glide(U, 0.8));
  return { ...a, tan: K.tan, focal: 35, focus: f, aperture: f * (K.aperture / K.focus) * Math.pow((CR.aperture / CR.focus) / (K.aperture / K.focus), ease.glide(ease.span(U, 0.3, 0.7))), fstop: K.fstop };
}
// The light at film time t: Shot K's dusk at T0, the lot's well before T1. The dome goes evenly in stops.
const lin = (a, b, U) => { const r = Math.log2(b / a); return Math.abs(r) < 1e-6 ? U : (Math.pow(2, r * U) - 1) / (Math.pow(2, r) - 1); };
const rampAt = t => ease.glide(ease.span(t, T0 + 0.2, 6.3));
export function rigAt(t) {
  const g = rampAt(t), rig = world.mixRig(RIGA, RIGB, g);
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  for (const k of ['skyZen', 'skyHor', 'skyGlow']) { const m = lin(lum(RIGA[k]), lum(RIGB[k]), g); rig[k] = RIGA[k].map((x, i) => x + (RIGB[k][i] - x) * m); }
  // what the lot's light has that Shot K's has no word for (the light a kerb borrows from the lamps round it) comes in on the same ramp
  for (const k in RIGB) if (!(k in RIGA) && typeof RIGB[k] === 'number') rig[k] = RIGB[k] * g;
  // the mist is the dusk's: it thins as the lens leaves the ground, and is gone (FOG_GONE) before the arm comes over this
  // street's own hedge at 2.7 s: the world's mist lies beyond a kerb's hedge, and a lens beyond it would see this street
  // through mist and the next one clear, with a line between them
  rig.fog = RIGA.fog * (1 - ease.glide(ease.span(t, T0, FOG_GONE)));
  // the lantern's sideways skirt is drawn in to the lot's before the next lamps along the street are in frame: in the
  // lot a lamp lights its own kerb and no other, and a skirt that reached the next would be cut off on the line between them
  const sk = ease.glide(ease.span(t, T0 + 0.15, 1.2));
  rig.lampSpill = RIGA.lampSpill + (RIGB.lampSpill - RIGA.lampSpill) * sk; rig.lampCone = RIGA.lampCone.map((x, i) => x + (RIGB.lampCone[i] - x) * sk);
  return rig;
}
// The lot's far haze (lot.comp), coming in behind the mist: how thick, and its colour (the lot's own by the end)
const farAt = t => { const g = rampAt(t); return { far: lot.FAR * ease.glide(ease.span(t, T0 + 0.8, 4.4)), hazeCol: lot.HAZE_COL.map(x => x * lin(1 / 60, 1, g)) }; };
// A lamp's level at film time t: its own strike (liftPath.js), then the lot unit's slow breath (geom.js level)
export function lampAt(l, t) { return path.lampAt(l, t) * (1 + (lamps.level(l, t) - 1) * M.smoothstep(T0 + BREATH[0], T0 + BREATH[1], t)); }
function stateAt(t) {
  for (let l = 0; l < G.LAMPS.length; l++) { const a = lampAt(l, t); state[l * 4] = white[0] * a; state[l * 4 + 1] = white[1] * a; state[l * 4 + 2] = white[2] * a; state[l * 4 + 3] = 1; }
  return state;
}
// The matte's three numbers at film time t: this street; the clearing length of the mist beyond the hedge; and on the lens's side
function visAt(t) {
  const x = t - T0, L = (x0, rate) => x <= x0 ? 0 : x >= CLEAR.all[1] ? 1e9 : Math.min(CLEAR.len * (Math.exp(rate * (x - x0)) - 1), 1e6) / (1 - M.smoothstep(CLEAR.all[0], CLEAR.all[1], x));
  return [M.smoothstep(LOT_IN[0], LOT_IN[1], x), L(CLEAR.t0, CLEAR.rate), L(NEAR.t0, NEAR.rate)];
}
// The iris: stops under Shot K's exposure at film time t (0 at T0, the lot's grade from T1).
// RIDE: stops, every half second from T0 to T1; the last is the lot's grade. Measured on half-size stills every half
// second (out/tmp/kerb4/r2/iter2.sh: each knot moved by the stops between the frame's mean code and a line from Shot
// K's mean, 42.4, to the crane position's, 50.5), and then eased by hand between 146.5 and 148 so that the iris never
// moves faster than 1.9 stops a second: an operator follows the lamps a beat late, so the frame swells by a few codes
// while the ninety-nine strike (147 to 147.5) and is back on the line by 148.5. The first knots stay under +0.2: the
// half second before the lamps is a little darker, as dusk is.
// If the lot's light, its look or the camera changes, measure again.
export const RIDE = [0, 0.04, 0.1, -0.2, -1.15, -1.95, -2.2, -2.36, -2.43, -2.37, -2.35, -2.27, -2.3, -1.92, -1.53, -1.3];
export function ride(t) {                                // a smooth curve through the knots (Catmull-Rom), scaled so that it ends on the lot's own exposure
  const n = RIDE.length - 1, x = Math.min(Math.max((t - T0) / (T1 - T0), 0), 1) * n, i = Math.min(Math.floor(x), n - 1), u = x - i;
  const p = k => RIDE[Math.min(Math.max(k, 0), n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return (look.exposure / RIDE[n]) * (b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))));
}
// The look's own exposure on the frame at t, as the engine will apply it (kerbA.json's dissolve into S04-land)
const lookAt = t => look.exposure * Math.min(1, Math.max(0, ((t - look.t0) * 24 + 0.5) / (look.dur * 24)));
const landAt = t => M.smoothstep(T1 - (LAND + 0.5) / 24, T1 - (LAND_OWN + 0.5) / 24, t);
// The lot unit's held picture through the lens of this instant: their layers (lot.bake of the crane position, with
// the passes lot_hundred gives it), their comp, their lamps at t. On T1 this is their scene's own frame.
function held(ctx, t, cam, tg) {
  const N = ctx.scale < 1 ? { bake: 12, air: 8 } : { bake: 24, air: 12 };                // lot_hundred samplesOf
  const L = lot.bake(ctx, 'crane', G.bakeCam(), { samples: N.bake, air: N.air, rig: lot.RIG });
  for (let l = 0; l < G.LAMPS.length; l++) { const v = lamps.level(l, t); state[l * 4] = white[0] * v; state[l * 4 + 1] = white[1] * v; state[l * 4 + 2] = white[2] * v; state[l * 4 + 3] = 1; }
  lot.setState(state);
  ctx.into(tg, () => lot.comp(ctx, L, { cam, T: t, life: 1, dim: 1, stones: null }));
}
// the picture before the iris: scene-linear, in a target
function picture(ctx, t, opts, tg) {
  const x = t - T0, cam = cameraAt(t), camS = s => cameraAt(t + s / 48), rig = rigAt(t), tw = 5 + x;
  const seed = x < 0.2 ? 0 : Math.round(t * 24), cL = opts.only ? (opts.only === 'held' ? 1 : 0) : landAt(t), vis = visAt(t);
  const n = opts.samples ?? (ctx.scale < 1 ? 6 : 12) * (x < MORE ? 2 : 1), full = vis[0] >= 1 && vis[1] > 1e8 && vis[2] > 1e8;
  const wantA = opts.only ? opts.only === 'A' : !full, wantB = opts.only ? opts.only === 'B' || opts.only === 'vis' : vis[0] > 0 && cL < 1;
  ctx.clear([0, 0, 0, 0], tg);
  if (t >= T1 && !opts.only) { ctx.blit(ctx.renderScene(lotScene, t, { type: false }).tex, { target: tg }); return; }
  let a = null, b = null, live = null;
  if (wantA) {                                              // Shot K's world, going on: its quality and its sample pattern until the lot has this street
    a = ctx.temp(); ctx.clear([0, 0, 0, 0], a);
    ctx.into(a, () => world.draw(ctx, { cam, rig: { ...rig, streak: 1 }, t: tw, quality: opts.quality || (x < A_FULL ? QUALITY_K : A_MIST), seed, motion: camS }));
  }
  if (wantB) {
    live = ctx.temp(); ctx.clear([0, 0, 0, 0], live);
    lot.setState(stateAt(t));
    ctx.into(live, () => lot.live(ctx, { cam, rig, motion: camS, t: tw, samples: n, seed }));
    const f = farAt(t);
    b = ctx.temp(); ctx.clear([0, 0, 0, 0], b);
    ctx.into(b, () => lot.comp(ctx, live, { cam, T: t, life: 0, stones: null, far: f.far, hazeCol: f.hazeCol }));
  }
  if (a && b || opts.only === 'vis') ctx.pass(visProg, { uA: a || b, uB: b, uD: live, uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uZ: [G.HB, NEAR_Z], uVis: vis, uShow: opts.only === 'vis' ? 1 : 0 }, { target: tg });
  else if (a || b) ctx.blit((a || b).tex, { target: tg });
  if (cL > 0) {
    const h = ctx.temp(); ctx.clear([0, 0, 0, 0], h); held(ctx, t, cam, h);
    if (cL >= 1) ctx.blit(h.tex, { target: tg });
    else { const c = ctx.temp(); ctx.blit(tg.tex, { target: c }); ctx.pass(mixProg, { uA: c, uB: h, uU: cL, uG: 1 }, { target: tg }); }
  }
}
const NEAR_Z = G.HB + G.CELL.w;                            // the front of the next street's hedge, on the lens's side (3.3)
export function draw(ctx, t, opts) {
  if (t <= T0) { world.draw(ctx, { cam: K, rig: D, t: 5 + (t - T0), quality: opts.quality || QUALITY_K, seed: 0 }); return; }
  // a frame is drawn once: the second layer of the look's dissolve asks for the same picture again
  const key = [t, ctx.W, ctx.H, opts.quality, opts.samples, opts.only].join(' ');
  if (!keep || keep.w !== ctx.W) { keep = ctx.target(ctx.W, ctx.H); keep.w = ctx.W; kept = ''; }
  if (kept !== key) { picture(ctx, t, opts, keep); kept = key; }
  const g = opts.ride === false ? 1 : Math.pow(2, ride(t) - (opts.ride === 'alone' ? 0 : lookAt(t)));       // 'alone': for measuring the ride as a scene, where no look is applied
  ctx.blit(keep.tex, { mul: [g, g, g, 1] });
}
// The type over the last frames is the lot unit's own (the counter fades in from T1, events.json T05): their hook, so
// that the cut into their first shot changes nothing. Nothing is set over the move itself.
export function type(ctx, g, t, opts) { if (t >= T1 - 1 / 24 && lotScene.type) lotScene.type(ctx, g, t, opts); }
