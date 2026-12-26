#!/usr/bin/env node
// bake.cjs : draws the plates of the home set once and writes them to src/world/home/plates/.
//   node src/world/home/bake.cjs [--only dusk,win] [--scale 0.5] [--samples 48] [--out DIR]
// The door framing is a locked camera, and light adds: so the house, the car and the street are drawn once under
// each light (hero quality, about a minute a plate) and every frame of the door, the years and the hundred tiles
// is a sum of plates. A plate is scene-linear light, stored as ten bits of logarithm a channel in two PNGs:
// NAME.png (the high eight bits) and NAME.lo.png (the low two), 16 stops under the plate's maximum, which is in
// plates.json. matte.png is coverage: R the car, G the house, B the sky.
'use strict';
const path = require('path'), fs = require('fs');
const { ROOT, parseArgs, startServer, launch, writePNG } = require('../../../tools/lib.cjs');
const STOPS = 16;

(async () => {
  const a = parseArgs(), scale = +(a.scale || 1), samples = +(a.samples || 48);
  const outDir = path.resolve(ROOT, a.out || 'src/world/home/plates');
  const { PLATES } = await import(path.join(ROOT, 'src/world/home/set.js'));
  const names = a.only ? String(a.only).split(',') : [...Object.keys(PLATES), 'matte'];
  let got = null;
  const { server, base } = await startServer((key, buf) => { got = buf; });
  const { browser, page, info } = await launch(base, { scale });
  const W = info.W, H = info.H;
  const render = async opts => {
    const t0 = Date.now();
    await page.evaluate(o => window.film.grab({ scene: 'kC_bake', t: 0, opts: o }), { ...opts, samples, read: true });
    await page.evaluate(u => fetch(u, { method: 'POST', body: new Blob([globalThis.__kCplate.buf]) }), base + '/sink/plate');
    const f = new Float32Array(got.buffer, got.byteOffset, W * H * 4);
    console.log('  rendered', JSON.stringify(opts), ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    return Float32Array.from(f);
  };
  const metaFile = path.join(outDir, 'plates.json');
  const meta = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile)) : {};
  meta._ = 'Written by bake.cjs. max: the scene-linear value of code 1023; stops: the range below it. w, h: the size the plates were drawn at.';
  meta.stops = STOPS; meta.w = W; meta.h = H;
  try {
    for (const name of names) {
      console.log(name);
      if (name === 'matte') {
        const A = await render({ rig: 'flat', debug: 4 }), B = await render({ rig: 'flat', debug: 4, noProp: true });
        const px = new Uint8Array(W * H * 4);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4;
          const car = Math.min(1, B[i + 2] / 0.5), house = Math.min(1, Math.max(0, (A[i + 2] - B[i + 2]) / 1.5));
          const open = Math.min(1, Math.min(A[i], A[i + 1]) / 8), sky = Math.max(0, Math.min(1, open - car - house));
          px[o] = Math.round(car * 255); px[o + 1] = Math.round(house * 255); px[o + 2] = Math.round(sky * 255); px[o + 3] = 255;
        }
        writePNG(path.join(outDir, 'matte.png'), px, W, H);
        continue;
      }
      const p = PLATES[name];
      const A = await render({ rig: p.rig, mode: p.mode || 0 });
      if (p.minus) { const B = await render({ rig: p.minus.rig, mode: p.minus.mode || 0 }); for (let i = 0; i < A.length; i++) A[i] = Math.max(0, A[i] - B[i]); }
      let max = 0; for (let i = 0; i < A.length; i += 4) max = Math.max(max, A[i], A[i + 1], A[i + 2]);
      max = Math.max(max, 1e-6);
      const hi = new Uint8Array(W * H * 4), lo = new Uint8Array(W * H * 4);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4;
        for (let c = 0; c < 3; c++) {
          const v = A[i + c], code = v <= 0 ? 0 : Math.max(0, Math.min(1023, Math.round(1023 * (1 + Math.log2(v / max) / STOPS))));
          hi[o + c] = code >> 2; lo[o + c] = (code & 3) * 85;
        }
        hi[o + 3] = lo[o + 3] = 255;
      }
      writePNG(path.join(outDir, name + '.png'), hi, W, H);
      writePNG(path.join(outDir, name + '.lo.png'), lo, W, H);
      meta[name] = { max };
      fs.writeFileSync(metaFile, JSON.stringify(meta, null, 1));
      console.log('  wrote', name, 'max', max.toFixed(4));
    }
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
