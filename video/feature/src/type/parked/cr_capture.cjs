#!/usr/bin/env node
// cr_capture.cjs : the credits' own second unit (the title designer's; src/page/capture.cjs is left as it was).
// Films the real page (index.html at the repository root, never modified) again, for the three pictures the first
// capture could not give the credits. The clock, the seed, the fonts and the refusal of the network are those of
// src/page/capture.cjs, repeated here word for word so that the two captures show the same page.
//
//   node src/scenes/cr_capture.cjs [--only page,rivers,delta] [--cases 01,02,...] [--stills]
//
//   out/credits/page/%05d.png        S12 shot 4. The used-car case in a window only 48 CSS px wider than the page's
//                                    own column each side (1216 by 500), at 2 times: the page fills the sheet and
//                                    its 16 px body type is 32 px in the capture. One scroll, question to decision.
//   out/credits/river/NN/%05d.png    S12 shot 5. The page's RIVER for case NN and nothing else: its two canvases
//                                    (the bands with the page's own labels, and the drifting worlds) laid over the
//                                    page's paper, pixel for pixel at the canvas's own 2 times. A window 320 CSS px
//                                    high on the gate where the shares change most, travelling downstream one
//                                    canvas pixel a frame. No card, no button: no DOM at all.
//   out/credits/river/NN/now.png     The page's pinned BELIEF NOW bar for that case (its bar and its legend).
//   out/credits/delta/NN.png         S12 shot 6. The whole river of case NN, bands only. For this one picture the
//                                    canvas's text calls are switched off (the labels and gate numbers are drawn
//                                    in the canvas, so no style can hide them); the bands are redrawn by the
//                                    page's own drawBase(). Nothing else is touched.
//   out/credits/shots.json           What is where.
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; };
const FEATURE = path.resolve(__dirname, "..", ".."), REPO = path.resolve(FEATURE, "..", "..");
const OUT = path.resolve(opt("out", path.join(FEATURE, "out", "credits")));
const PLAYWRIGHT = opt("playwright", process.env.PLAYWRIGHT_DIR || "/home/mlthomps/projects/car-sim/node_modules/playwright");
const CHROMIUM = opt("chromium", process.env.CHROMIUM_PATH || "/home/mlthomps/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell");
const FONTS = path.join(FEATURE, "src", "fonts"), INDEX = path.join(REPO, "index.html");
const STILLS = args.includes("--stills");
const FPS = 24, STEP = 1000 / FPS, PREROLL = 96, SCALE = 2;
const PAGE = { css: [1216, 522], handle: 12, frames: 240, holdIn: 14, holdOut: 26, ramp: 40, startAbove: 39, endBelow: 100, match: /used car/i };
const RIVER = { css: [1216, 1400], frames: 30, window: 320, drift: 0.5 };       // CSS px; drift a frame (one canvas pixel)
const CASES = [
  ["Bank text scam", /bank account is locked/i], ["DNA match", /matched his DNA/i], ["Screening test", /screening test/i],
  ["K2-18b life", /K2-18b/i], ["Amelia Earhart", /Amelia Earhart/i], ["Rookie quarterback", /rookie quarterback/i],
  ["Silent recruiter", /final interview/i], ["Layoffs", /layoffs/i], ["Quiet friend", /gone quiet/i],
  ["Government shutdown", /government shut down/i], ["Walnut headline", /walnuts/i], ["AI essay", /write this essay/i],
  ["El Nino", "examples/generated-el-nino-california.json"],
];
const only = opt("only", "page,rivers,delta").split(","), cases = opt("cases", CASES.map((_, i) => String(i + 1).padStart(2, "0")).join(",")).split(",");

const INIT = () => {
  let now = 0, q = [], id = 0, seed = 20261225;
  performance.now = () => now;
  window.requestAnimationFrame = f => { q.push([++id, f]); return id; };
  window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
  window.__step = ms => { now += ms; const r = q; q = []; for (const [, f] of r) f(now); };
  Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style");
    st.textContent = "*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; } html { scrollbar-width: none; scroll-behavior: auto !important; } ::-webkit-scrollbar { display: none; }"
      // Two rules of the page's own stylesheet are loosened for the film, and only these (dailies, round 2): the page cuts a
      // possibility's name short behind its slider and ends a legend entry in an ellipsis when its column is narrow; on a
      // cinema frame a truncated string reads as a mistake. The name's column takes the room the slider can spare, and
      // the legend is allowed its whole names. index.html itself is never modified.
      + " .hyp { grid-template-columns: 20px minmax(0, 4.4fr) minmax(70px, 1fr) 46px 22px !important; } .legend em { max-width: none !important; }";
    document.head.appendChild(st);
  });
};
const sstep = x => x * x * (3 - 2 * x);
const travel = (u, r) => {
  u = Math.max(0, Math.min(1, u)); const v = 1 / (1 - r);
  const ramp = x => v * r * (x * x * x - x * x * x * x / 2);
  if (u < r) return ramp(u / r);
  if (u > 1 - r) return 1 - ramp((1 - u) / r);
  return v * r / 2 + v * (u - r);
};
// an 8-bit RGB PNG from RGBA bytes (the film's decoder, cr_footage.js, reads exactly this kind)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(rgba, w, h) {
  const stride = w * 3, raw = Buffer.alloc(h * (stride + 1));
  for (let y = 0; y < h; y++) { const o = y * (stride + 1); raw[o] = 1;                    // filter: Sub
    for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) raw[o + 1 + x * 3 + c] = (rgba[(y * w + x) * 4 + c] - (x ? rgba[(y * w + x - 1) * 4 + c] : 0)) & 255; }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]);
}

(async () => {
  const { chromium: pw } = require(PLAYWRIGHT);
  const browser = await pw.launch({ executablePath: CHROMIUM });
  const refused = new Set(), shots = [];
  const fontsCss = fs.readFileSync(path.join(FONTS, "fonts.css"), "utf8").replace(/url\("/g, 'url("https://fonts.gstatic.com/vendored/');
  const openPage = async viewport => {
    const ctx = await browser.newContext({ viewport: { width: viewport[0], height: viewport[1] }, deviceScaleFactor: SCALE, colorScheme: "dark" });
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
    const fonts = await page.evaluate(() => ["italic 500 46px 'Bodoni Moda'", "500 46px 'Bodoni Moda'", "400 16px 'Hanken Grotesk'", "600 16px 'Hanken Grotesk'", "500 12px 'Spline Sans Mono'"].filter(f => !document.fonts.check(f)));
    if (fonts.length) throw new Error("fonts not loaded from src/fonts: " + fonts.join(", "));
    return { ctx, page };
  };
  const openCase = async (page, how) => {
    const text = typeof how === "string" ? fs.readFileSync(path.join(REPO, how), "utf8") : null;
    await page.evaluate(([src, text]) => {
      if (text) return openCase(importCase(text), true);
      const hit = library().filter(x => new RegExp(src, "i").test(x[1].question));
      if (hit.length !== 1) throw new Error("the page's library has " + hit.length + " cases matching " + src);
      openCase(hit[0][1], true);
    }, [text ? null : how.source, text]);
    await page.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
    for (let i = 0; i < PREROLL; i++) await page.evaluate(ms => __step(ms), STEP);
  };
  const survey = page => page.evaluate(() => {
    const doc = el => { const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; };
    const s = doc(document.getElementById("strata")), card = document.querySelector("#verdict .decide");
    return { question: C.question, possibilities: C.hyps.map((h, i) => ({ name: h.name, colour: colors.s[i], share: M.p[i] })), clues: C.ev.length,
      strata: s, G: { w: G.w, h: G.h, x0: G.x0, W: G.W, top: G.top, bot: G.bot, yw: G.yw, z: G.z, dpr: G.dpr }, stages: D.stages, waist: D.wa,
      eyebrow: doc(document.querySelector(".ask .eyebrow")), decision: doc(card), wrap: doc(document.querySelector(".wrap")), docH: document.documentElement.scrollHeight,
      paper: colors.paper, body: getComputedStyle(document.body).backgroundColor };
  });
  const r1 = x => Math.round(x * 10) / 10, dir = d => { const p = path.join(OUT, d); fs.rmSync(p, { recursive: true, force: true }); fs.mkdirSync(p, { recursive: true }); return p; };
  const name = f => String(f).padStart(5, "0") + ".png";

  // ---- the page: one scroll from the question to the decision
  if (only.includes("page")) {
    const U = PAGE, { ctx, page } = await openPage(U.css);
    await openCase(page, U.match);
    const s = await survey(page), snap = y => Math.round(y * SCALE) / SCALE;
    const y0 = snap(s.eyebrow.y - U.startAbove), y1 = snap(Math.min(s.docH - U.css[1], s.decision.y + s.decision.h + U.endBelow - U.css[1]));
    const total = U.frames + 2 * U.handle, ys = [], bar = [], d = dir("page"), keep = STILLS ? new Set([U.handle, total >> 1, total - 1 - U.handle]) : null;
    for (let f = 0; f < total; f++) { const u = (f - U.handle - U.holdIn) / (U.frames - U.holdIn - U.holdOut);
      ys.push(snap(y0 + (y1 - y0) * travel(u, U.ramp / (U.frames - U.holdIn - U.holdOut)))); }
    for (let f = 0; f < total; f++) {
      await page.evaluate(y => scrollTo(0, y), ys[f]);
      await page.evaluate(ms => __step(ms), STEP);
      bar.push(await page.evaluate(() => { const b = document.getElementById("now").getBoundingClientRect(); return [Math.round(b.top * 2) / 2, Math.round(b.bottom * 2) / 2]; }));
      if (!keep || keep.has(f)) await page.screenshot({ path: path.join(d, name(f)), type: "png", animations: "allow", caret: "hide" });
    }
    const speed = Math.max(...ys.slice(1).map((y, i) => y - ys[i]));
    console.log(`page: ${total} frames, scroll ${y0} to ${y1}, peak ${speed} CSS px a frame, content ${s.wrap.x} + ${s.wrap.w}`);
    shots.push({ shot: "page", script: "S12 shot 4", dir: "page", frames: total, handleIn: U.handle, body: U.frames, css: U.css, scale: SCALE, width: U.css[0] * SCALE, height: U.css[1] * SCALE,
      question: s.question, peakCssPerFrame: speed, scrollY: ys, _bar: "the pinned BELIEF NOW bar on each frame: [top, bottom] in CSS px of the window", bar });
    await ctx.close();
  }

  // ---- the thirteen rivers, and each whole river for the delta
  if (only.includes("rivers") || only.includes("delta")) for (let n = 0; n < CASES.length; n++) {
    const id = String(n + 1).padStart(2, "0"); if (!cases.includes(id)) continue;
    const T = RIVER, { ctx, page } = await openPage(T.css);
    await openCase(page, CASES[n][1]);
    // the film sets the case's name itself and nothing else: the page's labels (drawn into the canvas with a dark
    // stroke the kit forbids) and its gate numbers are left out of the river, as they already are for the delta.
    await page.evaluate(() => { bctx.fillText = () => {}; bctx.strokeText = () => {}; drawBase(); });
    const s = await survey(page), g = s.G;
    if (g.dpr !== SCALE) throw new Error("the page's canvas is not at 2 times: " + g.dpr);
    // the gate where the picture changes most: the largest total movement of the shares across it
    const move = g.yw.map((_, k) => s.stages[k].reduce((a, p, j) => a + Math.abs(s.stages[k + 1][j] - p), 0)), gate = move.indexOf(Math.max(...move));
    const snap = y => Math.round(y * SCALE) / SCALE, travelled = T.drift * (T.frames - 1);
    const top0 = snap(Math.max(g.top, Math.min(g.bot - T.window - travelled, g.yw[gate] - T.window / 2 - travelled / 2)));
    const grab = (y, h, live) => page.evaluate(([y, h, live]) => {
      const c = document.createElement("canvas"), k = G.dpr; c.width = base.width; c.height = Math.round(h * k);
      const x = c.getContext("2d"); x.fillStyle = colors.paper; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(base, 0, Math.round(y * k), c.width, c.height, 0, 0, c.width, c.height);
      if (live) x.drawImage(document.getElementById("live"), 0, Math.round(y * k), c.width, c.height, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height).data; let b = ""; for (let i = 0; i < d.length; i += 32768) b += String.fromCharCode.apply(null, d.subarray(i, i + 32768));
      return { w: c.width, h: c.height, data: btoa(b) };
    }, [y, h, live]);
    const save = (file, im) => fs.writeFileSync(file, png(Buffer.from(im.data, "base64"), im.w, im.h));
    const shot = { shot: id, index: n + 1, name: CASES[n][0], question: s.question, clues: s.clues, possibilities: s.possibilities.map(p => ({ name: p.name, colour: p.colour, share: +p.share.toFixed(6) })),
      paper: s.paper, scale: SCALE, canvas: { w: g.w, h: g.h, x0: g.x0, W: g.W, top: g.top, bot: g.bot }, gatesY: g.yw.map(r1), waist: s.waist.map(x => +x.toFixed(4)), gate: gate + 1 };
    if (only.includes("rivers")) {
      const d = dir(path.join("river", id));
      // the whole window must be in the browser's view: the page draws its drifting worlds only where they can be seen
      await page.evaluate(y => scrollTo(0, y), Math.max(0, s.strata.y + top0 - (T.css[1] - T.window) / 2));
      const keep = STILLS ? new Set([0, T.frames - 1]) : null;
      for (let f = 0; f < T.frames; f++) { await page.evaluate(ms => __step(ms), STEP); if (!keep || keep.has(f)) save(path.join(d, name(f)), await grab(top0 + T.drift * f, T.window, true)); }
      await page.locator("#now").screenshot({ path: path.join(d, "now.png"), type: "png", animations: "allow", caret: "hide" });
      const nb = await page.evaluate(() => { const b = document.getElementById("now").getBoundingClientRect(); return [b.width, b.height]; });
      Object.assign(shot, { dir: "river/" + id, frames: T.frames, window: T.window, top0, drift: T.drift, width: Math.round(g.w * SCALE), height: T.window * SCALE, now: { file: "river/" + id + "/now.png", css: nb } });
      console.log(`river ${id} ${CASES[n][0]}: gate ${gate + 1} of ${g.yw.length}, window from ${top0}`);
    }
    if (only.includes("delta")) {
      fs.mkdirSync(path.join(OUT, "delta"), { recursive: true });
      const im = await grab(0, g.h, false); save(path.join(OUT, "delta", id + ".png"), im);
      Object.assign(shot, { whole: { file: "delta/" + id + ".png", width: im.w, height: im.h } });
    }
    shots.push(shot);
    await ctx.close();
  }
  await browser.close();
  if (refused.size) console.log("refused (no network):", [...refused].join(" "));
  const file = path.join(OUT, "shots.json");
  let prev = []; try { prev = JSON.parse(fs.readFileSync(file, "utf8")).shots; } catch (e) {}
  const order = ["page", ...CASES.map((_, i) => String(i + 1).padStart(2, "0"))];
  const all = order.map(id => { const a = prev.find(s => s.shot === id), b = shots.find(s => s.shot === id); return a || b ? { ...a, ...b } : null; }).filter(Boolean);
  if (!STILLS) fs.writeFileSync(file, JSON.stringify({ _: "The credits' own footage of the real page, written by src/scenes/cr_capture.cjs. Frames are <dir>/%05d.png from 00000. CSS px unless a key says otherwise; capture px = CSS px times scale. The colours are the page's own.",
    fps: FPS, page: "index.html", theme: "dark", shots: all }, null, 1) + "\n");
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
