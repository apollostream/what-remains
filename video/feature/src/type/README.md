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

**Strings and times are not arguments.** The kit reads both from `src/events.json` (the `text` and `picture`
lists, by id, using their frame numbers). After the edit lock those follow the recorded voice. When the editor
rebuilds `events.json` the type moves with it and no scene changes. If an event the kit needs is missing from
`events.json`, importing the kit throws and names the id.

What a scene may pass is where its picture is (`x`, `y`), what its picture is like (`light`, `on`, `halo`,
`haloColour`), and numbers that only the picture knows on that frame (`lit`, `edgeX`).

## One function per text event

| Function | Events in `events.json` | Draws | Options a scene may need |
|---|---|---|---|
| `endCard` | T02 | *The End*, Bodoni 160, centred | `on: 'light'` on the warm ground (dark type), `'dark'` for ink |
| `creditLine` | T03, T22, T23 | The director's credit rising, halting at y 670, dimming for the rewind; in S12 finishing its rise to y 372; the second credit under it | `on`, `halo` and `haloColour` over the rewind |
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
| `holmes` | T19a to T19d, T20, T21, ember-wave-1 to 3 | The sentence in four lines, the attribution, the gate's shadow three times, the two lit words becoming the title | `x`, `y`, `mid` |
| `assumption` | T24 | The assumption, fine print, lower left | `cutOut: true` to leave on a cut |
| `pageTag` | T25 | `THE PAGE` | `haloColour` |
| `caseName` | T26a to T38b | The index and name of the case on screen | `maxWidth` (room for the name; wider names take two lines), `n` |
| `attributions` | T40 | The five lines the sample licences ask for | `y` |
| `lastCard` | T39 | The address and the four-hue rule above it | `y` |

`T01` (`MECHANIC` on the card) is a prop inside the picture and is not set by the kit.

## Things the kit tells a scene

- `Type.CUE`: every cue the kit uses, in film seconds, derived from `events.json`. Read it; do not write it.
- `Type.counterAt(T)`: `{ lit, of, alpha, light, gate }` or `null`. `lit` is `null` while a gate is closing.
- `Type.caseAt(T)`: the case on screen, 1 to 13, or 0.
- `Type.fade(T, t0, t1, opts)`: `{ a, rise }`, the opacity and remaining rise of a text on from `t0` to `t1`.
  Use it only to make a picture element arrive with a text.
- `Type.C` (colours), `Type.SIZE` (the six sizes), `Type.GRID` (margins, the foot line, the four group centres).
- `Type.exposed(ctx, hex, light)`: a colour "exposed with the frame" and held to the legibility floor.
- `Type.mono`, `Type.hanken`, `Type.bodoni`: the three faces, for a label the list above does not have. Ask the
  title designer first: the film has fewer than forty text events on purpose.

## Rules the kit keeps so that scenes do not have to

- Three faces: Bodoni Moda italic for judgement, Hanken Grotesk for statement, Spline Sans Mono for measurement.
- Six sizes: 18, 24, 28, 46, 72 and 160 px.
- Type over a moving picture stands on a halo of the picture's dark. There are no boxes.
- Held type sits on whole pixels. Type is never motion blurred: it is drawn once a frame on its own layer.
- A function multiplies `g.globalAlpha` and restores it, so dissolves and fades made by the engine work.

## The shots that are only type

`endcard`, `holmes`, `credits`, `cr_figure`, `cr_page`, `cr_cases` and `lastcard` are scenes in `src/scenes/`.
They are registered in `src/timeline.d/credits.json`. The rewind (107.0 to 115.0) is another team's picture:
its `type` hook calls `endcard.typeAt(ctx, g, T, { on: 'light' })` (or `'dark'` once the picture has drained) to
keep the halted credit and the counter over it.

## Checking

```bash
node src/type/check.mjs      # every text event against events.json, the six sizes, holds, the attributions
bash src/type/stills.sh      # every text event at its hold and in mid-transition, into out/titles/stills
node tools/still.cjs --timeline src/type/timeline.type.json --t 9:30      # the type-only shots in a test cut
```
