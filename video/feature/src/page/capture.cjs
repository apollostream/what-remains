#!/usr/bin/env node
// capture.cjs : second unit. Films the real page (index.html at the repository root, never modified) for the
// credits, script S12 shots 4 and 5, one frame at a time.
//
//   node video/feature/src/page/capture.cjs [--out DIR] [--only usedcar,01,02,...,13] [--stills]
//   node video/feature/src/page/capture.cjs --app      the app unit's plates for S12 (ruling 45), into OUT/app/: see src/app/capture_app.cjs
//
// What is controlled, so that the footage is the same on every run:
//   - the page's clock (performance.now, requestAnimationFrame) is replaced by one this script advances by a
//     twenty-fourth of a second per frame; Math.random is seeded; CSS transitions are off;
//   - no network: the page's one outside request (its Google Fonts stylesheet) is answered from src/fonts/,
//     the same vendored files the film's own type uses; every other request is refused and reported;
//   - dark theme (which is the film's palette: ground #101317 and the four hues), no cursor, no scroll bar.
// Nothing else is injected: no layout, colour or text of the page is touched.
//
// Frames are 1920 by 804 (2.39:1) lossless PNG in OUT/<shot>/00000.png ...; OUT/shots.json says what is where.
//   usedcar   S12 shot 4. The used-car case, one scroll from the question down the river to the decision box.
//   01 .. 13  S12 shot 5. The thirteen cases in the script's order, locked off on each case's river.
// Both are a 1600 by 670 window at 1.2 times: the page's 16 px body type is 19 px in the frame, and three gates
// of a river fit the height of a 2.39:1 frame under the page's pinned belief bar (at 1.5 times only two do, and
// the scroll would have to run at 21 px a frame; here it peaks near 16).
// For the thirteen the window is cut from a wider page (2040), so the river stands right of the frame's
// lower-left corner, which the film keeps for the case's name and index, and the clue cards end inside the frame.

const fs = require("fs"), path = require("path");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; };
const FEATURE = path.resolve(__dirname, "..", ".."), REPO = path.resolve(FEATURE, "..", "..");
const OUT = path.resolve(opt("out", path.join(FEATURE, "out", "page")));
const PLAYWRIGHT = opt("playwright", process.env.PLAYWRIGHT_DIR || "/home/mlthomps/projects/car-sim/node_modules/playwright");
const CHROMIUM = opt("chromium", process.env.CHROMIUM_PATH || "/home/mlthomps/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell");
const FONTS = path.join(FEATURE, "src", "fonts");
const INDEX = path.join(REPO, "index.html");
const STILLS = args.includes("--stills");            // first, middle and last frame of each shot only (for looking)

const FPS = 24, FRAME_W = 1920, FRAME_H = 804, STEP = 1000 / FPS;
const PREROLL = 96;                                   // frames the river runs before the first frame is kept

// S12 shot 4. Frame counts: 12 of handle, 240 of shot (18 still, 192 travelling, 30 still), 12 of handle.
const USEDCAR = { css: [1600, 670], scale: 1.2, handle: 12, frames: 240, holdIn: 18, holdOut: 30, ramp: 36,
                  startAbove: 30,                     // CSS px of ground above the words THE QUESTION at the start
                  endBelow: 26,                       // CSS px of ground under the decision box at the end (the next section starts 40 under it)
                  match: /used car/i };
// S12 shot 5. 6 of handle, 30 of shot, 6 of handle each. `match` finds the case by its question in the page's
// own library; El Nino is not in that library and is opened through the page's own import, from examples/.
const CASES = [
  ["Bank text scam", /bank account is locked/i], ["DNA match", /matched his DNA/i], ["Screening test", /screening test/i],
  ["K2-18b life", /K2-18b/i], ["Amelia Earhart", /Amelia Earhart/i], ["Rookie quarterback", /rookie quarterback/i],
  ["Silent recruiter", /final interview/i], ["Layoffs", /layoffs/i], ["Quiet friend", /gone quiet/i],
  ["Government shutdown", /government shut down/i], ["Walnut headline", /walnuts/i], ["AI essay", /write this essay/i],
  ["El Nino", "examples/generated-el-nino-california.json"],
];
const THIRTEEN = { page: [2040, 670], css: [1600, 670], scale: 1.2, handle: 6, frames: 30,
                   gates: 3 };                        // the window is centred on the last three gates (all of them, in twelve cases)
const only = opt("only", "usedcar," + CASES.map((_, i) => String(i + 1).padStart(2, "0")).join(",")).split(",");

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

// position 0..1 at u 0..1: constant speed with a smoothstep ramp of length r at each end (peak speed 1 / (1 - r))
const sstep = x => x * x * (3 - 2 * x);
const travel = (u, r) => {
  u = Math.max(0, Math.min(1, u)); const v = 1 / (1 - r);
  const ramp = x => v * r * (x * x * x - x * x * x * x / 2);            // integral of smoothstep(x / r) * v
  if (u < r) return ramp(u / r);
  if (u > 1 - r) return 1 - ramp((1 - u) / r);
  return v * r / 2 + v * (u - r);
};

(async () => {
  const { chromium: pw } = require(PLAYWRIGHT);
  const browser = await pw.launch({ executablePath: CHROMIUM });
  const refused = new Set(), served = new Set(), shots = [];
  const fontsCss = fs.readFileSync(path.join(FONTS, "fonts.css"), "utf8").replace(/url\("/g, 'url("https://fonts.gstatic.com/vendored/');

  const openPage = async (viewport, scale) => {
    const ctx = await browser.newContext({ viewport: { width: viewport[0], height: viewport[1] }, deviceScaleFactor: scale, colorScheme: "dark" });
    await ctx.addInitScript(INIT);
    await ctx.route(u => u.protocol !== "file:", route => {
      const u = new URL(route.request().url());
      if (u.hostname === "fonts.googleapis.com") { served.add("fonts.css"); return route.fulfill({ contentType: "text/css", body: fontsCss }); }
      if (u.hostname === "fonts.gstatic.com" && u.pathname.startsWith("/vendored/")) {
        const file = decodeURIComponent(path.basename(u.pathname)); served.add(file);
        return route.fulfill({ contentType: "font/ttf", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(path.join(FONTS, file)) });
      }
      refused.add(u.href); return route.abort();
    });
    const page = await ctx.newPage();
    page.on("pageerror", e => { console.error("page error:", e.message); process.exitCode = 1; });
    await page.goto("file://" + INDEX);
    await page.evaluate(async () => { await document.fonts.ready; });
    const fonts = await page.evaluate(() => ["italic 500 46px 'Bodoni Moda'", "500 46px 'Bodoni Moda'", "400 16px 'Hanken Grotesk'", "600 16px 'Hanken Grotesk'", "500 12px 'Spline Sans Mono'"].filter(f => !document.fonts.check(f)));
    if (fonts.length) throw new Error("fonts not loaded from src/fonts: " + fonts.join(", "));
    return { ctx, page };
  };
  // open a case the way a visitor would: from the page's library, or through its import
  const openCase = async (page, how) => {
    const text = typeof how === "string" ? fs.readFileSync(path.join(REPO, how), "utf8") : null;
    await page.evaluate(([src, text]) => {
      if (text) return openCase(importCase(text), true);
      const hit = library().filter(x => new RegExp(src, "i").test(x[1].question));
      if (hit.length !== 1) throw new Error("the page's library has " + hit.length + " cases matching " + src);
      openCase(hit[0][1], true);
    }, [text ? null : how.source, text]);
    if (await page.evaluate(() => document.activeElement && document.activeElement !== document.body ? (document.activeElement.blur(), 1) : 0)) {}
    for (let i = 0; i < PREROLL; i++) await page.evaluate(ms => __step(ms), STEP);
  };
  // what the case is and where its river is, in CSS px of the document
  const survey = page => page.evaluate(() => {
    const doc = el => { const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; };
    const s = doc(document.getElementById("strata")), card = document.querySelector("#verdict .decide"), n = G.yw.length;
    if (!card) throw new Error("the page no longer has a .decide box; update capture.cjs");
    const shares = n ? (G.yw[n - 1] + G.z[n - 1] + G.bot - 26) / 2 : G.top + 26;      // where the page prints the last row of shares
    return { question: C.question, possibilities: C.hyps.map((h, i) => ({ name: h.name, colour: colors.s[i], share: M.p[i] })), clues: C.ev.length, actAt: C.act,
      strata: s, sharesY: s.y + shares, river: { x: s.x + G.x0, y: s.y + G.top, w: G.W, h: G.bot - G.top }, gates: G.yw.map(y => s.y + y),
      eyebrow: doc(document.querySelector(".ask .eyebrow")), questionBox: doc(document.getElementById("question")), verdict: doc(document.getElementById("verdict")), decision: doc(card),
      docH: document.documentElement.scrollHeight };
  });
  const film = async (page, name, frames, clip, each) => {
    const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const keep = STILLS ? new Set([0, frames >> 1, frames - 1]) : null;
    for (let f = 0; f < frames; f++) {
      await each(f);
      await page.evaluate(ms => __step(ms), STEP);
      if (!keep || keep.has(f)) await page.screenshot({ path: path.join(dir, String(f).padStart(5, "0") + ".png"), type: "png", clip, animations: "allow", caret: "hide" });
    }
    console.log(`${name}: ${frames} frames`);
  };
  const r1 = x => Math.round(x * 10) / 10;
  const toFrame = (b, k, ox, oy) => ({ x: r1((b.x - ox) * k), y: r1((b.y - oy) * k), w: r1(b.w * k), h: r1(b.h * k) });

  // ---- the app unit's plates for S12 (ruling 45): node src/page/capture.cjs --app  ->  out/page/app/ (src/app/capture_app.cjs)
  if (args.includes("--app")) { await require("../app/capture_app.cjs")({ fs, path, openPage, openCase, OUT, STEP, CASES, USEDCAR, PREROLL }); await browser.close(); if (refused.size) console.log("refused (no network):", [...refused].join(" ")); return; }

  // ---- S12 shot 4: the used car, one scroll from the question to the decision
  if (only.includes("usedcar")) {
    const U = USEDCAR, k = U.scale, { ctx, page } = await openPage(U.css, k);
    await openCase(page, U.match);
    const s = await survey(page);
    const snap = y => Math.round(y * k) / k;                               // whole device pixels, so type stays crisp
    const y0 = snap(s.eyebrow.y - U.startAbove);
    const y1 = snap(Math.min(s.docH - U.css[1], s.decision.y + s.decision.h + U.endBelow - U.css[1]));   // the decision box sits on the bottom of the frame
    const total = U.frames + 2 * U.handle, ys = [];
    for (let f = 0; f < total; f++) {
      const g = f - U.handle, u = (g - U.holdIn) / (U.frames - U.holdIn - U.holdOut);
      ys.push(snap(y0 + (y1 - y0) * travel(u, U.ramp / (U.frames - U.holdIn - U.holdOut))));
    }
    await film(page, "usedcar", total, undefined, f => page.evaluate(y => scrollTo(0, y), ys[f]));
    const got = await page.evaluate(() => scrollY);
    if (Math.abs(got - y1) > 1) throw new Error(`the scroll ended at ${got}, not ${y1}`);
    const speed = Math.max(...ys.slice(1).map((y, i) => y - ys[i])) * k;
    shots.push({ shot: "usedcar", script: "S12 shot 4", dir: "usedcar", frames: total, handleIn: U.handle, handleOut: U.handle, body: U.frames,
      cssViewport: U.css, scale: k, question: s.question, clues: s.clues, actAt: s.actAt,
      possibilities: s.possibilities.map(p => ({ name: p.name, colour: p.colour, share: +p.share.toFixed(6) })),
      move: { holdIn: U.holdIn, holdOut: U.holdOut, fromScrollY: y0, toScrollY: y1, peakPxPerFrame: r1(speed) },
      _: "Frame px = (document CSS px - scrollY) * scale. `at` gives the frame y of the page's parts on the first and last frame; scrollY lists every frame.",
      river: { x: r1(s.river.x * k), w: r1(s.river.w * k), h: r1(s.river.h * k), yFirst: r1((s.river.y - y0) * k), yLast: r1((s.river.y - y1) * k) },
      gatesYFirst: s.gates.map(y => r1((y - y0) * k)), gatesYLast: s.gates.map(y => r1((y - y1) * k)),
      at: { questionFirst: toFrame(s.questionBox, k, 0, y0), decisionLast: toFrame(s.decision, k, 0, y1) },
      scrollY: ys });
    await ctx.close();
  }

  // ---- S12 shot 5: the thirteen, each locked off on its river
  const T = THIRTEEN, kt = T.scale;
  let ctxT = null;
  for (let n = 0; n < CASES.length; n++) {
    const id = String(n + 1).padStart(2, "0"); if (!only.includes(id)) continue;
    if (ctxT) await ctxT.ctx.close();
    ctxT = await openPage(T.page, kt);                                     // a fresh page each: no case leaks into the next one's menu
    const page = ctxT.page;
    await openCase(page, CASES[n][1]);
    const s = await survey(page);
    // the window: the page keeps its belief bar pinned to the top of the window, so the river is seen in what is
    // left under it. That space is centred on the last three gates; the river runs on out of the bottom.
    const snap = y => Math.round(y * kt) / kt;
    const seen = s.gates.slice(-T.gates), mid = seen.length ? (seen[0] + seen[seen.length - 1]) / 2 : s.river.y + s.river.h / 2;
    let top = 0, bar = 0;
    for (let pass = 0; pass < 3; pass++) {
      top = snap(Math.max(0, Math.min(s.docH - T.css[1], mid - (bar + T.css[1]) / 2)));
      await page.evaluate(y => scrollTo(0, y), top);
      bar = await page.evaluate(() => Math.max(0, document.getElementById("now").getBoundingClientRect().bottom));
    }
    const left = snap(s.strata.x - (T.css[0] - s.strata.w - 20));            // the cards end 20 CSS px inside the right edge
    if (left < 0 || left + T.css[0] > T.page[0]) throw new Error("the window does not fit the page: left " + left);
    const total = T.frames + 2 * T.handle;
    await film(page, id, total, { x: left, y: 0, width: T.css[0], height: T.css[1] }, async () => {});
    shots.push({ shot: id, script: "S12 shot 5", index: n + 1, name: CASES[n][0], dir: id, frames: total, handleIn: T.handle, handleOut: T.handle, body: T.frames,
      cssViewport: T.css, scale: kt, question: s.question, clues: s.clues, actAt: s.actAt,
      possibilities: s.possibilities.map(p => ({ name: p.name, colour: p.colour, share: +p.share.toFixed(6) })),
      river: toFrame(s.river, kt, left, top),                               // in frame px; y may be negative (the river starts above the frame)
      riverVisible: (() => { const r = toFrame(s.river, kt, left, top), y = Math.max(bar * kt, r.y), b = Math.min(FRAME_H, r.y + r.h); return { x: r.x, y: r1(y), w: r.w, h: r1(b - y) }; })(),
      gatesY: s.gates.map(y => r1((y - top) * kt)), gatesInFrame: s.gates.filter(y => y > top + bar + 20 && y < top + T.css[1] - 20).length,
      beliefBar: { y: 0, h: r1(bar * kt) },                                 // the page's own pinned bar and legend: the answer, in the page's words
      clearLeft: { x: 0, y: 0, w: r1((s.strata.x - left) * kt), h: FRAME_H } });
  }
  if (ctxT) await ctxT.ctx.close();
  await browser.close();

  if (refused.size) console.log("refused (no network):", [...refused].join(" "));
  // merge with what an earlier partial run wrote, so --only does not lose the other shots
  const file = path.join(OUT, "shots.json");
  let prev = []; try { prev = JSON.parse(fs.readFileSync(file, "utf8")).shots; } catch (e) {}
  const order = ["usedcar", ...CASES.map((_, i) => String(i + 1).padStart(2, "0"))];
  const all = order.map(id => shots.find(s => s.shot === id) || prev.find(s => s.shot === id)).filter(Boolean);
  if (!STILLS) fs.writeFileSync(file, JSON.stringify({
    _: "Footage of the real page for S12 shots 4 and 5, written by src/page/capture.cjs. Frames are <dir>/%05d.png from 00000. All positions are in frame pixels (1920 by 804) unless a key says scrollY or css. The colours are the page's own series colours for that case; the film sets none of them.",
    fps: FPS, width: FRAME_W, height: FRAME_H, format: "png", page: "index.html", theme: "dark", fontsFrom: "src/fonts", fontsServed: [...served].sort(), shots: all }, null, 1) + "\n");
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
