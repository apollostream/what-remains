#!/usr/bin/env node
// meter.cjs : measure a frame. Mean level, clipping, the four hues as displayed, and the frame hash.
//   node tools/meter.cjs --t 12.5,1:55            film frames        (--scene id --t 1,2 [--opts json] [--subframes N] for a scene)
//   node tools/meter.cjs --png out/stills/x.png   a still on disk (letterbox bars are removed first)
//   node tools/meter.cjs --chart                  the transform test: four hues from -2 to +4 stops through the look shader
//   node tools/meter.cjs --repeat 3 --t 100       determinism: the same frame rendered 3 times, alone and after others
// Common: --half   --json (machine-readable)   --timeline FILE
'use strict';
const { PW, PH, parseArgs, toFrame, startServer, launch, readPNG, measure } = require('./lib.cjs');
const sep = (a, b) => Math.abs((a - b + 540) % 360 - 180);

(async () => {
  const a = parseArgs(), out = [];
  if (a.png) {
    for (const f of String(a.png).split(',')) {
      let { w, h, rgba } = readPNG(f);
      const ah = Math.round(w * PH / PW);                        // crop to the active picture if the still is letterboxed
      if (h > ah) { const top = (h - ah) >> 1; rgba = rgba.subarray(top * w * 4, (top + ah) * w * 4); h = ah; }
      out.push(Object.assign({ file: f, size: `${w}x${h}` }, measure(rgba, w, h)));
    }
  } else {
    let got = null;
    const { server, base } = await startServer((k, buf) => { got = buf; });
    const { browser, page, info } = await launch(base, { scale: a.half ? 0.5 : +(a.scale || 1), timeline: a.timeline });
    try {
      if (a.chart) {
        const rows = await page.evaluate(() => window.film.hueChart(-2, 4, 0.5));
        let worstOA = 999, worstDrift = 0;
        for (const r of rows) {
          const oa = sep(r.orange.hue, r.amber.hue); r.orangeAmber = +oa.toFixed(1);
          if (r.orange.chroma >= 0.03 && r.amber.chroma >= 0.03) worstOA = Math.min(worstOA, oa);
        }
        const at0 = rows.find(r => Math.abs(r.stops) < 1e-9);
        for (const r of rows) for (const k of ['blue', 'orange', 'green', 'amber']) if (r[k].chroma >= 0.05) worstDrift = Math.max(worstDrift, sep(r[k].hue, at0[k].hue));
        out.push({ chart: rows, smallestOrangeAmberSeparation: +worstOA.toFixed(1), largestHueDrift: +worstDrift.toFixed(1),
          pass: worstOA >= 25 && worstDrift <= 6 });
      } else {
        const opts = a.opts ? JSON.parse(a.opts) : {}, reps = +(a.repeat || 1);
        const what = x => a.scene ? { scene: a.scene, t: +x, opts, subframes: +(a.subframes || 1) } : { frame: toFrame(x) };
        for (const x of String(a.t).split(',')) {
          const w = what(x), hashes = [];
          for (let k = 0; k < reps; k++) {
            if (k) await page.evaluate(w2 => window.film.grab(w2), a.scene ? { ...w, t: w.t + 0.5 * k } : { frame: Math.max(0, w.frame - 7 * k) });   // disturb the state first
            const m = await page.evaluate(w => window.film.meter(w), w);
            await page.evaluate(([w, u]) => window.film.grab(w, { post: u }), [w, base + '/sink/m']);
            const pic = measure(got, info.W, info.H);
            hashes.push(pic.hash);
            if (!k) out.push(Object.assign(a.scene ? { scene: a.scene, t: w.t } : { frame: w.frame }, m, pic, { hash: pic.hash }));
          }
          if (reps > 1) Object.assign(out[out.length - 1], { hashes, deterministic: hashes.every(h => h === hashes[0]) });
        }
      }
    } finally { await browser.close(); server.close(); }
  }
  if (a.json) { console.log(JSON.stringify(out, null, 1)); return; }
  for (const m of out) {
    if (m.chart) {
      console.log('stops   ' + ['blue', 'orange', 'green', 'amber'].map(k => k.padEnd(26)).join('') + 'orange-amber');
      for (const r of m.chart) console.log(String(r.stops.toFixed(1)).padStart(5) + '   ' + ['blue', 'orange', 'green', 'amber'].map(k =>
        `${r[k].code.join(',').padEnd(12)} h${String(r[k].hue).padStart(6)} C${r[k].chroma.toFixed(2)}  `).join('') + r.orangeAmber);
      console.log(`smallest orange-amber separation (chroma >= 0.03): ${m.smallestOrangeAmberSeparation} deg (need >= 25)`);
      console.log(`largest hue drift from the token (chroma >= 0.05): ${m.largestHueDrift} deg (need <= 6)   ${m.pass ? 'PASS' : 'FAIL'}`);
      continue;
    }
    console.log(`${m.file || (m.scene ? m.scene + ' t=' + m.t : 'frame ' + m.frame + ' (' + m.shot + ' t=' + m.t.toFixed(3) + ')')}  hash ${m.hash}` +
      (m.hashes ? `  x${m.hashes.length} ${m.deterministic ? 'IDENTICAL' : 'DIFFERENT ' + m.hashes.join(' ')}` : ''));
    console.log(`  mean code ${m.meanCode}   mean luminance ${m.meanLuminance}   clipped ${(m.clipped * 100).toFixed(3)}%` +
      (m.sceneLinearMean ? `   scene-linear mean ${m.sceneLinearMean.join(', ')}   exposure ${m.exposure}` : ''));
    if (m.hues) console.log('  through this look:  ' + Object.entries(m.hues).map(([k, v]) => `${k} ${v.shown.join(',')} h${v.hue} (token ${v.tokenHue})`).join('   '));
    console.log('  in the picture:     ' + Object.entries(m.huesInPicture).map(([k, v]) => `${k} ${(v.share * 100).toFixed(2)}%` + (v.hue !== null ? ` h${v.hue}` : '')).join('   '));
  }
  if (out.some(m => m.pass === false || m.deterministic === false)) process.exit(2);
})().catch(e => { console.error(e.message || e); process.exit(1); });
