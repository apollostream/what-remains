#!/usr/bin/env node
// bakeK.cjs : Shot K's 120 frames, drawn once and kept (ruling 30; src/scenes/shotK.js reads them back).
//   node src/world/bakeK.cjs --scale 0.5              all 120 frames at half size (about 3 minutes on a quiet machine)
//   node src/world/bakeK.cjs --from 0 --to 30         full size, frames 0 to 29: about 16 s a frame, so bake it in
//                                                     four runs of thirty (each under ten minutes); runs add up
//   node src/world/bakeK.cjs --scale 0.5 --rekey      after a change to the sources that should not change the picture: draw
//                                                     three frames live and, if they are the baked frames to the bit, keep the
//                                                     bake under the new key (then checks)
//   node src/world/bakeK.cjs --scale 0.5 --check      draw nothing: read three baked frames back in a fresh page and
//                                                     compare their hashes with the hashes of the live frames
// Writes out/cache/shotK/s<scale>/k000.bin .. k119.bin (scene-linear RGB, half floats, bottom row first) and
// manifest.json: { key, w, h, frames: { k: hash of the graded frame as it was drawn live } }. The key is the
// scene's own (a hash of the world's sources): when it changes the old frames are dropped and the scene draws live
// until they are baked again. A bake ends with --check unless --nocheck.
'use strict';
const path = require('path'), fs = require('fs');
const { ROOT, parseArgs, startServer, launch, fnv } = require('../../tools/lib.cjs');

(async () => {
  const a = parseArgs(), scale = +(a.scale || 1), from = +(a.from || 0), to = +(a.to || 120);
  const dir = path.join(ROOT, 'out/cache/shotK', 's' + scale), mf = path.join(dir, 'manifest.json');
  fs.mkdirSync(dir, { recursive: true });
  let still = null;
  const { server, base } = await startServer((key, buf) => { if (key === 'still') still = buf; else fs.writeFileSync(path.join(dir, key + '.bin'), buf); });
  const state = page => page.evaluate(async () => { const m = await import('/src/scenes/shotK.js'); return { key: m.cache.key, on: m.cache.on, used: m.cache.used }; });
  const grab = async (page, k, opts) => { await page.evaluate(([k, o, u]) => window.film.grab({ scene: 'shotK', t: k / 24, opts: o }, { post: u }), [k, opts, base + '/sink/still']); return fnv(still); };
  try {
    if (a.rekey) {                                                      // the sources changed but perhaps not the picture: three frames drawn live say
      const m = JSON.parse(fs.readFileSync(mf, 'utf8')), have = Object.keys(m.frames).map(Number).sort((x, y) => x - y);
      const { browser, page } = await launch(base, { scale });
      try {
        let bad = 0;
        for (const k of [have[0], have[Math.floor(have.length / 2)], have[have.length - 1]]) { const h = await grab(page, k, { live: true }); if (h !== m.frames[k]) bad++; console.log(`rekey frame ${k}: live now ${h}, baked ${m.frames[k]} ${h === m.frames[k] ? 'equal' : 'DIFFERENT'}`); }
        const key = (await state(page)).key;
        if (bad) { console.log('the picture has changed: bake again'); process.exitCode = 1; return; }
        console.log(`key ${m.key} -> ${key}`); m.key = key; fs.writeFileSync(mf, JSON.stringify(m));
      } finally { await browser.close(); }
    } else if (!a.check) {
      const { browser, page, info } = await launch(base, { scale });
      try {
        await grab(page, 0, { quality: 'draft' });                      // initialises the scene (and so its key)
        const key = (await state(page)).key;
        let m = { key, w: info.W, h: info.H, frames: {} };
        if (fs.existsSync(mf)) { const old = JSON.parse(fs.readFileSync(mf, 'utf8')); if (old.key === key && old.w === info.W) m = old; }
        if (!Object.keys(m.frames).length) for (const f of fs.readdirSync(dir)) if (f.endsWith('.bin')) fs.unlinkSync(path.join(dir, f));   // stale frames go
        const t0 = Date.now();
        for (let k = from; k < to; k++) {
          m.frames[k] = await grab(page, k, { bake: base + '/sink' });
          fs.writeFileSync(mf, JSON.stringify(m));
          if ((k - from) % 10 === 9 || k === to - 1) console.log(`frame ${k}  ${m.frames[k]}  ${((Date.now() - t0) / (k - from + 1) / 1000).toFixed(1)} s a frame`);
        }
        console.log(`${dir}: ${Object.keys(m.frames).length} of 120 frames, key ${key}`);
      } finally { await browser.close(); }
      if (a.nocheck) return;
    }
    const m = JSON.parse(fs.readFileSync(mf, 'utf8')), have = Object.keys(m.frames).map(Number).sort((x, y) => x - y);
    const { browser, page } = await launch(base, { scale });
    try {
      let bad = 0; const pick = [...new Set([have[0], have[Math.floor(have.length / 2)], have[have.length - 1]])];
      for (const k of pick) { const h = await grab(page, k, {}); if (h !== m.frames[k]) bad++; console.log(`check frame ${k}: baked ${h}, live ${m.frames[k]} ${h === m.frames[k] ? 'equal' : 'DIFFERENT'}`); }
      const s = await state(page);
      console.log(s.on && s.used === pick.length && !bad ? `the bake is in use and its frames are the live frames (key ${s.key})` : `NOT IN USE or different: on ${s.on}, read ${s.used} of ${pick.length}, key ${s.key} against ${m.key}`);
      if (!s.on || s.used !== pick.length || bad) process.exitCode = 1;
    } finally { await browser.close(); }
  } finally { server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
