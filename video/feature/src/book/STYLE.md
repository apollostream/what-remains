# The picture book: style and kit

The first telling (S02) and every reuse of it are drawn (DIRECTOR.md ruling 27). This is the rule of that style
and the manual of the kit in `src/book/`. The standard is `out/stills/book3/` (round 3): the six style frames, the
same drained, the tag, folder, card and keys under the night drain, the stopped tile in its three embers, the two
opened tiles, six model sheets. A drawn shot that looks wrong beside those is not finished. Round 2's standard
(`out/stills/book/`) is superseded: its car was pale and its palette pink and neutral grey.

## What changed in round 3 (rulings 27, 35, 37, 38)
- **One car.** `carQuarter` is no longer traced by eye: it is the photographed car's own body seen through Shot K's
  camera (`car_k.js`, written by `tools/trace_car.py`), with the wheels as true projected circles. It is a warm
  dark in every view, with nothing drawn on its nose. `CAR_SUN` and `CAR_DUSK` are dark; they have three new
  keys (`shine`, `cut`, and optionally `bonnet`). A scene that overrides `flank` or `face` with a pale mix must stop.
- **Palette.** Peach hue 35 to 43; paper and cream toward cream; dove, stone and taupe are warm greys; the car,
  the lamp post, the trunks and the hedge's shade carry umber. The shadow plate is an umber-mauve.
- **`B.end({ night, lamp })`**: the drained page under Shot K's street lamp. **`B.end({ stop, lift })`** with
  `T.ember`, `T.house({ ember })`, `T.bonnetUp`, `T.towed`, `T.towHook`, `T.rain`: the stopped and the opened tile.
- Every round 2 signature still works. `carSide` lost its quarter divider and its head lamp (the model has neither
  a third light nor, for us, a face).

## The style in ten rules
1. **Flat.** A thing is two to four flat shapes of gouache. Form comes from the edge of a shape, never from modelling.
2. **Paint, not vector.** Every opaque shape is brushed by `B.fill`: dry streaks along its long axis, a rim where the
   paint pooled, now and then a sliver of bare paper where two shapes do not quite meet. All of it is fixed to the
   shape and travels with it. Leave it on; `brush: 0` is for parts smaller than a thumbnail.
3. **One shade, cut.** A shape may carry one shade of one paint (`B.shade`): one or two flat steps with cut edges
   and a dry-brushed fringe. Never a smooth ramp, never a highlight blob. A sky is three cut bands. Light on lacquer
   is a drawn slash, a drawn line or `B.glint`. The sun is one disc and one pale halo.
4. **Nine paints** (below) and the shadow plate. No tenth colour but the ember of a stopped ending. A new tone
   is `mix(a, b, u)` of two paints.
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
| paper | `#f6ebe2` | the page: sky, open ground; a warm white leaning to cream | 238, 227, 218 as bare ground |
| cream | `#fdf4ea` | lightest: sun, paper objects, glints | 242, 241, 239 (the look takes its colour: it is the white) |
| peach | `#f8c9b6` | the key: sky bands, the lit window, the line of sun on the car | 245, 197, 177 |
| rose | `#e29f98` | accent, used small: the door, strings, cloud bars, the strike through the old price | 223, 158, 150 |
| clay | `#a26c5e` | warm middle: hedge, roof, far trees, the unlit tail lamp | 162, 109, 95 |
| dove | `#ccc0b7` | light warm grey: pavement, kerb, the wheels' discs | 201, 189, 180 |
| stone | `#9c8d84` | middle warm grey: road, walls in shade | 152, 137, 128 |
| taupe | `#655249` | dark warm grey: the car's lit planes (with umber), the dashboard | 97, 79, 70 |
| umber | `#34211c` | darkest (`tokens.firstTelling.shadow`): the car's shade, tyres, post, trunks, line, keys | 51, 34, 29 |

Shadow plate: `#886d6a` multiplied at 0.64. Measured on the six frames at half size (grain averaged over 5 px):
every pixel over chroma 0.04 lies between hue 26 and 53, maximum chroma 0.078; drained, none is over 0.002. Orange
is hue 44 at chroma 0.177: the key shares its hue at a third of its chroma and 0.87 lightness (for the director).
**The car is a warm dark in every light** (`CAR_SUN`, `CAR_DUSK`: taupe and umber): never pale, never a hue. Its
light is drawn: a peach line along the shoulder, the sky on the roof's edge and the bonnet's lip, one slash in each
pane. Its glass is lighter than its body. **Nothing is drawn on its nose**: no lamp, no grille, no plate.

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
- **The things** (`things.js`; model sheets `out/stills/book3/sheet_*.png`): `carSide` (the photographed car's own
  profile from `src/world/dims.js`; metres), `carQuarter` (that car through Shot K's camera, in its frame pixels:
  `car_k.js`; `T.CARQ` is the data: `glass[rear, front]`, `screen`, `body`, `wheels[i].wall`, `contact`, for a
  scene that puts something behind the glass), `carCorner`, `carTop`; `sky`, `birds`, `backdrop`, `ground`, `lamp`, `kerbY(x)`; `tag`
  (the old price struck through above the new: no numeral), `folder`, `card`, `keys` (a fob key, a door key, the
  blank cream tag); `house` (`onWall` paints a shadow on it), `tree` (four seasons); `figure`, `YOU`, `SELLER`,
  `walk(u, amp)`; `ember`, `bonnetUp`, `towed`, `towHook`, `rain` (below). `frames.js` holds the frames as working
  examples: 1 to 6 the first telling, 7 the stopped ending, 8 the opened one.
- **Drain.** `B.end({ drain: 1 })` gives every paint the grey of its own luminance and moves nothing: 0 to 1
  across the rewind. A reuse is the same function at the same `t`, never a redrawing.
- **Night (ruling 37).** `B.end({ night: 1, lamp: { x, y } })` is the reuse in the counted telling (the tag at S05,
  the folder at S07, the card at S08, the keys at S10): the drained page under Shot K's street lamp. One cold key
  (`tokens.objects.lamp`) falls from above as `1 / (1 + (d / h)^2)^fall` about the point `x, y` of the frame, and
  the night gives back `amb` everywhere else. Aim `x, y` at the paper thing: it is then the lightest thing in the
  frame, as paper is. Defaults (`NIGHT_LAMP`): x 960, y 340, h 300, squash 0.7, level 0.9, amb 0.012, fall 2.
  Measured (half-size stills, mean code, 99th percentile): the tag 51, 208; the folder and card 39, 207; the keys
  57, 200 (bright: give it `level: 0.7`); Shot K 42, 237. Do not also lower `opts.look.exposure`. `night` runs 0 to 1 for a transition. It replaces
  `drain: 1` in those four shots (it drains by itself).
- **Stopped and opened (ruling 38).** A stopped ending is the picture where it stood with `B.end({ stop: 1 })`:
  every paint goes straight to deep umber by its own lightness (no grey and no blue on the way, at any `stop`
  between 0 and 1), and the lit window is `T.house(B, { ember: 'fault' | 'accident' | 'other' })`: a coal of the
  possibility's own hue (`EMBER`, the token values), the one colour the grade leaves alone (it keeps anything over
  chroma 0.09, or green). `T.ember(B, [x, y, w, h], kind, { heat })` draws the coal in any pane. At tile size 192
  by 80 the stopped tile's mean is code 37 against 143 for a warm one, and its most chromatic pixels measure
  orange hue 44 (chroma 0.175), amber 73 (0.138), green 172 (0.121): 29 degrees between orange and amber.
  The opened tile is the same picture with `lift: 1` (its lights raised, still umber) and what was spared: the
  car on the hook (`T.towed(B, () => T.carSide(B, ...))` then `T.towHook(B)`) or with `T.bonnetUp(B, { t })`, and
  `T.rain(B, t)`. No hue but the ember. Frames 7 and 8, and `sheets.js` `ending`.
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
- No figure, hand or face. No legible number or word except `MECHANIC` on the card. No lamp on the car at all.
- No pale car, no second body style: every car in a drawn frame is `carQuarter`, `carSide` or `carTop` in dark tones.
- No tint over a stopped tile: the hue is the ember only.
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
1. The key is now `#f8c9b6` (hue 43); `tokens.firstTelling.key` still says `#f6c8bc` (hue 35). Move the token or
   rule that the book may differ. `tools/meter.cjs` counts the key as "orange" (hue within 20 degrees), as before.
2. Scenes that must follow the kit: see the art director's round 3 report (pale tone overrides, pillar
   coordinates, `drain: 1` to `night: 1`, the tile shader's tint).
