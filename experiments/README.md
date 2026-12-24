# Experiments: how should Claude set the dials?

Run on 2026-12-24 while building What Remains. The question was whether the prompt behind the page's "Estimate
with Claude" button should do more than ask for one probability per possibility. Kept here for the record; the
page ended up keeping its original one-sided prompt.

## What was tested

Three clues, each with four possibilities (A to D) and the evidence already counted in that example:

| Id | Example | Clue |
|---|---|---|
| `car-drive` | Used car | The owner will not let me test drive it |
| `car-claim` | Used car | The history report shows an insurance claim |
| `job-refs` | Silent recruiter | Within a week of my follow-up, they ask me for references |

Each prompt in `prompts/` was given to its own fresh Claude Sonnet subagent inside Claude Code. A subagent was
told to read one prompt file, use no other tools, and reply with only the JSON the prompt asks for. Subagents
could not see each other. Raw replies are in `results.json`; `node analyze.cjs` recomputes every table below.

**Experiment 1** compared two prompts, each run on the clue and on a hand-written negation of it:

- `old`: the page's original prompt. One probability per possibility: how often would this observation be made
  if that possibility were true?
- `new`: a two-sided prompt. In one call, count the cases where the observation is made (p), separately count
  the cases where it is clearly not made (q), name one ordinary way it could go the other way, and report both.
  The page then set the dial halfway between p and 1 - q.

If estimates are coherent, P(clue) and P(negation) for a possibility add to about 100%.

**Experiment 2** tested a three-call design:

1. `old` prompt on the clue (files `*.old.pos.txt`, a fresh run).
2. Ask Claude to rephrase the clue as a natural observation equivalent to its negation (`*.rephrase.txt`).
3. `old` prompt on the rephrased clue (`*.step3.txt`).

"Implied by negation" is 100% minus the step 3 answer. "Reconciled" is halfway between direct and implied.

## Results

Output of `analyze.cjs`:

```
Experiment 1: one-sided prompt (old) against the in-prompt two-sided prompt (new)

car-drive
| | A | B | C | D |
|---|---|---|---|---|
| old: P(clue) |   3% |  25% |  10% |  30% |
| old: P(clue) + P(negation) | 100% | 108% | 104% | 112% |
| new: P(clue), reconciled |   6% |  25% |  13% |  31% |
| new: P(clue) + P(negation) | 100% | 109% | 105% | 109% |
| new: raw p + q inside one call |  98% |  94% |  97% |  94% |

car-claim
| | A | B | C | D |
|---|---|---|---|---|
| old: P(clue) |  12% |  14% |  55% |  25% |
| old: P(clue) + P(negation) |  99% |  99% | 100% | 102% |
| new: P(clue), reconciled |  14% |  16% |  52% |  26% |
| new: P(clue) + P(negation) | 100% | 101% | 105% | 102% |
| new: raw p + q inside one call |  98% |  98% |  97% |  98% |

job-refs
| | A | B | C | D |
|---|---|---|---|---|
| old: P(clue) |  25% |   3% |  40% |   7% |
| old: P(clue) + P(negation) | 110% | 100% | 115% | 100% |
| new: P(clue), reconciled |  29% |   5% |  34% |  10% |
| new: P(clue) + P(negation) | 114% |  99% | 108% | 101% |
| new: raw p + q inside one call |  96% |  98% |  93% |  97% |

Experiment 2: clue, natural rephrasing of its negation, then the same one-sided prompt on each

car-drive  (negation: "The owner will let me test drive it")
| | A | B | C | D |
|---|---|---|---|---|
| direct |   4% |  30% |  12% |  22% |
| implied by negation |   4% |  15% |   7% |  18% |
| reconciled (halfway) |   4% |  23% |   9% |  20% |
| gap: direct - implied |   0% |  15% |   5% |   4% |
| repeat noise: this run - experiment 1 run |   1% |   5% |   2% |  -8% |

car-claim  (negation: "The history report comes back clear of any insurance claims.")
| | A | B | C | D |
|---|---|---|---|---|
| direct |   5% |  20% |  65% |  12% |
| implied by negation |  10% |  11% |  48% |  17% |
| reconciled (halfway) |   7% |  16% |  56% |  15% |
| gap: direct - implied |  -5% |   9% |  17% |  -5% |
| repeat noise: this run - experiment 1 run |  -7% |   6% |  10% | -13% |

job-refs  (negation: "A full week goes by after my follow-up without them asking me for references.")
| | A | B | C | D |
|---|---|---|---|---|
| direct |  25% |   3% |  25% |   5% |
| implied by negation |  15% |   3% |  25% |   8% |
| reconciled (halfway) |  20% |   3% |  25% |   6% |
| gap: direct - implied |  10% |   0% |   0% |  -3% |
| repeat noise: this run - experiment 1 run |   0% |   0% | -15% |  -2% |

```

## What the results say

- **The original prompt was already coherent.** In experiment 1 its clue-plus-negation sums are within 15 points
  of 100% everywhere and mostly within 5.
- **The in-prompt two-sided step is not an independent second opinion.** Inside one call, q came back as roughly
  100% minus p, less a few points (raw p + q between 93% and 98%). Reconciling moved dials by a few points at
  most, and the two-sided prompt was no more coherent between a clue and its negation than the original.
- **Separate calls do disagree.** In experiment 2 the direct and implied estimates differ by up to 17 points
  (`car-claim`, possibility C) and 15 points (`car-drive`, possibility B). On `car-drive` that changes the ratio
  of B to A from 7.5 to 1 down to 3.75 to 1.
- **Run-to-run noise is as large as that disagreement.** Two identical runs of the direct question differ by up
  to 8, 13 and 15 points on the three clues. So the gap between framings cannot be told apart from noise here,
  and much of the benefit of reconciling may be simply averaging two samples.
- **The rephrasing step worked.** All three rephrasings were natural sentences that are true exactly when the
  original clue is false.

## Decision

The three-call design was not built: it triples the Claude usage per click for a modest and unproven gain. The
two-sided prompt was removed and the page went back to the original one-sided prompt.

## Limits

- One run per cell, except the direct question, which has two. Too few to separate a prompt effect from noise.
- Three clues from two examples.
- The subagents were Sonnet inside Claude Code and answered in about five seconds each. That is not identical to
  how the published page calls Claude.
- The negations in experiment 1 were written by hand; those in experiment 2 were written by Claude.
