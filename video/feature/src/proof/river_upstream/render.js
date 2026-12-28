// render.js : draws the river world of state.js. The lot of a hundred pools, ten thousand lights, the stones, the
// paper weir, the steel door, the water, the haze, the low view. Scene-linear light only; the look is the engine's.
//
// Everything in the frame is the lights' own light. Each light is drawn as
//   flame    a small hot core and a skirt three times as wide. Out of focus it opens into a scope lens's oval
//            (bokeh.js): in the low view by its distance from the plane of focus, from overhead a little toward the
//            edges of the frame (the lens's field is not flat).
//   halo     the same light again about ten cores wide, at quarter size.
//   water    two pools of its light lying on the water, drawn into a MAP of the valley (not the screen), so the
//            camera sees them in perspective and stones, paper, steel and banks can ask what light reaches them.
//   streak   in the low view: its reflection lying on the water toward the camera, broken by the ripples.
// and the water, the bed under it, the banks, the far haze and the sky show only that light: the surface is a
// field of ripples that run downstream (their trains cross at small angles). From overhead the light on the water
// is GLITTER (round three): a light's reflection lies under it and the ripples break it into short bright dashes,
// lying across the current on the level facets of crests and troughs, running downstream with them, thick where
// the lights are thick and gone to black water between (the pack is filaments and dark reaches: state.js); under
// it a faint net of caustics on the bed, which lies deeper and slides against the lights as the camera travels;
// and where the water breaks over the stones a seam of broken light runs down the bed. Seen low it mirrors the glow that the far lights put into the haze above the horizon, and mist lies along both
// banks. Nothing else gives light (the stones keep a small floor so the bar of 85 can be found in the dark: script
// rule 4). The descent (S09): the plane of focus stays in the pack until the camera is low, a light's reflection
// parts from it below 50 degrees and lengthens from nothing, and the door and the embers upstream go into the haze.
// RULE 4 (brightness is count) is kept by measurement, not by hoping the shares add up: once the lights run, the
// finished frame is measured (its mean, exactly, at a quarter size) and scaled so that its mean scene-linear light
// is M0 * (lights lit / 10,000) * exposure. The gain is a pure function of the frame, so of the time.
// The lot is the kerb team's cell (src/world, baked once), laid a hundred times: its pool softened and given a hot
// heart, and half of each lamp's light (SPILL) let fall beyond the lantern's cone by the law of a lamp above a road,
// on the car beside it, the road's grain and the kerbs next door, so the lot is lit ground and not a board of
// discs, and a kerb whose lamp is out is seen by its neighbours' light. The light of a lamp is unchanged.
// Round three, revised (dailies): a lamp's spill gives up its hue with distance, so two kinds meet in grey and not
// at a ruled line; the lantern leans over its car, whose paint answers the lamp and which throws a short shadow;
// no two pools are alike in width or brightness (the mean is exact) and the road's grain breaks their edge. On the
// water, thick light gives up its even glow so that its dashes stay apart. The steel door is a girder seen from
// above. The trace of warmth (S07) lies in the dark water and on the stones, not on the lights. The thin frame
// round your kerb (S04.3) is drawn in type(), from state.you.
// The kerb lead's lift (src/scenes/kA_lift.js) reads this scene's frame and state(t).view and lands on it at 124.
// opts: { only: 'lights' } the possibility light alone, for the meter; { type: false } no type; { norm: false } the
// frame before it is scaled to its count (to see how far the scaling has to reach: tools/meter.cjs gives its mean).
import { HYP, BAR } from '../../../truth/facts.mjs';
import { LIGHTS, LAMPS, LOT, STONES, GATES as TRUTH_GATES, u as seeded } from '../../../truth/lights.mjs';
import { makeRiver, buyLineAt, depthMap, H0, LP, HORIZON_Y, DECISION_GAIN, THETA_LOW, MARK_Y, WALL_H, LINTEL } from './state.js';
import { createBokeh } from '../../river/bokeh.js';
import { createWorld } from '../../world/world.js';
import * as Type from '../../type/type.js';
import * as StoneType from '../../type/stones.js';

export const duration = Infinity;
const N = LIGHTS.n;
export const M0 = 0.10;                             // mean scene-linear level of the lot with every lamp lit
const L0 = M0 * 1920 * 804 / N;                     // one light's whole output, in design px^2 of scene light
const SHARE = { core: 0.32, skirt: 0.22, halo: 0.14, pool: 0.22, wide: 0.10 };          // overhead
const LOW = { flame: 0.31, pool: 0.12, wide: 0.17, streak: 0.22, halo: 0.18, dPool: 56, dWide: 112 };                      // the low view: a quarter of the light lies in the reflections
const SKIRT_K = 3.3, HALO_K = 9.5, D_POOL = 40, D_WIDE = 170;                           // diameters: in cores, and across the valley in px
const ALONG = 1.7;                                  // from overhead a pool of light lies this much longer along the current than across it
const DUSK_SHARE = 0.10;                            // of the lot's light, the part that is every lamp's scatter over the whole lot
const P_LOW = 1.0;                                  // low view: a light's share of the frame's light falls as 1 / distance^P_LOW
const ELONG = 2.6;                                  // low view: on screen a pool of light on the water is this much taller than wide
const FOCUS = 2.3, COC_NEAR = 46, COC_FAR = 4.5;    // low view: focus at 2.3 times the near edge's distance; circle of confusion in px, nearer and farther
const LIFT = 16;                                    // low view: a light rides this far above the water (valley px), so its reflection is a thing apart from it
const OVAL = 0.74;                                  // a scope lens: the out-of-focus light is this wide for its height
const FALL = 6;                                    // overhead: circle of confusion in the corner of the frame, px
const WHITE_POOL = 0.3;                             // of the decision light's extra brightness, the part that goes into halo, pools and reflection: the rest stays in the flame, so the white water is still lights
const STONE_X2 = BAR * 1920;                       // the second line of stones, the bar to buy: the same measure as truth's STONES.x from the other bank (1632)
const EMBER = 0.9, STONE_K = 30.0, STONE_FLOOR = 0.013, PAPER_K = 22.0, STEEL_K = 9.0;
const GLINT = 8.6;                                  // overhead: how much of the glow on the water is glitter (against the even sheen and the bed's net)
const THIN = 0.55;                                  // overhead: glow thinner than this share of the even glow dies away to black water, so the glow lies where the lights are thick
const SPILL = 0.50;                                 // the lot: of a lamp's light, the part that falls beyond its lantern's cone, by the law of a lamp LAMP_H above a road: on the car beside it, the road, and the kerbs next door
const LAMP_H = 28, LAMP_R = 130;                    // that law's height (lot px; (1 + r^2 / h^2)^-1.5) and where it has died away (the 3 by 3 lamps round a place are all that reach it)
const TOWARD = 0.60;                                // the lantern leans over its car: toward the car a lamp's spill reaches 1 / TOWARD as far, so the car stands in the edge of its light
const SAT0 = 26, SAT1 = 118;                        // a lamp's spill keeps its hue to SAT0 px from its foot and has given it up by SAT1: far light is thin, and thin light on tarmac is grey. Two kinds meet in a neutral zone, not at a ruled line
const CAR_K = 1.0, CAR_SH = 0.8, CAR_A = [1.45, 2.3];  // paint throws back more of a lamp than tarmac does; the car's shadow, from its own lamp; and what is paint in the dusk layer (its level against the road's)
const SHADOW_AT = [5, 10, 16, 22];                  // the shadow is looked for at these distances toward the lamp (lot px): the car is 1.4 m high under a lamp at 5 m
const JIT_B = 0.16, JIT_S = 0.09;                   // no two lamps alike: brightness (mean exactly 1 among lamps that go out together) and the width of the pool
const COS_REFL = Math.cos(50 * Math.PI / 180);      // the descent: a light's reflection begins to part from it when the camera is 50 degrees above the water
const HAZE_K = 0.96;
const SKY_K = 3.0, AIR = 15000, BANK_K = 17.0;      // low view: the glow over the horizon, the length of the air, the light the banks take
const EDGE = 12;                 // a lamp's light is faded out over EDGE px at its cell's edge, so that kerbs meet in dark and not at a seam
const LOT_DY = -36, PLATE_X = [570, 1242, 1626, 1818], PLATE_DY = 6;   // the plate's figures stand in the dark between two cars of their group (the kit's axes fall on a car in the blue and the green group)
                                // type on the lot: from the kit's lanes (on the row lines) up into the dark of the cell, over its car
// The trace of warmth (S07, events.json warmth-trace): the grade takes back a little of the first telling for four
// seconds. It lies where there is no hue to disturb: the empty water lifts toward the first telling's shadow
// (tokens firstTelling.shadow: red over green over blue) and the stones warm. The lights keep their hue.
const WARM_VEIL = [0.00560, 0.00110, 0.00020], WARM_STONE = [1.22, 0.99, 0.82];
const K_OV = 1.23;                                  // overhead: thick water gives up its even glow (the halos, the sheen) so that its dashes stay apart; what it gives up is put back into every light, so the scaling to the count (rule 4) has little to do: measured 0.98 to 1.05
const HUE_TRIM = [-1.5, 5.8, 1.2, 4.2];                // degrees of OKLCH hue, by kind (blue, orange, green, amber)
const OV = { rx: 45, ry: 43 };                      // the hundred lights of one lamp stand in an oval about its pool, thick in the middle: no rectangle for the eye
// Round four: the walls stand up (ruling 32). Heights in valley px: the paper weir, the workshop door. WALL_AMB: how
// much of the pack's own glow a wall takes from afar (so it is seen on the cut, small, and brightens as it is approached).
const WALL_AMB = [5.0e6, 8.0e7], BED_N = 512;   // (WALL_H, LINTEL: state.js, so the check can see what the camera sees)
// Round five (dailies): the travelling camera has S09's lens. It is focused on the MARKED ROW; a light farther off opens into a disc
// (TRAV_COC px at infinity), and a light's glow is its own: small pools on the water, a long reflection, and MIST over the water that
// takes the light under it (the wide pools' share) and thins with height and distance. Nothing new gives light.
const TRAV_COC = 26, MIST_H = 240, MIST_K = 0.0050;
const TRAV = { flame: 0.42, pool: 0.07, wide: 0.11, streak: 0.26, halo: 0.14, dPool: 34, dWide: 150 };   // the travelling camera: ten thousand lights are lights first, and their glow on the water second
const HAZE_AMB = 0.05;                             // the travelling camera: the mist far down the valley takes this much of the pack's own glow (nothing else lights it)
let bedTex, bedData;

let river, world, bake, cell, sharp, disc, halo, mapS, mapW, lampU, streak, embers, lampEmbers, comp, profProg, meanProg, gainProg, meanBuf, stoneLayer, ovx, ovy;
let lampB, lampS, out8, dep, bri, size, flick, pal, emberC, stoneC, paperC, steelC, lampSum, lampCnt;
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const sstep = (a, b, x) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };
const mix = (a, b, v) => a + (b - a) * v;

// The baked cell, measured once: mean luminance of each layer and where the lamp's pool lies. Nothing about the
// cell is typed here, so when the kerb team changes it the lot keeps its light.
function measureCell(ctx, bake) {
  const gl = ctx.gl, w = bake.w, h = bake.h, n = w * h;
  const read = t => { const px = new Float32Array(n * 4), L = new Float32Array(n); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let i = 0; i < n; i++) L[i] = lum([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]); return L; };
  const ss = v => v * v * (3 - 2 * v), win = (x, y) => ss(Math.min(1, Math.min(x, w - x) / w * LOT.cellW / EDGE)) * ss(Math.min(1, Math.min(y, h - y) / h * LOT.cellH / EDGE));   // as in the shader
  const lamp = read(bake.lamp), sky = read(bake.sky), kx = w / LOT.cellW, ky = h / LOT.cellH;
  const at = (x, y) => lamp[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  let s = 0, sx = 0, sy = 0, d = 0; const soft = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {                                      // the pool as the shader lays it: softened over SOFT (the same taps), faded at the cell's edge
    let L = 0; for (const [ox, oy, wt] of SOFT) L += wt * at(x + Math.round(ox * kx), y - Math.round(oy * ky));
    L *= win(x + 0.5, y + 0.5); soft[y * w + x] = L; s += L; sx += L * x; sy += L * y; d += sky[y * w + x]; }
  const cx = (sx / s + 0.5) / w * LOT.cellW, cy = (1 - (sy / s + 0.5) / h) * LOT.cellH;         // rows are read bottom first
  s = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x + 0.5) / kx - cx, dy = (h - y - 0.5) / ky - cy; s += soft[y * w + x] * (HOT[0] + HOT[1] * Math.exp(-(dx * dx + dy * dy) / (2 * HOT[2] * HOT[2]))); }   // a hot heart
  // the spill, as the shader lays it: the dusk layer (what the dome shows of car and road) lit by this lamp and the eight round it, each by the law of a lamp above a road; paint answers more than tarmac, and the car throws its shadow away from its own lamp
  const sorted = Float32Array.from(sky).sort(), road = sorted[n >> 1];
  const skyAt = (X, Y) => sky[Math.min(h - 1, Math.max(0, Math.floor(h - Y * ky))) * w + Math.min(w - 1, Math.max(0, Math.floor(X * kx)))];   // at a place in the cell, lot px
  const paint = (X, Y) => { const v = Math.min(1, Math.max(0, (skyAt(X, Y) / road - CAR_A[0]) / (CAR_A[1] - CAR_A[0]))); return v * v * (3 - 2 * v); };
  let sp = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { let f = 0; const X = (x + 0.5) / kx, Y = (h - y - 0.5) / ky, dl = Math.hypot(cx - X, cy - Y) + 1e-6;
    let shd = 0; for (const q of SHADOW_AT) shd = Math.max(shd, paint(X + (cx - X) / dl * q, Y + (cy - Y) / dl * q) * (1 - q / 28));
    const pa = paint(X, Y); shd *= 1 - pa;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) f += spillLaw(X - cx - i * LOT.cellW, Y - cy - j * LOT.cellH, 1) * (i === 0 && j === 0 ? 1 - CAR_SH * shd : 1);
    sp += 4 * sky[y * w + x] * f * (1 + CAR_K * pa); }
  const lampMean = s / n, spillK = SPILL / (1 - SPILL) * lampMean / (sp / n);
  return { lampMean: lampMean / (1 - SPILL), spillK, duskMean: d / n, px: cx, py: cy, road };
}
// the taps that soften the baked pool into light falling on a road (lot px; weights sum to 1), and the spill's reach
const spillLaw = (dx, dy, sg) => { const ey = dy * sg > 0 ? dy * TOWARD : dy, r2 = dx * dx + ey * ey, v = Math.min(1, Math.max(0, (LAMP_R * LAMP_R - r2) / (LAMP_R * LAMP_R * 0.6))); return Math.pow(1 + r2 / (LAMP_H * LAMP_H), -1.5) * v * v * (3 - 2 * v); };   // sg: -1 for a lamp folded back at the lot's edge
const SOFT = [[0, 0, 0.2], ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => [6 * Math.cos(k * 0.7854), 6 * Math.sin(k * 0.7854), 0.07]), ...[0, 1, 2, 3, 4, 5].map(k => [12 * Math.cos(k * 1.0472 + 0.5), 12 * Math.sin(k * 1.0472 + 0.5), 0.04])], HOT = [0.34, 1.5, 13];   // the spill's reach across and along the cell (px); the pool: its rim's level, its heart's lift and the heart's radius

// The gates, for the picture and for the measure of the light they catch (the same code in both).
// gates(X, Y, shadow) -> rgb and coverage of paper or steel at a place in the valley; shadow: what it leaves of the water's light just below it.
const GATES = `
    uniform vec3 uPaper, uSteel; uniform vec2 uGate2, uGate3; uniform float uPx, uKp, uKs;
    uniform vec4 uG2x, uG2w, uG3x, uG3w, uWin, uLab; uniform sampler2D uGm, uGw; uniform float uFig, uGateK, uFlatG;
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    float solid(float X, vec4 x0, vec4 w){ float open = 0.0;
      for (int k = 0; k < 4; k++) open = max(open, smoothstep(-uPx, uPx, X - x0[k]) * smoothstep(-uPx, uPx, x0[k] + w[k] - X));
      return 1.0 - open; }
    vec3 lightAt(vec2 XY){ vec2 uv = (XY - uWin.xy) * uWin.zw; uv.y = 1.0 - uv.y; if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0); return texture(uGm, uv).rgb + texture(uGw, uv).rgb; }   // the light lying on the valley at a place
    vec4 gates(float X, float Y, out float shadow){
      vec4 r = vec4(0.0); shadow = 1.0;
      // the paper weir: sheets standing on edge. Lit only by the light that reaches its upstream face.
      float gy = Y - uGate2.x;
      if (gy > -22.0 && gy < uGate2.y + 30.0) {
        float so = solid(X, uG2x, uG2w);
        vec3 Lp = lightAt(vec2(X, uGate2.x - 8.0)) + 0.7 * lightAt(vec2(X, uGate2.x - 40.0)) + 0.7 * lightAt(vec2(X, uGate2.x - 90.0))
          + 0.55 * lightAt(vec2(X, uGate2.x - 150.0)) + 0.5 * lightAt(vec2(X, uGate2.x - 220.0)) + 0.45 * lightAt(vec2(X, uGate2.x - 300.0));   // cream paper stands out of the dark before the water reaches it: it takes the glow of the water coming
        float u = (X + gy * 0.14) / 21.0 + 1.3 * vnoise(vec2(X / 41.0, 5.0)), si = floor(u), f = fract(u), hh = hash21(vec2(si, 3.0));
        float deep = uGate2.y * (0.72 + 0.28 * hh), fig = 0.0;
        for (int k = 0; k < 4; k++) fig = max(fig, smoothstep(46.0, 20.0, abs(X - uLab[k])) * smoothstep(24.0, 9.0, abs(gy - 22.0)));   // where a figure is printed
        deep = mix(deep, uGate2.y, min(1.0, 2.0 * fig));                   // (whole sheets there)
        float body = smoothstep(-uPx, uPx, gy) * smoothstep(deep + uPx, deep - uPx, gy) * so;
        float shade = max(1.4 * smoothstep(0.11, 0.03, f), mix(0.36, 0.2, f)) * (1.0 - 0.75 * smoothstep(0.88, 0.99, f)) * (0.72 + 0.56 * hh) * (0.9 + 0.2 * vnoise(vec2(X, gy) * 0.7));   // a sheet: its lit edge, its face, the dark where the next one stands
        shade = shade * mix(1.0, 0.5, smoothstep(0.0, deep, gy)) + 0.9 * smoothstep(2.6, 0.6, gy);   // the edge against the water catches the most
        shade *= 1.0 - 0.86 * uFig * fig;                                  // the figure is printed in its strand's hue: the paper under it is in shade while it stands, and no longer
        shadow = 1.0 - 0.6 * uGateK * so * (1.0 - body) * smoothstep(uGate2.y + 30.0, uGate2.y - 4.0, gy) * step(0.0, gy);   // its shadow on the water below
        shade *= 1.0 - 0.5 * smoothstep(2.4, 4.0, gy) * smoothstep(11.0, 5.0, gy);   // wet at the foot, where the water stands against it
        vec3 Lq = uKp * mix(vec3(dot(Lp, LUMA)), Lp, 0.6);                // cream paper: it takes the colour of the strand that lights it
        r = vec4(uPaper * shade * Lq / (1.0 + 1.3 * dot(Lq, LUMA)), body * uGateK * uFlatG);
        if (gy < -uPx) r = vec4(uPaper * 0.55 * Lq / (1.0 + 1.3 * dot(Lq, LUMA)), 0.5 * uGateK * so * smoothstep(-22.0, -1.0, gy) * (0.15 + 0.85 * smoothstep(0.3, 0.7, vnoise(vec2(X / 30.0, gy * 0.5 - uT * 1.6)))));   // and lies in the water in front of it, broken by the ripples
      }
      // the workshop door: dark steel, found by the light it stops and by the line of light along its upstream edge
      gy = Y - uGate3.x;
      if (gy > -1.0 && gy < uGate3.y + 30.0) {
        float so = solid(X, uG3x, uG3w);
        vec3 Lp = lightAt(vec2(X, uGate3.x - 8.0)) + 0.6 * lightAt(vec2(X, uGate3.x - 36.0)) + 0.6 * lightAt(vec2(X, uGate3.x - 110.0)) + 0.7 * lightAt(vec2(X, uGate3.x - 200.0)) + 0.6 * lightAt(vec2(X, uGate3.x - 300.0));   // (steel takes less of the glow that is coming: a dark band, but a band)
        float body = smoothstep(-uPx, uPx, gy) * smoothstep(uGate3.y + uPx, uGate3.y - uPx, gy) * so * uGateK;
        // A door of plate steel on its edge, seen from above: a girder. Two flanges (the upstream one takes the
        // light of the water against it, and its lip is the brightest line of the thing), a web sunk between them,
        // in the upstream flange's shadow, with stiffeners across it at no regular spacing; plates butted at seams;
        // a row of rivets down each flange. Lit only by the lights against it and the glow of the water coming.
        float D = uGate3.y, FL = 9.0;
        float up = smoothstep(FL + 0.7, FL - 0.7, gy), dn = smoothstep(D - FL - 0.7, D - FL + 0.7, gy), web = 1.0 - up - dn;
        float brush = 0.6 + 0.5 * vnoise(vec2(X / 70.0, gy * 0.9)) + 0.3 * vnoise(vec2(X / 2.2, gy * 0.12));
        float pid = floor(X / 131.0), px0 = (pid + 0.2 + 0.6 * hash21(vec2(pid, 71.0))) * 131.0;                   // a plate seam somewhere in every 131 px
        float seam = 1.0 - 0.8 * smoothstep(1.6, 0.5, abs(X - px0)) * (1.0 - web);
        float rid = floor(X / 58.0), rx0 = (rid + 0.15 + 0.7 * hash21(vec2(rid, 37.0))) * 58.0, rib = smoothstep(2.6, 1.3, abs(X - rx0)) * web * step(0.25, hash21(vec2(rid, 5.0)));   // stiffeners: most cells have one
        float vid = floor(X / 11.5), vx = (vid + 0.5 + 0.24 * (hash21(vec2(vid, 13.0)) - 0.5)) * 11.5;
        float rivet = smoothstep(1.7, 0.8, length(vec2(X - vx, gy - 5.2))) + smoothstep(1.7, 0.8, length(vec2(X - vx - 4.0, gy - D + 4.6)));
        float rvS = smoothstep(1.9, 0.9, length(vec2(X - vx, gy - 6.5))) * up;                                     // each rivet's shadow, away from the light
        float lip = smoothstep(2.2, 0.6, abs(gy - 1.3));                                                           // the upstream lip
        float webSh = mix(0.05, 0.22, smoothstep(FL, D - FL, gy));                                                // the web lies in the flange's shadow, deepest against it
        float shade = up * (0.80 * brush * seam * (1.0 - 0.55 * rvS) + 1.5 * rivet * up) + web * webSh * brush + rib * (0.55 * brush) + dn * (0.30 * brush * seam + 0.5 * rivet)
                    + 1.9 * lip * (0.6 + 0.8 * vnoise(vec2(X / 5.0, 2.0)));
        shadow = 1.0 - 0.8 * uGateK * so * (1.0 - body) * smoothstep(uGate3.y + 34.0, uGate3.y - 2.0, gy) * step(0.0, gy);
        r = vec4(uSteel * (uKs * Lp * shade + 0.0045 * (0.25 + up + 0.5 * dn + 0.6 * rib) * brush * seam), body * uFlatG);   // (a trace of its own, so the slit can be found in the dark)
      }
      return r;
    }`;

export async function init(ctx) {
  const events = await (await fetch(new URL('../../events.json', import.meta.url))).json();
  river = makeRiver(events);
  world = await createWorld(ctx); bake = world.bakeCell(ctx, { scale: 4 }); cell = measureCell(ctx, bake);
  sharp = ctx.sprites(N); halo = ctx.sprites(N); embers = ctx.sprites(N); lampEmbers = ctx.sprites(LAMPS.length);
  disc = createBokeh(ctx.gl, N); streak = createBokeh(ctx.gl, N);
  mapS = ctx.sprites(N, { shape: 'quad' }); mapW = ctx.sprites(N, { shape: 'quad' }); lampU = new Float32Array(LAMPS.length * 4);
  stoneLayer = ctx.layer();
  out8 = new Float32Array(N * 8); dep = new Float32Array(N); bri = new Float32Array(N); size = new Float32Array(N); flick = new Float32Array(N * 2);
  lampSum = new Float32Array(LAMPS.length); lampCnt = new Float32Array(LAMPS.length);
  // No two lights are alike: about a stop either way in brightness (and the brighter are a little larger). The
  // mean is exactly 1 inside every class of lights that go out together, so the light of any stage is its count.
  const cls = new Map();
  for (let i = 0; i < N; i++) { bri[i] = Math.pow(2, 1.5 * (seeded(i, 0) + seeded(i, 1) + seeded(i, 3) - 1.5)); const k = LIGHTS.kind[i] * 4 + LIGHTS.gates[i], c = cls.get(k) || [0, 0]; c[0] += bri[i]; c[1]++; cls.set(k, c); }
  for (let i = 0; i < N; i++) { const c = cls.get(LIGHTS.kind[i] * 4 + LIGHTS.gates[i]); bri[i] *= c[1] / c[0];
    size[i] = (3.1 + 1.5 * seeded(i, 2)) * Math.pow(bri[i], 0.3); flick[i * 2] = 0.6 + 1.7 * seeded(i, 3); flick[i * 2 + 1] = 6.2831853 * seeded(i, 0); }
  // (Your kerb keeps the kerb team's cell as they made it: the lift lands on it.)
  // No two lamps alike either: a few percent in brightness (mean exactly 1 among the lamps of a kind that meet the same end, so the lot's light is still the count) and in the width of the pool.
  lampB = new Float32Array(LAMPS.length); lampS = new Float32Array(LAMPS.length);
  { const lc = new Map(); for (const l of LAMPS) { const me = l.you ? 0 : 1; lampB[l.lamp] = 1 + me * JIT_B * (2 * seeded(l.lamp * 100 + 7, 1) - 1); lampS[l.lamp] = 1 + me * JIT_S * (2 * seeded(l.lamp * 100 + 13, 2) - 1); const k = l.kind + '/' + l.lit, c = lc.get(k) || [0, 0]; c[0] += lampB[l.lamp]; c[1]++; lc.set(k, c); }
    for (const l of LAMPS) { const c = lc.get(l.kind + '/' + l.lit); lampB[l.lamp] *= c[1] / c[0]; } }
  // On the lot a lamp's hundred lights stand in an oval about its pool, thick in the middle and thinning outward
  // (seeded, like everything here). ovx, ovy: from its place in the square to
  // its place in the oval. The oval is narrower than the cell, so no light leaves its own column of the lot.
  ovx = new Float32Array(N); ovy = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const l = LAMPS[LIGHTS.lamp[i]], x = river.lot.x[i], y = river.lot.y[i];
    const rr = Math.pow(seeded(i, 0), 0.78), ph = 6.2831853 * seeded(i, 2), cy = Math.min(LOT.cellH - OV.ry - 2, Math.max(cell.py, OV.ry + 1));   // thick in the middle, no rings, no rows
    ovx[i] = l.x + cell.px + OV.rx * rr * Math.cos(ph) - x; ovy[i] = l.y + cy + OV.ry * rr * Math.sin(ph) - y;
  }
  // every kind gives the same luminance, so that brightness is count whatever the mix of kinds
  const unit = c => c.map(v => v / lum(c));
  // The four emitters, trimmed in hue so that the PICTURE lands on the tokens (dailies, round three). A light is
  // brighter than its token at its core and the look bends it a little as it brightens; measured over whole frames
  // (tools/meter.cjs) orange stood 3.5 to 5 degrees under its token, amber 3.9 to 4.5 under, blue up to 3.3 over.
  const turn = (c, deg) => { const [L, a, b] = ctx.colour.oklab(c), r = deg * Math.PI / 180; return ctx.colour.oklabInv([L, a * Math.cos(r) - b * Math.sin(r), a * Math.sin(r) + b * Math.cos(r)]).map(v => Math.max(v, 0)); };
  pal = { hue: HYP.map((h, k) => unit(turn(ctx.sceneFor(h.colour), HUE_TRIM[k]))), lamp: world.lampUnit, white: unit(ctx.colour.hexLin('#fff1d6')) };   // the lamp of Shot K; the decision light at its own chromaticity
  emberC = ctx.sceneFor('#2c333b'); stoneC = ctx.sceneFor('#c9cfc8'); paperC = ctx.colour.hexLin('#e9e2d0'); steelC = ctx.sceneFor('#8d949b');
  meanBuf = new Float32Array(480 * 201 * 4);
  { const gl = ctx.gl; bedData = new Float32Array(BED_N * 4); bedTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, bedTex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindTexture(gl.TEXTURE_2D, null); }
  // the frame's mean, exactly: each of 480 by 201 pixels is the box average of the pixels it covers (4 by 4 at full size, 2 by 2 at half)
  meanProg = ctx.shader(`uniform sampler2D uTex; const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    void main(){ vec2 d = 0.25 / uRes; vec3 c = texture(uTex, vUv + d).rgb + texture(uTex, vUv - d).rgb + texture(uTex, vUv + vec2(d.x, -d.y)).rgb + texture(uTex, vUv + vec2(-d.x, d.y)).rgb;
      o = vec4(dot(c, LUMA) * 0.25, 0.0, 0.0, 1.0); }`);
  gainProg = ctx.shader(`uniform sampler2D uTex; uniform float uGain; uniform vec3 uVeil; void main(){ o = vec4(texture(uTex, vUv).rgb * uGain + uVeil, 1.0); }`);   // uVeil: the trace of warmth, laid over the frame after it is scaled to its count (it is the grade's, not a light)
  // what the far water gives, across the frame: the halos in a band under the horizon, 64 columns. It lights the haze.
  profProg = ctx.shader(`uniform sampler2D uH; uniform float uHorV;
    void main(){ vec3 s = vec3(0.0); float n = 0.0, h = min(uHorV, 1.0);
      for (int i = -3; i <= 3; i++) for (int j = 0; j < 6; j++) { float w = (1.0 - 0.13 * float(j)) * (1.0 - 0.2 * abs(float(i)));
        s += w * texture(uH, vec2(vUv.x + float(i) * 0.014, h - 0.012 - 0.034 * float(j))).rgb; n += w; }
      o = vec4(s / n, 1.0); }`);
  comp = ctx.shader(`
    uniform vec3 uEye, uRight, uUp, uFwd, uStone, uStoneAmb; uniform vec2 uTan, uStoneBR, uCen;
    uniform float uNearY, uZs, uT, uHaze, uShareK, uOnly, uLow, uStoneK, uLotK, uKap, uSpan, uLen, uFlat, uSkyK, uAir, uBankK, uWs, uWhite, uPoolRef, uSpillK, uRefl, uStoneOn, uBuyLine, uRoad; uniform vec2 uPoolC;
    uniform vec4 uLamp[100]; uniform sampler2D uC, uH, uS, uStones, uBakeL, uBakeD, uProf, uBed; uniform vec3 uDusk, uGAmb2, uGAmb3; uniform vec2 uGz, uGh; uniform float uSig, uYw0, uTrav, uTerrMax, uMistK, uPackY, uLintel, uLandK; uniform vec3 uPmAdd, uPackC; uniform vec2 uBedIn;
    ${ctx.NOISE}
    ${GATES}
    // ROUND FOUR: the walls stand up. A face of paper or of steel at a place across the valley X and a height hy above the
    // water. It is lit by the lights at its foot (strongest low down: they ride just over the water) and, from afar, by
    // the glow of the whole pack coming (amb), so it is seen small on the cut and brightens as it is approached.
    float valleyY(float z){ return uNearY - uSig * (uKap > 1e-6 ? log(max(1.0 + z / uSpan * (exp(uKap) - 1.0), 1e-6)) / uKap * uLen : z / uZs); }   // the inverse of depthMap()
    // Round five. THE PAPER WEIR is sheets out of the folder standing in the water: two ranks of them, each sheet with its own
    // height and a top that leans, bowed a little, ruled with print that is seen when it is close. It is lit from the foot by the
    // lights against it, from afar by the pack coming, and THROUGH the paper, warm, by the lights that have gone past it.
    float sheetTop(float X, float w, float sd, out float f, out float hh){ float u = X / w + sd + 0.6 * vnoise(vec2(X / (3.0 * w), sd)), id = floor(u); f = fract(u); hh = hash21(vec2(id, sd));
      return uGh.x * (0.66 + 0.34 * hh) + (f - 0.5) * 30.0 * (hash21(vec2(id, sd + 9.0)) - 0.5); }
    float wallTop(int g, float X){ if (g == 1) return uGh.y; float f, hh; return max(sheetTop(X, 88.0, 3.0, f, hh), 0.86 * sheetTop(X, 57.0, 7.7, f, hh)); }
    // fp: valley px that one frame px covers at the wall (so no structure is drawn finer than the frame can hold)
    vec3 wallCol(int g, float X, float hy, float fp){
      if (g == 0) {
        vec3 Lp = lightAt(vec2(X, uGate2.x - 8.0)) + 0.7 * lightAt(vec2(X, uGate2.x - 40.0)) + 0.7 * lightAt(vec2(X, uGate2.x - 90.0)) + 0.55 * lightAt(vec2(X, uGate2.x - 150.0)) + 0.5 * lightAt(vec2(X, uGate2.x - 220.0)) + 0.45 * lightAt(vec2(X, uGate2.x - 300.0));
        vec3 Lb = lightAt(vec2(X, uGate2.x + 70.0)) + 0.8 * lightAt(vec2(X, uGate2.x + 160.0)) + 0.6 * lightAt(vec2(X, uGate2.x + 280.0));
        float fa, ha, fb, hb, ta = sheetTop(X, 88.0, 3.0, fa, ha), tb = 0.86 * sheetTop(X, 57.0, 7.7, fb, hb);
        bool front = hy < tb; float f = front ? fb : fa, hh = front ? hb : ha, top = front ? tb : ta, wS = front ? 57.0 : 88.0;
        float near = smoothstep(3.0, 0.9, fp), curl = 0.60 + 0.40 * sin(3.1416 * clamp(f * 1.06, 0.0, 1.0));
        float gap = 1.0 - 0.6 * smoothstep(max(3.0 * fp, 3.0) / wS, 0.0, f);                                     // the dark where the next sheet begins (never finer than three frame px)
        float lines = 1.0 - 0.20 * near * step(0.12, f) * step(f, 0.88) * step(0.6, fract(hy / 6.5)) * step(hy, top - 13.0) * step(0.3, hash21(vec2(floor(hy / 6.5), floor(hh * 91.0))));
        float shade = curl * gap * lines * (0.76 + 0.48 * hh) * (front ? 1.0 : 0.70);
        shade *= 1.0 - 0.5 * smoothstep(9.0, 2.0, hy);                          // wet at the foot
        shade += 0.30 * smoothstep(4.0, 1.0, top - hy);                          // the top edge catches the light
        vec3 Lq = uKp * mix(vec3(dot(Lp, LUMA)), Lp, 0.5) * (0.25 + 0.75 / (1.0 + hy * hy / 2600.0)) + uGAmb2 * (1.25 - 0.6 * hy / uGh.x)
                + uKp * 0.20 * mix(vec3(dot(Lb, LUMA)), Lb, 0.4) * vec3(1.0, 0.84, 0.62) * (0.45 + 0.55 * curl);                                 // through the paper
        return uPaper * shade * Lq / (1.0 + 1.3 * dot(Lq, LUMA));
      }
      vec3 Lp = lightAt(vec2(X, uGate3.x - 8.0)) + 0.6 * lightAt(vec2(X, uGate3.x - 36.0)) + 0.6 * lightAt(vec2(X, uGate3.x - 110.0)) + 0.7 * lightAt(vec2(X, uGate3.x - 200.0)) + 0.6 * lightAt(vec2(X, uGate3.x - 300.0));
      // THE WORKSHOP DOOR: a roller shutter. Slats across it and nothing else (no seam, no rib, no rivet: one direction of structure):
      // lit from below, so each slat's lower curve takes the light and the joint above it is dark. A bottom bar in the water, a
      // steel channel either side of every opening, a lintel over all of it with its underside lit.
      float D = uGh.y, sl = hy / 22.0, sf = fract(sl), sid = floor(sl), slod = smoothstep(2.2, 5.5, 22.0 / fp);
      float slat = mix(0.60, (0.26 + 0.95 * pow(1.0 - sf, 1.5)) * (1.0 - 0.55 * smoothstep(0.86, 0.97, sf)), slod);
      float br = (0.80 + 0.40 * vnoise(vec2(X / 150.0, sid * 1.7 + 0.5))) * (0.82 + 0.36 * fbm(vec2(X / 330.0, hy / 210.0) + 3.0));   // no two slats alike; the whole face dented a little
      float dj = 1e9; for (int k = 0; k < 4; k++) dj = min(dj, min(abs(X - uG3x[k]), abs(X - uG3x[k] - uG3w[k])));
      float jw = max(15.0, 3.5 * fp), jamb = smoothstep(jw, jw - 3.0, dj), lint = smoothstep(D - uLintel - 1.0, D - uLintel + 1.0, hy), bar = smoothstep(27.0, 24.0, hy);
      float shade = mix(slat * br, 1.05 * (0.8 + 0.4 * smoothstep(jw - 4.0, 0.0, dj)), jamb);
      shade = mix(shade, 0.80 * br + 1.1 * smoothstep(7.0, 1.0, hy - (D - uLintel)), lint);                       // the lintel: its lower edge takes the light from under it
      shade = mix(shade, 1.25, bar * (1.0 - jamb));
      float lip = smoothstep(13.0, 2.0, D - hy);
      vec3 Ll = uKs * Lp * (0.10 + 0.90 / (1.0 + hy * hy / 5200.0)) + uGAmb3 * (1.7 * pow(max(1.0 - 0.80 * hy / D, 0.0), 1.6));            // brightest at the waterline
      vec3 Lb = lightAt(vec2(X, uGate3.x + 90.0)) + lightAt(vec2(X, uGate3.x + 220.0)) + 0.8 * lightAt(vec2(X, uGate3.x + 380.0));   // the lights that are through: they rim its head from behind
      return uSteel * (Ll * shade + (uGAmb3 * 0.9 + uKs * 0.5 * Lb) * lip + 0.0016 * br);
    }
    // MIST over the water (the travelling camera): the ray's last stretch, under MIST_H, in eight steps; at each the mist takes the
    // light lying on the water under it (the wide pools: every light's own), thick low down, in banks that drift.
    float mnoise(vec2 p){ return 0.5 * vnoise(p) + 0.3 * vnoise(p * 2.3 + 11.0) + 0.2 * vnoise(p * 5.1 + 3.0); }   // (three octaves: the mist is soft, and this is asked eight times a pixel)
    vec3 mist(vec3 rd, float tEnd){
      if (uMistK <= 0.0) return vec3(0.0);
      float t0 = max((uEye.y - 240.0) / max(-rd.y, 1e-4), 0.0); if (t0 >= tEnd) return vec3(0.0);
      vec3 acc = vec3(0.0); float dt = (tEnd - t0) / 8.0;
      for (int i = 0; i < 8; i++) { vec3 P = uEye + rd * (t0 + (float(i) + 0.5) * dt);
        vec2 uv = (vec2(-P.x, valleyY(P.z)) - uWin.xy) * uWin.zw; uv.y = 1.0 - uv.y;
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
        float den = exp(-max(P.y, 0.0) / 120.0) * (0.25 + 1.5 * smoothstep(0.25, 0.8, mnoise(vec2(-P.x, uYw0 - P.z) / vec2(360.0, 620.0) + vec2(0.005 * uT, -0.018 * uT) + P.y / 500.0)));
        acc += texture(uGw, uv).rgb * (den * dt); }
      return acc * uMistK;
    }
    // the bed at a place along the valley: r the left bank, g the right bank, b how pinched it is, a the bar's place
    vec4 bed(float Y){ return texture(uBed, vec2((Y - uWin.y) * uWin.w, 0.5)); }
    // the land's height at a place (valley px): nothing in the bed; outside it the bank rises from the water's edge to a
    // top that is low where the valley is whole and a gorge's shoulder where it is pinched. o: how far outside the bed.
    float terr(float X, float Y, out float od, out float top){ vec4 b = bed(Y); od = max(b.r - X, X - b.g) - 16.0 * vnoise(vec2(Y / 43.0, step(960.0, X) * 9.0 + 2.0)) * vnoise(vec2(Y / 211.0, 4.0));   // (the water's edge is not ruled: coves up to 16 px into the land, never into the bed)
      top = 150.0 + 560.0 * smoothstep(0.02, 0.6, b.b); return od <= 0.0 ? 0.0 : min((0.42 + 1.5 * smoothstep(0.0, 0.5, b.b)) * od, top); }
    float gTerr(vec3 rd, float tau){ vec3 q = uEye + rd * tau; float oo, tp, h = terr(-q.x, valleyY(q.z), oo, tp); return oo > 0.0 ? h - q.y : -1e4; }   // how far the land stands above a ray at a place along it (very negative over the bed)
    // the ripples that carry the glitter: three trains, crests across the valley, all running downstream
    float ripple(vec2 p){
      return vnoise((p + vec2(0.0, 0.11 * p.x)) / vec2(34.0, 9.0) + vec2(0.05 * uT, -1.45 * uT)) + 0.5 * vnoise((p - vec2(0.0, 0.085 * p.x)) / vec2(15.0, 4.6) + vec2(-0.1 * uT, -3.4 * uT) + 7.0)
           + 0.9 * vnoise(p / vec2(78.0, 26.0) + vec2(0.02 * uT, -0.42 * uT) + 19.0); }
    // The water's surface: three trains of ripples, crests across the valley, all running downstream (+y). 0..1, mean 0.5.
    // f: how much of the water one pixel covers; a train finer than that is let go (to its mean), not aliased.
    float wave(vec2 q, float f){
      float kA = smoothstep(80.0, 28.0, f), k0 = smoothstep(26.0, 9.0, f), k1 = smoothstep(9.5, 3.2, f), k2 = smoothstep(4.2, 1.4, f), k3 = smoothstep(2.3, 0.8, f);
      return 0.5 + 0.30 * kA * (1.0 - 0.5 * k1) * (vnoise(q / vec2(430.0, 150.0) + vec2(0.02 * uT, -0.16 * uT) + 63.0) - 0.5)
           + 0.30 * k0 * (1.0 - 0.4 * k2) * (vnoise((q + vec2(0.0, 0.11 * q.x)) / vec2(150.0, 52.0) + vec2(0.05 * uT, -0.42 * uT) + 41.0) - 0.5) + 0.40 * k1 * (vnoise((q - vec2(0.0, 0.085 * q.x)) / vec2(52.0, 19.0) + vec2(0.11 * uT, -0.95 * uT)) - 0.5)
           + 0.30 * k2 * (vnoise((q + vec2(0.0, 0.16 * q.x)) / vec2(21.0, 8.5) + vec2(-0.2 * uT, -1.8 * uT) + 7.0) - 0.5) + 0.18 * k3 * (vnoise(q / vec2(8.0, 4.6) + vec2(0.3 * uT, -2.9 * uT) + 19.0) - 0.5);   // (the trains cross one another at small angles: no crest is a ruled row)
    }
    vec3 prof(float u){ return 0.25 * texture(uProf, vec2(u - 0.035, 0.5)).rgb + 0.5 * texture(uProf, vec2(u, 0.5)).rgb + 0.25 * texture(uProf, vec2(u + 0.035, 0.5)).rgb; }
    // The far end. The lights far down the water light the haze above them: a glow over the horizon in the colours of
    // the strands under it, a line of land against it (the far bank; the valley's sides rise toward the frame's edges),
    // and mist lying where the land meets the water. d: a direction in the world; rough: how much the glow is smeared
    // in height (for its reflection in rippled water).
    vec3 sky(vec3 d, float rough, vec3 Pm){
      float az = d.x / max(d.z, 1e-3), e = max(d.y, 0.0);
      vec3 P = prof(clamp(0.5 - 0.5 * az / uTan.x, 0.0, 1.0));
      vec3 g = P * (0.95 * exp(-e / (0.010 + rough))) + mix(P, Pm, 0.6) * (0.40 * exp(-e / (0.042 + rough))) + Pm * (0.07 * exp(-e / 0.11));
      g *= 0.75 + 0.5 * fbm(vec2(az * 5.0 + uT * 0.003, e * 46.0 - uT * 0.002));
      float ridge = 0.0032 + 0.034 * smoothstep(0.06, 0.40, abs(az)) * (0.5 + 1.0 * vnoise(vec2(az * 6.5 + 3.0, 1.0))) + 0.0030 * vnoise(vec2(az * 41.0, 2.0)) + 0.0012 * vnoise(vec2(az * 160.0, 5.0));
      float land = smoothstep(ridge + 0.0007 + rough, ridge - 0.0007 - rough, d.y);
      return mix(g, g * (0.07 + 0.55 * exp(-e / 0.0035)), land);
    }
    void main(){
      vec3 rd = normalize(uFwd + uRight * (vUv.x * 2.0 - 1.0) * uTan.x + uUp * (vUv.y * 2.0 - 1.0) * uTan.y);
      float gnd = step(rd.y, -1e-5);                                       // 0 above the horizon
      vec3 p = uEye + rd * (uEye.y / max(-rd.y, 1e-5));
      float X = -p.x, Yw = uYw0 - p.z;                                   // Yw: along the valley in the camera's units (equal to Y from overhead)
      float Y = valleyY(p.z);
      vec2 q = vec2(X, Yw); float fw = max(fwidth(Yw), fwidth(X)) + 1e-3;  // valley covered by one pixel
      vec2 muv = (vec2(X, Y) - uWin.xy) * uWin.zw; muv.y = 1.0 - muv.y;
      float inMap = gnd * smoothstep(0.0, 0.04, muv.y) * smoothstep(1.0, 0.96, muv.y) * mix(1.0, smoothstep(0.0, 0.03, muv.x) * smoothstep(1.0, 0.97, muv.x), uLow);   // (the map ends: no light beyond it)
      vec3 gp = texture(uGm, muv).rgb * inMap, gw = texture(uGw, muv).rgb * inMap, hl = texture(uH, vUv).rgb;
      vec3 dir = texture(uC, vUv).rgb + hl, rf = texture(uS, vUv).rgb;
      float inX = smoothstep(-uPx, uPx, X) * smoothstep(-uPx, uPx, 1920.0 - X);
      float lot = step(0.0, Y) * step(Y, 804.0) * inX;
      vec3 lamps = vec3(0.0);                                               // the lot: the kerb team's cell under each lamp, and the scatter of all of them
      if (uLotK > 0.0 && lot > 0.5) {
        vec2 c = vec2(mod(X, 96.0), mod(Y, 160.8)), uv = vec2(c.x / 96.0, 1.0 - c.y / 160.8);
        vec4 L = uLamp[int(clamp(floor(X / 96.0), 0.0, 19.0)) + 20 * int(clamp(floor(Y / 160.8), 0.0, 4.0))];   // rgb: its light; a: the width of its pool (no two alike)
        float wnd = smoothstep(0.0, ${EDGE.toFixed(1)}, min(c.x, 96.0 - c.x)) * smoothstep(0.0, ${EDGE.toFixed(1)}, min(c.y, 160.8 - c.y));
        // the pool, softened: light falling on a road has no rim, and the road's grain breaks its edge
        vec2 cw = c + 3.6 * (vec2(vnoise(q / 13.0 + 3.0), vnoise(q / 13.0 + 47.0)) - 0.5) + 1.6 * (vec2(vnoise(q / 4.1 + 9.0), vnoise(q / 4.1 + 71.0)) - 0.5);
        vec2 pc = (cw - uPoolC) / L.a, cp = uPoolC + pc, uvp = vec2(cp.x / 96.0, 1.0 - cp.y / 160.8);
        vec3 lt = vec3(0.0);
        ${SOFT.map(([ox, oy, wt]) => `lt += ${wt.toFixed(3)} * texture(uBakeL, uvp + vec2(${(ox / 96).toFixed(5)}, ${(oy / 160.8).toFixed(5)})).rgb;`).join(' ')}
        float dk = dot(texture(uBakeD, uv).rgb, LUMA);
        lt *= (${HOT[0].toFixed(2)} + ${HOT[1].toFixed(2)} * exp(-dot(pc, pc) / ${(2 * HOT[2] * HOT[2]).toFixed(1)})) / (L.a * L.a);
        // Beyond its lantern's cone a lamp still lights the ground, by the law of a lamp above a road: the car beside
        // it (the lantern leans over the car, so the car stands in the edge of its light, its paint answers more than
        // the tarmac and it throws a short shadow away from the lamp), the road, the kerbs next door (so a dark kerb is
        // seen by its neighbours' light). A lamp's light gives up its hue with distance, so two kinds meet in grey and
        // not at a line. At the lot's edge the light is folded back, so every lamp gives the lot the same light and
        // the frame's light is the count of lamps.
        float paint = smoothstep(${CAR_A[0].toFixed(2)}, ${CAR_A[1].toFixed(2)}, dk / uRoad), shd = 0.0; vec2 toL = normalize(uPoolC - c + 1e-4);
        ${SHADOW_AT.map(q => `shd = max(shd, smoothstep(${CAR_A[0].toFixed(2)}, ${CAR_A[1].toFixed(2)}, dot(texture(uBakeD, vec2((c.x + toL.x * ${q.toFixed(1)}) / 96.0, 1.0 - (c.y + toL.y * ${q.toFixed(1)}) / 160.8)).rgb, LUMA) / uRoad) * ${(1 - q / 28).toFixed(3)});`).join(' ')}
        shd *= 1.0 - paint;
        vec3 wide = vec3(0.0); vec2 ci = floor(vec2(X / 96.0, Y / 160.8));
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 cc = ci + vec2(float(i), float(j)), cl = clamp(cc, vec2(0.0), vec2(19.0, 4.0)), P = cl * vec2(96.0, 160.8) + uPoolC; float sg = 1.0;
          if (cc.x < 0.0) P.x = -P.x; else if (cc.x > 19.0) P.x = 3840.0 - P.x;
          if (cc.y < 0.0) { P.y = -P.y; sg = -1.0; } else if (cc.y > 4.0) { P.y = 1608.0 - P.y; sg = -1.0; }
          vec2 d = vec2(X, Y) - P; if (d.y * sg > 0.0) d.y *= ${TOWARD.toFixed(2)}; float r2 = dot(d, d);
          vec3 lc = uLamp[int(cl.x) + 20 * int(cl.y)].rgb; lc = mix(vec3(dot(lc, LUMA)), lc, 1.0 - smoothstep(${SAT0.toFixed(1)}, ${SAT1.toFixed(1)}, sqrt(r2)));
          wide += lc * (pow(1.0 + r2 / ${(LAMP_H * LAMP_H).toFixed(1)}, -1.5) * smoothstep(${(LAMP_R * LAMP_R).toFixed(1)}, ${(LAMP_R * LAMP_R * 0.4).toFixed(1)}, r2) * (i == 0 && j == 0 ? 1.0 - ${CAR_SH.toFixed(2)} * shd : 1.0));
        }
        wide *= 1.0 + ${CAR_K.toFixed(2)} * paint;
        float fine = smoothstep(1.2, 0.35, fw), tar = 0.80 + 0.40 * fbm(q / 7.0) + fine * (0.42 * (fbm(q / 0.9) - 0.5) + 0.30 * (vnoise(q / 0.28) - 0.5)), grit = smoothstep(0.74, 0.96, vnoise(q / 0.9)) * smoothstep(0.30, 0.80, vnoise(q / 31.0 + 11.0)) * smoothstep(0.6, 1.4, 1.0 / fw);   // tarmac, and the wet grit in it that throws a lamp back
        lamps = uLotK * ((lt * L.rgb * wnd + uSpillK * dk * wide) * tar * (1.0 + 0.55 * grit) / 1.005 + dk * uDusk);
      }
      if (uOnly > 0.5) { o = vec4(uOnly > 4.5 ? gw : uOnly > 3.5 ? gp : uOnly > 2.5 ? hl : uOnly > 1.5 ? dir - hl : dir + rf + gp + gw + lamps, 1.0); return; }   // (2 to 5: one part of the light alone, for the meter)

      vec3 Pm = vec3(0.0);                                                  // the mean of the far glow
      if (uLow > 0.0) { for (int i = 0; i < 6; i++) Pm += texture(uProf, vec2((float(i) + 0.5) / 6.0, 0.5)).rgb / 6.0; Pm += uPmAdd; }
      // the walls: the nearer face the ray meets, below its top and not in an opening
      float wT = 1e9; int wG = -1; vec3 wP = vec3(0.0);
      if (rd.z > 1e-5) for (int g = 0; g < 2; g++) { float zg = g == 0 ? uGz.x : uGz.y, hg = g == 0 ? uGh.x : uGh.y; if (hg <= 0.0 || zg <= uEye.z) continue;
        float tau = (zg - uEye.z) / rd.z; vec3 h = uEye + rd * tau; float Xh = -h.x;
        if (tau < wT && h.y > 0.0 && Xh > -40.0 && Xh < 1960.0 && h.y < wallTop(g, Xh) && (solid(Xh, g == 0 ? uG2x : uG3x, g == 0 ? uG2w : uG3w) > 0.5 || (g == 1 && h.y > uGh.y - uLintel))) { wT = tau; wG = g; wP = h; } }
      if (wG >= 0) { vec3 wc = wallCol(wG, -wP.x, wP.y, wT * 2.0 * uTan.y / 804.0); float Tw = exp(-max(wT - 2600.0, 0.0) / uAir);
        o = vec4(mix(sky(normalize(vec3(rd.x, 0.0015, rd.z)), 0.006, Pm) * (0.8 * uSkyK), wc, Tw) + dir + mist(rd, wT), 1.0); return; }
      if (gnd < 0.5) { o = vec4(sky(rd, 0.0, Pm) * (uSkyK * uLow) + dir, 1.0); return; }

      vec3 pool = gp + gw * (1.0 - 0.75 * uTrav), col = vec3(0.0); float dist = length(p - uEye), keep = smoothstep(7.0, 1.8, fw);
      // The land. The bed's banks are not straight any more (ruling 47): where a clue stands they close to a narrows and
      // open again. The last stretch of the ray, where it is lower than the highest shoulder, is walked in ten steps;
      // where it goes under the land, that is what is seen (so a shoulder hides the water behind it).
      float outside = -1.0, bTop = 0.0, sgB = 1.0, occ = 0.0; vec3 hpB = p;
      float tG0 = uEye.y / max(-rd.y, 1e-5), f00 = 1.0 - min(1.0, uTerrMax / uEye.y), Xa = -(uEye.x + rd.x * tG0 * f00), Xb = -(uEye.x + rd.x * tG0);
      bool overBed = min(Xa, Xb) > uBedIn.x && max(Xa, Xb) < uBedIn.y;      // the ray's low stretch lies wholly over water at every place along the valley: there is no land to look for (most of the frame, most of the time)
      if (uLow > 0.001 && !overBed) { float tG = tG0, f0 = f00, fa = f0, oo, tt, fH = -1.0;
        float dF = (1.0 - f0) / 30.0, marg = 1.2 * tG * dF * length(rd.xz);        // a step's reach: land that near under a sample may stand above the ray between samples
        for (int i = 0; i < 30; i++) { float f = f0 + dF * (float(i) + 1.0), gv = gTerr(rd, tG * f);
          if (gv < -0.01 && gv > -marg) {                                           // a near miss: look for the highest the land stands against the ray on either side of this sample (the rim of a face seen edge on was a saw)
            float a = fa, b = min(f + dF, 1.0); for (int j = 0; j < 6; j++) { float m1 = mix(a, b, 0.382), m2 = mix(a, b, 0.618); if (gTerr(rd, tG * m1) > gTerr(rd, tG * m2)) b = m2; else a = m1; }
            float fm = 0.5 * (a + b); if (gTerr(rd, tG * fm) >= -0.01) { f = fm; gv = 0.0; fa = min(fa, fm); } }
          if (gv >= -0.01) {
            float fb = f; for (int j = 0; j < 11; j++) { float fm = 0.5 * (fa + fb); if (gTerr(rd, tG * fm) >= -0.01) fb = fm; else fa = fm; }
            fH = fb; break; }
          fa = f; }
        // Round five: a ray that comes down through a shoulder's level top near its rim and out through its face into the gorge can
        // fall between two steps (the rim was a saw). Where the ray crosses the height of the land's top is found directly: if it
        // is over the top there, that is what it meets.
        float fT = f0; for (int j = 0; j < 3; j++) { vec3 qt = uEye + rd * (tG * fT); terr(-qt.x, valleyY(qt.z), oo, tt); fT = clamp(1.0 - tt / uEye.y, 0.0, 1.0); }
        { vec3 qt = uEye + rd * (tG * min(fT + 0.0015, 1.0)); if (fT > 0.0 && (fH < 0.0 || fT < fH) && terr(-qt.x, valleyY(qt.z), oo, tt) >= qt.y - 0.5 && oo > 0.0) fH = min(fT + 0.0015, 1.0); }
        if (fH >= 0.0) { hpB = uEye + rd * (tG * fH); float hh = terr(-hpB.x, valleyY(hpB.z), oo, tt); outside = max(oo, 0.01); bTop = step(tt - 0.5, hh); sgB = -hpB.x < 960.0 ? 1.0 : -1.0;
          occ = uTrav * smoothstep(18.0, 55.0, hpB.y); dir *= 1.0 - occ; } }   // (and a ray that meets the land that high never came down to the lights: any light drawn there is behind the land)
      if (uLow > 0.001 && outside > 0.0) {
        // The banks. Ground that rises from the water's edge to a low top and runs back level: lit along its lip by
        // the strand beside it, and beyond that only by the glow of the sky. The water's edge itself is ruled straight.
        float sg = sgB, top = bTop, d = outside; vec3 hp = hpB;
        float Yb = valleyY(hp.z); vec4 bb = bed(Yb); float ex = sg > 0.0 ? bb.r : bb.g, pin = smoothstep(0.02, 0.6, bb.b);
        vec3 Lr = lightAt(vec2(ex + sg * 34.0, Yb)) + 0.6 * lightAt(vec2(ex + sg * 120.0, Yb));
        Lr = mix(Lr, mix(vec3(dot(Lr, LUMA)), Lr, 0.62), uTrav) * mix(1.0, smoothstep(-60.0, 0.0, Yb), uTrav);   // round five: rock gives back less of a strand's hue than water does; the land above the lot's head is not lit
        vec2 bq = mix(vec2(d, hp.z), vec2(hp.y * 2.6 + 0.9 * d, hp.z * 0.33), uTrav);   // round five: travelling, the rock has ONE grain (beds, lying along the valley), not two that cross
        float fpB = length(hp - uEye) * 2.0 * uTan.y / 804.0; float n1 = mix(0.5, fbm(bq / vec2(60.0, 260.0)), smoothstep(30.0, 9.0, fpB)), n2 = mix(0.5, vnoise(bq / vec2(11.0, 70.0)), smoothstep(8.0, 2.5, fpB)), n3 = fbm(bq / vec2(420.0, 1700.0) + 4.0);
        float wet = smoothstep(16.0, 2.0, d), lip = mix(1.0, 0.35, top);
        vec3 alb = vec3(0.090, 0.088, 0.083) * (0.8 + 0.4 * n2) * (0.45 + 1.1 * n1) * mix(1.0, 0.45, wet);
        alb *= mix(1.0, 0.55 + 0.9 * mix(0.5, vnoise(vec2(hp.z / 700.0 + 0.02 * hp.y, hp.y / 19.0)), smoothstep(11.0, 4.0, fpB)), pin * (1.0 - top) * (1.0 - uTrav));   // a gorge's shoulder is rock in beds
        col = alb * Lr * uBankK * lip * (1.0 / (1.0 + d * d / mix(5000.0, 12000.0 + 26000.0 * uTrav, pin)) + 0.08 / (1.0 + d * d / 300000.0));
        col += Lr * 0.9 * wet * smoothstep(0.62, 0.92, vnoise(bq / vec2(4.0, 30.0))) * mix(1.0, keep, uTrav);
        col *= mix(1.0, 0.62, uTrav);                // the wet edge catches points of the water's light
        col += alb * Pm * (2.2 * uSkyK) * (0.25 + 0.75 * top) * (0.4 + 1.2 * n3);   // the sky's glow on the land
        { float dY = Yb - uPackY; col += alb * uPackC * (0.22 * uTrav) * (0.08 + 0.9 * wet + 0.6 * (1.0 - top)) / (1.0 + dY * dY / 810000.0); }   // round five: the valley's sides, ahead and behind, are found by the glow of the pack itself
        col *= uLandK;                                                    // (round five: at the hand-over the land is not yet seen: the lot unit's frame is lights on black ground, and the valley comes up out of the dark as the lens starts down it)
        dist = length(hp - uEye);
      } else {
        float A = 1.0;
        if (uLow < 1.0) {
          // From overhead. Black water. A light's glow lies on it in the crests of the ripples, which run downstream
          // under the lights; lines of current, long down the valley, carry more of it or less.
          vec2 qv = vec2(X, Y);
          vec2 qb = uCen + (qv - uCen) * 1.10;                                // the lines of current are the bed's: it lies deeper, so they slide against the lights as the camera travels
          float cur = 0.5 * fbm(qb * vec2(1.0, 0.16) / 46.0) + 0.5 * fbm(qv * vec2(0.22, 1.0) / 85.0 + vec2(0.0, -0.11 * uT) + 9.0);   // lines of current, long down the valley, and a slow swell across it that travels downstream
          vec2 qr = qv + vec2(0.0, 9.0 * (vnoise(qv / vec2(19.0, 70.0) + 5.0) - 0.5) + 22.0 * (vnoise(qv / vec2(64.0, 170.0) + 2.0) - 0.5));   // no crest is ruled straight across
          // GLITTER. Seen from straight above, a light's reflection lies under it, and the ripples break it into
          // points: the water throws light back to the lens only from the facets that lie level, the tops of crests
          // and the bottoms of troughs. So the glow on the water is not a mist: it is a swarm of short bright dashes,
          // lying across the current, that run downstream with the ripples, thick where the lights are thick.
          float h0 = ripple(qr), hx = ripple(qr + vec2(1.5, 0.0)), hy = ripple(qr + vec2(0.0, 1.0));
          vec2 sl = vec2((hx - h0) * 6.5, (hy - h0) * 8.0); float s2 = dot(sl, sl);
          float caus = pow(1.0 - abs(2.0 * vnoise(qb / vec2(23.0, 31.0) + vec2(0.07 * uT, -0.33 * uT) + 0.35 * h0) - 1.0), 2.5);   // the bed, deeper: light gathered by the ripples lies on it in a net that slides against the lights
          float Lg = dot(pool, LUMA), thickN = Lg / (Lg + ${THIN.toFixed(2)} * uPoolRef + 1e-9), sg = mix(0.15, 0.075, thickN);   // where the light is thick FEWER facets answer, each brighter (dailies, round three: the densest strand had closed into a slab of embers): the dashes stay apart and the water between them stays black
          float gl = exp(-s2 / (sg * sg)) * (0.13 / sg) * mix(1.0, 0.35, smoothstep(2.0, 5.0, fw)) + 0.10 * smoothstep(2.0, 5.0, fw);
          float riffle = (exp(-(X - ${STONES.x.toFixed(1)}) * (X - ${STONES.x.toFixed(1)}) / 90.0) + uBuyLine * exp(-(X - ${STONE_X2.toFixed(1)}) * (X - ${STONE_X2.toFixed(1)}) / 90.0)) * uStoneOn;        // the water breaks over the stones: a seam of broken light down the bed, at each of the two lines
          A = (0.30 + 1.25 * smoothstep(0.30, 0.70, cur)) * ((0.035 + 0.16 * caus) * (1.0 - 0.9 * thickN * inX * (1.0 - lot)) + ${GLINT.toFixed(1)} * gl * (1.0 + 1.5 * riffle)) * mix(1.0, 0.80 + 0.30 * thickN, inX * (1.0 - lot));
          hl *= 1.0 - 0.85 * thickN * inX * (1.0 - lot) * (1.0 - uLow); dir = texture(uC, vUv).rgb + hl;   // and the halos do not close over thick water either
          A = mix(A, 0.7 + 0.6 * fbm(q / 37.0), lot);                      // the lot is tarmac, not water
          A = mix(0.25 + 0.5 * fbm(q / vec2(60.0, 200.0)), A, inX);        // (the banks from above: dry ground)
          A = mix(A, 1.0, uFlat);
          vec2 qh = uCen + (qv - uCen) * 0.88;                              // the haze hangs above the water: it slides the other way
          float hz = min(uHaze * 1.1 * smoothstep(0.22, 0.78, fbm(qh / 300.0 + vec2(uT * 0.021, uT * 0.03))), 0.45);   // it lies in banks, which drift over strand and edge alike   // part of each flame's light goes into the wide veil; none is lost
          col = pool * A + gw * (uShareK * hz) + rf;
          dir *= 1.0 - hz * (1.0 - uLow);
        }
        if (uLow > 0.0) {
          // Seen low. The water is dark and mirrors what is above it: the glow over the horizon, more of it the
          // shallower the look (so the far water is bright and the near water black), drawn out by the ripples.
          vec2 qw = vec2(X, Yw / uWs); float fq = max(fwidth(X), fwidth(Yw) / uWs) + 1e-3, kl = smoothstep(6.0, 1.4, fq), e = max(fq, 1.0);
          float w0 = wave(qw, fq), wx = wave(qw + vec2(e, 0.0), fq), wy = wave(qw + vec2(0.0, e), fq);
          vec2 sl = vec2(wx - w0, wy - w0) / e * vec2(9.0, 9.0 / uWs);
          vec3 n = normalize(vec3(sl.x, 1.0, sl.y));
          vec3 rr = reflect(rd, n); rr.y = abs(rr.y);
          float fres = 0.02 + 0.98 * pow(1.0 - clamp(dot(-rd, n), 0.0, 1.0), 5.0);
          vec3 mir = sky(rr, 0.004 + 0.03 * (1.0 - kl), Pm) * (uSkyK * fres) * 0.62;
          float kd = smoothstep(80.0, 28.0, fq), dash = mix(1.0, 0.04 + 2.7 * smoothstep(0.47, 0.55, w0), kd);   // crests carry the light, troughs do not
          float sheet = mix(1.0, 0.35 + 1.5 * smoothstep(0.38, 0.62, wave(qw * 0.45 + 31.0, fq * 0.45)), kd * (1.0 - 0.92 * uTrav));
          float dashT = mix(1.0, 0.50 + 1.0 * smoothstep(0.30, 0.70, w0), kd), dashP = mix(dash, 1.0, 0.88 * uTrav); dash = mix(dash, dashT, uTrav);   // round five: travelling, the water is a low swell under long reflections, not a pattern
          vec3 rfl = texture(uS, vUv + vec2((wave(qw * vec2(0.25, 1.9) + 13.0, fq) - 0.5) * uRefl * uRefl * (26.0 * min(1.0, 2.5 / fq) + 7.0 * min(1.0, 9.0 / fq)) / 1920.0, 0.0)).rgb;   // and a reflection wanders from side to side as they pass under it
          vec3 lowc = mir + Pm * (0.035 * uSkyK) * (0.3 + 0.7 * sheet) * (0.4 + 0.6 * dash) + pool * sheet * (0.45 + 0.55 * dashP) + rfl * dash;   // (and all of it carries a little of the glow that hangs over the lights)
          lowc = mix(lowc, pool * (0.35 + 0.5 * fbm(q / 37.0)), lot);                // (the lot, seen from the valley: tarmac under its lights, no mirror)
          col = mix(col, lowc, uLow);
        }
      }
      float shadow; vec4 gt = gates(X, Y, shadow);                          // the paper weir and the steel door
      col = mix(col * shadow, gt.rgb, gt.a);
      if (uLow > 0.0) {                                                     // mist lies along both banks, over the water's edge and the land's: it takes the light of the strand beside it, and no edge is a ruled line through it
        vec4 bm = bed(Y); float de = min(abs(X - bm.r), abs(X - bm.g)), mi = smoothstep(0.45, 1.0, uLow) * 0.62 * smoothstep(170.0, 0.0, de) * smoothstep(0.18, 0.75, fbm(vec2(X / 230.0, Yw / uWs / 300.0) + vec2(0.004 * uT, -0.012 * uT) + 17.0));
        vec3 Lm = lightAt(vec2(clamp(X, 60.0, 1860.0), Y)) + 0.5 * lightAt(vec2(clamp(X, 160.0, 1760.0), Y));
        col = mix(col, Lm * 0.75 + Pm * (0.05 * uSkyK), mi);
      }
      if (uLow > 0.0) {                                                     // the air between: far things go to the colour of the glow
        float T = exp(-max(dist - 2600.0, 0.0) / uAir);
        col = mix(col, mix(sky(normalize(vec3(rd.x, 0.0015, rd.z)), 0.006, Pm) * (0.8 * uSkyK), col, T), uLow);
      }
      vec3 all = col + dir + lamps + mist(rd, dist);
      // the stones: lit by the light around them (so they take the colour of the water they stand in), wet on top,
      // each with its shadow on the water; seen low and against the light they are dark bodies with a lit rim, and
      // each lays a dark reflection toward the camera, which is how the bar is found where the white water crosses it
      vec4 s = texture(uStones, vUv) * (1.0 - occ);
      if (s.a > 0.003) {
        float sh = s.g, body = clamp(s.a - s.g, 0.0, 1.0);
        float cut = mix(1.0, 0.25 + 1.5 * smoothstep(0.35, 0.65, wave(vec2(X, Yw / uWs) + 3.0, max(fwidth(X), fwidth(Yw) / uWs))), uLow * smoothstep(6.0, 1.4, max(fwidth(X), fwidth(Yw) / uWs)));
        all *= 1.0 - mix(0.70, 0.80 + 0.12 * uWhite, uLow) * sh * clamp(cut, 0.0, 1.0);
        // A stone is a small pale dome (red and blue carry its slope across and along the frame). From overhead it
        // is lit from above by the glow that hangs over the water and from the side by wherever the light is thicker,
        // so it has a lit rim and a dark side; pale, so it is never as saturated as a light. Seen low and against the
        // light it is a dark body with a lit crown, in the colour of the water it stands in. One model, so nothing
        // changes on any one frame of the descent.
        vec3 Ls = uStoneK * (pool + hl) + uStoneAmb;
        vec2 nn = clamp(vec2(s.r, s.b) / max(body, 1e-3), 0.0, 1.0) * 2.0 - 1.0; float nz = sqrt(max(1.0 - dot(nn, nn), 0.0));
        vec2 gr = vec2(dot(lightAt(vec2(X + 22.0, Y)) - lightAt(vec2(X - 22.0, Y)), LUMA), dot(lightAt(vec2(X, Y + 22.0)) - lightAt(vec2(X, Y - 22.0)), LUMA));
        vec2 gd = gr / (length(gr) + 0.35 * dot(pool, LUMA) + 1e-6) + vec2(-0.22, -0.25);   // (and a little from the upper left when the light is even, so the row reads as stones and not as beads)
        float lam = mix(max(0.16, 0.34 + 0.50 * nz + 0.95 * dot(nn, gd)), uStoneBR.x + uStoneBR.y * smoothstep(-0.22, -0.62, nn.y), uLow);
        vec3 Lp2 = mix(vec3(dot(Ls, LUMA)), Ls, mix(0.45, 1.0, uLow * (1.0 - 0.72 * uTrav)));
        vec3 lit = uStone * lam * Lp2 / (1.0 + mix(0.8, 1.0, uLow) * dot(Lp2, LUMA));
        lit += (1.0 - uLow) * 0.9 * pow(max(dot(normalize(vec3(nn, nz)), normalize(vec3(0.7 * gd, 1.0))), 0.0), 28.0) * (Lp2 / uStoneK * 6.0);   // wet
        lit += uLow * 1.6 * smoothstep(0.30, 0.08, length(nn - vec2(-0.1, -0.66))) * (pool + 0.6 * hl + 0.5 * uStoneAmb);                // wet: a point of the water's light on its crown
        all = mix(all, lit, body);
      }
      o = vec4(all, 1.0);
    }`);
}

// The stones (script rule 5): three to a group, a group every 40.2 px down the lot and on down the bed, in TWO lines
// (the owner's note D3-5): the bar to walk away at x 288 and the bar to buy at x 1632 (state.js barX and barX2: 15 and
// 85 hundredths of the bed in from the blue bank), laid together and drawn alike, each with stones of its own.
// Drawn as masks: alpha the stone and its shadow, green the shadow alone (from above: where it keeps the light off
// the water; seen low: its dark reflection toward the camera), red and blue the slope of the stone's surface.
function drawStones(ctx, st, v, cam, low, dm, hidden) {
  const buyA = buyLineAt(st.white);                    // the buy line goes as the walk-away strands turn white
  const g = stoneLayer.g, laid = st.stonesLaid, { hash2 } = ctx.math; stoneLayer.clear();
  if (laid > 0) {
    const y0 = Math.max(0, v.top - 8), y1 = v.bottom + 8, sin = Math.sin(v.theta), list = [];
    for (let ln = 0; ln < 2; ln++) for (let gi = Math.floor(y0 / 40.2); gi <= Math.floor(y1 / 40.2); gi++) {
      const a = (gi < STONES.groups ? Math.min(1, Math.max(0, laid - gi)) : laid >= STONES.groups ? 1 : 0) * (ln ? buyA : 1); if (a <= 0) continue;
      for (let j = 0; j < 3; j++) { const sd = 7000 + 100 * ln;                 // each line has stones of its own
        const hs = hash2(gi, j, sd + 3), Y = (gi + 0.2 + 0.3 * j + (hash2(gi, j, sd + 2) - 0.5) * mix(0.26, 0.12, low)) * 40.2, X = (low > 0 ? (ln ? river.barX2(Y) : river.barX(Y)) : ln ? STONE_X2 : STONES.x) + (hash2(gi, j, sd + 1) - 0.5) * mix(13, 9, low), tr = low * (1 - v.descent), rad = mix(3.0 + 5.2 * hs * hs, 2.6 + 2.0 * hs, low) * (1 + mix(1.6, 2.6, v.descent) * low) * mix(1, [0.9, 0.0, 0.38][j], tr);   // travelling: one stone of each three is the one that is counted
        const p = cam.project([-X, 0, dm.wz(Y)]); if (!(p[2] > 1) || hidden(X, 0, dm.wz(Y))) continue;
        const rx = rad * cam.focalPx / p[2], ry = rx * mix(0.44 + 0.56 * sin, 0.52 + 0.4 * sin, tr), cy = p[1] - 0.5 * ry * low; if (rx < 0.25) continue;
        list.push([p[0], cy, rx, ry, a * Math.min(1, rx / 0.8), hash2(gi, j, sd + 4)]);
      }
    }
    g.fillStyle = '#0f0';                                                 // shadows first, so no stone is shaded by its neighbour's
    for (const [x, cy, rx, ry, a] of list) { g.globalAlpha = a; g.beginPath();                                  // from above: where it keeps the light off the water; seen low: its dark reflection toward the camera
      g.ellipse(x + 0.45 * rx * (1 - low), cy + mix(0.55, mix(1.5, 3.4, v.descent), low) * ry, mix(1.3, 0.92, low) * rx, mix(1.3, mix(1.2, 3.0, v.descent), low) * ry, 0, 0, 6.2832); g.fill(); }
    for (const [x, cy, rx, ry, a, h] of list) {                           // no two alike in shape from above; red and blue carry the slope of its surface, across and along
      const ex = rx * mix(0.78 + 0.5 * h, 1, low), ey = ry * mix(1.22 - 0.5 * h, 1, low), rm = Math.max(ex, ey);
      g.globalAlpha = a; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, cy, ex, ey, 3.1416 * h * (1 - low), 0, 6.2832); g.fill();
      g.globalCompositeOperation = 'lighter';
      let gr = g.createLinearGradient(x - rm, 0, x + rm, 0); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#f00'); g.fillStyle = gr; g.fill();
      gr = g.createLinearGradient(0, cy - rm, 0, cy + rm); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#00f'); g.fillStyle = gr; g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    g.globalAlpha = 1;
  }
  stoneLayer.upload();
}

const ALPHA_V = Math.atan(24.89 / 70 * 804 / 1920);
/** The frame this scene draws at film time t of the lift, as the kerb world's plan camera takes it (state.js liftFrame). After init. */
export const liftFrame = t => river.liftFrame(t, world.CELL);
export function draw(ctx, t, opts) {
  const st = river.lights(t, out8), v = st.view, { camera } = ctx.math;
  const cam = camera({ eye: v.eye, target: v.target, up: v.up, focal: v.focal, near: 20, far: 1e6 });
  const part = ['flame', 'halo', 'pool', 'wide'].indexOf(opts.only), only = opts.only === 'lights' || part >= 0, R = st.resolve, low = v.low, desc = v.descent, sig = v.sig || 1, ex = st.exposure, z = v.zoom, zs = v.zs, runU = st.runU;
  const ey = v.eye[1], ez = v.eye[2], fy = v.fwd[1], fz = v.fwd[2], kinds = LIGHTS.kind, lamps = LIGHTS.lamp, ex0 = v.eye[0];
  const dm = depthMap(v), depthOf = Y => (dm.wz(Y) - ez) * fz - ey * fy, E = st.edges;
  // the valley map: the frame itself from overhead; in the low view the pack and its banks
  // the valley map: the frame itself from overhead; from the travelling camera 2,278 px of the valley from just behind the near edge; in the low view of S09 the pack and its banks
  const wS = sstep(0, 0.5, desc), ta = v.nearY + sig * 80, tb = v.nearY - sig * 2198, wx0 = low ? -400 : v.cx - v.width / 2, wx1 = low ? 2320 : v.cx + v.width / 2;
  const wy0 = low ? mix(Math.min(ta, tb), st.packTop + LP / 2 - 569.5, wS) : v.top, wy1 = low ? mix(Math.max(ta, tb), st.packTop + LP / 2 + 569.5, wS) : v.bottom;
  const sm = 1920 / (wx1 - wx0), ky = 804 / (wy1 - wy0) / sm, squash = ky * mix(ALONG, ELONG / (dm.stretch(v.nearY) * Math.sin(v.theta + 0.1477)), low);   // map px per valley px across; ky: the map's scale along the valley against that; a pool of light is squash / ky times as long as wide in the valley (0.1477: half the vertical field of view)
  // the descent: from straight above a light hides its own reflection. The reflection parts from it, and lengthens from nothing, as the camera comes down past 50 degrees
  const refl = Math.min(1, Math.max(0, (Math.cos(v.theta) - COS_REFL) / (Math.cos(THETA_LOW) - COS_REFL)));
  const lw = k => mix(TRAV[k], LOW[k], desc);
  const sFlame = mix(SHARE.core + SHARE.skirt, lw('flame'), low) / (SHARE.core + SHARE.skirt), sPool = mix(SHARE.pool, lw('pool'), low), sWide = mix(SHARE.wide, lw('wide'), low), sStreak = lw('streak') * sstep(0, 0.7, refl);
  const sHalo = mix(SHARE.halo, lw('halo'), low), dPool = mix(D_POOL, mix(TRAV.dPool, LOW.dPool, desc), low), dWide = mix(D_WIDE, mix(TRAV.dWide, LOW.dWide, desc), low), others = sHalo + sPool + sWide + sStreak;   // (the low view keeps the shares it was approved with)
  // 1. how far each light is, and what share of the frame's light a light at that distance gets
  const pw = P_LOW * low; let sw = 0, sg = 0;
  for (let i = 0; i < N; i++) { const d = depthOf(out8[i * 8 + 1]), lv = Math.min(out8[i * 8 + 2], 1); dep[i] = d; if (lv > 0.003 && d > 30) { sw += lv; sg += lv * (pw > 0 ? Math.pow(H0 / d, pw) : 1); } }
  // the plane of focus lies in the middle of the pack until the camera is low; then it settles at FOCUS times the near edge's distance. From high up every light is near that plane and sharp; only as the valley opens out in depth does the near water go soft
  const nearEnd = sig > 0 ? st.packTop + LP : st.packTop, gn = sg > 0 ? sw / sg : 1, trav = low * (1 - desc), dFocus = mix(low ? depthOf(st.markY) : depthOf(st.packTop + LP / 2), FOCUS * depthOf(nearEnd), sstep(0.45, 1, desc)), cocFar = mix(low ? TRAV_COC : COC_FAR, COC_FAR, sstep(0.05, 0.5, desc)), farK = 1 - sstep(0.12, 0.5, desc);
  const farHaze = 0.6 * sstep(0.12, 0.45, desc) * (1 - sstep(0.75, 1, desc));   // (the low view itself keeps the far end it was approved with)
  const sd = sharp.data, dd = disc.data, hd = halo.data, md = mapS.data, wd = mapW.data, kd = streak.data, ed = embers.data;
  let ns = 0, nd = 0, nh = 0, nm = 0, nk = 0, ne = 0;
  lampSum.fill(0); lampCnt.fill(0);
  const wallZ = [2, 3].map(g => dm.wz(river.GATE_Y[g])), wallOn = wallZ.map(z => low > 0 && z > ez + 1 && farK > 0);
  const hidden = (X, hgt, wz) => { for (let g = 0; g < 2; g++) if (wallOn[g] && wz > wallZ[g] + 0.5) { const u = (wallZ[g] - ez) / (wz - ez), hy = ey + (hgt - ey) * u, Xc = -(ex0 + (-X - ex0) * u), G = TRUTH_GATES[g + 1];
    if (hy < WALL_H[g] && Xc > -40 && Xc < 1960 && ((g === 1 && hy > WALL_H[1] - LINTEL) || !G.x0.some((a, k) => Xc > a && Xc < a + G.px[k]))) return true; } return false; };
  let aR = 0, aG = 0, aB = 0;
  for (let i = 0; i < N; i++) {
    const o = i * 8, lvl = out8[o + 2], k = kinds[i], la = lamps[i], d = dep[i];
    lampSum[la] += Math.min(lvl, 1); lampCnt[la]++;
    if (R <= 0 || d < 30) continue;
    let X = out8[o], Y = out8[o + 1];
    if (runU < 1 && !low) { X += ovx[i] * (1 - runU); Y += ovy[i] * (1 - runU); }                 // on the lot: an oval about its lamp's pool
    if (R < 1) { const l = LAMPS[la], px = l.x + cell.px, py = l.y + cell.py; X = px + (X - px) * mix(0.42, 1, R); Y = py + (Y - py) * mix(0.42, 1, R); }   // a pool opening out into its hundred lights
    const wz = dm.wz(Y), sc = H0 / d;                         // sc: screen px per valley px across, at this light
    if (lvl < 1 && !only && !hidden(X, 0, wz)) {                                             // an ember: a grey body where a world went dark
      const q = ne * 8; ed[q] = -X; ed[q + 1] = 0; ed[q + 2] = wz; ed[q + 3] = 3.3 + 1.5 * seeded(i, 3);
      ed[q + 4] = emberC[0]; ed[q + 5] = emberC[1]; ed[q + 6] = emberC[2]; ed[q + 7] = EMBER * (1 - Math.min(lvl, 1)) * R * (0.7 + 0.6 * seeded(i, 1)) * farK; ne++;   // (seen low, the dark upstream is behind the haze, with the door)
    }
    if (lvl <= 0.003) continue;
    const ti = out8[o + 3], wh = out8[o + 4], h = pal.hue[k];
    let r = pal.lamp[0] + (h[0] - pal.lamp[0]) * ti, g = pal.lamp[1] + (h[1] - pal.lamp[1]) * ti, b = pal.lamp[2] + (h[2] - pal.lamp[2]) * ti;
    if (wh > 0) { r += (pal.white[0] - r) * wh; g += (pal.white[1] - g) * wh; b += (pal.white[2] - b) * wh; }
    const fl = z * z * (pw > 0 ? Math.pow(sc, pw) : 1) * gn * (1 - farHaze * (1 - sstep(0, 0.22, (sig > 0 ? Y - st.packTop : st.packTop + LP - Y) / LP)));            // its share of the frame's light: all equal from overhead; on the way down the far end of the pack goes into the haze
    const F = L0 * mix(K_OV, 1, low) * lvl * bri[i] * (1 + 0.13 * Math.sin(flick[i * 2] * t + flick[i * 2 + 1])) * ex * fl * R;   // its whole light in the frame, design px^2
    // the decision light is brighter than the hue it replaces: most of what it adds stays in the flame
    const gW = wh > 0 ? 1 + (DECISION_GAIN * (1 + st.bloom) - 1) * wh : 1, Fo = F / gW * (1 + WHITE_POOL * (gW - 1)), Ff = F * (SHARE.core + SHARE.skirt) * sFlame + (F - Fo) * others;
    aR += F * r; aG += F * g; aB += F * b;
    const hL = LIFT * low, hid = hidden(X, hL, wz), p = cam.project([-X, hL, wz]), pw0 = low > 0 ? cam.project([-X, -hL, wz]) : p, rr2 = ((p[0] - 960) * (p[0] - 960) + (p[1] - 402) * (p[1] - 402)) / (1040 * 1040);
    const coc = Math.max(low * (d < dFocus ? COC_NEAR * (dFocus / d - 1) / (FOCUS - 1) : cocFar * (1 - dFocus / d)), (1 - low) * FALL * rr2 * rr2 * Math.min(1, z)), m = sstep(mix(3, 2, trav), mix(9, 6.5, trav), coc);
    const ds = size[i] * sc;                                            // core diameter on screen
    let q = ns * 8; sd[q] = -X; sd[q + 1] = hL; sd[q + 2] = wz; sd[q + 3] = Math.hypot(ds, 0.6 * coc) / sc; sd[q + 4] = r; sd[q + 5] = g; sd[q + 6] = b; sd[q + 7] = Ff * (1 - m) / (SHARE.core + SHARE.skirt); if (!hid) ns++;
    if (m > 0 && !hid) { const hgt = Math.max(coc, 1.6 * ds); q = nd * 8; dd[q] = p[0]; dd[q + 1] = p[1]; dd[q + 2] = hgt * mix(1, OVAL, low); dd[q + 3] = hgt; dd[q + 4] = r; dd[q + 5] = g; dd[q + 6] = b; dd[q + 7] = Ff * m; nd++; }
    q = nh * 8; hd[q] = -X; hd[q + 1] = hL; hd[q + 2] = wz; hd[q + 3] = (HALO_K * ds + coc) / sc; hd[q + 4] = r; hd[q + 5] = g; hd[q + 6] = b; hd[q + 7] = Fo * sHalo; if (!hid) nh++;
    // its light lying on the water, into the valley map. J: screen px^2 that one valley px^2 covers at this light.
    // It is kept inside its own strand (two kinds of light on one patch of water would make a third colour).
    const rho = Math.hypot(-X - ex0, ey, wz - ez), J = (H0 / rho) * (H0 / rho) * (ey / rho) * dm.stretch(Y), B = Fo / J * sm * sm * squash;
    const Ea = low ? river.edge(Y, k) : E[k], Eb = low ? river.edge(Y, k + 1) : E[k + 1], inK = (m0) => { const a = Ea + m0 - (14 + 5 * trav) * low, c = Eb - m0 + (14 + 5 * trav) * low, mid = (Ea + Eb) / 2; return a < c ? mid + (X - mid) * (c - a) / (Eb - Ea) : mid; };   // (drawn in toward the strand's middle in proportion, not stopped at a line: lights stopped at a line piled their glow into a ridge along the strand's edge)
    q = nm * 8; md[q] = (inK(mix(0.22, 0.24, low) * dPool) - wx0) * sm; md[q + 1] = (Y - wy0) * sm * ky; md[q + 2] = 0; md[q + 3] = squash * sm; md[q + 4] = r; md[q + 5] = g; md[q + 6] = b; md[q + 7] = B;
    wd[q] = (inK(mix(0.20, 0.26, low) * dWide) - wx0) * sm; wd[q + 1] = md[q + 1]; wd[q + 2] = 0; wd[q + 3] = md[q + 3]; wd[q + 4] = r; wd[q + 5] = g; wd[q + 6] = b; wd[q + 7] = B; nm++;
    if (sStreak > 0 && !hid) {                                                  // seen low, the light lies in the water toward the camera
      const len = sc * (62 + 80 * seeded(i, 1)) * (1 + 0.22 * Math.sin(0.7 * flick[i * 2] * t + 2 * flick[i * 2 + 1])) * refl;
      q = nk * 8; kd[q] = pw0[0]; kd[q + 1] = pw0[1]; kd[q + 2] = Math.max(3, 2.9 * ds, 0.7 * coc); kd[q + 3] = Math.max(len, 2); kd[q + 4] = r; kd[q + 5] = g; kd[q + 6] = b; kd[q + 7] = Fo * sStreak; nk++;
    }
  }
  const C = ctx.temp(ctx.W, ctx.H), Hq = ctx.temp(ctx.W / 4, ctx.H / 4), Sh = ctx.temp(ctx.W / 2, ctx.H / 2), Gm = ctx.temp(ctx.W / 2, ctx.H / 2), Gw = ctx.temp(ctx.W / 8, ctx.H / 8);
  ctx.into(C, () => { ctx.clear();
    if (ne) embers.draw(ne, { cam, minPx: 2.5 });
    if (ns) { sharp.draw(ns, { cam, energy: true, minPx: 2, brightMul: SHARE.core }); sharp.draw(ns, { cam, energy: true, minPx: 3, sizeMul: SKIRT_K, brightMul: SHARE.skirt }); }
    disc.draw(nd, ctx.W, ctx.H, 0);
  });
  ctx.into(Hq, () => { ctx.clear(); if (nh) halo.draw(nh, { cam, energy: true, minPx: 3 }); });
  ctx.into(Sh, () => { ctx.clear(); streak.draw(nk, ctx.W, ctx.H, 1); });
  ctx.into(Gm, () => { ctx.clear(); if (nm) mapS.draw(nm, { energy: true, sizeMul: dPool, aspect: 1 / squash, brightMul: sPool }); });
  ctx.into(Gw, () => { ctx.clear(); if (nm) mapW.draw(nm, { energy: true, sizeMul: dWide, aspect: 1 / squash, brightMul: sWide }); });
  const horV = 1 - cam.project([-960, 0, dm.wz(low && desc < 1 ? mix(v.farVis, v.farY, desc) : v.farY)])[1] / 804 + 0.07, Pf = ctx.temp(64, 1);   // the band of the frame where the far end of the water is
  if (low > 0) ctx.pass(profProg, { uH: Hq, uHorV: horV }, { target: Pf });

  // the lot's own light, for the stones that stand on it: every lamp's scatter, in the mean colour of the lamps lit
  let ar = 0, ag = 0, ab = 0;
  if (R < 1) for (const l of LAMPS) { const lv = lampSum[l.lamp] / lampCnt[l.lamp]; if (lv <= 0) continue; const ti = st.tintOf(l.lamp), h = pal.hue[l.kind];
    ar += lv * mix(pal.lamp[0], h[0], ti); ag += lv * mix(pal.lamp[1], h[1], ti); ab += lv * mix(pal.lamp[2], h[2], ti); }
  const dkL = lum([ar, ag, ab]) / LAMPS.length * (1 - R), dusk = pal.lamp.map(c => c * dkL);        // luminance: the share of lamps lit. Without hue: the scatter of a hundred lamps of four kinds is no kind's colour, and a tint of the whole lot would lie on every kerb (measured at 140 s: it pulled orange and amber about 3 degrees further off their tokens)
  if (R < 1) for (const l of LAMPS) { const lv = lampSum[l.lamp] / lampCnt[l.lamp] * lvlPulse(l) * lampB[l.lamp] * M0 * (1 - DUSK_SHARE) / cell.lampMean, ti = st.tintOf(l.lamp), h = pal.hue[l.kind], q = l.lamp * 4;
    lampU[q] = lv * mix(pal.lamp[0], h[0], ti); lampU[q + 1] = lv * mix(pal.lamp[1], h[1], ti); lampU[q + 2] = lv * mix(pal.lamp[2], h[2], ti); lampU[q + 3] = lampS[l.lamp]; }
  if (!only) drawStones(ctx, st, v, cam, low, dm, hidden); else { stoneLayer.clear(); stoneLayer.upload(); }
  const gates = st.gates, whiteNow = Math.max(...st.white), lab = figureX(gates[0]);
  // the bed along the valley, for the shader: left bank, right bank, how pinched it is, the bar's place (512 places down the map's window)
  for (let j = 0; j < BED_N; j++) { const Y = wy0 + (j + 0.5) / BED_N * (wy1 - wy0), o = j * 4;
    if (Y < -30) { bedData[o] = 960; bedData[o + 1] = 960; bedData[o + 2] = 0.35; bedData[o + 3] = 0; }      // above the lot the valley ends: land
    else { bedData[o] = river.edge(Y, 0); bedData[o + 1] = river.edge(Y, 4); bedData[o + 2] = river.pinch(Y) * (Y < river.FLARE[1][1] + 200 ? 0.42 : 1); /* round five: the first narrows, below the lot, has low shoulders: nothing may stand between the lens and the lot at the hand-over */ bedData[o + 3] = river.barX(Y); } }
  const bedIn = [-1e9, 1e9]; for (let j = 0; j < BED_N; j++) { bedIn[0] = Math.max(bedIn[0], bedData[j * 4]); bedIn[1] = Math.min(bedIn[1], bedData[j * 4 + 1]); }   // the innermost banks in the window
  { const gl = ctx.gl; gl.bindTexture(gl.TEXTURE_2D, bedTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, BED_N, 1, 0, gl.RGBA, gl.FLOAT, bedData); gl.bindTexture(gl.TEXTURE_2D, null); }
  const amb = g => { const D = Math.abs(wallZ[g] - dm.wz(st.packTop + LP / 2)), k = WALL_AMB[g] / (D * D + (g ? 9e6 : 1.2e6)) / (L0 * N) * mix(g ? 0.16 : 0.05, 1, sstep(LP + 40, 0, st.packTop + LP - river.GATE_Y[g + 2])); return [aR * k, aG * k, aB * k]; };   // (the glow of the pack coming; none once it has gone by: the face we see is then the dark side)
  const U = { uPaper: paperC, uSteel: steelC, uKp: PAPER_K, uKs: STEEL_K, uGate2: [gates[0].y, gates[0].deep], uGate3: [gates[1].y, gates[1].deep], uPx: 0.7 * v.width / 1920,
    uG2x: gates[0].x0, uG2w: gates[0].px, uG3x: gates[1].x0, uG3w: gates[1].px, uLab: lab, uWin: [wx0, wy0, 1 / (wx1 - wx0), 1 / (wy1 - wy0)], uGm: Gm, uGw: Gw,
    uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uNearY: v.nearY, uZs: zs, uT: t, uFlat: opts.water === false ? 1 : 0, uCen: [v.cx, v.cy],
    uHaze: opts.haze === false ? 0 : st.haze * (1 - low), uShareK: HAZE_K * (SHARE.core + SHARE.skirt + SHARE.halo) / SHARE.wide, uOnly: part >= 0 ? part + 2 : only ? 1 : 0, uLow: low, uFlatG: low ? 0 : 1, uTerrMax: bedData.some((x, j) => j % 4 === 2 && x > 0.02) ? 720 : 165, uTrav: low * (1 - desc), uPmAdd: [aR, aG, aB].map(c => c * HAZE_AMB * (1 - desc) / (L0 * N)), uMistK: MIST_K * trav * sstep(river.ev.run.t0, river.ev.run.t0 + 2.5, t), uPackY: st.packTop + LP / 2, uPackC: [aR, aG, aB].map(c => c / (L0 * N)), uBedIn: bedIn, uLintel: LINTEL, uLandK: mix(1, sstep(river.ev.run.t0 + 0.2, river.ev.run.t0 + 3.2, t), trav), uSig: sig, uYw0: low ? sig * zs * (v.nearY - v.yref) : v.nearY, uBed: bedTex, uGz: wallZ, uGh: WALL_H.map((h, g) => wallOn[g] ? h : 0), uGAmb2: amb(0), uGAmb3: amb(1),
    uSkyK: SKY_K, uAir: mix(low ? 6500 : AIR, AIR, desc), uBankK: BANK_K * mix(0.3, 1, sstep(0.45, 1, low)) * (1 + 0.45 * trav), uWs: mix(1, 2.2, low ? desc : 0), uWhite: whiteNow, uProf: Pf,
    uStone: stoneC.map((c, j) => c * (1 + (WARM_STONE[j] - 1) * st.warm)), uStoneK: STONE_K, uStoneAmb: dusk.map(c => 5 * M0 * c + STONE_FLOOR * mix(2.2, 1, low) * (1 + 1.6 * trav)), uStoneBR: [mix(mix(0.5, 0.10, whiteNow), 0.40, trav), mix(mix(1.1, 1.3, whiteNow), 1.6, trav)],
    uC: C, uH: Hq, uS: Sh, uStones: stoneLayer.tex, uKap: v.kap, uSpan: v.zspan, uLen: v.nearY - v.farY,
    uLotK: 1 - R, uSpillK: cell.spillK, uRoad: cell.road, uPoolC: [cell.px, cell.py], uPoolRef: M0 * st.lightSum * ex * (sPool + sWide), uRefl: refl, uStoneOn: st.stonesLaid >= STONES.groups ? 1 : 0, uBuyLine: buyLineAt(st.white),
    uFig: Type.fade(t, Type.CUE.openings.in, Type.CUE.openings.out).a, uGateK: farK, uLamp: lampU, uDusk: dusk.map(c => c / (1 - R || 1) * M0 * DUSK_SHARE / cell.duskMean), uBakeL: bake.lamp, uBakeD: bake.sky };
  // Rule 4, by measurement: once the lights run the frame is the whole valley, and its mean light is the count.
  // (On the lot the light is the lamps' by construction; after the strike the embers and their grey pools are in the frame too, so the whole lot, seen whole, is measured the same way.)
  const wLot = R <= 0 && t >= river.ev.strike.t0 ? 1 - sstep(0, 0.03, Math.abs(Math.log(z))) : 0;
  const wN = only || opts.norm === false ? 0 : z !== 1 || R < 1 ? wLot : sstep(river.ev.run.t0, river.ev.run.t0 + 2, t), lead = ctx.out;
  if (wN > 0 && st.lightSum > 0) {
    const Fr = ctx.temp(ctx.W, ctx.H), Mn = ctx.temp(480, 201), gl = ctx.gl;
    ctx.pass(comp, U, { target: Fr }); ctx.pass(meanProg, { uTex: Fr }, { target: Mn });
    gl.bindFramebuffer(gl.FRAMEBUFFER, Mn.fbo); gl.readPixels(0, 0, 480, 201, gl.RGBA, gl.FLOAT, meanBuf); gl.bindFramebuffer(gl.FRAMEBUFFER, lead ? lead.fbo : null);
    let e = 0; for (let o = 0; o < meanBuf.length; o += 4) e += meanBuf[o];
    const mean = e / (480 * 201), want = M0 * st.lightSum * ex, gain = Math.min(2.5, Math.max(0.4, want / Math.max(mean, 1e-9)));
    ctx.pass(gainProg, { uTex: Fr, uGain: 1 + (gain - 1) * wN, uVeil: WARM_VEIL.map(c => c * st.warm) });
  } else ctx.pass(comp, U);
  if (R < 1 && !only && t > river.ev.strike.t0) {                    // each dark kerb keeps a grey ember, where its lamp stands
    let n = 0; const ld = lampEmbers.data;
    for (const l of LAMPS) { const dark = 1 - Math.min(1, lampSum[l.lamp] / lampCnt[l.lamp]); if (dark < 0.01) continue;
      ld.set([-(l.x + cell.px), 0, dm.wz(l.y + cell.py), 8, emberC[0], emberC[1], emberC[2], dark * (1 - R) * (l.lit > 0 ? 0.6 : 1)], n * 8); n++; }
    if (n) { lampEmbers.draw(n, { cam, minPx: 3, brightMul: 1.0 }); lampEmbers.draw(n, { cam, minPx: 3, sizeMul: 3.6, brightMul: 0.8 }); }   // an ember and the grey pool it keeps: the dark can be counted
  }
}
// where the four figures of the paper gate stand: on the paper beside each opening (centres, valley px)
const figureX = G => G.x0.map((x, k) => x + G.px[k] / 2);   // round five: each over its own opening
// the blue pulse lifts a lamp above 1: lampSum is capped at 1 a light, so take the lift from one of its lights
const lvlPulse = l => l.kind === 0 && l.lit === 1 ? Math.max(1, out8[l.lamp * 100 * 8 + 2]) : 1;

/* ---------------------------------------------------------------------------------------------------- type */
// Every letter is set by the type kit (src/type/type.js), by its own overlay functions, at its own positions. This
// hook passes only what the kit asks the scene for: the count on this frame, the light of the frame, where the
// paper's plain faces are, where the blue edge is, where the water and the stones are in the low view.
export function type(ctx, g, t, opts) {
  if (opts.type === false) return;
  const st = river.state(t), ev = river.ev, v = st.view, lot = t < ev.run.t0, overhead = v.descent === 0 && v.zoom === 1;
  if (t < ev.open.t0 && (overhead || lot) && Type.counterAt(t)) Type.counter(ctx, g, t, { lit: st.count.lit, of: st.count.of, light: Math.min(1, st.light), ...(t >= ev.contact[3].t1 && { min: 5.0 }) });   // in the dark below the door it stands just over the floor of ruling 17 (measured at dailies: 4.5 to 1, on the floor, at the kit's 4.5) and no brighter
  if (st.you.a > 0) {                                                               // the thin ink frame round your kerb (S04.3, events.json your-kerb): the cell the lift rose from
    const k = 1920 / v.width, y = st.you, x0 = (y.x - (v.cx - v.width / 2)) * k, y0 = (y.y - v.top) * k;
    g.save(); g.globalAlpha = y.a; g.strokeStyle = Type.C.ink; g.lineWidth = 2; g.strokeRect(Math.round(x0) + 3, Math.round(y0) + 3, Math.round(y.w * k) - 6, Math.round(y.h * k) - 6); g.restore();
  }
  if (lot) {                                                                        // the kit's lanes are centred on the lot's row lines; the kerb cell's dark lies LOT_DY above them (its pool is at the top of the cell)
    const G = Type.GRID, S = Type.SIZE;
    Type.groupLabels(ctx, g, t, { yCount: Math.round(G.row + 26) + LOT_DY, yName: Math.round(4 * G.row - 9) + LOT_DY });
    StoneType.stoneTags(ctx, g, t);                                 // the two lines' tags (D3-5), a line above the counter
    Type.rule(ctx, g, t, { y: [2, 3].map(r => Type.midBaseline(S.line, r * G.row) + LOT_DY) });
    Type.plate(ctx, g, t, { x: PLATE_X, y: Math.round(G.row - 6) + LOT_DY + PLATE_DY, halo: 1 });   // (the road between the cars is lit now: the figures stand on the kit's full halo)
  }
  const tcam = v.low ? ctx.math.camera({ eye: v.eye, target: v.target, up: v.up, focal: v.focal, near: 20, far: 1e6 }) : null, tdm = v.low ? depthMap(v) : null;
  const O = Type.CUE.openings, oIn = Math.min(...(O.ins || [O.in]));
  if (t >= oIn && t < O.out && tcam) {                                          // the figures on the paper beside each opening, in the strand's hue: they stand on the wall's face and come with it
    const G = st.gates[0], P4 = figureX(G).map(x => tcam.project([-x, WALL_H[0], tdm.wz(G.y)]));
    Type.openingFigures(ctx, g, t, { x: P4.map(p => Math.round(p[0])), y: P4.map(p => Math.round(p[1] - 14)), light: st.light, halo: 0.9 });
  }
  // the two readouts ride the blue edge on the marked near row (y 670), where one valley px is one design px: 30 to 46 as the bed opens below the paper, 46 to 11 below the door
  if (v.low && v.descent === 0) { const E = st.edges; const eX = 960 + (st.blueEdge - v.cx) * v.markScale;
    const val = Type.readout(ctx, g, t, { share: st.blueEdge / 1920, edgeX: eX, y: MARK_Y + 26, light: st.light, halo: 1, min: 6.2 });
    if (val !== null) { const c = [Type.CUE.readout, Type.CUE.readout2].find(c => t >= c.in && t < c.out), f = Type.fade(t, c.in, c.out);   // a hairline from the figure up to the blue edge it reads, on the marked row
      g.save(); g.globalAlpha = 0.85 * f.a; g.fillStyle = Type.C.hue[0]; g.fillRect(Math.round(eX) - 1, MARK_Y - 22, 2, 62); g.fillRect(Math.round(eX) - 1, MARK_Y + 38, 13, 2); g.restore(); } }
  if (v.descent === 1) {
    const sAt = y => (y - HORIZON_Y) / (804 - HORIZON_Y);                           // how far down the water a screen row is: 1 at the near edge
    Type.oneHalf(ctx, g, t, { y0: Math.round(HORIZON_Y + 60) });
    const xV = Math.round(960 + (STONES.x - 960) * sAt(Type.GRID.foot)) + 22;
    Type.verdict(ctx, g, t, { x: xV });
    StoneType.verdictTags(ctx, g, t, { x: [xV] });      // the action beside the one figure (D3-5; nothing at the buy line: the director's ruling)
    if (Type.strandCaptions) { const yc = Type.GRID.foot - 72, k = sAt(yc - 10), E = st.edges;                   // the three kinds of wrong, named again on their strands as each walk-away is said (ruling 33a)
      Type.strandCaptions(ctx, g, t, { x: [1, 2, 3].map(j => Math.round(960 + ((E[j] + E[j + 1]) / 2 - 960) * k)), y: yc }); }
  }
}
