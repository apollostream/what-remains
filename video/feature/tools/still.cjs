#!/usr/bin/env node
// still.cjs : how everyone looks at their work.
//   node tools/still.cjs --t 12.5,1:55,f8000            stills of the film at these times (seconds, m:ss, or f<frame>)
//   node tools/still.cjs --scene _demo --t 0,2,4         stills of one scene at local times (seconds)
//        [--opts '{"look":{"exposure":1}}'] [--subframes 8]
//   node tools/still.cjs --sheet 12 --from 0 --to 605    contact sheet: 12 evenly spaced frames, timecodes burned in
//        [--cols 4] [--scene id --from 0 --to 10]
// Common: --half (or --scale 0.5)   --letterbox (1920x1080 with bars at code 0)   --out DIR (default out/stills)   --name PREFIX
//         --timeline FILE (another cut than src/timeline.json)
'use strict';
const path = require('path');
const { ROOT, PW, PH, FPS, parseArgs, toFrame, startServer, launch, writePNG, fnv } = require('./lib.cjs');

(async () => {
  const a = parseArgs();
  if (!a.t && !a.sheet) { console.error(require('fs').readFileSync(__filename, 'utf8').split('\n').slice(1, 10).join('\n')); process.exit(1); }
  const scale = a.half ? 0.5 : +(a.scale || 1), outDir = path.resolve(ROOT, a.out || 'out/stills');
  const opts = a.opts ? JSON.parse(a.opts) : {}, N = +(a.subframes || 1);
  let got = null;
  const { server, base } = await startServer((key, buf) => { got = buf; });
  const { browser, page, info } = await launch(base, { scale, timeline: a.timeline });
  const what = x => a.scene ? { scene: a.scene, t: +x, opts, subframes: N } : { frame: typeof x === 'number' ? x : toFrame(x) };
  const tag = w => a.scene ? `${a.name || a.scene}_t${w.t.toFixed(3).padStart(8, '0')}` : `${a.name || 'film'}_${String(w.frame).padStart(6, '0')}`;
  try {
    if (a.sheet) {
      const n = +a.sheet, cols = +(a.cols || Math.min(n, n <= 4 ? n : n <= 12 ? 4 : n <= 30 ? 6 : 8));
      const from = a.scene ? +(a.from || 0) : toFrame(a.from || 0), to = a.scene ? +(a.to || 10) : (a.to ? toFrame(a.to) : info.frames);
      // evenly spaced, at the middle of each of n equal parts, so the first and last are not on cuts
      const list = Array.from({ length: n }, (_, k) => { const x = from + (to - from) * (k + 0.5) / n; return what(a.scene ? x : Math.floor(x)); });
      const r = await page.evaluate(([l, c, u]) => window.film.sheet(l, c, { post: u }), [list, cols, base + '/sink/sheet']);
      const file = path.join(outDir, `${a.name || (a.scene || 'film')}_sheet_${a.from || 0}-${a.to || 'end'}.png`.replace(/:/g, 'm'));
      writePNG(file, got, r.w, r.h);
      console.log(file, `${r.w}x${r.h}`, `${n} frames`);
    } else {
      for (const x of String(a.t).split(',')) {
        const w = what(x), r = await page.evaluate(([w, u]) => window.film.grab(w, { post: u }), [w, base + '/sink/still']);
        const bars = a.letterbox ? Math.round((info.W * 9 / 16 - info.H) / 2) : 0, file = path.join(outDir, tag(w) + (scale !== 1 ? '_s' + scale : '') + '.png');
        writePNG(file, got, info.W, info.H, bars);
        console.log(file, `${info.W}x${info.H + 2 * bars}`, `shot ${r.shot} t=${r.t.toFixed(3)}`, `hash ${fnv(got)}`, `${r.ms.toFixed(0)} ms`);
      }
    }
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
