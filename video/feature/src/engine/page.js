// page.js : what the tools drive. window.film.boot(cfg), then frame / scene / sheet / meter. One page, one worker.
import { createEngine, PW, PH, FPS } from './engine.js';
import { hexLin, lch, eotf, sceneFor } from './colour.js';

Math.random = () => { throw new Error('Math.random is forbidden: use ctx.math.mulberry32(seed)'); };

const FONTS = [   // vendored in src/type/fonts, loaded before any scene
  ['Bodoni Moda', 'BodoniModa[opsz,wght].ttf', { weight: '400 900', style: 'normal' }],
  ['Bodoni Moda', 'BodoniModa-Italic[opsz,wght].ttf', { weight: '400 900', style: 'italic' }],
  ['Hanken Grotesk', 'HankenGrotesk[wght].ttf', { weight: '100 900', style: 'normal' }],
  ['Hanken Grotesk', 'HankenGrotesk-Italic[wght].ttf', { weight: '100 900', style: 'italic' }],
  ['Spline Sans Mono', 'SplineSansMono[wght].ttf', { weight: '300 700', style: 'normal' }],
];
const HUES = { blue: '#338ced', orange: '#e76624', green: '#00a888', amber: '#d28e05' };
let eng = null;
const json = async url => (await fetch(url)).json();
const send = (url, bytes) => fetch(url, { method: 'POST', body: new Blob([bytes]) });   // a Blob body is ten times faster than a typed array
const tc = i => `${Math.floor(i / FPS / 60)}:${String(Math.floor(i / FPS) % 60).padStart(2, '0')}:${String(i % FPS).padStart(2, '0')}`;

// what: { frame: i }  or  { scene: id, t, opts, subframes }
async function render(what) {
  return what.scene !== undefined ? eng.scene(what.scene, what.t, what.opts || {}, what.subframes || 1) : eng.frame(what.frame);
}

window.film = {
  async boot({ scale = 1, timeline = '/src/timeline.json' } = {}) {
    const look = await json('./look.json'), tl = timeline ? await json(timeline) : null;
    eng = await createEngine({ canvas: document.getElementById('c'), scale, timeline: tl, look });
    for (const [family, file, desc] of FONTS) await eng.ctx.loadFont(family, '../type/fonts/' + file, desc);
    return { renderer: eng.renderer, W: eng.W, H: eng.H, frames: eng.frames, shots: eng.shots.map(s => ({ id: s.id, scene: s.scene, f0: s.f0, f1: s.f1 })) };
  },

  // Render, then POST the RGBA bytes to `post` (if given). Returns timing and, if asked, the frame hash.
  async grab(what, { post = null, hash = false } = {}) {
    const t0 = performance.now(), r = await render(what), px = eng.read(), ms = performance.now() - t0;
    if (post) await send(post, px);
    return { ms, shot: r.shot, t: r.t, hash: hash ? eng.hash(px) : undefined };
  },

  // A contact sheet: every item of `list` rendered, drawn into a grid `cols` wide, at most 1920 pixels across,
  // each cell labelled. POSTs the sheet's RGBA bytes; returns its size.
  async sheet(list, cols, { post, labels = [] }) {
    const cw = Math.min(eng.W, Math.floor(1920 / cols)), ch = Math.round(cw * eng.H / eng.W), rows = Math.ceil(list.length / cols);
    const cv = new OffscreenCanvas(cw * cols, ch * rows), g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high';
    const fs = Math.max(9, Math.round(cw / 26));
    for (let k = 0; k < list.length; k++) {
      await render(list[k]); eng.gl.finish();
      const x = (k % cols) * cw, y = Math.floor(k / cols) * ch;
      g.save(); g.translate(x, y + ch); g.scale(1, -1); g.drawImage(eng.gl.canvas, 0, 0, cw, ch); g.restore();   // the canvas holds the picture upside down
      const label = labels[k] ?? (list[k].scene !== undefined ? `${list[k].scene} ${list[k].t.toFixed(2)}s` : tc(list[k].frame));
      g.font = `500 ${fs}px "Spline Sans Mono", monospace`; g.textBaseline = 'bottom';
      const tw = g.measureText(label).width;
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + ch - fs - 6, tw + 10, fs + 6);
      g.fillStyle = '#eef1ec'; g.fillText(label, x + 5, y + ch - 2);
    }
    await send(post, g.getImageData(0, 0, cv.width, cv.height).data);
    return { w: cv.width, h: cv.height };
  },

  // The meter's part that needs the engine: the scene-linear mean before the look, and how the four possibility
  // colours come out under this shot's look (each at the scene value that lands on its token at exposure 0).
  async meter(what) {
    const r = await render(what), lin = eng.readLinear(r.linear), n = eng.W * eng.H, sum = [0, 0, 0];
    for (let i = 0; i < n * 4; i += 4) { sum[0] += lin[i]; sum[1] += lin[i + 1]; sum[2] += lin[i + 2]; }
    const base = Object.assign({}, r.lookUsed, { exposure: 0, gain: [1, 1, 1], white: [1, 1, 1], sat: 1 });
    const names = Object.keys(HUES), shown = eng.gradeProbe(names.map(k => sceneFor(HUES[k], base)), r.lookUsed), hues = {};
    names.forEach((k, j) => { const [, Cc, h] = lch(shown[j].map(v => eotf(v / 255)));
      hues[k] = { token: HUES[k], shown: shown[j], hue: +h.toFixed(1), tokenHue: +lch(hexLin(HUES[k]))[2].toFixed(1), chroma: +Cc.toFixed(3) }; });
    return { shot: r.shot, t: r.t, sceneLinearMean: sum.map(v => +(v / n).toFixed(5)), exposure: r.lookUsed.exposure, hues };
  },

  // The transform test: the four hues from `lo` to `hi` stops around their tokens, through the real shader.
  async hueChart(lo = -2, hi = 4, step = 0.5, lookOver = {}) {
    const lk = Object.assign({}, eng.ctx.look, lookOver), names = Object.keys(HUES), rows = [];
    const base = names.map(k => sceneFor(HUES[k], lk)), stops = [];
    for (let e = lo; e <= hi + 1e-9; e += step) stops.push(e);
    const cols = [];
    for (const e of stops) base.forEach(b => cols.push(b.map(v => v * Math.pow(2, e))));
    const shown = eng.gradeProbe(cols, lk);
    stops.forEach((e, si) => { const row = { stops: e };
      names.forEach((k, j) => { const c = shown[si * 4 + j], [L, Cc, h] = lch(c.map(v => eotf(v / 255))); row[k] = { code: c, hue: +h.toFixed(1), chroma: +Cc.toFixed(3) }; });
      rows.push(row); });
    return rows;
  },
  PW, PH, FPS,
};
