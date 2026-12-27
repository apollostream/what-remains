// world.js : the kerb world. One library for every shot at the kerb (S01, S02, S03, S04, S10, S11).
// How to use it is in README.md beside this file. In short:
//   const world = await createWorld(ctx[, { prop }]);           // in a scene's init
//   world.draw(ctx, { cam, rig, t, quality, seed, figures, prop });   // in draw: scene-linear light into the current target
//   world.flare(ctx, { cam, rig });                              // LOW_SUN only (ruling 14): what the lens does with the sun
// The picture is a sum of samples: each pass draws the whole frame once with its own sub-pixel, lens, sun and
// reflection sample, so quality is a number of passes. Sample patterns are fixed per pixel and per seed: with
// the same seed the picture is still (Shot K); a moving shot passes its frame number as the seed.
import { WORLD_GLSL, PROFILE_GLSL } from './glsl.js';
import { makeRigs, mixRig, dirFrom } from './rigs.js';
import { CAR, PROFILE, PROF_BOX, CELL } from './dims.js';
import { makeBonnet } from './bonnet.js';

export const KIT = [18, 25, 35, 50, 85, 100, 135];           // the lens kit (cinematography bible): no other focal length

// samples: passes. steps: march limits. scale: internal size (1 = full). Costs are in README.md.
export const QUALITY = {
  hero:     { samples: 40, steps: 160, shadow: 64, haze: 40, refl: 96, scale: 1 },     // Shot K only
  close:    { samples: 24, steps: 130, shadow: 48, haze: 16, refl: 64, scale: 1 },     // shallow focus: a wide lens disc needs the samples
  standard: { samples: 8,  steps: 110, shadow: 36, haze: 16, refl: 56, scale: 1 },     // every other kerb shot
  preview:  { samples: 8,  steps: 110, shadow: 36, haze: 8,  refl: 40, scale: 0.5 },   // judging light and framing
  draft:    { samples: 2,  steps: 80,  shadow: 20, haze: 8,  refl: 32, scale: 0.5 },   // blocking
};

// Shot K: three-quarter front from the road, 0.75 m up (ruling 13), 35 mm at f/2.8, tilted up two degrees so that
// the lantern is in the frame. Locked.
export const SHOT_K = { eye: [10.64, 0.75, 11.41], target: [-1.1, 1.30, -0.95], focal: 35, fstop: 2.8, focusAt: [0.6, 0.7, 0.5] };

export async function createWorld(ctx, { prop = null } = {}) {
  const ext = [Math.max(...PROFILE.map(p => p[0])) - Math.min(...PROFILE.map(p => p[0])), Math.max(...PROFILE.map(p => p[1]))];
  if (Math.abs(ext[0] / CAR.L - 1) > 0.01 || Math.abs(ext[1] / CAR.H - 1) > 0.01) throw new Error('car profile does not match its proportions: ' + ext);
  const tokens = await (await fetch(new URL('../tokens.json', import.meta.url))).json();
  const rigs = makeRigs(tokens, ctx.colour.hexLin);
  const prog = ctx.shader(WORLD_GLSL(ctx.NOISE, prop));
  let visProg = null, flareProg = null, visTex = null;         // compiled on the first flare
  const profTex = ctx.target(PROF_BOX.w, PROF_BOX.h);                  // the car's side elevation as a distance field, drawn once
  ctx.pass(ctx.shader(PROFILE_GLSL), {}, { target: profTex });
  const { camera, v3 } = ctx.math;
  const bonnet = makeBonnet();

  // ---- the lens
  // camera({eye, target, focal, fstop, focusAt, up}): a kit lens. focusAt: a point (default: the target) or a distance
  // in metres along the axis. Returns the engine's camera plus focus (m), aperture (pupil radius, m), fstop, focal.
  function makeCamera({ eye, target, focal = 50, fstop = 2.8, focusAt = null, up }) {
    if (!KIT.includes(focal)) throw new Error('not a kit lens: ' + focal);
    const cam = camera({ eye, target, focal, up });
    cam.focal = focal; cam.target = target;
    return focus(cam, focusAt ?? target, fstop);
  }
  // focus(cam, at, fstop): the same camera focused elsewhere (a new object; cam is not changed). at: point or metres.
  function focus(cam, at, fstop = cam.fstop) {
    const dist = typeof at === 'number' ? at : v3.dot(v3.sub(at, cam.eye), cam.fwd);
    return { ...cam, focus: Math.max(dist, 0.05), fstop, aperture: cam.focal / 1000 / fstop / 2 };
  }
  // coc(cam, at): diameter in design pixels of the blur disc of a point (or of a distance along the axis).
  function coc(cam, at) {
    const d = typeof at === 'number' ? at : v3.dot(v3.sub(at, cam.eye), cam.fwd);
    return 2 * cam.aperture * Math.abs(d - cam.focus) / Math.max(d, 1e-3) * cam.focalPx / cam.focus;
  }
  // sharp(cam, px = 2): [near, far] in metres along the axis between which the blur disc is under px pixels.
  function sharp(cam, px = 2) {
    const k = px * cam.focus / (2 * cam.aperture * cam.focalPx);
    return [cam.focus / (1 + k), k >= 1 ? Infinity : cam.focus / (1 - k)];
  }

  const NOFIG = [0, 0, 0, 0];
  const figA = f => f ? [f.at[0], f.at[1], (f.facing ?? 0) * Math.PI / 180, f.height ?? 1.75] : NOFIG;
  const figB = f => f ? [(f.arm ?? 0) + (f.left ? 2 : 0), (f.armTo ?? 0) * Math.PI / 180, f.lean ?? 0, f.stride ?? 0] : NOFIG;
  function uniforms(cam, rig, t, q, seed, figures, propU, debug, top) {
    return {
      uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uFocus: cam.focus ?? 15, uAperture: cam.aperture ?? 0,
      uT: t, uSeed: seed, uSteps: q.steps, uShadowSteps: q.shadow, uHazeSteps: q.haze, uReflSteps: q.refl, uInvSamples: 1 / q.samples,
      uSkyZen: rig.skyZen, uSkyHor: rig.skyHor, uSkyGlow: rig.skyGlow, uGlowDir: rig.glowDir, uSunDir: rig.sunDir, uSunCol: rig.sunCol,
      uSunSize: rig.sunSize, uBounce: rig.bounce, uSkyline: rig.skyline, uTrees: rig.trees, uDapple: rig.dapple, uDappleShift: rig.dappleShift, uAureole: rig.aureole,
      uLampCol: rig.lampCol, uLampCone: rig.lampCone, uLampSpill: rig.lampSpill, uLampHead: rig.lampHead, uLampGlare: rig.lampGlare, uGlow: rig.glow,
      uFog: rig.fog, uHaze: rig.haze, uWet: rig.wet, uCarLamp: rig.carLamp, uCarFlag: rig.carFlag, uNear: rig.near, uDebug: debug, uTop: top, uProf: profTex,
      uCarGlare: rig.carGlare ?? 1, uPool: rig.pool ?? 0, uStreak: rig.streak ?? 1, uStreet: rig.street ?? 0, uWorn: rig.worn ?? 0, uSheen: rig.sheen ?? 0, uWisp: rig.wisp ?? 0,
      uFigA0: figA(figures[0]), uFigB0: figB(figures[0]), uFigA1: figA(figures[1]), uFigB1: figB(figures[1]),
      uPropC: prop ? (propU.box || prop.box).c : [0, -9, 0], uPropH: prop ? (propU.box || prop.box).h : [0, 0, 0],
      ...propU,
    };
  }

  // draw(ctx, {cam, rig, t, quality, seed, figures, prop, debug, top}): the world, as scene-linear light, added into
  // the current target (which the engine has cleared).
  //   figures: up to two { at: [x, z], facing (degrees, 0 = toward the car's nose, 90 = toward the road), height (m),
  //            arm (0 hanging .. 1 level), armTo (degrees round from that arm's side to its front), left (true: the
  //            other arm is the one that rises), lean, stride (m: the feet apart along its front; negative swaps them) }.
  //            In the shader's terms facing f puts its front along (-sin f, 0, cos f): 0 looks at the road, -90 at the nose.
  //            They are never seen: they only shade the sun and the lamp.
  //   prop: values for the prop's own uniforms, and box {c, h} if it has moved.
  //   figureMotion: s => figures, for figures that move: each pass shades with the figures of its own instant (s as for motion),
  //            so a walking shadow is blurred along its way. Give figures as well.
  //   motion: s => cam, for a moving camera. s runs from -0.5 to 0.5 across the open shutter; each pass is drawn
  //            through the camera of its own instant, so the frame is motion blurred at no cost (a 180 degree
  //            shutter is the camera at t + s / 48). Give cam as well: it is the camera at the frame time.
  function draw(ctx, { cam, rig = rigs.DUSK, t = 0, quality = QUALITY.standard, debug = 0, top = 0, seed = 0, figures = [], prop: propU = {}, motion = null, figureMotion = null }) {
    const q = typeof quality === 'string' ? QUALITY[quality] : quality;
    const full = (q.scale ?? 1) === 1, tgt = full ? ctx.out : ctx.temp(Math.round(ctx.W * q.scale), Math.round(ctx.H * q.scale));
    const u = uniforms(cam, rig, t, q, seed, figures, propU, debug, top);
    if (!full) ctx.clear([0, 0, 0, 0], tgt);
    for (let k = 0; k < q.samples; k++) {
      if (figureMotion) { const fg = figureMotion((k + 0.5) / q.samples - 0.5); u.uFigA0 = figA(fg[0]); u.uFigB0 = figB(fg[0]); u.uFigA1 = figA(fg[1]); u.uFigB1 = figB(fg[1]); }
      if (motion) { const c = motion((k + 0.5) / q.samples - 0.5); u.uEye = c.eye; u.uRight = c.right; u.uUp = c.up; u.uFwd = c.fwd; u.uTan = c.tan; u.uFocus = c.focus ?? 15; u.uAperture = c.aperture ?? 0; }
      u.uSample = k; ctx.pass(prog, u, { target: tgt, blend: 'add' });
    }
    if (!full) ctx.blit(tgt.tex, { blend: 'add' });
  }

  // flare(ctx, {cam, rig, t, amount, figures, prop}): what the lens does with the low sun, added over the picture. Call
  // after draw. The sun's place and how much of its disc the lens can see past the car, the trees and any figure
  // are computed, not painted. A veil when the sun is just out of frame; a core, a star and ghosts when it is in.
  // LOW_SUN only (ruling 14). Costs one full-screen pass and one pixel.
  function flare(ctx, { cam, rig = rigs.LOW_SUN, t = 0, amount = 1, figures = [], prop: propU = {} }) {
    const cosA = v3.dot(cam.fwd, rig.sunDir), lum = 0.2126 * rig.sunCol[0] + 0.7152 * rig.sunCol[1] + 0.0722 * rig.sunCol[2];
    if (lum <= 0 || amount <= 0 || cosA < 0.25) return;                // the sun is behind the lens, or there is none
    if (!flareProg) {
      visProg = ctx.shader(WORLD_GLSL(ctx.NOISE, prop, 'sunvis'));
      visTex = ctx.target(1, 1, { nearest: true });
      flareProg = ctx.shader(FLARE_GLSL);
    }
    ctx.pass(visProg, uniforms(cam, rig, t, QUALITY.standard, 0, figures, propU, 0, 0), { target: visTex });
    const sx = v3.dot(rig.sunDir, cam.right) / cosA / cam.tan[0], sy = v3.dot(rig.sunDir, cam.up) / cosA / cam.tan[1];   // the sun in the frame: -1..1 is inside
    ctx.pass(flareProg, { uVis: visTex, uSun: [sx, sy], uCos: cosA, uSunCol: rig.sunCol, uAmount: amount, uTanX: cam.tan[0] }, { blend: 'add' });
  }

  // ---- the kerb from straight above (the lot of S04)
  // A view straight down on one cell from `height` metres. Drawn into a target of 96 : 160.8 it frames the cell
  // exactly; pass halfW, halfH (metres) for another frame. It is a drawing-board view (a bake), not a lens of the kit.
  function cellCamera({ height = 300, halfW = CELL.w / 2, halfH = CELL.h / 2, centre = [CELL.cx, CELL.cz] } = {}) {
    return { eye: [centre[0], height, centre[1]], fwd: [0, -1, 0], right: [0, 0, -1], up: [-1, 0, 0], tan: [halfW / height, halfH / height], focus: height, aperture: 0 };
  }
  // bakeCell(ctx) -> { sky, lamp, w, h }: the cell drawn once into two textures, because light adds:
  //   sky  = everything the dusk does (lamp off);   lamp = everything a white lamp of luminance 1 x DUSK does (sky off).
  // drawCell lays them into a rectangle: sky * skyMul + lamp * lampMul. A hundred cells are two hundred blits.
  // It is a plan, not a photograph (top: 1): no lamp post or lantern is drawn, the hedge is left out so the pool is
  // one disc, and the pavement is toned down to the road. The outer `fade` of each layer goes to one common value
  // (the lamp layer to nothing), so cells laid side by side show no seam.
  // Call in a scene's init (it depends on nothing but constants). scale: texture pixels per lot pixel.
  // The light of the plan: an even dome (from above there is no street and no west), no haze, and a lantern
  // whose pool has a core and falls away to nothing inside the cell. The plan keeps the lantern at 5 m (dims.js
  // LAMP.planY) and the unflagged paint, so the cell is what it was before Shot K was recomposed.
  function lotRig() {
    const D = rigs.DUSK, even = D.skyGlow.map(x => x * 0.26);
    return { ...D, near: 0, haze: 0, fog: 0, glow: 0, lampGlare: 0, carFlag: 1, glowDir: [0, 0, 1], skyZen: even, skyHor: even, skyGlow: [0, 0, 0], lampSpill: 0, lampCone: [Math.cos(37 * Math.PI / 180), 1.0] };
  }
  function bakeCell(ctx, { scale = 4, quality = 'standard', t = 0, fade = 0.10 } = {}) {
    const w = Math.round(CELL.pxW * scale), h = Math.round(CELL.pxH * scale), cam = cellCamera();
    const D = rigs.DUSK, lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], L = lum(D.lampCol);
    const sky = ctx.target(w, h), lamp = ctx.target(w, h), raw = ctx.target(w, h);
    const lot = lotRig();          // from above there is no street: the dome is even
    const edge = ctx.shader(`uniform sampler2D uTex; uniform float uFade, uKeep;
      void main(){
        vec3 m = vec3(0.0);
        for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) m += textureLod(uTex, (vec2(float(i), float(j)) + 0.5) / 8.0, 0.0).rgb / 64.0;
        vec2 d = min(vUv, 1.0 - vUv) * vec2(1.0, uRes.y / uRes.x);
        float k = smoothstep(0.0, uFade, min(d.x, d.y));
        o = vec4(mix(m * uKeep, texture(uTex, vUv).rgb, k), 1.0);
      }`);
    ctx.into(raw, () => { ctx.clear(); draw(ctx, { cam, rig: { ...lot, lampCol: [0, 0, 0] }, t, quality, top: 1 }); });
    ctx.pass(edge, { uTex: raw, uFade: fade, uKeep: 1 }, { target: sky });
    ctx.into(raw, () => { ctx.clear(); draw(ctx, { cam, rig: { ...lot, skyZen: [0, 0, 0], skyHor: [0, 0, 0], skyGlow: [0, 0, 0], lampCol: [L, L, L] }, t, quality, top: 1 }); });
    ctx.pass(edge, { uTex: raw, uFade: fade, uKeep: 0 }, { target: lamp });
    return { sky, lamp, w, h };
  }
  // rect: [x, y, w, h] in design pixels (keep x and w whole: blit edges are not antialiased).
  // lampMul: [r, g, b] scene-linear, [1, 1, 1] is the white lamp of Shot K at luminance; [0, 0, 0] is a lamp that is out.
  function drawCell(ctx, bake, rect, { lampMul = lampUnit, skyMul = 1 } = {}) {
    if (skyMul > 0) ctx.blit(bake.sky.tex, { rect, mul: [skyMul, skyMul, skyMul, 1], blend: 'add' });
    if (lampMul[0] + lampMul[1] + lampMul[2] > 0) ctx.blit(bake.lamp.tex, { rect, mul: [lampMul[0], lampMul[1], lampMul[2], 1], blend: 'add' });
  }
  const lampUnit = (() => { const c = rigs.DUSK.lampCol, y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map(x => x / y); })();

  return { draw, flare, rigs, mixRig, dirFrom, QUALITY, KIT, CELL, CAR, lampUnit, bonnet,
    camera: makeCamera, focus, coc, sharp,
    cameras: { shotK: () => makeCamera(SHOT_K), cell: cellCamera, ...Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, () => makeCamera(v)])),
      ...Object.fromEntries(Object.entries(bonnet.views).map(([k, v]) => ['bonnet' + k[0].toUpperCase() + k.slice(1), () => makeCamera(v)])) },
    lotRig, bakeCell, drawCell };
}

// The four looks at the car that LOW_SUN was lit for (ruling 14). Starting points for the S02 cameras.
export const VIEWS = {
  threeQuarter: { eye: [19.9, 0.95, 16.5], target: [0.1, 0.68, 0.0], focal: 135, fstop: 2.0, focusAt: [1.3, 0.7, 0.8] },      // three-quarter front, the sun 65 degrees off the lens
  lowCorner:    { eye: [4.55, 0.32, 2.05], target: [1.55, 0.62, 0.35], focal: 35, fstop: 2.0, focusAt: [1.95, 0.66, 0.62] }, // low at the front corner, looking up the wing
  flank:        { eye: [9.9, 1.02, 9.2], target: [0.05, 0.84, 0.9], focal: 135, fstop: 2.8, focusAt: [0.4, 0.85, 0.9] },      // along the flank: the doors, the shoulder and the sun lying along it
  wheel:        { eye: [2.95, 0.42, 2.55], target: [1.20, 0.36, 0.86], focal: 85, fstop: 2.8, focusAt: [1.24, 0.31, 0.86] },  // a wheel and its arch
};

// What the lens does with the sun. uSun: the sun in the frame (-1..1 inside it). No blur of the picture is taken.
const FLARE_GLSL = `
uniform sampler2D uVis; uniform vec2 uSun; uniform float uCos, uAmount, uTanX; uniform vec3 uSunCol;
float disc(vec2 p, vec2 c, float r, float soft){ return smoothstep(r, r * (1.0 - soft), length(p - c)); }
void main(){
  float vis = texture(uVis, vec2(0.5)).r;
  vec2 p = (vUv * 2.0 - 1.0) * vec2(1.0, uRes.y / uRes.x), s = uSun * vec2(1.0, uRes.y / uRes.x);    // x: -1..1 across the frame
  float d = length(p - s), off = max(length(uSun) - 1.0, 0.0);                                        // off: how far out of frame the sun is
  vec3 warm = uSunCol / max(dot(uSunCol, vec3(0.2126, 0.7152, 0.0722)), 1e-6);
  // the veil: light scattered inside the lens, strongest on the sun's side, and dying as the sun leaves the frame
  float veil = 0.010 * exp(-off * 0.9) * exp(-d * 0.75) + 0.0025 * exp(-off * 0.5);
  // the core and its glow, round the sun itself
  float core = 0.9 * exp(-d * d / 0.0009) + 0.16 * exp(-d / 0.06) + 0.035 * exp(-d / 0.28);
  // a star of the iris: nine blades give eighteen points, thin and long
  float a = atan(p.y - s.y, p.x - s.x), star = pow(abs(cos(a * 9.0)), 60.0) * 0.05 * exp(-d / 0.35) + pow(abs(cos(a * 9.0 + 0.6)), 200.0) * 0.03 * exp(-d / 0.6);
  // ghosts along the line through the middle of the frame: images of the iris, faint, in the sun's own warmth
  vec3 gh = vec3(0.0);
  gh += vec3(1.00, 0.92, 0.86) * 0.022 * disc(p, s * -0.35, 0.070, 0.25);
  gh += vec3(1.00, 0.86, 0.80) * 0.030 * disc(p, s * -0.62, 0.028, 0.5);
  gh += vec3(0.96, 0.92, 0.90) * 0.014 * disc(p, s * -1.05, 0.130, 0.12) * (1.0 - 0.7 * disc(p, s * -1.05, 0.105, 0.2));
  gh += vec3(1.00, 0.90, 0.82) * 0.018 * disc(p, s * 0.45, 0.045, 0.6);
  vec3 c = warm * veil + (warm * (core + star) + gh) * exp(-off * 2.2);
  o = vec4(c * vis * uAmount * dot(uSunCol, vec3(0.2126, 0.7152, 0.0722)), 0.0);
}`;
