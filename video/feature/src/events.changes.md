# events.json: what the edit lock moved

Written by `truth/events.build.mjs`; do not edit. FINAL LOCK OF ROUND 3 (the owner's notes on draft 2; rulings 42 to 47): the
film is 660 s, 15840 frames, 264 bars of 2.5 s, in 14 sequences. The clock for anything cued to a word is
`src/voice/timing5.json`, which `src/voice/place.py` builds from the editor's `src/edit/placement.json` and the recording `out/vo4`.
Every time is in film seconds and on a frame at 24 a second. The reasons, sequence by sequence, are in `src/edit/EDIT_NOTES.md`.

**Two clocks.** The script's VISUAL, MUSIC and SOUND paragraphs for S01 to S11, and the Script column below, are on the draft 2
script clock (605 s, the kerb at 0). The film is on the new clock (the prologue at 0). Between them stands the clock map: an event
that is not cued to a word was carried from its round 3 time by whole bars. An event is listed as moved only if it does not stand
where the clock map carries its script time; Frames is how far from that.

| From (round 3 clock, s) | Add, s | Bars |
|---|---|---|
| 0 | +27.5 | 11 |
| 13.5 | +25 | 10 |
| 142.5 | +27.5 | 11 |
| 160 | +30 | 12 |
| 213.5 | +35 | 14 |
| 254.5 | +32.5 | 13 |
| 300 | +30 | 12 |
| 502.2 | +27.5 | 11 |
| 532 | +25 | 10 |
| after 543.5 | the dusk goes to night in five seconds (550.5 becomes 573.5); the story ends at 580 | |

| Sequence | Start | Seconds | Bars | The script proposed | Why it differs |
|---|---|---|---|---|---|
| S00 Prologue: the sentence | 0 | 30 | 1 to 12 | 0, 27.5 s | ONE BAR LONGER: the two lines are 23 s as recorded (the script planned 20). The sentence has four seconds alone, and with a used car is said over the pool of light before the cut |
| S01 The kerb | 30 | 17.5 | 13 to 19 | 27.5, 22.5 s | TWO BARS SHORTER: the black before the car is gone (the prologue ends on the empty pool of light and cuts straight to Shot K, the same lamp with the car under it), and the car has three and a half seconds alone between Here it is and Go on, look at it, not six |
| S02 The first telling: how it felt | 47.5 | 67.5 | 20 to 46 | 50, 67.5 s | it follows the sequences before it; its length is the script's |
| S03 The stop | 115 | 25 | 47 to 56 | 117.5, 25 s | it follows the sequences before it; its length is the script's |
| S04 A hundred kerbs | 140 | 50 | 57 to 76 | 142.5, 50 s | it follows the sequences before it; its length is the script's |
| S05 The price, counted | 190 | 42.5 | 77 to 93 | 192.5, 42.5 s | it follows the sequences before it; its length is the script's |
| S06 Ten thousand | 232.5 | 32.5 | 94 to 106 | 235, 27.5 s | TWO BARS LONGER: Oh, and that one lamp is 6.4 s on the close lamp (the script planned 4.6), and So step back must be said before the camera does; On to the folder is said over the levelled river in the last bar |
| S07 The folder, counted | 265 | 70 | 107 to 134 | 262.5, 67.5 s | ONE BAR LONGER than the script proposed, one shorter than round 3: the folder's shot opens on its second line, and the water meets the paper two seconds after the voice |
| S08 The small thing, counted | 335 | 50 | 135 to 154 | 330, 47.5 s | ONE BAR LONGER: Think about that is eight seconds over the hold after the third levelling (the script planned 6.5) |
| S09 What remains | 385 | 77.5 | 155 to 185 | 377.5, 80 s | ONE BAR SHORTER: the exposure opens two bars later than round 3 because the dark now has thirty seconds of words in it, and the lit river waits four and a half seconds for the voice, not seven |
| S10 A hundred endings | 462.5 | 67.5 | 186 to 212 | 457.5, 70 s | ONE BAR SHORTER: the bar comes out of the wall's hold after the last line (3.3 s after which afternoon this was, not 5.8) |
| S11 Whatever remains | 530 | 50 | 213 to 232 | 527.5, 55 s | TWO BARS SHORTER: Which brings us back to where we began is said over the black, and the dusk goes to night in five seconds, not seven |
| S12 The page | 580 | 67.5 | 233 to 259 | 582.5, 62.5 s | TWO BARS LONGER: the page is held at five places for five seconds or more, and nothing moves while it is being read (ruling 45) |
| S13 Credits | 647.5 | 12.5 | 260 to 264 | 645, 15 s | ONE BAR SHORTER: the roll finishes its rise in eight seconds, comes to rest, and the last picture holds four and a half |

The voice: 134 sentences in 61 lines (105 pieces), 342.37 s of speech (51.9% of the film), 208 words a minute while speaking. Against the script's proposal 30 lines start earlier (the earliest by 5 s) and 30 later (the latest by 10.3 s); 1 start where the script put them.
The lock: 100 cue rules; 189 events stand off the clock map (40 shot boundaries, 33 text, 57 picture, 24 music, 35 sound); 124 events exist only in the edit (rulings 32 to 47); 6 of the draft 2 script's events are gone (S01.1, S02.2a, S11.7, last-black, m-tacet-open, s-nothing-open).

## 1. The cue rules

| Rule | Script (draft 2 clock) | Carried by the map | Placed | Frames | Cued to | Why |
|---|---|---|---|---|---|---|
| cut-panel | 29 | 54 | 56 | +48 | N0202_2 It's clean, / the miles are low, and the seller couldn't be nicer. | the wide car, which is the picture of clean, holds through Well, why wouldn't you? and the word clean (it ends 55.87); the cut falls between clean and the miles (56.17). The door panel of the script stays out |
| cut-cluster | 31.3 | 56.3 | 56 | -7.2 | N0202_2 ... the miles are low, | the dial arrives before the miles are low and holds 1.13 s: one centred dial reads in that |
| cut-shadows | 33.7 | 58.7 | 57.125 | -37.8 | N0202_2 ... the miles are low, / and the seller couldn't be nicer. | in the pause the voice makes before and (57.08 to 57.26): the second shadow comes in as the seller is named |
| shadows-meet | 34.7 | 59.7 | 59.292 | -9.8 | N0202_2 ... couldn't be nicer. | the arms meet just after nicer: the picture confirms the word, in the silence it leaves |
| cut-tag | 35.5 | 60.5 | 60.625 | +3 | N0203_1 And the price? / N0203_2 Fifteen percent under everything else you've seen. | A LINE ACROSS A CUT. And the price? is asked over the two shadows, 0.66 s after the arms meet; the cut to the tag falls in the breath after the question (60.51 to 60.99) and the tag answers it. Round 3 had this cut on the bar line with the line after it |
| cut-folder | 43.5 | 68.5 | 67.5 | -24 | the clock map (whole bars) / N0204_1 There's even a folder, | the bar line, as in round 3. The tag has 2.0 s after You can't believe your luck; the folder falls and lands in the 0.75 s before its line |
| cut-card | 52 | 77 | 76.5 | -12 | N0205_1 You ask if you can take it to your own mechanic. | half a second before the line, as the script; somebody cared for this car ends at 74.26 and the pages have 2.24 s to themselves |
| card-laid | 53 | 78 | 77.5 | -12 | N0205_1 You ask if you can take it to your own mechanic. | one second into its shot, as the script: half a second into the line and before the word mechanic |
| card-slide-0 | 57.5 | 82.5 | 82 | -12 | N0205_2 The seller would rather you didn't. | 4.5 s after the card is laid: the shot is one piece of film, reused in S08, and moves whole. The slide begins 0.24 s after didn't: the refusal is said, then seen |
| card-slide-1 | 59.5 | 84.5 | 84 | -12 | N0205_3 But they say it kindly, and it's such a small thing. | the slide is two seconds; the camera drifts off from here |
| cut-keys | 64.5 | 89.5 | 87 | -60 | the edit (jury, editor; ruling 40), carried by the clock map (whole bars) | as round 3, one bar earlier than the script: the cut to the keys falls while the camera is still drifting off the card (1.49 s after such a small thing); So of course you take the keys follows 12 frames after the cut |
| key-1 | 67.5 | 92.5 | 90 | -60 | the edit (jury, editor; ruling 40), carried by the clock map (whole bars) | the keys touch 0.73 s after So of course you take the keys and 0.45 s before You drive home |
| cut-door | 69 | 94 | 91.5 | -60 | the edit (jury, editor; ruling 40), carried by the clock map (whole bars) / N0207_1 You drive home, / N0207_2 you park it right outside your door, | in the breath between the two pieces: You drive home is said over the keys and the door arrives for its own words |
| cut-rain | 73 | 98 | 95.5 | -60 | the edit (jury, editor; ruling 40), carried by the clock map (whole bars) / N0207_3 it gets you to work in the rain, | the door has 2.26 s after your door, and the rain is named 12 frames after the cut |
| cut-years | 76.5 | 101.5 | 99 | -60 | the edit (jury, editor; ruling 40), carried by the clock map (whole bars) / N0207_4 and the years go by. | the voice lands on the cut: and the years go by ends at 98.94 and the years begin; they keep their nine seconds |
| end-card | 85.5 | 110.5 | 108 | -60 | the edit (jury, editor; ruling 40), carried by the clock map (whole bars) / N0208_1 It feels like a good car, and a good decision. | The End sets 1.23 s after a good decision and stands three seconds alone, as the script |
| credit-rises | 88.5 | 113.5 | 111 | -60 | the edit (jury, editor; ruling 40), carried by the clock map (whole bars) (ruling 39) | the roll runs four seconds at one rate, so its halt is felt; it stops dead with the capitals of the second line just through the bottom edge |
| counter-first | 92.5 | 117.5 | 123.667 | +148 | N0301_1 It's a nice story, but there's only one car in it. | ruling 33f: the counter is off the end card until there's only one car in it has been said, and answers it 0.4 s later. Before the line the halted card stands 5.5 s without a word |
| counter-alone | 94.5 | 119.5 | 125 | +132 | N0302_1 So, honestly: would you have bought it? | the counter is alone until the question (1.33 s) |
| zero-1 | 105.3 | 130.3 | 130.208 | -2.2 | N0302_2 Keep your answer. | the silence begins where the line ends, as the script (0.02 s after) |
| type-off | 115 | 140 | 132.5 | -180 | the edit (ruling 39; jury, programmer and craft), carried by the clock map (whole bars) | the credit and the counter go with The End in the first half second of the rewind: nothing is printed over the rewind or over Shot K's framing at its end |
| lift-ends | 128.5 | 153.5 | 152.5 | -24 | the edit (ruling 32), carried by the clock map (whole bars) | the lift is three bars and ends in the crane position, 0.67 s before the first group takes colour. Only this time, the car is one of a hundred is said over it |
| group-1 | 130.5 | 155.5 | 153.167 | -56 | N0402_1 Fifty-five of them really are sound cars at a fair price. | the blue group lights half a second before Fifty-five, as the script, and stands alone while it is said |
| group-2 | 132.5 | 157.5 | 160 | +60 | N0402_2 The rest have something wrong: / a fault the seller knows about, | RULING 33a: each kind of wrong lights as it is named. Orange on a fault, after the pause the voice makes at the colon (159.68 to 159.98) |
| group-3 | 134.5 | 159.5 | 162 | +60 | N0402_2 ... hidden damage, | green on hidden damage |
| group-4 | 136.5 | 161.5 | 162.833 | +32 | N0402_2 ... or something else. | amber on or something else: the voice runs hidden damage into it, so green and amber light 0.82 s apart |
| groups-end | 138.5 | 163.5 | 164.833 | +32 | N0402 | a group takes two seconds to light, as the script |
| your-kerb-in | 137.5 | 162.5 | 165.042 | +61 | N0402_3 And you're at one of these curbs, with no way of knowing which. | 0.21 s into its sentence, as the script, and not before the last group has lit |
| your-kerb-out | 141.5 | 166.5 | 168.042 | +37 | N0402_3 | it goes just before the sentence ends, as the script |
| names-fade | 142 | 167 | 168.583 | +38 | N0402_3 | 0.26 s after the line that needed the names, as the script |
| stones-end | 146.5 | 174 | 173.625 | -9 | N0403_2 Say eighty-five out of a hundred, to buy or to leave. | the last stone lands on the frame before Say eighty-five. The first is laid on the bar line 170.0 with Theme R, under before the car can talk you into anything |
| counts-go | 150 | 177.5 | 176.958 | -13 | N0403_2 | the counts go 0.39 s after to leave, as the script, and before See the line of stones?: nothing else is on the lot when the stones are pointed at |
| stones-tag-out | 150 | 177.5 | 180.792 | +79 | N0403_3 See the line of stones? N0403_4 That's your eighty-five. | ruling 33d: the tag ENOUGH TO ACT 85 stays at the foot of the stones while they are pointed at and named, and goes 0.39 s after |
| rule-shot | 150.5 | 178 | 180.708 | +65 | N0404_1 From here on, there's just one rule. | the script's item begins with the line |
| rule-line-1 | 152.8 | 180.3 | 182.75 | +58.8 | N0404_2 Don't ask what it means. | the printed words set on the frame the spoken words begin |
| rule-line-2 | 155.8 | 183.3 | 184.5 | +28.8 | N0404_3 Ask at how many curbs it would happen. | the printed words set on the frame the spoken words begin; the line then stands 5.5 s, 3.23 of them after the voice |
| listed | 160.5 | 190.5 | = | 0 | N0501_1 Start with the price. | set with the start of the line |
| plate-in | 165 | 195 | 193.5 | -36 | the clock map (whole bars) / N0502_1 How often does a perfectly sound car get priced like that? | the plate arrives with the cut back to the lot, six frames before the question it answers |
| plate-out | 172.5 | 202.5 | = | 0 | N0502_4 More than half the time. | the plate carries the figures being spoken and stays 0.17 s past the line, as the script; the lot then waits 3.0 s for the strike |
| blue-pulse | 188.5 | 218.5 | 221.25 | +66 | N0503_4 Only eleven of them are sound, (the word eleven) | the pulse is on the frame the word begins |
| move-in | 196.5 | 226.5 | 226.583 | +2 | N0504_1 As for the luck you felt, / N0504_2 The other twenty-six have the same price, and something wrong with them. | A LINE ACROSS A MOVE. The camera leaves the crane position as the line begins and reaches the quarter lamp, one of the twenty-six, on the sequence line, while The other twenty-six is being said (230.26 to 233.84). Round 3 began the move after the first sentence; the fuller line would have left it two seconds |
| step-back | 206.5 | 236.5 | 242.667 | +148 | N0602_1 So step back, (the word step) | the camera steps back on the word, not before it: the narrator asks and the picture obeys. The move is 5.83 s to the lights letting go (round 3: seven) |
| counter-runs | 211.5 | 241.5 | 246.042 | +109 | N0602_1 ... ten thousand in all. (the word ten) | the counter begins to run on the frame ten thousand begins |
| alone-1-0 | 215.8 | 250.8 | 251.083 | +6.8 | N0602_2 ... and find their level. | the passage alone begins where the voice stops |
| alone-1-1 | 226 | 261 | 258.792 | -53 | N0603_1 Funny thing: you know more than you did, and you're less sure. | and ends where it begins again; the line is said over the second half of the levelling and ends with it (263.18; the water is level at 262.5) |
| cut-river-2 | 236 | 271 | 271.542 | +13 | N0702_2 So ask anyway: / at how many curbs is there a folder like this one? | in the pause after the colon (271.49 to 271.67): the thought ends on the folder and the question is asked of the river, where the curbs are |
| figure-blue | 245 | 280 | 279 | -24 | N0703_3 Seven sound cars in ten have a folder like this, | the approach is the clock for the two figures. The blue opening's figure sets on Seven |
| figures-others | 245 | 280 | 282.042 | +49 | N0703_3 ... and of the others, only about one in three. | the three other figures set on of the others, 0.98 s before about one in three |
| figures-out | 254 | 289 | 284.583 | -106 | N0703_3 ... only about one in three. | the figures stay 0.23 s past the line that reads them, as the script; the water meets the paper 2.67 s after the voice stops |
| key-2 | 289.8 | 322.3 | 322.875 | +13.8 | between N0706 ... thirty has become forty-six. and N0707 But forty-six isn't enough to buy, | the keys touch in the middle of the pause, clear of both lines |
| warmth-0 | 290 | 322.5 | 323.083 | +14 | the key sound | the warmth answers the keys 0.2 s later, as the script |
| warmth-1 | 294 | 326.5 | 327.083 | +14 | the key sound | four seconds: it is in the picture while forty-six isn't enough to buy is said |
| declines | 291 | 323.5 | 323.292 | -5 | N0707_1 But forty-six isn't enough to buy, | the harmony declines to close as the line begins |
| readout-out | 296 | 328.5 | 327.042 | -35 | N0707_1 ... and it isn't enough to leave. | 46 is what the sentence is about: it stays until leave has been said, and goes in the breath before the uncomfortable place |
| card-laid-again | 307 | 337 | 338 | +24 | N0801_2 Remember? | the card is heard alone: it is laid on the first frame after Remember?, and it answers the question before the voice does (1.39 s later) |
| card-slide-again-0 | 311.5 | 341.5 | 342.5 | +24 | N0802_2 The seller would rather you didn't. | the same frames as S02: 4.5 s after the card is laid. Here it begins with its sentence (342.52) |
| card-slide-again-1 | 313.5 | 343.5 | 344.5 | +24 | N0802_2 | two seconds; the second shadow withdraws from here, and Now, be fair is said over it (345.6) |
| level-3-0 | 341.5 | 371.5 | 368 | -84 | the edit (rulings 33c and 38), re-timed to the storyteller's lines / N0804_1 The seller is still friendly, and the folder is still full. | the third levelling begins with the line, one bar after the door has closed: the decay has had 5.5 s since the blow |
| level-3-1 | 352.5 | 382.5 | 375.5 | -168 | the edit (rulings 33c and 38), re-timed to the storyteller's lines / N0805_1 And yet forty-six has fallen all the way to eleven. (the word eleven) | three bars. The readout rides the edge down from 46 and arrives at 11 inside the word eleven (375.33 to 375.61): N0805 is placed for it |
| S09-starts | 357.5 | 387.5 | 385 | -60 | the edit (rulings 33c and 38), re-timed to the storyteller's lines | the sequence line: N0806 (Think about that) is said over the hold after the levelling and ends 0.46 s before it; 11 stays on the edge until this line |
| camera-stops | 366 | 396 | 393.5 | -60 | the edit (rulings 33c and 38), re-timed to the storyteller's lines / N0902_1 Give your eyes a moment, | the camera has stopped half a second before Give your eyes a moment, as the script had it stop before that line |
| exposure-0 | 375 | 405 | 400 | -120 | the edit (rulings 33c and 38), re-timed to the storyteller's lines / N0902_1 ... is all there is. | ON A BAR LINE, two bars later than round 3 on the carried clock. The dark from the door's blow to the opening is 37.5 s (round 3: 32.5; script: 42.5). The picture answers 1.15 s after all there is |
| exposure-1 | 389 | 419 | 414 | -120 | the edit (rulings 33c and 38), re-timed to the storyteller's lines | the opening keeps its fourteen seconds |
| voice-returns | 393 | 423 | 418.5 | -108 | N0903_1 You'd think by now you could say what's wrong with it. | the lit river has 4.5 s before a word, as the script (round 3: seven, to fill a hole the old line left). The orchestra holds its forte until here |
| one-half-in | 394.5 | 424.5 | 422.375 | -51 | N0903_3 A known fault, the likeliest, sits at forty-six, | the rule stands half a second before the sentence it measures |
| one-half-out | 407.5 | 437.5 | 431.917 | -134 | N0903_4 ... and it isn't enough to name the fault. | it goes 0.2 s after the sentence that used it, and before the question: it has stood 9.51 s |
| strands-shot | 408.5 | 438.5 | 432.5 | -144 | N0904_1 So ask a different question: for each one, what would you do? | the script's item begins with the line |
| walk-away-1 | 413.5 | 443.5 | 437.5 | -144 | N0904_3 Walk away. (first) | the strand begins to turn on the frame the words begin: a bar line |
| walk-away-2 | 416.7 | 446.7 | 440 | -160.8 | N0904_5 Walk away. (second) | the strand begins to turn on the frame the words begin: one bar after the first |
| walk-away-3 | 419.9 | 449.9 | 442.5 | -177.6 | N0904_7 Walk away. (third) | the strand begins to turn on the frame the words begin: one bar after the second |
| white-current | 421.5 | 451.5 | 444 | -180 | the music (D major), after the third Walk away | 1.5 s after the third Walk away begins, as in round 3 and the script. The third strand has turned by 443.33 |
| bloom | 422.5 | 452.5 | 445 | -180 | the music, one second into D major | on a bar line, a second after the white current, and a second alone before N0905 |
| white-shot-ends | 430 | 460 | 452.5 | -180 | the music | the white current's shot keeps its 8.5 s |
| eighty-nine-in | 427 | 457 | 449.25 | -186 | N0905_2 That's eighty-nine out of a hundred, past your line of stones. (the word eighty-nine) | the figure is set 0.09 s before it is said, as the script: within two or three frames, never on the same one |
| eighty-nine-out | 434 | 464 | 456.25 | -186 | N0905_2, N0906_1 | held seven seconds, as the script; N0906 is said under its last three |
| S10-starts | 442.5 | 472.5 | 462.5 | -240 | the edit (rulings 33c and 38), re-timed to the storyteller's lines | the sequence line: the white water holds 3.96 s after what to do about it |
| keys-let-go | 449 | 479 | 467.958 | -265 | the edit (ruling 38; jury, editor and programmer) / N1001_1 And so you thank them, and hold out the keys. | the keys are let go on the heel of the word, half a second after it |
| key-3 | 449.5 | 479.5 | 468.458 | -265 | the edit (ruling 38; jury, editor and programmer) | the keys reach the metal half a second after they are let go, as the script |
| cut-door-again | 452.5 | 482.5 | 470.458 | -289 | the edit (ruling 38; jury, editor and programmer) | one bar after the keys are let go: they lie 2.0 s. The first warm picture in six minutes has 2.79 s of its own before the voice; the two players enter on the cut |
| tiles-divide | 456.5 | 486.5 | 478.167 | -200 | N1002_2 This is the other side of it: what leaving costs. | the tiles divide on the frame the line ends, as before |
| tiles-stand | 461 | 491 | 482.667 | -200 | the edit (ruling 38; jury, editor and programmer) | 4.5 s after the first division, as the script; Picture a hundred afternoons is said while they divide |
| tiles-stop-0 | 467.5 | 497.5 | 487.5 | -240 | the edit (ruling 38; jury, editor and programmer), carried by the clock map (whole bars) / N1003_2 In eleven of them, the car is good, and it stays good. | the eighty-nine stop 1.8 s after it stays good |
| tiles-stop-1 | 470 | 500 | 490 | -240 | the edit (ruling 38; jury, editor and programmer) | 2.5 s, as the script |
| tiles-held-1 | 473 | 503 | 493 | -240 | the edit (ruling 38; jury, editor and programmer) | three seconds in which nothing changes, as the script; the hold goes on seven more before the camera moves |
| push-0 | 473 | 503 | 500 | -72 | the edit (ruling 38; jury, editor and programmer) | THE HUNDRED WITH ELEVEN WARM HOLDS TEN SECONDS before any move. The years go on in all eleven for seven of them, at the size where eleven can be seen |
| push-ends | 486.5 | 516.5 | 507.5 | -216 | the edit (ruling 38; jury, editor and programmer) | the push is three bars |
| shadow-enters | 484 | 514 | 509 | -120 | the edit (ruling 38; jury, editor and programmer) / N1004_2 You were right to walk, and you may have walked away from a good car. | the shadow enters a second and a half after the push ends, half a second before Here's the hard part, and is passing the one house when a good car is said (514.38) |
| pull-back-0 | 484 | 514 | 514.375 | +9 | the edit (ruling 38; jury, editor and programmer) / N1004_3 Both are true. | the camera begins to pull back as the sentence ends; Both are true is said 2.58 s into the move, while one house is becoming a hundred |
| close-ends | 486.5 | 516.5 | 514.375 | -51 | the edit (ruling 38; jury, editor and programmer) | the one house is held 6.88 s before the pull-back |
| last-black | 555.5 | 580 | = | 0 | the edit (rulings 39 and 45) / N1104_1 And about one time in nine, it's the car you hoped for. | there is no black after the story now: the lamp's pool is held 2.11 s after the last line and is the first picture of the page's sequence |
| holmes-1 | 508.4 | 535.9 | 533.208 | -64.6 | N1101_2 when you have eliminated the impossible, | each line of type arrives on the frame its phrase begins; the black has ended 0.74 s before |
| holmes-2 | 511.8 | 539.3 | 536.167 | -75.2 | N1101_3 whatever remains, | each line of type arrives on the frame its phrase begins; the horn begins Theme Q here |
| holmes-3 | 514.1 | 541.6 | 537.25 | -104.4 | N1101_4 however improbable, | each line of type arrives on the frame its phrase begins |
| holmes-4 | 516.4 | 543.9 | 538.417 | -131.6 | N1101_5 must be the truth. | each line of type arrives on the frame its phrase begins |
| doyle | 518.5 | 546 | 541.208 | -115 | N1101_5 must be the truth. | the attribution sets one second after the sentence has been said |
| gate-shadow | 519.5 | 547 | 542.083 | -118 | N1102_1 Only, we never ruled anything out, did we? | the script's item begins with the line |
| wave-1 | 521.5 | 549 | 543.25 | -138 | N1102_1 Only, we never ruled anything out, (the word ruled) | the wave begins on the frame the word begins |
| wave-2 | 525 | 552.5 | 548.083 | -106 | N1102_2 All four possibilities lost lights, and none lost them all. (the word none) | the wave begins on the frame the word begins |
| wave-3 | 528 | 555.5 | 550.417 | -122 | N1102_3 So what remains isn't the truth. (the word isn't) | the wave begins on the frame the word begins |
| pool-carried-ends | 559.5 | 580 | 581 | +24 | the edit (rulings 39 and 45) / N1202_1 Now, everything you just watched, | the pool and the street bed are held until the narrator turns to the page: the river comes out of the pool on the line |

## 2. Every event that stands off the clock map

| Sequence | List | Event | Script (draft 2 clock) | Locked | Frames from the map | Rule |
|---|---|---|---|---|---|---|
| S02 | shots | S02.1 | to 29 | to 56 | +48 | cut-panel |
| S02 | shots | S02.2b | from 31.3 to 33.7 | from 56 to 57.125 | -7.2, -37.8 | cut-cluster, cut-shadows |
| S02 | shots | S02.2c | from 33.7 to 35.5 | from 57.125 to 60.625 | -37.8, +3 | cut-shadows, cut-tag |
| S02 | picture | shadows-meet | 34.7 | 59.292 | -9.8 | shadows-meet |
| S02 | shots | S02.3 | from 35.5 to 43.5 | from 60.625 to 67.5 | +3, -24 | cut-tag, cut-folder |
| S02 | shots | S02.4 | from 43.5 to 52 | from 67.5 to 76.5 | -24, -12 | cut-folder, cut-card |
| S02 | shots | S02.5 | from 52 to 64.5 | from 76.5 to 87 | -12, -60 | cut-card, cut-keys |
| S02 | text | T01 | from 53 to 64.5 | from 77.5 to 87 | -12, -60 | card-laid, cut-keys |
| S02 | picture | card-laid | 53 | 77.5 | -12 | card-laid |
| S02 | sound | s-card-on-paper-1 | 53 | 77.5 | -12 | card-laid |
| S02 | picture | card-slides | from 57.5 to 59.5 | from 82 to 84 | -12, -12 | card-slide-0, card-slide-1 |
| S02 | shots | S02.6 | from 64.5 to 69 | from 87 to 91.5 | -60, -60 | cut-keys, cut-door |
| S02 | picture | keys-received | from 64.5 to 69 | from 87 to 91.5 | -60, -60 | cut-keys, cut-door |
| S02 | sound | s-key-1 | 67.5 | 90 | -60 | key-1 |
| S02 | shots | S02.7a | from 69 to 73 | from 91.5 to 95.5 | -60, -60 | cut-door, cut-rain |
| S02 | music | m-door-mf | 69 | 91.5 | -60 | cut-door |
| S02 | shots | S02.7b | from 73 to 76.5 | from 95.5 to 99 | -60, -60 | cut-rain, cut-years |
| S02 | sound | s-rain | from 73 to 76.5 | from 95.5 to 99 | -60, -60 | cut-rain, cut-years |
| S02 | shots | S02.7c | from 76.5 to 85.5 | from 99 to 108 | -60, -60 | cut-years, end-card |
| S02 | picture | season-1 | from 76.5 to 78.75 | from 99 to 101.25 | -60, -60 | cut-years |
| S02 | picture | season-2 | from 78.75 to 81 | from 101.25 to 103.5 | -60, -60 | cut-years |
| S02 | picture | season-3 | from 81 to 83.25 | from 103.5 to 105.75 | -60, -60 | cut-years |
| S02 | picture | season-4 | from 83.25 to 85.5 | from 105.75 to 108 | -60, -60 | end-card, cut-years |
| S02 | shots | S02.8 | from 85.5 | from 108 | -60 | end-card |
| S02 | text | T02 | from 85.5 | from 108 | -60 | end-card |
| S02 | picture | end-card | 85.5 | 108 | -60 | end-card |
| S02 | music | m-cadence | from 85.5 | from 108 | -60 | end-card |
| S02 | text | T03 | from 88.5 to 115 | from 111 to 132.5 | -60, -180 | credit-rises, type-off |
| S02 | picture | credit-rises | from 88.5 | from 111 | -60 | credit-rises |
| S03 | shots | S03.1 | to 92.5 | to 123.667 | +148 | counter-first |
| S03 | shots | S03.2 | from 92.5 to 94.5 | from 123.667 to 125 | +148, +132 | counter-first, counter-alone |
| S03 | text | T04 | from 92.5 to 115 | from 123.667 to 132.5 | +148, -180 | counter-first, type-off |
| S03 | picture | counter-first | from 92.5 to 94.5 | from 123.667 to 125 | +148, +132 | counter-first, counter-alone |
| S03 | shots | S03.3 | from 94.5 | from 125 | +132 | counter-alone |
| S03 | sound | s-room-tone-1 | to 105.3 | to 130.208 | -2.2 | zero-1 |
| S03 | sound | s-zero-1 | from 105.3 | from 130.208 | -2.2 | zero-1 |
| S04 | shots | S04.2 | to 128.5 | to 152.5 | -24 | lift-ends |
| S04 | text | T05 | from 128.5 | from 152.5 | -24 | lift-ends |
| S04 | picture | lift | to 128.5 | to 152.5 | -24 | lift-ends |
| S04 | picture | exposure-locks | 128.5 | 152.5 | -24 | lift-ends |
| S04 | shots | S04.3 | from 130.5 | from 153.167 | -56 | group-1 |
| S04 | text | T06a | from 130.5 to 150 | from 153.167 to 176.958 | -56, -13 | group-1, counts-go |
| S04 | text | T06e | from 130.5 to 142 | from 153.167 to 168.583 | -56, +38 | group-1, names-fade |
| S04 | picture | group-lights-blue | from 130.5 to 132.5 | from 153.167 to 155.167 | -56, -56 | group-1 |
| S04 | music | m-belief-chord-0 | from 130.5 | from 153.167 | -56 | group-1 |
| S04 | text | T06b | from 132.5 to 150 | from 160 to 176.958 | +60, -13 | group-2, counts-go |
| S04 | text | T06f | from 132.5 to 142 | from 160 to 168.583 | +60, +38 | group-2, names-fade |
| S04 | picture | group-lights-orange | from 132.5 to 134.5 | from 160 to 162 | +60, +60 | group-2, group-3 |
| S04 | music | m-section-orange | 132.5 | 160 | +60 | group-2 |
| S04 | text | T06c | from 134.5 to 150 | from 162 to 176.958 | +60, -13 | group-3, counts-go |
| S04 | text | T06g | from 134.5 to 142 | from 162 to 168.583 | +60, +38 | group-3, names-fade |
| S04 | picture | group-lights-green | from 134.5 to 136.5 | from 162 to 164 | +60, +60 | group-3 |
| S04 | music | m-section-green | 134.5 | 162 | +60 | group-3 |
| S04 | text | T06d | from 136.5 to 150 | from 162.833 to 176.958 | +32, -13 | group-4, counts-go |
| S04 | text | T06h | from 136.5 to 142 | from 162.833 to 168.583 | +32, +38 | group-4, names-fade |
| S04 | picture | group-lights-amber | from 136.5 to 138.5 | from 162.833 to 164.833 | +32, +32 | group-4, groups-end |
| S04 | music | m-section-amber | 136.5 | 162.833 | +32 | group-4 |
| S04 | picture | your-kerb | from 137.5 to 141.5 | from 165.042 to 168.042 | +61, +37 | your-kerb-in, your-kerb-out |
| S04 | picture | names-fade | 142 | 168.583 | +38 | names-fade |
| S04 | sound | s-stone-01 | 142.7 | 170.181 | -0.5 | stones-end |
| S04 | sound | s-stone-02 | 142.9 | 170.363 | -0.9 | stones-end |
| S04 | sound | s-stone-03 | 143.1 | 170.544 | -1.3 | stones-end |
| S04 | sound | s-stone-04 | 143.3 | 170.725 | -1.8 | stones-end |
| S04 | sound | s-stone-05 | 143.5 | 170.906 | -2.3 | stones-end |
| S04 | sound | s-stone-06 | 143.7 | 171.088 | -2.7 | stones-end |
| S04 | sound | s-stone-07 | 143.9 | 171.269 | -3.1 | stones-end |
| S04 | sound | s-stone-08 | 144.1 | 171.45 | -3.6 | stones-end |
| S04 | sound | s-stone-09 | 144.3 | 171.631 | -4.1 | stones-end |
| S04 | sound | s-stone-10 | 144.5 | 171.813 | -4.5 | stones-end |
| S04 | sound | s-stone-11 | 144.7 | 171.994 | -4.9 | stones-end |
| S04 | sound | s-stone-12 | 144.9 | 172.175 | -5.4 | stones-end |
| S04 | sound | s-stone-13 | 145.1 | 172.356 | -5.9 | stones-end |
| S04 | sound | s-stone-14 | 145.3 | 172.538 | -6.3 | stones-end |
| S04 | sound | s-stone-15 | 145.5 | 172.719 | -6.7 | stones-end |
| S04 | sound | s-stone-16 | 145.7 | 172.9 | -7.2 | stones-end |
| S04 | sound | s-stone-17 | 145.9 | 173.081 | -7.7 | stones-end |
| S04 | sound | s-stone-18 | 146.1 | 173.263 | -8.1 | stones-end |
| S04 | sound | s-stone-19 | 146.3 | 173.444 | -8.5 | stones-end |
| S04 | text | T07 | from 146.5 to 150 | from 173.625 to 180.792 | -9, +79 | stones-end, stones-tag-out |
| S04 | picture | stones-laid | to 146.5 | to 173.625 | -9 | stones-end |
| S04 | sound | s-stone-20 | 146.5 | 173.625 | -9 | stones-end |
| S04 | picture | counts-go | 150 | 176.958 | -13 | counts-go |
| S04 | shots | S04.4 | to 150.5 | to 180.708 | +65 | rule-shot |
| S04 | shots | S04.5 | from 150.5 | from 180.708 | +65 | rule-shot |
| S04 | text | T08a | from 152.8 | from 182.75 | +58.8 | rule-line-1 |
| S04 | text | T08b | from 155.8 | from 184.5 | +28.8 | rule-line-2 |
| S05 | text | T10a | from 165 | from 193.5 | -36 | plate-in |
| S05 | text | T10b | from 165 | from 193.5 | -36 | plate-in |
| S05 | picture | plate | from 165 | from 193.5 | -36 | plate-in |
| S05 | picture | blue-pulse | 188.5 | 221.25 | +66 | blue-pulse |
| S05 | shots | S05.5 | to 196.5 | to 226.583 | +2 | move-in |
| S05 | shots | S05.6 | from 196.5 | from 226.583 | +2 | move-in |
| S05 | picture | move-in-quarter | from 196.5 | from 226.583 | +2 | move-in |
| S06 | shots | S06.1 | to 206.5 | to 242.667 | +148 | step-back |
| S06 | shots | S06.2 | from 206.5 | from 242.667 | +148 | step-back |
| S06 | picture | pull-back | from 206.5 | from 242.667 | +148 | step-back |
| S05 | sound | s-ballasts-37 | to 206.5 | to 242.667 | +148 | step-back |
| S06 | sound | s-hiss | from 206.5 | from 242.667 | +148 | step-back |
| S05 | text | T11 | to 211.5 | to 246.042 | +109 | counter-runs |
| S06 | text | T12 | from 211.5 | from 246.042 | +109 | counter-runs |
| S06 | picture | counter-runs | from 211.5 to 212.25 | from 246.042 to 246.792 | +109, +109 | counter-runs |
| S06 | music | m-alone-1 | from 215.8 to 226 | from 251.083 to 258.792 | +6.8, -53 | alone-1-0, alone-1-1 |
| S07 | shots | S07.1 | to 236 | to 271.542 | +13 | cut-river-2 |
| S07 | shots | S07.2 | from 236 | from 271.542 | +13 | cut-river-2 |
| S07 | picture | folder-neutral | to 236 | to 271.542 | +13 | cut-river-2 |
| S07 | picture | gate-2-in-view | from 236 | from 271.542 | +13 | cut-river-2 |
| S07 | text | T13a | from 245 to 254 | from 279 to 284.583 | -24, -106 | figure-blue, figures-out |
| S07 | picture | gate-2-figures | from 245 to 254 | from 279 to 284.583 | -24, -106 | figure-blue, figures-out |
| S07 | text | T13b | from 245 to 254 | from 282.042 to 284.583 | +49, -106 | figures-others, figures-out |
| S07 | text | T13c | from 245 to 254 | from 282.042 to 284.583 | +49, -106 | figures-others, figures-out |
| S07 | text | T13d | from 245 to 254 | from 282.042 to 284.583 | +49, -106 | figures-others, figures-out |
| S07 | sound | s-key-2 | 289.8 | 322.875 | +13.8 | key-2 |
| S07 | picture | warmth-trace | from 290 to 294 | from 323.083 to 327.083 | +14, +14 | warmth-0, warmth-1 |
| S07 | music | m-declines | 291 | 323.292 | -5 | declines |
| S07 | text | T15 | to 296 | to 327.042 | -35 | readout-out |
| S07 | picture | readout-out | 296 | 327.042 | -35 | readout-out |
| S08 | sound | s-card-on-paper-2 | 307 | 338 | +24 | card-laid-again |
| S08 | picture | card-slides-again | from 311.5 to 313.5 | from 342.5 to 344.5 | +24, +24 | card-slide-again-0, card-slide-again-1 |
| S08 | picture | shadow-withdraws | from 313.5 | from 344.5 | +24 | card-slide-again-1 |
| S08 | shots | S08.5 | to 341.5 | to 368 | -84 | level-3-0 |
| S08 | shots | S08.6 | from 341.5 to 352.5 | from 368 to 375.5 | -84, -168 | level-3-0, level-3-1 |
| S08 | picture | level-3 | from 341.5 to 352.5 | from 368 to 375.5 | -84, -168 | level-3-0, level-3-1 |
| S08 | music | m-decay-3 | to 341.5 | to 368 | -84 | level-3-0 |
| S08 | music | m-three-players | from 341.5 to 357.5 | from 368 to 385 | -84, -60 | level-3-0, S09-starts |
| S08 | sound | s-ticking | to 341.5 | to 368 | -84 | level-3-0 |
| S08 | shots | S08.7 | from 352.5 to 357.5 | from 375.5 to 385 | -168, -60 | level-3-1, S09-starts |
| S09 | shots | S09.1 | from 357.5 to 375 | from 385 to 400 | -60, -120 | S09-starts, exposure-0 |
| S09 | music | m-belief-chord-pp | from 357.5 to 375 | from 385 to 400 | -60, -120 | S09-starts, exposure-0 |
| S09 | picture | camera-stops | 366 | 393.5 | -60 | camera-stops |
| S09 | shots | S09.2 | from 375 to 389 | from 400 to 414 | -120, -120 | exposure-0, exposure-1 |
| S08 | text | T16 | to 375 | to 400 | -120 | exposure-0 |
| S09 | picture | exposure-opens | from 375 to 389 | from 400 to 414 | -120, -120 | exposure-0, exposure-1 |
| S09 | music | m-crescendo | from 375 to 389 | from 400 to 414 | -120, -120 | exposure-0, exposure-1 |
| S09 | sound | s-hiss-rises | from 375 to 389 | from 400 to 414 | -120, -120 | exposure-0, exposure-1 |
| S09 | shots | S09.3 | from 389 to 408.5 | from 414 to 432.5 | -120, -144 | exposure-1, strands-shot |
| S09 | music | m-forte-hold | from 389 to 393 | from 414 to 418.5 | -120, -108 | exposure-1, voice-returns |
| S09 | text | T17 | from 394.5 to 407.5 | from 422.375 to 431.917 | -51, -134 | one-half-in, one-half-out |
| S09 | picture | one-half-rule | from 394.5 to 407.5 | from 422.375 to 431.917 | -51, -134 | one-half-in, one-half-out |
| S09 | shots | S09.4 | from 408.5 to 421.5 | from 432.5 to 444 | -144, -180 | strands-shot, white-current |
| S09 | picture | walk-away-orange | from 413.5 to 414.333 | from 437.5 to 438.333 | -144, -144 | walk-away-1 |
| S09 | music | m-walk-away-orange | 413.5 | 437.5 | -144 | walk-away-1 |
| S09 | picture | walk-away-green | from 416.7 to 417.533 | from 440 to 440.833 | -160.8, -160.8 | walk-away-2 |
| S09 | music | m-walk-away-green | 416.7 | 440 | -160.8 | walk-away-2 |
| S09 | picture | walk-away-amber | from 419.9 to 420.733 | from 442.5 to 443.333 | -177.6, -177.6 | walk-away-3 |
| S09 | music | m-walk-away-amber | 419.9 | 442.5 | -177.6 | walk-away-3 |
| S09 | shots | S09.5 | from 421.5 to 430 | from 444 to 452.5 | -180, -180 | white-current, white-shot-ends |
| S09 | picture | white-current | from 421.5 to 430 | from 444 to 452.5 | -180, -180 | white-current, white-shot-ends |
| S09 | music | m-d-major | from 421.5 to 442.5 | from 444 to 462.5 | -180, -240 | white-current, S10-starts |
| S09 | music | m-one-string-line | from 421.5 | from 444 | -180 | white-current |
| S09 | picture | bloom-peak | 422.5 | 445 | -180 | bloom |
| S09 | text | T18 | from 427 to 434 | from 449.25 to 456.25 | -186, -186 | eighty-nine-in, eighty-nine-out |
| S09 | picture | eighty-nine | from 427 to 434 | from 449.25 to 456.25 | -186, -186 | eighty-nine-in, eighty-nine-out |
| S09 | shots | S09.6 | from 430 to 442.5 | from 452.5 to 462.5 | -180, -240 | white-shot-ends, S10-starts |
| S10 | shots | S10.1 | from 442.5 to 452.5 | from 462.5 to 470.458 | -240, -289 | S10-starts, cut-door-again |
| S10 | picture | keys-third | from 442.5 to 452.5 | from 462.5 to 470.458 | -240, -289 | S10-starts, cut-door-again |
| S10 | music | m-tail | from 442.5 to 452.5 | from 462.5 to 470.458 | -240, -289 | S10-starts, cut-door-again |
| S06 | sound | s-water | to 442.5 | to 462.5 | -240 | S10-starts |
| S10 | picture | keys-let-go | 449 | 467.958 | -265 | keys-let-go |
| S10 | sound | s-key-3 | 449.5 | 468.458 | -265 | key-3 |
| S10 | shots | S10.2 | from 452.5 to 461 | from 470.458 to 482.667 | -289, -200 | cut-door-again, tiles-stand |
| S10 | picture | door-full-frame | from 452.5 to 456.5 | from 470.458 to 478.167 | -289, -200 | cut-door-again, tiles-divide |
| S10 | music | m-two-players | from 452.5 to 470 | from 470.458 to 490 | -289, -240 | cut-door-again, tiles-stop-1 |
| S10 | picture | tiles-divide-4 | 456.5 | 478.167 | -200 | tiles-divide |
| S10 | picture | tiles-divide-25 | 458 | 479.667 | -200 | tiles-divide |
| S10 | picture | tiles-divide-100 | 459.5 | 481.167 | -200 | tiles-divide |
| S10 | picture | tiles-stand | from 461 to 467.5 | from 482.667 to 487.5 | -200, -240 | tiles-stand, tiles-stop-0 |
| S10 | shots | S10.3 | from 467.5 to 473 | from 487.5 to 500 | -240, -72 | tiles-stop-0, push-0 |
| S10 | picture | tiles-stop | from 467.5 to 470 | from 487.5 to 490 | -240, -240 | tiles-stop-0, tiles-stop-1 |
| S10 | picture | tiles-held | from 470 to 473 | from 490 to 493 | -240, -240 | tiles-stop-1, tiles-held-1 |
| S10 | music | m-players-stop | from 470 to 473 | from 490 to 493 | -240, -240 | tiles-stop-1, tiles-held-1 |
| S10 | picture | years-in-eleven | from 473 to 486.5 | from 493 to 507.5 | -240, -216 | tiles-held-1, push-ends |
| S10 | music | m-alone-years | from 473 to 486.5 | from 493 to 507.5 | -240, -216 | tiles-held-1, push-ends |
| S10 | shots | S10.4 | from 473 to 486.5 | from 500 to 514.375 | -72, -51 | push-0, close-ends |
| S10 | picture | shadow-walks | from 484 | from 509 | -120 | shadow-enters |
| S10 | sound | s-footsteps | from 484 | from 509 | -120 | shadow-enters |
| S10 | shots | S10.5 | from 484 | from 514.375 | +9 | pull-back-0 |
| S11 | text | T19a | from 508.4 | from 533.208 | -64.6 | holmes-1 |
| S11 | text | T19b | from 511.8 | from 536.167 | -75.2 | holmes-2 |
| S11 | music | m-room-only | to 511.8 | to 536.167 | -75.2 | holmes-2 |
| S11 | music | m-horn-q | from 511.8 | from 536.167 | -75.2 | holmes-2 |
| S11 | text | T19c | from 514.1 | from 537.25 | -104.4 | holmes-3 |
| S11 | text | T19d | from 516.4 | from 538.417 | -131.6 | holmes-4 |
| S11 | text | T20 | from 518.5 | from 541.208 | -115 | doyle |
| S11 | shots | S11.2 | to 519.5 | to 542.083 | -118 | gate-shadow |
| S11 | shots | S11.3 | from 519.5 | from 542.083 | -118 | gate-shadow |
| S11 | picture | ember-wave-1 | 521.5 | 543.25 | -138 | wave-1 |
| S11 | picture | ember-wave-2 | 525 | 548.083 | -106 | wave-2 |
| S11 | picture | ember-wave-3 | 528 | 550.417 | -122 | wave-3 |
| S11 | sound | s-street-bed-2 | to 559.5 | to 581 | +24 | pool-carried-ends |

## 3. The narration

Every line: where the script proposed it, where the editor placed it, and how long the silence after it is. Cued pieces are listed under their line. All 61 lines and 134 sentences are in `events.json` under `narration`, each with `script: { t0, t1 }`.

| Line | Script start | Placed start | Moved | Placed end | Silence after | Words |
|---|---|---|---|---|---|---|
| N0001 | 6 | 5.5 | -0.5 | 14.54 | 0.35 | That's Sherlock Holmes, and doesn't he make it sound easy? The trouble is, most days you can't rule anything out, not completely. |
| N0002 | 13.4 | 14.89 | +1.49 | 28.815 | 6.685 | What you've got instead is a handful of explanations, a few clues, and a decision to make before you can be sure. So how do you think then? That's what this film is about, and it starts, of all places, with a used car. |
| N0002_h2 |  | 22.805 |  | 28.815 |  | So how do you think then That's what this film is about and it starts of all places with a used car |
| N0101 | 35.5 | = |  | 38.13 | 5.87 | Here it is. You've found the car. |
| N0102 | 44.5 | 44 | -0.5 | 45.31 | 3.19 | Go on, look at it. |
| N0201 | 51 | 48.5 | -2.5 | 52.465 | 1.035 | Honestly, you've already decided. You only came to make sure. |
| N0201_h2 |  | 51.055 |  | 52.465 |  | You only came to make sure |
| N0202 | 56 | 53.5 | -2.5 | 58.88 | 1.07 | Well, why wouldn't you? It's clean, the miles are low, and the seller couldn't be nicer. |
| N0202_h2 |  | 55.36 |  | 58.88 |  | It's clean the miles are low and the seller couldn't be nicer |
| N0203 | 63.5 | 59.95 | -3.55 | 65.5 | 2.75 | And the price? Fifteen percent under everything else you've seen. You can't believe your luck. |
| N0203_h2 |  | 60.87 |  | 65.5 |  | Fifteen percent under everything else you've seen You can't believe your luck |
| N0204 | 71 | 68.25 | -2.75 | 74.26 | 2.74 | There's even a folder, every service and every receipt in order, which tells you somebody cared for this car. |
| N0205 | 80.5 | 77 | -3.5 | 85.51 | 1.94 | You ask if you can take it to your own mechanic. The seller would rather you didn't. But they say it kindly, and it's such a small thing. |
| N0205_h2 |  | 80.07 |  | 81.66 |  | The seller would rather you didn't |
| N0205_h3 |  | 82.14 |  | 85.51 |  | But they say it kindly and it's such a small thing |
| N0206 | 90.25 | 87.45 | -2.8 | 89.27 | 1.18 | So of course you take the keys. |
| N0207 | 92.95 | 90.45 | -2.5 | 98.94 | 5.06 | You drive home, you park it right outside your door, it gets you to work in the rain, and the years go by. |
| N0207_c2 |  | 91.84 |  | 93.48 |  | you park it right outside your door |
| N0207_c3 |  | 96.03 |  | 97.42 |  | it gets you to work in the rain |
| N0207_c4 |  | 97.9 |  | 98.94 |  | and the years go by |
| N0208 | 107.5 | 104 | -3.5 | 106.77 | 12.23 | It feels like a good car, and a good decision. |
| N0300 | 122.5 | 119 | -3.5 | 119.58 | 0.92 | Hold on. |
| N0301 | 124 | 120.5 | -3.5 | 123.23 | 1.77 | It's a nice story, but there's only one car in it. |
| N0302 | 128.5 | 125 | -3.5 | 130.15 | 5.75 | So, honestly: would you have bought it? Keep your answer. |
| N0302_c2 |  | 129.34 |  | 130.15 |  | Keep your answer |
| N0303 | 138 | 135.9 | -2.1 | 139.35 | 5.65 | Now let's go back to the curb, and take that afternoon again. |
| N0401 | 147.75 | 145 | -2.75 | 153.32 | 0.38 | Only this time, the car is one of a hundred you couldn't tell apart: the same paint, the same miles, the same friendly seller. |
| N0402 | 155.5 | 153.7 | -1.8 | 168.3 | 0.4 | Fifty-five of them really are sound cars at a fair price. The rest have something wrong: a fault the seller knows about, hidden damage, or something else. And you're at one of these curbs, with no way of knowing which. |
| N0402_h2 |  | 158.6 |  | 161.34 |  | The rest have something wrong a fault the seller knows about |
| N0402_h3 |  | 162.01 |  | 163.71 |  | hidden damage or something else |
| N0402_h4 |  | 164.89 |  | 166.14 |  | And you're at one of these curbs |
| N0402_h5 |  | 166.57 |  | 168.3 |  | with no way of knowing which |
| N0403 | 168.5 | 168.7 | +0.2 | 180.39 | 0.35 | So decide now, before the car can talk you into anything, how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. See the two lines of stones? Eighty-five, either way. |
| N0404 | 181 | 180.74 | -0.26 | 186.77 | 3.73 | From here on, there's just one rule. Don't ask what it means. Ask at how many curbs it would happen. |
| N0501 | 193 | 190.5 | -2.5 | 191.9 | 1.85 | Start with the price. |
| N0502 | 197 | 193.75 | -3.25 | 202.32 | 9.18 | How often does a perfectly sound car get priced like that? One time in five. But a car with something wrong? More than half the time. |
| N0502_h2 |  | 199.45 |  | 202.32 |  | But a car with something wrong More than half the time |
| N0503 | 214 | 211.5 | -2.5 | 224.83 | 1.77 | Sixty-three just went dark. Those are the curbs where this price doesn't happen, so you're not at any of them. That leaves thirty-seven. Only eleven of them are sound, which comes to about thirty out of a hundred. |
| N0503_h2 |  | 213.915 |  | 217.625 |  | Those are the curbs where this price doesn't happen so you're not at any of them |
| N0503_h3 |  | 219.11 |  | 224.83 |  | That leaves thirty-seven Only eleven of them are sound which comes to about thirty out of a hundred |
| N0504 | 226.9 | 226.6 | -0.3 | 233.84 | 1.41 | As for the luck you felt, it's only eleven of these curbs. The other twenty-six have the same price, and something wrong with them. |
| N0601 | 235.5 | 235.25 | -0.25 | 241.11 | 1.29 | Oh, and that one lamp that won't quite go out? That's just arithmetic: you can't have a quarter of a car. |
| N0602 | 242.2 | 242.4 | +0.2 | 251.05 | 7.75 | So step back, until every lamp is a hundred lights, ten thousand in all. Then let them run downhill, like water, and find their level. |
| N0602_h2 |  | 248.05 |  | 251.05 |  | Then let them run downhill like water and find their level |
| N0603 | 257.95 | 258.8 | +0.85 | 263.18 | 0.35 | Funny thing: you know more than you did, and you're less sure about the true outcome. |
| N0701 | 263 | 263.53 | +0.53 | 264.63 | 0.77 | On to the folder. |
| N0702 | 265 | 265.4 | +0.4 | 274.38 | 1.02 | You wanted this one to be true, and wanting is exactly when we stop counting. So ask anyway: at how many curbs is there a folder like this one? |
| N0702_h2 |  | 270.5 |  | 274.38 |  | So ask anyway at how many curbs is there a folder like this one |
| N0703 | 276 | 275.4 | -0.6 | 284.33 | 8.17 | And you know what? Your first story got this right. Seven sound cars in ten have a folder like this, and of the others, only about one in three. |
| N0703_h2 |  | 276.64 |  | 284.33 |  | Your first story got this right Seven sound cars in ten have a folder like this and of the others only about one in three |
| N0704 | 293 | 292.5 | -0.5 | 297.965 | 0.635 | Did you see that? A clue can only ever put lights out, so even the sound cars lost some. |
| N0704_h2 |  | 293.645 |  | 297.965 |  | A clue can only ever put lights out so even the sound cars lost some |
| N0705 | 299.5 | 298.6 | -0.9 | 306.28 | 12.22 | But the others lost far more, and what you believe doesn't go by the count. It goes by the share: by how much of what's left is sound. |
| N0706 | 317 | 318.5 | +1.5 | 322.46 | 0.84 | So the folder did help: thirty has become forty-six. |
| N0707 | 320.8 | 323.3 | +2.5 | 331.05 | 4.45 | But forty-six isn't enough to buy, and it isn't enough to leave. It's an uncomfortable place to stand, and you stand there. |
| N0707_h2 |  | 328.22 |  | 331.05 |  | It's an uncomfortable place to stand and you stand there |
| N0801 | 330.5 | 335.5 | +5 | 337.93 | 1.46 | And then, the small thing. Remember? |
| N0802 | 333.5 | 339.39 | +5.89 | 344.23 | 1.37 | You ask if you can take it to your own mechanic. The seller would rather you didn't. |
| N0802_h2 |  | 342.56 |  | 344.23 |  | The seller would rather you didn't |
| N0803 | 339.75 | 345.6 | +5.85 | 355.1 | 12.9 | Now, be fair. The seller of a sound car might say that too: people are busy. Eight out of a hundred do. But when there's something wrong, it's about half. |
| N0803_h2 |  | 347.11 |  | 351.91 |  | The seller of a sound car might say that too people are busy Eight out of a hundred do |
| N0803_h3 |  | 352.81 |  | 355.1 |  | But when there's something wrong it's about half |
| N0804 | 363 | 368 | +5 | 370.81 | 1.86 | The seller is still friendly, and the folder is still full. |
| N0805 | 367.4 | 372.67 | +5.27 | 375.9 | 0.5 | And yet forty-six has fallen all the way to eleven. |
| N0806 | 371.2 | 376.4 | +5.2 | 384.54 | 0.46 | Think about that: the shortest moment of the whole afternoon, one polite little no, moved you further than anything else. |
| N0901 | 378 | 385 | +7 | 392.72 | 1.28 | Well, here we are, with almost everything gone dark. But the dark isn't a warning: it's just the afternoons that didn't happen. |
| N0902 | 385.8 | 394 | +8.2 | 398.85 | 19.65 | Give your eyes a moment, because what's left, however faint, is all there is. |
| N0903 | 408.5 | 418.5 | +10 | 431.685 | 0.815 | You'd think by now you could say what's wrong with it. You can't. A known fault, the likeliest, sits at forty-six, right where the sound car stood. That wasn't enough to buy, and it isn't enough to name the fault. |
| N0903_h2 |  | 428.365 |  | 431.685 |  | That wasn't enough to buy and it isn't enough to name the fault |
| N0904 | 422.2 | 432.5 | +10.3 | 443.162 | 2.838 | So ask a different question: for each one, what would you do? A known fault? Walk away. Hidden damage? Walk away. Something else? Walk away. |
| N0904_c2 |  | 436.49 |  | 437.2 |  | A known fault |
| N0904_c3 |  | 437.452 |  | 438.032 |  | Walk away |
| N0904_c4 |  | 438.93 |  | 439.62 |  | Hidden damage |
| N0904_c5 |  | 439.892 |  | 440.542 |  | Walk away |
| N0904_c6 |  | 441.29 |  | 441.94 |  | Something else |
| N0904_c7 |  | 442.422 |  | 443.162 |  | Walk away |
| N0905 | 436 | 446 | +10 | 452.06 | 1.54 | Three different problems, and only one thing to do. That's eighty-nine out of a hundred, past your line of stones. |
| N0906 | 445 | 453.6 | +8.6 | 458.54 | 6.29 | No, you still don't know what's wrong with this car. But you do know what to do about it. |
| N1001 | 460 | 464.83 | +4.83 | 467.47 | 5.78 | And so you thank them, and hold out the keys. |
| N1002 | 468 | 473.25 | +5.25 | 478.15 | 0.75 | Remember the answer you kept? This is the other side of it: what leaving costs. |
| N1003 | 474.25 | 478.9 | +4.65 | 485.7 | 23.8 | Picture a hundred afternoons that went exactly like this one. In eleven of them, the car is good, and it stays good. |
| N1004 | 505 | 509.5 | +4.5 | 517.88 | 5.62 | Here's the hard part. You were right to walk, and you may have walked away from a good car. Both are true. |
| N1004_h2 |  | 511.235 |  | 514.445 |  | You were right to walk and you may have walked away from a good car |
| N1004_c2 |  | 516.8 |  | 517.88 |  | Both are true |
| N1005 | 519.5 | 523.5 | +4 | 525.93 | 4.82 | And you'll never find out which afternoon this was. |
| N1101 | 530.5 | 530.75 | +0.25 | 540.19 | 1.91 | Which brings us back to where we began: when you have eliminated the impossible, whatever remains, however improbable, must be the truth. |
| N1101_c2 |  | 533.44 |  | 535.2 |  | when you have eliminated the impossible |
| N1101_c3 |  | 536.31 |  | 540.19 |  | whatever remains however improbable must be the truth |
| N1102 | 544.5 | 542.1 | -2.4 | 555.6 | 10.9 | Only, we never ruled anything out, did we? All four possibilities lost lights, and none lost them all. So what remains isn't the truth. It's something humbler, and more useful: enough to act on. |
| N1102_h2 |  | 552.4 |  | 555.6 |  | It's something humbler and more useful enough to act on |
| N1103 | 564.75 | 566.5 | +1.75 | 571.585 | 2.415 | You came out here to make sure. Instead, you leave knowing how sure you are. |
| N1103_h2 |  | 568.565 |  | 571.585 |  | Instead you leave knowing how sure you are |
| N1104 | 576 | 574 | -2 | 577.89 | 3.11 | And about one time in nine, it's the car you hoped for. |
| N1202 | 584 | 581 | -3 | 587.83 | 0.57 | Now, everything you just watched, you can do yourself. That river is a real page, called What Remains. |
| N1203 | 591.5 | 588.4 | -3.1 | 593.62 | 0.38 | Here's our afternoon on it: the same four possibilities, in the same four colors. |
| N1204 | 599 | 594 | -5 | 612.24 | 5.41 | Add the clues one at a time and you'll know every move: the price, pinching the blue down to thirty, then the folder, letting it back out to forty-six, and then that polite little no. |
| N1204_c2 |  | 597.74 |  | 599.75 |  | the price pinching the blue down to thirty |
| N1204_c3 |  | 603.94 |  | 606.4 |  | then the folder letting it back out to forty-six |
| N1204_c4 |  | 610.46 |  | 612.24 |  | and then that polite little no |
| N1205 | 617.5 | 617.65 | +0.15 | 624.05 | 2.95 | At the bottom is your line of eighty-five, and beside it the verdict we reached: walk away, at eighty-nine. |
| N1206 | 626 | 627 | +1 | 636.25 | 0.39 | But it was never really about cars. It could be a message from your bank, or a test result, or a friend who's gone quiet. |
| N1206_c2 |  | 629.57 |  | 630.98 |  | It could be a message from your bank |
| N1206_c3 |  | 632.03 |  | 633.13 |  | or a test result |
| N1206_c4 |  | 634.4 |  | 636.25 |  | or a friend who's gone quiet |
| N1207 | 635.5 | 636.64 | +1.14 | 646.2 | 13.8 | Whatever you're wondering about, put in what could be true, add the clues as they come, and see what remains. Go on, ask it something. |

## 4. Every silence of the voice of three seconds or more, and what fills it

From the end of one piece of voice to the start of the next. The build fails if a silence of three seconds or more is not
named in the generator's `FILL` table. wordless: a passage the script gives to the picture and the orchestra. held: a pause
the script holds. beat: the picture does one thing and the voice waits for it. (The silences of the MUSIC, ruling 44, are a
different list: `src/edit/silences.json`.)

| Sequence | From | To | Seconds | Kind | Filled by |
|---|---|---|---|---|---|
| S00 | 0 | 5.5 | 5.5 | wordless | a second and a half of black; then the Holmes sentence, whole, with its attribution, read by the eye for four seconds before the voice answers it; the viola's held note from the first frame of type |
| S00 | 28.815 | 35.5 | 6.685 | wordless | the empty pool of light for a second; the cut to Shot K, first use: the same lamp with the car under it; the voice enters half a second after the live shot takes over |
| S01 | 38.13 | 44 | 5.87 | held | three and a half seconds that belong to the car; the viola begins Theme Q as the line ends |
| S01 | 45.31 | 48.5 | 3.19 | wordless | the look: the camera drifts in under the viola's line; the dusk opens toward paper white and the drawing is found beneath it, the car last, on the next words |
| S02 | 98.94 | 104 | 5.06 | wordless | the years: leaves, snow light, the blossom begins |
| S02 | 106.77 | 119 | 12.23 | wordless | The End sets and stands three seconds; the credits roll four seconds; THE FILM STOPS with the second line cut off by the frame's edge, and nothing moves or sounds for five and a half seconds before the narrator says: Hold on. |
| S03 | 130.15 | 135.9 | 5.75 | wordless | a second and a half of digital zero, then the rewind: four seconds of the first telling running backwards before the voice names where it is going |
| S03 | 139.35 | 145 | 5.65 | wordless | Shot K, second use, on the viola's last D; the lift has just begun when the voice returns |
| S04 | 186.77 | 190.5 | 3.73 | beat | the printed rule stands to be read; the cut to the tag |
| S05 | 202.32 | 211.5 | 9.18 | wordless | the plate goes, the lot waits two seconds, THE STRIKE, and the five seconds after it |
| S06 | 251.05 | 258.8 | 7.75 | wordless | the lights run downhill and the water begins to level: clarinet and flute |
| S07 | 284.33 | 292.5 | 8.17 | wordless | the figures go; the last two seconds of the approach; the water meets THE FOLDER GATE: harp chord and one timpani stroke; the camera passes through |
| S07 | 306.28 | 318.5 | 12.22 | wordless | the water levels, thirty to forty-six on the readout: Theme Q in the major, alone with the picture |
| S07 | 331.05 | 335.5 | 4.45 | wordless | Shot K, third use, over a held chord; it arrived on: and you stand there |
| S08 | 355.1 | 368 | 12.9 | wordless | the last two seconds of music; two bars of digital zero in which the door grows at the rate it has kept since the cut; THE DOOR; one bar of its decay with the thread through the slit |
| S09 | 398.85 | 418.5 | 19.65 | wordless | THE EXPOSURE OPENS, fourteen seconds, and four and a half seconds of the lit river at forte |
| S09 | 458.54 | 464.83 | 6.29 | wordless | white water and a blue thread; the cut to the keys, which hang for two seconds before the line |
| S10 | 467.47 | 473.25 | 5.78 | wordless | the keys are let go half a second after the word, touch the metal (key sound 3), the tag turns once and lies flat; the cut to the warm door, which has the two players and nearly three seconds before the voice |
| S10 | 485.7 | 509.5 | 23.8 | wordless | the eighty-nine stop; THE HUNDRED WITH ELEVEN WARM, held ten seconds (three still; the years begin in all eleven; one stopped tile opens for two seconds); the push into one house; the shadow enters |
| S10 | 517.88 | 523.5 | 5.62 | wordless | the pull-back: one house becomes a hundred again, eleven warm, while the shadow keeps walking; a second on the whole wall before the last line |
| S10 | 525.93 | 530.75 | 4.82 | wordless | the shadow crosses the rest of the wall; its last step leaves the frame; the cut to black on it |
| S11 | 555.6 | 566.5 | 10.9 | wordless | two words left lit; the title and Theme Q complete; Shot K's last use arrives |
| S11 | 577.89 | 581 | 3.11 | held | the lamp's pool, held two seconds after the last line of the story and one more as the page's sequence begins on it; the one string line returns |
| S12 | 599.75 | 603.94 | 4.19 | held | stop one is looked at: the clue card, the pinch replayed, the tag inset; then the page moves to the second clue |
| S12 | 606.4 | 610.46 | 4.06 | held | stop two is looked at: the blue open to 46, the folder inset; then the page moves to the third clue |
| S12 | 612.24 | 617.65 | 5.41 | held | stop three is looked at: the thread at 11 and the card slid back; then the page moves to its foot |
| S12 | 646.2 | 660 | 13.8 | wordless | the address at reading size; the credits finish their rise over the delta as it falls back; the last picture, held, on the final chord |

27 silences, 215.77 s in all: 21 wordless (189.4 s), 5 held (22.64 s), 1 beat (3.73 s). The longest beat is 3.73 s.

## 5. The held silences

| Silence | Round 3 | Now | Note |
|---|---|---|---|
| The Holmes sentence, before a word | none | 4.0 s | New (ruling 42). The script proposed 4.5 s. |
| The car alone, between Here it is and Go on, look at it | 6.3 s | 5.87 s | One bar out: the prologue has already begun the film. |
| The end card, halted, before a word | 6.0 s | 5.5 s | |
| After would you have bought it? | 2.0 s | 2.38 s | |
| After Keep your answer (digital zero) | 2.1 s | 130.208 to 132, 1.792 s | The line is longer (So, honestly:); the zero keeps a second and a half. |
| The lot waits before the strike | 3.3 s | 202.5 to 205.5, 3.0 s | The question is nine and a half seconds now. |
| After the strike | 5.17 s | the same, 206.333 to 211.5 | Protected. |
| Two bars before the door (digital zero) | 5 s | the same, 357.5 to 362.5 | N0803 ends 2.4 s before it. |
| After the door, before a word | 5.5 s | 5.5 s | |
| The dark, from the door's blow to the opening | 32.5 s | 37.5 s | Two bars back: the storyteller says thirty seconds of words there. |
| The lit river before the voice | 7 s | 4.5 s | As the script. |
| After the eighty-nine stop, before the camera moves | 10 s | 10.0 s | Ruling 38. |
| Before Both are true | 1.3 s | 2.58 s | |
| After Both are true | 3.4 s | 5.62 s | |
| The wall after the last line of S10 | 4.8 s | 4.07 s | One bar out. |
| The lamp's pool after the last line of the story | 3.0 s, then black | 2.11 s, then the page's sequence begins on the same pool | |

## 6. What stayed, and why

| What | Where | Why it did not move from the clock map |
|---|---|---|
| Shot K | 30, 140, 330, 563.5 | four uses of 120 frames. The third arrives in the comma before: and you stand there (N0707 is placed for it, at 323.3) |
| The strike and the two gates | 205.5, 287, 362.5 | cued to the music: Theme R closes onto them. The approaches arrive on them |
| The five seconds after the strike | 206.333 to 211.5 | whole: N0503 starts at 211.5 |
| The two bars of digital zero | 357.5 to 362.5 | whole: N0803 ends at 355.1, 2.4 s before them; the door's approach fills them, not sound |
| The first two levellings | 255.5 to 262.5, 307.5 to 318.5 | cued to the music; seven and eleven seconds as before |
| The opening of the exposure | 400 to 414 | fourteen seconds from a bar line, as the script |
| The lights let go | 248.5 | on: let them run (N0602 is placed for it) |
| The stones' first click and Theme R | 170 | a bar line, under before the car can talk you into anything |
| The three Walk aways, the white current, the bloom | 437.5, 440, 442.5; 444; 445 | on bar lines, a bar apart, as in round 3: the best-cut passage in the film keeps its shape |
| The tiles' rhythm | 478.167, 479.667, 481.167; 487.5 to 490 | as in round 3; N1002 ends on the frame they first divide, and N1003 ends 1.8 s before the eighty-nine stop |
| The hundred with eleven warm | 490 to 500 | ten seconds before any move, without a voice (ruling 38) |
| The title, the last Shot K | 557, 563.5 | the music's; N1102 ends 1.4 s before the title forms |

## 7. What the lock could not make true

Nothing.

## 8. Every hard cut against the words (on the record; nothing here needs a ruling)

- N0504 is placed across a sequence line on purpose: The other twenty-six is said as the camera reaches the quarter lamp, on the line between S05 and S06.
- N0701 is placed across a sequence line on purpose: On to the folder is said over the levelled river, in the last bar of S06; the folder arrives on the cut.
- S02.2b at 56 is inside N0202_2, between two words (clean ends 55.87, the begins 56.17; the voice does not stop there): It's clean, the miles are low, and the seller couldn't be nicer..
- S02.2c at 57.125 is inside N0202_2, between two words (low ends 57.05, and begins 57.29; the voice does not stop there): It's clean, the miles are low, and the seller couldn't be nicer..
- S07.2 at 271.542 is inside N0702_2, in a pause the voice makes: So ask anyway: at how many curbs is there a folder like this one?.
- S07.7 at 330 is inside N0707_2, between two words (stand ends 329.89, and begins 330.11; the voice does not stop there): It's an uncomfortable place to stand, and you stand there..
- N0203_2 begins 8.8 frames after the cut S02.3 at 60.625 (the editing bible asks for 12).
- N0206_1 begins 10.8 frames after the cut S02.6 at 87 (the editing bible asks for 12).
- N0207_2 begins 9.6 frames after the cut S02.7a at 91.5 (the editing bible asks for 12): meant. You drive home. is said over the keys, and this sentence lands on the door with the music's mezzo forte.
- N0207_3 begins 10.6 frames after the cut S02.7b at 95.5 (the editing bible asks for 12).
- N0502_1 begins 6 frames after the cut S05.2 at 193.5 (the editing bible asks for 12).
- N0702_1 begins 9.6 frames after the cut S07.1 at 265 (the editing bible asks for 12).
- N0803_2 begins 2.9 frames after the cut S08.2 at 347 (the editing bible asks for 12).

## 9. Reading time of the type, after the lock

Strings held for less than 1.5 s and 0.3 s a word (the counter and the readout are not read once and are left out).

| String | Words | Held, s | Needs, s |
|---|---|---|---|
| none | | | |

## 10. Added by the rulings, and removed

Added (each carries `src: "edit"`, its ruling and its reason in `events.json`):

| Sequence | List | Event | From | To | Ruling | What |
|---|---|---|---|---|---|---|
| S00 | shots | S00.1 | 0 | 1.5 | 42 | Black, #07090b. Room tone |
| S00 | shots | S00.2 | 1.5 | 14.875 | 42 | The Holmes sentence sets whole and plain on the black, with its attribution, and holds, still: four seconds to read it before the voice, then under N0001. Nothing is struck and nothing dims |
| S00 | shots | S00.3 | 14.875 | 27.708333333333332 | 42 | Under N0002 the sentence stays and the black behind it opens very slowly, low in the frame, to one lamp's pool of light on wet ground: the image the film ends on, with nothing in it |
| S00 | shots | S00.4 | 27.708333333333332 | 30 | 42 | On with a used car the type goes, all at once, over twelve frames. The pool of light holds alone, and the cut to Shot K (the same lamp, at dusk, with the car under it) comes 1.18 s after the word car |
| S12 | shots | S12.1 | 580 | 581 | 45 | The lamp's pool on black, carried over from S11 without a cut; the one string line returns under it |
| S12 | shots | S12.2 | 581 | 585.25 | 45 | THE RIVER BECOMES THE PAGE. Out of the pool comes the last river of S09, white water and the blue thread, from the low camera, under Now, everything you just watched; on you can do yourself (582.5) the camera rises and the river flattens, in one move of 2.75 s, onto the page's own river, registered on its banks |
| S12 | shots | S12.3 | 585.25 | 595 | 45 | THE TOP OF THE PAGE, HELD 9.75 s with no scroll. The rest of the page draws in around its river (to 587.25); the question in the page's headline; the head of the river with its four bands, 55, 20, 15, 10; the list What could be true? Inset from 590.21: the lot of a hundred with its four groups lit |
| S12 | shots | S12.4 | 595 | 597 | 45 | The page moves down its river to the first clue, eased, 2.0 s, under Add the clues one at a time and you'll know every move: nothing has to be read while it moves |
| S12 | shots | S12.5 | 597 | 602 | 45 | STOP ONE, THE PRICE, held 5.0 s: the page's first clue card and its river pinching at the first gate and widening again with the blue at 30. The pinch is replayed once, on pinching (598.46). Inset: the price tag under the street lamp (S05.1) |
| S12 | shots | S12.6 | 602 | 603.5 | 45 | The page moves to the second clue, eased, 1.5 s |
| S12 | shots | S12.7 | 603.5 | 608.5 | 45 | STOP TWO, THE FOLDER, held 5.0 s: the second card; the blue band opens to 46 on letting it back out (604.79). Inset: the folder on the bonnet under the lamp (S07.1) |
| S12 | shots | S12.8 | 608.5 | 610.0833333333334 | 45 | The page moves to the third clue, eased, 1.58 s |
| S12 | shots | S12.9 | 610.0833333333334 | 615.0833333333334 | 45 | STOP THREE, THE MECHANIC, held 5.0 s: the third card; the blue narrows to a thread, 11. The line is 1.84 s, so the stop is mostly looked at. Inset: the card being slid back (S08.1) |
| S12 | shots | S12.10 | 615.0833333333334 | 617.0833333333334 | 45 | The page moves to its foot, eased, 2.0 s |
| S12 | shots | S12.11 | 617.0833333333334 | 627 | 45 | THE FOOT OF THE PAGE, HELD 9.92 s: What remains, and the page's decision: I will act once one action passes 85%; Buy it, 11%; Walk away, 89%; ENOUGH TO ACT. Insets, one after the other: the line of stones as it was laid (S04.4) from 617.63; the one white current with 89 at the stones (S09.5) from 621.13. The verdict has 2.95 s after the line |
| S12 | shots | S12.12 | 627 | 629.5 | 45 | THE OTHER CASES. On But it was never really about cars the used-car page slides away to the left and the thirteen other cases arrive as river shapes, each with its name, building left to right into one delta by 629.5 |
| S12 | shots | S12.13 | 629.5 | 636.4166666666666 | 45 | Three cases are brought forward in turn, each on its words and each for 2.5 s: the bank text (case 01) at 629.5, the screening test (case 03) at 632.0, the quiet friend (case 09) at 634.29 |
| S12 | shots | S12.14 | 636.4166666666666 | 647.5 | 45 | THE INVITATION. The delta stands behind. In front, from the real page, its three headings, each arriving on its words and staying: What could be true? (638.38), New evidence (640.13), What remains (641.92). On Go on (644.33) the address grows to reading size, centre, and holds to the last frame of the film |
| S13 | shots | S13.1 | 647.5 | 655.5 | 45 | The delta falls back to the ground colour in two seconds. The halted roll of the first telling re-enters at the height where it stopped and finishes its rise at the rate it stopped at, 50 px a second (of 1080): both credit lines come to rest at 655.5. The address stays at reading size; the attributions stand small at the foot |
| S13 | shots | S13.2 | 655.5 | 660 | 45 | The last picture, held 4.5 s (ruling 39: the final image is a picture): the lamp's pool on black comes up low in the frame under the credits at rest, the attributions and the address; fade over the last twelve frames |
| S02 | text | T03b | 114.875 | 132.5 | 39 | DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE |
| S05 | text | T41 | 223.5 | 230.20833333333334 | 33 | 30 |
| S08 | text | T42 | 368 | 385 | 33 | 46 |
| S09 | text | T43a | 436.542 | 444 | 33 | A known fault |
| S09 | text | T43b | 439 | 444 | 33 | Hidden damage |
| S09 | text | T43c | 441.333 | 444 | 33 | Something else |
| S00 | text | T44 | 1.5 | 28.208 | 42 | When you have eliminated the impossible, whatever remains, however improbable, must be the truth. |
| S00 | text | T45 | 1.5 | 28.208 | 42 | SHERLOCK HOLMES · IN ARTHUR CONAN DOYLE'S THE SIGN OF THE FOUR · 1890 |
| S12 | text | T46 | 586 | 595 | 45 | What Remains |
| S12 | text | T39 | 586 | 660 | 45 | github.com/apollostream/what-remains |
| S12 | text | T26a | 627 | 649.5 | 45 | Bank text scam |
| S12 | text | T27a | 627.208 | 649.5 | 45 | DNA match |
| S12 | text | T28a | 627.375 | 649.5 | 45 | Screening test |
| S12 | text | T29a | 627.583 | 649.5 | 45 | K2-18b life |
| S12 | text | T30a | 627.75 | 649.5 | 45 | Amelia Earhart |
| S12 | text | T31a | 627.958 | 649.5 | 45 | Rookie quarterback |
| S12 | text | T32a | 628.167 | 649.5 | 45 | Silent recruiter |
| S12 | text | T33a | 628.333 | 649.5 | 45 | Layoffs |
| S12 | text | T34a | 628.542 | 649.5 | 45 | Quiet friend |
| S12 | text | T35a | 628.75 | 649.5 | 45 | Government shutdown |
| S12 | text | T36a | 628.917 | 649.5 | 45 | Walnut headline |
| S12 | text | T37a | 629.125 | 649.5 | 45 | AI essay |
| S12 | text | T38a | 629.292 | 649.5 | 45 | El Nino |
| S13 | text | T22 | 647.5 | 660 | 45 | CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON |
| S13 | text | T23 | 647.5 | 660 | 45 | DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE |
| S13 | text | T40 | 647.5 | 660 | 45 |  |
| S00 | picture | prologue-sentence | 1.5 | 28.208 | 42 | the Holmes sentence stands whole on the black with its attribution; it is read before it is answered |
| S00 | picture | prologue-pool | 14.875 | 30 | 42 | behind the sentence the black opens very slowly, low in the frame, to one lamp's pool of light on wet ground, with nothing in it: Shot K's framing at night, the last image of S11 |
| S00 | picture | prologue-type-goes | 27.708333333333332 | 28.208 | 42 | on with a used car the sentence and its attribution go, all at once, over twelve frames; the pool of light is left alone |
| S01 | picture | prologue-cut | 30 |  | 42 | CUT from the empty pool of light to Shot K: the same lamp and the same framing, at dusk, with the car under it. There is no black between them |
| S01 | picture | hand-over | 46.75 | 48.75 | 36 | THE HAND-OVER, one idea: the dusk exposure opens toward paper white and the drawing is found beneath it, its shapes registered to Shot K's (lamp post, car, kerb line stay where they are). No bands, no thresholds |
| S02 | picture | car-turns | 48.5 |  | 36 | the car, the last shape to turn, becomes the drawn car on You've |
| S04 | picture | stones-pointed-at | 177.125 | 180.792 | 33 | See the line of stones? That's your eighty-five: the stones stand complete and alone on the lot, with their tag; nothing new arrives |
| S05 | picture | plate-sound | 197.542 |  | 40 | the blue figure of the plate, .20, is lit on One in five |
| S05 | picture | plate-others | 201.125 |  | 40 | the three other figures of the plate are lit on more than half |
| S05 | picture | thirty | 223.5 | 230.20833333333334 | 33 | the figure 30 stands at the blue group: eleven of thirty-seven |
| S07 | picture | count-against-share | 302.042 | 307.5 | 33 | COUNT AGAINST SHARE, on its sentence: the frame has thinned to 1,670 lights of 3,725, and the camera rises so that the blue strand's width across the marked near row can be read; the levelling that widens it begins at 307.5 |
| S10 | picture | hundred-held | 490 | 500 | 38 | THE HUNDRED WITH ELEVEN WARM, held with no camera move: the image the film leaves |
| S10 | picture | tile-opens | 495.5 | 497.5 | 38 | ONE STOPPED TILE OPENS for two seconds and shows what was spared, then goes back to its coal |
| S10 | picture | push-in | 500 | 507.5 | 38 | the camera pushes from the wall toward one warm tile, left of centre, until it nearly fills the frame |
| S10 | picture | one-house | 507.5 | 514.375 | 38 | one house, close: the years go on in it; the long shadow enters from the right and passes it |
| S10 | picture | pull-back-out | 514.375 | 522.5 | 38 | the camera pulls back from the one house until all hundred stand again, eleven warm; the shadow keeps its stride across the foot of the frame |
| S10 | picture | all-hundred | 522.5 | 530 | 38 | all hundred, eleven warm, no camera move; the shadow crosses the foot of the whole wall and its last step leaves at 529.7 |
| S12 | picture | pool-carried | 580 | 581 | 45 | the lamp's pool on black, carried over from S11 without a cut |
| S12 | picture | river-returns | 581 | 582.5 | 45 | out of the pool comes the last river of S09, white water and the blue thread, from the low camera |
| S12 | picture | river-becomes-page | 582.5 | 585.25 | 45 | THE RIVER BECOMES THE PAGE: the camera rises and the river flattens onto the page's own river, registered on its banks; the film's narrows are the page's pinches (ruling 47) |
| S12 | picture | page-draws-in | 585.25 | 587.25 | 45 | the rest of the page draws in around its river: the headline, the list, the sticky bar BELIEF NOW |
| S12 | picture | page-top-held | 585.25 | 595 | 45 | the top of the page, held, no scroll: the question, the four bands 55 / 20 / 15 / 10, What could be true? |
| S12 | picture | inset-lot | 590.2083333333334 | 595 | 45 | INSET: the lot of a hundred with its four groups lit, the frame in which your curb is framed. The page's four bands are the lot's four groups, in the same order and colours |
| S12 | picture | page-move-1 | 595 | 597 | 45 | the page moves down its river, eased in and out; nothing on it has to be read while it moves |
| S12 | picture | page-stop-price | 597 | 602 | 45 | STOP ONE: the price. The clue card It is priced 15% under similar listings; the river pinches at the first gate and widens again with the blue at 30 |
| S12 | picture | inset-tag | 597.75 | 602 | 45 | INSET: the price tag under the street lamp |
| S12 | picture | page-pinch | 598.4583333333334 | 600.958 | 45 | the page replays the pinch once, as the film's river did it: the banks close to the share that survives the price, and open again with the blue at 30 |
| S12 | picture | page-move-2 | 602 | 603.5 | 45 | the page moves down its river, eased in and out; nothing on it has to be read while it moves |
| S12 | picture | page-stop-folder | 603.5 | 608.5 | 45 | STOP TWO: the folder. The clue card The seller has a full folder of service records; the blue band opens to 46 |
| S12 | picture | inset-folder | 603.9166666666666 | 608.5 | 45 | INSET: the folder on the bonnet under the lamp |
| S12 | picture | page-widen | 604.7916666666666 | 607.292 | 45 | the blue band opens from 30 to 46 on letting it back out |
| S12 | picture | page-move-3 | 608.5 | 610.0833333333334 | 45 | the page moves down its river, eased in and out; nothing on it has to be read while it moves |
| S12 | picture | page-stop-mechanic | 610.0833333333334 | 615.0833333333334 | 45 | STOP THREE: the mechanic. The clue card The seller would rather I did not take it to my own mechanic; the blue narrows to a thread, 11 |
| S12 | picture | inset-card | 610.4166666666666 | 615.0833333333334 | 45 | INSET: the card being slid back; the slide itself runs 610.92 to 612.92 |
| S12 | picture | page-move-4 | 615.0833333333334 | 617.0833333333334 | 45 | the page moves down its river, eased in and out; nothing on it has to be read while it moves |
| S12 | picture | page-foot-held | 617.0833333333334 | 627 | 45 | the foot of the page, held: I will act once one action passes 85%; Buy it 11%; Walk away 89%; ENOUGH TO ACT |
| S12 | picture | inset-stones | 617.625 | 620.625 | 45 | INSET: the line of stones as it was laid, on your line of eighty-five |
| S12 | picture | inset-white-river | 621.125 | 627 | 45 | INSET: the one warm white current with 89 at the stones, on the verdict we reached: walk away, at eighty-nine |
| S12 | picture | page-slides-away | 627 | 629.5 | 45 | the used-car page slides away to the left; the thirteen other cases arrive as river shapes and stand as one delta |
| S12 | picture | case-01 | 627 | 649.5 | 45 | case 1: Bank text scam, as a river shape in the delta |
| S12 | picture | case-02 | 627.208 | 649.5 | 45 | case 2: DNA match, as a river shape in the delta |
| S12 | picture | case-03 | 627.375 | 649.5 | 45 | case 3: Screening test, as a river shape in the delta |
| S12 | picture | case-04 | 627.583 | 649.5 | 45 | case 4: K2-18b life, as a river shape in the delta |
| S12 | picture | case-05 | 627.75 | 649.5 | 45 | case 5: Amelia Earhart, as a river shape in the delta |
| S12 | picture | case-06 | 627.958 | 649.5 | 45 | case 6: Rookie quarterback, as a river shape in the delta |
| S12 | picture | case-07 | 628.167 | 649.5 | 45 | case 7: Silent recruiter, as a river shape in the delta |
| S12 | picture | case-08 | 628.333 | 649.5 | 45 | case 8: Layoffs, as a river shape in the delta |
| S12 | picture | case-09 | 628.542 | 649.5 | 45 | case 9: Quiet friend, as a river shape in the delta |
| S12 | picture | case-10 | 628.75 | 649.5 | 45 | case 10: Government shutdown, as a river shape in the delta |
| S12 | picture | case-11 | 628.917 | 649.5 | 45 | case 11: Walnut headline, as a river shape in the delta |
| S12 | picture | case-12 | 629.125 | 649.5 | 45 | case 12: AI essay, as a river shape in the delta |
| S12 | picture | case-13 | 629.292 | 649.5 | 45 | case 13: El Nino, as a river shape in the delta |
| S12 | picture | case-forward-01 | 629.5 | 632 | 45 | case 1 (the bank text) is brought forward on its words, with its question in the page's headline face, and goes back as the next comes |
| S12 | picture | case-forward-03 | 632 | 634.2916666666666 | 45 | case 3 (the screening test) is brought forward on its words, with its question in the page's headline face, and goes back as the next comes |
| S12 | picture | case-forward-09 | 634.2916666666666 | 636.4166666666666 | 45 | case 9 (the quiet friend) is brought forward on its words, with its question in the page's headline face, and goes back as the next comes |
| S12 | picture | heading-1 | 638.375 | 644.3333333333334 | 45 | the page's heading What could be true?, from the real page, arrives on its words and stays |
| S12 | picture | heading-2 | 640.125 | 644.3333333333334 | 45 | the page's heading New evidence, from the real page, arrives on its words and stays |
| S12 | picture | heading-3 | 641.9166666666666 | 644.3333333333334 | 45 | the page's heading What remains, from the real page, arrives on its words and stays |
| S12 | picture | address-grows | 644.3333333333334 | 645.333 | 45 | on Go on, ask it something the address grows to reading size, centre, and holds to the last frame |
| S13 | picture | delta-falls-back | 647.5 | 649.5 | 45 | the delta of thirteen falls back to the ground colour |
| S13 | picture | credit-finishes | 647.5 | 655.5 | 45 | the halted roll re-enters where it stopped and resumes at the same rate: the first line from y 900 to y 500, the second 190 px under it; at rest from 655.5 to the end |
| S13 | picture | last-card | 655.5 | 660 | 45 | the last picture, held (ruling 39: the final image is a picture): the lamp's pool on black comes up under the credits at rest; the attributions; the address at reading size |
| S13 | picture | final-fade | 659.5 | 660 | 45 | fade to #07090b over the last twelve frames |
| S00 | music | m-head-room | 0 | 1.5 | 44 | room tone only: the film's first black |
| S00 | music | m-prologue-viola | 1.5 | 38.5 | 42 | the Iowa viola alone holds the first note of Theme Q, without beginning the theme: the question is not asked until the kerb. Under N0002 a second desk joins on the fifth. The held note carries across the cut and under Shot K, so the score is sounding from the first frame of type |
| S04 | music | m-d-held | 145 | 153.167 | 44 | the last D does not die: the violas and cellos hold it on, pianissimo, under the lift and the narrator, until the first group lights and it becomes the strings' D of the belief chord |
| S09 | music | m-chord-under-voice | 418.5 | 444 | 44 | the tutti comes down to piano and holds the whole belief chord under the narrator, thinned to a held texture: every choir still sounding, so that each Walk away has something to move |
| S10 | music | m-two-players-walk | 507.5 | 530 | 44 | the two players go on, the violin's line and the viola under it, through the shadow's walk, the pull-back and the last line of the sequence; they stop with the last footstep, on the cut to black |
| S11 | music | m-line-under-k | 563.5 | 573 | 44 | after the glockenspiel's D the one string line goes on alone under the last Shot K and the dusk going to night: the last music of the story |
| S12 | music | m-line-returns | 580 | 582.5 | 45 | the one string line that stopped before the last line of S11 returns under the pool and the river |
| S12 | music | m-page-chamber | 582.5 | 627 | 45 | chamber scoring, so the page can be heard to be handled: piano, pizzicato strings, clarinet; Theme R in the major, one closing at each of the three stops |
| S12 | music | m-chaconne-little | 627 | 636.4166666666666 | 45 | the chaconne of draft 2 in little: thirteen small entries as the thirteen cases arrive, one crescendo to mezzo forte; the three forward cases each take a solo colour |
| S12 | music | m-theme-q-quiet | 636.4166666666666 | 647.5 | 45 | Theme Q complete, quietly, with its cadence, under Whatever you're wondering about; the last chord is held into the credits |
| S13 | music | m-final-chord | 647.5 | 660 | 45 | the D major chord, the belief chord at its final balance, decaying; the reverberation runs to the last frame |
| S13 | music | m-glock-2 | 655.5 |  | 45 | the glockenspiel D once more, as the roll comes to rest and the last picture holds |
| S00 | sound | s-room-open | 0 | 14.875 | 42 | room tone, very low (director's ruling 30) |
| S00 | sound | s-street-bed-0 | 14.875 | 32.5 | 42 | very faintly, the street bed of S01 fades up under the pool of light, so that the cut to the kerb is a cut in picture only |
| S12 | sound | s-none | 581 | 660 | 45 | none but the page: no clicks, no interface sounds |

Removed (the draft 2 script's credits sequence, its old S12, is not built at all: S12 the page and S13 the credits replace it):

| List | Event | Script | Why |
|---|---|---|---|
| shots | S01.1 | 0 to 2.5 | the black before the car: the prologue ends on the empty pool of light and cuts straight to Shot K (ruling 42) |
| shots | S02.2a | 29 to 31.3 | the door panel: the line holds two inserts, not three (round 2) |
| shots | S11.7 | 555.5 to 557.5 | the black after the story: the lamp's pool is carried into the page's sequence without a cut (rulings 39 and 45) |
| picture | last-black | undefined to  | the cut to black after the last line: the pool holds and the page's sequence begins on it |
| music | m-tacet-open | 0 to 11 | the silent opening: the prologue's held viola note sounds from the first frame of type and carries under Shot K (rulings 42 and 44) |
| sound | s-nothing-open | 0 to 5 | the head's room tone is the prologue's now (s-room-open), and the street bed fades up under the pool |

## 11. The approaches (ruling 32: the approach is the clock)

**approach-quarter-lamp**: the lamp at a quarter (lamp 36, green group). First seen 226.583, reached 232.5 (5.917 s). the camera leaves the crane position and comes down toward the green group at one rate, from the first word of As for the luck you felt, arriving close on the quarter lamp on the sequence line.

| At | Seconds to go | Distance left | Size against first sight | What |
|---|---|---|---|---|
| 229.84 | 2.66 | 45% | 2.2 times | eleven of these curbs has been said; the lamp is the centre of the frame |
| 230.26 | 2.24 | 38% | 2.6 times | The other twenty-six begins: the camera is arriving at one of them |

**approach-weir**: the paper weir (gate 2), a thing with height, a lit face and a shadow. First seen 271.542, reached 287 (15.458 s). first seen far downstream on the cut from the folder, small and in haze; the camera closes on it at one rate, with no ease, until the leading lights meet its face.

| At | Seconds to go | Distance left | Size against first sight | What |
|---|---|---|---|---|
| 279 | 8 | 52% | 1.9 times | the blue opening's figure sets, on Seven |
| 282.042 | 4.958 | 32% | 3.1 times | the three other figures set, on of the others |
| 284.33 | 2.67 | 17% | 5.8 times | the voice stops |
| 284.583 | 2.417 | 16% | 6.4 times | the figures go |

**approach-door**: the workshop door (gate 3), a wall of dark steel with one slit. First seen 347, reached 362.5 (15.5 s). first seen far downstream on the cut from the card; the camera closes on it at one rate through the line, the last of the music, and the two bars of digital zero, in which it is the only thing that moves.

| At | Seconds to go | Distance left | Size against first sight | What |
|---|---|---|---|---|
| 355.1 | 7.4 | 48% | 2.1 times | the voice stops |
| 357.5 | 5 | 32% | 3.1 times | the music stops on its dominant: digital zero begins |
| 360 | 2.5 | 16% | 6.2 times | the second bar of silence begins |
| 361.5 | 1 | 7% | 15.5 times | the last second: the door is taller than the frame |

The camera of every shot from S04.2 to S09.2 is in `events.json` under `shots[].camera` and, in prose, in `src/edit/EDIT_NOTES.md`.

## 12. For the other departments

- **Everyone.** The film is 660 s. Nothing is where it was: add the clock map to any time you hold from round 3, then read section 2 for what moved beyond it. `events.json` `meta.clock_map` holds the map.
- **Prologue unit (S00, 0 to 30).** Black to 1.5; the sentence and its attribution 1.5 to 30; the pool of light opens from 14.875; sentence and pool go on the cut at 30. S01's black is 30 to 30, and with a used car is said into it.
- **The book (S01, S02, S03, S08, S10).** The hand-over is 46.75 to 48.75 and the car turns at 48.5. S02's cuts are 56, 57.125, 60.625, 67.5, 76.5, 87, 91.5, 95.5, 99, 108. The cut to the tag is no longer on a bar line: it is in the breath after And the price?. The roll: 111 to 115; type off at 132.5; the counter at 123.667; the rewind 132 to 140. S08: card laid 338, slides 342.5 to 344.5, cut to the river 347. S10: keys 462.5, let go 467.958, door 470.458, divisions from 478.167, stop 487.5 to 490, years in eleven from 493, a stopped tile opens 495.5 to 497.5, push 500 to 507.5, shadow enters 509, pull-back 514.375 to 522.5, all hundred to 530, last footstep 529.7.
- **The lot and the river (S04 to S09).** The shot plan is section 11 and `shots[].camera`. Shot K 140, the lift 145 to 152.5, the groups at 153.167, 160, 162, 162.833, the stones 170 to 173.625, the rule from 180.708. The strike 205.5; 30 from 223.5 to 230.20833333333334; the move in on the quarter lamp 226.583 to 232.5; the step back 242.667 to 248.5; first levelling 255.5 to 262.5. Folder to river 271.542; the folder gate 287 to 292.5; second levelling 307.5 to 318.5; Shot K 330. Door 362.5 to 365.5; third levelling 368 to 375.5; the camera stops by 393.5; the exposure opens 400 to 414; walk-aways 437.5, 440, 442.5; white current 444; bloom 445; 89 from 449.25. `src/timeline.d/river.json` and `src/river/check.mjs` type times that moved.
- **The app unit (S12, 580 to 647.5).** The shot list with every hold, move, inset and the words on each is in `src/edit/EDIT_NOTES.md` (The page: shot list) and in `events.json` (shots S12.1 to S12.14; picture events page-*, inset-*, case-*, heading-*). The capture must be of stops and eased moves, not one scroll.
- **Music.** The named silences of the score are `src/edit/silences.json`; everywhere else music sounds (ruling 44). New: the prologue's held viola from 1.5 to 38.5; the page's cues from 580; the final chord from 647.5. Bars in and out against round 3 are the clock map above; in addition the exposure opens at 400 (two bars later than the map), the forte hold ends at 418.5, and D major begins at 444. Theme Q on the viola now has 9.0 s. The dusk goes to night in five seconds; the one string line stops at 573 and returns at 580.
- **Sound.** Key sounds at 90, 322.875, 468.458. The first digital zero is 130.208 to 132; the second 357.5 to 362.5. Footsteps from 509 to 529.7. Stone clicks are 4.35 frames apart. The street bed fades up under the prologue's pool from 14.875 and runs to 47.5; it returns 563.5 to 581. The voice stems are `out/vo4/narration.wav` and `narration_dry.wav`, 660 s.
- **Type.** New: T44 and T45 (the prologue's sentence and attribution), T46 (the caption What Remains). Changed: T39 (the address) runs from 586 to the last frame and grows to 34 px at 644.3333333333334; T22 and T23 (the roll) are in S13, from 647.5, at rest from 655.5; T26a to T38a (the case names) stand in the delta from 627; T40 from 647.5. Gone: T24 (the silent figure's note), T25, and the case indices T26b to T38b.
- **Render and tools.** `truth/lights.mjs` FRAME is 660 s, 15840 frames, 264 bars; `src/edit/merge.mjs` reads the length from `events.json`.
- **Script.** The body of `script/shooting-script.md` for S01 to S11 is on the draft 2 script clock; S00, S12 and S13 are the writer's proposal, which this lock re-times. `truth/check_events.py` compares the script's own times with the script build (`events.json` `script_clock`).
