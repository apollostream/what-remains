// kA_lift.js : the lift (ruling 30; script S04 item 2; cut list S04.2). From Shot K's own frame, one continuous
// camera move: it rises on an arm about the car, turns as it climbs and pulls back until it looks straight down
// on the kerb, the lamp's pool and the car, and it lands on the river team's own framing of the lot.
// Local time IS film time (register with offset = start, as the river does): T0 = 120.0, the frame after Shot
// K's last, to T_LAND, the first frame that is the river's (opts.land moves it; the river's first shot starts there).
//   The camera   is held on a target by distance, elevation and bearing (an arm, not a path of points). It moves
//                from the first frame. Elevation goes from Shot K's two degrees under the horizontal to straight
//                down as three glides that overlap (boom, arm, head), so the tilt runs at a nearly even rate and
//                its peak is 1.4 times its mean, not a glide's 1.9; bearing round to the car's nose so that the
//                kerb ends upright in the frame, with no roll on the way; distance in even stops out to the height
//                from which a 35 mm lens holds the river's frame. Everything has arrived by ARRIVE; from there
//                the camera IS the river's camera at each instant (place and speed).
//   The lot      is this street, a hundred times. A neighbouring kerb is this kerb seen from a lens moved one cell
//                over, so each of the nearest (block: twenty for a landing at 124) is drawn by the world itself, hedge, paving, post,
//                lantern, car and wet road, in the same light as this one: parallel streets with a hedge between
//                them, and the same street going on to the next lamp. First a neighbour is only what its lamp
//                lights, added to the dusk (its pool, its beam in the haze, its lit post and hedge; hidden by
//                whatever of this kerb stands before it), the far ones first, each over more than a second, in
//                stops. Then (PLACES) the neighbours become places: every pixel is given to the kerb whose car,
//                hedge, post or ground the ray meets first, so a hedge hides what is behind it and there is one
//                kind of picture in the frame. Beyond them the river's own picture lies on the ground
//                (its pools first, through the mist; its flat cars only once the view is steep).
//   The light    goes from Shot K's dusk to the plan's on one ramp, evenly in stops, from the first frame (LIT): the
//                dome evens out and comes up, the beam softens, the mist and the haze thin, the road dries. The
//                plan's lantern and dome are measured in init from the river's picture, not typed: the same
//                pool, and the same level of the whole cell on the display. The iris is ridden (iris), declared.
//   The landing  from 0.74 of the way (the lens within twenty degrees of straight down, where a plan is honest) the
//                street gives way to the river's picture lying on the ground, and over the last ten frames the
//                frame is the river's frame of the same instant, drawn straight: the last frame of this scene is
//                the river's picture, so the cut to the river at T_LAND changes nothing.
// Motion blur: every pass of the world, and every pass of the plan, is drawn through the camera of its own
// instant across a 180 degree shutter. No subframes in the timeline.
//   opts.quality: a tier for the world (for looking). Without it Shot K's own, so that 120.0 is Shot K going on.
//   opts.land: the landing time. opts.hold: the river as if it held its first frame until the landing. For looking:
//   opts.show 'live' (this kerb alone), opts.iris false (the iris left open), opts.noclip (each neighbour drawn over the whole frame).
import { createWorld } from '../world/world.js';
import { QUALITY_K } from './shotK.js';
import { makeRiver } from '../river/state.js';
import { LAMPS, YOU_LAMP, LOT as LOT_GRID } from '../../truth/lights.mjs';
export const id = 'kA_lift';
export const duration = 4;
export const T0 = 120, T_LAND = 124, ARRIVE = 0.93;
const PLAN_PASSES = 12, CELL_PASSES = 6, R = Math.PI / 180;
const IRIS = 1.0;                             // stops the iris closes at the most (iris)
const STOPS = 4;                              // the light goes from the dusk's to the plan's evenly in stops, about four of them on the ground
const LOT_LAMP = 2.1, LOT_SKY = 2.3;          // the plan's exposure for its own pools (kerbCell.js): used if the river's picture cannot be measured
const Q_CELL = { samples: 8, steps: 110, shadow: 36, haze: 8, refl: 40, scale: 1 };   // a neighbour: `standard`, with a shorter haze march

let poolRef = 0.5, world, K, river, riverScene, events, D, LOT, planProg, cellProg, compProg, S, YL, d0, phi0, th0, ease, M;
export let lotGain = [LOT_LAMP, LOT_SKY];     // what init measured (for looking)
export async function init(ctx) {
  world = await createWorld(ctx);
  riverScene = await ctx.use('river');
  events = await (await fetch(new URL('../events.json', import.meta.url))).json();
  river = makeRiver(events);
  K = world.cameras.shotK(); ease = ctx.ease; M = ctx.math;
  D = world.rigs.DUSK;
  S = world.CELL.pxW / world.CELL.w;                       // valley pixels to a metre (11.43)
  YL = LAMPS[YOU_LAMP];                                    // this kerb's cell in the lot
  const o = M.v3.sub(K.eye, K.target);                     // Shot K as an arm about its target
  d0 = M.v3.len(o); phi0 = Math.asin(o[1] / d0); th0 = Math.atan2(o[2], o[0]);
  // The plan's light, measured and not typed: the river's own picture of this kerb is read twice (in the
  // lamp's pool, and as the level of the whole cell on the display), and the lantern and the dome of the world's cell are set so that
  // the world's kerb seen from above shows the same pool and stands at the same level, so the frame neither dips nor jumps as the plan takes over. When the river team re-lights the lot, the lift follows.
  const L0 = { ...world.lotRig(), lampHead: D.lampHead, wet: 0, carFlag: D.carFlag, lampCone: [Math.cos(34 * R), 1.0] }, k = (c, m) => c.map(x => x * m), Z = [0, 0, 0];
  const t0 = river.ev.lift.t0, r = over(t0), cam = topCam(r), gl = ctx.gl;
  const lum = (tg, x, y, w, h) => { const px = new Float32Array(w * h * 4), o = new Float32Array(w * h); gl.bindFramebuffer(gl.FRAMEBUFFER, tg.fbo); gl.readPixels(x, y, w, h, gl.RGBA, gl.FLOAT, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let i = 0; i < w * h; i++) o[i] = 0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]; return o; };
  const px = p => { const X = YL.cx + (world.CELL.cz - p[1]) * S, Y = YL.cy + (p[0] - world.CELL.cx) * S;       // a place on the ground (x, z), in real pixels of the river's frame at t0, from the bottom left
    return [Math.round(((X - r.v.cx) * r.v.zoom + 960) * ctx.scale), Math.round(ctx.H - 1 - ((Y - r.v.cy) * r.v.zoom + 402) * ctx.scale)]; };
  const pool = px([-6.5, 0.75]), c0 = px([world.CELL.cx + world.CELL.h / 2, world.CELL.cz + world.CELL.w / 2]), c1 = px([world.CELL.cx - world.CELL.h / 2, world.CELL.cz - world.CELL.w / 2]);
  c0[1] = Math.max(c0[1], 0); c1[1] = Math.min(c1[1], ctx.H);
  const read = tg => [lum(tg, pool[0] - 4, pool[1] - 4, 9, 9), lum(tg, c0[0], c0[1], c1[0] - c0[0], c1[1] - c0[1])];     // in the pool, a metre and a half out from under the lantern; and this kerb's whole cell, as much of it as the frame holds
  const mean = (f, n, step = 1) => { let s = 0, k = 0; for (let i = 0; i < n; i += step, k++) s += f(i); return s / k; };
  const seenAs = x => ctx.colour.grade([x, x, x], ctx.look)[1], step = Math.max(1, Math.round(7 * ctx.scale));          // what the display makes of a light: a mean of it is the frame's level as the eye has it
  const riv = ctx.renderScene(riverScene, t0, { type: false }), R1 = read(riv), Rp = mean(i => R1[0][i], 81), Rc = mean(i => seenAs(R1[1][i]), R1[1].length, step);
  const layer = rig => { const tg = ctx.temp(); ctx.into(tg, () => { ctx.clear(); world.draw(ctx, { cam, rig, t: 5, quality: { ...world.QUALITY.standard, samples: 4 } }); }); return read(tg); };
  const lamp = layer({ ...L0, skyZen: Z, skyHor: Z, skyGlow: Z }), sky = layer({ ...L0, lampCol: Z }), lp = mean(i => lamp[0][i], 81), sp = mean(i => sky[0][i], 81);
  // light adds, so the world's kerb under any lantern a and dome b is a * lamp + b * sky: the dome is found by halving, the lantern follows from the pool
  const lampFor = b => (Rp - b * sp) / lp, level = b => { const a = lampFor(b); return mean(i => seenAs(a * lamp[1][i] + b * sky[1][i]), sky[1].length, step); };
  let lo = 0.2, hi = Math.min(20, 0.98 * Rp / sp);
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (level(m) < Rc) lo = m; else hi = m; }
  let b = (lo + hi) / 2, a = lampFor(b);
  if (!(a > 0.2 && a < 20 && b > 0.21 && b < 19.9)) { a = LOT_LAMP; b = LOT_SKY; }      // a lot this world cannot be lit to: the plan's own exposure
  lotGain = [a, b]; poolRef = Rp;
  console.warn('kA_lift: the plan reads ' + [Rp, Rc].map(x => x.toFixed(4)) + ' (pool; the cell as seen); lantern x' + a.toFixed(2) + ', dome x' + b.toFixed(2));
  LOT = { ...L0, lampCol: k(L0.lampCol, a), skyZen: k(L0.skyZen, b), skyHor: k(L0.skyHor, b) };
  const HEAD = `
    uniform vec3 uEye, uRight, uUp, uFwd; uniform vec2 uTan;
    uniform vec4 uBlk, uCell;             // uBlk: the kerbs the world draws (columns from, to; rows from, to). uCell: a cell in metres (centre x, centre z, width along z, height along x)
    const float HB = -5.1, HF = -3.9, HT = 1.32;                          // this kerb's hedge: its back, its front, its top. A kerb's ground runs from the back of its own hedge to the back of the next
    float box(vec2 p, vec4 r, float f){ vec2 a = smoothstep(vec2(0.0), vec2(f), p - r.xy) * smoothstep(vec2(0.0), vec2(f), r.xy + r.zw - p); return a.x * a.y; }
    vec3 ray(){ return normalize(uFwd + uRight * (vUv.x * 2.0 - 1.0) * uTan.x + uUp * (vUv.y * 2.0 - 1.0) * uTan.y); }
    vec3 cellAt(vec2 c){ return vec3(c.y * uCell.w, 0.0, -c.x * uCell.z); }                 // where kerb (column, row) stands from this one
    float inBlock(vec3 p){ return box(p.xz, vec4(uCell.x + (uBlk.z - 0.5) * uCell.w, HB - uBlk.y * uCell.z, (uBlk.w - uBlk.z + 1.0) * uCell.w, (uBlk.y - uBlk.x + 1.0) * uCell.z), 0.4); }
    float overHedge(vec3 rd){ if (rd.z > -1e-4 || uEye.z < HF) return 1.0;                  // 0 where this kerb's hedge stands between the lens and what is beyond it
      return smoothstep(1.10, 1.34, uEye.y + rd.y * (-4.5 - uEye.z) / rd.z); }`;
  // The river's picture lying on the ground beyond the kerbs the world draws, through one camera. Premultiplied.
  planProg = ctx.shader(HEAD + `
    uniform sampler2D uNow, uWide, uLive;
    uniform vec4 uView, uOrg;             // uView: the river's frame now, in valley px (x0, y0, w, h). uOrg: valley px of world (x, z) = uOrg.xy + (-z, x) * uOrg.z
    uniform float uW, uAll, uIn, uK, uRef, uFog;
    vec3 lot(vec2 V){ vec2 a = (V - uView.xy) / uView.zw, b = V / vec2(1920.0, 804.0); vec3 w = vec3(0.0);
      // the widest picture is magnified on the ground: read it through a tent three of its pixels wide, so a fleck is not a torn edge
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) w += texture(uWide, vec2(b.x, 1.0 - b.y) + vec2(float(i), float(j)) * 1.3 / vec2(1920.0, 804.0)).rgb / 9.0;
      return mix(w * box(V, vec4(0.0, 0.0, 1920.0, 804.0), 1.0), texture(uNow, vec2(a.x, 1.0 - a.y)).rgb, box(a, vec4(0.0, 0.0, 1.0, 1.0), 0.03)); }
    void main(){
      vec3 rd = ray();
      if (rd.y > -0.02) { o = vec4(0.0); return; }
      vec3 p = uEye + rd * (uEye.y / -rd.y);
      vec2 V = uOrg.xy + vec2(-p.z, p.x) * uOrg.z;
      vec3 c = lot(V);
      // a pool of light lies flat on the road and is true from any angle; a car drawn in plan is not. So beyond the
      // block the pools come first (uW), and everything else of the plan only once the view is steep (uAll).
      float l0 = dot(c, vec3(0.2126, 0.7152, 0.0722));                    // (the least of five readings 5 px apart: a pool is broad, the glint on a car's edge is not)
      for (int k = 0; k < 4; k++) l0 = min(l0, dot(lot(V + 5.0 * vec2(float(k & 1) * 2.0 - 1.0, float(k >> 1) * 2.0 - 1.0)), vec3(0.2126, 0.7152, 0.0722)));
      float pool = smoothstep(0.30, 0.70, l0 / uRef);                      // uRef: the river's own pool, as init read it
      float k = inBlock(p), graze = smoothstep(0.02, 0.22, -rd.y);
      float over = mix(uAll, uIn, k) * graze, lit = uW * pool * (1.0 - k) * graze * (p.z < HB ? overHedge(rd) : 1.0) * exp(-uFog * length(p - uEye));     // the pools only ever add light to what is there
      o = vec4(c * over + max(c - texture(uLive, vUv).rgb, 0.0) * lit * (1.0 - over), over) * uK;
    }`);
  // One kerb of the block, as the world drew it through a lens moved to it. uA: how much of what its lamp lights is
  // added to the dusk. uB: how far the neighbours have become places, where each pixel belongs to the one kerb whose
  // car, hedge, post or ground it sees first. Premultiplied.
  cellProg = ctx.shader(HEAD + `
    uniform sampler2D uCellTex; uniform vec2 uMe; uniform vec3 uLamp; uniform float uA, uB, uIn, uK;
    float boxT(vec3 ro, vec3 rd, vec3 c, vec3 h){ vec3 m = 1.0 / (rd + vec3(1e-6)), n = m * (ro - c), k = abs(m) * h, t1 = -n - k, t2 = -n + k;
      float tN = max(max(t1.x, t1.y), t1.z), tF = min(min(t2.x, t2.y), t2.z); return tN < tF && tF > 0.0 ? max(tN, 0.0) : 1e9; }
    vec2 seg(vec3 ro, vec3 rd, vec3 a, vec3 b){                            // a ray and a rod: how near they pass, and how far along the ray
      vec3 u = b - a, w = ro - a; float uu = dot(u, u), ud = dot(u, rd), uw = dot(u, w), dw = dot(rd, w), den = uu - ud * ud;
      float s = clamp(den > 1e-6 ? (uw - ud * dw) / den : 0.0, 0.0, 1.0), t = max(dot(a + u * s - ro, rd), 0.0);
      return vec2(length(ro + rd * t - (a + u * s)), t); }
    // The first thing a ray meets in a street of kerbs: how far, and whose it is (who.x: the column; who.y: the row, or 50 when the place on the ground decides)
    float first(vec3 ro, vec3 rd, vec4 blk, out vec2 who){
      float best = rd.y < -1e-4 ? ro.y / -rd.y : 1e9, px = 2.0 * uTan.y / uRes.y; who = vec2(99.0, 50.0);
      if (best < 1e8) who.x = floor(-(ro.z + rd.z * best - HB) / uCell.z) + 1.0;
      for (float c = blk.x; c <= blk.y; c += 1.0) {
        float t = boxT(ro, rd, vec3(0.0, 0.5 * HT, 0.5 * (HB + HF) - c * uCell.z), vec3(1e4, 0.5 * HT, 0.5 * (HF - HB))); if (t < best) { best = t; who = vec2(c, 50.0); }
        for (float r = blk.z; r <= blk.w; r += 1.0) { vec3 me = cellAt(vec2(c, r));
          t = boxT(ro, rd, me + vec3(0.0, 0.73, 0.0), vec3(2.12, 0.75, 1.02)); if (t < best) { best = t; who = vec2(c, r); }
          vec3 foot = me + vec3(uLamp.x, 0.0, -1.6), top = foot + vec3(0.0, uLamp.y, 0.0), head = me + uLamp;
          vec2 d = seg(ro, rd, foot, top); if (d.y < best && d.x < 0.09 + px * d.y) { best = d.y; who = vec2(c, r); }
          d = seg(ro, rd, top, head + vec3(0.0, 0.0, 0.25)); if (d.y < best && d.x < 0.16 + px * d.y) { best = d.y; who = vec2(c, r); } } }
      return best; }
    void main(){
      vec3 rd = ray(), me = cellAt(uMe); vec2 who, whoL;
      float seen = first(uEye, rd, uBlk, who), seenL = first(uEye, rd, vec4(0.0), whoL), seenMe = first(uEye, rd, uMe.xxyy, whoL);
      vec3 p = uEye + rd * min(seen, 1e5);
      float row = who.y > 49.0 ? clamp(0.5 - (abs(p.x - uCell.x - me.x) - 0.5 * uCell.w) / 2.4, 0.0, 1.0) : float(who.y == uMe.y);     // the street runs on from one row to the next: two kerbs share the 2.4 m where they meet
      float mine = seen < 1e8 && who.x == uMe.x ? row : 0.0;
      float enter = boxT(uEye, rd, me + vec3(uLamp.x, 2.3, uLamp.z), vec3(3.2, 2.3, 3.2)), vis = seenL + 0.5 > min(enter, seenMe) ? 1.0 : 0.0;   // its light is hidden by what stands before it at this kerb
      vec3 foot = me + vec3(uLamp.x, 0.0, uLamp.z), hit = uEye + rd * min(seenMe, 1e5) - foot; vec2 ax = seg(uEye, rd, foot, foot + vec3(0.0, 5.0, 0.0));
      float near = 1.0 - smoothstep(3.2, 6.0, ax.y < seenMe ? ax.x : length(vec3(hit.x, max(hit.y - 5.0, 0.0), hit.z)));           // a lamp seen across the dark is its beam and its pool: its skirt is left to the dusk
      float w = (uA * (1.0 - uB) * vis * near + uB * mine) * (1.0 - uIn * inBlock(p));
      o = vec4(texture(uCellTex, vUv).rgb * w, uB * mine * (1.0 - uIn * inBlock(p))) * uK;
    }`);
  compProg = ctx.shader(`
    uniform sampler2D uLive, uPlan, uNow; uniform float uD, uE;
    void main(){ vec4 l = texture(uLive, vUv), p = texture(uPlan, vUv);
      o = vec4(mix((l.rgb * (1.0 - min(p.a, 1.0)) + p.rgb) * uE, texture(uNow, vUv).rgb, uD), 1.0); }`);
}

// The river's frame at film time t, as a camera of the kit standing over it: straight down, 35 mm.
function over(t) {
  const v = river.state(t).view, C = world.CELL;
  return { x: C.cx + (v.cy - YL.cy) / S, z: C.cz - (v.cx - YL.cx) / S, h: 960 / v.zoom / S / K.tan[0], v };
}
const arm = (target, d, phi, th) => {                    // a camera on an arm: distance, elevation, bearing. No roll at any elevation.
  const cp = Math.cos(phi), sp = Math.sin(phi), ct = Math.cos(th), st = Math.sin(th), fwd = [-cp * ct, -sp, -cp * st], up = [-sp * ct, cp, -sp * st];
  return { eye: M.v3.add(target, [d * cp * ct, d * sp, d * cp * st]), fwd, up, right: M.v3.cross(fwd, up), tan: K.tan, focal: 35, phi };
};
const topCam = r => ({ ...arm([r.x, 0, r.z], r.h, Math.PI / 2, 0), focus: r.h, aperture: K.aperture, fstop: K.fstop });
const glide = (u, a, b, p = 1) => ease.glide(ease.span(u, a, b - a), p);
// How far the move has gone at film time t: 0 at T0, 1 at ARRIVE of the way to the landing.
export const progress = (t, land = T_LAND) => Math.min(1, Math.max(0, (t - T0) / (land - T0) / ARRIVE));
// The tilt: three glides that overlap, so the head turns at a nearly even rate from the first frame to the last.
export const tilt = U => (glide(U, 0, 0.5, 0.75) + glide(U, 0.25, 0.75) + glide(U, 0.5, 1)) / 3;
// The camera at film time t. Before T0 it is Shot K's, exactly; from ARRIVE on it is the river's, exactly.
// tr: the film time at which the river's frame is read (the same instant, unless opts.hold).
export function cameraAt(t, land = T_LAND, tr = t) {
  if (t <= T0) return K;
  const U = progress(t, land), r = over(tr);
  const phi = phi0 + (Math.PI / 2 - phi0) * tilt(U), th = th0 * (1 - glide(U, 0, 0.92));
  const d = Math.exp(Math.log(d0) + (Math.log(r.h) - Math.log(d0)) * glide(U, 0, 1, 0.8));
  const c = arm(M.v3.mix(K.target, [r.x, 0, r.z], glide(U, 0, 0.85)), d, phi, th);
  return { ...c, focus: K.focus + (d - K.focus) * glide(U, 0, 0.6), aperture: K.aperture, fstop: K.fstop };   // focus: from the car's near corner to the ground under the lens
}
// LIT: how far the light has gone from Shot K's dusk to the plan's (one ramp, from the first frame: the ground lifts
// with the camera). PLACES: how far the neighbours have gone from lamps seen across the dark to kerbs that stand
// there. PLAN: how far the world's kerbs have given way to the river's plan.
export const LIT = U => (Math.pow(2, STOPS * glide(U, 0.02, 0.84)) - 1) / (Math.pow(2, STOPS) - 1), PLACES = U => glide(U, 0.16, 0.46), PLAN = U => glide(U, 0.74, 1);
// The light at film time t, for every kerb: exactly DUSK at T0, the plan's as init measured it by 0.84 of the way.
// The lantern's image in the wet road belongs to the low angle and is let go over the whole tilt.
export function rigAt(t, land = T_LAND) {
  if (t <= T0) return D;
  const U = progress(t, land), rig = world.mixRig(D, LOT, LIT(U));
  rig.lampGlare = D.lampGlare * (1 - glide(U, 0.04, 0.70));
  rig.carGlare = 1 - 0.75 * glide(U, 0.08, 0.45);            // and so does its line along a roof, which from above the roof would be a burnt patch
  rig.fog = D.fog * (1 - glide(U, 0, 0.45));                 // the mist is the dusk's: it thins as the lens leaves the ground, or the dome's light would stand in it as a veil
  return rig;
}
// The iris. Seen from a little way up, with three or four lamps in the frame and their pools lying long in the wet
// road, the same street puts twice the light on the film that it does from the kerb or from straight above. The
// operator rides it: down a stop as the lamps come up, open again as the lens climbs over them, so the frame's level
// rises once from Shot K's to the plan's (measured on stills: see README). A pull of the whole frame, in stops.
export const iris = U => Math.pow(2, -IRIS * glide(U, 0.14, 0.38) * (1 - glide(U, 0.40, 0.74)));
// When a neighbour's light comes up: the far ones first, each over three tenths of the move, in stops.
const lampIn = (U, dist) => { const s = 0.13 * (1 - M.smoothstep(9, 26, dist)), w = glide(U, 0.03 + s, 0.30 + s); return w <= 0 ? 0 : (Math.pow(2, 8 * (w - 1)) - 1 / 256) / (1 - 1 / 256); };

// The kerbs the world draws (columns from, to; rows from, to, counted from this one): as many as the river's frame
// holds when the plan is half in, so that the plan never stands beside the street in one frame. Three columns either
// side and a row above and below for a landing at 124; more if the landing is later and the frame wider.
function block(land) {
  const v = over(T0 + 0.87 * ARRIVE * (land - T0)).v, c = Math.ceil(1920 / v.zoom / LOT_GRID.cellW / 2 + 0.6), r = Math.ceil(804 / v.zoom / LOT_GRID.cellH / 2);
  return [Math.max(-c, -YL.col), Math.min(c, LOT_GRID.cols - 1 - YL.col), Math.max(-r, -YL.row), Math.min(r, LOT_GRID.rows - 1 - YL.row)];
}
// The part of the frame (real pixels, from the bottom left) that a box of the world falls in, through every camera given. null: none of it.
function rect(ctx, cams, lo, hi) {
  let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
  for (const c of cams) for (let i = 0; i < 8; i++) {
    const q = M.v3.sub([i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]], c.eye), z = M.v3.dot(q, c.fwd);
    if (z < 0.4) return [0, 0, ctx.W, ctx.H];                      // a corner beside or behind the lens: the whole frame
    const x = M.v3.dot(q, c.right) / z / c.tan[0], y = M.v3.dot(q, c.up) / z / c.tan[1];
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  x0 = Math.max(-1, x0 - 0.03); x1 = Math.min(1, x1 + 0.03); y0 = Math.max(-1, y0 - 0.05); y1 = Math.min(1, y1 + 0.05);
  if (x1 <= x0 || y1 <= y0) return null;
  const X = Math.floor((x0 + 1) / 2 * ctx.W), Y = Math.floor((y0 + 1) / 2 * ctx.H);
  return [X, Y, Math.ceil((x1 + 1) / 2 * ctx.W) - X, Math.ceil((y1 + 1) / 2 * ctx.H) - Y];
}

export function draw(ctx, t, opts) {
  const land = opts.land ?? T_LAND, tw = 5 + (t - T0), q = opts.quality || QUALITY_K, gl = ctx.gl, C = world.CELL;
  if (t <= T0) { world.draw(ctx, { cam: K, rig: D, t: tw, quality: q, seed: 0 }); return; }
  const hold = opts.hold ? river.ev.lift.t0 : null, at = x => hold ?? x;            // opts.hold (for looking): the river as if it held its first frame until the landing
  const u = (t - T0) / (land - T0), U = progress(t, land), cam = cameraAt(t, land, at(t)), v = over(at(t)).v;
  const camS = s => cameraAt(t + s / 48, land, at(t + s / 48));
  const dw = M.smoothstep(1 - 10.2 / (24 * (land - T0)), 1 - 1.2 / (24 * (land - T0)), u);   // the river's own frame, whole on the last frame
  const now = ctx.renderScene(riverScene, at(t), { type: false });
  if (dw >= 1) { ctx.blit(now.tex); return; }
  // the dusk street, in Shot K's sample pattern until the frame has moved, then with the frame, as grain does
  const live = ctx.temp(), seed = t < T0 + 0.2 ? 0 : Math.round(t * 24);
  ctx.into(live, () => { ctx.clear(); world.draw(ctx, { cam, rig: rigAt(t, land), t: tw, quality: q, seed, motion: camS }); });
  if (opts.show === 'live') { ctx.blit(live.tex); return; }
  const B = PLACES(U), IN = PLAN(U), plan = ctx.temp(), blk = block(land), rig = rigAt(t, land), k3 = (c, m) => c.map(x => x * m);
  const head = { uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uBlk: blk, uCell: [C.cx, C.cz, C.w, C.h] };
  ctx.clear([0, 0, 0, 0], plan);
  // the river's picture on the ground, beyond the block (and, at the end, in it)
  const wide = ctx.renderScene(riverScene, river.ev.lift.t1, { type: false });
  for (let k = 0; k < PLAN_PASSES; k++) {
    const c = camS((k + 0.5) / PLAN_PASSES - 0.5);
    ctx.pass(planProg, { ...head, uEye: c.eye, uRight: c.right, uUp: c.up, uFwd: c.fwd, uNow: now, uWide: wide, uLive: live,
      uView: [v.cx - 960 / v.zoom, v.cy - 402 / v.zoom, 1920 / v.zoom, 804 / v.zoom], uOrg: [YL.cx + C.cz * S, YL.cy - C.cx * S, S, 0],
      uW: glide(U, 0.06, 0.40), uFog: D.fog, uAll: glide(U, 0.30, 0.80), uIn: IN, uRef: poolRef, uK: 1 / PLAN_PASSES }, { target: plan, blend: 'add' });
  }
  // the neighbouring kerbs of the block, each drawn by the world through a lens moved to it, in the light of this instant
  if (IN < 1) {
    const cell = ctx.temp(), ends = [camS(-0.5), cam, camS(0.5)], qc = typeof q === 'string' ? Q_CELL : { ...Q_CELL, samples: Math.min(q.samples ?? 8, 8) };
    const lx = -6.5, lz = -0.75, ly = 4.2;                              // the lantern (dims.js LAMP)
    const rigN = { ...rig, skyZen: k3(rig.skyZen, B), skyHor: k3(rig.skyHor, B), skyGlow: k3(rig.skyGlow, B) };      // until it is a place, a neighbour is only what its lamp lights
    for (let r = blk[2]; r <= blk[3]; r++) for (let c = blk[0]; c <= blk[1]; c++) {
      if (!r && !c) continue;                                           // this kerb is the dusk street itself
      const off = [r * C.h, 0, -c * C.w], a = lampIn(U, Math.hypot(off[0], off[2]));
      if (a * (1 - B) + B < 0.002) continue;
      // what of the frame this kerb can be in: its ground, hedge, car and post; and what its lamp lights, with the lit air
      const reach = 6.2;
      let box = B > 0 ? rect(ctx, ends, [off[0] + C.cx - C.h / 2 - 1.3, 0, off[2] - 5.2], [off[0] + C.cx + C.h / 2 + 1.3, 4.6, off[2] + 3.4]) : null;
      const lit = a * (1 - B) > 0.002 ? rect(ctx, ends, [off[0] + lx - reach, 0, off[2] + lz - reach], [off[0] + lx + reach, 11.2, off[2] + lz + reach]) : null;
      if (lit) box = box ? [Math.min(box[0], lit[0]), Math.min(box[1], lit[1]), Math.max(box[0] + box[2], lit[0] + lit[2]), Math.max(box[1] + box[3], lit[1] + lit[3])].map((x, i, o) => i < 2 ? x : x - o[i - 2]) : lit;
      if (!box || box[2] < 1 || box[3] < 1) continue;
      const shift = c => ({ ...c, eye: M.v3.sub(c.eye, off) });
      if (!opts.noclip) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...box); }
      try {
        ctx.into(cell, () => { ctx.clear(); world.draw(ctx, { cam: shift(cam), rig: rigN, t: tw, quality: qc, seed: seed + 31 * (r * 5 + c + 13), motion: s => shift(camS(s)) }); });
        for (let k = 0; k < CELL_PASSES; k++) {                         // whose pixel it is, through the camera of each instant of the shutter
          const cs = camS((k + 0.5) / CELL_PASSES - 0.5);
          ctx.pass(cellProg, { ...head, uEye: cs.eye, uRight: cs.right, uUp: cs.up, uFwd: cs.fwd, uCellTex: cell, uMe: [c, r], uLamp: [lx, ly, lz], uA: a, uB: B, uIn: IN, uK: 1 / CELL_PASSES }, { target: plan, blend: 'add' });
        }
      } finally { gl.disable(gl.SCISSOR_TEST); }
    }
  }
  ctx.pass(compProg, { uLive: live, uPlan: plan, uNow: now, uD: dw, uE: opts.iris === false ? 1 : iris(U) });
}
