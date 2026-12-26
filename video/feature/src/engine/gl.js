// gl.js : the WebGL2 layer. Programs, half-float targets, full-screen passes, uniforms, canvas textures.
// Every pass is one full-screen triangle; every target is RGBA16F with linear filtering unless asked otherwise.

export const VS_FULL = `#version 300 es
out vec2 vUv;
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

// Prepended to every fragment shader that does not start with #version.
// vUv is 0..1 with y up (GL). PX is the same point in design pixels, 1920 by 804, y down, at any render scale.
export const FS_HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 vUv; out vec4 o; uniform vec2 uRes;
#define PX (vec2(vUv.x, 1.0 - vUv.y) * vec2(1920.0, 804.0))
#define ASPECT (1920.0 / 804.0)
`;

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not available');
  for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear'])
    if (!gl.getExtension(e)) throw new Error('missing WebGL extension ' + e);
  gl.home = gl.createVertexArray();                      // the empty vertex array that full-screen passes use
  gl.bindVertexArray(gl.home);
  gl.disable(gl.DEPTH_TEST);
  gl.pixelStorei(gl.PACK_ALIGNMENT, 1);
  return gl;
}

export function rendererName(gl) {
  const d = gl.getExtension('WEBGL_debug_renderer_info');
  return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
}

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error('shader: ' + gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n'));
  return s;
}

// program(gl, fragment[, vertex]) -> { p, u }  where u maps each active uniform to { loc, type }.
export function program(gl, fs, vs) {
  if (!fs.startsWith('#version')) fs = FS_HEAD + fs;
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs || VS_FULL));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const a = gl.getActiveUniform(p, i), name = a.name.replace(/\[0\]$/, '');
    u[name] = { loc: gl.getUniformLocation(p, a.name), type: a.type };
  }
  return { p, u };
}

// target(gl, w, h, {nearest, rgba8}) -> { tex, fbo, w, h }
export function target(gl, w, h, opt = {}) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  if (opt.rgba8) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  texParams(gl, opt.nearest ? gl.NEAREST : gl.LINEAR);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('incomplete framebuffer');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fbo, w, h };
}

function texParams(gl, filter) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

// A texture fed from a canvas, an image or an ImageBitmap. Stored premultiplied, first row at the top of the
// picture (so vUv.y = 1 is the top row, as in every render target).
export function sourceTexture(gl) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  texParams(gl, gl.LINEAR);
  return { tex, upload(src) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } };
}

export function bind(gl, t) {             // t = target, or null for the canvas
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
  gl.viewport(0, 0, t ? t.w : gl.drawingBufferWidth, t ? t.h : gl.drawingBufferHeight);
}

// 'none' replaces, 'add' sums light, 'over' lays premultiplied colour over what is there.
export function blend(gl, mode) {
  if (!mode || mode === 'none') { gl.disable(gl.BLEND); return; }
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.FUNC_ADD);
  if (mode === 'add') gl.blendFunc(gl.ONE, gl.ONE);
  else if (mode === 'over') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  else throw new Error('unknown blend ' + mode);
}

// Values: number, array of 2, 3, 4, 9 or 16 numbers, a WebGLTexture, or anything with a .tex (target, layer).
// A uniform the shader does not use is skipped without complaint.
export function setUniforms(gl, prog, values) {
  let unit = 0;
  for (const k in values) {
    const u = prog.u[k], v = values[k];
    if (!u || v === undefined || v === null) continue;
    if (v instanceof WebGLTexture || v.tex) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex || v); gl.uniform1i(u.loc, unit++);
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      if (u.type === gl.INT || u.type === gl.BOOL) gl.uniform1i(u.loc, v);
      else if (u.type === gl.UNSIGNED_INT) gl.uniform1ui(u.loc, v);
      else gl.uniform1f(u.loc, v);
    } else if (v.length === 2) gl.uniform2fv(u.loc, v);
    else if (v.length === 3) gl.uniform3fv(u.loc, v);
    else if (v.length === 4 && u.type !== gl.FLOAT_MAT2) gl.uniform4fv(u.loc, v);
    else if (v.length === 9) gl.uniformMatrix3fv(u.loc, false, v);
    else if (v.length === 16) gl.uniformMatrix4fv(u.loc, false, v);
    else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v);       // arrays of vectors, by declared type
    else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v);
    else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, v);
    else gl.uniform1fv(u.loc, v);
  }
}

// One full-screen pass of prog into tgt (null = canvas). uRes is set to the target's size in pixels.
export function pass(gl, prog, tgt, values, mode) {
  bind(gl, tgt);
  gl.useProgram(prog.p);
  if (prog.u.uRes) gl.uniform2f(prog.u.uRes.loc, tgt ? tgt.w : gl.drawingBufferWidth, tgt ? tgt.h : gl.drawingBufferHeight);
  setUniforms(gl, prog, values);
  blend(gl, mode);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.BLEND);
}

// FNV-1a over bytes, as 8 hex digits. The film's frame hash.
export function fnv(u8) {
  let h = 0x811c9dc5;
  for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
