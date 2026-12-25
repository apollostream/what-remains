#!/usr/bin/env node
// Films the real page (index.html) for the app scenes of the film, one frame at a time.
//
//   node video/capture.cjs [--out DIR] [--playwright DIR] [--chromium PATH] [--only dial,verdict,next,any]
//
// The page's clock is replaced by one this script advances by a thirtieth of a second per frame, and its
// random numbers are seeded, so the footage is the same on every run and never drops a frame.
// Frames go to OUT/app/<shot>/00000.jpg ... at 1920x1080 (a 1280x720 page at one and a half times scale, dark theme).

const fs = require("fs"), path = require("path");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; };
const here = __dirname, out = path.resolve(opt("out", path.join(here, "out")));
const pwDir = opt("playwright", process.env.PLAYWRIGHT_DIR || "playwright");
const chromium = opt("chromium", process.env.CHROMIUM_PATH || undefined);
const only = opt("only", "dial,verdict,next,any").split(",");
const FPS = 30;

const INIT = () => {
  // a clock the film controls
  let now = 0, q = [], id = 0, seed = 20261224;
  performance.now = () => now;
  window.requestAnimationFrame = f => { q.push([++id, f]); return id; };
  window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
  window.__step = ms => { now += ms; const r = q; q = []; for (const [, f] of r) f(now); };
  Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style");
    st.textContent = `*, *::before, *::after { transition: none !important; } html { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }
      #filmCursor { position: fixed; left: 0; top: 0; z-index: 99999; pointer-events: none; width: 26px; height: 26px; opacity: 0; }
      #filmRing { position: fixed; left: 0; top: 0; z-index: 99998; pointer-events: none; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 2px solid #fff; opacity: 0; }`;
    document.head.appendChild(st);
    const c = document.createElement("div"); c.id = "filmCursor";
    c.innerHTML = `<svg viewBox="0 0 26 26" width="26" height="26"><path d="M3 2 L3 21 L8.5 16.2 L12 24 L15.2 22.6 L11.8 15 L19 15 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    const r = document.createElement("div"); r.id = "filmRing";
    document.body.append(r, c);
  });
  window.__cursor = (x, y, a, press) => {
    const c = document.getElementById("filmCursor"), r = document.getElementById("filmRing");
    c.style.transform = `translate(${x - 3}px, ${y - 2}px)`; c.style.opacity = a;
    r.style.transform = `translate(${x}px, ${y}px) scale(${.5 + press * .5})`; r.style.opacity = press > 0 ? (1 - press) * .8 : 0;
  };
  // where a dial's thumb is, and setting a dial the way a drag would
  window.__dial = (card, i) => document.querySelectorAll("#rows .card")[card].querySelectorAll("input[type=range]")[i];
  window.__thumb = (el, v) => { const b = el.getBoundingClientRect(), lo = +el.min, hi = +el.max; return [b.left + 11 + (v - lo) / (hi - lo) * (b.width - 22), b.top + b.height / 2]; };
  window.__set = (el, v) => { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
};

const ease = x => { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const key = (keys, f) => { if (f <= keys[0][0]) return keys[0].slice(1); for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) { const k = ease((f - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[i].slice(1).map((v, j) => lerp(keys[i - 1][j + 1], v, k)); } return keys[keys.length - 1].slice(1); };

(async () => {
  const { chromium: pw } = require(pwDir);
  const browser = await pw.launch(chromium ? { executablePath: chromium } : {});
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, colorScheme: "dark" });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  page.on("pageerror", e => { console.error("page error:", e.message); process.exitCode = 1; });
  const open = async (example, prep) => {
    await page.goto("file://" + path.join(here, "..", "index.html"));
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.evaluate(([i]) => { openCase(library()[i][1], true); }, [example]);
    if (prep) await page.evaluate(prep);
    for (let i = 0; i < 90; i++) await page.evaluate(() => __step(1000 / 30));       // let the river fill before filming
  };
  const film = async (name, frames, each) => {
    const dir = path.join(out, "app", name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (let f = 0; f < frames; f++) {
      await each(f);
      await page.evaluate(() => __step(1000 / 30));
      await page.screenshot({ path: path.join(dir, String(f).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 93 });
    }
    console.log(`${name}: ${frames} frames`);
  };

  // 1. Turn the dials of the third clue, and watch the river answer. 10 seconds.
  if (only.includes("dial")) {
    await open(1, () => { const e = C.ev[2]; C.hyps.forEach(h => { e.l[h.id] = .5; }); ui.open.add(e.id); renderAll(); });
    const y0 = await page.evaluate(() => { const c = document.querySelectorAll("#rows .card")[3]; const y = c.getBoundingClientRect().top + scrollY - 230; scrollTo(0, y); return y; });
    const info = await page.evaluate(() => [0, 1, 2, 3].map(i => { const el = __dial(3, i); return { lo: +el.min, hi: +el.max, at: __thumb(el, +el.value), v: +el.value }; }));
    const target = await page.evaluate(() => [.08, .6, .5, .45].map(p => typeof p2v === "function" ? p2v(p) : null));
    if (target.includes(null)) throw new Error("the page no longer has p2v(); update capture.cjs");
    // each dial: [first frame of the drag, last frame]
    const drags = [[48, 108], [132, 162], null, [186, 216]];
    await film("dial", 300, async f => {
      let cur = null, press = 0;
      for (let i = 0; i < 4; i++) {
        const d = drags[i]; if (!d) continue;
        const v = lerp(info[i].v, target[i], ease((f - d[0]) / (d[1] - d[0])));
        if (f >= d[0] && f <= d[1]) await page.evaluate(([i, v]) => __set(__dial(3, i), Math.round(v)), [i, v]);
        const at = await page.evaluate(([i, v]) => __thumb(__dial(3, i), v), [i, f < d[0] ? info[i].v : f > d[1] ? target[i] : v]);
        if (f >= d[0] - 22 && f <= d[1] + 12) { cur = at; if (f < d[0]) { const from = i === 0 ? [info[0].at[0] + 150, info[0].at[1] + 190] : await page.evaluate(([j, v]) => __thumb(__dial(3, j), v), [i === 3 ? 1 : i - 1, target[i === 3 ? 1 : i - 1]]); const k = ease((f - (d[0] - 22)) / 22); cur = [lerp(from[0], at[0], k), lerp(from[1], at[1], k)]; } if (f >= d[0] && f < d[0] + 12) press = (f - d[0]) / 12; }
      }
      const last = await page.evaluate(([v]) => __thumb(__dial(3, 3), v), [target[3]]);
      if (!cur) cur = f < 30 ? [info[0].at[0] + 150, info[0].at[1] + 190] : f > 228 ? [lerp(last[0], last[0] + 120, ease((f - 228) / 40)), lerp(last[1], last[1] + 150, ease((f - 228) / 40))] : null;
      if (cur) await page.evaluate(([x, y, a, p]) => __cursor(x, y, a, p), [cur[0], cur[1], Math.min(1, f / 12), press]);
    });
  }

  // 2. Read what remains: the ranking, the weights of evidence, the decision. 7.5 seconds.
  if (only.includes("verdict")) {
    await open(1);
    const top = await page.evaluate(() => document.getElementById("verdict").getBoundingClientRect().top + scrollY);
    await film("verdict", 225, async f => {
      const [y] = key([[0, top - 40], [70, top - 40], [150, top + 215], [225, top + 215]], f);
      await page.evaluate(y => scrollTo(0, y), y);
      const [x, cy, a] = key([[0, 760, 560, 0], [20, 760, 560, 1], [70, 700, 430, 1], [150, 420, 470, 1], [200, 210, 618, 1], [225, 210, 618, 1]], f);
      await page.evaluate(([x, y, a]) => __cursor(x, y, a, 0), [x, cy, a]);
    });
  }

  // 3. Know what to ask next: the checks, ranked by what they are worth. 7.5 seconds.
  if (only.includes("next")) {
    await open(1);
    const top = await page.evaluate(() => document.getElementById("next").getBoundingClientRect().top + scrollY);
    await film("next", 225, async f => {
      const [y] = key([[0, top - 150], [60, top - 20], [225, top - 20]], f);
      await page.evaluate(y => scrollTo(0, y), y);
      const [x, cy, a] = key([[0, 900, 600, 0], [40, 900, 600, 1], [95, 250, 268, 1], [150, 250, 300, 1], [190, 130, 352, 1], [225, 130, 352, 1]], f);
      await page.evaluate(([x, y, a]) => __cursor(x, y, a, 0), [x, cy, a]);
    });
  }

  // 4. Any question: six of the example cases, a beat and a half each.
  if (only.includes("any")) {
    const picks = [3, 4, 5, 7, 11, 12];           // shutdown, quarterback, quiet friend, K2-18b, Earhart, the DNA match
    const spots = [];
    for (let n = 0; n < picks.length; n++) {
      await open(picks[n]);
      // where the question sits in the frame, and how wide its longest line is, for the film's emphasis
      spots.push(await page.evaluate(([i]) => {
        __cursor(0, 0, 0, 0); scrollTo(0, 84);
        const q = document.getElementById("question"), b = q.getBoundingClientRect(), cs = getComputedStyle(q), text = q.value ?? q.textContent;
        const cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        let widest = 0, line = ""; for (const w of text.split(/\s+/)) { const tryLine = line ? line + " " + w : w; if (cx.measureText(tryLine).width > b.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) && line) { widest = Math.max(widest, cx.measureText(line).width); line = w; } else line = tryLine; }
        widest = Math.max(widest, cx.measureText(line).width);
        const k = 1.5; return { domain: library()[i][0], x: Math.round(b.left * k), y: Math.round(b.top * k), w: Math.round(b.width * k), h: Math.round(b.height * k), tw: Math.round(Math.min(b.width, widest + 12) * k) };
      }, [picks[n]]));
      await film("any" + n, 76, async () => {});
    }
    fs.writeFileSync(path.join(out, "app", "any.js"), "window.ANY = " + JSON.stringify(spots) + ";\n");
  }
  await browser.close();
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
