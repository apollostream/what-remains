// check.mjs : the river against the truth module.  node src/river/check.mjs [--stills DIR]
//   1. state: counts lit by kind at each stage, every lit light inside its strand and inside the frame, the blue
//      edge, the light of the frame as the share of worlds lit, the counter, the exposure.
//   2. with --stills DIR: finds the blue|orange boundary in rendered frames named river_t<seconds>.png (made by
//      tools/still.cjs --scene river --t ... --opts '{"type":false}') and compares it with state(t).blueEdge.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { makeRiver, LP, DECISION_GAIN, FUNNEL } from './state.js';
import { LIGHTS, LAMPS, YOU_LAMP, COUNT, LIT, STRAND_X, BLUE_EDGE_X, EXPOSURE, COUNTERS, levelX } from '../../truth/lights.mjs';
const events = JSON.parse(fs.readFileSync(new URL('../events.json', import.meta.url)));
const R = makeRiver(events), out = new Float32Array(R.N * 8), fails = []; let n = 0;
const ok = (c, what) => { n++; if (!c) fails.push(what); };
// Round 3 re-lock (editor): the dark after the door lost four bars, so the times after the third gate are read from
// src/events.json and are no longer written here (they were 341.4, 356, 372, 400 and 374, 389).
const PIC = Object.fromEntries(events.picture.map(e => [e.id, e]));
const T_DOOR = PIC['level-3'].t0 - 0.6, T_DARK = PIC['level-3'].t1 + 1, T_LOCKED = PIC['exposure-opens'].t0 - 1, T_OPEN = PIC['exposure-opens'].t1 + 6;
const T_SETTLED = events.sequences.find(q => q.id === 'S09').t0 - 1.5;   // the dark, framed and at rest, as 356 was before the trim
const HOLD = [[170, 0, 0], [180, 1, 0], [213, 1, 0], [229, 1, 1], [252, 1, 1], [264, 2, 1], [299, 2, 2], [330, 2, 2], [T_DOOR, 3, 2], [T_DARK, 3, 3], [T_LOCKED, 3, 3], [T_OPEN, 3, 3]];   // t, gates passed, levelled to (341.4, not 338: until 341 a few lights still tick against the steel, and are counted)
const WANDER = 24;                                  // a strand boundary's mean place is exact; the current moves every light up to 14 px, and a kind's own way of moving up to 9 more inside its strand
for (const [t, s, lv] of HOLD) {
  const st = R.lights(t, out), c = [0, 0, 0, 0], v = st.view; let inside = true, frame = true;
  for (let i = 0; i < R.N; i++) { const L = out[i * 8 + 2], x = out[i * 8], y = out[i * 8 + 1], k = LIGHTS.kind[i]; if (L < 0.5) continue; c[k]++;
    if (lv >= 1 && t !== 252 && t !== 330 && t !== 264 && t !== T_DOOR && !(x >= st.edges[k] - WANDER && x <= st.edges[k + 1] + WANDER)) inside = false;
    if (v.descent === 0 && !(y >= v.farY - 1 && y <= v.nearY + 1 && x >= -4 && x <= 1924)) frame = false; }
  ok(JSON.stringify(c) === JSON.stringify(COUNT[s]), `t ${t}: lit by kind ${c} should be ${COUNT[s]}`);
  ok(st.lit === LIT[s], `t ${t}: lit ${st.lit} should be ${LIT[s]}`);
  ok(Math.abs(st.lightSum - LIT[s] / R.N) < 1e-6 && Math.abs(st.lightSum - EXPOSURE.light[s]) < 0.5 / R.N, `t ${t}: light ${st.lightSum} should be ${LIT[s] / R.N} (exact ${EXPOSURE.light[s]})`);
  ok(Math.abs(st.blueEdge - BLUE_EDGE_X[lv]) < 1e-6 && st.edges.every((e, j) => Math.abs(e - STRAND_X[lv][j]) < 1e-6), `t ${t}: blue edge ${st.blueEdge} should be ${BLUE_EDGE_X[lv]}`);
  ok(inside, `t ${t}: a lit light stands outside its strand`); ok(frame, `t ${t}: a lit light is outside the frame`);
}
ok(R.state(170).counter === COUNTERS[1] && R.state(180).counter === COUNTERS[2] && R.state(229).counter === COUNTERS[3] && R.state(264).counter === COUNTERS[4] && R.state(T_DARK).counter === COUNTERS[5], 'the counter strings');
ok(R.state(T_LOCKED).exposure === 1 && Math.abs(R.state(PIC['exposure-opens'].t1).exposure - EXPOSURE.gain) < 1e-9, `exposure 1 until ${PIC['exposure-opens'].t0}, 18.31 at ${PIC['exposure-opens'].t1}`);
{ const v = R.state(PIC['exposure-opens'].t1).view, hz = 402 - 402 * Math.tan(v.theta) / Math.tan(Math.atan(24.89 / 70 * 804 / 1920));   // where the horizon falls in the frame
  ok(Math.abs(hz - 268) < 0.5, `low view: horizon at y ${hz.toFixed(1)}, should be 268 (the upper third)`); }
// the current moves lights about; it must not move the reading. Every lit light within WANDER of its place in the
// truth module (levelX), and the lights next to the blue edge displaced by under 2 px on average.
for (const [t, lvl] of [[229, 1], [290, 2], [299, 2], [T_DARK, 3], [T_LOCKED, 3]]) {
  R.lights(t, out); let far = 0, s = 0, n = 0;
  for (let i = 0; i < R.N; i++) { if (out[i * 8 + 2] < 0.5) continue; const d = out[i * 8] - levelX(i, lvl); far = Math.max(far, Math.abs(d)); if (Math.abs(levelX(i, lvl) - BLUE_EDGE_X[lvl]) < 60) { s += d; n++; } }
  ok(far <= WANDER && Math.abs(s / n) <= 2, `t ${t}: lights against their true places: farthest ${far.toFixed(1)} px, mean beside the blue edge ${(s / n).toFixed(2)} px over ${n} lights`);
}
// the water is not pulled apart upstream of a gate: a light moves across the valley only within FUNNEL px of where
// it passes or stops (the stopped lie in a drift up to DRIFT px deep against the face); above that every lit light is
// still in its levelled place (within the current's wander). And no lit light is ever below a face it does not pass.
const DRIFT = 60;
for (const [t, g] of [[253, 2], [255.5, 2], [257, 2], [258.5, 2], [331, 3], [333, 3], [334.5, 3]]) {
  R.lights(t, out); let far = 0, wrong = 0;
  for (let i = 0; i < R.N; i++) { if (out[i * 8 + 2] < 0.5) continue; const x = out[i * 8], y = out[i * 8 + 1];
    if (y < R.GATE_Y[g] - FUNNEL - DRIFT) far = Math.max(far, Math.abs(x - levelX(i, g - 1)));
    if (LIGHTS.gates[i] < g && y > R.GATE_Y[g]) wrong++; }
  ok(far <= WANDER && wrong === 0, `t ${t}: upstream of gate ${g} beyond ${FUNNEL + DRIFT} px a light is ${far.toFixed(1)} px from its place; ${wrong} lit lights below a face they do not pass`);
}
// the camera travels one way, downstream (script rule 7), and has stopped by camera-stops; each gate stands in frame from the frame it is cut to; the pack is framed whole with dark water above and below it in every hold
{ let back = 0, last = -1e9; for (let t = R.ev.run.t0; t < R.ev.open.t0; t += 1 / 24) { const cy = R.state(t).view.cy; if (cy < last - 1e-6) back++; last = cy; }
  ok(back === 0, `the overhead camera travels upstream on ${back} frames`);
  ok(Math.abs(R.state(R.ev.stop).view.cy - R.state(R.ev.open.t0).view.cy) < 1e-6, 'the camera has not stopped by camera-stops');
  for (const g of [2, 3]) { const s = R.state(R.ev.view[g].t0); ok(R.GATE_Y[g] - s.view.top < 790, `gate ${g} is not in frame at ${R.ev.view[g].t0}: its face is at y ${(R.GATE_Y[g] - s.view.top).toFixed(0)}`); }
  for (const t of [229, 290, 299, T_SETTLED, T_LOCKED]) { const s = R.state(t), a = s.packTop - s.view.top, b = s.view.bottom - s.packTop - LP; ok(Math.abs(a - b) < 12 && a > 60, `t ${t}: the pack is not centred: ${a.toFixed(0)} px of water above it, ${b.toFixed(0)} below`); } }
// the counter reaches 546 on the frame the door's contact ends (events.json T16), and no lit light is one that will stop (the lights that tick against the steel are four of the thread)
ok(R.state(R.ev.contact[3].t1).counter === COUNTERS[5] && R.state(R.ev.contact[2].t1).counter === COUNTERS[4], `the counter at the end of each contact: ${R.state(R.ev.contact[2].t1).counter}; ${R.state(R.ev.contact[3].t1).counter}`);
let mono = true, prev = 1e9; for (let t = 128; t < 376; t += 0.25) { const L = R.lights(t, out).lightSum; if (L > prev + 1e-9 && Math.abs(t - R.ev.pulse - 0.5) > 1.5) mono = false; prev = L; }   // (times from events.json: the edit moves them)
ok(mono, `the light of the frame never rises before the exposure opens (the blue pulse at ${R.ev.pulse} apart)`);
{ const T_PEAK = PIC['bloom-peak'].t ?? PIC['bloom-peak'].t0, T_WHITE = events.sequences.find(q => q.id === 'S09').t1 - 0.5, at = t => R.lights(t, out).lightSum, lot = at(T_OPEN);   // read from events.json: they were 422.5, 432 and 400
  ok(Math.abs(at(T_WHITE) / lot - 2) < 0.01, `the white water holds at twice the lot's light (${(at(T_WHITE) / lot).toFixed(3)})`);
  ok(at(T_PEAK) / lot > 2.02 && at(T_PEAK) / lot < 3.05 && at(T_PEAK + 2) / lot < 2.02, `the bloom peaks over 2 and under 3 times the lot and is gone two seconds later (${(at(T_PEAK) / lot).toFixed(3)} at ${T_PEAK})`); }
for (const [dt, want] of [[0.1, 'LIGHTS LIT 149 OF 400'], [0.7, 'LIGHTS LIT 2,384 OF 6,400']]) { const t = R.ev.counterRuns.t0 + dt; ok(R.state(t).counter === want, `counter at ${t}: ${R.state(t).counter}`); }   // 0.1 and 0.7 s into the counter's run, wherever the edit puts it
// round three, revised (dailies notes)
{ const y = R.ev.you, a = t => R.state(t).you.a, s = R.state((y.t0 + y.t1) / 2).you, L = LAMPS[YOU_LAMP], F = 1 / 24;
  // the thin frame round your kerb (S04.3): drawn inside the event's window and nowhere else, on your kerb's cell, which is the cell the lift rose from
  ok(a(y.t0 - F) === 0 && a(y.t0) > 0 && a(y.t0 + 6 * F) > 0.99 && a((y.t0 + y.t1) / 2) === 1 && a(y.t1 - F) > 0 && a(y.t1) === 0 && a(y.t1 + 1) === 0 && a(130) === 0 && a(180) === 0, `the frame round your kerb is not drawn exactly inside ${y.t0} to ${y.t1}`);
  const lf = R.liftFrame(R.ev.lift.t0), v = R.state((y.t0 + y.t1) / 2).view;
  ok(s.lamp === YOU_LAMP && s.x === L.x && s.y === L.y && L.kind === 0 && L.lit === 1 && lf.lamp === YOU_LAMP && Math.abs(lf.cx - L.cx) < 1e-6 && Math.abs(lf.cy - L.cy) < 1e-6 && v.zoom === 1, 'the framed cell is not your kerb (a blue lamp the price leaves lit), the cell the lift rose from, seen with the whole lot in frame'); }
// the paper weir stands above the counter's line (baseline 756, cap about 739) from the frame it is cut to until the water meets it, so no type lies on lit paper; the water still only ever approaches it
{ let worst = 0, back = 0, last = -1e9; for (let t = R.ev.view[2].t0; t <= R.ev.contact[2].t0 + 1e-9; t += 1 / 24) { const s = R.state(t), foot = R.GATE_Y[2] + s.gates[0].deep - s.view.top; worst = Math.max(worst, foot); if (s.packTop < last - 1e-9) back++; last = s.packTop; }
  ok(worst <= 724 && back === 0, `the paper weir's foot is at y ${worst.toFixed(0)} while the counter stands (must be 724 or above it in the frame)`); }
// the one exposure change never falls or stalls: after its first half second and before its last its rate stays between 0.12 and 0.45 stops a second (state.js OPEN_RATE: paced so the displayed rise is even), and its ends are exact
{ const o = R.ev.open, st = t => Math.log2(R.state(t).exposure), rates = []; let mono = true; for (let t = o.t0; t < o.t1 - 1e-9; t += 0.5) { if (st(t + 0.5) < st(t)) mono = false; if (t >= o.t0 + 1 && t + 0.5 <= o.t1 - 1) rates.push((st(t + 0.5) - st(t)) / 0.5); }
  ok(mono && Math.min(...rates) > 0.12 && Math.max(...rates) < 0.45 && st(o.t0) === 0 && Math.abs(st(o.t1) - EXPOSURE.stops) < 1e-9, `the exposure opens at ${Math.min(...rates).toFixed(3)} to ${Math.max(...rates).toFixed(3)} stops a second`); }
// at the strike the counter agrees with the picture on any paused frame: it counts the lamps that still give half their light or more
{ let bad = 0; for (let t = R.ev.strike.t0 - 0.25; t <= R.ev.strike.t1 + 0.25; t += 1 / 24) { R.lights(t, out); let lit = 0; for (const l of LAMPS) if (out[l.lamp * 100 * 8 + 2] >= 0.5) lit++; if (R.count(t).lit !== lit) bad++; }
  ok(bad === 0 && R.count(R.ev.strike.t1).lit === 37, `the counter and the lamps disagree on ${bad} frames of the strike`); }
// the trace of warmth: nothing outside its event, whole at its middle
{ const w = R.ev.warm; ok(R.state(w.t0).warm === 0 && R.state(w.t1).warm === 0 && R.state((w.t0 + w.t1) / 2).warm === 1 && R.state(w.t0 - 5).warm === 0, 'the trace of warmth is not confined to its event'); }
console.log(fails.length ? `river check FAILED ${fails.length} of ${n}\n  ` + fails.join('\n  ') : `river check: ${n} checks passed`);

const a = process.argv.indexOf('--stills');
if (a > 0) {
  const { readPNG } = createRequire(import.meta.url)('../../tools/lib.cjs'), dir = process.argv[a + 1];
  const lin = c => Math.pow(Math.max(c - 9, 0) / 255, 2.2);
  for (const f of fs.readdirSync(dir).filter(f => /^river_t[\d.]+\.png$/.test(f)).sort()) {
    const t = parseFloat(f.slice(7)), { w, h, rgba } = readPNG(dir + '/' + f), want = R.state(t).blueEdge, k = 1920 / w;
    // The boundary lies between the rightmost blue light and the leftmost orange light: its estimate is the midpoint
    // of the two (dailies, round two: the old estimator, a sign change of smoothed blue minus red, read 4 to 7 px low
    // where only 62 sparse blue lights remain, because the rightmost of a few lights stands about one spacing inside
    // its strand). A light's core is a pixel well above the glow whose hue is plainly its kind's. The stones' column
    // is left out (a stone takes the colour of the light beside it).
    let xb = -1, xo = 1e9; const cores = [];
    for (let y = Math.round(h * 0.06); y < Math.round(h * 0.94); y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
      if (Math.abs(x * k - 288) < 12) continue;
      if (b > 150 && b > 1.5 * r) cores.push([x, 0]); else if (r > 150 && r > 1.6 * b && r > 1.25 * g) cores.push([x, 1]); }
    for (const [x, c] of cores) if (c === 0 && Math.abs(x * k - want) < 150) xb = Math.max(xb, x);
    for (const [x, c] of cores) if (c === 1 && x > xb - 30 / k) xo = Math.min(xo, x);     // (an orange core well inside the blue would be a fault of the picture, and is reported by the gap it leaves)
    const best = xb < 0 || xo > 1e8 ? null : ((xb + xo) / 2 + 0.5) * k;
    console.log(`  t ${t}: blue edge in the picture ${best === null ? 'not found' : best.toFixed(1)} (rightmost blue ${(xb * k).toFixed(0)}, leftmost orange ${(xo * k).toFixed(0)})   state ${want.toFixed(1)}   ${best !== null && Math.abs(best - want) <= 2 ? 'within 2 px' : 'OUT'}`);
  }
}
