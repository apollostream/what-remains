// bokeh.js : the two shapes of light the engine's sprites do not have, drawn in screen space, additive.
//   mode 0  a light out of focus, as a scope lens draws it: an oval taller than wide, a little brighter at its rim,
//           cut to a cat's eye toward the corners of the frame.
//   mode 1  a light's reflection lying on the water toward the camera: brightest under the light, dying away.
// Eight floats a light: x, y (design px; for mode 1 the TOP of the streak), width, height (design px), r, g, b, and
// its whole light in design px^2 (the shape's own area is divided out, so a larger shape is dimmer).
import { program, setUniforms, blend } from '../engine/gl.js';

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aBox; layout(location=1) in vec4 aCol;
uniform vec2 uRes; uniform float uMode;
out vec3 vCol; out vec2 vC, vCat; out float vPx;
void main(){
  float k = uRes.x / 1920.0;
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vC = c;
  vec2 half_ = max(aBox.zw, vec2(1.5 / k)) * 0.5;
  vec2 pos = aBox.xy + vec2(c.x, -c.y) * half_ + (uMode > 0.5 ? vec2(0.0, half_.y) : vec2(0.0));
  float area = 4.0 * half_.x * half_.y;
  vCol = aCol.rgb * aCol.a / (area * (uMode > 0.5 ? 0.099 : 0.816));   // 0.816 = pi/4 * 1.04 (the oval's mean); 0.099: the streak's
  vec2 off = (aBox.xy - vec2(960.0, 402.0)) / 1040.0;                  // a cat's eye: the oval is cut by a second one, shifted toward the middle of the frame
  vCat = vec2(off.x, -off.y) * 0.55;
  vPx = min(half_.x, half_.y) * 2.0 * k;
  gl_Position = vec4(pos.x / 960.0 - 1.0, 1.0 - pos.y / 402.0, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vCol; in vec2 vC, vCat; in float vPx; uniform float uMode; out vec4 o;
void main(){
  float a;
  if (uMode > 0.5) { float d = 1.0 - vC.y; a = exp(-4.0 * vC.x * vC.x) * exp(-2.2 * d) * smoothstep(0.0, 0.12, d) * 1.06 * smoothstep(2.0, 1.6, d); }
  else {
    float r = length(vC), r2 = length(vC + vCat);
    a = clamp((1.0 - r) * vPx * 0.5 + 0.5, 0.0, 1.0) * clamp((1.18 - r2) * vPx * 0.5 + 0.5, 0.0, 1.0) * (0.72 + 0.75 * smoothstep(0.55, 0.97, r));
  }
  o = vec4(vCol * a, 0.0);
}`;

export function createBokeh(gl, max) {
  const prog = program(gl, FS, VS), data = new Float32Array(max * 8), vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  [[0, 0], [1, 16]].forEach(([loc, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 32, off); gl.vertexAttribDivisor(loc, 1); });
  gl.bindVertexArray(gl.home);
  /** Draw `count` lights into the target that is bound now (w by h real pixels). */
  function draw(count, w, h, mode = 0) {
    if (!count) return;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * 8);
    gl.useProgram(prog.p); setUniforms(gl, prog, { uRes: [w, h], uMode: mode });
    blend(gl, 'add'); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); gl.disable(gl.BLEND);
    gl.bindVertexArray(gl.home);
  }
  return { data, draw };
}
