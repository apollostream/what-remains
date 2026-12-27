## How to read this

**What was done.** The cast, engineer, checker and score are the recording of record's (`src/voice/record4.py`, imported and not copied, so it is
the same code). Each line was said five to eleven ways (the script's punctuation and others, 0.02 quicker and slower, alone and in one call with
its neighbours where they share a speed), and the take kept is the best-scoring one that a recogniser returns as exactly the script's words.
What differs from record4 is listed at the top of `src/proof/voice/record_proof.py`: numbers above a hundred are compared as words, and four
sentences the plan turns on lose score for being said quickly.

**Rounds.** Round 1 (kept in `round1/`) let any neighbouring lines share a call and had no rule about pace. It measured better on deep falls
(11 of 31, 0.35, against 0.48 here) and no worse on movement (13.6 st), but the take it kept of the walk-aways ran two of them together, and it
said "I was the short one" at 263 words a minute and "She knew that without any of this" at 271. Round 2 cut the walk-aways to cues as the
recording of record does, and held those sentences. Slower sentences close lower: holding them cost the deep falls. Round 3 tried other words
for the curb line (`A0101b`, heard on the page as the fourth way).

**What the measures say.**

- Pace, median pitch and the climb at a sentence start are the same as the narration of record to within what the words explain. It is the same
  voice doing the same things. Nothing measured separates a sentence that says *I* from one that says *you*.
- A moves a little more in pitch before the final fall (14.4 st against 12.4).
- A ends more of its sentences on a deep fall (0.48 against 0.36; the whole narration of record is 0.41, and the recording before it, which
  ruling 43 called recited, was 0.55), and more of its neighbouring sentences have the same tune (r 0.34 against 0.27).
- The reason is in the writing, and it is the writing the plan asks for. Short, closed, first-person statements are what this voice recites:
  "I was the short one." ended on a deep fall in all nine takes that passed, whatever the punctuation (5.2 to 7.9 st under its middle). "Here's how it
  went. The car was clean. The man in the hat was nice. It cost less than all the others, which was lucky." ended four of four on a deep fall in
  each of the three takes with the script's punctuation; the take kept escapes only by joining the list with semicolons. Joined to the
  sentence before it ("The tall one is my mother, and I was the short one."), the curb line lands at -4.3 st in the take kept against -7.8.
- C, the father, falls deep most often (0.55) and was the quickest (204 words a minute at the same speed setting, because its sentences are long).

**What the recogniser stumbled on, which a listener may too.** "We'd crossed town" was heard as "we'd cross town" in every take and
"ten thousand times since" lost its last word in half of the hearings; both were rewritten. "We'd taken" came back once as "we've taken".
When the finished clips were heard again whole (`qc.json`), one recogniser gave "Ask what you do" for "Ask what you'd do", one wrote "Homes" and
the other dropped the name in "Holmes got the truth" (it follows a pause; each passed when the line was heard alone), and both wrote "I had
already decided" for the father's "I'd already decided". The other clips came back exact from at least one recogniser.

**What these numbers cannot say.** Whether a listener believes a man is remembering. Whether "I… was the short one", with a pause forced after
*I*, sounds like a thought or like a fault. Whether the father's "Hey, it's Dad" is a person or a wince. Whether the last line lands. The score
that chose every take rewards pitch that moves and endings that stay up; that is a proxy for lively and it is not a measure of true. The model
has two controls, speed and punctuation. It has none for warmth, hesitation, a lowered voice or a smile, so "a man remembering" can be written
and paced and cannot be directed. Nobody on the crew has heard a second of this.
