# The flipbook

A rough storyboard-with-sound of the 9:40 film, cut reel by reel so the owner can judge story and shape before anything
expensive is built. Still pictures held 2 to 6 seconds, the real narration, rough music. The script that governs is
`out/proof/voice_buyer/script_buyer.md` (the buyer speaks as "I"; there is no child).

    cd video/feature
    python3 src/flipbook/build.py src/flipbook/reel1.json --check    # print the cut and its warnings; writes nothing
    python3 src/flipbook/build.py src/flipbook/reel1.json --sheet    # out/flipbook/reel1.mp4, reel1.cut.json, reel1_sheet.png

About 35 seconds for a 2:30 reel. Output: 960x540, 24 fps, H.264 + AAC, reel label top left, film timecode (m:ss:ff) top right.
The output is named after the reel file. Needs python3 with Pillow, and ffmpeg.

## The reel file (`reel<N>.json`)

    { "label": "FLIPBOOK reel 2 (rough)",
      "start": 150.0,              film time (s) at which this reel starts; the burned-in timecode runs from it
      "end": 265.0,                optional; else the last panel or voice line decides. Extended if the voice needs it.
      "panels": [ ... ], "voice": [ ... ], "music": [ ... ] }

All times are FILM seconds (not seconds into the reel).

**A panel** has `start` and ONE picture source; it holds until the next panel starts (or for `dur`, then black).

    { "start": 152.0, "image": "out/proof/lamps/C_street_still.png" }        any still, path from video/feature/
    { "start": 156.0, "frame": ["out/what-remains-draft3.mp4", 171.5] }      a frame of a film file at that second (cached in out/flipbook/cache)
    { "start": 160.0, "card": "The river: first narrows, 3,725 left" }       no still yet: white words on dark grey
    optional on any panel:
      "dissolve": 1.0              seconds of cross-dissolve in from the previous panel (else a cut)
      "push": 0.05                 a slow push-in: 5 per cent larger by the panel's end
      "crop": [x, y, w, h]         fractions of the source picture, before fitting
      "caption": "[the tune halts]"  one line in the bottom bar (an editor's note or a figure; check figures against truth/facts.mjs)
      "note": "..."                for the next editor; not shown

Pictures are fitted whole inside 960x540 on black. An `image` that does not exist becomes a card naming the missing file.

**A voice line** is `{ "id": "Y0401", "start": 152.5 }`. The wav and the pause the script asks for after it are looked up
in `out/flipbook/voice/lines.json` at every run, so a re-recorded take is picked up by re-running. A line with no
recording yet is left silent with a warning. The tool warns when a line runs into the next or the script's pause is cut short;
it never moves a line: change `start` yourself. `"gain_db"` is optional.

**A music segment** is `{ "src": "out/music/stems/mix.wav", "in": 132.0, "start": 150.0, "dur": 55.0, "under": 12,
"fade_in": 1.0, "fade_out": 2.0 }`: `dur` seconds of `src` from `in`, laid at film time `start`. `under` (default 12)
measures the segment and sets it that many LU under a -18 LUFS voice; `"gain_db"` sets a gain by hand instead. To stop
the tune dead, end the segment there with no `fade_out`. `out/music/stems/mix.wav` is draft 3's score on draft 3's clock
(its first-telling tune stops dead at 115.0 s).

The tool warns about panels held under 2 or over 6 seconds; these are warnings, not errors.

## Stills made for the flipbook (copies of proof code; the proofs are untouched)

- `table.js` (from `src/proof/table/table.js`): the 2x2 payoff table. Buy row above (lit house at dusk | tow in the rain),
  walk row below (two IDENTICAL bus windows), divider at the chance of a good car, slant halved, walk row lightened.

      node tools/still.cjs --scene ../flipbook/table --half --out out/flipbook/stills --t <0|1|2|3> --name table_x --opts '{...,"look":{"grain":0.6}}'

  `--t` 0, 1, 2, 3 gives 55, 29.5, 46.1, 11.3 (from truth/facts.mjs); 10 to 17 are eight steps from 46.1 to 11.3.
  opts: `"stage"`: `"full"` (the lit house alone, whole frame), `"sound"` (buy row undivided, nothing under it),
  `"four"` (divided in four, only the good-car quarter printed), `"buy"` (buy row printed, walk row blank), default all;
  `"mode":"walk"` (the walk row alone); `"bar":0.85` (a white rule on the buy row), `"bar2":0.15` (on the walk row);
  `"dark":0.86` (the buy row put out, after the walk). About 5 s a still. The file is written as `<name>_t0000.000_s0.5.png`.
- `curb.js` (from `src/proof/shadows/a.js`): Shot K with the seller's shadow by the car and one buyer's shadow.
  opts `"bx"` (buyer's place in metres across the pool, omit for none), `"walk"` (stride phase), `"hand":1`. About 37 s a still.
- `out/flipbook/stills/`: `table_{full,sound,four,buy,all55,bar85,bars,walk}.png`, `curb_{0,2,3,4,5}.png`.
- `curb.js` with `"fig":1` also draws the people themselves as back-lit silhouettes where their shadows start (ruling: in a
  wide shot the casters are seen). Stills: `out/flipbook/stills/curb_f{0,2,3,4,5}.png` (opts: `{}`, `bx -1.9 walk 0.8`,
  `bx -0.6`, `bx 6.3 walk 0.3`, `bx 2.75 hand 1`, each with `"fig":1`). About 50 s a still. Without `fig` nothing changed.
- `curb.js` with `"buyer":"trousers"` draws the buyer in a hip-length coat and trousers, no hat (to match reel 3's buyer).
  Reel 1 uses `out/flipbook/stills/curb_t{2,3,4,5}.png` (opts as for `curb_f*`, plus `"buyer":"trousers"`; `curb_t4` is `bx 8.6`,
  past the car's nose with the mist behind). `curb_f0` (seller alone) is unchanged.
- `curb_t6.png` (`bx 0.55`, no `hand`): the buyer standing beside the seller, hands at the sides; reel 1 panels 12 and 13. `curb_t5` (arm out) is no longer used.
