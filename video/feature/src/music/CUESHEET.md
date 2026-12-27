# What Remains: the used car. Music cue sheet, third pass

Score supervisor. This is the score as delivered for the third mix: the final round 3 lock (660 s, fourteen
sequences, `src/events.json`) and the storyteller voice (`out/vo4/narration.wav`, `src/voice/timing3.json`).

Nobody has listened to this music. Everything below is measurement and reading of the note lists. Every number
comes from `src/music/check_gaps.py` (`out/music/checks/gaps.json`), `src/music/supervise.py`
(`out/music/checks/score.json`) or `supervise.py --asr` (`out/music/checks/asr.json`), run on the delivered
stems.

Times are film seconds. Levels are momentary loudness (400 ms) of the music as rendered, unless a line says
"at the mix". "At the mix" means the static gains of the second mix: music +6 dB, voice -1.5 dB.

## 1. What is delivered

| File | What |
|---|---|
| `out/music/stems/strings.wav`, `brass.wav`, `woodwinds.wav`, `harp_keys_percussion.wav` | Four stems, each 660.000 s (31,680,000 samples), stereo, 48 kHz, 32-bit float, hall included. |
| `out/music/stems/mix.wav`, `out/music/score_mix.wav` | The sum of the four stems. The two files hold the same samples. |
| `out/music/score_arc.png` | Loudness against time at the mix's gains: sequences, the voice, each sentence with the music under it, the named silences and thin passages, the plan where the orchestra is alone, hit points. |
| `out/music/cue_sheet.json` | Every one of the 2,730 notes. |
| `out/music/checks/gaps.json`, `score.json`, `asr.json` | Every measurement quoted here. |
| `out/music/excerpts/score3_*.wav` | Eight excerpts for the listener, each as music alone and with the voice, at the mix's gains (section 11). |

Whole score: integrated -32.1 LUFS, loudest 400 ms -15.9 LUFS (the door), true peak -8.1 dBTP. Stem peaks:
strings -12.6, brass -11.4, woodwinds -14.8, harp, keys and percussion -14.6 dBFS. At +6 dB the door peaks at
-2.1 dBTP, under the film's ceiling of -1.5.

To rebuild: `out/venv/bin/python src/music/render_score.py all` (about nine minutes if every cue changed),
then `out/venv/bin/python src/music/check_gaps.py` (exit status 1 on any gap; this is the build's test for
ruling 44), then `out/venv/bin/python src/music/supervise.py --deliver`. `supervise.py --asr` takes about four
minutes.

## 2. Ruling 44: the score does not drop out

`src/music/check_gaps.py` sums the four stems and measures them in 100 ms steps. A step sounds if its level is
at or above -60 dBFS. A gap is a run of steps that do not sound, longer than 1.5 s once the silences named in
`src/edit/silences.json` are taken out. The check exits with status 1 on any gap, on a digital-zero silence that
is not zero, on a named thin passage whose quietest second is under -52 dBFS, or if the music is not back within
1.5 s of the end of a named silence. I tested it on a copy of the mix with a 1.8 s hole cut at 300 s: it fails.

**Result on the delivered stems: no gap. PASS.**

| Named silence | From | To | In the music |
|---|---|---|---|
| Head black | 0 | 1.5 | nothing; the viola sounds 0.4 s after it ends (a bow starting from nothing) |
| The film stops | 115.0 | 130.458 | every sample zero (the runner cuts the cadence over 6 ms) |
| Digital zero 1 | 130.458 | 132.0 | every sample zero; the rewind begins on the next sample |
| Digital zero 2 | 357.5 | 362.5 | every sample zero; the door on the next sample |
| The eighty-nine stop | 490.0 | 493.0 | the hall's decay of the two players' last notes: -34 dBFS in its first tenth of a second, under -100 in its last second |
| After the last footstep | 530.0 | 536.167 | the decay, -51 dBFS at most; the horn enters on the frame it ends |
| The last line | 573.0 | 580.0 | the line's decay, -48.5 dBFS at most; the line returns 0.2 s after it ends |

| Named thin passage | Quietest second |
|---|---|
| The prologue's note, 1.5 to 38.5 | -49.8 dBFS (its first second, as the bow starts); -45 or more after that |
| The last D, 140 to 153.167 | -44.1 dBFS |
| After the strike, 206.3 to 211.5 | -38.5 dBFS |
| After the door, 362.5 to 368 | -40.0 dBFS |
| Under the keys, 462.5 to 470.458 | -40.5 dBFS |

Shorter dips, all allowed: 0.4 s at 1.5 (the first bow), 0.2 s at 580.0 (the line's entry), 0.3 s at the film's
last frames. Outside the named silences the quietest second anywhere is the film's first note.

## 3. The cues, by sequence

Four files: `cues/c1.py` (0 to 143.0), `c2.py` (143.0 to 265.0), `c3.py` (265.0 to 462.5, with a tail held to
470.458), `c4.py` (to 660). "Under the voice" is the music's K-weighted loudness under each sentence against
the sentence's own, at the mix: least, median, most, and how many sentences are inside 10 to 14 LU.

| Seq | Title | From | To | File | Key | Forces | Loudest 400 ms | Under the voice, LU |
|---|---|---|---|---|---|---|---|---|
| S00 | Prologue | 1.5 | 30 | c1 | D | one viola holding D4; a second desk on A3 from 13.85 | -35.7 | 13.8, 14.1, 14.5; 2 of 5 |
| S01 | The kerb | 30 | 47.5 | c1 | D | the viola asks Theme Q at 38.5 | -35.3 | 14.4, 14.9, 17.8; 0 of 3 |
| S02 | The first telling | 47.5 | 115.0, cut | c1 | D major | strings only | -23.6 at 114.9 (the credit roll) | 11.7, 13.2, 14.7; 16 of 17 |
| S03 | The stop | 132.0 | 140.0 | c1 (derived) | D | S02's strings backwards in 8 s, ending on the viola's D backwards | -26.7 at 132.5 | 14.8 (one sentence) |
| S04 | A hundred kerbs | 140.0 | 190 | c1, c2 | D minor | the D taken over by violas and cellos; the four choirs enter as they are named; plucked pulse | -29.3 | 10.5, 11.6, 13.6; 11 of 11 |
| S05 | The price | 190 | 232.5 | c2 | D minor | tutti for the strike at 205.5, then 37 | -21.2 at 205.9 | 10.6, 11.9, 12.5; 11 of 11 |
| S06 | Ten thousand | 232.5 | 265 | c2 | D Dorian | cellos, plucked basses, harp, violas, clarinet, flute | -26.3 at 255.9 (Theme W) | 11.5, 11.8, 13.2; 6 of 6 |
| S07 | The folder | 265 | 335 | c3 | F major | a waltz for 32 at most; the gate at 287.0; 17 after it | -28.2 at 313.6 (Q in F) | 11.2, 12.5, 13.9; 12 of 12 |
| S08 | The small thing | 335 | 385 | c3 | D minor | low winds, cellos, plucked steps; the door at 362.5; three players | **-15.9 at 364.6** | 10.8, 12.2, 13.8; 11 of 11 |
| S09 | What remains | 385 | 462.5 | c3 | D minor to D major | 3 growing to 100; forte 414 to 418.5; D major 444.0 | -20.8 at 417.3 | 10.2, 13.2, 16.3; 17 of 18 |
| S10 | A hundred endings | 462.5 | 530 | c3, c4 | D major | the chord's tail under the keys; violin and viola; the eleven | -27.0 at 521.8 | 11.2, 12.1, 13.4; 9 of 9 |
| S11 | Whatever remains | 536.167 | 573.0 | c4 | D major | one horn; the title on the orchestra at piano; one violin line | -26.1 at 563.0 | 10.1, 11.6, 16.0; 8 of 9 |
| S12 | The page | 580.0 | 647.5 | c4 | D major | the line returns; piano, plucked strings, clarinet; thirteen colours; Theme Q quietly | -29.1 at 617.2 | 10.0, 11.3, 12.4; 14 of 14 |
| S13 | Credits | 647.5 | 660 | c4 | D major | the last chord held; the picture-book tune whole; glockenspiel at 655.5 | -28.3 at 648.0 | no voice |

## 4. Under the voice (ruling 29)

- 133 sentences; 127 have music under them. The other six are inside named silences (three in the stop, the
  first two phrases of N1101, and N1104).
- Music under the voice at the mix: least 10.0 LU, median 12.2, most 17.8. **117 of 127 are inside 10 to 14.**
  None is under 10.
- The ten outside, all on the quiet side:

| Sentence | At | LU under | Why it stands |
|---|---|---|---|
| N0001_1, N0002_1, N0002_2 | 5.5 to 23.5 | 14.5, 14.2, 14.1 | One viola. Raised 1.5 dB in this pass under the first two sentences (they were 16.0 and 15.3). |
| N0101_1 "Here it is." | 35.5 | 17.8 | One second, spoken 2 dB louder than the lines round it, over the same viola note. |
| N0101_2, N0102_1 | 36.6, 41.5 | 14.4, 14.9 | The viola alone, asking the question. |
| N0207_1 | 90.45 | 14.7 | One second, a loud phrase. |
| N0303_1 | 135.9 | 14.8 | Over the rewind as it thins. |
| N0904_4 "Hidden damage?" | 439.1 | 16.3 | The label is said 4 dB louder than the "Walk away" after it; one held chord cannot be in the band under both (the same in draft 2). |
| N1103_2 "you leave knowing how sure you are" | 568.8 | 16.0 | My choice: at 13 LU under, the violin line left the voice only 8.9 dB in 1 to 4 kHz. Now 11.4 dB. |

- **Room in 1 to 4 kHz**, per sentence, at the mix: least 11.4 dB (N1103_2); it is the only sentence under 12.
  Before this pass five were, the least 8.9.
- **Recognition.** The whole voice with the delivered score under it at the mix's gains: all 60 lines are heard
  either word for word as written (41) or in exactly the words the recogniser hears in the voice alone (19,
  mostly lines with numbers). 59 on the base model.
- **400 ms windows.** 18.1% of the voice's 400 ms windows have less than 12 dB over the music in 1 to 4 kHz.
  Draft 2 measured 17%, and ruling 29 replaced the 5% rule that this fails.

## 5. The arc

Read `out/music/score_arc.png`. All 17 passages where the orchestra is alone measure inside the plan.

| Rank | Where | Loudest 400 ms | Plan |
|---|---|---|---|
| 1 | the door, 362.5 (loudest at 364.6) | -15.9 | -17.5 to -15 |
| 2 | S09, the forte held, 414 to 418.5 | -20.8 | -23.5 to -20.5 |
| 3 | the strike, 205.5 | -21.2 | -23.5 to -20.5 |
| 4 | the first telling's cadence and credit roll, cut at 115.0 | -23.6 | -28 to -23 |
| 5 | D major alone, 444.0 | -24.2 | -29 to -24 |
| 6 | the title, 557.0 to 563.5 | -26.1 | -28 to -23 |
| 7 | Theme W alone, 251.4 to 258.8 | -26.3 | -30 to -25 |
| 8 | the rewind, 132.0 | -26.7 | -32 to -26 |
| 9 | all hundred standing, 518 to 523.5 | -27.0 | -31 to -26 |
| 10 | the eleven, 493 to 507.5 | -27.4 | -31 to -26 |
| 11 | Q in F, 307.5 to 318.5 | -28.2 | -30 to -25 |
| 12 | the last chord, 647.5 | -28.3 | -32 to -27 |
| 13 | gate 2, 287.0 | -28.4 | -31 to -26 |
| 14 | the page's three stops, 612 to 617 | -29.1 | -34 to -27 |
| 15 | the one line, 564.5 | -31.8 | -36 to -29 |
| 16 | the picture-book tune in the credits | -32.4 | -34 to -27 |
| 17 | the viola's question, 38.5 | -35.7 | -40 to -33 |

- The door stands 4.9 LU over the forte and 5.3 over the strike.
- The title is 2.5 LU under the cadence it answers.
- **The jury's hole at the gate** (programmer: "the gate is a hit point and plays as a dip"): gate 2 now
  measures -28.4, within 0.2 LU of the Q in F tune that follows it. Draft 2's stood 5 LU under.
- **The S09 crescendo**, loudest 400 ms in each bar from 397.5: -36.1, -33.8, -31.8, -31.6, -30.1, -25.1, -22.3,
  -20.8. It rises in every bar. Before this pass the third bar stepped back 1 LU.
- **The comb** (editor: the mix falls 3 to 7 LU whenever the voice stops). In 25 of the 26 voiceless passages
  of about three seconds or more, the music's loudest 400 ms stands above its level under the sentence before,
  by 0.2 to 20 LU. In six of them the rise is under 3 LU (29.2, 38.2, 43.4, 331.4, 526.9, 600.5). The one that
  does not rise is the named silence before the page.

## 6. Hit points

65 instants carry a note marked as a hit. For each, every marked note is performed alone and dry and timed
against its frame.

- **64 of 65 pass:** the first sound is 4.7 to 21.2 ms after the frame, never before it, and the note reaches a
  tenth of its peak within the frame (41.7 ms).
- **The one that does not:** case 2 at 627.208, a staccato clarinet. Its sound begins 5.5 ms after the frame and
  reaches a tenth of its peak at 48.8 ms, 7 ms past the frame's end. That is the sample's attack.
- No struck or plucked note that shares a hit's frame sounds before it. Before this pass seven did, by 3 to 15
  ms at a tenth of their peak: the plucked steps under the far drum at 350.0, 352.5 and 355.0, the piano at 610.0, and the plucked bass
  as the orange group lights at 160.0.
- The door: 21 marked notes, first sound 5.1 ms after 362.5, a tenth of peak at 5.8 ms.
- The two "Walk away" turns are slurs: the horns' F reaches F sharp 2.1 ms after 437.5; the woodwinds' D
  overtakes their A 9.0 ms after 440.0.
- Bowed and blown entries on cuts are in `score.json` under `sync`. None reaches a tenth of its peak before
  its frame.

## 7. Seams, clicks, stereo, the end

| Seam | Level, 1 s before to 1 s after | What crosses it |
|---|---|---|
| 143.0, c1 to c2 | -42.1 to -41.0 dBFS | c1's viola holds its D to 147.8 under c2's four violas; D either side |
| 265.0, c2 to c3 | -39.0 to -40.3 | c2's flute B and clarinet F; C and F either side |
| 462.5, c3's tail begins | -33.8 to -34.1 | 35 notes held across |
| 470.458, c3 to c4 | -40.3 to -35.9 | c3's held D and F sharp; c4's violin enters on F sharp |

- No note is written twice across a seam.
- At 140.0 the level dips 12 dB for 10 ms: the backwards D ends where the forwards D begins its bow. It is
  written so (the sound is mirrored about the cut to Shot K).
- Clicks: none. No sample step over 0.2. The 15 joins between rendered pieces are smaller than the steps
  round them.
- Stereo, by sequence: correlation 0.53 to 0.92; loss in mono 0.3 to 1.2 dB.
- The film's last half second is at -57.3 dBFS and its last sample is zero.

## 8. Where the orchestra is alone, read as a score

The top line of each voiceless passage, from the note list (`supervise.py`, "alone"):

- 38.2 to 48.3: D4, F4 ... F4, E4, then F sharp on the cut to the book: the question, then the major third.
- 99.1 to 103.8: F sharp 6, E6, D6 over the plucked seasons. 107.7 to 115.0: B6 A6 G6, then D6 A5 F sharp 6 E6:
  the cadence, then the tune as credit music, cut on the E.
- 203.4 to 211.3: A5, E6 on the strike, A5: the chord before and after the blow.
- 251.6 to 258.6: A4 G4 A4 B4 C5 D5: Theme W's line rising, a new note every 0.4 s at most.
- 285.3 to 292.3: G4 A4 B flat 4 walking into the gate, then C5 A5 G5 F5 D5 falling from it.
- 307.3 to 318.5: E6, then C5 G4 E5 D5 C5: Q in F.
- 399.6 to 418.3: F4 E5 A5 E6 A6 E7: one chord opening upward, 197 attacks, no new pitch class.
- 487.1 to 509.3: A4 G4 D5 (the stop), then F sharp 5 E5 D5 B4 G5 F sharp 5 E5 A5 G5 F sharp 5 E5 D5: the
  eleven voices entering.
- 556.7 to 566.3: D5 F sharp 5 E5 D5 F sharp 5 A5 D6: the title.
- 600.5 to 617.0: three descents to D on the three clue stops.
- 646.1 to 659.8: E6, A5, D6: the roll's E gets its D, the tune, the glockenspiel.

The longest stretch inside these with no new note: 5.8 s (the stop itself), 5.6 s (digital zero 2), 4.6 s (the
eighty-nine stop), 4.3 s (the last chord held in the credits).

## 9. The rules of the piece

- F sharp is not written between the rewind (132.0) and the first "Walk away" (437.5): 0 notes. No F natural
  begins after it, and none is held more than 0.15 s past it.
- Bass drum and tam-tam only in S05 (the strike) and S08 (the door). Tuba in S05, S08 and S11.
- The loudest written dynamic of each sequence is at or under its ceiling; the door is the only fff.
- The last chord's own notes, performed alone, measure 11.25 / 46.6 / 30.33 / 11.82 in a hundred against
  11.28 / 46.15 / 30.21 / 12.36.
- The belief chord as it stands in the stems is within 1.3 dB of its shares for strings, brass and woodwinds
  in S05, S07 and S09. The struck choir reads 1.8 to 3.7 dB off in several windows, because it is struck and
  not held; and at 165 to 169.5 the woodwinds read 4.4 dB over, where the clarinet has the question.

## 10. What the supervisor changed in this pass

| File | Change | Measured before, after |
|---|---|---|
| `check_gaps.py` | New: ruling 44's test (section 2). | |
| `themes.py` | `FILM_S` is 660 and is asserted against `events.json`; S00 and S13 have a metre and a ceiling; new `stand_back()`, which writes a level change into a cue's own notes. | The runner cut the film at 605 s. |
| `orchestra.py` | One new optional note keyword, `trim`: a level curve in dB. A note without it is performed exactly as before. | |
| `supervise.py` | Re-timed to the lock: every span is read from `events.json` and `silences.json`; reads `out/vo4`; the plot shows the named silences and thin passages. | |
| `cues/c1.py` | The viola +1.5 dB under the film's first two sentences. | 16.0 and 15.3 LU under; now 14.5 and 13.8. |
| `cues/c2.py` | Stands back 2.0 dB under N0403_4 and 1.5 dB under N0502_1. | 9.0 and 9.5 LU under; now 10.9 and 11.0. |
| `cues/c2.py` | The plucked bass at 160.0 is a hit. | A tenth of its peak 14.6 ms early; now 20 ms after. |
| `cues/c3.py` | The plucked steps on the far drum's three bars are hits. | 5 to 11 ms early at a tenth of their peak; now 11 to 23 ms after. |
| `cues/c3.py` | 0.5 dB down from 368.0 to 399.4; 1.2 dB down from 402.3 to 404.1. | The six sentences from 368 to 400 sit 12.3 to 14.0 LU under (they were 11.8 to 13.5); the crescendo rises in every bar. |
| `cues/c4.py` | Stands back under seven sentences, 1.0 to 3.0 dB (the list is `SUPERVISOR` in the file). | Five were 9.0 to 9.7 LU under, now 11.1 to 11.9; N1005_1 "you'll never find out which afternoon this was" 9.0, now 11.9. |
| `cues/c4.py` | The picture-book tune in the credits +2.5 dB. | -34.0, now -32.4: it had been the quietest passage alone but for the viola. |
| `cues/c4.py` | The piano on the mechanic's stop (610.0) is a hit. | 3.3 ms early; now after. |

Three rounds of render, measure and fix. Round one (the cue writers' renders, assembled) had no gap, 110 of 127
sentences in the band with seven under 10 LU, and five early plucked notes. Round three is what this sheet reports.
The versions before this pass are in `out/tmp/score3/before/`.

## 11. What is still below the bar

1. **Nobody has heard it.** Timbre, the slurs, the rewind's grain, and whether a viola holding one note for 37
   seconds under the prologue is a presence or an irritant are all unmeasured.
2. **The prologue and the kerb sit 14 to 18 LU under the voice** on one or two violas. That passes ruling 44's
   test and it is thin by design, but it is the passage the owner will hear first.
3. **After the door the music is still nearly as loud under the voice as before it** (12.3 to 14.0 LU under,
   against 10.8 to 13.8 before the door). The jury asked for the dark to be quieter. Going further means leaving
   the 10 to 14 band, which ruling 29 sets.
4. **Case 2's clarinet** is 7 ms past its frame at a tenth of its peak (section 6).
5. **N1103_2** sits 16.0 LU under so that the voice keeps 11.4 dB in 1 to 4 kHz (section 4).
6. **`SCORE_PLAN.md` is stale**: it describes round one's twelve cues on the 605 s clock. I did not rewrite it.
7. **The per-cue tools** (`c1_tools.py` to `c4_tools.py`) were not re-run after my changes; their saved
   per-cue checks in `out/music/checks/` describe the cue writers' renders. Their pitch tables still apply,
   because `stand_back` changes level only and no note changed its sample.

## 12. For the listener

Eight excerpts cut from the delivered stems at the mix's gains, each as `_music.wav` and `_with_voice.wav`, in
`out/music/excerpts/`:

| File begins `score3_` | Seconds | Listen for |
|---|---|---|
| `prologue_to_the_question` | 0 to 48 | whether the held viola note is company or a drone; the question at 38.5 |
| `rewind_last_D_blue_lamps` | 130 to 165 | zero, the rewind, the D that no longer dies, the choirs entering as they are named |
| `strike_and_after` | 198 to 216 | the strike's weight, and that something is still sounding after it |
| `gate_2_and_Q_in_F` | 283 to 320 | the gate that the jury heard as a hole; the tune after it |
| `walk_zero_door_three_players` | 343 to 376 | steps at one pace, five seconds of nothing, the door, three players under the voice |
| `keys_to_the_two_players` | 458 to 476 | the chord held under the keys, where draft 2 dropped out |
| `title_line_last_line_page` | 555 to 600 | the title, the line under "how sure you are", the named silence, the line's return |
| `cases_invitation_credits` | 625 to 660 | thirteen colours, Theme Q under the invitation, the last chord and the tune |
