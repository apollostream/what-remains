// what the state says about the lights beside the blue edge at each time: for edge.py
import fs from 'node:fs';
import { makeRiver } from './state.js';
import { LIGHTS } from '../../truth/lights.mjs';
const R = makeRiver(JSON.parse(fs.readFileSync(new URL('../events.json', import.meta.url)))), out = new Float32Array(R.N * 8), res = {};
for (const t of process.argv.slice(2).map(Number)) { const st = R.lights(t, out), v = st.view; let xb = -1, xo = 1e9; const blue = [], orange = [];
  for (let i = 0; i < R.N; i++) { if (out[i * 8 + 2] < 0.5) continue; const x = out[i * 8], y = out[i * 8 + 1] - v.top, k = LIGHTS.kind[i]; if (k === 0) { xb = Math.max(xb, x); blue.push([x, y]); } else if (k === 1) { xo = Math.min(xo, x); orange.push([x, y]); } }
  res[t] = { edge: st.blueEdge, xb, xo, mid: (xb + xo) / 2, nBlue: blue.length, nOrange: orange.length, blue: blue.sort((a, b) => b[0] - a[0]).slice(0, 6), orange: orange.sort((a, b) => a[0] - b[0]).slice(0, 6) }; }
console.log(JSON.stringify(res));
