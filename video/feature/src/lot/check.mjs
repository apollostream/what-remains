// check.mjs : the lot's truth, by projection and in rendered pixels (ruling 32; the keeper's rule 6).
//   node src/lot/check.mjs            draws four frames at half size (about two minutes) and counts
//   node src/lot/check.mjs --no-render   the geometry only
// 1. The marked row: from the crane position the lot's near edge is level at y = 670 and the column boundaries cross
//    it at x = 96 c, so the four groups are 1056, 384, 288 and 192 px wide on it (55, 20, 15, 10 of a hundred).
// 2. In rendered frames, at each state (neutral; the four hues; after the strike; the pulse), every lamp's pool is
//    read at its own place in the frame and classed by brightness and hue; the counts per hue must be truth's.
// 3. In the frame after the strike, a row of pixels across the near row of pools changes hue only at the boundaries.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import * as G from './geom.js';
import { LAMPS, LOT, LAMP_PICTURE } from '../../truth/lights.mjs';
import { HYP, PRIOR_PCT } from '../../truth/facts.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ev = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/events.json'), 'utf8'));
let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.error('FAIL  ' + what); } };
const cam = G.craneCam(), lamps = G.makeLamps(ev);

// ---- 1. the marked row
const edges = [0, ...LOT.colsByKind.map((_, k) => LOT.colsByKind.slice(0, k + 1).reduce((a, b) => a + b, 0))];
for (let c = 0; c <= G.COLS; c++) { const p = cam.project([G.NEAR_X, 0, G.zOfLotX(c * 96)]);
  ok(Math.abs(p[0] - 96 * c) < 0.01 && Math.abs(p[1] - G.MARK_Y) < 0.01, `boundary ${c} on the marked row at (${p[0].toFixed(2)}, ${p[1].toFixed(2)}), wanted (${96 * c}, ${G.MARK_Y})`); }
const widths = edges.slice(1).map((e, k) => cam.project([G.NEAR_X, 0, G.zOfLotX(e * 96)])[0] - cam.project([G.NEAR_X, 0, G.zOfLotX(edges[k] * 96)])[0]);
widths.forEach((w, k) => ok(Math.abs(w - PRIOR_PCT[k] * 19.2) < 0.01, `group ${k} is ${w.toFixed(2)} px wide on the marked row, wanted ${PRIOR_PCT[k] * 19.2}`));
ok(Math.abs(cam.fwd[2]) < 1e-9 && Math.abs(cam.right[1]) < 1e-9, 'the crane position has no yaw and no roll');
ok(cam.fwd[1] < -0.4 && cam.fwd[1] > -0.7, 'the crane position looks obliquely down (never straight down)');
for (const T of [228, 230, 232, 236, 244, 246, 248.4]) { const c = G.cameraAt(T, lamps.times); ok(c.fwd[1] > -0.8, `the lens at ${T} is not a top view (${(Math.asin(-c.fwd[1]) * 180 / Math.PI).toFixed(1)} degrees down)`); }
// every lamp is in the frame, and no two lanterns stand closer than 30 px
const heads = LAMPS.map((_, l) => cam.project(G.lampHead(l)));
ok(heads.every(p => p[0] > 20 && p[0] < 1900 && p[1] > 200 && p[1] < 670), 'all hundred lanterns are in the frame');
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
ok(Math.abs(G.STONE.lotX - 288) < 1e-9 && Math.abs(cam.project([G.NEAR_X, 0, G.stoneAt(0)[2]])[0] - 288) < 0.01, 'the stones stand at x 288 on the marked row');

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
// the pool of lamp l in a half-size frame: the mean of a 7 by 5 patch on the road under the lantern
function pool(img, l) { const p = cam.project(G.poolAt(l)), s = img.w / G.W, X = Math.round(p[0] * s), Y = Math.round(p[1] * s); let r = 0, g = 0, b = 0, k = 0;
  for (let y = Y - 2; y <= Y + 2; y++) for (let x = X - 3; x <= X + 3; x++) { const i = (y * img.w + x) * img.bpp; r += img.px[i]; g += img.px[i + 1]; b += img.px[i + 2]; k++; }
  return [r / k, g / k, b / k]; }
const classify = ([r, g, b]) => { const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b, sat = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b, 1), h = hueOf(r, g, b);
  let kind = -1; if (sat > 0.35) { let bd = 1e9; TOKEN_HUE.forEach((t, k) => { const d = Math.min(Math.abs(h - t), 360 - Math.abs(h - t)); if (d < bd) { bd = d; kind = k; } }); if (bd > 14) kind = -2; }
  return { lum, sat, kind }; };
if (!process.argv.includes('--no-render')) {
  const g = lamps.times.groups, dir = path.join(ROOT, 'out/tmp/lot/check'), name = 'chk';
  const at = { neutral: g[0][0] - 0.5, hues: lamps.times.you[0], struck: after + 4, pulse: lamps.times.pulse + 0.125 };
  fs.mkdirSync(dir, { recursive: true });
  execFileSync('node', ['tools/still.cjs', '--scene', 'lot_hundred', '--t', Object.values(at).join(','), '--half', '--out', dir, '--name', name,
    '--opts', JSON.stringify({ type: false, samples: { bake: 8, air: 6 }, look: { exposure: -1.3, bloom: 0.14 } })], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const frame = T => readPNG(path.join(dir, `${name}_t${T.toFixed(3).padStart(8, '0')}_s0.5.png`));
  const count = (img, test) => HYP.map((_, k) => LAMPS.filter((L, l) => L.kind === k && test(classify(pool(img, l)), L, l)).length);
  let img = frame(at.neutral);
  const neutral = LAMPS.map((_, l) => classify(pool(img, l)));
  const floor = Math.min(...neutral.map(c => c.lum)) * 0.45;                       // a lit pool is at least this bright
  ok(neutral.every(c => c.lum > 60 && c.sat < 0.22), `neutral: a hundred pools lit and without colour (darkest ${Math.min(...neutral.map(c => c.lum)).toFixed(0)}, most colour ${Math.max(...neutral.map(c => c.sat)).toFixed(2)})`);
  img = frame(at.hues);
  let c = count(img, (p, L) => p.lum > floor * 0.5 && p.kind === L.kind);
  ok(c.join() === PRIOR_PCT.join(), `in colour: pools lit in their own hue, by hue: ${c.join(', ')} (wanted ${PRIOR_PCT.join(', ')})`);
  ok(LAMPS.every((L, l) => { const k = classify(pool(img, l)).kind; return k === L.kind; }), 'in colour: no pool reads as another hue or as none');
  img = frame(at.struck);
  const struck = LAMPS.map((_, l) => classify(pool(img, l))), ref = HYP.map((_, k) => Math.max(...LAMPS.map((L, l) => L.kind === k ? struck[l].lum : 0)));
  c = HYP.map((_, k) => LAMPS.filter((L, l) => L.kind === k && struck[l].lum > 0.7 * ref[k] && struck[l].kind === k).length);
  ok(c.join() === LAMP_PICTURE.map(p => p.lit).join(), `after the strike: pools lit, by hue: ${c.join(', ')} (wanted ${LAMP_PICTURE.map(p => p.lit).join(', ')})`);
  const dark = HYP.map((_, k) => LAMPS.filter((L, l) => L.kind === k && struck[l].lum < 0.35 * ref[k]).length);      // (display codes: a pool that is out stands at about 0.2 of a lit one, the road's own dusk)
  ok(dark.join() === LAMP_PICTURE.map((p, k) => p.lamps - p.lit - (k === LAMPS.find(L => L.quarter).kind ? 1 : 0)).join(), `after the strike: pools out, by hue: ${dark.join(', ')}`);
  const q = LAMPS.findIndex(L => L.quarter), qr = struck[q].lum / ref[LAMPS[q].kind];
  ok(struck[q].kind === LAMPS[q].kind && qr > 0.35 && qr < 0.65, `the quarter lamp's pool reads between out and lit, in its hue (${qr.toFixed(2)} of a lit pool on the display)`);
  // 3. a row of pixels through the near row's pools: the hue changes at the boundaries and nowhere else
  const yRow = Math.round(cam.project(G.poolAt(80))[1] * img.w / G.W), s = img.w / G.W; let wrong = 0, read = 0;
  for (let x = 4; x < img.w - 4; x++) { let r = 0, gg = 0, b = 0; for (let y = yRow - 2; y <= yRow + 2; y++) { const i = (y * img.w + x) * img.bpp; r += img.px[i]; gg += img.px[i + 1]; b += img.px[i + 2]; }
    const p = classify([r / 5, gg / 5, b / 5]); if (p.kind < 0 || p.lum < 0.5 * Math.min(...ref)) continue;
    const X = x / s;                                                             // on this row a column is not 96 px: map back through the row's own scale
    const k = 960 / (cam.project([G.poolAt(80)[0], 0, G.zOfLotX(1920)])[0] - 960), col = Math.floor(((X - 960) * k + 960) / 96);
    read++; if (LOT.kindOfCol[Math.max(0, Math.min(19, col))] !== p.kind) wrong++; }
  ok(read > 60 && wrong <= 2, `across the near row of pools ${read} coloured pixels were read and ${wrong} stand in another group's columns`);
  img = frame(at.pulse);
  const pl = ev.picture.find(p => p.id === 'blue-pulse').lamps, up = LAMPS.map((_, l) => classify(pool(img, l)).lum - struck[l].lum);
  ok(pl.every(l => up[l] > 6) && LAMPS.every((L, l) => pl.includes(l) || up[l] < 6), `the pulse: the eleven blue pools are brighter (least +${Math.min(...pl.map(l => up[l])).toFixed(0)} codes), no other pool is (most +${Math.max(...LAMPS.map((L, l) => pl.includes(l) ? -99 : up[l])).toFixed(0)})`);
}
console.log(`src/lot/check.mjs: ${n - bad} of ${n} checks pass`);
process.exit(bad ? 1 : 0);
