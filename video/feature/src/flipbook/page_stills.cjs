#!/usr/bin/env node
// page_stills.cjs : FLIPBOOK stills of the real page (index.html, never modified) for reel 4, "The instrument".
// The same controls as src/page/capture.cjs (its clock, seed, vendored fonts, dark theme, no network); that file is untouched.
//   node src/flipbook/page_stills.cjs      ->  out/flipbook/stills/page/*.png (960 by 1080: an 800 by 900 window at 1.2) and boxes.json
const fs = require("fs"), path = require("path");
const FEATURE = path.resolve(__dirname, "..", ".."), REPO = path.resolve(FEATURE, "..", "..");
const OUT = path.join(FEATURE, "out", "flipbook", "stills", "page");
const PLAYWRIGHT = process.env.PLAYWRIGHT_DIR || "/home/mlthomps/projects/car-sim/node_modules/playwright";
const CHROMIUM = process.env.CHROMIUM_PATH || "/home/mlthomps/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";
const FONTS = path.join(FEATURE, "src", "fonts"), INDEX = path.join(REPO, "index.html");
const STEP = 1000 / 24, CSS = [800, 900], K = 1.2;
const INIT = () => {
  let now = 0, q = [], id = 0, seed = 20261225;
  performance.now = () => now;
  window.requestAnimationFrame = f => { q.push([++id, f]); return id; };
  window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
  window.__step = ms => { now += ms; const r = q; q = []; for (const [, f] of r) f(now); };
  Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style");
    st.textContent = "*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; } html { scrollbar-width: none; scroll-behavior: auto !important; } ::-webkit-scrollbar { display: none; }";
    document.head.appendChild(st);
  });
};
(async () => {
  const { chromium: pw } = require(PLAYWRIGHT);
  const browser = await pw.launch({ executablePath: CHROMIUM });
  const refused = new Set();
  const fontsCss = fs.readFileSync(path.join(FONTS, "fonts.css"), "utf8").replace(/url\("/g, 'url("https://fonts.gstatic.com/vendored/');
  const ctx = await browser.newContext({ viewport: { width: CSS[0], height: CSS[1] }, deviceScaleFactor: K, colorScheme: "dark" });
  await ctx.addInitScript(INIT);
  await ctx.route(u => u.protocol !== "file:", route => {
    const u = new URL(route.request().url());
    if (u.hostname === "fonts.googleapis.com") return route.fulfill({ contentType: "text/css", body: fontsCss });
    if (u.hostname === "fonts.gstatic.com" && u.pathname.startsWith("/vendored/"))
      return route.fulfill({ contentType: "font/ttf", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(path.join(FONTS, decodeURIComponent(path.basename(u.pathname)))) });
    refused.add(u.href); return route.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", e => { console.error("page error:", e.message); process.exitCode = 1; });
  await page.goto("file://" + INDEX);
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.evaluate(() => {
    const hit = library().filter(x => /used car/i.test(x[1].question));
    if (hit.length !== 1) throw new Error("library: " + hit.length + " used-car cases");
    openCase(hit[0][1], true);
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  });
  const run = async n => { for (let i = 0; i < n; i++) await page.evaluate(ms => __step(ms), STEP); };
  await run(96);
  fs.mkdirSync(OUT, { recursive: true });
  const boxes = {};
  const shot = async (name, y, find) => {
    await page.evaluate(y => scrollTo(0, y), Math.max(0, Math.round(y))); await run(12);
    const sy = await page.evaluate(() => scrollY);
    if (find) boxes[name] = await page.evaluate(find);
    boxes[name + "_scrollY"] = sy;
    await page.screenshot({ path: path.join(OUT, name + ".png"), type: "png", animations: "allow", caret: "hide" });
    console.log(name, "scrollY", sy, JSON.stringify(boxes[name] || ""));
  };
  const docY = sel => page.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(); return [b.top + scrollY, b.height]; }, sel);
  const s = await page.evaluate(() => { const b = document.getElementById("strata").getBoundingClientRect(); return { y: b.top + scrollY, gates: G.yw.slice(), act: C.act, p: M.p.slice() }; });
  console.log("case:", JSON.stringify(s));
  await shot("top", 0);
  for (let i = 0; i < s.gates.length; i++) await shot("clue" + (i + 1), s.y + s.gates[i] - 430);
  const [dy, dh] = await docY("#verdict .decide");
  const decideY = dy + dh / 2 - 520;
  const say = () => ({ pill: document.querySelector("#verdict .pill").textContent, advice: document.querySelector("#verdict .fact").textContent, bar: +document.getElementById("actBar").value });
  await shot("bar85", decideY, say);
  const setBar = v => page.evaluate(v => { const b = document.getElementById("actBar"); b.value = v; b.dispatchEvent(new Event("input", { bubbles: true })); }, v);
  await setBar(88); await run(6); await shot("bar88", decideY, say);
  await setBar(90); await run(6); await shot("bar90", decideY, say);
  await setBar(85); await run(6); await shot("bar85_back", decideY, say);
  // the mechanic's row with its dials open (the page's own button)
  await page.evaluate(() => { const bs = [...document.querySelectorAll("#rows button")].filter(b => /Adjust the dials/.test(b.textContent)); bs[2].click(); });
  await run(12);
  const g3 = s.y + s.gates[2];
  await shot("dials3", g3 - 300, () => [...document.querySelectorAll("#rows *")].filter(e => !e.children.length && /^\s*8\s*%?\s*$/.test(e.textContent || e.value || "")).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height, e.tagName]; }));
  await page.evaluate(() => { const bs = [...document.querySelectorAll("#rows button")].filter(b => /Hide the dials/.test(b.textContent)); if (bs[0]) bs[0].click(); });
  await run(6);
  // a new question, typed and not asked (the value only; no event, so nothing is answered)
  await page.evaluate(() => { const q = document.getElementById("question"); q.value = "Should I take the job?"; });
  await shot("question", 0);
  fs.writeFileSync(path.join(OUT, "boxes.json"), JSON.stringify({ _: "page_stills.cjs: what the page said in each still; boxes in CSS px of the window (times 1.2 for image px)", case: s, ...boxes }, null, 1));
  await browser.close();
  if (refused.size) console.log("refused (no network):", [...refused].join(" "));
})().catch(e => { console.error(e); process.exit(1); });
