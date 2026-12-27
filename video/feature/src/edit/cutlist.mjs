// cutlist.mjs : writes src/edit/cutlist.md, the whole film at a glance: one line per shot.
//
//   node src/edit/cutlist.mjs           write src/edit/cutlist.md
//   node src/edit/cutlist.mjs --check   exit 1 if the file on disk is not what events.json gives
//
// Nothing is typed here but the owners. Times, frames and the narration come from src/events.json, which stands
// on the recorded voice (truth/events.build.mjs). Run it again whenever events.json is rebuilt.
import fs from "node:fs";
import path from "node:path";

const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, "../..");
const E = JSON.parse(fs.readFileSync(path.join(ROOT, "src/events.json"), "utf8"));
const FPS = E.meta.fps;

/** Who makes each shot. The teams as the director named them; `note` where a shot has two parents. */
const OWNER = {
  "S00.1": ["prologue", "black"], "S00.2": ["prologue", "the title designer's type (T44, T45) on black"], "S00.3": ["prologue", "the type stays; the pool of light under it is Shot K's framing at night, kerbA's last image of S11"], "S00.4": ["prologue", "the pool alone; it must match kerb's Shot K at the cut"],
  "S01.2": ["kerb"], "S01.3": ["kerbA", "the photograph is kerbA's to 15.0; from the drift-in the take is bookA's (bA_kerb), and the hand-over inside it is bookA's"],
  "S02.1": ["bookA"], "S02.2b": ["bookA"], "S02.2c": ["bookA"],
  "S02.3": ["bookB"], "S02.4": ["bookB"], "S02.5": ["bookB"], "S02.6": ["bookB"],
  "S02.7a": ["bookC"], "S02.7b": ["bookC"], "S02.7c": ["bookC"], "S02.8": ["credits"],
  "S03.1": ["credits"], "S03.2": ["credits"], "S03.3": ["credits"], "S03.4": ["editor", "src/scenes/ed_rewind.js: the frames are the book's S02 and the hand-over, read backwards; no type over it after 107.5"],
  "S04.1": ["kerb"], "S04.2": ["kerbA", "the lift ends in the lot unit's crane position: the two agree the last frame"],
  "S04.3": ["lot"], "S04.4": ["lot"], "S04.5": ["lot", "the rule is the title designer's type over it"],
  "S05.1": ["bookB"], "S05.2": ["lot"], "S05.3": ["lot"], "S05.4": ["lot"], "S05.5": ["lot"], "S05.6": ["lot"], "S06.1": ["lot"], "S06.2": ["lot", "hands over to the river as the lights let go"],
  "S07.1": ["bookB"], "S07.7": ["kerb"], "S08.1": ["bookB"],
  "S10.1": ["bookB"], "S10.2": ["bookC"], "S10.3": ["bookC"], "S10.4": ["bookC"], "S10.5": ["bookC"],
  "S11.1": ["credits", "black"], "S11.2": ["credits"], "S11.3": ["credits"], "S11.4": ["credits"], "S11.5": ["kerb"], "S11.6": ["kerbA"],
};
const owner = s => OWNER[s.id] ?? (/^S0[6-9]/.test(s.id) ? ["river"] : s.id === "S12.1" ? ["kerbA", "the pool carried over from S11.6 without a cut"] : /^S12/.test(s.id) ? ["app"] : /^S13/.test(s.id) ? ["credits"] : (() => { throw new Error("cutlist.mjs: no owner for " + s.id); })());

const tc = t => { const f = Math.round(t * FPS), m = Math.floor(f / FPS / 60), s = Math.floor(f / FPS) % 60, ff = f % FPS; return `${m}:${String(s).padStart(2, "0")}:${String(ff).padStart(2, "0")}`; };
const sec = t => (Math.round(t * 1000) / 1000).toFixed(3).replace(/0{1,2}$/, "");
const sentences = E.narration.flatMap(l => l.sentences.map(s => ({ ...s, line: l.id })));

// A shot's picture holds until the next begins (the script leaves two short gaps), so the lines tile the film;
// one shot overlaps the one before it (the shadow enters while the camera is still pushing in).
const shots = E.shots.map((s, i) => { const next = E.shots[i + 1]; const end = next && next.t0 > s.t1 + 1e-9 ? next.t0 : s.t1; return { ...s, end, held: end > s.t1 + 1e-9 ? s.t1 : null, overlap: next && next.t0 < s.t1 - 1e-9 ? next.t0 : null }; });
const spokenOver = s => {
  const lo = s.t0, hi = s.overlap ?? s.end;
  return sentences.filter(x => x.t1 > lo + 1e-9 && x.t0 < hi - 1e-9).map(x => {
    const head = x.t0 < lo - 1e-9, tail = x.t1 > hi + 1e-9;
    return `${head ? "(…) " : ""}${x.text}${tail ? " (…)" : ""} [${x.id} ${sec(x.t0)}]`;
  });
};
const arrive = { start: "start", cut: "CUT", "cut?": "CUT", continuous: "–" };
const rows = shots.map(s => { const [team, note] = owner(s), said = spokenOver(s);
  const cam = s.camera ? ` **Camera:** ${s.camera.position.split(":")[0].split(" (")[0].split(". ")[0]}; ${s.camera.move}${s.camera.approach ? ` (${s.camera.approach})` : ""}.` : "";
  const what = s.what + cam + (s.script ? ` *(moved in the edit: script ${["t0", "t1"].filter(k => s.script[k] !== undefined).map(k => (k === "t0" ? "from " : "to ") + s.script[k]).join(", ")})*` : "") + (s.held ? ` *(the item ends at ${sec(s.held)}; the picture holds)*` : "") + (s.overlap ? ` *(the next shot begins inside it, at ${sec(s.overlap)})*` : "") + (note && note !== "black" ? ` *(${note})*` : "");
  return `| ${s.id} | ${arrive[s.in]} | ${sec(s.t0)} | ${sec(s.end)} | ${sec(s.end - s.t0)} | ${tc(s.t0)} | ${Math.round(s.t0 * FPS)}–${Math.round(s.end * FPS) - 1} | ${team} | ${what} | ${said.length ? said.join(" / ") : "*no voice*"} |`; });

// Takes: the film between hard cuts, which is what the eye counts as a shot.
const cuts = shots.filter(s => s.in !== "continuous");
const takes = cuts.map((s, i) => ({ from: s.id, t0: s.t0, t1: cuts[i + 1]?.t0 ?? E.meta.seconds, items: shots.filter(x => x.t0 >= s.t0 - 1e-9 && x.t0 < (cuts[i + 1]?.t0 ?? Infinity) - 1e-9).length }));
const len = takes.map(t => t.t1 - t.t0), mean = len.reduce((a, b) => a + b) / len.length, sd = Math.sqrt(len.reduce((a, b) => a + (b - mean) ** 2, 0) / len.length);
const longest = [...takes].sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0)).slice(0, 5);
const teamSeconds = {}; for (const s of shots) { const t = owner(s)[0]; teamSeconds[t] = (teamSeconds[t] ?? 0) + (s.overlap ?? s.end) - s.t0; }
const voiced = sentences.reduce((a, s) => a + s.t1 - s.t0, 0);

const md = `# The cut list

Written by \`src/edit/cutlist.mjs\` from \`src/events.json\`; do not edit. One line per shot of the film (the script's numbered
visual items), in order. Times are film seconds; every boundary is on a frame at 24 a second. The edit is locked to the
recorded voice: where a boundary followed a word, the line says what the script had. What moved and why is in
\`src/events.changes.md\`; the camera of S04 to S09 (ruling 32) is in \`src/edit/EDIT_NOTES.md\`, Round 3 shot plan.

${E.meta.seconds} s, ${E.meta.frames} frames, ${E.meta.bars} bars of ${E.meta.bar_seconds} s. ${shots.length} shots in ${takes.length} takes (the film between hard cuts). The voice sounds for ${voiced.toFixed(1)} s (${(voiced / E.meta.seconds * 100).toFixed(1)}%).
Screen time by team: ${Object.entries(teamSeconds).map(([t, s]) => `${t} ${s.toFixed(1)} s`).join(", ")}.

Teams (the files of \`src/timeline.d/\`): **kerb** Shot K's four uses. **kerbA** the photographed kerb around them: the opening,
the lift, the night. **bookA** the hand-over and the drawn wide shots of S02. **bookB** the drawn objects and their night
reuses in S05, S07, S08, and the keys of S10. **bookC** the door, the rain, the years, and the hundred endings of S10.
**lot** the hundred curbs from the crane position, S04 to the step back of S06 (ruling 32). **river** the travelled river,
S06 to S09. **credits** the end card, the Holmes sentence, the title, S12. **editor** the rewind.

In: CUT is a hard cut into the shot; – is continuous with the shot before. In the narration column, [id start] is the
sentence and the second its first sample falls on; (…) marks a sentence that runs across the boundary.

${E.sequences.map(q => `## ${q.id}. ${q.title} (${sec(q.t0)} to ${sec(q.t1)}, ${q.seconds} s, bars ${q.bar0} to ${q.bar1})

| Shot | In | Start | End | Seconds | Timecode | Frames | Team | Picture | Narration over it |
|---|---|---|---|---|---|---|---|---|---|
${rows.filter((_, i) => shots[i].seq === q.id).join("\n")}`).join("\n\n")}

## The takes

${takes.length} takes. Shortest ${Math.min(...len).toFixed(2)} s, longest ${Math.max(...len).toFixed(2)} s (${(Math.max(...len) / Math.min(...len)).toFixed(0)} times the shortest), mean ${mean.toFixed(1)} s, coefficient of variation ${(sd / mean).toFixed(2)}.
The five longest: ${longest.map(t => `${t.from} ${sec(t.t0)} to ${sec(t.t1)} (${(t.t1 - t.t0).toFixed(1)} s, ${t.items} items)`).join("; ")}.

| Take from | Start | End | Seconds | Items |
|---|---|---|---|---|
${takes.map(t => `| ${t.from} | ${sec(t.t0)} | ${sec(t.t1)} | ${sec(t.t1 - t.t0)} | ${t.items} |`).join("\n")}

## Open at the lock

${E.lock.warnings.map((w, i) => `${i + 1}. **${w.id}.** ${w.what}. Needs: ${w.ask}.`).join("\n")}
`;

const target = path.join(HERE, "cutlist.md");
if (process.argv.includes("--check")) { const same = fs.existsSync(target) && fs.readFileSync(target, "utf8") === md; console.log(same ? "cutlist.md is current." : "cutlist.md is STALE: run node src/edit/cutlist.mjs"); process.exit(same ? 0 : 1); }
fs.writeFileSync(target, md);
console.log(`cutlist.mjs: ${shots.length} shots, ${takes.length} takes. Wrote ${target}`);
