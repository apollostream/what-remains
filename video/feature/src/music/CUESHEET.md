# What Remains: the used car. Music cue sheet

Score supervisor and music editor. This is the score as delivered to the mix: what each cue is, where it
starts and stops, what it measured, and what the mixer must not undo. Every number comes from
`src/music/supervise.py`, run on the delivered stems; its full output is `out/music/checks/score.json`.
Nobody has listened to this music. Everything below is measurement and reading of the note lists.

Times are film seconds and timecode (minutes:seconds:frames at 24 frames a second). Levels are momentary
loudness (400 ms) of the music **as rendered**. The mixer is expected to add 6 dB to the whole music master
(`themes.MIX_GAIN_DB`); voice margins are quoted at that gain.

## 1. What is delivered

| File | What |
|---|---|
| `out/music/stems/strings.wav`, `brass.wav`, `woodwinds.wav`, `harp_keys_percussion.wav` | Four stems, each 605.000 s, stereo, 48 kHz, 32-bit float, hall included. The four choirs are the four worlds of the belief chord, so the stems are also the picture's four colours. |
| `out/music/stems/mix.wav` and `out/music/score_mix.wav` | The sum of the four stems (identical files; the sum was checked to the sample). |
| `out/music/score_arc.png` | Loudness against time with sequences, narration, the plan's targets and the hit points. |
| `out/music/cue_sheet.json` | Every one of the 1,562 notes: cue, tag, instrument, pitch, start, length, frame, dynamic. |
| `out/music/checks/score.json` | Every measurement quoted here. |

Whole score: integrated -35.0 LUFS, loudest 400 ms -16.7 LUFS (the door), true peak -6.8 dBTP. Stem peaks:
strings -17.4, brass -8.3, woodwinds -17.0, harp, keys and percussion -8.3 dBFS. At the mix gain the door peaks
at -0.8 dBTP, which is above the film's ceiling of -1.5 dBTP (ruling 9): the mixer must hold the music at +5.3 dB
or less, or limit that one bar. The cue was meant to peak near -7.5 dBFS and peaks at -6.8.

To rebuild: `out/venv/bin/python src/music/render_score.py all` (about eight minutes if every cue changed),
then `out/venv/bin/python src/music/supervise.py --deliver`.

## 2. The cues

The plan's twelve cues live in five files: `cues/c01.py` (c01), `c1.py` (c02, c03), `c2.py` (c04 to c06),
`c3.py` (c07 to c09), `c4.py` (c10 to c12).

| Cue | Title | In | Out | Sequence | Key | Forces | Material | Loudest 400 ms, LUFS | Least voice margin at the mix gain |
|---|---|---|---|---|---|---|---|---|---|
| c01 | The question | 11.000 (0:11:00) | 32.5 (0:32:12) | S01, S02 | D, then D major | solo viola; strings from 22.5 | Q on one viola without vibrato; statement 1 in the major begins in six violas | -41.4 alone; -35.0 at 31.6 | 14.5 dB (N0202_2) |
| c02 | The first telling | 32.5 (0:32:12) | 90.0 (1:30:00), cut | S02 | D major, no minor chord | strings only, to all 64 | statements 2 and 3 of Q in the major; the cadence cut on its dominant seventh | -29.1 at 89.4 | 12.2 dB (N0207_4) |
| c03 | The rewind | 107.0 (1:47:00) | 119.6 (1:59:14) | S03, S04 | D | the strings stem of 11.0 to 90.0, reversed in 8 s; solo viola | derived audio, then the film's first D begun again | -33.2 at 107.4 | 21.2 dB (N0303_1) |
| c04 | A hundred kerbs | 130.792 (2:10:19) | 160.0 (2:40:00) | S04 | D minor | 100 players, a choir at a time | the belief chord at 55/20/15/10; R plucked in the basses; Q's leap twice | -35.9 at 159.2 | 15.9 dB (N0404_3) |
| c05 | The price | 160.0 (2:40:00) | 205.0 (3:25:00) | S05 | D minor | tutti for one beat, then 37 | R closes once; the strike; the chord of 37 at 30/32/22/16 | -23.3 at 175.9 | 16.0 dB (N0501_1) |
| c06 | Ten thousand | 205.0 (3:25:00) | 230.0 (3:50:00) | S06 | D Dorian | cellos, plucked basses, violas, a few second violins, harp, clarinet, flute, two horns | R bowed; W from clarinet to flute; the tritone F against B left standing | -35.9 at 222.5 | 24.8 dB (N0601_1) |
| c07 | The folder | 230.0 (3:50:00) | 305.0 (5:05:00) | S07 | F major, no ground | strings (28 at most), harp, vibraphone, flute, clarinet, bassoon, horns, one drum | gate 2; the chord of 17 at 46/25/20/9; Q in F on three violins and a clarinet | -33.8 at 255.0 (gate); -36.5 (Q in F) | 21.0 dB (N0706_1) |
| c08 | The small thing | 306.25 (5:06:06) | 357.5 (5:57:12) | S08 | D minor | bass clarinet, bassoon, tuba, trombones, cellos, one muted horn; the door; then three players | R; Q darkened; zero; the door; cello, horn and harp on A | -41.9 before; **-16.7 at 333.0**; -48.4 after | 26.8 dB (N0801_1) |
| c09 | What remains | 357.5 (5:57:12) | 442.5 (7:22:12) | S09 | D minor to D major | 3, then 6, 17, 37, 100 | the belief chord at 11/46/30/12 from three players to forte; three turns to D; R in the major; the one string line | -21.9 at 389.3 | 14.0 dB (N0903_1) |
| c10 | A hundred endings | 452.5 (7:32:12) | 493.8 (8:13:19) | S10 | D major | solo violin, solo viola | the first telling for two; they stop at 470.0 and resume at 473.0 | -40.9 at 482.3 | 21.5 dB (N1003_1) |
| c11 | Whatever remains | 511.792 (8:31:19) | 550.0 (9:10:00) | S11 | D major | one horn; then the orchestra at piano; then one violin | Q complete over W in the bass; plagal close; the line stops on E | -30.6 at 537.8 | 14.4 dB (N1103_1) |
| c12 | The page | 559.5 (9:19:12) | 605.0 (10:05:00) | S12 | D major | pizzicato strings, bassoon, clarinet, flute, piano; thirteen colours over strings growing from 2 to 64; tutti | R rising; the page tune; the chaconne; the last chord at 11.28/46.15/30.21/12.36 | -27.7 at 599.1; last chord -32.2 | 12.7 dB (N1201_3) |

The stems stand above -70 LUFS for 521 of the film's 605 seconds, tails included.

## 3. The arc

All 27 passages of the plan's dynamic curve measure inside their targets (the boxes of `score_arc.png`). The
order of the loudest moments is the order the plan asks for:

| Rank | Where | Momentary LUFS | Plan |
|---|---|---|---|
| 1 | the door, 333.0 | -16.7 | -16 |
| 2 | the forte hold of S09, 389.3 | -21.9 | -22 |
| 3 | the strike of S05, 175.9 | -23.3 | -24 |
| 4 | the chaconne's last variation, 599.1 | -27.7 | -27 |
| 5 | D major alone, 422.1 | -28.6 | -30 |
| 6 | the cut cadence of S02, 89.4 | -29.1 | -28 |
| 7 | the title, 537.8 | -30.6 | -30 |

The title is 1.5 dB quieter than the cadence that was cut off, as the plan requires. The S09 crescendo rises
bar by bar without a step back: -50.6, -46.6, -41.5, -36.7, -30.7, -24.8, -21.9, -22.1. The quietest sounding
passages are the three players after the door (mean -52.8) and at the start of S09 (mean -51.5).

## 4. Hit points

Each note written on a hit point was performed alone and dry and timed against its frame. "Begins" is the
first sound (0.3% of the note's peak); "a tenth" is where it reaches a tenth of its peak. One frame is 41.7 ms.
No marked attack is early, and no note of any kind reaches a tenth of its height before its frame.

| Event | Time | Frame | Marked attacks | Begin, ms | A tenth, ms |
|---|---|---|---|---|---|
| `m-strike` | 175.500 | 4212 | 36 | +5.8 | +7.9 to +34.3 |
| `m-gate-2` | 254.500 | 6108 | 2 (harp, drum) | +5.1 | +7.7 to +10.1 |
| `m-harp-286` | 286.000 | 6864 | 1 | +7.7 | +12.1 |
| `m-door` | 332.500 | 7980 | 18 | +5.1 | +7.1 to +32.0 |
| `m-walk-away-orange` | 413.667 | 9928 | slur, horns F4 to F sharp 4 | | pitch crosses at +9.7 |
| `m-walk-away-green` | 417.000 | 10008 | slur, woodwinds A to D | | the new pitch overtakes the old at +5.2 |
| `m-walk-away-amber` | 420.208 | 10085 | 3 (harp, vibraphone, celesta) | +10.2 | +10.6 to +14.5 |
| `m-d-major` | 421.500 | 10116 | 2 (harp, drum) | +6.5 | +8.3 to +22.1 |
| `m-glock-1` | 538.500 | 12924 | 3 | +5.7 | +7.6 to +13.7 |
| `m-variation-01` to `-13` | 583.500 to 598.500, every 1.25 s | 14004 to 14364 | 3 to 5 each | +4.8 to +5.7 | +8.2 to +53.5 |
| `m-glock-2` | 602.500 | 14460 | 1 | +11.0 | +14.9 |

The latest tenths in the variations (41 to 53 ms) are wind players' soft attacks (clarinets, oboe, horn, solo
viola); the plucked ground under them is at +9 to +14 ms in every variation.

## 5. Silences

| Span | Kind | Measured |
|---|---|---|
| 0 to 11.0 | by writing | below -110 dBFS (2.7e-6 from 10.9: the viola sample's lead-in; not digital zero) |
| 90.0 to 107.0 | **digital zero**, cut by the runner | every stem exactly 0.0; -33.3 dBFS in the last 50 ms before, -38.9 in the first 50 ms after |
| 120.0 to 130.79 | by writing | the viola's tail, then under -97 LUFS from 122.0 |
| 327.5 to 332.5 | **digital zero**, cut by the runner | every stem exactly 0.0; -48.3 dBFS before, the door after |
| 335.0 to 341.5 | nothing starts | the door's decay; tam-tam damped from 339.0; below -66 LUFS by 340.5 |
| 442.5 to 452.5 | by writing | tail gone (exact zero) by 446.1 |
| 470.0 to 473.0 | by writing | hall only, -62 LUFS at most |
| 493.8 to 511.79 | by writing | -82 LUFS at most |
| 550.0 to 559.5 | by writing | under -108 LUFS |

The dry stems contain no room tone: anything in these spans in the film is the sound department's.

## 6. Seams

No note is written twice across any seam (same instrument and pitch, overlapping, in two files): checked on the
note list. Levels are the 1 s either side.

| Seam | Held across | Level before, after (dBFS) | Pitch classes before, after |
|---|---|---|---|
| 32.5 (`c01.py` to `c1.py`) | five voices of `c01.py`, to 33.75; `c1.py` joins each by slur | -40.1, -39.7 | D B F sharp G, the same (G major seventh) |
| 120.0 (`c1.py` to `c2.py`) | nothing: the viola's D has faded | -54.3, -61.6 | D, D |
| 160.0 (inside `c2.py`) | the chord of the hundred, 21 voices | -40.0, -38.5 | D with F and A |
| 202.5 (inside `c2.py`) | the chord of 37, 17 voices | -46.5, -47.7 | D F A E |
| 230.0 (`c2.py` to `c3.py`) | clarinet F4, flute B4, cellos C3, horn | -48.4, -46.1 | C F G D becomes C G F A: the tritone opens to F over C |
| 305.0 (inside `c3.py`) | A3, E4, D5 | -52.1, -53.5 | D E A, the same |
| 357.5 (inside `c3.py`) | cello and horn | -55.1, -52.7 | A becomes F A E (D is the faintest, by design) |
| 442.5 (`c3.py` to `c4.py`) | nothing: the chord is released | -47.0, tail | F sharp D, then D in the tail |
| 502.5, 557.5 (inside `c4.py`) | nothing: silence either side | | |

Cues are rendered in 40 s pieces; the twelve joins between pieces show no step larger than the signal's
ordinary sample-to-sample movement. No click anywhere in the 605 s; no sample step above 0.2.

## 7. Where the orchestra is alone

Read from the note lists. "Music" means a line that moves; "held" means the passage is a chord or a decay, and
is meant to be.

| Span | What is written | Verdict |
|---|---|---|
| 9.5 to 16.0 | viola: D4, A3, F4 | music: Q's first three notes, one voice |
| 17.0 to 23.5 | viola: F4, E4, D4; strings enter under the last D | music |
| 84.6 to 90.0 | 43 attacks in 25 pitches: top line B, A, G in three octaves, violas rising E, F sharp, G against it | music: four moving lines over the bass |
| 173.1 to 181.5 | R's fourth bar with the C sharp at 174.25; the strike; nothing starts after 176.1 | music for 2.4 s, then a decay, by design |
| 216.5 to 226.5 | clarinet D4, G4; flute B4, C5, D5; clarinet A3 to F4 under the flute's B4; ground C, B, A, D | music: two voices and a bass. The best counterpoint in the count |
| 254.0 to 260.5 | harp chord and one drum, ringing | a decay, by design |
| 274.3 to 286.5 | Q in F: C5, G4, E5, D5, C5 with second violins in thirds, harp a note a beat, cello tenor | music |
| 327.7 to 341.5 | zero, the door (18 attacks on one frame), its decay | one event, by design |
| 374.8 to 393.0 | 94 entries on D, F, A, E only | held: one chord growing from 3 to 100 players. Nothing else is asked of it |
| 437.3 to 445.0 | D major held; ground reaches D at 441.5; violin line E5 from 439.0 | held, with one moving voice 19 dB under the chord |
| 467.2 to 486.5 | violin F sharp 5, E5, D5, C sharp 5, D5 against viola A, G, F sharp, E, G, F sharp, in contrary motion, after 3 s of hall | music: two-part writing, the film's only chamber music |
| 531.7 to 539.0 | Q complete in 130 attacks: melody, W as bass, plagal close, glockenspiel | music |
| 543.8 to 551.0 | one violin: F sharp 5, then E5 fading to nothing at 550.0 | two notes. Thin on paper; it is the line that does not finish |
| 554.6 to 580.0 | 133 attacks: pizzicato walk, the rising scherzo, the page tune on piano | music throughout |

## 8. Room for the voice

Against `out/vo/narration.wav` (the recording the edit is locked to), 1 to 4 kHz, music at the mix gain:

- All 129 sentences have at least 12.2 dB (the least is N0207_4, "You keep it for years.", under the held
  F sharp of statement 3).
- Of 644 windows of 400 ms in which the voice is sounding, 28 (4.3%) have less than 12 dB; the limit is 5%.
  The worst are 398.7 (5.8 dB), 152.8 (5.9), 47.7 (6.8) and 30.3 (7.5): each is a weak syllable or a breath
  inside a sentence, not a word.
- Against the recast narration (`out/vo2/narration.wav` with `timing2.json`, measured for information):
  every one of 102 sentences has at least 12.1 dB, and 3.7% of windows fall short.

## 9. Stereo and tails

| Sequence | Correlation | Below 120 Hz | Mono loss, dB | Lateral (-1 left, +1 right) |
|---|---|---|---|---|
| S01 | 0.94 | 0.95 | 0.2 | +0.20 (one viola, in its seat) |
| S02 | 0.57 | 0.79 | 1.1 | +0.11 |
| S04 | 0.62 | 0.69 | 1.0 | +0.14 |
| S05 | 0.60 | 0.83 | 1.0 | +0.11 |
| S06 | 0.67 | 0.88 | 0.8 | +0.10 |
| S07 | 0.51 | 0.72 | 1.3 | -0.21 (three first violins carry the tune) |
| S08 | 0.67 | 0.85 | 0.8 | +0.15 |
| S09 | 0.56 | 0.83 | 1.1 | +0.04 |
| S10 | 0.49 | 0.90 | 1.4 | -0.23 (violin at -0.6, viola at +0.2: the stage is otherwise empty) |
| S11 | 0.52 | 0.78 | 1.2 | -0.03 |
| S12 | 0.58 | 0.86 | 1.1 | +0.11 |

One hall and one seating plan for the whole film; nothing was moved. The film ends inside the last chord's
reverberation, as the script asks: the last 20 ms are at -62 dBFS (-56 at the mix gain), so the mixer should
close the last frame with a fade of a few milliseconds rather than a cut.

## 10. The belief chord, as it stands in the stems

Amplitude follows share (`themes.belief_targets`). Error is measured level minus target, relative to the
loudest choir, in dB: strings, brass, woodwinds, struck.

| Where | Shares | Error, dB |
|---|---|---|
| S04, the hundred (140.8 to 142.4) | 55 / 20 / 15 / 10 | 0.0, 0.0, +0.1, -0.3 |
| S04, later (154.5 to 159.5) | the same | 0.0, +0.3, 0.0, +0.5 |
| S05, the thirty-seven (183 to 201) | 29.5 / 32.2 / 22.1 / 16.1 | 0.0, 0.0, -0.1, -0.2 |
| S07, the seventeen (260 to 275) | 46.1 / 25.1 / 19.8 / 9.0 | 0.0, -0.1, -0.1, -1.1 |
| S09, the hundred at forte (389.3 to 391.3) | 11.3 / 46.2 / 30.2 / 12.4 | +0.5, 0.0, -0.1, +0.1 |
| S09, at piano under the voice (400 to 412) | the same | -0.2, 0.0, -0.4, -3.6 (the struck choir plays only in the voice's gaps) |
| S12, the last chord, performed alone, 0.5 to 2.5 s | 11.28 / 46.15 / 30.21 / 12.36 | measured as shares: 11.26 / 46.17 / 30.25 / 12.33 |

The three-player voicings (S08, S09) cannot be measured by stem and are not in this table.

## 11. The rules of the piece

- **F natural and F sharp.** No F sharp is written between 107.0 and the first "Walk away" (413.667); no
  F natural starts after it, and none is held past it.
- **The loudest written dynamic** in each sequence is at its ceiling and not above: fff only at the door.
- **Trumpets, trombones, tuba, bass drum, tam-tam** appear in S04 (trombones only, in the chord), S05, S08, S09
  (trombones), S11 and S12, where the plan names them.
- **Players and lit worlds.** After the strike no more than 37 sustain; 28 in S07 before gate 2 and 17 after;
  9 or fewer in S08 before the door; 3 after it; the growth begins at 375.0.
- **Pitch.** `check_cue.py` on the re-rendered cues: c1 worst 21.5 cents (one plucked bass), median 2.9;
  c3 worst 14.3, median 1.6; c4 worst 12.2, median 1.6. Its "failures" are notes with a weak fundamental
  whose pitch reads within 10 cents.

## 12. What the supervisor changed

The cue files as the writers left them are in `out/tmp/supervisor/before/`.

| File | Change | Why (measured before, after) |
|---|---|---|
| `cues/c1.py` | The violins stand back further under speech in statement 3 and under two sentences of statement 2, and treat sentences less than a second apart as one span. Cellos, violas and bass unchanged. | Four sentences of S02 had 9.4 to 12.0 dB at the mix gain; all now have 12.2 or more. Windows under 12 dB in the film: 6.1% to 4.3%. |
| `cues/c3.py` | The slurs of the first two "Walk away" turns start 12 ms before the frame, not 30. | The horns' pitch crossed to F sharp 7 ms before the word's frame; it now crosses 9.7 ms after. |
| `cues/c3.py` | The third turn's harp, vibraphone and celesta are marked as hits. | The harp sounded 4 ms before the frame; first sound is now +10.2 ms. |
| `cues/c3.py` | The E choir of the seventeen raised 1.5 dB. | It measured 1.5 dB under its share over the whole chord (a trim had been applied without measuring again); now 1.1 under. |
| `cues/c4.py` | The first note of each variation's colour is marked as a hit; the strings' chords are tight. | Woodblock 11 ms, snare 8 ms, muted trumpet 18 ms, plucked violas 12 ms before their frames; none is early now. |
| `cues/c4.py` | The last chord's brass and woodwinds follow the strings' decay in dB, and its trims were measured again on the chord as played. | The chord had been balanced standing still. As it decays in the film it measured 8.0 / 37.6 / 39.4 / 15.0 (woodwinds over the horns); it now measures 11.26 / 46.17 / 30.25 / 12.33. |
| `cues/c4.py` | Violins of variations 9 and 10 stand back a little further under "A friend who has gone quiet." | Four windows had 8.5 to 10.9 dB and the sentence 13.0. The sentence now has 13.4; its worst window is unchanged at 8.6, so this bought little. |
| `supervise.py` | New. The bench that made this sheet. | |

Tried and withdrawn: beginning the S09 diminuendo a second before the voice returns (instead of 0.6 s). It
gave 1.4 dB under the sentence's first word and cost the forte its level (-20.8 against -22) and its balance
(woodwinds 1.9 dB over their share), because the sampler chooses a player's recording by the note's mean
dynamic. The writer's curve is back, and the script's four seconds of forte with it.

## 13. What is still below the bar

1. **Nobody has heard it.** Timbre, the legato joins, the rewind's grain, whether Q in F is as beautiful as
   its numbers, and whether the violins' standing back in statement 3 is heard as balance or as ducking, are
   all unmeasured.
2. **The first word after the forte.** "You still cannot say what is wrong." begins at 393.0 inside the tutti's
   fall: the sentence has 14.0 dB, its first 400 ms 8.9 dB. The mixer should ride the music down 3 dB from
   392.6 to 393.6, or the editor should move the line a quarter of a second later.
3. **Three weak windows in S04** (143.9, 149.8, 152.8: 8.5 to 9.2 dB at the mix gain, 5.9 at the worst) lie under
   the strings' D of the hundred, which is 55% of the chord by the film's own arithmetic. They were left:
   lowering the strings there would make the chord untrue.
4. **The score follows the first recording.** The narration is being recast. When `events.json` is rebuilt on
   the new voice, every cue re-shapes itself (hairpins and gaps are read from `themes.spoken()`), but the cues
   must be rendered again and this sheet rebuilt. Two violin dips in `c1.py` are keyed to the sentence ids
   N0204_2 and N0207_4, which the recast renumbers; they fall back to the general dip if the ids are gone.
5. **Levels move by about a decibel when a note's start or dynamic changes**, because a different recording
   is drawn. Any later edit to a cue must be followed by `supervise.py`, not assumed.
6. **The S10 image leans left** (-0.23): the violin sits at -0.6 and the viola at +0.2 on an otherwise empty
   stage. It is true to the seating; whether it reads as lopsided over forty seconds needs ears.
7. **Not digital zero before 11.0**: a residue at -111 dBFS from 10.9 s. Inaudible; listed because the plan
   says nothing sounds.
8. **The runner renders unchanged cues again.** `render_score.py` computes a cue's digest after earlier cues
   in the same run have been performed, and performing shortens slurred notes in the shared list, so a cue
   rendered second in one run looks changed in the next. The audio is identical each time (the mix hash is
   stable: `11bca6c7fe5858b8`); it costs minutes. The fix is to compute every digest before the first
   render. The runner is the music director's file and was left alone.

## 14. For the listener

Five excerpts cut from the delivered stems at the mix gain, each as music alone and with the first recording
of the voice, in `out/music/excerpts/score_*.wav`: statement 2 under the voice (40 to 58), statement 3 and the
cut (68 to 90.5), zero, the door and its decay (325 to 345), the three turns into D major (411.5 to 425), the
chaconne and the last chord (583 to 605). The writers' own excerpts of 40 to 50, 80 to 90.5, 411.5 to 425 and
583 to 605 in the same folder predate the changes of section 12.
