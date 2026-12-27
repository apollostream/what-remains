# Narration: changes after the draft 2 jury (DIRECTOR.md ruling 33)

The newcomer on the jury (`out/dailies/draft2/jury_newcomer.md`) followed the argument and lost the thread at five places that a few
words mend. These are the fewest words that mend them, in the same conversational voice.

Words: 787 before, 811 now (+24). Lines changed: 5 of 53: N0301, N0402, N0403, N0503, N0601. No other line's wording changed.

| line | was | now | words | clip was, s | clip now, s | why |
|---|---|---|---|---|---|---|
| N0301 | That's how the day felt. But in that telling there's only one car. | But in that telling there's only one car. | -5 | 4.25 | 2.83 | Jury, newcomer: 'I never believed the film was over. The narrator comes back nine seconds after the title, in the same friendly voice, and explains.' The explaining sentence (That's how the day felt.) is cut, and the line is asked for 2.5 s later, so the end card is held longer in silence and the voice says less when it comes. there's only one car stays: the counter waits for it (ruling 33f). N0302 (Would you have bought it? Keep your answer.) is untouched. |
| N0402 | Fifty-five of them are sound cars at a fair price, and the rest have something wrong. You're at one of these curbs, and you don't know which. | Fifty-five of them are sound cars at a fair price, and the rest have something wrong: a fault the seller knows about, hidden damage, or something else. You're at one of these curbs, and you don't know which. | +11 | 8.74 | 13.35 | Ruling 33a; jury, newcomer, note 3: the three kinds of wrong are named as their groups light (orange, green, amber, in that order). a fault the seller knows about is the kind's full name once; from N0903 on it is A known fault. hidden damage and something else are word for word what N0904 says and what the captions print. |
| N0403 | Before anything happens, decide how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. | Before anything happens, decide how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. That's the line of stones. | +5 | 7.51 | 9.24 | Ruling 33d; jury, newcomer, note 4: the bar is pointed at once, as a thing in the picture. The stones are down by the time it is said. |
| N0503 | So sixty-three go dark, and you're not at any of those. Thirty-seven are left, and eleven of them are sound. | So sixty-three go dark, and you're not at any of those. Thirty-seven are left, and eleven of them are sound. That's about thirty out of a hundred. | +7 | 7.06 | 9.27 | Ruling 33b; jury, newcomer, note 2: Thirty out of a hundred (N0706) had never been said. Eleven of thirty-seven is 29.7 in a hundred (exactly 29.5). out of a hundred, not in a hundred, which the recogniser hears as and a hundred. The figure 30 belongs on screen here. |
| N0601 | One lamp isn't quite out. | One lamp isn't quite out: the counts don't come out even. | +6 | 2.00 | 3.79 | Jury, newcomer, note 11: 'One lamp isn't quite out is never explained. One clause would do.' Fifteen cars with hidden damage, fifty-five in a hundred of them priced low: 8.25. The clause also gives So step back (N0602) its reason. |

## Where the script asks for the lines now

`earliest_start` in `narration.json` is the script's request; the editor's placement (`src/edit/placement.json`) decides.

| line | was | now | why |
|---|---|---|---|
| N0301 | 94.5 | 97 | the end card is believed a moment longer: the voice comes 7 s after the halt, not 4.5 |
| N0402 | 131 | 130 | one second earlier, to make room for the three kinds |
| N0403 | 142.5 | 143 | N0402 is longer |
| N0404 | 150.5 | 153 | N0403 is longer; the rule still ends inside S04 |
| N0504 | 191.5 | 192 | N0503 is longer |
| N0602 | 207 | 208 | N0601 is longer; the wordless levelling after N0602 keeps ten seconds |

## The film's words for what is counted

Checked by this tool on every build: *world* is never spoken and *kerb* is never written. *curb* is said 5 times (the place you stand, one of a hundred), *lamp* 2 times (what is lit at a curb; the hundred), *light* 3 times (what a lamp becomes when you step back; the ten thousand). A curb has a lamp; a lamp is a hundred lights. No line uses one for another: S04 and S05 count curbs, S06 turns lamps into lights, and from S07 on only lights are lost. A counter on screen should therefore read curbs to the end of S05 and lights from S06 (ruling 33f).

## For the editor, the title designer and picture

- **N0402.** The three kinds are one list in one call. The words to light the groups on are in `out/vo3/lines.json` (`words`): *a fault* (orange), *hidden* (green), *or something else* (amber). The captions, if they return here, read as in S09: A known fault / Hidden damage / Something else.
- **N0403.** *That's the line of stones.* wants the stones complete and in frame before it is said, and nothing else new on screen with it.
- **N0503.** *That's about thirty out of a hundred.* is the cue for the figure 30 (ruling 33b), in the place and size the 30 to 46 and 46 to 11 figures will use.
- **N0301.** The counter stays off the end card until *there's only one car* has been said (ruling 33f).
- **S04 is now close to full.** The four lines of S04 take 35.8 s of the 39 s between the end of the lift and the end of the sequence. If the rule needs more air than that leaves, the cheapest cut is the tail of N0401 (*the same paint, the same miles, the same friendly seller*, 4.0 s shorter); a clip of N0401 without it is in `out/vo3/alt/` and is not the line of record.
- Sentence ids: N0301 has one sentence now (`N0301_2` is gone); N0403 and N0503 gain a third (`N0403_3`, `N0503_3`); N0601 stays one sentence; in N0402 the sentence count is unchanged (the list follows a colon).

---

# Narration: the conversational rewrite

Why: the film's owner listened to the recast and found every voice "a tad over-dramatized for the content", like someone
"slowly reciting the script to a stage play rather than talking naturally to a person at a cocktail party". The narration is
now written the way a person talks: contractions where they fall, clipped fragments joined with ordinary connectives, a few real
questions, plain words where a phrase sounded like an aphorism. Wording a recogniser misheard was replaced by wording it returns.

Words: 760 before, 787 now. Lines changed: 40 of 53. Largest growth of a line: +5 words.

Not changed: every number and what it is said of (appendix A5 of the shooting script is regenerated and the build asserts that
each checked phrase is spoken as written); line ids; which lines are cued and the cue times; sequence; earliest_start; pause_after;
the three *Walk away.* pieces; the quotation in N1101; *Ask at how many curbs it would happen.*; N0802 is still the first two
sentences of N0205. The source is `script/tools/build_script.py`; this file is written by `script/tools/narration_changes.py`.

## For the title designer

- **The rule card (N0404).** The first sentence of the rule is now spoken as **Don't ask what it means.** (was *Do not ask what it means.*).
  The second, *Ask at how many curbs it would happen.*, is unchanged. The card is printed as spoken, so it needs the same change.
- Any type that quotes a narration line should be checked against the table below. Not quoted on screen as far as the script says, but spoken
  differently now: *out of a hundred* (was *in a hundred*), *Hidden damage* (was *Covered damage*; the on-screen name of the kind,
  *Accident damage, covered up*, is not affected).

## For picture, music and edit

- Sentences were joined, so **sentence numbers inside a line changed** (ids such as `N0205_4` no longer exist) and words fall earlier:
  the voice is quicker and sets its own short gaps. `src/voice/timing2.changes.md` maps every old sentence id to where its words now begin.
- A line is now one call, with no built silences between its sentences. Two lines keep a held pause (`breaks` in `narration.json`):
  N0302 after the question, and N1004 before *Both are true.*

## Every changed line

| line | was | now | words | why |
|---|---|---|---|---|
| N0101 | You have found the car. | You've found the car. | -1 | Contraction. |
| N0201 | You have already decided. You only came to make sure. | You've already decided. You only came to make sure. | -1 | Contraction. |
| N0202 | It is clean. The miles are low. The seller is friendly. | It's clean, the miles are low, and the seller's friendly. | -1 | Three clipped sentences joined into one breath with a connective; contractions (the owner's own example). |
| N0203 | It is priced fifteen percent under the others. You are in luck. | And it's priced fifteen percent under the others, so you're in luck. | +0 | Joined with and ... so, the way the thought runs; contractions. |
| N0204 | There is a folder. Every service, every receipt, in order. Somebody cared for this car. | There's even a folder, with every service and every receipt in order. Somebody cared for this car. | +2 | First two fragments joined; even marks the folder as one more good sign, which is how the first telling takes it. |
| N0205 | You ask to take it to your own mechanic. The seller would rather you did not. It is said kindly. It is a small thing. | You ask if you can take it to your own mechanic. The seller would rather you didn't. But they say it kindly, and it's a small thing. | +2 | ask to was heard as asked to by both recognisers: ask if you can. Contraction. The last two flat sentences joined with but ... and; they say it kindly because it's said kindly was heard as it said kindly. |
| N0207 | You drive it home. You park it outside your door. You drive it to work in the rain. You keep it for years. | You drive home. You park it outside your door. You drive it to work in the rain. And you keep it for years. | +0 | drive it home was heard as drive at home: drive home (the next piece supplies it). And before the last piece, as a list is spoken. Pieces and cue times unchanged. |
| N0301 | That is how the day felt. In that telling there is only one car. | That's how the day felt. But in that telling there's only one car. | -1 | Contractions; but marks the turn. |
| N0401 | From here this car is one of a hundred you cannot tell apart. The same paint. The same miles. The same friendly seller. | From here, this car is one of a hundred you can't tell apart: the same paint, the same miles, the same friendly seller. | +0 | Contraction; the three fragments become one list after a colon. |
| N0402 | Fifty-five are sound cars at a fair price. The rest have something wrong. You are at one of these curbs, and you do not know which. | Fifty-five of them are sound cars at a fair price, and the rest have something wrong. You're at one of these curbs, and you don't know which. | +1 | First two sentences joined with and; of them; contractions. |
| N0403 | Before anything happens, decide how sure you must be. Eighty-five in a hundred, to buy or to leave. | Before anything happens, decide how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. | +3 | must be became need to be; say makes the bar an ordinary choice rather than a decree; in a hundred was heard as and a hundred: out of a hundred. |
| N0404 | There is one rule. Do not ask what it means. Ask at how many curbs it would happen. | There's just one rule. Don't ask what it means. Ask at how many curbs it would happen. | -1 | Contractions; just. PRINTED CARD: the rule's first sentence is now Don't ask what it means. The second is unchanged. |
| N0502 | A sound car is seldom priced like that. One in five. With something wrong, more than half. | How often is a sound car priced like that? One in five. But with something wrong, it's more than half. | +3 | The first statement became the question the rule tells you to ask; but and it's make the answer a sentence. |
| N0503 | Sixty-three go dark. You are not at any of those. Thirty-seven remain. Eleven of them are sound. | So sixty-three go dark, and you're not at any of those. Thirty-seven are left, and eleven of them are sound. | +3 | Four flat sentences became two, joined with so and and; remain became are left. |
| N0504 | You called it luck. Luck is eleven of these curbs. The other twenty-six have this price too. | You called it luck, but luck is only eleven of these curbs. The other twenty-six have this price too. | +2 | First two sentences joined with but; only. |
| N0601 | One lamp is not quite out. | One lamp isn't quite out. | -1 | Contraction. |
| N0602 | So step back, until each lamp is a hundred lights. Ten thousand. Let them run downhill, and find their level. | So step back, until each lamp is a hundred lights, ten thousand in all. Then let them run downhill and find their level. | +3 | Ten thousand joined to the sentence it completes (in all); then. |
| N0603 | You know more than you did, and you are less sure. | You know more than you did, and you're less sure. | -1 | Contraction. |
| N0702 | You wanted this. Notice that you wanted it, and ask anyway. At how many curbs is there a folder like this one? | You wanted this to be true. Notice that, and ask anyway: at how many curbs is there a folder like this one? | +0 | You wanted this, notice that you wanted it was a turn of phrase; said plainly: you wanted this to be true. The question follows a colon. |
| N0703 | Here the first telling was right. Seven sound cars in ten have a folder like this. Of the others, about one in three. | And here the first telling was right. Seven sound cars in ten have a folder like this, and of the others, only about one in three. | +3 | And; last two sentences joined; only. |
| N0704 | A clue can only put lights out. Even the sound cars lose some. | A clue can only ever put lights out, so even the sound cars lose some. | +2 | Joined with so: the second sentence follows from the first. Ever. |
| N0705 | But the others lose more. And belief is not a count. It is a share. | But the others lose more, and what you believe doesn't go by the count. It goes by the share. | +4 | Belief is not a count, it is a share was an aphorism; said plainly. isn't a count was heard as is an account by both recognisers, so the negative is carried by doesn't. |
| N0706 | Thirty in a hundred becomes forty-six. | Thirty out of a hundred becomes forty-six. | +1 | in a hundred was heard as and a hundred: out of a hundred. |
| N0707 | Forty-six is not enough to buy. It is not enough to leave. It is an uncomfortable place to stand, and you stand there. | Forty-six isn't enough to buy, and it isn't enough to leave. It's an uncomfortable place to stand, and you stand there. | -2 | Contractions; first two sentences joined with and. |
| N0802 | You ask to take it to your own mechanic. The seller would rather you did not. | You ask if you can take it to your own mechanic. The seller would rather you didn't. | +1 | Word for word the first two sentences of N0205, as before. |
| N0803 | Be fair. The seller of a sound car can say that. Eight in a hundred do. With something wrong, about half. | Be fair: the seller of a sound car can say that. Eight out of a hundred do, but with something wrong it's about half. | +3 | Be fair leads into the concession after a colon; out of a hundred; the two counts joined with but, and it's. |
| N0804 | The seller is still friendly. The folder is still full. | The seller is still friendly, and the folder is still full. | +1 | Joined with and (the seller's still friendly was returned as the seller is still friendly, so it is written that way). |
| N0805 | Forty-six falls to eleven. | But forty-six falls to eleven. | +1 | But, against the line before it. |
| N0806 | It was the shortest moment of the day. It moved you further than anything else. | It was the shortest moment of the day, and it moved you further than anything else. | +1 | Joined with and. |
| N0901 | Almost all of it is dark now. The dark is not a warning. It is only what did not happen. | Almost all of it is dark now. But the dark isn't a warning, it's just what didn't happen. | -2 | Contractions; but; only became just; last two sentences joined. |
| N0902 | Let your eyes adjust. What is left is all there is. | Let your eyes adjust, because what's left is all there is. | +0 | Joined with because: the second sentence is the reason for the first. |
| N0903 | You still cannot say what is wrong. A known fault stands at forty-six, where the sound car stood. It was not enough to buy. It is not enough to name the fault. | You still can't say what's wrong. A known fault is at forty-six, right where the sound car stood. That wasn't enough to buy, and it isn't enough to name the fault. | -1 | Contractions; stands at became is at, right where; last two sentences joined with and. |
| N0904 | So ask each one what you would do. A known fault. Walk away. Covered damage. Walk away. Something else. Walk away. | So ask each one: what would you do? A known fault. Walk away. Hidden damage. Walk away. Something else. Walk away. | +0 | The first piece ends in the question it reports. Covered damage was heard as Cover damage: Hidden damage (on screen the kind is named Accident damage, covered up). The three Walk away pieces and all cue times unchanged. |
| N0905 | Three problems. One act. Eighty-nine in a hundred. | Three problems, but one thing to do. That's eighty-nine out of a hundred. | +5 | Three problems. One act. was a slogan; said plainly. That's; out of a hundred. |
| N0906 | You do not know what is wrong with this car. You know what to do about it. | You don't know what's wrong with this car. But you know what to do about it. | -1 | Contractions; but. |
| N1004 | You were right to walk. You may have walked away from a good car. Both are true. | You were right to walk, and you may have walked away from a good car. Both are true. | +1 | First two sentences joined with and. Both are true. stays on its own, after a held pause. |
| N1005 | You will not find out which afternoon this was. | You'll never find out which afternoon this was. | -1 | Will not became 'll never: the same fact as a person says it. |
| N1102 | None of the four was ever ruled out. Each lost lights, and none lost them all. What remains is not the truth. It is enough to act on. | But none of the four was ever ruled out. Each lost lights, and none lost them all. So what remains isn't the truth. It's enough to act on. | +0 | But and so mark the correction and its consequence; contractions. |
| N1104 | About one time in nine, it is the car you wanted. | About one time in nine, it's the car you hoped for. | +0 | Contraction. wanted at the end of the line was heard as want it: hoped for. |
| N1201 | It does not care what the question is. A message from your bank. A test result. A friend who has gone quiet. | It doesn't care what the question is. A message from your bank. A test result. A friend who has gone quiet. | -1 | Contraction in the first piece. Pieces and cue times unchanged. |

## Unchanged lines

N0102, N0206, N0208, N0302, N0303, N0501, N0701, N0801, N1001, N1002, N1003, N1101, N1103.
