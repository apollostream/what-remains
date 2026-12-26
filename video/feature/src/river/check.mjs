// check.mjs : the river against the truth module.  node src/river/check.mjs [--stills DIR]
//   1. state: counts lit by kind at each stage, every lit light inside its strand and inside the frame, the blue
//      edge, the light of the frame as the share of worlds lit, the counter, the exposure.
//   2. with --stills DIR: finds the blue|orange boundary in rendered frames named river_t<seconds>.png (made by
//      tools/still.cjs --scene river --t ... --opts '{"type":false}') and compares it with state(t).blueEdge.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { makeRiver, LP, DECISION_GAIN, FUNNEL } from './state.js';
import { LIGHTS, COUNT, LIT, STRAND_X, BLUE_EDGE_X, EXPOSURE, COUNTERS, levelX } from '../../truth/lights.mjs';
const events = JSON.parse(fs.readFileSync(new URL('../events.json', import.meta.url)));
const R = makeRiver(events), out = new Float32Array(R.N * 8), fails = []; let n = 0;
const ok = (c, what) => { n++; if (!c) fails.push(what); };
const HOLD = [[170, 0, 0], [180, 1, 0], [213, 1, 0], [229, 1, 1], [252, 1, 1], [264, 2, 1], [299, 2, 2], [330, 2, 2], [341.4, 3, 2], [356, 3, 3], [372, 3, 3], [400, 3, 3]];   // t, gates passed, levelled to (341.4, not 338: until 341 a few lights still tick against the steel, and are counted)
const WANDER = 24;                                  // a strand boundary's mean place is exact; the current moves every light up to 14 px, and a kind's own way of moving up to 9 more inside its strand
for (const [t, s, lv] of HOLD) {
  const st = R.lights(t, out), c = [0, 0, 0, 0], v = st.view; let inside = true, frame = true;
  for (let i = 0; i < R.N; i++) { const L = out[i * 8 + 2], x = out[i * 8], y = out[i * 8 + 1], k = LIGHTS.kind[i]; if (L < 0.5) continue; c[k]++;
    if (lv >= 1 && t !== 252 && t !== 330 && t !== 264 && t !== 341.4 && !(x >= st.edges[k] - WANDER && x <= st.edges[k + 1] + WANDER)) inside = false;
    if (v.descent === 0 && !(y >= v.farY - 1 && y <= v.nearY + 1 && x >= -4 && x <= 1924)) frame = false; }
  ok(JSON.stringify(c) === JSON.stringify(COUNT[s]), `t ${t}: lit by kind ${c} should be ${COUNT[s]}`);
  ok(st.lit === LIT[s], `t ${t}: lit ${st.lit} should be ${LIT[s]}`);
  ok(Math.abs(st.lightSum - LIT[s] / R.N) < 1e-6 && Math.abs(st.lightSum - EXPOSURE.light[s]) < 0.5 / R.N, `t ${t}: light ${st.lightSum} should be ${LIT[s] / R.N} (exact ${EXPOSURE.light[s]})`);
  ok(Math.abs(st.blueEdge - BLUE_EDGE_X[lv]) < 1e-6 && st.edges.every((e, j) => Math.abs(e - STRAND_X[lv][j]) < 1e-6), `t ${t}: blue edge ${st.blueEdge} should be ${BLUE_EDGE_X[lv]}`);
  ok(inside, `t ${t}: a lit light stands outside its strand`); ok(frame, `t ${t}: a lit light is outside the frame`);
}
ok(R.state(170).counter === COUNTERS[1] && R.state(180).counter === COUNTERS[2] && R.state(229).counter === COUNTERS[3] && R.state(264).counter === COUNTERS[4] && R.state(356).counter === COUNTERS[5], 'the counter strings');
ok(R.state(374).exposure === 1 && Math.abs(R.state(389).exposure - EXPOSURE.gain) < 1e-9, 'exposure 1 until 375, 18.31 at 389');
{ const v = R.state(389).view, hz = 402 - 402 * Math.tan(v.theta) / Math.tan(Math.atan(24.89 / 70 * 804 / 1920));   // where the horizon falls in the frame
  ok(Math.abs(hz - 268) < 0.5, `low view: horizon at y ${hz.toFixed(1)}, should be 268 (the upper third)`); }
// the current moves lights about; it must not move the reading. Every lit light within WANDER of its place in the
// truth module (levelX), and the lights next to the blue edge displaced by under 2 px on average.
for (const [t, lvl] of [[229, 1], [290, 2], [299, 2], [356, 3], [372, 3]]) {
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
  for (const t of [229, 290, 299, 356, 372]) { const s = R.state(t), a = s.packTop - s.view.top, b = s.view.bottom - s.packTop - LP; ok(Math.abs(a - b) < 12 && a > 60, `t ${t}: the pack is not centred: ${a.toFixed(0)} px of water above it, ${b.toFixed(0)} below`); } }
// the counter reaches 546 on the frame the door's contact ends (events.json T16), and no lit light is one that will stop (the lights that tick against the steel are four of the thread)
ok(R.state(R.ev.contact[3].t1).counter === COUNTERS[5] && R.state(R.ev.contact[2].t1).counter === COUNTERS[4], `the counter at the end of each contact: ${R.state(R.ev.contact[2].t1).counter}; ${R.state(R.ev.contact[3].t1).counter}`);
let mono = true, prev = 1e9; for (let t = 128; t < 376; t += 0.25) { const L = R.lights(t, out).lightSum; if (L > prev + 1e-9 && Math.abs(t - 189) > 1.5) mono = false; prev = L; }
ok(mono, 'the light of the frame never rises before the exposure opens (the blue pulse at 188.5 apart)');
{ const hold = R.lights(432, out).lightSum * 18.31 / 1, peak = R.lights(422.5, out).lightSum * 18.31;                // times the lot's light, after the exposure has opened
  ok(Math.abs(R.lights(432, out).lightSum / R.lights(400, out).lightSum - 2) < 0.01, `the white water holds at twice the lot's light (${(R.lights(432, out).lightSum / R.lights(400, out).lightSum).toFixed(3)})`);
  ok(R.lights(422.5, out).lightSum / R.lights(400, out).lightSum < 3.05 && R.lights(424.5, out).lightSum / R.lights(400, out).lightSum < 2.02, 'the bloom peaks under 3 times the lot and is gone two seconds later'); }
for (const [t, want] of [[211.6, 'WORLDS LIT 149 OF 400'], [212.2, 'WORLDS LIT 2,384 OF 6,400']]) ok(R.state(t).counter === want, `counter at ${t}: ${R.state(t).counter}`);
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
