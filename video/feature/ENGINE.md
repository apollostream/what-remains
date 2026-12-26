# ENGINE: how to write a scene and look at it

The engine renders the film one frame at a time in headless Chromium (software WebGL2, llvmpipe). Plain ES
modules, no dependencies, no build step. About 850 lines: read them. Where this file and a craft bible disagree
about file names or structure, this file describes what exists.

```text
src/engine/   engine.js (host)  gl.js  look.js + look.json (the look)  sprites.js  math.js  ease.js  colour.js  glsl.js  page.js
src/scenes/   one module per scene. _slate.js (placeholders), _demo.js (worked example), _bench.js (timings)
src/timeline.json   film time -> shots         src/type/fonts/   the vendored fonts (loaded before any scene)
tools/        still.cjs  meter.cjs  render.cjs  assemble.cjs  bench.cjs  (lib.cjs is shared)
```

## 1. The contract
A scene is `src/scenes/<id>.js` exporting:

| Export | Meaning |
|---|---|
| `id` | String, equal to the file name. |
| `duration` | Seconds. Informative; the timeline decides what is shown. `draw` must also work past it (a dissolve runs the outgoing shot on). |
| `init(ctx)` | Once, before the first draw. May be `async`. Compile shaders, build tables, load images here. |
| `draw(ctx, t, opts)` | Draw **scene-linear light** for local time `t` (seconds) into the current target. A pure function of `(t, opts)`. Called with any `t` in any order, and at sub-frame times. The target is already cleared to zero. |
| `type(ctx, g, t, opts)` | Optional. Draw type on the Canvas2D context `g` in design pixels. Called once per frame at the frame time, never at sub-frame times, so type is never motion blurred. It is laid over the graded picture in display code values: `#eef1ec` lands as `#eef1ec`. It receives grain and nothing else. |

Units. **Design pixels**: the active picture is 1920 by 804, y down, at every render scale. **Scene-linear**: Rec.709
primaries, values proportional to light. 0.18 is middle grey (code 141); 0 lands on `#07090b`; nothing lands above
code 250. `ctx.sceneFor('#e76624')` gives the scene value that lands on a display colour under the base look
(`look.json`); it is safe in `init`. The four hues sit near middle grey. One stop over, a light keeps 60 to 95% of
its chroma; two stops over, a third; three stops over it is white. Hue does not move on the way (section 6).
`opts` is the shot's `opts` object from the timeline: anything you want to vary, plus `opts.look` (section 6).

### A complete scene
```js
// src/scenes/lamps.js : a hundred lamps over a dark ground, one line of type.
import { HYP, CARS } from '../../truth/facts.mjs';          // numbers and hues come from truth, never typed
export const id = 'lamps';
export const duration = 10;
let ground, lamps;
export function init(ctx) {
  ground = ctx.shader(`uniform vec3 uGround; ${ctx.NOISE}
    void main(){ o = vec4(uGround * (0.7 + 0.6 * fbm(PX / 300.0)), 1.0); }`);     // PX: design pixels, y down
  lamps = ctx.sprites(CARS);
  const rnd = ctx.math.mulberry32(7);
  for (let i = 0; i < CARS; i++) {
    lamps.data.set([96 + 192 * (i % 10), 40 + 80.4 * Math.floor(i / 10), 0, 14], i * 8);     // x, y, z, size
    lamps.data.set([...ctx.sceneFor(HYP[i % 4].colour), 0.6 + 0.6 * rnd()], i * 8 + 4);       // r, g, b, brightness
  }
}
export function draw(ctx, t, opts) {
  ctx.pass(ground, { uGround: ctx.sceneFor('#101317') });
  lamps.draw(CARS, { brightMul: ctx.ease.settle(ctx.ease.span(t, 1, 0.75)), keep: true });   // additive
}
export function type(ctx, g, t, opts) {
  g.globalAlpha = ctx.ease.settle(ctx.ease.span(t, 2, 0.5));
  g.fillStyle = '#eef1ec'; g.font = '400 30px "Hanken Grotesk"';
  g.fillText('A hundred kerbs.', 192, 700);
}
```
Look at it: `node tools/still.cjs --scene lamps --t 0.5,2,5`. Put it in the film by naming it in `src/timeline.json`.

## 2. The context: every helper
`ctx.W`, `ctx.H`: size of the current target in real pixels. `ctx.scale`: real pixels per design pixel (1, or 0.5 in
drafts). `ctx.PW`, `ctx.PH`: 1920, 804. `ctx.fps`: 24. `ctx.out`: the current target. `ctx.gl`: the WebGL2 context
(leave blending off and the vertex array as you found it). `ctx.look`: the merged look of the shot being drawn
(in `draw` and `type` only). `ctx.film`: `{frame, time}` of the film; only slates may read it.

### Shaders and passes
| Call | Does |
|---|---|
| `ctx.shader(frag[, vert])` | Compile. A fragment source that does not start with `#version` gets a header: GLSL ES 3.00, `in vec2 vUv` (0..1, y up), `out vec4 o`, `uniform vec2 uRes` (target size), `PX` (design pixels of this fragment, y down), `ASPECT`. |
| `ctx.pass(prog, uniforms, {target, blend})` | One full-screen pass into `target` (default: the current target). `blend`: `'none'` (default), `'add'`, `'over'` (premultiplied). Uniform values: number, array of 2, 3, 4, 9 or 16, a texture, or anything with `.tex` (a target, a layer). Unknown names are ignored. |
| `ctx.target(w, h, {nearest})` | A render target you keep (RGBA16F, linear filtering). Sizes in real pixels: use `ctx.W`, `ctx.H`. |
| `ctx.temp(w, h)` | A pooled target, yours until the end of this `draw` call. |
| `ctx.into(target, fn)` | Run `fn` with `target` as the current target. |
| `ctx.clear([r,g,b,a], target)` | Clear. |
| `ctx.blit(tex, {rect, src, mul, sat, blend})` | Draw a texture into `rect = [x, y, w, h]` (design pixels, fractions allowed), from `src` (uv rectangle, y down), times `mul` (rgba), with `sat` (1 as is, 0 grey at equal luminance). For tiles and regrades in linear light. |
| `ctx.NOISE` | GLSL: `hash11(n)`, `hash21(p)`, `hash31(p)` on integer lattices, `vnoise(p)`, `fbm(p)` (5 octaves), all in [0,1). Integer hashes: no `sin` hashes anywhere. |
| `ctx.SRGB` | GLSL: `toLinear(c)`, `toCode(c)`. A canvas or image texture holds code values; linearise before using it as light. |
| `await ctx.use(sceneOrId)` | In `init`: load and initialise another scene. Returns it. |
| `ctx.renderScene(scene, t, opts, {w, h})` | Draw that scene at its time `t` into a pooled target and return it (use as a texture, or `ctx.blit` it). Full size by default; pass `w`, `h` in real pixels for tiles. Reverse: pass a falling `t`. Regrade: `blit` with `mul` and `sat`, or your own pass. Its `type` hook is not called. |

### Lights (`sprites.js`)
`const s = ctx.sprites(max, {shape: 'point' | 'quad'})`. Fill `s.data`, eight floats per light: `x, y, z, size, r, g, b,
brightness`. Then `s.draw(count, opts)`. Additive.

| `opts` | Meaning |
|---|---|
| `cam` | A camera (below): positions and sizes are in world units, with perspective. Without it: design pixels, `size` is the diameter. |
| `brightMul`, `sizeMul` | Multipliers for all lights. |
| `hard` | 0 (default): soft glow `(1 - r²)³`. 1: a disc with a one-pixel edge. Between: a mix. |
| `energy` | `true`: brightness is the light's total; it is divided by the drawn area, so a light that grows gets dimmer. Default: brightness is the value at the centre. |
| `minPx` | Minimum drawn diameter in design pixels (default 1.5; use 3 where the hue must be read after 4:2:0). A smaller light is drawn at the minimum and dimmed by the area ratio, so it does not twinkle. |
| `keep` | `true`: upload `s.data` once (all of it, on the first draw) and never again. For lights that do not move. |
| `aspect`, `angle` | Quads only (no 256-pixel limit, unlike points): stretch along x and rotation in radians, for all quads. |

### Canvas2D
`const L = ctx.layer(w, h)` (design pixels; default full frame) gives `L.g` (a 2D context already scaled),
`L.clear()`, `L.upload()` and `L.tex`. For flat shapes, and for type that must behave like light: draw, upload, use
it in a pass times a scene-linear colour. Premultiplied alpha. `ctx.texture(source)` and `await ctx.image(url)`
make textures from canvases, bitmaps and image files. `await ctx.loadFont(family, url, descriptors)` loads a
further font. Loaded already: `"Bodoni Moda"` and `"Hanken Grotesk"` (roman, italic), `"Spline Sans Mono"`.

### Camera and mathematics (`ctx.math`, from `math.js`)
| Call | Does |
|---|---|
| `camera({eye, target, up, focal, near, far})` | Focal length in mm on a Super 35 sensor (24.89 mm wide, cropped to 2.39:1). Returns `view`, `proj`, `viewProj`, `eye`, `right`, `up`, `fwd`, `tan` (for raymarchers: the ray through `vUv` is `normalize(fwd + right*(vUv.x*2-1)*tan.x + up*(vUv.y*2-1)*tan.y)`), `focalPx`, `project(p) -> [x, y, depth]` in design pixels. Right-handed: looking along +z, +x is screen left. |
| `m4.identity, mul(a, b), translate, scale, rotateX/Y/Z, lookAt, perspective(focalMM, near, far), transformPoint`; `v3.add, sub, scale, dot, cross, len, norm, mix` | Column-major arrays of 16; arrays of 3. |
| `mulberry32(seed) -> rnd()` | Seeded random in [0,1). `Math.random` throws in the render page. |
| `hashInt(n)`, `hash1(n)`, `hash2(i, j, seed)`, `noise2(x, y, seed)`, `fbm2(x, y, octaves, seed)`; `clamp`, `mix`, `smoothstep` | Integer hash and value noise in JavaScript, [0,1); scalar helpers. |

### Easing (`ctx.ease`, from `ease.js`; the seven of `out/crew/animation.md`, and no others)
`span(t, t0, dur)` gives `u` in 0..1 for an event. `settle(u)` (critically damped; arrivals), `strike(u)` (`u³`; gate
value and the strike of the 63 only), `glide(u, p = 0.8)` (camera moves and focus pulls), `release(u)` (the verdict),
`indifferent(u)` (linear; eliminations), `overshoot(u)` (price tag and cursor only), `breath(t, seed, amp = 6)` (held
frames; `t` in seconds, returns ± `amp` design pixels). All but `breath` return exactly 0 at 0 and 1 at 1.

**Colour** (`ctx.colour`, from `colour.js`): `hexLin(hex)`, `eotf`, `oetf`, `oklab`, `oklabInv`, `lch(linear) -> [L,
chroma, hue°]`, `grade(linear, look)` (the display transform in JavaScript). `ctx.sceneFor(hex, ctx.look)` aims
through the current shot's look instead of the base look.

## 3. The timeline and sub-frames
`src/timeline.json` is the film. Each shot:

```json
{ "id": "S05-a", "scene": "price", "start": 160, "end": 171.5, "offset": 0, "speed": 1, "subframes": 1,
  "opts": { "look": { "exposure": 0 } }, "transition": { "type": "dissolve", "duration": 1.0 }, "fadeOut": 0 }
```

- `start`, `end`: film seconds, on whole frames; shots tile the film with no gaps. Local time is
  `offset + speed * (film frame - first frame) / 24`; `speed: -1` plays backwards from `offset`.
- `transition`: `cut` (default); `fade` (up from black over `duration`); `dissolve` (the previous shot runs on past
  its end and the two are mixed in linear light, the look values with them). `fadeOut`: seconds to black at the end.
- `subframes`: N renders spread across the 180 degree shutter (1/48 s, centred on the frame time), averaged in
  linear light. Default 1. Cost is N times the scene. Choose N so that nothing moves more than about a quarter of
  its own width between sub-frames; 8 handled a streak of two light-diameters in the demo with no stepping.
- The same scene at the same local times with the same `opts` gives the same hashes wherever it sits in the film
  (checked: 24 of 24 frames equal). That is how Shot K's four uses are made equal. Grain is seeded by the shot's
  own frame number, so it is part of that equality. To try another cut, pass `--timeline FILE` to any tool.

## 4. Looking at your work
```bash
node tools/still.cjs --scene _demo --t 1,3.7,8 --subframes 8 --opts '{"look":{"exposure":-1}}'   # a scene
node tools/still.cjs --t 12.5,1:55,f8000 --letterbox              # the film, by seconds, m:ss or frame; with bars
node tools/still.cjs --sheet 12 --from 1:55 --to 2:40             # contact sheet, timecodes burned in
node tools/still.cjs --sheet 24 --cols 6 --scene _demo --from 0 --to 10 --subframes 4
node tools/meter.cjs --t 2:40            # hash, levels, clipping, linear mean, the four hues (or --png FILE)
node tools/meter.cjs --scene _demo --t 4 --subframes 8 --repeat 3 # determinism: must print IDENTICAL
node tools/meter.cjs --chart             # the hue test of the display transform; exits non-zero on failure
node tools/render.cjs --from 1:55 --to 2:40 --scale 0.5 && node tools/assemble.cjs --scale 0.5 --from 1:55 --to 2:40
```

Stills go to `out/stills/` (`--out DIR`, `--name PREFIX`); `--half` for half size. A sheet is at most 1920 wide.
The first frame of a run costs 2 to 3 seconds (Chromium start, shader compilation). `meter` reports: the FNV-1a
hash of the frame; mean code and display luminance; the share of clipped pixels; the mean of the scene-linear
frame before the look (for "brightness is count": 1, 0.37, 0.17, 0.055); the four hue tokens pushed through that
shot's look; and, in the picture, the share of pixels reading as each hue and their chroma-weighted mean hue.

`render.cjs` writes 48-frame lossless chunks (`out/render/full/c<frame>.mkv`, active picture only; `--workers N`,
default 3). A chunk is skipped when its key is unchanged. The key covers only what the chunk's picture depends on:
the scale, the shots touching the chunk, `src/engine/` and the fonts, and for each scene the scene file with every
file it leans on, followed from file to file: imports anywhere in `src/` or `truth/`, `ctx.use('id')`, and any data
file or baked folder a followed file names in a string (`'../events.json'`, `'/out/credits/shots.json'`, a bake's
folder under `out/`; big files and folders by size and date). `--deps` lists what each scene's key covers; `--dry`
says what would be rendered. Edit a scene, or a module or data file it reads, and only the chunks that show it
render again; edit the engine and everything does; edit music, sound or a check and nothing does. A data file a
scene reaches only through a path it computes is not seen: name it in a string. Shots that are the same picture
(same scene, offset, speed, opts and length, with cuts at both ends: Shot K's four uses) are chunked from their own
first frame and keyed without their place in the film, so they render once and the files are copied; chunks are
therefore not all 48 frames long, and each chunk's `.json` says where it begins.
`assemble.cjs` joins chunks, pads to 16:9 with bars at code 0, and encodes H.264 (CRF 17, tune grain, yuv420p,
BT.709 tags; AAC 320k with `--audio FILE`). Checked on its output: tags present; bars at 0 except the 5 rows next
to the picture (codec ringing, 5 codes at most); channel means within 0.2 code of the source. To measure a decoded
MP4 use `-sws_flags accurate_rnd+full_chroma_int`: ffmpeg's default conversion reads a code dark in the shadows.

## 5. Determinism: the rules
1. `draw` and `type` depend on `(t, opts)` and on nothing else. No clock, no `Math.random` (it throws), no state
   carried from one call to the next, no network.
2. `init` depends on nothing but constants: not on `ctx.look`, `ctx.film`, or which scene was loaded before. (The
   one determinism fault found in testing was a scene reading the previous shot's look in `init`; `sceneFor` now
   uses the base look for that reason.) Build tables there from seeded random.
3. Anything that evolves (flow, flocking) is written in closed form of `t`, or baked to a file once and read.
4. Noise in shaders: the integer hashes of `ctx.NOISE`, on integer lattice points only.
5. Canvas2D type: only the vendored fonts.
6. One backend: llvmpipe through ANGLE (`lib.cjs` refuses anything else). The thread count does not change pixels.

Verified, all hashes identical: one frame three times in one process with other frames between; the same frame in
separate processes; a 192-frame test cut (fade, dissolve with 4 sub-frames and a look change, reverse play, type)
rendered by 2, 3 and 6 workers with 3, 2 and 1 rasteriser threads, and its frames alone against in sequence; at
half scale. Not verified: another machine or Mesa version; a long run (the longest was 192 frames).

## 6. The look, and what a scene must not do
Applied once, after the scene, by `look.js`, with the values of `src/engine/look.json`. In order:

| Stage | What it does | Value |
|---|---|---|
| Sub-frames, dissolve | Averaged and mixed in linear light. | per shot |
| Halation | A small blur (quarter size), blended per channel with weights (1.0, 0.82, 0.68): the source's own colour, red farthest. No light added. | 0.015 |
| Bloom | Six halvings (13-sample filter), tent filter back up, each level weighted 0.7 times the one before; blended, not added; no threshold. | 0.04 |
| Vignette | Stops down at the corner, quadratic in radius. | 0.3 |
| Exposure, gain | `2^exposure`, per-channel gain. | 0; 1, 1, 1 |
| Glare floor | Adds (0.00605, 0.00833, 0.01069): black lands on `#07090b`. | fixed |
| Tone curve | On **luminance**, colour ratios kept. Middle grey to code 141, 45 codes a stop in the middle, shoulder from two stops over, ceiling at code 250. | fixed |
| Roll-off | What does not fit gives way to `white` along a straight line in OKLab; all hues give way alike with brightness. | white 1, 1, 1 |
| Saturation | By lightness (0.80 in the shadows, 1 in the middle, 0.85 at white), times `sat`. | sat 1 |
| Type | The `type` layer, over, in code values. | |
| Grain | Unit noise filtered at 0.6 pixel, 85% shared between channels, new every shot frame, 1.2 codes at the ends and 3.0 at mid grey. Also the only dither. Then rounding to 8 bits. | grain 1 |

A shot may set `exposure`, `gain`, `white`, `sat`, `bloom`, `halation`, `vignette`, `grain` in `opts.look`. Nothing
else, and nowhere else. The verdict's white is `"white": [1.0, 0.8796, 0.6724]`.
Measured through the real shader (`meter.cjs --chart`, and flat fields):

- Tokens land exactly: blue 51,140,237; orange 231,102,36; green 23,168,136 (red lifted by the floor); amber 210,142,33.
- From 2 stops under to 4 over, orange and amber stay 27.4 to 30.6 degrees apart wherever either has colour left
  (chroma 0.03 or more); the largest drift of any hue from its token is 4.2 degrees (orange, 2 stops under).
  A per-channel curve gave 9 degrees between them at 3 stops over; that is why it is forbidden.
- The shader agrees with `out/colour/grade_ref.py` within 1 code on the four hues at -2, 0, +2 and +4 stops.
- Black lands on 7, 9, 11; mid grey on 141; the corner of a grey field on 127 (0.3 stop). Grain: 1.61 codes at
  black, 3.00 at mid grey, 1.58 at code 247; correlation 0.42 at one pixel, 0.00 at four, 0.00 between frames.

**A scene must not**: tone map, clamp to 1, gamma-encode, add grain or dither, vignette, bloom or glow by blurring,
letterbox, or draw type in `draw` that should stay sharp. It must not set its own exposure by scaling everything
until a still looks right: set `opts.look.exposure` in the timeline. Where additive lights of two hues overlap,
the sum is a third colour (blue on orange reads pink): keep kinds apart where that matters.

## 7. What things cost
Seconds per frame, 1920 by 804, one process, median of 10 (`node tools/bench.cjs`). The machine was lightly shared
for these (load about 1.4 of 6 cores); under the heavy sharing of the build day (load 5 to 7) the same run read
1.3 to 2.3 times slower. No run was made on an idle machine.

| What | s per frame | Added to the floor |
|---|---|---|
| Empty scene + the whole look + read-back (**the floor**) | 0.041 | |
| The same, delivered to Node (what a render pays) | 0.068 | 0.027 |
| Full-screen fbm, 5 octaves / domain-warped (three fbm a pixel) | 0.046 / 0.059 | 0.005 / 0.018 |
| 10,000 points of 4 px | 0.040 to 0.043 | under 0.003 |
| 60,000 points of 4 px / of 16 px | 0.056 / 0.088 | 0.015 / 0.047 |
| 200,000 points of 4 px / 1,000,000 | 0.103 / 0.262 | 0.062 / 0.22 |
| 10,000 quads of 4 px / 200,000 | 0.043 / 0.136 | 0.002 / 0.095 |
| Canvas2D layer, full frame, 12 lines of text, upload and composite (the `type` hook costs the same or less) | 0.047 | 0.006 |
| `renderScene` once at full size (the demo) + blit | 0.075 | 0.034 |
| `renderScene` 100 times at 192 by 80 (the demo) + 100 blits | 0.230 | 0.19 (0.002 a tile) |
| The demo (two fbm passes, 6,000 lights), 1 sub-frame / 8 sub-frames | 0.072 / 0.335 | 0.031 / 0.29 |
| fbm, 4 sub-frames / 8 sub-frames | 0.086 / 0.134 | about 0.011 a sub-frame |

**The whole film** (14,520 frames), one worker, estimated from the table plus delivery: all slates 16 minutes; every
frame like the demo at 1 sub-frame 24 minutes; at 8 sub-frames 1 hour 28 minutes. The final encode is extra (the
spike measured about 35 minutes). Parallel workers could not be measured cleanly: with other jobs taking about
three cores, 1, 2, 3 and 6 workers all gave 3.6 to 4.4 frames a second on the full-size demo, one worker best. The
spike measured 1.1 to 1.45 times from six workers on an idle machine. Each worker takes about 0.75 GB. Lossless
chunks measured 2 MB a frame at full size: about 29 GB for the film.

## 8. Not built, and known limits
- No depth buffer, depth of field, raymarch library, reflection or haze modules; no linear-light dump to disk (the
  meter reports the linear mean only). A scene that needs these writes them with `ctx.shader`; the spike's costs
  still apply (`out/dev/research/vfx.md` section 3: a raymarched car 0.1 s, half-size 32-tap defocus 0.035 s).
- No chromatic fringe, lens softness or gate weave in the look. At half scale the bloom pyramid has five levels, not six, and grain is per output pixel: judge both at full size.
- Type is composited in code values (as a browser does), so edges are a little heavier than in linear light. `blit` edges are not antialiased: put tile edges on whole pixels or cover them.
- Bloom at 0.04 is nearly invisible on small lights. It is the charter's ceiling, not a recommendation.
