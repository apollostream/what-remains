# What Remains: the used car. Music cue sheet, second pass

Score supervisor. This is the score as delivered to the second mix: what each cue is, where it starts and
stops, what it measured, and what the mixer must not undo. It is written to the edit as re-timed to the
conversational voice (`out/vo3/narration.wav`, `src/voice/timing3.json`, rulings 28 and 29).

Every number comes from `src/music/supervise.py` run on the delivered stems (`out/music/checks/score.json`),
from `supervise.py --asr` (`out/music/checks/asr.json`), or from `out/tmp/score2/slurs.py` where that is said.
Nobody has listened to this music. Everything below is measurement and reading of the note lists.

Times are film seconds. Levels are momentary loudness (400 ms) of the music **as rendered**, unless a line says
"at the mix". "At the mix" means the first mix's static gains: music +6 dB, voice -1.5 dB.

## 1. What is delivered

| File | What |
|---|---|
| `out/music/stems/strings.wav`, `brass.wav`, `woodwinds.wav`, `harp_keys_percussion.wav` | Four stems, each 605.000 s (29,040,000 samples), stereo, 48 kHz, 32-bit float, hall included. |
| `out/music/stems/mix.wav`, `out/music/score_mix.wav` | The sum of the four stems. The two files are identical to the sample. |
| `out/music/score_arc.png` | Loudness against time at the mix's gains: sequences, the voice, each sentence with the music under it, the plan for the passages where the orchestra is alone, hit points. |
| `out/music/cue_sheet.json` | Every one of the 2,368 notes. |
| `out/music/checks/score.json`, `asr.json` | Every measurement quoted here. |
| `out/music/excerpts/score2_*.wav` | Seven excerpts for the listener, each as music alone and with the voice, at the mix's gains (section 13). |

Whole score: integrated -31.7 LUFS, loudest 400 ms -16.1 LUFS (the door), true peak -8.1 dBTP. Stem peaks:
strings -12.1, brass -10.6, woodwinds -13.8, harp, keys and percussion -13.8 dBFS. At +6 dB the door peaks at
-2.1 dBTP, under the film's ceiling of -1.5, so the true-peak guard should not need to act on the music.

To rebuild: `out/venv/bin/python src/music/render_score.py all` (about seven minutes if every cue changed),
then `out/venv/bin/python src/music/supervise.py`, then copy `stems/mix.wav` to `score_mix.wav` (or pass
`--deliver`). `supervise.py --asr` takes about four minutes.

## 2. The cues

The plan's twelve cues live in four files: `cues/c1.py` (c01 to c03), `c2.py` (c04 to c06), `c3.py` (c07 to
c09), `c4.py` (c10 to c12). The composer's round-one `cues/c01.py` no longer builds against the re-timed
events and is superseded by `c1.py`; it is kept as `cues/_c01_round1.py`, which the runner does not load.

"Under the voice" is the music's K-weighted loudness under each sentence against the sentence's own, at the
mix: least, median, most, and how many sentences are inside 10 to 14 LU.

| Cue | Title | First note | Last release | Key | Forces | Loudest 400 ms, LUFS | Under the voice, LU |
|---|---|---|---|---|---|---|---|
| c01 | The question | 11.0 | 22.5 | D | one viola | -35.2 at 16.1 | 13.9 (one sentence) |
| c02 | The first telling | 22.5 | 90.0, cut | D major, no minor chord | strings only | -25.9 at 89.4 (the cut cadence) | 11.8, 13.2, 14.2; 13 of 15 |
| c03 | The rewind | 107.0 | 119.6 | D | the strings' stem of 11 to 90 backwards in 8 s; one viola | -29.1 at 107.4 | 13.4 (one sentence) |
| c04 | A hundred kerbs | 120.0 | 165.8 | D minor | 100 players, a choir at a time; a plucked pulse | -28.7 at 151.7 | 10.9, 12.2, 14.0; 8 of 8 |
| c05 | The price | 160.0 | 206.5 | D minor | tutti for one beat, then 37 | -21.9 at 175.9 (the strike) | 10.8, 11.8, 12.8; 8 of 8 |
| c06 | Ten thousand | 202.5 | 232.5 | D Dorian | cellos, plucked basses, violas, harp, clarinet, flute, bassoons, horns | -26.3 at 221.2 (W) | 10.3, 11.3, 12.4; 4 of 4 |
| c07 | The folder | 230.0 | 307.5 | F major | a waltz for 31 at most; 17 after the gate | -28.1 at 279.7 (Q in F) | 11.1, 12.6, 13.7; 11 of 11 |
| c08 | The small thing | 305.2 | 358.3 | D minor | low winds and cellos; the door; three players | **-16.1 at 334.9** (the door) | 11.3, 12.1, 13.8; 8 of 8 |
| c09 | What remains | 357.5 | 442.5 | D minor to D major | 3 growing to 100 | -21.0 at 390.0 (the forte) | 10.6, 12.5, 15.1; 15 of 17 |
| c10 | A hundred endings | 452.5 | 495.3 | D major | one violin, one viola | -29.0 at 479.3 (the years) | 11.1, 12.3, 13.7; 6 of 6 |
| c11 | Whatever remains | 511.5 | 550.0 | D major | one horn; the orchestra at piano; one violin | -26.6 at 537.8 (the title) | 11.2, 11.8, 14.6; 8 of 9 |
| c12 | The page | 559.5 | 605.0 | D major | pizzicato strings, piano, winds; thirteen colours; tutti | -25.8 at 599.1 (variation 13) | 11.3, 11.9, 12.4; 4 of 4 |

## 3. Under the voice (ruling 29)

- 102 sentences; 92 have music under them. The other ten are the script's silences (N0101, the four of S03 inside
  the stop, N1001, N1005, the first two of N1101, N1104).
- Music under the voice at the mix: least 10.3 LU, median 12.4, most 15.1. **87 of 92 are inside 10 to 14 LU.**
  The first mix measured a median of 20.
- The five outside, all on the quiet side:

| Sentence | Where | LU under | Why it was left |
|---|---|---|---|
| N0201_1 "You've already decided." | 23.5 | 14.2 | The strings have only just entered under the viola's D. Raised once (14.8 to 14.2); more would make the entry an event. |
| N0206_1 | 65.0 | 14.1 | A tenth outside. |
| N0904_2 "A known fault." | 411.7 | 14.8 | The voice says the label 4 to 5 dB louder than the "Walk away" after it (which sits at 11); one held chord cannot be 10 to 14 under both. |
| N0904_4 "Hidden damage." | 414.1 | 15.1 | The same. |
| N1103_2 | 541.3 | 14.6 | It already has the least room in 1 to 4 kHz of any sentence (the tutti's upper parts are letting go under it). |

- **Recognition.** The whole voice with the delivered score under it at the mix's gains, line by line: all 53 lines
  are heard either word for word as written (38) or in exactly the words the recogniser hears in the voice alone
  (15, mostly lines with numbers, which it writes as figures). 52 on the base model; N0504 needs the small one,
  as it does without music.
- **Room in 1 to 4 kHz.** Per sentence, music at +6 dB against the voice as recorded: least 11.3 dB (N1103_2),
  three sentences under 12 dB. Against the voice at -1.5 dB each figure is 1.5 dB less. Round one's rule (no more
  than 5% of 400 ms windows under 12 dB) is no longer met and cannot be at these levels: 17% of windows are
  under it. Ruling 29 replaced that rule; recognition is the test that stands.

## 4. The arc

Under speech the score now sits in one band, about -36 to -31 LUFS as rendered, because every sentence asks for
the same 10 to 14 LU. The shape of the piece is therefore made where nobody speaks. All 17 of those passages
measure inside the second pass's plan (the orange boxes of `score_arc.png`):

| Rank | Where | Loudest 400 ms | Plan |
|---|---|---|---|
| 1 | the door, 332.5 (peak of loudness at 334.9) | -16.1 | -17.5 to -15 |
| 2 | S09, seven seconds of forte, 389.0 to 396.0 | -21.0 | -23.5 to -20.5 |
| 3 | the strike, 175.5 | -21.9 | -23.5 to -20.5 |
| 4 | the chaconne's last variation, 599.1 | -25.8 | -27 to -23 |
| 5 | the cadence that is cut off, 89.4 | -25.9 | -28 to -24 |
| 6 | Theme W alone, 221.2 | -26.3 | -30 to -25 |
| 7 | D major alone, 420.1 | -26.5 | -29 to -24 |
| 8 | the title, 537.8 | -26.6 | -27 to -23 |
| 9 | the page's first chord, 573.9 | -27.1 | -31 to -26 |
| 10 | Q in F, 279.7 | -28.1 | -30 to -25 |
| 11 | the years, two players, 479.3 | -29.0 | -31 to -26 |
| 12 | the rewind, 107.4 | -29.1 | -32 to -26 |

Also inside: the viola alone (-35.6), the arms meeting (-30.1), gate 2 (-31.4: a harp chord, not a blow), the one
string line (-31.7), the last chord (-31.8).

- The door stands 5 LU over the forte and 6 over the strike. The title is 0.7 LU under the cadence it answers
  (the composer's plan: the answer is given more quietly than the promise). Before this pass it was 3.8 over.
- The S09 crescendo, loudest 400 ms in each bar from 372.5: -33.8, -32.5, -32.0, -29.9, -29.0, -25.4, -21.0,
  then the hold at -22.3 and -21.6. It does not step back. It leaves forte about a second before the voice
  returns at 396.0 (-26 in the bar from 395.0).
- The quietest sounding music is no longer the three players after the door: under ruling 29 they sit 11 to 12
  LU under the voice like everything else (-37 to -31 as rendered). The quietest are the viola's last D under
  Shot K (115 to 120, -39 at most) and the horn's held A between sentences (-36).

## 5. Hit points

Every note marked as a hit (39 instants) was performed alone and dry and timed against its frame. "Begins" is
the first sound (0.3% of the note's peak); "a tenth" is where it reaches a tenth of its peak. One frame is
41.7 ms. **No marked attack begins before its frame; none reaches a tenth before it.**

| Event | Time | Frame | Marked | Begins, ms | A tenth, ms |
|---|---|---|---|---|---|
| cuts of S02: tag, folder, card, statement 3 (plucked bass) | 35.0, 42.5, 52.5, 70.0 | 840, 1020, 1260, 1680 | 1 each | +6.4 to +9.1 | +10.6 to +17.5 |
| `season-1` to `-4` (plucked thirds) | 76.5, 78.75, 81.0, 83.25 | 1836 to 1998 | 2 or 3 | +5.0 to +6.9 | +7.3 to +22.7 |
| `m-section-amber` | 135.667 | 3256 | 6 | +7.1 | +9.6 to +16.9 |
| `m-theme-r` | 142.5 | 3420 | 2 | +6.1 | +14.5 to +15.3 |
| `m-strike` | 175.5 | 4212 | 36 | +5.8 | +7.9 to +34.3 |
| `m-running` (harp, the lights let go) | 213.5 | 5124 | 1 | +5.4 | +10.1 |
| `m-gate-2` | 254.5 | 6108 | 2 | +5.1 | +7.7 to +10.1 |
| `m-harp-286` | 286.0 | 6864 | 1 | +7.7 | +12.1 |
| `m-door` | 332.5 | 7980 | 21 | +6.5 | +9.7 to +38.1 |
| `m-three-players` (harp) | 341.5 | 8196 | 1 | +7.8 | +12.1 |
| `m-walk-away-amber` | 417.5 | 10020 | 3 | +10.7 | +13.4 to +14.6 |
| `m-d-major` (harp, drum) | 419.0 | 10056 | 2 | +5.7 | +8.4 to +11.0 |
| `tiles-stop` (violin, bowed) | 467.5 | 11220 | 1 | +8.0 | +19.9 |
| `m-theme-q-complete` (harp) | 532.0 | 12768 | 1 | +11.6 | +17.0 |
| `m-glock-1` | 538.5 | 12924 | 3 | +5.7 | +7.6 to +13.7 |
| `m-pizz`, `m-scherzo`, `m-page` | 559.5, 566.0, 573.5 | 13428, 13584, 13764 | 2, 3, 10 | +5.5 to +8.0 | +10.7 to +27.9 |
| `m-variation-01` to `-13` | 583.5 to 598.5, every 1.25 s | 14004 to 14364 | 3 to 5 each | +4.8 to +5.7 | +8.2 to +53.5 |
| `m-final-chord` (struck E) | 601.0 | 14424 | 4 | +7.9 | +10.5 to +17.1 |
| `m-glock-2` | 602.5 | 14460 | 1 | +11.0 | +14.9 |

The tenths later than a frame (41 to 53 ms) are the soft entries of clarinets, oboe, horn and solo viola in
variations 2, 3, 5 and 9; the plucked ground under each is at +9 to +14 ms.

**Slurred turns** have no attack; the pitch was tracked.

| Turn | Time | Measured |
|---|---|---|
| "Walk away", horns F to F sharp | 412.5 | in the brass stem the pitch crosses the quarter tone 19.5 ms after the frame |
| "Walk away", woodwinds A to D | 415.0 | in the woodwind stem the new pitch overtakes the old 40.0 ms after the frame |
| the horn falls to A as "must be the truth." sets | 514.5 | 36 ms after the frame (it was 170 ms: see section 11) |
| bowed string slurs on the cuts of S02 (33.0, 35.0, 42.5, 52.5, 70.0, 85.5) and at D major (419.0) | | each line alone and dry: the new pitch overtakes the old between about 60 ms before and 50 ms after the frame, most within 20 ms |

The last row is the one place "never early" is not met, and it is by design of the sampler, not of the cues: a
string slur is a 90 ms crossfade begun 50 ms before the written time, so the new pitch is half arrived about
8 ms before the frame and complete 40 ms after it. The measure itself smears by about 20 ms. Starting the slurs
later would put the completed pitch more than a frame late. Left; see section 12.

One coincidence to know about: the pulse's plucked bass falls on the bar line at 135.0, one frame before the
green lamps light (135.042). The woodwinds' own entry is on the frame.

## 6. Silences

| Span | Kind | Measured |
|---|---|---|
| 0 to 10.9 | by writing | 2e-9 at most |
| 90.0 to 107.0 | **digital zero**, cut by the runner | every stem exactly 0.0; -30.2 dBFS in the last 50 ms before, -34.8 in the first 50 ms after |
| 327.5 to 332.5 | **digital zero**, cut by the runner | every stem exactly 0.0; -36.8 dBFS before, the door after |
| 442.5 to 452.5 | by writing | the D major chord's tail; under -84 LUFS from 448.0 |
| 470.0 to 473.0 | by writing | the hall only, -50.6 LUFS at most |
| 495.3 to 511.5 | by writing | under -82 LUFS from 497.0 |
| 550.0 to 559.5 | by writing | under -97 LUFS from 551.5 |

The music's zero runs from 90.0, not from the editor's 104.917: the stems are empty through the whole stop, and
the room tone the director asks for at 90.0 to 92.5 and 0 to 5 (ruling 30) is the sound department's.
The film ends inside the last chord's reverberation; the runner now closes the last frame with a fade, so the
last sample is exactly 0 (it was 6.5e-4, a step at the end of the file).

## 7. Seams, clicks, stereo

No note is written twice across any seam. Levels are the second either side.

| Seam | Held across | Level before, after (dBFS) | Pitch classes before, after |
|---|---|---|---|
| 22.5 (S01 to S02, inside `c1.py`) | the viola's D | -42.4, -41.7 | D; then D with F sharp and A |
| 120.0 (`c1.py` to `c2.py`) | nothing: the viola's D has thinned | -48.3, -51.3 | D, D |
| 160.0, 202.5 (inside `c2.py`) | the chord: 21 and 15 voices | -32.5, -34.2; -35.0, -32.9 | F over D and C, then D; D with B, then G (the Dorian) |
| 230.0 (`c2.py` to `c3.py`) | clarinet F4, flute B4, cellos C3 | -39.3, -39.4 | C A G F becomes C G F A |
| 305.0, 357.5 (inside `c3.py`) | 4 voices; cello and horn | -37.5, -37.6; -35.9, -37.4 | A D E; A becomes F A E |
| 442.5 (`c3.py` to `c4.py`) | nothing: the chord is released on the cut | -39.9, -47.7 | D F sharp A, then D in the tail |
| 502.5, 557.5 (inside `c4.py`) | nothing: silence either side | | |

- Clicks: none in 605 s; no sample step above 0.2. The 13 joins between 40 s render pieces show no step larger
  than the signal's ordinary movement.
- Stereo, by sequence: correlation 0.50 to 0.71 (S01, one viola: 0.94); mono loss 0.7 to 1.3 dB; below 120 Hz
  0.74 to 0.95. Lateral balance within 0.21 of centre everywhere. One hall and one seating plan.

## 8. Where the orchestra is alone, read as a score

Every stretch of three seconds or more without the voice (37 of them). "Longest" is the longest time in which
no new note begins.

| Span | What is written | Longest | Verdict |
|---|---|---|---|
| 9.9 to 23.3 | viola: D4, A3, F4 leaning in before "Look at it.", E4, D4; strings under the last D | 2.5 s | music: the question, one voice |
| 32.8 to 35.8 | violins leap A4 to F sharp 5 on the arms meeting, come down E5 C sharp 5 to D5 on the cut | 0.6 s | music |
| 40.0 to 43.3 | the tune plucked four times as fast; its last note is statement 2's first | 0.6 s | music |
| 50.1 to 52.8 | the page-turn figure falling and rising into the tune's last D | 0.3 s | music |
| 61.5 to 64.8 | the violins' dance on the tune's leap, a tone higher the second time | 0.6 s | music |
| 79.3 to 82.3 | the cellos alone move: the tune's leap and fall; plucked thirds on the seasons | 0.6 s | music |
| 84.8 to 90.0 | the cadence: top line B A G in octaves, violas rising against it, the seventh standing | 1.3 s | music, cut mid-bow |
| 107.0 to 115.0 | the first telling backwards (derived audio) | | not notes; nobody has heard its grain |
| 114.6 to 120.8 | the viola's first D begun again; the low D at 120.0 | 5.0 s | one note, meant |
| 157.6 to 165.1 | Q without its last note, twice as fast (bassoon and clarinet); the flute's echo F5 E5 | 0.7 s | music |
| 172.2 to 181.3 | R's fourth bar; the strike; nothing starts after 176.1 | 3.6 s | music, then a decay, meant |
| 188.8 to 191.8, 198.7 to 202.8 | A F E; then the leap asked a step higher each time, B G, C A | 0.9 s | music |
| 216.0 to 225.8 | W in clarinet then flute; its mirror, Q, in two bassoons a bar later; they meet on B over F | 0.8 s | music: the best counterpoint in the count |
| 252.0 to 260.3 | celesta and pizzicato coming down as the lights stop; gate 2 | 0.8 s | music, then a decay |
| 274.1 to 286.8 | Q in F: C5 G4 E5 D5 C5 in three violins, a cello counter-line in quarters, running harp | 0.8 s | music |
| 290.2 to 293.4 | the horn's echo of the tune's end | 2.3 s | three notes, meant |
| 301.4 to 305.3 | the held chord over Shot K; the viola's two notes inside it | 2.0 s | held, as the script asks |
| 313.7 to 317.3 | the low clarinet's answer over the plucked walk | 0.6 s | music |
| 324.8 to 341.3 | the approach, zero, the door, its decay | 8.8 s | one event |
| 356.6 to 369.6 | the three players pass the question between them | 1.2 s | music, thin by design |
| 373.8 to 395.8 | 222 entries on D, F, A and E only; the top opens E5, A5, E6, A6, E7 | 1.3 s | one chord growing; a pulse in the low brass keeps it moving |
| 425.7 to 430.8 | R in the major; horn answer beside the violin's line | 0.6 s | music |
| 435.3 to 444.8 | the chord held, then released on the cut at 442.5 | 4.9 s | held, then the tail, as the script asks |
| 447.2 to 452.8 | nothing | | the script's silence under the keys (see section 12) |
| 467.3 to 487.8 | 3 s of hall; then the years: F sharp 5 E5 D5, G5 F sharp 5 E5, A5 G5 F sharp 5 E5 D5 C sharp 5 D5, the viola walking | 3.6 s | music: a tune asked three times, each a step higher |
| 494.3 to 505.3 | the open fifth dies; nothing | | the script's silence |
| 516.0 to 519.5 | the horn's A, held | 3.6 s | one note, meant |
| 529.7 to 539.5 | Q complete, 130 attacks: D5 A4 F sharp 5 E5 D5 F sharp 5 A5 D6, W as the bass, plagal close | 2.3 s | music |
| 543.5 to 550.8 | one violin: F sharp 5 E5 D5, B4 G5 F sharp 5, E5, stopped | 2.4 s | music; it does not finish |
| 554.8 to 580.5 | 4.7 s of nothing; pizzicato tune; the scherzo; the page | 0.9 s once begun | music throughout |
| 587.4 to 593.4, 595.6 to 604.8 | the chaconne's variations 4 to 8 and 10 to 13; the last chord | 2.3 s | music |

## 9. The belief chord, as it stands in the stems

Error is measured level minus `themes.belief_targets`, relative to the loudest choir, in dB: strings, brass,
woodwinds, struck. The windows are chosen where no fragment of Q is playing.

| Where | Shares | Error, dB |
|---|---|---|
| S04, the hundred, 136.6 to 139.6 | 55 / 20 / 15 / 10 | 0.0, -0.3, -0.7, -1.3 |
| S04, under the voice, 144.5 to 149.5 | the same | 0.0, +0.3, +1.0, -0.1 |
| S05, the thirty-seven, 183.0 to 188.5 | 29.5 / 32.2 / 22.1 / 16.1 | +1.0, 0.0, +0.2, +1.9 (the strike's E is still ringing) |
| S05, later, 194.0 to 198.5 | the same | +0.7, 0.0, -0.5, +0.6 |
| S07, the seventeen, 260 to 275 | 46.1 / 25.1 / 19.8 / 9.0 | 0.0, 0.0, 0.0, -0.2 |
| S09, the hundred at forte, 389.5 to 395.5 | 11.3 / 46.2 / 30.2 / 12.4 | -0.7, 0.0, -0.5, +0.6 |
| S09, at piano under the voice, 400 to 412 | the same | +0.9, 0.0, -0.6, -2.1 (the struck choir plays only in the voice's gaps) |
| S12, the last chord, performed alone, 0.5 to 2.5 s | 11.28 / 46.15 / 30.21 / 12.36 | measured as shares: 11.26 / 46.17 / 30.25 / 12.32 |

In S04 and S05 the stems now carry more than the chord: the strings' stem has the plucked pulse and the
woodwinds' stem has the pieces of Q, which stand 9 to 14 dB over the woodwinds' share while they play. The
stems are the four colours only where the chord stands alone.

## 10. The rules of the piece

- **F natural and F sharp.** No F sharp is written between 107.0 and the first "Walk away" (412.5); no F natural
  starts after it and none is held past it.
- **The loudest written dynamic** in each sequence is at its ceiling and not above; fff only at the door. Lint:
  0 problems in 2,368 notes.
- **Trumpets, trombones, tuba, bass drum, tam-tam** appear in S04 (trombones in the chord), S05, S08, S09
  (trombones), S11 and S12 only.
- **Pitch**, from the writers' own checks, not repeated here: c1 worst 13.0 cents bowed, 6.0 plucked; c2 worst
  21.7 (one plucked bass D2); c3 worst 14.9; c4 worst 16.1. None of this pass's changes moves a note in time or
  pitch, so the tuning tables still apply.

## 11. What the supervisor changed in this pass

The files as the cue writers left them are in `out/tmp/score2/before/`; round-one copies of `supervise.py`,
`render_score.py` and this sheet are in `out/tmp/score2/`.

| File | Change | Measured before, after |
|---|---|---|
| `cues/c01.py` | Renamed `_c01_round1.py` so the runner skips it; its stale render moved to `out/tmp/score2/`. | The runner crashed on every cue; it now builds and assembles all four. |
| `render_score.py` | Every digest is computed before the first render. | A cue rendered second in a run looked changed in the next; unchanged cues are now skipped. |
| `render_score.py` | The last frame of the film is faded. | Last sample 6.5e-4, now 0. |
| `cues/c1.py` | The cadence (85.5 to 90.0) is brought nearer in three steps: +1.5 dB on the subdominant, +2.5 on the six-four, +3.0 on the dominant. It was already at its ceiling in dynamic. | -28.8, now -25.9; the title had stood 3.8 LU over it. The rewind, made from it, -31.8 to -29.1. |
| `cues/c1.py` | The opening chord of S02 enters at 0.44 to 0.57, not 0.40 to 0.53. | N0201_1: 14.8 LU under, now 14.2. |
| `cues/c1.py` | The plucked bass on the four cuts of S02 and on the second season is a hit. | A tenth of its peak 7 to 13 ms before the frame; now 11 to 18 ms after. |
| `cues/c2.py` | The chord of the hundred stands back a further step under N0404_3 and N0501_1, and the question's hanging E falls sooner. | 9.2 and 8.6 LU under; now 11.6 and 10.8. |
| `cues/c2.py` | The low D of the lift rises in 2 s, not 3, and a little stronger. | N0401_1: 14.7, now 14.0. |
| `cues/c2.py` | Chord trims of the hundred: woodwinds +3.2 dB, the other three choirs -1 dB. | The chord's own notes, performed alone, had the woodwinds 3.3 to 4.8 dB under their fifteen in a hundred; now within 1.0. S04's median under the voice 11.4, now 12.2. |
| `cues/c2.py` | Theme R's first plucked notes (142.5) are a hit. | 9 ms early; now +6 ms. |
| `cues/c3.py` | Strings of the S09 chord +0.6 dB. | 1.3 dB under their share at forte and 0.3 over at piano; now 0.7 under and 0.9 over. |
| `cues/c3.py` | Woodwinds of the seventeen +1.5 dB. | 1.5 dB under their share; now 0.0. |
| `cues/c3.py` | The harp's first note after the door (341.5) is a hit. | First sound 6 ms early; now +8 ms. |
| `cues/c4.py` | The horn's A begins softer, and its second A leans less and sits 1 dB lower. | N1101_5 9.1 and N1102_3 9.9 LU under; now 11.7 and 11.2. |
| `cues/c4.py` | The horn's D lets go as a slur does (it had been given a release of 0.3 s, which overrode the slur). | The A overtook the D 170 ms after the frame the words set on; now 36 ms. |
| `cues/c4.py` | The title -1.5 dB. | -25.1, now -26.6: under the cadence it answers. |
| `cues/c4.py` | Variations 9 and 10 down 1.5 dB and their held strings 1 dB; variations 11 to 13, where nobody speaks, up 1.0 to 1.5 dB. | N1201_4 9.6 LU under, now 11.8. The chaconne's end -27.3, now -25.8: over the title, as the composer's plan has it. |
| `cues/c4.py` | Plucked and struck notes on the frames of the title, the pizzicato, the scherzo, the page and the last chord are hits; the page's first chord, now together, is 1.5 dB lower. | Six notes at 573.5 reached a tenth 6 to 13 ms early, the vibraphone at 601.0 9.5 ms early; none now. The page chord, once aligned, had become the fifth loudest moment of the score (-25.7); now -27.1. |
| `cues/c4.py` | The last chord's struck choir +1.4 dB. | Marking it as a hit moved it to 10.7 in a hundred against 12.36; now 12.32. |
| `cues/c4.py` | The violin's entry as the eighty-nine stop (467.5) has a quicker bow. | A tenth at 52 ms (more than a frame); now 20 ms. |
| `supervise.py` | Rewritten for the second pass: reads the new voice; measures the music under every sentence; times every note marked as a hit; finds the alone passages from the voice; draws the arc at the mix's gains; `--asr`. | |

Four rounds of render, measure and fix. Round one found 81 of 92 sentences inside the band, three early
plucked hits and a cadence under its plan; round four is what this sheet reports.

## 12. What is still below the bar

1. **Nobody has heard it.** Timbre, the slurs, the rewind's grain, whether the plucked pulse of S04 and S05 reads
   as pulse or as ticking, and whether a score that sits at one level under speech for ten minutes tires the
   ear, are all unmeasured.
2. **The arc is flat under speech.** Ruling 29 asks every sentence for the same 10 to 14 LU, and 41% of the film
   is speech, so the three players after the door are as loud under the voice as the hundred were before it.
   The piece's size now reads only in the passages of section 4 and in its colour. If the director wants
   the players-follow-lit-worlds idea to be heard as level as well, the band has to be allowed to widen (say 10
   to 17 under) in S08 after the door and at the start of S09.
3. **Bowed slurs arrive around the frame, not after it** (section 5): half arrived about 8 ms before, complete
   40 ms after. Changing it means changing the sampler's slur or `themes.phrase`, for every slur in the film.
4. **The woodwind turn at 415.0** is inside its frame by 1.7 ms only (40.0 of 41.7).
5. **Five sentences outside the band** (section 3), all between 14.1 and 15.1.
6. **Six seconds of nothing at 447 to 453**, and N1001 "So you hold out the keys" spoken over an empty music
   stem. The script names this silence; the editor has flagged the same six seconds as a hole in the rhythm.
7. **The plucked bass one frame before the green lamps** (135.0 against 135.042).
8. **Stale files that are not mine to delete:** the round-one c3 excerpts in `out/music/excerpts/`
   (`c3_Q_in_F…`, `c3_same_notes…`, `c3_walk_away…`), and `SCORE_PLAN.md`, whose dynamic plan and cue names
   (c01.py, the 32.5 seam, -44 for the viola, the title 2 LU under the cadence at -30) describe round one.

## 13. For the listener

Seven excerpts cut from the delivered stems at the mix's gains, each as `_music.wav` and `_with_voice.wav`, in
`out/music/excerpts/`:

| File begins `score2_` | Seconds | Listen for |
|---|---|---|
| `statement_3_the_cadence_and_the_cut` | 68 to 91 | whether the violins standing back under speech sounds like balance or like ducking; the cadence cut mid-bow |
| `the_strike_and_the_thirty_seven` | 164 to 190 | the strike's weight against the voice either side; the pulse coming back on D |
| `zero_the_door_and_three_players` | 325 to 350 | five seconds of nothing, the door, and three players under the voice |
| `crescendo_and_seven_seconds_of_forte` | 373 to 400 | one chord growing without a new voice; the fall to piano before "You still can't say what's wrong." |
| `three_turns_into_D_major` | 410 to 427 | F to F sharp on the first "Walk away"; the two labels that sit 15 LU over the music |
| `the_horn_and_the_title` | 509 to 541 | the horn's fall to A on "must be the truth."; the title at piano |
| `chaconne_and_the_last_chord` | 580 to 605 | thirteen colours under the last line; the last chord's decay to the last frame |
