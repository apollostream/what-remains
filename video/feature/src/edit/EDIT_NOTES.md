# Edit notes: the film re-timed to the conversational voice (ruling 28)

Editor, round two. The film is still 605 s. Nothing was shortened: the trims below are proposals.

## What the edit stands on

| File | What it is |
|---|---|
| `src/edit/placement.json` | Where every line and every cued piece starts. The editor's file. |
| `src/voice/timing3.json` | Written by `src/voice/place.py` from the placement: every sentence and word, in film seconds. |
| `src/edit/voice.words.json` | Written by `src/edit/voice_words.py`: the pauses inside sentences (25 of them), so a cut can be put in one. |
| `truth/events.build.mjs` | The lock table: 60 cue rules, each naming the word it hangs on. Builds the film twice, script and locked. |
| `src/events.json`, `src/events.changes.md` | The locked film, and the full difference from the script (115 events moved, 1 shot removed). |
| `src/edit/cutlist.md` | 73 shots with the sentence spoken over each. |
| `out/stills/editor2/radio_cut.png` | The whole film on one sheet: voice, cuts, silences by kind, music-bound events. |
| `out/stills/editor2/lock_sheet.png` | Seventeen half-size frames at the re-timed cues. |

To rebuild after any change to the placement, in this order:

```
out/venv/bin/python src/voice/place.py --asr
out/venv/bin/python src/edit/voice_words.py
node truth/events.build.mjs
node src/edit/cutlist.mjs
```

## Measured

- Voice: 787 words, 53 lines, 71 pieces, 102 sentences. It sounds for 248.2 s, 41.0% of the film, at 190 words a minute while speaking.
- Stem: -18.12 LUFS, 0.25 LU spread between lines, true peak -1.59 dBTP. The recogniser hears all 53 lines correctly (51 on the base model, the other two on the small one).
- Silences of three seconds or more: 38, totalling 291.5 s. Of these 21 are the script's wordless passages (223.0 s), 5 are held pauses (22.8 s) and 12 are beats where the picture acts and the voice waits (45.8 s). Each is named in the build with what fills it; the build fails if one is unnamed.
- No line starts closer than 0.25 s to the one before. No word is spoken over the exposure opening, the three digital zeros or the three levellings.
- `place.py` reports 10 misfits. All ten are the edit: eight lines start before the script's `earliest_start` and two sit closer than the script's `pause_after`. None is an overlap. Those two fields describe the old timing and should be retired by the voice director.

## Sequence by sequence

Times are film seconds. "Script" means the shooting script's time before the lock.

### S01 (0 to 22.5)
Nothing moved. N0101 at 8.0 and N0102 at 16.0 are the script's.
Silences: 8.0 s of black and Shot K before the first word; 6.3 s held for the car; 6.4 s of the look as the camera drifts in.

### S02 (22.5 to 90)
N0202 is now one flowing sentence of 3.6 s, so three inserts of two seconds each no longer fit it.

- Two inserts survive. The instrument cluster cuts in at 28.5, twelve frames before "It's clean". The shadows cut in at 30.958, inside the only real pause in the sentence (30.91 to 31.225, before "and the seller's friendly"). The arms meet at 33.0.
- The door panel (S02.2a) is removed. The wide shot of the car already says "clean", and a third insert would have lasted about a second.
- The tag, folder and card cuts move to bar lines: 35.0, 42.5, 52.5 (script 35.5, 43.5, 52.0). Each line starts half a second to a second after its cut.
- The card is laid at 53.5, before the word "mechanic". It slides back from 58.0 to 60.0, starting just after "didn't".
- N0207 starts at 67.95 so that "You drive home" is spoken over the keys and the cut to the door at 69.0 falls in the breath before "You park it outside your door". The rain cut stays at 73.0.

Silences: four beats of 3.1 to 3.7 s between the lines (shadows meet; tag turns; pages turn; card slides and camera drifts); 3.4 s of the years; 9.9 s across The End and the stop.

### S03 (90 to 115)
- "Would you have bought it?" is followed by 2.0 s of nothing, then "Keep your answer".
- The first digital zero begins at 104.917, the frame after the line ends (script 105.3), and still ends at 107.0.
- N0303 moves to 112.5 so that its last word lands just before the cut to Shot K.

Silences: 7.6 s for the zero and the rewind; 6.6 s on Shot K and the start of the lift.

### S04 (115 to 160)
- N0401 starts at 121.0, a second after the lift begins.
- The blue group lights at 130.5 as scripted. The three faulty groups light fifteen frames apart on "and the rest have something wrong" (134.417, 135.042, 135.667) instead of at two-second intervals nobody was speaking over.
- The printed rule: line 1 at 153.583 on "Don't ask", line 2 at 155.333 on "Ask at how many". Line 2 is on screen 4.7 s.

Silences: one, 3.1 s, the rule standing to be read. The sequence is now nearly continuous talk, which suits it: it is the explanation.

### S05 (160 to 202.5)
- The plate comes in at 164.5 (script 165.0) and N0502 starts at 165.25.
- The lot waits 3.3 s between the end of N0502 and the strike. The strike stays on its bar.
- The blue pulse moves from 188.5 to 187.083, onto the word "eleven".
- N0504 starts at 192.0. The move in on the lamp begins under it at 195.958.

Silences: 3.3 s on the turning tag; 9.5 s around the strike; 3.4 s for counting the colours; 4.5 s of move-in after N0504. The last is too long: see the trims.

### S06 (202.5 to 230)
N0602 starts at 207.75. That puts "ten thousand" at 211.375, where the counter starts to run, and "let them run" from 213.2, over the lights letting go at 213.5.
Silences: 10.2 s of the first levelling.

### S07 (230 to 305)
- The cut from the folder to the river moves from 236.0 to 237.042, into the pause after "ask anyway:", so the river arrives with the question.
- N0703 at 243.0; the figures go at 252.042 when it ends.
- N0705 at 268.0 ends 1.1 s before the second levelling.
- N0706 at 287.0. The unseen key touch is at 291.792 and the warmth returns from 292.0 to 296.0.
- N0707 at 293.63, so Shot K (300.0, unmoved) arrives at the comma before "and you stand there".

Silences: 8.7 s for the folder gate; 13.1 s for the levelling; 3.7 s for the key touch; 4.4 s on Shot K.

### S08 (305 to 357.5)
- N0802 at 308.5. The card is laid at 307.375 and slides from 311.875 to 313.875, the same frame counts as in S02.
- N0803 at 317.5 ends at 324.59, 2.9 s clear of the approach.

Silences: 4.0 s on the card as the second shadow withdraws; 16.9 s for the approach, the zero and the door; 3.1 s held into the dark.

### S09 (357.5 to 442.5)
This is where the new voice changed most. N0904 is spoken as talk in 9.0 s; the script planned 12.2 s. Left on the script's bars, the argument had a five-second hole in its middle.

- The lit river gets 7.0 s at forte before a word (script 4.0). N0903 starts at 396.0. ONE HALF sets at 397.833.
- The three "Walk away"s start on consecutive bar lines: 412.5, 415.0, 417.5 (script 413.5, 416.7, 419.9). Each strand begins to turn white on the frame its words begin.
- The white current, the bloom and the end of the white current's shot each move one whole bar earlier: 419.0, 420.0, 427.5. This is the only move of music-bound events in the film. The music's D major and the one-string line follow through the lock.
- "89" sets at 423.875, on the word, and holds seven seconds.

Silences: 4.4 s held in the dark; 22.4 s for the exposure and the lit river; 5.5 s held after the verdict; 9.9 s of white water and the cut to the keys.

### S10 (442.5 to 502.5)
- N1001 at 445.0, N1002 at 453.0 (ends as the tiles divide at 456.5), N1003 at 459.25 (ends 0.4 s before the eighty-nine stop).
- N1004 at 488.0. "Both are true" has 1.3 s before it and 3.4 s after it.

Silences: 6.0 s for the keys being let go; 20.9 s for the tiles; 3.4 s held; 5.0 s as the last step leaves.

### S11 (502.5 to 557.5)
- N1101 at 505.5. The four phrases of the quotation set at 508.75, 511.5, 512.958 and 514.5, each on its words. The attribution sets at 516.792.
- N1102 at 519.75; the three waves fall on "ruled", "none" and "isn't".
- The title stays on its bar.

Silences: 4.0 s on the whole sentence; 10.3 s for the title; 7.7 s of dusk; 26.2 s into the credits.

### S12 (557.5 to 605)
N1201 at 580.75. Each example is spoken two frames after its case cuts in.
Silences: 6.4 s and 9.6 s of cases under the chaconne.

## Trims proposed (none made)

Each is a whole number of bars. Each needs the composer to drop the same bars.

| # | Where | Bars | Saved | New length | What goes | Confidence |
|---|---|---|---|---|---|---|
| 1 | S05, 198.5 to 202.5 | 1 | 2.5 s | 40.0 s | Half of the move-in after N0504. The gap before N0601 falls from 4.5 s to 2.0 s. | High |
| 2 | S10, 447.0 to 453.0 | 1 | 2.5 s | 57.5 s | The keys hang two seconds before they are let go. Let them go at once; the gap falls from 6.0 s to 3.5 s. | High |
| 3 | S09, 435.1 to 442.5 | 1 | 2.5 s | 82.5 s | White water after N0906 has said everything. The hold falls from 9.9 s to 7.4 s. | Medium |
| 4 | S11, 515.8 to 519.75 | 1 | 2.5 s | 52.5 s | The whole sentence stands 4.0 s before the voice takes it apart. 1.5 s would be too brisk for some; the attribution needs its second. | Low |

Trims 1 to 3 together save 7.5 s and bring the film to 597.5 s. All four save 10.0 s.

I do not propose trimming S02 although its lines now leave more air: its cuts are the first telling's rhythm, and S08 repeats them frame for frame.

## Three places where the rhythm is still wrong

1. **S10, the keys (447.0 to 453.0).** "So you hold out the keys" is followed by six seconds in which the only event is the string being let go at 449.0. The line promises an action and the picture makes the audience wait two seconds for it. The build raises this as a warning. Trim 2 fixes it.
2. **S05 into S06 (198.5 to 207.75).** After N0504 there are 4.5 s of move-in, then N0601 for two seconds, then another 2.75 s before N0602. Three starts in nine seconds, none with weight. The build raises the first gap as a warning. Trim 1 fixes half of it; the other half needs N0601 and N0602 recorded as one thought or the cut at 202.5 moved, which is not mine to do.
3. **S02, 29 to 65.** Line, three and a half seconds, line, three and a half seconds, four times in a row. Each gap has something happening in it, but the regularity is audible. The first telling should feel easy, not metered. It comes from four cuts fixed on bar lines with one line each. The remedy is to let one line run across its cut (N0203 starting on the shadows, for instance), and I held back because the script has each object named over its own shot.

A fourth, smaller: the cut to Shot K at 300.0 lands at a comma in N0707 where the voice dips but never stops. It reads as a cut on a breath, not in a silence. A re-take of N0707 with a real pause before "and you stand there" would cure it.

## What other departments must change

Nothing below is mine to edit. `node src/edit/merge.mjs` refuses to write the timeline until the first three are done.

- **Book team** (`src/timeline.d/kerbA.json`, `kerbB.json`, `kerbC.json`): S02 cuts are now 28.5, 30.958, 35.0, 42.5, 52.5, 73.0. The door panel shot is gone. The cluster must show no legible figure.
- **River team** (`src/timeline.d/river.json`): the folder-to-river cut is 237.042. `src/river/check.mjs` fails 3 of 102 because it samples at script times written into the check (the pulse near 189, the counter at 211.6 and 212.2). The picture itself follows `events.json` correctly, as the stills show.
- **Music** (`src/music/cues/c2.py`, `c3.py`, `supervise.py`, `CUESHEET.md`): they name sentence ids from the old recording and read `out/vo/narration.wav`. The forte hold now ends at 396.0 and D major begins at 419.0.
- **Sound** (`src/sound/mix.py`, `qc.py`): same old voice path; the card-slide sound is keyed to `N0803_4`, which no longer exists.
- **Voice** (`src/voice/place.py`): retire the `earliest_start` and `pause_after` misfit kinds.
- **Script** (`script/shooting-script.md`): four prose times are from the old wording (253.8, 274.4, 467.0, 531.9), and S04 still prints "Do not ask what it means."

## Files I changed that I did not create

- `truth/events.build.mjs`: the lock table, the silence table, the checks that depend on the voice.
- `truth/check_events.py`: reads `timing3.json`; the four stale prose times above are listed by name and reported as notes, so that any other stray time still fails.
- `src/edit/voice_words.py`: reads the placed voice; no longer runs a recogniser.
- `src/edit/placement.json`: first written by the voice director as a starting point.

Round-one copies of all of these are in `out/tmp/editor2/`.

## The second assembly (draft 2)

- `node src/edit/merge.mjs` writes `src/timeline.json` from `src/timeline.d/` (51 shots). `kerbB.json` and `kerbC.json` are
  retired (kept in `out/tmp/editor3/retired/`); the merge now refuses any `kB_` or `kC_` scene and any retired scene in the
  rewind's source. `--draft` also writes `out/render/draft2.timeline.json` through `src/edit/draft2.tiers.json` (empty: draft 2
  took no lowered tier).
- The rewind (`src/scenes/ed_rewind.js`, two shots of one take, 107.0 to 115.0) reads the source from 90.0 back to 15.0 at
  9.375 times: the drawn telling, then the hand-over backwards, then the photographed kerb with the push undone. 24 samples
  a frame across the whole frame interval while the picture is drawn, 8 through the hand-over, 3 on the photograph. The
  drain is the book's own and reaches 1 where the source is back at 23.5. The last half second is drawn through `kA_open`
  on Shot K's clock, so the haze lands where Shot K's first frame has it.
- `tools/render.cjs`: the key follows what a chunk depends on; identical shots render once (see `ENGINE.md` section 4).
- `DRAFT=draft2 out/venv/bin/python src/edit/draft_sheets.py seq|film|cuts|run ...` and `src/edit/draft_checks.py` read the
  chunks of any draft; the continuity table of draft 2 is `out/dailies/draft2/continuity.txt`.
