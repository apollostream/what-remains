// check.mjs : the kit against the film's one clock, without a browser.   node src/type/check.mjs
//   1. Every text event of src/events.json: are its letters set, from that frame to that frame? A difference is a
//      time more than one frame off, or other letters. There is no list of excused events.
//   2. The clock is not copied (director's ruling 31): events.json is rewritten with every time moved by 3.25 s, the kit
//      is loaded again against that copy, and every text must move by exactly 78 frames.
//   3. The scale: every size and family the kit sets on a held frame (six sizes, three families).
//   4. Holds at full opacity against reading time. Reported, not judged: the times are the edit's.
//   5. The attributions against src/music/ATTRIBUTION.md.   6. The counter: one baseline, the script's figures.
//   7. The two lines of stones (src/type/stones.js, the owner's note D3-5): T07 is set by stones.js, not by the kit's
//      stonesTag; its figures stand at the two lines, whose places are computed here from truth/facts.mjs.
// The kit is run on a recording stand-in for the canvas, on every frame of the film (a second or two).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STAGE, BAR_PCT, HYP, WALK_AWAY_PCT } from '../../truth/facts.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), FEATURE = path.resolve(HERE, '..', '..'), FPS = 24;
const EV = JSON.parse(fs.readFileSync(path.join(FEATURE, 'src/events.json'), 'utf8'));
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');             // letters without their accents: an accent is the typesetter's (see the note printed for T38a)

// Run the kit over the whole film. Returns, for every string and for every component, the runs of frames it is on
// screen at any opacity ([first, last] inclusive), and what was set at full opacity.
function film(Type, ev, frames, Stones) {
  const seen = new Map(), comps = new Map(), fonts = new Map();
  let frame = 0, alpha = 1, font = '', ls = 0, shadow = false, comp = '';
  const note = (map, key, extra) => { let r = map.get(key); if (!r) map.set(key, r = { runs: [], full: 0, x: new Set(), y: new Set(), ...extra });
    const last = r.runs[r.runs.length - 1]; if (last && frame - last[1] <= 1) last[1] = frame; else r.runs.push([frame, frame]); return r; };
  const g = { save() { this.s = [alpha, font, ls, shadow, ...(this.s || [])]; }, restore() { [alpha, font, ls, shadow, ...this.s] = this.s; },
    set globalAlpha(v) { alpha = v; }, get globalAlpha() { return alpha; }, set font(v) { font = v; }, get font() { return font; },
    set letterSpacing(v) { ls = parseFloat(v); }, set shadowBlur(v) { shadow = v > 0; }, getTransform: () => ({ a: 1 }),
    measureText(t) { const px = parseFloat(font.match(/([\d.]+)px/)[1]); return { width: t.length * (px * 0.6 + ls), actualBoundingBoxLeft: 0, actualBoundingBoxRight: t.length * px * 0.6 }; },
    translate(x, y) { this.x = x; this.y = y; }, scale(k) { this.k = k; }, strokeText() {}, fillRect() {}, strokeRect() {}, beginPath() {}, rect() {}, clip() {}, createLinearGradient: () => ({ addColorStop() {} }),
    fillText(t) { if (shadow || alpha <= 0) return;
      const m = font.match(/([\d.]+)px "([^"]+)"/), size = Math.round(parseFloat(m[1]) * (this.k || 1) * 10) / 10;
      const r = note(seen, t, { size, fam: m[2] }); note(comps, comp); (r.at ||= []).push([frame, comp, this.x, this.y, alpha]);
      if (alpha >= 0.999) { if (r.fullAt !== frame) { r.full++; r.fullAt = frame; } r.x.add(this.x); r.y.add(this.y); }
      if (!flight(frame)) fonts.set(m[2] + ' ' + size, t); },
  };
  const T21 = ev.text.find(t => t.id === 'T21'), T39 = ev.text.find(t => t.id === 'T39');
  const flight = f => (f >= T21.f0 && f < T21.f0 + 61) || (f >= T39.grows.f0 && f < T39.grows.f1);      // the title in flight and the address growing pass through every size
  const ctx = { ease: { glide: (u, p = 0.8) => u < 0.5 ? 0.5 * Math.pow(2 * u, 1 / (1 - p) > 3 ? 3 : 2) : 1 - 0.5 * Math.pow(2 * (1 - u), 2), span: (t, a, d) => Math.min(1, Math.max(0, (t - a) / d)), strike: u => u * u * u },
    sceneFor: () => [0.2, 0.2, 0.2], colour: { grade: v => v.map(x => Math.min(1, Math.sqrt(x))) }, look: {} };
  const call = (name, o) => { comp = name; (Stones[name] ? Stones : Type)[name](ctx, g, frame / FPS, o); };
  for (frame = 0; frame < frames; frame++) {
    const T = frame / FPS; alpha = 1; g.k = 1; g.s = [];
    const s = Type.counterAt(T); if (s) call('counter', { lit: s.lit ?? 0 });
    call('prologue'); call('endCard'); call('creditLine'); call('groupLabels'); call('stoneTags'); call('rule'); call('listed'); call('plate'); call('thirty', { edgeX: 500 });
    call('openingFigures', { x: [0, 1, 2, 3], y: 0 }); call('readout', { edgeX: 500, share: 0.3 }); call('oneHalf'); call('strandCaptions', { x: [500, 900, 1300] }); call('verdict'); call('verdictTags', { x: [Type.GRID.stones + 16] }); call('holmes');
    call('pageCaption'); call('address'); call('inset'); for (let n = 1; n <= 13; n++) call('caseLabel', { n, x: 130 * n, y: 600 }); call('caseForward'); call('attributions');
  }
  return { seen, comps, fonts };
}
// Where the kit shows a text event: [first frame, one past the last], or a reason it cannot be found.
function shown(Type, ev, R, t) {
  const { seen, comps } = R, runs = s => (seen.get(s) || [...seen].find(([k]) => fold(k) === fold(s))?.[1])?.runs;
  const f0 = t.id === 'T46' ? Math.round(Type.CUE.caption.in * FPS + ev.text.find(e => e.id === 'T39').f0 - Type.CUE.address.in * FPS) : t.f0;      // the caption comes before the lock's word (see compare)
  const within = (rr, pad = 2) => rr && rr.filter(([a, b]) => a >= f0 - pad && b < t.f1 + pad);      // the runs of this event (a string such as 10 is set by more than one event)
  const range = rr => rr && rr.length ? [rr[0][0], rr[rr.length - 1][1] + 1, rr] : null;
  const all = (...parts) => { const rs = parts.map(p => range(within(runs(p)))); return rs.every(Boolean) && rs.every(r => r[0] === rs[0][0] && r[1] === rs[0][1]) ? rs[0] : null; };
  if (t.string === null) return range(within(comps.get('attributions')?.runs));
  if (t.id === 'T10b') return range(within(runs(Type.PLATE_CAPTION_SET)));                   // the plate's caption is set as a statement, in sentence case
  if (t.id === 'T44') return all(...Type.HOLMES);                                           // the sentence whole: the four lines of S11, in S11's place
  if (t.case) return all(...Type.PAGE_CASES[t.case - 1].lines);                             // a case: the kit prints its plain name (src/type/page.json), in two lines
  if (t.id === 'T42') return range(within(comps.get('readout')?.runs));                      // the readout again, falling             // T40: the attributions, whose words are ATTRIBUTION.md's (section 5)
  if (t.id === 'T21') { const a = within(runs('hat')), b = within(runs('hat Remains')); return a?.length && b?.length ? [a[0][0], b[b.length - 1][1] + 1] : null; }   // the title is set from the two lit words: its letters are on screen from the frame they move
  if (t.id === 'T15') return range(within(comps.get('readout')?.runs));                      // the readout: a figure that changes, T15's string is its first value
  if (t.id === 'T12') { const run = ev.picture.find(p => p.id === 'counter-runs'), r = range(within(runs(t.string))); return r && Math.abs(r[0] - (run.f1 - 1)) <= 1 ? [run.f0, r[1], r[2]] : r; }   // it runs to this figure in the frames of counter-runs
  const direct = range(within(runs(t.string))); if (direct) return direct;
  const figs = t.string.split(/\s{2,}/); if (figs.length > 1) return all(...new Set(figs));  // four figures set apart on four axes
  if (t.id === 'T07') return all(String(BAR_PCT), Stones.WORDS.walk, Stones.WORDS.keep, Stones.WORDS.buy);   // T07's cue now carries the two lines' row (src/type/stones.js; the director's ruling on D3-5): the bar on each line and the three zones. The lock's words ENOUGH TO ACT are not set on the lot any more (section 7 says so)
  return null;
}
const note = new Set();
function compare(Type, ev, R, say) {
  const out = {};
  for (const t of ev.text) {
    if (t.prop) { say(true, `${t.id} "${t.string}" is a prop inside the picture, not set by the kit`); continue; }
    const r = shown(Type, ev, R, t), label = `${t.id} "${(t.string ?? '(the attributions)').slice(0, 44)}"`;
    if (!r) { say(false, `${label} is not set by the kit between ${t.t0} and ${t.t1}`); continue; }
    out[t.id] = r;
    // Two places where the kit, on the notes of round 3's dailies, does not wait for the lock (both are reported to the editor):
    //   T22, T23: the roll comes back 20 frames into the dissolve, when the delta's names above it are going;
    //   T46: the caption comes a second before the page draws in, not on the narrator's word (the owner's first note);
    //   S13: every text leaves a second and a half before the final fade, so that the last picture is held alone (ruling 39).
    const D = Math.round((ev.text.find(e => e.id === 'T39').f0 - Type.CUE.address.in * FPS)), want0 = t.id === 'T46' ? Math.round(Type.CUE.caption.in * FPS) + D : /^T2[23]$/.test(t.id) ? Math.round(Type.ROLL_AT.in * FPS) + D : t.f0;      // (the roll comes back when the delta's names have half gone)      // D: the clock's shift, in the second run
    const want1 = t.seq === 'S13' || t.id === 'T39' ? Math.round(Type.CUE.lastCard.typeOut[1] * FPS) + D : t.f1;
    if (want0 !== t.f0 || want1 !== t.f1) note.add(`${t.id}: the lock has ${t.t0} to ${t.t1}; the kit sets it ${((want0 - D) / FPS).toFixed(3)} to ${((want1 - D) / FPS).toFixed(3)}`);
    let ok = Math.abs(r[0] - want0) <= 1 && Math.abs(r[1] - want1) <= 1, why = '';
    if (r[2] && r[2].length > 1) for (let i = 1; i < r[2].length; i++) {                     // a gap: allowed only where rule 9 forbids type (an object shot or Shot K is on screen)
      const a = r[2][i - 1][1] + 1, b = r[2][i][0], c = (t.hidden || []).some(h => Math.abs(h.f0 - a) <= 1 && Math.abs(h.f1 - b) <= 1);
      if (!c) { ok = false; why += ` off screen ${(a / FPS).toFixed(2)} to ${(b / FPS).toFixed(2)}, which events.json does not list as hidden;`; } }
    say(ok, `${label}  events.json ${t.t0} to ${t.t1}  kit ${(r[0] / FPS).toFixed(3)} to ${(r[1] / FPS).toFixed(3)}${why}`);
  }
  return out;
}

const Type = await import('./type.js'), Stones = await import('./stones.js');
let bad = 0; const say = (ok, s) => { if (!ok) bad++; if (!ok || process.argv.includes('--all')) console.log((ok ? '  ok   ' : '  DIFF ') + s); };
const R = film(Type, EV, EV.meta.frames, Stones);
console.log('1. events.json against the kit: letters, first frame, last frame (one frame of tolerance; --all lists every event)');
const here = compare(Type, EV, R, say);
console.log(`     ${Object.keys(here).length} text events set by the kit, ${bad} difference(s)`);
for (const t of EV.text) if (t.case && process.argv.includes('--all')) console.log(`     note  ${t.id}: events.json carries the page's working name "${t.string}"; the kit prints "${Type.CASES[t.case - 1]}" (src/type/page.json)`);

for (const n of note) console.log('     note  ' + n);
console.log('2. the clock is read, not copied: every time in events.json moved by 3.25 s, the kit loaded again');
{ const SHIFT = 3.25, DF = SHIFT * FPS, tmp = path.join(FEATURE, 'out/tmp/titles-check');
  const move = o => { if (Array.isArray(o)) return o.map(move); if (o && typeof o === 'object') { const n = {}; for (const [k, v] of Object.entries(o)) n[k] = typeof v === 'number' && /^(t|t0|t1)$/.test(k) ? v + SHIFT : typeof v === 'number' && /^(f|f0|f1)$/.test(k) ? v + DF : move(v); return n; } return o; };
  const ev2 = { ...EV, text: move(EV.text), picture: move(EV.picture), shots: move(EV.shots) };
  for (const d of ['src/type', 'src/book', 'truth']) fs.mkdirSync(path.join(tmp, d), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'src/events.json'), JSON.stringify(ev2));
  for (const f of ['src/type/type.js', 'src/type/stones.js', 'src/type/page.json', 'src/book/palette.js', 'truth/facts.mjs']) fs.copyFileSync(path.join(FEATURE, f), path.join(tmp, f));
  const Type2 = await import(path.join(tmp, 'src/type/type.js') + '?' + fs.statSync(path.join(FEATURE, 'src/type/type.js')).mtimeMs), Stones2 = await import(path.join(tmp, 'src/type/stones.js') + '?' + fs.statSync(path.join(FEATURE, 'src/type/stones.js')).mtimeMs), R2 = film(Type2, ev2, EV.meta.frames + DF, Stones2);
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
const part = /^(CURBS|LIGHTS) LIT|^W$|^w$|^r$|^R$|ever|^,$|hat$|emains$|^\d\d$|^\.\d\d$|^\d+$/;
for (const [t, r] of R.seen) { const words = t.split(/\s+/).length, need = 1.5 + 0.3 * words, got = r.full / FPS;
  if (got < need && !part.test(t)) console.log(`       short ${got.toFixed(2)} s of ${need.toFixed(1)} s  "${t.slice(0, 60)}"`); }

{ const T44 = EV.text.find(t => t.id === 'T44'), n1 = EV.narration[0], words = T44.string.split(/\s+/).length, full = T44.f0 / FPS + 0.5;
  console.log(`       T44, the sentence of the prologue: ${words} words, at full strength ${full.toFixed(2)} to ${Type.CUE.prologue.goes.toFixed(2)}; it asks ${(1.5 + 0.3 * words).toFixed(1)} s and has ${(n1.t0 - full).toFixed(1)} s before the narrator begins (${n1.id} at ${n1.t0}), who does not read it aloud`); }
console.log('4b. the layout of S12: the kit keeps to the right-hand column, the page to the left of it');
{ const g = { save() {}, restore() {}, measureText(t) { const px = parseFloat(this.font.match(/([\d.]+)px/)[1]); return { width: t.length * px * 0.5, actualBoundingBoxLeft: 0, actualBoundingBoxRight: t.length * px * 0.5 }; } };
  const B = Type.pageBoxes(g), P = Type.PAGE_COLUMN, hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  for (const k of ['caption', 'addressUnder', 'inset', 'insetLabel', 'addressFoot']) say(B[k][0] >= P.page && B[k][2] <= P.x1 + 1, `${k} stands in the column: x ${Math.round(B[k][0])} to ${Math.round(B[k][2])}, y ${Math.round(B[k][1])} to ${Math.round(B[k][3])}`);
  const ks = ['caption', 'addressUnder', 'inset', 'insetLabel', 'addressFoot']; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) say(!hit(B[ks[i]], B[ks[j]]), `${ks[i]} and ${ks[j]} do not touch`);
  const slide = EV.picture.find(p => p.id === 'page-slides-away'); say(Type.CUE.address.grow >= slide.t1, `the address grows (${Type.CUE.address.grow.toFixed(2)}) after the page has slid away (${slide.t1})`);
  console.log(`       the address at reading size and its rule: x ${B.address[0]} to ${B.address[2]}, y ${B.address[1]} to ${B.address[3]} (the delta's rivers begin at y 262 in app_cases.js)`); }
console.log('5. the attributions against src/music/ATTRIBUTION.md (the credit line the film owes)');
{ const md = fs.readFileSync(path.join(FEATURE, 'src/music/ATTRIBUTION.md'), 'utf8'), owed = md.slice(md.indexOf('## The credit line the film owes')).split('\n').filter(l => l.startsWith('>')).join(' ').replace(/[>\n]/g, ' ');
  const norm = x => x.toUpperCase().replace(/LICENSED /g, '').replace(/[^A-Z0-9]+/g, ' ').trim(), have = norm(Type.ATTRIBUTIONS.flat().join(' '));
  const missing = norm(owed).split(' ').filter(w => !have.split(' ').includes(w));
  say(missing.length === 0, missing.length ? 'words of the owed credit that are not on the last card: ' + missing.join(' ') : 'every word of the owed credit is on the last card');
  say(Type.ATTRIBUTIONS.flat().every(s => R.seen.has(s)), 'every clause of the attributions is set, the Salamander clause and its licence address among them');
  const all = Type.ATTRIBUTIONS.flat().join(' ').split(/\s+/).length, r = R.seen.get(Type.ATTRIBUTIONS[0][0]);
  console.log(`       ${Type.ATTRIBUTIONS.length} lines, ${all} words, ${(r.full / FPS).toFixed(2)} s at full strength; read line by line they ask ${Type.ATTRIBUTIONS.map(l => (1.5 + 0.3 * l.join('').split(/\s+/).length).toFixed(1)).join(', ')} s, read as one text ${(1.5 + 0.3 * all).toFixed(1)} s`); }

console.log('6. the counter');
{ const cy = new Set(); for (const [t, r] of R.seen) if (/^(CURBS|LIGHTS) LIT/.test(t)) r.y.forEach(y => cy.add(y));
  say(cy.size === 1, `one baseline: ${[...cy]}`);
  say(![...R.seen.keys()].some(t => /WORLD|KERB/i.test(t)), 'no string the kit sets says "world" or "kerb" (rulings 33f, 34)');
  for (const t of EV.text.filter(t => /^(CURBS|LIGHTS) LIT/.test(t.string || ''))) { const r = R.seen.get(t.string), mid = Math.round((t.f0 + Math.min(t.f1, t.f0 + 96)) / 2);
    say(!!r && r.runs.some(([a, b]) => a <= mid && b >= mid), `${t.string} stands ${((mid - t.f0) / FPS).toFixed(1)} s into ${t.id}`); } }
console.log('7. the two lines of stones (src/type/stones.js)');
{ const W = 1920, walkX = (100 - BAR_PCT) * W / 100, buyX = BAR_PCT * W / 100, T07 = EV.text.find(t => t.id === 'T07'), T18 = EV.text.find(t => t.id === 'T18');
  const act = sound => [...new Set(HYP.filter((h, i) => (i === 0) === sound).map(h => h.action.toUpperCase()))];
  say(Stones.LINES.walk === walkX && Stones.LINES.buy === buyX && walkX + buyX === W, `the lines stand at ${walkX} and ${buyX}: ${100 - BAR_PCT} and ${BAR_PCT} hundredths of the width, the same distance in from either side (stones.js has ${Stones.LINES.walk} and ${Stones.LINES.buy})`);
  say(act(false).length === 1 && act(true).length === 1 && Stones.WORDS.walk === act(false)[0] && Stones.WORDS.buy === act(true)[0] && Stones.WORDS.figure === String(BAR_PCT), `the outer zones are truth's actions: ${Stones.WORDS.walk}, ${Stones.WORDS.buy}; the figure is the bar, ${Stones.WORDS.figure}`);
  const facts = fs.readFileSync(path.join(FEATURE, 'truth/facts.mjs'), 'utf8'), pill = facts.match(/pill:\s*passes\(p\)\s*\?\s*"([^"]+)"\s*:\s*"([^"]+)"/);
  say(!!pill && Stones.WORDS.keep === pill[2].toUpperCase(), `the middle zone is the page's word for a bar not passed, as truth/facts.mjs has it: ${pill?.[2]} (passed: ${pill?.[1]})`);
  console.log(`     note  T07: the lock's string is "${T07.string}"; the film sets "${Stones.WORDS.walk}  ${BAR_PCT}   ${Stones.WORDS.keep}   ${BAR_PCT}  ${Stones.WORDS.buy}" on its cue (zones, by the director's ruling on D3-5)`);
  const mid = Math.round((T07.f0 + T07.f1) / 2), on = (s, comp) => (R.seen.get(s)?.at || []).filter(a => a[0] === mid && a[1] === comp);
  const figs = on(String(BAR_PCT), 'stoneTags').sort((a, b) => a[2] - b[2]), wk = on(Stones.WORDS.walk, 'stoneTags'), by = on(Stones.WORDS.buy, 'stoneTags'), kp = on(Stones.WORDS.keep, 'stoneTags');
  const wOf = (t, px, tr) => t.length * (px * 0.6 + tr * px) - tr * px;      // the stand-in canvas: a glyph is 0.6 em wide; the tracking after the last glyph is not ink
  say(figs.length === 2 && wk.length === 1 && by.length === 1 && kp.length === 1 && !R.seen.has('ENOUGH TO ACT'), `at ${(mid / FPS).toFixed(2)} s the bar is set twice (${figs.length}), each zone once (${wk.length}, ${kp.length}, ${by.length}); ENOUGH TO ACT is not set by the film's type`);
  if (figs.length === 2 && wk.length && by.length && kp.length) {
    const wf = wOf(String(BAR_PCT), Type.SIZE.lead, -0.02), cx = figs.map(a => a[2] + wf / 2), T = Type.SIZE.tag;
    say(Math.abs(cx[0] - walkX) <= 1 && Math.abs(cx[1] - buyX) <= 1, `the bar's figure stands centred on each line: x ${cx.map(x => x.toFixed(1)).join(' and ')} (the lines: ${walkX} and ${buyX})`);
    const wkR = wk[0][2] + wOf(Stones.WORDS.walk, T, 0.12), byL = by[0][2], kpC = kp[0][2] + wOf(Stones.WORDS.keep, T, 0.12) / 2;
    say(wkR < walkX - wf / 2 && byL > buyX + wf / 2 && Math.abs((walkX - wkR) - (byL - buyX)) <= 1.5, `${Stones.WORDS.walk} ends ${(walkX - wkR).toFixed(1)} px outside its line and ${Stones.WORDS.buy} begins ${(byL - buyX).toFixed(1)} px outside its own`);
    say(Math.abs(kpC - (walkX + buyX) / 2) <= 1 && kp[0][2] > walkX + wf && kpC + (kpC - kp[0][2]) < buyX - wf, `${Stones.WORDS.keep} stands midway between the lines (centre x ${kpC.toFixed(1)})`);
    say(wk[0][2] >= 40 && byL + wOf(Stones.WORDS.buy, T, 0.12) <= 1920 - 40, `the row keeps 40 px from the frame's sides: x ${wk[0][2]} to ${(byL + wOf(Stones.WORDS.buy, T, 0.12)).toFixed(0)}`);
    say(new Set([...figs, ...wk, ...by, ...kp].map(a => a[3])).size === 1, `one baseline for the row: y ${figs[0][3]}`);
    const cy = [...R.seen].filter(([t]) => /^CURBS LIT/.test(t)).flatMap(([, r]) => [...r.y]);
    say(cy.every(y => Math.abs(y - figs[0][3]) >= 36), `the row stands clear of the counter's baseline (${[...new Set(cy)]}), which stands under ${Stones.WORDS.buy}`); }
  const runs = s => R.seen.get(s)?.at.filter(a => a[1] === 'stoneTags').map(a => a[0]) || [];
  for (const s of [String(BAR_PCT), Stones.WORDS.walk, Stones.WORDS.keep, Stones.WORDS.buy]) { const f = runs(s); say(f.length && Math.abs(Math.min(...f) - T07.f0) <= 1 && Math.abs(Math.max(...f) + 1 - T07.f1) <= 1, `"${s}" is set from frame ${Math.min(...f)} to ${Math.max(...f) + 1}: T07 has ${T07.f0} to ${T07.f1}`); }
  // the verdict: the kit's one figure (truth's walk-away share, over the bar) with the two lines named at their feet; no figure but the bar is added
  const v = [...R.seen].filter(([, r]) => r.at.some(a => a[1] === 'verdictTags')).map(([t]) => t).sort();
  say(v.join('|') === Stones.WORDS.walk && WALK_AWAY_PCT[3] >= BAR_PCT && Math.round(STAGE[3][0] * 100) < BAR_PCT, `at the verdict only ${v.join(', ')} is set beside the kit's one figure, ${WALK_AWAY_PCT[3]} (walk away ${WALK_AWAY_PCT[3]} of ${BAR_PCT}: reached; buy ${Math.round(STAGE[3][0] * 100)} of ${BAR_PCT}: not reached)`);
  for (const s of [Stones.WORDS.walk]) { const f = R.seen.get(s).at.filter(a => a[1] === 'verdictTags').map(a => a[0]); say(Math.abs(Math.min(...f) - T18.f0) <= 1 && Math.abs(Math.max(...f) + 1 - T18.f1) <= 1, `"${s}" at the verdict is set from frame ${Math.min(...f)} to ${Math.max(...f) + 1}: T18 has ${T18.f0} to ${T18.f1}`); }
  say(Stones.LABEL.includes('TWO LINES'), `the inset's label says two lines: ${Stones.LABEL}`); }
console.log(bad ? `\n${bad} difference(s)` : '\nno differences'); process.exit(bad ? 1 : 0);
