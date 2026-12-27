# The type kit

Every letter and figure the film sets is drawn by `src/type/type.js`. A scene does not set type of its own
(director's ruling 17). It calls one function per text event from its `type` hook:

```js
import * as Type from '../type/type.js';
export function type(ctx, g, t, opts) {
  const T = START + t;                       // FILM time in seconds. The kit works in film time only.
  Type.counter(ctx, g, T, { lit: litOnThisFrame });
  Type.plate(ctx, g, T);
}
```

Every function has the same four arguments: `ctx` (the engine's context), `g` (the Canvas2D type layer the
engine hands to `type`), `T` (film seconds) and `o` (options, all optional). A function draws only while its
event is on screen and does nothing at any other time, so call it on every frame and do not test the time
yourself.

**Strings and times are not arguments, and the kit has none of its own** (director's ruling 31). It reads both
from `src/events.json` (the `text`, `picture`, `shots` and `sequences` lists, by id, using their frame numbers).
When the editor rebuilds `events.json` the type moves with it and no scene changes. If an event the kit needs is
missing, importing the kit throws and names the id. What the kit does hold is lengths of its own animation (a
12-frame arrival, an 8-frame leave, the title's flight of 60 frames), never an instant. `check.mjs` proves it: it
moves every time in a copy of `events.json` by 3.25 s, loads the kit against the copy, and every text must move
by exactly 78 frames.

What a scene may pass is where its picture is (`x`, `y`), what its picture is like (`light`, `on`, `halo`,
`haloColour`), and numbers that only the picture knows on that frame (`lit`, `edgeX`).

## One function per text event (final lock of round 3: 660 s)

| Function | Events in `events.json` | Draws | Options a scene may need |
|---|---|---|---|
| `prologue` | T44, T45 | The Holmes sentence whole, in S11's four lines and S11's place, the comma hung after line 1, the attribution one line under. Opacity only, twelve frames in and out | `halo`, `haloColour` |
| `endCard` | T02 | *The End*, Bodoni 160, centred. Leaves over eight frames ending at T02's `t1` | `on: 'light'` on the book's page (umber), `'dark'` for ink |
| `creditLine` | T03, T03b, T22, T23 | THE ROLL: two credits 141.4 px apart, ranged left on one edge. S02: up through the bottom edge at 37.2 px/s, one rate, four seconds, dead stop with the second line's capitals half through the edge. S03: runs back out of the foot in the rewind's first half second. S13: comes in again as it stood and finishes its rise; both lines at rest at 655.5 | `on`; in S13 `x` (default `ADDRESS_AT.x`), `halo` |
| `counter` | T04, T05, T11, T12, T14, T16 | `CURBS LIT n OF N`, then `LIGHTS LIT n OF N` from the frame a lamp is a hundred lights; lower right. Never "worlds". Hidden where `events.json` lists `hidden` | `lit` (**required** while a gate is closing), `of`, `light`, `on`, `y` |
| `groupLabels`, `groupBoxes` | T06a to T06h | The four counts (mono 72, hue) and four names (Hanken 28, one line). `groupBoxes(g, o)` returns each count's and name's ink box for the same options: keep lamp heads out of them | `x` (four centres), `yCount`, `yName` (one value or four) |
| `stonesTag` | T07 | `ENOUGH TO ACT` (mono 24) and `85` at mono 46, in ink | `x`, `y` (the foot of the stones in your view) |
| `rule` | T08a, T08b | The rule in two lines, Bodoni 72, with its band. Printed "curbs" | `y` (two baselines), `dim` |
| `listed` | T09 | `LISTED 15% UNDER` | `on: 'light'`, `x`, `y` |
| `plate` | T10a, T10b | The four likelihoods of the price at mono 46 in their hues, and the caption | `x` (four), `y` (one or four), `cx`, `cy` |
| `thirty` | T41 | `30`, mono 72 blue, beside the blue group's right edge: the readout's place and size | `edgeX` (**required**), `y`, `side` |
| `openingFigures` | T13a to T13d | The four likelihoods at the paper gate; blue first, the other three on their words | `x` (**required**, four), `y` (**required**), `paper` or `colours`, `align` |
| `readout` | T15, T42 | The whole percent of the blue share, riding the blue edge: 30 up to 46, later 46 down to 11. Call it on every frame; it draws in its two windows. Returns the value or null | `share` (**required** in perspective: the blue share on this frame, 0 to 1), `edgeX` (**required**), `y`, `light`, `side`, `min` |
| `oneHalf` | T17 | The rule at the middle of the valley and its tag | `x`, `y0`, `y1` |
| `strandCaptions` | T43a to T43c | A known fault / Hidden damage / Something else, Hanken 28, each centred on its strand | `x` (**required**: three strand centres, orange, green, amber), `y` (one or three) |
| `verdict` | T18 | `89`, mono 72, beside the stones; six frames in, no rise | `x`, `y`, `align`, `onWhite` |
| `holmes` | T19a to T19d, T20, T21, ember-wave-1 to 3 | The sentence line by line in the prologue's place, the three strikes, the title | `x`, `y`, `mid` |
| `pageCaption` | T46 | *What Remains*, Bodoni 72, ranged left: the caption that introduces the page | `x`, `y` (default `CAPTION_AT`) |
| `address` | T39 | The address in four states: small under the caption; small in the lower right corner through the page; growing on "Go on" straight up its right edge; at reading size (mono 46) under its four-hue rule at `ADDRESS_AT`, to the last frame | `x`, `y` (the caption's, for state 1) |
| `inset`, `insetAt` | the six `inset-*` picture events | `insetAt(T, o)` gives `{ id, a, k, box, label, scene }`: blit the story frame into `box` at strength `a`. `inset` draws the hairline frame and the label under it | `y` (top of the box; default centred), `x` |
| `caseLabel` | T26a to T38a | One case's plain name, Hanken 18 in two lines, centred on `x`, first baseline `y` | `n` (**required**), `x`, `y`, `alpha`, `maxWidth` |
| `caseForward`, `caseForwardAt` | (the `forward` of T26a, T28a, T34a) | The forward case's name on one line, Hanken 46, and the page's question under it, Bodoni 28. Returns the case | `x`, `y`, `maxWidth` |
| `attributions` | T40 | The six lines the sample licences ask for: the roll's third item, at rest on the foot line from 655.5 | `x`, `y` |
| `lastCard` | (S13) | `address` + `creditLine` + `attributions`: all the type of S13 | |

`T01` (`MECHANIC` on the card) is a prop inside the picture and is not set by the kit. The silent figure, its
assumption (T24), THE PAGE (T25) and the case indices are gone from the lock, and so from the kit.

`src/type/page.json` is the kit's one file of strings that are not in `events.json`: the thirteen cases in plain
words (with their two-line breaks and the page's question for each) and the six inset labels. The kit refuses to
load if `events.json`'s working names for the cases change under it.

## Things the kit tells a scene

- `Type.CUE`: every cue the kit uses, in film seconds, derived from `events.json`. Read it; do not write it.
- `Type.counterAt(T)`: `{ lit, of, alpha, light, gate }` or `null`. `lit` is `null` while a gate is closing.
- `Type.caseForwardAt(T)`: the case brought forward, or 0. `Type.insetAt(T)`: the inset on screen, or null.
- `Type.ADDRESS_AT`, `Type.addressRuleBox()`, `Type.CAPTION_AT`, `Type.INSET`: where the address card, the caption and an inset stand.
- `Type.holmesShade(ctx, T)`: the bars of the gate's shadow on the frame at `T`, as `[{ y0, y1, pen, depth, tilt }]`
  (upper and lower outer edge at x 960, penumbra width, share of light taken, slope). `holmes` draws them on the
  letters; the scene `holmes.js` draws the same bars on the breath of light under the sentence.
- `Type.fade(T, t0, t1, opts)`: `{ a, rise }`, the opacity and remaining rise of a text on from `t0` to `t1`.
  Use it only to make a picture element arrive with a text.
- `Type.C` (colours), `Type.SIZE` (the six sizes), `Type.GRID` (margins, the foot line, the four group centres).
- `Type.exposed(ctx, hex, light)`: a colour "exposed with the frame" and held to the legibility floor.
- `Type.mono`, `Type.hanken`, `Type.bodoni`: the three faces, for a label the list above does not have. Ask the
  title designer first: the film has fewer than forty text events on purpose.

## Rules the kit keeps so that scenes do not have to

- Three faces: Bodoni Moda italic for judgement, Hanken Grotesk for statement, Spline Sans Mono for measurement.
- Six sizes: 18, 24, 28, 46, 72 and 160 px (director's ruling 17). `src/tokens.json` still lists the script's
  fourteen; `Type.SCRIPT_SIZE` says which step each of them is set at.
- The tertiary grey is `#9aa29b` (measured 7.1 to 1 on the ground at dailies), not the script's `#7d857f`, which
  measured 5.1 to 1 at 16 to 18 px and is kept only for the second line of the silent figure. `src/tokens.json`
  still names the script's value: the director has been asked to record the ruling there.
- Type over a moving picture stands on a halo of the picture's dark. There are no boxes.
- Type that must stay on a picture it does not belong to (the halted credit and the counter over the rewind) does
  not change: the same ink, weight and place as on the end card, flat, with no edge, halo or box. The picture runs
  backwards under type that stands still. Umber cannot be read on a dark picture, so the rewind must keep the two
  lines it stands on quiet and light (y 640 to 680 across the middle, and the counter's corner), and passes
  `on: 'dark'` once, when its picture gives way to the photographed kerb.
- **Edges.** Everything ranged left stands on x 96 and everything ranged right ends on x 1824 (`GRID.left`,
  `GRID.right`): the counter, the tags, the assumption, THE PAGE, the case index, the page's own column in `cr_page`,
  the river plate and the delta's mouths in `cr_cases`. The centred axis (x 960) is for Bodoni titles, the halted
  credit, and the last card's one column, which is as wide as the address and centred as a block (x 463 to 1457).
  The two credits of S12 keep the halted credit's own left edge (x 572), because that is where it stood when the
  film stopped. The plate and the delta also keep 96 px at the top and the foot.
- On the picture book's pages type is printed in the book's darkest paint (`PAL.umber` of `src/book/palette.js`).
- Held type sits on whole pixels. Type is never motion blurred: it is drawn once a frame on its own layer.
- A function multiplies `g.globalAlpha` and restores it, so dissolves and fades made by the engine work.

## The shots that are only type

`cr_prologue` (S00), `endcard` (S02 and S03 to the rewind), `holmes` (S11), `credits` and `lastcard` (S13) are in
`src/scenes/`, registered in `src/timeline.d/credits.json`. `cr_prologue`, `credits` and `lastcard` take their
picture from the kerb team's `kA_night` (the lamp, its beam and its pool after the car has gone). `endcard` is a
page of the picture book: register it with `look: { grain: 0.6 }`. The rewind is the editor's picture: its `type`
hook calls `endcard.typeAt(ctx, g, T)` (T is film time), which draws for the rewind's first half second only.
`cr_figure`, `cr_page`, `cr_cases`, `cr_footage` and `cr_capture.cjs` are draft 2's credits; nothing registers
them and they do not load against this lock.

## Checking

```bash
node src/type/check.mjs      # every text event against events.json (must end "no differences"), the clock test, sizes, holds, attributions
node src/type/check.mjs --all   # the same, listing every event
bash src/type/stills.sh      # every text event at its hold and in mid-transition, into out/stills/titles3
node tools/still.cjs --timeline src/type/timeline.type.json --t 10:50     # the type-only shots in a test cut, the bench between them
```
