// type.js : the type kit. Every letter and figure the film sets on the frame is drawn here, on the engine's
// Canvas2D type layer (design pixels, 1920 by 804, display code values, never motion blurred).
//
// Use from a scene's type hook:
//     import * as Type from '../type/type.js';
//     export function type(ctx, g, t, opts) { const T = START + t;        // T is FILM time in seconds
//       Type.counter(ctx, g, T, { lit: litOnThisFrame });  Type.groupLabels(ctx, g, T);  ... }
// Every component takes (ctx, g, T, o). It draws nothing outside its own time. Times default to the script's
// (CUE, below, film seconds); the editor moves them there, or a scene passes other values in `o`. Positions
// default to the grid below; a scene that knows where its picture is passes x and y in `o`.
//
// Rules kept here so that no scene has to remember them:
//   - Three faces, three jobs. Bodoni Moda italic is judgement, Hanken Grotesk statement, Spline Sans Mono measurement.
//   - Six sizes (SIZE). Nothing is set at any other.
//   - Bodoni is set at a pinned optical size so its hairline is about 1.5 px at the size shown (Chromium's automatic
//     setting gives 0.2 to 0.4 px). The 2D canvas cannot set a variation axis, but it does follow the font size: the
//     word is set at the optical size in px and scaled up by the transform. Fades by opacity only, no rise.
//   - Mono capitals are letterspaced 0.12 em; figures are tabular (every mono glyph is 0.6 em wide); lowercase is
//     never letterspaced. Mono and Hanken arrive over 12 frames with a 6 px rise and leave over 8 frames.
//   - Held type sits on whole pixels and is identical from frame to frame.
//   - A number is computed from truth/ on every frame; nothing here eases a figure.
//   - Type over a live picture stands on a HALO: its own glyphs in the picture's dark, spread 3 px and blurred, under
//     the letters. It clears lights within a few pixels of a letter and nothing else. There are no boxes and no pools;
//     the one wide falloff is the band under the rule of S04, which the script asks for.
//   - "Exposed with the frame" (script rule 4): see exposed(). It never falls under 4.5 to 1 as measured on the river.
//   - A component multiplies g.globalAlpha (the engine sets it for dissolves and fades); it never overwrites it.
import { HYP, PRIOR_PCT, CLUES, BAR_PCT, STAGE, SURVIVAL, WALK_AWAY_PCT, CARS, WORLDS } from '../../truth/facts.mjs';

/* ------------------------------------------------------------------ tokens (src/tokens.json is the authority) */
export const C = {
  ground: '#101317', black: '#07090b', ink: '#eef1ec', ink2: '#aab1aa',
  ink3: '#9aa29b',                                    // the tertiary grey of titles 4.2 (7.6 to 1 on black). The script's #7d857f measured 5.1 to 1 at dailies and failed
  ink3script: '#7d857f',
  creditHalted: '#4a535d', line: '#2a3038', stones: '#c9cfc8', decision: '#fff1d6',
  ember: '#2c333b',                                   // a struck light (script rule 2)
  emberType: '#4a525b',                               // struck TYPE: 2.4 to 1 on black, dead beside ink but still legible, as S11 asks
  warmShadow: '#34211c',                              // the first telling's shadow (tokens: firstTelling.shadow): type on its bright ground
  hue: HYP.map(h => h.colour),                        // blue, orange, green, amber : left bank to right bank
};
const BODONI = '"Bodoni Moda"', HANKEN = '"Hanken Grotesk"', MONO = '"Spline Sans Mono"';
const FPS = 24, F = 1 / FPS;

// The six steps: mono 18 and 24, Hanken 28 and 46, mono and Bodoni 72, Bodoni 160. The locked script names fourteen sizes (mono 16, 18, 22, 24, 26, 34, 40, 64; Hanken 32, 46; Bodoni
// 64, 72, 150, 160); nobody can tell 22 from 24 from 26, or 150 from 160, so each is set at the nearest step.
// The four names go from 32 to 28: at 32 the amber name cannot be set in two lines inside its 192 px
// without running into the green one. To go back to the script's sizes, see SCRIPT_SIZE and set them here.
export const SIZE = { small: 18, tag: 24, name: 28, lead: 46, line: 72, hero: 160 };
export const SCRIPT_SIZE = { attributions: 16, caption: 16, assumption: 18, tag: 22, credit: 24, counter: 24, plate: 24, listed: 26, address: 34, verdict: 40, count: 64, name: 32, caseName: 46, holmes: 64, rule: 72, endCard: 150, title: 160 };

/* ------------------------------------------------------------------ the grid (active picture, y down) */
export const GRID = {
  left: 96, right: 1824, centre: 960,                 // margins sit on lot column lines (96 = 1 column, 1824 = 19)
  mid: 390,                                           // a single line has the middle of its x-height here (12 above 402)
  foot: 756,                                          // baseline of the counter, the tags, the case names
  lower: 639,                                         // the lower-third line (858 of 1080)
  group: [528, 1248, 1584, 1824],                     // centres of the four groups of the lot: 11, 4, 3, 2 columns of 96
  row: 160.8,                                         // the lot's rows; the dark between row r and r + 1 is centred on r * 160.8
  stones: (100 - BAR_PCT) * 1920 / 100,               // x 288
};
const Y = y1080 => y1080 * 804 / 1080;                // the director's ruling 1: keep x, scale y

/* ------------------------------------------------------------------ cues: film seconds, from the locked script */
// Two cues depart from src/events.json on purpose (src/type/check.mjs lists them): the credits leave on the cut at
// 566.0, not by 565.5, and the attributions arrive at 599.75, under the delta, not with the address at 601.0.
export const CUE = {
  endCard:   { in: 85.5, out: 107.0, outDur: 0.5 },                         // gone in the first half second of the rewind
  credit:    { rise: 88.5, halt: 90.0, dim: 107.0, cut: 115.0, speed: Y(120), yHalt: Y(900),          // 89.33 px/s; 670
               again: 559.5, yEnd: Math.round(Y(500)), second: 562.833, ySecond: Math.round(Y(560)), out: 566.0 },
  counter: [                                                                // the holds; between them the scene supplies lit
    { t0: 92.5,  t1: 115.0, lit: 1, of: 1, stage: 0, fadeIn: true },
    { t0: 128.5, t1: 175.5, lit: CARS, of: CARS, stage: 0, fadeIn: true, hidden: [[130.5, 142.0, 'fade'], [160, 163.5]] },   // out while the four names stand
    { t0: 175.5, t1: 176.333, lit: null, of: CARS, stage: 0, to: 1 },       // the strike: lamps lit on this frame
    { t0: 176.333, t1: 211.5, lit: Math.round(SURVIVAL[1] * CARS), of: CARS, stage: 1 },
    { t0: 211.5, t1: 212.25, run: true, stage: 1 },                         // 37 OF 100 to 3,725 OF 10,000 in 18 frames
    { t0: 212.25, t1: 254.5, lit: Math.round(SURVIVAL[1] * WORLDS), of: WORLDS, stage: 1, hidden: [[230, 236]] },
    { t0: 254.5, t1: 260.0, lit: null, of: WORLDS, stage: 1, to: 2 },       // the paper gate
    { t0: 260.0, t1: 332.5, lit: Math.round(SURVIVAL[2] * WORLDS), of: WORLDS, stage: 2, hidden: [[300, 317]] },
    { t0: 332.5, t1: 335.5, lit: null, of: WORLDS, stage: 2, to: 3 },       // the door
    { t0: 335.5, t1: 375.0, lit: Math.round(SURVIVAL[3] * WORLDS), of: WORLDS, stage: 3, fadeOut: true },
  ],
  groups:    { in: [130.5, 132.5, 134.5, 136.5], namesOut: 142.0, countsOut: 150.0 },
  stonesTag: { in: 146.5, out: 150.0 },
  rule:      { in: [152.8, 155.8], out: 160.0 },                            // clears on the cut
  listed:    { in: 160.5, out: 163.5 },                                     // cut out with the picture
  plate:     { in: 165.0, out: 172.5 },
  openings:  { in: 245.0, out: 254.0 },
  readout:   { in: 275.0, stop: 286.0, out: 296.0 },
  oneHalf:   { in: 394.5, out: 407.5 },
  verdict:   { in: 427.0, out: 434.0 },
  holmes:    { in: [508.4, 511.8, 514.1, 516.4], attribution: 518.5, strike: [521.5, 525.0, 528.0],
               title: 532.0, titleCut: 533.25, titleSet: 534.5, out: 538.5 },
  assumption:{ in: 566.0, out: 573.5 },
  pageTag:   { in: 573.5, out: 583.5 },
  cases:     { in: 583.5, each: 1.25 },
  attributions: { in: 599.75, end: 605.0 },                                 // five seconds: all the film has left
  lastCard:  { in: 601.0, fade: 604.5, end: 605.0 },
};
export const CASES = ['Bank text scam', 'DNA match', 'Screening test', 'K2-18b life', 'Amelia Earhart', 'Rookie quarterback',
  'Silent recruiter', 'Layoffs', 'Quiet friend', 'Government shutdown', 'Walnut headline', 'AI essay', 'El Ni\u00f1o'];
export const CREDITS = ['CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON', 'DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE'];
const CREDIT2_LINES = ['DESIGNED, ANIMATED, SCORED', 'AND VOICED BY CLAUDE'];
if (CREDIT2_LINES.join(' ') !== CREDITS[1]) throw new Error('type.js: the second credit and its two lines differ');
export const ADDRESS = 'github.com/apollostream/what-remains';
// The wording src/music/ATTRIBUTION.md says the film owes, one clause a line; only the Salamander clause is compelled
// by a licence, and its address has a line of its own, in lower case as an address is. The last line names the
// synthetic voice (titles' ninth non-negotiable); its wording is the title designer's and wants the voice director's eye.
export const ATTRIBUTIONS = [
  'ORCHESTRAL SAMPLES: VSCO-2 COMMUNITY EDITION AND VCSL, VERSILIAN STUDIOS (CC0)',
  'SALAMANDER GRAND PIANO V3 BY ALEXANDER HOLM, CC BY 3.0, ADAPTED',
  'creativecommons.org/licenses/by/3.0',
  'UNIVERSITY OF IOWA MUSICAL INSTRUMENT SAMPLES, LAWRENCE FRITTS',
  'THE VOICE IS SYNTHETIC: KOKORO V1.0',
];
export const HOLMES = ['When you have eliminated the impossible', 'whatever remains,', 'however improbable,', 'must be the truth.'];
export const ATTRIBUTION = 'ARTHUR CONAN DOYLE \u00b7 THE SIGN OF THE FOUR \u00b7 1890';
export const RULE = ['Do not ask what it means.', 'Ask at how many kerbs it would happen.'];
export const ASSUMPTION = 'ASSUMED: FOR EACH KIND OF CAR, HOW OFTEN A CLUE APPEARS DOES NOT DEPEND ON THE OTHER CLUES';
const NAME_LINES = [['A sound car at a fair price'], ['A fault the seller', 'knows about'], ['Accident damage,', 'covered up'], ['Something', 'else is wrong']];
NAME_LINES.forEach((l, i) => { if (l.join(' ') !== HYP[i].name) throw new Error('type.js: the name of possibility ' + i + ' has changed in truth/facts.mjs'); });

/* ------------------------------------------------------------------ small helpers */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (T, t0, dur) => clamp((T - t0) / dur);
const settle = u => 1 - Math.pow(1 - u, 3);          // arrivals: fast in, soft landing; exactly 0 and 1
const smooth = u => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbHex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const mixHex = (a, b, u) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => lerp(v, y[i], u))); };
const withAlpha = (g, a, fn) => { if (a <= 0) return; g.save(); g.globalAlpha *= clamp(a); fn(); g.restore(); };
const toLin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const toCode = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
export const luminance = hex => { const [r, g, b] = hexRgb(hex).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// The same hue and saturation at another luminance (linear light scaled): a hue as printed ink, or lifted to a floor.
export function atLuminance(hex, L) { const k = L / Math.max(luminance(hex), 1e-6); return rgbHex(hexRgb(hex).map(v => toCode(Math.min(1, toLin(v) * k)))); }
// The darkest version of `hex` that still has `ratio` to 1 against a LIGHT ground (figures printed on paper).
export const printedOn = (hex, paper, ratio = 7) => atLuminance(hex, Math.max(0.004, (luminance(paper) + 0.05) / ratio - 0.05));

// Opacity of a text that arrives at t0 and leaves at t1 (film seconds). The out fade ENDS at t1, so a text is
// gone on the frame the script says it is gone. cutIn / cutOut: appear or vanish with the picture.
// Returns { a, rise }: opacity, and the rise in px still to go (mono and Hanken only; Bodoni ignores it).
export function fade(T, t0, t1, { inF = 12, outF = 8, cutIn = false, cutOut = false } = {}) {
  if (T < t0 - 1e-6 || T >= t1 - 1e-6) return { a: 0, rise: 0 };
  const uin = cutIn ? 1 : span(T, t0 - 0.5 * F, inF * F), uout = cutOut ? 1 : clamp((t1 - T - 0.5 * F) / (outF * F));
  return { a: Math.min(smooth(uin), uout), rise: Math.round(6 * (1 - settle(uin))) };
}

// "Exposed with the frame." The colour a text lands on when the frame has `light` of the opening light (1, 0.37,
// 0.17, 0.055). It is sent through this shot's look like the water, at light^0.4 (at the literal ratio a 24 px
// counter cannot be found), and then held to a floor: never under `min` to 1 against the picture's dark. The
// script's rule 4 allows it ("if not, lift the floor and keep the ratios"). It is never brighter than its token.
export const LIGHT_GAMMA = 0.4, MIN_CONTRAST = 5.2;      // 5.2 against pure dark measures 4.5 or more against the river's own dark with its stray lights
const lit0 = new Map();
export function exposed(ctx, hex, light = 1, { min = MIN_CONTRAST, on = C.black, gamma = LIGHT_GAMMA } = {}) {
  if (light >= 1 && !(ctx.look && (ctx.look.exposure || 0) !== 0)) return hex;
  if (!lit0.has(hex)) lit0.set(hex, ctx.sceneFor(hex));                    // the scene-linear value that lands on the token
  const k = Math.pow(clamp(light, 1e-4, 1), gamma), v = lit0.get(hex).map(x => x * k);
  const c = rgbHex(ctx.colour.grade(v, ctx.look).map(x => x * 255));
  if (contrast(c, on) >= min) return c;
  const want = min * (luminance(on) + 0.05) - 0.05;
  return luminance(hex) <= want ? hex : atLuminance(hex, want);
}

/* ------------------------------------------------------------------ setting type */
// One place draws every glyph: the halo first (if asked), then the letters.
// halo: 0..1, the strength of the dark under the letters. haloColour: the dark of the picture (black on the river).
const HALO = { spread: 3, blur: 4, far: 4096 };
function ink(g, { font, ls = 0, ws = 0, kern = true, text, x, y, k = 1, colour, alpha = 1, halo = 0, haloColour = C.black, haloSpread = HALO.spread }) {
  if (alpha <= 0) return;
  const set = () => { g.font = font; g.letterSpacing = `${ls}px`; g.wordSpacing = `${ws}px`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fontKerning = kern ? 'normal' : 'none'; g.textRendering = 'geometricPrecision'; };     // exact advances: without it they are rounded at small sizes and a scaled word shows it
  if (halo > 0) {                                    // the glyphs' own shadow, cast from a copy far outside the frame, so only the soft dark lands
    const s = g.getTransform().a;                      // real pixels per design pixel: shadows are not scaled by the transform
    g.save(); set();
    g.globalAlpha *= clamp(halo * alpha); g.shadowColor = haloColour; g.shadowBlur = 2 * HALO.blur * s; g.shadowOffsetX = HALO.far * s; g.shadowOffsetY = 0;
    g.translate(x - HALO.far, y); g.scale(k, k);
    g.lineWidth = 2 * haloSpread / k; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#000';
    g.strokeText(text, 0, 0); g.strokeText(text, 0, 0);
    g.restore();
  }
  g.save(); set(); g.globalAlpha *= clamp(alpha); g.fillStyle = colour; g.translate(x, y); g.scale(k, k); g.fillText(text, 0, 0); g.restore();
}

// Bodoni Moda's hairline (% of em) by optical size, measured from the font file (titles bible 4.1).
const HAIR = [[6, 3.65], [8, 2.95], [11, 1.95], [14, 1.55], [18, 1.25], [20, 1.10], [24, 0.90], [28, 0.75], [32, 0.60], [40, 0.40], [96, 0.20]];
export function opszFor(px, hairPx = 1.5) {           // the optical size whose hairline is hairPx at px
  const want = hairPx / px * 100;
  if (want >= HAIR[0][1]) return HAIR[0][0];
  for (let i = 1; i < HAIR.length; i++) if (want >= HAIR[i][1]) {
    const [o0, h0] = HAIR[i - 1], [o1, h1] = HAIR[i]; return o0 + (o1 - o0) * (h0 - want) / (h0 - h1); }
  return 96;
}
const trackFor = px => px <= 72 ? -0.01 : px >= 200 ? -0.03 : lerp(-0.01, -0.03, (px - 72) / 128);     // tighter as it grows

// Bodoni Moda italic. x is the left edge of the INK (or its centre / right edge), y the baseline, in design px.
// Returns the metrics used: { w: advance, l, r: ink left and right from the origin, x: origin }.
export function bodoni(g, text, x, y, px, { weight = 400, align = 'left', colour = C.ink, alpha = 1, opsz = opszFor(px), track = trackFor(px), word = px > 100 ? -0.035 : -0.02, measure = false, snap = true, halo = 0, haloColour } = {}) {
  const k = px / opsz, font = `italic ${weight} ${opsz}px ${BODONI}`;
  g.save();
  g.font = font; g.letterSpacing = `${track * opsz}px`; g.wordSpacing = `${word * opsz}px`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fontKerning = 'normal'; g.textRendering = 'geometricPrecision';
  const m = g.measureText(text), l = -m.actualBoundingBoxLeft * k, r = m.actualBoundingBoxRight * k, w = (m.width - track * opsz) * k;
  g.restore();
  let ox = align === 'centre' ? x - (l + r) / 2 : align === 'right' ? x - r : align === 'origin' ? x : x - l;
  if (snap) { ox = Math.round(ox); y = Math.round(y); }
  if (!measure) ink(g, { font, ls: track * opsz, ws: word * opsz, text, x: ox, y, k, colour, alpha, halo, haloColour });
  return { w, l, r, x: ox };
}
// The middle of the x-height above the baseline, for placing a single line on GRID.mid.
const BODONI_XH = 0.42;                               // of em, measured on the italic at these optical sizes
export const midBaseline = (px, mid = GRID.mid) => Math.round(mid + BODONI_XH * px / 2);

// Spline Sans Mono. Capitals are tracked 0.12 em; figures alone are not tracked apart (they are tabular already).
export function mono(g, text, x, y, px, { weight = 500, align = 'left', colour = C.ink3, alpha = 1, track = 0.12, measure = false, halo = 0, haloColour } = {}) {
  const font = `${weight} ${px}px ${MONO}`;
  g.save(); g.font = font; g.letterSpacing = `${track * px}px`; g.textRendering = 'geometricPrecision';
  const w = g.measureText(text).width - track * px;                         // the canvas adds the tracking after the last glyph too
  g.restore();
  const ox = Math.round(align === 'centre' ? x - w / 2 : align === 'right' ? x - w : x);
  if (!measure) ink(g, { font, ls: track * px, kern: false, text, x: ox, y: Math.round(y), colour, alpha, halo, haloColour });
  return { w, x: ox };
}
// Hanken Grotesk, +0.01 em, kerned.
export function hanken(g, text, x, y, px, { weight = 500, align = 'left', colour = C.ink, alpha = 1, track = 0.01, measure = false, halo = 0, haloColour } = {}) {
  const font = `${weight} ${px}px ${HANKEN}`;
  g.save(); g.font = font; g.letterSpacing = `${track * px}px`; g.fontKerning = 'normal'; g.textRendering = 'geometricPrecision';
  const w = g.measureText(text).width - track * px;
  g.restore();
  const ox = Math.round(align === 'centre' ? x - w / 2 : align === 'right' ? x - w : x);
  if (!measure) ink(g, { font, ls: track * px, text, x: ox, y: Math.round(y), colour, alpha, halo, haloColour });
  return { w, x: ox };
}
// The one wide falloff, under the rule of S04: a band of the picture's dark across the whole width, so that all
// four groups are dimmed alike. It leaves the stones as they are (a fixed reference does not change value).
export function band(g, cy, half, alpha = 0.9, colour = C.black, keep = [GRID.stones]) {
  if (alpha <= 0) return;
  const [r, gg, b] = hexRgb(colour), gr = g.createLinearGradient(0, cy - half, 0, cy + half);
  for (let i = 0; i <= 16; i++) { const u = i / 16, d = Math.abs(u - 0.5) * 2; gr.addColorStop(u, `rgba(${r},${gg},${b},${(alpha * (1 - smooth(clamp((d - 0.45) / 0.55)))).toFixed(4)})`); }
  g.save(); g.fillStyle = gr; let x = 0;
  for (const kx of [...keep].sort((a, b) => a - b)) { g.fillRect(x, cy - half, kx - 5 - x, 2 * half); x = kx + 5; }
  g.fillRect(x, cy - half, 1920 - x, 2 * half); g.restore();
}
const thousands = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const likelihood = pct => (pct / 100).toFixed(2).slice(1);          // 20 -> ".20" (the script's form)

/* ================================================================== S02, S03, S12 : the end card and the credit */
// The first telling's ground is bright: ink on its key colour measures 1.1 to 1. On a light ground (o.on = 'light')
// The End, the credit and the counter are set in the telling's own shadow colour; ink first appears with measurement,
// in S04. On a dark ground (o.on = 'dark') they are the script's ink, stones and grey.
const onLight = o => o.on === 'light';
// *The End*, Bodoni at the hero size (the same card as the title), centred on its ink. Opacity only.
export function endCard(ctx, g, T, o = {}) {
  const c = { ...CUE.endCard, ...o }, f = fade(T, c.in, c.out + c.outDur, { inF: 12, outF: Math.round(c.outDur * FPS) });
  bodoni(g, 'The End', GRID.centre, midBaseline(SIZE.hero, o.mid), SIZE.hero, { weight: onLight(o) ? 400 : 500, align: 'centre', alpha: f.a, colour: o.colour || (onLight(o) ? C.warmShadow : C.ink) });
}
// The director's credit: rises from the bottom edge at 89.33 px a second, halts at y 670 when the film stops,
// dims for the rewind, cuts with the picture; in S12 re-enters where it halted and finishes its rise to y 372,
// brightening as it goes. Then the second credit sets under it in two lines. Moving type is placed on whole pixels.
export function creditLine(ctx, g, T, o = {}) {
  const c = { ...CUE.credit, ...o };
  if (T >= c.rise && T < c.cut) {
    const y = Math.round(c.yHalt + c.speed * Math.max(0, c.halt - T)), u = span(T, c.dim, 0.5);
    const col = onLight(o) ? C.warmShadow : mixHex(C.stones, C.creditHalted, u);
    mono(g, CREDITS[0], GRID.centre, y, SIZE.tag, { align: 'centre', colour: col, alpha: onLight(o) ? lerp(0.9, 0.55, u) : 1, halo: o.halo ?? 0, haloColour: o.haloColour });
  }
  if (T >= c.again && T < c.out) {
    const stop = c.again + (c.yHalt - c.yEnd) / c.speed, out = clamp((c.out - T - 0.5 * F) / (8 * F));
    const y = Math.round(Math.max(c.yEnd, c.yHalt - c.speed * (T - c.again)));
    const col = mixHex(C.creditHalted, C.stones, span(T, c.again, stop - c.again));
    mono(g, CREDITS[0], GRID.centre, y, SIZE.tag, { align: 'centre', colour: col, alpha: out });
    const f = fade(T, c.second, c.out);
    CREDIT2_LINES.forEach((s, i) => mono(g, s, GRID.centre, c.ySecond + i * 32 + f.rise, SIZE.tag, { align: 'centre', colour: C.ink3, alpha: f.a }));
  }
}

/* ================================================================== the counter (script rule 8) */
// What the script says the counter shows at film time T, or null when there is none. During a gate `lit` is null:
// the scene must pass the number of lights lit on that frame. `light` is what the frame has of the opening light.
export function counterAt(T) {
  const c = CUE.counter.find(c => T >= c.t0 && T < c.t1);
  if (!c) return null;
  let lit = c.lit, of = c.of, alpha = 1;
  for (const [a, b, how] of c.hidden || []) {
    if (T >= a && T < b) return null;
    if (how === 'fade') alpha = Math.min(alpha, T < a ? clamp((a - T - 0.5 * F) / (8 * F)) : smooth(span(T, b - 0.5 * F, 12 * F)));
  }
  if (c.run) {                                        // the pull-back: each lamp is a hundred lights. True on every frame:
    const u = span(T, c.t0, c.t1 - c.t0 - F);         // the population grows from 100 to 10,000 and the lit share is 0.3725 of it
    of = Math.round(CARS * Math.pow(WORLDS / CARS, u)); lit = Math.round(SURVIVAL[1] * of);
  }
  if (c.fadeIn) alpha = Math.min(alpha, fade(T, c.t0, c.t1, { cutOut: true }).a);
  if (c.fadeOut) alpha = Math.min(alpha, fade(T, c.t0, c.t1, { cutIn: true }).a);
  return { lit, of, alpha, light: SURVIVAL[c.stage], gate: c.to ?? null };
}
// WORLDS LIT 3,725 OF 10,000. Lower right, right-aligned on the margin, so OF 10,000 never moves; mono is tabular,
// so nothing shifts but when the count loses a digit. Always on its halo. o: { lit, of, light, alpha, x, y, colour, on }.
export function counter(ctx, g, T, o = {}) {
  const s = counterAt(T); if (!s && o.lit === undefined) return;
  const lit = o.lit ?? s.lit, of = o.of ?? s?.of, light = o.light ?? s?.light ?? 1, alpha = o.alpha ?? s?.alpha ?? 1;
  if (lit === null || lit === undefined) throw new Error(`type.counter: at ${T} s the count changes on every frame; pass { lit }`);
  const colour = onLight(o) ? C.warmShadow : exposed(ctx, o.colour || C.ink3, light, { min: o.min });
  mono(g, `WORLDS LIT ${thousands(lit)} OF ${thousands(of)}`, o.x ?? GRID.right, o.y ?? GRID.foot, SIZE.tag,
    { align: 'right', weight: 500, colour, alpha: alpha * (onLight(o) ? 0.7 : 1), halo: onLight(o) ? 0 : o.halo ?? 0.9, haloColour: o.haloColour });
}

/* ================================================================== S04 : the lot */
// The four counts (mono 72, in the group's hue, on the group's centre, in the dark between rows 1 and 2) and names
// (Hanken 28, ink, on one first baseline in the dark between rows 4 and 5, broken by sense to stay inside the group;
// the amber group is 192 px wide at the frame's edge, so its name is centred as far right as a 24 px margin allows).
export function groupLabels(ctx, g, T, o = {}) {
  const c = { ...CUE.groups, ...o }, yC = o.yCount ?? Math.round(GRID.row + 26), yN = o.yName ?? Math.round(4 * GRID.row - 9), lead = o.lead ?? 35, halo = o.halo ?? 0.9;
  for (let i = 0; i < 4; i++) {
    const fc = fade(T, c.in[i], c.countsOut), fn = fade(T, c.in[i], c.namesOut), x = (o.x || GRID.group)[i];
    mono(g, String(PRIOR_PCT[i]), x, yC + fc.rise, SIZE.line, { align: 'centre', colour: C.hue[i], alpha: fc.a, track: -0.02, weight: 500, halo });
    const lines = NAME_LINES[i], w = Math.max(...lines.map(s => hanken(g, s, 0, 0, SIZE.name, { measure: true }).w)), cx = Math.min(x, 1920 - 24 - w / 2);
    lines.forEach((s, j) => hanken(g, s, cx, yN + j * lead + fn.rise, SIZE.name, { align: 'centre', alpha: fn.a, halo }));
  }
}
// ENOUGH TO ACT 85 at the foot of the stones. The figure is the bar, in ink; the words are the second voice.
export function stonesTag(ctx, g, T, o = {}) {
  const c = { ...CUE.stonesTag, ...o }, f = fade(T, c.in, c.out), x = (o.x ?? GRID.stones) + 16, y = (o.y ?? GRID.foot) + f.rise, halo = o.halo ?? 0.9;
  mono(g, 'ENOUGH TO ACT', x, y, SIZE.tag, { colour: C.ink2, alpha: f.a, halo });
  mono(g, String(BAR_PCT), x + 14 * SIZE.tag * 0.72, y, SIZE.tag, { colour: C.ink, alpha: f.a, track: 0.04, weight: 600, halo });
}
// The rule, as it is spoken: Bodoni 72, two lines, each centred on its ink. Each line stands in the lot's own dark,
// between rows 2 and 3 and between rows 3 and 4, with a row of kerbs between the two sentences; so nothing has to
// be dimmed for them, and the stones keep their value. The script's falloff is the band (o.dim, 0 for none): it
// lowers the three middle rows a little and alike across all four groups, so that the sentence is the brightest thing.
export function rule(ctx, g, T, o = {}) {
  const c = { ...CUE.rule, ...o }, y = o.y ?? [2, 3].map(r => midBaseline(SIZE.line, r * GRID.row));
  const f = c.in.map(t => fade(T, t, c.out, { cutOut: true }));
  band(g, 2.5 * GRID.row, o.half ?? 300, (o.dim ?? 0.45) * f[0].a, o.haloColour, o.keep ?? []);
  RULE.forEach((s, i) => bodoni(g, s, GRID.centre, y[i], SIZE.line, { align: 'centre', alpha: f[i].a, halo: o.halo ?? 0.9 }));
}

/* ================================================================== S05 : the price */
const PRICE_UNDER = CLUES[0].text.match(/(\d+)%/)[1];                        // "It is priced 15% under similar listings"
export function listed(ctx, g, T, o = {}) {
  const c = { ...CUE.listed, ...o }, f = fade(T, c.in, c.out, { cutOut: true });
  mono(g, `LISTED ${PRICE_UNDER}% UNDER`, o.x ?? GRID.left, (o.y ?? GRID.lower) + f.rise, SIZE.tag,       // o.on = 'light': the tag's frame is bright there
    { colour: o.colour || (onLight(o) ? C.ground : C.ink), weight: onLight(o) ? 600 : 500, alpha: f.a, halo: onLight(o) ? 0 : o.halo ?? 0.9 });
}
// The plate: how often the price is this low under each possibility. Each figure stands on the axis of its own
// group, where its count stood, in the dark between rows 1 and 2; the caption is centred on the frame under them.
export function plate(ctx, g, T, o = {}) {
  const c = { ...CUE.plate, ...o }, f = fade(T, c.in, c.out), y = (o.y ?? Math.round(GRID.row - 6)) + f.rise, halo = o.halo ?? 0.9;
  CLUES[0].L_PCT.map(likelihood).forEach((s, i) => mono(g, s, (o.x || GRID.group)[i], y, SIZE.tag, { align: 'centre', colour: C.hue[i], alpha: f.a, track: 0, weight: 600, halo }));
  mono(g, 'HOW OFTEN THE PRICE IS THIS LOW', o.cx ?? GRID.centre, y + 30, SIZE.small, { align: 'centre', colour: C.ink2, alpha: f.a, halo });
}

/* ================================================================== S07 : the folder */
// The four figures at the openings of the paper gate, mono 24, printed on the paper in the strand's hue: each hue is
// darkened, keeping its hue, until it has 7 to 1 on the paper (o.paper: the paper's display colour on this frame).
// o.x: where each figure sits (the scene knows its paper); o.align; o.y: baseline.
export function openingFigures(ctx, g, T, o = {}) {
  const c = { ...CUE.openings, ...o }, f = fade(T, c.in, c.out);
  CLUES[1].L_PCT.map(likelihood).forEach((s, i) => mono(g, s, o.x[i], o.y + f.rise, SIZE.tag,
    { align: o.align || 'centre', colour: o.colours ? o.colours[i] : o.paper ? printedOn(C.hue[i], o.paper) : exposed(ctx, C.hue[i], o.light ?? 1), alpha: f.a, track: 0, weight: 600, halo: o.paper ? 0 : o.halo ?? 0.9 }));
}
// The readout riding the blue edge: the whole percent of the blue strand's share of the valley ON THIS FRAME.
// o.edgeX: where the blue edge is on this frame (design px; the valley is the frame width). It stands just beyond
// the edge, flush to it with a 16 px gap, as the edge's label (o.side = 'in': inside the blue water, right-aligned).
export function readout(ctx, g, T, o = {}) {
  const c = { ...CUE.readout, ...o }, f = fade(T, c.in, c.out), inside = o.side === 'in';
  const value = Math.round(o.edgeX / 1920 * 100);
  mono(g, String(value), Math.round(o.edgeX) + (inside ? -16 : 16), o.y ?? 428, SIZE.line, { align: inside ? 'right' : 'left', colour: exposed(ctx, C.hue[0], o.light ?? 1, { min: o.min }), alpha: f.a, track: -0.02, weight: 500, halo: o.halo ?? 0.9 });
  return value;
}

/* ================================================================== S09 : what remains */
// ONE HALF: a thin ink rule at the middle of the valley (x 960; from the low camera the middle of the valley is the
// vertical through the vanishing point), with its tag at the rule's foot. o: { x, y0, y1 } the rule's ends.
export function oneHalf(ctx, g, T, o = {}) {
  const c = { ...CUE.oneHalf, ...o }, f = fade(T, c.in, c.out), x = o.x ?? GRID.centre, y0 = o.y0 ?? 96, y1 = o.y1 ?? GRID.foot;
  withAlpha(g, f.a, () => { g.fillStyle = C.ink; g.fillRect(x - 1, y0, 2, y1 - y0); });
  mono(g, 'ONE HALF', x + 16, y1 + f.rise, SIZE.tag, { colour: C.ink, alpha: f.a, halo: o.halo ?? 0.9 });
}
// 89: the one figure of the verdict, beside the stones on the foot line, a 16 px gap from them, in ink on its halo
// (in the low view the foot of the frame beside the stones is dark). Where the scene puts it over the white water
// itself, ink cannot be read (1.1 to 1): o.onWhite = true sets it in the dark of the picture, cut out of the light.
export function verdict(ctx, g, T, o = {}) {
  const c = { ...CUE.verdict, ...o }, f = fade(T, c.in, c.out), dark = o.onWhite === true;
  mono(g, String(WALK_AWAY_PCT[3]), o.x ?? GRID.stones + 16, (o.y ?? GRID.foot) + f.rise, SIZE.lead,
    { colour: o.colour || (dark ? C.black : C.ink), alpha: f.a, track: -0.02, weight: dark ? 600 : 500, halo: dark ? 0 : 0.9 });
}

/* ================================================================== S11 : the Holmes sentence and the title */
const HOLMES_LEAD = 94;
const KERN_WH = 0.014, TITLE_WORD = 0.052;            // em at the title size: W and h a little apart; a word space of about 34 px
// Flush left on the stems: the capital W's ink starts further right than the lowercase letters under it, so it is
// hung into the margin by the difference. The axis is placed so that the long first line is centred on the frame.
export function holmesLayout(g, o = {}) {
  const m = s => bodoni(g, s, 0, 0, SIZE.line, { measure: true }), hang = Math.round(m('W').l - m('w').l), m0 = m(HOLMES[0]);
  const x = o.x ?? Math.round(GRID.centre + hang - (m0.l + m0.r) / 2), y = o.y ?? 250;
  return { x, hang, y: [0, 1, 2, 3].map(i => y + i * HOLMES_LEAD), yAttr: y + 3 * HOLMES_LEAD + 74 };
}
// One function for the whole passage 508.4 to 538.5: the four lines arriving with the voice, the attribution,
// the gate's shadow passing down the type in three waves, and the two lit words becoming the title.
export function holmes(ctx, g, T, o = {}) {
  const c = { ...CUE.holmes, ...o }, L = holmesLayout(g, o), PX = SIZE.line, TP = SIZE.hero;
  if (T < c.in[0] || T >= c.out) return;
  const struck = [0, null, 1, 2];                     // which wave takes each line; line 2 is what remains
  const dead = i => struck[i] === null ? 0 : span(T, c.strike[struck[i]] - 4 * F, 8 * F);     // 8 frames, linear (rule 2)
  const leave = 1 - span(T, c.title, 12 * F);         // the embers go as the title begins to form
  if (T < c.title + 12 * F) {
    for (const i of [0, 2, 3]) bodoni(g, HOLMES[i], L.x - (i === 0 ? L.hang : 0), L.y[i], PX, { align: 'origin', alpha: fade(T, c.in[i], 1e9).a * leave, colour: mixHex(C.ink, C.emberType, dead(i)) });
    const fa = fade(T, c.attribution, 1e9);
    mono(g, ATTRIBUTION, L.x, L.yAttr + fa.rise, SIZE.tag, { colour: mixHex(C.ink3, C.emberType, span(T, c.strike[2] + 6 * F, 8 * F)), alpha: fa.a * leave });
  }
  if (T < c.title) {
    bodoni(g, HOLMES[1], L.x, L.y[1], PX, { align: 'origin', alpha: fade(T, c.in[1], 1e9).a });
    // the shadow: a soft dark band that crosses the type from above; what it strikes does not come back
    const waves = [[c.strike[0], L.y[0] - 24, L.y[0] - 160, L.y[0] + 38], [c.strike[1], L.y[2] - 24, L.y[1] - 160, L.y[2] + 38], [c.strike[2], L.y[3] - 24, L.y[3] - 160, L.yAttr + 60]];
    g.save(); g.globalCompositeOperation = 'source-atop';
    for (const [t, yHit, yA, yB] of waves) {
      const v = 200, t0 = t - (yHit - yA) / v, t1 = t + (yB - yHit) / v;        // 200 px a second, at the phrase on its cue
      if (T <= t0 || T >= t1) continue;
      const ys = yA + v * (T - t0), env = smooth(clamp((T - t0) / 0.3)) * smooth(clamp((t1 - T) / 0.3)), h = 70;
      const gr = g.createLinearGradient(0, ys - h, 0, ys + h);
      for (let k = 0; k <= 8; k++) { const u = k / 8, p = Math.exp(-Math.pow((u - 0.5) * 4.2, 2)); gr.addColorStop(u, `rgba(7,9,11,${(0.8 * env * p).toFixed(4)})`); }
      g.fillStyle = gr; g.fillRect(0, ys - h, 1920, 2 * h);
    }
    g.restore();
    return;
  }
  // The title. "what" and "remains" travel to the centre and grow; "ever" and the comma dim and go; the gap they
  // leave closes. w and r give way to W and R on ONE frame, in mid-flight, where the eye is on the move: no doubled
  // letter is ever on screen. The optical size follows the size, so the hairline stays 1.5 px all the way.
  const u = ctx.ease.glide(span(T, c.title, c.titleSet - c.title)), out = clamp((c.out - T - 0.5 * F) / (8 * F));
  const px = lerp(PX, TP, u), wt = lerp(400, 500, u), wsp = lerp(-0.02, TITLE_WORD, u), cap = T >= c.titleCut - 1e-6;
  const w = (s, p = px, weight = wt, word = wsp) => bodoni(g, s, 0, 0, p, { weight, word, measure: true }).w;
  const lead = (a, tail, p = px, weight = wt, word = wsp) => w(a + tail, p, weight, word) - w(tail, p, weight, word) + (a === 'W' ? KERN_WH * p : 0);   // advance of the first letter in its word
  // at rest: What Remains, centred on its ink, x-height middle on the grid's mid line
  const tw = bodoni(g, 'What Remains', 0, 0, TP, { weight: 500, word: TITLE_WORD, measure: true }), tx = Math.round(GRID.centre - (tw.l + tw.r + KERN_WH * TP) / 2), ty = midBaseline(TP, o.mid);
  const hatB = tx + Math.round(lead('W', 'hat Remains', TP, 500, TITLE_WORD));
  if (u >= 1) {
    bodoni(g, 'W', tx, ty, TP, { weight: 500, align: 'origin', alpha: out });
    bodoni(g, 'hat Remains', hatB, ty, TP, { weight: 500, word: TITLE_WORD, align: 'origin', alpha: out }); return; }
  // in flight, each word is carried by its tail ("hat", "emains"), which never jumps; the first letter stands before it
  const hatA = L.x + lead('w', 'hat', PX, 400, -0.02), xh = lerp(hatA, hatB, u), y = lerp(L.y[1], ty, u);
  const dA = (w('whatever remains', PX, 400, -0.02) - w('emains', PX, 400, -0.02) - lead('w', 'hat', PX, 400, -0.02)) / PX;      // em from "hat" to "emains" in the sentence
  const dB = (w('hat Remains', TP, 500, TITLE_WORD) - w('emains', TP, 500, TITLE_WORD)) / TP;                                    // and in the title
  const xe = xh + px * lerp(dA, dB, smooth(span(u, 0.12, 0.5)));
  const opt = { weight: wt, word: wsp, snap: false, align: 'origin', alpha: out }, gone = 1 - smooth(span(u, 0, 0.3));
  const first = (xt, lower, upper, tail) => { const a = cap ? upper : lower; bodoni(g, a, xt - lead(a, tail), y, px, opt); return bodoni(g, tail, xt, y, px, opt); };
  const mh = first(xh, 'w', 'W', 'hat'), me = first(xe, 'r', 'R', 'emains');
  if (gone > 0) { const ember = { ...opt, alpha: gone * out, colour: mixHex(C.ink, C.emberType, span(u, 0, 0.15)) };
    bodoni(g, 'ever', xh + mh.w + px * trackFor(px), y, px, ember); bodoni(g, ',', xe + me.w + px * trackFor(px), y, px, ember); }
}

/* ================================================================== S12 : the credits */
export function assumption(ctx, g, T, o = {}) {
  const c = { ...CUE.assumption, ...o }, f = fade(T, c.in, c.out);
  mono(g, ASSUMPTION, o.x ?? GRID.left, (o.y ?? GRID.foot) + f.rise, SIZE.small, { colour: C.ink3, alpha: f.a, halo: o.halo ?? 0.9 });
}
// THE PAGE, and the thirteen cases: no box. Index and name stand at two fixed x on the foot line, on their halo.
export function pageTag(ctx, g, T, o = {}) {
  const c = { ...CUE.pageTag, ...o }, f = fade(T, c.in, c.out);
  mono(g, 'THE PAGE', o.x ?? GRID.left, (o.y ?? GRID.foot) + f.rise, SIZE.tag, { colour: C.ink, alpha: f.a, halo: o.halo ?? 0.9, haloColour: o.haloColour ?? C.ground });
}
// The thirteen cases: index in mono (the folio, second voice), name in Hanken 46. They cut with the picture.
// o.n: the case, 1 to 13; by default the one the script shows at T.
export function caseName(ctx, g, T, o = {}) {
  const c = { ...CUE.cases, ...o }, n = o.n ?? Math.floor((T - c.in) / c.each + 1e-6) + 1;
  if (T < c.in - 1e-6 || n < 1 || n > CASES.length) return;
  const x = o.x ?? GRID.left, y = o.y ?? GRID.foot, halo = o.halo ?? 0.9, haloColour = o.haloColour ?? C.ground;
  mono(g, String(n).padStart(2, '0'), x, y, SIZE.tag, { colour: C.ink2, track: 0.06, halo, haloColour });
  hanken(g, CASES[n - 1], x + 60, y, SIZE.lead, { weight: 500, halo, haloColour });
}
// The attributions: the fine print, five lines centred at the foot, from the moment the delta falls to the ground
// until the last fade. Capitals tracked; the licence address in lower case on its own line.
export function attributions(ctx, g, T, o = {}) {
  const c = { ...CUE.attributions, ...o }; if (T < c.in || T >= c.end) return;
  const f = fade(T, c.in, 1e9), lead = 27, y = (o.y ?? GRID.foot) - (ATTRIBUTIONS.length - 1) * lead;
  ATTRIBUTIONS.forEach((s, i) => { const lower = s === s.toLowerCase();
    mono(g, s, GRID.centre, y + i * lead + f.rise, SIZE.small, { align: 'centre', colour: C.ink3, alpha: f.a, track: lower ? 0.02 : 0.12, weight: 400, halo: o.halo ?? 0.9, haloColour: o.haloColour ?? C.ground }); });
}
// The last card: the address; above it one thin rule in the four hues, exactly as wide as the address, its four
// lengths the unrounded final shares. Nothing else. The scene fades the whole card.
export function lastCard(ctx, g, T, o = {}) {
  const c = { ...CUE.lastCard, ...o }; if (T < c.in) return;
  const f = fade(T, c.in, 1e9), y = o.y ?? 372, m = mono(g, ADDRESS, GRID.centre, y + f.rise, SIZE.lead, { align: 'centre', colour: C.ink, alpha: f.a, track: 0, weight: 400 });
  withAlpha(g, f.a, () => {
    let x = m.x; const w = Math.round(m.w), yr = Math.round(y - SIZE.lead * 0.727 - 40) + f.rise;
    STAGE[3].forEach((p, i) => { g.fillStyle = C.hue[i]; g.fillRect(x, yr, p * w, 4); x += p * w; });
  });
}
