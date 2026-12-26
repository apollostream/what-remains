# Edit notes: the film re-timed to the conversational voice (ruling 28)

Editor, round two. The film is still 605 s. Nothing was shortened: the trims below are proposals.

**Round 3 supersedes the times in the sections down to "The second assembly".** The film was re-locked after the jury of draft 2: read "Round 3" at the end of this file first. Where an older section and round 3 disagree, round 3 and `src/events.json` are right.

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

# Round 3: the re-lock after the jury of draft 2

Editor, round three. The film is 605 s. Rulings 32 to 40 and the editor juror's trims are in the cut. Five lines were
re-recorded (N0301, N0402, N0403, N0503, N0601), and the edit is locked to them.

Nothing in this section has been seen or heard as a film. It is a plan on paper, checked by the truth tools. The scenes,
the music and the mix still stand at the cuts of draft 2 until their owners follow `src/events.json`.

## What moved, in one table

| Where | Draft 2 | Round 3 | Why |
|---|---|---|---|
| S01, the hand-over | car turns before the word | 21.75 to 23.75; the car turns at 23.5 on "You've" | Ruling 36 |
| S02, card to keys | cut at 64.5 | cut at 62.0; key sound 65.0, door 66.5, rain 70.5, years 74.0, The End 83.0 | Juror: the card had said everything; one bar earlier from the keys to the end card |
| S02, the credit | rises 85.5, eased | rolls 86.0 to 90.0 at one rate (50 px a second of 1080), second line cut off by the frame at the halt | Ruling 40: the saved bar buys a roll that is plainly stopped |
| S03 | counter with The End | counter appears at 99.75, after "there's only one car" (ends 99.33) | Ruling 33f |
| S04 | one caption | four captions, each on its word: 128.0, 134.5 ("a fault"), 136.58 ("hidden"), 137.67 ("or") | Ruling 33a |
| S05 | no figure | "30" stands at the blue group's edge from 189.46 ("thirty") to 196.96 | Ruling 33b |
| S08 | nothing on the third levelling | readout 46 down to 11, 338.0 to 345.5, arriving inside "eleven"; holds to 352.5 | Ruling 33c |
| S08 into S09 | S08 52.5 s, S09 85 s | S08 47.5 s (305 to 352.5), S09 80 s (352.5 to 432.5) | Four bars out of the dim stretch |
| S09 | no captions | the three captions of S04 return on their strands as each walk-away is said (401.6, 404.1, 406.7) | Ruling 33a |
| S10 | 442.5 to 502.5 | 432.5 to 502.5 (70 s). Keys let go 437.5; cut to the warm door 440.0 | Juror's trim, on the new clock; the four bars are spent here |
| S10, the hundred | pushed at once | 89 stop 457.5 to 460.0; the hundred with eleven warm held 460.0 to 470.0; one stopped tile opens 465.5 to 467.5; push 470.0 to 477.5; pull back 485.08 to 492.5; the last line at 494.5 is over all hundred | Ruling 38 |
| S11 | S11.7, black | the lamp's pool is held to 557.5 | Juror: blacks simplified |
| S12 | page capture 10 s | black 2 s; the roll resumes 559.5 and rests 567.5; figure 568.5 to 578.5; thirteen cases from 578.5; delta 594.75 to 599.5; last picture 599.5 to 605 | Ruling 39: no interface footage; the delta and the last picture get time |
| Counters | WORLDS LIT | CURBS LIT (of 100 or fewer), LIGHTS LIT (of more) | Ruling 33f |
| Print | kerbs | curbs | Ruling 34 |

Sequence lines S09 and S10 moved by whole bars (two and four). Ruling 7 fixed sequence starts; the director must
confirm this. Everything from the exposure opening to the keys is exactly 10 s earlier and is still on the bar lines
the music had: the exposure opens 365.0 to 379.0, the white current 409.0, the bloom 410.0.

## Pacing: where ten seconds went

- Out: two bars after the third levelling (the dark after the door, old 345.5 to 357.5) and two bars at the head of
  S09 before the exposure opens. From the door (332.5) to the first frame of the opening exposure (365.0) is now 32.5 s,
  was 42.5 s. The frame is under a tenth of its light for 27 s of that.
- In: four bars to S10. The keys keep 7.5 s; the wall of a hundred gets the ten-second hold and the pull-back of
  ruling 38; the last line has 8 s of the whole wall around it.
- The ending did not need more seconds, only different ones: the page's 10 s went to the figure (10 s), the delta
  (4.75 s) and the last picture (5.5 s).
- The cost: the voice in the dark is now nearly continuous. From 338.0 to 364.3 five lines run with gaps of 1.9, 1.1,
  1.1 and 1.7 s. See "Still wrong".

## Round 3 shot plan

Ruling 32. The camera never looks straight down. The same plan is in `src/events.json` under `shot_plan`, and each shot
of S04 to S09 carries a `camera` entry. What happens, and when, is unchanged; this is where the camera stands.

**Two positions.**

- *The crane position* (the lot, S04 to S06.1). High and oblique over the near corner of the lot, about 30 degrees
  below the horizontal, across the rows: the frame draft 2 passed through at 121.5 during the lift. Your curb is in the
  near rows, left of centre. Posts, pools on wet ground and cars read as such in the near rows; the far rows go soft.
- *The travelling camera* (the river, S06.3 to S09). Over the water, looking downstream, 45 to 60 degrees down. The
  horizon is never in frame before the exposure opens. It moves at the speed of the lights, so the lights hold their
  place and the banks, the stones and the gates pass.

**How the numbers stay true.** Band order is blue, orange, green, amber from the left bank. The widths are exact on one
marked near row, one sixth of the frame's height above its bottom edge; the readouts ride the blue edge on that row. The
lot and river units must state the row and check it in pixels.

| Shot | Time | Camera | What it approaches, and the cue it arrives on |
|---|---|---|---|
| S04.1 | 115.0 to 120.0 | Shot K, second use | |
| S04.2 | 120.0 to 128.0 | One move up and back from Shot K's lens to the crane position; eased in and out over a second each | Settled at 127.5, half a second before the blue group takes colour at 128.0. It does not go on to a top view |
| S04.3 | 128.0 to 142.5 | Crane position, a living hold (haze, pools) | Groups take colour on their words; your curb framed 139.63 to 141.63 |
| S04.4 | 142.5 to 152.25 | Crane position | The stones laid 142.5 to 146.17; the line of stones alone from 150.16 |
| S04.5 | 152.25 to 160.0 | Crane position; the lot falls back under the rule | |
| S05.1 | 160.0 to 163.5 | The tag (drawn object) | |
| S05.2 | 163.5 to 175.5 | Crane position, the frame the cut left | The plate; three seconds of waiting |
| S05.3, S05.4 | 175.5 to 181.5 | Crane position, locked off | GATE 1, THE STRIKE at 175.5: reached by the lamps, not the camera. Five seconds in which nothing moves |
| S05.5 | 181.5 to 196.96 | Crane position, a living hold | "30" sets at 189.46 |
| S05.6 | 196.96 to 202.5 | Leaves the crane position and comes down toward the green group at one rate (5.54 s) | The lamp at a quarter, reached on the sequence line, 202.5. When the voice stops (199.53) it is 1.9 times its first size |
| S06.1 | 202.5 to 206.5 | Close on the quarter lamp, about head height | |
| S06.2 | 206.5 to 213.5 | One uncut step back, up and away along the lens axis, one rate after a 12-frame ease; never straight down | The counter's run, 211.38 to 213.5 |
| S06.3 to S06.5 | 213.5 to 230.0 | Travelling camera; begins as the lights let go at 213.5, at their speed by 216.0 | The first levelling, 220.5 to 227.5 |
| S07.1 | 230.0 to 237.04 | The folder (drawn object) | |
| S07.2 | 237.04 to 254.5 | Travelling at one rate: the approach is the clock (17.46 s) | The paper weir, first seen far downstream on the cut. Figure on "Seven" 245.46 (1.9 times); the others 249.13 (3.2 times); voice stops 251.79 (6.4 times); GATE 2 reached 254.5 |
| S07.3 | 254.5 to 260.0 | Travels on at the same rate through the weir; crosses the paper's line at 257.25 | |
| S07.4 | 260.0 to 275.0 | Travelling; from 271.38 rises at one rate toward 60 degrees, arriving 275.0 | The second levelling, so the widths read on the near row |
| S07.5 | 275.0 to 286.0 | Travelling at one rate; the readout 30 to 46 rides the blue edge | |
| S07.6 | 286.0 to 300.0 | Travelling; settles back toward 45 degrees by 297.46 | |
| S07.7 | 300.0 to 305.0 | Shot K, third use | |
| S08.1 | 305.0 to 317.0 | The card (drawn object) | |
| S08.2, S08.3 | 317.0 to 332.5 | Travelling at one rate: the approach is the clock (15.5 s) | The workshop door, a wall of steel with one slit. Voice stops 324.59 (2 times); music stops 327.5 (3.1 times); second bar of silence 330.0 (6.2 times); GATE 3 reached 332.5 |
| S08.4 | 332.5 to 335.5 | The lights stop against the steel; the camera goes on at the same rate through the slit with the thread | |
| S08.5 to S08.7 | 335.5 to 352.5 | Beyond the door, travelling with the thread; begins to slow after 345.5 | The third levelling 338.0 to 345.5, readout 46 to 11 |

**The three approaches are at one rate, with no ease and no hold,** from first sight to contact. For a camera closing at
one rate a thing doubles in the frame at half the time left, so most of the growth is in the last two seconds. That is
the intended shape: the door is taller than the frame for the last second of the silence.

**Top view.** None is planned and none is needed. If the lot unit wants one designed top view, the only place the edit
can take it is inside the step back of S06.2, during the counter's run (211.38 to 213.5, 2.13 s), entered and left by
cut, once.

## Measured (round 3)

- Voice: 811 words, 53 lines, 71 pieces, 103 sentences. It sounds for 256.5 s, 42.4% of the film, at 190 words a minute
  while speaking. Stem -18.12 LUFS, 0.25 LU between lines, true peak -1.59 dBTP.
- The recogniser hears all 53 lines word for word: 51 on the base model, N1001 and N1201 on the small one.
- `place.py` reports no overlap and no fault. The remaining misfits are `earliest_start` and `pause_after`, fields that
  describe the old timing.
- `node truth/events.build.mjs`: 86 checks on two builds, 0 warnings. 260 events moved by 105 cue rules; 6 removed
  (S02.2a, S11.7, S12.4, T25, page, m-page).
- Silences of three seconds or more: 33, totalling 282.2 s. 23 wordless (240.8 s), 2 held pauses (12.8 s), 8 beats
  (28.6 s; the longest is 4.0 s). Each is named with what fills it in `src/events.json` (`silences[].filled_by`) and in
  section 4 of `src/events.changes.md`; the build fails if one is unnamed.
- Every caption and figure has its reading time; the build's table lists none short.
- `truth/check_events.py`: 34 of 34. `node truth/audit.mjs`: self-test 14 of 14, no number on screen that is not a
  fact. `node truth/lights.mjs`: 54. `node src/river/check.mjs`: 108.

## Still wrong

1. **The dark is talked through.** 338.0 to 364.3: N0804, N0805, N0806, N0901, N0902 with a breath between each. The
   trim took the air and left the words. Ruling 33c needs "eleven" on the levelling, so N0804 cannot move later. The
   cure is in the script: N0805 and N0806 say what the readout now shows.
2. **S04 is wall to wall.** From 120.25 to 157.65 the longest gap is 0.66 s, through the lift, four captions, the stones
   and the rule. Each event has its word, but nothing has a moment alone. An alternate short N0401 exists
   (`out/vo3/alt/N0401_short.wav`); it is not the line of record and is not placed.
3. **The cut at 29.667 is between two words** of a running sentence ("clean" ends 29.54, "the" begins 29.76). The voice
   does not stop there. It is a cut on a consonant, allowed by a note in the build, and should be heard before it is
   believed.

Smaller: the keys still hang 2.5 s after the cut before the line (435.0), then are let go at 437.5; this is the juror's
timing and reads correctly on paper. The cut to Shot K at 300.0 still lands on a comma.

## What other departments must change (round 3)

None of this is mine to edit. `node src/edit/merge.mjs` refuses to write the timeline until the cuts follow.

- **Book teams** (`src/timeline.d/bookA.json`, `bookB.json`, `bookC.json`): new cuts at 29.667 (cluster), 62.0 (keys),
  66.5, 70.5, 74.0, 83.0; S10 at 432.5 and 440.0. The hand-over runs 21.75 to 23.75 with the car turning at 23.5.
  bC_endings: the hold, the opened tile, the push and the pull-back of ruling 38; the footfalls now end at 502.2 from a
  shadow that enters at 479.0.
- **Title designer** (`src/type/type.js`, `src/scenes/cr_page.js`, `_type.js`, `credits.js`, `endcard.js`): the kit throws
  on T25, which is gone with the page. It prints `WORLDS LIT` itself at line 342 and must use `counterText` from
  `truth/lights.mjs`. New text events: T03b (second credit line), T41 ("30"), T42 (readout 46 to 11), T43a to c
  (S09 captions), T06f to h. The roll is 50 px a second of 1080, both times, and "89" is 64 px.
- **Lot and river units**: the shot plan above. A lot scene from the crane position does not exist yet;
  `src/timeline.d/river.json` still holds S04 to S06.
- **Music and sound**: the cue sheet moves with S08 to S10 and S12; new cues `m-figure-held` and `m-delta`; `m-page` is
  gone; key sound 3 is at 438.0; the plate now sets in two steps, on "One in five" (168.25) and on "more" (171.04).
- **Script** (`script/shooting-script.md` body): six counter strings, the S04 and S09 captions and the figures are on
  screen by ruling and are not in the script's text yet (`check_events.py` lists them as notes). `script/narration.json`
  still carries `earliest_start` and `pause_after`.
- **Cases** (`CASES` in `truth/events.build.mjs`, text T26 to T38): the names are still the technical ones. Ruling 39
  asks for plain words; the wording is the writer's.

## Files I changed in round 3 that are not mine

- `truth/lights.mjs` (truth keeper's): `counterText` now gives `CURBS LIT n OF N` for a hundred or fewer and
  `LIGHTS LIT` above, with `counterUnit(of)`; its self-test strings follow. `out/truth/lights.json` was rewritten by it.
- `truth/audit.mjs`: reads every readout (T15 and T42), accepts the new counter words, and takes its sample times after
  the door from `src/events.json`.
- `truth/check_events.py`: compares a moved sequence by the script's own line kept beside it; a string absent from the
  script passes only if it names the ruling that set it; the stale-prose list is empty.
- `script/tools/shooting-script.template.md`: three sentences, four times (251.9, 273.0, 465.3, 529.1); the script was
  rebuilt with `script/tools/build_script.py` and differs in those three lines only.
- `src/river/check.mjs` (river team's): the times after the third gate, the bloom and the white water are read from
  `src/events.json`; two counter strings say LIGHTS. The pack-centred check now samples 1.5 s before S09.
- `src/voice/place.py`: the starts of S09 and S10.

Copies from before round 3 are in `out/tmp/editor4/before/`.

## Sheets (round 3)

- `out/stills/editor4/radio_cut.png`: the whole film, voice against cuts, silences by kind, music-bound events.
- `out/stills/editor4/d2_*.png`: strips of draft 2 at the places the trims were made (card to keys, keys to door, the
  dark, the tiles, the hand-over). They show the old picture, read to decide the new times.
