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
// THE LOT'S LIGHT IS ITS LAMPS (dailies, round 3). The dusk is a breath (a tenth of what it was): a kerb whose
// lamp is out is near black and is seen by the light it borrows from its neighbours (`borrowed`: the skirts of the
// eight lamps round it, on the road, the cars and the hedges). The beam is wide enough to take in the tail and roof
// of its own car, so the car bites the edge of its pool as in Shot K. Depth is air: the far haze begins at the near
// row, and pales toward the top of the frame, where the streets run on. No two kerbs have the same puddles (the
// world's two puddle fields are moved by a hash of column and row; this kerb, Shot K's, is as it was).
// The stones are things of the place: pale rough blocks lit by the lamps round them, with a contact shadow and a
// wet foot; in a moving frame they are drawn by the same rays through the same shutter and pupil.
// The held crane position is drawn once from the middle of its creep, a little larger than the frame, and each frame
// looks at that picture through the camera of its own instant (the ground's own perspective: exact for the road,
// within half a pixel for a lantern four metres up).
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
const OVER = [1.03, 1.10];                // the held picture is this much larger than the frame, each way
const f2 = x => x.toFixed(4);

// What both shaders know of the lot: its cells, its lamps' colours now, the light a place borrows, the stones.
// Needs: uCell, uLot, uState, LAMP_K, hash/noise.
const CELLS_GLSL = `
const float HBk = ${G.HB.toFixed(2)}, HFk = ${G.HF.toFixed(2)}, HTk = 1.25, TALL = 4.75;
uniform vec4 uStone, uStoneBox;           // uStone: first landing, seconds between landings, now, how many. uStoneBox: far x, pitch along x, z, drop height
uniform vec3 uStoneSize, uStoneCol;       // half length (x), half height, half width (z)
uniform float uStoneZ2;                   // the z of the second line (the bar to buy; uStoneBox.z is the bar to walk away). A stone's id is i + 64 L: L the line, 0 or 1
uniform vec2 uBorrow;                     // how much of a neighbour's skirt reaches a place; the skirt's strength on the stones
vec3 cellOff(vec2 cr){ return vec3((cr.y - uLot.y) * uCell.w, 0.0, -(cr.x - uLot.x) * uCell.z); }
bool inLot(vec2 cr){ return cr.x >= 0.0 && cr.x < uLot.z && cr.y >= 0.0 && cr.y < uLot.w; }
vec3 stateOf(vec2 cr){ return inLot(cr) ? texelFetch(uState, ivec2(cr), 0).rgb : vec3(0.0); }
vec2 gridOf(vec3 p){ return vec2((p.z - HBk) / uCell.z, (p.x - (uCell.x - 0.5 * uCell.w)) / uCell.w); }
vec2 crOf(vec2 ij){ return vec2(uLot.x - ij.x, uLot.y + ij.y); }
// The lamps round p (its own kerb's and the eight about it), as irradiance on a surface facing n (n = 0: all round).
// skip: the lamp left out (column + row * columns; -1: none). k.x: the beam; k.y: the skirt.
vec3 lampsAt(vec3 p, vec3 n, float skip, vec2 k){
  vec2 c0 = crOf(floor(gridOf(p))); vec3 E = vec3(0.0);
  for (float j = -1.0; j <= 1.0; j += 1.0) for (float i = -1.0; i <= 1.0; i += 1.0) {
    vec2 cr = c0 + vec2(i, j); if (!inLot(cr) || cr.x + cr.y * uLot.z == skip) continue;
    vec3 d = cellOff(cr) + LAMP_K - p; float r2 = dot(d, d); vec3 l = d * inversesqrt(r2); float c = max(l.y, 0.0);
    float cone = k.x * smoothstep(0.64, 0.97, c) + k.y * smoothstep(0.04, 0.70, c);
    E += texelFetch(uState, ivec2(cr), 0).rgb * cone * pow(max(c, 0.25), -1.2) / max(r2, 1.0) * (dot(n, n) > 0.5 ? max(dot(n, l), 0.0) : 0.5);
  }
  return E; }
// the light a place borrows from the lamps of the kerbs round it (its own lamp's is the world's): road, or a thing standing on it
vec3 borrowed(vec3 p, bool ground, float own){
  if (uBorrow.x <= 0.0) return vec3(0.0);
  float alb = ground ? 0.050 * (0.72 + 0.56 * vnoise(p.xz * 0.9 + 3.0)) : 0.024;
  return lampsAt(vec3(p.x, max(p.y, 0.05), p.z), ground ? vec3(0.0, 1.0, 0.0) : vec3(0.0), own, vec2(0.0, uBorrow.x)) * alb / 3.14159; }
float boxN(vec3 ro, vec3 rd, vec3 c, vec3 h, out vec3 n){ vec3 m = 1.0 / (rd + vec3(equal(rd, vec3(0.0))) * 1e-7), k = abs(m) * h, q = m * (ro - c), t1 = -q - k, t2 = -q + k;
  float tN = max(max(t1.x, t1.y), t1.z), tF = min(min(t2.x, t2.y), t2.z); n = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
  return tN < tF && tN > 0.0 ? tN : 1e9; }
vec3 stoneSize(float i){ return uStoneSize * vec3(0.82 + 0.36 * hash11(i * 3.0 + 1.0), 0.86 + 0.28 * hash11(i * 5.0 + 2.0), 0.90 + 0.2 * hash11(i * 7.0 + 4.0)); }   // no two cut alike
float stoneZ(float L){ return L < 0.5 ? uStoneBox.z : uStoneZ2; }
// stone i of line L: the two lines are laid together, stone for stone, on the same clicks
vec3 stoneCen(float i, float L, out float u){ float land = uStone.x + i * uStone.y; u = (uStone.z - (land - 0.25)) / 0.25;
  float drop = uStoneBox.w * (1.0 - min(u, 1.0) * min(u, 1.0)); vec3 sz = stoneSize(i + 64.0 * L);
  return vec3(uStoneBox.x + (i + 0.5) * uStoneBox.y, sz.y + drop, stoneZ(L)); }
// the nearest stone a ray meets (each stone is let fall on its click and stands from then on)
float stoneHit(vec3 ro, vec3 rd, out vec3 n, out float bi){
  float best = 1e9; n = vec3(0.0); bi = 0.0;
  if (uStone.w < 0.5) return best;
  for (float L = 0.0; L < 2.0; L += 1.0) {
    { vec3 nb; float len = uStone.w * uStoneBox.y;                              // the whole line of them, with room to fall: most rays miss it
      vec3 c = vec3(uStoneBox.x + 0.5 * len, 2.6, stoneZ(L)), h = vec3(0.5 * len + 1.5, 2.8, 1.4);
      vec3 dq = abs(ro - c) - h; if (max(max(dq.x, dq.y), dq.z) > 0.0 && boxN(ro, rd, c, h, nb) > 1e8) continue; }
    for (float i = 0.0; i < uStone.w; i += 1.0) { float u; vec3 cen = stoneCen(i, L, u); if (u <= 0.0) continue;
      vec3 nn; float t = boxN(ro, rd, cen, stoneSize(i + 64.0 * L), nn); if (t < best) { best = t; n = nn; bi = i + 64.0 * L; } } }
  return best; }
// what the stones take from the ground beside them: a close, soft shadow (wider while a stone is still in the air)
float stoneShade(vec3 pg){
  float shade = 1.0;
  if (uStone.w < 0.5) return shade;
  for (float L = 0.0; L < 2.0; L += 1.0) { if (abs(pg.z - stoneZ(L)) > 5.0) continue;
    for (float i = 0.0; i < uStone.w; i += 1.0) { float u; vec3 cen = stoneCen(i, L, u); if (u <= 0.0) continue;
      vec3 sz = stoneSize(i + 64.0 * L); vec2 d = abs(pg.xz - cen.xz) - sz.xz; float e = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0), drop = cen.y - sz.y;
      shade *= 1.0 - 0.78 * smoothstep(0.75 + drop, -0.05, e) * min(u, 1.0); } }
  return shade; }
// a stone's surface: rough pale stone in the light of the lamps round it and the last of the dusk; wet and dark at the foot
vec3 stoneLit(vec3 p, vec3 n, float bi, vec3 amb){
  float L = step(63.5, bi), si = bi - 64.0 * L;                                                                     // which line, and which stone of it
  float land = uStone.x + si * uStone.y, hit = smoothstep(0.12, 0.0, uStone.z - land) * step(land, uStone.z);      // the knock: a breath brighter on the frame it lands
  float grain = 0.70 + 0.6 * fbm(vec2(p.x + p.y * 0.7, p.z + p.y * 0.7) * 2.6 + bi * 7.0), pit = smoothstep(0.62, 0.78, vnoise(vec2(p.x * 9.0 + bi, (p.z + p.y) * 9.0)));
  vec3 q = abs(p - vec3(uStoneBox.x + (si + 0.5) * uStoneBox.y, p.y, stoneZ(L))), sz = stoneSize(bi);
  float arris = n.y > 0.5 ? smoothstep(0.22, 0.02, min(sz.x - q.x, sz.z - q.z)) : smoothstep(0.25, 0.0, 2.0 * sz.y - p.y);
  float foot = smoothstep(0.0, 0.55, p.y);                                                                           // the foot stands in the wet
  vec3 alb = uStoneCol * 0.55 * grain * (1.0 - 0.35 * pit) * (1.0 + 0.30 * arris) * (0.45 + 0.55 * foot);
  vec3 E = lampsAt(p + n * 0.02, n, -1.0, vec2(1.0, uBorrow.y));
  return alb * (E / 3.14159 * (1.0 + 0.6 * hit) + amb * (0.35 + 0.65 * max(n.y, 0.0))); }
`;

const LOT_GLSL = `
uniform vec4 uCell, uLot;                 // uCell: cx, cz, width along z, length along x. uLot: this kerb's column and row, columns, rows
uniform sampler2D uState;                 // 20 by 5: each lamp's colour now
uniform int uMode, uClass;                // 0 the picture; 1 lamps out; 2 own lamps at unit white, no air; 3 the lit air of class uClass at unit white; 4, 5 ids
uniform float uAir, uHead;                // uAir: how many haze steps for a neighbour's lit air. uHead: the lantern's glass, radiance per unit of lamp colour (the world's uLampHead)
uniform vec3 uAmbUp;                      // the dusk on a level surface (for the stones)
uniform float uSpread;                    // S06.2: how far each lamp's pool has broken up into the small pools of its hundred lights (its whole kerb glows)
const float FEATHER = 1.5;
${CELLS_GLSL}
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
// The lantern's glass lying in the wet road toward the eye: the world's own lobe (shadeGround), a hand wide and
// broken by the road's grain (from a crane a line 3 cm wide is a scratch on the negative, not a reflection), with the
// world's shadow of the car across it, and let go before the next kerb's ground begins so that no kerb's light is cut.
vec3 streakOf(vec3 p, vec3 v){
  vec3 dl = LAMP_K - p; float r2 = dot(dl, dl); vec3 l = dl * inversesqrt(r2);
  float reach = smoothstep(9.6, 4.5, length(p.xz - LAMP_K.xz));
  if (reach <= 0.0 || uStreakK <= 0.0) return vec3(0.0);
  vec3 ax = normalize(vec3(l.x, 0.0, l.z)), ay = vec3(-ax.z, 0.0, ax.x), h = normalize(v + l);
  float grain = (0.15 + 1.7 * vnoise(p.xz * vec2(2.2, 7.0) + gJit + 5.0) * vnoise(p.xz * vec2(11.0, 23.0) + 9.0)) * (0.6 + 0.8 * vnoise(p.xz * 0.8 + gJit));
  vec2 sl = vec2(dot(h, ay) / 0.11, dot(h, ax) / 0.30) / max(h.y, 1e-3);
  float D = 1.0 / (PI * 0.11 * 0.30 * pow(1.0 + dot(sl, sl), 2.0));
  float Fs = 0.022 + 0.978 * pow(1.0 - clamp(dot(v, h), 0.0, 1.0), 5.0);
  float sh = shadow(p + vec3(0.0, 0.01, 0.0), l, sqrt(r2), 24.0);
  return uLampCol * (uStreakK * sh * reach / max(r2, 4.0)) * D * Fs * 0.25 / max(v.y, 0.03) * grain; }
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
  gJit = who == uLot.xy || who.x < -90.0 ? vec2(0.0) : 37.0 + 61.0 * vec2(hash21(who + 40.0), hash21(who.yx + 91.0));   // no two kerbs have the same puddles; this kerb is Shot K's
  float tgm = rd.y < -1e-5 ? ro.y / -rd.y : 1e9; bool ground = seen >= tgm - 1e-3;
  vec3 c = vec3(0.0);
  if (uMode <= 2) {
    uLampCol = uMode == 0 ? stateOf(who) : uMode == 2 && has ? vec3(1.0) : vec3(0.0);
    uLampHead = uHead * (uMode == 0 && has ? texelFetch(uState, ivec2(who), 0).a : 1.0);        // a lamp that is out keeps a coal in its glass
    c = radiance(ro - off, rd);
    if (has && ground && dot(uLampCol, vec3(1.0)) > 1e-4) { vec3 p = ro - off + rd * tgm; if (p.z > KZ) c += streakOf(p, -rd); }
    if (uMode == 0 && seen < 690.0) {
      // light adds: what the lamps round this kerb lend it, and the stones (the held crane position adds both in lot.comp)
      c += borrowed(ro + rd * seen, ground, has ? who.x + who.y * uLot.z : -1.0);
      if (uSpread > 0.0 && has) { vec3 ps = ro + rd * seen, e = (ps - off - vec3(uCell.x, 0.0, uCell.y)) / vec3(0.46 * uCell.w, 1.0, 0.46 * uCell.z);      // a soft oval of glow over the kerb, not a tile
        c += stateOf(who) * uSpread * exp(-pow(dot(e.xz, e.xz), 1.5)) * (ground ? 0.050 * (0.55 + 0.9 * vnoise(ps.xz * 1.3 + gJit)) : 0.016) / PI; }
      vec3 sn; float bi, ts = stoneHit(ro, rd, sn, bi);
      if (ts < seen) { c = stoneLit(ro + rd * ts, sn, bi, uAmbUp); seen = ts; }
      else if (ground && uStone.w > 0.0) c *= stoneShade(ro + rd * tgm);
    }
  }
  // the lit air of the other lamps this ray passes (the owner's own is in its radiance), or of one class of lamps
  if (uMode == 0 || uMode == 3 || ids) {
    float tEnd = min(seen, 700.0), tLow = rd.y < -1e-5 ? clamp((ro.y - 10.0) / -rd.y, 0.0, tEnd) : 0.0;
    if (ro.y > 10.0 && rd.y >= -1e-5) tLow = tEnd;
    tEnd = min(tEnd, tLow + 110.0);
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
      if (dot(uLampCol, vec3(1.0)) < 0.5) continue;                              // a lamp that is out lights no air
      c += lampHaze(o2, rd, seen, uMode == 0 ? int(uAir) : uHazeSteps, rnd2(4).x) + lampGlow(o2, rd, seen);
    }
    if (uMode == 4) { o = vec4(has ? who.x + who.y * uLot.z : -1.0, idk.x, idk.y, idk.z); return; }
    if (uMode == 5) { o = vec4(idl, seen, ground ? 1.0 : 0.0, 1.0); return; }
  }
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  o = vec4(clamp(c, vec3(0.0), vec3(8.0)) * uInvSamples, (uMode == 0 ? min(seen, 900.0) / 900.0 : 1.0) * uInvSamples);      // a live picture carries how far away it is (for the far haze of lot.comp)
}`;

// The frame from its layers (or from a live picture): the lamps' colours of this instant, what each kerb borrows,
// air that drifts, pools that stir, the stones, the far haze. Scene-linear.
const COMP_GLSL = NOISE => `
uniform sampler2D uAmb, uLamp, uId, uId2, uH0, uH1, uH2, uH3, uState;
uniform int uLive;
uniform vec3 uEye, uRight, uUp, uFwd, uBEye, uBRight, uBUp, uBFwd, uHazeCol, uAmbUp; uniform vec2 uTan, uBTan;
uniform float uT, uLife, uDim, uFar, uFrom, uBFocus, uBAperture;
uniform vec4 uCell, uLot, uGz, uGw; uniform vec3 uG0, uG1, uG2, uG3; uniform float uFarX;      // the four groups' light now, where each stands across the streets, and the lot's far edge
const vec3 LAMP_K = vec3(${f2(G.LAMP.x)}, ${f2(G.LAMP.headY)}, ${f2(G.LAMP.headZ)});
${NOISE}
${CELLS_GLSL}
float lum3(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 st(float id){ return id < -0.5 ? vec3(0.0) : texelFetch(uState, ivec2(int(mod(id + 0.5, uLot.z)), int((id + 0.5) / uLot.z)), 0).rgb; }
void main(){
  vec3 rd = normalize(uFwd + uRight * (vUv.x * 2.0 - 1.0) * uTan.x + uUp * (vUv.y * 2.0 - 1.0) * uTan.y);
  float tg = rd.y < -1e-4 ? uEye.y / -rd.y : 900.0; vec3 pg = uEye + rd * tg;
  vec3 c; float dist = tg;
  if (uLive == 1) { vec4 t4 = texelFetch(uAmb, ivec2(gl_FragCoord.xy), 0); c = t4.rgb; dist = t4.a * 900.0; }
  else {
    // the held picture, through the camera of this instant: the road point under this pixel, as the held camera saw it
    vec3 q = pg - uBEye; float z = dot(q, uBFwd); vec2 ub = vec2(dot(q, uBRight) / z / uBTan.x, dot(q, uBUp) / z / uBTan.y) * 0.5 + 0.5;
    vec2 sz = vec2(textureSize(uAmb, 0)); ivec2 ip = ivec2(clamp(ub * sz, vec2(0.0), sz - 1.0));
    vec4 id = texelFetch(uId, ip, 0), i2 = texelFetch(uId2, ip, 0);
    vec3 rb = normalize(q); float tgb = length(q); vec3 p = uBEye + rb * min(i2.g, tgb); dist = length(p - uEye);
    // air at a walking pace across the lot, in slow banks; the wet road stirs under the pools
    float bank = fbm(pg.xz * 0.028 + vec2(uT * 0.016, -uT * 0.0105)), wisp = fbm(pg.xz * 0.13 + vec2(uT * 0.05, -uT * 0.027));
    float drift = 1.0 + uLife * (1.5 * (bank - 0.45) + 0.6 * (wisp - 0.5));
    float stir = 1.0 + uLife * (0.20 * (fbm(pg.xz * vec2(0.9, 2.3) + vec2(uT * 0.21, uT * 0.33)) - 0.5) + 0.10 * (vnoise(pg.xz * vec2(5.0, 9.0) + vec2(-uT * 0.9, uT * 1.3)) - 0.5));
    vec3 air = texture(uH0, ub).rgb * st(id.y) + texture(uH1, ub).rgb * st(id.z) + texture(uH2, ub).rgb * st(id.w) + texture(uH3, ub).rgb * st(i2.r);
    c = texture(uAmb, ub).rgb + texture(uLamp, ub).rgb * st(id.x) * stir + air * max(drift, 0.15) + borrowed(p, i2.b > 0.5, id.x);
    // the stones, through the held camera's pupil (six rays), behind whatever the held picture has in front of them
    if (uStone.w > 0.0) {
      vec3 sc = vec3(0.0); float cov = 0.0, a0 = 6.2832 * hash21(gl_FragCoord.xy);
      for (int k = 0; k < 6; k++) {
        float ang = a0 + 2.39996 * float(k), r = sqrt((float(k) + 0.5) / 6.0) * uBAperture;
        vec3 ro = uBEye + (uBRight * cos(ang) + uBUp * sin(ang)) * r, dd = normalize(uBEye + rb / dot(rb, uBFwd) * uBFocus - ro), sn; float bi, ts = stoneHit(ro, dd, sn, bi);
        if (ts < min(i2.g, tgb) + 0.6) { sc += stoneLit(ro + dd * ts, sn, bi, uAmbUp); cov += 1.0; }
      }
      c = mix(c * stoneShade(pg), sc / max(cov, 1.0), cov / 6.0);
    }
  }
  // the far haze: the lot goes soft and pale with distance, and the air is paler toward the horizon
  // the haze lies in banks, and a light air moves them (a metre and a half a second): the far streets come and go
  // (and, on the ground this side of 500 m, in wisps a few metres across that are seen to move)
  float banks = 0.42 + 0.50 * fbm(pg.xz * 0.011 + vec2(uT * 0.016, -uT * 0.011)) + 0.30 * fbm(pg.xz * 0.034 + vec2(uT * 0.046, -uT * 0.021) + 17.0)
    + mix(0.18, 0.36 * fbm(pg.xz * 0.12 + vec2(uT * 0.17, -uT * 0.09) + 5.0), smoothstep(700.0, 350.0, tg));
  float tr = exp(-uFar * banks * max(dist - uFrom, 0.0));
  // the lot lights the air beyond it: each group's colour stands in the haze over the streets behind its own columns
  vec4 gw = exp(-pow(max(abs(pg.z - uGz) - uGw, 0.0) / 9.0, vec4(2.0)));
  float beyond = uFarX - pg.x, gl = beyond > 0.0 ? exp(-beyond / 38.0) : exp(beyond / 5.0);
  vec3 lotGlow = (uG0 * gw.x + uG1 * gw.y + uG2 * gw.z + uG3 * gw.w) * gl;
  c = c * tr + (uHazeCol * (0.35 + 1.65 * smoothstep(-0.60, -0.28, rd.y)) * exp(-max(rd.y, 0.0) * 7.0) + lotGlow) * (1.0 - tr);
  o = vec4(c * uDim, 1.0);
}`;

export async function createLot(ctx) {
  const tokens = await (await fetch(new URL('../tokens.json', import.meta.url))).json();
  const rigs = makeRigs(tokens, ctx.colour.hexLin), D = rigs.DUSK, gl = ctx.gl;
  let src = WORLD_GLSL(ctx.NOISE);
  const cut = src.lastIndexOf('void main()');
  if (cut < 0 || !src.includes('uniform vec3 uLampCol;')) throw new Error('lot: src/world/glsl.js is not as the lot unit read it (main, uLampCol)');
  if (!src.includes('uLampSpill, uLampHead, uLampGlare')) throw new Error('lot: src/world/glsl.js is not as the lot unit read it (uLampHead)');
  src = src.slice(0, cut).replace('uniform vec3 uLampCol;', 'vec3 uLampCol; float uLampHead; vec2 gJit = vec2(0.0); uniform float uStreakK;').replace('uLampSpill, uLampHead, uLampGlare', 'uLampSpill, uLampGlare');
  // the world's two puddle fields, moved per kerb (gJit); if the world's text has changed the kerbs repeat and the unit says so
  for (const [a, b] of [['fbm(p.xz * 0.42 + 7.3)', 'fbm(p.xz * 0.42 + 7.3 + gJit)'], ['fbm(p.xz * 0.9 + 21.0)', 'fbm(p.xz * 0.9 + 21.0 + gJit)']]) {
    if (!src.includes(a)) console.warn('lot: src/world/glsl.js has no ' + a + ': every kerb will have the same puddles'); src = src.replace(a, b); }
  // the world's own streak of the lantern in the road (3 cm wide: Shot K's, from the kerb) gives way to the lot's as the lot's comes in (the lift mixes one rig into the other)
  { const a = 'c += uLampCol * (uLampGlare * sh / max(r2, 4.0)) * D * Fs'; if (!src.includes(a)) console.warn('lot: src/world/glsl.js has no road streak as the lot unit read it'); src = src.replace(a, 'c += max(1.0 - uStreakK / 0.55, 0.0) * uLampCol * (uLampGlare * sh / max(r2, 4.0)) * D * Fs'); }
  src += LOT_GLSL;
  const prog = ctx.shader(src), compProg = ctx.shader(COMP_GLSL(ctx.NOISE));
  const profTex = ctx.target(PROF_BOX.w, PROF_BOX.h);
  ctx.pass(ctx.shader(PROFILE_GLSL), {}, { target: profTex });
  const state = ctx.target(G.COLS, G.ROWS, { nearest: true });
  const YL = G.LAMPS[G.YOU_LAMP];
  // THE LOT'S LIGHT. Shot K's dusk, seen from the crane, with its lamps as the light: the dome is a breath (DOME
  // times Shot K's zenith: enough for a dead kerb's wet road to hold a trace of sky and no more); the beam is wide
  // enough to take in the tail and roof of its own car and the paint takes it (carFlag 1: no flag from up here); the
  // lantern's line on the lacquer is Shot K's, while its 3 cm streak in the road gives way to the unit's own;
  // the mist of the fields is left to the far haze of the comp (fog 0); the dark houses behind Shot K's camera are not there.
  const k3 = (c, m) => c.map(x => x * m), DOME = 7;
  const RIG = { ...D, fog: 0, near: 0, lampSpill: 0.15, lampCone: [Math.cos(47 * Math.PI / 180), Math.cos(13 * Math.PI / 180)],
    skyZen: k3(D.skyZen, DOME), skyHor: k3(D.skyHor, DOME), skyGlow: k3(D.skyGlow, 0.5), glowDir: [0.94, 0, 0.34],          // the last of the day is behind the crane
    lampHead: 0.012, streak: 0.55, glow: 1.6, haze: 0.0085, carFlag: 0.16, wet: 1, pool: 1,
    borrow: 0.32, stoneSkirt: 0.8 };
  const FAR = 0.0062, HAZE_COL = k3(D.skyHor, 11.0);         // the far haze of the crane position: per metre beyond G.hazeFrom(cam), and its colour
  const NOFIG = [0, 0, 0, 0], NOSTONE = { uStone: [0, 1, 0, 0], uStoneBox: [0, 1, 0, 0], uStoneSize: [1, 1, 1], uStoneCol: [0, 0, 0], uStoneZ2: 0 };
  const ambUp = rig => [0, 1, 2].map(i => rig.skyZen[i] * 0.5 + rig.skyHor[i] * 0.42 + rig.skyGlow[i] * 0.10);
  const stoneU = (st, T) => { if (!st) return NOSTONE; const S = G.STONE, s0 = G.stoneAt(0), s1 = G.stoneAt(1);
    return { uStone: [st.t0, st.dt, T, st.n], uStoneBox: [s0[0], s1[0] - s0[0], s0[2], 2.6], uStoneZ2: G.stoneAt(0, 1)[2], uStoneSize: [S.l / 2, S.h / 2, S.w / 2], uStoneCol: ctx.sceneFor(tokens.stones.value) }; };
  const uniforms = (cam, rig, t, seed, samples, more) => ({
    uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uFocus: cam.focus ?? 200, uAperture: cam.aperture ?? 0,
    uT: t, uSeed: seed, uSteps: Q.steps, uShadowSteps: Q.shadow, uHazeSteps: Q.haze, uReflSteps: Q.refl, uInvSamples: 1 / samples,
    uSkyZen: rig.skyZen, uSkyHor: rig.skyHor, uSkyGlow: rig.skyGlow, uGlowDir: rig.glowDir, uSunDir: rig.sunDir, uSunCol: rig.sunCol,
    uSunSize: rig.sunSize, uBounce: rig.bounce, uSkyline: rig.skyline, uTrees: rig.trees, uDapple: rig.dapple, uDappleShift: rig.dappleShift, uAureole: rig.aureole,
    uLampCone: rig.lampCone, uLampSpill: rig.lampSpill, uHead: rig.lampHead, uLampGlare: rig.lampGlare, uGlow: rig.glow,
    uFog: rig.fog, uHaze: rig.haze, uWet: rig.wet, uCarLamp: rig.carLamp, uCarFlag: rig.carFlag, uNear: rig.near, uDebug: 0, uTop: 0, uProf: profTex,
    uCarGlare: rig.carGlare ?? 1, uPool: rig.pool ?? 0, uStreak: 1, uStreet: 0, uWorn: 0, uSheen: 0,
    uFigA0: NOFIG, uFigB0: NOFIG, uFigA1: NOFIG, uFigB1: NOFIG, uPropC: [0, -9, 0], uPropH: [0, 0, 0],
    uCell: [G.CELL.cx, G.CELL.cz, G.CELL.w, G.CELL.h], uLot: [YL.col, YL.row, G.COLS, G.ROWS], uState: state, uStreakK: rig.streak ?? 0.5, uAir: 6, uClass: 0,
    uBorrow: [rig.borrow ?? 0, rig.stoneSkirt ?? 0.5], uAmbUp: ambUp(rig), uSpread: 0, ...NOSTONE, ...more });
  const camU = c => ({ uEye: c.eye, uRight: c.right, uUp: c.up, uFwd: c.fwd, uTan: c.tan, uFocus: c.focus ?? 200, uAperture: c.aperture ?? 0 });

  // the lot's light in the air beyond it (comp): data is the state just set; the mean colour of each group's lamps
  let glowNow = null;
  const KIND0 = G.LOT.kindX0, KINDW = G.LOT.colsByKind;
  function glowU(k = 1.2e-4) { const g = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
    if (glowNow) for (let l = 0; l < G.LAMPS.length; l++) { const kd = G.LAMPS[l].kind; for (let i = 0; i < 3; i++) g[kd][i] += glowNow[l * 4 + i] * k / (KINDW[kd] * G.ROWS); }
    return { uG0: g[0], uG1: g[1], uG2: g[2], uG3: g[3], uGz: KIND0.map((x, i) => G.zOfLotX(x + KINDW[i] * 48)), uGw: KINDW.map(n => n * G.CELL.w / 2), uFarX: G.FAR_X }; }
  function setState(data) {
    glowNow = data;
    gl.bindTexture(gl.TEXTURE_2D, state.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, G.COLS, G.ROWS, gl.RGBA, gl.FLOAT, data);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  // the whole picture, through a camera that may move (motion: s => cam, s from -0.5 to 0.5 across the open shutter)
  // stones: { t0, dt, n } and T (film seconds), or nothing: no stones
  function live(ctx, { cam, motion = null, t = 0, samples = 8, seed = 0, rig = RIG, stones = null, T = 0, spread = 0 }) {
    const u = uniforms(cam, rig, t, seed, samples, { uMode: 0, uSpread: spread, ...stoneU(stones, T) });
    for (let k = 0; k < samples; k++) {
      if (motion) Object.assign(u, camU(motion((k + 0.5) / samples - 0.5)));
      u.uSample = k; ctx.pass(prog, u, { blend: 'add' });
    }
  }
  const bakes = new Map();
  // a camera that stands still (or creeps: see the head of this file): drawn once, OVER times the frame, and kept
  function bake(ctx, key, cam, { samples = 16, air = 12, t = 5, rig = RIG } = {}) {
    const id = key + ':' + ctx.W + ':' + samples;
    if (bakes.has(id)) return bakes.get(id);
    const bw = Math.round(ctx.W * OVER[0]), bh = Math.round(ctx.H * OVER[1]), bc = { ...cam, tan: [cam.tan[0] * bw / ctx.W, cam.tan[1] * bh / ctx.H] };
    const T = () => ctx.target(bw, bh), Tn = () => ctx.target(bw, bh, { nearest: true });
    const L = { amb: T(), lamp: T(), id: Tn(), id2: Tn(), haze: [T(), T(), T(), T()], cam: bc, rig };
    const run = (target, n, more, r = rig) => { ctx.clear([0, 0, 0, 0], target); const u = uniforms(bc, r, t, 0, n, more);
      ctx.into(target, () => { for (let k = 0; k < n; k++) { u.uSample = k; ctx.pass(prog, u, { target, blend: n > 1 ? 'add' : 'none' }); } }); };
    run(L.amb, samples, { uMode: 1 });
    run(L.lamp, samples, { uMode: 2 }, { ...rig, skyZen: [0, 0, 0], skyHor: [0, 0, 0], skyGlow: [0, 0, 0], haze: 0 });
    for (let k = 0; k < 4; k++) run(L.haze[k], air, { uMode: 3, uClass: k });
    run(L.id, 1, { uMode: 4 }); run(L.id2, 1, { uMode: 5 });
    bakes.set(id, L);
    return L;
  }
  // o: { cam, T, life (0..1: how much the air and the pools move), dim, stones: { t0, dt, n } | null, far, hazeCol }
  // layers: a bake (the stones, the borrowed light and the air are added here) or a live picture (they are in it: only the far haze is added)
  function comp(ctx, layers, o) {
    const livePic = !layers.amb, cam = o.cam, B = livePic ? cam : layers.cam, rig = layers.rig || RIG;
    ctx.pass(compProg, { uLive: livePic ? 1 : 0, uAmb: livePic ? layers : layers.amb, uLamp: livePic ? layers : layers.lamp, uId: livePic ? layers : layers.id, uId2: livePic ? layers : layers.id2,
      uH0: livePic ? layers : layers.haze[0], uH1: livePic ? layers : layers.haze[1], uH2: livePic ? layers : layers.haze[2], uH3: livePic ? layers : layers.haze[3], uState: state,
      uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uBEye: B.eye, uBRight: B.right, uBUp: B.up, uBFwd: B.fwd, uBTan: B.tan, uBFocus: B.focus ?? 200, uBAperture: B.aperture ?? 0,
      uT: o.T, uLife: o.life ?? 1, uDim: o.dim ?? 1, uFar: o.far ?? FAR, uFrom: o.from ?? G.hazeFrom(cam),
      uCell: [G.CELL.cx, G.CELL.cz, G.CELL.w, G.CELL.h], uLot: [YL.col, YL.row, G.COLS, G.ROWS], uBorrow: [rig.borrow ?? 0, rig.stoneSkirt ?? 0.5], uAmbUp: ambUp(rig),
      uHazeCol: o.hazeCol || HAZE_COL, ...glowU(o.glow), ...(livePic ? NOSTONE : stoneU(o.stones, o.T)) });
  }
  return { setState, live, bake, comp, RIG, FAR, HAZE_COL, rigs, tokens, state };
}
