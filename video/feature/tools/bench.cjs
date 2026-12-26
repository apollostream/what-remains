#!/usr/bin/env node
// bench.cjs : seconds per frame for each kind of pass, at full size, on this machine. The numbers in ENGINE.md.
//   node tools/bench.cjs [--half] [--frames 10]      (run it when the machine is otherwise idle)
'use strict';
const { parseArgs, startServer, launch } = require('./lib.cjs');
const CASES = [
  ['empty scene + the look + read-back (the floor)', {}, 1],
  ['  the same, and delivery to Node', {}, 1, true],
  ['full-screen fbm, 5 octaves', { fbm: 1 }, 1],
  ['domain-warped fbm (3 fbm per pixel)', { warp: 1 }, 1],
  ['10,000 points, 4 px', { points: 10000 }, 1],
  ['10,000 points, 4 px, buffer kept (no upload)', { points: 10000, keep: 1 }, 1],
  ['60,000 points, 4 px', { points: 60000 }, 1],
  ['200,000 points, 4 px', { points: 200000 }, 1],
  ['1,000,000 points, 4 px', { points: 1000000 }, 1],
  ['60,000 points, 16 px', { points: 60000, size: 16 }, 1],
  ['10,000 quads, 4 px', { quads: 10000 }, 1],
  ['200,000 quads, 4 px', { quads: 200000 }, 1],
  ['Canvas2D layer, full frame, 12 lines, upload + composite', { layer: 1 }, 1],
  ['type hook (one caption; clears and uploads the type layer)', { type: 1 }, 1],
  ['renderScene x1 full size (_demo) + blit', { nested: 1 }, 1],
  ['renderScene x100 at 192 by 80 (_demo) + 100 blits', { nested: 100, small: 1 }, 1],
  ['_demo alone, 1 sub-frame', 'demo', 1],
  ['_demo alone, 8 sub-frames', 'demo', 8],
  ['fbm, 4 sub-frames', { fbm: 1 }, 4],
  ['fbm, 8 sub-frames', { fbm: 1 }, 8],
];
(async () => {
  const a = parseArgs(), n = +(a.frames || 10);
  const { server, base } = await startServer(() => {});
  const { browser, page, info } = await launch(base, { scale: a.half ? 0.5 : 1 });
  console.log(info.renderer, `${info.W}x${info.H}`);
  for (const [name, opts, N, post] of CASES) {
    const ms = [];
    for (let k = 0; k < n + 2; k++) {
      const what = opts === 'demo' ? { scene: '_demo', t: 2 + k / 24, subframes: N } : { scene: '_bench', t: k / 24, opts, subframes: N };
      const t0 = Date.now(), r = await page.evaluate(([w, u]) => window.film.grab(w, { post: u }), [what, post ? base + '/sink/b' : null]);
      if (k >= 2) ms.push(post ? Date.now() - t0 : r.ms);
    }
    ms.sort((x, y) => x - y);
    console.log((ms[ms.length >> 1] / 1000).toFixed(3) + ' s   ' + name);
  }
  await browser.close(); server.close();
})().catch(e => { console.error(e.message || e); process.exit(1); });
