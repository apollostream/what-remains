// unlook.js : the look, inverted, so that a photograph of the page (display code values) can be drawn as scene light
// and land, under the base look, on the page's own colours. The table and its solver are the title designer's, from
// draft 2's credits (src/scenes/cr_footage.js, which is retired with them); copied here so that the app unit stands
// on nothing that may be removed. 18 points a channel on whole codes, solved against ctx.colour.grade at the base
// look, interpolated in a perceptual encoding. Call unlookTable(ctx) in init (the base look is current there).
const N = 18, STEP = 15, ENC = 1 / 2.4;
export const FLOOR = [0.00605, 0.00833, 0.01069];                  // look.json's glare floor; unlookTable() checks it
let lut = null;
export function unlookTable(ctx) {
  if (lut) return lut;
  const { grade, eotf } = ctx.colour, look = ctx.look;
  if (look.floor.join() !== FLOOR.join()) throw new Error('app/unlook: the glare floor of look.json has changed');
  const data = new Float32Array(N * N * N * 4), lo = [7, 9, 11], hi = look.ceilingCode;
  const solve = code => {
    const target = code.map((c, i) => eotf(Math.min(hi, Math.max(lo[i], c)) / 255));
    let x = target.map((v, i) => Math.max(v - look.floor[i], 1e-6));
    for (let n = 0; n < 400; n++) {
      const out = grade(x, look).map(eotf); let err = 0;
      x = x.map((v, i) => { const r = target[i] / Math.max(out[i], 1e-9); err = Math.max(err, Math.abs(Math.log(r))); return Math.max(v * Math.pow(r, 0.6), 0); });
      if (err < 2e-4) break;
    }
    return x;
  };
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const code = [r * STEP, g * STEP, b * STEP], x = solve(code), o = ((g * N * N) + b * N + r) * 4;
    for (let i = 0; i < 3; i++) data[o + i] = code[i] < lo[i] ? code[i] / 255 : Math.pow(x[i] + look.floor[i], ENC);
    data[o + 3] = 1;
  }
  const gl = ctx.gl, tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N * N, N, 0, gl.RGBA, gl.FLOAT, data);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return (lut = tex);
}
// GLSL: vec3 unlook(vec3 code) -> the scene-linear light that the base look lands on that display colour.
export const UNLOOK = `uniform sampler2D uLut; uniform vec3 uFloor;
vec3 unlook(vec3 code){
  vec3 p = clamp(code, 0.0, 1.0) * ${(N - 1).toFixed(1)}; float b0 = min(floor(p.b), ${(N - 2).toFixed(1)}), f = p.b - b0;
  vec2 uv = vec2((p.r + 0.5 + b0 * ${N.toFixed(1)}) / ${(N * N).toFixed(1)}, (p.g + 0.5) / ${N.toFixed(1)});
  vec3 v = mix(texture(uLut, uv).rgb, texture(uLut, uv + vec2(${(1 / N).toFixed(8)}, 0.0)).rgb, f);
  return max(pow(max(v, 0.0), vec3(2.4)) - uFloor, 0.0); }
`;
