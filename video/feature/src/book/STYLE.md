# The picture book: style and kit

The first telling (S02) and every reuse of it are drawn (DIRECTOR.md ruling 27). This is the rule of that style
and the manual of the kit in `src/book/`. The standard is `out/stills/book/`: six style frames, the same drained,
five model sheets, motion strips, the hand-over. A drawn shot that looks wrong beside those is not finished.

## The style in ten rules
1. **Flat.** A thing is two to four flat shapes of gouache. Form comes from the edge of a shape, never from modelling.
2. **Paint, not vector.** Every opaque shape is brushed by `B.fill`: dry streaks along its long axis, a rim where the
   paint pooled, now and then a sliver of bare paper where two shapes do not quite meet. All of it is fixed to the
   shape and travels with it. Leave it on; `brush: 0` is for parts smaller than a thumbnail.
3. **One shade, cut.** A shape may carry one shade of one paint (`B.shade`): one or two flat steps with cut edges
   and a dry-brushed fringe. Never a smooth ramp, never a highlight blob. A sky is three cut bands. Light on lacquer
   is a drawn slash, a drawn line or `B.glint`. The sun is one disc and one pale halo.
4. **Nine paints** (below) and the shadow plate. No tenth colour. A new tone is `mix(a, b, u)` of two paints.
5. **Long shadows are the drawing.** The sun is 10 to 20 degrees up in every frame, and every standing thing
   throws one flat shadow from the shadow plate (`B.cast`): the car as well as the lamp post, the tree onto the
   wall, the eaves onto the house. One sun to a frame: all shadows parallel. A thing that has landed keeps its
   shadow within 10 px of itself.
6. **People are shadows.** A person is `T.figure` thrown by `B.cast` and never drawn upright. No faces, nothing
   that reads as eyes. "You" are slight and bare-headed in jacket and trousers; the seller is broader, in a hat.
7. **Exact shapes, designer's proportions.** Curves are corner-cut control polygons (`smooth`); a circle is a
   circle. Line is rare: the Xerox line (`B.line`, umber, 1 to 2 px) is for door cuts, wipers, joints, strings.
8. **Depth is value and size, never focus.** Distance is paler paint (`B.haze`), smaller drawing and slower
   parallax (`B.depth`). Nothing in a drawn frame is blurred: no `B.soft` behind a sharp subject.
9. **Motion has weight.** Cut-outs fall fastest at contact, rock once and stop (`anim.drop`), and their shadow
   closes on them as they land; hanging things swing and their children follow late (`anim.swing`, `anim.lag`);
   a walk is two steps a second; the camera only glides (`ease.glide`). Nothing bounces twice. Nothing boils.
10. **Two colours, and restraint.** Every frame has the peach and a substantial neutral shape to answer it (road,
    lot, hill, wall: ruling 24). One small living thing a frame at most (three birds, a leaf, the tree's sway).

## The palette (`palette.js`; display values, measured through the look on the palette sheet, brush included)

| Paint | Value | Role | Lands (R, G, B) |
|---|---|---|---|
| paper | `#f3e9e3` | the page: sky, open ground; a warm white leaning to shell | 238, 232, 228 as bare ground |
| cream | `#fcf4ee` | lightest: sun, paper objects, glints | 242, 241, 240 (the look takes its colour: it is the white) |
| peach | `#f6c8bc` | the key (`tokens.firstTelling.key`): sky bands, the lit window, sky in lacquer | 243, 195, 183 |
| rose | `#e29e9b` | accent, used small: the door, strings, cloud bars, the strike through the old price | 224, 157, 154 |
| clay | `#a67069` | warm middle: hedge, roof, far trees, the unlit tail lamp | 165, 112, 106 |
| dove | `#c6c1c0` | light grey: pavement, kerb, the car's lit flank (with at most 25% peach) | 195, 190, 189 |
| stone | `#969190` | middle grey: road, the car's shaded planes | 147, 141, 140 |
| taupe | `#615553` | dark grey: glass, trunks, lamp post, dashboard | 93, 81, 79 |
| umber | `#34211c` | darkest (`tokens.firstTelling.shadow`): tyres, line, keys | 49, 33, 28 |

Shadow plate: `#8a7376` multiplied at 0.62. Measured on the six frames (grain averaged out): every pixel over chroma
0.04 lies between hue 21 and 42, maximum chroma 0.082; drained, none is over 0.003. Orange is hue 44 at chroma 0.177.
**The car is grey in every light** (`CAR_SUN`, `CAR_DUSK`): its warmth is the drawn line of sun on the shoulder,
never its local colour. Its head lamp is a grey lens with one thin slash: never the lightest paint, never lit.

## Using the kit

```js
import { createBook, anim, mix, smooth, ellipse, rect, rrect, limb } from '../book/book.js';
import * as T from '../book/things.js';
let B; export function init(ctx) { B = createBook(ctx); }
export function draw(ctx, t, opts) {
  B.begin({ seed: 7, cam: { x: 960 + 30 * u, y: 402, zoom: 1.04, rot: 0.01 } });   // seed: one per shot
  B.depth(0);    T.sky(B);                       // 0 never moves; 1 is the hero plane; above 1 the foreground
  B.depth(0.45); T.backdrop(B, { base: 478 });   B.depth(1); T.ground(B);
  B.cast({ y0: 603, ax: 1000, kx: 2.9, ky: -0.15, cross: [1, 0] }, () => T.carQuarter(B, { ground: false }));
  T.carQuarter(B);  B.end({ drain: opts.drain || 0 });   // shadow first, then the thing; then paper and the look
}
```

- `B.fill(points, paint, { seed, edge, alpha, op, brush, grain, gap })`, `B.inside(shape, o, fn)`, `B.shade(shape,
  paint, [x0, y0, x1, y1], { a0, a1, steps })`, `B.line`, `B.text`, `B.shadow`, `B.cast`, `B.sun`, `B.flare`,
  `B.glint`, `B.haze`, `B.place(x, y, { rot, sx, sy }, fn)`. Each is documented where it is defined in `book.js`.
- Points are design pixels at the home camera. Draw through `B` only, so that anything can be thrown as a shadow.
- **The things** (`things.js`; model sheets `out/stills/book/sheet_*.png`): `carSide` (the photographed car's own
  profile from `src/world/dims.js`; metres), `carQuarter` (outline traced from Shot K, in its frame pixels; the
  same design inside it), `carCorner`, `carTop`; `sky`, `birds`, `backdrop`, `ground`, `lamp`, `kerbY(x)`; `tag`
  (the old price struck through above the new: no numeral), `folder`, `card`, `keys` (a fob key, a door key, the
  blank cream tag); `house` (`onWall` paints a shadow on it), `tree` (four seasons); `figure`, `YOU`, `SELLER`,
  `walk(u, amp)`. `frames.js` holds the six frames as working examples.
- **Drain.** `B.end({ drain: 1 })` gives every paint the grey of its own luminance and moves nothing: "regraded
  neutral" for S05, S07, S08, S10, and 0 to 1 across the rewind. Darkness for the counted telling is the shot's
  own `opts.look.exposure`. A reuse is the same function at the same `t` with `drain`, never a redrawing.
- **Paper.** Tooth, fibres and a slow mottle are fixed to the hero plane and travel with the camera. Edges and
  brushwork are worked out in each shape's own coordinates, so a push or a turning cut-out moves them with the
  shape. The registration wobble is fixed by `seed` and held for the shot. Never seed anything with time.
- **Grain.** Fine-grain luma codes on flat paint: paper tooth 0.8 to 1.4 (darker than the paint on the darks, no
  light specks), film grain 1.3 to 2.4, brushwork 1 to 3 at low frequency. Drawn shots take `"look": { "grain":
  0.6 }` so that the paper and the brush are what hold still under the picture.
- **Cost.** About 0.5 s a full-size frame; frames hash equal in and across processes. View with `--scene
  ../book/frames`. The folder falls up to 70 px a frame: give that shot `subframes`.

## What not to do
- No colour outside the palette; no blue or green; no saturated sunset. The lit window is peach, not amber.
- No photographic effect: no blur, no smooth gradient, no bloom, no lens flare but `B.flare` (three flat discs).
- No outline, no cross-hatching, no drop shadow that is not a cast shadow with a sun. No tangents: move the thing.
- No figure, hand or face. No legible number or word except `MECHANIC` on the card. No lit lamp on the car.
- Nothing closer on the car's nose than `carCorner` (ruling 23). Show the kerb whenever the camera changes sides
  of the car: frame 1 stands in the road, frame 2 on the pavement (the car mirrored, the kerb between).

## The hand-over: real kerb to drawn kerb, and back

Built and tested on stills (`handover.js`; `out/stills/book/handover/`). `carQuarter`, `ground` and `lamp` are in
Shot K's frame pixels, so at the home camera the drawn car, kerb and post lie on the photographed ones.
`B.end({ under, hand })` takes the photographed frame (`ctx.renderScene`): 1 is the photograph, 0 the drawing.

**S01 into S02 (the turn on "You've already decided").** `hand` falls from 1 to 0 with `glide` over 3.5 s, ending
on the word. In order: (1) the photograph's tones gather into flat bands and its lights warm, as if the dusk frame
were being cut from paper; (2) the day arrives as cut paper, lightest paint first, each flat paint coming in whole
along a slanting dry edge from the lamp's side: the sky in three bands while the car, hedge and trees are still
night (black cut-outs on a peach sky); (3) the lamp's streak in the wet road becomes a flat shape, shrinks to its
core and is gone by `hand` 0.5; (4) the pavement and the car's flank; (5) last the road and the long shadows.
The car's glints (lamp slash, shoulder and roof lines) are held back until `hand` 0.25: nothing on it lights early.
**The camera.** A drawing cannot follow a camera that walks round the car. During the hand-over the photographed
camera may only push along its own axis (tested: 0.6 m, matched by the drawing's zoom, `opts.push`); the move to
the flank belongs to the drawn kerb afterwards (`kerb(B, t)` pushes 12%). `kA_open` must be re-blocked to this.

**The rewind's return (107.0 to 115.0).** The rewind is drawn frames, with `drain` rising from 0 to 1 across the
eight seconds. Its last second is the drawn kerb at the home camera, already grey; over it `hand` rises from 0 to
1 (`opts.back`): the shadows and road go first, the sky last, leaving the lamp. At `hand = 1` the output is the
photograph untouched, so the cut at 115.0 matches Shot K.

## For the director
1. `tools/meter.cjs` counts the key as "orange" (hue within 20 degrees): accept it as measured, or move the token.
2. `look.grain 0.6` on drawn shots. 3. The paper is shell white, not yellow cream; the folder is grey board.
