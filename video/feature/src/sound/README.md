# Sound: the designed sounds, the beds, the two stems

No recording exists. Every sound in the film is synthesised in Python from the behaviour of the thing it is
(struck bodies as decaying partials, contacts of finite length, filtered and gated noise, grains placed one by
one), seeded with the film's seed, and placed in film time from the same files the picture reads.

```text
node   src/sound/river_export.mjs    the picture's river state -> out/sound/river_track.json   (3 s)
python src/sound/build.py            -> out/sound/fx.wav, bg.wav, street_bed.wav, cues.json, cues.md   (5 min cold, 1 min warm)
python src/sound/qc.py               -> out/sound/qc.md, out/stills/sound/*.png, out/sound/excerpts/   (2 min)
python src/sound/audition.py         each sound alone -> out/sound/auditions/, auditions.md, out/stills/sound/audition_*.png
```

| File | What it holds |
|---|---|
| `lib.py` | Filters, struck bodies (`modal`, `strike`, `contact_gain`), the three spaces (`lot`, `hall`, `scatter_ir`), panning, loudness. |
| `palette.py` | The sounds, one function each, with the material and the physics stated in its docstring. |
| `build.py` | Placement. The whole balance is the table `LV` at the top. Heavy layers are cached under `out/tmp/sound/cache/`. |
| `river_export.mjs` | Reads `src/river/state.js` (read-only): light, strand edges, exposure and resolve per frame; when each lamp goes out; when and where each light stops against the paper and the steel; every touch of the lights that tick against the steel. |
| `spec.py`, `qc.py`, `audition.py` | Looking and measuring. |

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
  on the cut at 230.0, the card at 307.25. The hum and the water are cut for those shots and room tone holds.
- **The card's slide is heard** (58.4 and 311.75), very soft: it is the card on paper still.
- **The folder is heard to land** (43.92), softly, on the bonnet the keys will find at 449.5.
- **The far car** in the street bed passes 17.5 s into the bed: in S01 the bed has faded by then; under the
  last Shot K it passes at 556.0, in the black.
- **Nothing of ours has an onset at the door.** The fx stem is empty from 332.5 to 335.5; the water returns
  under the orchestra over 0.75 s. The ticks during the blow itself (333.9 to 335.5) are left silent.
- **Timings published for the picture** (`cues.json`, `publish`): tag ticks at shot-local 0.90, 1.52, 2.76,
  3.38, 4.62, 5.86, 6.48 s; folder lands 0.42, cover lifts 2.20, lies open 3.38, pages turn 4.35, 5.72, 7.05;
  S07 enters the folder shot 2.0 s in; a footstep every 0.80 s counted back from 502.2.
