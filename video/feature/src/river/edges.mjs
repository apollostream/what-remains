// edges.mjs : THE MARKED ROW IN RENDERED PIXELS (rulings 32, 47; dailies, round four: "a full-size edge finder for all
// four boundaries on y = 670 at each hold").   node src/river/edges.mjs DIR
// DIR holds full-size stills of the travelling camera with no type, named *_t<seconds>.png:
//   node tools/still.cjs --scene river --t 263.5,276,286,300,304.5,322,327,352,380 --out DIR --name river --opts '{"type":false,"look":{"bloom":0.1}}'
// A light's core is a bright pixel whose hue is plainly its kind's. Every core in the frame rows that show the WIN valley px
// of water next beyond the marked row is carried back to the valley through the camera of that frame (a ray to the plane the
// lights ride on), so its place across the valley is read at scale one whatever its distance. A boundary lies between the
// last core of one kind and the first of the next: its estimate is the midpoint of the two. The bed's banks are read the
// same way (outermost cores), as a bound: no lit core may stand outside the bed. Printed against state(t).edges (the bed on
// the marked row); the tolerance is 2 px plus half the gap between the two cores that bracket the boundary (lights are
// discrete: where they are sparse the picture cannot say more than that).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { makeRiver, MARK_Y } from './state.js';
const { readPNG } = createRequire(import.meta.url)('../../tools/lib.cjs');
const events = JSON.parse(fs.readFileSync(new URL('../events.json', import.meta.url)));
const R = makeRiver(events), dir = process.argv[2], WIN = +(process.argv[3] || 110), CORE = +(process.argv[4] || 0.75),   // CORE: of a kind's bright pixels in the window, only those above this quantile of brightness count: the hot middle of a light (its skirt and bloom reach several px beyond it, into the next strand)
   LIFT = 16, TX = 24.89 / 70, TV = TX * 804 / 1920;
const kindOf = (r, g, b) => { const m = Math.max(r, g, b); if (m < 120) return -1;
  if (b > 1.45 * r && b >= g) return 0; if (g > 1.22 * r && g > 1.1 * b) return 2;
  if (r > 1.6 * b && g < 0.57 * r) return 1; if (r > 1.6 * b && g >= 0.60 * r && g < 0.9 * r) return 3; return -1; };
let bad = 0, n = 0;
for (const f of fs.readdirSync(dir).filter(f => /_t[\d.]+\.png$/.test(f)).sort()) {
  const t = parseFloat(f.match(/_t([\d.]+)\.png$/)[1]), { w, h, rgba } = readPNG(dir + '/' + f), k = 1920 / w, st = R.state(t), v = st.view;
  if (!v.low || v.descent > 0) continue;
  const cores = [[], [], [], []];
  for (let y = 0; y < h; y++) { const b = (1 - (y + 0.5) * k / 402) * TV, den = v.fwd[1] + b * v.up[1]; if (den >= -1e-6) continue;
    const z = (LIFT - v.eye[1]) / den, wz = v.eye[2] + z * (v.fwd[2] + b * v.up[2]), Y = v.nearY - wz / (v.sig * v.zs), dY = v.sig < 0 ? Y - st.markY : st.markY - Y;
    if (dY < 0 || dY > WIN) continue;
    for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, kd = kindOf(rgba[o], rgba[o + 1], rgba[o + 2]); if (kd < 0) continue;
      cores[kd].push([-(v.eye[0] + z * (1 - (x + 0.5) * k / 960) * TX), Math.max(rgba[o], rgba[o + 1], rgba[o + 2])]); } }
  for (let kd = 0; kd < 4; kd++) { const ms = cores[kd].map(c => c[1]).sort((a, b) => a - b), cut = ms.length ? ms[Math.floor(CORE * (ms.length - 1))] : 0; cores[kd] = cores[kd].filter(c => c[1] >= cut).map(c => c[0]); }
  const E = st.edges, out = [];
  for (let j = 1; j <= 3; j++) { const L = cores[j - 1].filter(x => Math.abs(x - E[j]) < 160), Rr = cores[j].filter(x => Math.abs(x - E[j]) < 160);
    if (!L.length || !Rr.length) { out.push(`${['blue|orange', 'orange|green', 'green|amber'][j - 1]} not found`); continue; }
    L.sort((a, b) => a - b); Rr.sort((a, b) => a - b);
    // the last core of the left kind that no core of the right kind lies beyond by more than a wander, and the first of the right kind after it
    const xl = L[L.length - 1], xr = Rr.find(x => x > xl - 12) ?? Rr[Rr.length - 1], est = (xl + xr) / 2, tol = 2 + Math.abs(xr - xl) / 2, okj = Math.abs(est - E[j]) <= tol; n++; if (!okj) bad++;
    out.push(`${['blue|orange', 'orange|green', 'green|amber'][j - 1]} ${est.toFixed(1)} (truth ${E[j].toFixed(1)}, ${(est - E[j] >= 0 ? '+' : '') + (est - E[j]).toFixed(1)}, cores ${xl.toFixed(0)}|${xr.toFixed(0)}) ${okj ? 'ok' : 'OFF'}`); }
  const all = cores.flat(), lo = Math.min(...all), hi = Math.max(...all), inBed = lo >= E[0] - 14 && hi <= E[4] + 14; n++; if (!inBed) bad++;
  // the row itself: the bed's edges on it through this frame's camera must land on frame row MARK_Y at scale markScale
  console.log(`t ${t}  scale on row ${v.markScale.toFixed(3)}  cores ${cores.map(c => c.length).join('/')}\n   ${out.join('\n   ')}\n   banks: cores from ${lo.toFixed(0)} to ${hi.toFixed(0)}, bed ${E[0].toFixed(0)} to ${E[4].toFixed(0)} ${inBed ? 'ok' : 'OUTSIDE'}`);
}
console.log(bad ? `edges: ${bad} of ${n} readings off` : `edges: ${n} readings agree with the truth on the marked row (row ${MARK_Y})`);
