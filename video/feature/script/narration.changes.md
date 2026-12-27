# Narration: the storyteller rewrite, old against new

Written by `tools/narration_changes.py`; do not edit. Old: the narration of draft 2 and the first round 3 lock (`tools/before/narration.before-storyteller.json`, as recorded in `out/vo3`). New: `narration.json`. The record of the two earlier rewrites (the conversational polish and the jury's additions) is `tools/before/narration.changes.before-storyteller.md`.

## Why

The owner watched draft 2 and heard "declarative statements more suitable for captions"; they asked for a narrator who is "more natural and personable", with "a more flowing story-telling style", "transition phrases" and "more melodic and dynamic variation"; for something that answers "what the hell am I watching?"; and for the app, which "gets short shrift", to be introduced and tied to the story (DIRECTOR.md rulings 42, 43, 45).

## What was done

- **811 words became 1187; 53 lines became 61.** 8 lines are new (N0001, N0002, N0300, N1202, N1203, N1204, N1205, N1207); 2 are unchanged (N0802, N0804); the rest are re-told. The brief asked for about 1,100 words: this is 87 over. The list of first cuts at the end shows what it would cost to come down.
- **Every line keeps its job** (the Job column) and its place against the picture. Cue words are kept or re-pointed: `narration.json` has a `cue_map` with every pointer of the lock table and where it is now.
- **What makes it a storyteller and not captions:** each line now begins by taking hold of the one before (Well, And the price?, Only this time, As for the luck you felt, Oh and, So, On to, And you know what?, Did you see that?, And then, Now be fair, And yet, Think about that, Well here we are, You'd think, So ask, No, And so, Remember, Here's the hard part, Which brings us back, Only); 19 questions are asked (there were 4), most of them answered in the next breath; there are asides (before the car can talk you into anything; you can't have a quarter of a car; one polite little no; of all places); we appears where the narrator is in it too (when we stop counting; we never ruled anything out; the verdict we reached); and long sentences run among short ones (N0002, N0204, N0207, N0403, N0806, N1204, N1207 against You can't., Remember?, Both are true.).
- **Callbacks, so the film is heard as one telling:** a nice story (N0301, N0703) answers the prologue; the luck you felt (N0504) answers N0203; eighty-five and the lines of stones (N0403, N0905, N1205); one polite little no (N0806, N1204); the answer you kept (N0302, N1002); we never ruled anything out (N1102) answers most days you can't rule anything out (N0001); Go on, ask it something (N1207) answers Go on, look at it. (N0102).
- **What the picture shows is not also said.** N1203 does not read the four figures off the page; N1204 leaves eleven to the page; N0706 drops out of a hundred because the readout is counting; N1207 does not read out the address.
- **Wordless passages are the same ones**, none filled: see `wordless` in `narration.json` and A6 of the shooting script.
- **Numbers:** `node truth/audit.mjs --narration` passes: every number word is a fact.
- **One id changed:** the old N1201 is N1206 (it is now the fifth line of its sequence, and its old number is retired, not reused). All other surviving ids are unchanged.

## After draft 3: the owner's notes (2026-12-27, DIRECTOR.md D3-1 to D3-8)

Seven lines, changed in `tools/build_script.py` and recorded in `out/vo5/` (the picture is locked: no line moves its start). They are counted in the figures above and shown in their final wording in the table below; this is what each was in draft 3.

| Id | In draft 3 | Now | Note |
|---|---|---|---|
| N0102 | (the same words) | Go on, look at it. | D3-1: delivery only: the weight on GO alone, a short break, look at it light and flowing |
| N0201 | You've already decided, if you're honest. You only came to make sure. | Honestly, you've already decided. You only came to make sure. | D3-2: it was heard as you decided that you are honest; the owner's wording |
| N0300 | (nothing: about six seconds of silence after The End) | Hold on. | D3-3: the span is kept; a string pluck and this interjection about four seconds in |
| N0403 | So decide now, before the car can talk you into anything, how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. See the line of stones? That's your eighty-five. | So decide now, before the car can talk you into anything, how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. See the two lines of stones? Eighty-five, either way. | D3-5: the bar is shown for both decisions, so one line of stones no longer foreshadows walking away |
| N0603 | Funny thing: you know more than you did, and you're less sure. | Funny thing: you know more than you did, and you're less sure about the true outcome. | D3-6: less sure of what; the owner's ending. It is longer than its place in the film: see out/vo5/lines.json |
| N1004 | (the same words) | Here's the hard part. You were right to walk, and you may have walked away from a good car. Both are true. | D3-7: delivery only: a small beat, then the AND that joins the two true things is leaned on |
| N1207 | (the same words) | Whatever you're wondering about, put in what could be true, add the clues as they come, and see what remains. Go on, ask it something. | D3-8: delivery only: GO on, a clear pause, ASK it something, with a lift on ask |

## Words by sequence

| Sequence | Before | Now |
|---|---|---|
| S00 Prologue: the sentence | 0 | 66 |
| S01 The kerb | 7 | 12 |
| S02 The first telling: how it felt | 109 | 128 |
| S03 The stop | 22 | 35 |
| S04 A hundred kerbs | 104 | 121 |
| S05 The price, counted | 69 | 92 |
| S06 Ten thousand | 44 | 62 |
| S07 The folder, counted | 113 | 140 |
| S08 The small thing, counted | 77 | 94 |
| S09 What remains | 110 | 140 |
| S10 A hundred endings | 63 | 78 |
| S11 Whatever remains | 72 | 83 |
| S12 The page | 21 (the old credits line) | 136 |
| S13 Credits | 0 | 0 |
| Total | 811 | 1187 |

## Every line

| Id | Before | Now | Words | Job | What changed, and why |
|---|---|---|---|---|---|
| N0001 | (new) | That's Sherlock Holmes, and doesn't he make it sound easy? The trouble is, most days you can't rule anything out, not completely. | +22 | Greets the sentence on screen and turns it over. | NEW (ruling 42). The sentence is read by the eye; the voice answers it, with a question, and then the catch. The one spoken proper name in the film. |
| N0002 | (new) | What you've got instead is a handful of explanations, a few clues, and a decision to make before you can be sure. So how do you think then? That's what this film is about, and it starts, of all places, with a used car. | +44 | Says what the film is about and hands over to the car. | NEW (ruling 42). One unrolling thought: a list of three, a real question, the answer, and of all places as the smile. Its last words are picked up by N0101. |
| N0101 | You've found the car. | Here it is. You've found the car. | +3 | The car, found. | Here it is answers the prologue's with a used car; the old line was a bare statement to no one. |
| N0102 | Look at it. | Go on, look at it. | +2 | Makes the viewer look. | Go on makes it a nudge from a friend. Not Remember this (the ear doctor's note stands: it would announce a trick). After draft 3 (owner's note D3-1) the words are unchanged and the weight is on Go alone: GO on, a short break, look at it running on lightly, the way N1207 goes. (A first try as two sentences with Look leaned on as well was heard and not approved; a run-together G'wan is kept as an alternative take in out/vo5.) |
| N0201 | You've already decided. You only came to make sure. | Honestly, you've already decided. You only came to make sure. | +1 | Starts the hand-over to the drawing; the mistake, admitted. | The narrator is on your side and teasing. In draft 3 the aside if you're honest was heard as you decided that you are honest; the owner's wording (note D3-2) puts Honestly first, so it can only be the narrator's. The hand-over still starts as the line begins. |
| N0202 | It's clean, the miles are low, and the seller's friendly. | Well, why wouldn't you? It's clean, the miles are low, and the seller couldn't be nicer. | +6 | Three good signs, one a shot. | A question (Well, why wouldn't you?) leads in, so the list is an answer and not three captions. couldn't be nicer is how a person says friendly. The cue words clean and the (miles) are now in sentence 2. |
| N0203 | And it's priced fifteen percent under the others, so you're in luck. | And the price? Fifteen percent under everything else you've seen. You can't believe your luck. | +3 | The price, and the word luck that S05 takes back. | Asked and answered: And the price? The luck is now felt (You can't believe your luck), which N0504 answers with the luck you felt. |
| N0204 | There's even a folder, with every service and every receipt in order. Somebody cared for this car. | There's even a folder, every service and every receipt in order, which tells you somebody cared for this car. | +2 | The folder as proof of care. | One long sentence that climbs through the list and settles; which tells you shows the inference being made, which is the point of the first telling. |
| N0205 | You ask if you can take it to your own mechanic. The seller would rather you didn't. But they say it kindly, and it's a small thing. | You ask if you can take it to your own mechanic. The seller would rather you didn't. But they say it kindly, and it's such a small thing. | +1 | The request, the refusal, and the waving away. | First two sentences unchanged: they come back word for word in N0802. The last is loosened (such a small thing). |
| N0206 | So you take the keys. | So of course you take the keys. | +2 | The keys. | of course: the decision was already made. |
| N0207 | You drive home. You park it outside your door. You drive it to work in the rain. And you keep it for years. | You drive home, you park it right outside your door, it gets you to work in the rain, and the years go by. | 0 | The drive home, the door, the rain, the years. | Four separate statements, one to a shot, were the clearest case of captions read aloud. Now one sentence carried across the four pictures, each piece left in the air on its comma. Same four pieces, same pictures. |
| N0208 | It feels like a good car. | It feels like a good car, and a good decision. | +4 | The verdict of the first telling. | and a good decision names what the film is about (the prologue promised a decision) just before The End. |
| N0300 | (new) | Hold on. | +2 | Breaks the silence after The End. | NEW after draft 3 (owner's notes D3-3). The silence after The End ran about six seconds and felt too long; the span is kept, and four seconds into it, over a string pluck, the narrator cuts in lightly. Hold on, and not But wait, because the next line has its own but. |
| N0301 | But in that telling there's only one car. | It's a nice story, but there's only one car in it. | +3 | The diagnosis, after the silence. | nice story ties back to the prologue; still one short sentence, and still ends on only one car for the counter (the newcomer: say less here). |
| N0302 | Would you have bought it? Keep your answer. | So, honestly: would you have bought it? Keep your answer. | +2 | The question to the viewer; the answer kept. | So, honestly: leans in. Keep your answer. is unchanged and still stands alone after the held beat. |
| N0303 | Now go back to the curb. | Now let's go back to the curb, and take that afternoon again. | +6 | Back to the curb. | we, for the first time: let's go back. take that afternoon again says what the second half is, and N0401 finishes the sentence. |
| N0401 | From here, this car is one of a hundred you can't tell apart: the same paint, the same miles, the same friendly seller. | Only this time, the car is one of a hundred you couldn't tell apart: the same paint, the same miles, the same friendly seller. | +1 | One of a hundred. | Only this time picks up N0303, so the lift is one thought across the cut. couldn't for can't. |
| N0402 | Fifty-five of them are sound cars at a fair price, and the rest have something wrong: a fault the seller knows about, hidden damage, or something else. You're at one of these curbs, and you don't know which. | Fifty-five of them really are sound cars at a fair price. The rest have something wrong: a fault the seller knows about, hidden damage, or something else. And you're at one of these curbs, with no way of knowing which. | +2 | The four kinds; you are at one curb. | really are is fair to the car first. The three kinds are named as they light, as in round 3. The last sentence is the storyteller's and, and ends on which. Cue words hidden and or are now in sentence 2; your curb is sentence 3. |
| N0403 | Before anything happens, decide how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. That's the line of stones. | So decide now, before the car can talk you into anything, how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. See the two lines of stones? Eighty-five, either way. | +11 | The bar, set before the evidence, and pointed at. | The reason for setting it first is given as a joke (before the car can talk you into anything). The stones are pointed at with a question and its answer, which also says what the line of stones is (the newcomer took it for a scratch). After draft 3 (owner's note D3-5) the picture shows the bar for both decisions, buying and walking away, so the words are See the two lines of stones? Eighty-five, either way.: one line of stones alone foreshadowed walking away. |
| N0404 | There's just one rule. Don't ask what it means. Ask at how many curbs it would happen. | From here on, there's just one rule. Don't ask what it means. Ask at how many curbs it would happen. | +3 | The rule. | From here on leads in. The two sentences of the rule are unchanged and printed as spoken. |
| N0501 | First, the price. | Start with the price. | +1 | Chapter: the price. | Start with, an invitation, for First. |
| N0502 | How often is a sound car priced like that? One in five. But with something wrong, it's more than half. | How often does a perfectly sound car get priced like that? One time in five. But a car with something wrong? More than half the time. | +6 | The rule's question asked of the price. | Two questions, two answers, the second question higher: the melodic shape the owner asked for. One time in five for One in five (rhythm; same fact). |
| N0503 | So sixty-three go dark, and you're not at any of those. Thirty-seven are left, and eleven of them are sound. That's about thirty out of a hundred. | Sixty-three just went dark. Those are the curbs where this price doesn't happen, so you're not at any of them. That leaves thirty-seven. Only eleven of them are sound, which comes to about thirty out of a hundred. | +11 | What the strike did; the thirty. | Says why the dark lamps do not matter (this price doesn't happen there), which the old line asserted. That leaves thirty-seven has its own sentence so that the cue word thirty is found once. comes to about thirty: the sum done aloud. |
| N0504 | You called it luck, but luck is only eleven of these curbs. The other twenty-six have this price too. | As for the luck you felt, it's only eleven of these curbs. The other twenty-six have the same price, and something wrong with them. | +5 | Luck, answered. | As for the luck you felt answers N0203. and something wrong with them is the dry aside; nothing is said about why they have the price (the facts doctor's note stands). |
| N0601 | One lamp isn't quite out: the counts don't come out even. | Oh, and that one lamp that won't quite go out? That's just arithmetic: you can't have a quarter of a car. | +10 | The quarter lamp. | The newcomer never understood the half-lit lamp: now it is a question, and the answer is the one arithmetic joke (you can't have a quarter of a car). |
| N0602 | So step back, until each lamp is a hundred lights, ten thousand in all. Then let them run downhill and find their level. | So step back, until every lamp is a hundred lights, ten thousand in all. Then let them run downhill, like water, and find their level. | +2 | Ten thousand; the lights become water. | So follows from the joke (to be exact, step back). like water gives the levelling its picture in two words. Cue words ten, let, run kept in their sentences. |
| N0603 | You know more than you did, and you're less sure. | Funny thing: you know more than you did, and you're less sure about the true outcome. | +6 | More known, less sure. | Funny thing: makes it something noticed, not declared. After draft 3 (owner's note D3-6) it says what you are less sure of: about the true outcome. |
| N0701 | Now the folder. | On to the folder. | +1 | Chapter: the folder. | On to, for Now the. |
| N0702 | You wanted this to be true. Notice that, and ask anyway: at how many curbs is there a folder like this one? | You wanted this one to be true, and wanting is exactly when we stop counting. So ask anyway: at how many curbs is there a folder like this one? | +7 | The wish, owned up to; the question asked anyway. | wanting is exactly when we stop counting: the why, and we, so the narrator is in it too. The question is unchanged and still follows ask anyway and its breath (the cut is in that pause). |
| N0703 | And here the first telling was right. Seven sound cars in ten have a folder like this, and of the others, only about one in three. | And you know what? Your first story got this right. Seven sound cars in ten have a folder like this, and of the others, only about one in three. | +3 | The first telling was right about the folder. | And you know what? Your first story got this right: generous, and story for the crew's word telling. The two counts are unchanged; they are now sentence 3. |
| N0704 | A clue can only ever put lights out, so even the sound cars lose some. | Did you see that? A clue can only ever put lights out, so even the sound cars lost some. | +4 | A clue only removes. | Did you see that? makes the gate something we both just watched. Past tense (lost), because it has happened. |
| N0705 | But the others lose more, and what you believe doesn't go by the count. It goes by the share. | But the others lost far more, and what you believe doesn't go by the count. It goes by the share: by how much of what's left is sound. | +9 | Count against share: the idea of the film. | The newcomer and the programmer: the central idea went by in one sentence. far more is leaned on, and the share is then said in plain words (by how much of what's left is sound). The cue word count is where it was. |
| N0706 | Thirty out of a hundred becomes forty-six. | So the folder did help: thirty has become forty-six. | +2 | Thirty to forty-six. | So the folder did help: the figure is given its meaning. out of a hundred is dropped here; the readout carries it. |
| N0707 | Forty-six isn't enough to buy, and it isn't enough to leave. It's an uncomfortable place to stand, and you stand there. | But forty-six isn't enough to buy, and it isn't enough to leave. It's an uncomfortable place to stand, and you stand there. | +1 | The uncomfortable middle. | But answers did help. The last sentence is unchanged: the cut to Shot K is on and you stand there. |
| N0801 | Then the small thing. | And then, the small thing. Remember? | +2 | Chapter: the small thing. | And then, and Remember?: a storyteller reaching back for something the listener waved away. |
| N0802 | You ask if you can take it to your own mechanic. The seller would rather you didn't. | You ask if you can take it to your own mechanic. The seller would rather you didn't. | 0 | The echo. | Unchanged, word for word the first two sentences of N0205. |
| N0803 | Be fair: the seller of a sound car can say that. Eight out of a hundred do, but with something wrong it's about half. | Now, be fair. The seller of a sound car might say that too: people are busy. Eight out of a hundred do. But when there's something wrong, it's about half. | +6 | Fairness to the seller; the two counts. | Now, be fair, and a shrug (people are busy) before the numbers. Eight out of a hundred do is unchanged. The turn on But when there's something wrong. |
| N0804 | The seller is still friendly, and the folder is still full. | The seller is still friendly, and the folder is still full. | 0 | After the door: nothing visible has changed. | Unchanged. The jury's best line; it is the stillest moment in the film and any softening would cost it. |
| N0805 | But forty-six falls to eleven. | And yet forty-six has fallen all the way to eleven. | +5 | Forty-six to eleven. | And yet turns it; all the way falls with the readout. eleven is still the last word. |
| N0806 | It was the shortest moment of the day, and it moved you further than anything else. | Think about that: the shortest moment of the whole afternoon, one polite little no, moved you further than anything else. | +4 | The smallest moment moved you most. | Think about that, and the aside one polite little no, which comes back over the page (N1204). |
| N0901 | Almost all of it is dark now. But the dark isn't a warning, it's just what didn't happen. | Well, here we are, with almost everything gone dark. But the dark isn't a warning: it's just the afternoons that didn't happen. | +4 | The dark is not a warning. | Well, here we are: company in the dark. the afternoons that didn't happen for what didn't happen: it says what a dark light is, in the film's own word for S10. |
| N0902 | Let your eyes adjust, because what's left is all there is. | Give your eyes a moment, because what's left, however faint, is all there is. | +3 | Before the exposure opens. | Give your eyes a moment for the instruction Let your eyes adjust. however faint is a quiet echo of however improbable. |
| N0903 | You still can't say what's wrong. A known fault is at forty-six, right where the sound car stood. That wasn't enough to buy, and it isn't enough to name the fault. | You'd think by now you could say what's wrong with it. You can't. A known fault, the likeliest, sits at forty-six, right where the sound car stood. That wasn't enough to buy, and it isn't enough to name the fault. | +9 | You still cannot name the fault. | Sets up the expectation and takes it away (You'd think by now ... You can't.), which is how the thought actually goes. the likeliest is added: it says why forty-six matters. The ONE HALF rule is now on sentence 3. |
| N0904 | So ask each one: what would you do? A known fault. Walk away. Hidden damage. Walk away. Something else. Walk away. | So ask a different question: for each one, what would you do? A known fault? Walk away. Hidden damage? Walk away. Something else? Walk away. | +4 | The other question; three times Walk away. | So ask a different question. The three names are asked, rising, so the three identical Walk aways answer something. Same seven pieces. |
| N0905 | Three problems, but one thing to do. That's eighty-nine out of a hundred. | Three different problems, and only one thing to do. That's eighty-nine out of a hundred, past your line of stones. | +7 | One act; eighty-nine. | different and only make the first sentence a small surprise, not a slogan. past your line of stones pays off N0403 in words (the newcomer: the 89 is tiny). |
| N0906 | You don't know what's wrong with this car. But you know what to do about it. | No, you still don't know what's wrong with this car. But you do know what to do about it. | +3 | You know what to do. | No, you still don't answers the question N0903 raised; do carries the turn. |
| N1001 | So you hold out the keys. | And so you thank them, and hold out the keys. | +4 | The keys, given back. | you thank them: the seller is never accused, and the listener is told what kind of person walks away. |
| N1002 | You kept an answer. This is what leaving costs. | Remember the answer you kept? This is the other side of it: what leaving costs. | +6 | The kept answer; the cost. | A question that reaches back to N0302. the other side of it is true whichever answer was kept (the cinema doctor's note stands). |
| N1003 | Here are a hundred afternoons that went exactly like this one. In eleven of them, the car is good, and stays good. | Picture a hundred afternoons that went exactly like this one. In eleven of them, the car is good, and it stays good. | 0 | A hundred afternoons; eleven good. | Picture, an invitation, for Here are. it stays good. |
| N1004 | You were right to walk, and you may have walked away from a good car. Both are true. | Here's the hard part. You were right to walk, and you may have walked away from a good car. Both are true. | +4 | Right to walk, and the cost. Both are true. | Here's the hard part leads in, quietly. The sentence and Both are true. are unchanged; the held beat is now after sentence 2. After draft 3 (owner's note D3-7) the words are the same and the and is leaned on, after a small beat: it joins two things that are both true. |
| N1005 | You'll never find out which afternoon this was. | And you'll never find out which afternoon this was. | +1 | You never find out. | And: an afterthought that is the point. |
| N1101 | A detective in a story once said: when you have eliminated the impossible, whatever remains, however improbable, must be the truth. | Which brings us back to where we began: when you have eliminated the impossible, whatever remains, however improbable, must be the truth. | +1 | The Holmes sentence, returning. | The attribution is gone (the prologue gave it): Which brings us back to where we began closes the circle. The quotation is exact, in the same four pieces. |
| N1102 | But none of the four was ever ruled out. Each lost lights, and none lost them all. So what remains isn't the truth. It's enough to act on. | Only, we never ruled anything out, did we? All four possibilities lost lights, and none lost them all. So what remains isn't the truth. It's something humbler, and more useful: enough to act on. | +6 | The correction, and the title's meaning. | Only, we never ruled anything out, did we? answers the prologue's you can't rule anything out. something humbler, and more useful gives enough to act on a small climb to land from. Cue words ruled, none, isn't are where they were. |
| N1103 | You came to make sure. You leave knowing how sure you are. | You came out here to make sure. Instead, you leave knowing how sure you are. | +3 | Came to make sure; leave knowing how sure. | came out here and Instead: the turn is said, not left to the full stop. |
| N1104 | About one time in nine, it's the car you hoped for. | And about one time in nine, it's the car you hoped for. | +1 | One time in nine. | And. |
| N1202 | (new) | Now, everything you just watched, you can do yourself. That river is a real page, called What Remains. | +18 | Introduces the page. | NEW (ruling 45). The ruling's own sentence, then the page's name. That river is a real page: the picture is turning the one into the other as it is said. |
| N1203 | (new) | Here's our afternoon on it: the same four possibilities, in the same four colors. | +14 | The used-car case on the page: the four bands. | NEW. our afternoon; the two sames echo N0401's three. |
| N1204 | (new) | Add the clues one at a time and you'll know every move: the price, pinching the blue down to thirty, then the folder, letting it back out to forty-six, and then that polite little no. | +35 | The three clues on the page, each beside its scene. | NEW. One sentence across three stops, like N0207. The page's own word, pinch. that polite little no is N0806's aside, back as a shared joke; its figure (eleven) is left to the page. |
| N1205 | (new) | At the bottom is your line of eighty-five, and beside it the verdict we reached: walk away, at eighty-nine. | +19 | The line and the verdict on the page. | NEW. your line of eighty-five; the verdict we reached. |
| N1206 (was N1201) | It doesn't care what the question is. A message from your bank. A test result. A friend who has gone quiet. | But it was never really about cars. It could be a message from your bank, or a test result, or a friend who's gone quiet. | +4 | It was never about cars: three other cases. | Was N1201 (It doesn't care what the question is. A message from your bank. A test result. A friend who has gone quiet.), the one line of the old credits. Renumbered because it is now fifth in its sequence. The three fragments are one sentence, each example still landing on its own case. |
| N1207 | (new) | Whatever you're wondering about, put in what could be true, add the clues as they come, and see what remains. Go on, ask it something. | +25 | How to use the page; the film's last words. | NEW. The page's three headings in the order you use them, ending on the title's words, what remains. Go on, ask it something gives back N0102's Go on, look at it. After draft 3 (owner's note D3-8) it is said GO on, a clear pause, ASK it something!; the words are unchanged. |

## Caption lines the owner heard (marked on the first reading of the old text)

Read aloud, these were statements laid end to end with nothing carrying one into the next: N0202, N0203, N0207 (four in a row, one a shot), N0208, N0401 and N0402 (figures recited), N0501, N0503 (three counts), N0504, N0601, N0701, N0704, N0706, N0801, N0805, N0901, N0903, N0905 (Three problems, but one thing to do. That's eighty-nine out of a hundred.), N1002, N1003, N1005, N1201 (three fragments). Lines that already talked and were kept close: N0201, N0205, N0302, N0603, N0707, N0804, N0906, N1004, N1103.

## After two read-throughs as a listener

Changed on the read-throughs, for the reasons the brief gives:

- Same shape twice running: Then there's the price / There's even a folder became And the price? / There's even a folder; the two short closers You can't believe your luck. / Somebody cared for this car. became one closer and one long sentence; And why wouldn't you? / And the price? became Well, why wouldn't you?; And the luck you felt? / And that one lamp? became As for the luck you felt / Oh, and that one lamp; three here-lines over the page (Here's / And here are / And down here is) became Here's / Add the clues / At the bottom; So try / So no in S09 became So ask / No.
- Missing transitions added: Only this time (N0401, across the cut from the rewind); As for (N0504); So (N0602, from the quarter lamp to the step back); So the folder did help (N0706); And yet (N0805); Which brings us back (N1101).
- Sounded written, loosened: before anything happens ... before the car (two befores) became So decide now, before the car can talk you into anything; this time, this car became this time, the car; we never ruled out a single one became we never ruled anything out; for much worse reasons was cut because it says more than the model does; a minute ago was cut from N0603.
- Cut for length on the second pass: and it never lets you down (N0207); and you know what that means (N0204); the second half of N0901's aside (I know how that looks).

## If it must come down to 1,100: first cuts, least loss first

| Line | Cut | Words saved |
|---|---|---|
| N1204 | Add the clues one at a time and you'll know every move: becomes Add the clues, and you'll know every move: | 4 |
| N0503 | Sixty-three just went dark: curbs where this price doesn't happen, so you're not at any of them. (one sentence) | 4 |
| N0402 | with no way of knowing which becomes and you can't tell which | 2 |
| N0403 | See the two lines of stones? Eighty-five, either way. becomes Those are the two lines of stones. | 3 |
| N0703 | And you know what? (the admission stands without it) | 4 |
| N0903 | the likeliest, | 2 |
| N0806 | Think about that: | 3 |
| N0002 | That's what this film is about, and it starts becomes It starts | 7 |
| N1207 | add the clues as they come, | 6 |
| N1205 | and beside it the verdict we reached: becomes and the verdict: | 5 |
| N0204 | every service and every receipt in order, becomes every receipt in order, | 3 |
| N0502 | perfectly | 1 |
| N1102 | something humbler, and more useful: becomes something humbler: | 3 |
| N0705 | : by how much of what's left is sound (the picture shows it; the newcomer asked for it) | 8 |
| N0601 | the whole line (the newcomer asked for it) | 21 |

## Timing

Times in `narration.json` are on this draft's proposed film clock (the prologue first; S04 two bars longer; S07 three bars shorter; the page 62.5 s; credits 15 s; 660 s). They are hints: `earliest_start` is where the line can begin against the picture as it stands in the first round 3 lock, moved by the sequence's new start; the editor places the recorded lines.

| Id | Sequence | Proposed start | From sequence start | Est. length | Speed |
|---|---|---|---|---|---|
| N0001 | S00 | 6 | 6 | 6.81 | 0.92 |
| N0002 | S00 | 13.4 | 13.4 | 13.37 | 0.92 |
| N0101 | S01 | 35.5 | 8 | 2.64 | 0.92 |
| N0102 | S01 | 44.5 | 17 | 1.64 | 0.92 |
| N0201 | S02 | 51 | 1 | 3.48 | 0.92 |
| N0202 | S02 | 56 | 6 | 5 | 0.95 |
| N0203 | S02 | 63.5 | 13.5 | 5.32 | 0.92 |
| N0204 | S02 | 71 | 21 | 5.53 | 0.92 |
| N0205 | S02 | 80.5 | 30.5 | 8.93 | 0.92 |
| N0206 | S02 | 90.25 | 40.25 | 2.13 | 0.95 |
| N0207 | S02 | 92.95 | 42.95 | 11.25 | 0.92 |
| N0208 | S02 | 107.5 | 57.5 | 3.15 | 0.88 |
| N0300 | S03 | 122.5 | 5 | 0.81 | 0.92 |
| N0301 | S03 | 124 | 6.5 | 3.31 | 0.92 |
| N0302 | S03 | 128.5 | 11 | 3.98 | 0.92 |
| N0303 | S03 | 138 | 20.5 | 3.58 | 0.92 |
| N0401 | S04 | 147.75 | 5.25 | 6.92 | 0.92 |
| N0402 | S04 | 155.5 | 13 | 12.26 | 0.92 |
| N0403 | S04 | 168.5 | 26 | 11.88 | 0.92 |
| N0404 | S04 | 181 | 38.5 | 6.71 | 0.92 |
| N0501 | S05 | 193 | 0.5 | 1.36 | 0.92 |
| N0502 | S05 | 197 | 4.5 | 8.82 | 0.92 |
| N0503 | S05 | 214 | 21.5 | 12.16 | 0.92 |
| N0504 | S05 | 226.9 | 34.4 | 7.37 | 0.92 |
| N0601 | S06 | 235.5 | 0.5 | 6.29 | 0.96 |
| N0602 | S06 | 242.2 | 7.2 | 7.64 | 0.92 |
| N0603 | S06 | 257.95 | 22.95 | 4.51 | 0.96 |
| N0701 | S07 | 263 | 0.5 | 1.36 | 0.92 |
| N0702 | S07 | 265 | 2.5 | 8.76 | 0.92 |
| N0703 | S07 | 276 | 13.5 | 9.21 | 0.92 |
| N0704 | S07 | 293 | 30.5 | 5.98 | 0.92 |
| N0705 | S07 | 299.5 | 37 | 8.48 | 0.92 |
| N0706 | S07 | 317 | 54.5 | 2.75 | 0.92 |
| N0707 | S07 | 320.8 | 58.3 | 6.95 | 0.9 |
| N0801 | S08 | 330.5 | 0.5 | 2.37 | 0.92 |
| N0802 | S08 | 333.5 | 3.5 | 5.42 | 0.92 |
| N0803 | S08 | 339.75 | 9.75 | 9.93 | 0.92 |
| N0804 | S08 | 363 | 33 | 3.44 | 0.88 |
| N0805 | S08 | 367.4 | 37.4 | 3.03 | 0.92 |
| N0806 | S08 | 371.2 | 41.2 | 5.81 | 0.92 |
| N0901 | S09 | 378 | 0.5 | 6.81 | 0.92 |
| N0902 | S09 | 385.8 | 8.3 | 4.14 | 0.92 |
| N0903 | S09 | 408.5 | 31 | 12.71 | 0.92 |
| N0904 | S09 | 422.2 | 44.7 | 11.11 | 0.92 |
| N0905 | S09 | 436 | 58.5 | 6.26 | 0.92 |
| N0906 | S09 | 445 | 67.5 | 6.22 | 0.88 |
| N1001 | S10 | 460 | 2.5 | 3.03 | 0.92 |
| N1002 | S10 | 468 | 10.5 | 4.87 | 0.92 |
| N1003 | S10 | 474.25 | 16.75 | 6.81 | 0.92 |
| N1004 | S10 | 505 | 47.5 | 8 | 0.9 |
| N1005 | S10 | 519.5 | 62 | 2.81 | 0.9 |
| N1101 | S11 | 530.5 | 3 | 10.41 | 0.92 |
| N1102 | S11 | 544.5 | 17 | 11.25 | 0.9 |
| N1103 | S11 | 564.75 | 37.25 | 4.96 | 0.9 |
| N1104 | S11 | 576 | 48.5 | 3.66 | 0.9 |
| N1202 | S12 | 584 | 1.5 | 5.7 | 0.92 |
| N1203 | S12 | 591.5 | 9 | 4.14 | 0.92 |
| N1204 | S12 | 599 | 16.5 | 15.95 | 0.92 |
| N1205 | S12 | 617.5 | 35 | 5.53 | 0.92 |
| N1206 | S12 | 626 | 43.5 | 8.95 | 0.92 |
| N1207 | S12 | 635.5 | 53 | 7.64 | 0.92 |
