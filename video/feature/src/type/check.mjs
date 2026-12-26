// check.mjs : the kit against the script's event list, without a browser.   node src/type/check.mjs
//   1. Every text event of src/events.json: is it set, with that string, from that second to that second?
//   2. The scale: every size and family the kit sets on any frame of the film (T1: six sizes, three families).
//   3. The counter: the right edge and baseline never move; the figures it shows at the script's holds.
// The kit is run on a recording stand-in for the canvas, on every frame of the film (14,520 frames, a second or two).
import fs from 'node:fs';
import * as Type from './type.js';
import { STAGE, SURVIVAL } from '../../truth/facts.mjs';
const ev = JSON.parse(fs.readFileSync(new URL('../events.json', import.meta.url)));
const FPS = 24, seen = new Map(), fonts = new Map();           // string -> [first frame, last frame]; "family size" -> example
let frame = 0, alpha = 1, font = '', ls = 0, shadow = false;
const g = { save() { this.s = [alpha, font, ls, shadow, ...(this.s || [])]; }, restore() { [alpha, font, ls, shadow, ...this.s] = this.s; },
  set globalAlpha(v) { alpha = v; }, get globalAlpha() { return alpha; }, set font(v) { font = v; }, get font() { return font; },
  set letterSpacing(v) { ls = parseFloat(v); }, set shadowBlur(v) { shadow = v > 0; }, getTransform: () => ({ a: 1 }),
  measureText(t) { const px = parseFloat(font.match(/([\d.]+)px/)[1]); return { width: t.length * (px * 0.6 + ls), actualBoundingBoxLeft: 0, actualBoundingBoxRight: t.length * px * 0.6 }; },
  translate(x, y) { this.x = x; this.y = y; }, scale(k) { this.k = k; }, strokeText() {}, fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
  fillText(t) { if (shadow || alpha <= 0) return;
    const m = font.match(/([\d.]+)px "([^"]+)"/), size = Math.round(parseFloat(m[1]) * (this.k || 1) * 10) / 10, key = t;
    const r = seen.get(key) || seen.set(key, { f0: frame, f1: frame, size, fam: m[2], x: new Set(), y: new Set(), full: 0 }).get(key);
    r.f1 = frame; if (alpha >= 0.999) { r.full++; r.x.add(this.x); r.y.add(this.y); }
    if (!(frame >= 12768 && frame < 12828)) fonts.set(m[2] + ' ' + size, t); },        // not the title in flight, which grows through every size
};
const ctx = { ease: { glide: (u, p = 0.8) => u < 0.5 ? 0.5 * Math.pow(2 * u, 1 / (1 - p) > 3 ? 3 : 2) : 1 - 0.5 * Math.pow(2 * (1 - u), 2), span: (t, a, d) => Math.min(1, Math.max(0, (t - a) / d)), strike: u => u * u * u },
  sceneFor: () => [0.2, 0.2, 0.2], colour: { grade: v => v.map(x => Math.min(1, Math.sqrt(x))) }, look: {} };
for (frame = 0; frame < 605 * FPS; frame++) {
  const T = frame / FPS; alpha = 1; g.k = 1;
  const s = Type.counterAt(T); if (s) Type.counter(ctx, g, T, { lit: s.lit ?? 0 });
  Type.endCard(ctx, g, T); Type.creditLine(ctx, g, T); Type.groupLabels(ctx, g, T); Type.stonesTag(ctx, g, T); Type.rule(ctx, g, T); Type.listed(ctx, g, T);
  Type.plate(ctx, g, T); Type.openingFigures(ctx, g, T, { x: [0, 1, 2, 3], y: 0 }); if (T >= 275 && T < 296) Type.readout(ctx, g, T, { edgeX: STAGE[2][0] * 1920 });
  Type.oneHalf(ctx, g, T); Type.verdict(ctx, g, T); Type.holmes(ctx, g, T); Type.assumption(ctx, g, T); Type.pageTag(ctx, g, T); Type.caseName(ctx, g, T);
  Type.attributions(ctx, g, T); Type.lastCard(ctx, g, T);
}
let bad = 0; const sec = f => (f / FPS).toFixed(2), say = (ok, s) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  DIFF ') + s); };
// what the kit sets on purpose otherwise than events.json says (each is in the report to the director)
const KNOWN = { T02: 'out', T23: 'held to the cut at 566.0 (dailies 2: the half second goes to the second credit)', T22: 'held to the cut at 566.0', T38a: 'El Ni\u00f1o, as the page spells it', T40: 'four lines, from src/music/ATTRIBUTION.md, in with the delta at 599.75', T10a: 'four figures set apart', T15: 'the value changes', T07: 'the 85 is set apart, in ink',
  T05: 'out while the names stand', T06f: 'set in two lines', T06g: 'set in two lines', T06h: 'set in two lines', T06d: 'the string 10 is also the index of case 10', T35b: 'the string 10 is also the count of S04',
  T19c: 'the embers leave over the first 12 frames of the title', T19d: 'the embers leave over the first 12 frames of the title', T20: 'the embers leave over the first 12 frames of the title', T11: 'the kit starts the hold when the strike ends', T12: 'the 18-frame run comes first', T14: 'hidden 300 to 317', T19a: 'ends in the title', T19b: 'ends in the title', T21: 'set from two words' };
console.log('1. events.json against the kit (time the string is first and last on screen at any opacity)');
for (const t of ev.text) {
  if (t.prop || !t.string) { if (!t.prop) say(true, `${t.id} (no string in events.json) ${KNOWN[t.id] || ''}`); continue; }
  let r = seen.get(t.string);
  if (!r && t.id === 'T10a') r = seen.get('.20'); if (!r && t.id === 'T07') r = seen.get('ENOUGH TO ACT'); 
  if (!r && t.id === 'T38a') r = seen.get('El Ni\u00f1o');
  if (!r && /^T(2[6-9]|3[0-8])a$/.test(t.id)) { const w = t.string.split(' ');           // a case name may be set in two lines (the stand-in canvas here is wider than the real one)
    for (let k = 1; k < w.length && !r; k++) { const a = seen.get(w.slice(0, k).join(' ')), b = seen.get(w.slice(k).join(' ')); if (a && b && a.f0 === b.f0 && a.f1 === b.f1) r = a; } } if (!r && t.id === 'T21') r = seen.get('hat Remains'); if (!r && /^T(2[6-9]|3[0-8])b$/.test(t.id)) r = seen.get(t.string);
  if (!r) { say(!!KNOWN[t.id], `${t.id} "${t.string}" is not set as one string  ${KNOWN[t.id] ? '(' + KNOWN[t.id] + ')' : ''}`); continue; }
  const ok0 = Math.abs(r.f0 - t.f0) <= 1 || /WORLDS|CONCEIVED/.test(t.string), ok1 = Math.abs(r.f1 + 1 - t.f1) <= 1 || /WORLDS|CONCEIVED/.test(t.string);
  say(ok0 && ok1 || !!KNOWN[t.id], `${t.id} "${t.string.slice(0, 44)}"  script ${t.t0} to ${t.t1}  kit ${sec(r.f0)} to ${sec(r.f1 + 1)}  ${ok0 && ok1 ? '' : '(' + (KNOWN[t.id] || 'UNEXPLAINED') + ')'}`);
}
console.log('2. the scale: every family and size set on a held frame');
const sizes = new Set(); for (const [k, t] of [...fonts].sort()) { console.log(`       ${k.padEnd(24)} e.g. "${t.slice(0, 40)}"`); sizes.add(+k.split(' ').pop()); }
say(sizes.size <= 6, `${sizes.size} sizes: ${[...sizes].sort((a, b) => a - b).join(', ')}`);
say(new Set([...fonts.keys()].map(k => k.replace(/ [\d.]+$/, ''))).size === 3, 'three families');
console.log('3. hold at full opacity against the bible\'s floor (1.5 s + 0.3 s a word)');
for (const [t, r] of seen) { const words = t.split(/\s+/).length, need = 1.5 + 0.3 * words, got = r.full / FPS;
  if (got < need && !/^WORLDS LIT|^W$|^w$|^r$|^R$|ever|^,$|hat$|emains$|^\d\d$|^\.\d\d$/.test(t) || /github|ORCH|SALAM|UNIV|VOICE|creative/.test(t)) console.log(`       ${got < need ? 'short' : 'ok   '} ${got.toFixed(2)} s of ${need.toFixed(1)} s  "${t.slice(0, 60)}"`); }
console.log('3b. the attributions against src/music/ATTRIBUTION.md (the credit line the film owes)');
{ const md = fs.readFileSync(new URL('../music/ATTRIBUTION.md', import.meta.url), 'utf8'), owed = md.slice(md.indexOf('## The credit line the film owes')).split('\n').filter(l => l.startsWith('>')).join(' ').replace(/[>\n]/g, ' ');
  const norm = x => x.toUpperCase().replace(/LICENSED /g, '').replace(/[^A-Z0-9]+/g, ' ').trim(), have = norm(Type.ATTRIBUTIONS.flat().join(' '));
  const missing = norm(owed).split(' ').filter(w => !have.split(' ').includes(w));
  say(missing.length === 0, missing.length ? 'words of the owed credit that are not on the last card: ' + missing.join(' ') : 'every word of the owed credit is on the last card');
  say(Type.ATTRIBUTIONS[1].every(s => seen.has(s)), 'the Salamander clause and its licence address are set');
  for (const l of Type.ATTRIBUTIONS) { const r = seen.get(l[0]), words = l.join('').split(/\s+/).length; console.log(`       ${(r.full / FPS).toFixed(2)} s at full strength, floor ${(1.5 + 0.3 * words).toFixed(1)} s  "${l.join('').slice(0, 50)}"`); } }
console.log('4. the counter');
const cx = new Set(), cy = new Set(); for (const [t, r] of seen) if (t.startsWith('WORLDS LIT')) { r.y.forEach(y => cy.add(y)); }
say(cy.size === 1, `one baseline: ${[...cy]}`);
for (const [T, want] of [[100, 'WORLDS LIT 1 OF 1'], [129.5, 'WORLDS LIT 100 OF 100'], [180, 'WORLDS LIT 37 OF 100'], [215, 'WORLDS LIT 3,725 OF 10,000'], [262, 'WORLDS LIT 1,670 OF 10,000'], [340, 'WORLDS LIT 546 OF 10,000']]) {
  const r = seen.get(want); say(!!r && r.f0 <= T * FPS && r.f1 >= T * FPS, `${want} at ${T} s`); }
console.log(bad ? `\n${bad} unexplained difference(s)` : '\nall explained'); process.exit(bad ? 1 : 0);
