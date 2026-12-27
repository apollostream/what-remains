// check.mjs : the river against the truth module.  node src/river/check.mjs [--stills DIR]
//   1. state: counts lit by kind at each stage, every lit light inside its strand and inside the frame, the blue
//      edge, the light of the frame as the share of worlds lit, the counter, the exposure.
//   2. with --stills DIR: finds the blue|orange boundary in rendered frames named river_t<seconds>.png (made by
//      tools/still.cjs --scene river --t ... --opts '{"type":false}') and compares it with state(t).blueEdge.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { makeRiver, buyLineAt, depthMap, LP, DECISION_GAIN, FUNNEL, MARK_Y, WALL_H, LINTEL, WANDER_X } from './state.js';
import { LIGHTS, LAMPS, YOU_LAMP, COUNT, LIT, STRAND_X, BLUE_EDGE_X, EXPOSURE, COUNTERS, GATES, STONES, levelX } from '../../truth/lights.mjs';
import { BAR, BAR_PCT, STAGE, WALK_AWAY } from '../../truth/facts.mjs';
const events = JSON.parse(fs.readFileSync(new URL('../events.json', import.meta.url)));
const R = makeRiver(events), out = new Float32Array(R.N * 8), fails = []; let n = 0;
const ok = (c, what) => { n++; if (!c) fails.push(what); };
// Round 3 re-lock (editor): the dark after the door lost four bars, so the times after the third gate are read from
// src/events.json and are no longer written here (they were 341.4, 356, 372, 400 and 374, 389).
const PIC = Object.fromEntries(events.picture.map(e => [e.id, e]));
const T_DOOR = PIC['level-3'].t0 - 0.6, T_DARK = PIC['level-3'].t1 + 1, T_LOCKED = PIC['exposure-opens'].t0 - 1, T_OPEN = PIC['exposure-opens'].t1 + 6;
const T_SETTLED = events.sequences.find(q => q.id === 'S09').t0 - 1.5;   // the dark, framed and at rest, as 356 was before the trim
// FINAL LOCK OF ROUND 3 (the editor): the film is 660 s. The sample times typed below are round 3's; cm() carries each onto the film
// clock by the clock map in src/events.json (whole bars), so every sample is the same moment of the river as before.
const cm = t => t + events.meta.clock_map.steps.filter(x => t >= x.from).at(-1).add;
const HOLD = [[cm(170), 0, 0], [cm(180), 1, 0], [events.picture.find(p => p.id === 'lights-let-go').t0 - 0.5, 1, 0], [cm(229), 1, 1], [cm(252), 1, 1], [cm(264), 2, 1], [cm(299), 2, 2], [cm(330), 2, 2], [T_DOOR, 3, 2], [T_DARK, 3, 3], [T_LOCKED, 3, 3], [T_OPEN, 3, 3]];   // t, gates passed, levelled to (341.4, not 338: until 341 a few lights still tick against the steel, and are counted)
const WANDER = 40;                                  // a strand boundary's mean place is exact; the current moves every light up to 14 px, and a kind's own way of moving up to 9 more inside its strand
for (const [t, s, lv] of HOLD) {
  const st = R.lights(t, out), c = [0, 0, 0, 0], v = st.view; let inside = true, frame = true;
  for (let i = 0; i < R.N; i++) { const L = out[i * 8 + 2], x = out[i * 8], y = out[i * 8 + 1], k = LIGHTS.kind[i]; if (L < 0.5) continue; c[k]++;
    if (lv >= 1 && t !== cm(252) && t !== cm(330) && t !== cm(264) && t !== T_DOOR && !(x >= st.edges[k] - WANDER && x <= st.edges[k + 1] + WANDER)) inside = false;
    if (!v.low && !(y >= v.farY - 1 && y <= v.nearY + 1 && x >= -4 && x <= 1924)) frame = false; }
  ok(JSON.stringify(c) === JSON.stringify(COUNT[s]), `t ${t}: lit by kind ${c} should be ${COUNT[s]}`);
  ok(st.lit === LIT[s], `t ${t}: lit ${st.lit} should be ${LIT[s]}`);
  ok(Math.abs(st.lightSum - LIT[s] / R.N) < 1e-6 && Math.abs(st.lightSum - EXPOSURE.light[s]) < 0.5 / R.N, `t ${t}: light ${st.lightSum} should be ${LIT[s] / R.N} (exact ${EXPOSURE.light[s]})`);
  const Ew = s > lv && s >= 2 ? R.NARROWS[s] : STRAND_X[lv];       // between a gate and its levelling the marked row is in the narrows
  ok(Math.abs(st.blueEdge - BLUE_EDGE_X[lv]) < 1e-6 && st.edges.every((e, j) => Math.abs(e - Ew[j]) < 1e-6), `t ${t}: blue edge ${st.blueEdge} should be ${BLUE_EDGE_X[lv]}`);
  ok(inside, `t ${t}: a lit light stands outside its strand`); ok(frame, `t ${t}: a lit light is outside the frame`);
}
ok(R.state(cm(170)).counter === COUNTERS[1] && R.state(cm(180)).counter === COUNTERS[2] && R.state(cm(229)).counter === COUNTERS[3] && R.state(cm(264)).counter === COUNTERS[4] && R.state(T_DARK).counter === COUNTERS[5], 'the counter strings');
ok(R.state(T_LOCKED).exposure === 1 && Math.abs(R.state(PIC['exposure-opens'].t1).exposure - EXPOSURE.gain) < 1e-9, `exposure 1 until ${PIC['exposure-opens'].t0}, 18.31 at ${PIC['exposure-opens'].t1}`);
{ const v = R.state(PIC['exposure-opens'].t1).view, hz = 402 - 402 * Math.tan(v.theta) / Math.tan(Math.atan(24.89 / 70 * 804 / 1920));   // where the horizon falls in the frame
  ok(Math.abs(hz - 268) < 0.5, `low view: horizon at y ${hz.toFixed(1)}, should be 268 (the upper third)`); }
// the current moves lights about; it must not move the reading. Every lit light within WANDER of its place in the
// truth module (levelX), and the lights next to the blue edge displaced by under 2 px on average.
for (const [t, lvl] of [[cm(229), 1], [cm(290), 2], [cm(299), 2], [T_DARK, 3], [T_LOCKED, 3]]) {
  R.lights(t, out); let far = 0, s = 0, n = 0;
  for (let i = 0; i < R.N; i++) { if (out[i * 8 + 2] < 0.5) continue; const d = out[i * 8] - levelX(i, lvl); far = Math.max(far, Math.abs(d)); if (Math.abs(levelX(i, lvl) - BLUE_EDGE_X[lvl]) < 60) { s += d; n++; } }
  ok(far <= WANDER && Math.abs(s / n) <= 2, `t ${t}: lights against their true places: farthest ${far.toFixed(1)} px, mean beside the blue edge ${(s / n).toFixed(2)} px over ${n} lights`);
}
// the water is not pulled apart upstream of a gate: a light moves across the valley only within FUNNEL px of where
// it passes or stops (the stopped lie in a drift up to DRIFT px deep against the face); above that every lit light is
// still in its levelled place (within the current's wander). And no lit light is ever below a face it does not pass.
const DRIFT = 60;
for (const [t, g] of [[cm(253), 2], [cm(255.5), 2], [cm(257), 2], [cm(258.5), 2], [cm(331), 3], [cm(333), 3], [cm(334.5), 3]]) {
  R.lights(t, out); let far = 0, wrong = 0;
  for (let i = 0; i < R.N; i++) { if (out[i * 8 + 2] < 0.5) continue; const x = out[i * 8], y = out[i * 8 + 1];
    if (y < R.GATE_Y[g] - FUNNEL - DRIFT) far = Math.max(far, Math.abs(x - levelX(i, g - 1)));
    if (LIGHTS.gates[i] < g && y > R.GATE_Y[g]) wrong++; }
  ok(far <= WANDER && wrong === 0, `t ${t}: upstream of gate ${g} beyond ${FUNNEL + DRIFT} px a light is ${far.toFixed(1)} px from its place; ${wrong} lit lights below a face they do not pass`);
}
// ROUND FOUR (rulings 32, 47): the travelling camera. THE MARKED NEAR ROW is frame row y = MARK_Y (670). On it, at every
// hold and through every levelling, one valley px is one design px, the bed's middle is the frame's middle, and the band
// order and widths are the truth's: checked here by projecting the bed's five edges at the marked row's place through the camera.
{ const TX = 24.89 / 70, TV = TX * 804 / 1920;
  const proj = (v, X, Y) => { const dm = depthMap(v), p = [-X - v.eye[0], -v.eye[1], dm.wz(Y) - v.eye[2]], z = p[1] * v.fwd[1] + p[2] * v.fwd[2], up = p[1] * v.up[1] + p[2] * v.up[2]; return [960 * (1 - p[0] / z / TX), 402 * (1 - up / z / TV)]; };
  const L2 = PIC['level-2'], L3 = PIC['level-3'], L1 = PIC['level-1'];
  const rows = [[L1.t1 + 1, STRAND_X[1]], [PIC['gate-2-in-view'].t0 + 1, STRAND_X[1]], [L2.t0 - 3, R.NARROWS[2]], [L2.t0, R.NARROWS[2]], [L2.t1, STRAND_X[2]], [L2.t1 + 8, STRAND_X[2]], [L3.t0, R.NARROWS[3]], [L3.t1, STRAND_X[3]], [L3.t1 + 0.9, STRAND_X[3]]];
  for (const [t, want] of rows) { const st = R.state(t), v = st.view, px = st.edges.map(e => proj(v, e, st.markY)), w = px.map(p => p[0]);
    const okRow = px.every(p => Math.abs(p[1] - MARK_Y) < 0.5), okW = want.every((x, j) => Math.abs(st.edges[j] - x) < 1e-6) && w.every((x, j) => j === 0 || Math.abs((x - w[j - 1]) - (want[j] - want[j - 1])) <= 2) && w.every((x, j) => j === 0 || x > w[j - 1]);
    ok(okRow && okW, `t ${t}: on the marked row (y ${px[0][1].toFixed(1)}) the bands are at ${w.map(x => x.toFixed(1))}, widths should be ${want.map((x, j) => j ? x - want[j - 1] : 0).slice(1)}`); }
  // through each levelling the blue edge on the marked row is the edit's: from the narrows' to the new share's, and its picture place is its valley place less the bed's middle, to 2 px
  for (const [L, a, b] of [[L2, 567, 885], [L3, 885, 217]]) { let bad = 0; for (let t = L.t0; t <= L.t1 + 1e-9; t += 0.25) { const st = R.state(t), v = st.view, e = st.level[L === L2 ? 2 : 3], p = proj(v, st.blueEdge, st.markY);
      if (Math.abs(st.blueEdge - (a + (b - a) * e)) > 0.01 || Math.abs(p[1] - MARK_Y) > 0.5 || Math.abs(p[0] - (960 + st.blueEdge - v.cx)) > 2 || Math.abs(v.markScale - 1) > 1e-9) bad++; }
    ok(bad === 0, `the blue edge on the marked row is not the edit's on ${bad} samples of the levelling at ${L.t0}`); }
  // a narrows is as wide as the lights that survive its clue, and each strand in it as wide as its surviving count (truth: GATES px)
  for (const g of [1, 2, 3]) { const Nw = R.NARROWS[g], px = GATES[g - 1].px; ok(px.every((w, k) => Nw[k + 1] - Nw[k] === w) && Nw[1] === STRAND_X[g - 1][1] && Nw[0] >= 0 && Nw[4] <= 1920, `narrows ${g}: ${Nw} should have widths ${px} with the blue edge at ${STRAND_X[g - 1][1]}`); }
  // the approach is the clock: from a gate's first sight to the end of its contact the water closes on it at one rate; it is in frame on the cut, above the pack
  for (const g of [2, 3]) { const t0 = R.ev.view[g].t0, t1 = R.ev.contact[g].t1; let worst = 0; const v0 = R.packTop(t0 + 1) - R.packTop(t0);
    for (let t = t0; t < t1 - 1; t += 0.5) worst = Math.max(worst, Math.abs(R.packTop(t + 1) - R.packTop(t) - v0));
    const s = R.state(t0), y = proj(s.view, 960, R.GATE_Y[g])[1], yh = proj(s.view, 960, s.packTop + LP)[1];
    ok(worst < 1e-6 && y > 20 && y < yh - 100, `gate ${g}: the rate of approach varies by ${worst.toFixed(3)} px/s; at first sight its foot is at y ${y.toFixed(0)} (the pack's head at ${yh.toFixed(0)})`);
    ok(Math.abs(R.packTop(R.ev.contact[g].t0) + LP + 4 - R.GATE_Y[g]) < 1e-6, `gate ${g}: the pack's head is not at the face when the contact begins`); }
  // the water only ever goes downstream and has stopped by camera-stops; the lens never looks straight down and the horizon is never in frame before the exposure opens
  let back = 0, last = -1, steep = 0, hor = 0; for (let t = R.ev.run.t0; t < R.ev.open.t0; t += 1 / 24) { const s = R.state(t), th = s.view.theta * 180 / Math.PI; if (s.packTop < last - 1e-9) back++; last = s.packTop; if (th > 40.01) steep++; if (th < 8.6) hor++; }
  ok(back === 0 && steep === 0 && hor === 0, `the water goes upstream on ${back} frames; the lens is steeper than 40 degrees on ${steep}; the horizon is in frame on ${hor}`);
  ok(Math.abs(R.packTop(R.ev.stop) - R.packTop(R.ev.open.t0)) < 1e-6 && R.state(R.ev.stop).view.fit > 0.999, 'the camera has not stopped, fitted to the pack, by camera-stops');
  // the hand-over: at the frame the lights let go, the lot's foot is level across the frame at y 470 and 1400 px wide (src/lot/geom.js headCam)
  { const v = R.state(R.ev.run.t0).view, a = proj(v, 0, 804), b = proj(v, 1920, 804); ok(Math.abs(a[1] - 470) < 3 && Math.abs(b[0] - a[0] - 1400) < 6, `the hand-over frame: the lot's foot at y ${a[1].toFixed(1)}, ${(b[0] - a[0]).toFixed(0)} px wide (should be 470 and 1400)`); }
}
// ROUND FIVE (dailies on round four): the walls have height and the camera dives on them, so what the lens sees is checked in three dimensions.
{ const TX = 24.89 / 70, TV = TX * 804 / 1920;
  const proj3 = (v, X, Y, hgt) => { const dm = depthMap(v), p = [-X - v.eye[0], hgt - v.eye[1], dm.wz(Y) - v.eye[2]], z = p[1] * v.fwd[1] + p[2] * v.fwd[2], up = p[1] * v.up[1] + p[2] * v.up[2]; return [960 * (1 - p[0] / z / TX), 402 * (1 - up / z / TV), z]; };
  // height of the line of sight from the lens to a place on the water, where it crosses a wall's plane (Infinity: the wall is behind the lens or beyond the place)
  const sightAt = (v, Y, g) => { const dm = depthMap(v), zw = dm.wz(R.GATE_Y[g]), zp = dm.wz(Y); return zw <= v.eye[2] || zw >= zp ? Infinity : v.eye[1] * (1 - (zw - v.eye[2]) / (zp - v.eye[2])); };
  const V3 = R.ev.view[3], C3 = R.ev.contact[3], C2 = R.ev.contact[2], L2 = PIC['level-2'], L3 = PIC['level-3'];
  // the door is a thing with a top: its head is inside the frame on the cut, lower at the contact, and its foot is above the pack; through the silence it only grows
  { const a = R.state(V3.t0).view, b = R.state(C3.t0).view, ta = proj3(a, 960, R.GATE_Y[3], WALL_H[1])[1], fa = proj3(a, 960, R.GATE_Y[3], 0)[1], tb = proj3(b, 960, R.GATE_Y[3], WALL_H[1])[1], fb = proj3(b, 960, R.GATE_Y[3], 0)[1];
    let grows = true, last = 0; for (let t = V3.t0; t <= C3.t0 + 1e-9; t += 0.25) { const v = R.state(t).view, hpx = proj3(v, 960, R.GATE_Y[3], 0)[1] - proj3(v, 960, R.GATE_Y[3], WALL_H[1])[1]; if (hpx < last - 1e-6) grows = false; last = hpx; }
    ok(ta > 4 && ta < 120 && fa - ta > 60 && tb > 40 && tb < 220 && fb - tb > 250 && grows, `the door: head at y ${ta.toFixed(0)}, ${(fa - ta).toFixed(0)} px tall on the cut; head at ${tb.toFixed(0)}, ${(fb - tb).toFixed(0)} px tall at the contact; grows throughout: ${grows}`); }
  // blue's loss is the frame's subject: at the contact the blue opening stands within 320 px of the frame's middle, and the lens is back on the bed's middle when the readout starts
  { const v = R.state(C3.t0).view, x = proj3(v, R.BLUE_SLIT, R.GATE_Y[3], 0)[0], v2 = R.state(L3.t0), mid = (v2.edges[0] + v2.edges[4]) / 2;
    ok(Math.abs(x - 960) < 320 && Math.abs(v2.view.cx - mid) < 40, `at the door's contact the blue opening is at x ${x.toFixed(0)}; at the readout the lens is ${(v2.view.cx - mid).toFixed(1)} px off the bed's middle`); }
  // no wall stands between the lens and the marked row while a figure is read on it, nor at any hold (over the head of the door, or through an opening's whole height)
  { let bad = []; for (const [t0, t1] of [[L2.t0 - 3, PIC['readout-out'].t], [L3.t0, R.ev.stop]]) for (let t = t0; t <= t1; t += 0.25) { const s = R.state(t), v = s.view;
      for (const g of [2, 3]) { const hgt = sightAt(v, s.markY, g); if (hgt < WALL_H[g - 2] + 2) bad.push(t); } }
    ok(bad.length === 0, `a wall stands between the lens and the marked row on ${bad.length} samples (first at ${bad[0]})`); }
  // the lens goes over each wall, never through paper or steel, and never under the water's mist floor: its height where it crosses each wall's plane
  for (const g of [2, 3]) { let hx = null; for (let t = R.ev.contact[g].t0; t < R.ev.contact[g].t1 + 30; t += 1 / 24) { const v = R.state(t).view, dm = depthMap(v); if (dm.wz(R.GATE_Y[g]) <= v.eye[2]) { hx = [t, v.eye[1]]; break; } }
    ok(hx && hx[1] > WALL_H[g - 2] + 40, `the lens crosses wall ${g} at ${hx && hx[0].toFixed(2)} s, ${hx && hx[1].toFixed(0)} px up (the wall is ${WALL_H[g - 2]})`); }
  // the dive on the paper: by the end of the contact the lens is under half its cruising height and back at the marked row's scale three seconds before the bed opens
  { const a = R.state(C2.t1).view, b = R.state(L2.t0 - 3).view; ok(a.markScale > 1.6 && a.theta * 180 / Math.PI < 12 && Math.abs(b.markScale - 1) < 1e-9, `the dive on the paper: scale on the marked row ${a.markScale.toFixed(2)} at ${C2.t1}, ${b.markScale.toFixed(3)} at ${L2.t0 - 3}`); }
  // the dim stretch is one descent: from the end of the third levelling to the stop the lens only comes down
  { let up = 0, last = 1e9; for (let t = L3.t1; t <= R.ev.stop; t += 0.5) { const th = R.state(t).view.theta; if (th > last + 1e-9) up++; last = th; } ok(up === 0, `the lens rises on ${up} samples of the dim stretch`); }
  // a light may stand off its true place across the valley only away from the marked row: within 40 px of the pack's near end none does (WANDER_X ${WANDER_X} px elsewhere)
  { const t = L2.t1 + 4, st = R.lights(t, out); let worst = 0; for (let i = 0; i < R.N; i++) { if (out[i * 8 + 2] < 0.5) continue; const dY = out[i * 8 + 1] - st.packTop; if (dY < 40) worst = Math.max(worst, Math.abs(out[i * 8] - levelX(i, 2))); }
    ok(worst <= 24 && WANDER_X <= 12, `beside the marked row a light stands ${worst.toFixed(1)} px from its place at ${t}`); }
}
// the counter reaches 546 on the frame the door's contact ends (events.json T16), and no lit light is one that will stop (the lights that tick against the steel are four of the thread)
ok(R.state(R.ev.contact[3].t1).counter === COUNTERS[5] && R.state(R.ev.contact[2].t1).counter === COUNTERS[4], `the counter at the end of each contact: ${R.state(R.ev.contact[2].t1).counter}; ${R.state(R.ev.contact[3].t1).counter}`);
let mono = true, prev = 1e9; for (let t = cm(128); t < cm(376) + 5; t += 0.25) { const L = R.lights(t, out).lightSum; if (L > prev + 1e-9 && Math.abs(t - R.ev.pulse - 0.5) > 1.5) mono = false; prev = L; }   // (times from events.json: the edit moves them)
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
// the one exposure change never falls or stalls: after its first half second and before its last its rate stays between 0.12 and 0.45 stops a second (state.js OPEN_RATE: paced so the displayed rise is even), and its ends are exact
{ const o = R.ev.open, st = t => Math.log2(R.state(t).exposure), rates = []; let mono = true; for (let t = o.t0; t < o.t1 - 1e-9; t += 0.5) { if (st(t + 0.5) < st(t)) mono = false; if (t >= o.t0 + 1 && t + 0.5 <= o.t1 - 1) rates.push((st(t + 0.5) - st(t)) / 0.5); }
  ok(mono && Math.min(...rates) > 0.12 && Math.max(...rates) < 0.45 && st(o.t0) === 0 && Math.abs(st(o.t1) - EXPOSURE.stops) < 1e-9, `the exposure opens at ${Math.min(...rates).toFixed(3)} to ${Math.max(...rates).toFixed(3)} stops a second`); }
// at the strike the counter agrees with the picture on any paused frame: it counts the lamps that still give half their light or more
{ let bad = 0; for (let t = R.ev.strike.t0 - 0.25; t <= R.ev.strike.t1 + 0.25; t += 1 / 24) { R.lights(t, out); let lit = 0; for (const l of LAMPS) if (out[l.lamp * 100 * 8 + 2] >= 0.5) lit++; if (R.count(t).lit !== lit) bad++; }
  ok(bad === 0 && R.count(R.ev.strike.t1).lit === 37, `the counter and the lamps disagree on ${bad} frames of the strike`); }
// the trace of warmth: nothing outside its event, whole at its middle
{ const w = R.ev.warm; ok(R.state(w.t0).warm === 0 && R.state(w.t1).warm === 0 && R.state((w.t0 + w.t1) / 2).warm === 1 && R.state(w.t0 - 5).warm === 0, 'the trace of warmth is not confined to its event'); }
// THE TWO LINES OF STONES (the owner's note D3-5). The bar is one number, from truth/facts.mjs, and two lines: each is
// where the blue edge (the sound share of the bed's width, from the blue bank) must stand for an action to pass it.
{ const W = 1920, Ys = [0, 400, 804, 1100, 1500, R.GATE_Y[2] - 50, R.GATE_Y[2] + 120, R.FLARE[2][0], (R.FLARE[2][0] + R.FLARE[2][1]) / 2, R.FLARE[2][1] + 300, R.GATE_Y[3] + 150, R.FLARE[3][1] + 400];
  ok(Math.abs(R.barX(0) - (1 - BAR) * W) < 1e-9 && Math.abs(R.barX2(0) - BAR * W) < 1e-9 && R.barX(0) === STONES.x, `on the whole valley the lines stand at ${(100 - BAR_PCT) * W / 100} (walk away) and ${BAR_PCT * W / 100} (buy): ${R.barX(0)}, ${R.barX2(0)}`);
  let worst = 0, share = 0;
  for (const Y of Ys) { const a = R.edge(Y, 0), b = R.edge(Y, 4); worst = Math.max(worst, Math.abs((R.barX(Y) - a) - (b - R.barX2(Y))));       // the same measure from either bank
    share = Math.max(share, Math.abs((R.barX(Y) - a) / (b - a) - (1 - BAR)), Math.abs((R.barX2(Y) - a) / (b - a) - BAR)); }
  ok(worst < 1e-6 && share < 1e-9, `down the bed (${Ys.length} places, narrows and flares among them) the two lines stand the same distance in from their banks (worst ${worst.toExponential(1)} px), at ${100 - BAR_PCT} and ${BAR_PCT} hundredths of the bed`);
  // what the lines decide, at each stage, read off the blue edge of the truth module: between the lines until the last clue; then past the walk-away line and nowhere near the buy line
  const side = STAGE.map((r, s) => BLUE_EDGE_X[s] <= R.barX(0) ? 'walk' : BLUE_EDGE_X[s] >= R.barX2(0) ? 'buy' : 'between');
  const truth = STAGE.map((r, s) => WALK_AWAY[s] >= BAR ? 'walk' : r[0] >= BAR ? 'buy' : 'between');
  ok(side.join() === truth.join() && side.join() === 'between,between,between,walk', `the blue edge against the two lines, stage by stage: ${side.join(', ')} (truth: ${truth.join(', ')})`);
  ok(R.barX(0) - BLUE_EDGE_X[3] === events.picture.find(p => p.id === 'level-3').past_stones_px && R.barX2(0) - BLUE_EDGE_X[3] > 0.7 * W, `at the verdict the blue edge is ${R.barX(0) - BLUE_EDGE_X[3]} px past the walk-away line and ${R.barX2(0) - BLUE_EDGE_X[3]} px short of the buy line`);
  ok(BLUE_EDGE_X[0] > R.barX(0) + 0.25 * W && BLUE_EDGE_X[0] < R.barX2(0) - 0.25 * W, `at the start the blue edge (${BLUE_EDGE_X[0]}) stands well inside both lines: ${BLUE_EDGE_X[0] - R.barX(0)} px from one, ${R.barX2(0) - BLUE_EDGE_X[0]} px from the other`);
  // the buy line stands whole until the first Walk away, goes by thirds as the three strands turn, and is gone before the white current and the 89
  { const wk = ['orange', 'green', 'amber'].map(h => PIC['walk-away-' + h]), B = t => buyLineAt(R.state(t).white);
    ok([PIC['stones-laid'].t1, PIC['level-1'].t1, PIC['level-3'].t1, PIC['exposure-opens'].t1, wk[0].t0].every(t => B(t) === 1), 'the buy line is whole from the lot to the first Walk away');
    ok(Math.abs(B(wk[0].t1) - 2 / 3) < 1e-9 && Math.abs(B(wk[1].t1) - 1 / 3) < 1e-9 && Math.abs(B(wk[2].t1)) < 1e-9, `the buy line goes by a third with each strand that turns white: ${[0, 1, 2].map(k => B(wk[k].t1).toFixed(2)).join(', ')}`);
    ok([PIC['white-current'].t0, PIC['eighty-nine'].t0, PIC['eighty-nine'].t1].every(t => Math.abs(B(t)) < 1e-9), 'only the walk-away line stands under the white current and the 89'); }
  ok(R.state(PIC['stones-laid'].t0).stonesLaid === 0 && R.state(PIC['stones-laid'].t1).stonesLaid === STONES.groups, 'the stones of both lines are laid by the one clock of stones-laid'); }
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
      if (Math.abs(x * k - R.barX(0)) < 12 || Math.abs(x * k - R.barX2(0)) < 12) continue;
      if (b > 150 && b > 1.5 * r) cores.push([x, 0]); else if (r > 150 && r > 1.6 * b && r > 1.25 * g) cores.push([x, 1]); }
    for (const [x, c] of cores) if (c === 0 && Math.abs(x * k - want) < 150) xb = Math.max(xb, x);
    for (const [x, c] of cores) if (c === 1 && x > xb - 30 / k) xo = Math.min(xo, x);     // (an orange core well inside the blue would be a fault of the picture, and is reported by the gap it leaves)
    const best = xb < 0 || xo > 1e8 ? null : ((xb + xo) / 2 + 0.5) * k;
    console.log(`  t ${t}: blue edge in the picture ${best === null ? 'not found' : best.toFixed(1)} (rightmost blue ${(xb * k).toFixed(0)}, leftmost orange ${(xo * k).toFixed(0)})   state ${want.toFixed(1)}   ${best !== null && Math.abs(best - want) <= 2 ? 'within 2 px' : 'OUT'}`);
  }
}
