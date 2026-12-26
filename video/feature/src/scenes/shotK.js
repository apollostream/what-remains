// shotK.js : Shot K (script rule 9; director's ruling 13). The car at the kerb at dusk under one street lamp,
// three-quarter front, locked camera 0.75 m up, 120 frames (5 seconds). Nothing moves but the haze. Used four
// times (S01, S04, S07, S11) at the same local times with no opts, so the four sets of frame hashes are equal.
// Nothing is laid over it. 24 passes (QUALITY_K). A live continuation (S01, S04, S11) draws the same world,
// camera (world.cameras.shotK()) and rig (rigs.DUSK) from src/world/world.js with seed 0, starting from t = 5.
//
// The 120 frames are drawn once (ruling 30). `node src/world/bakeK.cjs [--scale 0.5]` draws them and keeps each as
// the scene-linear picture it is (out/cache/shotK/s<scale>/k000.bin .. k119.bin: the target's own half floats, so
// nothing is rounded), with a manifest that carries a key of every source the picture depends on. When the
// manifest's key is this build's, a frame time on the 24 fps grid with no opts is read from its file and laid
// down as it was drawn: the same bits as the live picture (the bake checks the hashes), at a tenth of a second
// and not sixteen. Any other time, any opts, a stale or missing bake: the live picture, as before. So the four
// uses, the rewind's landing and the book's hand-over cost one drawing between them.
import { createWorld } from '../world/world.js';
export const id = 'shotK';
export const duration = 5;
// The quality of the locked frame. The live continuations (kA_open until its camera moves, kA_lift's first
// frames, kA_night throughout) draw at this same quality with the same seed, so that the cut out of Shot K
// changes nothing, not even the glitter in the wet road. Ruling 23 allows 'close' (24 passes), and dailies asked
// for it for all of them together, so that the four cuts out of Shot K are exact: change it here only.
export const QUALITY_K = 'close';
export const FRAMES = 120;
// what the picture depends on: a change to any of these files makes every baked frame stale (so does another browser or driver).
// `node src/world/bakeK.cjs --rekey` draws three frames live and, if they are the baked frames to the bit, keeps the bake under the new key.
const SOURCES = ['./shotK.js', '../world/world.js', '../world/glsl.js', '../world/rigs.js', '../world/dims.js', '../world/bonnet.js', '../tokens.json',
  '../engine/math.js', '../engine/gl.js', '../engine/glsl.js', '../engine/engine.js'];
export const cache = { key: '', dir: '', frames: {}, on: false, used: 0 };       // read by src/world/bakeK.cjs
let world, cam, tex = null, u16 = null;

const fnv = (s, h = 0x811c9dc5) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
export async function init(ctx) {
  world = await createWorld(ctx); cam = world.cameras.shotK();
  const gl = ctx.gl, dbg = gl.getExtension('WEBGL_debug_renderer_info');                  // the browser and the driver draw the picture too: another Chromium or Mesa is another key
  let h = fnv(`${QUALITY_K} ${ctx.W}x${ctx.H} ${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)} ${navigator.userAgent}`);
  for (const f of SOURCES) h = fnv(await (await fetch(new URL(f, import.meta.url))).text(), h);
  cache.key = h.toString(16).padStart(8, '0');
  cache.dir = new URL(`../../out/cache/shotK/s${ctx.scale}/`, import.meta.url).href;
  try {
    const m = await (await fetch(cache.dir + 'manifest.json')).json();
    if (m.key === cache.key && m.w === ctx.W && m.h === ctx.H) { cache.frames = m.frames; cache.on = true; }
  } catch (e) { /* no bake: every frame is drawn */ }
}

// float32 -> the half float it came from (exact: the target holds half floats). Tables of van der Zijp.
const BASE = new Uint16Array(512), SHIFT = new Uint8Array(512), F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer);
for (let i = 0; i < 256; i++) { const e = i - 127;
  if (e < -24) { BASE[i] = 0; BASE[i | 256] = 0x8000; SHIFT[i] = SHIFT[i | 256] = 24; }
  else if (e < -14) { BASE[i] = 0x0400 >> (-e - 14); BASE[i | 256] = (0x0400 >> (-e - 14)) | 0x8000; SHIFT[i] = SHIFT[i | 256] = -e - 1; }
  else if (e <= 15) { BASE[i] = (e + 15) << 10; BASE[i | 256] = ((e + 15) << 10) | 0x8000; SHIFT[i] = SHIFT[i | 256] = 13; }
  else if (e < 128) { BASE[i] = 0x7c00; BASE[i | 256] = 0xfc00; SHIFT[i] = SHIFT[i | 256] = 24; }
  else { BASE[i] = 0x7c00; BASE[i | 256] = 0xfc00; SHIFT[i] = SHIFT[i | 256] = 13; } }
const half = v => { F32[0] = v; const x = U32[0], e = (x >> 23) & 0x1ff; return BASE[e] + ((x & 0x007fffff) >> SHIFT[e]); };

const name = k => 'k' + String(k).padStart(3, '0');
function keep(ctx, k, url) {                             // the bake: this frame's own light, to the tool that asked for it
  const gl = ctx.gl, w = ctx.W, h = ctx.H, px = new Float32Array(w * h * 4), out = new Uint16Array(w * h * 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.out.fbo); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, px);
  for (let i = 0, j = 0; i < px.length; i += 4) { out[j++] = half(px[i]); out[j++] = half(px[i + 1]); out[j++] = half(px[i + 2]); }
  const x = new XMLHttpRequest(); x.open('POST', `${url}/${name(k)}`, false); x.send(out);       // synchronous: draw is not async
}
function lay(ctx, k) {                                   // a baked frame, as it was drawn
  const gl = ctx.gl, w = ctx.W, h = ctx.H, x = new XMLHttpRequest();
  x.open('GET', `${cache.dir}${name(k)}.bin`, false); x.overrideMimeType('text/plain; charset=x-user-defined'); x.send();
  const s = x.responseText; if (x.status !== 200 || s.length !== w * h * 6) return false;
  if (!u16) u16 = new Uint16Array(w * h * 3);
  const u8 = new Uint8Array(u16.buffer); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  if (!tex) { tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); }
  const flip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pre = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB16F, w, h, 0, gl.RGB, gl.HALF_FLOAT, u16); gl.bindTexture(gl.TEXTURE_2D, null);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
  ctx.blit(tex); cache.used++;
  return true;
}
export function draw(ctx, t, opts) {
  const k = Math.round(t * 24), grid = Math.abs(t * 24 - k) < 1e-4 && k >= 0 && k < FRAMES && ctx.W === Math.round(ctx.PW * ctx.scale);
  if (grid && cache.on && cache.frames[k] && !opts.quality && !opts.bake && !opts.live && lay(ctx, k)) return;
  world.draw(ctx, { cam, rig: world.rigs.DUSK, t, quality: opts.quality || QUALITY_K });   // opts.quality: for looking only
  if (opts.bake && grid && !opts.quality) keep(ctx, k, opts.bake);                          // opts.bake: the sink of src/world/bakeK.cjs
}
