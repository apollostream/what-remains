#!/usr/bin/env node
// Drafts a new What Remains case from a topic, using the Claude Code CLI with web search,
// then checks it and prunes its list of checks by arithmetic.
//
//   node scripts/new-case.mjs "Will the Fed cut rates at its next meeting?"
//   node scripts/new-case.mjs "topic" --out examples/my-case.json --keep 6 --model sonnet
//   node scripts/new-case.mjs --check examples/used-car.json      (validate and score an existing file)
//
// Needs the `claude` command (Claude Code) on the PATH and signed in. Each run spends Claude usage.
// The output is the same text the page's Export button produces, so it loads through
// New question -> Import an exported case. The numbers are a model's judgement: review them.

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf("--" + name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const keep = Math.max(3, Math.min(10, +opt("keep", 6)));
const out = opt("out", null), model = opt("model", null), checkFile = opt("check", null);
const topic = args.join(" ").trim();

/* ---------- the same arithmetic as the page ---------- */
const clamp = p => Math.min(.999, Math.max(.001, +p));
const ent = p => -p.reduce((s, x) => s + (x > 0 ? x * Math.log2(x) : 0), 0);
function posterior(c) {
  const tot = c.possibilities.reduce((s, h) => s + h.weight, 0);
  let p = c.possibilities.map(h => h.weight / tot);
  for (const e of c.clues) {
    const L = e.dials.map(d => e.happened === false ? 1 - clamp(d) : clamp(d));
    const j = p.map((x, i) => x * L[i]), pe = j.reduce((a, b) => a + b, 0);
    p = j.map(x => x / pe);
  }
  return p;
}
function groupsOf(c) {
  const m = new Map();
  c.possibilities.forEach((h, i) => { const k = (h.action || "").trim().toLowerCase(); if (!m.has(k)) m.set(k, []); m.get(k).push(i); });
  return [...m.values()];
}
const collapse = (p, gs) => gs.map(g => g.reduce((a, i) => a + p[i], 0));
function gain(p, dials, gs) {            // expected information from one yes/no check, in bits
  const l = dials.map(clamp), py = p.reduce((s, x, i) => s + x * l[i], 0);
  const yes = p.map((x, i) => x * l[i] / py), no = p.map((x, i) => x * (1 - l[i]) / (1 - py));
  const f = q => ent(gs ? collapse(q, gs) : q);
  return Math.max(0, f(p) - py * f(yes) - (1 - py) * f(no));
}
// two checks are near-duplicates when they favour the possibilities in the same proportions
function similar(a, b) {
  const v = d => { const x = d.map(q => Math.log(clamp(q) / (1 - clamp(q)))), m = x.reduce((s, y) => s + y, 0) / x.length; return x.map(y => y - m); };
  const x = v(a), y = v(b), dot = x.reduce((s, q, i) => s + q * y[i], 0), n = Math.hypot(...x) * Math.hypot(...y);
  return n < 1e-9 ? 1 : dot / n;
}

/* ---------- validation ---------- */
function validate(c) {
  const errs = [], n = c?.possibilities?.length;
  if (!c || typeof c.question !== "string" || c.question.length < 8) errs.push("question is missing");
  if (!Array.isArray(c?.possibilities) || n < 3 || n > 5) return errs.concat("there must be 3 to 5 possibilities");
  c.possibilities.forEach((h, i) => {
    if (!h.name || h.name.length > 90) errs.push(`possibility ${i}: name missing or over 90 characters`);
    if (!(h.weight >= 1 && h.weight <= 100)) errs.push(`possibility ${i}: weight must be 1 to 100`);
    if (!h.action || h.action.length > 60) errs.push(`possibility ${i}: action missing or over 60 characters`);
  });
  if (!/^something else/i.test(c.possibilities[n - 1].name || "")) errs.push('the last possibility must be a catch-all starting "Something else"');
  const acts = new Set(c.possibilities.map(h => (h.action || "").trim().toLowerCase()));
  if (acts.size < 2 || acts.size >= n) errs.push("use 2 or more distinct actions, with at least two possibilities sharing one");
  const item = (x, where) => {
    if (!x?.text || x.text.length > 240) errs.push(`${where}: text missing or over 240 characters`);
    if (!Array.isArray(x?.dials) || x.dials.length !== n || x.dials.some(d => !(d >= .01 && d <= .99))) errs.push(`${where}: needs ${n} dials between 0.01 and 0.99`);
  };
  (c.clues || []).forEach((x, i) => item(x, `clue ${i}`));
  (c.checks || []).forEach((x, i) => item(x, `check ${i}`));
  if (!Array.isArray(c.clues) || c.clues.length < 2) errs.push("give at least 2 clues");
  if (!Array.isArray(c.checks) || c.checks.length < 4) errs.push("give at least 4 checks");
  return errs;
}

/* ---------- pruning the checks ---------- */
function prune(c, n) {
  const p = posterior(c), gs = groupsOf(c);
  const scored = c.checks.map(t => ({ t, act: gain(p, t.dials, gs), all: gain(p, t.dials, null) })).sort((a, b) => b.act - a.act || b.all - a.all);
  const kept = [], dropped = [];
  for (const s of scored) {
    const twin = kept.find(k => similar(k.t.dials, s.t.dials) > .97);
    if (twin) dropped.push({ ...s, why: `tells the possibilities apart the same way as "${twin.t.text.slice(0, 40)}…"` });
    else if (s.all < .01) dropped.push({ ...s, why: "barely tells any possibilities apart" });
    else if (kept.length >= n) dropped.push({ ...s, why: "outranked" });
    else kept.push(s);
  }
  return { p, kept, dropped };
}
function report(c, r) {
  const pc = x => (x * 100).toFixed(x < .01 ? 1 : 0) + "%";
  console.error(`\n${c.question}\n`);
  c.possibilities.forEach((h, i) => console.error(`  ${String.fromCharCode(65 + i)}  ${pc(r.p[i]).padStart(5)}  ${h.name}  ->  ${h.action}`));
  console.error(`\n  Checks kept (worth toward the decision / toward the truth, in bits):`);
  r.kept.forEach(s => console.error(`   ${s.act.toFixed(3)} / ${s.all.toFixed(3)}  ${s.t.text}`));
  if (r.dropped.length) { console.error(`\n  Checks dropped:`); r.dropped.forEach(s => console.error(`   ${s.act.toFixed(3)} / ${s.all.toFixed(3)}  ${s.t.text}  (${s.why})`)); }
  console.error("");
}

/* ---------- validate-only mode ---------- */
if (checkFile) {
  const c = JSON.parse(readFileSync(checkFile, "utf8")), errs = validate(c);
  if (errs.length) console.error("Problems:\n - " + errs.join("\n - "));
  report(c, prune(c, 99));
  process.exit(errs.length ? 1 : 0);
}
if (!topic) { console.error('Usage: node scripts/new-case.mjs "a topic or question" [--out file.json] [--keep 6] [--model name]'); process.exit(2); }

/* ---------- drafting with Claude ---------- */
const PROMPT = `You are drafting a case for "What Remains", a page that teaches Bayesian reasoning on real questions.

Topic: """${topic}"""
Today's date: ${new Date().toISOString().slice(0, 10)}

First use web search to learn the current facts: what is settled, what is disputed, and what could still be found out. Then reply with ONLY one JSON object, no prose and no code fence:

{"question": "the question, one sentence, as a curious person would ask it",
 "possibilities": [{"name": "at most 12 words", "weight": 1-100, "action": "what the reader would do if this were true, at most 8 words"}],
 "clues": [{"text": "a fact already known", "dials": [...], "source": "https://..."}],
 "checks": [{"text": "something that could be found out", "dials": [...]}],
 "sources": ["https://..."]}

Rules:
- possibilities: 3 to 5, mutually exclusive, together covering every case. The last is a catch-all whose name starts "Something else". weight is the plausibility BEFORE any of the clues, as an honest base rate. Use 2 or 3 distinct actions, so that at least two possibilities share an action.
- clues: 3 or 4 facts that are already established and that you found in your search, each with the URL you found it at. Do not invent facts or figures. State each in one plain sentence. Do not use as a clue anything the question itself already takes for granted: that belongs in the weights. A clue must be something that could have come out otherwise.
- checks: exactly 12 things that are not yet known and that the reader, or the news, could reveal. Phrase each as a statement that will turn out true or false. This list matters most: make the checks concrete, observable and varied. Cover different kinds of evidence (records, behaviour, measurements, statements, timing), and aim different checks at different pairs of possibilities. Include at least two checks that would separate possibilities with different actions, and at least one that sounds impressive but should barely move anything.
- dials: one number per possibility, in order, between 0.01 and 0.99: the probability of seeing this clue, or of this check coming out true, IF that possibility is the truth. Judge each possibility separately; the numbers do not sum to 1. First intuitions run too close to 0 and 1, so ask how the opposite could happen anyway before settling.
- Write plainly. No real private individuals. Nothing defamatory: do not present an unproven accusation against a named person as a possibility.`;

function askClaude(prompt) {
  const a = ["-p", prompt, "--allowedTools", "WebSearch", "--output-format", "json"];
  if (model) a.push("--model", model);
  const r = spawnSync("claude", a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60 * 1000 });
  if (r.error) throw new Error("could not run the claude command: " + r.error.message);
  if (r.status !== 0) throw new Error("claude exited with status " + r.status + ": " + (r.stderr || r.stdout).slice(0, 400));
  let text = r.stdout;
  try { const j = JSON.parse(r.stdout); text = j.result ?? text; } catch {}
  const i = text.indexOf("{"), k = text.lastIndexOf("}");
  if (i < 0 || k <= i) throw new Error("the reply held no JSON object");
  return JSON.parse(text.slice(i, k + 1));
}

let draft, errs = ["not run"];
for (let attempt = 1; attempt <= 2 && errs.length; attempt++) {
  console.error(attempt === 1 ? "Asking Claude to research and draft the case (this takes a few minutes)…" : "Asking again with the problems listed…");
  try {
    draft = askClaude(attempt === 1 ? PROMPT : PROMPT + `\n\nYour previous reply had these problems. Fix them all:\n- ${errs.join("\n- ")}\nPrevious reply:\n${JSON.stringify(draft)}`);
    errs = validate(draft);
  } catch (e) { errs = [e.message]; if (attempt === 2) { console.error("Failed: " + e.message); process.exit(1); } }
}
if (errs.length) { console.error("The draft still has problems:\n - " + errs.join("\n - ")); process.exit(1); }

const r = prune(draft, keep);
report(draft, r);
const result = {
  "what-remains": 1, question: draft.question,
  possibilities: draft.possibilities.map(h => ({ name: h.name, weight: Math.round(h.weight), action: h.action })),
  clues: draft.clues.map(e => ({ text: e.text, happened: true, dials: e.dials })),
  checks: r.kept.map(s => ({ text: s.t.text, dials: s.t.dials })),
  actAt: 80, perAction: false, bars: {},
  sources: [...new Set([...(draft.clues || []).map(e => e.source), ...(draft.sources || [])].filter(u => /^https?:\/\//.test(u || "")))],
  generated: { by: "scripts/new-case.mjs", on: new Date().toISOString().slice(0, 10), topic },
};
const text = JSON.stringify(result, null, 1) + "\n";
if (out) { writeFileSync(out, text); console.error("Wrote " + out); } else process.stdout.write(text);
