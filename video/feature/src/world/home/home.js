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

// seconds of film for one year in "the years" (S02: four seasons in nine seconds, ending inside the long evening)
export const YEAR_RATE = 0.86 / 9, YEAR_PHASE0 = 0.085;
export const yearPhase = t => YEAR_PHASE0 + t * YEAR_RATE;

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
  // R: wood. G: where its crown can carry leaves and blossom. B: twigs.
  const cam = ctx.math.camera({ eye: DOOR_CAM.eye, target: DOOR_CAM.target, focal: DOOR_CAM.focal });
  const tree = ctx.layer(ctx.PW, ctx.PH);
  {
    const g = tree.g, rnd = ctx.math.mulberry32(1890), foot = cam.project([-3.55, 0.125, -3.0]);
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
        if (depth >= 2) tips.push([px, py, depth]);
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
    // the crown: soft masses round the boughs
    for (const [x, y, d] of tips) {
      const r = 20 + 26 * rnd() + (d >= 4 ? 10 : 0), gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(0,255,0,0.13)'); gr.addColorStop(1, 'rgba(0,255,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    }
    tree.upload(); mip(tree.tex);
  }

  const win = ctx.colour.hexLin(WINDOW_HEX), wy = 0.2126 * win[0] + 0.7152 * win[1] + 0.0722 * win[2];
  const uniforms = () => ({
    ...Object.fromEntries(NAMES.map(n => ['uP' + cap(n), plates[n]])), uPMatte: matte.tex, uPTree: tree.tex,
    uHEye: cam.eye, uHRight: cam.right, uHUp: cam.up, uHFwd: cam.fwd, uHTan: cam.tan, uHWin: win.map(x => x / wy),
  });
  const prog = ctx.shader(`${ctx.NOISE}\n${HOME_GLSL}
    uniform float uT, uPhase, uYears;
    void main(){ o = vec4(homeImage(vec2(vUv.x, 1.0 - vUv.y), uT, uPhase, uYears, 0.0), 1.0); }`);
  const draw = (ctx, { t = 0, phase = 0, years = 0 }) => ctx.pass(prog, { ...uniforms(), uT: t, uPhase: phase, uYears: years });
  return { draw, uniforms, GLSL: HOME_GLSL, plates, matte, tree, cam, HOUSE };
}

// Needs ctx.NOISE before it.
export const HOME_GLSL = `
uniform sampler2D ${NAMES.map(n => 'uP' + cap(n)).join(', ')}, uPMatte, uPTree;
uniform vec3 uHEye, uHRight, uHUp, uHFwd, uHWin; uniform vec2 uHTan;
float hLum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 hTex(sampler2D s, vec2 uv, float lod){ return textureLod(s, vec2(uv.x, 1.0 - uv.y), lod).rgb; }

// the four seasons' weights at a phase of the year: slow dissolves between holds
vec4 hSeasons(float phase){
  float p = fract(phase) * 4.0 - 0.5;                      // 0 at leaves, 1 at snow, 2 at blossom, 3 at long evening
  float i = floor(p), s = smoothstep(0.24, 0.76, p - i);
  vec4 w = vec4(0.0);
  int a = int(mod(i + 4.0, 4.0)), b = int(mod(i + 5.0, 4.0));
  w[a] += 1.0 - s; w[b] += s;
  return w;
}
// things falling through the air, in layers. px: design pixels. Returns coverage.
float hFall(vec2 px, float t, float cell, float size, float fall, float drift, float dens, float seed, float leaf){
  vec2 p = px / cell; p.y -= t * fall / cell; p.x -= t * drift / cell;
  vec2 id = floor(p), f = fract(p) - 0.5;
  float h = hash21(id + seed), h2 = hash21(id + seed + 71.0), h3 = hash21(id + seed + 137.0);
  if (h > dens) return 0.0;
  vec2 d = f - (vec2(h2, h3) - 0.5) * 0.55 - vec2(0.16 * sin(t * (0.9 + h2) + h3 * 40.0), 0.0);
  float a = t * (1.5 + 2.0 * h3) * leaf + h2 * 6.28, cs = cos(a), sn = sin(a);
  d = vec2(cs * d.x + sn * d.y, -sn * d.x + cs * d.y) * vec2(1.0, 1.0 + 1.6 * leaf * (0.5 + 0.5 * sin(t * 2.3 * (0.6 + h) + h3 * 20.0)));
  return smoothstep(size, size * 0.45, length(d) * cell);
}

// The door frame at uv (y down), time t; years 0: the door at dusk; 1: the seasons at phase. lod: mip level.
vec3 homeImage(vec2 uv, float t, float phase, float years, float lod){
  vec2 px = uv * vec2(1920.0, 804.0);
  float soft = clamp(1.6 - 0.5 * lod, 0.0, 1.0);          // fine things fade as the picture is drawn small
  vec3 mt = textureLod(uPMatte, uv, lod).rgb; float car = mt.r, house = mt.g, sky = mt.b;
  vec4 w = hSeasons(phase) * years; float dk = 1.0 - years;
  float wA = w.x, wW = w.y, wS = w.z, wE = w.w;
  // where this pixel's ray meets the road or the pavement
  vec3 rd = normalize(uHFwd + uHRight * (uv.x * 2.0 - 1.0) * uHTan.x + uHUp * (1.0 - uv.y * 2.0) * uHTan.y);
  vec3 g = vec3(0.0, 0.0, -99.0);
  if (rd.y < -0.004) { g = uHEye + rd * (-uHEye.y / rd.y); if (g.z < -1.15) g = uHEye + rd * ((0.125 - uHEye.y) / rd.y); }
  float ground = step(-4.42, g.z) * (1.0 - car) * (1.0 - house);

  // ---- light: plates
  vec3 pWin = hTex(uPWin, uv, lod), pSpill = hTex(uPSpill, uv, lod), pWinter = hTex(uPWinter, uv, lod);
  float lit = dk + 0.12 * wA + 1.0 * wW + 0.22 * wE;       // how far the room's light is on
  float lamp = 0.55 * dk + 0.40 * wW;
  vec3 L = vec3(0.0);
  if (dk > 0.0) L += dk * 1.10 * hTex(uPDusk, uv, lod);
  if (wA > 0.0) L += wA * 0.78 * hTex(uPAutumn, uv, lod);
  if (wW > 0.0) L += wW * 0.66 * pWinter;
  if (wS > 0.0) L += wS * 0.86 * hTex(uPSpring, uv, lod);
  if (wE > 0.0) { vec3 e = hTex(uPEvening, uv, lod); L += wE * 0.84 * mix(vec3(hLum(e)), e, 0.62); }   // the key is kept a low-saturation peach-rose on the white wall
  if (lamp > 0.0) L += lamp * 0.30 * hTex(uPLamp, uv, lod);

  // ---- the sky: two colours (warm low, a cool grey above), and slow cloud lit from its low side
  if (sky > 0.0) {
    float hgt = clamp((0.56 - uv.y) / 0.56, 0.0, 1.0);
    vec2 cp = vec2(uv.x * 1.9 + t * 0.004, uv.y * 6.0) / (0.30 + 0.9 * hgt);
    float wv = fbm(cp * 0.9 + 3.0);
    float cl = fbm(cp * vec2(1.4, 2.6) + 2.2 * wv + 9.0), cl2 = fbm(cp * 5.3 + 17.0);
    float cloud = smoothstep(0.40, 0.68, cl + 0.18 * (cl2 - 0.5)), rim = smoothstep(0.40, 0.50, cl) * (1.0 - smoothstep(0.50, 0.66, cl));
    float warmSky = dk + 0.9 * wE + 0.35 * wA;               // how much the low sky glows
    vec3 grad = mix(vec3(1.0), mix(vec3(1.22, 1.12, 1.08), vec3(0.50, 0.57, 0.72), smoothstep(0.0, 0.95, hgt)), 0.9 * warmSky);
    vec3 body = mix(vec3(0.70, 0.73, 0.80), vec3(0.52, 0.56, 0.66), warmSky), edge = mix(vec3(1.10), vec3(1.42, 1.18, 1.10), warmSky);
    float camt = 0.85 * dk + 0.60 * wA + 0.12 * wW + 0.80 * wS + 0.85 * wE;
    grad *= 1.0 + wS * 0.22 + wE * (0.18 + 0.30 * exp(-(hgt - 0.3) * (hgt - 0.3) / 0.03)) * vec3(1.12, 1.0, 0.98);
    vec3 skyMul = grad * mix(vec3(1.0), mix(mix(vec3(1.04), body, cloud), edge, rim * (1.0 - 0.6 * hgt)), camt);
    L *= mix(vec3(1.0), skyMul, sky);
  }

  // ---- snow: it lies where light from straight above lands; on the ground everywhere but under the car and in the wheel tracks
  float snow = 0.0;
  if (wW > 0.0) {
    float ratio = hLum(hTex(uPTop, uv, lod + 1.0)) / max(hLum(hTex(uPWinter, uv, lod + 1.0)), 1e-4);
    float capH = (3.0 + 4.5 * vnoise(vec2(px.x * 0.045, 2.0))) / 804.0;                     // a cap of snow stands on whatever has a top: seen from the side it is a white line above the roof, the bonnet, the mirror
    float below = textureLod(uPMatte, uv + vec2(0.0, capH), lod).r;
    float cap = clamp(below - car, 0.0, 1.0) * smoothstep(0.69, 0.66, uv.y);
    float sObj = smoothstep(0.09, 0.26, ratio) * (1.0 - car) + 0.35 * car * smoothstep(0.05, 0.14, ratio) * smoothstep(0.70, 0.60, uv.y);
    float n1 = vnoise(g.xz * 3.1 + 5.0), n2 = fbm(g.xz * 0.8 + 3.0);
    float underCar = (1.0 - smoothstep(1.75, 2.15, abs(g.x))) * (1.0 - smoothstep(0.62, 0.98, abs(g.z)));
    float ruts = max(smoothstep(0.20, 0.07, abs(abs(g.z - 1.75) - 0.74) + 0.10 * (n1 - 0.5)), 0.8 * smoothstep(0.24, 0.08, abs(abs(g.z - 4.6) - 0.74) + 0.14 * (n1 - 0.5))) * step(-1.0, g.z);
    float sGnd = (1.0 - underCar) * (1.0 - 0.86 * ruts) * smoothstep(0.10, 0.45, n2 + 0.55);
    snow = max(mix(sObj * (1.0 - sky), sGnd, ground), cap) * wW;
    vec3 snowE = vec3(0.84, 0.90, 1.00) * 0.255;            // snow under the closed sky
    float form = 0.86 + 0.14 * smoothstep(0.2, 1.0, ratio) - 0.10 * ground * (n1 - 0.5) - 0.22 * ground * smoothstep(0.3, 0.0, abs(g.z + 1.07));
    L = mix(L, snowE * form, snow);
  }

  // ---- the room's light: the pane, its image in paint and road, and what comes out through the window
  L += lit * uHWin * (3.0 * pWin + 11.0 * pSpill * (1.0 + 4.0 * snow));

  // ---- leaves and petals lying on the ground, drifted against the kerb and the wall
  vec3 ambS = wA * vec3(0.21) + wS * vec3(0.30, 0.31, 0.33) + wE * vec3(0.17, 0.18, 0.20) + wW * vec3(0.26, 0.27, 0.30) + dk * vec3(0.060, 0.062, 0.070);
  vec3 leafAut = vec3(0.150, 0.082, 0.074), petal = vec3(0.80, 0.70, 0.71);
  float litter = wA + 0.7 * wS;
  if (litter > 0.0 && ground > 0.0 && soft > 0.0) {
    vec2 c = g.xz / 0.06; vec2 id = floor(c), f = fract(c) - 0.5;
    float near = exp(-abs(g.z + 1.02) * 2.4) + exp(-abs(g.z + 4.22) * 3.0) + 0.5 * exp(-abs(g.z + 1.25) * 6.0);
    float drift = fbm(g.xz * vec2(0.5, 1.3) + 12.0);
    float dens = clamp((0.04 + 0.60 * near) * smoothstep(0.25, 0.75, drift + 0.4 * near) * (0.6 + 0.6 * smoothstep(3.0, -4.0, g.x)), 0.0, 0.8);
    float on = step(hash21(id + 900.0), dens) * smoothstep(0.40, 0.22, length(f - (vec2(hash21(id + 31.0), hash21(id + 57.0)) - 0.5) * 0.45));
    vec3 lc = mix(leafAut * (0.55 + 0.9 * hash21(id + 5.0)), petal, wS * 0.7 / max(litter, 1e-3));
    L = mix(L, lc * (ambS * 1.3 + L * 2.0), on * litter * soft * 0.85);
  }

  // ---- the street tree: wood, then what the season puts on it
  {
    float up = clamp((0.78 - uv.y) / 0.78, 0.0, 1.0);
    vec2 tu = uv + vec2(0.0020 * sin(t * 0.8 + uv.x * 5.0) + 0.0007 * sin(t * 1.9 + uv.y * 17.0), 0.0) * up * up;
    vec3 tr = hTex(uPTree, tu, lod);
    float twig = clamp(tr.b * 1.6, 0.0, 1.0), wood = clamp(tr.r * 1.5 + 0.85 * twig, 0.0, 1.0);
    float leafAmt = dk + wE + 0.42 * wA + 0.22 * wS;             // how full the crown is
    float crown = clamp(tr.g * 1.5, 0.0, 1.0);
    float clump = fbm(px * 0.028 + 7.0), spray = 0.5 + 1.25 * (fbm(px * 0.085 + t * vec2(0.06, 0.02) + 21.0) - 0.5), leafN = vnoise(px * 0.42 + 9.0);
    float nz = 0.56 * clump + 0.36 * spray + 0.08 * leafN;                       // lobes, sprays, leaves
    float edge = smoothstep(0.10, 0.34, crown - 0.30 * (clump - 0.5) - 0.12 * (leafN - 0.5));
    float leaves = edge * smoothstep(0.05, -0.05, nz - (0.40 + 0.25 * leafAmt)) * clamp(leafAmt * 3.0, 0.0, 1.0);
    float bl = edge * smoothstep(0.02, -0.02, 0.6 * vnoise(px * 0.16 + 3.0) + 0.4 * vnoise(px * 0.55) - 0.47) * wS;   // blossom: small pale clusters along the boughs
    float inner = smoothstep(0.30, 0.95, crown) * (1.0 - 0.5 * smoothstep(0.45, 0.70, nz));   // deep in the crown the leaves are in each other's shade
    float gx = (tr.g - hTex(uPTree, tu + vec2(0.007, 0.0), lod).g) * 9.0;
    float sdir = wE * -1.0 + (wA + wS) * 1.0;                    // which side the season's sun is on
    float lobe = clamp(0.5 + 7.0 * (clump - fbm(px * 0.028 + 7.0 + vec2(-0.30 * sdir, 0.26))), 0.0, 1.0);   // each mass of leaves has a lit shoulder
    float sunSide = clamp(0.35 * lobe + 0.5 + sdir * gx, 0.0, 1.0);
    vec3 sunC = wE * vec3(1.55, 1.12, 1.00) + wA * vec3(0.9, 0.80, 0.74) + wS * vec3(1.3, 1.26, 1.2);
    vec3 woodC = vec3(0.050, 0.045, 0.043) * (ambS * 2.0 + sunC * 0.22 * sunSide);
    woodC = mix(woodC, vec3(0.84, 0.90, 1.0) * 0.24, wW * 0.55 * clamp(tr.r * 1.5 - hTex(uPTree, tu + vec2(0.0, -0.004), lod).r * 1.5, 0.0, 1.0) + wW * 0.35 * twig);   // snow along the tops of the boughs
    vec3 leafAlb = mix(vec3(0.078, 0.074, 0.070), leafAut * 1.25, clamp(wA * 1.6, 0.0, 1.0)) * (0.70 + 0.75 * spray);
    vec3 leafC = leafAlb * (ambS * (2.2 - 1.4 * inner) * (0.7 + 0.6 * up) + sunC * (0.06 + 0.55 * sunSide + 0.75 * lobe * lobe) * (1.0 - 0.5 * inner)) + L * 0.03 * (1.0 - inner);
    vec3 blC = petal * (ambS * 1.35 + sunC * (0.12 + 0.26 * sunSide)) * (0.62 + 0.55 * vnoise(px * 0.5)) * (0.75 + 0.4 * up);
    float keep = 1.0 - car;
    L = mix(L, woodC, wood * keep);
    L = mix(L, leafC, leaves * keep);
    L = mix(L, blC, bl * keep);
  }

  // ---- the air: leaves coming down, snow, petals
  if (soft > 0.0) {
    float under = smoothstep(1000.0, 250.0, px.x);                // leaves come from the tree
    float a = 0.0;
    if (wA > 0.0) {
      a = hFall(px, t, 150.0, 6.0, 95.0, 30.0, 0.40 * under, 11.0, 1.0) + hFall(px, t, 95.0, 4.0, 70.0, 22.0, 0.36 * under, 23.0, 1.0) + hFall(px, t + 7.0, 230.0, 9.0, 130.0, 44.0, 0.28 * under, 37.0, 1.0);
      L = mix(L, leafAut * 1.2 * (ambS * 2.0 + vec3(0.9, 0.80, 0.74) * 0.45), clamp(a, 0.0, 1.0) * wA * soft);
    }
    if (wW > 0.0) {
      a = hFall(px, t, 60.0, 1.8, 55.0, 9.0, 0.55, 51.0, 0.0) + hFall(px, t, 105.0, 2.8, 85.0, 14.0, 0.50, 63.0, 0.0) + 0.7 * hFall(px, t, 190.0, 4.6, 130.0, 22.0, 0.40, 77.0, 0.0);
      L = mix(L, vec3(0.88, 0.93, 1.0) * 0.36, clamp(a, 0.0, 1.0) * wW * soft * 0.8);
    }
    if (wS > 0.0) {
      a = hFall(px, t, 170.0, 3.0, 60.0, 34.0, 0.36 * under, 91.0, 1.0) + hFall(px, t, 110.0, 2.2, 45.0, 26.0, 0.32 * under, 97.0, 1.0);
      L = mix(L, petal * (ambS * 1.6 + vec3(1.3, 1.26, 1.2) * 0.30), clamp(a, 0.0, 1.0) * wS * soft);
    }
  }
  return max(L, vec3(0.0));
}
`;
