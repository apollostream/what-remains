# events.json: what the edit lock moved

Written by `truth/events.build.mjs`; do not edit. The clock for anything cued to a word is `src/voice/timing3.json`, which
`src/voice/place.py` builds from the editor's `src/edit/placement.json` (director's rulings 18 and 28). Every time below is in
film seconds and on a frame at 24 a second; `+` is later than the script. The generator builds the film twice, with the
script's times and with the placed ones, and this file is the difference: an event that is not listed here did not move.
The reasons, sequence by sequence, are in `src/edit/EDIT_NOTES.md`.

The voice: 102 sentences in 53 lines (71 pieces), 248.17 s of speech, 190.3 words a minute while speaking. Against the script's plan 8 lines start earlier (the earliest by 2.5 s) and 25 later (the latest by 3 s); 20 start where the script put them.
The lock: 64 cue rules, 60 of which change a time; 115 events moved (18 shot boundaries, 28 text, 31 picture, 13 music, 25 sound); 1 shot removed (S02.2a, a door panel with the sky in it, script 29 to 31.3).

## 1. The cue rules

| Rule | Script | Placed | Frames | Cued to | Why |
|---|---|---|---|---|---|
| cut-panel | 29 | 28.5 | -12 | N0202 It's clean, the miles are low, and the seller's friendly. | the car holds a second and a half after make sure, then gives way 12 frames before the line. The door panel (script 29.0 to 31.3) is dropped: the wide shot has already shown clean, and a third insert would be on screen for one second |
| cut-cluster | 31.3 | 28.5 | -67.2 | N0202 It's clean, the miles are low, | the picture leads its line by 12 frames: clean is said of the car just seen, the miles are low of the dial now on screen, which has been up 1.3 s when it is named |
| cut-shadows | 33.7 | 30.958 | -65.8 | N0202 ... the miles are low, / and the seller's friendly. | in the only pause the voice makes in the line (30.91 to 31.23): the second shadow comes in as it is named, six frames before and |
| shadows-meet | 34.7 | 33 | -40.8 | N0202 ... friendly. | the arms meet just after friendly: the picture confirms the word, in the silence it leaves |
| cut-tag | 35.5 | 35 | -12 | N0203 And it's priced fifteen percent under the others, | the bar line. The hands have met and been held two seconds; the tag turns for a second before its line (36.0) |
| cut-folder | 43.5 | 42.5 | -24 | N0204 There's even a folder, | the bar line. The tag has 2.6 s after so you're in luck; the folder falls and lands in the second before its line (43.5) |
| cut-card | 52 | 52.5 | +12 | N0205_1 You ask if you can take it to your own mechanic. | half a second before the line, as the script; Somebody cared for this car ends at 49.93 and the pages have 2.58 s to themselves |
| card-laid | 53 | 53.5 | +12 | N0205_1 You ask if you can take it to your own mechanic. | one second into its shot, as the script: half a second into the line and 1.5 s before the word mechanic |
| card-slide-0 | 57.5 | 58 | +12 | N0205_2 The seller would rather you didn't. | 4.5 s after the card is laid: the shot is one piece of film, reused in S08, and moves whole. The slide begins 0.09 s after didn't: the refusal is said, then seen |
| card-slide-1 | 59.5 | 60 | +12 | N0205_3 But they say it kindly, and it's a small thing. | the slide is two seconds; the camera drifts off from here |
| cut-rain | 73 | = | 0 | N0207_3 You drive it to work in the rain. | stays: the door has 2.42 s after your door, and the rain is named 13 frames after the cut |
| zero-1 | 105.3 | 104.917 | -9.2 | N0302_2 Keep your answer. | the silence begins where the line ends, as the script (0.02 s after) |
| group-1 | 130.5 | = | 0 | N0402_1 Fifty-five of them are sound cars at a fair price, | the blue group lights half a second before Fifty-five, as the script, and stands alone while it is said |
| group-2 | 132.5 | 134.417 | +46 | N0402_1 ... at a fair price, / and the rest have something wrong. | the orange group begins to light in the pause before and the rest (134.43 to 134.85) |
| group-3 | 134.5 | 135.042 | +13 | N0402_1 and the rest | one beat (15 frames) after the orange: the rest is said once, so the three light as one phrase, not two seconds apart |
| group-4 | 136.5 | 135.667 | -20 | N0402_1 have something wrong. | one beat after the green: all three have begun before the word wrong |
| groups-end | 138.5 | 137.667 | -20 | N0402 | a group takes two seconds to light, as the script |
| your-kerb-in | 137.5 | 137.667 | +4 | N0402_2 You're at one of these curbs, and you don't know which. | 0.21 s into its sentence, as the script, and not before the last group has lit |
| your-kerb-out | 141.5 | 139.5 | -48 | N0402_2 | it goes just before the sentence ends, as the script |
| names-fade | 142 | 140.042 | -47 | N0402_2 | 0.26 s after the line that needed the names, as the script |
| stones-end | 146.5 | 146.458 | -1 | N0403_2 Say eighty-five out of a hundred, to buy or to leave. | the last stone lands on the frame before Say eighty-five. The first stays at 142.5 with Theme R |
| counts-go | 150 | 150.417 | +10 | N0403_2 | the counts and the tag go 0.39 s after the line, as the script |
| rule-shot | 150.5 | 152 | +36 | N0404_1 There's just one rule. | the script's item begins with the line. The line starts two seconds after to leave, so that the printed rule has 2.6 s after its last word and not five |
| rule-line-1 | 152.8 | 153.583 | +18.8 | N0404_2 Don't ask what it means. | the printed words set on the frame the spoken words begin |
| rule-line-2 | 155.8 | 155.333 | -11.2 | N0404_3 Ask at how many curbs it would happen. | the printed words set on the frame the spoken words begin |
| listed | 160.5 | = | 0 | N0501_1 First, the price. | set with the start of the line |
| plate-in | 165 | 164.5 | -12 | N0502_1 How often is a sound car priced like that? | the plate is up 18 frames before the question it answers; the line starts later than the script so that the lot waits three seconds before the strike, not four and a half |
| plate-out | 172.5 | 172.167 | -8 | N0502_3 But with something wrong, it's more than half. | the plate carries the figures being spoken and stays 0.17 s past the line, as the script |
| blue-pulse | 188.5 | 187.083 | -34 | N0503_2 ... and eleven of them are sound. (the word eleven) | the pulse is on the frame the word begins |
| move-in | 196.5 | 195.958 | -13 | N0504_1 ... but luck is only eleven of these curbs. | the move begins 0.37 s after eleven of these curbs, as the script, and before the other twenty-six |
| counter-runs | 211.5 | 211.375 | -3 | N0602_1 ... ten thousand in all. (the word ten) | the counter begins to run on the frame ten thousand begins. The line starts 1.25 s after the pull-back, so the lamps have resolved when the number is said, and let them run falls on the lights letting go at 213.5 |
| alone-1-0 | 215.8 | 215.833 | +0.8 | N0602_2 ... and find their level. | the passage alone begins where the voice stops |
| alone-1-1 | 226 | = | 0 | N0603_1 You know more than you did, and you're less sure. | and ends where it begins again: ten seconds |
| cut-river-2 | 236 | 237.042 | +25 | N0702_2 Notice that, and ask anyway: / at how many curbs is there a folder like this one? | in the pause after the colon (237.0 to 237.35): the thought ends on the folder and the question is asked of the river, where the curbs are |
| figures-out | 254 | 252.042 | -47 | N0703_2 ... only about one in three. | the figures stay 0.23 s past the line that reads them, as the script |
| key-2 | 289.8 | 291.792 | +47.8 | between N0706 ... becomes forty-six. and N0707 Forty-six isn't enough to buy, | the keys touch in the middle of the pause, clear of both lines |
| warmth-0 | 290 | 292 | +48 | the key sound | the warmth answers the keys 0.2 s later, as the script |
| warmth-1 | 294 | 296 | +48 | the key sound | four seconds |
| declines | 291 | 293.625 | +63 | N0707_1 Forty-six isn't enough to buy, | the harmony declines to close as the line begins |
| readout-out | 296 | 297.458 | +35 | N0707_1 ... and it isn't enough to leave. | 46 is what the sentence is about: it stays until leave has been said, and goes in the breath before the uncomfortable place |
| card-laid-again | 307 | 307.375 | +9 | N0801_1 Then the small thing. | the card is heard alone: it is laid on the first frame after the line, and the next line waits 1.13 s for it |
| card-slide-again-0 | 311.5 | 311.875 | +9 | N0802_2 The seller would rather you didn't. | the same frames as S02: 4.5 s after the card is laid. Here it begins with its sentence (311.77) |
| card-slide-again-1 | 313.5 | 313.875 | +9 | N0802_2 | two seconds; the second shadow withdraws from here |
| voice-returns | 393 | 396 | +72 | N0903_1 You still can't say what's wrong. | the lit river has 7.0 s before a word (script: four): it is the best frame in the film and the eye has waited 42 s in the dark for it. The orchestra holds its forte until here |
| one-half-in | 394.5 | 397.833 | +80 | N0903_2 A known fault is at forty-six, | the rule stands half a second before the sentence it measures |
| one-half-out | 407.5 | 408.375 | +21 | N0904_1 So ask each one: what would you do? | one second before the question, as the script; it has stood 1.91 s after name the fault |
| strands-shot | 408.5 | 409.333 | +20 | N0904_1 So ask each one: what would you do? | the script's item begins with the line |
| walk-away-1 | 413.5 | 412.5 | -24 | N0904_3 Walk away. (first) | the strand begins to turn on the frame the words begin: a bar line |
| walk-away-2 | 416.7 | 415 | -40.8 | N0904_5 Walk away. (second) | the strand begins to turn on the frame the words begin: one bar after the first (script: 3.2 s) |
| walk-away-3 | 419.9 | 417.5 | -57.6 | N0904_7 Walk away. (third) | the strand begins to turn on the frame the words begin: one bar after the second |
| white-current | 421.5 | 419 | -60 | the music (D major), after the third Walk away | ONE WHOLE BAR EARLIER. The third strand has turned by 418.33; the white current follows 1.5 s after the third Walk away begins, as the script (419.9 to 421.5: 1.6 s) |
| bloom | 422.5 | 420 | -60 | the music, one second into D major | one whole bar earlier with the white current; still on a bar line, and still two seconds alone before N0905 |
| white-shot-ends | 430 | 427.5 | -60 | the music | one whole bar earlier: the white current's shot keeps its 8.5 s |
| eighty-nine-in | 427 | 423.875 | -75 | N0905_2 That's eighty-nine out of a hundred. (the word eighty-nine) | the figure is set 0.09 s before it is said, as the script: within two or three frames, never on the same one |
| eighty-nine-out | 434 | 430.875 | -75 | N0905_2, N0906_1 | held seven seconds, as the script; it goes as N0906 begins |
| holmes-1 | 508.4 | 508.75 | +8.4 | N1101_2 when you have eliminated the impossible, | each line of type arrives on the frame its phrase begins |
| holmes-2 | 511.8 | 511.5 | -7.2 | N1101_3 whatever remains, | each line of type arrives on the frame its phrase begins; the horn begins Theme Q here |
| holmes-3 | 514.1 | 512.958 | -27.4 | N1101_4 however improbable, | each line of type arrives on the frame its phrase begins |
| holmes-4 | 516.4 | 514.5 | -45.6 | N1101_5 must be the truth. | each line of type arrives on the frame its phrase begins |
| doyle | 518.5 | 516.792 | -41 | N1101_5 must be the truth. | the attribution sets one second after the sentence has been said (script: 0.7 s after its planned end) |
| gate-shadow | 519.5 | 519.75 | +6 | N1102_1 But none of the four was ever ruled out. | the script's item begins with the line |
| wave-1 | 521.5 | 521.375 | -3 | N1102_1 ... ruled out. (the word ruled) | the wave begins on the frame the words begin |
| wave-2 | 525 | 524.208 | -19 | N1102_2 Each lost lights, and none lost them all. (the word none) | the wave begins on the frame the words begin |
| wave-3 | 528 | 526.542 | -35 | N1102_3 So what remains isn't the truth. (the word isn't) | the wave begins on the frame the words begin |

## 2. Every moved event

| Sequence | List | Event | Script | Locked | Frames | Rule |
|---|---|---|---|---|---|---|
| S02 | shots | S02.1 | to 29 | to 28.5 | -12 | cut-panel |
| S02 | shots | S02.2b | from 31.3 to 33.7 | from 28.5 to 30.958 | -67.2, -65.8 | cut-cluster, cut-shadows |
| S02 | shots | S02.2c | from 33.7 to 35.5 | from 30.958 to 35 | -65.8, -12 | cut-shadows, cut-tag |
| S02 | picture | shadows-meet | 34.7 | 33 | -40.8 | shadows-meet |
| S02 | shots | S02.3 | from 35.5 to 43.5 | from 35 to 42.5 | -12, -24 | cut-tag, cut-folder |
| S02 | shots | S02.4 | from 43.5 to 52 | from 42.5 to 52.5 | -24, +12 | cut-folder, cut-card |
| S02 | shots | S02.5 | from 52 | from 52.5 | +12 | cut-card |
| S02 | text | T01 | from 53 | from 53.5 | +12 | card-laid |
| S02 | picture | card-laid | 53 | 53.5 | +12 | card-laid |
| S02 | sound | s-card-on-paper-1 | 53 | 53.5 | +12 | card-laid |
| S02 | picture | card-slides | from 57.5 to 59.5 | from 58 to 60 | +12, +12 | card-slide-0, card-slide-1 |
| S03 | sound | s-room-tone-1 | to 105.3 | to 104.917 | -9.2 | zero-1 |
| S03 | sound | s-zero-1 | from 105.3 | from 104.917 | -9.2 | zero-1 |
| S04 | text | T06b | from 132.5 to 150 | from 134.417 to 150.417 | +46, +10 | group-2, counts-go |
| S04 | text | T06f | from 132.5 to 142 | from 134.417 to 140.042 | +46, -47 | group-2, names-fade |
| S04 | picture | group-lights-orange | from 132.5 to 134.5 | from 134.417 to 136.417 | +46, +46 | group-2 |
| S04 | music | m-section-orange | 132.5 | 134.417 | +46 | group-2 |
| S04 | text | T06c | from 134.5 to 150 | from 135.042 to 150.417 | +13, +10 | group-3, counts-go |
| S04 | text | T06g | from 134.5 to 142 | from 135.042 to 140.042 | +13, -47 | group-3, names-fade |
| S04 | picture | group-lights-green | from 134.5 to 136.5 | from 135.042 to 137.042 | +13, +13 | group-3 |
| S04 | music | m-section-green | 134.5 | 135.042 | +13 | group-3 |
| S04 | text | T06d | from 136.5 to 150 | from 135.667 to 150.417 | -20, +10 | group-4, counts-go |
| S04 | text | T06h | from 136.5 to 142 | from 135.667 to 140.042 | -20, -47 | group-4, names-fade |
| S04 | picture | group-lights-amber | from 136.5 to 138.5 | from 135.667 to 137.667 | -20, -20 | group-4, groups-end |
| S04 | music | m-section-amber | 136.5 | 135.667 | -20 | group-4 |
| S04 | picture | your-kerb | from 137.5 to 141.5 | from 137.667 to 139.5 | +4, -48 | your-kerb-in, your-kerb-out |
| S04 | text | T06e | to 142 | to 140.042 | -47 | names-fade |
| S04 | picture | names-fade | 142 | 140.042 | -47 | names-fade |
| S04 | sound | s-stone-01 | 142.7 | 142.698 | 0 | stones-end |
| S04 | sound | s-stone-02 | 142.9 | 142.896 | -0.1 | stones-end |
| S04 | sound | s-stone-03 | 143.1 | 143.094 | -0.1 | stones-end |
| S04 | sound | s-stone-04 | 143.3 | 143.292 | -0.2 | stones-end |
| S04 | sound | s-stone-05 | 143.5 | 143.49 | -0.2 | stones-end |
| S04 | sound | s-stone-06 | 143.7 | 143.687 | -0.3 | stones-end |
| S04 | sound | s-stone-07 | 143.9 | 143.885 | -0.4 | stones-end |
| S04 | sound | s-stone-08 | 144.1 | 144.083 | -0.4 | stones-end |
| S04 | sound | s-stone-09 | 144.3 | 144.281 | -0.5 | stones-end |
| S04 | sound | s-stone-10 | 144.5 | 144.479 | -0.5 | stones-end |
| S04 | sound | s-stone-11 | 144.7 | 144.677 | -0.6 | stones-end |
| S04 | sound | s-stone-12 | 144.9 | 144.875 | -0.6 | stones-end |
| S04 | sound | s-stone-13 | 145.1 | 145.073 | -0.6 | stones-end |
| S04 | sound | s-stone-14 | 145.3 | 145.271 | -0.7 | stones-end |
| S04 | sound | s-stone-15 | 145.5 | 145.469 | -0.7 | stones-end |
| S04 | sound | s-stone-16 | 145.7 | 145.666 | -0.8 | stones-end |
| S04 | sound | s-stone-17 | 145.9 | 145.864 | -0.9 | stones-end |
| S04 | sound | s-stone-18 | 146.1 | 146.062 | -0.9 | stones-end |
| S04 | sound | s-stone-19 | 146.3 | 146.26 | -1 | stones-end |
| S04 | text | T07 | from 146.5 to 150 | from 146.458 to 150.417 | -1, +10 | stones-end, counts-go |
| S04 | picture | stones-laid | to 146.5 | to 146.458 | -1 | stones-end |
| S04 | sound | s-stone-20 | 146.5 | 146.458 | -1 | stones-end |
| S04 | text | T06a | to 150 | to 150.417 | +10 | counts-go |
| S04 | picture | counts-go | 150 | 150.417 | +10 | counts-go |
| S04 | shots | S04.4 | to 150.5 | to 152 | +36 | rule-shot |
| S04 | shots | S04.5 | from 150.5 | from 152 | +36 | rule-shot |
| S04 | text | T08a | from 152.8 | from 153.583 | +18.8 | rule-line-1 |
| S04 | text | T08b | from 155.8 | from 155.333 | -11.2 | rule-line-2 |
| S05 | text | T10a | from 165 to 172.5 | from 164.5 to 172.167 | -12, -8 | plate-in, plate-out |
| S05 | text | T10b | from 165 to 172.5 | from 164.5 to 172.167 | -12, -8 | plate-in, plate-out |
| S05 | picture | plate | from 165 to 172.5 | from 164.5 to 172.167 | -12, -8 | plate-in, plate-out |
| S05 | picture | blue-pulse | 188.5 | 187.083 | -34 | blue-pulse |
| S05 | shots | S05.5 | to 196.5 | to 195.958 | -13 | move-in |
| S05 | shots | S05.6 | from 196.5 | from 195.958 | -13 | move-in |
| S05 | picture | move-in-quarter | from 196.5 | from 195.958 | -13 | move-in |
| S05 | text | T11 | to 211.5 | to 211.375 | -3 | counter-runs |
| S06 | text | T12 | from 211.5 | from 211.375 | -3 | counter-runs |
| S06 | picture | counter-runs | from 211.5 to 212.25 | from 211.375 to 212.125 | -3, -3 | counter-runs |
| S06 | music | m-alone-1 | from 215.8 | from 215.833 | +0.8 | alone-1-0 |
| S07 | shots | S07.1 | to 236 | to 237.042 | +25 | cut-river-2 |
| S07 | shots | S07.2 | from 236 | from 237.042 | +25 | cut-river-2 |
| S07 | picture | folder-neutral | to 236 | to 237.042 | +25 | cut-river-2 |
| S07 | picture | gate-2-in-view | from 236 | from 237.042 | +25 | cut-river-2 |
| S07 | text | T13a | to 254 | to 252.042 | -47 | figures-out |
| S07 | text | T13b | to 254 | to 252.042 | -47 | figures-out |
| S07 | text | T13c | to 254 | to 252.042 | -47 | figures-out |
| S07 | text | T13d | to 254 | to 252.042 | -47 | figures-out |
| S07 | picture | gate-2-figures | to 254 | to 252.042 | -47 | figures-out |
| S07 | sound | s-key-2 | 289.8 | 291.792 | +47.8 | key-2 |
| S07 | picture | warmth-trace | from 290 to 294 | from 292 to 296 | +48, +48 | warmth-0, warmth-1 |
| S07 | music | m-declines | 291 | 293.625 | +63 | declines |
| S07 | text | T15 | to 296 | to 297.458 | +35 | readout-out |
| S07 | picture | readout-out | 296 | 297.458 | +35 | readout-out |
| S08 | sound | s-card-on-paper-2 | 307 | 307.375 | +9 | card-laid-again |
| S08 | picture | card-slides-again | from 311.5 to 313.5 | from 311.875 to 313.875 | +9, +9 | card-slide-again-0, card-slide-again-1 |
| S08 | picture | shadow-withdraws | from 313.5 | from 313.875 | +9 | card-slide-again-1 |
| S09 | music | m-forte-hold | to 393 | to 396 | +72 | voice-returns |
| S09 | text | T17 | from 394.5 to 407.5 | from 397.833 to 408.375 | +80, +21 | one-half-in, one-half-out |
| S09 | picture | one-half-rule | from 394.5 to 407.5 | from 397.833 to 408.375 | +80, +21 | one-half-in, one-half-out |
| S09 | shots | S09.3 | to 408.5 | to 409.333 | +20 | strands-shot |
| S09 | shots | S09.4 | from 408.5 to 421.5 | from 409.333 to 419 | +20, -60 | strands-shot, white-current |
| S09 | picture | walk-away-orange | from 413.5 to 414.333 | from 412.5 to 413.333 | -24, -24 | walk-away-1 |
| S09 | music | m-walk-away-orange | 413.5 | 412.5 | -24 | walk-away-1 |
| S09 | picture | walk-away-green | from 416.7 to 417.533 | from 415 to 415.833 | -40.8, -40.8 | walk-away-2 |
| S09 | music | m-walk-away-green | 416.7 | 415 | -40.8 | walk-away-2 |
| S09 | picture | walk-away-amber | from 419.9 to 420.733 | from 417.5 to 418.333 | -57.6, -57.6 | walk-away-3 |
| S09 | music | m-walk-away-amber | 419.9 | 417.5 | -57.6 | walk-away-3 |
| S09 | shots | S09.5 | from 421.5 to 430 | from 419 to 427.5 | -60, -60 | white-current, white-shot-ends |
| S09 | picture | white-current | from 421.5 to 430 | from 419 to 427.5 | -60, -60 | white-current, white-shot-ends |
| S09 | music | m-d-major | from 421.5 | from 419 | -60 | white-current |
| S09 | music | m-one-string-line | from 421.5 | from 419 | -60 | white-current |
| S09 | picture | bloom-peak | 422.5 | 420 | -60 | bloom |
| S09 | text | T18 | from 427 to 434 | from 423.875 to 430.875 | -75, -75 | eighty-nine-in, eighty-nine-out |
| S09 | picture | eighty-nine | from 427 to 434 | from 423.875 to 430.875 | -75, -75 | eighty-nine-in, eighty-nine-out |
| S09 | shots | S09.6 | from 430 | from 427.5 | -60 | white-shot-ends |
| S11 | text | T19a | from 508.4 | from 508.75 | +8.4 | holmes-1 |
| S11 | text | T19b | from 511.8 | from 511.5 | -7.2 | holmes-2 |
| S11 | music | m-room-only | to 511.8 | to 511.5 | -7.2 | holmes-2 |
| S11 | music | m-horn-q | from 511.8 | from 511.5 | -7.2 | holmes-2 |
| S11 | text | T19c | from 514.1 | from 512.958 | -27.4 | holmes-3 |
| S11 | text | T19d | from 516.4 | from 514.5 | -45.6 | holmes-4 |
| S11 | text | T20 | from 518.5 | from 516.792 | -41 | doyle |
| S11 | shots | S11.2 | to 519.5 | to 519.75 | +6 | gate-shadow |
| S11 | shots | S11.3 | from 519.5 | from 519.75 | +6 | gate-shadow |
| S11 | picture | ember-wave-1 | 521.5 | 521.375 | -3 | wave-1 |
| S11 | picture | ember-wave-2 | 525 | 524.208 | -19 | wave-2 |
| S11 | picture | ember-wave-3 | 528 | 526.542 | -35 | wave-3 |

## 3. The narration

Every line: where the script planned it, where the editor placed it, and how long the silence after it is. Cued pieces are listed under their line. All 53 lines and 102 sentences are in `events.json` under `narration`, each with `script: { t0, t1 }`.

| Line | Script start | Placed start | Moved | Placed end | Silence after | Words |
|---|---|---|---|---|---|---|
| N0101 | 8 | = |  | 9.69 | 6.31 | You've found the car. |
| N0102 | 16 | = |  | 17.12 | 6.38 | Look at it. |
| N0201 | 23.5 | = |  | 27.045 | 1.955 | You've already decided. You only came to make sure. |
| N0202 | 29.5 | 29 | -0.5 | 32.62 | 3.38 | It's clean, the miles are low, and the seller's friendly. |
| N0203 | 36.5 | 36 | -0.5 | 39.855 | 3.645 | And it's priced fifteen percent under the others, so you're in luck. |
| N0204 | 44.5 | 43.5 | -1 | 49.925 | 3.075 | There's even a folder, with every service and every receipt in order. Somebody cared for this car. |
| N0205 | 52.5 | 53 | +0.5 | 61.295 | 3.705 | You ask if you can take it to your own mechanic. The seller would rather you didn't. But they say it kindly, and it's a small thing. |
| N0206 | 65 | = |  | 66.74 | 1.21 | So you take the keys. |
| N0207 | 68.8 | 67.95 | -0.85 | 79.125 | 3.375 | You drive home. You park it outside your door. You drive it to work in the rain. And you keep it for years. |
| N0207_c3 |  | 73.54 |  | 75.275 |  | You drive it to work in the rain. |
| N0207_c4 |  | 77.54 |  | 79.125 |  | And you keep it for years. |
| N0208 | 82.5 | = |  | 84.65 | 9.85 | It feels like a good car. |
| N0301 | 94.5 | = |  | 98.75 | 1.75 | That's how the day felt. But in that telling there's only one car. |
| N0302 | 101.2 | 100.5 | -0.7 | 104.885 | 7.615 | Would you have bought it? Keep your answer. |
| N0302_c2 |  | 103.7 |  | 104.885 |  | Keep your answer. |
| N0303 | 111 | 112.5 | +1.5 | 114.385 | 6.615 | Now go back to the curb. |
| N0401 | 120 | 121 | +1 | 128.77 | 2.23 | From here, this car is one of a hundred you can't tell apart: the same paint, the same miles, the same friendly seller. |
| N0402 | 131 | = |  | 139.745 | 2.755 | Fifty-five of them are sound cars at a fair price, and the rest have something wrong. You're at one of these curbs, and you don't know which. |
| N0403 | 142.5 | = |  | 150.01 | 1.99 | Before anything happens, decide how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. |
| N0404 | 150.5 | 152 | +1.5 | 157.4 | 3.1 | There's just one rule. Don't ask what it means. Ask at how many curbs it would happen. |
| N0501 | 160.5 | = |  | 161.905 | 3.345 | First, the price. |
| N0502 | 164.5 | 165.25 | +0.75 | 171.975 | 9.525 | How often is a sound car priced like that? One in five. But with something wrong, it's more than half. |
| N0503 | 181.5 | = |  | 188.56 | 3.44 | So sixty-three go dark, and you're not at any of those. Thirty-seven are left, and eleven of them are sound. |
| N0504 | 191.5 | 192 | +0.5 | 198.525 | 4.475 | You called it luck, but luck is only eleven of these curbs. The other twenty-six have this price too. |
| N0601 | 203 | = |  | 205 | 2.75 | One lamp isn't quite out. |
| N0602 | 207 | 207.75 | +0.75 | 215.82 | 10.18 | So step back, until each lamp is a hundred lights, ten thousand in all. Then let them run downhill and find their level. |
| N0603 | 226 | = |  | 228.86 | 1.64 | You know more than you did, and you're less sure. |
| N0701 | 230.5 | = |  | 232.07 | 0.93 | Now the folder. |
| N0702 | 233 | = |  | 240.33 | 2.67 | You wanted this to be true. Notice that, and ask anyway: at how many curbs is there a folder like this one? |
| N0703 | 244 | 243 | -1 | 251.79 | 8.71 | And here the first telling was right. Seven sound cars in ten have a folder like this, and of the others, only about one in three. |
| N0704 | 260.5 | = |  | 265.37 | 2.63 | A clue can only ever put lights out, so even the sound cars lose some. |
| N0705 | 267 | 268 | +1 | 273.88 | 13.12 | But the others lose more, and what you believe doesn't go by the count. It goes by the share. |
| N0706 | 286.5 | 287 | +0.5 | 289.975 | 3.655 | Thirty out of a hundred becomes forty-six. |
| N0707 | 291 | 293.63 | +2.63 | 301.15 | 4.35 | Forty-six isn't enough to buy, and it isn't enough to leave. It's an uncomfortable place to stand, and you stand there. |
| N0801 | 305.5 | = |  | 307.32 | 1.18 | Then the small thing. |
| N0802 | 308 | 308.5 | +0.5 | 313.5 | 4 | You ask if you can take it to your own mechanic. The seller would rather you didn't. |
| N0803 | 317 | 317.5 | +0.5 | 324.59 | 16.91 | Be fair: the seller of a sound car can say that. Eight out of a hundred do, but with something wrong it's about half. |
| N0804 | 341.5 | = |  | 345.13 | 2.37 | The seller is still friendly, and the folder is still full. |
| N0805 | 347.5 | = |  | 349.94 | 1.56 | But forty-six falls to eleven. |
| N0806 | 351 | 351.5 | +0.5 | 356.37 | 3.13 | It was the shortest moment of the day, and it moved you further than anything else. |
| N0901 | 358.5 | 359.5 | +1 | 365.305 | 4.445 | Almost all of it is dark now. But the dark isn't a warning, it's just what didn't happen. |
| N0902 | 369.5 | 369.75 | +0.25 | 373.57 | 22.43 | Let your eyes adjust, because what's left is all there is. |
| N0903 | 393 | 396 | +3 | 406.445 | 2.91 | You still can't say what's wrong. A known fault is at forty-six, right where the sound car stood. That wasn't enough to buy, and it isn't enough to name the fault. |
| N0904 | 408.5 | 409.355 | +0.855 | 418.32 | 2.68 | So ask each one: what would you do? A known fault. Walk away. Hidden damage. Walk away. Something else. Walk away. |
| N0904_c4 |  | 414.145 |  | 415 |  | Hidden damage. |
| N0904_c6 |  | 416.7 |  | 417.5 |  | Something else. |
| N0905 | 423.5 | 421 | -2.5 | 425.48 | 5.52 | Three problems, but one thing to do. That's eighty-nine out of a hundred. |
| N0906 | 430.5 | 431 | +0.5 | 435.135 | 9.865 | You don't know what's wrong with this car. But you know what to do about it. |
| N1001 | 445 | = |  | 447.005 | 5.995 | So you hold out the keys. |
| N1002 | 452.5 | 453 | +0.5 | 456.5 | 2.75 | You kept an answer. This is what leaving costs. |
| N1003 | 458.5 | 459.25 | +0.75 | 467.075 | 20.925 | Here are a hundred afternoons that went exactly like this one. In eleven of them, the car is good, and stays good. |
| N1004 | 486.5 | 488 | +1.5 | 494.135 | 3.365 | You were right to walk, and you may have walked away from a good car. Both are true. |
| N1004_c2 |  | 492.9 |  | 494.135 |  | Both are true. |
| N1005 | 498 | 497.5 | -0.5 | 500.52 | 4.98 | You'll never find out which afternoon this was. |
| N1101 | 505 | 505.5 | +0.5 | 515.78 | 3.97 | A detective in a story once said: when you have eliminated the impossible, whatever remains, however improbable, must be the truth. |
| N1101_c2 |  | 508.75 |  | 510.925 |  | when you have eliminated the impossible, |
| N1101_c3 |  | 511.5 |  | 512.99 |  | whatever remains, |
| N1102 | 519.5 | 519.75 | +0.25 | 529.49 | 10.26 | But none of the four was ever ruled out. Each lost lights, and none lost them all. So what remains isn't the truth. It's enough to act on. |
| N1103 | 539 | 539.75 | +0.75 | 543.28 | 7.72 | You came to make sure. You leave knowing how sure you are. |
| N1104 | 551 | = |  | 554.6 | 26.15 | About one time in nine, it's the car you hoped for. |
| N1201 | 580 | 580.75 | +0.75 | 595.405 | 9.595 | It doesn't care what the question is. A message from your bank. A test result. A friend who has gone quiet. |
| N1201_c2 |  | 583.58 |  | 584.92 |  | A message from your bank. |
| N1201_c3 |  | 586.08 |  | 587.17 |  | A test result. |
| N1201_c4 |  | 593.58 |  | 595.405 |  | A friend who has gone quiet. |

## 4. Every silence of three seconds or more, and what fills it

From the end of one piece of voice to the start of the next. The build fails if a silence of three seconds or more is not
named in the generator's `FILL` table. wordless: a passage the script gives to the picture and the orchestra. held: a pause
the script holds. beat: the picture does one thing and the voice waits for it.

| Sequence | From | To | Seconds | Kind | Filled by |
|---|---|---|---|---|---|
| S01 | 0 | 8 | 8 | wordless | black, then Shot K's first use; the voice enters half a second after the live shot takes over |
| S01 | 9.69 | 16 | 6.31 | held | the six seconds that belong to the car; the viola begins Theme Q at 11.0 |
| S01 | 17.12 | 23.5 | 6.38 | wordless | the look: the camera drifts in from 15.0 under the viola's line, and the real kerb gives way to the drawn one on the next words |
| S02 | 32.62 | 36 | 3.38 | beat | the second shadow stops, the arms meet at 33.0 and are held; then the cut to the tag, which turns for a second |
| S02 | 39.855 | 43.5 | 3.645 | beat | the tag turns in front of the row of other tags; the cut; the folder falls, lands and settles |
| S02 | 49.925 | 53 | 3.075 | beat | the pages turn on their own; the cut to the card half a second before the line |
| S02 | 61.295 | 65 | 3.705 | beat | the card has slid back; the camera drifts off it to the sun on the bonnet edge; the keys come down into frame |
| S02 | 79.125 | 82.5 | 3.375 | wordless | the years: snow light, blossom, the long evening begins |
| S02 | 84.65 | 94.5 | 9.85 | wordless | The End and its cadence; THE FILM STOPS at 90.0; the counter appears and has two seconds alone |
| S03 | 104.885 | 112.5 | 7.615 | wordless | two seconds of digital zero, then the rewind: five and a half seconds of the first telling running backwards before the voice names where it is going |
| S03 | 114.385 | 121 | 6.615 | wordless | Shot K, second use, on the viola's last D; then the first second of the lift |
| S04 | 157.4 | 160.5 | 3.1 | beat | the printed rule stands to be read, over the ground bass; the cut to the tag |
| S05 | 161.905 | 165.25 | 3.345 | beat | LISTED 15% UNDER on the turning tag; the cut back to the lot; the plate sets |
| S05 | 171.975 | 181.5 | 9.525 | wordless | the plate goes, the lot waits three seconds, THE STRIKE, and the five seconds after it |
| S05 | 188.56 | 192 | 3.44 | beat | the eleven have pulsed; the lot stands still so that the twenty-six in three other colours can be counted |
| S05 | 198.525 | 203 | 4.475 | beat | the move in on the lamp at a quarter (it began under the line, at 195.96) |
| S06 | 215.82 | 226 | 10.18 | wordless | the lights run downhill and the water levels: clarinet and flute |
| S07 | 251.79 | 260.5 | 8.71 | wordless | the figures go; the water meets THE FOLDER GATE: harp chord and one timpani stroke |
| S07 | 273.88 | 287 | 13.12 | wordless | the water levels, thirty to forty-six: Theme Q in the major, alone with the picture |
| S07 | 289.975 | 293.63 | 3.655 | beat | the keys touch once, unseen, at 291.79, and the grade takes back a trace of warmth |
| S07 | 301.15 | 305.5 | 4.35 | wordless | Shot K, third use, over a held chord; it arrived on: and you stand there |
| S08 | 313.5 | 317.5 | 4 | beat | the film stays on the card: the slide ends, and the second shadow shortens and withdraws; the cut to the river |
| S08 | 324.59 | 341.5 | 16.91 | wordless | the approach, two bars of digital zero, THE DOOR, and its decay |
| S08 | 356.37 | 359.5 | 3.13 | held | the hold in the dark across the sequence line; three players on the dominant |
| S09 | 365.305 | 369.75 | 4.445 | held | the dark; the camera comes to a stop at 366.0 for the first time since the lot |
| S09 | 373.57 | 396 | 22.43 | wordless | THE EXPOSURE OPENS, and seven seconds of the lit river at forte |
| S09 | 425.48 | 431 | 5.52 | held | the verdict's full stop: white water, 89 at the stones for these five seconds, Theme R in the major; the figure goes as the voice returns |
| S09 | 435.135 | 445 | 9.865 | wordless | white water and a blue thread; the cut to the keys, which hang for two and a half seconds (script: 9.2 s) |
| S10 | 447.005 | 453 | 5.995 | beat | the keys are held out two seconds, the string is let go at 449.0, they touch the metal (key sound 3), the tag turns once and lies flat |
| S10 | 467.075 | 488 | 20.925 | wordless | the eighty-nine stop; three seconds; the years go on in eleven tiles and the camera pushes into one |
| S10 | 494.135 | 497.5 | 3.365 | held | the three seconds after Both are true; the shadow is walking |
| S10 | 500.52 | 505.5 | 4.98 | wordless | the last step leaves the frame at 502.2; black and room tone |
| S11 | 515.78 | 519.75 | 3.97 | beat | the sentence stands whole; its attribution sets at 516.79 |
| S11 | 529.49 | 539.75 | 10.26 | wordless | two words left lit; the title and Theme Q complete; Shot K's last use arrives |
| S11 | 543.28 | 551 | 7.72 | wordless | dusk goes to night; one lamp's pool is left |
| S11 | 554.6 | 580.75 | 26.15 | wordless | black; the credit finishes its rise; the silent figure; the page |
| S12 | 587.17 | 593.58 | 6.41 | wordless | cases 04 to 08 of the thirteen, a cut every 1.25 s, the chaconne adding a desk at each |
| S12 | 595.405 | 605 | 9.595 | wordless | cases 10 to 13, the delta, the last card |

38 silences, 291.52 s in all: 21 wordless (222.97 s), 5 held (22.77 s), 12 beat (45.79 s). The longest beat is 5.995 s.

## 5. The held silences

| Silence | Script | Locked | What gave way |
|---|---|---|---|
| After Would you have bought it | 0.7 s | 1.98 s | Nothing: the lines are shorter, and the time went to the question. |
| After Keep your answer (digital zero) | 105.3 to 107.0, 1.7 s | 104.917 to 107.0, 2.083 s | Nothing. |
| The lot waits before the strike | 172.5 to 175.5, 3 s | 172.167 to 175.5, 3.33 s | Nothing: N0502 starts 0.75 s later than the script so that the wait is three seconds and not 4.11. |
| After the strike | 176.333 to 181.5, 5.17 s | the same | Nothing. It is protected. |
| Two bars before the door (digital zero) | 327.5 to 332.5, 5 s | the same | Nothing: N0803 ends at 324.59, 2.91 s before it. |
| After the door | 335.5 to 341.5 | the same | Nothing. |
| After the eighty-nine stop | 470.0 to 473.0, 3 s | the same | Nothing. |
| Before Both are true | 0.8 s | 1.31 s | Nothing. |
| After Both are true | 3.27 s | 3.37 s | Nothing. |

## 6. What stayed, and why

| What | Where | Why it did not move |
|---|---|---|
| Sequence starts | all twelve | on the bar grid, as ruled |
| Shot K | 2.5, 115.0, 300.0, 538.5 | four uses of 120 frames. The third now arrives in the comma before: and you stand there (N0707 is placed for it, at 293.63) |
| The strike and the two gates | 175.5, 254.5, 332.5 | cued to the music: Theme R closes onto them |
| The five seconds after the strike | 176.333 to 181.5 | whole: N0503 stays at 181.5 |
| The two bars of digital zero | 327.5 to 332.5 | whole: N0803 ends at 324.59, 2.91 s before them |
| The three levellings and the exposure | 220.5, 275.0, 341.5; 375.0 to 389.0 | cued to the music and the bar grid |
| The lights let go | 213.5 | on: let them run (N0602 is placed for it) |
| The pull-back, the camera's stop | 206.5, 366.0 | the lines round them were placed against them |
| The door of S02 and its mezzo forte, the years, the end card | 69.0, 76.5, 85.5 | the music's; N0207 is placed so that the cut to the door falls between its first two sentences |
| The stones' first click and Theme R | 142.5 | N0403 starts with them, as the script |
| The keys let go, key sounds 1 and 3 | 449.0; 67.5, 449.5 | the lines before them end earlier than planned |
| The tiles | 456.5, 458.0, 459.5; 467.5 to 470.0; 473.0 | in step with the bar; N1002 ends on the frame they first divide, and N1003 ends 0.43 s before the eighty-nine stop |
| The title, the last Shot K, the night | 532.0, 538.5, 543.5 to 555.5 | the music's; N1102 ends 2.51 s before the title forms |
| The thirteen cases | 583.5 and every 1.25 s | on the half-bar; each example is placed two frames after the cut to its case |

## 7. What the lock could not make true

1. **long-beat-N0601.** 4.475 s without a voice from 198.525 to 203, filled only by: the move in on the lamp at a quarter (it began under the line, at 195.96).
   Needs: a ruling on the editor's trims (src/edit/EDIT_NOTES.md), which take one bar out here.
2. **long-beat-N1002.** 5.995 s without a voice from 447.005 to 453, filled only by: the keys are held out two seconds, the string is let go at 449.0, they touch the metal (key sound 3), the tag turns once and lies flat.
   Needs: a ruling on the editor's trims (src/edit/EDIT_NOTES.md), which take one bar out here.

## 8. Every hard cut against the words (on the record; nothing here needs a ruling)

- S02.2c at 30.958 is inside N0202_1, in a pause the voice makes: It's clean, the miles are low, and the seller's friendly..
- S07.2 at 237.042 is inside N0702_2, in a pause the voice makes: Notice that, and ask anyway: at how many curbs is there a folder like this one?.
- S07.7 at 300 is inside N0707_2, in its comma (stand ends 299.87, and begins 300.09; the voice dips to about -35 dB there but does not stop): It's an uncomfortable place to stand, and you stand there..
- N0207_2 begins 1.1 frames after the cut S02.7a at 69 (the editing bible asks for 12): meant. You drive home. is said over the keys, and this sentence lands on the door with the music's mezzo forte.
- N1201_2 begins 1.9 frames after the cut S12.5 at 583.5 (the editing bible asks for 12).

## 9. Reading time of the type, after the lock

Strings held for less than 1.5 s and 0.3 s a word (the counter and the readout are not read once and are left out; the thirteen case names are a metric montage of 1.25 s by the script).

| String | Words | Held, s | Needs, s | Script held, s |
|---|---|---|---|---|
| T23 DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE | 7 | 2.667 | 3.6 | 2.667 |

## 10. For the other departments

- **The first telling (picture book).** S02 has two inserts, not three: the door panel (S02.2a) is out. The cuts are 28.5, 30.958, 35, 42.5, 52.5, 64.5, 69.0, 73.0, 76.5, 85.5. The cluster is on screen 2.46 s and must show no legible figure (no mileage is a fact). The shadows have 4.04 s: the second shadow enters with the cut and the arms meet at 33. The folder's shot is 10.0 s (it falls and lands in its first second); the card is laid at 53.5 and slides 58 to 60.
- **The card in S08** shows S02's frames 253.88 s later (laid 307.375, slide 311.875 to 313.875). The folder in S07 runs 230.0 to 237.042: 7.04 s of S02's folder frames.
- **The river.** It reads its times from `events.json` by id and follows. `src/timeline.d/river.json` types three things that moved: the folder-to-river cut (now 237.042), the warmth (now 292 to 296), and the verdict's look (S09-verdict and S09-hold: the white current is at 419 and the bloom at 420, one bar earlier). The three problem groups of the lot now light 15 frames apart (134.417, 135.042, 135.667), not two seconds.
- **Music.** The cue files name sentences that no longer exist (N0503_3, N0503_4, N0504_3, N0602_3, N0704_2, N0705_3, N0903_4, N0906 and N1102 by number): sentence ids are now those of `src/voice/timing3.json`. In S09 the forte is held to 396; the three Walk aways are one bar apart, not 3.2 s; the white current, the bloom and the end of the white current's shot are one whole bar earlier (walk-aways 412.5, 415, 417.5 ; D major from 419; the bloom 420). The three sections that enter in S04 enter a beat apart, at 134.417, 135.042 and 135.667. The horn begins Theme Q at 511.5.
- **Sound.** Stone clicks are 4.75 frames apart. Key sound 2 is at 291.792. The first digital zero begins at 104.917. The voice stems are `out/vo3/narration.wav` and `out/vo3/narration_dry.wav`.
- **Type.** The rule's first line is printed as it is now spoken: Don't ask what it means. The Holmes lines set at 508.75, 511.5, 512.958, 514.5 and the attribution at 516.792; the three waves at 521.375, 524.208, 526.542.
- **Script.** `script/shooting-script.md` S04 item 5 still prints the rule as Do not ask what it means.
