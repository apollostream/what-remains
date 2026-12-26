# The score, bar by bar

Composer and music director. This is what a cue writer needs and nothing else. It is written from the locked
script and from `src/events.json` as locked to the recorded voice. Where it differs from `out/crew/music.md`
(written for an earlier draft with eleven sequences, a horn opening and a verdict in sequence 8), this file
governs: the script changed, the themes did not.

Read with: `themes.py` (the material and the helpers), `cues/c01.py` (the model cue), `SAMPLER.md` (what the
instruments can and cannot do).

Every time below is film seconds. A bar is 2.5 s; bar n begins at (n - 1) x 2.5. Times that come from the
script or the voice are named by their event id in `events.json`: **read them with `ev("id")` in the cue, do
not type them**, so the cue follows the voice if a line is re-placed.

---

## 1. One piece of music

The film is one question asked three ways and answered once.

| Part | Where | Key | What the music is doing |
|---|---|---|---|
| The question | S01 | D, no mode | Q alone on one viola. No harmony: the theme's own F is the only thing that says minor. |
| The first telling | S02 | D major | Q with the third raised and a storybook harmony (I, I6, IV7, V7, I: no minor chord anywhere). One section only: strings. It is the right key, reached before anything has been counted, and its cadence is cut on the dominant. |
| The stop | S03 | none | Zero. Then the first telling backwards in eight seconds, down to the viola's first D. |
| The count | S04 to S08 | D minor, D Dorian, F major, D minor | The other three sections exist for the first time. The belief chord (D F A E) is the harmony. R, the ground, closes once for each clue. Each closing leaves fewer players: 100, 37, 17, 6. W (Q upside down) is the river in S06. S07 is the false relief: the relative major, no ground, Q in the major on a chord with no floor. S08 is the least music in the film and then the most. |
| What remains | S09 | D minor to D major | The few who are left play the belief chord; the same notes grow to tutti; one note rises a semitone (F to F sharp) on a spoken word; three choirs meet on D. The key of S02 is now earned. Q is still not completed. |
| The cost | S10 | D major | The first telling's music, as much of it as eleven in a hundred are owed: two players. |
| The answer | S11 | D major | Silence. One horn asks. The whole orchestra, quietly, gives Q complete with the rising extension and the plagal close: the cadence S02 reached for and was cut off from. |
| The page | S12 | D major | The ground turned upside down and made to dance; thirteen variations; the belief chord at its last balance, in the major. |

Three things make it one piece and every cue must keep them.

1. **One note is the story.** F natural is the question (S01, S04 to S08). F sharp is heard in S02 without
   having been earned, never between 107.0 and the first "Walk away" (`m-walk-away-orange`), and from then on
   always. After that instant no F natural is written anywhere. In S07 (F major) the F is the tonic and the
   false relief is exactly that the question's note has been made to sound like home.
2. **The cadence is promised twice and given once.** S02 begins a full cadence and is cut on V7 at 90.0. S09
   reaches D major by a semitone and a common tone, not by a cadence. Only at the title (537.5 to 538.5) does
   the music close, and it closes plagally (G to D).
3. **Players follow lit worlds.** A held chord after stage k is played by `players_for(k)`: 100, 37, 17, 6
   (voicings in `themes.VOICING`). The orchestra never gets bigger between 175.5 and 375.0. It grows once, in
   S09, on notes that are already sounding.

### The dynamic plan (one curve)

Levels are momentary loudness of the music stems as rendered (the orchestra's own scale; the mixer adds
`MIX_GAIN_DB` = +6 dB to the whole music master and may ride the solo passages). `dyn` is the highest written
dynamic allowed: `themes.CEILING`, enforced by the runner's lint.

| Where | Written | Target, LUFS momentary | Rank |
|---|---|---|---|
| S01 viola alone | pp to mp-, +9 dB trim | -44 to -41 | the quietest sounding passage but one |
| S02 first telling | mp, mf at the door (69.0), 0.62 at the cut | -38 rising to -30; cadence -28 | 4 |
| S04 the hundred | p to mp, 100 players | -40 rising to -33 | |
| S05 the strike (175.5) | forte, one stroke | -24 | 3 |
| S05 after, S06 | pp to mp, 37 players | -44 to -36 | |
| S07 | p; gate 2 mp; Q in F mp | -42; gate -34; -36 | |
| S08 before the door | pp to p, low | -46 to -40 | |
| **S08 the door (332.5)** | **fff, the only one** | **-16** | **1: the loudest bar of the film** |
| S08 after the door | ppp to pp, 3 players | below -50 | the quietest sounding passage |
| S09 crescendo to 389.0 | pp to f, tutti | -50 rising to -22 | 2: the largest sustained sound, 6 LU under the door |
| S09 D major (421.5) | mf, then p | -30, then -40 | |
| S10 | pp to p, 2 players | -46 | |
| S11 horn; title (532.0) | pp; p, tutti | -44; -30 | the title is quieter than the cut cadence of S02 |
| S12 | p rising to mf at variation 13; last chord mp, decaying | -38 rising to -27; -32 | |

How everything is kept below the door: nothing but the door is written above forte; trumpets, trombones,
tuba, bass drum and tam-tam are silent before 165.5 and after 345 except where this plan names them; the S09
tutti is forte with no percussion at all; the strike of S05 is one beat long. A crescendo is made by adding
players and octaves (`players=`), then by dynamic.

### Where the orchestra is alone (the music's chances)

| Span | Seconds | What happens in it |
|---|---|---|
| 9.5 to 16.0 | 6.5 | Q's first two notes, alone. |
| 17.0 to 23.5 | 6.5 | The F leans once more, falls to E, and the last D is left hanging as the picture warms. |
| 84.6 to 90.0 | 5.4 | The cadence: IV, I six-four, V7, crescendo, cut. |
| 173.1 to 181.5 | 8.4 | R's fourth bar with its late C sharp; the strike; the 37 who are left, heard as the strike dies. |
| 216.5 to 226.5 | 10.0 | W: clarinet begins, flute takes it up an octave, and the clarinet's F stays under the flute's B: the tritone, left standing. |
| 254.0 to 260.5 | 6.5 | Gate 2 (a harp chord, one soft drum) and its ring. |
| 274.3 to 286.5 | 12.2 | Q in F major, complete in its notes, on a six-four chord. The most beautiful music in the film. |
| 327.7 to 341.5 | 13.8 | Zero for two bars. The door. Its decay, untouched. |
| 374.8 to 393.0 | 18.2 | The belief chord from three players to everyone, on the same notes, to forte, and four seconds held. |
| 437.3 to 445.0 | 7.7 | The D major chord and the one string line, held, then the tail. |
| 467.2 to 486.5 | 19.3 | The two players stop with the eighty-nine; three seconds of hall; then they play the first telling as far as it goes. |
| 531.7 to 539.0 | 7.3 | Q complete. Plagal close. One glockenspiel D. |
| 543.8 to 551.0 | 7.2 | The one string line reaches E and stops at 550.0 without its D. |
| 554.6 to 580.0 | 25.4 | Pizzicato; the ground turned upward; the page. |

### Where it is silent

Dry stems and hall at **digital zero**, made by the runner (`themes.hard_stops()`), not by the cue:

- **90.0 to 107.0** (`m-tacet-stop`). The script's zero is 105.08 to 107.0 for the whole track; the music is
  also silent from the cut at 90.0, tail included ("nothing sounds"). c02 writes its dominant through 90.0;
  the runner cuts it in 6 ms ending on the frame.
- **327.5 to 332.5** (`m-zero-2`). c08 writes the held A through 327.5; the runner cuts it. The door's first
  sample is after 332.5 (`hit=True`).

Tacet by writing (no note starts; a tail may ring): 0 to 11.0; 120.0 to 130.79; 332.6 to 341.5 except the
tam-tam being damped; 442.5 to 452.5; 470.0 to 473.0; 493.8 to 511.79; 550.0 to 559.5.

### Hit points

Seven, written with `hit=True` on the frame (the attack lands 10 to 28 ms after, never before):
`m-strike` 175.5; `m-gate-2` 254.5; `m-harp-286` 286.0; `m-door` 332.5; `m-d-major` 421.5; `m-glock-1` 538.5;
`m-glock-2` 602.5. Two counted series are also on their frames: the three "Walk away" turns
(`m-walk-away-orange`, `-green`, `-amber`) and the thirteen variations (`m-variation-01` to `-13`).
Everything else falls on a beat of its metre or is unmarked.

### Under the voice

- The narrator's sentences are `themes.spoken()`; the gaps are `themes.gaps()`. A melodic statement begins in
  a gap, at least 0.25 s after the voice stops. Under a sentence: notes of a half bar or longer, one chord
  change a bar at most, nothing new between 300 Hz and 4 kHz. A spoken number has a held note or a rest
  under it.
- Hairpins follow the voice: lean in the gap, stand back under the words (see `c01.py`, bar 13).
- Measured by `check_cue.py` against `out/vo/narration.wav`: the 1 to 4 kHz margin under each sentence, at
  the stems' level and at the mix gain. Aim for 18 dB or more at the stems' level (12 dB at the mix gain).

### Writing rules that come from the sampler

Long soft notes, low strings, horn, harp, struck metal and slow lines are true. Runs faster than four notes a
second on a sustaining instrument are false: use pizzicato, spiccato, staccato, harp, piano, mallets. Solo
viola and cello stay between pp and mf, notes of 1 to 4 s where the line allows, with a moving dynamic. No
exposed oboe E5 to G5; no soft solo clarinet above A5; no horn solo above F5; tuba not below G1; timpani D2 to
B flat 3. Contrabassoon, string harmonics, sul tasto, col legno and a real celesta do not exist: write bassoon
and tuba, plain pianissimo, and `celesta` (a shortened vibraphone). A wind or brass note longer than about
7 s is written with `sustain()` so the player breathes. A slurred line is written with `phrase()`, which
starts each joined note 50 ms early so its pitch arrives on the beat (measured in c01: 5 ms late).

---

## 2. The cues, the writers, the seams

| Cue | Range, s | Sequences | Writer |
|---|---|---|---|
| c01 | 0 to 32.5 | S01, S02 bars 10 to 13 | composer (done: the model) |
| c02 | 32.5 to 90 | S02 bars 14 to 36 | A, the first telling |
| c03 | 107 to 120 | S03 rewind, S04's last D | A (a derived cue, and one note) |
| c04 | 120 to 160 | S04 | B, the count |
| c05 | 160 to 202.5 | S05 | B |
| c06 | 202.5 to 230 | S06 | B |
| c07 | 230 to 305 | S07 | C, the gates |
| c08 | 305 to 357.5 | S08 | C |
| c09 | 357.5 to 442.5 | S09 | D, what remains |
| c10 | 442.5 to 502.5 | S10 | A |
| c11 | 502.5 to 557.5 | S11 | A |
| c12 | 557.5 to 605 | S12 | D |

A note belongs to the cue it **starts** in. A chord held across a seam with `belief_chord()` or `sustain()`
belongs whole to the cue it starts in, later breaths and strikes included. Seams: what is held across, and the `voice` name both sides use.

| Seam | At | Held across (starts in the earlier cue) | The later cue continues with |
|---|---|---|---|
| c01 / c02 | 32.5 | violas F#4 `s02.q`; violins II D4 `s02.v2`; violas G3 `s02.va`; cellos B2 `s02.vc`; all to 33.75 | at 33.75: E4 on `s02.q`, and A7 (C#4, G3, C#3) on the three inner voices, each `join=True`. The bass walks on from 32.5 (bar 14: G2 on beat 1, A2 on beat 3, under the A7 that arrives at 33.75). |
| c02 / stop | 90.0 | A7, written to 91.5 | nothing: the runner cuts |
| c03 / c04 | 120.0 | the solo viola's D4, fading to nothing by 120.0, and its hall | nothing until 130.79; then the string D of the belief chord, the same pitch class |
| c04 / c05 | 160.0 | the belief chord (stage 0, 100 players) is written by c04 to 165.5; R's bar of A begins at 160.0 and belongs to c05 | c05 writes R from 160.0 and everything from 165.5 |
| c05 / c06 | 202.5 | the 37 players' chord (stage 1), written by c05 to 205.0 | c06 enters under it; cellos take D3 arco at 205.0 on voice `r.vc` |
| c06 / c07 | 230.0 | clarinet F4 `seam.cl` (from 225.0, written to 232.5); flute B4 `seam.fl` (to 230.0); cellos C3 `r.vc` (227.5 to 232.5) | flute C5 at 230.0 on `seam.fl`, `join=True`. The clarinet's F is now the tonic; the cellos' C is now the bass of F over C. |
| c07 / c08 | 305.0 | violas A3 `sus.va`, violins II E4 `sus.v2`, violins I D5 `sus.v1`, from 300.0, written to 307.5, no bass | bass clarinet D3 enters under them at 307.5 as they go |
| c08 / c09 | 357.5 | solo cello A2 `three.vc`; horn A3 `three.hn` (breathing); harp A2 plucked every second bar | at 357.5 the cello moves to D3 and A3 (`join=True` on `three.vc`), the horn to F4, the harp to E5: `belief_chord(stage=3, n=3)` |
| c09 / c10 | 442.5 | the D major chord and the solo violin's E5 are released at 442.5; only the tail crosses | nothing until 452.5 |
| c10 / c11 | 502.5 | nothing | nothing until `m-horn-q` |
| c11 / c12 | 557.5 | nothing (the line stopped at 550.0) | pizzicato from 559.5 |

**c03 is derived.** It exposes `derive(ctx)`: read the strings stem from 11.0 to 90.0, `ctx.reverse_compress`
to 8.0 s, add at 107.0 at -3 dB, with its own hall (`ctx.hall`, about -14 dB). It also has `build`: one solo
viola D4 (voice `q.back`, senza vibrato, +9 dB trim) from 113.5, swelling out of the rewind to p at 115.0 and
fading to nothing by 119.5. That is "the viola's first D" and "the last D of the reversed cue".

---

## 3. Sequence by sequence

Chord names are the harmony of the bar. Instruments are the sampler's names. `n` is the number of players of
a held chord. Every table row is a bar unless a time is given.

### c01. S01 The kerb, and S02 bars 10 to 13 (written; see `cues/c01.py`)

Metre: 2/2 (one beat 1.25 s), then 4/4 from bar 10. Key: D.

| Time | Bar | What |
|---|---|---|
| 0 to 11.0 | 1 to 5 | nothing |
| 11.0 | 5 | **Q, solo viola, senza vibrato, alone.** D4 (11.0, 2.5 s), A3 (13.5, 2.0 s), F4 (15.5, 4.25 s), E4 (19.75, 1.25 s), D4 (21.0, hangs to 26.5, al niente). Q's own rhythm 2, 2, 3, 1, 4 at one beat 1.25 s; the A gives half a second to the F so the leap is heard before "Look at it." (16.0). pp to mp-. The script's "two bars to a note" cannot be kept with N0102 over the third note; see the report. |
| 22.5 | 10 | Strings pp: cellos D3, violas A3, violins II F#4. D major under the viola's D. |
| 25.0 | 11 | Violas (6) take D4 from the soloist: **Q in the major, statement 1**, one beat 1.25 s. Pizzicato basses walk: D2, A2. Chord D. |
| 27.5 | 12 | Melody A3. D/F#: violins II fall to D4, inner violas to F#3. Bass F#2, A2. mp. |
| 30.0 | 13 | Melody F#4 (to 33.75), blooming in the gap at 31.26. Gmaj7: cellos B2, violas G3, violins II D4. Bass G2, B2, D3. |

### c02. S02 The first telling, bars 14 to 36 (32.5 to 90.0)

Metre 4/4 (beat 0.625 s). D major. **Strings only. No minor chord.** Warm, whole, unhurried, never winking.
Harmony: `HARM["first_telling"]`, one entry per melody note: D, D/F#, Gmaj7, A7, D. The pizzicato bass walks
two steps to the bar under speech and four in the gaps and from bar 29.

| Bars | Time | Melody | Harmony | Notes |
|---|---|---|---|---|
| 14 to 16 | 32.5 to 40.0 | statement 1 ends: E4 (33.75), D4 (35.0 to 40.0), violas | Gmaj7, A7 (33.75), D (35.0) | under N0202, N0203. mp. |
| 17 | 40.0 | none; violins I enter on A4, pp, as an upbeat | D/F# | the image opens to the left as the first violins sound for the first time in the film |
| 18 to 23 | 42.5 to 57.5 | **statement 2**, violins I an octave up: D5 (42.5), A4 (45.0), F#5 (47.5 to 51.25), E5 (51.25), D5 (52.5 to 57.5); violins II a sixth or third below | as statement 1; Em7 may precede A7 | starts in the gap after "You are in luck." (42.32). Lean in the gaps of N0204. |
| 24 to 27 | 57.5 to 67.5 | none | G, D/F#, Em7, A7sus | under "The seller would rather you did not." The music does not notice: it stays major, and that is the point. Diminuendo to p in bar 27 under "So you take the keys." |
| 28 | 67.5 | none; the bass rests on beat 1 | A7, held, crescendo | `key_sounds[0]` at 67.5: nothing attacks between 67.3 and 68.0 |
| 29 to 34 | 70.0 to 85.0 | **statement 3**, mezzo forte from `m-door-mf` (69.0): violins I D6/D5 in octaves, violins II D5, violas with the cellos in the tenor; the full section | as statement 1, all 64 players | D (70.0), A (72.5), F# (75.0 to 78.75), E (78.75), D (80.0 to 85.0). N0208 "It feels like a good car." is spoken over the last D. |
| 35 to 36 | 85.5 to 90.0 | top line B5 (85.5), A5 (87.5), G5 (88.75, the seventh) | `HARM["first_cadence"]`: G6 (85.5), D/A (87.5), A7 (88.75, written to 91.5) | `m-cadence`. Crescendo from mf to 0.62 into the cut. The seventh wants to fall to F sharp and is not allowed to. Arco basses from 85.5. **Cut by the runner at 90.0, mid-bow.** |

Alone: 84.6 to 90.0. Loudest point of the cue: the last half second.

### c03. S03 The stop and the rewind (107.0 to 120.0)

90.0 to 107.0 zero. 107.0 to 115.0 the reversed cue (derived, above). 113.5 to 119.5 the viola's D4.
N0303 "Now go back to the curb." (111.0 to 112.9) is spoken over the rewind: keep the rewind at -3 dB and
check the margin.

### c04. S04 A hundred kerbs (120.0 to 160.0), bars 49 to 64

Metre 4/4. D minor. p to mp. The other three sections are heard for the first time, one as each group lights.

| Time | Bar | What |
|---|---|---|
| 120.0 to 130.79 | 49 to 53 | nothing (N0401; the camera lifts; the ballasts are sound's) |
| `m-belief-chord-0` 130.79 | 53 | **strings on D**, pp: basses D2, cellos D3, violas and violins II D4, violins I D5. All 64, entering over a bar. This is "Fifty-five are sound cars". |
| `m-section-orange` 132.79 | 54 | **horns and trombones on F** (F4, F3): the first brass in the film. pp. |
| `m-section-green` 134.79 | 54 | **woodwinds on A** (A2, A4, A5): the first woodwind in the film. |
| `m-section-amber` 136.79 | 55 | **harp, celesta, vibraphone, glockenspiel on E** (E5, E6): the first struck sound. Struck again every bar from here. |
| 138.79 to 165.5 | 56 to 67 | the belief chord complete: `belief_chord(stage=0, n=100)`, balance 55/20/15/10, p rising to mp by 160. Written by c04 through 165.5. |
| `m-theme-r` 142.5 | 58 | **R enters**, pizzicato basses, alone under the chord, one note to the bar: D2 (142.5), C2 (145.0), B flat 1 (147.5), A1 (150.0); again from 152.5: D, C, B flat. The chord above does not move: the ground walks under a harmony that stands still. Each stone click is sound's; do not double it. |
| 152.5 to 160.0 | 62 to 64 | Q's leap alone (A3 to F4, 1 and 3 beats), once in the gap after "Eighty-five in a hundred." (150.8) on clarinet, once after "There is one rule." (153.3) on bassoon an octave lower. Nothing else melodic: N0403 and N0404 carry the rule. |

At least 90 players are sounding from 138.79. The R bar of A that begins at 160.0 is c05's.

### c05. S05 The price, counted (160.0 to 202.5), bars 65 to 81

Metre 4/4. D minor. **R closes once.** The closing cycle is displaced half a second from the bar grid so that
its fourth bar ends on the strike.

| Time | What |
|---|---|
| 160.0 to 165.5 | R's A, prolonged: pizzicato basses A1 at 160.0 and 162.5 (under "First, the price."), then nothing for a bar. The dominant waits while the tag is looked at. |
| 165.5 | **The closing.** R arco, cellos and basses, with its upper voices (`R_MINOR`): violas the middle voice, violins II the top; violins I tremolo on A5, pp. Trombones (3) enter with the bass: their first notes in the film. D (165.5), C (168.0), B flat (170.5, with the 7 to 6 suspension), A (173.0). The belief chord's winds and harp thin out bar by bar. Under N0502: no crescendo until "almost never" has been said (173.07). |
| 173.0 to 175.5 | the fourth bar, alone: Asus4, and **the late C sharp at 174.25**, the only leading note before the door. Crescendo p to mf. |
| `m-strike` **175.5** | **Gate 1. Tutti, forte, one beat.** D minor: everyone on the belief pitches, timpani D2, bass drum mf, tam-tam mp, trombones and tuba D2/D3/A2. `hit=True`. At 176.3 the 63 have stopped: every note but the 37's is 0.6 s long. (Script: bass drum and tam-tam. The orchestrator's ruling 7 had no tam-tam here; the script is later and governs. Keep the tam-tam soft and damp it by 179.) |
| 175.5 to 205.0 | **the 37 hold through the strike and are what is left**: `belief_chord(stage=1, n=37)`, balance 30/32/22/16, so the horns' F stands just above the strings' D. It starts at 175.5 under the tutti at pp and is uncovered as the strike dies. `m-decay-1`: no note starts between 176.3 and 181.5. |
| 181.5 to 202.5 | the chord, pp, under N0503 and N0504. No ground (the gate has closed; R rests until S06). One event only: on `blue-pulse` (189.58, "Eleven of them are sound") the strings' D leans by one dynamic step for a beat and falls back. A held note under each number. |

### c06. S06 Ten thousand (202.5 to 230.0), bars 82 to 92

Metre 6/8 inside the bar (eighth 0.4167 s, 10 frames; two dotted quarters to the bar). D Dorian: B natural.
No percussion. p, mp at 221, back to p. Harmony: D minor and G major over D.

| Bar | Time | Bass (R in the Dorian, arco cellos, voice `r.vc`) | Above |
|---|---|---|---|
| 82 | 202.5 | (the chord of c05, ending at 205.0) | N0601 |
| 83 to 86 | 205.0 | D3, C3, B2, A2 | violas divided, held D4 and A3; from `m-running` (213.75, beat 4 of bar 86) **running eighths in harp and divided violas**: D3 A3 D4 F4 A4 F4, then D3 G3 B3 D4 G4 D4 when the bass has B. Violas spiccato pp, harp p. N0602. |
| 87 | 215.0 | D3 | running eighths; the counter has run; voice ends 216.51 |
| 88 | 217.5 | C3 | **W begins, clarinet**: D4 (3 eighths), G4 (3). Alone with the picture from here to 226.5. |
| 89 | 220.0 | B2 | **flute takes the line an octave up**: B4 (4 eighths), C5 (2). Running eighths thin and stop by 222.5. mp. |
| 90 | 222.5 | A2 | flute D5 (6 eighths). Clarinet re-enters under it on A3. |
| 91 | 225.0 | D3 | **clarinet rises a sixth to F4** (Q's leap, inside W) and holds; flute falls to B4 and holds. **F against B: the tritone, left standing**, pp, under "You know more than you did, and you are less sure." (226.51). |
| 92 | 227.5 | C3 (held to 232.5) | the tritone holds. Nothing resolves in this cue. |

### c07. S07 The folder, counted (230.0 to 305.0), bars 93 to 122

Metre 3/4 inside the bar (quarter 0.8333 s, 20 frames). **F major. No ground: R is absent from this sequence
and that absence is the false relief.** No bass note below C3 except the gate. Fewer players than S06 and more
of them strings.

| Bars | Time | Harmony | What |
|---|---|---|---|
| 93 to 94 | 230.0 | F over C | the tritone resolves outward: flute B4 to C5; clarinet's F is the tonic. Harp begins a lilt, one low note a quarter (C3 F3 A3). Strings (n about 30) pp. N0701, N0702. |
| 95 to 101 | 235.0 | C/E, C/E, B flat/D, B flat/D, F/C, F/C, C7sus | one chord for two bars; held strings, harp lilt. Nothing melodic: N0702, N0703. |
| 102 | 252.5 | C7 | the dominant, thinning; "Three in ten: hardly ever." ends 253.96 |
| `m-gate-2` | **254.5** | F | **Gate 2: a harp chord (F2 C3 A3 F4 C5, rolled upward over 60 ms) and one timpani stroke on F2, mp. Not a blow. No metal.** `hit=True` on the harp's lowest note and the drum. |
| 103 to 104 | 255.0 to 260.0 | (ring) | nothing starts. The harp rings. |
| 105 to 110 | `m-belief-chord-2` 260.0 to 275.0 | D F A E without a bass: heard in F as F with a sixth and seventh | `belief_chord(stage=2, n=17)`, balance 46/25/20/9: the strings' D is nearly half of it, and there are seventeen players. Hope and loss together. pp. N0704, N0705. |
| 111 to 115 | `m-theme-q-major` **275.0 to 286.0** | `HARM["in_f"]`: F/C, C, A minor, B flat, F/C | **Q in F (`Q_IN_F`), alone with the picture.** C5 (275.0), G4 (277.5), E5 (280.0), D5 (283.33), C5 (284.17, held). First violins (3 players) with one clarinet in unison; violas, cellos (tenor), two horns pp hold the harmony; harp one note a quarter. No basses. mp at the E5 and no more. It ends on a six-four chord: complete in its notes, with nothing under its feet. It must not sound like a trap: no minor colour, no hesitation, every note in tune and held to its full length. |
| `m-harp-286` | **286.0** | F/C with the ninth | harp chord (C3 F3 A3 C4 G4), `hit=True`. The melody's C5 ends here. N0706 from 286.5. |
| 116 to 117 | 287.5 to 291.7 | F/C held, pp | `key_sounds[1]` at 290.75: nothing attacks between 290.2 and 291.4. |
| `m-declines` | 291.75 | C7sus, then not F: the bass C falls to B flat (294.0), to A (297.5): A with the D suspended | the harmony declines to close. Each step is one voice moving a tone or a semitone. Under N0707. The warmth trace (290.96 to 294.96) is picture's; do not answer it. |
| 121 to 122 | `m-held-chord` 300.0 to 305.0 | A3, E4, D5: A with a suspended fourth, **no bass** | violas, violins II, violins I, ppp, over Shot K. Held across the seam to 307.5. |

### c08. S08 The small thing, counted (305.0 to 357.5), bars 123 to 143

Metre 4/4. D minor. The least music in the film, then the most. Before the door: bass clarinet, bassoon,
tuba, trombones, cellos pianissimo, nothing above D4 except the muted horn.

| Bar | Time | Bass: R (trombones pp with tuba and bassoon) | Above |
|---|---|---|---|
| 123 | 305.0 | (the suspended chord of c07 fading; bass clarinet D2 enters at 306.25) | N0801 |
| 124 | 307.5 | D | **Q darkened (`Q_DARK`), bass clarinet, one note to the bar**: D3 |
| 125 | 310.0 | C | A2 |
| 126 | 312.5 | B flat | **E flat 3**: the leap has shrunk to a tritone; E flat over B flat |
| 127 | 315.0 | A | D3: the suspension over A, not resolved |
| 128 to 131 | 317.5 to 327.5 | D, C, B flat, A: louder in the bass (p), fewer above | the same four notes an octave higher on **one muted horn** (D4, A3, E flat 4, D4), ppp, far. Cellos hold the bass's octave. Under N0803: "Eight in a hundred" has only held notes under it. |
| | **327.5** | the A is written to 329.0 | **the runner cuts to digital zero, 327.5 to 332.5** |
| 134 | `m-door` **332.5** | D | **THE DOOR. fff, the only one.** Trombones D2, A2, D3; tuba D2; horns D3, F3, A3, D4; trumpets (3) low: A3, D4, D4; timpani D2 and A2; bass drum ff; tam-tam fff; basses D1 and D2, cellos D2, arco, one heavy stroke. No trumpet above D4, no cymbal, no piccolo, no glockenspiel: nothing bright. Brass held 2.5 s with a fall in level; strings 1.2 s. All `hit=True`. |
| 135 to 137 | 335.0 to 341.5 | | `m-decay-3`: **nothing starts.** The tam-tam is damped by hand from 339.0 (`damp=2.0`) so N0804 at 341.5 is clear. |
| 138 to 143 | `m-three-players` 341.5 to 357.5 | A | **one cello, one horn, one harp, on A**: solo cello A2 (re-bowed every bar or two, pp, a little vibrato), horn A3 pp with breaths (`sustain`), harp A2 once every second bar. Unresolved. "Forty-six falls to eleven." (347.77) is spoken over the held A alone: the harp does not pluck between 347 and 350.5. |

### c09. S09 What remains (357.5 to 442.5), bars 144 to 177

Metre 2/2, then 4/4 from 393. D minor to D major.

| Time | What |
|---|---|
| `m-belief-chord-pp` 357.5 to 375.0 | The three begin the belief chord, pianissimo: `belief_chord(stage=3, n=3)`: cello D3 with A3 (a double stop on its two upper open strings, so the A is there without a fourth player), horn F4, harp E5 once a bar. Balance 11/46/30/12: the horn's F is the loudest thing and the cello's D is faint. N0901, N0902. |
| `m-crescendo` 375.0 to 389.0 | **The same notes, more players on each, no new pitch.** 375.0: n = 6 (viola D4, clarinet A4, bassoon A2 join). 377.5: n = 17. 380.0: n = 37. 382.5 to 385.0: the remaining desks, to n = 100. Each entry starts at the level the others have reached and joins the crescendo: pp at 375 to forte at 389.0. Balance stays 11/46/30/12, so at tutti this is horns and trombones on F, woodwinds on A, a faint D: a huge chord with no clear root. Entries follow `proof.py` excerpt (b), which rose 22 dB without a drop of more than 2. No percussion but the E choir. |
| `m-forte-hold` 389.0 to 393.0 | forte, held, four seconds. **The largest sustained sound in the film.** Then diminuendo: p by 394.5, under N0903 from 393.0. |
| 393.0 to 413.6 | the tutti chord at p, breathing (`sustain`), without movement, under N0903 and the first sentences of N0904. "Forty-six ... thirty ... twelve" have the held chord under them. |
| `m-walk-away-orange` 413.67 | **F rises to F sharp**: horns 1 to 3, F4 to F#4, slurred, no accent. Trombones and horn 4 leave F3 for D3. From this frame no F natural is written in the film. |
| `m-walk-away-green` 417.0 | woodwinds leave A for D: clarinets and oboe to D5, flutes to D6, bassoons to D3. |
| `m-walk-away-amber` 420.21 | harp, celesta, vibraphone leave E for D: D5 and D6, struck once. Three choirs that have never shared a note are on one D in three timbres. |
| `m-d-major` **421.5** | **D major, alone for two seconds, mf then p.** `hit=True` on the harp and timpani D2 (soft, mp). Strings re-voice to the triad: basses D2, cellos D3 and A3, violas F#4, violins II A4, violins I D5. Horns keep F#4. |
| 421.5 to 442.5 | **R in the major, twice as slow** (two bars a note), cellos and basses arco: D (421.5), C sharp (426.5), B (431.5), A (436.5), D (441.5). The chord follows it (`R_MAJOR`'s upper voices, one change every two bars) and otherwise does not move. No melody: N0905, N0906 and the hold. |
| `m-one-string-line` 421.5 | **The one string line: solo violin**, trimmed so that it is 11.28% of the mix (`facts()["STAGE"][3][0]`, about -19 dB under the chord). Q in the major, unfinished, five seconds a note: D5 (421.5), A4 (426.5), F#5 (431.5), E5 (439.0). It never reaches its last D. Released with the chord at 442.5. |

### c10. S10 A hundred endings (442.5 to 502.5), bars 178 to 201

D major. Two players: `solo_violin` and `solo_viola`. pp to p. The rest of the orchestra says nothing.

| Time | What |
|---|---|
| 442.5 to 452.5 | nothing starts. The tail of c09. `key_sounds[2]` at 449.5 falls in silence. |
| `m-two-players` 452.5 to 470.0 | the first telling, thinned: violin Q in the major (D5, A4, F#5, E5, D5: one beat 1.25 s, as S02's statement 2) from 453.75; viola under it in sixths and thirds (F#4, F#4, A4, G4, F#4). No bass, no pizzicato. Under N1002 and N1003. |
| `m-players-stop` 470.0 to 473.0 | **the two stop with the eighty-nine** (release at 470.0): the hall only. |
| `m-alone-years` 473.0 to 486.5 | **they begin again and have the picture to themselves.** The statement goes on as S02's did not get to: from F#5 down by step, viola in contrary motion, slow (2.5 s a note): F#5, E5, D5, C#5, D5 over A3, B3, A3, G3, F#3: it closes on D over F sharp, a first inversion, not a cadence. p, the most the two ever play. |
| 486.5 to 493.8 | under N1004: violin A4 and viola D4, an open fifth with no third (both are true), fading to nothing by 493.8. |
| 493.8 to 502.5 | nothing |

### c11. S11 Whatever remains (502.5 to 557.5), bars 202 to 223

| Time | What |
|---|---|
| 502.5 to `m-horn-q` | nothing (`m-room-only`) |
| `m-horn-q` 511.79 | **One horn begins Q**: D4 on "whatever remains", pp, 2.5 s; then A3 from 514.3, held under N1102 to 532.0 (`sustain`, a second horn covering the breaths so the note is unbroken; the two never sound as two). Nothing else. |
| `m-theme-q-complete` **532.0 to 538.5** | **Q COMPLETE, the only time.** Unit 0.5 s (`UNIT_S["5/4"]`), `Q_COMPLETE` from 532.0: D5 (1.0 s), A4 (1.0), F#5 (1.5), E5 (0.5), D5 (0.5), F#5 (0.5), A5 (0.5), D6 (537.5, held). Melody: violins I, flute an octave above from the rise, the horn an octave below for the first five notes. Harmony `HARM["answered"]`; **the bass is W in the major** (`W_MAJOR`: D3, G3, B2, C#3, D3) in cellos and basses, so the worlds carry the answer. Full orchestra at piano; no trumpet above the staff, no percussion but the timpani's D2 at 538.5. |
| 537.5 to 538.5 | **Plagal close**: G (537.5, with the melody's D6 on top), D (538.5). |
| `m-glock-1` **538.5** | one glockenspiel D6, `hit=True`. The D chord is released at once: gone by 541.0. |
| 538.5 to `m-line-stops` 550.0 | **the one string line alone**, solo violin: D5 (538.5), A4 (541.5), F#5 (544.5), E5 (547.0 to 550.0, al niente). It stops on E, before the last sentence. Under N1103 the line stands back. |
| 550.0 to 557.5 | nothing |

### c12. S12 Credits: the page (557.5 to 605.0), bars 224 to 242

Metre 4/4. D major. Light. One crescendo from 583.5 to 599.75.

| Time | What |
|---|---|
| `m-pizz` 559.5 to 566.0 | pizzicato strings alone, p: the walking bass of S02 (D2, A2, F#2, A2, G2, B2, D3 ...) with violas and cellos plucking the chords on the off-beats. |
| `m-scherzo` 566.0 to 573.5 | **R in retrograde, rising, twice the pace**: A (566.0), B (567.25), C sharp (568.5), D (569.75), each a half bar, pizzicato cellos and basses with bassoon staccato; then A, B, C sharp in quarters from 571.0 (clarinet and flute staccato above in thirds) and **D on 573.5** as the lines meet. |
| `m-page` 573.5 to 583.5 | chamber music for the page: the page tune (F#5, A5, D6, C#6, A5, F#5, E5, F#5 at beats 0, 1.5, 2, 3, 4, 5.5, 6, 7 of two bars) on the **piano**, then the clarinet; pizzicato strings; W as a walking bass, two notes a bar (D3, G3, B2, C#3). Harmony D, then G. N1201 begins at 580.0: the second playing stands back. |
| `m-variation-01` to `-13`, 583.5 to 599.75 | **The chaconne.** Thirteen variations of 1.25 s. The bass is `R_CHACONNE`: one note of the major ground to a variation (D, C#, B, A three times, and a thirteenth, D), so the ground closes three times and then stays home. Colours in order: 1 pizzicato and woodblock; 2 two clarinets; 3 oboe; 4 celesta over held violins (pp, high); 5 distant horn (W's first three notes as counter-melody); 6 trumpets and snare; 7 muted trumpet with rests; 8 bassoon; 9 solo viola (W again); 10 trombones; 11 marimba; 12 piano; 13 harp, a glissando written as notes 20 ms apart, up to D6. Each figure is two to four notes on the chord of its bass note. **The strings add a desk at each variation** (held chord tones, `players=` rising from 2 to the full sections), so the thirteen are one crescendo, p to mezzo forte. Each variation's first note is on its frame. |
| 599.75 to 601.0 | the thirteenth's D rings; strings diminuendo |
| `m-final-chord` 601.0 to 605.0 | **the belief chord at its last balance, in the major**: `belief_chord(stage=3, n=100, major=True)` at mp, decaying to nothing; 11.28/46.15/30.21/12.36: horns' F sharp strongest, the strings' D the faintest thing in it and still there. |
| `m-glock-2` **602.5** | the glockenspiel D6 once more, `hit=True`. The hall runs to the last frame. |

---

## 4. How to work on a cue

```
out/venv/bin/python src/music/render_score.py --score c05     # read your cue as a score
out/venv/bin/python src/music/render_score.py --lint          # ranges, hard stops, ceilings, hits on frames
out/venv/bin/python src/music/render_score.py c05             # render it (seconds, cached by its notes)
out/venv/bin/python src/music/check_cue.py c05                # pitch, line, loudness per bar, voice, clicks
out/venv/bin/python src/music/render_score.py all             # every cue, then the 605 s stems and the mix
```

Look at `out/music/checks/<id>.png`. Then name the three worst things in the cue and fix them. A cue is
finished when: every note is within 15 cents (pizzicato and staccato 25); every exposed slurred note arrives
within one frame of its beat; the per-bar loudness follows the curve of section 1 and no bar is above its
neighbours for no reason; the 1 to 4 kHz margin under every sentence is 18 dB or more at the stems' level;
no unexplained click; the players per bar are within the number of lit worlds; the lint is clean.

Tags (the `tag=` of each note, kept in `out/music/cue_sheet.json`): `Q`, `Q_major`, `Q_dark`, `Q_in_F`,
`Q_complete`, `W`, `R`, `belief`, `harm`, `walk`, `line` (the one string line), `gate`.
