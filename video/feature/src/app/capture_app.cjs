// capture_app.cjs : the app unit's plates of the real page (index.html, never modified), for S12 (ruling 45).
// Run through the second unit's tool, which owns the browser, the clock and the fonts:
//
//   node src/page/capture.cjs --app            -> out/page/app/
//
// The page is opened at 800 CSS px wide (its narrowest two-column layout: the river and a card beside it are 760 px,
// so at 1.45 film px to one CSS px the page's 16 px body type is 23 px on the screen) and photographed at two device
// pixels to one. What is written (out/page/app/app.json says where everything is, in CSS px of the document):
//   paper.png      the used-car case with its three clues, top of the page to under the decision box, WITHOUT the
//                  river's two canvases. The river is drawn in the film by the page's own routine (src/app/river.js),
//                  so that it can be seen at any size and at any moment of the page's own animation.
//   now0.png       the page's BELIEF NOW bar before any clue. Made as a visitor would: Move back to checks, three times.
//   ref_*.png      the page's own river canvas at four moments of its animation, pixel for pixel, for src/app/check.cjs.
//   head_*.png     three headings of the page at four device pixels to one, for the invitation.
//   app.json       geometry (the page's G), the case (possibilities, clues, likelihoods), colours, rectangles, and the
//                  thirteen other cases as the page's library holds them (for their rivers).
// Nothing is injected but one rule hiding #base and #live for paper.png.
module.exports = async function ({ fs, path, openPage, openCase, OUT, STEP, CASES, USEDCAR, PREROLL }) {
  const DIR = path.join(OUT, "app"); fs.mkdirSync(DIR, { recursive: true });
  const CSS = [800, 900], K = 2;
  const png = (name, dataUrl) => fs.writeFileSync(path.join(DIR, name), Buffer.from(dataUrl.split(",")[1], "base64"));
  const model = page => page.evaluate(() => ({ question: C.question, act: C.act,
    hyps: C.hyps.map(h => ({ name: h.name, w: h.w, act: h.act || "" })),
    ev: C.ev.map(e => ({ text: e.text, out: e.out !== false, l: C.hyps.map(h => e.l[h.id]) })),
    colours: { s: colors.s, paper: colors.paper, ink: colors.ink, ink3: colors.ink3, alpha: colors.alpha } }));

  // ---- the used car, three clues in
  const { ctx, page } = await openPage(CSS, K);
  await openCase(page, USEDCAR.match);
  const geo = await page.evaluate(() => {
    const doc = el => { const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; };
    const q = s => document.querySelector(s), rows = [...document.getElementById("rows").children];
    return { docW: document.documentElement.clientWidth, docH: document.documentElement.scrollHeight,
      G: { w: G.w, h: G.h, x0: G.x0, W: G.W, cx: G.cx, top: G.top, bot: G.bot, yw: G.yw, z: G.z, dpr: G.dpr },
      strata: doc(q("#strata")), now: doc(q("#now")), ask: doc(q(".ask")), question: doc(q("#question")), key: doc(q(".key")), replay: doc(q(".replay")),
      rows: rows.map(r => doc(r)), cards: rows.map(r => doc(r.querySelector(".card"))),
      verdict: doc(q("#verdict")), verdictHead: doc(q("#verdict h2")), rank: doc(q("#verdict .rank")), decide: doc(q("#verdict .decide")), pill: doc(q("#verdict .pill")),
      heads: { could: doc(rows[0].querySelector("h3")), couldEyebrow: doc(rows[0].querySelector(".eyebrow")),
               evidenceEyebrow: doc(rows[rows.length - 1].querySelector(".eyebrow")), evidenceText: doc(q("#addText")),
               remainsEyebrow: doc(q("#verdict .eyebrow")), remains: doc(q("#verdict h2")) },
      stages: M.stages, gates: M.gates.map(g => ({ L: g.L, pe: g.pe })) };
  });
  const used = await model(page);
  // the page's own river at four moments of its own animation (anim: clue id -> 0..1), canvas pixels as they are
  const REFS = [[1, 1, 1], [0, 0, 0], [0.5, 1, 1], [1, 0.3, 0]];
  for (let i = 0; i < REFS.length; i++) png(`ref_${i}.png`, await page.evaluate(a => { C.ev.forEach((e, k) => anim.set(e.id, a[k])); D = chain(C, true); drawBase(); const u = base.toDataURL("image/png"); anim.clear(); D = chain(C, true); drawBase(); return u; }, REFS[i]));
  // the paper: everything but the river
  await page.addStyleTag({ content: "#base, #live { visibility: hidden !important; }" });
  await page.evaluate(() => scrollTo(0, 0));
  const y1 = Math.ceil(geo.decide.y + geo.decide.h + 70);
  await page.screenshot({ path: path.join(DIR, "paper.png"), type: "png", fullPage: true, clip: { x: 0, y: 0, width: CSS[0], height: y1 }, animations: "allow", caret: "hide" });
  // before any clue, as a visitor gets there: Move back to checks, last clue first
  for (let k = used.ev.length; k > 0; k--) {
    await page.evaluate(() => { const b = [...document.querySelectorAll("#rows button")].filter(x => /Move back to checks/.test(x.textContent)); b[b.length - 1].click(); });
    for (let i = 0; i < 8; i++) await page.evaluate(ms => __step(ms), STEP);
  }
  for (let i = 0; i < PREROLL; i++) await page.evaluate(ms => __step(ms), STEP);
  const now0 = await page.evaluate(() => { const b = document.getElementById("now").getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height, clues: C.ev.length, p: M.p, meta: document.getElementById("nowMeta").textContent }; });
  if (now0.clues !== 0 || Math.abs(now0.y - geo.now.y) > 0.5 || Math.abs(now0.h - geo.now.h) > 0.5) throw new Error("capture_app: the page before any clue is not laid out as with three: " + JSON.stringify(now0));
  await page.screenshot({ path: path.join(DIR, "now0.png"), type: "png", fullPage: true, clip: { x: 0, y: Math.floor(now0.y), width: CSS[0], height: Math.ceil(now0.h) + 1 }, animations: "allow", caret: "hide" });
  await ctx.close();

  // ---- three headings, close (four device pixels to one)
  const big = await openPage(CSS, 4);
  await openCase(big.page, USEDCAR.match);
  await big.page.addStyleTag({ content: "#base, #live { visibility: hidden !important; }" });
  await big.page.evaluate(() => scrollTo(0, 0));
  const H = geo.heads, pad = 6, box = (a, b) => { const x = Math.min(a.x, b.x) - pad, y = Math.min(a.y, b.y) - pad, r = Math.max(a.x + a.w, b.x + b.w) + pad, bt = Math.max(a.y + a.h, b.y + b.h) + pad; return { x: Math.floor(x), y: Math.floor(y), width: Math.ceil(r - x), height: Math.ceil(bt - y) }; };
  const heads = { could: box(H.couldEyebrow, H.could), evidence: box(H.evidenceEyebrow, H.evidenceText), remains: box(H.remainsEyebrow, H.remains) };
  for (const [k, clip] of Object.entries(heads)) await big.page.screenshot({ path: path.join(DIR, `head_${k}.png`), type: "png", fullPage: true, clip, animations: "allow", caret: "hide" });

  // ---- the thirteen other cases, as the page holds them
  const cases = [];
  for (let n = 0; n < CASES.length; n++) { await openCase(big.page, CASES[n][1]); cases.push({ n: n + 1, page: CASES[n][0], ...(await model(big.page)), stages: await big.page.evaluate(() => M.stages) }); }
  await big.ctx.close();

  fs.writeFileSync(path.join(DIR, "app.json"), JSON.stringify({
    _: "The app unit's plates of the real page, written by src/page/capture.cjs --app (src/app/capture_app.cjs). Positions are CSS px of the document at a window 800 px wide; an image holds `scale` device px to one CSS px. paper.png starts at the top of the document. G is the page's own river geometry, in CSS px of #strata. refs: the page's own #base canvas with its animation clocks at these values (clue by clue, 0 not yet counted, 1 counted).",
    css: CSS, scale: K, paper: { file: "paper.png", y: 0, h: y1 }, now0: { file: "now0.png", x: 0, y: Math.floor(now0.y), h: Math.ceil(now0.h) + 1, p: now0.p, meta: now0.meta },
    refs: REFS.map((a, i) => ({ file: `ref_${i}.png`, anim: a })), headings: Object.fromEntries(Object.entries(heads).map(([k, c]) => [k, { file: `head_${k}.png`, scale: 4, ...c }])),
    ...geo, usedcar: used, cases }, null, 1) + "\n");
  console.log("out/page/app: paper " + CSS[0] * K + " by " + y1 * K + ", " + cases.length + " cases");
};
