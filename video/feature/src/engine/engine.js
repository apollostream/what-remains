// engine.js : the host. Loads scenes, runs the timeline, sub-frames and dissolves, applies the look, reads back.
// A scene is an ES module in src/scenes/ exporting { id, duration, init(ctx), draw(ctx, t, opts) } and,
// if it has type, type(ctx, g, t, opts). See ENGINE.md.
import * as G from './gl.js';
import * as M from './math.js';
import * as E from './ease.js';
import * as C from './colour.js';
import { NOISE, SRGB } from './glsl.js';
import { createLook, LOOK_KEYS } from './look.js';
import { createSprites, drawSprites } from './sprites.js';

export const PW = 1920, PH = 804, FPS = 24;       // the active picture, in design pixels, and the frame rate

const COPY = `uniform sampler2D uA, uB; uniform vec4 uGa, uGb;     // a * ga + b * gb : accumulate, mix, fade
void main(){ o = texture(uA, vUv) * uGa + texture(uB, vUv) * uGb; }`;
const BLIT_VS = `#version 300 es
uniform vec4 uRect, uSrc; out vec2 vUv;                              // rect in design pixels, y down
void main(){ vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 p = uRect.xy + c * uRect.zw; vUv = vec2(uSrc.x + c.x * uSrc.z, 1.0 - (uSrc.y + c.y * uSrc.w));
  gl_Position = vec4(p.x / 960.0 - 1.0, 1.0 - p.y / 402.0, 0.0, 1.0); }`;
const BLIT_FS = `uniform sampler2D uTex; uniform vec4 uMul; uniform float uSat;              // sat: 1 as is, 0 grey at the same luminance
void main(){ vec4 c = texture(uTex, vUv); c.rgb = mix(vec3(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722))), c.rgb, uSat); o = c * uMul; }`;

export async function createEngine({ canvas, scale = 1, timeline = null, look: lookJson }) {
  const W = Math.round(PW * scale), H = Math.round(PH * scale);
  canvas.width = W; canvas.height = H;
  const gl = G.createGL(canvas);
  const look = createLook(gl, W, H, lookJson), base = look.merged(null);
  const copy = G.program(gl, COPY), blitP = G.program(gl, BLIT_FS, BLIT_VS);
  const A = G.target(gl, W, H), B = G.target(gl, W, H), SUB = G.target(gl, W, H), MIX = G.target(gl, W, H);

  // ---- pooled targets: valid until the end of the current top-level draw
  const pool = [];
  const temp = (w, h) => {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    let t = pool.find(p => !p.busy && p.w === w && p.h === h);
    if (!t) { t = G.target(gl, w, h); pool.push(t); }
    t.busy = true; return t;
  };

  // ---- the context handed to scenes
  const ctx = {
    gl, scale, fps: FPS, PW, PH, W, H,            // W, H: size of the current target in pixels
    out: null,                                    // the current target; ctx.pass draws here by default
    film: null,                                   // { frame, time } when rendering the timeline (slates only)
    math: M, ease: E, colour: C, NOISE, SRGB,
    look: look.merged(null),

    shader: (fs, vs) => G.program(gl, fs, vs),
    target: (w = W, h = H, opt) => G.target(gl, w, h, opt),
    temp: (w = W, h = H) => temp(w, h),
    pass(prog, uniforms = {}, { target = ctx.out, blend = 'none' } = {}) { G.pass(gl, prog, target, uniforms, blend); },
    clear(rgba = [0, 0, 0, 0], target = ctx.out) { G.bind(gl, target); gl.clearColor(...rgba); gl.clear(gl.COLOR_BUFFER_BIT); },
    into(target, fn) { const o = ctx.out, w = ctx.W, h = ctx.H; ctx.out = target; ctx.W = target.w; ctx.H = target.h; try { fn(); } finally { ctx.out = o; ctx.W = w; ctx.H = h; } return target; },
    blit(tex, { rect = [0, 0, PW, PH], src = [0, 0, 1, 1], mul = [1, 1, 1, 1], sat = 1, blend = 'none', target = ctx.out } = {}) {
      G.bind(gl, target); gl.useProgram(blitP.p);
      G.setUniforms(gl, blitP, { uTex: tex, uRect: rect, uSrc: src, uMul: mul, uSat: sat });
      G.blend(gl, blend); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
    },
    renderScene(scene, t, opts = {}, { w = W, h = H } = {}) {       // scene: module or id -> a pooled target (use as a texture)
      const sc = scenes.get(scene.id ?? scene);
      if (!sc) throw new Error(`scene ${scene.id ?? scene} is not initialised: call await ctx.use(scene) in init`);
      return ctx.into(temp(w, h), () => { ctx.clear(); sc.draw(ctx, t, opts); });
    },
    async use(scene) {                            // scene module or id -> the scene, initialised once
      if (typeof scene === 'string') scene = scenes.get(scene) || await import(`../scenes/${scene}.js`);
      if (!scenes.has(scene.id)) { ctx.look = base; await scene.init?.(ctx); scenes.set(scene.id, scene); }   // init never sees a shot's look
      return scenes.get(scene.id);
    },
    sprites(max, opt) { const s = createSprites(gl, max, opt); s.draw = (count, o = {}) => drawSprites(gl, s, count, o, o.target || ctx.out, gl.home); return s; },
    layer(w = PW, h = PH) {                       // a Canvas2D you draw on in design pixels, then upload() and use as a texture
      const cv = new OffscreenCanvas(Math.round(w * scale), Math.round(h * scale)), g = cv.getContext('2d');
      const st = G.sourceTexture(gl);
      const L = { canvas: cv, g, tex: st.tex, w, h,
        clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(scale, 0, 0, scale, 0, 0); },
        upload() { st.upload(cv); } };
      L.clear(); return L;
    },
    texture(source) { const st = G.sourceTexture(gl); st.upload(source); return st; },   // image, bitmap or canvas -> { tex, upload(src) }
    async image(url) { const bmp = await createImageBitmap(await (await fetch(url)).blob()); return Object.assign(ctx.texture(bmp), { w: bmp.width, h: bmp.height }); },
    async loadFont(family, url, desc = {}) { const f = new FontFace(family, `url(${encodeURI(url)})`, desc); await f.load(); document.fonts.add(f); },
    // The scene-linear value that lands on a display colour under the base look (look.json), whatever shot is
    // current, so it is safe in init. Pass ctx.look as the second argument to aim through this shot's look instead.
    sceneFor: (hex, lk) => C.sceneFor(hex, lk || base),
  };
  const scenes = new Map();

  const typeLayer = ctx.layer(PW, PH);

  // ---- one shot at one time into dst, with N sub-frames across the 180 degree shutter (centred on t)
  function drawShot(scene, t, opts, N, dst, speed = 1) {
    ctx.look = look.merged(opts.look);
    for (let k = 0; k < N; k++) {
      const ts = N === 1 ? t : t + speed * ((k + 0.5) / N - 0.5) * (0.5 / FPS);
      pool.forEach(p => { p.busy = false; });
      ctx.into(N === 1 ? dst : SUB, () => { ctx.clear(); scene.draw(ctx, ts, opts); });
      gl.disable(gl.BLEND); gl.bindVertexArray(gl.home);
      if (N > 1) G.pass(gl, copy, dst, { uA: SUB, uB: SUB, uGa: [1 / N, 1 / N, 1 / N, 1 / N], uGb: [0, 0, 0, 0] }, k ? 'add' : 'none');
    }
  }

  // layers: [{ scene, t, opts, N, speed, gain }], one or two. Mixed in linear light, then the look, once.
  function compose(layers, seed) {
    const tg = [A, B];
    layers.forEach((L, i) => drawShot(L.scene, L.t, L.opts, L.N, tg[i], L.speed));
    let src = A, lk = look.merged(layers[0].opts.look);
    if (layers.length === 2 || layers[0].gain !== 1) {
      const g0 = layers[0].gain, g1 = layers[1] ? layers[1].gain : 0;
      G.pass(gl, copy, MIX, { uA: A, uB: layers[1] ? B : A, uGa: [g0, g0, g0, g0], uGb: [g1, g1, g1, g1] });
      src = MIX;
      if (layers[1]) {                            // a dissolve interpolates the look with the picture
        const l1 = look.merged(layers[1].opts.look), u = g1 / Math.max(g0 + g1, 1e-9);
        for (const k of LOOK_KEYS) lk[k] = Array.isArray(lk[k]) ? lk[k].map((v, j) => v + (l1[k][j] - v) * u) : lk[k] + (l1[k] - lk[k]) * u;
      }
    }
    let typeTex = null;                           // type: drawn once at the frame time, never at sub-frame times
    if (layers.some(L => L.scene.type)) {
      typeLayer.clear();
      for (const L of layers) if (L.scene.type) { typeLayer.g.save(); typeLayer.g.globalAlpha = L.gain; ctx.look = look.merged(L.opts.look); L.scene.type(ctx, typeLayer.g, L.t, L.opts); typeLayer.g.restore(); }
      typeLayer.upload(); typeTex = typeLayer.tex;
    }
    look.apply(src.tex, lk, typeTex, seed);
    return { lookUsed: lk, linear: src };
  }

  // ---- the timeline
  const shots = timeline ? timeline.shots.map(s => ({ ...s, f0: Math.round(s.start * FPS), f1: Math.round(s.end * FPS), opts: s.opts || {} })) : [];
  const localTime = (s, i) => (s.offset || 0) + (s.speed ?? 1) * (i - s.f0) / FPS;
  const fadeGain = (s, i) => {                    // fades are sampled at the middle of the frame, so they never reach 0 or 1 early
    let g = 1; const tr = s.transition || {};
    if ((tr.type === 'fade' || tr.type === 'dissolve') && tr.duration) g = Math.min(g, (i - s.f0 + 0.5) / (tr.duration * FPS));
    if (s.fadeOut) g = Math.min(g, (s.f1 - i - 0.5) / (s.fadeOut * FPS));
    return M.clamp(g);
  };
  function layersAt(i) {
    const k = shots.findIndex(s => i >= s.f0 && i < s.f1);
    if (k < 0) throw new Error('no shot at frame ' + i);
    const s = shots[k], L = sh => ({ scene: scenes.get(sh.scene), t: localTime(sh, i), opts: sh.opts, N: sh.subframes || 1, speed: sh.speed ?? 1, gain: 1, shot: sh });
    const cur = L(s); cur.gain = fadeGain(s, i);
    const tr = s.transition || {};
    if (tr.type === 'dissolve' && k > 0 && i < s.f0 + Math.round(tr.duration * FPS)) {
      const prev = L(shots[k - 1]); prev.gain = 1 - cur.gain;         // the outgoing shot runs on past its end
      return [prev, cur];
    }
    return [cur];
  }
  async function loadTimelineScenes(ids) { for (const id of ids || new Set(shots.map(s => s.scene))) await ctx.use(id); }

  // ---- public
  const engine = {
    ctx, gl, W, H, scale, renderer: G.rendererName(gl), frames: timeline ? Math.round(timeline.duration * FPS) : 0, shots,
    loadTimelineScenes,
    // Render film frame i to the canvas.
    async frame(i) {
      const k = shots.findIndex(s => i >= s.f0 && i < s.f1);
      await loadTimelineScenes([shots[k]?.scene, shots[k - 1]?.scene].filter(Boolean));
      ctx.film = { frame: i, time: i / FPS };
      const layers = layersAt(i);
      const seed = Math.round(layers[layers.length - 1].t * FPS);     // grain is seeded by the shot's own frame
      return Object.assign(compose(layers, seed), { shot: layers[layers.length - 1].shot.id, t: layers[layers.length - 1].t });
    },
    // Render one scene at local time t, outside the timeline.
    async scene(id, t, opts = {}, N = 1) {
      const scene = await ctx.use(id);
      ctx.film = null;
      return Object.assign(compose([{ scene, t, opts, N, speed: 1, gain: 1 }], Math.round(t * FPS)), { shot: id, t });
    },
    // The canvas as RGBA bytes, first row at the top of the picture.
    read() { const px = new Uint8Array(W * H * 4); G.bind(gl, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; },
    // The scene-linear frame before the look (after sub-frames and dissolve), as floats, bottom row first.
    readLinear(tgt) { const px = new Float32Array(W * H * 4); G.bind(gl, tgt); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, px); return px; },
    hash: G.fnv,
    // Push scene-linear colours through the real look shader (grain off, no lens): [[r,g,b], ...] -> codes 0..255.
    gradeProbe(colours, lookUsed) {
      const n = colours.length, f = new Float32Array(W * H * 4), out = [];
      // paint each colour over a block of the frame and read the block's centre back from the canvas
      const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), bw = Math.floor(W / cols), bh = Math.floor(H / rows);
      colours.forEach((c, j) => { const x0 = (j % cols) * bw, y0 = Math.floor(j / cols) * bh;
        for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) f.set([c[0], c[1], c[2], 1], (y * W + x) * 4); });
      gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.FLOAT, f);
      look.apply(A.tex, Object.assign({}, lookUsed, { bloom: 0, halation: 0, vignette: 0, grain: 0 }), null, 0);
      const px = engine.read();
      colours.forEach((c, j) => { const x = (j % cols) * bw + (bw >> 1), y = H - 1 - (Math.floor(j / cols) * bh + (bh >> 1)), o = (y * W + x) * 4; out.push([px[o], px[o + 1], px[o + 2]]); });
      return out;
    },
  };
  return engine;
}
