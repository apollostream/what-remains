# truth/ : what to import for what

No department types a number about the car. It imports one of these, or quotes what one of them prints.
All paths are from `video/feature/`.

| You need | Import or read | Notes |
|---|---|---|
| Priors, likelihoods, shares by stage, the bar, whole counts, decibans, the page's formatting | `truth/facts.mjs` | The only source. `node truth/facts.mjs` prints the tables; `--json` for Python. |
| The ten thousand lights, the hundred lamps, strand widths, gates, stones, light levels, the two paths, the hundred endings | `truth/lights.mjs` | Computed from `facts.mjs`. Works in Node and in the browser. `node truth/lights.mjs` tests, prints, and writes the JSON. |
| The same, from Python | `out/truth/lights.json` | Written by `lights.mjs`; never edit. Regenerate with `node truth/lights.mjs --quiet`. |
| When anything happens: sequences, shots, every string of type, picture, music and sound cues, narration, in seconds, frames and bars | `src/events.json` | Written by `node truth/events.build.mjs`; never edit. Change a time in `events.build.mjs`. |
| To check your own frame, text or mix | `truth/audit.mjs` | See below. |
| To check the data against the script | `python3 truth/check_events.py` | Runs the script generator's assertions and compares. Writes nothing. |

## lights.mjs

A light is an index, 0 to 9,999. `index = lamp * 100 + sy * 10 + sx`; `lamp = row * 20 + column` (0 to 99, read like a page);
kinds are 0 blue, 1 orange, 2 green, 3 amber, by column: 11, 4, 3, 2.

- `LIGHTS.kind`, `.lamp`, `.sx`, `.sy`, `.gates` are typed arrays of 10,000. `gates[i]` is how many gates the light passes (0 to 3).
  The three flags are `gates >= 1` (price), `>= 2` (folder), `>= 3` (door), so they nest. `isLit(i, stage)` is the rule: lit if every flag so far is true.
- `LIGHTS.rand[0..3]` are 16-bit seeded values for motion; `u(i, j)` gives them in (0, 1). Suggested: 0 phase along the stream, 1 speed, 2 flicker, 3 size. Take what you need; do not call `Math.random`.
- `LIGHTS.rank[stage][i]` is the light's place among the lit lights of its kind, from the blue bank (-1 if dark). `levelX(i, stage)` spreads a strand's lights evenly over its width; `gateX(i, stage)` over its opening; `lotXY(i)` is its place in the lot. A kind's lights never overtake each other, so a levelling is one monotone slide.
- `LAMPS[l]`: `col`, `row`, `kind`, `x`, `y`, `cx`, `cy`, `lit` (1, 0.25 or 0 after the price), `strike` (0 to 1, when it goes out in the strike), `quarter`, `you`. `QUARTER_LAMP` and `YOU_LAMP` are the two lamps the script singles out.
- `COUNT[stage][kind]`, `LIT`, `EMBERS`, `COUNTERS`, `counterText(lit, of)`.
- `STRAND_PX[stage]`, `STRAND_X[stage]` (five boundaries), `BLUE_EDGE_X`, `STONES.x`, `PROBLEM_WATER`, `GATES[k]` (`px`, `exact`, `x0`, `figures`), `EXPOSURE` (`light`, `gain`, `stops`), `PATHS.told.x` and `PATHS.other.x`.
- `ENDINGS.tiles[t]`: `col`, `row`, `kind`, `warm`, `hero`, `stop`; `ENDINGS.counts` is 11, 46, 30, 13; `ENDINGS.hero` is the tile the camera enters.

Stage 0 is the lot before the price; 1, 2, 3 are after the price, the folder, the door. All x are pixels of the 1,920 frame.
y is for the 804 active picture. Everything is seeded from 1890 and identical on every machine.

Two things are conventions of this module and not rulings of the script: openings sit in the middle of their arriving strand (`GATES[k].x0`),
and the lit lamps are balanced by column so that the water leaving the lot is even across each band.

## events.json

`sequences`, `shots` (the script's numbered visual items; `in` says cut or continuous), `shot_k` (four uses, 120 frames each), `text`
(every string, with `role`, `font`, `size_px`, `colour`, times; `event` groups strings that arrive together), `picture`, `exposure` and
`blue_edge` (tracks without gaps), `music`, `sound`, `digital_zero`, `key_sounds`, `stone_clicks`, `narration`, `quiet`.

Every moment has `t` (seconds), `f` (frame, `round(t * 24)`), `bar` (1 to 242) and `beat_s` (seconds into the bar); every interval
has `t0`, `t1`, `f0`, `f1` (first frame after it). `src: "script"` means the script writes that instant; `src: "derived"` means it was planned
here and `why` says how. Sequence starts are fixed. Inside a sequence the editor moves events with the recorded narration: move them in
`events.build.mjs`, rebuild, and run `check_events.py`.

## audit.mjs

```
node truth/audit.mjs                     self-test; then the narration, the strings in events.json, and the script
node truth/audit.mjs --state 262         what must be true of the picture at film time 262 s
node truth/audit.mjs --frame claim.json  check what your scene says it shows (add --verbose to see the passes)
node truth/audit.mjs --text FILE...      every number in a text that is not a fact, a time or a production number
node truth/audit.mjs --narration [FILE]  the strict audit of spoken lines
```

A frame claim is JSON: `t` (film time) and whatever the scene draws: `texts`, `lit`, `of`, `lit_by_kind`, `widths`, `blue_edge`, `stones_x`,
`openings`, `light`, `gain`, `readout`, `tiles_by_kind`, `warm_tiles`, `chord`, `numbers`. See `truth/frame-claim.example.json`. Have your scene
write the claim from the same variables it draws with, not from constants. Exit code 1 means a FAIL. From JavaScript:
`import { auditFrame, stateAt, auditSpoken, auditText } from "./audit.mjs"`.

The audit is a report, not a verdict. It cannot tell that a legal number is attached to the wrong thing, and it has not seen your pixels.
A person reads every hit.

## Before you hand over

```
node truth/facts.mjs | head -1 && node truth/lights.mjs --quiet && node truth/events.build.mjs --check && python3 truth/check_events.py && node truth/audit.mjs
```
