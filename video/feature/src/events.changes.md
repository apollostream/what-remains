# events.json: what the edit lock moved

Written by `truth/events.build.mjs`; do not edit. The clock for anything cued to a word is `src/voice/timing3.json`, which
`src/voice/place.py` builds from the editor's `src/edit/placement.json` (director's rulings 18 and 28). Every time below is in
film seconds and on a frame at 24 a second; `+` is later than the script. The generator builds the film twice, with the
script's times and with the placed ones, and this file is the difference: an event that is not listed here did not move.
The reasons, sequence by sequence, are in `src/edit/EDIT_NOTES.md`.

The voice: 103 sentences in 53 lines (71 pieces), 256.51 s of speech, 189.7 words a minute while speaking. Against the script's plan 28 lines start earlier (the earliest by 12.5 s) and 14 later (the latest by 2.63 s); 11 start where the script put them.
The lock: 107 cue rules, 105 of which change a time; 260 events moved (44 shot boundaries, 64 text, 77 picture, 40 music, 32 sound); 22 events added by the rulings after draft 2; 6 removed (S02.2a, S11.7, S12.4, T25, page, m-page).
Two sequence lines moved, in whole bars: S09 starts at 352.5 (script 357.5) and S10 at 432.5 (script 442.5); S08 is 47.5 s, S09 80 s, S10 70 s. The film is 605 s.

## 1. The cue rules

| Rule | Script | Placed | Frames | Cued to | Why |
|---|---|---|---|---|---|
| cut-panel | 29 | 29.667 | +16 | N0202 It's clean, / the miles are low, and the seller's friendly. | jury, editor: It's clean was said over the dial. The wide car, which is the picture of clean, now holds through the word (it ends 29.54) and the cut falls between clean and the miles (29.76). The door panel (script 29.0 to 31.3) stays out |
| cut-cluster | 31.3 | 29.667 | -39.2 | N0202 ... the miles are low, | the dial arrives two frames before the miles are low and holds 1.29 s: one centred dial reads in that |
| cut-shadows | 33.7 | 30.958 | -65.8 | N0202 ... the miles are low, / and the seller's friendly. | in the only pause the voice makes in the line (30.91 to 31.23): the second shadow comes in as it is named, six frames before and |
| shadows-meet | 34.7 | 33 | -40.8 | N0202 ... friendly. | the arms meet just after friendly: the picture confirms the word, in the silence it leaves |
| cut-tag | 35.5 | 35 | -12 | N0203 And it's priced fifteen percent under the others, | the bar line. The hands have met and been held two seconds; the tag turns for a second before its line (36.0) |
| cut-folder | 43.5 | 42.5 | -24 | N0204 There's even a folder, | the bar line. The tag has 2.6 s after so you're in luck; the folder falls and lands in the second before its line (43.5) |
| cut-card | 52 | 52.5 | +12 | N0205_1 You ask if you can take it to your own mechanic. | half a second before the line, as the script; Somebody cared for this car ends at 49.93 and the pages have 2.58 s to themselves |
| card-laid | 53 | 53.5 | +12 | N0205_1 You ask if you can take it to your own mechanic. | one second into its shot, as the script: half a second into the line and 1.5 s before the word mechanic |
| card-slide-0 | 57.5 | 58 | +12 | N0205_2 The seller would rather you didn't. | 4.5 s after the card is laid: the shot is one piece of film, reused in S08, and moves whole. The slide begins 0.09 s after didn't: the refusal is said, then seen |
| card-slide-1 | 59.5 | 60 | +12 | N0205_3 But they say it kindly, and it's a small thing. | the slide is two seconds; the camera drifts off from here |
| cut-keys | 64.5 | 62 | -60 | the edit (jury, editor; ruling 40) | ONE BAR EARLIER. The cut to the keys falls while the camera is still drifting off the card (0.7 s after a small thing), not after 3.7 s on windscreen and sun; So you take the keys follows 12 frames after the cut |
| key-1 | 67.5 | 65 | -60 | the edit (jury, editor; ruling 40) | one bar earlier with its shot: the keys touch 0.76 s after So you take the keys and 0.45 s before You drive home |
| cut-door | 69 | 66.5 | -60 | the edit (jury, editor; ruling 40) / N0207_1 You drive home. / N0207_2 You park it outside your door. | one bar earlier; still in the breath between the two sentences |
| cut-rain | 73 | 70.5 | -60 | the edit (jury, editor; ruling 40) / N0207_3 You drive it to work in the rain. | one bar earlier: the door has 2.42 s after your door, and the rain is named 12 frames after the cut |
| cut-years | 76.5 | 74 | -60 | the edit (jury, editor; ruling 40) / N0207_4 And you keep it for years. | one bar earlier: the years keep their nine seconds |
| end-card | 85.5 | 83 | -60 | the edit (jury, editor; ruling 40) / N0208_1 It feels like a good car. | one bar earlier: The End sets 0.85 s after a good car and stands three seconds alone, as the script |
| credit-rises | 88.5 | 86 | -60 | the edit (jury, editor; ruling 40) (ruling 39) | THE ROLL RUNS FOUR SECONDS AT ONE RATE (script: a second and a half). A line that travels four seconds is a credit roll, so its halt at 90.0 is felt; it stops dead with the capitals of the second line just through the bottom edge |
| counter-first | 92.5 | 99.75 | +174 | N0301_1 But in that telling there's only one car. | ruling 33f: the counter is off the end card until there's only one car has been said, and answers it 0.4 s later. Before it the halted card stands 6.5 s without a word (script: 4.5), so the ending is believed a little longer |
| counter-alone | 94.5 | 101 | +156 | N0302_1 Would you have bought it? | the counter is alone until the question (1.25 s; script: two seconds) |
| zero-1 | 105.3 | 105.417 | +2.8 | N0302_2 Keep your answer. | the silence begins where the line ends, as the script (0.02 s after) |
| type-off | 115 | 107.5 | -180 | the edit (ruling 39; jury, programmer and craft) | the credit and the counter go with The End in the first half second of the rewind: the stop takes the type first, and nothing is printed over the rewind or over Shot K's framing at its end |
| group-1 | 130.5 | 128 | -60 | N0402_1 Fifty-five of them are sound cars at a fair price, | the blue group lights half a second before Fifty-five, as the script, and stands alone while it is said |
| lift-ends | 128.5 | 127.5 | -24 | the edit (ruling 32) | the lift is three bars and ends in the crane position, so the lot is whole and still for half a second before the first group takes colour |
| group-2 | 132.5 | 134.5 | +48 | N0402_1 ... something wrong: / a fault the seller knows about, | RULING 33a: each kind of wrong lights as it is named. Orange on a fault, after the pause the voice makes at the colon (133.95 to 134.54) |
| group-3 | 134.5 | 136.542 | +49 | N0402_1 ... hidden damage, | green on hidden damage |
| group-4 | 136.5 | 137.625 | +27 | N0402_1 ... or something else. | amber on or something else: the voice runs hidden damage into it, so green and amber light 1.08 s apart |
| groups-end | 138.5 | 139.625 | +27 | N0402 | a group takes two seconds to light, as the script |
| your-kerb-in | 137.5 | 139.625 | +51 | N0402_2 You're at one of these curbs, and you don't know which. | 0.21 s into its sentence, as the script, and not before the last group has lit |
| your-kerb-out | 141.5 | 141.625 | +3 | N0402_2 | it goes just before the sentence ends, as the script |
| names-fade | 142 | 142.125 | +3 | N0402_2 | 0.26 s after the line that needed the names, as the script |
| stones-end | 146.5 | 146.167 | -8 | N0403_2 Say eighty-five out of a hundred, to buy or to leave. | the last stone lands on the frame before Say eighty-five. The first stays at 142.5 with Theme R |
| counts-go | 150 | 150.042 | +1 | N0403_2 | the counts go 0.39 s after to leave, as the script, and before That's the line of stones: nothing else is on the lot when the stones are pointed at |
| stones-tag-out | 150 | 152.167 | +52 | N0403_3 That's the line of stones. | ruling 33d: the tag ENOUGH TO ACT 85 stays at the foot of the stones while they are pointed at, and goes 0.39 s after |
| rule-shot | 150.5 | 152.25 | +42 | N0404_1 There's just one rule. | the script's item begins with the line. The line starts two seconds after to leave, so that the printed rule has 2.35 s after its last word and not five |
| rule-line-1 | 152.8 | 153.833 | +24.8 | N0404_2 Don't ask what it means. | the printed words set on the frame the spoken words begin |
| rule-line-2 | 155.8 | 155.583 | -5.2 | N0404_3 Ask at how many curbs it would happen. | the printed words set on the frame the spoken words begin |
| listed | 160.5 | = | 0 | N0501_1 First, the price. | set with the start of the line |
| plate-in | 165 | 164.5 | -12 | N0502_1 How often is a sound car priced like that? | the plate is up 18 frames before the question it answers; the line starts later than the script so that the lot waits three seconds before the strike, not four and a half |
| plate-out | 172.5 | 172.167 | -8 | N0502_3 But with something wrong, it's more than half. | the plate carries the figures being spoken and stays 0.17 s past the line, as the script |
| blue-pulse | 188.5 | 187.083 | -34 | N0503_2 ... and eleven of them are sound. (the word eleven) | the pulse is on the frame the word begins |
| move-in | 196.5 | 196.958 | +11 | N0504_1 ... but luck is only eleven of these curbs. | the move begins 0.37 s after eleven of these curbs, as the script, and before the other twenty-six |
| counter-runs | 211.5 | 211.375 | -3 | N0602_1 ... ten thousand in all. (the word ten) | the counter begins to run on the frame ten thousand begins. The line starts 1.25 s after the pull-back, so the lamps have resolved when the number is said, and let them run falls on the lights letting go at 213.5 |
| alone-1-0 | 215.8 | 215.833 | +0.8 | N0602_2 ... and find their level. | the passage alone begins where the voice stops |
| alone-1-1 | 226 | = | 0 | N0603_1 You know more than you did, and you're less sure. | and ends where it begins again: ten seconds |
| cut-river-2 | 236 | 237.042 | +25 | N0702_2 Notice that, and ask anyway: / at how many curbs is there a folder like this one? | in the pause after the colon (237.0 to 237.35): the thought ends on the folder and the question is asked of the river, where the curbs are |
| figure-blue | 245 | 245.458 | +11 | N0703_2 Seven sound cars in ten have a folder like this, | jury, editor: the approach is the clock for the two figures. The blue opening's figure sets on Seven |
| figures-others | 245 | 249.125 | +99 | N0703_2 ... and of the others, only about one in three. | the three other figures set on of the others, 1.22 s before about one in three |
| figures-out | 254 | 252.042 | -47 | N0703_2 ... only about one in three. | the figures stay 0.23 s past the line that reads them, as the script |
| key-2 | 289.8 | 291.792 | +47.8 | between N0706 ... becomes forty-six. and N0707 Forty-six isn't enough to buy, | the keys touch in the middle of the pause, clear of both lines |
| warmth-0 | 290 | 292 | +48 | the key sound | the warmth answers the keys 0.2 s later, as the script |
| warmth-1 | 294 | 296 | +48 | the key sound | four seconds |
| declines | 291 | 293.625 | +63 | N0707_1 Forty-six isn't enough to buy, | the harmony declines to close as the line begins |
| readout-out | 296 | 297.458 | +35 | N0707_1 ... and it isn't enough to leave. | 46 is what the sentence is about: it stays until leave has been said, and goes in the breath before the uncomfortable place |
| card-laid-again | 307 | 307.375 | +9 | N0801_1 Then the small thing. | the card is heard alone: it is laid on the first frame after the line, and the next line waits 1.13 s for it |
| card-slide-again-0 | 311.5 | 311.875 | +9 | N0802_2 The seller would rather you didn't. | the same frames as S02: 4.5 s after the card is laid. Here it begins with its sentence (311.77) |
| card-slide-again-1 | 313.5 | 313.875 | +9 | N0802_2 | two seconds; the second shadow withdraws from here |
| level-3-0 | 341.5 | 338 | -84 | the edit (rulings 33c and 38; the newcomer's and the programmer's notes) / N0804_1 The seller is still friendly, and the folder is still full. | the third levelling begins with the line, one bar after the door has closed (script: two and a half): the decay has had 5.5 s since the blow |
| level-3-1 | 352.5 | 345.5 | -168 | the edit (rulings 33c and 38; the newcomer's and the programmer's notes) / N0805_1 But forty-six falls to eleven. (the word eleven) | three bars. The readout rides the edge down from 46 and arrives at 11 inside the word eleven (345.24 to 345.94): N0805 is placed for it |
| S09-starts | 357.5 | 352.5 | -120 | the edit (rulings 33c and 38; the newcomer's and the programmer's notes) | two bars earlier: the hold after the levelling is 7.0 s and N0806 is said over it; 11 stays on the edge until this line |
| camera-stops | 366 | 360 | -144 | the edit (rulings 33c and 38; the newcomer's and the programmer's notes) / N0902_1 Let your eyes adjust, | the camera has stopped half a second before Let your eyes adjust, as the script had it stop before that line |
| exposure-0 | 375 | 365 | -240 | the edit (rulings 33c and 38; the newcomer's and the programmer's notes) / N0902_1 ... because what's left is all there is. | FOUR BARS EARLIER. The dark from the door to the opening is 32.5 s (script: 42.5). The picture still answers 0.68 s after all there is |
| exposure-1 | 389 | 379 | -240 | the edit (rulings 33c and 38; the newcomer's and the programmer's notes) | four bars earlier: the opening keeps its fourteen seconds |
| voice-returns | 393 | 386 | -168 | N0903_1 You still can't say what's wrong. | the lit river has 7.0 s before a word (script: four): it is the best frame in the film. The orchestra holds its forte until here |
| one-half-in | 394.5 | 387.833 | -160 | N0903_2 A known fault is at forty-six, | the rule stands half a second before the sentence it measures |
| one-half-out | 407.5 | 398.375 | -219 | N0904_1 So ask each one: what would you do? | one second before the question, as the script; it has stood 1.91 s after name the fault |
| strands-shot | 408.5 | 399.333 | -220 | N0904_1 So ask each one: what would you do? | the script's item begins with the line |
| walk-away-1 | 413.5 | 402.5 | -264 | N0904_3 Walk away. (first) | the strand begins to turn on the frame the words begin: a bar line |
| walk-away-2 | 416.7 | 405 | -280.8 | N0904_5 Walk away. (second) | the strand begins to turn on the frame the words begin: one bar after the first (script: 3.2 s) |
| walk-away-3 | 419.9 | 407.5 | -297.6 | N0904_7 Walk away. (third) | the strand begins to turn on the frame the words begin: one bar after the second |
| white-current | 421.5 | 409 | -300 | the music (D major), after the third Walk away | FIVE WHOLE BARS EARLIER: four with the dark, one because the three Walk aways are a bar apart. The third strand has turned by 408.33; the white current follows 1.5 s after the third Walk away begins, as the script (419.9 to 421.5: 1.6 s) |
| bloom | 422.5 | 410 | -300 | the music, one second into D major | five whole bars earlier with the white current; still on a bar line, and still a second alone before N0905 |
| white-shot-ends | 430 | 417.5 | -300 | the music | five whole bars earlier: the white current's shot keeps its 8.5 s |
| eighty-nine-in | 427 | 413.875 | -315 | N0905_2 That's eighty-nine out of a hundred. (the word eighty-nine) | the figure is set 0.09 s before it is said, as the script: within two or three frames, never on the same one |
| eighty-nine-out | 434 | 420.875 | -315 | N0905_2, N0906_1 | held seven seconds, as the script; it goes as N0906 begins |
| S10-starts | 442.5 | 432.5 | -240 | the edit (rulings 33c and 38; the newcomer's and the programmer's notes) | four bars earlier with everything since the opening: the white water holds 7.37 s after what to do about it |
| keys-let-go | 449 | 437.5 | -276 | the edit (ruling 38; jury, editor and programmer) / N1001_1 So you hold out the keys. | jury, editor (ruling 40): the keys are let go on the heel of the word, half a second after it, not two seconds later |
| key-3 | 449.5 | 438 | -276 | the edit (ruling 38; jury, editor and programmer) | the keys reach the metal half a second after they are let go, as the script |
| cut-door-again | 452.5 | 440 | -300 | the edit (ruling 38; jury, editor and programmer) | one bar after the keys are let go: they lie 2.0 s, not three. The first warm picture in five and a half minutes has 3.0 s of its own before the voice; the two players enter on the cut |
| tiles-divide | 456.5 | 446.5 | -240 | N1002_2 This is what leaving costs. | the tiles divide on the frame the line ends, as before |
| tiles-stand | 461 | 451 | -240 | the edit (ruling 38; jury, editor and programmer) | 4.5 s after the first division, as the script |
| tiles-stop-0 | 467.5 | 457.5 | -240 | the edit (ruling 38; jury, editor and programmer) / N1003_2 In eleven of them, the car is good, and stays good. | the eighty-nine stop 0.43 s after stays good, as before the trim |
| tiles-stop-1 | 470 | 460 | -240 | the edit (ruling 38; jury, editor and programmer) | 2.5 s, as the script |
| tiles-held-1 | 473 | 463 | -240 | the edit (ruling 38; jury, editor and programmer) | three seconds in which nothing changes, as the script; the hold goes on seven more before the camera moves |
| push-0 | 473 | 470 | -72 | the edit (ruling 38; jury, editor and programmer) | THE HUNDRED WITH ELEVEN WARM HOLDS TEN SECONDS before any move (script: three). The years go on in all eleven for seven of them, at the size where eleven can be seen |
| push-ends | 486.5 | 477.5 | -216 | the edit (ruling 38; jury, editor and programmer) | the push is three bars (script: thirteen and a half seconds, which cropped the eleven to one before anyone had read them) |
| shadow-enters | 484 | 479 | -120 | the edit (ruling 38; jury, editor and programmer) / N1004_1 You were right to walk, and you may have walked away from a good car. | the shadow enters a second and a half after the push ends and is passing the one house when a good car is said (485.09) |
| pull-back-0 | 484 | 485.083 | +26 | the edit (ruling 38; jury, editor and programmer) / N1004_2 Both are true. | the camera begins to pull back as the first sentence ends; Both are true is said 1.36 s into the move, while one house is becoming a hundred |
| close-ends | 486.5 | 485.083 | -34 | the edit (ruling 38; jury, editor and programmer) | the one house is held 7.58 s before the pull-back |
| last-black | 555.5 | 557.5 | +48 | the edit (ruling 39; jury, editor) / N1104_1 About one time in nine, it's the car you hoped for. | the lamp's pool is held 2.9 s after the last line (script: 0.9). One black, not two |
| second-credit | 562.833 | 559.5 | -80 | the edit (ruling 39; jury, editor) | the roll is two lines 190 px apart and resumes whole |
| credits-out | 565.5 | 568.5 | +72 | the edit (ruling 39; jury, editor) | the roll resumes at the rate it halted at, 50 px a second, and needs eight seconds to finish; it rests one second |
| figure-0 | 566 | 568.5 | +60 | the edit (ruling 39; jury, editor) | one bar later: the credits take the page's time |
| figure-1 | 568.5 | 571 | +60 | the edit (ruling 39; jury, editor) | one bar later |
| figure-2 | 571 | 573.5 | +60 | the edit (ruling 39; jury, editor) | one bar later |
| figure-3 | 573.5 | 576 | +60 | the edit (ruling 39; jury, editor) | one bar later: the lines meet here, and are held one bar under It doesn't care what the question is |
| cases-0 | 583.5 | 578.5 | -120 | the edit (ruling 39; jury, editor) / N1201 A message from your bank. | TWO BARS EARLIER: the page (ten seconds of interface) is gone |
| delta-0 | 599.75 | 594.75 | -120 | the edit (ruling 39; jury, editor) | the delta stands 4.75 s (script: 1.25) |
| last-card-0 | 601 | 599.5 | -36 | the edit (ruling 39; jury, editor) | the last picture is held 5.5 s (script: 4) |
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
| S02 | shots | S02.1 | to 29 | to 29.667 | +16 | cut-panel |
| S02 | shots | S02.2b | from 31.3 to 33.7 | from 29.667 to 30.958 | -39.2, -65.8 | cut-cluster, cut-shadows |
| S02 | shots | S02.2c | from 33.7 to 35.5 | from 30.958 to 35 | -65.8, -12 | cut-shadows, cut-tag |
| S02 | picture | shadows-meet | 34.7 | 33 | -40.8 | shadows-meet |
| S02 | shots | S02.3 | from 35.5 to 43.5 | from 35 to 42.5 | -12, -24 | cut-tag, cut-folder |
| S02 | shots | S02.4 | from 43.5 to 52 | from 42.5 to 52.5 | -24, +12 | cut-folder, cut-card |
| S02 | shots | S02.5 | from 52 to 64.5 | from 52.5 to 62 | +12, -60 | cut-card, cut-keys |
| S02 | text | T01 | from 53 to 64.5 | from 53.5 to 62 | +12, -60 | card-laid, cut-keys |
| S02 | picture | card-laid | 53 | 53.5 | +12 | card-laid |
| S02 | sound | s-card-on-paper-1 | 53 | 53.5 | +12 | card-laid |
| S02 | picture | card-slides | from 57.5 to 59.5 | from 58 to 60 | +12, +12 | card-slide-0, card-slide-1 |
| S02 | shots | S02.6 | from 64.5 to 69 | from 62 to 66.5 | -60, -60 | cut-keys, cut-door |
| S02 | picture | keys-received | from 64.5 to 69 | from 62 to 66.5 | -60, -60 | cut-keys, cut-door |
| S02 | sound | s-key-1 | 67.5 | 65 | -60 | key-1 |
| S02 | shots | S02.7a | from 69 to 73 | from 66.5 to 70.5 | -60, -60 | cut-door, cut-rain |
| S02 | music | m-door-mf | 69 | 66.5 | -60 | cut-door |
| S02 | shots | S02.7b | from 73 to 76.5 | from 70.5 to 74 | -60, -60 | cut-rain, cut-years |
| S02 | sound | s-rain | from 73 to 76.5 | from 70.5 to 74 | -60, -60 | cut-rain, cut-years |
| S02 | shots | S02.7c | from 76.5 to 85.5 | from 74 to 83 | -60, -60 | cut-years, end-card |
| S02 | picture | season-1 | from 76.5 to 78.75 | from 74 to 76.25 | -60, -60 | cut-years |
| S02 | picture | season-2 | from 78.75 to 81 | from 76.25 to 78.5 | -60, -60 | cut-years |
| S02 | picture | season-3 | from 81 to 83.25 | from 78.5 to 80.75 | -60, -60 | cut-years |
| S02 | picture | season-4 | from 83.25 to 85.5 | from 80.75 to 83 | -60, -60 | end-card, cut-years |
| S02 | shots | S02.8 | from 85.5 | from 83 | -60 | end-card |
| S02 | text | T02 | from 85.5 | from 83 | -60 | end-card |
| S02 | picture | end-card | 85.5 | 83 | -60 | end-card |
| S02 | music | m-cadence | from 85.5 | from 83 | -60 | end-card |
| S02 | text | T03 | from 88.5 to 115 | from 86 to 107.5 | -60, -180 | credit-rises, type-off |
| S02 | picture | credit-rises | from 88.5 | from 86 | -60 | credit-rises |
| S03 | shots | S03.1 | to 92.5 | to 99.75 | +174 | counter-first |
| S03 | shots | S03.2 | from 92.5 to 94.5 | from 99.75 to 101 | +174, +156 | counter-first, counter-alone |
| S03 | text | T04 | from 92.5 to 115 | from 99.75 to 107.5 | +174, -180 | counter-first, type-off |
| S03 | picture | counter-first | from 92.5 to 94.5 | from 99.75 to 101 | +174, +156 | counter-first, counter-alone |
| S03 | shots | S03.3 | from 94.5 | from 101 | +156 | counter-alone |
| S03 | sound | s-room-tone-1 | to 105.3 | to 105.417 | +2.8 | zero-1 |
| S03 | sound | s-zero-1 | from 105.3 | from 105.417 | +2.8 | zero-1 |
| S04 | shots | S04.2 | to 128.5 | to 127.5 | -24 | lift-ends |
| S04 | text | T05 | from 128.5 | from 127.5 | -24 | lift-ends |
| S04 | picture | lift | to 128.5 | to 127.5 | -24 | lift-ends |
| S04 | picture | exposure-locks | 128.5 | 127.5 | -24 | lift-ends |
| S04 | shots | S04.3 | from 130.5 | from 128 | -60 | group-1 |
| S04 | text | T06a | from 130.5 to 150 | from 128 to 150.042 | -60, +1 | group-1, counts-go |
| S04 | text | T06e | from 130.5 to 142 | from 128 to 142.125 | -60, +3 | group-1, names-fade |
| S04 | picture | group-lights-blue | from 130.5 to 132.5 | from 128 to 130 | -60, -60 | group-1 |
| S04 | music | m-belief-chord-0 | from 130.5 | from 128 | -60 | group-1 |
| S04 | text | T06b | from 132.5 to 150 | from 134.5 to 150.042 | +48, +1 | group-2, counts-go |
| S04 | text | T06f | from 132.5 to 142 | from 134.5 to 142.125 | +48, +3 | group-2, names-fade |
| S04 | picture | group-lights-orange | from 132.5 to 134.5 | from 134.5 to 136.5 | +48, +48 | group-2 |
| S04 | music | m-section-orange | 132.5 | 134.5 | +48 | group-2 |
| S04 | text | T06c | from 134.5 to 150 | from 136.542 to 150.042 | +49, +1 | group-3, counts-go |
| S04 | text | T06g | from 134.5 to 142 | from 136.542 to 142.125 | +49, +3 | group-3, names-fade |
| S04 | picture | group-lights-green | from 134.5 to 136.5 | from 136.542 to 138.542 | +49, +49 | group-3 |
| S04 | music | m-section-green | 134.5 | 136.542 | +49 | group-3 |
| S04 | text | T06d | from 136.5 to 150 | from 137.625 to 150.042 | +27, +1 | group-4, counts-go |
| S04 | text | T06h | from 136.5 to 142 | from 137.625 to 142.125 | +27, +3 | group-4, names-fade |
| S04 | picture | group-lights-amber | from 136.5 to 138.5 | from 137.625 to 139.625 | +27, +27 | group-4, groups-end |
| S04 | music | m-section-amber | 136.5 | 137.625 | +27 | group-4 |
| S04 | picture | your-kerb | from 137.5 to 141.5 | from 139.625 to 141.625 | +51, +3 | your-kerb-in, your-kerb-out |
| S04 | picture | names-fade | 142 | 142.125 | +3 | names-fade |
| S04 | sound | s-stone-01 | 142.7 | 142.683 | -0.4 | stones-end |
| S04 | sound | s-stone-02 | 142.9 | 142.867 | -0.8 | stones-end |
| S04 | sound | s-stone-03 | 143.1 | 143.05 | -1.2 | stones-end |
| S04 | sound | s-stone-04 | 143.3 | 143.233 | -1.6 | stones-end |
| S04 | sound | s-stone-05 | 143.5 | 143.417 | -2 | stones-end |
| S04 | sound | s-stone-06 | 143.7 | 143.6 | -2.4 | stones-end |
| S04 | sound | s-stone-07 | 143.9 | 143.783 | -2.8 | stones-end |
| S04 | sound | s-stone-08 | 144.1 | 143.967 | -3.2 | stones-end |
| S04 | sound | s-stone-09 | 144.3 | 144.15 | -3.6 | stones-end |
| S04 | sound | s-stone-10 | 144.5 | 144.334 | -4 | stones-end |
| S04 | sound | s-stone-11 | 144.7 | 144.517 | -4.4 | stones-end |
| S04 | sound | s-stone-12 | 144.9 | 144.7 | -4.8 | stones-end |
| S04 | sound | s-stone-13 | 145.1 | 144.884 | -5.2 | stones-end |
| S04 | sound | s-stone-14 | 145.3 | 145.067 | -5.6 | stones-end |
| S04 | sound | s-stone-15 | 145.5 | 145.25 | -6 | stones-end |
| S04 | sound | s-stone-16 | 145.7 | 145.434 | -6.4 | stones-end |
| S04 | sound | s-stone-17 | 145.9 | 145.617 | -6.8 | stones-end |
| S04 | sound | s-stone-18 | 146.1 | 145.8 | -7.2 | stones-end |
| S04 | sound | s-stone-19 | 146.3 | 145.984 | -7.6 | stones-end |
| S04 | text | T07 | from 146.5 to 150 | from 146.167 to 152.167 | -8, +52 | stones-end, stones-tag-out |
| S04 | picture | stones-laid | to 146.5 | to 146.167 | -8 | stones-end |
| S04 | sound | s-stone-20 | 146.5 | 146.167 | -8 | stones-end |
| S04 | picture | counts-go | 150 | 150.042 | +1 | counts-go |
| S04 | shots | S04.4 | to 150.5 | to 152.25 | +42 | rule-shot |
| S04 | shots | S04.5 | from 150.5 | from 152.25 | +42 | rule-shot |
| S04 | text | T08a | from 152.8 | from 153.833 | +24.8 | rule-line-1 |
| S04 | text | T08b | from 155.8 | from 155.583 | -5.2 | rule-line-2 |
| S05 | text | T10a | from 165 to 172.5 | from 164.5 to 172.167 | -12, -8 | plate-in, plate-out |
| S05 | text | T10b | from 165 to 172.5 | from 164.5 to 172.167 | -12, -8 | plate-in, plate-out |
| S05 | picture | plate | from 165 to 172.5 | from 164.5 to 172.167 | -12, -8 | plate-in, plate-out |
| S05 | picture | blue-pulse | 188.5 | 187.083 | -34 | blue-pulse |
| S05 | shots | S05.5 | to 196.5 | to 196.958 | +11 | move-in |
| S05 | shots | S05.6 | from 196.5 | from 196.958 | +11 | move-in |
| S05 | picture | move-in-quarter | from 196.5 | from 196.958 | +11 | move-in |
| S05 | text | T11 | to 211.5 | to 211.375 | -3 | counter-runs |
| S06 | text | T12 | from 211.5 | from 211.375 | -3 | counter-runs |
| S06 | picture | counter-runs | from 211.5 to 212.25 | from 211.375 to 212.125 | -3, -3 | counter-runs |
| S06 | music | m-alone-1 | from 215.8 | from 215.833 | +0.8 | alone-1-0 |
| S07 | shots | S07.1 | to 236 | to 237.042 | +25 | cut-river-2 |
| S07 | shots | S07.2 | from 236 | from 237.042 | +25 | cut-river-2 |
| S07 | picture | folder-neutral | to 236 | to 237.042 | +25 | cut-river-2 |
| S07 | picture | gate-2-in-view | from 236 | from 237.042 | +25 | cut-river-2 |
| S07 | text | T13a | from 245 to 254 | from 245.458 to 252.042 | +11, -47 | figure-blue, figures-out |
| S07 | picture | gate-2-figures | from 245 to 254 | from 245.458 to 252.042 | +11, -47 | figure-blue, figures-out |
| S07 | text | T13b | from 245 to 254 | from 249.125 to 252.042 | +99, -47 | figures-others, figures-out |
| S07 | text | T13c | from 245 to 254 | from 249.125 to 252.042 | +99, -47 | figures-others, figures-out |
| S07 | text | T13d | from 245 to 254 | from 249.125 to 252.042 | +99, -47 | figures-others, figures-out |
| S07 | sound | s-key-2 | 289.8 | 291.792 | +47.8 | key-2 |
| S07 | picture | warmth-trace | from 290 to 294 | from 292 to 296 | +48, +48 | warmth-0, warmth-1 |
| S07 | music | m-declines | 291 | 293.625 | +63 | declines |
| S07 | text | T15 | to 296 | to 297.458 | +35 | readout-out |
| S07 | picture | readout-out | 296 | 297.458 | +35 | readout-out |
| S08 | sequences | S08 | from 305 to 357.5 | from 305 to 352.5 | -120 | S09-starts |
| S08 | sound | s-card-on-paper-2 | 307 | 307.375 | +9 | card-laid-again |
| S08 | picture | card-slides-again | from 311.5 to 313.5 | from 311.875 to 313.875 | +9, +9 | card-slide-again-0, card-slide-again-1 |
| S08 | picture | shadow-withdraws | from 313.5 | from 313.875 | +9 | card-slide-again-1 |
| S08 | shots | S08.5 | to 341.5 | to 338 | -84 | level-3-0 |
| S08 | shots | S08.6 | from 341.5 to 352.5 | from 338 to 345.5 | -84, -168 | level-3-0, level-3-1 |
| S08 | picture | level-3 | from 341.5 to 352.5 | from 338 to 345.5 | -84, -168 | level-3-0, level-3-1 |
| S08 | music | m-decay-3 | to 341.5 | to 338 | -84 | level-3-0 |
| S08 | music | m-three-players | from 341.5 to 357.5 | from 338 to 352.5 | -84, -120 | level-3-0, S09-starts |
| S08 | sound | s-ticking | to 341.5 | to 338 | -84 | level-3-0 |
| S08 | shots | S08.7 | from 352.5 to 357.5 | from 345.5 to 352.5 | -168, -120 | level-3-1, S09-starts |
| S09 | shots | S09.1 | from 357.5 to 375 | from 352.5 to 365 | -120, -240 | S09-starts, exposure-0 |
| S09 | music | m-belief-chord-pp | from 357.5 to 375 | from 352.5 to 365 | -120, -240 | S09-starts, exposure-0 |
| S09 | sequences | S09 | from 357.5 to 442.5 | from 352.5 to 432.5 | -120, -240 | S09-starts, S10-starts |
| S09 | picture | camera-stops | 366 | 360 | -144 | camera-stops |
| S09 | shots | S09.2 | from 375 to 389 | from 365 to 379 | -240, -240 | exposure-0, exposure-1 |
| S08 | text | T16 | to 375 | to 365 | -240 | exposure-0 |
| S09 | picture | exposure-opens | from 375 to 389 | from 365 to 379 | -240, -240 | exposure-0, exposure-1 |
| S09 | music | m-crescendo | from 375 to 389 | from 365 to 379 | -240, -240 | exposure-0, exposure-1 |
| S09 | sound | s-hiss-rises | from 375 to 389 | from 365 to 379 | -240, -240 | exposure-0, exposure-1 |
| S09 | shots | S09.3 | from 389 to 408.5 | from 379 to 399.333 | -240, -220 | exposure-1, strands-shot |
| S09 | music | m-forte-hold | from 389 to 393 | from 379 to 386 | -240, -168 | exposure-1, voice-returns |
| S09 | text | T17 | from 394.5 to 407.5 | from 387.833 to 398.375 | -160, -219 | one-half-in, one-half-out |
| S09 | picture | one-half-rule | from 394.5 to 407.5 | from 387.833 to 398.375 | -160, -219 | one-half-in, one-half-out |
| S09 | shots | S09.4 | from 408.5 to 421.5 | from 399.333 to 409 | -220, -300 | strands-shot, white-current |
| S09 | picture | walk-away-orange | from 413.5 to 414.333 | from 402.5 to 403.333 | -264, -264 | walk-away-1 |
| S09 | music | m-walk-away-orange | 413.5 | 402.5 | -264 | walk-away-1 |
| S09 | picture | walk-away-green | from 416.7 to 417.533 | from 405 to 405.833 | -280.8, -280.8 | walk-away-2 |
| S09 | music | m-walk-away-green | 416.7 | 405 | -280.8 | walk-away-2 |
| S09 | picture | walk-away-amber | from 419.9 to 420.733 | from 407.5 to 408.333 | -297.6, -297.6 | walk-away-3 |
| S09 | music | m-walk-away-amber | 419.9 | 407.5 | -297.6 | walk-away-3 |
| S09 | shots | S09.5 | from 421.5 to 430 | from 409 to 417.5 | -300, -300 | white-current, white-shot-ends |
| S09 | picture | white-current | from 421.5 to 430 | from 409 to 417.5 | -300, -300 | white-current, white-shot-ends |
| S09 | music | m-d-major | from 421.5 to 442.5 | from 409 to 432.5 | -300, -240 | white-current, S10-starts |
| S09 | music | m-one-string-line | from 421.5 | from 409 | -300 | white-current |
| S09 | picture | bloom-peak | 422.5 | 410 | -300 | bloom |
| S09 | text | T18 | from 427 to 434 | from 413.875 to 420.875 | -315, -315 | eighty-nine-in, eighty-nine-out |
| S09 | picture | eighty-nine | from 427 to 434 | from 413.875 to 420.875 | -315, -315 | eighty-nine-in, eighty-nine-out |
| S09 | shots | S09.6 | from 430 to 442.5 | from 417.5 to 432.5 | -300, -240 | white-shot-ends, S10-starts |
| S10 | shots | S10.1 | from 442.5 to 452.5 | from 432.5 to 440 | -240, -300 | S10-starts, cut-door-again |
| S10 | picture | keys-third | from 442.5 to 452.5 | from 432.5 to 440 | -240, -300 | S10-starts, cut-door-again |
| S10 | music | m-tail | from 442.5 to 452.5 | from 432.5 to 440 | -240, -300 | S10-starts, cut-door-again |
| S06 | sound | s-water | to 442.5 | to 432.5 | -240 | S10-starts |
| S10 | sequences | S10 | from 442.5 to 502.5 | from 432.5 to 502.5 | -240 | S10-starts |
| S10 | picture | keys-let-go | 449 | 437.5 | -276 | keys-let-go |
| S10 | sound | s-key-3 | 449.5 | 438 | -276 | key-3 |
| S10 | shots | S10.2 | from 452.5 to 461 | from 440 to 451 | -300, -240 | cut-door-again, tiles-stand |
| S10 | picture | door-full-frame | from 452.5 to 456.5 | from 440 to 446.5 | -300, -240 | cut-door-again, tiles-divide |
| S10 | music | m-two-players | from 452.5 to 470 | from 440 to 460 | -300, -240 | cut-door-again, tiles-stop-1 |
| S10 | picture | tiles-divide-4 | 456.5 | 446.5 | -240 | tiles-divide |
| S10 | picture | tiles-divide-25 | 458 | 448 | -240 | tiles-divide |
| S10 | picture | tiles-divide-100 | 459.5 | 449.5 | -240 | tiles-divide |
| S10 | picture | tiles-stand | from 461 to 467.5 | from 451 to 457.5 | -240, -240 | tiles-stand, tiles-stop-0 |
| S10 | shots | S10.3 | from 467.5 to 473 | from 457.5 to 470 | -240, -72 | tiles-stop-0, push-0 |
| S10 | picture | tiles-stop | from 467.5 to 470 | from 457.5 to 460 | -240, -240 | tiles-stop-0, tiles-stop-1 |
| S10 | picture | tiles-held | from 470 to 473 | from 460 to 463 | -240, -240 | tiles-stop-1, tiles-held-1 |
| S10 | music | m-players-stop | from 470 to 473 | from 460 to 463 | -240, -240 | tiles-stop-1, tiles-held-1 |
| S10 | picture | years-in-eleven | from 473 to 486.5 | from 463 to 477.5 | -240, -216 | tiles-held-1, push-ends |
| S10 | music | m-alone-years | from 473 to 486.5 | from 463 to 477.5 | -240, -216 | tiles-held-1, push-ends |
| S10 | shots | S10.4 | from 473 to 486.5 | from 470 to 485.083 | -72, -34 | push-0, close-ends |
| S10 | picture | shadow-walks | from 484 | from 479 | -120 | shadow-enters |
| S10 | sound | s-footsteps | from 484 | from 479 | -120 | shadow-enters |
| S10 | shots | S10.5 | from 484 | from 485.083 | +26 | pull-back-0 |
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
| S11 | shots | S11.6 | to 555.5 | to 557.5 | +48 | last-black |
| S11 | picture | one-pool | to 555.5 | to 557.5 | +48 | last-black |
| S12 | picture | last-black | 555.5 | 557.5 | +48 | last-black |
| S12 | text | T23 | from 562.833 to 565.5 | from 559.5 to 568.5 | -80, +72 | second-credit, credits-out |
| S12 | shots | S12.2 | to 566 | to 568.5 | +60 | figure-0 |
| S12 | shots | S12.3 | from 566 to 573.5 | from 568.5 to 578.5 | +60, +120 | figure-0, cases-0 |
| S12 | text | T22 | to 565.5 | to 568.5 | +72 | credits-out |
| S12 | text | T24 | from 566 to 573.5 | from 568.5 to 576 | +60, +60 | figure-0, figure-3 |
| S12 | picture | credit-finishes | to 565.5 | to 568.5 | +72 | credits-out |
| S12 | picture | figure-told | from 566 to 568.5 | from 568.5 to 571 | +60, +60 | figure-0, figure-1 |
| S12 | music | m-pizz | to 566 | to 568.5 | +60 | figure-0 |
| S12 | music | m-scherzo | from 566 to 573.5 | from 568.5 to 576 | +60, +60 | figure-0, figure-3 |
| S12 | picture | figure-gates-swap | from 568.5 to 571 | from 571 to 573.5 | +60, +60 | figure-1, figure-2 |
| S12 | picture | figure-other | from 571 to 573.5 | from 573.5 to 576 | +60, +60 | figure-2, figure-3 |
| S12 | shots | S12.5 | from 583.5 to 599.75 | from 578.5 to 594.75 | -120, -120 | cases-0, delta-0 |
| S12 | text | T26a | from 583.5 to 584.75 | from 578.5 to 579.75 | -120, -120 | cases-0 |
| S12 | text | T26b | from 583.5 to 584.75 | from 578.5 to 579.75 | -120, -120 | cases-0 |
| S12 | picture | case-01 | from 583.5 to 584.75 | from 578.5 to 579.75 | -120, -120 | cases-0 |
| S12 | music | m-variation-01 | from 583.5 to 584.75 | from 578.5 to 579.75 | -120, -120 | cases-0 |
| S12 | text | T27a | from 584.75 to 586 | from 579.75 to 581 | -120, -120 | cases-0 |
| S12 | text | T27b | from 584.75 to 586 | from 579.75 to 581 | -120, -120 | cases-0 |
| S12 | picture | case-02 | from 584.75 to 586 | from 579.75 to 581 | -120, -120 | cases-0 |
| S12 | music | m-variation-02 | from 584.75 to 586 | from 579.75 to 581 | -120, -120 | cases-0 |
| S12 | text | T28a | from 586 to 587.25 | from 581 to 582.25 | -120, -120 | cases-0 |
| S12 | text | T28b | from 586 to 587.25 | from 581 to 582.25 | -120, -120 | cases-0 |
| S12 | picture | case-03 | from 586 to 587.25 | from 581 to 582.25 | -120, -120 | cases-0 |
| S12 | music | m-variation-03 | from 586 to 587.25 | from 581 to 582.25 | -120, -120 | cases-0 |
| S12 | text | T29a | from 587.25 to 588.5 | from 582.25 to 583.5 | -120, -120 | cases-0 |
| S12 | text | T29b | from 587.25 to 588.5 | from 582.25 to 583.5 | -120, -120 | cases-0 |
| S12 | picture | case-04 | from 587.25 to 588.5 | from 582.25 to 583.5 | -120, -120 | cases-0 |
| S12 | music | m-variation-04 | from 587.25 to 588.5 | from 582.25 to 583.5 | -120, -120 | cases-0 |
| S12 | text | T30a | from 588.5 to 589.75 | from 583.5 to 584.75 | -120, -120 | cases-0 |
| S12 | text | T30b | from 588.5 to 589.75 | from 583.5 to 584.75 | -120, -120 | cases-0 |
| S12 | picture | case-05 | from 588.5 to 589.75 | from 583.5 to 584.75 | -120, -120 | cases-0 |
| S12 | music | m-variation-05 | from 588.5 to 589.75 | from 583.5 to 584.75 | -120, -120 | cases-0 |
| S12 | text | T31a | from 589.75 to 591 | from 584.75 to 586 | -120, -120 | cases-0 |
| S12 | text | T31b | from 589.75 to 591 | from 584.75 to 586 | -120, -120 | cases-0 |
| S12 | picture | case-06 | from 589.75 to 591 | from 584.75 to 586 | -120, -120 | cases-0 |
| S12 | music | m-variation-06 | from 589.75 to 591 | from 584.75 to 586 | -120, -120 | cases-0 |
| S12 | text | T32a | from 591 to 592.25 | from 586 to 587.25 | -120, -120 | cases-0 |
| S12 | text | T32b | from 591 to 592.25 | from 586 to 587.25 | -120, -120 | cases-0 |
| S12 | picture | case-07 | from 591 to 592.25 | from 586 to 587.25 | -120, -120 | cases-0 |
| S12 | music | m-variation-07 | from 591 to 592.25 | from 586 to 587.25 | -120, -120 | cases-0 |
| S12 | text | T33a | from 592.25 to 593.5 | from 587.25 to 588.5 | -120, -120 | cases-0 |
| S12 | text | T33b | from 592.25 to 593.5 | from 587.25 to 588.5 | -120, -120 | cases-0 |
| S12 | picture | case-08 | from 592.25 to 593.5 | from 587.25 to 588.5 | -120, -120 | cases-0 |
| S12 | music | m-variation-08 | from 592.25 to 593.5 | from 587.25 to 588.5 | -120, -120 | cases-0 |
| S12 | text | T34a | from 593.5 to 594.75 | from 588.5 to 589.75 | -120, -120 | cases-0 |
| S12 | text | T34b | from 593.5 to 594.75 | from 588.5 to 589.75 | -120, -120 | cases-0 |
| S12 | picture | case-09 | from 593.5 to 594.75 | from 588.5 to 589.75 | -120, -120 | cases-0 |
| S12 | music | m-variation-09 | from 593.5 to 594.75 | from 588.5 to 589.75 | -120, -120 | cases-0 |
| S12 | text | T35a | from 594.75 to 596 | from 589.75 to 591 | -120, -120 | cases-0 |
| S12 | text | T35b | from 594.75 to 596 | from 589.75 to 591 | -120, -120 | cases-0 |
| S12 | picture | case-10 | from 594.75 to 596 | from 589.75 to 591 | -120, -120 | cases-0 |
| S12 | music | m-variation-10 | from 594.75 to 596 | from 589.75 to 591 | -120, -120 | cases-0 |
| S12 | text | T36a | from 596 to 597.25 | from 591 to 592.25 | -120, -120 | cases-0 |
| S12 | text | T36b | from 596 to 597.25 | from 591 to 592.25 | -120, -120 | cases-0 |
| S12 | picture | case-11 | from 596 to 597.25 | from 591 to 592.25 | -120, -120 | cases-0 |
| S12 | music | m-variation-11 | from 596 to 597.25 | from 591 to 592.25 | -120, -120 | cases-0 |
| S12 | text | T37a | from 597.25 to 598.5 | from 592.25 to 593.5 | -120, -120 | cases-0 |
| S12 | text | T37b | from 597.25 to 598.5 | from 592.25 to 593.5 | -120, -120 | cases-0 |
| S12 | picture | case-12 | from 597.25 to 598.5 | from 592.25 to 593.5 | -120, -120 | cases-0 |
| S12 | music | m-variation-12 | from 597.25 to 598.5 | from 592.25 to 593.5 | -120, -120 | cases-0 |
| S12 | text | T38a | from 598.5 to 599.75 | from 593.5 to 594.75 | -120, -120 | delta-0, cases-0 |
| S12 | text | T38b | from 598.5 to 599.75 | from 593.5 to 594.75 | -120, -120 | delta-0, cases-0 |
| S12 | picture | case-13 | from 598.5 to 599.75 | from 593.5 to 594.75 | -120, -120 | delta-0, cases-0 |
| S12 | music | m-variation-13 | from 598.5 to 599.75 | from 593.5 to 594.75 | -120, -120 | delta-0, cases-0 |
| S12 | shots | S12.6 | from 599.75 to 601 | from 594.75 to 599.5 | -120, -36 | delta-0, last-card-0 |
| S12 | picture | delta | from 599.75 to 601 | from 594.75 to 599.5 | -120, -36 | delta-0, last-card-0 |
| S12 | shots | S12.7 | from 601 | from 599.5 | -36 | last-card-0 |
| S12 | text | T39 | from 601 | from 599.5 | -36 | last-card-0 |
| S12 | text | T40 | from 601 | from 599.5 | -36 | last-card-0 |
| S12 | picture | last-card | from 601 | from 599.5 | -36 | last-card-0 |
| S12 | music | m-final-chord | from 601 | from 599.5 | -36 | last-card-0 |

## 3. The narration

Every line: where the script planned it, where the editor placed it, and how long the silence after it is. Cued pieces are listed under their line. All 53 lines and 103 sentences are in `events.json` under `narration`, each with `script: { t0, t1 }`.

| Line | Script start | Placed start | Moved | Placed end | Silence after | Words |
|---|---|---|---|---|---|---|
| N0101 | 8 | = |  | 9.69 | 7.31 | You've found the car. |
| N0102 | 16 | 17 | +1 | 18.12 | 5.38 | Look at it. |
| N0201 | 23.5 | = |  | 27.045 | 1.955 | You've already decided. You only came to make sure. |
| N0202 | 29.5 | 29 | -0.5 | 32.62 | 3.38 | It's clean, the miles are low, and the seller's friendly. |
| N0203 | 36.5 | 36 | -0.5 | 39.855 | 3.645 | And it's priced fifteen percent under the others, so you're in luck. |
| N0204 | 44.5 | 43.5 | -1 | 49.925 | 3.075 | There's even a folder, with every service and every receipt in order. Somebody cared for this car. |
| N0205 | 52.5 | 53 | +0.5 | 61.295 | 1.205 | You ask if you can take it to your own mechanic. The seller would rather you didn't. But they say it kindly, and it's a small thing. |
| N0206 | 65 | 62.5 | -2.5 | 64.24 | 1.21 | So you take the keys. |
| N0207 | 68.8 | 65.45 | -3.35 | 76.625 | 3.375 | You drive home. You park it outside your door. You drive it to work in the rain. And you keep it for years. |
| N0207_c3 |  | 71.04 |  | 72.775 |  | You drive it to work in the rain. |
| N0207_c4 |  | 75.04 |  | 76.625 |  | And you keep it for years. |
| N0208 | 82.5 | 80 | -2.5 | 82.15 | 14.35 | It feels like a good car. |
| N0301 | 97 | 96.5 | -0.5 | 99.33 | 1.67 | But in that telling there's only one car. |
| N0302 | 101.2 | 101 | -0.2 | 105.385 | 7.115 | Would you have bought it? Keep your answer. |
| N0302_c2 |  | 104.2 |  | 105.385 |  | Keep your answer. |
| N0303 | 111 | 112.5 | +1.5 | 114.385 | 5.865 | Now go back to the curb. |
| N0401 | 120 | 120.25 | +0.25 | 128.02 | 0.48 | From here, this car is one of a hundred you can't tell apart: the same paint, the same miles, the same friendly seller. |
| N0402 | 130 | 128.5 | -1.5 | 141.845 | 0.655 | Fifty-five of them are sound cars at a fair price, and the rest have something wrong: a fault the seller knows about, hidden damage, or something else. You're at one of these curbs, and you don't know which. |
| N0403 | 143 | 142.5 | -0.5 | 151.74 | 0.51 | Before anything happens, decide how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. That's the line of stones. |
| N0404 | 153 | 152.25 | -0.75 | 157.65 | 2.85 | There's just one rule. Don't ask what it means. Ask at how many curbs it would happen. |
| N0501 | 160.5 | = |  | 161.905 | 3.345 | First, the price. |
| N0502 | 164.5 | 165.25 | +0.75 | 171.975 | 9.525 | How often is a sound car priced like that? One in five. But with something wrong, it's more than half. |
| N0503 | 181.5 | = |  | 190.765 | 2.235 | So sixty-three go dark, and you're not at any of those. Thirty-seven are left, and eleven of them are sound. That's about thirty out of a hundred. |
| N0504 | 192 | 193 | +1 | 199.525 | 3.475 | You called it luck, but luck is only eleven of these curbs. The other twenty-six have this price too. |
| N0601 | 203 | = |  | 206.795 | 0.955 | One lamp isn't quite out: the counts don't come out even. |
| N0602 | 208 | 207.75 | -0.25 | 215.82 | 10.18 | So step back, until each lamp is a hundred lights, ten thousand in all. Then let them run downhill and find their level. |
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
| N0803 | 317 | 317.5 | +0.5 | 324.59 | 13.41 | Be fair: the seller of a sound car can say that. Eight out of a hundred do, but with something wrong it's about half. |
| N0804 | 341.5 | 338 | -3.5 | 341.63 | 1.87 | The seller is still friendly, and the folder is still full. |
| N0805 | 347.5 | 343.5 | -4 | 345.94 | 1.06 | But forty-six falls to eleven. |
| N0806 | 351 | 347 | -4 | 351.87 | 1.13 | It was the shortest moment of the day, and it moved you further than anything else. |
| N0901 | 358.5 | 353 | -5.5 | 358.805 | 1.695 | Almost all of it is dark now. But the dark isn't a warning, it's just what didn't happen. |
| N0902 | 369.5 | 360.5 | -9 | 364.32 | 21.68 | Let your eyes adjust, because what's left is all there is. |
| N0903 | 393 | 386 | -7 | 396.445 | 2.91 | You still can't say what's wrong. A known fault is at forty-six, right where the sound car stood. That wasn't enough to buy, and it isn't enough to name the fault. |
| N0904 | 408.5 | 399.355 | -9.145 | 408.32 | 2.68 | So ask each one: what would you do? A known fault. Walk away. Hidden damage. Walk away. Something else. Walk away. |
| N0904_c4 |  | 404.145 |  | 405 |  | Hidden damage. |
| N0904_c6 |  | 406.7 |  | 407.5 |  | Something else. |
| N0905 | 423.5 | 411 | -12.5 | 415.48 | 5.52 | Three problems, but one thing to do. That's eighty-nine out of a hundred. |
| N0906 | 430.5 | 421 | -9.5 | 425.135 | 9.865 | You don't know what's wrong with this car. But you know what to do about it. |
| N1001 | 445 | 435 | -10 | 437.005 | 5.995 | So you hold out the keys. |
| N1002 | 452.5 | 443 | -9.5 | 446.5 | 2.75 | You kept an answer. This is what leaving costs. |
| N1003 | 458.5 | 449.25 | -9.25 | 457.075 | 24.425 | Here are a hundred afternoons that went exactly like this one. In eleven of them, the car is good, and stays good. |
| N1004 | 486.5 | 481.5 | -5 | 487.675 | 6.825 | You were right to walk, and you may have walked away from a good car. Both are true. |
| N1004_c2 |  | 486.44 |  | 487.675 |  | Both are true. |
| N1005 | 498 | 494.5 | -3.5 | 497.52 | 7.98 | You'll never find out which afternoon this was. |
| N1101 | 505 | 505.5 | +0.5 | 515.78 | 3.97 | A detective in a story once said: when you have eliminated the impossible, whatever remains, however improbable, must be the truth. |
| N1101_c2 |  | 508.75 |  | 510.925 |  | when you have eliminated the impossible, |
| N1101_c3 |  | 511.5 |  | 512.99 |  | whatever remains, |
| N1102 | 519.5 | 519.75 | +0.25 | 529.49 | 10.26 | But none of the four was ever ruled out. Each lost lights, and none lost them all. So what remains isn't the truth. It's enough to act on. |
| N1103 | 539 | 539.75 | +0.75 | 543.28 | 7.72 | You came to make sure. You leave knowing how sure you are. |
| N1104 | 551 | = |  | 554.6 | 21.65 | About one time in nine, it's the car you hoped for. |
| N1201 | 580 | 576.25 | -3.75 | 590.405 | 14.595 | It doesn't care what the question is. A message from your bank. A test result. A friend who has gone quiet. |
| N1201_c2 |  | 578.58 |  | 579.92 |  | A message from your bank. |
| N1201_c3 |  | 581.08 |  | 582.17 |  | A test result. |
| N1201_c4 |  | 588.58 |  | 590.405 |  | A friend who has gone quiet. |

## 4. Every silence of three seconds or more, and what fills it

From the end of one piece of voice to the start of the next. The build fails if a silence of three seconds or more is not
named in the generator's `FILL` table. wordless: a passage the script gives to the picture and the orchestra. held: a pause
the script holds. beat: the picture does one thing and the voice waits for it.

| Sequence | From | To | Seconds | Kind | Filled by |
|---|---|---|---|---|---|
| S01 | 0 | 8 | 8 | wordless | black, then Shot K's first use; the voice enters half a second after the live shot takes over |
| S01 | 9.69 | 17 | 7.31 | held | the seven seconds that belong to the car; the viola begins Theme Q at 11.0 |
| S01 | 18.12 | 23.5 | 5.38 | wordless | the look: the camera drifts in under the viola's line; at 21.75 the dusk opens toward paper white and the drawing is found beneath it, the car last, on the next words |
| S02 | 32.62 | 36 | 3.38 | beat | the second shadow stops, the arms meet at 33.0 and are held; then the cut to the tag, which turns for a second |
| S02 | 39.855 | 43.5 | 3.645 | beat | the tag turns in front of the row of other tags; the cut; the folder falls, lands and settles |
| S02 | 49.925 | 53 | 3.075 | beat | the pages turn on their own; the cut to the card half a second before the line |
| S02 | 76.625 | 80 | 3.375 | wordless | the years: snow light, blossom, the long evening begins |
| S02 | 82.15 | 96.5 | 14.35 | wordless | The End sets and stands three seconds; the credits roll four seconds; THE FILM STOPS at 90.0 with the second line cut off by the frame's edge, and nothing moves or sounds for six and a half seconds |
| S03 | 105.385 | 112.5 | 7.115 | wordless | a second and a half of digital zero, then the rewind: five and a half seconds of the first telling running backwards before the voice names where it is going |
| S03 | 114.385 | 120.25 | 5.865 | wordless | Shot K, second use, on the viola's last D; then the first frames of the lift |
| S05 | 161.905 | 165.25 | 3.345 | beat | LISTED 15% UNDER on the turning tag; the cut back to the lot; the plate sets |
| S05 | 171.975 | 181.5 | 9.525 | wordless | the plate goes, the lot waits three seconds, THE STRIKE, and the five seconds after it |
| S05 | 199.525 | 203 | 3.475 | beat | the approach to the lamp at a quarter (it began under the line, at 196.96): the camera comes down out of the crane position and arrives close on it at the sequence line |
| S06 | 215.82 | 226 | 10.18 | wordless | the lights run downhill and the water levels: clarinet and flute |
| S07 | 251.79 | 260.5 | 8.71 | wordless | the figures go; the last two seconds of the approach; the water meets THE FOLDER GATE: harp chord and one timpani stroke; the camera passes through |
| S07 | 273.88 | 287 | 13.12 | wordless | the water levels, thirty to forty-six on the readout: Theme Q in the major, alone with the picture |
| S07 | 289.975 | 293.63 | 3.655 | beat | the keys touch once, unseen, at 291.79, and the grade takes back a trace of warmth |
| S07 | 301.15 | 305.5 | 4.35 | wordless | Shot K, third use, over a held chord; it arrived on: and you stand there |
| S08 | 313.5 | 317.5 | 4 | beat | the film stays on the card: the slide ends, and the second shadow shortens and withdraws; the cut to the river with the door far ahead |
| S08 | 324.59 | 338 | 13.41 | wordless | the last three seconds of music; two bars of digital zero in which the door grows at the rate it has kept since 317.0; THE DOOR; one bar of its decay with the thread through the slit |
| S09 | 364.32 | 386 | 21.68 | wordless | THE EXPOSURE OPENS, and seven seconds of the lit river at forte |
| S09 | 415.48 | 421 | 5.52 | held | the verdict's full stop: white water, 89 at the stones for these five seconds, Theme R in the major; the figure goes as the voice returns |
| S09 | 425.135 | 435 | 9.865 | wordless | white water and a blue thread; the cut to the keys, which hang for two and a half seconds before the line |
| S10 | 437.005 | 443 | 5.995 | wordless | the keys are let go half a second after the word, touch the metal (key sound 3), the tag turns once and lies flat; the cut to the warm door, which has three seconds and the two players before the voice |
| S10 | 457.075 | 481.5 | 24.425 | wordless | the eighty-nine stop; THE HUNDRED WITH ELEVEN WARM, held ten seconds (three still; the years begin in all eleven; one stopped tile opens for two seconds); the push into one house; the shadow enters |
| S10 | 487.675 | 494.5 | 6.825 | wordless | the pull-back: one house becomes a hundred again, eleven warm, while the shadow keeps walking; two seconds on the whole wall before the last line |
| S10 | 497.52 | 505.5 | 7.98 | wordless | the shadow crosses the rest of the wall; its last step leaves the frame at 502.2; black and room tone |
| S11 | 515.78 | 519.75 | 3.97 | beat | the sentence stands whole; its attribution sets at 516.79 |
| S11 | 529.49 | 539.75 | 10.26 | wordless | two words left lit; the title and Theme Q complete; Shot K's last use arrives |
| S11 | 543.28 | 551 | 7.72 | wordless | dusk goes to night; one lamp's pool is left |
| S11 | 554.6 | 576.25 | 21.65 | wordless | the lamp's pool, held three seconds; black; the roll resumes and comes to rest; the silent figure, until its two lines meet |
| S12 | 582.17 | 588.58 | 6.41 | wordless | cases 04 to 08 of the thirteen, a cut every 1.25 s, the chaconne adding a desk at each |
| S12 | 590.405 | 605 | 14.595 | wordless | cases 10 to 13; the delta, held; the last picture, held |

33 silences, 282.16 s in all: 23 wordless (240.79 s), 2 held (12.83 s), 8 beat (28.55 s). The longest beat is 4 s.

## 5. The held silences

| Silence | Script | Locked | What gave way |
|---|---|---|---|
| The end card, halted, before a word | 4.5 s | 6.5 s | The sentence That's how the day felt, which is cut. |
| After Would you have bought it | 0.7 s | 1.98 s | Nothing: the lines are shorter, and the time went to the question. |
| After Keep your answer (digital zero) | 105.3 to 107.0, 1.7 s | 105.417 to 107.0, 1.583 s | Nothing. |
| The lot waits before the strike | 172.5 to 175.5, 3 s | 172.167 to 175.5, 3.33 s | Nothing: N0502 starts 0.75 s later than the script so that the wait is three seconds and not 4.11. |
| After the strike | 176.333 to 181.5, 5.17 s | the same | Nothing. It is protected. |
| Two bars before the door (digital zero) | 327.5 to 332.5, 5 s | the same | Nothing: N0803 ends at 324.59, 2.91 s before it. |
| After the door | 335.5 to 341.5, 6 s | 335.5 to 338, 2.5 s | One bar and a half, to the hundred endings: the blow has 5.5 s before a word. |
| The dark, from the door's blow to the opening | 332.5 to 375.0, 42.5 s | 332.5 to 365, 32.5 s | Four bars, to the hundred endings. |
| After the eighty-nine stop | 470.0 to 473.0, 3 s | 460 to 470, 10.0 s before the camera moves | Nothing: it is what the four bars were taken for. |
| The lamp's pool after the last line | 0.9 s | 2.9 s | The second black. |
| Before Both are true | 0.8 s | 1.36 s | Nothing. |
| After Both are true | 3.27 s | 6.82 s | Nothing. |

## 6. What stayed, and why

| What | Where | Why it did not move |
|---|---|---|
| Sequence starts | ten of twelve | on the bar grid, as ruled. S09 and S10 start four bars earlier (the dark), S10 is four bars longer |
| Shot K | 2.5, 115.0, 300.0, 538.5 | four uses of 120 frames, at the same frames as before. The third arrives in the comma before: and you stand there (N0707 is placed for it, at 293.63) |
| The strike and the two gates | 175.5, 254.5, 332.5 | cued to the music: Theme R closes onto them. The approaches arrive on them |
| The five seconds after the strike | 176.333 to 181.5 | whole: N0503 stays at 181.5 |
| The two bars of digital zero | 327.5 to 332.5 | whole: N0803 ends at 324.59, 2.91 s before them. Ruling 40 fills them with the door's approach, not with sound |
| The first two levellings | 220.5 to 227.5, 275.0 to 286.0 | cued to the music and the bar grid |
| The opening of the exposure | 365 to 379 | fourteen seconds from a bar line, as the script; four bars earlier |
| The lights let go | 213.5 | on: let them run (N0602 is placed for it) |
| The stones' first click and Theme R | 142.5 | N0403 starts with them, as the script, although S04 now carries 8.4 s more speech |
| The three Walk aways, the white current, the bloom | 402.5, 405, 407.5; 409; 410 | exactly ten seconds earlier than in draft 2, on bar lines: the best-cut passage in the film is not touched |
| The tiles' rhythm | 446.5, 448, 449.5; 457.5 to 460 | as in draft 2, ten seconds earlier; N1002 ends on the frame they first divide, and N1003 ends 0.43 s before the eighty-nine stop |
| The title, the last Shot K, the night | 532.0, 538.5, 543.5 | the music's; N1102 ends 2.51 s before the title forms |
| The thirteen cases | 578.5 and every 1.25 s | on the half-bar; each spoken example is placed two frames after the cut to its case |

## 7. What the lock could not make true

Nothing.

## 8. Every hard cut against the words (on the record; nothing here needs a ruling)

- S02.2b at 29.667 is inside N0202_1, between two words (clean ends 29.54, the begins 29.76; the voice does not stop there): It's clean, the miles are low, and the seller's friendly..
- S02.2c at 30.958 is inside N0202_1, in a pause the voice makes: It's clean, the miles are low, and the seller's friendly..
- S07.2 at 237.042 is inside N0702_2, in a pause the voice makes: Notice that, and ask anyway: at how many curbs is there a folder like this one?.
- S07.7 at 300 is inside N0707_2, between two words (stand ends 299.87, and begins 300.09; the voice does not stop there): It's an uncomfortable place to stand, and you stand there..
- N0207_2 begins 1.1 frames after the cut S02.7a at 66.5 (the editing bible asks for 12): meant. You drive home. is said over the keys, and this sentence lands on the door with the music's mezzo forte.
- N1201_2 begins 1.9 frames after the cut S12.5 at 578.5 (the editing bible asks for 12): meant. Each spoken example lands two frames after the cut to its case.

## 9. Reading time of the type, after the lock

Strings held for less than 1.5 s and 0.3 s a word (the counter and the readout are not read once and are left out; the thirteen case names are a metric montage of 1.25 s by the script).

| String | Words | Held, s | Needs, s | Script held, s |
|---|---|---|---|---|
| none | | | | |

## 10. Added and removed by the rulings after draft 2

Added (each carries `src: "edit"`, its ruling and its reason in `events.json`):

| Sequence | List | Event | From | To | Ruling | What |
|---|---|---|---|---|---|---|
| S02 | text | T03b | 89.875 | 107.5 | 39 | DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE |
| S05 | text | T41 | 189.458 | 196.958 | 33 | 30 |
| S08 | text | T42 | 338 | 352.5 | 33 | 46 |
| S09 | text | T43a | 401.625 | 409 | 33 | A known fault |
| S09 | text | T43b | 404.125 | 409 | 33 | Hidden damage |
| S09 | text | T43c | 406.667 | 409 | 33 | Something else |
| S01 | picture | hand-over | 21.75 | 23.75 | 36 | THE HAND-OVER, one idea: the dusk exposure opens toward paper white and the drawing is found beneath it, its shapes registered to Shot K's (lamp post, car, kerb line stay where they are). No bands, no thresholds |
| S02 | picture | car-turns | 23.5 |  | 36 | the car, the last shape to turn, becomes the drawn car on You've |
| S04 | picture | stones-pointed-at | 150.125 | 152.167 | 33 | That's the line of stones: the stones stand complete and alone on the lot, with their tag; nothing new arrives |
| S05 | picture | plate-sound | 168.25 |  | 40 | the blue figure of the plate, .20, is lit on One in five |
| S05 | picture | plate-others | 171.042 |  | 40 | the three other figures of the plate are lit on more than half |
| S05 | picture | thirty | 189.458 | 196.958 | 33 | the figure 30 stands at the blue group: eleven of thirty-seven |
| S07 | picture | count-against-share | 271.375 | 275 | 33 | COUNT AGAINST SHARE, on its sentence: the frame has thinned to 1,670 lights of 3,725, and the camera rises so that the blue strand's width across the marked near row can be read; the levelling that widens it begins at 275.0 |
| S10 | picture | hundred-held | 460 | 470 | 38 | THE HUNDRED WITH ELEVEN WARM, held with no camera move: the image the film leaves |
| S10 | picture | tile-opens | 465.5 | 467.5 | 38 | ONE STOPPED TILE OPENS for two seconds and shows what was spared, then goes back to its coal |
| S10 | picture | push-in | 470 | 477.5 | 38 | the camera pushes from the wall toward one warm tile, left of centre, until it nearly fills the frame |
| S10 | picture | one-house | 477.5 | 485.083 | 38 | one house, close: the years go on in it; the long shadow enters from the right and passes it |
| S10 | picture | pull-back-out | 485.083 | 492.5 | 38 | the camera pulls back from the one house until all hundred stand again, eleven warm; the shadow keeps its stride across the foot of the frame |
| S10 | picture | all-hundred | 492.5 | 502.5 | 38 | all hundred, eleven warm, no camera move; the shadow crosses the foot of the whole wall and its last step leaves at 502.2 |
| S12 | picture | figure-held | 576 | 578.5 | 39 | the two lines, met, are held one bar: It doesn't care what the question is |
| S12 | music | m-figure-held | 576 | 578.5 | 39 | the D on which the lines met, held one bar under the voice; the chaconne begins on the cut to the first case |
| S12 | music | m-delta | 594.75 | 599.5 | 39 | under the delta: the chaconne's ground once more, all thirteen colours together, slowing into the final chord |

Removed:

| List | Event | Script | Why |
|---|---|---|---|
| shots | S02.2a | 29 to 31.3 | the door panel: N0202 is one sentence of 3.6 s and holds two inserts, not three (round 2) |
| shots | S11.7 | 555.5 to 557.5 | the second black: the lamp's pool is held to 557.5 and one black follows (jury, editor; ruling 39) |
| shots | S12.4 | 573.5 to 583.5 | the page: no interface footage (ruling 39) |
| text | T25 | 573.5 to 583.5 | the page's tag, with the page |
| picture | page | 573.5 to 583.5 | the page |
| music | m-page | 573.5 to 583.5 | the page's cue: its four bars went to the credit roll, the held figure, the delta and the last picture |

## 11. The approaches (ruling 32: the approach is the clock)

**approach-quarter-lamp**: the lamp at a quarter (lamp 36, green group). First seen 196.958, reached 202.5 (5.542 s). the camera leaves the crane position and comes down toward the green group at one rate, arriving close on the quarter lamp on the sequence line.

| At | Seconds to go | Distance left | Size against first sight | What |
|---|---|---|---|---|
| 199.525 | 2.975 | 54% | 1.9 times | the voice stops; the lamp is already the centre of the frame |

**approach-weir**: the paper weir (gate 2), a thing with height, a lit face and a shadow. First seen 237.042, reached 254.5 (17.458 s). first seen far downstream on the cut from the folder, small and in haze; the camera closes on it at one rate, with no ease, until the leading lights meet its face.

| At | Seconds to go | Distance left | Size against first sight | What |
|---|---|---|---|---|
| 245.458 | 9.042 | 52% | 1.9 times | the blue opening's figure sets, on Seven |
| 249.125 | 5.375 | 31% | 3.2 times | the three other figures set, on of the others |
| 251.79 | 2.71 | 16% | 6.4 times | the voice stops |
| 252.042 | 2.458 | 14% | 7.1 times | the figures go |

**approach-door**: the workshop door (gate 3), a wall of dark steel with one slit. First seen 317, reached 332.5 (15.5 s). first seen far downstream on the cut from the card; the camera closes on it at one rate through the line, the last of the music, and the two bars of digital zero, in which it is the only thing that moves.

| At | Seconds to go | Distance left | Size against first sight | What |
|---|---|---|---|---|
| 324.59 | 7.91 | 51% | 2 times | the voice stops |
| 327.5 | 5 | 32% | 3.1 times | the music stops on its dominant: digital zero begins |
| 330 | 2.5 | 16% | 6.2 times | the second bar of silence begins |
| 331.5 | 1 | 7% | 15.5 times | the last second: the door is taller than the frame |

The camera of every shot from S04.2 to S09.2 is in `events.json` under `shots[].camera` and, in prose, in `src/edit/EDIT_NOTES.md` (Round 3 shot plan).

## 12. For the other departments

- **The book (kerbA, kerbB, kerbC, credits).** The hand-over is 21.75 to 23.75 and the car turns at 23.5. S02's cuts are 29.667, 30.958, 35, 42.5, 52.5, 62, 66.5, 70.5, 74, 83: the last five are one bar earlier. The card's shot is 9.5 s in S02 (cut during the drift) and still twelve in S08. The roll: first line from y 1100 at 86 at 50 px a second (of 1080) to y 900 at 90.0; second line 190 px under it, cut off by the frame's edge at the halt; both go at 107.5. The counter is at 99.75. S10: keys 432.5, let go 437.5, door 440, divisions from 446.5, stop 457.5 to 460, years in eleven from 463, a stopped tile opens 465.5 to 467.5, push 470 to 477.5, shadow enters 479, pull-back 485.083 to 492.5, all hundred to 502.5. S12: black to 559.5, roll to 568.5 (at rest from 567.5), figure 568.5 to 578.5 (lines meet 576), cases from 578.5, delta 594.75, last picture 599.5. The page is not in the film. The case names are still the page's: ruling 39 asks for plain words, and `CASES` in `truth/events.build.mjs` is where they go.
- **The lot and the river.** The shot plan is section 11 and `shots[].camera`. The groups light at 128, 134.5, 136.542, 137.625 (each kind of wrong on its name), the lift ends at 127.5, the figure 30 sets at 189.458. The third levelling is 338 to 345.5 with the readout 46 to 11; the camera stops by 360; the exposure opens 365 to 379; every time from there to 432.5 is ten seconds earlier than in draft 2. `src/timeline.d/river.json` and `src/river/check.mjs` type times that moved.
- **Music.** Four bars are out between 338 and 365 (the decay after the door is one bar; the three players have 14.5 s; the belief chord pianissimo 12.5 s) and four are added in S10 (the two players alone from 463 to 477.5, and on under the voice to 502.5). In S02 everything from the keys to the cadence is one bar earlier and the cadence runs seven seconds (83 to 90.0). In S04 the three sections enter on the three names (134.5, 136.542, 137.625). The two players enter on the cut to the warm door, 440. S12: pizzicato 9.0 s, the scherzo from 568.5, its D held one bar from 576, the chaconne from 578.5, the delta 594.75, the final chord 599.5. N0102 is one second later (17.0).
- **Sound.** Key sounds at 65, 291.792, 438. The first digital zero begins at 105.417. Footsteps from 479. Stone clicks are 4.4 frames apart. The gate at 254.5 fell 11.8 LU when the voice stopped (jury, editor): it needs a body of sound of its own. The voice stems `out/vo3/narration.wav` and `narration_dry.wav` are rebuilt.
- **Type.** New: T03b (the second credit line, cut off at the halt), T41 (30), T42 (the readout 46 to 11), T43a to c (the captions on the strands). Changed: the counters read CURBS LIT and LIGHTS LIT (`truth/lights.mjs` counterText); the rule's second line reads curbs; the captions of S04 are the short ones; 89 is at 64 px; the address is at 16 px under the attributions; T03 and T04 end at 107.5; T25 is gone.
- **Script.** The body of `script/shooting-script.md` describes draft 2. `truth/check_events.py` compares the script's own times with the script build and lists what the rulings added.
