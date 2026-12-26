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

## One function per text event

| Function | Events in `events.json` | Draws | Options a scene may need |
|---|---|---|---|
| `endCard` | T02 | *The End*, Bodoni 160, centred. It stands whole until T02's last frame and is cut: no fade over the rewind | `on: 'light'` on the book's page (umber type), `'dark'` for ink |
| `creditLine` | T03, T22, T23 | The director's credit rising, halting at y 670 and standing there, unchanged, over the rewind; in S12 finishing its rise to y 372; the second credit on one line 48 px under it (arriving over 6 frames), ranged left on the first credit's left edge; both leave over the 8 frames that end at T22's `t1` | `on` (`'dark'` once the rewind's picture has gone dark: the kit's grey, on one frame) |
| `counter` | T04, T05, T11, T12, T14, T16 | `WORLDS LIT n OF N`, lower right | `lit` (**required** while a gate is closing: the lights lit on that frame), `of`, `light` (share of the opening light), `on`, `y` |
| `groupLabels` | T06a to T06h | The four counts in their hues and the four names | `x` (four centres), `yCount`, `yName` |
| `stonesTag` | T07 | `ENOUGH TO ACT 85` at the foot of the stones | `x`, `y` |
| `rule` | T08a, T08b | The rule in two lines, Bodoni 72, with its band | `y` (two baselines), `dim` |
| `listed` | T09 | `LISTED 15% UNDER` | `on: 'light'` over the bright tag, `x`, `y` |
| `plate` | T10a, T10b | The four likelihoods of the price and their caption | `x`, `y` |
| `openingFigures` | T13a to T13d | The four likelihoods at the paper gate | `x` (**required**, four), `y` (**required**), `paper` or `colours`, `align` |
| `readout` | T15 | The whole percent riding the blue edge. Returns the value | `edgeX` (**required**: the blue edge on that frame), `light`, `side` |
| `oneHalf` | T17 | The rule at the middle of the valley and its tag | `x`, `y0`, `y1` |
| `verdict` | T18 | `89` beside the stones | `x`, `y`, `onWhite` |
| `holmes` | T19a to T19d, T20, T21, ember-wave-1 to 3 | The sentence in four lines, the attribution one line under it, the gate's shadow three times, then the two lit words becoming the title in the light: "ever," goes and the gap closes in 12 frames, w and r become W and R on one frame, and the words travel and grow for 48 more, at full strength on every frame. The type layer must hold nothing else: the shade falls on every letter already drawn | `x`, `y`, `mid` |
| `assumption` | T24 | The assumption, mono 24 in the kit's grey, lower left; on with the figure's first frame and off with its last, no fade | `x`, `y` |
| `pageTag` | T25 | `THE PAGE` | `haloColour` |
| `caseName` | T26a to T38b | The index and name of the case on screen, one line, one baseline for all thirteen | `maxWidth` (the room the picture leaves; a name that does not fit throws), `n` |
| `attributions` | T40 | The six lines the sample licences ask for, the Salamander clause first and its licence address under it (set as the film's address is, hung in two characters), on the address's left edge; a line that passes the rule's right end throws. Steps 11 to 16 of a 24 px leading under the address, so the last baseline is the foot line. Arrives over 6 frames | `x`, `y`, `halo` |
| `lastCard` | T39 | The address and the four-hue rule above it, whole on the first frame | `y` |
| `lastRule`, `lastRuleBox` | (T39's rule) | The rule alone, and where it stands: `cr_cases` lets the delta fall into it and hands over on the cut | `y` |

`T01` (`MECHANIC` on the card) is a prop inside the picture and is not set by the kit.

## Things the kit tells a scene

- `Type.CUE`: every cue the kit uses, in film seconds, derived from `events.json`. Read it; do not write it.
- `Type.counterAt(T)`: `{ lit, of, alpha, light, gate }` or `null`. `lit` is `null` while a gate is closing.
- `Type.caseAt(T)`: the case on screen, 1 to 13, or 0.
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

`endcard`, `holmes`, `credits`, `cr_figure`, `cr_page`, `cr_cases` and `lastcard` are scenes in `src/scenes/`.
They are registered in `src/timeline.d/credits.json`. `cr_page` and `cr_cases` show the credits' own footage of
the real page, in `out/credits/`; `node src/scenes/cr_capture.cjs` films it again (about three minutes).
`endcard` is a page of the picture book (`src/book/`): register it with `look: { grain: 0.6 }` as every drawn shot.
The rewind (107.0 to 115.0) is another team's picture: its `type` hook calls `endcard.typeAt(ctx, g, T, { on })` (T is
film time; `on` is `'light'`, the default, or `'dark'`) to keep *The End* for its half second and the halted credit and
the counter over it. `src/type/_rewind.js` is a bench for that type over the art director's six style frames.

## Checking

```bash
node src/type/check.mjs      # every text event against events.json (must end "no differences"), the clock test, sizes, holds, attributions
node src/type/check.mjs --all   # the same, listing every event
bash src/type/stills.sh      # every text event at its hold and in mid-transition, into out/titles/stills
node tools/still.cjs --timeline src/type/timeline.type.json --t 9:30      # the type-only shots in a test cut
```
