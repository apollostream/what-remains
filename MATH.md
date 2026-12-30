# The mathematics of What Remains

This document states formally what the page and the film show: how belief over a set of possibilities should
change as clues arrive, how strongly a clue speaks, what an update is worth in bits, and when belief is enough
to act on. It then says where that mathematics comes from, and how today's large language models stand in relation
to it (section 12).

It takes a particular view of the subject, and the sources are chosen accordingly. Probability is treated here as
the logic of plausible reasoning and of rational action under uncertainty: a normative account of what to
believe and what to do when you cannot be sure. That is the tradition of Laplace, Ramsey, de Finetti, Cox,
Jaynes, Good and Savage, of Shannon's and Solomonoff's information theory, of the philosophers of confirmation,
and of the cognitive scientists who ask how minds manage it. It is not the data-centric tradition of
statistics, which is about estimating models from data sets. Nothing on the page is fitted to data. Every number
is a judgment: how plausible a possibility is, and how often you would expect to see a clue if it were true.

Numbers in the worked example are those of the film and of the page's built-in case, and come from
[`video/feature/truth/facts.mjs`](video/feature/truth/facts.mjs), which computes them in exact fractions.

**Contents**

1. [Setting and notation](#1-setting-and-notation)
2. [The river: one clue at a time](#2-the-river-one-clue-at-a-time)
3. [The used-car example, worked](#3-the-used-car-example-worked)
4. [How strongly a clue speaks: weight of evidence](#4-how-strongly-a-clue-speaks-weight-of-evidence)
5. [Why the log-likelihood ratio](#5-why-the-log-likelihood-ratio)
6. [A clue seen and a clue not seen](#6-a-clue-seen-and-a-clue-not-seen)
7. [When the two numbers disagree](#7-when-the-two-numbers-disagree)
8. [The same quantities in bits](#8-the-same-quantities-in-bits)
9. [From belief to action](#9-from-belief-to-action)
10. [Why these rules and no others](#10-why-these-rules-and-no-others)
11. [What minds do](#11-what-minds-do)
12. [What language models do](#12-what-language-models-do)
13. [Assumptions and limits](#13-assumptions-and-limits)
14. [References](#14-references)

[Appendix. Diagnosis: where the two numbers have been worked hardest](#appendix-diagnosis-where-the-two-numbers-have-been-worked-hardest)

## 1. Setting and notation

- $K$ is your background knowledge: everything you bring to the question before the first clue. It is more than
  a stock of facts. It includes how you understand the world to work, which possibilities you think worth
  naming, and how you have framed the question. Every probability below is conditional on it. The letter is the
  one used in the philosophy of confirmation. Jaynes, who writes it differently, insists that it always be
  written, because a probability describes a state of knowledge and not a property of the world [Jaynes 2003].
- $H_1, \dots, H_M$ are the possibilities (hypotheses). Given $K$ they are mutually exclusive and jointly
  exhaustive: exactly one is true.
- $E_1, \dots, E_n$ are the clues (evidence), in the order they arrive.
- $I_i = E_1 \wedge E_2 \wedge \dots \wedge E_i$ is the information gathered up to and including clue $i$, and
  $I_0$ is none at all. Information is meant broadly: anything learned that bears on the question, whether a
  measurement, a remark, a document, or something that failed to happen. It need not be data in the
  statistician's sense.

Two kinds of number are supplied by the person reasoning, and everything else is computed:

- the **prior** $P(H_k \mid K)$, how plausible each possibility is before any clue;
- the **likelihood** $P(E_i \mid H_k, I_{i-1}, K)$, how often you would see clue $i$ if possibility $k$ were true,
  given what has been seen already.

## 2. The river: one clue at a time

On the page and in the film, belief is a river. Just before clue $i$ the river has full width 1, and the band for
possibility $k$ has width equal to the current belief in it:

```math
b_k^{(i-1)} = P(H_k \mid I_{i-1}, K)
```

A clue cuts a gate in the river. Three things happen there, and each is one line of probability theory.

**The band at the waist is a joint probability.** Of the worlds in band $k$, only the fraction that would have
produced the clue get through. By the product rule the band's width at the waist is

```math
w_k^{(i)} = P(E_i \mid H_k, I_{i-1}, K)\; P(H_k \mid I_{i-1}, K) = P(E_i \wedge H_k \mid I_{i-1}, K)
```

**The waist is the probability of the clue, given everything before it.** Because the possibilities are exclusive
and exhaustive, the widths at the waist add up, by the sum rule, to

```math
W_i = P(E_i \mid I_{i-1}, K) = \sum_{k=1}^{M} P(E_i \mid H_k, I_{i-1}, K)\; P(H_k \mid I_{i-1}, K)
```

This is the *predictive probability* of the clue: how much you expected it, averaged over what might be true,
weighted by what you believed at that moment. A narrow waist is a surprising clue. A waist of full width is a
clue you were certain to see, which teaches nothing.

**The widening is Bayes' rule.** The survivors spread out to fill the river again. Dividing each band by the
waist gives the new belief:

```math
b_k^{(i)} = P(H_k \mid I_i, K) = \frac{w_k^{(i)}}{W_i} = \frac{P(E_i \mid H_k, I_{i-1}, K)\; P(H_k \mid I_{i-1}, K)}{\sum_{j=1}^{M} P(E_i \mid H_j, I_{i-1}, K)\; P(H_j \mid I_{i-1}, K)}
```

The river widens by the factor $1 / W_i$. That is all Bayes' rule is: keep the worlds that agree with what you
saw, in the proportions they already had, and call what remains the whole. The rule goes back to Bayes and
Price [Bayes 1763] and was given its general form by Laplace, who described it as passing from events to their
causes [Laplace 1814].

### What the page and the film assume

The page asks for one dial per clue per possibility: "if this were true, how often would you see this?" That is
$P(E_i \mid H_k, K)$, with no mention of the earlier clues. Using it in place of
$P(E_i \mid H_k, I_{i-1}, K)$ is the assumption that the clues are **conditionally independent given the
hypothesis** [Dawid 1979]:

```math
P(E_i \mid H_k, I_{i-1}, K) = P(E_i \mid H_k, K)
```

In words: once you know which possibility is true, having seen the earlier clues tells you nothing more about
whether you will see this one. Under it,

```math
P(H_k \mid I_n, K) \;\propto\; P(H_k \mid K) \prod_{i=1}^{n} P(E_i \mid H_k, K)
```

A model of this shape is known as **naive Bayes**, *naive* being the name for this assumption. Section 3 draws it as
a network.

Note what the assumption does not say. The clues are not independent of each other outright: the waist of each
gate still depends on all the earlier clues, through the beliefs $P(H_k \mid I_{i-1}, K)$ that weight the sum.
Seeing one suspicious thing makes the next more expected, because it has shifted belief toward the possibilities
that predict both. Section 13 says what goes wrong when the assumption fails.

### What is left of the river

The share of the original worlds still lit after $n$ clues is the product of the waists, which by the chain rule
is the probability of the whole body of evidence:

```math
\prod_{i=1}^{n} W_i = \prod_{i=1}^{n} P(E_i \mid I_{i-1}, K) = P(I_n \mid K) = \sum_{k=1}^{M} P(H_k \mid K) \prod_{i=1}^{n} P(E_i \mid H_k, K)
```

The last form holds under conditional independence. Two consequences follow. The final beliefs do not depend on
the order in which the clues arrived, although each waist does. And the product is the quantity a sequential
forecaster is scored on: each waist is a forecast of the next clue made before seeing it [Dawid 1984].

## 3. The used-car example, worked

Four possibilities, three clues, as in the film. All figures are from `truth/facts.mjs`.

| | Sound car | Known fault | Hidden damage | Something else |
|---|--:|--:|--:|--:|
| Prior $P(H_k \mid K)$ | 0.55 | 0.20 | 0.15 | 0.10 |
| Clue 1, priced 15% under: $P(E_1 \mid H_k)$ | 0.20 | 0.60 | 0.55 | 0.60 |
| Clue 2, a full folder of records: $P(E_2 \mid H_k)$ | 0.70 | 0.35 | 0.40 | 0.25 |
| Clue 3, no outside mechanic: $P(E_3 \mid H_k)$ | 0.08 | 0.60 | 0.50 | 0.45 |

**Gate 1.** The bands at the waist are $0.55 \times 0.20 = 0.11$, $0.20 \times 0.60 = 0.12$,
$0.15 \times 0.55 = 0.0825$ and $0.10 \times 0.60 = 0.06$. The waist is their sum, $W_1 = 0.3725$. This is the
film's "sixty-three just went dark": of a hundred curbs, 37 remain. Dividing by the waist, belief in a sound car
becomes $0.11 / 0.3725 = 0.295$, the film's "about thirty out of a hundred".

| Gate | Waist $W_i = P(E_i \mid I_{i-1})$ | Sound | Known fault | Hidden damage | Something else | Worlds left $\prod W$ |
|---|--:|--:|--:|--:|--:|--:|
| before any clue | | 0.550 | 0.200 | 0.150 | 0.100 | 1 |
| 1, the price | 0.3725 | 0.295 | 0.322 | 0.221 | 0.161 | 0.3725 |
| 2, the folder | 0.4483 | 0.461 | 0.251 | 0.198 | 0.090 | 0.1670 |
| 3, the mechanic | 0.3270 | 0.113 | 0.461 | 0.302 | 0.124 | 0.0546 |

The blue band runs 55, 30, 46, 11, as the film counts it. All three walk-away possibilities together end at
0.887, the film's "eighty-nine out of a hundred". Of ten thousand lights, 546 are left.

The film's closing point is in the last row. Nothing has been eliminated. Every possibility lost worlds at every
gate, and none lost them all: "what remains isn't the truth". Section 10 returns to this.

### The same model as a network, and the story that order tells

Readers who know Bayesian networks [Pearl 1988] will recognize the model. One node in the centre stands for the
question, and its states are the possibilities. Each clue is a child of that node, and no arrow joins one clue to
another: the missing arrows are the assumption of conditional independence. The dials fill in each clue's
conditional probability table, and the starting plausibilities are the table of the central node. A clue marked
"happened" or "did not happen" is an observed node. A check not yet made is an unobserved one, and it leaves
belief alone until its outcome is known.

![The used-car example as a network, and as three rivers with the clues in three orders](screenshots/network-and-rivers.png)

The network has no order, and the river cannot be drawn without one. The three rivers in the figure pass through
the same three clues with the same dials. They start alike and end alike, and each tells a different story.

Order matters because each waist is $P(E_i \mid I_{i-1}, K)$, the probability of the clue *given the clues above
it*. It is not $P(E_i \mid K)$, the probability of the clue on its own, which would be the same wherever the clue
was placed. So the surprise of a clue, $-\log_2 W_i$, depends on what the reader has been led to expect:

| Order | Surprise at each gate, in bits | Total | Belief in a sound car |
|---|---|--:|---|
| Price, folder, mechanic (the film) | 1.42, 1.16, **1.61** | 4.19 | 55, 30, 46, 11 |
| Folder, mechanic, price | 0.89, **2.24**, 1.06 | 4.19 | 55, 71, 27, 11 |
| Mechanic, folder, price | **1.82**, 1.32, 1.06 | 4.19 | 55, 16, 27, 11 |

The mechanic clue is the largest surprise in all three, but its size changes. It is sharpest straight after the
folder, when belief in a sound car stands at its highest and a refusal is least expected. The film gives up some
of that sharpness to put the jolt at the end.

What no order can change is the total. By the chain rule the waists always multiply to $P(I_n \mid K)$, so their
surprises always add to $-\log_2 P(I_n \mid K)$, here 4.19 bits. The evidence fixes how much surprise there is to
spend, and the order decides when it is spent. Section 8 develops this reading in bits.

## 4. How strongly a clue speaks: weight of evidence

Bayes' rule is simplest in odds. For a hypothesis $H$ against its negation,

```math
\frac{P(H \mid E, K)}{P(\neg H \mid E, K)} = \frac{P(E \mid H, K)}{P(E \mid \neg H, K)} \times \frac{P(H \mid K)}{P(\neg H \mid K)}
```

The factor that multiplies the odds is the **likelihood ratio**. It is the only place the clue enters. Its
logarithm is the **weight of evidence** that $E$ gives for $H$:

```math
W(H : E) = 10 \log_{10} \frac{P(E \mid H, K)}{P(E \mid \neg H, K)} \quad \text{decibans}
```

Taking logarithms turns the multiplication into addition, so evidence adds:

```math
\underbrace{10 \log_{10} \frac{P(H \mid I_n)}{P(\neg H \mid I_n)}}_{\text{belief after, in decibans}} = \underbrace{10 \log_{10} \frac{P(H)}{P(\neg H)}}_{\text{belief before}} + \sum_{i=1}^{n} W(H : E_i \mid I_{i-1})
```

The idea that belief should be measured so that independent pieces of evidence add is C. S. Peirce's
[Peirce 1878]. The name, the unit and the method are I. J. Good's and Alan Turing's, from their wartime
codebreaking at Bletchley Park, where a deciban was about the smallest change in the weight of evidence a person
could perceive [Good 1950; Good 1979; Good 1985]. One deciban multiplies the odds by $10^{0.1} \approx 1.26$; ten
decibans multiply them by ten; one bit is about 3.01 decibans.

For the sound car in the example:

| | Weight of evidence for a sound car | Belief, in decibans |
|---|--:|--:|
| Before any clue | | +0.9 |
| Clue 1, the price | −4.6 | −3.8 |
| Clue 2, the folder | +3.1 | −0.7 |
| Clue 3, the mechanic | −8.3 | −9.0 |

The three weights sum to −9.8 decibans, and $+0.9 - 9.8 = -9.0$ after rounding: odds of about 7.9 to 1 against.

### With more than two possibilities, the "rest" is a mixture

When there are more than two possibilities, $\neg H_k$ is not one hypothesis but all the others together, and
the probability of the clue under it is a weighted average:

```math
P(E_i \mid \neg H_k, I_{i-1}, K) = \frac{\sum_{j \neq k} P(E_i \mid H_j, K)\; P(H_j \mid I_{i-1}, K)}{\sum_{j \neq k} P(H_j \mid I_{i-1}, K)}
```

The weights are your current beliefs in the alternatives. So the weight of a clue for one possibility *against
all the rest* depends on how the rest currently stand, and therefore on what has been seen before. The sum in
the addition formula above is still exact, because each term is conditional on the evidence before it. What is
lost is the right to call a clue's weight a fixed property of the clue.

Between two specific possibilities nothing is lost. The weight of evidence for $H_j$ against $H_k$,

```math
W(H_j : H_k ; E) = 10 \log_{10} \frac{P(E \mid H_j, K)}{P(E \mid H_k, K)}
```

depends on neither the prior nor the order nor any other possibility. In the example the mechanic clue is worth
+8.8 decibans for a known fault against a sound car, whatever else is believed. This contrast between
*confirming* a hypothesis and *favouring* one hypothesis over another is drawn carefully in [Fitelson 2007] and
is the starting point of [Royall 1997].

## 5. Why the log-likelihood ratio

There are many ways to put a number on "how much does $E$ support $H$". The three most used are

```math
d = P(H \mid E) - P(H), \qquad r = \log \frac{P(H \mid E)}{P(H)}, \qquad l = \log \frac{P(E \mid H)}{P(E \mid \neg H)}
```

They are not interchangeable. Branden Fitelson showed that well-known arguments in confirmation theory are valid
under one measure and invalid under another, so that conclusions drawn without naming a measure are not
established: the problem of *measure sensitivity* [Fitelson 1999]. His dissertation then argues at length that
the log-likelihood ratio $l$ is the measure to prefer [Fitelson 2001]. Among the reasons:

- **It separates the evidence from the starting point.** For a hypothesis and its negation, $l$ is fixed by the
  two likelihoods alone. The difference $d$ is small whenever the prior is already near 0 or 1, however telling
  the clue.
- **Independent evidence adds.** Under $l$, two clues that are independent given $H$ and given $\neg H$ support
  $H$ by the sum of what each gives alone. This is Peirce's requirement. Good showed that among measures that
  depend only on the two likelihoods, the weight of evidence is the only one that meets it, up to a constant
  factor [Good 1985].
- **Conclusive evidence is conclusive whatever the prior.** If $E$ entails $H$, the support it gives should be
  the greatest possible, and should not depend on how plausible $H$ was beforehand. Of the five measures
  Fitelson examines, only $l$ behaves so. This is what decides between $l$ and $d$ in his account.
- **It respects the right symmetries**, which is the subject of the next section. Symmetry narrows the field to
  $d$ and $l$; the previous point then settles it.

The page and the film report $l$, in decibans. The alternatives have serious defenders: [Crupi et al. 2007]
propose a different measure and test several against people's judgments, and the Stanford Encyclopedia's entry
on confirmation surveys the field [Crupi 2025]. The choice matters and is not arbitrary, but it is a choice.

## 6. A clue seen and a clue not seen

If seeing a clue supports a hypothesis, then not seeing it must count against. But not by the same amount.

Write $p = P(E \mid H)$ and $q = P(E \mid \neg H)$. The weights of evidence for $H$ from the clue's presence and
from its absence are

```math
W(H : E) = 10 \log_{10} \frac{p}{q}, \qquad W(H : \neg E) = 10 \log_{10} \frac{1 - p}{1 - q}
```

They always have opposite signs, and they are equal in size only when $p + q = 1$. In general one is much larger
than the other. A clue that is rare under every possibility says a great deal when it appears and almost nothing
when it does not. A clue that is nearly certain under one possibility says little when it appears and a great
deal when it fails to.

The mechanic clue shows it. A seller of a sound car refuses an outside mechanic 8% of the time; across the
others, at that point in the story, 54% of the time.

| The mechanic clue, for a sound car | Likelihood ratio | Weight of evidence |
|---|--:|--:|
| Seen: the seller would rather you didn't | 0.08 / 0.538 = 0.15 | −8.3 decibans |
| Not seen: the seller says go ahead | 0.92 / 0.462 = 1.99 | +3.0 decibans |

The refusal is nearly three times as heavy as the consent would have been. Had the seller agreed, belief in a
sound car would have risen from 0.46 to 0.63, not past the bar. The film's line "the shortest moment of the whole
afternoon, one polite little no, moved you further than anything else" is this asymmetry.

Ellery Eells and Branden Fitelson made the point general [Eells and Fitelson 2002]. They ask which symmetries a
measure of support $c(H, E)$ ought to have, and argue that exactly one is right:

- **Hypothesis symmetry**, $c(H, E) = -c(\neg H, E)$: evidence for a hypothesis is evidence against its negation,
  to the same degree. This should hold, and it does hold for $l$.
- **Evidence symmetry**, $c(H, E) = -c(H, \neg E)$: the absence of a clue counts against exactly as much as its
  presence counts for. This should *not* hold, for the reason just shown, and it does not hold for $l$.
- **Commutativity**, $c(H, E) = c(E, H)$, should not hold either, and does not for $l$.

They show that the log-likelihood ratio and the difference measure pass this test and that several rivals fail
it. Elliott Sober treats the practical question, when absence of evidence is evidence of absence, in the same
likelihood terms: it is whenever the evidence was more probable if the hypothesis were true, and how much
depends on how much more [Sober 2009].

Two consequences for anyone using the page:

- **"It did not happen" is a clue in its own right.** The page lets you mark a clue as not having happened. The
  dials still say how often it would happen under each possibility, and the river counts the other side of each
  dial, $1 - p$. Its weight is not the negative of the weight the clue would have had.
- **Decide what you will look for before you look.** A search that can only confirm, because its failure would
  have been explained away, has likelihoods near 1 under every possibility and weighs nothing either way.

Students of single historical and political cases reach the same asymmetry by another road. *Process tracing*
weighs rival explanations of one case by asking how likely each piece of evidence would be under each, usually
in rough orders of magnitude, which is the spirit of the page's dials. Its literature names four kinds of test
[Van Evera 1997]: a "hoop" test (failing it nearly rules the hypothesis out, passing it shows little), a
"smoking gun" (finding it nearly settles the matter, not finding it shows little), a "straw in the wind" (weak
either way) and a "doubly decisive" test (strong either way). These are the four corners of the table above: a
large weight on absence only, on presence only, on neither, or on both. The names are worth knowing in order to
read that literature, but they add nothing to the pair of weights and hide that there is a continuum between
them. Fairfield and Charman, who put process tracing on an explicitly Bayesian footing, drop the classification
for that reason: confirmation "is always a matter of degree, not type". They work instead in decibels of weight
of evidence, and note that a textbook "smoking gun" with likelihoods of 0.2 and 0.05 weighs only 6 decibels
[Fairfield and Charman 2017].

## 7. When the two numbers disagree

Use the page for long enough and you will meet a case that looks like a fault: the possibility you believe most
is one the evidence has counted *against*, or the possibility the evidence most supports is one you still think
unlikely. Nothing is broken, and it is not a new discovery. The page reports two different numbers, they answer
two different questions, and the cases where they part are the ones where it matters to know which you are
asking.

**The two numbers.** For any possibility $H$:

```math
\underbrace{10 \log_{10} \frac{P(H \mid I)}{P(\neg H \mid I)}}_{\text{where you stand}} \;=\; \underbrace{10 \log_{10} \frac{P(H)}{P(\neg H)}}_{\text{where you started}} \;+\; \underbrace{W(H : I)}_{\text{what the evidence did}}
```

The posterior says how firmly $H$ is now believed. The total weight of evidence says how far, and in which
direction, the evidence has moved it. Carnap called these *firmness* and *increase in firmness*, and observed
that the word "confirmation" had been used for both [Carnap 1950, preface to the 1962 edition]; Popper pressed
the same distinction against him [Popper 1954]. Fitelson argues that the strength of an argument is irreducibly
two-dimensional, and that neither number can stand in for the pair [Fitelson 2026].

**The film's own case.** After the folder, the sound car is still the most believed possibility, and the
evidence so far has gone against it:

| After two clues | Belief | Total weight of evidence so far |
|---|--:|--:|
| Sound car | 46% | −1.5 decibans |
| Known fault | 25% | +1.3 |
| Hidden damage | 20% | +1.4 |
| Something else | 9% | −0.5 |

It leads on its prior alone. This is the film's "uncomfortable place to stand".

![Each possibility's path through the evidence, in decibans](screenshots/log-odds-paths.png)

The figure draws the identity. Each line is one possibility; its height is belief in decibans; each step is the
weight of one clue. On this scale equal steps are equal weights, wherever on the chart they fall, which is not
true of the river's widths. The dotted line is the action "walk away", the three faults taken together, and the
decision is the moment it crosses the bar. (With more than two possibilities each step is a weight against all
the rest, and so depends on the other lines, as section 4 says.)

**The rare disease.** A condition affects 1 person in 100. A test detects it 90% of the time and gives a false
positive 9% of the time. Someone tests positive.

- Where they started: odds of 1 to 99, or −20 decibans.
- What the evidence did: a likelihood ratio of 10, or +10 decibans. That is strong evidence.
- Where they stand: −10 decibans, about 9%. They probably do not have it.

"The test strongly indicates the disease" and "this person probably does not have the disease" are both true.
They are statements about different numbers.

**Linda.** Tversky and Kahneman described a woman, Linda: 31, outspoken, a philosophy graduate, concerned as a
student with discrimination and social justice. Asked which is more probable, that she is a bank teller, or a
bank teller and active in the feminist movement, most people choose the second [Tversky and Kahneman 1983]. It
cannot be: a conjunction is never more probable than one of its parts. But look at the other number. The
description is, if anything, evidence against "bank teller", and it is evidence for "feminist" even supposing
she is a bank teller. Those two facts entail that the description *supports* the conjunction more than it
supports "bank teller" alone [Crupi, Fitelson and Tentori 2008]. People who choose the second option have
ranked the answers correctly by weight of evidence, when they were asked for probability. Experiments designed
to separate the two accounts found that it is the support for the added detail, not its probability, that
produces the error [Tentori, Crupi and Russo 2013]. The neglect of base rates in the disease problem is the
same substitution [Fitelson 2026].

**Which number to use.**

| If you are | Use | Because |
|---|---|---|
| Deciding what to do now | The posterior, with the costs (section 9) | Expected utility is computed from what you believe, not from how you came to believe it |
| Reporting what a clue showed, or handing your reasoning to someone else | The weight of evidence | Between two possibilities it does not depend on the prior, so a reader who started elsewhere can use it |
| Explaining what happened | The weight of evidence | "What does this point to?" asks what the evidence favours |
| Deciding what to look at next | Both | See below |

**Reading the pair.**

| | The evidence has counted for it | The evidence has counted against it, or said little |
|---|---|---|
| **Believed** | Earned. | Resting on its prior. Ask how sure you are of the prior. |
| **Not believed** | A lead. The evidence points here, but not yet far enough: look further. | Set aside. |

The positive test is a lead. The sound car after the folder is resting on its prior.

## 8. The same quantities in bits

Information theory gives every quantity above a second reading, in which believing is forecasting and
forecasting is coding [Shannon 1948; Cover and Thomas 2006; MacKay 2003].

**The waist is a surprise.** An event of probability $p$ carries $-\log_2 p$ bits of surprisal: the length of the
shortest codeword a good code would give it. The surprisal of clue $i$ is the logarithm of the river's
narrowing:

```math
s_i = -\log_2 W_i = -\log_2 P(E_i \mid I_{i-1}, K)
```

In the example the three clues carry 1.42, 1.16 and 1.61 bits.

**The whole afternoon has a length.** Surprisals add, because waists multiply:

```math
\sum_{i=1}^{n} s_i = -\log_2 \prod_{i=1}^{n} W_i = -\log_2 P(I_n \mid K)
```

Here it is 4.19 bits: $2^{-4.19} = 0.0546$, the share of worlds left. This is the number of bits a person
holding these priors and likelihoods would need to record what happened. Someone whose beliefs were closer to
the truth would have needed fewer. Scoring a forecaster by this total is the logarithmic score, proposed by
Good [Good 1952], and the link between prediction and compression is exact: any forecaster is a compressor and any
compressor a forecaster [Shannon 1948; Dawid 1984; Grünwald 2004].

**An update gains information.** The information gained in moving from one belief to another is the
Kullback-Leibler divergence from the old to the new [Kullback and Leibler 1951]:

```math
G_i = \sum_{k=1}^{M} P(H_k \mid I_i) \log_2 \frac{P(H_k \mid I_i)}{P(H_k \mid I_{i-1})} \;\ge\; 0
```

It is zero only if the clue changed nothing. In the example the three clues gain 0.19, 0.10 and 0.42 bits: the
mechanic clue did the most moving, as the film says.

**Gaining information is not the same as becoming surer.** The uncertainty of a belief is its entropy,
$-\sum_k b_k \log_2 b_k$. It starts at 1.68 bits and *rises* to 1.95 after the first clue, then falls to 1.79 and
1.76. The low price took a comfortable belief in a sound car and spread it across four possibilities. The film
has the narrator notice: "you know more than you did, and you're less sure about the true outcome". Both halves are exact. Information
gained is always non-negative; entropy may go either way on any one clue, and falls only on average
[Lindley 1956].

**Weight of evidence and information are the same currency.** The average weight of evidence for $H$, when $H$
is true, is the divergence between what $H$ predicts and what its rivals predict, and so cannot be negative
[Good 1985]:

```math
\mathbb{E}\left[\, W(H : E) \mid H \,\right] = D\left( P(\cdot \mid H) \,\|\, P(\cdot \mid \neg H) \right) \ge 0
```

On average, evidence favours the truth. Any single clue may mislead, as the folder does in the story.

**Bayes' rule wastes nothing.** Arnold Zellner showed that Bayes' rule is the one way of processing a clue for
which the information put in equals the information got out: it neither discards anything the clue said nor adds
anything it did not [Zellner 1988].

**What to check next.** Before making an observation $Y$, its expected gain is the average of $G$ over its
possible outcomes, which equals the mutual information between the outcome and the hypothesis
[Lindley 1956]:

```math
\mathrm{EIG}(Y) = \sum_{y} P(y \mid I) \sum_{k} P(H_k \mid y, I) \log_2 \frac{P(H_k \mid y, I)}{P(H_k \mid I)} = \mathrm{MI}(H ; Y \mid I)
```

The page ranks candidate checks by this quantity. A check is worth making to the extent that its outcomes are
predicted differently by the possibilities still in play.

**Where priors come from, and what they cost.** Two results bear on the numbers the user must supply.

- *The least pretence.* If all you know is a set of constraints, the distribution that assumes nothing further
  is the one of maximum entropy [Jaynes 1957]. Shore and Johnson derived the principle from consistency
  requirements alone [Shore and Johnson 1980].
- *The price of a bad prior is finite and known.* A reasoner who mixes over hypotheses with prior weights
  $P(H_k)$ pays, on any evidence, at most $-\log_2 P(H_k)$ bits more than someone who knew $H_k$ from the start:

```math
-\log_2 P(I_n \mid K) \;\le\; -\log_2 P(I_n \mid H_k, K) \;-\; \log_2 P(H_k \mid K) \quad \text{for every } k
```

  A possibility given one chance in a thousand costs about ten bits to establish. One given no chance at all
  cannot be established at any price. This bound is the root of the minimum description length principle
  [Grünwald 2004], of the Occam factor by which Bayesian reasoning penalises hypotheses that could have
  explained anything [MacKay 2003], and of Solomonoff's theory of induction, which takes it to its limit by
  weighting every computable hypothesis by the length of its shortest description [Solomonoff 1964].

## 9. From belief to action

A belief is not a decision. Richard Royall separates three questions that are often run together: what does this
evidence say, what should I now believe, and what should I do [Royall 1997]. Sections 4 to 6 answer the first,
sections 2 and 3 the second. The third needs something the first two do not contain: what the outcomes are worth
to you.

**The rule.** Give each pairing of action $a$ and possibility $H_k$ a utility $U(a, H_k)$. Then choose the action
with the greatest expected utility under current belief:

```math
a^{*} = \arg\max_{a} \sum_{k=1}^{M} P(H_k \mid I, K)\; U(a, H_k)
```

That this is what a consistent agent must do is the result of Ramsey, of von Neumann and Morgenstern, and of
Savage, who derived probability and utility together from axioms about preference
[Ramsey 1926; von Neumann and Morgenstern 1944; Savage 1954]. Wald showed from the other direction that every
decision rule worth considering is a Bayes rule for some prior [Wald 1949]. Jeffrey gives the philosopher's
version [Jeffrey 1965].

**The bar is derived, not asserted.** Several possibilities may call for the same action. In the example three
of the four call for walking away, so what matters is $p = P(\text{sound car} \mid I)$. The film's buyer faces a
two-by-two table: buy or walk, great car or lemon. Let

- $G$ be the worth of a great car to this buyer,
- $L$ the extra loss if it turns out to be a lemon,
- $C$ what the car costs to buy and own,
- $S$ the cost of walking away and going on without a car while the search starts again.

Buying is worth $pG - (1 - p)L - C$ and walking is worth $-S$. Buying is the better act exactly when

```math
p \;>\; p^{*} = \frac{C + L - S}{L + G}
```

This $p^{*}$ is the bar for buying. Dragging the bar on the page is changing what a mistake costs. A higher cost of waiting lowers
it; a worse lemon raises it; and if $C - S > G$ the bar exceeds 1 and no evidence could justify buying. Note that
the low price acts twice: it lowers $C$, and so the bar, and it is also the first clue against the car.

In the simplest case, with only two ways to be wrong, the bar is the ratio of the two losses. If wrongly buying
costs $\lambda_{\text{buy}}$ and wrongly walking costs $\lambda_{\text{walk}}$, then buy when

```math
\frac{p}{1 - p} > \frac{\lambda_{\text{buy}}}{\lambda_{\text{walk}}}
```

A bar of 85% for buying is odds of 17 to 3: it says that buying a lemon is about 5.7 times as bad as missing a
great car. The film's buyer sets the same bar in both directions, "eighty-five out of a hundred, to buy or to
leave", which is possible only because there is a third thing to do (below). In decibans the bar is +7.5, and
"walk away" stands at +9.0 after the third clue, 1.4 decibans over it. Belief
in decibans, evidence in decibans and the bar in decibans are one scale: the decision is a comparison of a
running sum with a threshold. Medicine reached the same construction for the decision to test or treat
[Pauker and Kassirer 1980].

**Keep looking.** There are two bars in the film, the two lines of stones, one for buying and one for leaving,
and a region between them where neither is justified: "forty-six isn't enough to buy, and it isn't enough to
leave". The third option is to gather another clue. It is worth doing when the expected improvement in the
decision exceeds the cost of the clue. The expected improvement is the **value of information**
[Howard 1966]:

```math
\mathrm{VOI}(Y) = \sum_{y} P(y \mid I) \max_{a} \sum_{k} P(H_k \mid y, I)\, U(a, H_k) \;-\; \max_{a} \sum_{k} P(H_k \mid I)\, U(a, H_k) \;\ge\; 0
```

It is never negative, and it is zero when no outcome of the check would change what you do. A clue can be very
informative in the sense of section 8 and worth nothing to the decision. When the "utility" is the logarithmic
score of your forecast, the value of information reduces to the expected information gain of section 8; Grünwald
and Dawid show that entropy, divergence and information gain all generalise in this way to any loss function
[Grünwald and Dawid 2004].

## 10. Why these rules and no others

The sum rule and the product rule were used above without argument. The argument is that nothing else will do,
and it has been made in three independent ways.

**From consistency of reasoning.** R. T. Cox asked what any system for reasoning with degrees of plausibility
must look like if it is to represent plausibility by real numbers, agree with ordinary logic when things are
certain, and reach the same answer by every valid route. He showed that it must be the probability calculus, up
to a change of scale [Cox 1946]. Jaynes built on this the view that probability theory is not a theory of
chance but the extension of logic to incomplete information, and that a probability is a property of what a
reasoner knows [Jaynes 2003]. Keynes had argued earlier that probability is a logical relation between a
proposition and the evidence for it [Keynes 1921], and Carnap developed a formal inductive logic on that basis,
distinguishing how firmly a hypothesis is believed from how much a piece of evidence raises that firmness
[Carnap 1950]: the distinction between sections 2 and 4 of this document.

**From consistency of action.** Ramsey and de Finetti took a degree of belief to be the price at which you would
buy or sell a bet. They showed that if your prices break the rules of probability, a bookmaker can arrange a set
of bets, each of which you consider fair, on which you lose whatever happens; and that if your prices obey the
rules, no such book exists [Ramsey 1926; de Finetti 1937]. On this account "the laws of probability are laws of
consistency", and a probability is somebody's, not the world's.

**From accuracy.** James Joyce showed that for any set of degrees of belief that breaks the rules, there is
another set that obeys them and is closer to the truth however things turn out [Joyce 1998]. Breaking the rules
is not merely exploitable; it is needlessly inaccurate.

Howson and Urbach argue the whole case that scientific reasoning is reasoning of this kind
[Howson and Urbach 1989]; the Stanford Encyclopedia has current surveys [Lin 2022; Hawthorne 2025].

### What remains, and what Holmes got wrong

The film opens and closes on Sherlock Holmes: "When you have eliminated the impossible, whatever remains,
however improbable, must be the truth" [Doyle 1890]. As logic it is sound. If all but one of an exhaustive set
of possibilities have probability zero, the last has probability one.

The trouble is the premise, and the mathematics says exactly why. A band whose width reaches zero stays at zero
through every later gate, since its width is multiplied, and no evidence can restore it. This is why a careful
reasoner gives probability zero to nothing that is merely implausible: the principle Dennis Lindley named
Cromwell's rule, after Cromwell's plea to "think it possible you may be mistaken" [Lindley 1985]. And in practice
clues do not eliminate. A likelihood is rarely zero: the honest seller sometimes refuses the mechanic. So the
bands narrow and none vanishes. What remains after the evidence is not the truth but a distribution, and the
question is no longer what is true but whether what you now believe is enough to act on. That is section 9, and
it is the film's last line: "enough to act on".

Two more cautions belong here. The possibilities were assumed exhaustive, and the fourth one in the example,
"something else is wrong", is doing that work: a catch-all, whose likelihoods are the hardest to judge honestly.
And Good's *principle of total evidence* says that all the evidence you have must be used, and that looking for
more, when it is free, can never lower your expected utility [Good 1967].

## 11. What minds do

The mathematics says what a consistent reasoner would conclude. Whether people reason this way is an empirical
question, and its answers are part of why the page and the film look the way they do.

**People neglect the prior and the alternatives.** Tversky and Kahneman showed that intuitive judgment under
uncertainty relies on a few heuristics that are usually serviceable and sometimes badly wrong
[Tversky and Kahneman 1974]. In particular people judge how probable a hypothesis is by how well the evidence
fits it, and neglect how common it was to begin with [Kahneman and Tversky 1973]. In this document's terms, they
report $P(E \mid H)$ when asked for $P(H \mid E)$, and they do not ask what $P(E \mid \neg H)$ is. The first
telling in the film is this error: a clean car, low miles and a kind seller fit a sound car well, and the buyer
drives it home.

**People seek what confirms.** Asked to test a rule, people choose tests that their hypothesis predicts will
succeed and seldom ones that could refute it [Wason 1960]; the tendency is general [Nickerson 1998]. In the
terms of section 6 they collect clues whose likelihood is high under every possibility, which weigh nothing.

**Counting worlds repairs much of it.** Gigerenzer and Hoffrage found that people who fail Bayesian problems
posed in probabilities solve the same problems when they are posed as counts of cases: out of a hundred like
this, how many would show the clue? [Gigerenzer and Hoffrage 1995]. This is the reason for the river. The page
and the film never ask anyone to multiply probabilities. They show a hundred curbs, strike out the ones where
the clue would not have happened, and count what is left. "Don't ask what it means. Ask at how many curbs it
would happen." The representation is the mathematics of section 2, in the format in which people are able to do
it.

**Minds as probabilistic reasoners.** A second line of work holds that much of human cognition is well
described as approximately Bayesian inference over structured hypotheses, which is how people learn so much
from so little [Tenenbaum et al. 2011]; that everyday predictions match the optimal ones closely
[Griffiths and Tenenbaum 2006]; and that human reasoning, including its apparent logical errors, is better
understood as probabilistic than as deductive [Oaksford and Chater 2007]. Chater and Vitányi connect this to
section 8: the mind prefers the simplest account of what it sees, and simplicity, measured as description
length, is the same thing as probability [Chater and Vitányi 2003].

**Bounded minds.** No one can carry out the ideal computation in general. Herbert Simon's answer was that
rationality must be judged relative to the limits of the reasoner and the structure of its environment
[Simon 1956]; its modern form is resource-rational analysis, which asks what the best use of limited computation
would be [Lieder and Griffiths 2020]. The claims of the Bayesian programme in psychology are contested, and the
strongest criticism is that its models are too flexible to be tested [Bowers and Davis 2012].

The page takes no position on how minds work. It is a prosthesis for the part people do badly: holding several
possibilities at once, asking of each how often the clue would be seen, and keeping the count.

## 12. What language models do

Most of the works cited so far are older than today's artificial intelligence, but the measure by which that
technology is trained comes straight out of them. A large language model is a sequential forecaster scored in bits, as in
section 8. Whether it also reasons as this document says a reasoner should is a separate question, and the
evidence is mixed.

**Two questions, often run together.**

- *Is a language model Bayesian in how it works?* It is generative and probabilistic: whatever the task, a
  standard model computes a probability for each possible next token given all the tokens so far, draws one, and
  repeats. That is the chain rule. But nothing in it explicitly lists hypotheses, holds a prior over them, or
  multiplies and renormalizes as section 2 does. The connection is through training. If texts come from hidden
  sources, the forecaster with the least expected surprise is the one that averages over the sources, weighted by
  their posterior probabilities, so training pushes a model toward behaving as if it were Bayesian.
- *Can it reason in a Bayesian way about a problem it is given?* It can, though not reliably. It does better when
  it works in writing, where hypotheses, priors and likelihoods can become explicit steps, and better still when
  it can run code to do the arithmetic. The result still depends on the possibilities and likelihoods it chose.

Neither answer settles the other. A model that generates tokens by probability can fluently write out a base-rate
error, and a person can work through Bayes' rule on paper whatever their neurons are doing. Two probabilities are
also in play: when a model writes "70% likely", that is a statement it has generated, and it need not agree with
the probability the model gave to the words.

**Training minimizes the surprise at the waist.** A language model reads a text one token (a word or piece of a
word) at a time and gives a probability to each next token $x_t$. Pretraining lowers the total

```math
\sum_{t} -\log_2 P(x_t \mid x_1, \dots, x_{t-1}) = -\log_2 P(x_1, \dots, x_n)
```

which is the sum of surprisals in section 8, with tokens in place of clues. Because a good forecaster is a good
compressor, such a model should compress well, and it does. Chinchilla 70B, trained mainly on text, compresses
images and speech further than formats designed for them, provided the size of the model itself is not counted
[Delétang et al. 2024].

**Forecasting well can call for inference about what is hidden.** To predict the next word it helps to work out
what kind of document this is, and so to hold beliefs about something unstated. Xie and colleagues proved, for
text generated by a mixture of simple hidden-state processes, that learning from examples in a prompt can be
implicit Bayesian inference about a shared hidden concept [Xie et al. 2022]. Small transformers trained on tasks
with a known exact answer have reproduced it to within a few thousandths of a bit
[Agarwal et al. 2025].

**Large models approximate the rule and also break it.** The results so far point both ways:

- Shown enough coin flips, models broadly follow the Bayesian update, and go wrong mainly through poor priors
  [Gupta et al. 2025].
- Larger and more capable pretrained models are more consistent with Bayes' theorem [Imran et al. 2025].
- Predictions from examples in a prompt violate a condition that Bayesian learning must satisfy when the order
  of the examples carries no information [Falck et al. 2024]. Chlon and colleagues reply that the cost of such
  violations can be small, a few hundredths of a bit per prediction in their tests [Chlon et al. 2025].
- Asked to infer a user's preferences over several exchanges, models fell far short of the Bayesian standard.
  Training them to imitate a Bayesian reasoner improved them, and the skill carried over to new tasks
  [Qiu et al. 2026].
- In a recent evaluation, models generally violated Bayes' rule when updating in context, and improved
  drastically when allowed to reason at length and run code [Filbry et al. 2026].

Fluency is no guarantee of calibration either. OpenAI reported that GPT-4's confidence matched its accuracy well
after pretraining, and less well after the further training that made it an assistant [OpenAI 2023].

**The page divides the labour accordingly.** A language model has read widely, so it can suggest possibilities
and clues, and say roughly how often a clue would be seen under each possibility. The multiplying and
renormalizing need no judgment and are better done exactly. So when the page asks Claude for help, it asks for
$P(E \mid H_k)$, one number for each possibility. Ordinary arithmetic does the updating, and every number
stays on a dial where the reader can see and dispute it. Others have built on the same division: one system that has a
language model supply the factors of a Bayesian network, and computes the answer from the network, gave better
probability estimates than asking the model directly [Feng et al. 2025]. The numbers a model supplies are still
judgments. In a [small test](experiments/README.md) made while building the page, asking the same question twice
moved some answers by as much as 15 percentage points.

This is a fast-moving subject, and the findings above describe particular models at particular dates. The
standard they are measured against is the one in section 2.

## 13. Assumptions and limits

1. **Conditional independence.** If two clues are not independent given the hypothesis, counting both
   double-counts. The standard case is one source reported twice: two listings copied from the same advertisement
   are one clue. The cure is in the exact formulas of section 2: for the second clue, ask how often you would see
   it *given the first* under each possibility, which will be close to 1 under all of them if it merely repeats
   the first, so that it weighs nothing.
2. **Exhaustive, exclusive possibilities.** If the truth is not among the possibilities, the river will still
   converge, on the least bad of them. A catch-all guards against this at the price of likelihoods that are hard
   to judge.
3. **Judged numbers.** Priors and likelihoods are the reasoner's own. Two people with different numbers will
   reach different beliefs and both will have reasoned correctly. What the method fixes is not the answer but
   the relation between the answer and its premises, which are on the page to be disputed.
4. **Weights against "the rest" move.** With more than two possibilities, a clue's weight for one of them against
   all the others depends on current belief in the others (section 4). Pairwise weights do not.
5. **Whole counts are approximations.** A hundred curbs cannot show 37.25. The film's whole numbers are rounded
   by largest remainder, and the smallest population in which every stage of the example comes out whole is
   100,000.
6. **Utilities are yours too.** The bar comes from what outcomes are worth to the person deciding. The
   mathematics will not tell you what to want.

## 14. References

Every link below was loaded on 29 December 2026. Where a publisher's site refuses automated requests, the DOI was
confirmed against the Crossref registry (title, authors, journal and pages), and the link will open in a browser.
Links to full texts are to an author's or institution's own copy, or to a library scan, where one exists.

**Probability as logic and as degree of belief**

- Bayes, T., communicated by R. Price (1763). An essay towards solving a problem in the doctrine of chances.
  *Philosophical Transactions of the Royal Society* 53, 370–418. https://doi.org/10.1098/rstl.1763.0053
- Laplace, P.-S. (1814). *Essai philosophique sur les probabilités*. Paris. (Scan of the 1840 edition.)
  https://archive.org/details/essaiphilosophiq00lapluoft
- Keynes, J. M. (1921). *A Treatise on Probability*. London: Macmillan.
  https://archive.org/details/cu31924014110435
- Ramsey, F. P. (1926). Truth and probability. In *The Foundations of Mathematics and Other Logical Essays*
  (1931), 156–198. https://fitelson.org/probability/ramsey.pdf
- de Finetti, B. (1937). La prévision : ses lois logiques, ses sources subjectives. *Annales de l'Institut Henri
  Poincaré* 7(1), 1–68. https://www.numdam.org/item/AIHP_1937__7_1_1_0/
- Cox, R. T. (1946). Probability, frequency and reasonable expectation. *American Journal of Physics* 14(1),
  1–13. https://doi.org/10.1119/1.1990764
- Carnap, R. (1950). *Logical Foundations of Probability*. University of Chicago Press. (Scan of the 1962 second
  edition.) https://archive.org/details/logicalfoundatio0000rudo
- Jaynes, E. T. (2003). *Probability Theory: The Logic of Science*. Cambridge University Press.
  https://doi.org/10.1017/CBO9780511790423 ; the author's draft: https://bayes.wustl.edu/etj/prob/book.pdf
- Joyce, J. M. (1998). A nonpragmatic vindication of probabilism. *Philosophy of Science* 65(4), 575–603.
  https://doi.org/10.1086/392661
- Lindley, D. V. (1985). *Making Decisions*, second edition. London: Wiley.
  https://archive.org/details/makingdecisions00dvli
- Howson, C. and Urbach, P. (1989). *Scientific Reasoning: The Bayesian Approach*. La Salle: Open Court. (Third
  edition 2006; the scan is of the first.) https://archive.org/details/scientificreason0000hows
- Lin, H. (2022). Bayesian epistemology. *Stanford Encyclopedia of Philosophy*.
  https://plato.stanford.edu/entries/epistemology-bayesian/
- Hawthorne, J. (2025). Inductive logic. *Stanford Encyclopedia of Philosophy* (first published 2004, revised 2025).
  https://plato.stanford.edu/entries/logic-inductive/
- Doyle, A. C. (1890). *The Sign of the Four*. London: Spencer Blackett.
  https://www.gutenberg.org/ebooks/2097

**Evidence and confirmation**

- Peirce, C. S. (1878). The probability of induction. *Popular Science Monthly* 12, 705–718.
  https://en.wikisource.org/wiki/Popular_Science_Monthly/Volume_12/April_1878/Illustrations_of_the_Logic_of_Science_IV
- Good, I. J. (1950). *Probability and the Weighing of Evidence*. London: Charles Griffin.
  https://archive.org/details/probabilityweigh0000good
- Good, I. J. (1952). Rational decisions. *Journal of the Royal Statistical Society, Series B* 14(1), 107–114.
  https://doi.org/10.1111/j.2517-6161.1952.tb00104.x
- Good, I. J. (1967). On the principle of total evidence. *The British Journal for the Philosophy of Science*
  17(4), 319–321. https://doi.org/10.1093/bjps/17.4.319
- Good, I. J. (1979). Studies in the history of probability and statistics. XXXVII: A. M. Turing's statistical
  work in World War II. *Biometrika* 66(2), 393–396. https://doi.org/10.1093/biomet/66.2.393
- Good, I. J. (1985). Weight of evidence: a brief survey. In *Bayesian Statistics 2*, 249–270.
  https://www.cs.tufts.edu/~nr/cs257/archive/jack-good/weight-of-evidence.pdf
- Royall, R. (1997). *Statistical Evidence: A Likelihood Paradigm*. Chapman and Hall.
  https://doi.org/10.1201/9780203738665
- Fitelson, B. (1999). The plurality of Bayesian measures of confirmation and the problem of measure
  sensitivity. *Philosophy of Science* 66 (supplement), S362–S378. https://doi.org/10.1086/392738 ; the
  author's copy: https://fitelson.org/psa.pdf
- Fitelson, B. (2001). *Studies in Bayesian Confirmation Theory*. PhD dissertation, University of
  Wisconsin–Madison. https://fitelson.org/thesis.pdf
- Eells, E. and Fitelson, B. (2002). Symmetries and asymmetries in evidential support. *Philosophical Studies*
  107(2), 129–142. https://doi.org/10.1023/A:1014712013453 ; the author's copy:
  https://fitelson.org/symmetry.pdf
- Fitelson, B. (2007). Likelihoodism, Bayesianism, and relational confirmation. *Synthese* 156(3), 473–489.
  https://doi.org/10.1007/s11229-006-9134-9
- Crupi, V., Tentori, K. and Gonzalez, M. (2007). On Bayesian measures of evidential support: theoretical and
  empirical issues. *Philosophy of Science* 74(2), 229–252. https://doi.org/10.1086/520779
- Sober, E. (2009). Absence of evidence and evidence of absence: evidential transitivity in connection with
  fossils, fishing, fine-tuning, and firing squads. *Philosophical Studies* 143(1), 63–90.
  https://doi.org/10.1007/s11098-008-9315-0
- Crupi, V. (2025). Confirmation. *Stanford Encyclopedia of Philosophy* (first published 2013, revised 2025).
  https://plato.stanford.edu/entries/confirmation/
- Dawid, A. P. (1979). Conditional independence in statistical theory. *Journal of the Royal Statistical
  Society, Series B* 41(1), 1–15. https://doi.org/10.1111/j.2517-6161.1979.tb01052.x

**Information, coding and simplicity**

- Shannon, C. E. (1948). A mathematical theory of communication. *Bell System Technical Journal* 27, 379–423
  and 623–656. https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf
- Kullback, S. and Leibler, R. A. (1951). On information and sufficiency. *Annals of Mathematical Statistics*
  22(1), 79–86. https://doi.org/10.1214/aoms/1177729694
- Lindley, D. V. (1956). On a measure of the information provided by an experiment. *Annals of Mathematical
  Statistics* 27(4), 986–1005. https://doi.org/10.1214/aoms/1177728069
- Jaynes, E. T. (1957). Information theory and statistical mechanics. *Physical Review* 106(4), 620–630.
  https://doi.org/10.1103/PhysRev.106.620 ; the author's copy: https://bayes.wustl.edu/etj/articles/theory.1.pdf
- Solomonoff, R. J. (1964). A formal theory of inductive inference, part I. *Information and Control* 7(1),
  1–22. https://raysolomonoff.com/publications/1964pt1.pdf
- Shore, J. E. and Johnson, R. W. (1980). Axiomatic derivation of the principle of maximum entropy and the
  principle of minimum cross-entropy. *IEEE Transactions on Information Theory* 26(1), 26–37.
  https://doi.org/10.1109/TIT.1980.1056144
- Dawid, A. P. (1984). Statistical theory: the prequential approach. *Journal of the Royal Statistical Society,
  Series A* 147(2), 278–292. https://doi.org/10.2307/2981683
- Pearl, J. (1988). *Probabilistic Reasoning in Intelligent Systems: Networks of Plausible Inference*. San Mateo:
  Morgan Kaufmann. https://doi.org/10.1016/C2009-0-27609-4
- Zellner, A. (1988). Optimal information processing and Bayes's theorem. *The American Statistician* 42(4),
  278–280. https://doi.org/10.1080/00031305.1988.10475585
- MacKay, D. J. C. (2003). *Information Theory, Inference, and Learning Algorithms*. Cambridge University Press.
  https://archive.org/details/informationtheor0000mack
- Grünwald, P. (2004). A tutorial introduction to the minimum description length principle.
  https://arxiv.org/abs/math/0406077
- Cover, T. M. and Thomas, J. A. (2006). *Elements of Information Theory*, second edition. Wiley.
  https://doi.org/10.1002/047174882X

**Decision under uncertainty**

- von Neumann, J. and Morgenstern, O. (1944). *Theory of Games and Economic Behavior*. Princeton University
  Press. https://archive.org/details/in.ernet.dli.2015.215284
- Wald, A. (1949). Statistical decision functions. *Annals of Mathematical Statistics* 20(2), 165–205.
  https://doi.org/10.1214/aoms/1177730030
- Savage, L. J. (1954). *The Foundations of Statistics*. New York: Wiley.
  https://archive.org/details/foundationsofsta0000sava
- Jeffrey, R. C. (1965). *The Logic of Decision*. New York: McGraw-Hill.
  https://archive.org/details/logicofdecision0000jeff
- Howard, R. A. (1966). Information value theory. *IEEE Transactions on Systems Science and Cybernetics* 2(1),
  22–26. https://doi.org/10.1109/TSSC.1966.300074
- Pauker, S. G. and Kassirer, J. P. (1980). The threshold approach to clinical decision making. *New England
  Journal of Medicine* 302(20), 1109–1117. https://doi.org/10.1056/NEJM198005153022003
- Grünwald, P. D. and Dawid, A. P. (2004). Game theory, maximum entropy, minimum discrepancy and robust Bayesian
  decision theory. *Annals of Statistics* 32(4), 1367–1433. https://arxiv.org/abs/math/0410076

**Cognitive science**

- Simon, H. A. (1956). Rational choice and the structure of the environment. *Psychological Review* 63(2),
  129–138. https://doi.org/10.1037/h0042769
- Wason, P. C. (1960). On the failure to eliminate hypotheses in a conceptual task. *Quarterly Journal of
  Experimental Psychology* 12(3), 129–140. https://doi.org/10.1080/17470216008416717
- Kahneman, D. and Tversky, A. (1973). On the psychology of prediction. *Psychological Review* 80(4), 237–251.
  https://doi.org/10.1037/h0034747
- Tversky, A. and Kahneman, D. (1974). Judgment under uncertainty: heuristics and biases. *Science* 185(4157),
  1124–1131. https://doi.org/10.1126/science.185.4157.1124
- Gigerenzer, G. and Hoffrage, U. (1995). How to improve Bayesian reasoning without instruction: frequency
  formats. *Psychological Review* 102(4), 684–704. https://doi.org/10.1037/0033-295X.102.4.684
- Nickerson, R. S. (1998). Confirmation bias: a ubiquitous phenomenon in many guises. *Review of General
  Psychology* 2(2), 175–220. https://doi.org/10.1037/1089-2680.2.2.175
- Chater, N. and Vitányi, P. (2003). Simplicity: a unifying principle in cognitive science? *Trends in Cognitive
  Sciences* 7(1), 19–22. https://doi.org/10.1016/S1364-6613(02)00005-0
- Griffiths, T. L. and Tenenbaum, J. B. (2006). Optimal predictions in everyday cognition. *Psychological
  Science* 17(9), 767–773. https://doi.org/10.1111/j.1467-9280.2006.01780.x
- Oaksford, M. and Chater, N. (2007). *Bayesian Rationality: The Probabilistic Approach to Human Reasoning*.
  Oxford University Press. https://doi.org/10.1093/acprof:oso/9780198524496.001.0001
- Tenenbaum, J. B., Kemp, C., Griffiths, T. L. and Goodman, N. D. (2011). How to grow a mind: statistics,
  structure, and abstraction. *Science* 331(6022), 1279–1285. https://doi.org/10.1126/science.1192788
- Bowers, J. S. and Davis, C. J. (2012). Bayesian just-so stories in psychology and neuroscience. *Psychological
  Bulletin* 138(3), 389–414. https://doi.org/10.1037/a0026450
- Lieder, F. and Griffiths, T. L. (2020). Resource-rational analysis: understanding human cognition as the
  optimal use of limited computational resources. *Behavioral and Brain Sciences* 43, e1.
  https://doi.org/10.1017/S0140525X1900061X

**Belief and support, diagnosis and explanation**

- Crupi, V., Fitelson, B. and Tentori, K. (2008). Probability, confirmation, and the conjunction fallacy.
  *Thinking & Reasoning* 14(2), 182–199. https://doi.org/10.1080/13546780701643406
- de Kleer, J. and Williams, B. C. (1987). Diagnosing multiple faults. *Artificial Intelligence* 32(1), 97–130.
  https://doi.org/10.1016/0004-3702(87)90063-4
- Deeks, J. J. and Altman, D. G. (2004). Diagnostic tests 4: likelihood ratios. *BMJ* 329(7458), 168–169.
  https://doi.org/10.1136/bmj.329.7458.168
- ENFSI (2015). *ENFSI Guideline for Evaluative Reporting in Forensic Science*. European Network of Forensic
  Science Institutes. https://enfsi.eu/wp-content/uploads/2016/09/m1_guideline.pdf
- Fairfield, T. and Charman, A. E. (2017). Explicit Bayesian analysis for process tracing: guidelines,
  opportunities, and caveats. *Political Analysis* 25(3), 363–380. https://doi.org/10.1017/pan.2017.14 ; the
  authors' copy: https://researchonline.lse.ac.uk/id/eprint/69203/
- Fitelson, B. (2026). A two-dimensional theory of argument strength, with applications. Pre-print.
  https://fitelson.org/2-D_theory_preread.pdf
- Good, I. J. (1977). Explicativity: a mathematical theory of explanation with statistical applications.
  *Proceedings of the Royal Society of London A* 354(1678), 303–330. https://doi.org/10.1098/rspa.1977.0069
- Kass, R. E. and Raftery, A. E. (1995). Bayes factors. *Journal of the American Statistical Association*
  90(430), 773–795. https://doi.org/10.1080/01621459.1995.10476572
- Popper, K. R. (1954). Degree of confirmation. *The British Journal for the Philosophy of Science* 5(18),
  143–149. https://doi.org/10.1093/bjps/V.18.143
- Schupbach, J. N. and Sprenger, J. (2011). The logic of explanatory power. *Philosophy of Science* 78(1),
  105–127. https://doi.org/10.1086/658111
- Tentori, K., Crupi, V. and Russo, S. (2013). On the determinants of the conjunction fallacy: probability
  versus inductive confirmation. *Journal of Experimental Psychology: General* 142(1), 235–255.
  https://doi.org/10.1037/a0028770
- Thompson, W. C. and Schumann, E. L. (1987). Interpretation of statistical evidence in criminal trials: the
  prosecutor's fallacy and the defense attorney's fallacy. *Law and Human Behavior* 11(3), 167–187.
  https://doi.org/10.1007/BF01044641
- Tversky, A. and Kahneman, D. (1983). Extensional versus intuitive reasoning: the conjunction fallacy in
  probability judgment. *Psychological Review* 90(4), 293–315. https://doi.org/10.1037/0033-295X.90.4.293
- Van Evera, S. (1997). *Guide to Methods for Students of Political Science*. Cornell University Press.
  https://doi.org/10.7591/9780801454455
- Venkatasubramanian, V., Rengaswamy, R., Yin, K. and Kavuri, S. N. (2003). A review of process fault detection
  and diagnosis, part I: quantitative model-based methods. *Computers & Chemical Engineering* 27(3), 293–311.
  https://doi.org/10.1016/S0098-1354(02)00160-6
- Yuan, C., Lim, H. and Lu, T.-C. (2011). Most Relevant Explanation in Bayesian networks. *Journal of Artificial
  Intelligence Research* 42, 309–352. https://arxiv.org/abs/1401.3893

**Language models**

- Xie, S. M., Raghunathan, A., Liang, P. and Ma, T. (2022). An explanation of in-context learning as implicit
  Bayesian inference. *International Conference on Learning Representations*. https://arxiv.org/abs/2111.02080
- OpenAI (2023). GPT-4 technical report. https://arxiv.org/abs/2303.08774
- Delétang, G., Ruoss, A., Duquenne, P.-A., et al. (2024). Language modeling is compression. *International
  Conference on Learning Representations*. https://arxiv.org/abs/2309.10668
- Falck, F., Wang, Z. and Holmes, C. (2024). Is in-context learning in large language models Bayesian? A
  martingale perspective. *International Conference on Machine Learning*. https://arxiv.org/abs/2406.00793
- Agarwal, N., Dalal, S. R. and Misra, V. (2025). The Bayesian geometry of transformer attention. Preprint.
  https://arxiv.org/abs/2512.22471
- Chlon, L., et al. (2025). LLMs are Bayesian, in expectation, not in realization. Preprint.
  https://arxiv.org/abs/2507.11768
- Feng, Y., Zhou, B., Lin, W. and Roth, D. (2025). BIRD: a trustworthy Bayesian inference framework for large
  language models. *International Conference on Learning Representations*. https://arxiv.org/abs/2404.12494
- Gupta, R., Corona, R., Ge, J., et al. (2025). Enough coin flips can make LLMs act Bayesian. Preprint.
  https://arxiv.org/abs/2503.04722
- Imran, S., Kendiukhov, I., Broerman, M., et al. (2025). Are LLM belief updates consistent with Bayes' theorem?
  Preprint. https://arxiv.org/abs/2507.17951
- Filbry, L., Melo, L. C. and Gal, Y. (2026). From prompts to posteriors: can LLM agents perform Bayesian
  inference in context? Preprint. https://arxiv.org/abs/2610.29331
- Qiu, L., Sha, F., Allen, K., Kim, Y., Linzen, T. and van Steenkiste, S. (2026). Bayesian teaching enables
  probabilistic reasoning in large language models. *Nature Communications* 17, 1238.
  https://doi.org/10.1038/s41467-025-67998-6

## Appendix. Diagnosis: where the two numbers have been worked hardest

*Further reading. Nothing later in the document depends on it.*

Diagnosis is reasoning from effects back to causes, for a decision. Every field that does it has had to keep the
posterior and the weight of evidence apart, and each has settled the division of labour in its own way.

**Medicine.** A test is characterised by its likelihood ratios, one for a positive result and one for a
negative, which belong to the test and travel from one clinic to another. The patient is characterised by a
pre-test probability, which belongs to the patient and the setting. The two are combined at the bedside
[Deeks and Altman 2004], and the decision to treat, test further or do neither is made by comparing the result
with thresholds set by the costs of each error [Pauker and Kassirer 1980]. The weight is what is published; the
posterior is what is acted on.

**Law and forensic science.** Here the division is a matter of role. The expert reports how much more probable
the findings are under one side's account than under the other's, a likelihood ratio, and must not report the
probability of guilt, because the prior belongs to the court [ENFSI 2015]. Running the two together is the
*prosecutor's fallacy*: presenting "the chance of this match if he is innocent is one in a million" as "the
chance he is innocent is one in a million". Its mirror, the *defence attorney's fallacy*, discards strong
evidence because the posterior is still low [Thompson and Schumann 1987]. Fairfield and Charman recommend the
same practice to scholars: report likelihood ratios, and let readers supply their own priors
[Fairfield and Charman 2017].

**Engineering.** In fault diagnosis of circuits and process plants the hypotheses are sets of failed
components, there are many of them, and several can be true at once [de Kleer and Williams 1987;
Venkatasubramanian et al. 2003]. Ranking by posterior alone then gives poor explanations. Yuan, Lim and Lu show
it on a four-gate circuit: the single most probable full assignment states the condition of every gate,
including two that are working and have nothing to do with the observed fault, and gives no sign of which part
of the answer matters [Yuan, Lim and Lu 2011].

**Most Relevant Explanation.** Their remedy is to choose the explanation that the information most supports.
Let $H$ be a candidate explanation (in a network, a statement about some of the variables of interest, leaving
the rest unsaid) and $I$ the information to be explained. Score $H$ by the likelihood ratio of section 4, taken
against everything that is not $H$:

```math
\mathrm{LR}(H : I \mid K) = \frac{P(I \mid H, K)}{P(I \mid \neg H, K)}, \qquad P(I \mid \neg H, K) = \frac{\sum_{j \,:\, H_j \neq H} P(I \mid H_j, K)\; P(H_j \mid K)}{\sum_{j \,:\, H_j \neq H} P(H_j \mid K)}
```

Here $\neg H$ is what Fitelson calls the *catch-all*: every alternative to $H$ taken together, each weighted by
its prior [Fitelson 2001]. Ten times the base-10 logarithm of this ratio is the weight of evidence
$W(H : I)$ in decibans. The Most Relevant Explanation is the $H$ that maximises it
[Yuan, Lim and Lu 2011]. Three properties make it work as an account of explanation:

- **It leaves out what is irrelevant.** Adding to an explanation a statement that is independent of the
  information lowers its score, so irrelevant detail is pruned without being told to.
- **It does not reward the improbable.** Of two explanations whose probability the information multiplies by
  the same factor, the one that was more probable to begin with scores higher. The measure therefore has a
  built-in preference for simpler explanations, which a bare likelihood does not: the likelihood alone is
  maximised by declaring every gate failed.
- **It is a comparison against a mixture.** As in section 4, the score depends on the priors of the
  alternatives, which $K$ must supply.

*A note on the name.* Yuan, Lim and Lu call this ratio the *generalised Bayes factor*, and credit the catch-all
form to Fitelson. The name has good ancestry: Turing and Good spoke of the "factor in favour of a hypothesis"
for this quantity. This document avoids it all the same, because in statistics today "Bayes factor" usually
means a tool for choosing between models with unknown parameters. There each side of the ratio is an average
over a prior on those parameters, and the answer can swing widely with how that prior is set
[Kass and Raftery 1995]. The ratio here is of another kind. It compares propositions inside one stated model of
the world, $K$, which fixes every probability that enters it, the priors on the alternatives included. A
Bayesian network is such a model written out in full. The price of that clarity is the second caution of
section 13: the answer is only as good as the possibilities that were stated.

What it does not do is tell you what to believe or do. The most relevant explanation need not be probable,
which is the disagreement of section 7 again. An explanation is ranked by the weight of evidence; a decision is
taken on the posterior; and a diagnosis is good when it says both. Good's *explicativity* and Schupbach and
Sprenger's measure of explanatory power are attempts at the same question from the philosophy of science
[Good 1977; Schupbach and Sprenger 2011].

