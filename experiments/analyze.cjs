// Recomputes the tables in README.md from results.json:  node analyze.cjs
const R = require("./results.json");
const pc = x => String(Math.round(x * 100)).padStart(3) + "%";
const row = (label, a) => `| ${label} | ${a.map(pc).join(" | ")} |`;
const rec = (p, q) => p.map((x, i) => (x + (1 - q[i])) / 2);   // the page's halfway reconciliation
console.log("Experiment 1: one-sided prompt (old) against the in-prompt two-sided prompt (new)\n");
for (const [id, c] of Object.entries(R.experiment1)) {
  const newPos = rec(c["new.pos"].p, c["new.pos"].q), newNeg = rec(c["new.neg"].p, c["new.neg"].q);
  console.log(`${id}\n| | A | B | C | D |\n|---|---|---|---|---|`);
  console.log(row("old: P(clue)", c["old.pos"].p));
  console.log(row("old: P(clue) + P(negation)", c["old.pos"].p.map((x, i) => x + c["old.neg"].p[i])));
  console.log(row("new: P(clue), reconciled", newPos));
  console.log(row("new: P(clue) + P(negation)", newPos.map((x, i) => x + newNeg[i])));
  console.log(row("new: raw p + q inside one call", c["new.pos"].p.map((x, i) => x + c["new.pos"].q[i])));
  console.log("");
}
console.log("Experiment 2: clue, natural rephrasing of its negation, then the same one-sided prompt on each\n");
for (const [id, c] of Object.entries(R.experiment2)) {
  const implied = c.step3.p.map(x => 1 - x), again = R.experiment1[id]["old.pos"].p;
  console.log(`${id}  (negation: "${c.step2.opposite}")\n| | A | B | C | D |\n|---|---|---|---|---|`);
  console.log(row("direct", c.step1.p));
  console.log(row("implied by negation", implied));
  console.log(row("reconciled (halfway)", c.step1.p.map((x, i) => (x + implied[i]) / 2)));
  console.log(row("gap: direct - implied", c.step1.p.map((x, i) => x - implied[i])));
  console.log(row("repeat noise: this run - experiment 1 run", c.step1.p.map((x, i) => x - again[i])));
  console.log("");
}
