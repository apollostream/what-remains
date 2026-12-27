// lot.js : the hundred curbs drawn as a place (ruling 32). Owner: the lot unit.
//
// It is the kerb world itself (src/world/glsl.js: Shot K's car, post, lantern, hedge, paving and wet road, with its
// own light), drawn once for the whole frame: for each ray the shader finds which kerb of the lot it belongs to
// (the first car, post, hedge or ground the ray meets: `first`, a walk over the cells under the ray) and calls the
// world's own `radiance` with the ray moved into that kerb's frame and with that kerb's lamp colour. So every one
// of the hundred is the same street, car and lantern as Shot K's, and the cost is one world, not a hundred.
// Nothing in src/world is edited: the world's shader text is taken as it is, its `main` is replaced, and its one
// lamp colour is made a variable (`uLampCol`) that the new main sets per ray.
//
//   const lot = await createLot(ctx);
//   lot.setState(rgb)                                  the hundred lamp colours (scene-linear, Float32Array of 400: r, g, b, 0 by lamp index)
//   lot.live(ctx, { cam, motion, t, samples, seed })   the whole picture through a moving camera, added into the current target
//   lot.bake(ctx, key, cam, { samples })               for a camera that stands still: the layers below, drawn once and kept
//   lot.comp(ctx, layers | liveTexture, { cam, T, ... })   the frame: layers times the lamp colours of this instant, the lit air, the stones, the far haze
//
// A bake is light taken apart, because light adds: `amb` is everything the dusk does (lamps out); `lamp` is what
// each kerb's own lamp does at unit white (surfaces, the lantern's glass, its image in the wet road), with `id`
// saying whose lamp lights each pixel; `haze[k]` is the lit air of the lamps of class k (column and row parity:
// lamps of one class stand two cells apart and their lit air never overlaps), with its own id. A frame is then
// amb + lamp x colour[id] + sum of haze[k] x colour[id k], and a lamp can change colour or go out without a
// single ray being drawn again.
import { WORLD_GLSL, PROFILE_GLSL } from '../world/glsl.js';
import { makeRigs } from '../world/rigs.js';
import { PROF_BOX } from '../world/dims.js';
import * as G from './geom.js';

const Q = { steps: 110, shadow: 36, haze: 10, refl: 48 };

const LOT_GLSL = `
uniform vec4 uCell, uLot;                 // uCell: cx, cz, width along z, length along x. uLot: this kerb's column and row, columns, rows
uniform sampler2D uState;                 // 20 by 5: each lamp's colour now
uniform int uMode, uClass;                // 0 the picture; 1 lamps out; 2 own lamps at unit white, no air; 3 the lit air of class uClass at unit white; 4, 5 ids
uniform float uAir, uHead;           // uHead: the lantern's glass, radiance per unit of lamp colour (the world's uLampHead)                       // how many haze steps for a neighbour's lit air
const float FEATHER = 1.5;
const float HBk = ${G.HB.toFixed(2)}, HFk = ${G.HF.toFixed(2)}, HTk = 1.25, TALL = 4.75;
vec3 cellOff(vec2 cr){ return vec3((cr.y - uLot.y) * uCell.w, 0.0, -(cr.x - uLot.x) * uCell.z); }
bool inLot(vec2 cr){ return cr.x >= 0.0 && cr.x < uLot.z && cr.y >= 0.0 && cr.y < uLot.w; }
vec3 stateOf(vec2 cr){ return inLot(cr) ? texelFetch(uState, ivec2(cr), 0).rgb : vec3(0.0); }
float boxT(vec3 ro, vec3 rd, vec3 c, vec3 h){ vec3 m = 1.0 / (rd + vec3(equal(rd, vec3(0.0))) * 1e-7), n = m * (ro - c), k = abs(m) * h, t1 = -n - k, t2 = -n + k;
  float tN = max(max(t1.x, t1.y), t1.z), tF = min(min(t2.x, t2.y), t2.z); return tN < tF && tF > 0.0 ? max(tN, 0.0) : 1e9; }
vec2 segD(vec3 ro, vec3 rd, vec3 a, vec3 b){ vec3 u = b - a, w = ro - a; float uu = dot(u, u), ud = dot(u, rd), uw = dot(u, w), dw = dot(rd, w), den = uu - ud * ud;
  float s = clamp(den > 1e-6 ? (uw - ud * dw) / den : 0.0, 0.0, 1.0), t = max(dot(a + u * s - ro, rd), 0.0);
  return vec2(length(ro + rd * t - (a + u * s)), t); }
// what of kerb cr a ray meets first, by stand-ins the size of the things themselves: its hedge, its car, its post and arm
float proxy(vec3 ro, vec3 rd, vec2 cr, float px){
  vec3 o = ro - cellOff(cr);
  float best = boxT(o, rd, vec3(uCell.x, 0.5 * HTk, 0.5 * (HBk + HFk)), vec3(0.5 * uCell.w, 0.5 * HTk, 0.5 * (HFk - HBk)));
  if (!inLot(cr)) return best;
  best = min(best, boxT(o, rd, vec3(0.0, 0.73, 0.0), vec3(2.12, 0.75, 1.02)));
  vec3 foot = vec3(LAMP_K.x, 0.0, POST.z), top = foot + vec3(0.0, LAMP_K.y + 0.2, 0.0);
  vec2 d = segD(o, rd, foot, top); if (d.x < 0.10 + px * d.y) best = min(best, d.y);
  d = segD(o, rd, top, vec3(LAMP_K.x, LAMP_K.y + 0.1, LAMP_K.z + 0.27)); if (d.x < 0.17 + px * d.y) best = min(best, d.y);
  return best; }
vec2 gridOf(vec3 p){ return vec2((p.z - HBk) / uCell.z, (p.x - (uCell.x - 0.5 * uCell.w)) / uCell.w); }
vec2 crOf(vec2 ij){ return vec2(uLot.x - ij.x, uLot.y + ij.y); }
// The first thing a ray meets in the lot: how far, and whose kerb it is (column, row; -99: nothing, the air)
float first(vec3 ro, vec3 rd, float px, float xi, out vec2 who){
  float tg = rd.y < -1e-5 ? ro.y / -rd.y : 1e9, tA = 0.0, tB = min(tg, 700.0);
  who = vec2(-99.0);
  if (ro.y > TALL) { if (rd.y >= -1e-5) return 1e9; tA = (ro.y - TALL) / -rd.y; }
  else if (rd.y > 1e-5) tB = min(tB, (TALL - ro.y) / rd.y);
  float best = tg;
  if (tg < 1e8) {
    // Along a street one kerb's ground runs into the next: over FEATHER metres either side of the line between two
    // rows a ray is given to one or the other by lot (xi), so no lamp's light ends on a line. For the ids (xi < 0)
    // the whole shared strip is the nearer lamp's: all the light there is its own.
    vec2 g = gridOf(ro + rd * tg); float s = (g.y - floor(g.y + 0.5)) * uCell.w;      // metres this side (+) of the nearest line between rows
    float pNear = smoothstep(-FEATHER, FEATHER, s);
    if (xi < 0.0) pNear = inLot(crOf(floor(vec2(g.x, floor(g.y + 0.5) + 0.25)))) ? 1.0 : -2.0;      // (a strip with no lamp on its near side is the far side's)
    if (abs(s) < FEATHER) g.y = floor(g.y + 0.5) + (xi < pNear ? 0.25 : -0.25);
    who = crOf(floor(g));
  }
  vec2 g = gridOf(ro + rd * tA), ij = floor(g), dg = vec2(rd.z / uCell.z, rd.x / uCell.w), stp = sign(dg), inv = 1.0 / max(abs(dg), vec2(1e-7));
  vec2 tMax = tA + mix(g - ij, ij + 1.0 - g, step(0.0, stp)) * inv;
  for (int k = 0; k < 16; k++) {
    float t = proxy(ro, rd, crOf(ij), px);
    if (t < best) { best = t; who = crOf(ij); break; }
    if (min(tMax.x, tMax.y) > tB) break;
    if (tMax.x < tMax.y) { tMax.x += inv.x; ij.x += stp.x; } else { tMax.y += inv.y; ij.y += stp.y; }
  }
  return best; }
// The lantern's glass lying in the wet road as a streak toward the eye: the world's own (shadeGround), with the
// world's shadow of the car across it, and let go before the next kerb's ground begins so that no kerb's light is cut.
uniform float uStreakK;
vec3 streakOf(vec3 p, vec3 v){
  vec3 dl = LAMP_K - p; float r2 = dot(dl, dl); vec3 l = dl * inversesqrt(r2);
  float reach = smoothstep(9.6, 4.5, length(p.xz - LAMP_K.xz));
  if (reach <= 0.0 || uStreakK <= 0.0) return vec3(0.0);
  vec3 ax = normalize(vec3(l.x, 0.0, l.z)), ay = vec3(-ax.z, 0.0, ax.x), h = normalize(v + l);
  float grain = 0.75 + 0.5 * vnoise(p.xz * 3.0 + 5.0) + 0.25 * (vnoise(p.xz * 30.0) - 0.5);
  vec2 sl = vec2(dot(h, ay) / 0.035, dot(h, ax) / 0.30) / max(h.y, 1e-3);
  float D = 1.0 / (PI * 0.035 * 0.30 * pow(1.0 + dot(sl, sl), 2.0));
  float Fs = 0.022 + 0.978 * pow(1.0 - clamp(dot(v, h), 0.0, 1.0), 5.0);
  float sh = shadow(p + vec3(0.0, 0.01, 0.0), l, sqrt(r2), 24.0);
  return uLampCol * (uStreakK * sh * reach / max(r2, 4.0)) * D * Fs * 0.25 / max(v.y, 0.03) * grain * 0.6; }
int classOf(vec2 cr){ return int(mod(cr.x, 2.0)) + 2 * int(mod(cr.y, 2.0)); }
const vec3 AIR_C = vec3(LAMP_K.x, 2.4, LAMP_K.z);
void main(){
  gPix = ivec2(gl_FragCoord.xy);
  bool ids = uMode >= 4;
  vec2 uv = (vec2(gPix) + (ids ? vec2(0.5) : rnd2(0))) / uRes;
  vec3 d0 = uFwd + uRight * (uv.x * 2.0 - 1.0) * uTan.x + uUp * (uv.y * 2.0 - 1.0) * uTan.y;
  vec2 lx = rnd2(1); lx = sqrt(lx.x) * vec2(cos(2.0 * PI * lx.y), sin(2.0 * PI * lx.y)) * (ids ? 0.0 : uAperture);
  vec3 ro = uEye + uRight * lx.x + uUp * lx.y, rd = normalize(uEye + d0 * uFocus - ro);
  gSun = uSunDir;
  vec2 who; float seen = first(ro, rd, 2.0 * uTan.y / uRes.y, ids ? -1.0 : rnd2(6).x, who);
  bool has = inLot(who);
  vec3 off = cellOff(who) - (has ? vec3(0.0) : vec3(500.0, 0.0, 0.0));          // a kerb that is not one of the hundred is the same street far from any car or lamp
  if (who.x < -90.0) off = vec3(-500.0, 0.0, 0.0);
  vec3 c = vec3(0.0);
  if (uMode <= 2) {
    uLampCol = uMode == 0 ? stateOf(who) : uMode == 2 && has ? vec3(1.0) : vec3(0.0);
    uLampHead = uHead * (uMode == 0 && has ? texelFetch(uState, ivec2(who), 0).a : 1.0);        // a lamp that is out keeps a coal in its glass
    c = radiance(ro - off, rd);
    float tgm = rd.y < -1e-5 ? ro.y / -rd.y : 1e9;
    if (has && seen >= tgm - 1e-3 && dot(uLampCol, vec3(1.0)) > 1e-4) { vec3 p = ro - off + rd * tgm; if (p.z > KZ) c += streakOf(p, -rd); }
  }
  // the lit air of the other lamps this ray passes (the owner's own is in its radiance), or of one class of lamps
  if (uMode == 0 || uMode == 3 || ids) {
    float tEnd = min(seen, 700.0), tLow = rd.y < -1e-5 ? clamp((ro.y - 10.0) / -rd.y, 0.0, tEnd) : 0.0;
    if (ro.y > 10.0 && rd.y >= -1e-5) tLow = tEnd;
    tEnd = min(tEnd, tLow + 160.0);
    vec2 a = gridOf(ro + rd * tLow), b = gridOf(ro + rd * tEnd), lo = floor(min(a, b)) - 1.0, hi = floor(max(a, b)) + 1.0;
    vec2 c0 = crOf(vec2(hi.x, lo.y)), c1 = crOf(vec2(lo.x, hi.y));               // columns run against a
    c0 = max(c0, vec2(0.0)); c1 = min(c1, uLot.zw - 1.0);
    vec4 idk = vec4(-1.0); float idl = -1.0; vec4 near4 = vec4(1e9); float nearl = 1e9;
    for (float r = c0.y; r <= c1.y; r += 1.0) for (float q = c0.x; q <= c1.x; q += 1.0) {
      vec2 cr = vec2(q, r); int k = classOf(cr);
      vec3 o2 = ro - cellOff(cr), oc = o2 - AIR_C; float bb = dot(oc, rd), h = bb * bb - dot(oc, oc) + 56.25;
      if (h < 0.0 || -bb + sqrt(h) < 0.0 || -bb - sqrt(h) > seen) continue;
      if (ids) { float d = length(oc - rd * bb), id = q + r * uLot.z;
        if (k < 4 && uMode == 4) { if (k == 0 && d < near4.x) { near4.x = d; idk.x = id; } if (k == 1 && d < near4.y) { near4.y = d; idk.y = id; } if (k == 2 && d < near4.z) { near4.z = d; idk.z = id; } }
        if (k == 3 && d < nearl) { nearl = d; idl = id; }
        continue; }
      if (uMode == 0 && cr == who) continue;
      if (uMode == 3 && k != uClass) continue;
      uLampCol = uMode == 0 ? stateOf(cr) : vec3(1.0);
      c += lampHaze(o2, rd, seen, uMode == 0 ? int(uAir) : uHazeSteps, rnd2(4).x) + lampGlow(o2, rd, seen);
    }
    if (uMode == 4) { o = vec4(has ? who.x + who.y * uLot.z : -1.0, idk.x, idk.y, idk.z); return; }
    if (uMode == 5) { o = vec4(idl, seen, 0.0, 1.0); return; }
  }
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  o = vec4(clamp(c, vec3(0.0), vec3(8.0)) * uInvSamples, uInvSamples);
}`;

// The frame from its layers (or from a live picture): the lamps' colours of this instant, air that drifts, pools that
// stir, the stones, the far haze. Scene-linear.
const COMP_GLSL = NOISE => `
uniform sampler2D uAmb, uLamp, uId, uId2, uH0, uH1, uH2, uH3, uState;
uniform int uLive;
uniform vec3 uEye, uRight, uUp, uFwd, uStoneCol, uHazeCol; uniform vec2 uTan;
uniform float uT, uLife, uDim, uFar, uFrom, uCols;
uniform vec4 uStone, uStoneBox;           // uStone: first landing, seconds between landings, now, how many. uStoneBox: far x, pitch along x, z, drop height
uniform vec3 uStoneSize;                  // half length (x), half height, half width (z)
${NOISE}
float lum3(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 st(float id){ return id < -0.5 ? vec3(0.0) : texelFetch(uState, ivec2(int(mod(id + 0.5, uCols)), int((id + 0.5) / uCols)), 0).rgb; }
float boxT(vec3 ro, vec3 rd, vec3 c, vec3 h, out vec3 n){ vec3 m = 1.0 / (rd + vec3(equal(rd, vec3(0.0))) * 1e-7), k = abs(m) * h, q = m * (ro - c), t1 = -q - k, t2 = -q + k;
  float tN = max(max(t1.x, t1.y), t1.z), tF = min(min(t2.x, t2.y), t2.z); n = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
  return tN < tF && tN > 0.0 ? tN : 1e9; }
void main(){
  ivec2 ip = ivec2(gl_FragCoord.xy);
  vec3 rd = normalize(uFwd + uRight * (vUv.x * 2.0 - 1.0) * uTan.x + uUp * (vUv.y * 2.0 - 1.0) * uTan.y);
  float tg = rd.y < -1e-4 ? uEye.y / -rd.y : 900.0; vec3 pg = uEye + rd * tg;
  vec3 c;
  if (uLive == 1) c = texelFetch(uAmb, ip, 0).rgb;
  else {
    vec4 id = texelFetch(uId, ip, 0); float id3 = texelFetch(uId2, ip, 0).r;
    // air at a walking pace through the cones; the wet road stirs under the pools
    float drift = 1.0 + uLife * 0.55 * (fbm(pg.xz * 0.11 + vec2(uT * 0.045, -uT * 0.021)) - 0.5);
    float stir = 1.0 + uLife * 0.10 * (fbm(pg.xz * vec2(0.9, 2.3) + vec2(uT * 0.21, uT * 0.33)) - 0.5);
    c = texelFetch(uAmb, ip, 0).rgb + texelFetch(uLamp, ip, 0).rgb * st(id.x) * stir
      + (texelFetch(uH0, ip, 0).rgb * st(id.y) + texelFetch(uH1, ip, 0).rgb * st(id.z) + texelFetch(uH2, ip, 0).rgb * st(id.w) + texelFetch(uH3, ip, 0).rgb * st(id3)) * drift;
  }
  // the stones: blocks standing in the hedge line at the 85 mark, each let fall on its click
  float best = 1e9; vec3 bn = vec3(0.0); float shade = 1.0, bi = 0.0;
  for (float i = 0.0; i < uStone.w; i += 1.0) {
    float land = uStone.x + i * uStone.y, u = (uStone.z - (land - 0.25)) / 0.25;
    if (u <= 0.0) continue;
    float drop = uStoneBox.w * (1.0 - min(u, 1.0) * min(u, 1.0));
    vec3 sz = uStoneSize * vec3(0.82 + 0.36 * hash11(i * 3.0 + 1.0), 0.88 + 0.24 * hash11(i * 5.0 + 2.0), 0.90 + 0.2 * hash11(i * 7.0 + 4.0));    // no two cut alike
    vec3 cen = vec3(uStoneBox.x + (i + 0.5) * uStoneBox.y, sz.y + drop, uStoneBox.z + 0.18 * (hash11(i * 11.0 + 3.0) - 0.5)), n;
    float t = boxT(uEye, rd, cen, sz, n);
    if (t < best) { best = t; bn = n; bi = i; }
    // its shadow on what is under it: soft, and wider while it is still in the air
    vec2 d = abs(pg.xz - cen.xz) - sz.xz; float e = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    shade *= 1.0 - 0.6 * smoothstep(0.9 + drop, -0.1, e) * min(u, 1.0);
  }
  c *= shade;
  if (best < 1e8) {
    vec3 p = uEye + rd * best; float grain = 0.82 + 0.36 * fbm(p.xz * 3.1 + bi * 7.0) ;
    float face = bn.y > 0.5 ? 1.15 : bn.x > 0.5 ? 0.30 : 0.17;                 // the top takes the sky; the face toward the lens is in its own shade
    float hit = smoothstep(0.12, 0.0, uStone.z - (uStone.x + bi * uStone.y)) * step(uStone.x + bi * uStone.y, uStone.z);   // the knock: a breath brighter on the frame it lands
    // a worn arris: the top's edges are a little paler, the faces darken to the ground; and a stone standing by a lit
    // pool takes some of that pool's colour (the light under it in the frame), so it stands in the place and not on it
    vec3 q = abs(p - vec3(uStoneBox.x + (bi + 0.5) * uStoneBox.y, 0.0, uStoneBox.z)) ; float arris = bn.y > 0.5 ? smoothstep(0.30, 0.02, min(uStoneSize.x * 0.82 - q.x, uStoneSize.z * 0.9 - q.z)) : 0.0;
    vec3 lit = uStoneCol * face * grain * (1.0 + 0.5 * hit) * (0.62 + 0.38 * smoothstep(0.0, 1.2, p.y)) * (1.0 + 0.22 * arris);
    c = lit * 0.80 + c * (bn.y > 0.5 ? 1.5 : 0.9) * lum3(uStoneCol);
    tg = best;
  }
  // the far haze: the lot goes soft and pale with distance
  float tr = exp(-uFar * max(tg - uFrom, 0.0));
  c = c * tr + uHazeCol * (1.0 - tr);
  o = vec4(c * uDim, 1.0);
}`;

export async function createLot(ctx) {
  const tokens = await (await fetch(new URL('../tokens.json', import.meta.url))).json();
  const rigs = makeRigs(tokens, ctx.colour.hexLin), D = rigs.DUSK, gl = ctx.gl;
  let src = WORLD_GLSL(ctx.NOISE);
  const cut = src.lastIndexOf('void main()');
  if (cut < 0 || !src.includes('uniform vec3 uLampCol;')) throw new Error('lot: src/world/glsl.js is not as the lot unit read it (main, uLampCol)');
  if (!src.includes('uLampSpill, uLampHead, uLampGlare')) throw new Error('lot: src/world/glsl.js is not as the lot unit read it (uLampHead)');
  src = src.slice(0, cut).replace('uniform vec3 uLampCol;', 'vec3 uLampCol; float uLampHead;').replace('uLampSpill, uLampHead, uLampGlare', 'uLampSpill, uLampGlare') + LOT_GLSL;
  const prog = ctx.shader(src), compProg = ctx.shader(COMP_GLSL(ctx.NOISE));
  const profTex = ctx.target(PROF_BOX.w, PROF_BOX.h);
  ctx.pass(ctx.shader(PROFILE_GLSL), {}, { target: profTex });
  const state = ctx.target(G.COLS, G.ROWS, { nearest: true });
  const YL = G.LAMPS[G.YOU_LAMP];
  // THE LOT'S LIGHT. Shot K's dusk, seen from the crane: the mist of the fields is left to the far haze of the
  // comp (uFog 0), the lantern's sideways skirt is drawn in so that a lamp lights its own kerb, the dome is lifted
  // so that a car under a dead lamp is still a car, and the dark houses behind Shot K's camera are not there.
  const k3 = (c, m) => c.map(x => x * m);
  const RIG = { ...D, fog: 0, near: 0, lampSpill: 0.11, lampCone: [Math.cos(36 * Math.PI / 180), Math.cos(10 * Math.PI / 180)],
    skyZen: k3(D.skyZen, 60.0), skyHor: k3(D.skyHor, 60.0), skyGlow: k3(D.skyGlow, 1.6), glowDir: [0.94, 0, 0.34],          // the last of the day is behind the crane
    lampHead: 0.012, lampGlare: 0, streak: 0.5, glow: 1.6, haze: 0.016, carFlag: 0.5, wet: 1, pool: 1 };
  const NOFIG = [0, 0, 0, 0];
  const uniforms = (cam, rig, t, seed, samples, more) => ({
    uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uFocus: cam.focus ?? 200, uAperture: cam.aperture ?? 0,
    uT: t, uSeed: seed, uSteps: Q.steps, uShadowSteps: Q.shadow, uHazeSteps: Q.haze, uReflSteps: Q.refl, uInvSamples: 1 / samples,
    uSkyZen: rig.skyZen, uSkyHor: rig.skyHor, uSkyGlow: rig.skyGlow, uGlowDir: rig.glowDir, uSunDir: rig.sunDir, uSunCol: rig.sunCol,
    uSunSize: rig.sunSize, uBounce: rig.bounce, uSkyline: rig.skyline, uTrees: rig.trees, uDapple: rig.dapple, uDappleShift: rig.dappleShift, uAureole: rig.aureole,
    uLampCone: rig.lampCone, uLampSpill: rig.lampSpill, uHead: rig.lampHead, uLampGlare: rig.lampGlare, uGlow: rig.glow,
    uFog: rig.fog, uHaze: rig.haze, uWet: rig.wet, uCarLamp: rig.carLamp, uCarFlag: rig.carFlag, uNear: rig.near, uDebug: 0, uTop: 0, uProf: profTex,
    uCarGlare: rig.carGlare ?? 1, uPool: rig.pool ?? 0, uStreak: 1, uStreet: 0, uWorn: 0, uSheen: 0,
    uFigA0: NOFIG, uFigB0: NOFIG, uFigA1: NOFIG, uFigB1: NOFIG, uPropC: [0, -9, 0], uPropH: [0, 0, 0],
    uCell: [G.CELL.cx, G.CELL.cz, G.CELL.w, G.CELL.h], uLot: [YL.col, YL.row, G.COLS, G.ROWS], uState: state, uStreakK: rig.streak ?? 0.5, uAir: 6, uClass: 0, ...more });
  const camU = c => ({ uEye: c.eye, uRight: c.right, uUp: c.up, uFwd: c.fwd, uTan: c.tan, uFocus: c.focus ?? 200, uAperture: c.aperture ?? 0 });

  function setState(data) {
    gl.bindTexture(gl.TEXTURE_2D, state.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, G.COLS, G.ROWS, gl.RGBA, gl.FLOAT, data);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  // the whole picture, through a camera that may move (motion: s => cam, s from -0.5 to 0.5 across the open shutter)
  function live(ctx, { cam, motion = null, t = 0, samples = 8, seed = 0, rig = RIG }) {
    const u = uniforms(cam, rig, t, seed, samples, { uMode: 0 });
    for (let k = 0; k < samples; k++) {
      if (motion) Object.assign(u, camU(motion((k + 0.5) / samples - 0.5)));
      u.uSample = k; ctx.pass(prog, u, { blend: 'add' });
    }
  }
  const bakes = new Map();
  function bake(ctx, key, cam, { samples = 16, air = 12, t = 5 } = {}) {
    const id = key + ':' + ctx.W + ':' + samples;
    if (bakes.has(id)) return bakes.get(id);
    const T = () => ctx.target(ctx.W, ctx.H), Tn = () => ctx.target(ctx.W, ctx.H, { nearest: true });
    const L = { amb: T(), lamp: T(), id: Tn(), id2: Tn(), haze: [T(), T(), T(), T()], cam };
    const run = (target, n, more, rig = RIG) => { ctx.clear([0, 0, 0, 0], target); const u = uniforms(cam, rig, t, 0, n, more);
      for (let k = 0; k < n; k++) { u.uSample = k; ctx.pass(prog, u, { target, blend: n > 1 ? 'add' : 'none' }); } };
    run(L.amb, samples, { uMode: 1 });
    run(L.lamp, samples, { uMode: 2 }, { ...RIG, skyZen: [0, 0, 0], skyHor: [0, 0, 0], skyGlow: [0, 0, 0], haze: 0 });
    for (let k = 0; k < 4; k++) run(L.haze[k], air, { uMode: 3, uClass: k });
    run(L.id, 1, { uMode: 4 }); run(L.id2, 1, { uMode: 5 });
    bakes.set(id, L);
    return L;
  }
  // o: { cam, T, life (0..1: how much the air and the pools move), dim, stones: { t0, dt, n } | null }
  function comp(ctx, layers, o) {
    const livePic = !layers.amb, cam = o.cam, S = G.STONE, s0 = G.stoneAt(0), s1 = G.stoneAt(1);
    ctx.pass(compProg, { uLive: livePic ? 1 : 0, uAmb: livePic ? layers : layers.amb, uLamp: livePic ? layers : layers.lamp, uId: livePic ? layers : layers.id, uId2: livePic ? layers : layers.id2,
      uH0: livePic ? layers : layers.haze[0], uH1: livePic ? layers : layers.haze[1], uH2: livePic ? layers : layers.haze[2], uH3: livePic ? layers : layers.haze[3], uState: state,
      uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uT: o.T, uLife: o.life ?? 1, uDim: o.dim ?? 1, uFar: o.far ?? 0.0075, uFrom: G.hazeFrom(cam), uCols: G.COLS,
      uHazeCol: o.hazeCol || k3(D.skyHor, 9.0), uStoneCol: ctx.sceneFor(tokens.stones.value),
      uStone: o.stones ? [o.stones.t0, o.stones.dt, o.T, o.stones.n] : [0, 1, 0, 0], uStoneBox: [s0[0], s1[0] - s0[0], s0[2], 2.6], uStoneSize: [S.l / 2, S.h / 2, S.w / 2] });
  }
  return { setState, live, bake, comp, RIG, rigs, tokens, state };
}
