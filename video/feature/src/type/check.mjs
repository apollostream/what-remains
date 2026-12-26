// check.mjs : the kit against the film's one clock, without a browser.   node src/type/check.mjs
//   1. Every text event of src/events.json: are its letters set, from that frame to that frame? A difference is a
//      time more than one frame off, or other letters. There is no list of excused events.
//   2. The clock is not copied (director's ruling 31): events.json is rewritten with every time moved by 3.25 s, the kit
//      is loaded again against that copy, and every text must move by exactly 78 frames.
//   3. The scale: every size and family the kit sets on a held frame (six sizes, three families).
//   4. Holds at full opacity against reading time. Reported, not judged: the times are the edit's.
//   5. The attributions against src/music/ATTRIBUTION.md.   6. The counter: one baseline, the script's figures.
// The kit is run on a recording stand-in for the canvas, on every frame of the film (a second or two).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STAGE } from '../../truth/facts.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), FEATURE = path.resolve(HERE, '..', '..'), FPS = 24;
const EV = JSON.parse(fs.readFileSync(path.join(FEATURE, 'src/events.json'), 'utf8'));
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');             // letters without their accents: an accent is the typesetter's (see the note printed for T38a)

// Run the kit over the whole film. Returns, for every string and for every component, the runs of frames it is on
// screen at any opacity ([first, last] inclusive), and what was set at full opacity.
function film(Type, ev, frames) {
  const seen = new Map(), comps = new Map(), fonts = new Map();
  let frame = 0, alpha = 1, font = '', ls = 0, shadow = false, comp = '';
  const note = (map, key, extra) => { let r = map.get(key); if (!r) map.set(key, r = { runs: [], full: 0, x: new Set(), y: new Set(), ...extra });
    const last = r.runs[r.runs.length - 1]; if (last && frame - last[1] <= 1) last[1] = frame; else r.runs.push([frame, frame]); return r; };
  const g = { save() { this.s = [alpha, font, ls, shadow, ...(this.s || [])]; }, restore() { [alpha, font, ls, shadow, ...this.s] = this.s; },
    set globalAlpha(v) { alpha = v; }, get globalAlpha() { return alpha; }, set font(v) { font = v; }, get font() { return font; },
    set letterSpacing(v) { ls = parseFloat(v); }, set shadowBlur(v) { shadow = v > 0; }, getTransform: () => ({ a: 1 }),
    measureText(t) { const px = parseFloat(font.match(/([\d.]+)px/)[1]); return { width: t.length * (px * 0.6 + ls), actualBoundingBoxLeft: 0, actualBoundingBoxRight: t.length * px * 0.6 }; },
    translate(x, y) { this.x = x; this.y = y; }, scale(k) { this.k = k; }, strokeText() {}, fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
    fillText(t) { if (shadow || alpha <= 0) return;
      const m = font.match(/([\d.]+)px "([^"]+)"/), size = Math.round(parseFloat(m[1]) * (this.k || 1) * 10) / 10;
      const r = note(seen, t, { size, fam: m[2] }); note(comps, comp);
      if (alpha >= 0.999) { if (r.fullAt !== frame) { r.full++; r.fullAt = frame; } r.x.add(this.x); r.y.add(this.y); }
      if (!flight(frame)) fonts.set(m[2] + ' ' + size, t); },
  };
  const T21 = ev.text.find(t => t.id === 'T21'), flight = f => f >= T21.f0 && f < T21.f0 + 61;      // the title in flight grows through every size
  const lv = ev.picture.find(p => p.id === 'level-2'), edge = T => { const u = Math.min(1, Math.max(0, (T - lv.t0) / (lv.t1 - lv.t0))); return lv.blue_edge_from + (lv.blue_edge_to - lv.blue_edge_from) * u; };
  const ctx = { ease: { glide: (u, p = 0.8) => u < 0.5 ? 0.5 * Math.pow(2 * u, 1 / (1 - p) > 3 ? 3 : 2) : 1 - 0.5 * Math.pow(2 * (1 - u), 2), span: (t, a, d) => Math.min(1, Math.max(0, (t - a) / d)), strike: u => u * u * u },
    sceneFor: () => [0.2, 0.2, 0.2], colour: { grade: v => v.map(x => Math.min(1, Math.sqrt(x))) }, look: {} };
  const call = (name, o) => { comp = name; Type[name](ctx, g, frame / FPS, o); };
  for (frame = 0; frame < frames; frame++) {
    const T = frame / FPS; alpha = 1; g.k = 1; g.s = [];
    const s = Type.counterAt(T); if (s) call('counter', { lit: s.lit ?? 0 });
    call('endCard'); call('creditLine'); call('groupLabels'); call('stonesTag'); call('rule'); call('listed'); call('plate');
    call('openingFigures', { x: [0, 1, 2, 3], y: 0 }); call('readout', { edgeX: edge(T) }); call('oneHalf'); call('verdict'); call('holmes');
    call('assumption'); call('pageTag'); call('caseName'); call('attributions'); call('lastCard');
  }
  return { seen, comps, fonts };
}
// Where the kit shows a text event: [first frame, one past the last], or a reason it cannot be found.
function shown(Type, ev, R, t) {
  const { seen, comps } = R, runs = s => (seen.get(s) || [...seen].find(([k]) => fold(k) === fold(s))?.[1])?.runs;
  const within = (rr, pad = 2) => rr && rr.filter(([a, b]) => a >= t.f0 - pad && b < t.f1 + pad);      // the runs of this event (a string such as 10 is set by more than one event)
  const range = rr => rr && rr.length ? [rr[0][0], rr[rr.length - 1][1] + 1, rr] : null;
  const all = (...parts) => { const rs = parts.map(p => range(within(runs(p)))); return rs.every(Boolean) && rs.every(r => r[0] === rs[0][0] && r[1] === rs[0][1]) ? rs[0] : null; };
  if (t.string === null) return range(within(comps.get('attributions')?.runs));             // T40: the attributions, whose words are ATTRIBUTION.md's (section 5)
  if (t.id === 'T21') { const a = within(runs('hat')), b = within(runs('hat Remains')); return a?.length && b?.length ? [a[0][0], b[b.length - 1][1] + 1] : null; }   // the title is set from the two lit words: its letters are on screen from the frame they move
  if (t.id === 'T15') return range(within(comps.get('readout')?.runs));                      // the readout: a figure that changes, T15's string is its first value
  if (t.id === 'T12') { const run = ev.picture.find(p => p.id === 'counter-runs'), r = range(within(runs(t.string))); return r && Math.abs(r[0] - (run.f1 - 1)) <= 1 ? [run.f0, r[1], r[2]] : r; }   // it runs to this figure in the frames of counter-runs
  const direct = range(within(runs(t.string))); if (direct) return direct;
  const names = Type.HOLMES && [['A fault the seller', 'knows about'], ['Accident damage,', 'covered up'], ['Something', 'else is wrong']].find(l => l.join(' ') === t.string);
  if (names) return all(...names);                                                          // a name broken by sense into two lines
  const figs = t.string.split(/\s{2,}/); if (figs.length > 1) return all(...new Set(figs));  // four figures set apart on four axes
  if (t.id === 'T07') return all('ENOUGH TO ACT', '85');                                     // the figure is set apart from its words, in ink
  return null;
}
function compare(Type, ev, R, say) {
  const covered = [], out = {};                                                             // the stretches rule 9 covers: object shots and Shot K, joined where they follow one another
  for (const s of ev.shots.filter(s => /^object|^shotK/.test(s.kind))) { const l = covered[covered.length - 1]; if (l && Math.abs(l.f1 - s.f0) <= 1) l.f1 = s.f1; else covered.push({ f0: s.f0, f1: s.f1 }); }
  for (const t of ev.text) {
    if (t.prop) { say(true, `${t.id} "${t.string}" is a prop inside the picture, not set by the kit`); continue; }
    const r = shown(Type, ev, R, t), label = `${t.id} "${(t.string ?? '(the attributions)').slice(0, 44)}"`;
    if (!r) { say(false, `${label} is not set by the kit between ${t.t0} and ${t.t1}`); continue; }
    out[t.id] = r;
    let ok = Math.abs(r[0] - t.f0) <= 1 && Math.abs(r[1] - t.f1) <= 1, why = '';
    if (r[2] && r[2].length > 1) for (let i = 1; i < r[2].length; i++) {                     // a gap: allowed only where rule 9 forbids type (an object shot or Shot K is on screen)
      const a = r[2][i - 1][1] + 1, b = r[2][i][0], c = covered.some(s => Math.abs(s.f0 - a) <= 1 && b >= s.f1 - 1 && b <= s.f1 + 13);
      if (!c) { ok = false; why += ` off screen ${(a / FPS).toFixed(2)} to ${(b / FPS).toFixed(2)} with no object shot or Shot K there;`; } }
    say(ok, `${label}  events.json ${t.t0} to ${t.t1}  kit ${(r[0] / FPS).toFixed(3)} to ${(r[1] / FPS).toFixed(3)}${why}`);
  }
  return out;
}

const Type = await import('./type.js');
let bad = 0; const say = (ok, s) => { if (!ok) bad++; if (!ok || process.argv.includes('--all')) console.log((ok ? '  ok   ' : '  DIFF ') + s); };
const R = film(Type, EV, EV.meta?.frames ?? 605 * FPS);
console.log('1. events.json against the kit: letters, first frame, last frame (one frame of tolerance; --all lists every event)');
const here = compare(Type, EV, R, say);
console.log(`     ${Object.keys(here).length} text events set by the kit, ${bad} difference(s)`);
for (const t of EV.text) if (t.string && !R.seen.has(t.string) && [...R.seen.keys()].some(k => fold(k) === fold(t.string))) console.log(`     note  ${t.id}: events.json spells "${t.string}"; the kit sets "${[...R.seen.keys()].find(k => fold(k) === fold(t.string))}" (same letters; the accent is the page's own spelling)`);

console.log('2. the clock is read, not copied: every time in events.json moved by 3.25 s, the kit loaded again');
{ const SHIFT = 3.25, DF = SHIFT * FPS, tmp = path.join(FEATURE, 'out/tmp/titles-check');
  const move = o => { if (Array.isArray(o)) return o.map(move); if (o && typeof o === 'object') { const n = {}; for (const [k, v] of Object.entries(o)) n[k] = typeof v === 'number' && /^(t|t0|t1)$/.test(k) ? v + SHIFT : typeof v === 'number' && /^(f|f0|f1)$/.test(k) ? v + DF : move(v); return n; } return o; };
  const ev2 = { ...EV, text: move(EV.text), picture: move(EV.picture), shots: move(EV.shots) };
  for (const d of ['src/type', 'src/book', 'truth']) fs.mkdirSync(path.join(tmp, d), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'src/events.json'), JSON.stringify(ev2));
  for (const f of ['src/type/type.js', 'src/book/palette.js', 'truth/facts.mjs']) fs.copyFileSync(path.join(FEATURE, f), path.join(tmp, f));
  const Type2 = await import(path.join(tmp, 'src/type/type.js') + '?' + fs.statSync(path.join(FEATURE, 'src/type/type.js')).mtimeMs), R2 = film(Type2, ev2, 605 * FPS + DF);
  let moved = 0, stuck = 0; const quiet = () => {}, there = compare(Type2, ev2, R2, quiet);
  for (const id of Object.keys(here)) { if (there[id] && there[id][0] === here[id][0] + DF && there[id][1] === here[id][1] + DF) moved++; else { stuck++; console.log(`  DIFF ${id} did not follow the clock: ${here[id].slice(0, 2)} then ${there[id]?.slice(0, 2)}`); } }
  let strings = 0; for (const [s, r] of R.seen) { const r2 = R2.seen.get(s); if (!r2 || r2.runs.length !== r.runs.length || r.runs.some(([a, b], i) => r2.runs[i][0] !== a + DF || r2.runs[i][1] !== b + DF)) { strings++; if (strings <= 8) console.log(`  DIFF "${s.slice(0, 40)}" is on screen at frames that did not move with the clock`); } }
  bad += stuck + strings;
  console.log(`     ${moved} of ${Object.keys(here).length} text events and ${R.seen.size - strings} of ${R.seen.size} strings moved by exactly ${DF} frames`); }

console.log('3. the scale: every family and size set on a held frame');
const sizes = new Set(); for (const [k, t] of [...R.fonts].sort()) { console.log(`       ${k.padEnd(24)} e.g. "${t.slice(0, 40)}"`); sizes.add(+k.split(' ').pop()); }
bad += sizes.size > 6 ? 1 : 0; console.log(`  ${sizes.size <= 6 ? 'ok  ' : 'DIFF'} ${sizes.size} sizes: ${[...sizes].sort((a, b) => a - b).join(', ')}`);
{ const fam = new Set([...R.fonts.keys()].map(k => k.replace(/ [\d.]+$/, ''))); bad += fam.size === 3 ? 0 : 1; console.log(`  ${fam.size === 3 ? 'ok  ' : 'DIFF'} ${fam.size} families`); }

console.log('4. holds at full opacity against reading time (1.5 s + 0.3 s a word). The times are the edit\'s; this is a report');
const part = /^WORLDS LIT|^W$|^w$|^r$|^R$|ever|^,$|hat$|emains$|^\d\d$|^\.\d\d$|^\d+$/;
for (const [t, r] of R.seen) { const words = t.split(/\s+/).length, need = 1.5 + 0.3 * words, got = r.full / FPS;
  if (got < need && !part.test(t)) console.log(`       short ${got.toFixed(2)} s of ${need.toFixed(1)} s  "${t.slice(0, 60)}"`); }

console.log('5. the attributions against src/music/ATTRIBUTION.md (the credit line the film owes)');
{ const md = fs.readFileSync(path.join(FEATURE, 'src/music/ATTRIBUTION.md'), 'utf8'), owed = md.slice(md.indexOf('## The credit line the film owes')).split('\n').filter(l => l.startsWith('>')).join(' ').replace(/[>\n]/g, ' ');
  const norm = x => x.toUpperCase().replace(/LICENSED /g, '').replace(/[^A-Z0-9]+/g, ' ').trim(), have = norm(Type.ATTRIBUTIONS.flat().join(' '));
  const missing = norm(owed).split(' ').filter(w => !have.split(' ').includes(w));
  say(missing.length === 0, missing.length ? 'words of the owed credit that are not on the last card: ' + missing.join(' ') : 'every word of the owed credit is on the last card');
  say(Type.ATTRIBUTIONS.flat().every(s => R.seen.has(s)), 'every clause of the attributions is set, the Salamander clause and its licence address among them');
  const all = Type.ATTRIBUTIONS.flat().join(' ').split(/\s+/).length, r = R.seen.get(Type.ATTRIBUTIONS[0][0]);
  console.log(`       ${Type.ATTRIBUTIONS.length} lines, ${all} words, ${(r.full / FPS).toFixed(2)} s at full strength; read line by line they ask ${Type.ATTRIBUTIONS.map(l => (1.5 + 0.3 * l.join('').split(/\s+/).length).toFixed(1)).join(', ')} s, read as one text ${(1.5 + 0.3 * all).toFixed(1)} s`); }

console.log('6. the counter');
{ const cy = new Set(); for (const [t, r] of R.seen) if (t.startsWith('WORLDS LIT')) r.y.forEach(y => cy.add(y));
  say(cy.size === 1, `one baseline: ${[...cy]}`);
  for (const t of EV.text.filter(t => /^WORLDS LIT/.test(t.string || ''))) { const r = R.seen.get(t.string), mid = Math.round((t.f0 + Math.min(t.f1, t.f0 + 96)) / 2);
    say(!!r && r.runs.some(([a, b]) => a <= mid && b >= mid), `${t.string} stands ${((mid - t.f0) / FPS).toFixed(1)} s into ${t.id}`); } }
console.log(bad ? `\n${bad} difference(s)` : '\nno differences'); process.exit(bad ? 1 : 0);
