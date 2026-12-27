# The kerb world

One car, one kerb, one street lamp, a hedge, a wet or dry road, a sky. Every shot at the kerb (S01, S02, S03's
rewind, the lot of S04, the tiles of S10, S11) draws this one world, so the car is the same car in every one of
them. The owner is the kerb lead. Shot teams import it read-only; if you need something changed here, say so.

```text
src/world/world.js    createWorld: draw, flare, cameras, focus, rigs, the lot bake      (the API: read this file's comments)
src/world/rigs.js     the lighting setups: DUSK, NIGHT, LOW_SUN, NEUTRAL, and the two table rigs
src/world/bonnet.js   the bonnet set: where the paint is, where the camera stands, a worked prop
src/world/dims.js     every length, in metres
src/world/glsl.js     the shader: car, street, light
src/scenes/kerb.js    the worked example of everything below; shotK.js is Shot K; kerbCell.js is the old plan of the lot (unused)
```

Look at anything with `kerb.js` before writing a shot:

```bash
node tools/still.cjs --scene kerb --t 0 --opts '{"rig":"LOW_SUN","view":"threeQuarter","flare":1,"quality":"preview"}'
node tools/still.cjs --scene kerb --t 0 --opts '{"rig":"LOW_SUN_TABLE","view":"bonnetTable","prop":true,"flare":1}'
```

## 1. Axes and the car

Metres. The car stands at the origin with its nose toward **+x**; **y** is up; the road and (usually) the camera
are on **+z**; the kerb face is at z = -1.15 and the pavement, the lamp post and the hedge are beyond it.
The car does not move and cannot be placed: the street is built round it. To "place the car" in a frame, place the
camera. The car is 4.09 long, 1.77 wide, 1.43 high; wheels are 0.62 across with centres at x = +1.24 and -1.30,
z = ±0.735. The bonnet runs from the cowl (x 1.0) to the nose (x 1.9), about 0.81 to 0.92 high. The lantern is at
(-6.5, 4.2, -0.75). `world.CAR` and `dims.js` have the rest.

Compass used by the rigs and by `world.dirFrom(azimuth, elevation)`: azimuth in degrees from the nose (+x) round
toward the road (+z). 0 is dead ahead of the car, 90 is square to the road-side flank, 180 is behind the tail.

## 2. A shot, in full

```js
import { createWorld } from '../world/world.js';
export const id = 's02a'; export const duration = 6.5;
let world;
export async function init(ctx) { world = await createWorld(ctx); }
export function draw(ctx, t, opts) {
  const u = ctx.ease.glide(ctx.ease.span(t, 0, 6.5));
  const cam = world.camera({ eye: [12.5 - 1.5 * u, 0.9, 10.3 + 1.2 * u], target: [0.2, 0.7, 0], focal: 85, fstop: 2.8, focusAt: [1.3, 0.7, 0.8] });
  world.draw(ctx, { cam, rig: world.rigs.LOW_SUN, t, quality: 'standard', seed: Math.round(t * 24) });
  world.flare(ctx, { cam, rig: world.rigs.LOW_SUN, t });
}
```

`world.draw` adds scene-linear light into the current target. It does not grade, bloom or grain: exposure, bloom
and halation are the shot's `opts.look` in the timeline (ENGINE.md section 6).

## 3. Rigs

A rig is light only: `world.rigs.DUSK | NIGHT | LOW_SUN | NEUTRAL | LOW_SUN_TABLE | NEUTRAL_TABLE`.
`world.mixRig(a, b, u)` goes from one to another in linear light (S01's drift from dusk to low sun, S11's close).
A rig is a plain object: `{ ...world.rigs.LOW_SUN, dappleShift: 3 }` is a rig.

| Rig | What it is |
|---|---|
| `DUSK` | Shot K. One neutral lantern, its beam, its halo and its long image in the wet road; a trace of dusk behind the camera. The lantern's skirt is flagged off the paint (`carFlag`), so the car keeps a thin line of the lantern along its roof and no lit roof (ruling 13). |
| `NIGHT` | S11: the sky closed, the beam drawn in, the car out of all light (`carLamp: 0`, a declared cheat). |
| `LOW_SUN` | The first telling (ruling 14). The sun 9 degrees up at azimuth 140: over the road and behind the car's tail. From a three-quarter front view on the road side it is 65 degrees off the lens: the flank is raked, the sun lies along its shoulder as a hot band, the face is in open shade, shadows go long toward the kerb and the hedge. Two colours (ruling 24): a peach-rose key from the token, and a dome that is a grey leaning cool, so open shade, shadows and the sky away from the sun are cool-neutral and only the sky beside the sun keeps a pale warmth; a little warm bounce from the road; a soft line of gardens across the road that the lacquer mirrors; trees beyond the field. The sun comes through unseen trees (`dapple`): long soft shadows lie across the road and move a little. Dry road with a few puddles. |
| `NEUTRAL` | The same sun without its colour or its trees' shadows: the regraded reuses (S05, S07, S08) and the keys of S10. |
| `GOLDEN` | The wide shots of the first telling after dailies (`kA_open`, `kA_shadows`). LOW_SUN's sun (azimuth 140, 9 degrees) with a peach key (OKLCH hue 40, not LOW_SUN's rose), a cooler dome half as strong (a shadow on level ground is a third of the light beside it), a sky that is warm along the horizon on the sun's side and cool and deeper above, the road still wet, and the opt-in fields below all on. LOW_SUN itself is unchanged. |
| `LOW_SUN_TABLE`, `NEUTRAL_TABLE` | The bonnet set only (section 8). The sun cheated round to azimuth 100 and up to 13 degrees so that it rakes the bonnet. Do not cut a wide shot of the car in these. |

Fields you may want to change: `sunDir` (use `world.dirFrom(az, el)`, and set `glowDir` to its horizontal part),
`sunCol`, `sunSize` (radians; shadow softness, 0.02), `dapple` (0 to 1) and `dappleShift` (metres along the road:
slides the tree shadows, to put a pool of sun where you need it), `bounce`, `wet`, `fog`, `near` and `skyline`
(the unseen far side of the road, as the paint mirrors it), `trees`, `aureole`.

Opt-in fields (0 in every rig but `GOLDEN`; a rig without them draws exactly as before, and Shot K and the lot hash as they did):

| Field | What it turns on |
|---|---|
| `street` | The far side of the street: its kerb and pavement (z 6.4), its hedge (z 9.2), and the avenue trees at z 12 whose shadows `dapple` lays down (now round crowns on trunks, the same shapes seen and cast), with a second row behind; a wood beyond the field on the kerb side in place of the old tree line; a hedge with a broken top and leaves that take the sun; a horizon band in the sky. All of it is seen in the lacquer, the glass and the wet road. A wet road's sheen takes the trees' shadows (declared). |
| `worn` | The pavement: opened joints, chipped corners, weathering, grit, a few dead leaves each with its shadow; and it drains (few puddles even when `wet` is 1). |
| `sheen` | The car polished: darker paint that scatters less and mirrors more, the sun as a narrow line, gunmetal wheels, a quiet head lamp and plate, a paler lamp post. |
| `carGlare` (default 1) | The lantern's line along the roof (S11 takes it out before the body). |
| `pool`, `streak` (default 0, 1) | S11: the road's stones take the lantern as the paving does, so its pool does not stop at the kerb; the lantern's streak drawn down and broken by the road's ripple. |

Exposure. LOW_SUN is set so that the sunlit car sits right at exposure 0. A low sun puts little on level ground:
a frame that is all pavement or road wants `look.exposure` about +1; a frame that looks toward the sun (the
bonnet's `edge` view, anything with the sun's image in the lacquer) wants -0.5 to -1. Bloom up to 0.25 and a
little halation are allowed in LOW_SUN (rulings 14, 16) and make the hot edges glow; set them in the timeline.

## 4. Camera, focus, depth of field

```js
const cam = world.camera({ eye, target, focal, fstop, focusAt });   // focal: 18, 25, 35, 50, 85, 100 or 135 only
world.cameras.shotK()         // Shot K, exactly
world.cameras.threeQuarter()  // and lowCorner(), flank(), wheel(): the four views LOW_SUN was lit for (world.js VIEWS)
world.cameras.bonnetTable()   // and bonnetWide(), bonnetEdge(): the bonnet set
```

`cam` is the engine's camera (so `cam.project(p)` gives design pixels) plus `focus` (metres along the axis),
`aperture`, `fstop`, `focal`. Depth of field is real: every pass draws the frame through another point of the
lens, so blur discs are round, occlude properly and grow with distance. The helpers:

| Call | Gives |
|---|---|
| `world.focus(cam, at, fstop)` | The same camera focused on a point or at a distance in metres (a new object). A focus pull is `world.focus(cam, ctx.math.v3.mix(a, b, ctx.ease.glide(u)))`. |
| `world.coc(cam, at)` | The diameter in design pixels of the blur disc of a point (or a distance). Use it to check a pull before rendering, and to soften a 2D element by the same amount. |
| `world.sharp(cam, px = 2)` | `[near, far]` in metres between which the blur disc is under `px` pixels. |

Rule of thumb, 85 mm at f/2.8 focused at 2 m: sharp (2 px) from 1.97 to 2.03 m; a thing 1 m behind is a 45 px
disc. The blur needs samples: at `standard` (8 passes) a disc over about 12 px shows its eight samples as noise;
use `close` (24) for shallow-focus close-ups.

## 5. Quality and what it costs

`quality` is a tier's name or an object `{ samples, steps, shadow, haze, refl, scale }`.

| Tier | Passes | For | Seconds a frame, 1920 by 804 |
|---|---|---|---|
| `hero` | 40 | kept for looking; Shot K was drawn at it until ruling 23 | 28 |
| `close` | 24 | shallow-focus close-ups; Shot K and its two continuations (`QUALITY_K`) | 16 |
| `standard` | 8 | every other kerb shot | 5.6 |
| `preview` | 8 at half size | judging light and framing | 1.9 |
| `draft` | 2 at half size | blocking | 0.5 |

Measured on the three-quarter view in LOW_SUN with the machine shared (load average 10 on 6 cores); Shot K at `hero` measured 29 to 57 s (40 is typical). Expect about half on an idle machine. Add 40 to 70 s once per render for the shader to compile. Cost goes with how much of the frame the car fills: a bonnet close-up at `close` is 15 to 22 s. A six-second shot at `standard` is about 14 minutes; at `close`, about 40.

**A moving camera.** `world.draw(ctx, { cam, motion: s => cameraAt(t + s / 48), ... })` draws each pass through the camera of its own instant across a 180 degree shutter (`s` from -0.5 to 0.5): motion blur at no cost, and no `subframes` in the timeline (`kA_open.js`).

**Figures that move.** `world.draw(ctx, { figures, figureMotion: s => figuresAt(t + s / 48), ... })` shades each pass with the figures of its own instant, so a walking shadow is blurred along its way (`kA_shadows.js`).

**Seed.** Sample patterns are fixed per pixel for a given `seed`. With the default seed 0 the noise does not move,
which is right for a locked frame (Shot K) and wrong for a moving one, where it reads as dirt on the glass. Moving
shots pass `seed: Math.round(t * 24)` so that what is left of the noise behaves like grain.

## 6. A prop in the same light

A prop is a few lines of GLSL compiled into the world, so that it is lit by the same sun, lamp and dome, takes
the car's shadow and the figures' shadows, throws its own on the paint and the road, is seen in the lacquer and
in the wet road, and is in or out of focus like everything else.

```js
const prop = {
  uniforms: 'uniform vec3 uO, uX, uY, uZ;',                       // your own uniforms
  sdf: `float sdProp(vec3 p){ ... }`,                               // metres, world axes, negative inside; keep it a true distance
  surface: `void propSurface(vec3 p, vec3 n, out vec3 alb, out float rough, out float F0, out float thin){ ... }`,
  box: { c: [1.42, 0.90, 0.05], h: [0.3, 0.08, 0.3] },             // world-space bounds: centre and half-size. Rays outside it pay nothing.
};
world = await createWorld(ctx, { prop });
world.draw(ctx, { cam, rig, t, prop: { uO: f.o, uX: f.ux, uY: f.uy, uZ: f.uz, box: { c, h } } });   // per frame: uniform values, and the box if it moved
```

`alb` is scene-linear albedo (`ctx.colour.hexLin('#e9e2d0')` for a token); `rough` 0.05 to 1; `F0` 0.04 for paper
and card, 0.6 for metal; `thin` is how much sun comes through from behind (paper 0.4 to 0.6, anything else 0):
that is the tag "lit from behind". The shader's noise (`fbm`, `vnoise`, `hash21`) is in scope for fibres and print.
One prop per world: several objects are one `sdProp` (a `min` of them) and one `propSurface` that tells them apart
by position. A second world with another prop is a second `createWorld` (and a second compile, 10 to 40 s).
`bonnet.js` holds a complete example (`demoProp`: a board folder with a card on it); `kerb.js` drives it.

A flat, sharp-edged prop under 2 mm thick aliases at `standard`: give sheets 0.3 mm of rounding, as the example does.

## 7. The shadow of someone who is never seen

```js
world.draw(ctx, { cam, rig, t, figures: [
  { at: [2.5, -2.0], facing: 0 },                                   // you: standing on the pavement
  { at: [3.0 - 2.0 * u, -0.2], facing: -30, arm: 0.6, armTo: 60 },  // the seller: walking in, an arm coming up
] });
```

Up to two figures. `at: [x, z]` is where the feet are; `facing` in degrees, **90 less than the compass of section 1** (0 looks at the road, -90 at the nose: the figure's front is `(-sin f, 0, cos f)`); `height`
in metres (1.75); `arm` 0 (hanging) to 1 (level), `armTo` degrees round from the figure's right side toward its
front; `left: true` raises the other arm (the figure mirrored); `lean`; `stride` (metres between the feet along its front; swing it through zero for a walk, and the knees bend). A figure is never drawn and never reflected: it only shades
the sun and the lamp, on the ground, the kerb, the hedge, the car and any prop, with the same soft edge as every
other shadow. The figure has knees, feet, hips, a waist, a chest, shoulders that fall from a neck, a head, hands, and arms that hang a little clear of the hips (reshaped after dailies: its shadow is slimmer than it was, and a raised arm is nearly straight), so that it reads as a person from behind or in profile; `src/scenes/kA_shadows.js` is the worked example (two figures, a walk, a handshake solved so the hands meet). A shadow only reads as a person when the lens looks along it or down on it: lying across a low wide shot of the car it is a stripe. Pass the same `figures` to `world.flare` so that a figure standing in the sun dims the flare.

Where shadows fall in LOW_SUN: away from azimuth 140, so toward the car's nose and the kerb, 6.3 times as long as
the thing is high. The pavement beside the car is in the car's own shadow; the sunlit pavement is ahead of the
nose (x > 2.5). On the bonnet (table rigs) a figure at the road-side wing, about `[1.2, 1.7]`, shades the bonnet
from the right of the `table` view.

## 8. The bonnet set

`world.bonnet` (bonnet.js): the bonnet as a table top.

| | |
|---|---|
| `bonnet.at(x, z)` | `{ p, n }`: the point of the paint under (x, z) and its normal. |
| `bonnet.frame(x, z, yaw)` | `{ o, ux, uy, uz }`: a frame lying on the paint, `uy` the normal, `ux` turned `yaw` degrees from the nose toward the road. Give it to your prop as uniforms and work in its coordinates. |
| `bonnet.area` | The usable table: x 1.05 to 1.80, z -0.60 to 0.60. The bonnet is crowned (2 cm lower at the sides) and falls 10 degrees to the nose. |
| `world.cameras.bonnetTable()` | 35 mm, the buyer's look down from the pavement by the kerb-side wing. The sun is ahead and to the right: shadows come long toward the lower left, paper is rimmed, the far (road-side) edge of the bonnet takes the sun. |
| `world.cameras.bonnetWide()` | 25 mm, the whole table from over the kerb-side wing. |
| `world.cameras.bonnetEdge()` | 50 mm from the nose, low over the paint, into the sun: the sun lies in the lacquer and flares on the bonnet's edge (S02 items 1 and 5). Light this one with `LOW_SUN` or `NEUTRAL`, not the table rigs: it was placed for the real sun. Expose -0.7. |

Light `table` and `wide` with `LOW_SUN_TABLE` (first telling) or `NEUTRAL_TABLE` (the counted reuses): the bonnet lies
almost edge-on to the real sun, so for these two views the sun is cheated round and up until it rakes the paint.

## 9. Lens flare

`world.flare(ctx, { cam, rig, t, amount, figures, prop })`, after `world.draw`. LOW_SUN only (ruling 14). It works
out where the sun is in or beside the frame and how much of its disc the lens can see past the car, the unseen
trees and any figure, then adds a veil on the sun's side when the sun is just out of frame, and a core, an
eighteen-point star and four faint ghosts when it is in. Nothing is blurred. When the sun is more than about 75
degrees off the lens it draws nothing.

## 10. The lot (S04), Shot K and the shots round it

`world.bakeCell(ctx)` and `world.drawCell(...)` are unchanged in use (see `src/scenes/_parked/kerbCell.js`, parked with `kA_black.js` and `kA_shadows.js`: no shot uses them). The plan keeps the
lantern at 5 m and unflagged paint, so the pool is the size it was.

**Shot K** is `src/scenes/shotK.js`: 120 frames at `QUALITY_K` (`'close'`, 24 passes; ruling 23), no opts, so its
four uses hash equal. Its camera is `world.cameras.shotK()`. Its frames are drawn once (ruling 30):

```bash
node src/world/bakeK.cjs --scale 0.5            # all 120 at half size, a few minutes
node src/world/bakeK.cjs --from 0 --to 30       # full size: 16 s a frame, so four runs of thirty; runs add up
node src/world/bakeK.cjs --check                # reads three back in a fresh page and compares hashes with the live frames
node src/world/bakeK.cjs --rekey                # after a source change that should not change Shot K: draws three live, and if they are the baked bits keeps the bake under the new key
```

The bake keeps each frame as the scene-linear picture it is (`out/cache/shotK/s<scale>/`, half floats, about
9 MB a frame at full size) under a key of every source it depends on and of the browser and driver that drew it. `shotK.js` lays a baked frame down in place
of drawing it when the key is this build's, the time is on the 24 fps grid and there are no opts: the same bits as
the live frame (checked by hash), in a tenth of a second. Anything else is drawn live. Change the world and the
bake is stale: the scene goes back to drawing until it is baked again.

**The shots round it** all start from Shot K's camera, `rigs.DUSK` and seed 0 at Shot K's own quality, so every
join is exact (nothing differs by more than grain):

| Scene | What it is |
|---|---|
| `kA_open.js` | Shot K carried on (S01.3: film 35.0 to 40.0, the scene's local 7.5 to 12.5, where the book's `bA_kerb` takes the same world over), and the kerb as Shot K has it for anyone: `ctx.renderScene(kA, 0, { clock, push })`, where `clock` is the world's own time (Shot K is 0 to 5; before 0 is the same kerb a moment earlier) and `push` is metres along the lens's axis. With no push, a clock on the frame grid inside 0 to 5 is Shot K's own baked frame. The rewind's landing is `clock: film - 140` (it runs up to 0 on the cut to Shot K's second use). |
| `kA_lift.js` | The lift (S04.2, film 145.0 to 153.167; rulings 30 and 32): one crane move from Shot K's lens to the lot unit's crane position (`src/lot/geom.js craneCam()`), which is its last camera exactly. The move is `src/world/liftPath.js` (pure JavaScript, so the sound reads the same lens and the same lamp times: `makeLift({ K, T0, T1 })` gives `armAt(t)`, `lampOn(l)`, `lampAt(l, t)`): the boom up at under 12 degrees a second, the swing over the kerb's own street finished by 3 s, a slow draw-back from 36 to 64 m between 2.4 and 5 s at 16 to 18 degrees down, then out and up to the crane position. The place is the lot unit's (`src/lot/lot.js`: this world's shader with another `main`), found without a dissolve of the frame: Shot K's world and the lot are both drawn through the same lens and a matte chooses between them by where in the world the lot's ray landed (this street at once; the far side as Shot K's mist clears outward from the kerb; the lens's side from 1.7 s). The other ninety-nine lamps come on as a wave leaving this kerb, each at least half up by 3 s. The iris is ridden (`RIDE`, measured on stills). Over the last 14 frames the lot unit's held picture (their bake and comp, through the lens of each instant) takes over; from `events.json lift.t1` the picture is `lot_hundred` itself. It reads its look dissolve from `kerbA.json` and the lot's look from `lot.json`, and will not start if they disagree. `opts.only` (`A`, `B`, `held`, `vis`) shows the parts. |
| `kA_night.js` | The night close (S11.6 and S12.1, film 568.5 to 581.0). The dusk goes in five seconds (`T_NIGHT`; it was seven, and keeps its proportions); then the lamp, its beam and its pool for as long as it is asked for. The pool is the lot's (a 34 degree beam), the brightest ground in frame; the streak moves with the road's ripple (`uStreak < 1` in `glsl.js`); the air in the beam crosses it in wisps (`rig.wisp`, which comes in with the dusk's going); a trace of the lantern's skirt is left (`SPILL_LEFT`), so that the paving and the kerb's line go on to the right of the pool a few codes over black. The prologue (`cr_prologue`) and the last card (`credits`) run this scene on from local 9.5: nothing before `T_NIGHT` is theirs, but the wisps and the trace of skirt are in what they read. |

**Two things in the world's shader since round 4's dailies**, both inert for Shot K (`bakeK.cjs --check`): `rig.wisp`
(`uWisp`, 0 in every rig that does not name it: moving wisps in the lantern's lit air, for the night close), and the
hedge's turned-up shoulder, which is let go for a lens more than 3 m up (evenly between 3 and 6 m: from a crane it
was a pale drawn line along every street). The second changes the lot unit's pictures too, a little, since they draw
this world from 130 m up; no lens under 3 m sees any change.

**What the lot unit takes from this world** (they edit nothing here; if you change one of these, tell them): the text of
`WORLD_GLSL` with its `main` cut off at the last `void main()`; the declarations `uniform vec3 uLampCol;` and
`uLampSpill, uLampHead, uLampGlare` on one line (they turn `uLampCol` and `uLampHead` into variables set per ray); the
functions `radiance`, `shadow`, `lampHaze`, `lampGlow`, `rnd2`, `vnoise` and the constants `LAMP_K`, `POST`, `KZ`, `PI`;
`PROFILE_GLSL` and `PROF_BOX`; `makeRigs` (their light is `DUSK` with a few fields changed); `CELL`, `LAMP`, `CAR`
from `dims.js`. That is the cheap path for a hundred: one world, each ray moved into the kerb it meets first.

**Where things stand in Shot K's frame** (for the hand-over of ruling 36 and any check of registration; design pixels,
1920 by 804, through `world.cameras.shotK()`; `cam.project(p)` gives the same for a pushed lens):

| Thing | World (x, y, z) in metres | Frame (x, y) | Metres along the axis |
|---|---|---|---|
| Lamp post, foot (on the paving) | -6.5, 0.125, -1.6 | 518.5, 568.7 | 21.2 |
| Lamp post, top | -6.5, 4.4, -1.6 | 521.4, 27.2 | 21.3 |
| Lantern (the glass) | -6.5, 4.2, -0.75 | 431.9, 39.4 | 20.7 |
| Kerb edge (top, road side) at x -12 | -12, 0.125, -1.15 | 110.0, 557.6 | 24.7 |
| Kerb edge at x 0 | 0, 0.125, -1.15 | 1113.9, 592.0 | 16.4 |
| Kerb edge at x +6 (off the frame, for the line) | 6, 0.125, -1.15 | 2122.5, 626.6 | 12.3 |
| Front wheel on the road (road side) | 1.24, 0, 0.735 | 1062.1, 632.0 | 14.2 |
| Rear wheel on the road (road side) | -1.302, 0, 0.735 | 738.5, 616.3 | 15.9 |
| Nose, leading edge | 2.046, 0.6, 0 | 1269.8, 517.7 | 14.2 |
| Tail, upper | -2.046, 0.9, 0 | 747.2, 465.3 | 17.0 |
| Roof, highest (centre line) | -0.509, 1.426, 0 | 921.8, 374.7 | 16.0 |

The kerb line is the straight line through the three kerb points (it falls 34.5 px in 1004 px toward the left).
`node src/world/registration.mjs` prints the table from `dims.js` and `SHOT_K`.

The sunlit kerb is retired from the film (ruling 27: the first telling is drawn, `src/book/`). `LOW_SUN`, `GOLDEN`,
the table rigs, the bonnet set, the figures and `kA_shadows.js` still work and are used by nothing but the look
scene `kerb.js` and the editor's old rewind list.

## 11. Known limits

- The car's face, plate (blank) and tail are painted on, not modelled: fine at three-quarter distance, thin in a
  close-up of the nose. The wheels, arches, mirrors, glass, seats and wheel are geometry.
- Reflections in the paint show the street, the sky, the unseen far side of the road and a prop. They do not show
  the car itself (a mirror does not show the door) or a figure.
- Glass: the cabin is seen through it (seats, wheel, the far windows), tinted; it is not refracted.
- Haze glows only round the lantern. LOW_SUN has distance haze but no shafts of light.
