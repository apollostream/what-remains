#!/usr/bin/env node
// verify.cjs : proves the vendored fonts load from disk in headless Chromium with the network refused, and that
// each face has and draws the glyphs the film sets. Writes a specimen PNG to look at.
//
//   node video/feature/src/fonts/verify.cjs [OUT.png]
//
// For every face and weight: (1) document.fonts reports the face loaded; (2) every needed character is drawn by
// that face and not by a fallback (each is drawn twice, with two unlike fallback families behind ours: if the
// two drawings differ, a fallback drew it); (3) the weights differ from one another, so the weight axis is
// live; (4) italic differs from roman. Run with --selftest to see the test catch a glyph the faces lack.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const PLAYWRIGHT = process.env.PLAYWRIGHT_DIR || "/home/mlthomps/projects/car-sim/node_modules/playwright";
const CHROMIUM = process.env.CHROMIUM_PATH || "/home/mlthomps/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";
const SELFTEST = process.argv.includes("--selftest");
const out = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "..", "out", "tmp", "page", "fonts", "specimen.png"));

// the film's needs: figures, capitals and lower case, the middle dot, percent, comma, point, quotation marks,
// the true minus and the multiplication sign, the solidus and hyphen of the address
const NEED = "0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz · % , . : ; ? ! ' \" \u2018 \u2019 \u201c \u201d \u2212 \u00d7 / - + ( )".split(" ").join("") + (SELFTEST ? "\u2192" : "");      // the arrow is in none of Bodoni Moda or Spline Sans Mono
const FACES = [
  ["Bodoni Moda", "italic", [400, 500, 700]], ["Bodoni Moda", "normal", [400, 500, 700]],
  ["Hanken Grotesk", "normal", [300, 400, 500, 600, 700]], ["Hanken Grotesk", "italic", [400]],
  ["Spline Sans Mono", "normal", [400, 500, 600]],
];
const LINES = ["WORLDS LIT 3,725 OF 10,000 · 89% · .20 .60 .55 .60", "\u201cwhatever remains, however improbable\u201d \u2018must be the truth\u2019", "What Remains: the used car \u2212 18.3 \u00d7 github.com/apollostream/what-remains"];

(async () => {
  for (const line of fs.readFileSync(path.join(__dirname, "SHA256SUMS"), "utf8").trim().split("\n")) {
    const [sum, name] = [line.slice(0, 64), line.slice(66)];
    if (crypto.createHash("sha256").update(fs.readFileSync(path.join(__dirname, name))).digest("hex") !== sum) throw new Error("checksum: " + name);
  }
  const { chromium } = require(PLAYWRIGHT);
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1500 } });
  const refused = [];
  await ctx.route(u => u.protocol !== "file:", r => { refused.push(r.request().url()); return r.abort(); });
  await ctx.setOffline(true);
  const page = await ctx.newPage();
  const html = path.join(path.dirname(out), "specimen.html"); fs.mkdirSync(path.dirname(out), { recursive: true });
  const rows = FACES.flatMap(([fam, style, ws]) => ws.map(w => `<section style="font:${style} ${w} 23px '${fam}'"><small>${fam} ${style} ${w}</small>${LINES.map(l => `<p>${l.replace(/</g, "&lt;")}</p>`).join("")}</section>`)).join("");
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="file://${encodeURI(path.join(__dirname, "fonts.css"))}">
<style>body{margin:24px 40px;background:#101317;color:#eef1ec;columns:2;column-gap:40px} section{break-inside:avoid;margin:0 0 14px} p{margin:0;white-space:nowrap;line-height:1.25} small{font:500 13px 'Spline Sans Mono';color:#7d857f;letter-spacing:.12em;text-transform:uppercase}</style>${rows}`);
  await page.goto("file://" + html);
  const report = await page.evaluate(async ([FACES, NEED]) => {
    await Promise.all(FACES.flatMap(([fam, style, ws]) => ws.map(w => document.fonts.load(`${style} ${w} 40px '${fam}'`, NEED))));
    await document.fonts.ready;
    const c = document.createElement("canvas"); c.width = 120; c.height = 120; const x = c.getContext("2d", { willReadFrequently: true });
    const ink = (font, ch) => { x.clearRect(0, 0, 120, 120); x.font = font; x.textBaseline = "middle"; x.fillStyle = "#000"; x.fillText(ch, 20, 60); const d = x.getImageData(0, 0, 120, 120).data; let h = 0, n = 0; for (let i = 3; i < d.length; i += 4) { if (d[i]) n++; h = (h * 31 + d[i]) | 0; } return [h, n]; };
    const res = [];
    for (const [fam, style, ws] of FACES) {
      const perW = [];
      for (const w of ws) {
        const font = `${style} ${w} 64px '${fam}'`, loaded = document.fonts.check(font, NEED);
        const faces = [...document.fonts].filter(f => f.family.replace(/["']/g, "") === fam && f.style === style).map(f => f.status);
        // a missing glyph is drawn by the fallback named after ours: so compare against that fallback alone, for two unlike fallbacks
        const missing = [...NEED].filter(ch => ch !== " " && (() => { const a = ink(`${font}, monospace`, ch), b = ink(`${font}, serif`, ch); return a[1] === 0 || a[0] !== b[0]; })());
        perW.push({ w, loaded, faces, missing, sig: ink(font, "a8%")[0] });
      }
      res.push({ fam, style, perW, weightsDiffer: new Set(perW.map(p => p.sig)).size === perW.length });
    }
    const it = ink("italic 400 64px 'Bodoni Moda'", "a")[0] !== ink("400 64px 'Bodoni Moda'", "a")[0], hit = ink("italic 400 64px 'Hanken Grotesk'", "a")[0] !== ink("400 64px 'Hanken Grotesk'", "a")[0];
    const mono = (() => { x.font = "500 64px 'Spline Sans Mono'"; return new Set([..."0123456789,.%·"].map(ch => x.measureText(ch).width.toFixed(3))).size; })();
    const tab = (() => { x.font = "500 64px 'Hanken Grotesk'"; return new Set([..."0123456789"].map(ch => x.measureText(ch).width.toFixed(3))).size; })();
    return { res, bodoniItalicIsItalic: it, hankenItalicIsItalic: hit, monoWidths: mono, hankenFigureWidths: tab };
  }, [FACES, NEED]);
  await page.screenshot({ path: out, fullPage: true });
  await browser.close();
  let bad = 0;
  for (const f of report.res) for (const p of f.perW) {
    const ok = p.loaded && p.faces.includes("loaded") && !p.missing.length; if (!ok) bad++;
    console.log(`${ok ? "ok  " : "FAIL"} ${f.fam} ${f.style} ${p.w}  face ${p.faces.join(",")}  ${p.missing.length ? "missing or fallback: " + p.missing.join(" ") : "all " + [...NEED].filter(c => c !== " ").length + " glyphs drawn by this face"}`);
  }
  for (const f of report.res) if (!f.weightsDiffer) { bad++; console.log(`FAIL ${f.fam} ${f.style}: weights render alike (the weight axis is not live)`); }
  if (!report.bodoniItalicIsItalic || !report.hankenItalicIsItalic) { bad++; console.log("FAIL italic renders as roman"); }
  console.log(`Spline Sans Mono: figures, comma, point, percent and middle dot have ${report.monoWidths} width(s). Hanken Grotesk figures have ${report.hankenFigureWidths} width(s).`);
  console.log(`network requests attempted: ${refused.length}${refused.length ? " " + refused.join(" ") : ""}; context offline; specimen: ${out}`);
  if (bad || refused.length) process.exit(1);
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
