// type.js : the type kit. Every letter and figure the film sets on the frame is drawn here, on the engine's
// Canvas2D type layer (design pixels, 1920 by 804, display code values, never motion blurred).
//
// Use from a scene's type hook:
//     import * as Type from '../type/type.js';
//     export function type(ctx, g, t, opts) { const T = START + t;        // T is FILM time in seconds
//       Type.counter(ctx, g, T, { lit: litOnThisFrame });  Type.groupLabels(ctx, g, T);  ... }
// Every component takes (ctx, g, T, o) and draws nothing outside its own time. Its strings and its times are read
// from src/events.json (CUE, below, film seconds), so when the edit moves the type moves; a scene never passes a
// time. Positions default to the grid below; a scene that knows where its picture is passes x and y in `o`.
// One function per text event: src/type/README.md is the list.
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
import { PAL } from '../book/palette.js';              // the first telling's paints: its paper and its darkest, for type set on the book
import EV from '../events.json' with { type: 'json' };      // the film's one clock and its strings

/* ------------------------------------------------------------------ tokens (src/tokens.json is the authority) */
export const C = {
  ground: '#101317', black: '#07090b', ink: '#eef1ec', ink2: '#aab1aa',
  ink3: '#9aa29b',                                    // the tertiary grey of titles 4.2 (7.6 to 1 on black). The script's #7d857f measured 5.1 to 1 at dailies and failed
  ink3script: '#7d857f',
  creditHalted: '#4a535d', line: '#2a3038', stones: '#c9cfc8', decision: '#fff1d6',
  ember: '#2c333b',                                   // a struck light (script rule 2)
  emberType: '#4a525b',                               // struck TYPE: 2.4 to 1 on black, dead beside ink but still legible, as S11 asks
  warmShadow: PAL.umber,                              // the first telling's darkest paint (tokens: firstTelling.shadow): type printed in the book
  hue: HYP.map(h => h.colour),                        // blue, orange, green, amber : left bank to right bank
};
const PAPER = PAL.paper;                              // the picture book's page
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
  left: 96, right: 1824, centre: 960,                 // THE EDGES. Everything ranged left stands on 96 and everything ranged right ends on 1824 (lot column lines 1 and 19).
                                                      // The centred axis (960) is kept for Bodoni titles, the halted credit, and the last card's one column (rule, address,
                                                      // fine print: as wide as the address, centred as a block). The credits of S12 keep the halted credit's own left edge.
  mid: 390,                                           // a single line has the middle of its x-height here (12 above 402)
  foot: 756,                                          // baseline of the counter, the tags, the case names
  lower: 639,                                         // the lower-third line (858 of 1080)
  group: [528, 1248, 1584, 1824],                     // centres of the four groups of the lot: 11, 4, 3, 2 columns of 96
  row: 160.8,                                         // the lot's rows; the dark between row r and r + 1 is centred on r * 160.8
  stones: (100 - BAR_PCT) * 1920 / 100,               // x 288
};
const Y = y1080 => y1080 * 804 / 1080;                // the director's ruling 1: keep x, scale y

/* ------------------------------------------------------------------ cues: film seconds, from src/events.json */
// Nothing here is typed: every time and every string is read from src/events.json, which after the edit lock
// follows the recorded voice. Change the film's clock there (truth/events.build.mjs) and the type follows.
// Times are put on whole frames. What the kit adds of its own is said beside it.
const fr = t => Math.round(t * FPS) / FPS;
const onFrames = e => ({ ...e, ...(e.f0 !== undefined && { t0: e.f0 / FPS }), ...(e.f1 !== undefined && { t1: e.f1 / FPS }), ...(e.f !== undefined && { t: e.f / FPS }) });   // events.json's own frame numbers
const TX = Object.fromEntries(EV.text.map(e => [e.id, onFrames(e)])), PIC = Object.fromEntries(EV.picture.map(e => [e.id, onFrames(e)])), SHOTS = EV.shots.map(onFrames);
const tx = id => { const e = TX[id]; if (!e) throw new Error(`type.js: src/events.json has no text event ${id}`); return e; };
const pic = id => { const e = PIC[id]; if (!e) throw new Error(`type.js: src/events.json has no picture event ${id}`); return e; };
const shotAt = id => { const e = SHOTS.find(s => s.id === id); if (!e) throw new Error(`type.js: src/events.json has no shot ${id}`); return e; };
// the counter is never laid over an object or Shot K (rule 9): hidden for every such shot inside a hold
const covered = (t0, t1) => SHOTS.filter(s => /^object|^shotK/.test(s.kind) && s.t0 < t1 && s.t1 > t0).map(s => [fr(s.t0), fr(s.t1)]);
const CASE_IDS = Array.from({ length: 13 }, (_, i) => `T${26 + i}a`);
export const CUE = (() => {
  const [T04, T05, T11, T12, T14, T16] = ['T04', 'T05', 'T11', 'T12', 'T14', 'T16'].map(tx), run = pic('counter-runs');
  const hold = (e, t0, t1, lit, of, stage, more = {}) => ({ t0: fr(t0), t1: fr(t1), lit, of, stage, id: e.id, ...more });
  return {
    endCard:   { in: fr(tx('T02').t0), out: fr(tx('T02').t1) },      // it stands, whole, into the rewind and is cut on the frame events.json says it is gone
    credit:    { rise: fr(tx('T03').t0), halt: fr(pic('the-stop').t0), dim: fr(pic('rewind').t0), cut: fr(tx('T03').t1), speed: Y(120), yHalt: Y(pic('the-stop').y_1080),   // 89.33 px/s; 670
                 again: fr(tx('T22').t0), yEnd: Math.round(Y(500)), second: fr(tx('T23').t0), ySecond: Math.round(Y(500)) + 48,       // 372, and one line of 48 under it
                 out: fr(tx('T22').t1) },                                                                                   // both go when events.json says they go
    counter: [                                                                // the holds; between them the scene supplies lit
      hold(T04, T04.t0, T04.t1, 1, 1, 0, { fadeIn: true }),
      hold(T05, T05.t0, T05.t1, CARS, CARS, 0, { fadeIn: true, hidden: covered(T05.t0, T05.t1) }),
      hold(T11, T05.t1, T11.t0, null, CARS, 0, { to: 1 }),                    // the strike: lamps lit on this frame
      hold(T11, T11.t0, run.t0, Math.round(SURVIVAL[1] * CARS), CARS, 1),
      { t0: fr(run.t0), t1: fr(run.t1), run: true, stage: 1 },                // 37 OF 100 to 3,725 OF 10,000 in 18 frames
      hold(T12, run.t1, T12.t1, Math.round(SURVIVAL[1] * WORLDS), WORLDS, 1, { hidden: covered(run.t1, T12.t1) }),
      hold(T14, T12.t1, T14.t0, null, WORLDS, 1, { to: 2 }),                  // the paper gate
      hold(T14, T14.t0, T14.t1, Math.round(SURVIVAL[2] * WORLDS), WORLDS, 2, { hidden: covered(T14.t0, T14.t1) }),
      hold(T16, T14.t1, T16.t0, null, WORLDS, 2, { to: 3 }),                  // the door
      hold(T16, T16.t0, T16.t1, Math.round(SURVIVAL[3] * WORLDS), WORLDS, 3, { fadeOut: true }),
    ],
    groups:    { in: ['T06a', 'T06b', 'T06c', 'T06d'].map(id => fr(tx(id).t0)), namesOut: fr(tx('T06e').t1), countsOut: fr(tx('T06a').t1) },
    stonesTag: { in: fr(tx('T07').t0), out: fr(tx('T07').t1) },
    rule:      { in: [fr(tx('T08a').t0), fr(tx('T08b').t0)], out: fr(tx('T08a').t1) },      // clears on the cut
    listed:    { in: fr(tx('T09').t0), out: fr(tx('T09').t1) },               // cut out with the picture
    plate:     { in: fr(tx('T10a').t0), out: fr(tx('T10a').t1) },
    openings:  { in: fr(tx('T13a').t0), out: fr(tx('T13a').t1) },
    readout:   { in: fr(tx('T15').t0), stop: fr(pic('level-2').t1), out: fr(tx('T15').t1) },
    oneHalf:   { in: fr(tx('T17').t0), out: fr(tx('T17').t1) },
    verdict:   { in: fr(tx('T18').t0), out: fr(tx('T18').t1) },
    holmes:    { in: ['T19a', 'T19b', 'T19c', 'T19d'].map(id => fr(tx(id).t0)), attribution: fr(tx('T20').t0),
                 strike: ['ember-wave-1', 'ember-wave-2', 'ember-wave-3'].map(id => fr(pic(id).t)),
                 title: fr(tx('T21').t0), out: fr(tx('T21').t1), sentenceOut: fr(tx('T19a').t1) },
    assumption:{ in: fr(tx('T24').t0), out: fr(tx('T24').t1) },
    pageTag:   { in: fr(tx('T25').t0), out: fr(tx('T25').t1) },
    cases:     { in: fr(tx('T26a').t0), each: fr(tx('T26a').t1) - fr(tx('T26a').t0), at: CASE_IDS.map(id => [fr(tx(id).t0), fr(tx(id).t1)]) },
    delta:     { in: fr(pic('delta').t0), out: fr(pic('delta').t1) },
    attributions: { in: fr(tx('T40').t0), end: fr(tx('T40').t1) },
    lastCard:  { in: fr(tx('T39').t0), fade: fr(pic('final-fade').t0), end: fr(tx('T39').t1) },
  };
})();
// For the scenes that are only type: a sequence's first second, and a picture event, straight from events.json.
export const sequenceStart = id => { const q = EV.sequences.find(q => q.id === id); if (!q) throw new Error(`type.js: src/events.json has no sequence ${id}`); return fr(q.t0); };
export const pictureEvent = id => { const e = pic(id); return { ...e, ...(e.t0 !== undefined && { t0: fr(e.t0), t1: fr(e.t1) }), ...(e.t !== undefined && { t: fr(e.t) }) }; };
// Strings. The one piece of typesetting done to events.json's letters: case 13 is spelled as the page itself spells it.
export const CASES = CASE_IDS.map(id => tx(id).string === 'El Nino' ? 'El Ni\u00f1o' : tx(id).string);
export const CREDITS = [tx('T03').string, tx('T23').string];
if (tx('T22').t1 !== tx('T23').t1) throw new Error('type.js: the two credits (T22, T23) no longer leave together');
if (tx('T22').string !== CREDITS[0]) throw new Error('type.js: the halted credit (T03) and the credit that finishes its rise (T22) differ');
export const ADDRESS = tx('T39').string;
// The wording src/music/ATTRIBUTION.md says the film owes (src/type/check.mjs compares the two word for word). The
// card shows them for four seconds, so they are set to be found, not read through: the one clause a licence compels
// (Salamander, CC BY 3.0) stands first, with its licence address under it, set as the film's own address above is
// set (lower case, untracked) and hung in by two characters, so that an address reads as an address. No line passes
// the right end of the rule. The last line names the synthetic voice (titles' ninth non-negotiable); the final
// recording (src/voice/record3.py) is the same engine, kokoro-v1.0.
export const ATTRIBUTIONS = [
  ['SALAMANDER GRAND PIANO V3 BY ALEXANDER HOLM, CC BY 3.0, ADAPTED'],
  ['creativecommons.org/licenses/by/3.0'],
  ['ORCHESTRAL SAMPLES: VSCO-2 COMMUNITY EDITION AND VCSL,'],
  ['VERSILIAN STUDIOS, CC0'],
  ['UNIVERSITY OF IOWA MUSICAL INSTRUMENT SAMPLES, LAWRENCE FRITTS'],
  ['THE VOICE IS SYNTHETIC: KOKORO V1.0'],
];
export const HOLMES = ['T19a', 'T19b', 'T19c', 'T19d'].map(id => tx(id).string);
export const ATTRIBUTION = tx('T20').string;
export const RULE = [tx('T08a').string, tx('T08b').string];
export const ASSUMPTION = tx('T24').string;
export const END = tx('T02').string, TITLE = tx('T21').string, PAGE_TAG = tx('T25').string, ONE_HALF = tx('T17').string, PLATE_CAPTION = tx('T10b').string;
if (TITLE !== 'What Remains' || HOLMES[1] !== 'whatever remains,') throw new Error('type.js: the title is made of the two lit words; the flight in holmes() is written for these letters');
const NAME_LINES = [['A sound car at a fair price'], ['A fault the seller', 'knows about'], ['Accident damage,', 'covered up'], ['Something', 'else is wrong']];
NAME_LINES.forEach((l, i) => { if (l.join(' ') !== HYP[i].name || l.join(' ') !== tx('T06' + 'efgh'[i]).string) throw new Error('type.js: the name of possibility ' + i + ' has changed in truth/facts.mjs or src/events.json'); });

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
export function mono(g, text, x, y, px, { weight = 500, align = 'left', colour = C.ink3, alpha = 1, track = 0.12, measure = false, halo = 0, haloColour, off = [0, 0] } = {}) {
  const font = `${weight} ${px}px ${MONO}`;
  g.save(); g.font = font; g.letterSpacing = `${track * px}px`; g.textRendering = 'geometricPrecision';
  const w = g.measureText(text).width - track * px;                         // the canvas adds the tracking after the last glyph too
  g.restore();
  const ox = Math.round(align === 'centre' ? x - w / 2 : align === 'right' ? x - w : x);
  if (!measure) ink(g, { font, ls: track * px, kern: false, text, x: ox + off[0], y: Math.round(y) + off[1], colour, alpha, halo, haloColour });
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
const END_WORD = 0.005;                               // the word space of The End, em: 0.04 em more than a 160 px line takes by default, so that e and E stand apart
// *The End*, Bodoni at the hero size (the same card as the title), centred on its ink. Opacity only.
export function endCard(ctx, g, T, o = {}) {
  const c = { ...CUE.endCard, ...o }, f = fade(T, c.in, c.out, { inF: 12, cutOut: true });      // no ghost of it over the rewind: there, then not
  bodoni(g, END, GRID.centre, midBaseline(SIZE.hero, o.mid), SIZE.hero, { weight: onLight(o) ? 400 : 500, word: END_WORD, align: 'centre', alpha: f.a, colour: o.colour || (onLight(o) ? C.warmShadow : C.ink) });
}
// The director's credit: rises from the bottom edge at 89.33 px a second, halts at y 670 when the film stops,
// dims for the rewind, cuts with the picture; in S12 re-enters where it halted and finishes its rise to y 372,
// brightening as it goes. Then the second credit sets under it on one line, ranged left on the first credit's left
// edge: the two are 45 and 47 characters, one block with one hard edge. Both leave together, over the 8 frames
// that end at events.json's T22.t1. Moving type is placed on whole pixels.
// Over the rewind the type is the one thing that does not run backwards: the credit and the counter stay where the
// stop left them, in the same ink, at the same weight, flat. The picture under them is the rewind team's; while it
// is the book's page (light) they are the book's umber, and when the scene says its picture has gone dark (o.on =
// 'dark': the hand-over back to the photographed kerb) they are the kit's grey, changed on one frame. One flat tone
// in either case: no edge, no halo, no box.
export function creditLine(ctx, g, T, o = {}) {
  const c = { ...CUE.credit, ...o };
  if (T >= c.rise && T < c.cut) {
    const y = Math.round(c.yHalt + c.speed * Math.max(0, c.halt - T));
    mono(g, CREDITS[0], GRID.centre, y, SIZE.tag, { align: 'centre', colour: o.on === 'dark' ? C.ink3 : C.warmShadow });
  }
  if (T >= c.again && T < c.out) {
    const stop = c.again + (c.yHalt - c.yEnd) / c.speed, leave = fade(T, c.again, c.out, { cutIn: true }).a;
    const y = Math.round(Math.max(c.yEnd, c.yHalt - c.speed * (T - c.again)));
    const col = mixHex(C.creditHalted, C.stones, span(T, c.again, stop - c.again));
    const m = mono(g, CREDITS[0], GRID.centre, y, SIZE.tag, { align: 'centre', colour: col, alpha: leave });
    const f = fade(T, c.second, c.out, { inF: 6 });      // the edit gives this credit 64 frames: it spends six of them arriving, not twelve
    mono(g, CREDITS[1], m.x, c.ySecond + f.rise, SIZE.tag, { colour: C.ink3, alpha: f.a });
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
  const text = `WORLDS LIT ${thousands(lit)} OF ${thousands(of)}`, x = o.x ?? GRID.right, y = o.y ?? GRID.foot;
  mono(g, text, x, y, SIZE.tag, { align: 'right', weight: 500, colour, alpha, halo: onLight(o) ? 0 : o.halo ?? 0.9, haloColour: o.haloColour });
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
  mono(g, PLATE_CAPTION, o.cx ?? GRID.centre, y + 30, SIZE.small, { align: 'centre', colour: C.ink2, alpha: f.a, halo });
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
  mono(g, ONE_HALF, x + 16, y1 + f.rise, SIZE.tag, { colour: C.ink, alpha: f.a, halo: o.halo ?? 0.9 });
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
// The title's own animation, as lengths counted from the frame events.json starts it (T21). In the first 12 frames
// "ever," dims and goes and the gap it leaves closes, until the two words stand exactly as far apart as they will in
// the title. On the next frame, at full strength and with nothing between the two states, w and r give way to W
// and R: a cut, in the light (on this edit it is the bar line, 532.5). Then the two words travel to the centre and
// grow, lit on every frame; the title is set after 60. The struck lines leave over the 12 frames BEFORE it starts,
// so that nothing but the two words is on the frame. These are the only lengths of time the kit holds; every
// instant is events.json's.
const TITLE_ANIM = { closed: 12 * F, cut: 12 * F, set: 60 * F, clear: 12 * F };
const titleTimes = c => ({ closed: c.title + TITLE_ANIM.closed, titleCut: c.title + TITLE_ANIM.cut, titleSet: c.title + TITLE_ANIM.set });
const KERN_WH = 0.014, TITLE_WORD = 0.052;            // em at the title size: W and h a little apart; a word space of about 34 px
// Flush left on the stems: the capital W's ink starts further right than the lowercase letters under it, so it is
// hung into the margin by the difference. The axis is placed so that the long first line is centred on the frame.
// The attribution stands one full line under the sentence.
export function holmesLayout(g, o = {}) {
  const m = s => bodoni(g, s, 0, 0, SIZE.line, { measure: true }), hang = Math.round(m('W').l - m('w').l), m0 = m(HOLMES[0]);
  const x = o.x ?? Math.round(GRID.centre + hang - (m0.l + m0.r) / 2), y = o.y ?? 236;
  return { x, hang, ...holmesRows(o) };
}
const holmesRows = (o = {}) => { const y = o.y ?? 236; return { y: [0, 1, 2, 3].map(i => y + i * HOLMES_LEAD), yAttr: y + 4 * HOLMES_LEAD }; };
// The gate's shadow. One straight bar of shade, as wide as the frame and a little out of level (a shadow is never
// square to what it falls on), comes down the frame at one speed, three times, once for each wave. Everything it
// covers goes dark while it is covered: lit lines come out the other side lit, struck lines come out as embers
// (rule 2: 8 frames, linear, and they do not come back). It never falls on the title: from the frame the two words
// change they are at full strength on every frame to the cut.
const SHADE = { v: 360, umbra: 84, pen: 44, depth: 0.9, tilt: Math.tan(1.6 * Math.PI / 180) };      // px a second; px; px; share of light taken; slope
const HOLMES_VICTIMS = [[0], [2], [3, 4]], HOLMES_WAVE = [0, null, 1, 2, 2];      // line 4 is the attribution
const holmesTop = (R, i) => (i === 4 ? R.yAttr - 20 : R.y[i] - 52);
// the two words in flight at film time T: progress, size and baseline
function holmesFlight(ctx, T, c, R, o = {}) {
  const u = ctx.ease.glide(span(T, c.title, c.titleSet - c.title));
  return { u, px: lerp(SIZE.line, SIZE.hero, u), y: lerp(R.y[1], midBaseline(SIZE.hero, o.mid), u) };
}
// holmesShade(ctx, T) -> the bars of shade on the frame at film time T, for a scene that wants the ground under the
// sentence to lose its light with the letters: [{ y0, y1, pen, depth, tilt }], y0 the upper and y1 the lower outer
// edge at the frame's centre (x 960), pen the width of each penumbra, depth the share of light taken in the umbra,
// tilt the slope dy/dx of the bar. holmes() draws the same bars on the letters.
export function holmesShade(ctx, T, o = {}) {
  const c = { ...CUE.holmes, ...o }, R = holmesRows(o), bars = []; Object.assign(c, titleTimes(c));
  for (let k = 0; k < 3; k++) { const y1 = holmesTop(R, HOLMES_VICTIMS[k][0]) + SHADE.v * (T - c.strike[k]);
    bars.push({ y0: y1 - SHADE.umbra - 2 * SHADE.pen, y1, pen: SHADE.pen, depth: SHADE.depth, tilt: SHADE.tilt }); }
  return bars.filter(b => b.y1 > -80 && b.y0 < 884);
}
function shadeOnInk(ctx, g, T, o) {                   // the bars, on whatever ink is already on the layer and on nothing else
  g.save(); g.globalCompositeOperation = 'source-atop';
  for (const b of holmesShade(ctx, T, o)) {
    // the gradient runs along the bar's normal; its ends are the two outer edges at the frame's centre
    const n = 1 / Math.hypot(1, b.tilt), nx = -b.tilt * n, ny = n, d = (b.y1 - b.y0) * ny;
    const gr = g.createLinearGradient(GRID.centre, b.y0, GRID.centre + nx * d, b.y0 + ny * d), p = b.pen / (b.y1 - b.y0);
    for (let j = 0; j <= 6; j++) { const u = j / 6, a = b.depth * smooth(u);                    // the penumbra: a smooth ramp, as an extended source gives
      gr.addColorStop(p * u, `rgba(7,9,11,${a.toFixed(4)})`); gr.addColorStop(1 - p * u, `rgba(7,9,11,${a.toFixed(4)})`); }
    g.fillStyle = gr; g.fillRect(0, b.y0 - 60, 1920, b.y1 - b.y0 + 120);
  }
  g.restore();
}
// One function for the whole passage 508.4 to 538.5: the four lines arriving with the voice, the attribution,
// the gate's shadow passing down the type three times, and the two lit words becoming the title in the light.
// The type layer must hold nothing else when this is called: the shade falls on every letter already on it.
export function holmes(ctx, g, T, o = {}) {
  const c = { ...CUE.holmes, ...o }, L = holmesLayout(g, o), PX = SIZE.line, TP = SIZE.hero; Object.assign(c, titleTimes(c));
  if (T < c.in[0] || T >= c.out) return;
  // c.strike[k] is the frame the shade first touches the line that wave strikes
  const dead = i => HOLMES_WAVE[i] === null ? 0 : span(T, c.strike[HOLMES_WAVE[i]] + (holmesTop(L, i) - holmesTop(L, HOLMES_VICTIMS[HOLMES_WAVE[i]][0])) / SHADE.v, 8 * F);
  const leave = clamp((c.sentenceOut - T - 0.5 * F) / TITLE_ANIM.clear);      // the embers are gone on the frame the title begins to form
  if (T < c.sentenceOut) {
    for (const i of [0, 2, 3]) bodoni(g, HOLMES[i], L.x - (i === 0 ? L.hang : 0), L.y[i], PX, { align: 'origin', alpha: fade(T, c.in[i], 1e9).a * leave, colour: mixHex(C.ink, C.emberType, dead(i)) });
    const fa = fade(T, c.attribution, 1e9);
    mono(g, ATTRIBUTION, L.x, L.yAttr + fa.rise, SIZE.tag, { colour: mixHex(C.ink3, C.emberType, dead(4)), alpha: fa.a * leave });
  }
  if (T < c.title) { bodoni(g, HOLMES[1], L.x, L.y[1], PX, { align: 'origin', alpha: fade(T, c.in[1], 1e9).a }); shadeOnInk(ctx, g, T, o); return; }
  // The title. "what" and "remains" travel to the centre and grow; "ever" and the comma dim and go, and the gap they
  // leave closes on one ease. The optical size follows the size, so the hairline stays 1.5 px all the way.
  const { u, px, y } = holmesFlight(ctx, T, c, L, o), out = 1;      // the title stands to the cut to Shot K: its last frame is the title at full strength
  const wt = lerp(400, 500, u), wsp = lerp(-0.02, TITLE_WORD, u), cap = T >= c.titleCut - 1e-6;
  const w = (s, p = px, weight = wt, word = wsp) => bodoni(g, s, 0, 0, p, { weight, word, measure: true }).w;
  const lead = (a, tail, p = px, weight = wt, word = wsp) => w(a + tail, p, weight, word) - w(tail, p, weight, word) + (a === 'W' ? KERN_WH * p : 0);   // advance of the first letter in its word
  // at rest: What Remains, centred on its ink, x-height middle on the grid's mid line
  const tw = bodoni(g, TITLE, 0, 0, TP, { weight: 500, word: TITLE_WORD, measure: true }), tx = Math.round(GRID.centre - (tw.l + tw.r + KERN_WH * TP) / 2), ty = midBaseline(TP, o.mid);
  const hatB = tx + Math.round(lead('W', 'hat Remains', TP, 500, TITLE_WORD));
  if (u >= 1) {
    bodoni(g, 'W', tx, ty, TP, { weight: 500, align: 'origin', alpha: out });
    bodoni(g, 'hat Remains', hatB, ty, TP, { weight: 500, word: TITLE_WORD, align: 'origin', alpha: out }); shadeOnInk(ctx, g, T, o); return; }
  // in flight, each word is carried by its tail ("hat", "emains"), which never jumps; the first letter stands before it
  const hatA = L.x + lead('w', 'hat', PX, 400, -0.02), xh = lerp(hatA, hatB, u);
  const dA = (w('whatever remains', PX, 400, -0.02) - w('emains', PX, 400, -0.02) - lead('w', 'hat', PX, 400, -0.02)) / PX;      // em from "hat" to "emains" in the sentence
  const dB = (w('hat Remains', TP, 500, TITLE_WORD) - w('emains', TP, 500, TITLE_WORD)) / TP;                                    // and in the title
  const xe = xh + px * lerp(dA, dB, smooth(span(T, c.title + 4 * F, c.closed - c.title - 5 * F)));
  const opt = { weight: wt, word: wsp, snap: false, align: 'origin', alpha: out }, gone = 1 - span(T, c.title, 5 * F);
  const first = (xt, lower, upper, tail) => { const a = cap ? upper : lower; bodoni(g, a, xt - lead(a, tail), y, px, opt); return bodoni(g, tail, xt, y, px, opt); };
  const mh = first(xh, 'w', 'W', 'hat'), me = first(xe, 'r', 'R', 'emains');
  if (gone > 0) { const ember = { ...opt, alpha: gone * out, colour: mixHex(C.ink, C.emberType, span(T, c.title, 2 * F)) };
    bodoni(g, 'ever', xh + mh.w + px * trackFor(px), y, px, ember); bodoni(g, ',', xe + me.w + px * trackFor(px), y, px, ember); }
  shadeOnInk(ctx, g, T, o);
}

/* ================================================================== S12 : the credits */
// The assumption: one sentence of sixteen words with seven seconds to be read in, so it is on the frame, whole and
// at full strength, from the first frame of the figure to its last, at the tag size in the kit's grey.
export function assumption(ctx, g, T, o = {}) {
  const c = { ...CUE.assumption, ...o }, f = fade(T, c.in, c.out, { cutIn: true, cutOut: true });
  mono(g, ASSUMPTION, o.x ?? GRID.left, o.y ?? GRID.foot, SIZE.tag, { colour: C.ink3, alpha: f.a, weight: 400, halo: o.halo ?? 0.9 });
}
// THE PAGE, and the thirteen cases: no box. Index and name stand at two fixed x on the foot line, on their halo.
export function pageTag(ctx, g, T, o = {}) {
  const c = { ...CUE.pageTag, ...o }, f = fade(T, c.in, c.out, { inF: 8 });
  mono(g, PAGE_TAG, o.x ?? GRID.left, (o.y ?? GRID.foot) + f.rise, SIZE.tag, { colour: C.ink, alpha: f.a, halo: o.halo ?? 0.9, haloColour: o.haloColour ?? C.ground });
}
// Which of the thirteen cases events.json shows at film time T: 1 to 13, or 0 when none.
export const caseAt = T => CUE.cases.at.findIndex(([a, b]) => T >= a - 1e-6 && T < b - 1e-6) + 1;
export const CASE_NAME_X = 52;                        // the name stands this far right of the index's left edge
// The thirteen cases: index in mono (the folio, second voice), name in Hanken 46, on one line and one baseline
// for all thirteen. They cut with the picture. o.n: the case, 1 to 13; by default the one the script shows at T.
// o.maxWidth: the room the picture leaves for the name; a name that does not fit throws, so a new case is noticed.
export function caseName(ctx, g, T, o = {}) {
  const n = o.n ?? caseAt(T);
  if (n < 1 || n > CASES.length) return;
  const x = o.x ?? GRID.left, y = o.y ?? GRID.foot, halo = o.halo ?? 0.9, haloColour = o.haloColour ?? C.ground;
  mono(g, String(n).padStart(2, '0'), x, y, SIZE.tag, { colour: C.ink2, track: 0.06, halo, haloColour });      // the index never moves
  const m = hanken(g, CASES[n - 1], x + CASE_NAME_X, y, SIZE.lead, { weight: 500, halo, haloColour });
  if (o.maxWidth && m.w > o.maxWidth) throw new Error(`type.caseName: "${CASES[n - 1]}" is ${Math.round(m.w)} px wide and the picture leaves ${o.maxWidth}`);
}
// The last card is one column on the centred axis: the rule, the address, the fine print, all on the address's
// left edge and none wider than it. One grid holds it together: the fine print's lines stand on whole steps of its
// own leading (24 px) under the address's baseline, steps 11 to 16, so its last baseline is the foot line (y 756,
// the counter's). The rule and the address are on the card, whole, on its first frame (the delta has fallen into
// the rule: that is the arrival); the fine print follows over six frames, so the smallest text is never first.
const LAST = { y: 372, lead: 24, steps: 16, ruleGap: 40, ruleH: 4, indent: 2 };
const addressBox = g => mono(g, ADDRESS, GRID.centre, 0, SIZE.lead, { align: 'centre', track: 0, weight: 400, measure: true });
// Where the four-hue rule stands: { x, y, w, h } in design px. cr_cases lets the thirteen rivers fall into it.
export const lastRuleBox = (g, o = {}) => { const m = addressBox(g); return { x: m.x, y: Math.round((o.y ?? LAST.y) - SIZE.lead * 0.727 - LAST.ruleGap), w: Math.round(m.w), h: LAST.ruleH }; };
// The rule: one thin line in the four hues, exactly as wide as the address, its four lengths the unrounded final shares.
export function lastRule(ctx, g, alpha = 1, o = {}) {
  const b = lastRuleBox(g, o);
  withAlpha(g, alpha, () => { let x = b.x; STAGE[3].forEach((p, i) => { g.fillStyle = C.hue[i]; g.fillRect(x, b.y, p * b.w, b.h); x += p * b.w; }); });
}
export function attributions(ctx, g, T, o = {}) {
  const c = { ...CUE.attributions, ...o }; if (T < c.in || T >= c.end) return;
  const f = fade(T, c.in, 1e9, { inF: 6 }), y = (o.y ?? LAST.y) + (LAST.steps - ATTRIBUTIONS.length + 1) * LAST.lead, x0 = o.x ?? addressBox(g).x, right = x0 + addressBox(g).w;
  const opt = { colour: C.ink3, alpha: f.a, weight: 400, halo: o.halo ?? 0.9, haloColour: o.haloColour ?? C.ground };
  ATTRIBUTIONS.forEach((parts, i) => { let x = x0;
    for (const s of parts) { const lower = s === s.toLowerCase() && /[a-z]/.test(s), tr = lower ? 0 : 0.12; if (lower) x += LAST.indent * 0.6 * SIZE.small;
      const m = mono(g, s, x, y + i * LAST.lead, SIZE.small, { ...opt, track: tr }); x = m.x + m.w + tr * SIZE.small;
      if (m.x + m.w > right + 0.5) throw new Error(`type.attributions: "${s}" ends at x ${Math.round(m.x + m.w)}, past the rule's right end at ${Math.round(right)}`); } });
}
// The last card: the address; above it the rule. Nothing else. The scene fades the whole card.
export function lastCard(ctx, g, T, o = {}) {
  const c = { ...CUE.lastCard, ...o }; if (T < c.in) return;
  mono(g, ADDRESS, GRID.centre, o.y ?? LAST.y, SIZE.lead, { align: 'centre', colour: C.ink, track: 0, weight: 400 });
  lastRule(ctx, g, 1, o);
}
