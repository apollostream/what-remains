# The mathematics of What Remains

This document states formally what the page and the film show: how belief over a set of possibilities should
change as clues arrive, how strongly a clue speaks, what an update is worth in bits, and when belief is enough
to act on. It then says where that mathematics comes from.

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
7. [The same quantities in bits](#7-the-same-quantities-in-bits)
8. [From belief to action](#8-from-belief-to-action)
9. [Why these rules and no others](#9-why-these-rules-and-no-others)
10. [What minds do](#10-what-minds-do)
11. [Assumptions and limits](#11-assumptions-and-limits)
12. [References](#12-references)

## 1. Setting and notation

- $I$ is everything you take for granted before the first clue: your background information. Every probability
  below is conditional on it. Jaynes insists on writing it, because a probability describes a state of
  information and not a property of the world [Jaynes 2003].
- $H_1, \dots, H_K$ are the possibilities (hypotheses). Given $I$ they are mutually exclusive and jointly
  exhaustive: exactly one is true.
- $E_1, \dots, E_n$ are the clues (evidence), in the order they arrive.
- $D_i = E_1 \wedge E_2 \wedge \dots \wedge E_i$ is everything seen up to and including clue $i$, and $D_0$ is
  nothing at all.

Two kinds of number are supplied by the person reasoning, and everything else is computed:

- the **prior** $P(H_k \mid I)$, how plausible each possibility is before any clue;
- the **likelihood** $P(E_i \mid H_k, D_{i-1}, I)$, how often you would see clue $i$ if possibility $k$ were true,
  given what has been seen already.

## 2. The river: one clue at a time

On the page and in the film, belief is a river. Just before clue $i$ the river has full width 1, and the band for
possibility $k$ has width equal to the current belief in it:

```math
b_k^{(i-1)} = P(H_k \mid D_{i-1}, I)
```

A clue cuts a gate in the river. Three things happen there, and each is one line of probability theory.

**The band at the waist is a joint probability.** Of the worlds in band $k$, only the fraction that would have
produced the clue get through. By the product rule the band's width at the waist is

```math
w_k^{(i)} = P(E_i \mid H_k, D_{i-1}, I)\; P(H_k \mid D_{i-1}, I) = P(E_i \wedge H_k \mid D_{i-1}, I)
```

**The waist is the probability of the clue, given everything before it.** Because the possibilities are exclusive
and exhaustive, the widths at the waist add up, by the sum rule, to

```math
W_i = P(E_i \mid D_{i-1}, I) = \sum_{k=1}^{K} P(E_i \mid H_k, D_{i-1}, I)\; P(H_k \mid D_{i-1}, I)
```

This is the *predictive probability* of the clue: how much you expected it, averaged over what might be true,
weighted by what you believed at that moment. A narrow waist is a surprising clue. A waist of full width is a
clue you were certain to see, which teaches nothing.

**The widening is Bayes' rule.** The survivors spread out to fill the river again. Dividing each band by the
waist gives the new belief:

```math
b_k^{(i)} = P(H_k \mid D_i, I) = \frac{w_k^{(i)}}{W_i} = \frac{P(E_i \mid H_k, D_{i-1}, I)\; P(H_k \mid D_{i-1}, I)}{\sum_{j=1}^{K} P(E_i \mid H_j, D_{i-1}, I)\; P(H_j \mid D_{i-1}, I)}
```

The river widens by the factor $1 / W_i$. That is all Bayes' rule is: keep the worlds that agree with what you
saw, in the proportions they already had, and call what remains the whole. The rule goes back to Bayes and
Price [Bayes 1763] and was given its general form by Laplace, who described it as passing from events to their
causes [Laplace 1814].

### What the page and the film assume

The page asks for one dial per clue per possibility: "if this were true, how often would you see this?" That is
$P(E_i \mid H_k, I)$, with no mention of the earlier clues. Using it in place of
$P(E_i \mid H_k, D_{i-1}, I)$ is the assumption that the clues are **conditionally independent given the
hypothesis** [Dawid 1979]:

```math
P(E_i \mid H_k, D_{i-1}, I) = P(E_i \mid H_k, I)
```

In words: once you know which possibility is true, having seen the earlier clues tells you nothing more about
whether you will see this one. Under it,

```math
P(H_k \mid D_n, I) \;\propto\; P(H_k \mid I) \prod_{i=1}^{n} P(E_i \mid H_k, I)
```

Note what the assumption does not say. The clues are not independent of each other outright: the waist of each
gate still depends on all the earlier clues, through the beliefs $P(H_k \mid D_{i-1}, I)$ that weight the sum.
Seeing one suspicious thing makes the next more expected, because it has shifted belief toward the possibilities
that predict both. Section 11 says what goes wrong when the assumption fails.

### What is left of the river

The share of the original worlds still lit after $n$ clues is the product of the waists, which by the chain rule
is the probability of the whole body of evidence:

```math
\prod_{i=1}^{n} W_i = \prod_{i=1}^{n} P(E_i \mid D_{i-1}, I) = P(D_n \mid I) = \sum_{k=1}^{K} P(H_k \mid I) \prod_{i=1}^{n} P(E_i \mid H_k, I)
```

The last form holds under conditional independence. Two consequences follow. The final beliefs do not depend on
the order in which the clues arrived, although each waist does. And the product is the quantity a sequential
forecaster is scored on: each waist is a forecast of the next clue made before seeing it [Dawid 1984].

## 3. The used-car example, worked

Four possibilities, three clues, as in the film. All figures are from `truth/facts.mjs`.

| | Sound car | Known fault | Hidden damage | Something else |
|---|--:|--:|--:|--:|
| Prior $P(H_k \mid I)$ | 0.55 | 0.20 | 0.15 | 0.10 |
| Clue 1, priced 15% under: $P(E_1 \mid H_k)$ | 0.20 | 0.60 | 0.55 | 0.60 |
| Clue 2, a full folder of records: $P(E_2 \mid H_k)$ | 0.70 | 0.35 | 0.40 | 0.25 |
| Clue 3, no outside mechanic: $P(E_3 \mid H_k)$ | 0.08 | 0.60 | 0.50 | 0.45 |

**Gate 1.** The bands at the waist are $0.55 \times 0.20 = 0.11$, $0.20 \times 0.60 = 0.12$,
$0.15 \times 0.55 = 0.0825$ and $0.10 \times 0.60 = 0.06$. The waist is their sum, $W_1 = 0.3725$. This is the
film's "sixty-three just went dark": of a hundred curbs, 37 remain. Dividing by the waist, belief in a sound car
becomes $0.11 / 0.3725 = 0.295$, the film's "about thirty out of a hundred".

| Gate | Waist $W_i = P(E_i \mid D_{i-1})$ | Sound | Known fault | Hidden damage | Something else | Worlds left $\prod W$ |
|---|--:|--:|--:|--:|--:|--:|
| before any clue | | 0.550 | 0.200 | 0.150 | 0.100 | 1 |
| 1, the price | 0.3725 | 0.295 | 0.322 | 0.221 | 0.161 | 0.3725 |
| 2, the folder | 0.4483 | 0.461 | 0.251 | 0.198 | 0.090 | 0.1670 |
| 3, the mechanic | 0.3270 | 0.113 | 0.461 | 0.302 | 0.124 | 0.0546 |

The blue band runs 55, 30, 46, 11, as the film counts it. All three walk-away possibilities together end at
0.887, the film's "eighty-nine out of a hundred". Of ten thousand lights, 546 are left.

The film's closing point is in the last row. Nothing has been eliminated. Every possibility lost worlds at every
gate, and none lost them all: "what remains isn't the truth". Section 9 returns to this.

## 4. How strongly a clue speaks: weight of evidence

Bayes' rule is simplest in odds. For a hypothesis $H$ against its negation,

```math
\frac{P(H \mid E, I)}{P(\neg H \mid E, I)} = \frac{P(E \mid H, I)}{P(E \mid \neg H, I)} \times \frac{P(H \mid I)}{P(\neg H \mid I)}
```

The factor that multiplies the odds is the **likelihood ratio**. It is the only place the clue enters. Its
logarithm is the **weight of evidence** that $E$ gives for $H$:

```math
W(H : E) = 10 \log_{10} \frac{P(E \mid H, I)}{P(E \mid \neg H, I)} \quad \text{decibans}
```

Taking logarithms turns the multiplication into addition, so evidence adds:

```math
\underbrace{10 \log_{10} \frac{P(H \mid D_n)}{P(\neg H \mid D_n)}}_{\text{belief after, in decibans}} = \underbrace{10 \log_{10} \frac{P(H)}{P(\neg H)}}_{\text{belief before}} + \sum_{i=1}^{n} W(H : E_i \mid D_{i-1})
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
P(E_i \mid \neg H_k, D_{i-1}, I) = \frac{\sum_{j \neq k} P(E_i \mid H_j, I)\; P(H_j \mid D_{i-1}, I)}{\sum_{j \neq k} P(H_j \mid D_{i-1}, I)}
```

The weights are your current beliefs in the alternatives. So the weight of a clue for one possibility *against
all the rest* depends on how the rest currently stand, and therefore on what has been seen before. The sum in
the addition formula above is still exact, because each term is conditional on the evidence before it. What is
lost is the right to call a clue's weight a fixed property of the clue.

Between two specific possibilities nothing is lost. The weight of evidence for $H_j$ against $H_k$,

```math
W(H_j : H_k ; E) = 10 \log_{10} \frac{P(E \mid H_j, I)}{P(E \mid H_k, I)}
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

## 7. The same quantities in bits

Information theory gives every quantity above a second reading, in which believing is forecasting and
forecasting is coding [Shannon 1948; Cover and Thomas 2006; MacKay 2003].

**The waist is a surprise.** An event of probability $p$ carries $-\log_2 p$ bits of surprisal: the length of the
shortest codeword a good code would give it. The surprisal of clue $i$ is the logarithm of the river's
narrowing:

```math
s_i = -\log_2 W_i = -\log_2 P(E_i \mid D_{i-1}, I)
```

In the example the three clues carry 1.42, 1.16 and 1.61 bits.

**The whole afternoon has a length.** Surprisals add, because waists multiply:

```math
\sum_{i=1}^{n} s_i = -\log_2 \prod_{i=1}^{n} W_i = -\log_2 P(D_n \mid I)
```

Here it is 4.19 bits: $2^{-4.19} = 0.0546$, the share of worlds left. This is the number of bits a person
holding these priors and likelihoods would need to record what happened. Someone whose beliefs were closer to
the truth would have needed fewer. Scoring a forecaster by this total is the logarithmic score, proposed by
Good [Good 1952], and the link between prediction and compression is exact: any forecaster is a compressor and any
compressor a forecaster [Shannon 1948; Dawid 1984; Grünwald 2004].

**An update gains information.** The information gained in moving from one belief to another is the
Kullback-Leibler divergence from the old to the new [Kullback and Leibler 1951]:

```math
G_i = \sum_{k=1}^{K} P(H_k \mid D_i) \log_2 \frac{P(H_k \mid D_i)}{P(H_k \mid D_{i-1})} \;\ge\; 0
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
\mathrm{EIG}(Y) = \sum_{y} P(y \mid D) \sum_{k} P(H_k \mid y, D) \log_2 \frac{P(H_k \mid y, D)}{P(H_k \mid D)} = I(H ; Y \mid D)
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
-\log_2 P(D_n \mid I) \;\le\; -\log_2 P(D_n \mid H_k, I) \;-\; \log_2 P(H_k \mid I) \quad \text{for every } k
```

  A possibility given one chance in a thousand costs about ten bits to establish. One given no chance at all
  cannot be established at any price. This bound is the root of the minimum description length principle
  [Grünwald 2004], of the Occam factor by which Bayesian reasoning penalises hypotheses that could have
  explained anything [MacKay 2003], and of Solomonoff's theory of induction, which takes it to its limit by
  weighting every computable hypothesis by the length of its shortest description [Solomonoff 1964].

## 8. From belief to action

A belief is not a decision. Richard Royall separates three questions that are often run together: what does this
evidence say, what should I now believe, and what should I do [Royall 1997]. Sections 4 to 6 answer the first,
sections 2 and 3 the second. The third needs something the first two do not contain: what the outcomes are worth
to you.

**The rule.** Give each pairing of action $a$ and possibility $H_k$ a utility $U(a, H_k)$. Then choose the action
with the greatest expected utility under current belief:

```math
a^{*} = \arg\max_{a} \sum_{k=1}^{K} P(H_k \mid D, I)\; U(a, H_k)
```

That this is what a consistent agent must do is the result of Ramsey, of von Neumann and Morgenstern, and of
Savage, who derived probability and utility together from axioms about preference
[Ramsey 1926; von Neumann and Morgenstern 1944; Savage 1954]. Wald showed from the other direction that every
decision rule worth considering is a Bayes rule for some prior [Wald 1949]. Jeffrey gives the philosopher's
version [Jeffrey 1965].

**The bar is derived, not asserted.** Several possibilities may call for the same action. In the example three
of the four call for walking away, so what matters is $p = P(\text{sound car} \mid D)$. The film's buyer faces a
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
\mathrm{VOI}(Y) = \sum_{y} P(y \mid D) \max_{a} \sum_{k} P(H_k \mid y, D)\, U(a, H_k) \;-\; \max_{a} \sum_{k} P(H_k \mid D)\, U(a, H_k) \;\ge\; 0
```

It is never negative, and it is zero when no outcome of the check would change what you do. A clue can be very
informative in the sense of section 7 and worth nothing to the decision. When the "utility" is the logarithmic
score of your forecast, the value of information reduces to the expected information gain of section 7; Grünwald
and Dawid show that entropy, divergence and information gain all generalise in this way to any loss function
[Grünwald and Dawid 2004].

## 9. Why these rules and no others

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
question is no longer what is true but whether what you now believe is enough to act on. That is section 8, and
it is the film's last line: "enough to act on".

Two more cautions belong here. The possibilities were assumed exhaustive, and the fourth one in the example,
"something else is wrong", is doing that work: a catch-all, whose likelihoods are the hardest to judge honestly.
And Good's *principle of total evidence* says that all the evidence you have must be used, and that looking for
more, when it is free, can never lower your expected utility [Good 1967].

## 10. What minds do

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
section 7: the mind prefers the simplest account of what it sees, and simplicity, measured as description
length, is the same thing as probability [Chater and Vitányi 2003].

**Bounded minds.** No one can carry out the ideal computation in general. Herbert Simon's answer was that
rationality must be judged relative to the limits of the reasoner and the structure of its environment
[Simon 1956]; its modern form is resource-rational analysis, which asks what the best use of limited computation
would be [Lieder and Griffiths 2020]. The claims of the Bayesian programme in psychology are contested, and the
strongest criticism is that its models are too flexible to be tested [Bowers and Davis 2012].

The page takes no position on how minds work. It is a prosthesis for the part people do badly: holding several
possibilities at once, asking of each how often the clue would be seen, and keeping the count.

## 11. Assumptions and limits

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

## 12. References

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
