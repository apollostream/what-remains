// A picture of out/proof/voice/listen.html as a stranger would open it (file://), so the page itself can be looked at.
//   node src/proof/voice/shot.cjs            -> out/proof/voice/listen_page.png and listen_page_narrow.png
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const EXE = process.env.CHROMIUM_PATH;
(async () => {
  const out = path.resolve(__dirname, '../../../out/proof/voice');
  const browser = await chromium.launch({ executablePath: EXE });
  for (const [w, name] of [[1280, 'listen_page.png'], [420, 'listen_page_narrow.png']]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    await page.goto('file://' + path.join(out, 'listen.html'));
    await page.waitForTimeout(800);
    const d = await page.evaluate(() => [...document.querySelectorAll('audio')].map(a => [a.getAttribute('src'), Math.round(a.duration * 10) / 10, a.error ? a.error.code : 0]));
    console.log(name, JSON.stringify(d), 'scroll width', await page.evaluate(() => document.documentElement.scrollWidth));
    await page.screenshot({ path: path.join(out, name), fullPage: true });
    await page.close();
  }
  await browser.close();
})();
