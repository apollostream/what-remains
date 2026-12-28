// check.mjs : the lot's truth, by projection and in rendered pixels (ruling 32; the keeper's rule 6).
//   node src/lot/check.mjs            draws four frames at half size (about two minutes) and counts
//   node src/lot/check.mjs --no-render   the geometry only
// 1. The marked row: on the frame the lift lands on and at every instant of the creeping hold the lot's near edge is
//    level at y = 670 and the column boundaries cross it at x = 96 c, so the four groups are 1056, 384, 288 and 192 px
//    wide on it (55, 20, 15, 10 of a hundred), and the two lines of stones stand at x 288 and x 1632 (the bar of
//    truth/facts.mjs measured in from either side: the owner's note D3-5). No camera of the unit has yaw or roll,
//    none looks straight down, the approach runs at one rate, the step back rests on headCam().
// 2. In rendered frames, at each state (neutral; the four hues; after the strike; the pulse), every lamp's pool is
//    read at its own place in the frame and classed by brightness (against the brightest pool of its own row: far
//    rows stand in more air) and hue; the counts per hue must be truth's.
// 3. In the frame after the strike, a row of pixels across the near row of pools changes hue only at the boundaries.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import * as G from './geom.js';
import { LAMPS, LOT, LAMP_PICTURE } from '../../truth/lights.mjs';
import { HYP, PRIOR_PCT, BAR_PCT, wholeCounts } from '../../truth/facts.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ev = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/events.json'), 'utf8'));
let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.error('FAIL  ' + what); } };
const lamps = G.makeLamps(ev), tm = lamps.times, cam = G.craneCam(), camAt = T => G.craneCam(T, tm);

// ---- 1. the marked row: on the frame the lift lands on and on every frame of the creeping hold
const edges = [0, ...LOT.colsByKind.map((_, k) => LOT.colsByKind.slice(0, k + 1).reduce((a, b) => a + b, 0))];
const holdTs = [undefined, tm.hold0, tm.hold0 + 1.5, 170, 190, 205.5, 215, tm.push[0] - 1 / 24, tm.push[0]];
for (const T of holdTs) { const c = camAt(T); let worst = 0;
  for (let k = 0; k <= G.COLS; k++) { const p = c.project([G.NEAR_X, 0, G.zOfLotX(k * 96)]); worst = Math.max(worst, Math.abs(p[0] - 96 * k), Math.abs(p[1] - G.MARK_Y)); }
  ok(worst < 0.01, `at ${T === undefined ? 'the landing' : T.toFixed(2)} the 21 boundaries stand on the marked row at x = 96 c, y = ${G.MARK_Y} (worst ${worst.toFixed(4)} px)`);
  const widths = edges.slice(1).map((e, k) => c.project([G.NEAR_X, 0, G.zOfLotX(e * 96)])[0] - c.project([G.NEAR_X, 0, G.zOfLotX(edges[k] * 96)])[0]);
  ok(widths.every((w, k) => Math.abs(w - PRIOR_PCT[k] * 19.2) < 0.01), `at ${T === undefined ? 'the landing' : T.toFixed(2)} the groups are ${widths.map(w => w.toFixed(1)).join(', ')} px wide on the marked row`);
  ok(Math.abs(c.project([G.NEAR_X, 0, G.stoneAt(0)[2]])[0] - 288) < 0.01, `at ${T === undefined ? 'the landing' : T.toFixed(2)} the stones stand at x 288 on the marked row`);
  const xw = c.project([G.NEAR_X, 0, G.stoneAt(0, 0)[2]])[0], xb = c.project([G.NEAR_X, 0, G.stoneAt(0, 1)[2]])[0];
  ok(Math.abs(xw - (100 - BAR_PCT) * G.W / 100) < 0.01 && Math.abs(xb - BAR_PCT * G.W / 100) < 0.01 && Math.abs(xw + xb - G.W) < 0.01, `at ${T === undefined ? 'the landing' : T.toFixed(2)} the two lines stand on the marked row at ${xw.toFixed(1)} (walk away: ${100 - BAR_PCT} of a hundred from the blue side) and ${xb.toFixed(1)} (buy: ${BAR_PCT})`); }
ok(Math.abs(G.tiltAt(tm.push[0], tm) - G.TILT - G.CREEP) < 1e-9 && G.tiltAt(tm.hold0, tm) === G.TILT, `the crane creeps from ${G.TILT} to ${G.TILT + G.CREEP} degrees`);
// the held picture seen through a creeping camera: a lantern four metres up is out by less than a pixel at either end of the creep
{ const B = G.bakeCam(); let worst = 0;
  for (const T of [tm.hold0, tm.push[0]]) { const c = camAt(T);
    for (const l of [0, 19, 80, 99, 44]) { const h = G.lampHead(l), f = [h[0], 0, h[2]], viaGround = (() => { const d = [h[0] - B.eye[0], h[1] - B.eye[1], h[2] - B.eye[2]], t = -B.eye[1] / d[1]; return c.project([B.eye[0] + d[0] * t, 0, B.eye[2] + d[2] * t]); })(), tru = c.project(h);
      worst = Math.max(worst, Math.hypot(viaGround[0] - tru[0], viaGround[1] - tru[1])); } }
  ok(worst < 1.5, `a lantern drawn from the middle of the creep stands within ${worst.toFixed(2)} px of where the creeping camera would see it`); }
// no camera of the unit turns its head: no yaw, no roll, at any instant; and none looks straight down
for (const T of [153.2, 200, 226.6, 228, 230, 232, 232.48, 232.5, 236, 242.7, 243, 244, 245, 246, 247, 248.4, 248.5, 250]) { const c = G.cameraAt(T, tm);
  ok(Math.abs(c.fwd[2]) < 1e-9 && Math.abs(c.right[1]) < 1e-9 && Math.abs(c.right[0]) < 1e-9, `the lens at ${T} has no yaw and no roll`);
  ok(c.fwd[1] > -0.8, `the lens at ${T} is not a top view (${(Math.asin(-c.fwd[1]) * 180 / Math.PI).toFixed(1)} degrees down)`); }
{ const a = G.cameraAt(250, tm), h = G.headCam(); ok(['eye', 'fwd'].every(k => a[k].every((x, i) => Math.abs(x - h[k][i]) < 1e-6)) && Math.abs(a.focal - 35) < 1e-6, 'the step back comes to rest on headCam() and holds it'); }
{ const v = T => { const a = G.cameraAt(T - 1 / 48, tm), b = G.cameraAt(T + 1 / 48, tm); return Math.hypot(...a.eye.map((x, i) => b.eye[i] - x)) * 24; };
  const vs = [0.25, 0.5, 0.75, 0.97].map(u => v(tm.push[0] + u * (tm.push[1] - tm.push[0])));
  ok(Math.max(...vs) - Math.min(...vs) < 1e-6 * vs[0], `the approach runs at one rate (${vs[0].toFixed(1)} m/s) to its last frame`); }
// every lamp is in the frame, and no two lanterns stand closer than 30 px
const heads = LAMPS.map((_, l) => cam.project(G.lampHead(l)));
ok(heads.every(p => p[0] > 20 && p[0] < 1900 && p[1] > 200 && p[1] < 670) && LAMPS.every((_, l) => { const p = camAt(tm.push[0]).project(G.lampHead(l)); return p[0] > 20 && p[0] < 1900 && p[1] > 200 && p[1] < 670; }), 'all hundred lanterns are in the frame, at both ends of the creep');
let near = 1e9; for (let a = 0; a < 100; a++) for (let b = a + 1; b < 100; b++) near = Math.min(near, Math.hypot(heads[a][0] - heads[b][0], heads[a][1] - heads[b][1]));
ok(near > 30, `the nearest two lanterns are ${near.toFixed(1)} px apart`);
// the lamps' states are truth's at every state, as the scene computes them
const after = lamps.times.strike[1] + 1;
const litNow = T => HYP.map((_, k) => LAMPS.filter((L, l) => L.kind === k && lamps.level(l, T) > 0.6).length);
ok(litNow(lamps.times.strike[0] - 1).join() === PRIOR_PCT.join(), 'before the strike 55, 20, 15, 10 are lit');
ok(litNow(after).join() === LAMP_PICTURE.map(p => p.lit).join(), 'after the strike ' + LAMP_PICTURE.map(p => p.lit).join(', ') + ' are lit');
ok(LAMPS.filter((L, l) => { const v = lamps.level(l, after); return v > 0.15 && v < 0.4; }).length === 1, 'one lamp stands at a quarter');
ok(lamps.litCount(lamps.times.strike[0]) === 100 && lamps.litCount(after) === 37, 'the counter runs from 100 to 37');
ok(ev.picture.find(p => p.id === 'blue-pulse').lamps.length === 11, 'eleven lamps pulse');
ok(Math.abs(G.STONE.lotX - 288) < 1e-9, 'the stones stand at lot x 288');
// THE TWO LINES (D3-5): one bar, from truth, measured from either side; both on hedge lines; the blue edge between them
{ const [w, b] = G.STONE_LINES.map(l => l.lotX), blue = PRIOR_PCT[0] * G.W / 100;
  ok(w === (100 - BAR_PCT) * G.W / 100 && b === BAR_PCT * G.W / 100 && w + b === G.W, `the lines stand at lot x ${w} and ${b}: (100 - ${BAR_PCT}) and ${BAR_PCT} hundredths of the lot's width`);
  ok(w % 96 === 0 && b % 96 === 0 && w / 96 === G.COLS - b / 96, `each stands on a hedge line, ${w / 96} streets in from its own side`);
  ok(blue > w && blue < b, `the blue group's edge (${blue}) stands between them: ${blue - w} px from the walk-away line, ${b - blue} px from the buy line`);
  const a0 = G.stoneAt(0, 0), a1 = G.stoneAt(0, 1), z19 = G.stoneAt(19, 0);
  ok(G.STONE_LINES.every((_, L) => Array.from({ length: G.STONE.n }, (_, i) => G.stoneAt(i, L)).every((p, i) => p[0] === G.stoneAt(i, 0)[0] && p[2] === G.stoneAt(0, L)[2])) && a0[0] === a1[0] && z19[0] > a0[0], 'the two lines are laid stone for stone: the same twenty places along the streets, far row to near'); }
// "ONE OF THESE CURBS" (D3-4, and the owner's note on draft 4): one frame at a time, held half a second on each curb, every kind landed on
{ const hop = G.makeHop(tm), [y0, y1] = tm.you, F0 = Math.round(y0 * 24), F1 = Math.round(y1 * 24), n = hop.stops.length, kinds = hop.stops.map(l => LAMPS[l].kind);
  const land = HYP.map((_, k) => kinds.filter(x => x === k).length), extra = wholeCounts(PRIOR_PCT.map(p => p * (n - HYP.length) / 100), n - HYP.length);
  ok(hop.stops[0] === ev.picture.find(p => p.id === 'your-kerb').lamp && new Set([...hop.stops, hop.bound]).size === n + 1, `the frame comes in on the curb the lift rose from and lands on ${n} different curbs`);
  ok(land.every(c => c >= 1), `every colour is landed on: ${HYP.map((h, k) => land[k] + ' ' + h.hue).join(', ')}`);
  ok(land.join() === extra.map(x => x + 1).join() && land[0] > 1, `one landing for each kind and the ${n - HYP.length} left over by truth's priors: ${land.join(', ')} (blue more than once)`);
  ok(kinds[n - 1] !== 0 && kinds.every((k, i) => !i || k !== kinds[i - 1]), `the last landing is ${HYP[kinds[n - 1]].hue}, not blue, and no two landings in a row are of one kind (${kinds.map(k => HYP[k].hue).join(', ')})`);
  { let lo = 1e9, hi = -1e9; for (const l of hop.stops) for (const T of [y0, y1]) { const c = camAt(T), o = G.cellOff(LAMPS[l].col, LAMPS[l].row), C = G.CELL;
      for (const x of [o[0] + C.cx - C.h / 2, o[0] + C.cx + C.h / 2]) for (const z of [o[2] + C.cz - C.w / 2, o[2] + C.cz + C.w / 2]) { const p = c.project([x, 0, z]); lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); } }
    ok(lo > 24 && hi < G.W - 24, `every landing's frame stands inside the picture's sides: x ${lo.toFixed(0)} to ${hi.toFixed(0)}`); }
  // every frame of the film round the event: at most one frame in the picture (at() gives one place or none; the scene strokes that place once), none outside the event
  let outside = 0, shown = 0, src = fs.readFileSync(path.join(ROOT, 'src/scenes/lot_hundred.js'), 'utf8');
  const runs = []; let cur = null;
  for (let f = F0 - 48; f < F1 + 48; f++) { const a = hop.at(f / 24); if (a && (f < F0 || f >= F1)) outside++; if (!a) { cur = null; continue; } shown++;
    if (!(a.off.length === 3 && a.off.every(Number.isFinite))) outside++;
    if (a.u === 0) { if (cur && cur.lamp === a.from) cur.n++; else runs.push(cur = { lamp: a.from, n: 1, f }); } else cur = null; }
  ok(outside === 0 && shown === hop.frames - G.HOP.air && F1 - F0 - shown <= 2 && hop.at(F0 / 24) !== null, `the frame is in the picture on ${shown} of the event's ${F1 - F0} frames, from its first, and on none outside it`);
  ok((src.match(/hop\.at\(/g) || []).length === 1 && !/hop\.at[\s\S]{0,900}globalAlpha/.test(src), 'the scene asks for the one frame once on each film frame and strokes it at full strength: no fade, no second frame, no trail');
  const holds = runs.map(r => r.n), air = shown - holds.reduce((a, b) => a + b, 0);
  ok(runs.length === n && runs.every((r, i) => r.lamp === hop.stops[i]) && Math.min(...holds) / 24 >= 0.45 && Math.max(...holds) / 24 <= 0.55, `each of the ${n} landings is held ${[...new Set(holds)].map(h => (h / 24).toFixed(3)).join(' or ')} s (0.45 to 0.55 asked)`);
  ok(new Set(holds).size === 1, `every landing is held the same ${holds[0]} frames: the last no longer than the others`);
  ok(air === (n - 1) * G.HOP.air && G.HOP.air === 1, `between two landings the frame is seen on ${G.HOP.air} film frame half way to the next curb (${air} frames in the air in all); it goes out on its last curb, with no frame over another colour`);
  ok(G.HOP_STROKE >= 1.5 * 1.5 && G.HOP_STROKE <= 2 * 1.5, `the frame's line is ${G.HOP_STROKE} px: ${(G.HOP_STROKE / 1.5).toFixed(2)} times draft 4's 1.5`);
  console.log(`   the hop: ${hop.stops.map(l => HYP[LAMPS[l].kind].hue + ' (street ' + LAMPS[l].col + ', row ' + LAMPS[l].row + ')').join(' > ')}; ${hop.rate.toFixed(2)} landings a second`); }
// ---- 2, 3. rendered frames
function readPNG(file) {
  const b = fs.readFileSync(file); let p = 8, w, h, ct, idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (type === 'IDAT') idat.push(d); p += 12 + len; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(w * h * bpp), st = w * bpp;
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)];
    for (let x = 0; x < st; x++) { const v = raw[y * (st + 1) + 1 + x], a = x >= bpp ? px[y * st + x - bpp] : 0, u = y ? px[(y - 1) * st + x] : 0, c = x >= bpp && y ? px[(y - 1) * st + x - bpp] : 0;
      const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c), pr = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
      px[y * st + x] = (v + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? pr : 0)) & 255; } }
  return { w, h, bpp, px };
}
const hueOf = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 1e-6) return -1;
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return h * 60; };
const TOKEN_HUE = HYP.map(h => { const c = h.colour.match(/\w\w/g).map(x => parseInt(x, 16)); return hueOf(...c); });
// the pool of lamp l in a half-size frame drawn at T: the mean of a 7 by 5 patch on the road under the lantern, as the creeping crane sees it then
function pool(img, l, T) { const p = camAt(T).project(G.poolAt(l)), s = img.w / G.W, X = Math.round(p[0] * s), Y = Math.round(p[1] * s); let r = 0, g = 0, b = 0, k = 0;
  for (let y = Y - 2; y <= Y + 2; y++) for (let x = X - 3; x <= X + 3; x++) { const i = (y * img.w + x) * img.bpp; r += img.px[i]; g += img.px[i + 1]; b += img.px[i + 2]; k++; }
  return [r / k, g / k, b / k]; }
const classify = ([r, g, b]) => { const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b, sat = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b, 1), h = hueOf(r, g, b);
  let kind = -1; if (sat > 0.35) { let bd = 1e9; TOKEN_HUE.forEach((t, k) => { const d = Math.min(Math.abs(h - t), 360 - Math.abs(h - t)); if (d < bd) { bd = d; kind = k; } }); if (bd > 14) kind = -2; }
  return { lum, sat, kind }; };
if (!process.argv.includes('--no-render')) {
  const g = tm.groups, dir = path.join(ROOT, 'out/tmp/lot/check'), name = 'chk', q = LAMPS.findIndex(L => L.quarter);
  // after the strike, at an instant when the lamp at a quarter is steady (it gutters); the pulse against the frame before it
  let tS = after + 4; while (Math.abs(lamps.gutter(tS)) > 0.02 || Math.abs(lamps.gutter(tS - 0.2)) > 0.02) tS += 1 / 24;
  const at = { neutral: tm.hold0 - 0.5, hues: tm.you[0], struck: tS, before: tm.pulse - 1 / 24, pulse: tm.pulse + 0.125, unlaid: tm.stones[0] - 0.3, laid: tm.stones.at(-1) + 0.5 };
  fs.mkdirSync(dir, { recursive: true });
  execFileSync('node', ['tools/still.cjs', '--scene', 'lot_hundred', '--t', Object.values(at).join(','), '--half', '--out', dir, '--name', name,
    '--opts', JSON.stringify({ type: false, samples: { bake: 8, air: 6 }, look: { exposure: -1.3, bloom: 0.14 } })], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const frame = T => readPNG(path.join(dir, `${name}_t${T.toFixed(3).padStart(8, '0')}_s0.5.png`));
  const read = T => { const img = frame(T); return LAMPS.map((_, l) => classify(pool(img, l, T))); };
  // a pool is judged against the brightest pool of its own row: the far rows stand in more air (the lamps' levels are the same)
  const rowRef = P => [0, 1, 2, 3, 4].map(r => Math.max(...LAMPS.map((L, l) => L.row === r ? P[l].lum : 0)));
  const neutral = read(at.neutral);
  ok(neutral.every(c => c.lum > 45 && c.sat < 0.22), `neutral: a hundred pools lit and without colour (darkest ${Math.min(...neutral.map(c => c.lum)).toFixed(0)}, most colour ${Math.max(...neutral.map(c => c.sat)).toFixed(2)})`);
  const hues = read(at.hues), rr = rowRef(hues);
  let c = HYP.map((_, k) => LAMPS.filter((L, l) => L.kind === k && hues[l].lum > 0.5 * rr[L.row] && hues[l].kind === k).length);
  ok(c.join() === PRIOR_PCT.join(), `in colour: pools lit in their own hue, by hue: ${c.join(', ')} (wanted ${PRIOR_PCT.join(', ')})`);
  ok(LAMPS.every((L, l) => hues[l].kind === L.kind), 'in colour: no pool reads as another hue or as none');
  const struck = read(at.struck), rs = rowRef(struck), rel = l => struck[l].lum / rs[LAMPS[l].row];
  c = HYP.map((_, k) => LAMPS.filter((L, l) => L.kind === k && rel(l) > 0.62 && struck[l].kind === k).length);
  ok(c.join() === LAMP_PICTURE.map(p => p.lit).join(), `after the strike: pools lit, by hue: ${c.join(', ')} (wanted ${LAMP_PICTURE.map(p => p.lit).join(', ')})`);
  const dark = HYP.map((_, k) => LAMPS.filter((L, l) => L.kind === k && rel(l) < 0.30).length);
  ok(dark.join() === LAMP_PICTURE.map((p, k) => p.lamps - p.lit - (k === LAMPS[q].kind ? 1 : 0)).join(), `after the strike: pools out, by hue: ${dark.join(', ')}`);
  const out = LAMPS.map((L, l) => L.lit < 1 && !L.quarter ? rel(l) : -1).filter(x => x >= 0), lit = LAMPS.map((L, l) => L.lit === 1 ? rel(l) : -1).filter(x => x >= 0);
  console.log(`   on the display, of the brightest pool of its row: pools out ${Math.min(...out).toFixed(2)} to ${Math.max(...out).toFixed(2)}, the quarter lamp ${rel(q).toFixed(2)}, lit ${Math.min(...lit).toFixed(2)} to ${Math.max(...lit).toFixed(2)}; a dead pool stands at code ${Math.min(...LAMPS.map((L, l) => L.lit < 1 && !L.quarter ? struck[l].lum : 999)).toFixed(0)} to ${Math.max(...LAMPS.map((L, l) => L.lit < 1 && !L.quarter ? struck[l].lum : 0)).toFixed(0)}`);
  ok(struck[q].kind === LAMPS[q].kind && rel(q) > 0.33 && rel(q) < 0.60, `the quarter lamp's pool reads between out and lit, in its hue (${rel(q).toFixed(2)} of a lit pool on the display)`);
  // 3. a row of pixels through the near row's pools: the hue changes at the boundaries and nowhere else
  const img = frame(at.struck), cS = camAt(at.struck), yRow = Math.round(cS.project(G.poolAt(80))[1] * img.w / G.W), s = img.w / G.W; let wrong = 0, nread = 0;
  for (let x = 4; x < img.w - 4; x++) { let r = 0, gg = 0, b = 0; for (let y = yRow - 2; y <= yRow + 2; y++) { const i = (y * img.w + x) * img.bpp; r += img.px[i]; gg += img.px[i + 1]; b += img.px[i + 2]; }
    const p = classify([r / 5, gg / 5, b / 5]); if (p.kind < 0 || p.lum < 0.5 * rs[4]) continue;
    const X = x / s;                                                             // on this row a column is not 96 px: map back through the row's own scale
    const k = 960 / (cS.project([G.poolAt(80)[0], 0, G.zOfLotX(1920)])[0] - 960), col = Math.floor(((X - 960) * k + 960) / 96);
    nread++; if (LOT.kindOfCol[Math.max(0, Math.min(19, col))] !== p.kind) wrong++; }
  ok(nread > 60 && wrong <= 2, `across the near row of pools ${nread} coloured pixels were read and ${wrong} stand in another group's columns`);
  // 4. THE TWO LINES IN THE PICTURE (D3-5): the frame after the last stone against the frame before the first. Where each
  // stone's top is seen, the picture has changed; the two lines change it alike (neither is the fainter by half).
  { const A = frame(at.unlaid), B = frame(at.laid), cam2 = camAt(at.laid), s2 = B.w / G.W, Y = (img, x, y) => { const i = (y * img.w + x) * img.bpp; return 0.2126 * img.px[i] + 0.7152 * img.px[i + 1] + 0.0722 * img.px[i + 2]; };
    const change = G.STONE_LINES.map((_, L) => { let d = 0, hit = 0; for (let i = 0; i < G.STONE.n; i++) { const w = G.stoneAt(i, L), p = cam2.project([w[0], G.STONE.h * 0.8, w[2]]), X = Math.round(p[0] * s2), Yp = Math.round(p[1] * s2); let m = 0;
      for (let y = Yp - 1; y <= Yp + 1; y++) for (let x = X - 1; x <= X + 1; x++) m += Math.abs(Y(B, x, y) - Y(A, x, y)) / 9; d += m; if (m > 6) hit++; } return { mean: d / G.STONE.n, hit }; });
    const off = G.STONE_LINES.map((_, L) => { let d = 0; for (let i = 0; i < G.STONE.n; i++) { const w = G.stoneAt(i, L), p = cam2.project([w[0], 0, w[2] + (L ? 4.2 : -4.2)]), X = Math.round(p[0] * s2), Yp = Math.round(p[1] * s2); d += Math.abs(Y(B, X, Yp) - Y(A, X, Yp)); } return d / G.STONE.n; });
    console.log(`   the stones in the picture: walk-away line ${change[0].mean.toFixed(1)} codes of change over its stones (${change[0].hit} of ${G.STONE.n} seen), buy line ${change[1].mean.toFixed(1)} (${change[1].hit}); half a street beside them ${off.map(x => x.toFixed(1)).join(', ')}`);
    ok(change.every(c => c.hit >= 0.8 * G.STONE.n), `both lines are in the frame after the last click: ${change.map(c => c.hit).join(' and ')} of ${G.STONE.n} stones seen`);
    ok(Math.min(change[0].mean, change[1].mean) > 0.5 * Math.max(change[0].mean, change[1].mean), `the two lines have like weight in the picture: ${change[0].mean.toFixed(1)} and ${change[1].mean.toFixed(1)} codes`);
    ok(change.every((c, L) => c.mean > 2.5 * off[L]), 'each line stands out from the road half a street beside it'); }
  const b4 = read(at.before), pu = read(at.pulse), pl = ev.picture.find(p => p.id === 'blue-pulse').lamps, up = LAMPS.map((_, l) => pu[l].lum - b4[l].lum);
  const least = Math.min(...pl.map(l => up[l])), most = Math.max(...LAMPS.map((L, l) => pl.includes(l) ? -99 : up[l]));
  ok(least > 8 && most < least / 3, `the pulse: the eleven blue pools are brighter than on the frame before (least +${least.toFixed(0)} codes); no other pool rises by a third of that (most +${most.toFixed(0)}: a dead kerb beside a pulsing lamp, by the light it borrows)`);
}
console.log(`src/lot/check.mjs: ${n - bad} of ${n} checks pass`);
process.exit(bad ? 1 : 0);
