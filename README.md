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
- **A decision box**: possibilities that share an action are added together, and the page says "Enough to act" once
  an action passes your threshold. Separate thresholds per action are an option, off by default.
- **What to look for next**: candidate checks ranked by expected information gain about the action (or about the
  possibilities when no actions are named).
- **Export and import**: "Export" turns a question into a block of text holding the possibilities, weights,
  actions, every clue and pending check with all its dials, and the thresholds. Pasting that text into "New
  question", then "Import an exported case", rebuilds it exactly, in any browser.
  [examples/used-car.json](examples/used-car.json) is a sample: the built-in used-car question, with three clues
  counted and four checks still to make.
- **Optional Claude help**, when the page runs as a Claude artifact with the `sample` capability: framing a new
  question, estimating a clue's dials, and suggesting checks. Everything works by hand without it.

## Running it

`index.html` is the whole application: one hand-written file with no build step and no dependencies beyond three
Google Fonts. Open it in a browser. Questions are saved in that browser's local storage.

## Limits

- The arithmetic treats clues as independent once you know which possibility is true. Count each source once.
- The decision box does not weigh costs or the price of a check. It applies a probability threshold to actions.
- Probabilities are clamped to the range 0.1% to 99.9%.

Built with [Claude Code](https://claude.com/claude-code).

## Experiments

[experiments/](experiments/) holds the prompts and results from two small tests of how Claude should estimate the dials.

## Licence

MIT. See [LICENSE](LICENSE).
