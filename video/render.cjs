#!/usr/bin/env node
// Renders video/film.html frame by frame and joins the frames with the score.
//
//   node video/render.cjs --stills 4,8,20,27.6,30     write single frames to OUT/stills (for checking)
//   node video/render.cjs --draft                     960x540, 15 frames a second: a quick look
//   node video/render.cjs                             1920x1080, 30 frames a second: the film
//
// Options: --out DIR (default video/out), --playwright DIR, --chromium PATH, --score FILE (default OUT/score.wav).
// Needs the Node Playwright package with a Chromium, ffmpeg, and network access for the three Google Fonts.

const fs = require("fs"), path = require("path"), { spawnSync } = require("child_process");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; };
const has = n => args.includes("--" + n);
const here = __dirname, out = path.resolve(opt("out", path.join(here, "out")));
const pwDir = opt("playwright", process.env.PLAYWRIGHT_DIR || "playwright");
const chromium = opt("chromium", process.env.CHROMIUM_PATH || undefined);
const draft = has("draft"), fps = draft ? 15 : 30, scale = draft ? .5 : 1;
const FONTS = ['italic 500 100px "Bodoni Moda"', '400 40px "Hanken Grotesk"', '600 40px "Hanken Grotesk"', '300 40px "Hanken Grotesk"', '500 30px "Spline Sans Mono"'];

(async () => {
  const { chromium: pw } = require(pwDir);
  const browser = await pw.launch(chromium ? { executablePath: chromium } : {});
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale })).newPage();
  page.on("pageerror", e => { console.error("page error:", e.message); process.exitCode = 1; });
  const app = path.join(out, "app");
  if (!fs.existsSync(path.join(app, "dial"))) throw new Error("no app footage in " + app + ": run capture.cjs with the same --out first");
  await page.goto("file://" + path.join(here, "film.html") + "?still=1&app=" + encodeURIComponent("file://" + app));
  // a missing font would be replaced silently, so check each one
  const loaded = await page.evaluate(async fonts => { await Promise.all(fonts.map(f => document.fonts.load(f))); await document.fonts.ready; return fonts.map(f => document.fonts.check(f)); }, FONTS);
  if (loaded.includes(false)) throw new Error("fonts did not load: " + FONTS.filter((f, i) => !loaded[i]).join("; "));
  const dur = await page.evaluate(() => DUR), stage = page.locator("#stage");
  fs.mkdirSync(out, { recursive: true });

  if (has("stills")) {
    const dir = path.join(out, "stills"); fs.mkdirSync(dir, { recursive: true });
    for (const t of opt("stills", "").split(",").map(Number)) { await page.evaluate(t => frame(t), t); await stage.screenshot({ path: path.join(dir, `t${t.toFixed(1).padStart(5, "0")}.png`) }); }
    console.log("stills in " + dir); return browser.close();
  }

  const dir = path.join(out, draft ? "frames-draft" : "frames"); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const n = Math.round(dur * fps), t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => frame(t), i / fps);
    await stage.screenshot({ path: path.join(dir, String(i).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 95 });
    if (i % 300 === 0) console.log(`frame ${i} of ${n} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  await browser.close();
  const score = opt("score", path.join(out, "score.wav")), mp4 = path.join(out, draft ? "what-remains-draft.mp4" : "what-remains-used-car.mp4");
  const a = ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(dir, "%05d.jpg")];
  if (fs.existsSync(score)) a.push("-i", score, "-c:a", "aac", "-b:a", "256k", "-shortest"); else console.log("no score at " + score + ": the film will be silent");
  a.push("-c:v", "libx264", "-preset", "slow", "-crf", draft ? "23" : "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4);
  const r = spawnSync("ffmpeg", a, { stdio: "inherit" }); if (r.status !== 0) throw new Error("ffmpeg failed");
  console.log("wrote " + mp4);
})().catch(e => { console.error(e.message); process.exit(1); });
