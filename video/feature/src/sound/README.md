# Sound: the designed sounds, the beds, the two stems

No recording exists. Every sound in the film is synthesised in Python from the behaviour of the thing it is
(struck bodies as decaying partials, contacts of finite length, filtered and gated noise, grains placed one by
one), seeded with the film's seed, and placed in film time from the same files the picture reads.

```text
node   src/sound/river_export.mjs    the picture's river state -> out/sound/river_track.json   (3 s)
python src/sound/build.py            -> out/sound/fx.wav, bg.wav, street_bed.wav, cues.json, cues.md   (5 min cold, 1 min warm)
python src/sound/qc.py               -> out/sound/qc.md, out/stills/sound/*.png, out/sound/excerpts/ (with listen.html)   (2 min)
python src/sound/audition.py         each sound alone -> out/sound/auditions/, auditions.md, out/stills/sound/audition_*.png
```

| File | What it holds |
|---|---|
| `lib.py` | Filters, struck bodies (`modal`, `strike`, `contact_gain`), the three spaces (`lot`, `hall`, `scatter_ir`), panning, loudness. |
| `palette.py` | The sounds, one function each, with the material and the physics stated in its docstring. |
| `build.py` | Placement. The whole balance is the table `LV` at the top. Heavy layers are cached under `out/tmp/sound/cache/`. |
| `river_export.mjs` | Reads `src/river/state.js` (read-only): light, strand edges, exposure and resolve per frame; when each lamp goes out; when and where each light stops against the paper and the steel; every touch of the lights that tick against the steel. |
| `spec.py`, `qc.py`, `audition.py` | Looking and measuring. |

## Second pass (round two)

- **Re-timed.** Every cue reads its time from `src/events.json` as locked to the final voice, so a rebuild is the
  re-time: 55 named cues moved (tag, folder, card, rain, stones, paper, key 2, the three white turns, the first zero).
  `qc.py` reads `out/vo3/narration.wav`.
- **Ruling 30: the track is at zero twice only.** Room tone lies under the opening (0 to 5.0, -62 LUFS), from the
  last of the years through The End, the stop and the dry voice to the first zero (83.25 to 104.917, -58), under
  the rewind and Shot K (107.0 to 121.5, -62) and under the credits (559.38 to 605, -62, going out with the
  picture's last twelve frames). The street bed fades in from nothing, so 1.5 s of tone is now part of the stored
  bed itself: its two uses are still the same samples. `qc.py` fails if any 50 ms outside the two zeros falls
  under -85 dBFS, or if any run of exact zero longer than 10 ms exists outside them.
- **Ruling 27: the first telling is foley for a drawn film.** The tag, the paper, the card, the rain, the air and
  the birds were redrawn: one clear gesture each, fewer and cleaner events, less low end, and about 2 dB lower.
  The tag's glass answers on D7 and A7. `auditions.md` has each against its round-one sound.
- **Three sounds rebuilt against the real thing**: the rain (it was filtered noise; it is now about 240 roof drops
  and 26 glass drops a second, each an event), the footstep (its heel was three pure tones, a drum; it is now a
  thud that falls evenly with frequency, a heel click, grit, the sole and the water), the stone (its rocking was
  a copy of the first click; it is now two or three smaller contacts, each sooner and softer). And the water's
  drops now have a bubble's envelope: at once, then dying away.
- **The lift (120.0 to 128.5).** `build.lift`: the one lamp of Shot K, close, with the street bed's own flutter
  and buzz, falls away with the picture's zoom and loses its top to the air; the lamps that come into frame join
  the hum of the lot one by one; air moves past for the first four seconds and thins with height.
- **Steel ticks follow the new river.** The four lights that tick against the door now find the slit instead of
  going out (`src/river/state.js`), so `river_export.mjs` finds a touch as a turn-back at the door's face.

## The idea

One family, and it thins. A lamp ballast hums under the first frame. A hundred of them are the lot. They lose
sixty-three voices in under a second. The thirty-seven break up into hiss as lamps become lights, the hiss runs
downhill as water, and the water's level is the count of lit worlds: it falls at each gate and is nearly gone
after the door, where it rises once, with the exposure, by the factor it fell. The film ends on the one ballast
it began with.

## Decisions that are this department's (each is one constant, and each is listed for the director)

- **The hum is 110 Hz**, not 100 or 120. Twice a mains of 55 Hz: A, the dominant of the film's D, the note the
  score holds before the door. It lies between the two real mains hums and is tuned to the score.
- **A hundred ballasts are one hum.** All hum at exactly 110 Hz, each with its own partial levels, at its own
  column. Their phases are arranged so that the loudness is the count exactly (a hundred lamps' power, then
  37.25), and not merely on average: a hundred free-running hums would swell and fade by several dB on their own.
- **The water moves by three things, all of them the hiss**: a current of a few dB that crosses each strand,
  drops (short pieces of hiss through a rising narrow resonance, one for each lit light that catches: 45 a second
  with 3,725 lit, 6.5 a second with 546), and the count. Before the lights let go, and once the exposure opens
  and no light moves, it is the still hiss.
- **Level is count as power.** A hundred independent sources are 20 dB above one, not 40. So the water falls
  4.3, 7.7 and 12.6 dB below the lot, and "rises by the factor it fell" is 18.3 times in power, 12.6 dB.
- **Strand order is the band order, left to right, always**, and each strand has its own band of the hiss,
  blue lowest to amber highest. When a strand turns white its band opens to white. The blue thread keeps its band.
- **Each of the three clue objects returns with its own sound, alone**: the tag's ticks under S05.1, the paper
  on the cut at 230.0, the card at 307.375. The hum and the water are cut for those shots and room tone holds.
- **The card's slide is heard** (58.0 and 311.875), very soft: it is the card on paper still.
- **The folder is heard to land** (42.92), softly, on the bonnet the keys will find at 449.5.
- **The far car** in the street bed passes 17.5 s into the bed: in S01 the bed has faded by then; under the
  last Shot K it passes at 556.0, in the black.
- **Nothing of ours has an onset at the door.** The fx stem is empty from 332.5 to 335.5; the water returns
  under the orchestra over 0.75 s. The ticks during the blow itself (334.86 to 335.5) are left silent.
- **Timings published for the picture** (`cues.json`, `publish`): tag ticks at shot-local 0.90, 1.52, 2.76,
  3.38, 4.62, 5.86, 6.48 s; folder lands 0.42, cover lifts 2.20, lies open 3.38, pages turn 4.35, 5.72, 7.05;
  S07 enters the folder shot 2.0 s in; a footstep every 0.80 s counted back from 502.2.

## Third pass (round 3 lock, 660 s)

Everything is placed from `src/events.json` (length included) and from two exports of the picture:

    node src/sound/river_export.mjs      # out/sound/river_track.json: the river's lens, counts, strand edges, per frame
    node src/sound/picture_export.mjs    # out/sound/picture_track.json: the lot's lens, lamps, stones, tiles, footfalls
    python src/sound/build.py            # fx.wav, bg.wav, street_bed.wav, cues.json, cues.md   (about 2 minutes)
    python src/sound/qc.py               # qc.md, sheets in out/stills/sound/, excerpts (--no-sheets, --no-excerpts)
    python src/sound/audition_r3.py      # each new sound alone: out/sound/auditions/r3_*.wav and two sheets

What changed in this pass:

- Prologue (ruling 42): a room at -58 LUFS from the first frame; the street bed arrives from 14.08 s and is the
  stored bed by 32.5 s, with one lamp (one phase of the 110 Hz line) through the cut at 30.0.
- Ruling 32: sound stands where the lens stands. The lot is heard from the crane: each lamp by its distance
  (`D_POW`, ridden by `RIDE`), air over it (`lot_air`), far drips on wet ground. The strike is in a space:
  releases fall with distance cubed, lose their top to the air, arrive late by the true propagation delay, the
  near rows carry the knock of their posts (`lamp_post`), and the whole is scattered in the open.
- The river is travelled at water level: `closeness()` is 0 at the reading height (so the level is still the
  count there and all through S09) and 1 a third of that height over the water. Near layers: `lap`, large drops,
  `stone_lap` once a group of stones. The paper weir drums and pours (`weir_paper`, `weir_pour`) at the rate of
  approach and passes behind. The door has no sound of its own; the water comes close, then the digital zero.
- Ruling 47 in the ear: strand pans and the width of the close water come from the bed's edges on the lens's
  marked row, so a narrows is narrow in stereo.
- S10: eighty-nine `tile_stop`s on the picture's own frames; two seconds of what was spared (`rain_on_bonnet`,
  `tow_chain`); footsteps on the drawn footfalls.
- Ending: the bed held to 581 with the far car at 578.1; room tone under the page; three far "remembered" clue
  sounds in the page sequence (set `LV['echo'] = None` in build.py to remove them).

`audition.py` is round 2's and is not re-timed; `audition_r3.py` replaces it for the new sounds.
Round 2's stems and sources are kept in `out/tmp/sound/round2/`.
