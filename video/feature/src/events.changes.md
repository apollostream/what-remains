# events.json: what the edit lock moved

Written by `truth/events.build.mjs`; do not edit. The clock for anything cued to a word is `src/voice/timing.json`
(director's ruling 18). Every time below is in film seconds and on a frame at 24 a second; `+` is later than the script.
The generator builds the film twice, with the script's times and with the recorded ones, and this file is the difference:
an event that is not listed here did not move.

Recorded voice: 129 sentences in 53 lines, 286.06 s of voice. 15 lines start later than the script planned (the latest by 1.29 s); 30 end more than a frame later.
The lock: 51 cue rules, 50 of which change a time; 106 events moved (15 shot boundaries, 27 text, 27 picture, 11 music, 26 sound).

## 1. The cue rules

| Rule | Script | Recorded | Frames | Cued to | Why |
|---|---|---|---|---|---|
| cut-miles | 31.3 | 31.25 | -1.2 | N0202_2 The miles are low. | one cut to a sentence: the picture leads its sentence by nine frames, in the middle of the 0.8 s the voice leaves between the two |
| cut-seller | 33.7 | 33.958 | +6.2 | N0202_3 The seller is friendly. | one cut to a sentence: nine frames ahead of it, clear of low. by ten |
| cut-tag | 35.5 | 36.333 | +20 | N0202_3 The seller is friendly. | the script cuts 0.1 s after the line; the line now ends at 36.23, and a cut at 35.5 would fall inside friendly |
| cut-card | 52 | 52.875 | +21 | N0204_3 Somebody cared for this car. | the first frame 0.1 s after the line, which now ends at 52.77; a cut at 52.0 would fall inside the sentence |
| card-laid | 53 | 53.875 | +21 | N0205_1 You ask to take it to your own mechanic. | one second into its shot, as the script: the whole card shot moves with its cut, 21 frames |
| card-slide-0 | 57.5 | 58.375 | +21 | N0205_2 The seller would rather you did not. | 4.5 s after the card is laid: the shot is one piece of film, reused in S08, and moves whole |
| card-slide-1 | 59.5 | 60.375 | +21 | N0205_2, N0205_3 | the slide is two seconds; the camera drifts off from here |
| cut-rain | 73 | 73.375 | +9 | N0207_2 You park it outside your door. / N0207_3 You drive it to work in the rain. | door was still being said at 73.0 (the piece ends at 73.25); the cut and the rain sound go to the gap before the rain is named at 73.69 |
| zero-1 | 105.3 | 105.083 | -5.2 | N0302_2 Keep your answer. | the silence begins where the line ends, as the script (0.02 s after); the line ends earlier than planned, so the zero is longer, not shorter |
| group-1 | 130.5 | 130.792 | +7 | N0402_1 Fifty-five are sound cars at a fair price. | the blue group lights half a second before Fifty-five, as the script; N0401 is still speaking at 130.5 |
| group-2 | 132.5 | 132.792 | +7 | N0402 | two seconds a group, from the left |
| group-3 | 134.5 | 134.792 | +7 | N0402 | two seconds a group, from the left |
| group-4 | 136.5 | 136.792 | +7 | N0402_2 The rest have something wrong. | two seconds a group; all four are lit before the last of them is called wrong |
| groups-end | 138.5 | 138.792 | +7 | N0402 | eight seconds for the four groups |
| your-kerb-in | 137.5 | 138.792 | +31 | N0402_3 You are at one of these curbs, and you do not know which. | 0.21 s into its sentence, as the script, and not before the last group has lit |
| your-kerb-out | 141.5 | 141.75 | +6 | N0402_3 | it goes just before the sentence ends, as the script |
| names-fade | 142 | 142.25 | +6 | N0402_3 | 0.26 s after the line that needed the names, as the script |
| stones-end | 146.5 | 147.333 | +20 | N0403_2 Eighty-five in a hundred, to buy or to leave. | the last stone lands on the frame before the number is spoken, clear of the word. The first stone stays at 142.5 with Theme R, so the twenty are laid a little slower |
| counts-go | 150 | 151.208 | +29 | N0403_2 | the counts and the tag go 0.39 s after the line, as the script; the line now ends at 150.82 |
| rule-shot | 150.5 | 151.625 | +27 | N0404_1 There is one rule. | the script's item begins with the line |
| rule-line-1 | 152.8 | 154.083 | +30.8 | N0404_2 Do not ask what it means. | the printed words set on the frame the spoken words begin |
| rule-line-2 | 155.8 | 157.125 | +31.8 | N0404_3 Ask at how many curbs it would happen. | the printed words set on the frame the spoken words begin |
| listed | 160.5 | 160.833 | +8 | N0501_1 First, the price. | set with the start of the line |
| plate-out | 172.5 | 173.25 | +18 | N0502_3 With something wrong, more than half. | the plate carries the figures being spoken and stays 0.17 s past the line, as the script; the line now ends at 173.07 |
| blue-pulse | 188.5 | 189.583 | +26 | N0503_4 Eleven of them are sound. | the pulse is on the frame the sentence begins |
| move-in | 196.5 | 197.792 | +31 | N0504_2 Luck is eleven of these curbs. | the move begins 0.37 s after eleven of these curbs, as the script, and before the other twenty-six |
| counter-runs | 211.5 | 211.583 | +2 | N0602_2 Ten thousand. | the counter begins to run on the frame Ten thousand begins, and lands as the word ends |
| alone-1-0 | 215.8 | 216.542 | +17.8 | N0602_3 ... and find their level. | the passage alone begins where the voice stops |
| alone-1-1 | 226 | 226.5 | +12 | N0603_1 You know more than you did, and you are less sure. | and ends where it begins again: still ten seconds |
| cut-river-2 | 236 | 236.75 | +18 | N0702_2 Notice that you wanted it, | and ask anyway. | 236.0 falls inside wanted. The cut goes to the comma, so the river arrives on: and ask anyway |
| figures-out | 254 | 254.208 | +5 | N0703_3 Of the others, about one in three. | the figures stay 0.23 s past the line that reads them, as the script |
| key-2 | 289.8 | 290.75 | +22.8 | between N0706 ... becomes forty-six. and N0707 Forty-six is not enough to buy. | forty-six now ends at 289.76; at 289.8 the keys would touch on the tail of the word. They go to the middle of the pause |
| warmth-0 | 290 | 290.958 | +23 | the key sound | the warmth answers the keys 0.2 s later, as the script |
| warmth-1 | 294 | 294.958 | +23 | the key sound | four seconds |
| declines | 291 | 291.75 | +18 | N0707_1 Forty-six is not enough to buy. | the harmony declines to close as the line begins |
| readout-out | 296 | 297.208 | +29 | N0707_2 It is not enough to leave. | 46 is what both sentences are about: it stays until the second has been said, and goes in the breath before the uncomfortable place |
| card-laid-again | 307 | 307.25 | +6 | N0801_1 Then the small thing. | the card is heard alone: it is laid on the first frame after the line, not under its last word (the line ends at 307.21) |
| card-slide-again-0 | 311.5 | 311.75 | +6 | N0802_2 The seller would rather you did not. | the same frames as S02: 4.5 s after the card is laid. It now begins with its sentence (311.73) |
| card-slide-again-1 | 313.5 | 313.75 | +6 | N0802_2 | two seconds; the second shadow withdraws from here |
| walk-away-1 | 413.5 | 413.667 | +4 | N0904_3 Walk away. (first) | the strand begins to turn on the frame the words begin |
| walk-away-2 | 416.7 | 417 | +7.2 | N0904_5 Walk away. (second) | the strand begins to turn on the frame the words begin |
| walk-away-3 | 419.9 | 420.208 | +7.4 | N0904_7 Walk away. (third) | the strand begins to turn on the frame the words begin |
| eighty-nine-in | 427 | 427.25 | +6 | N0905_3 Eighty-nine in a hundred. | the figure is set 0.09 s before it is said, as the script: within two or three frames, never on the same one |
| eighty-nine-out | 434 | 434.25 | +6 | N0905_3, N0906_1 | held seven seconds, as the script |
| holmes-1 | 508.4 | 508.375 | -0.6 | N1101_2 when you have eliminated the impossible, | each line of type arrives on the frame its phrase begins |
| holmes-2 | 511.8 | 511.792 | -0.2 | N1101_3 whatever remains, | each line of type arrives on the frame its phrase begins; the horn begins Theme Q here |
| holmes-3 | 514.1 | 514.083 | -0.4 | N1101_4 however improbable, | each line of type arrives on the frame its phrase begins |
| holmes-4 | 516.4 | 516.417 | +0.4 | N1101_5 must be the truth. | each line of type arrives on the frame its phrase begins |
| wave-1 | 521.5 | 521.167 | -8 | N1102_1 ... ruled out. (the word ruled, recognised) | the wave begins on the frame the words begin |
| wave-2 | 525 | 524.417 | -14 | N1102_2 Each lost lights, | and none lost them all. (the end of the pause before none) | the wave begins on the frame the words begin |
| wave-3 | 528 | = | 0 | N1102_3 ... not the truth. (the word not, recognised) | the wave begins on the frame the words begin |

## 2. Every moved event

| Sequence | List | Event | Script | Locked | Frames | Rule |
|---|---|---|---|---|---|---|
| S02 | shots | S02.2a | to 31.3 | to 31.25 | -1.2 | cut-miles |
| S02 | shots | S02.2b | from 31.3 to 33.7 | from 31.25 to 33.958 | -1.2, +6.2 | cut-miles, cut-seller |
| S02 | shots | S02.2c | from 33.7 to 35.5 | from 33.958 to 36.333 | +6.2, +20 | cut-seller, cut-tag |
| S02 | shots | S02.3 | from 35.5 | from 36.333 | +20 | cut-tag |
| S02 | shots | S02.4 | to 52 | to 52.875 | +21 | cut-card |
| S02 | shots | S02.5 | from 52 | from 52.875 | +21 | cut-card |
| S02 | text | T01 | from 53 | from 53.875 | +21 | card-laid |
| S02 | picture | card-laid | 53 | 53.875 | +21 | card-laid |
| S02 | sound | s-card-on-paper-1 | 53 | 53.875 | +21 | card-laid |
| S02 | picture | card-slides | from 57.5 to 59.5 | from 58.375 to 60.375 | +21, +21 | card-slide-0, card-slide-1 |
| S02 | shots | S02.7a | to 73 | to 73.375 | +9 | cut-rain |
| S02 | shots | S02.7b | from 73 | from 73.375 | +9 | cut-rain |
| S02 | sound | s-rain | from 73 | from 73.375 | +9 | cut-rain |
| S03 | sound | s-room-tone-1 | to 105.3 | to 105.083 | -5.2 | zero-1 |
| S03 | sound | s-zero-1 | from 105.3 | from 105.083 | -5.2 | zero-1 |
| S04 | shots | S04.3 | from 130.5 | from 130.792 | +7 | group-1 |
| S04 | text | T06a | from 130.5 to 150 | from 130.792 to 151.208 | +7, +29 | group-1, counts-go |
| S04 | text | T06e | from 130.5 to 142 | from 130.792 to 142.25 | +7, +6 | group-1, names-fade |
| S04 | picture | group-lights-blue | from 130.5 to 132.5 | from 130.792 to 132.792 | +7, +7 | group-1, group-2 |
| S04 | music | m-belief-chord-0 | from 130.5 | from 130.792 | +7 | group-1 |
| S04 | text | T06b | from 132.5 to 150 | from 132.792 to 151.208 | +7, +29 | group-2, counts-go |
| S04 | text | T06f | from 132.5 to 142 | from 132.792 to 142.25 | +7, +6 | group-2, names-fade |
| S04 | picture | group-lights-orange | from 132.5 to 134.5 | from 132.792 to 134.792 | +7, +7 | group-2, group-3 |
| S04 | music | m-section-orange | 132.5 | 132.792 | +7 | group-2 |
| S04 | text | T06c | from 134.5 to 150 | from 134.792 to 151.208 | +7, +29 | group-3, counts-go |
| S04 | text | T06g | from 134.5 to 142 | from 134.792 to 142.25 | +7, +6 | group-3, names-fade |
| S04 | picture | group-lights-green | from 134.5 to 136.5 | from 134.792 to 136.792 | +7, +7 | group-3, group-4 |
| S04 | music | m-section-green | 134.5 | 134.792 | +7 | group-3 |
| S04 | text | T06d | from 136.5 to 150 | from 136.792 to 151.208 | +7, +29 | group-4, counts-go |
| S04 | text | T06h | from 136.5 to 142 | from 136.792 to 142.25 | +7, +6 | group-4, names-fade |
| S04 | picture | group-lights-amber | from 136.5 to 138.5 | from 136.792 to 138.792 | +7, +7 | group-4, groups-end |
| S04 | music | m-section-amber | 136.5 | 136.792 | +7 | group-4 |
| S04 | picture | your-kerb | from 137.5 to 141.5 | from 138.792 to 141.75 | +31, +6 | your-kerb-in, your-kerb-out |
| S04 | picture | names-fade | 142 | 142.25 | +6 | names-fade |
| S04 | sound | s-stone-01 | 142.7 | 142.742 | +1 | stones-end |
| S04 | sound | s-stone-02 | 142.9 | 142.983 | +2 | stones-end |
| S04 | sound | s-stone-03 | 143.1 | 143.225 | +3 | stones-end |
| S04 | sound | s-stone-04 | 143.3 | 143.467 | +4 | stones-end |
| S04 | sound | s-stone-05 | 143.5 | 143.708 | +5 | stones-end |
| S04 | sound | s-stone-06 | 143.7 | 143.95 | +6 | stones-end |
| S04 | sound | s-stone-07 | 143.9 | 144.192 | +7 | stones-end |
| S04 | sound | s-stone-08 | 144.1 | 144.433 | +8 | stones-end |
| S04 | sound | s-stone-09 | 144.3 | 144.675 | +9 | stones-end |
| S04 | sound | s-stone-10 | 144.5 | 144.916 | +10 | stones-end |
| S04 | sound | s-stone-11 | 144.7 | 145.158 | +11 | stones-end |
| S04 | sound | s-stone-12 | 144.9 | 145.4 | +12 | stones-end |
| S04 | sound | s-stone-13 | 145.1 | 145.641 | +13 | stones-end |
| S04 | sound | s-stone-14 | 145.3 | 145.883 | +14 | stones-end |
| S04 | sound | s-stone-15 | 145.5 | 146.125 | +15 | stones-end |
| S04 | sound | s-stone-16 | 145.7 | 146.366 | +16 | stones-end |
| S04 | sound | s-stone-17 | 145.9 | 146.608 | +17 | stones-end |
| S04 | sound | s-stone-18 | 146.1 | 146.85 | +18 | stones-end |
| S04 | sound | s-stone-19 | 146.3 | 147.091 | +19 | stones-end |
| S04 | text | T07 | from 146.5 to 150 | from 147.333 to 151.208 | +20, +29 | stones-end, counts-go |
| S04 | picture | stones-laid | to 146.5 | to 147.333 | +20 | stones-end |
| S04 | sound | s-stone-20 | 146.5 | 147.333 | +20 | stones-end |
| S04 | picture | counts-go | 150 | 151.208 | +29 | counts-go |
| S04 | shots | S04.4 | to 150.5 | to 151.625 | +27 | rule-shot |
| S04 | shots | S04.5 | from 150.5 | from 151.625 | +27 | rule-shot |
| S04 | text | T08a | from 152.8 | from 154.083 | +30.8 | rule-line-1 |
| S04 | text | T08b | from 155.8 | from 157.125 | +31.8 | rule-line-2 |
| S05 | text | T09 | from 160.5 | from 160.833 | +8 | listed |
| S05 | text | T10a | to 172.5 | to 173.25 | +18 | plate-out |
| S05 | text | T10b | to 172.5 | to 173.25 | +18 | plate-out |
| S05 | picture | plate | to 172.5 | to 173.25 | +18 | plate-out |
| S05 | picture | blue-pulse | 188.5 | 189.583 | +26 | blue-pulse |
| S05 | shots | S05.5 | to 196.5 | to 197.792 | +31 | move-in |
| S05 | shots | S05.6 | from 196.5 | from 197.792 | +31 | move-in |
| S05 | picture | move-in-quarter | from 196.5 | from 197.792 | +31 | move-in |
| S05 | text | T11 | to 211.5 | to 211.583 | +2 | counter-runs |
| S06 | text | T12 | from 211.5 | from 211.583 | +2 | counter-runs |
| S06 | picture | counter-runs | from 211.5 to 212.25 | from 211.583 to 212.333 | +2, +2 | counter-runs |
| S06 | music | m-alone-1 | from 215.8 to 226 | from 216.542 to 226.5 | +17.8, +12 | alone-1-0, alone-1-1 |
| S07 | shots | S07.1 | to 236 | to 236.75 | +18 | cut-river-2 |
| S07 | shots | S07.2 | from 236 | from 236.75 | +18 | cut-river-2 |
| S07 | picture | folder-neutral | to 236 | to 236.75 | +18 | cut-river-2 |
| S07 | picture | gate-2-in-view | from 236 | from 236.75 | +18 | cut-river-2 |
| S07 | text | T13a | to 254 | to 254.208 | +5 | figures-out |
| S07 | text | T13b | to 254 | to 254.208 | +5 | figures-out |
| S07 | text | T13c | to 254 | to 254.208 | +5 | figures-out |
| S07 | text | T13d | to 254 | to 254.208 | +5 | figures-out |
| S07 | picture | gate-2-figures | to 254 | to 254.208 | +5 | figures-out |
| S07 | sound | s-key-2 | 289.8 | 290.75 | +22.8 | key-2 |
| S07 | picture | warmth-trace | from 290 to 294 | from 290.958 to 294.958 | +23, +23 | warmth-0, warmth-1 |
| S07 | music | m-declines | 291 | 291.75 | +18 | declines |
| S07 | text | T15 | to 296 | to 297.208 | +29 | readout-out |
| S07 | picture | readout-out | 296 | 297.208 | +29 | readout-out |
| S08 | sound | s-card-on-paper-2 | 307 | 307.25 | +6 | card-laid-again |
| S08 | picture | card-slides-again | from 311.5 to 313.5 | from 311.75 to 313.75 | +6, +6 | card-slide-again-0, card-slide-again-1 |
| S08 | picture | shadow-withdraws | from 313.5 | from 313.75 | +6 | card-slide-again-1 |
| S09 | picture | walk-away-orange | from 413.5 to 414.333 | from 413.667 to 414.5 | +4, +4 | walk-away-1 |
| S09 | music | m-walk-away-orange | 413.5 | 413.667 | +4 | walk-away-1 |
| S09 | picture | walk-away-green | from 416.7 to 417.533 | from 417 to 417.833 | +7.2, +7.2 | walk-away-2 |
| S09 | music | m-walk-away-green | 416.7 | 417 | +7.2 | walk-away-2 |
| S09 | picture | walk-away-amber | from 419.9 to 420.733 | from 420.208 to 421.042 | +7.4, +7.4 | walk-away-3 |
| S09 | music | m-walk-away-amber | 419.9 | 420.208 | +7.4 | walk-away-3 |
| S09 | text | T18 | from 427 to 434 | from 427.25 to 434.25 | +6, +6 | eighty-nine-in, eighty-nine-out |
| S09 | picture | eighty-nine | from 427 to 434 | from 427.25 to 434.25 | +6, +6 | eighty-nine-in, eighty-nine-out |
| S11 | text | T19a | from 508.4 | from 508.375 | -0.6 | holmes-1 |
| S11 | text | T19b | from 511.8 | from 511.792 | -0.2 | holmes-2 |
| S11 | music | m-room-only | to 511.8 | to 511.792 | -0.2 | holmes-2 |
| S11 | music | m-horn-q | from 511.8 | from 511.792 | -0.2 | holmes-2 |
| S11 | text | T19c | from 514.1 | from 514.083 | -0.4 | holmes-3 |
| S11 | text | T19d | from 516.4 | from 516.417 | +0.4 | holmes-4 |
| S11 | picture | ember-wave-1 | 521.5 | 521.167 | -8 | wave-1 |
| S11 | picture | ember-wave-2 | 525 | 524.417 | -14 | wave-2 |

## 3. The narration

Lines whose recorded start or end differs from the script's plan by more than a frame. All 53 lines and 129 sentences are in `events.json` under `narration`, each with `script: { t0, t1 }`.

| Line | Script start | Recorded start | Script end | Recorded end | Ends later by |
|---|---|---|---|---|---|
| N0101 | 8 | = | 9.86 | 9.495 | -0.365 |
| N0102 | 16 | = | 17.22 | 16.99 | -0.23 |
| N0202 | 29.5 | = | 35.4 | 36.225 | +0.825 |
| N0203 | 36.5 | 37.025 | 41.67 | 42.32 | +0.65 |
| N0204 | 44.5 | = | 51.69 | 52.77 | +1.08 |
| N0205 | 52.5 | 53.37 | 63.36 | 63.83 | +0.47 |
| N0206 | 65 | = | 66.86 | 66.58 | -0.28 |
| N0207 | 68.8 | = | 79.5 | 79.32 | -0.18 |
| N0208 | 82.5 | = | 84.69 | 84.62 | -0.07 |
| N0301 | 94.5 | = | 100.42 | 100.505 | +0.085 |
| N0302 | 101.2 | 101.205 | 105.28 | 105.035 | -0.245 |
| N0303 | 111 | = | 113.19 | 112.88 | -0.31 |
| N0401 | 120 | = | 130.22 | 130.62 | +0.4 |
| N0402 | 131 | 131.32 | 141.74 | 141.97 | +0.23 |
| N0403 | 142.5 | 142.67 | 149.61 | 150.825 | +1.215 |
| N0404 | 150.5 | 151.625 | 158.66 | 159.84 | +1.18 |
| N0501 | 160.5 | 160.84 | 161.72 | 162.15 | +0.43 |
| N0502 | 164.5 | = | 172.33 | 173.07 | +0.74 |
| N0503 | 181.5 | = | 190.38 | 191.79 | +1.41 |
| N0504 | 191.5 | 192.79 | 199.53 | 201.61 | +2.08 |
| N0601 | 203 | 203.61 | 205.19 | 205.595 | +0.405 |
| N0602 | 207 | = | 215.8 | 216.51 | +0.71 |
| N0603 | 226 | 226.51 | 229.8 | 229.565 | -0.235 |
| N0701 | 230.5 | = | 231.72 | 231.965 | +0.245 |
| N0702 | 233 | = | 242.45 | 242.605 | +0.155 |
| N0703 | 244 | = | 253.77 | 253.96 | +0.19 |
| N0704 | 260.5 | = | 265.99 | 265.9 | -0.09 |
| N0705 | 267 | = | 274.39 | 274.27 | -0.12 |
| N0706 | 286.5 | = | 288.69 | 289.755 | +1.065 |
| N0707 | 291 | 291.755 | 300.97 | 302.295 | +1.325 |
| N0801 | 305.5 | = | 307.04 | 307.205 | +0.165 |
| N0802 | 308 | 308.005 | 314.46 | 313.915 | -0.545 |
| N0803 | 317 | = | 327.17 | 327.655 | +0.485 |
| N0804 | 341.5 | = | 346.13 | 346.57 | +0.44 |
| N0805 | 347.5 | 347.77 | 349.04 | 350.155 | +1.115 |
| N0806 | 351 | 351.655 | 357.24 | 357.495 | +0.255 |
| N0901 | 358.5 | = | 367.5 | 366.825 | -0.675 |
| N0902 | 369.5 | = | 374.55 | 374.79 | +0.24 |
| N0903 | 393 | = | 406.72 | 406.23 | -0.49 |
| N0904 | 408.5 | = | 420.8 | 421.475 | +0.675 |
| N0905 | 423.5 | = | 428.63 | 429.435 | +0.805 |
| N0906 | 430.5 | 430.935 | 437.84 | 437.295 | -0.545 |
| N1001 | 445 | = | 447.19 | 446.795 | -0.395 |
| N1002 | 452.5 | = | 456.8 | 457.03 | +0.23 |
| N1003 | 458.5 | = | 467 | 467.21 | +0.21 |
| N1004 | 486.5 | = | 494.73 | 493.815 | -0.915 |
| N1101 | 505 | = | 518.05 | 517.96 | -0.09 |
| N1102 | 519.5 | = | 531.93 | 531.675 | -0.255 |
| N1103 | 539 | = | 544.27 | 543.765 | -0.505 |
| N1104 | 551 | = | 554.8 | 554.55 | -0.25 |
| N1201 | 580 | = | 595.69 | 595.61 | -0.08 |

## 4. The held silences

| Silence | Script | Locked | What gave way |
|---|---|---|---|
| After Keep your answer (digital zero) | 105.3 to 107.0, 1.7 s | 105.083 to 107.0, 1.917 s | Nothing: the line ends earlier than planned and the zero begins where it ends. |
| The lot waits before the strike | 172.5 to 175.5, 3 s | 173.25 to 175.5, 2.25 s | This wait. N0502 ends at 173.07, 0.74 s later than planned, and the plate stays for its last words. |
| After the strike | 176.333 to 181.5, 5.17 s | the same | Nothing. It is protected: the strike stays on the music, and N0503 was recorded at 181.5. The squeeze was taken before the strike, by the wait above. |
| Two bars before the door (digital zero) | 327.5 to 332.5, 5 s | the same | Not yet whole: N0803 ends at 327.655, 0.155 s inside it. The silence was not shortened; the voice has to give (warnings). |
| After the door | 335.5 to 341.5; no voice from 327.655 to 341.5 | the same | Nothing. |
| After the eighty-nine stop | 470.0 to 473.0, 3 s | the same | Nothing. |
| After Both are true | 494.73 to 498.0, 3.27 s | 493.815 to 498.0, 4.185 s | Nothing: the hold grew. |

## 5. What stayed, and why

| What | Where | Why it did not move |
|---|---|---|
| Sequence starts | all twelve | on the bar grid, as ruled |
| Shot K | 2.5, 115.0, 300.0, 538.5 | four uses of 120 frames; the third cannot follow the voice without moving S08's start (see the warnings) |
| The strike and the two gates | 175.5, 254.5, 332.5 | cued to the music: Theme R closes onto them |
| The five seconds after the strike | 176.333 to 181.5 | whole: N0503 was recorded at its script time |
| The two bars of digital zero | 327.5 to 332.5 | on the bar grid; see the warnings |
| The three levellings and the exposure | 220.5, 275.0, 341.5; 375.0 to 389.0 | cued to the music and the bar grid |
| The lights let go | 213.5 | the script's time now falls on the first frame of: Let them run downhill. It is on its word without moving |
| The pull-back, the camera's stop, ONE HALF, the white current, the bloom | 206.5, 366.0, 394.5 to 407.5, 421.5, 422.5 | their lines were recorded at the script's times, or they are cued to the music |
| The tiles | 456.5, 458.0, 459.5; 467.5 to 470.0; 473.0 | in step with the bar; N1003 ends 0.29 s before the eighty-nine stop |
| Three seconds after Both are true | 493.815 to 498.0 | 4.185 s: the line was recorded shorter than planned, so the hold grew |
| Key sounds 1 and 3 | 67.5, 449.5 | their lines end earlier than planned |
| The attribution, the title, the night, the last line | 518.5, 532.0, 543.5 to 555.5 | N1101 to N1104 start at the script's times and end inside them |
| The thirteen cases | 583.5 and every 1.25 s | on the half-bar; the three examples were recorded on their cases |

## 6. What the lock could not make true

1. **voice-over-approach.** N0803 ends at 327.655, 0.155 s (4 frames) inside approach (327.5 to 332.5), where the script has no voice and the track at digital zero. The silence keeps its two bars; the last consonant of the line hangs over its first frames.
   Needs: the voice to end N0803 by 327.5: its 3 inner gaps closed by 0.07 s each would do it.
2. **shot-k-3.** Shot K's third use begins at 300 (bar line; it must end on S08's start at 305) and the script wants it to arrive on: and you stand there. The line runs 0.755 s late, so 300 falls inside N0707_3, 0.54 s before its comma (300.54 to 300.955): the cut lands in the first stand, not on the second.
   Needs: the voice to start N0707 between 0.91 and 0.58 s earlier (its script time, 291.0, does it), so that the comma straddles 300; the key sound and the warmth follow by rule.
3. **rule-line-2.** the second line of the rule (Ask at how many kerbs it would happen.) is on screen 2.875 s, from 157.125 to the cut at 160; the script gave it 4.2 s and the charter's reading time for 8 words is 3.9 s. The line ends 0.16 s before the cut.
   Needs: S04's voice to be placed 1.02 s tighter before N0404_3 (S04 has ten inner gaps of 0.6 to 0.8 s), or the director to accept the shorter hold of a line that is also spoken.
4. **wait-before-strike.** the lot waits 2.25 s between the plate and the strike; the script names three. N0502 ends at 173.07; the strike stays on the music and the five seconds after it are whole.
   Needs: nothing, or the voice to start N0502 at 164.0 (12 frames after its cut) in place of 164.5, which gives the wait 2.75 s.

## 7. Every hard cut against the words (on the record; nothing here needs a ruling)

- S02.7a at 69 is 0.2 s into N0207_1 (You drive it home.) by the script: the sentence brings the cut to the door.
- S07.2 at 236.75 is inside N0702_2, in its comma: Notice that you wanted it, and ask anyway..
- N0202_2 begins 9.7 frames after the cut S02.2b at 31.25 (the editing bible asks for 12): the voice leaves 0.8 s between the two sentences, and the cut is in it.
- N0202_3 begins 9.2 frames after the cut S02.2c at 33.958 (the editing bible asks for 12): the voice leaves 0.8 s between the two sentences, and the cut is in it.
- N0205_1 begins 11.9 frames after the cut S02.5 at 52.875 (the editing bible asks for 12): the voice leaves 0.6 s between the two sentences, and the cut is in it.
- N0207_3 begins 7.7 frames after the cut S02.7b at 73.375 (the editing bible asks for 12): the voice leaves 0.45 s between the two sentences, and the cut is in it.
- N0803_1 begins 0 frames after the cut S08.2 at 317 (the editing bible asks for 12): the script puts this line on its cut.
- N1002_1 begins 0 frames after the cut S10.2 at 452.5 (the editing bible asks for 12): the script puts this line on its cut.
- N1201_2 begins 0 frames after the cut S12.5 at 583.5 (the editing bible asks for 12): the script puts this line on its cut.

## 8. Reading time of the type, after the lock

Strings held for less than 1.5 s and 0.3 s a word (the counter and the readout are not read once and are left out; the thirteen case names are a metric montage of 1.25 s by the script).

| String | Words | Held, s | Needs, s | Script held, s |
|---|---|---|---|---|
| T08b Ask at how many kerbs it would happen. | 8 | 2.875 | 3.9 | 4.2 |
| T23 DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE | 7 | 2.667 | 3.6 | 2.667 |

## 9. For the other departments

- `src/type/type.js` holds its own copy of the cue times (`CUE`). Those that moved: the rule's two lines, the group counts and names, the stones' tag, LISTED 15% UNDER, the plate, the counter's run, the figures at the openings, the readout's exit, 89, the Holmes lines and the three ember waves. `node src/type/check.mjs` lists each difference.
- `src/timeline.json`: the cut from the folder to the river (S07-folder / S07-weir-ahead) is now 236.75, not 236.0. The river reads every other time from `events.json` by id and follows without a change.
- Sound and music: every cue above is in `events.json` under `sound` and `music` with `src: "voice"`; the stone clicks are 5.8 frames apart, not 4.8.
- The card (kerbB): S02's shot starts at 52.875 and its frames are the script's, 0.88 s later; S08 shows the same frames 253.38 s after S02 (the script planned 254.0).
