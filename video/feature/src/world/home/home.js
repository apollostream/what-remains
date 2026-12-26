// home.js : the door, as a picture that is a sum of plates. Kerb team C.
//
// The door framing never moves, and light adds. So the house, the car and the street are drawn once by the kerb
// world under each light (bake.cjs, hero quality) and kept as plates; every frame of "the door", "the years" and
// the hundred tiles of S10 is a weighted sum of those plates, with what the matte painter adds on top: a street
// tree that keeps the seasons, clouds, falling leaves, snow and petals, snow lying where light from straight above
// would land, and leaves blown against the kerb. A frame costs a few texture reads a pixel, at any size, so a
// hundred copies are one pass.
//
//   const home = await createHome(ctx);                       // in init
//   home.draw(ctx, { t, phase, years });                      // the full frame, scene-linear, into the current target
//   home.GLSL, home.uniforms()                                // for a shader of your own: vec3 homeImage(uv, t, phase, years, lod)
//
// uv: 0..1 across the door frame, y down. t: seconds (clouds, air, things falling; any value). years: 0 is the door
// at dusk with its window lit; 1 is the seasons, placed by phase: 0.125 leaves, 0.375 snow, 0.625 blossom, 0.875
// long evening (whole numbers wrap). lod: log2 of source pixels per drawn pixel (0 full size; 3.32 for a tile).
import { HOUSE } from './house.js';
import { DOOR_CAM, WINDOW_HEX } from './set.js';

const NAMES = ['dusk', 'lamp', 'win', 'spill', 'autumn', 'winter', 'spring', 'evening', 'top'];
const cap = s => s[0].toUpperCase() + s.slice(1);

// The clock of "the years" (S02: the door's dusk, then four seasons, in nine seconds, ending inside the long evening).
// The leaves are held from phase 0.065 to 0.185 and the long evening from 0.815 to 0.935. hold: the second at which
// the leaves' hold ends (the door's dusk has dissolved into them by then); rate: years a second.
export const yearPhase = (t, hold = 1.5, rate = 0.094) => 0.185 + (t - hold) * rate;
export const yearsIn = (t, t0 = 0.125, dur = 0.8) => { const u = Math.max(0, Math.min(1, (t - t0) / dur)); return u * u * (3 - 2 * u); };

export async function createHome(ctx, { dir = new URL('./plates/', import.meta.url) } = {}) {
  const gl = ctx.gl, meta = await (await fetch(new URL('plates.json', dir))).json();
  const mip = tex => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
  // ---- the plates: ten bits of logarithm in two PNGs -> scene-linear light in a half-float texture with mip levels
  const decode = ctx.shader(`uniform sampler2D uHi, uLo; uniform float uMax, uStops;
    void main(){ ivec2 q = ivec2(int(gl_FragCoord.x), textureSize(uHi, 0).y - 1 - int(gl_FragCoord.y));   // an image bitmap keeps its first row at v = 0
      vec3 code = floor(texelFetch(uHi, q, 0).rgb * 255.0 + 0.5) * 4.0 + floor(texelFetch(uLo, q, 0).rgb * 3.0 + 0.5);
      o = vec4(mix(vec3(0.0), uMax * exp2((code / 1023.0 - 1.0) * uStops), step(0.5, code)), 1.0); }`);
  const plates = {};
  for (const n of NAMES) {
    const hi = await ctx.image(new URL(n + '.png', dir)), lo = await ctx.image(new URL(n + '.lo.png', dir));
    const tgt = ctx.target(meta.w, meta.h);
    ctx.pass(decode, { uHi: hi.tex, uLo: lo.tex, uMax: meta[n].max, uStops: meta.stops }, { target: tgt });
    mip(tgt.tex); plates[n] = tgt;
    gl.deleteTexture(hi.tex); gl.deleteTexture(lo.tex);
  }
  const matte = await ctx.image(new URL('matte.png', dir)); mip(matte.tex);

  // ---- the street tree: a young cherry on the pavement behind the car's tail, drawn once, in design pixels.
  // tree:  R wood, B twigs.
  // crown: R the summer crown (a few hundred clumps of leaves on the twigs' ends, the same every season, so it is
  //        one tree), G each clump's tone (top-lit, and no two alike), B soft clusters on the same ends: all of them
  //        are the blossom, the strongest of them are the leaves that autumn has not yet taken.
  // life:  what a household leaves against its wall, one thing a year: R, G, B.
  const cam = ctx.math.camera({ eye: DOOR_CAM.eye, target: DOOR_CAM.target, focal: DOOR_CAM.focal });
  const tree = ctx.layer(ctx.PW, ctx.PH), crown = ctx.layer(ctx.PW, ctx.PH), life = ctx.layer(ctx.PW, ctx.PH);
  const foot = cam.project([-3.55, 0.125, -3.0]);
  {
    const g = tree.g, rnd = ctx.math.mulberry32(1890);
    g.fillStyle = '#000'; g.fillRect(0, 0, ctx.PW, ctx.PH);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    const tips = [];
    // a limb is a run of short pieces that wander, thin, and lift toward the light; it forks at its end and
    // throws a side shoot or two on the way
    const limb = (x, y, a, len, w, depth) => {
      const n = depth === 0 ? 6 : 5; let px = x, py = y, pa = a;
      for (let k = 0; k < n; k++) {
        pa += (rnd() - 0.5) * (depth === 0 ? 0.10 : 0.34) - 0.07 * Math.sin(pa) * (depth > 1 ? 1 : 0);
        const nx = px + Math.sin(pa) * len / n, ny = py - Math.cos(pa) * len / n, w0 = w * (1 - 0.34 * k / n), w1 = w * (1 - 0.34 * (k + 1) / n);
        g.strokeStyle = w < 2.6 ? '#0000ff' : '#ff0000'; g.lineWidth = Math.max((w0 + w1) / 2, 0.9);
        g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        px = nx; py = ny;
        if (depth >= 3 && (k >= 2 || depth >= 5)) tips.push([px, py, depth]);
        if (depth >= 1 && depth < 6 && k >= 1 && k < n - 1 && rnd() < 0.42) limb(px, py, pa + (rnd() < 0.5 ? -1 : 1) * (0.5 + 0.5 * rnd()), len * (0.42 + 0.2 * rnd()), w1 * 0.45, depth + 2);
      }
      if (depth >= 7 || w < 0.8) return;
      const kids = depth === 0 ? 4 : (rnd() < 0.3 ? 3 : 2), spread = depth === 0 ? 0.50 : 0.56;
      for (let k = 0; k < kids; k++) {
        const off = (k - (kids - 1) / 2) * spread * (0.8 + 0.4 * rnd()) + (rnd() - 0.5) * 0.16;
        limb(px, py, pa + off, len * (depth === 0 ? 0.80 : 0.70 + 0.14 * rnd()), w * (kids >= 3 ? 0.50 : 0.64), depth + 1);
      }
    };
    limb(foot[0], foot[1] + 5, 0.06, 200, 36, 0);
    // the trunk's flare into the paving
    g.fillStyle = '#ff0000'; g.beginPath(); g.moveTo(foot[0] - 24, foot[1] + 7); g.quadraticCurveTo(foot[0] - 13, foot[1] - 6, foot[0] - 13, foot[1] - 40); g.lineTo(foot[0] + 14, foot[1] - 40); g.quadraticCurveTo(foot[0] + 15, foot[1] - 6, foot[0] + 26, foot[1] + 7); g.fill();
    tree.upload(); mip(tree.tex);

    // the crown. Big shape: where the twigs end. Medium: clumps. Small: the scalloped edge of a clump, and no more.
    const c = crown.g, r2 = ctx.math.mulberry32(77);
    c.fillStyle = '#000'; c.fillRect(0, 0, ctx.PW, ctx.PH);
    const clumps = [];
    for (const [x, y, d] of tips) { if (r2() > (d >= 5 ? 0.62 : 0.38)) continue; clumps.push([x + (r2() - 0.5) * 22, y + (r2() - 0.5) * 18 - 3, 7 + 8 * r2() + (d >= 5 ? 2 : 0), r2(), r2()]); }
    const ys = clumps.map(q => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    clumps.sort((a, b) => (b[1] + 60 * b[3]) - (a[1] + 60 * a[3]));               // the lower, inner clumps first; the upper ones lie over them
    for (const [x, y, r, h1] of clumps) {
      const high = 1 - (y - y0) / (y1 - y0), tone = Math.min(1, 0.16 + 0.50 * high + 0.42 * h1 * h1);
      const lobes = 5 + Math.floor(4 * r2());
      for (let k = 0; k < lobes; k++) {
        const a = r2() * 6.2832, q = r * (0.25 + 0.55 * r2()), lx = x + Math.cos(a) * q, ly = y + Math.sin(a) * q * 0.8, lr = r * (0.34 + 0.30 * r2());
        const gr = c.createLinearGradient(0, ly - lr, 0, ly + lr), t0 = Math.round(255 * Math.min(1, tone * 1.25)), t1 = Math.round(255 * tone * 0.45);
        gr.addColorStop(0, `rgb(255,${t0},0)`); gr.addColorStop(1, `rgb(255,${t1},0)`);
        c.fillStyle = gr; c.beginPath(); c.arc(lx, ly, lr, 0, 6.2832); c.fill();
      }
    }
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, h1, h2] of clumps) {
      const br = 7 + 9 * h2, gr = c.createRadialGradient(x, y, 0, x, y, br), a = 0.30 + 0.70 * h1;
      gr.addColorStop(0, `rgba(0,0,255,${a})`); gr.addColorStop(0.55, `rgba(0,0,255,${a * 0.6})`); gr.addColorStop(1, 'rgba(0,0,255,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(x + (h2 - 0.5) * 8, y + (h1 - 0.5) * 8, br, 0, 6.2832); c.fill();
    }
    crown.upload(); mip(crown.tex);

    // what stands against the wall under the right-hand window: a tricycle, then a child's bicycle, then a full-size one
    const l = life.g; l.fillStyle = '#000'; l.fillRect(0, 0, ctx.PW, ctx.PH); l.globalCompositeOperation = 'lighter'; l.lineCap = 'round'; l.lineJoin = 'round';
    const base = cam.project([6.9, 0.125, -4.2]), ppm = cam.focalPx / base[2];
    const bike = (col, cx, wr, len, trike) => {
      const y = base[1] - 1, a = cx - len / 2, b = cx + len / 2, hub = y - wr;
      l.strokeStyle = col; l.lineWidth = Math.max(1.6, wr * 0.11);
      for (const x of [a, b]) { l.beginPath(); l.arc(x, hub - (trike && x === a ? 0 : 0), trike && x === a ? wr * 0.62 : wr, 0, 6.2832); l.stroke(); }
      const ha = trike ? y - wr * 0.62 : hub, seat = [a + len * 0.30, hub - wr * 1.25], bb = [a + len * 0.42, hub + wr * 0.05], head = [b - len * 0.16, hub - wr * 1.35];
      l.lineWidth = Math.max(2.0, wr * 0.13);
      l.beginPath(); l.moveTo(a, ha); l.lineTo(bb[0], bb[1]); l.lineTo(seat[0], seat[1] + wr * 0.1); l.lineTo(a, ha); l.moveTo(seat[0], seat[1] + wr * 0.25); l.lineTo(head[0], head[1] + wr * 0.2); l.lineTo(bb[0], bb[1]);
      l.moveTo(b, hub); l.lineTo(head[0] - wr * 0.08, head[1] - wr * 0.25); l.lineTo(head[0] - wr * 0.5, head[1] - wr * 0.32); l.stroke();
      l.lineWidth = Math.max(2.6, wr * 0.2); l.beginPath(); l.moveTo(seat[0] - wr * 0.35, seat[1]); l.lineTo(seat[0] + wr * 0.2, seat[1]); l.stroke();
    };
    bike('#ff0000', base[0] - 0.55 * ppm, 0.105 * ppm, 0.40 * ppm, true);
    bike('#00ff00', base[0] - 0.30 * ppm, 0.205 * ppm, 0.80 * ppm, false);
    bike('#0000ff', base[0], 0.335 * ppm, 1.08 * ppm, false);
    life.upload(); mip(life.tex);
  }

  const win = ctx.colour.hexLin(WINDOW_HEX), wy = 0.2126 * win[0] + 0.7152 * win[1] + 0.0722 * win[2];
  const uniforms = () => ({
    ...Object.fromEntries(NAMES.map(n => ['uP' + cap(n), plates[n]])), uPMatte: matte.tex, uPTree: tree.tex, uPCrown: crown.tex, uPLife: life.tex, uHFoot: [foot[0] / ctx.PW, foot[1] / ctx.PH],
    uHEye: cam.eye, uHRight: cam.right, uHUp: cam.up, uHFwd: cam.fwd, uHTan: cam.tan, uHWin: win.map(x => x / wy),
  });
  const prog = ctx.shader(`${ctx.NOISE}\n${HOME_GLSL}
    uniform float uT, uPhase, uYears;
    void main(){ o = vec4(homeImage(vec2(vUv.x, 1.0 - vUv.y), uT, uPhase, uYears, 0.0), 1.0); }`);
  const draw = (ctx, { t = 0, phase = 0, years = 0 }) => ctx.pass(prog, { ...uniforms(), uT: t, uPhase: phase, uYears: years });
  return { draw, uniforms, GLSL: HOME_GLSL, plates, matte, tree, crown, life, cam, HOUSE };
}

// Needs ctx.NOISE before it. After a call, gHGround is how far the pixel is open road or pavement (not car, not
// house), gHPoint the point of the world's ground seen there, and gHSeason the four seasons' weights: a shot that
// lays a shadow on the ground needs all three.
export const HOME_GLSL = `
uniform sampler2D ${NAMES.map(n => 'uP' + cap(n)).join(', ')}, uPMatte, uPTree, uPCrown, uPLife;
uniform vec3 uHEye, uHRight, uHUp, uHFwd, uHWin; uniform vec2 uHTan, uHFoot;
float gHGround, gHCar; vec4 gHSeason; vec3 gHPoint, gHRay;
float hLum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 hTex(sampler2D s, vec2 uv, float lod){ return textureLod(s, vec2(uv.x, 1.0 - uv.y), lod).rgb; }
// a plate with its one-pixel bright arrises taken off (the darkest of the pixel and its four neighbours)
vec3 hTexE(sampler2D s, vec2 uv, float lod, float k){
  vec3 c = hTex(s, uv, lod); if (k <= 0.0) return c;
  vec2 d = vec2(1.0 / 1920.0, 1.0 / 804.0);
  vec3 m = min(min(hTex(s, uv + vec2(d.x, 0.0), lod), hTex(s, uv - vec2(d.x, 0.0), lod)), min(hTex(s, uv + vec2(0.0, d.y), lod), hTex(s, uv - vec2(0.0, d.y), lod)));
  d *= 2.2;
  m = min(m, min(min(hTex(s, uv + vec2(d.x, 0.0), lod), hTex(s, uv - vec2(d.x, 0.0), lod)), min(hTex(s, uv + vec2(0.0, d.y), lod), hTex(s, uv - vec2(0.0, d.y), lod))));
  return mix(c, min(c, m * 1.04), k);
}
float hN3(vec2 p){ return 0.57 * vnoise(p) + 0.29 * vnoise(p * 2.03 + 11.0) + 0.14 * vnoise(p * 4.1 + 23.0); }
float hBox(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }

// the four seasons' weights at a phase of the year: slow dissolves between holds
vec4 hSeasons(float phase){
  float p = fract(phase) * 4.0 - 0.5;                      // 0 at leaves, 1 at snow, 2 at blossom, 3 at long evening
  float i = floor(p), s = smoothstep(0.24, 0.76, p - i);
  vec4 w = vec4(0.0);
  int a = int(mod(i + 4.0, 4.0)), b = int(mod(i + 5.0, 4.0));
  w[a] += 1.0 - s; w[b] += s;
  return w;
}
// things falling through the air, in layers. px: design pixels. edge: 0.45 crisp, 0 a soft disc. Returns coverage.
float hFall(vec2 px, float t, float cell, float size, float fall, float drift, float dens, float seed, float leaf, float edge){
  vec2 p = px / cell; p.y -= t * fall / cell; p.x -= t * drift / cell;
  vec2 id = floor(p), f = fract(p) - 0.5;
  float h = hash21(id + seed), h2 = hash21(id + seed + 71.0), h3 = hash21(id + seed + 137.0);
  if (h > dens) return 0.0;
  size *= 0.6 + 0.8 * h3;
  vec2 d = f - (vec2(h2, h3) - 0.5) * 0.55 - vec2(0.16 * sin(t * (0.9 + h2) + h3 * 40.0), 0.0);
  float a = t * (1.5 + 2.0 * h3) * leaf + h2 * 6.28, cs = cos(a), sn = sin(a);
  d = vec2(cs * d.x + sn * d.y, -sn * d.x + cs * d.y) * vec2(1.0, 1.0 + 1.6 * leaf * (0.5 + 0.5 * sin(t * 2.3 * (0.6 + h) + h3 * 20.0)));
  return smoothstep(size, size * edge, length(d) * cell);
}

// The door frame at uv (y down), time t; years 0: the door at dusk; 1: the seasons at phase. lod: mip level.
vec3 homeImage(vec2 uv, float t, float phase, float years, float lod){
  vec2 px = uv * vec2(1920.0, 804.0);
  float soft = clamp(1.6 - 0.5 * lod, 0.0, 1.0);          // fine things fade as the picture is drawn small
  uv.y = min(uv.y, 0.986);                                   // the plates' last rows are noisy: the road there is the road just above
  vec3 mt = textureLod(uPMatte, uv, lod).rgb; float car = mt.r, house = mt.g, sky = mt.b;
  vec4 w = hSeasons(phase) * years; float dk = 1.0 - years;
  float wA = w.x, wW = w.y, wS = w.z, wE = w.w;
  gHSeason = w;
  // where this pixel's ray meets the road or the pavement
  vec3 rd = normalize(uHFwd + uHRight * (uv.x * 2.0 - 1.0) * uHTan.x + uHUp * (1.0 - uv.y * 2.0) * uHTan.y);
  vec3 g = vec3(0.0, 0.0, -99.0);
  if (rd.y < -0.004) { g = uHEye + rd * (-uHEye.y / rd.y); if (g.z < -1.15) g = uHEye + rd * ((0.125 - uHEye.y) / rd.y); }
  float open = step(-4.42, g.z), ground = open * (1.0 - car) * (1.0 - house);
  gHGround = ground; gHPoint = g; gHCar = car; gHRay = rd;
  float back = clamp(1.0 - open, 0.0, 1.0) * (1.0 - car) * (1.0 - house);     // everything beyond the pavement that is not the house: sky, and the lead's hedge
  // the light the matte painter works in, season by season
  vec3 ambS = wA * vec3(0.20, 0.205, 0.215) + wS * vec3(0.30, 0.31, 0.33) + wE * vec3(0.17, 0.18, 0.20) + wW * vec3(0.26, 0.27, 0.30) + dk * vec3(0.060, 0.062, 0.070);
  vec3 sunC = wE * vec3(1.55, 1.12, 1.00) + wA * vec3(1.05, 0.88, 0.80) + wS * vec3(1.3, 1.26, 1.2);
  float sdir = wE * -1.0 + (wA + wS) * 1.0;                // which side the season's sun is on

  // ---- light: plates
  float er = (1.0 - clamp(lod, 0.0, 1.0)) * house;           // the lantern rakes the front and draws a bright line on every arris: off with it
  vec3 pWin = hTex(uPWin, uv, lod), pSpill = hTex(uPSpill, uv, lod), pWinter = hTex(uPWinter, uv, lod);
  float lit = dk + 0.04 * wA + 0.90 * wW + 0.10 * wE;      // how far the room's light is on: a lamp is for the dark
  float lamp = 0.55 * dk + 0.40 * wW;
  vec3 L = vec3(0.0);
  if (dk > 0.0) {
    vec3 d = 1.10 * hTex(uPDusk, uv, lod);
    // every moulding's return faces the bright low sky and comes out as a pale line round the door: an elevation drawing. Held down to the wall.
    float ld = hLum(d), k = 0.036; d *= mix(1.0, (ld < k ? 1.0 : (k + (ld - k) * 0.10) / ld), house * step(246.0, px.y) * smoothstep(586.0, 570.0, px.y));
    L += dk * d;
  }
  if (wA > 0.0) L += wA * 1.02 * hTex(uPAutumn, uv, lod);
  if (wW > 0.0) L += wW * 0.66 * pWinter;
  if (wS > 0.0) L += wS * 0.86 * hTex(uPSpring, uv, lod);
  if (wE > 0.0) { vec3 e = hTex(uPEvening, uv, lod); L += wE * 0.84 * mix(vec3(hLum(e)), e, 0.62); }   // the key is kept a low-saturation peach-rose on the white wall
  if (lamp > 0.0) L += lamp * 0.30 * hTexE(uPLamp, uv, lod, er);
  L *= mix(vec3(1.0), vec3(1.05, 1.0, 0.945), dk);          // the first telling's warm grade lies over the whole door picture

  // ---- the front wall is lime render: it has weather in it, and it is darker and damper toward the ground
  if (house > 0.0 && px.y > 246.0 && px.y < 598.0) {
    float hgt = clamp((596.0 - px.y) / 350.0, 0.0, 1.0);
    float stain = hN3(px * vec2(0.011, 0.006) + 3.0), fine = vnoise(px * 0.45 + 40.0);
    float runs = smoothstep(0.55, 0.9, vnoise(vec2(px.x * 0.09, 5.0))) * smoothstep(0.0, 0.5, hN3(vec2(px.x * 0.09, px.y * 0.012)));   // where water has run down
    float damp = smoothstep(0.26 + 0.16 * hN3(vec2(px.x * 0.02, 7.0)), 0.0, hgt);
    float wall = (0.84 + 0.30 * hgt) * (0.90 + 0.20 * stain) * (1.0 - 0.035 * runs) * (1.0 - 0.30 * damp) * (0.975 + 0.05 * fine * soft);
    L *= mix(1.0, wall, house * smoothstep(0.02, 0.10, hLum(L) / max(hLum(ambS), 1e-3)));    // the door and the glass are not render
  }

  // ---- the sky: two colours (warm low, a cool grey above), and slow cloud lit from its low side
  float hgt = clamp((0.56 - uv.y) / 0.56, 0.0, 1.0);
  float warmSky = dk + 0.9 * wE + 0.55 * wA;               // how much the low sky glows
  if (sky > 0.0) {
    vec2 cp = vec2(uv.x * 1.9 + t * 0.011, uv.y * 6.0) / (0.30 + 0.9 * hgt);
    float wv = fbm(cp * 0.9 + 3.0);
    float cl = fbm(cp * vec2(1.4, 2.6) + 2.2 * wv + 9.0), cl2 = fbm(cp * 5.3 + 17.0);
    float cloud = smoothstep(0.40, 0.68, cl + 0.18 * (cl2 - 0.5)), rim = smoothstep(0.40, 0.50, cl) * (1.0 - smoothstep(0.50, 0.66, cl));
    vec3 low = mix(vec3(1.22, 1.12, 1.08), vec3(1.54, 1.13, 0.98), dk);                    // at the door the last of the day is rose
    vec3 grad = mix(vec3(1.0), mix(low, vec3(0.50, 0.57, 0.72), smoothstep(0.0 + 0.16 * dk, 0.95 + 0.20 * dk, hgt)), 0.9 * warmSky);
    vec3 body = mix(vec3(0.70, 0.73, 0.80), vec3(0.52, 0.56, 0.66), warmSky), edge = mix(vec3(1.10), mix(vec3(1.42, 1.18, 1.10), vec3(1.55, 1.20, 1.04), dk), warmSky);
    float camt = 0.85 * dk + 0.60 * wA + 0.12 * wW + 0.80 * wS + 0.85 * wE;
    grad *= 1.0 + wS * 0.22 + wE * (0.18 + 0.30 * exp(-(hgt - 0.3) * (hgt - 0.3) / 0.03)) * vec3(1.12, 1.0, 0.98) + dk * 0.34 * exp(-hgt * hgt / 0.05);
    vec3 skyMul = grad * mix(vec3(1.0), mix(mix(vec3(1.04), body, cloud), edge, rim * (1.0 - 0.6 * hgt)), camt);
    L *= mix(vec3(1.0), skyMul, sky);
  }

  // ---- beyond the pavement, in three steps of air: a far line of trees, a neighbour's roofs, the hedge and a low garden wall
  if (back > 0.0 && px.y > 330.0) {
    vec3 skyLow = dk * vec3(0.200, 0.150, 0.140) + wA * vec3(0.30, 0.30, 0.32) + wW * vec3(0.33, 0.35, 0.39) + wS * vec3(0.40, 0.42, 0.46) + wE * vec3(0.36, 0.29, 0.28);   // the colour of the air low down
    float e = 1.2 + 2.0 * lod;
    // 1: trees a long way off, pale with the air between
    float yT = 440.0 - 16.0 * hN3(vec2(px.x / 230.0, 1.0)) - 17.0 * vnoise(vec2(px.x / 47.0, 4.0)) - 7.0 * vnoise(vec2(px.x / 19.0, 8.0)) - 2.5 * vnoise(vec2(px.x / 6.0, 12.0)) * soft;
    vec3 c = mix(sky > 0.5 ? L : skyLow, skyLow * vec3(0.52, 0.55, 0.60), smoothstep(-e, e, px.y - yT));
    // 2: the neighbours: a roof and its stack on the left, a gable coming in on the right
    float rf = max(max(390.0 - px.y, abs(px.x - 505.0) - 150.0 - (px.y - 390.0) * 0.9), -1.0e3);
    rf = min(rf, max(max(366.0 - px.y, abs(px.x - 566.0) - 9.0), px.y - 400.0));          // its stack
    rf = min(rf, max(404.0 - px.y - (px.x - 1838.0) * 0.62, 1806.0 - px.x));                // the gable on the right
    c = mix(c, skyLow * vec3(0.27, 0.29, 0.33) * (1.0 + 0.5 * wW), smoothstep(e, -e, rf));
    // 3: the hedge, clipped, with the light on its top; and the wall in front of it
    float yH = 455.0 - 7.0 * hN3(vec2(px.x / 60.0, 2.0)) - 3.0 * vnoise(vec2(px.x / 13.0, 6.0)) * soft;
    float inH = smoothstep(-1.0, 1.0, px.y - yH), dH = px.y - yH;
    float leaf = 0.75 + 0.5 * hN3(px * vec2(0.09, 0.12)) * (0.5 + 0.5 * soft);
    vec3 ambB = ambS + dk * vec3(0.085, 0.070, 0.070);                                       // the open sky over the road lights whatever faces it
    vec3 hedge = vec3(0.060, 0.062, 0.058) * leaf * (ambB * (0.9 + 2.2 * exp(-dH / 9.0)) + sunC * (0.05 + 0.35 * exp(-dH / 6.0)) + skyLow * 0.10 * exp(-dH / 30.0));
    hedge = mix(hedge, vec3(0.84, 0.90, 1.00) * 0.25 * (0.9 + 0.1 * leaf), wW * smoothstep(8.0 + 4.0 * vnoise(vec2(px.x / 19.0, 3.0)), 4.0, dH));   // snow lies on it in one clean line
    c = mix(c, hedge, inH);
    float yW = 551.0, inW = smoothstep(-0.8, 0.8, px.y - yW), dW = px.y - yW;
    float course = 1.0 - 0.10 * smoothstep(0.75, 0.95, abs(fract(dW / 8.5) * 2.0 - 1.0)) * soft * step(5.0, dW);
    float stone = 0.86 + 0.28 * hN3(floor(vec2(px.x / 26.0 + 0.5 * floor(dW / 8.5), dW / 8.5)) * 1.7 + 2.0);
    vec3 wallC = vec3(0.20, 0.195, 0.19) * stone * course * (ambB * (0.95 - 0.25 * smoothstep(20.0, 46.0, dW)) + sunC * (0.16 * wE + 0.05 * wA + 0.12 * wS));
    wallC = mix(wallC, vec3(0.30, 0.295, 0.29) * (ambB * 1.5 + sunC * 0.2), smoothstep(5.5, 4.0, dW));                 // the coping
    wallC = mix(wallC, vec3(0.84, 0.90, 1.00) * 0.26, wW * smoothstep(4.0, 2.5, dW));
    c = mix(c, wallC, inW);
    L = mix(L, c, back * step(yT - 60.0, px.y));
  }

  // ---- snow: it lies where light from straight above lands; on the ground everywhere but under the car and in the wheel tracks
  float snow = 0.0;
  if (wW > 0.0) {
    float ratio = hLum(hTex(uPTop, uv, lod + 1.0)) / max(hLum(hTex(uPWinter, uv, lod + 1.0)), 1e-4);
    float capH = (3.0 + 4.5 * vnoise(vec2(px.x * 0.045, 2.0))) / 804.0;                     // a cap of snow stands on whatever has a top: seen from the side it is a white line above the roof, the bonnet, the mirror
    float below = textureLod(uPMatte, uv + vec2(0.0, capH), lod).r;
    float cap = clamp(below - car, 0.0, 1.0) * smoothstep(0.69, 0.66, uv.y);
    float sObj = smoothstep(0.09, 0.26, ratio) * (1.0 - car) + 0.35 * car * smoothstep(0.05, 0.14, ratio) * smoothstep(0.70, 0.60, uv.y);
    float n1 = vnoise(g.xz * 3.1 + 5.0), n2 = fbm(g.xz * 0.8 + 3.0), n3 = hN3(g.xz * vec2(0.22, 0.9) + 9.0);
    float underCar = (1.0 - smoothstep(1.75, 2.15, abs(g.x))) * (1.0 - smoothstep(0.62, 0.98, abs(g.z)));
    // where wheels have been: two pairs of soft tracks that wander, fill in and break up, not ruled lines
    float wander = 0.55 * (n3 - 0.5);
    float tr1 = smoothstep(0.30, 0.05, abs(abs(g.z - 1.80 - wander) - 0.74) + 0.22 * (n1 - 0.5)), tr2 = smoothstep(0.34, 0.06, abs(abs(g.z - 4.5 + 0.7 * wander) - 0.74) + 0.26 * (n1 - 0.5));
    float ruts = max(tr1, 0.8 * tr2) * step(-1.0, g.z) * smoothstep(0.25, 0.60, hN3(g.xz * vec2(0.5, 1.6) + 31.0) + 0.15);
    // someone has walked from the door to the car
    vec2 fa = vec2(4.30, -4.05), fb = vec2(2.55, -1.30), fd = normalize(fb - fa); float fl = length(fb - fa);
    float fs = dot(g.xz - fa, fd), fi = floor(fs / 0.62), fside = mod(fi, 2.0) < 0.5 ? -0.10 : 0.10;
    vec2 fq = vec2(fs - (fi + 0.5) * 0.62, dot(g.xz - fa, vec2(-fd.y, fd.x)) - fside);
    float prints = smoothstep(1.0, 0.7, length(fq / vec2(0.15, 0.065))) * step(0.0, fs) * step(fs, fl) * step(g.z, -1.15) * soft;
    float sGnd = (1.0 - underCar) * (1.0 - 0.55 * ruts) * (1.0 - 0.75 * prints) * smoothstep(0.10, 0.45, n2 + 0.55);
    snow = max(mix(sObj * (1.0 - sky) * (1.0 - back), sGnd, ground), cap) * wW;
    vec3 snowE = vec3(0.84, 0.90, 1.00) * 0.255;            // snow under the closed sky
    float form = 0.86 + 0.14 * smoothstep(0.2, 1.0, ratio) - 0.10 * ground * (n1 - 0.5) - 0.22 * ground * smoothstep(0.3, 0.0, abs(g.z + 1.07)) - 0.07 * ground * ruts;
    L = mix(L, snowE * form, snow);
    // frost on the car's glass: it has stood all night
    float glass = car * smoothstep(0.045, 0.020, hLum(pWinter)) * smoothstep(425.0, 440.0, px.y) * smoothstep(522.0, 500.0, px.y) * smoothstep(340.0, 372.0, px.x) * smoothstep(775.0, 740.0, px.x);
    L = mix(L, vec3(0.84, 0.90, 1.00) * (0.10 + 0.08 * hN3(px * 0.08)), glass * wW * (0.45 + 0.4 * hN3(px * vec2(0.03, 0.05) + 5.0)));
  }

  // ---- the room's light: the pane, its image in paint and road, what comes out through the window, and its glow on the wall
  {
    vec3 P = 3.0 * pWin; float lp = hLum(P);
    P *= 1.0 / (1.0 + lp / 0.62);                                                           // a lamp behind a curtain, not a hole in the film
    vec2 wc = px - vec2(966.4, 391.4);
    float inWin = smoothstep(4.0, -2.0, hBox(wc, vec2(63.0, 86.3)));
    P *= mix(1.0, 0.80 + 0.30 * sin(wc.x * 0.42 + 1.2 * sin(wc.y * 0.02)) * soft + 0.5 * exp(-dot(wc - vec2(8.0, 30.0), wc - vec2(8.0, 30.0)) / 1800.0), inWin);   // the folds of the curtain; the lamp behind it
    float shim = 1.0 + ground * 0.7 * (hN3(vec2(px.x * 0.07, px.y * 0.35 - t * 2.4)) - 0.5) * soft;        // the wet road never holds a light still
    float glow = house * (1.0 - inWin) * (0.050 * exp(-max(hBox(wc, vec2(63.0, 86.3)), 0.0) / 46.0) + 0.026 * exp(-max(hBox(wc, vec2(63.0, 86.3)), 0.0) / 230.0)) * step(246.0, px.y);
    // the pane's image on the bonnet sat where the head lamp is and read as a lamp alight: it is taken off the nose and laid back along the bonnet's top instead
    float nose = car * exp(-dot((px - vec2(928.0, 538.0)) / vec2(70.0, 26.0), (px - vec2(928.0, 538.0)) / vec2(70.0, 26.0)));
    float sheen = car * exp(-pow((px.y - (509.0 + 0.105 * (px.x - 780.0))) / 5.5, 2.0)) * smoothstep(735.0, 800.0, px.x) * smoothstep(975.0, 900.0, px.x);
    L += lit * uHWin * (P * shim * (1.0 - 0.93 * nose) + 11.0 * pSpill * (1.0 + 4.0 * snow) * (1.0 - 0.85 * nose) + glow + 0.035 * sheen);
  }

  // ---- leaves and petals lying on the ground, drifted against the kerb and the wall
  vec3 leafAut = vec3(0.120, 0.074, 0.058), petal = vec3(0.80, 0.70, 0.71);
  float litter = wA + 0.8 * wS;
  if (litter > 0.0 && ground > 0.0 && soft > 0.0) {
    vec2 c = g.xz / 0.06; vec2 id = floor(c), f = fract(c) - 0.5;
    float near = exp(-abs(g.z + 1.02) * 2.4) + exp(-abs(g.z + 4.22) * 3.0) + 0.5 * exp(-abs(g.z + 1.25) * 6.0);
    float under = exp(-dot((g.xz - vec2(-3.4, -2.6)) / vec2(3.4, 2.2), (g.xz - vec2(-3.4, -2.6)) / vec2(3.4, 2.2)));   // a carpet under the tree
    float drift = fbm(g.xz * vec2(0.5, 1.3) + 12.0);
    float dens = clamp((0.05 + 0.70 * near + 0.85 * under) * smoothstep(0.25, 0.75, drift + 0.4 * near + 0.5 * under) * (0.6 + 0.6 * smoothstep(3.0, -4.0, g.x)), 0.0, 0.9);
    float on = step(hash21(id + 900.0), dens) * smoothstep(0.42, 0.22, length(f - (vec2(hash21(id + 31.0), hash21(id + 57.0)) - 0.5) * 0.45));
    vec3 lc = mix(leafAut * (0.55 + 0.9 * hash21(id + 5.0)), petal, wS * 0.8 / max(litter, 1e-3));
    L = mix(L, lc * (ambS * 1.3 + L * 2.0), on * litter * soft * 0.85);
  }

  // ---- what a household leaves about: a wreath on the door at midwinter; under the far window, the thing with wheels gets bigger every year
  {
    vec2 wr = px - vec2(1262.0, 372.0); float ring = abs(length(wr) - 13.0) - 4.0 - 1.5 * vnoise(px * 0.9);
    L = mix(L, vec3(0.05, 0.052, 0.05) * ambS * 3.0 + vec3(0.84, 0.90, 1.0) * 0.20 * step(0.72, vnoise(px * 1.3 + 3.0)), smoothstep(1.0, -1.0, ring) * wW * house * soft);
    vec3 lf = hTex(uPLife, uv, lod);
    float yr = phase * years;                                                               // each stands from blossom until the leaves are down again
    float k0 = smoothstep(0.50, 0.60, yr) * smoothstep(1.26, 1.16, yr), k1 = smoothstep(1.50, 1.60, yr) * smoothstep(2.26, 2.16, yr), k2 = smoothstep(2.50, 2.60, yr) * smoothstep(3.26, 3.16, yr);
    float cov = clamp(lf.r * k0 + lf.g * k1 + lf.b * k2, 0.0, 1.0);
    L = mix(L, vec3(0.045, 0.047, 0.052) * (ambS * 2.2 + sunC * 0.25), cov * (1.0 - car));
  }

  // ---- the street tree: wood, then what the season puts on it. It is a little taller every year.
  {
    float grow = 1.0 + 0.036 * max(phase - 0.085, 0.0) * years;
    vec2 tuv = uHFoot + (uv - uHFoot) / grow;
    float up = clamp((0.78 - tuv.y) / 0.78, 0.0, 1.0);
    vec2 tu = tuv + vec2(0.0020 * sin(t * 0.8 + uv.x * 5.0) + 0.0007 * sin(t * 1.9 + uv.y * 17.0), 0.0) * up * up;
    vec2 cu = tu + vec2(0.0011 * sin(t * 1.7 + px.x * 0.071 + px.y * 0.043), 0.0009 * sin(t * 2.3 + px.x * 0.053)) * up * soft;   // the leaves stir more than the wood
    vec3 tr = hTex(uPTree, tu, lod), cr = hTex(uPCrown, cu, lod);
    float twig = clamp(tr.b * 1.6, 0.0, 1.0), wood = clamp(tr.r * 1.5 + 0.85 * twig, 0.0, 1.0);
    float tone = cr.g / max(cr.r, 0.2);
    float full = smoothstep(0.38, 0.62, cr.r), thin = smoothstep(0.56, 0.66, cr.b) * full, blos = smoothstep(0.10, 0.52, cr.b);
    float leaves = full * clamp(dk + wE, 0.0, 1.0) + thin * wA + 0.30 * thin * wS;
    float rimL = clamp((cr.r - hTex(uPCrown, cu + vec2(0.0042 * sdir, 0.0050), lod).r) * 1.4, 0.0, 1.0) * smoothstep(0.70, 0.95, cr.r);     // the side of a clump that faces the sun
    vec3 woodC = vec3(0.050, 0.045, 0.043) * (ambS * 2.0 + sunC * 0.22 * (0.5 + 0.5 * sdir * sign(uv.x - uHFoot.x)));
    woodC = mix(woodC, vec3(0.84, 0.90, 1.0) * 0.24, wW * 0.55 * clamp(tr.r * 1.5 - hTex(uPTree, tu + vec2(0.0, -0.004), lod).r * 1.5, 0.0, 1.0) + wW * 0.35 * twig);   // snow along the tops of the boughs
    vec3 leafAlb = mix(vec3(0.074, 0.072, 0.066), leafAut * 1.15, clamp(wA * 1.6, 0.0, 1.0)) * (0.45 + 1.0 * tone);
    vec3 leafC = leafAlb * (ambS * (0.9 + 1.6 * tone) + sunC * (0.05 + 0.30 * tone + 0.50 * rimL));
    vec3 blC = petal * (ambS * 1.45 + sunC * (0.14 + 0.30 * tone)) * (0.72 + 0.40 * tone);
    float keep = 1.0 - car;
    L = mix(L, woodC, wood * keep);
    L = mix(L, leafC, clamp(leaves, 0.0, 1.0) * keep);
    L = mix(L, blC, blos * wS * keep);
  }

  // ---- smoke from the near stack: the house is lived in. It leans with the air and runs out flat over the ridge.
  {
    float amt = dk + 0.55 * wA + 1.0 * wW + 0.30 * wE;
    vec2 sp = px - vec2(850.0, 12.0);
    if (amt > 0.0 && sp.x > -30.0 && sp.x < 900.0 && px.y < 150.0) {
      float u = sp.x - 46.0 * t;                                                            // the smoke is carried: its shapes travel with the air
      float rise = 1.0 - exp(-max(sp.x, 0.0) / 60.0);
      float yc = 6.0 + 15.0 * rise + 0.030 * max(sp.x, 0.0) + 38.0 * (hN3(vec2(u / 120.0, 3.0)) - 0.5) * rise;
      float wd = 5.0 + 12.0 * rise + 0.034 * max(sp.x, 0.0);
      float prof = exp(-pow((px.y - yc) / wd, 2.0) * 1.2);
      float puff = hN3(vec2(u / 44.0, (px.y - yc) / (wd * 1.1) + u / 260.0) + 5.0), curl = vnoise(vec2(u / 17.0, px.y / 12.0) + 9.0);
      float a = prof * smoothstep(0.30, 0.64, puff + 0.36 * prof + 0.18 * (curl - 0.5) - 0.30 * smoothstep(260.0, 880.0, sp.x)) * smoothstep(-22.0, 4.0, sp.x) * (1.0 - smoothstep(520.0, 880.0, sp.x));
      vec3 smokeC = ambS * 2.2 + dk * vec3(0.50, 0.33, 0.30) + wE * vec3(0.20, 0.13, 0.115) + wA * vec3(0.06, 0.05, 0.045) + wW * vec3(0.10, 0.11, 0.12);   // it catches the low light
      L = mix(L, smokeC * (0.80 + 0.4 * puff), clamp(a * amt * 1.0, 0.0, 0.9) * (1.0 - house));
    }
  }

  // ---- the air: leaves coming down, snow, petals
  if (soft > 0.0) {
    float under = smoothstep(1000.0, 250.0, px.x);                // leaves come from the tree
    float a = 0.0;
    if (wA > 0.0) {
      a = hFall(px, t, 150.0, 6.0, 95.0, 30.0, 0.40 * under, 11.0, 1.0, 0.45) + hFall(px, t, 95.0, 4.0, 70.0, 22.0, 0.36 * under, 23.0, 1.0, 0.45) + hFall(px, t + 7.0, 230.0, 9.0, 130.0, 44.0, 0.28 * under, 37.0, 1.0, 0.45);
      L = mix(L, leafAut * 1.2 * (ambS * 2.0 + sunC * 0.45), clamp(a, 0.0, 1.0) * wA * soft);
    }
    if (wW > 0.0) {
      // three depths: far and fine, the middle air, and a few big soft flakes close to the lens
      float far = hFall(px, t, 34.0, 1.5, 42.0, 7.0, 0.62, 51.0, 0.0, 0.3) + hFall(px + 17.0, t, 52.0, 2.2, 60.0, 11.0, 0.58, 57.0, 0.0, 0.3);
      float mid = hFall(px, t, 96.0, 3.6, 92.0, 17.0, 0.60, 63.0, 0.0, 0.2);
      float nearF = hFall(px, t, 250.0, 13.0, 170.0, 34.0, 0.55, 77.0, 0.0, 0.0);
      vec3 fl = vec3(0.88, 0.93, 1.0) * 0.36;
      L = mix(L, fl, clamp(far, 0.0, 1.0) * wW * soft * 0.55);
      L = mix(L, fl, clamp(mid, 0.0, 1.0) * wW * soft * 0.80);
      L = mix(L, fl * 1.05, nearF * wW * soft * 0.34);
    }
    if (wS > 0.0) {
      a = hFall(px, t, 170.0, 3.0, 60.0, 34.0, 0.36 * under, 91.0, 1.0, 0.45) + hFall(px, t, 110.0, 2.2, 45.0, 26.0, 0.32 * under, 97.0, 1.0, 0.45);
      L = mix(L, petal * (ambS * 1.6 + vec3(1.3, 1.26, 1.2) * 0.30), clamp(a, 0.0, 1.0) * wS * soft);
    }
  }
  return max(L, vec3(0.0));
}
`;
