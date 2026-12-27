// cr_footage.js : the page's own footage (out/page/, written by src/page/capture.cjs) as light. Not a scene: the
// credits' scenes (cr_page, cr_cases) import it.
//
// Two problems, two tools.
//   1. A scene must draw any frame at any time, at once, and 630 frames of 1920 by 804 do not fit in memory as
//      textures (3.9 GB). So init fetches the PNG FILES (150 KB each) and draw decodes the one frame it needs, here,
//      synchronously: a small inflate and the PNG filters, about 40 ms a frame. The pixels are the capture's, bit for bit.
//   2. The page's colours are display code values and must land untouched, but a scene draws scene-linear light that
//      the look then grades. unlook() is the look's inverse as a table (18 points a channel on whole codes, 0 to 255
//      in steps of 15, solved against ctx.colour.grade at the base look and interpolated in a perceptual encoding).
//      Measured on the page's own frames with vignette, bloom and halation off: see the report (within 1 code).
export const id = 'cr_footage';

/* ---------------------------------------------------------------- inflate (RFC 1951), enough for a PNG */
const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
// A canonical Huffman code as a 9-bit first-level table (code -> symbol << 4 | length) with a slow path for longer codes.
function huffman(lengths, n) {
  const count = new Uint16Array(16), offs = new Uint16Array(16), symbol = new Uint16Array(n), fast = new Uint16Array(512);
  for (let i = 0; i < n; i++) count[lengths[i]]++;
  count[0] = 0;
  for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
  for (let i = 0; i < n; i++) if (lengths[i]) symbol[offs[lengths[i]]++] = i;
  let code = 0, k = 0;                                   // fill the fast table: codes are sent most significant bit first
  for (let len = 1; len <= 9; len++) { for (let j = 0; j < count[len]; j++, code++, k++) { let r = 0; for (let b = 0; b < len; b++) r |= ((code >> b) & 1) << (len - 1 - b);
      for (let f = r; f < 512; f += 1 << len) fast[f] = symbol[k] << 4 | len; } code <<= 1; }
  return { count, symbol, fast };
}
let FIXED = null;
export function inflate(src, out) {                      // src: a zlib stream; out: Uint8Array of the known size
  let pos = 2, buf = 0, cnt = 0, op = 0;
  const bits = n => { while (cnt < n) { buf |= src[pos++] << cnt; cnt += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; cnt -= n; return v; };
  const sym = h => {
    while (cnt < 9) { buf |= src[pos++] << cnt; cnt += 8; }
    const e = h.fast[buf & 511];
    if (e) { buf >>>= e & 15; cnt -= e & 15; return e >> 4; }
    let code = 0, first = 0, index = 0;
    for (let len = 1; len <= 15; len++) { code |= bits(1); const c = h.count[len]; if (code - c < first) return h.symbol[index + (code - first)]; index += c; first += c; first <<= 1; code <<= 1; }
    throw new Error('inflate: bad code');
  };
  for (let last = 0; !last;) {
    last = bits(1); const kind = bits(2);
    // a stored block starts on the next byte boundary of the STREAM: sym() reads up to two bytes ahead, so the whole
    // bytes already taken into the bit buffer are given back first (out/credits/page/00070.png has such a block)
    if (kind === 0) { pos -= cnt >> 3; buf = 0; cnt = 0; const len = src[pos] | src[pos + 1] << 8; pos += 4; out.set(src.subarray(pos, pos + len), op); op += len; pos += len; continue; }
    let lit, dist;
    if (kind === 1) {
      if (!FIXED) { const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288); FIXED = [huffman(l, 288), huffman(new Uint8Array(30).fill(5), 30)]; }
      [lit, dist] = FIXED;
    } else if (kind === 2) {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = new Uint8Array(19), all = new Uint8Array(nl + nd);
      for (let i = 0; i < nc; i++) cl[ORDER[i]] = bits(3);
      const ch = huffman(cl, 19);
      for (let i = 0; i < nl + nd;) { const s = sym(ch);
        if (s < 16) all[i++] = s;
        else { let prev = 0, rep; if (s === 16) { prev = all[i - 1]; rep = 3 + bits(2); } else rep = s === 17 ? 3 + bits(3) : 11 + bits(7); while (rep--) all[i++] = prev; } }
      lit = huffman(all.subarray(0, nl), nl); dist = huffman(all.subarray(nl), nd);
    } else throw new Error('inflate: bad block');
    for (;;) { const s = sym(lit);
      if (s < 256) { out[op++] = s; continue; }
      if (s === 256) break;
      const len = LBASE[s - 257] + bits(LEXT[s - 257]), ds = sym(dist), d = DBASE[ds] + bits(DEXT[ds]);
      if (d >= len) { out.copyWithin(op, op - d, op - d + len); op += len; } else for (let i = 0, from = op - d; i < len; i++) out[op++] = out[from + i]; }
  }
  return op;
}

/* ---------------------------------------------------------------- PNG, 8-bit RGB, not interlaced */
// decode(bytes) -> { w, h, rgb }: rows stored BOTTOM FIRST, as a GL texture wants them (so uv.y = 1 is the top).
let raw = null;
export function decodePNG(bytes, into) {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const w = dv.getUint32(16), h = dv.getUint32(20);
  if (u[24] !== 8 || u[25] !== 2 || u[28] !== 0) throw new Error('cr_footage: only 8-bit RGB, non-interlaced PNG');
  let n = 0; for (let p = 8; p < u.length;) { const len = dv.getUint32(p); if (dv.getUint32(p + 4) === 0x49444154) n += len; p += 12 + len; }
  const z = new Uint8Array(n); n = 0;
  for (let p = 8; p < u.length;) { const len = dv.getUint32(p); if (dv.getUint32(p + 4) === 0x49444154) { z.set(u.subarray(p + 8, p + 8 + len), n); n += len; } p += 12 + len; }
  const stride = w * 3, need = h * (stride + 1);
  if (!raw || raw.length !== need) raw = new Uint8Array(need);
  if (inflate(z, raw) !== need) throw new Error('cr_footage: short PNG');
  const rgb = into && into.length === stride * h ? into : new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], s = y * (stride + 1) + 1, o = (h - 1 - y) * stride, up = o + stride;      // the row above in the picture is the next row in the buffer
    if (f === 0) rgb.set(raw.subarray(s, s + stride), o);
    else if (f === 1) { for (let i = 0; i < stride; i++) rgb[o + i] = raw[s + i] + (i >= 3 ? rgb[o + i - 3] : 0); }
    else if (f === 2) { for (let i = 0; i < stride; i++) rgb[o + i] = raw[s + i] + (y ? rgb[up + i] : 0); }
    else if (f === 3) { for (let i = 0; i < stride; i++) rgb[o + i] = raw[s + i] + (((i >= 3 ? rgb[o + i - 3] : 0) + (y ? rgb[up + i] : 0)) >> 1); }
    else if (f === 4) { for (let i = 0; i < stride; i++) { const a = i >= 3 ? rgb[o + i - 3] : 0, b = y ? rgb[up + i] : 0, c = i >= 3 && y ? rgb[up + i - 3] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      rgb[o + i] = raw[s + i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); } }
    else throw new Error('cr_footage: bad PNG filter');
  }
  return { w, h, rgb };
}

/* ---------------------------------------------------------------- a run of frames: files in memory, one texture */
// const film = await footage(ctx, n => `/out/page/usedcar/${String(n).padStart(5, '0')}.png`, [12, 13, ...]);
// film.frame(i) -> the texture, holding frame i (decoded only when i changes). film.tex is that texture.
export async function footage(ctx, url, indices) {
  const gl = ctx.gl, files = new Map(), tex = gl.createTexture();
  await Promise.all(indices.map(async i => { const r = await fetch(url(i)); if (!r.ok) throw new Error('cr_footage: missing ' + url(i)); files.set(i, new Uint8Array(await r.arrayBuffer())); }));
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  let held = null, rgb = null;
  return { tex, w: 0, h: 0,
    frame(i) {
      if (i === held) return this;
      const f = files.get(i); if (!f) throw new Error('cr_footage: frame ' + i + ' was not loaded');
      const d = decodePNG(f, rgb); rgb = d.rgb; this.w = d.w; this.h = d.h; held = i;
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, d.w, d.h, 0, gl.RGB, gl.UNSIGNED_BYTE, d.rgb);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      return this;
    },
    pixels(i) { this.frame(i); return { w: this.w, h: this.h, rgb }; },     // rows bottom first
  };
}

/* ---------------------------------------------------------------- the look, inverted */
const N = 18, STEP = 15, ENC = 1 / 2.4;
export const FLOOR = [0.00605, 0.00833, 0.01069];                  // look.json's glare floor; unlookTable() checks it
let lut = null;
// The table: a 324 by 18 float texture, x = red + 18 * blue, y = green, holding pow(scene, 1 / 2.4).
export function unlookTable(ctx) {
  if (lut) return lut;
  const { grade, eotf } = ctx.colour, look = ctx.look;
  if (look.floor.join() !== FLOOR.join()) throw new Error('cr_footage: the glare floor of look.json has changed');
  const data = new Float32Array(N * N * N * 4);
  const lo = [7, 9, 11], hi = look.ceilingCode;                                      // what the look can reach: black to the ceiling
  const solve = (code, start) => {
    const target = code.map((c, i) => eotf(Math.min(hi, Math.max(lo[i], c)) / 255));
    let x = start || target.map((v, i) => Math.max(v - look.floor[i], 1e-6));
    for (let n = 0; n < 400; n++) {
      const out = grade(x, look).map(eotf); let err = 0;
      x = x.map((v, i) => { const r = target[i] / Math.max(out[i], 1e-9); err = Math.max(err, Math.abs(Math.log(r))); return Math.max(v * Math.pow(r, 0.6), 0); });
      if (err < 2e-4) break;
    }
    return x;
  };
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const code = [r * STEP, g * STEP, b * STEP], x = solve(code), o = ((g * N * N) + b * N + r) * 4;
    // stored with the glare floor added back, so that the table is nearly straight in code values down to black; a
    // channel under the floor (which no light can land on) is stored as its own code, so the table stays straight there too
    for (let i = 0; i < 3; i++) data[o + i] = code[i] < lo[i] ? code[i] / 255 : Math.pow(x[i] + look.floor[i], ENC) * 1.0;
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
