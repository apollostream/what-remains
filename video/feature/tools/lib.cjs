// lib.cjs : shared by the tools. Local file server and frame sink, Chromium launch, PNG in and out, pixel measures.
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const { chromium } = require('/home/mlthomps/projects/car-sim/node_modules/playwright');
const EXE = '/home/mlthomps/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
// llvmpipe through ANGLE. One backend for the whole film: SwiftShader gives different pixels.
const GL_FLAGS = ['--enable-gpu', '--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--force-color-profile=srgb',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];                       // no network but this machine
const ROOT = path.resolve(__dirname, '..');                                           // video/feature
const PW = 1920, PH = 804, FPS = 24;
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.json': 'application/json',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' };

// --name value and --flag (true). Bare words go to args._
function parseArgs(argv = process.argv.slice(2)) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { a._.push(argv[i]); continue; }
    const [k, v] = argv[i].slice(2).split(/=(.*)/s);
    a[k] = v !== undefined ? v : (i + 1 < argv.length && !argv[i + 1].startsWith('--') ? argv[++i] : true);
  }
  return a;
}
// '12.5' seconds, '1:55' or '1:55.5' minutes:seconds, 'f2760' frame -> frame number
function toFrame(s) {
  s = String(s).trim();
  if (s[0] === 'f') return parseInt(s.slice(1), 10);
  const p = s.split(':').map(Number);
  return Math.round((p.length === 2 ? p[0] * 60 + p[1] : p[0]) * FPS);
}

// Serves src/ and truth/ (and out/ for baked data) from video/feature. POST /sink/<key> hands the body to onPost(key, req, res).
function startServer(onPost) {
  const server = http.createServer((req, res) => {
    if (req.method === 'POST') {
      const key = req.url.split('/')[2];
      if (onPost.stream) return onPost(key, req, res);
      const parts = []; req.on('data', d => parts.push(d));
      req.on('end', () => { onPost(key, Buffer.concat(parts)); res.writeHead(200); res.end('ok'); });
      return;
    }
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(f));
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, base: 'http://127.0.0.1:' + server.address().port })));
}

// One Chromium with the render page booted. threads: llvmpipe rasteriser threads (does not change the pixels).
// timeline: a path (default src/timeline.json); pass --timeline to any tool to try another cut.
const timelinePath = t => path.resolve(ROOT, t || 'src/timeline.json');
async function launch(base, { scale = 1, threads = 0, timeline } = {}) {
  timeline = '/' + path.relative(ROOT, timelinePath(timeline)).split(path.sep).join('/');
  const env = Object.assign({}, process.env); if (threads) env.LP_NUM_THREADS = String(threads);
  const browser = await chromium.launch({ executablePath: EXE, args: GL_FLAGS, env });
  const page = await (await browser.newContext({ viewport: { width: PW, height: 1080 } })).newPage();
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('PAGE', m.text()); });
  await page.goto(base + '/src/engine/index.html');
  await page.waitForFunction('window.film');
  const info = await page.evaluate(c => window.film.boot(c), { scale, timeline });
  if (!/llvmpipe/.test(info.renderer)) throw new Error('wrong renderer (the film is llvmpipe only): ' + info.renderer);
  return { browser, page, info };
}

// ---- PNG, 8-bit RGB, no dependencies
const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'ascii'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
// rgba: bytes, first row at the top. bars: rows of code 0 added above and below (letterbox).
function writePNG(file, rgba, w, h, bars = 0) {
  const H = h + 2 * bars, raw = Buffer.alloc(H * (w * 3 + 1));
  for (let y = 0; y < h; y++) { let o = (y + bars) * (w * 3 + 1) + 1, i = y * w * 4;
    for (let x = 0; x < w; x++, i += 4) { raw[o++] = rgba[i]; raw[o++] = rgba[i + 1]; raw[o++] = rgba[i + 2]; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
// Reads an 8-bit RGB or RGBA non-interlaced PNG (what writePNG and most tools write) -> { w, h, rgba }
function readPNG(file) {
  const b = fs.readFileSync(file), idat = []; let w, h, ch, p = 8;
  while (p < b.length) { const n = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || (d[9] !== 2 && d[9] !== 6) || d[12]) throw new Error('unsupported PNG'); ch = d[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(d);
    p += 12 + n; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), st = w * ch, rgba = new Uint8Array(w * h * 4), cur = new Uint8Array(st); let prev = new Uint8Array(st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], row = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1));
    for (let i = 0; i < st; i++) { const a = i >= ch ? cur[i - ch] : 0, u = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let pr = 0; if (f === 1) pr = a; else if (f === 2) pr = u; else if (f === 3) pr = (a + u) >> 1;
      else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); pr = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
      cur[i] = (row[i] + pr) & 255; }
    for (let x = 0; x < w; x++) { rgba[(y * w + x) * 4] = cur[x * ch]; rgba[(y * w + x) * 4 + 1] = cur[x * ch + 1]; rgba[(y * w + x) * 4 + 2] = cur[x * ch + 2]; rgba[(y * w + x) * 4 + 3] = 255; }
    prev.set(cur);
  }
  return { w, h, rgba };
}

// ---- measures on a displayed picture (RGBA bytes)
function fnv(u8) { let h = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); }
const eotf = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const LUT = Float64Array.from({ length: 256 }, (_, i) => eotf(i / 255));
function oklch(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
const HUES = { blue: '#338ced', orange: '#e76624', green: '#00a888', amber: '#d28e05' };
const hexHue = h => oklch(...[1, 3, 5].map(i => LUT[parseInt(h.slice(i, i + 2), 16)]))[2];
// Mean level, clipping, and for each of the four hues: the share of pixels that read as that hue (chroma over
// 0.04 and nearer that token's hue than any other's, within 20 degrees) and their mean hue as displayed, weighted by chroma.
function measure(rgba, w, h) {
  const n = w * h, names = Object.keys(HUES), tok = names.map(k => hexHue(HUES[k])), cnt = [0, 0, 0, 0], sx = [0, 0, 0, 0], sy = [0, 0, 0, 0], sc = [0, 0, 0, 0];
  let code = 0, Y = 0, clip = 0;
  for (let i = 0; i < n * 4; i += 4) {
    const r = LUT[rgba[i]], g = LUT[rgba[i + 1]], b = LUT[rgba[i + 2]];
    code += 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2]; Y += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (rgba[i] === 255 || rgba[i + 1] === 255 || rgba[i + 2] === 255) clip++;
    const [, C, hue] = oklch(r, g, b); if (C < 0.04) continue;
    let best = -1, bd = 20; for (let k = 0; k < 4; k++) { const d = Math.abs((hue - tok[k] + 540) % 360 - 180); if (d < bd) { bd = d; best = k; } }
    if (best >= 0) { cnt[best]++; sx[best] += C * Math.cos(hue * Math.PI / 180); sy[best] += C * Math.sin(hue * Math.PI / 180); sc[best] += C; }
  }
  const hues = {};
  names.forEach((k, j) => { hues[k] = { tokenHue: +tok[j].toFixed(1), share: +(cnt[j] / n).toFixed(4),
    hue: cnt[j] ? +((Math.atan2(sy[j], sx[j]) * 180 / Math.PI + 360) % 360).toFixed(1) : null, chroma: cnt[j] ? +(sc[j] / cnt[j]).toFixed(3) : null }; });
  return { hash: fnv(rgba), meanCode: +(code / n).toFixed(2), meanLuminance: +(Y / n).toFixed(5), clipped: +(clip / n).toFixed(5), huesInPicture: hues };
}

module.exports = { ROOT, PW, PH, FPS, timelinePath, parseArgs, toFrame, startServer, launch, writePNG, readPNG, measure, fnv };
