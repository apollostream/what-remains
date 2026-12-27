#!/usr/bin/env node
// check.cjs : is src/app/river.js still the page's river?  node src/app/check.cjs   (after: node src/page/capture.cjs --app)
// Draws the port on a canvas the size of the page's own #base, with the page's fonts, at the four moments of the
// page's animation that the capture photographed (out/page/app/ref_*.png: the page's canvas, pixel for pixel), and
// compares. Exits non-zero if more than 0.1% of the pixels differ by more than 12 codes in any channel.
const fs = require("fs"), path = require("path");
const FEATURE = path.resolve(__dirname, "..", ".."), DIR = path.join(FEATURE, "out", "page", "app"), FONTS = path.join(FEATURE, "src", "fonts");
const PLAYWRIGHT = process.env.PLAYWRIGHT_DIR || "/home/mlthomps/projects/car-sim/node_modules/playwright";
const CHROMIUM = process.env.CHROMIUM_PATH || "/home/mlthomps/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";
(async () => {
  const app = JSON.parse(fs.readFileSync(path.join(DIR, "app.json"), "utf8"));
  const src = fs.readFileSync(path.join(__dirname, "river.js"), "utf8").replace(/^export /gm, "");
  const { chromium } = require(PLAYWRIGHT), browser = await chromium.launch({ executablePath: CHROMIUM });
  const page = await browser.newPage();
  const font = f => "data:font/ttf;base64," + fs.readFileSync(path.join(FONTS, f)).toString("base64");
  await page.setContent(`<style>@font-face{font-family:"Spline Sans Mono";src:url(${font("SplineSansMono[wght].ttf")});font-weight:400 600}</style><body style="font-family:'Spline Sans Mono'">x</body>`);
  await page.evaluate(async () => { await document.fonts.load('600 12px "Spline Sans Mono"'); await document.fonts.load('500 11.5px "Spline Sans Mono"'); await document.fonts.ready; });
  await page.addScriptTag({ content: src + "\nwindow.R = { chain, drawBase };" });
  let bad = 0;
  for (const ref of app.refs) {
    const r = await page.evaluate(async ([app, a, url]) => {
      const G = app.G, w = Math.round(G.w * G.dpr), h = Math.round(G.h * G.dpr);
      const img = new Image(); img.src = url; await img.decode();
      const rc = new OffscreenCanvas(w, h), rg = rc.getContext("2d"); rg.drawImage(img, 0, 0);
      const pc = new OffscreenCanvas(w, h), pg = pc.getContext("2d"); pg.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
      R.drawBase(pg, app.usedcar, R.chain(app.usedcar, a), G, app.usedcar.colours);
      const A = rg.getImageData(0, 0, w, h).data, B = pg.getImageData(0, 0, w, h).data; let n = 0, max = 0, sum = 0;
      for (let i = 0; i < A.length; i += 4) { let d = 0; for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(A[i + c] - B[i + c])); if (d > 12) n++; if (d > max) max = d; sum += d; }
      return { size: [img.width, img.height, w, h], over: n, share: n / (w * h), max, mean: sum / (w * h) };
    }, [app, ref.anim, "data:image/png;base64," + fs.readFileSync(path.join(DIR, ref.file)).toString("base64")]);
    const ok = r.size[0] === r.size[2] && r.size[1] === r.size[3] && r.share < 0.001; if (!ok) bad++;
    console.log(`${ok ? "ok  " : "FAIL"} anim ${JSON.stringify(ref.anim)}: ${r.size[2]} by ${r.size[3]}; ${r.over} px differ by more than 12 codes (${(r.share * 100).toFixed(4)}%), worst ${r.max}, mean ${r.mean.toFixed(4)}`);
  }
  await browser.close();
  if (bad) { console.error("src/app/river.js no longer draws what index.html draws"); process.exit(1); }
  console.log("src/app/river.js draws the page's river");
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
