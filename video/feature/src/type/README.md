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
12-frame arrival, an 8-frame leave, the title's flight of 60 frames), never an instant. Four cues differ from the lock on the notes of
round 3's dailies, each derived from another event of `events.json` and each printed by `check.mjs` as a note for the editor: the
caption's start, the roll's return, the roll's rate (2 px a frame for the lock's 1.55) and the frame S13's type leaves. `check.mjs` proves it: it
moves every time in a copy of `events.json` by 3.25 s, loads the kit against the copy, and every text must move
by exactly 78 frames.

What a scene may pass is where its picture is (`x`, `y`), what its picture is like (`light`, `on`, `halo`,
`haloColour`), and numbers that only the picture knows on that frame (`lit`, `edgeX`).

## One function per text event (final lock of round 3: 660 s)

| Function | Events in `events.json` | Draws | Options a scene may need |
|---|---|---|---|
| `prologue` | T44, T45 | The Holmes sentence whole, in S11's four lines and S11's place (first baseline y 184), the comma hung after line 1, the attribution 60 px under the last line. Opacity only, twelve frames in and out | `halo`, `haloColour` |
| `endCard` | T02 | *The End*, Bodoni 160, centred. Leaves over eight frames ending at T02's `t1` | `on: 'light'` on the book's page (umber), `'dark'` for ink |
| `creditLine` | T03, T03b, T22, T23 | THE ROLL: two credits ranged left on one edge, moving 2 px a frame on whole pixels. S02: up through the bottom edge for four seconds, dead stop with the first on y 670 and the second's capitals half through the edge (141 px under). S03: runs back out of the foot of the frame in the rewind's first half second. S13: comes back standing as it halted (648.33), moves again at 649.08, and comes to rest item by item: first credit y 430 (654.08), second y 503 (655.5), both in the stones' colour. Leaves with all of S13's type at 658.0 to 658.5 | `on`, `x` |
| `counter` | T04, T05, T11, T12, T14, T16 | `CURBS LIT n OF N`, then `LIGHTS LIT n OF N` from the frame a lamp is a hundred lights; lower right. Never "worlds". Hidden where `events.json` lists `hidden` | `lit` (**required** while a gate is closing), `of`, `light`, `on`, `y` |
| `groupLabels`, `groupBoxes` | T06a to T06h | The four counts (mono 72, hue) and four names (Hanken 28, one line). Where two neighbouring names on one baseline come within 40 px, the right-hand one drops 36 px. `groupBoxes(g, o)` returns each count's and name's ink box for the same options: keep lamp heads out of them | `x` (four centres), `yCount`, `yName`, `stagger: false` |
| `stonesTag` | T07 | `ENOUGH TO ACT` (mono 24) and `85` at mono 46, both in ink | `x`, `y` (the foot of the stones in your view) |
| `stoneTags`, `verdictTags`, `insetStones` (in `src/type/stones.js`, not in the kit) | T07, T18's cue, the stones' inset | THE TWO LINES OF STONES (owner's note D3-5 on draft 3). The film now sets T07's cue with `stoneTags`, a row of zones: `WALK AWAY 85 · KEEP LOOKING · 85 BUY IT`, the figure centred on each line (x 288 and 1632, from truth's bar), the actions outside the lines, 40 px above the counter's line; the lock's words ENOUGH TO ACT are no longer set on the lot. `verdictTags` sets WALK AWAY beside the kit's 89 and nothing at the buy line (one figure on the verdict frame). `insetStones` is `inset` with the label THE TWO LINES OF STONES. A separate module so that only the lot, the river and the page change render key; `stonesTag` is kept for the stand-in and is no longer in the film | `x: [walk, buy]`, `y` |
| `rule` | T08a, T08b | The rule in two lines, Bodoni 72, with its band. Printed "curbs" | `y` (two baselines), `dim` |
| `listed` | T09 | `LISTED 15% UNDER` | `on: 'light'`, `x`, `y` |
| `plate` | T10a, T10b | The four likelihoods of the price at mono 46 in their hues; the caption *How often the price is this low* in Hanken 28, ink, centred under the span of the figures, 48 px below | `x` (four), `y` (one or four), `cx`, `cy` |
| `thirty` | T41 | `30`, mono 72 blue on an 8 px halo, beside the blue group's right edge: the readout's place and size | `edgeX` (**required**), `y`, `side` |
| `openingFigures` | T13a to T13d | The four likelihoods at the paper gate; blue first, the other three on their words | `x` (**required**, four), `y` (**required**), `paper` or `colours`, `align` |
| `readout` | T15, T42 | The whole percent of the blue share, riding the blue edge: 30 up to 46, later 46 down to 11. Call it on every frame; it draws in its two windows. Returns the value or null | `share` (**required** in perspective: the blue share on this frame, 0 to 1), `edgeX` (**required**), `y`, `light`, `side`, `min` |
| `oneHalf` | T17 | The rule at the middle of the valley and its tag | `x`, `y0`, `y1` |
| `strandCaptions` | T43a to T43c | A known fault / Hidden damage / Something else, Hanken 28, each centred on its strand | `x` (**required**: three strand centres, orange, green, amber), `y` (one or three) |
| `verdict` | T18 | `89`, mono 72, beside the stones; six frames in, no rise; never nearer than 40 px to an edge | `x`, `y`, `align`, `onWhite` |
| `holmes` | T19a to T19d, T20, T21, ember-wave-1 to 3 | The sentence line by line in the prologue's place, the three strikes (the shadow takes half as much from *whatever remains,* as from the lines it strikes), the title: w and r leave with "ever", W and R are drawn in over ten frames, the tails never jump | `x`, `y`, `mid` |
| `pageCaption` | T46 | *What Remains*, Bodoni 72, at the head of the right-hand column (`CAPTION_AT`), one second BEFORE the page draws in (`CUE.caption.in`, 584.33; the lock's T46 is 586.04). Holds full strength across S12's one dissolve | `x`, `y` |
| `address` | T39 | The address in five states: small under the caption; small in the lower right corner through the page; on "Go on" the four-hue rule is drawn left to right and the address arrives under it by opacity, at reading size (mono 46) at `ADDRESS_AT` (y 200, above the delta), standing to 653.5; then it goes as the lamp comes up and returns as the roll's last line, mono 24 in ink, at rest on the foot line from 655.5. Leaves with S13's type | `x`, `y`, `yEnd` |
| `inset`, `insetAt` | the six `inset-*` picture events | `insetAt(T, o)` gives `{ id, a, k, box, label, scene }`: blit the story frame into `box` at strength `a`. `inset` draws the hairline frame and the label under it | `y` (top of the box; default centred), `x` |
| `caseLabel` | T26a to T38a | One case's plain name, Hanken 18 in two lines, centred on `x`, first baseline `y`. `size: 'name'` sets Hanken 28 for a delta in two rows | `n` (**required**), `x`, `y`, `alpha`, `maxWidth`, `size` |
| `caseForward`, `caseForwardAt` | (the `forward` of T26a, T28a, T34a) | The forward case's name on one line, Hanken 46 in ink, alone (the page's question is not set: it could not be read in two seconds; `question: true` restores it). Returns the case | `x`, `y`, `maxWidth`, `question` |
| `attributions` | T40 | The six lines the sample licences ask for: the roll's third item, following the second credit up and at rest with it (y 588 to 708) from 655.5 | `x`, `y` |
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
- `Type.ADDRESS_AT`, `Type.addressRuleBox()`, `Type.addressBox()`, `Type.CAPTION_AT`, `Type.INSET`: where the address, the caption and an inset stand.
- **The layout of S12, one rule.** `Type.PAGE_COLUMN`: the page keeps left of x 1240; the column x 1264 to 1824 is the kit's (caption and
  address at its head, insets and labels in its middle, the small address at its foot). `Type.pageBoxes(g)` gives every box as
  `[x0, y0, x1, y1]`; `check.mjs` section 4b fails if one of the kit's leaves the column or two of them touch. `addressBox()` is the
  band the address needs dark at reading size (x 830 to 1824, y 127 to 211): keep the delta and the page's headings out of it.
- `Type.rollAt(T)`, `Type.ROLL_AT`, `Type.typeOutAt(T)`: where the roll of S13 is, and the strength at which S13's type leaves (658.0 to 658.5).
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
- A function multiplies `g.globalAlpha` and restores it, so dissolves and fades made by the engine work. The one exception is the
  caption and the small address of S12, which stand on both sides of a dissolve and are set at full strength on a layer that is in one.

## The shots that are only type

`cr_prologue` (S00), `endcard` (S02 and S03 to the rewind), `holmes` (S11), `credits` and `lastcard` (S13) are in
`src/scenes/`, registered in `src/timeline.d/credits.json`. `cr_prologue`, `credits` and `lastcard` take their
picture from the kerb team's `kA_night` (the lamp, its beam and its pool; the prologue asks it for `beam: 29`, which clears the unlit car). `endcard` is a
page of the picture book: register it with `look: { grain: 0.6 }`. The rewind is the editor's picture: its `type`
hook calls `endcard.typeAt(ctx, g, T)` (T is film time), which draws for the rewind's first half second only.
Draft 2's credits (`cr_figure`, `cr_page`, `cr_cases`, `cr_footage`, `cr_capture.cjs`) are parked in `src/type/parked/`:
they do not load against this lock and nothing registers them.

## Checking

```bash
node src/type/check.mjs      # every text event against events.json (must end "no differences"), the clock test, sizes, holds, attributions
node src/type/check.mjs --all   # the same, listing every event
bash src/type/stills.sh      # the type-only shots, the real film frames under every other text event, and three full-size motion strips, into out/stills/titles3/r2
node tools/still.cjs --timeline src/type/timeline.type.json --t 10:50     # the type-only shots in a test cut, the bench between them
```
