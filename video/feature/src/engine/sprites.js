// sprites.js : many small lights in one draw call. Additive, scene-linear, into the current target.
// Eight floats per sprite in s.data:  x, y, z, size,  r, g, b, brightness.
//   screen space (no camera given): x, y in design pixels (1920 by 804, y down), size = diameter in design pixels.
//   world space (opts.cam given):   x, y, z in world units, size = diameter in world units (perspective applies).
// Points (gl.POINTS) are the fast path and are limited to 256 pixels across; quads have no size limit and can be
// stretched and turned (opts.aspect, opts.angle), at twice the cost in large numbers.
import { program, setUniforms, blend } from './gl.js';

const VS = quad => `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in float aSize; layout(location=2) in vec3 aCol; layout(location=3) in float aBright;
uniform mat4 uViewProj; uniform vec2 uRes, uStretch; uniform float uWorld, uFocalPx, uSizeMul, uBrightMul, uMinPx, uEnergy, uHard, uAngle;
out vec3 vCol; out vec2 vC; out float vPx;
void main(){
  float k = uRes.x / 1920.0;                                        // target pixels per design pixel
  vec4 clip; float d;                                               // d: diameter in design pixels
  if (uWorld > 0.5) { clip = uViewProj * vec4(aPos, 1.0); d = aSize * uSizeMul * uFocalPx / max(clip.w, 1e-6); if (clip.w <= 0.0) clip = vec4(2.0, 2.0, 2.0, 1.0); }
  else { clip = vec4(aPos.x / 960.0 - 1.0, 1.0 - aPos.y / 402.0, 0.0, 1.0); d = aSize * uSizeMul; }
  float px = d * k, drawn = clamp(px, max(uMinPx * k, 1.0), ${quad ? '1e6' : '256.0'});
  float b = aBright * uBrightMul * (px * px) / (drawn * drawn);     // a light smaller than the minimum footprint is dimmed, not shrunk: no twinkle
  if (uEnergy > 0.5) b /= 3.14159265 * 0.25 * d * d * mix(0.25, 1.0, uHard);   // brightness is total light: divide by the area of the profile
  vCol = aCol * b; vPx = drawn;
${quad ? `  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vC = c;
  vec2 e = c * uStretch; float cs = cos(uAngle), sn = sin(uAngle); e = vec2(e.x * cs - e.y * sn, e.x * sn + e.y * cs);
  clip.xy += e * drawn / uRes * clip.w; gl_Position = clip;`
 : `  vC = vec2(0.0); gl_Position = clip; gl_PointSize = drawn;`}
}`;
const FS = quad => `#version 300 es
precision highp float;
in vec3 vCol; in vec2 vC; in float vPx; uniform float uHard; out vec4 o;
void main(){
  float r = length(${quad ? 'vC' : 'gl_PointCoord * 2.0 - 1.0'});
  float soft = 1.0 - min(r * r, 1.0); soft = soft * soft * soft;    // glow: (1 - r^2)^3, a quarter of the disc's light
  float disc = clamp((1.0 - r) * vPx * 0.5 + 0.5, 0.0, 1.0);        // disc with a one-pixel edge
  o = vec4(vCol * mix(soft, disc, uHard), 0.0);
}`;

export function createSprites(gl, max, { shape = 'point' } = {}) {
  const quad = shape === 'quad', prog = program(gl, FS(quad), VS(quad));
  const data = new Float32Array(max * 8), vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  [[0, 3, 0], [1, 1, 12], [2, 3, 16], [3, 1, 28]].forEach(([loc, n, off]) => {
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 32, off);
    if (quad) gl.vertexAttribDivisor(loc, 1);
  });
  gl.bindVertexArray(null);
  return { data, max, prog, vao, buf, quad };
}

// Called through ctx.sprites(...).draw(count, opts); `home` is the vertex array to restore afterwards.
export function drawSprites(gl, s, count, o, tgt, home) {
  gl.bindVertexArray(s.vao);
  if (!o.keep || !s.sent) { gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.data, 0, (o.keep ? s.max : count) * 8); s.sent = true; }
  gl.useProgram(s.prog.p);
  setUniforms(gl, s.prog, { uRes: [tgt.w, tgt.h], uWorld: o.cam ? 1 : 0, uViewProj: o.cam ? o.cam.viewProj : undefined,
    uFocalPx: o.cam ? o.cam.focalPx : 1, uSizeMul: o.sizeMul ?? 1, uBrightMul: o.brightMul ?? 1, uMinPx: o.minPx ?? 1.5,
    uEnergy: o.energy ? 1 : 0, uHard: o.hard ?? 0, uAngle: o.angle ?? 0, uStretch: [o.aspect ?? 1, 1] });
  blend(gl, o.blend || 'add');
  if (s.quad) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); else gl.drawArrays(gl.POINTS, 0, count);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(home);
}
