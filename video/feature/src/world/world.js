// world.js : the kerb world. One library for every shot at the kerb (S01, S02, S03, S04, S10, S11).
//   const world = await createWorld(ctx);                     // in a scene's init
//   world.draw(ctx, { cam, rig, t, quality });                // in draw: scene-linear light into the current target
//   world.rigs.DUSK | NIGHT | LOW_SUN | NEUTRAL, world.mixRig(a, b, u), world.cameras.shotK(), world.QUALITY.hero
// The picture is a sum of samples: each pass draws the whole frame once with its own sub-pixel, lens and
// reflection sample, so quality is a number of passes. Sample patterns are fixed per pixel and do not depend on
// time: at any quality the picture is still, and only the haze moves.
import { WORLD_GLSL, PROFILE_GLSL } from './glsl.js';
import { makeRigs, mixRig } from './rigs.js';
import { CAR, PROFILE, PROF_BOX, CELL } from './dims.js';

export const KIT = [18, 25, 35, 50, 85, 100, 135];           // the lens kit (cinematography bible): no other focal length

// samples: passes. steps: march limits. scale: internal size (1 = full). Measured at 1920 by 804 on the shared
// machine (load 2 to 4): hero 19 to 22 s a frame (16 s when the machine is quiet), standard 2.3 s, a hundred baked cells 0.05 s.
export const QUALITY = {
  hero:     { samples: 40, steps: 160, shadow: 64, haze: 40, refl: 96, scale: 1 },     // Shot K only
  standard: { samples: 8,  steps: 110, shadow: 36, haze: 16, refl: 56, scale: 1 },     // every other kerb shot
  draft:    { samples: 2,  steps: 80,  shadow: 20, haze: 8,  refl: 32, scale: 0.5 },   // looking, not delivering
};

// Shot K: three-quarter front from the road, a little under eye height, 50 mm at f/2.8, locked.
export const SHOT_K = { eye: [10.64, 0.75, 11.41], target: [-1.1, 0.75, -0.95], focal: 50, fstop: 2.8, focusAt: [0.6, 0.7, 0.5] };

export async function createWorld(ctx) {
  const ext = [Math.max(...PROFILE.map(p => p[0])) - Math.min(...PROFILE.map(p => p[0])), Math.max(...PROFILE.map(p => p[1]))];
  if (Math.abs(ext[0] / CAR.L - 1) > 0.01 || Math.abs(ext[1] / CAR.H - 1) > 0.01) throw new Error('car profile does not match its proportions: ' + ext);
  const tokens = await (await fetch(new URL('../tokens.json', import.meta.url))).json();
  const rigs = makeRigs(tokens, ctx.colour.hexLin);
  const prog = ctx.shader(WORLD_GLSL(ctx.NOISE));
  const profTex = ctx.target(PROF_BOX.w, PROF_BOX.h);                  // the car's side elevation as a distance field, drawn once
  ctx.pass(ctx.shader(PROFILE_GLSL), {}, { target: profTex });
  const { camera, v3 } = ctx.math;

  function makeCamera({ eye, target, focal = 50, fstop = 2.8, focusAt = null, up }) {
    if (!KIT.includes(focal)) throw new Error('not a kit lens: ' + focal);
    const cam = camera({ eye, target, focal, up });
    cam.focus = v3.dot(v3.sub(focusAt || target, eye), cam.fwd);       // metres along the axis
    cam.aperture = focal / 1000 / fstop / 2;                           // radius of the entrance pupil, metres
    return cam;
  }

  function draw(ctx, { cam, rig = rigs.DUSK, t = 0, quality = QUALITY.standard, debug = 0, top = 0, seed = 0 }) {
    const q = typeof quality === 'string' ? QUALITY[quality] : quality;
    const full = q.scale === 1, tgt = full ? ctx.out : ctx.temp(Math.round(ctx.W * q.scale), Math.round(ctx.H * q.scale));
    const u = {
      uEye: cam.eye, uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uFocus: cam.focus ?? 15, uAperture: cam.aperture ?? 0,
      uT: t, uSeed: seed, uSteps: q.steps, uShadowSteps: q.shadow, uHazeSteps: q.haze, uReflSteps: q.refl, uInvSamples: 1 / q.samples,
      uSkyZen: rig.skyZen, uSkyHor: rig.skyHor, uSkyGlow: rig.skyGlow, uGlowDir: rig.glowDir, uSunDir: rig.sunDir, uSunCol: rig.sunCol,
      uLampCol: rig.lampCol, uLampCone: rig.lampCone, uLampSpill: rig.lampSpill, uFog: rig.fog, uHaze: rig.haze, uWet: rig.wet, uCarLamp: rig.carLamp, uNear: rig.near, uDebug: debug, uTop: top, uProf: profTex,
    };
    if (!full) ctx.clear([0, 0, 0, 0], tgt);
    for (let k = 0; k < q.samples; k++) { u.uSample = k; ctx.pass(prog, u, { target: tgt, blend: 'add' }); }
    if (!full) ctx.blit(tgt.tex, { blend: 'add' });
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
  // whose pool has a core and falls away to nothing inside the cell.
  function lotRig() {
    const D = rigs.DUSK, even = D.skyGlow.map(x => x * 0.26);
    return { ...D, near: 0, haze: 0, fog: 0, glowDir: [0, 0, 1], skyZen: even, skyHor: even, skyGlow: [0, 0, 0], lampSpill: 0, lampCone: [Math.cos(37 * Math.PI / 180), 1.0] };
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

  return { draw, rigs, mixRig, QUALITY, KIT, CELL, lampUnit, camera: makeCamera, cameras: { shotK: () => makeCamera(SHOT_K), cell: cellCamera }, lotRig,
    bakeCell, drawCell };
}
