# What Remains

An interactive page for Bayesian reasoning about everyday questions. You list the possibilities, add evidence as it
arrives, and say how often you would see each clue under each possibility. The page shows what you should now
believe, which clue did the moving, and what to check next.

**Try it:** https://claude.ai/artifact/91jEfY6xRjKtgeFEbRt7Ez (a public Claude artifact; open it in a browser).

![The used-car example: a river of possible worlds beside the possibilities and the first two clues](screenshots/river.png)

## The idea

Belief is drawn as a river of possible worlds flowing down the page, one coloured band per possibility. Band width
is belief. Each clue cuts a gate in the river:

- The river pinches to the share of worlds that predicted the clue. Each band's width at the waist is its prior
  belief times its likelihood, so the waist as a whole is the probability of the clue, and a narrow waist means a
  surprising clue.
- Worlds where the clue would not have happened fade out as drifting specks.
- The survivors spread to fill the river again. That widening is the renormalising step of Bayes' rule.

## How it works

**1. Say what could be true, and add clues.** Each clue gets one dial per possibility: if this possibility were
true, how often would you see this? The clue's weight of evidence for each possibility is shown in decibans.

![A clue with its dials open](screenshots/dials.png)

**2. Read what remains, and decide.** The verdict ranks the possibilities, shows which clue did the moving, and
adds together the possibilities that call for the same action. Here no single problem is more likely than not,
yet "Walk away" has cleared the 85% bar.

![The verdict, the weights of evidence and the decision box](screenshots/verdict.png)

**3. See what is worth checking next.** Candidate checks are ranked by how much they are expected to settle the
decision, with a preview of where belief would land if each turns out true or false.

![Checks ranked by expected information gain](screenshots/next.png)

## What is in it

- **Possibilities** with starting plausibility, and an action for each ("If true, I would…").
- **Evidence** with one dial per possibility: "if this were true, how often would I see this?" Dials run on a
  log-odds scale, with tick marks at 1%, 10%, 50%, 90% and 99%. A clue can be marked "Happened" or "Did not".
- **Weights of evidence** in decibans for every clue and possibility.
- **A note when belief and evidence disagree**: if the leading possibility is one the evidence has counted against,
  or the evidence points most strongly at a possibility that is still unlikely, the page says so in a sentence.
  The weights for each possibility also show their total. [MATH.md](MATH.md#7-when-the-two-numbers-disagree) explains.
- **A decision box**: possibilities that share an action are added together, and the page says "Enough to act" once
  an action passes your threshold. Separate thresholds per action are an option, off by default.
- **What to look for next**: candidate checks ranked by expected information gain about the action (or about the
  possibilities when no actions are named).
- **Export and import**: "Export" turns a question into a block of text holding the possibilities, weights,
  actions, every clue and pending check with all its dials, and the thresholds. Pasting that text into "New
  question", then "Import an exported case", rebuilds it exactly, in any browser.
  Every file in [examples/](examples/) is such an export.
- **Undo and move back**: deleting a check or a possibility offers an undo for 30 seconds, and a counted clue can
  be moved back to the list of checks instead of being lost.
- **Thirteen example cases** in the "New question" dialog, listed below.
- **Optional Claude help**, when the page runs as a Claude artifact with the `sample` capability: framing a new
  question, estimating the dials of a clue or a check, and suggesting checks. Everything works by hand without it.

## The mathematics underneath

Nothing on the page is an invented scoring scheme. Every number it shows is a line of probability theory, the
calculus that Cox, Ramsey, de Finetti and Jaynes showed to be the only consistent way to reason about what is
uncertain. [MATH.md](MATH.md) states it in full, works the used-car example through it, and cites the sources.

| What you see | What it is |
|---|---|
| The river narrowing at a clue | The probability of that clue, given everything seen before it, summed over the possibilities |
| The river widening again | Bayes' rule |
| The share of worlds still lit | The probability of all the evidence together |
| Decibans for a clue | I. J. Good's and Alan Turing's weight of evidence: the logarithm of the likelihood ratio, the measure of support that Branden Fitelson argues for over its rivals |
| "Did not" on a clue | Evidence in its own right, which does not weigh the opposite of the clue's presence (Eells and Fitelson) |
| Checks ranked for what to look for next | Expected information gain, in Shannon's and Lindley's sense |
| The threshold for acting | The point where one action's expected utility overtakes another's, set by what each mistake would cost |

The page reports two numbers for each possibility, and they answer different questions: how firmly it is now
believed, and how far the evidence has moved it. They can disagree. A possibility can lead on its starting
plausibility while the evidence counts against it, and a positive test for a rare disease can be strong evidence
for something that is still unlikely. Neither is a fault. The figure draws the used-car example on the scale
where evidence adds: each step is one clue's weight, and the decision is the moment "walk away" crosses the bar.
[MATH.md](MATH.md#7-when-the-two-numbers-disagree) says which number to use for what.

![Each possibility's path through the evidence, in decibans, with probability on the right-hand axis](screenshots/log-odds-paths.png)

The emphasis is on reasoning and deciding under uncertainty as a matter of logic, information and rational
action, not on fitting models to data: the numbers you supply are judgments, and the mathematics fixes what
follows from them. [MATH.md](MATH.md) also covers the cognitive science of why people find this hard and why
counting cases helps, and it sets out the assumptions the page makes and where they fail.

## Example cases

"New question" has a list of thirteen ready-made cases, and each is also a file in [examples/](examples/) that
loads through "Import an exported case". Every clue and every pending check comes with its dials already set.
The numbers are illustrative starting points for you to argue with, not forecasts.

| Domain | Question | File |
|---|---|---|
| Politics | Will the US government shut down when the stopgap runs out on March 19, 2027? | [government-shutdown.json](examples/government-shutdown.json) |
| Sports | Our rookie quarterback has won his first five starts. Is he the real thing? | [rookie-quarterback.json](examples/rookie-quarterback.json) |
| Psychology | My close friend has gone quiet for three weeks. Did I do something wrong? | [quiet-friend.json](examples/quiet-friend.json) |
| Science | A headline says a daily handful of walnuts cuts dementia risk by 30%. Should I believe it? | [walnut-headline.json](examples/walnut-headline.json) |
| Space | Did the Webb telescope find signs of life on the planet K2-18b? | [k2-18b-life.json](examples/k2-18b-life.json) |
| Technology | Did my student write this essay, or did an AI? | [ai-essay.json](examples/ai-essay.json) |
| Security | A text says my bank account is locked. Is it a scam? | [bank-text-scam.json](examples/bank-text-scam.json) |
| Work | Is my company about to announce layoffs? | [layoffs.json](examples/layoffs.json) |
| History | What happened to Amelia Earhart? | [amelia-earhart.json](examples/amelia-earhart.json) |
| Law | A database search matched his DNA to the crime scene. Is he guilty? | [dna-match.json](examples/dna-match.json) |
| Work | Two weeks since the final interview and not a word. What is going on? | [silent-recruiter.json](examples/silent-recruiter.json) |
| Money | Is this used car hiding a problem? | [used-car.json](examples/used-car.json) |
| Health | The screening test came back positive. How worried should I be? | [screening-test.json](examples/screening-test.json) |

The shutdown and K2-18b cases use facts from the news as of December 2026 (the stopgap's votes and deadline, the
2025 detection claim and its re-analyses). The quarterback, walnut and everyday cases are invented but typical.

### Generating new cases

[scripts/new-case.mjs](scripts/new-case.mjs) drafts a case on any topic. It asks the Claude Code command line
tool to search the web, name the possibilities, cite the clues it found, and propose twelve possible checks with
dials for each. The script then does the part that needs no model: it works out what each check is worth with the
same arithmetic as the page, drops checks that tell the possibilities apart the same way as a better one, drops
checks that tell nothing apart, and keeps the best six.

```
node scripts/new-case.mjs "Will this winter's El Niño bring California a wet winter?" --out examples/my-case.json
node scripts/new-case.mjs --check examples/used-car.json     # validate and score an existing file, no model call
```

Options: `--keep 6` sets how many checks survive (3 to 10), `--model` picks the Claude model, and without `--out`
the case is printed. The validation rules are written for generated drafts (three to five possibilities, a
catch-all last, at least two possibilities sharing an action, dials between 1% and 99%), so `--check` reports a
problem on four of the hand-written examples that break one of them on purpose. Those files still load.

It needs `claude` on the PATH and signed in; one run is one Claude session with web search, about a minute.
[examples/generated-el-nino-california.json](examples/generated-el-nino-california.json) is an unedited run from
24 December 2026, with its sources listed in the file. Treat generated dials as a first draft and read them
before sharing.

## Running it

`index.html` is the whole application: one hand-written file with no build step and no dependencies beyond three
Google Fonts. Open it in a browser. Questions are saved in that browser's local storage.

## Limits

- The arithmetic treats clues as independent once you know which possibility is true. Count each source once.
- The decision box does not weigh costs or the price of a check. It applies a probability threshold to actions.
- Probabilities are clamped to the range 0.1% to 99.9%.

Built with [Claude Code](https://claude.com/claude-code).

## The film

**[Watch "What Remains", the eleven-minute film](https://drive.google.com/file/d/1sSQP-GzjakeuZFXfF0fCBpIBjJsIVI5z/view?usp=sharing)** (10 minutes 55 seconds, with narration and an
orchestral score).

For full quality, download it and play the file: use the download button at the top right of the Google Drive
page. Drive's in-browser player shows a re-compressed copy that is softer than the film, which is 1920 by 1080
and about 1.5 GB.

It tells the page's used-car example as a story: narrated, drawn and rendered by code, with an original score.
Conceived and directed by Michael L. Thompson; designed, animated, scored and voiced by Claude.
[video/feature/MAKING.md](video/feature/MAKING.md) tells how it was made, from the first prompt to the final
render; the source is in [video/feature/](video/feature/).
[video/feature/kit/](video/feature/kit/) has the recordings, package lists and scripts for rebuilding it.

### The earlier short film

**[Watch the short film](https://drive.google.com/file/d/18hkPOwJQTQieFCvUSYxtwDvAkXb6wAN0/view)** (2 minutes 37 seconds, with sound). It came first, and the longer film grew out of it.

[video/](video/) holds everything that builds a film of two and a half minutes about the used-car example: drawn
animation of the idea (a hundred cars, a clue that strikes most of them out, the survivors becoming the river),
footage of the page itself filmed frame by frame, and an original synthesised score. The finished video is too large for
the repository (about 55 MB), so it is kept at the link above; [video/README.md](video/README.md) says how to rebuild it.

## Experiments

[experiments/](experiments/) holds the prompts and results from two small tests of how Claude should estimate the dials.

## Licence

MIT. See [LICENSE](LICENSE).
