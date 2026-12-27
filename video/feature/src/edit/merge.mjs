// merge.mjs : the editor's assembly. Merges src/timeline.d/*.json into src/timeline.json (director's ruling 20),
// adds the editor's own shots (the rewind), and refuses to write a cut that has a gap, an overlap, a slate, a
// boundary off the frame grid or a cut that is not a boundary in src/events.json.
//   node src/edit/merge.mjs            write src/timeline.json
//   node src/edit/merge.mjs --draft    also write out/render/draft3.timeline.json (src/edit/draft3.tiers.json: lower tiers for the half-size assembly)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), FPS = 24;
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const ev = rd('src/events.json');
const dir = path.join(ROOT, 'src/timeline.d');
let shots = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort())
  for (const s of rd('src/timeline.d/' + f).shots) shots.push({ ...s, _from: f });

// ---- the editor's own shots: the rewind (ruling 30). Its source is the first telling and the hand-over before it,
// 90.0 back to 15.0 (where the drift toward the car began: Shot K's own framing), so the cut at 115.0 is matched.
// Two shots of one take, so that the look can go from the drawn shots' grain to the photograph's as the picture does.
const snap = t => Math.round(t * FPS) / FPS;
shots.forEach(s => { s.start = snap(s.start); s.end = snap(s.end); });
// FINAL LOCK OF ROUND 3: nothing about the clock is typed here any more. The film's length, the rewind and its source are read from
// src/events.json (660 s; the drift toward the car 40.0, the halt 115.0, the rewind 132.0 to 140.0).
const TOTAL = ev.meta.seconds, PIC = id => ev.picture.find(p => p.id === id);
const cm = t => t + ev.meta.clock_map.steps.filter(x => t >= x.from).at(-1).add;      // a round 3 time on the film clock
const SRC1 = ev.sequences.find(q => q.id === 'S03').t0, R0 = PIC('rewind').t0, R1 = PIC('rewind').t1;
// The rewind (src/scenes/ed_rewind.js): seven seconds of the drawn telling run back (source 115.0 to 48.75, the first drawn
// frame), then one second of return through the hand-over to Shot K's own frame. Two shots of one take, split where the
// return begins, so that the look goes from the drawn shots' grain to the photograph's as the picture does.
const DRAWN0 = PIC('hand-over').t1, RETURN = 1;
const SRC = shots.filter(s => s.start >= DRAWN0 - 1e-6 && s.end <= SRC1 + 1e-6).sort((a, b) => a.start - b.start)
  .map(({ scene, start, end, offset, speed, opts }) => ({ scene, start, end, offset: offset || 0, ...(speed !== undefined ? { speed } : {}), opts: opts || {} }));
// the end card's shot runs on into S03; its S02 part ends at the sequence line
const ec = shots.find(s => s.scene === 'endcard'); SRC.push({ scene: 'endcard', start: ec.start, end: SRC1, offset: 0, opts: ec.opts || {} });
const RETIRED = SRC.filter(s => !/^(bA_|bB_|bC_|endcard$)/.test(s.scene)).map(s => s.scene);
const rewOpts = { source: SRC };
const LAND = snap(R1 - RETURN);
shots.push({ id: 'S03-rewind', scene: 'ed_rewind', start: R0, end: LAND, offset: 0, opts: { ...rewOpts, look: { grain: 0.6 } }, _from: 'editor' });
shots.push({ id: 'S03-rewind-land', scene: 'ed_rewind', start: LAND, end: R1, offset: LAND - R0, opts: rewOpts, _from: 'editor' });
shots.sort((a, b) => a.start - b.start);

// ---- checks
const bad = [];
if (RETIRED.length) bad.push('the first telling still holds retired scenes (ruling 27): ' + RETIRED.join(', '));
for (const s of shots) if (/^k[BC]_/.test(s.scene)) bad.push(`${s.id}: retired scene ${s.scene}`);
const bounds = new Set(); for (const k of ['shots', 'picture', 'text', 'sequences']) for (const e of ev[k]) { if (e.f0 !== undefined) bounds.add(e.f0); if (e.f1 !== undefined) bounds.add(e.f1); }
let at = 0;
for (const s of shots) {
  const f0 = s.start * FPS, f1 = s.end * FPS;
  if (Math.abs(f0 - Math.round(f0)) > 1e-6 || Math.abs(f1 - Math.round(f1)) > 1e-6) bad.push(`${s.id}: off the frame grid`);
  if (Math.round(f0) !== at) bad.push(`${s.id}: starts at frame ${Math.round(f0)}, the cut so far ends at ${at} (${Math.round(f0) > at ? 'gap' : 'overlap'})`);
  if (s.scene.startsWith('_')) bad.push(`${s.id}: slate or tool scene ${s.scene}`);
  if (!fs.existsSync(path.join(ROOT, 'src/scenes', s.scene + '.js'))) bad.push(`${s.id}: no scene file ${s.scene}.js`);
  s._eventCut = bounds.has(Math.round(f0));
  at = Math.round(f1);
}
if (at !== TOTAL * FPS) bad.push(`the cut ends at frame ${at}, not ${TOTAL * FPS}`);
// every hard cut of the script (events.json shots with in = cut or cut?) must be a boundary here
const mine = new Set(shots.map(s => Math.round(s.start * FPS)));
const inside = [];                                  // 'cut?' in events.json: a change the script leaves to the scene (S12.2: black to ground inside the credits scene)
for (const e of ev.shots) if (/^cut/.test(e.in) && !mine.has(e.f0)) (e.in === 'cut' ? bad : inside).push(`script cut ${e.id} at ${e.t0} (frame ${e.f0}) is not a boundary of the timeline`);
if (inside.length) console.log('Made inside a scene, not by the timeline: ' + inside.join('; '));
for (const k of ev.shot_k) { const s = shots.find(s => Math.round(s.start * FPS) === k.f0); if (!s || s.scene !== 'shotK' || Math.round(s.end * FPS) !== k.f1 || s.offset || s.opts) bad.push(`Shot K use ${k.use} is not wired at ${k.t0}`); }
const notEvent = shots.filter(s => !s._eventCut).map(s => `${s.id}@${s.start}`);
if (bad.length) { console.error('NOT WRITTEN:\n  ' + bad.join('\n  ')); process.exit(1); }

const clean = s => { const { _from, _eventCut, ...r } = s; return r; };
const head = { _: 'The master timeline: film time to shots. WRITTEN BY src/edit/merge.mjs from src/timeline.d/*.json (ruling 20); do not edit by hand. start and end in seconds (whole frames at 24 a second). A shot\'s local time is offset + speed * (film time - start). transition: {type: cut | dissolve | fade, duration}.', fps: FPS, duration: TOTAL };
const write = (f, list) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify({ ...head, shots: list }, null, 1).replace(/\n {3,}/g, ' ').replace(/\n  (?=[\]}])/g, ' ') + '\n');
write('src/timeline.json', shots.map(clean));
console.log(`src/timeline.json: ${shots.length} shots, 0 to ${TOTAL} s, no gaps, no slates. Boundaries that are look changes or team splits, not events: ${notEvent.join(', ') || 'none'}`);

if (process.argv.includes('--draft')) {
  // The half-size assembly only: fewer passes where a scene costs more than about 3 s a frame at 960 by 402.
  const tiers = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/edit/draft3.tiers.json'), 'utf8'));
  const list = shots.map(clean).map(s => { const t = tiers[s.id] || tiers[s.scene]; if (!t || typeof t === 'string') return s;
    const { subframes, scene, ...o } = t; return { ...s, ...(scene ? { scene } : {}), ...(subframes ? { subframes } : {}), opts: { ...(s.opts || {}), ...o } }; });
  write('out/render/draft3.timeline.json', list);
  console.log('out/render/draft3.timeline.json written with draft tiers for: ' + Object.keys(tiers).filter(k => k !== '_').join(', '));
}
