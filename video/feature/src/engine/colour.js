// colour.js : colour arithmetic in JavaScript. sRGB encoding, OKLab, and a copy of the display transform
// (look.js holds the shader; out/colour/grade_ref.py is the specification) so that a scene can ask
// "what scene-linear value lands on this token?" with sceneFor().

export const eotf = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);          // code 0..1 -> linear
export const oetf = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;      // linear -> code 0..1
export const hexCode = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);           // '#e76624' -> code 0..1
export const hexLin = h => hexCode(h).map(eotf);                                                 // -> display-linear
export const LUMA = [0.2126, 0.7152, 0.0722];
export const luma = c => c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];

export function oklab([r, g, b]) {                  // linear Rec.709 -> [L, a, b]
  const l = Math.cbrt(Math.max(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0));
  const m = Math.cbrt(Math.max(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0));
  const s = Math.cbrt(Math.max(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b, 0));
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
          1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
          0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
export function oklabInv([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
        s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
          -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
          -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
// OKLab lightness, chroma and hue (degrees) of a display-linear colour. Hue is how the meter tells the four apart.
export function lch(lin) { const [L, a, b] = oklab(lin); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]; }

const sstep = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const curve = x => Math.min(1, Math.max(0, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)));

// The display transform, stages G1 to G7 of out/crew/colour.md. look: the merged look (look.json + the shot's
// overrides). Returns sRGB code 0..1 before grain. Must agree with the shader in look.js within one code value.
export function grade(lin, look) {
  const CEIL = eotf(look.ceilingCode / 255), KNEE = look.knee, e = Math.pow(2, look.exposure);
  const c = lin.map((x, i) => x * e * look.gain[i] + look.floor[i]);
  const y = Math.max(luma(c), 1e-9), t = curve(y) * CEIL, d = c.map(x => x * t / y);
  const wmax = Math.max(...look.white), wn = look.white.map(x => x / wmax), wt = wn.map(x => x * Math.min(t / luma(wn), CEIL));
  const m = Math.max(...d) / CEIL, m2 = CEIL * (m > KNEE ? KNEE + (1 - KNEE) * Math.tanh((m - KNEE) / (1 - KNEE)) : m);
  let s = 1;
  for (let i = 0; i < 3; i++) if (d[i] > m2) s = Math.min(s, (m2 - wt[i]) / (d[i] - wt[i]));
  s = Math.min(1, Math.max(0, s));
  const mixed = d.map((x, i) => Math.max(wt[i] + (x - wt[i]) * s, 0));
  const ld = oklab(d.map(x => Math.max(x, 0))), lw = oklab(wt), lm = oklab(mixed);
  let q = Math.hypot(lm[1] - lw[1], lm[2] - lw[2]) / Math.max(Math.hypot(ld[1] - lw[1], ld[2] - lw[2]), 1e-9);
  q = Math.min(1, Math.max(0, Math.min(q, 1 - sstep(0.36, 0.97, t / CEIL))));
  const k = (0.80 + 0.20 * sstep(0.20, 0.45, lm[0]) - 0.15 * sstep(0.88, 1.00, lm[0])) * look.sat;
  const lab = [lm[0], (lw[1] + (ld[1] - lw[1]) * q) * k, (lw[2] + (ld[2] - lw[2]) * q) * k];
  return oklabInv(lab).map(x => oetf(Math.min(CEIL, Math.max(0, x))));
}

// The scene-linear colour that the look lands on a display token: ctx.sceneFor('#e76624').
// The four hues come out near middle grey (luminance 0.17 to 0.22); a light brighter than that loses colour
// toward white: by one stop over it keeps 60 to 95% of its chroma, by two stops about a third.
export function sceneFor(hex, look) {
  const target = hexLin(hex);
  let x = target.map((v, i) => Math.max(v - look.floor[i], 1e-6));
  for (let n = 0; n < 200; n++) {
    const out = grade(x, look).map(eotf);
    x = x.map((v, i) => Math.max(v * Math.pow(target[i] / Math.max(out[i], 1e-9), 0.6), 0));
  }
  return x;
}
