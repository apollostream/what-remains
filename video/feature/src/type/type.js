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
import PAGE from './page.json' with { type: 'json' };       // the title designer's own strings for S12: the cases in plain words, the insets' labels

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
// the counter is never laid over an object or Shot K (rule 9): events.json lists, for each hold, where it is hidden
const hiddenOf = e => (e.hidden || []).map(h => [fr(h.t0), fr(h.t1)]);
const CAPTION_LEAD = 1;                              // seconds before the page draws in
const CASE_IDS = Array.from({ length: 13 }, (_, i) => `T${26 + i}a`);
const INSET_IDS = EV.picture.filter(p => p.inset).map(p => p.id);
export const CUE = (() => {
  const [T03, T03b, T04, T05, T11, T12, T14, T16, T22, T39, T42, T44, T46] = ['T03', 'T03b', 'T04', 'T05', 'T11', 'T12', 'T14', 'T16', 'T22', 'T39', 'T42', 'T44', 'T46'].map(tx), run = pic('counter-runs');
  const hold = (e, t0, t1, lit, of, stage, more = {}) => ({ t0: fr(t0), t1: fr(t1), lit, of, stage, id: e.id, word: e.string.split(' ')[0], ...more });
  if (fr(T03.halts.t) !== fr(pic('the-stop').t0)) throw new Error('type.js: the roll (T03) no longer halts on the frame of the stop');
  return {
    endCard:   { in: fr(tx('T02').t0), out: fr(tx('T02').t1) },      // it leaves in the first half second of the rewind
    // The roll: two lines, 190 px (of 1080) apart, rising at one rate from the bottom edge; it halts dead on the frame of
    // the stop; when the film runs backwards it runs back out of the foot of the frame in the half second events.json
    // gives it (eight times its own rate, the rewind's); in S13 it comes in again where it halted and finishes its rise.
    credit:    { rise: fr(T03.t0), second: fr(T03b.t0), halt: fr(T03.halts.t), back: fr(pic('rewind').t0), cut: fr(T03.t1),
                 // The lock's rate (50 px a second of 1080: 1.55 px a frame of 804) is put on the nearest whole number of pixels a
                 // frame, 2 (dailies, round 3: at 1.55 the thin horizontals of mono 24 pulse on a 20-frame cycle). The halt is the
                 // lock's: the first credit on y 670, the second 141 px under it, its capitals half through the bottom edge.
                 step: Math.max(1, Math.round(Y(T03.rise_px_per_s_1080) / FPS)), yHalt: Math.round(Y(T03.halts.y_1080)), gap: Math.round(Y(T03.roll.spacing_px_1080)),      // 2 px a frame; 670; 141
                 again: fr(T22.t0), rest: fr(T22.stops.t), out: fr(T22.t1) },
    counter: [                                                                // the holds; between them the scene supplies lit
      hold(T04, T04.t0, T04.t1, 1, 1, 0, { fadeIn: true, fadeOut: true }),
      hold(T05, T05.t0, T05.t1, CARS, CARS, 0, { fadeIn: true, hidden: hiddenOf(T05) }),
      hold(T11, T05.t1, T11.t0, null, CARS, 0, { to: 1 }),                    // the strike: lamps lit on this frame
      hold(T11, T11.t0, run.t0, Math.round(SURVIVAL[1] * CARS), CARS, 1, { hidden: hiddenOf(T11) }),
      { t0: fr(run.t0), t1: fr(run.t1), run: true, stage: 1, word: T11.string.split(' ')[0], word2: T12.string.split(' ')[0] },   // 37 OF 100 to 3,725 OF 10,000 in 18 frames
      hold(T12, run.t1, T12.t1, Math.round(SURVIVAL[1] * WORLDS), WORLDS, 1, { hidden: hiddenOf(T12) }),
      hold(T14, T12.t1, T14.t0, null, WORLDS, 1, { to: 2 }),                  // the paper gate
      hold(T14, T14.t0, T14.t1, Math.round(SURVIVAL[2] * WORLDS), WORLDS, 2, { hidden: hiddenOf(T14) }),
      hold(T16, T14.t1, T16.t0, null, WORLDS, 2, { to: 3 }),                  // the door
      hold(T16, T16.t0, T16.t1, Math.round(SURVIVAL[3] * WORLDS), WORLDS, 3, { fadeOut: true, hidden: hiddenOf(T16) }),
    ],
    groups:    { in: ['T06a', 'T06b', 'T06c', 'T06d'].map(id => fr(tx(id).t0)), namesOut: fr(tx('T06e').t1), countsOut: fr(tx('T06a').t1) },
    stonesTag: { in: fr(tx('T07').t0), out: fr(tx('T07').t1) },
    rule:      { in: [fr(tx('T08a').t0), fr(tx('T08b').t0)], out: fr(tx('T08a').t1) },      // clears on the cut
    listed:    { in: fr(tx('T09').t0), out: fr(tx('T09').t1) },               // cut out with the picture
    plate:     { in: fr(tx('T10a').t0), out: fr(tx('T10a').t1) },
    thirty:    { in: fr(tx('T41').t0), out: fr(tx('T41').t1) },
    openings:  { in: fr(tx('T13a').t0), ins: ['T13a', 'T13b', 'T13c', 'T13d'].map(id => fr(tx(id).t0)), out: fr(tx('T13a').t1) },      // the blue figure first, the others on their words
    readout:   { in: fr(tx('T15').t0), stop: fr(pic('level-2').t1), out: fr(tx('T15').t1) },      // 30 to 46
    readout2:  { in: fr(T42.t0), stop: fr(T42.counts.t1), out: fr(T42.t1) },                      // 46 to 11
    oneHalf:   { in: fr(tx('T17').t0), out: fr(tx('T17').t1) },
    strands:   { in: ['T43a', 'T43b', 'T43c'].map(id => fr(tx(id).t0)), out: fr(tx('T43a').t1) },
    verdict:   { in: fr(tx('T18').t0), out: fr(tx('T18').t1) },
    prologue:  { in: fr(T44.t0), goes: fr(pic('prologue-type-goes').t0), out: fr(T44.t1), pool: fr(pic('prologue-pool').t0) },
    holmes:    { in: ['T19a', 'T19b', 'T19c', 'T19d'].map(id => fr(tx(id).t0)), attribution: fr(tx('T20').t0),
                 strike: ['ember-wave-1', 'ember-wave-2', 'ember-wave-3'].map(id => fr(pic(id).t)),
                 title: fr(tx('T21').t0), out: fr(tx('T21').t1), sentenceOut: fr(tx('T19a').t1) },
    // The caption comes BEFORE the page it names (the owner's first note; dailies, round 3): a second before the page
    // begins to draw in, while the river is still rising on the left and the right-hand column is dark. The lock still
    // brings it in on the narrator's "called What Remains" (T46), when the page's own headline is arriving; until the
    // editor moves T46 the kit takes the earlier of the two, and src/type/check.mjs says so.
    caption:   { in: Math.min(fr(T46.t0), fr(pic('page-draws-in').t0 - CAPTION_LEAD)), out: fr(T46.t1), lock: fr(T46.t0) },
    address:   { in: fr(T39.t0), foot: fr(T46.t1), grow: fr(T39.grows.t0), grown: fr(T39.grows.t1), settle: fr(pic('last-card').pool_fades_up.t0), fade: fr(T39.fade.t0), end: fr(T39.t1) },
    insets:    Object.fromEntries(INSET_IDS.map(id => { const p = pic(id); return [id, { in: fr(p.t0), out: fr(p.t1), inF: p.in_frames, outF: p.out_frames, strength: p.strength_pct / 100, width: p.width_px, scene: p.scene }]; })),
    cases:     { in: fr(tx('T26a').t0), out: fr(tx('T26a').t1), at: CASE_IDS.map(id => [fr(tx(id).t0), fr(tx(id).t1)]),
                 forward: CASE_IDS.map((id, i) => tx(id).forward && { n: i + 1, t0: fr(tx(id).forward.t0), t1: fr(tx(id).forward.t1) }).filter(Boolean),
                 fall: fr(pic('delta-falls-back').t0) },
    attributions: { in: fr(tx('T40').t0), end: fr(tx('T40').t1) },
    // typeOut: all of S13's type leaves over twelve frames, a second and a half before the final fade begins, so that
    // the lamp and its pool hold alone for a second (ruling 39: the final image is a picture, held; dailies, round 3).
    lastCard:  { in: fr(pic('last-card').t0), pool: [fr(pic('last-card').pool_fades_up.t0), fr(pic('last-card').pool_fades_up.t1)], fade: fr(pic('final-fade').t0), end: fr(pic('final-fade').t1),
                 typeOut: [fr(pic('final-fade').t0 - 1.5), fr(pic('final-fade').t0 - 1.0)] },
  };
})();
// For the scenes that are only type: a sequence's first second, and a picture event, straight from events.json.
export const sequenceStart = id => { const q = EV.sequences.find(q => q.id === id); if (!q) throw new Error(`type.js: src/events.json has no sequence ${id}`); return fr(q.t0); };
export const pictureEvent = id => { const e = pic(id); return { ...e, ...(e.t0 !== undefined && { t0: fr(e.t0), t1: fr(e.t1) }), ...(e.t !== undefined && { t: fr(e.t) }) }; };
export const FILM = { seconds: EV.meta.seconds, frames: EV.meta.frames };
// Strings. All from events.json but two things, which are the title designer's own data in src/type/page.json: the
// thirteen cases' names in plain words (ruling 39; events.json still carries the page's working names, and the kit
// refuses to load if those change under it), and the label under each inset of S12.
export const PAGE_CASES = PAGE.cases.map((c, i) => { const e = tx(CASE_IDS[i]);
  if (c.n !== i + 1 || e.case !== c.n || e.string !== c.page) throw new Error(`type.js: case ${i + 1} is "${e.string}" in src/events.json and "${c.page}" in src/type/page.json`);
  if (c.lines.join(' ') !== c.name) throw new Error(`type.js: the two lines of case ${c.n} do not make its name`); return c; });
export const CASES = PAGE_CASES.map(c => c.name);
INSET_IDS.forEach(id => { if (!PAGE.insets[id]) throw new Error(`type.js: src/type/page.json has no label for ${id}`); });
export const CREDITS = [tx('T03').string, tx('T03b').string];
if (tx('T22').string !== CREDITS[0] || tx('T23').string !== CREDITS[1]) throw new Error('type.js: the roll that halts (T03, T03b) and the roll that finishes (T22, T23) are not the same two lines');
if (tx('T22').t1 !== tx('T23').t1) throw new Error('type.js: the two credits (T22, T23) no longer leave together');
export const ADDRESS = tx('T39').string, CAPTION = tx('T46').string;
// The wording src/music/ATTRIBUTION.md says the film owes (src/type/check.mjs compares the two word for word). The
// one clause a licence compels (Salamander, CC BY 3.0) stands first, with its licence address under it, set as the
// film's own address is set (lower case, untracked) and hung in by two characters, so that an address reads as an
// address. The last line names the synthetic voice (titles' ninth non-negotiable; src/voice/record6.py, Chatterbox 0.1.7 by Resemble AI, MIT licence; rulings 61 and 62).
export const ATTRIBUTIONS = [
  ['SALAMANDER GRAND PIANO V3 BY ALEXANDER HOLM, CC BY 3.0, ADAPTED'],
  ['creativecommons.org/licenses/by/3.0'],
  ['ORCHESTRAL SAMPLES: VSCO-2 COMMUNITY EDITION AND VCSL,'],
  ['VERSILIAN STUDIOS, CC0'],
  ['UNIVERSITY OF IOWA MUSICAL INSTRUMENT SAMPLES, LAWRENCE FRITTS'],
  ['THE VOICE IS SYNTHETIC: CHATTERBOX, RESEMBLE AI'],
];
export const HOLMES = ['T19a', 'T19b', 'T19c', 'T19d'].map(id => tx(id).string);
export const ATTRIBUTION = tx('T20').string, PROLOGUE_ATTRIBUTION = tx('T45').string;
// The prologue sets the sentence whole (T44); S11 sets it again line by line (T19a to T19d) in the same place. They
// must be the same letters: the four lines, with the comma the line break of S11 took from the first.
if (tx('T44').string !== `${HOLMES[0]}, ${HOLMES[1]} ${HOLMES[2]} ${HOLMES[3]}`) throw new Error('type.js: the sentence of the prologue (T44) is not the four lines of S11 (T19a to T19d)');
export const RULE = [tx('T08a').string, tx('T08b').string];
export const END = tx('T02').string, TITLE = tx('T21').string, ONE_HALF = tx('T17').string, PLATE_CAPTION = tx('T10b').string;
if (TITLE !== 'What Remains' || HOLMES[1] !== 'whatever remains,') throw new Error('type.js: the title is made of the two lit words; the flight in holmes() is written for these letters');
export const PLATE_CAPTION_SET = PLATE_CAPTION.charAt(0) + PLATE_CAPTION.slice(1).toLowerCase();      // "How often the price is this low"
export const NAMES = ['T06e', 'T06f', 'T06g', 'T06h'].map(id => tx(id).string);      // the four kinds, as the lot names them
export const STRAND_NAMES = ['T43a', 'T43b', 'T43c'].map(id => tx(id).string);      // the three kinds of wrong, again, on their strands (ruling 33a)
STRAND_NAMES.forEach((s, i) => { if (s !== NAMES[i + 1] || tx('T43' + 'abc'[i]).kind !== i + 1) throw new Error('type.js: the caption on strand ' + (i + 1) + ' is not the name its group had on the lot'); });

/* ------------------------------------------------------------------ small helpers */
const SAFE = 40;                                      // px: no figure's ink comes nearer an edge of the frame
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
export function mono(g, text, x, y, px, { weight = 500, align = 'left', colour = C.ink3, alpha = 1, track = 0.12, measure = false, halo = 0, haloColour, haloSpread, off = [0, 0], snap = true } = {}) {
  const font = `${weight} ${px}px ${MONO}`;
  g.save(); g.font = font; g.letterSpacing = `${track * px}px`; g.textRendering = 'geometricPrecision';
  const w = g.measureText(text).width - track * px;                         // the canvas adds the tracking after the last glyph too
  g.restore();
  const ox = Math.round(align === 'centre' ? x - w / 2 : align === 'right' ? x - w : x);
  if (!measure) ink(g, { font, ls: track * px, kern: false, text, x: ox + off[0], y: (snap ? Math.round(y) : y) + off[1], colour, alpha, halo, haloColour, haloSpread });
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
// *The End*, Bodoni at the hero size (the same card as the title), centred on its ink. Opacity only. It leaves over
// the kit's eight frames, which end on the frame events.json says it is gone: the first half second of the rewind.
export function endCard(ctx, g, T, o = {}) {
  const c = { ...CUE.endCard, ...o }, f = fade(T, c.in, c.out, { inF: 12 });
  bodoni(g, END, GRID.centre, midBaseline(SIZE.hero, o.mid), SIZE.hero, { weight: onLight(o) ? 400 : 500, word: END_WORD, align: 'centre', alpha: f.a, colour: o.colour || (onLight(o) ? C.warmShadow : C.ink) });
}
// THE ROLL. Two credits, mono 24, ranged left on one edge (they are 45 and 47 characters: one block with one hard
// edge; on the end card the first is centred on the frame). It moves 2 px a frame, on whole pixels, with no ease.
//   S02: it comes up through the bottom edge for four seconds and halts dead on the frame of the stop: the first
//        credit on y 670, the second 141 px under it with only the tops of its capitals through the bottom edge.
//   S03: it stands. When the film runs backwards the roll runs backwards with it, at the rewind's speed (eight times
//        its own, 16 px a frame), and is out through the foot of the frame in the half second events.json gives the
//        type (ruling 39: nothing is printed over the rewind).
//   S13: it comes back exactly as it stood when the film was stopped (the second line cut off by the bottom edge),
//        standing, over the eighteen frames before it moves (648.33 to 649.08: the delta's names stand 13 px above
//        the first credit and are by then under half strength and going; it does not come in under them at full),
//        then it takes up its rise where it left off, at the same rate. It comes to rest as a roll does that has reached its end, each item stopping dead in
//        its own place: the first credit on y 430; the second, 73 px under it, two seconds later; and with the second
//        the fine print and the address, which have followed it up through the bottom edge (ROLL, below). Both
//        credits are the stones' colour. o.x: the block's left edge there (the last card's column).
// On the book's page it is the book's umber (o.on = 'dark': the kit's grey).
const ROLL_IN = 18 * F;
const ROLL = (() => { const c = CUE.credit, y2 = GRID.foot - 48 - 5 * 24 - 85;      // the second credit at rest: 503. Under it the fine print (588 to 708) and the address (756, the foot line)
  const n2 = (c.yHalt + c.gap - y2) / c.step, y1 = y2 - 73, n1 = (c.yHalt - y1) / c.step;      // frames each credit still has to rise from where it halted
  if (n1 % 1 || n2 % 1) throw new Error('type.js: the roll cannot reach its rest on whole pixels');
  return { y1, y2, go: c.rest - n2 * F, rest1: c.rest - (n2 - n1) * F, n1, n2, in: c.rest - n2 * F - ROLL_IN }; })();      // it moves again at 649.08; the first credit rests at 654.08, everything at 655.5
// how far (px) the first credit, and the second with everything under it, still have to rise at film time T
export function rollAt(T) { const c = CUE.credit, k = Math.max(0, Math.round((T - ROLL.go) * FPS));
  return { first: Math.max(0, ROLL.n1 - k) * c.step, second: Math.max(0, ROLL.n2 - k) * c.step, y1: ROLL.y1, y2: ROLL.y2 }; }
// S13's type leaves together (CUE.lastCard.typeOut): 1, then to 0 over twelve frames; 0 from then on
export const typeOutAt = T => { const [a, b] = CUE.lastCard.typeOut; return T >= b - 1e-6 ? 0 : clamp((b - T - 0.5 * F) / (b - a)); };
export const ROLL_AT = ROLL;                           // { y1, y2: the two credits at rest; in, go, rest1: when it comes back, moves, and the first credit rests }
export function rollLeft(g) { return mono(g, CREDITS[0], GRID.centre, 0, SIZE.tag, { align: 'centre', measure: true }).x; }      // x 572: where the block stands on the end card
export function creditLine(ctx, g, T, o = {}) {
  const c = { ...CUE.credit, ...o };
  if (T >= c.rise && T < c.cut) {
    const k = T < c.halt ? Math.round((c.halt - T) * FPS) : T < c.back ? 0 : Math.round((T - c.back) * FPS) * Math.round((c.halt - c.rise) / (c.cut - c.back));   // frames from the halt; the rewind runs it back at 8 frames a frame
    const y = c.yHalt + c.step * k, x = rollLeft(g), opt = { colour: o.on === 'dark' ? C.ink3 : C.warmShadow };
    mono(g, CREDITS[0], x, y, SIZE.tag, opt);
    if (T >= c.second) mono(g, CREDITS[1], x, y + c.gap, SIZE.tag, opt);
  }
  if (T >= c.again && T < c.out) {
    const r = rollAt(T), x = o.x ?? ADDRESS_AT.x, a = smooth(span(T, ROLL.go - ROLL_IN - 0.5 * F, ROLL_IN)) * typeOutAt(T);
    const opt = { colour: C.stones, alpha: a, halo: o.halo ?? 0.9, haloColour: o.haloColour };
    mono(g, CREDITS[0], x, r.y1 + r.first, SIZE.tag, opt);
    mono(g, CREDITS[1], x, r.y2 + r.second, SIZE.tag, opt);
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
  // the word is the spoken word (ruling 33f): curbs while a lamp is a curb, lights from the frame each lamp is a hundred
  return { lit, of, alpha, light: SURVIVAL[c.stage], gate: c.to ?? null, word: c.run && of > CARS ? c.word2 : c.word };
}
// CURBS LIT 37 OF 100, then LIGHTS LIT 3,725 OF 10,000 (never "worlds": nobody in the film says it). Lower right, right-aligned on the margin, so OF 10,000 never moves; mono is tabular,
// so nothing shifts but when the count loses a digit. Always on its halo. o: { lit, of, light, alpha, x, y, colour, on }.
export function counter(ctx, g, T, o = {}) {
  const s = counterAt(T); if (!s && o.lit === undefined) return;
  const lit = o.lit ?? s.lit, of = o.of ?? s?.of, light = o.light ?? s?.light ?? 1, alpha = o.alpha ?? s?.alpha ?? 1;
  if (lit === null || lit === undefined) throw new Error(`type.counter: at ${T} s the count changes on every frame; pass { lit }`);
  const colour = onLight(o) ? C.warmShadow : exposed(ctx, o.colour || C.ink3, light, { min: o.min });
  const word = o.word ?? s?.word ?? (of > CARS ? 'LIGHTS' : 'CURBS');
  const text = `${word} LIT ${thousands(lit)} OF ${thousands(of)}`, x = o.x ?? GRID.right, y = o.y ?? GRID.foot;
  mono(g, text, x, y, SIZE.tag, { align: 'right', weight: 500, colour, alpha, halo: onLight(o) ? 0 : o.halo ?? 0.9, haloColour: o.haloColour });
}

/* ================================================================== S04 : the lot */
// The four counts (mono 72, in the group's hue) and the four names (Hanken 28, ink, one line each), each count and
// name centred on its group. The lot is seen from a crane now (ruling 32), so the scene says where each group is:
// o.x (four centres), o.yCount and o.yName (a baseline for all four, or four). Each stands on its halo; and so that
// no numeral sits on a lamp (jury, programmer), groupBoxes() gives the scene the ink box of every count and name
// for the positions it passes: keep lamp heads out of them, or move the type.
const four = (v, d) => Array.isArray(v) ? v : [0, 1, 2, 3].map(() => v ?? d);
// Where the four names stand: each centred on its group and kept 24 px inside the frame; and where two neighbours on
// one baseline would come within 40 px of each other (from the crane the two narrow groups do: "Hidden damage" ran
// into "Something else" on the real lot), the right-hand one drops a line (36 px), so the names read as four.
const NAME_DROP = 36, NAME_AIR = 40;
function nameRows(g, o = {}) {
  const yN = [...four(o.yName, Math.round(4 * GRID.row - 9))], at = [];
  for (let i = 0; i < 4; i++) { const w = hanken(g, NAMES[i], 0, 0, SIZE.name, { measure: true }).w, x = (o.x || GRID.group)[i], cx = Math.max(24 + w / 2, Math.min(x, 1920 - 24 - w / 2)), p = at[i - 1];
    if (o.stagger !== false && p && Math.abs(yN[i] - p.y) < SIZE.name && cx - w / 2 - (p.cx + p.w / 2) < NAME_AIR) yN[i] += NAME_DROP;
    at.push({ cx, w, y: yN[i] }); }
  return at;
}
export function groupLabels(ctx, g, T, o = {}) {
  const c = { ...CUE.groups, ...o }, yC = four(o.yCount, Math.round(GRID.row + 26)), rows = nameRows(g, o), halo = o.halo ?? 0.9;
  for (let i = 0; i < 4; i++) {
    const fc = fade(T, c.in[i], c.countsOut), fn = fade(T, c.in[i], c.namesOut), x = (o.x || GRID.group)[i];
    mono(g, String(PRIOR_PCT[i]), x, yC[i] + fc.rise, SIZE.line, { align: 'centre', colour: C.hue[i], alpha: fc.a, track: -0.02, weight: 500, halo, haloColour: o.haloColour });
    hanken(g, NAMES[i], rows[i].cx, rows[i].y + fn.rise, SIZE.name, { align: 'centre', alpha: fn.a, halo, haloColour: o.haloColour });
  }
}
export function groupBoxes(g, o = {}) {
  const yC = four(o.yCount, Math.round(GRID.row + 26)), rows = nameRows(g, o);
  return [0, 1, 2, 3].map(i => { const x = (o.x || GRID.group)[i], wc = mono(g, String(PRIOR_PCT[i]), 0, 0, SIZE.line, { track: -0.02, measure: true }).w, { cx, w, y } = rows[i];
    return { count: [x - wc / 2, yC[i] - 0.72 * SIZE.line, x + wc / 2, yC[i]], name: [cx - w / 2, y - 0.74 * SIZE.name, cx + w / 2, y + 0.22 * SIZE.name] }; });      // [x0, y0, x1, y1]
}
// ENOUGH TO ACT 85 at the foot of the stones, words and figure both in ink (jury, editor: the stones and their tag
// were the faintest things on the lot, and all of S09 pays off against them; dailies, round 3: grey mono 24 over
// lamps is not enough). The figure is the bar, at the lead size. o.x, o.y: the foot of the stones in the scene's view.
export function stonesTag(ctx, g, T, o = {}) {
  const c = { ...CUE.stonesTag, ...o }, f = fade(T, c.in, c.out), x = (o.x ?? GRID.stones) + 16, y = (o.y ?? GRID.foot) + f.rise, halo = o.halo ?? 0.9;
  const m = mono(g, 'ENOUGH TO ACT', x, y, SIZE.tag, { colour: C.ink, alpha: f.a, halo, haloColour: o.haloColour });
  mono(g, String(BAR_PCT), m.x + m.w + 0.75 * SIZE.tag, y, SIZE.lead, { colour: C.ink, alpha: f.a, track: -0.02, weight: 500, halo, haloColour: o.haloColour });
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
// group (o.x, four), in the group's hue, at the lead size (jury, editor: at the tag size they were specks, and they
// carry "one in five ... more than half"). The caption is what gives the four figures their meaning (the newcomer
// could not say what they were), so it is a statement, not a tag: Hanken 28 in ink, sentence case, centred under the
// span of the figures, 48 px below their baseline (o.cx, o.cy move it).
export function plate(ctx, g, T, o = {}) {
  const c = { ...CUE.plate, ...o }, f = fade(T, c.in, c.out), y = four(o.y, Math.round(GRID.row - 6)), halo = o.halo ?? 0.9;
  CLUES[0].L_PCT.map(likelihood).forEach((s, i) => mono(g, s, (o.x || GRID.group)[i], y[i] + f.rise, SIZE.lead, { align: 'centre', colour: C.hue[i], alpha: f.a, track: -0.02, weight: 500, halo, haloColour: o.haloColour }));
  const xs = o.x || GRID.group;
  hanken(g, PLATE_CAPTION_SET, o.cx ?? Math.round((Math.min(...xs) + Math.max(...xs)) / 2), (o.cy ?? Math.max(...y) + 48) + f.rise, SIZE.name, { align: 'centre', colour: C.ink, alpha: f.a, halo, haloColour: o.haloColour });
}
// 30: eleven of the thirty-seven still lit are blue, about thirty in a hundred (ruling 33b). The figure the readout
// will open with on the river, in its place and size: mono 72, blue, beside the right-hand edge of the blue group.
// o.edgeX: that edge in the scene's view (**required**); o.y: baseline; o.side = 'in' sets it inside the group.
export const THIRTY = Math.round(STAGE[1][0] * 100);
if (String(THIRTY) !== tx('T41').string) throw new Error('type.js: T41 is not the blue share after the price');
export function thirty(ctx, g, T, o = {}) {
  const c = { ...CUE.thirty, ...o }, f = fade(T, c.in, c.out), inside = o.side === 'in';
  mono(g, String(THIRTY), Math.round(o.edgeX) + (inside ? -16 : 16), (o.y ?? 428) + f.rise, SIZE.line, { align: inside ? 'right' : 'left', colour: exposed(ctx, C.hue[0], o.light ?? 1, { min: o.min }), alpha: f.a, track: -0.02, weight: 500, halo: o.halo ?? 1, haloSpread: 8, haloColour: o.haloColour });      // a blue figure beside blue lamps: its halo is 8 px wide, a plate of its own shape (dailies, round 3)
}

/* ================================================================== S07 : the folder */
// The four figures at the openings of the paper gate, mono 24, printed on the paper in the strand's hue: each hue is
// darkened, keeping its hue, until it has 7 to 1 on the paper (o.paper: the paper's display colour on this frame).
// The blue figure comes first, on "seven sound cars in ten"; the other three together on "of the others".
// o.x: where each figure sits (the scene knows its paper); o.align; o.y: baseline (one, or four).
export function openingFigures(ctx, g, T, o = {}) {
  const c = { ...CUE.openings, ...o }, y = four(o.y, 0);
  CLUES[1].L_PCT.map(likelihood).forEach((s, i) => { const f = fade(T, c.ins[i], c.out); mono(g, s, o.x[i], y[i] + f.rise, o.size ?? SIZE.tag,
    { align: o.align || 'centre', colour: o.colours ? o.colours[i] : o.paper ? printedOn(C.hue[i], o.paper) : exposed(ctx, C.hue[i], o.light ?? 1), alpha: f.a, track: 0, weight: 600, halo: o.paper ? 0 : o.halo ?? 0.9 }); });
}
// The readout riding the blue edge: the whole percent of the blue strand's share of the river ON THIS FRAME. Twice:
// 30 up to 46 after the folder (T15), 46 down to 11 after the mechanic (T42; ruling 33c), same place, same size.
// o.share: the blue share on this frame, 0 to 1, from truth (**required** from a camera in perspective; from straight
// above, where the valley is the frame's width, o.edgeX alone will do). o.edgeX: where the blue edge is on this frame,
// on the row the figure stands on (design px); the figure stands just beyond it, flush with a 16 px gap (o.side =
// 'in': inside the blue water, right-aligned). o.x overrides. It never falls under the legibility floor of ruling 17
// (o.min raises it): the frame after the door is the darkest a figure is set on. Returns the value, or null.
export function readout(ctx, g, T, o = {}) {
  const c = [CUE.readout, CUE.readout2].find(c => T >= c.in && T < c.out); if (!c) return null;
  const f = fade(T, c.in, c.out), inside = o.side === 'in';
  const value = Math.round(o.share !== undefined ? o.share * 100 : o.edgeX / 1920 * 100);
  mono(g, String(value), o.x ?? Math.round(o.edgeX) + (inside ? -16 : 16), (o.y ?? 428) + f.rise, SIZE.line, { align: inside ? 'right' : 'left', colour: exposed(ctx, C.hue[0], o.light ?? 1, { min: o.min }), alpha: f.a, track: -0.02, weight: 500, halo: o.halo ?? 0.9, haloColour: o.haloColour });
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
// The three kinds of wrong, named again on their strands as the narrator names them (ruling 33a; the newcomer could
// not say which colour was which): the lot's own words, Hanken 28, ink on its halo, each centred on its strand low in
// the frame. o.x: the three strand centres there, orange, green, amber (**required**); o.y: one baseline or three.
export function strandCaptions(ctx, g, T, o = {}) {
  const c = { ...CUE.strands, ...o }, y = Array.isArray(o.y) ? o.y : [0, 1, 2].map(() => o.y ?? GRID.foot - 72);
  STRAND_NAMES.forEach((s, i) => { const f = fade(T, c.in[i], c.out), w = hanken(g, s, 0, 0, SIZE.name, { measure: true }).w, cx = Math.max(24 + w / 2, Math.min(o.x[i], 1920 - 24 - w / 2));
    hanken(g, s, cx, y[i] + f.rise, SIZE.name, { align: 'centre', alpha: f.a, halo: o.halo ?? 1, haloColour: o.haloColour }); });
}
// 89: the one figure of the verdict, at the size of the film's other figures (mono 72; jury, craft: it was small, low
// and left, and came in through an illegible grey). It stands beside the stones on the foot line, a 16 px gap from
// them, in ink on its halo, and it arrives in six frames without a rise: on the word. Where the scene puts it over
// the white water itself, ink cannot be read (1.1 to 1): o.onWhite = true sets it in the dark of the picture.
export function verdict(ctx, g, T, o = {}) {
  const c = { ...CUE.verdict, ...o }, f = fade(T, c.in, c.out, { inF: 6 }), dark = o.onWhite === true;
  mono(g, String(WALK_AWAY_PCT[3]), Math.max(SAFE, o.x ?? GRID.stones + 16), Math.min(804 - SAFE, o.y ?? GRID.foot), SIZE.line,
    { align: o.align, colour: o.colour || (dark ? C.black : C.ink), alpha: f.a, track: -0.02, weight: dark ? 600 : 500, halo: dark ? 0 : o.halo ?? 0.9, haloColour: o.haloColour });
}

/* ================================================================== S11 : the Holmes sentence and the title */
const HOLMES_LEAD = 94, HOLMES_Y = 184, HOLMES_ATTR = 60;      // the first baseline; from the last baseline to the attribution's. The attribution belongs to the sentence (it stood a full line and more under it and floated: dailies,
// round 3), so the block is 132 px of capitals to 526: its middle 73 px above the frame's. It is not centred, because the prologue opens the lamp's pool under it (the road's bright line is at y 585, 59 px under the
// attribution) and S11 must set it exactly where the prologue did.
// The title's own animation, as lengths counted from the frame events.json starts it (T21). In the first 12 frames
// "ever," dims and goes and the gap it leaves closes, until the two words stand exactly as far apart as they will in
// the title. The small w and r leave with "ever" (frames 2 to 10) and the capitals W and R are drawn in where they
// stood (frames 7 to 17), each against the same tail ("hat", "emains"), which never leaves its path and never dims:
// letters go, capitals come; at no frame are a small letter and its capital both more than a third there (dailies,
// round 3: the one-frame cut read as a substitution; a plain cross-dissolve sets Ww and Rr double). The two words
// travel to the centre and grow all the while; the title is set after 60. The struck lines leave over the 12 frames BEFORE it starts,
// so that nothing but the two words is on the frame. These are the only lengths of time the kit holds; every
// instant is events.json's.
const TITLE_ANIM = { closed: 12 * F, small: [2 * F, 8 * F], cap: [7 * F, 10 * F], set: 60 * F, clear: 12 * F };
const titleTimes = c => ({ closed: c.title + TITLE_ANIM.closed, titleSet: c.title + TITLE_ANIM.set });
const KERN_WH = 0.014, TITLE_WORD = 0.052;            // em at the title size: W and h a little apart; a word space of about 34 px
// Flush left on the stems: the capital W's ink starts further right than the lowercase letters under it, so it is
// hung into the margin by the difference. The axis is placed so that the long first line is centred on the frame.
export function holmesLayout(g, o = {}) {
  const m = s => bodoni(g, s, 0, 0, SIZE.line, { measure: true }), hang = Math.round(m('W').l - m('w').l), m0 = m(HOLMES[0]);
  const x = o.x ?? Math.round(GRID.centre + hang - (m0.l + m0.r) / 2), y = o.y ?? HOLMES_Y;
  return { x, hang, ...holmesRows(o) };
}
export const holmesRows = (o = {}) => { const y = o.y ?? HOLMES_Y; return { y: [0, 1, 2, 3].map(i => y + i * HOLMES_LEAD), yAttr: y + 3 * HOLMES_LEAD + HOLMES_ATTR }; };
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
// spare: [y0, y1], a band of the frame in which the shade takes only half as much (the line that is not struck: the
// shadow passes over "whatever remains," too, but the phrase the film is named for must not blink out; dailies, round 3).
function shadeOnInk(ctx, g, T, o, spare) {            // the bars, on whatever ink is already on the layer and on nothing else
  if (spare) { for (const [y0, y1, k] of [[-100, spare[0], 1], [spare[0], spare[1], 0.5], [spare[1], 1000, 1]]) { g.save(); g.beginPath(); g.rect(0, y0, 1920, y1 - y0); g.clip(); shadeBars(ctx, g, T, o, k); g.restore(); } }
  else shadeBars(ctx, g, T, o, 1);
}
function shadeBars(ctx, g, T, o, k) {
  g.save(); g.globalCompositeOperation = 'source-atop';
  for (const b0 of holmesShade(ctx, T, o)) { const b = { ...b0, depth: b0.depth * k };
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
    for (const i of [0, 2, 3]) { const opt = { align: 'origin', alpha: fade(T, c.in[i], 1e9).a * leave, colour: mixHex(C.ink, C.emberType, dead(i)) };
      const m = bodoni(g, HOLMES[i], L.x - (i === 0 ? L.hang : 0), L.y[i], PX, opt);
      if (i === 0) bodoni(g, ',', m.x + m.w + PX * trackFor(PX), L.y[0], PX, opt); }      // the comma the line break took: hung after the line, as the prologue sets it
    const fa = fade(T, c.attribution, 1e9);
    mono(g, ATTRIBUTION, L.x, L.yAttr + fa.rise, SIZE.tag, { colour: mixHex(C.ink3, C.emberType, dead(4)), alpha: fa.a * leave });
  }
  if (T < c.title) { bodoni(g, HOLMES[1], L.x, L.y[1], PX, { align: 'origin', alpha: fade(T, c.in[1], 1e9).a }); shadeOnInk(ctx, g, T, o, [L.y[1] - 64, L.y[1] + 28]); return; }
  // The title. "what" and "remains" travel to the centre and grow; "ever" and the comma dim and go, and the gap they
  // leave closes on one ease. The optical size follows the size, so the hairline stays 1.5 px all the way.
  const { u, px, y } = holmesFlight(ctx, T, c, L, o), out = 1;      // the title stands to the cut to Shot K: its last frame is the title at full strength
  const wt = lerp(400, 500, u), wsp = lerp(-0.02, TITLE_WORD, u), cap = smooth(span(T, c.title + TITLE_ANIM.cap[0] - 0.5 * F, TITLE_ANIM.cap[1])), low = 1 - smooth(span(T, c.title + TITLE_ANIM.small[0] - 0.5 * F, TITLE_ANIM.small[1]));      // how much of W, R and of w, r is there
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
  const first = (xt, lower, upper, tail) => { for (const [a, k] of [[lower, low], [upper, cap]]) if (k > 0) bodoni(g, a, xt - lead(a, tail), y, px, { ...opt, alpha: out * k }); return bodoni(g, tail, xt, y, px, opt); };
  const mh = first(xh, 'w', 'W', 'hat'), me = first(xe, 'r', 'R', 'emains');
  if (gone > 0) { const ember = { ...opt, alpha: gone * out, colour: mixHex(C.ink, C.emberType, span(T, c.title, 2 * F)) };
    bodoni(g, 'ever', xh + mh.w + px * trackFor(px), y, px, ember); bodoni(g, ',', xe + me.w + px * trackFor(px), y, px, ember); }
  shadeOnInk(ctx, g, T, o);
}

/* ================================================================== S00 : the prologue */
// The sentence in full, before anything else (ruling 42): the four lines of S11, in S11's own place, size and
// measure, with the comma after "impossible" hung at the end of its line, and the attribution one line under it.
// It is set whole: it does not arrive phrase by phrase, nothing is lit apart and nothing is struck. So when S11 sets
// the same lines in the same place and strikes three of them, that is its return. It arrives over twelve frames by
// opacity alone and goes the same way, on "with a used car". o.halo: the dark under the letters once the lamp's pool
// has opened behind them (on black it cannot be seen, so it is on throughout); o.haloColour.
export function prologue(ctx, g, T, o = {}) {
  const c = { ...CUE.prologue, ...o }, L = holmesLayout(g, o), PX = SIZE.line;
  const a = fade(T, c.in, c.out, { inF: 12, outF: Math.round((c.out - c.goes) * FPS) }).a; if (a <= 0) return;
  const opt = { align: 'origin', alpha: a, halo: o.halo ?? 0.9, haloColour: o.haloColour };
  HOLMES.forEach((s, i) => { const m = bodoni(g, s, L.x - (i === 0 ? L.hang : 0), L.y[i], PX, opt);
    if (i === 0) bodoni(g, ',', m.x + m.w + PX * trackFor(PX), L.y[0], PX, opt); });
  mono(g, PROLOGUE_ATTRIBUTION, L.x, L.yAttr, SIZE.tag, { colour: C.ink3, alpha: a, halo: o.halo ?? 0.9, haloColour: o.haloColour });
}

/* ================================================================== S12 : the page */
// The caption that introduces the page (ruling 45; the owner's first note): its name, in the title's face, at the
// head of the right-hand column, a second BEFORE the page draws in (CUE.caption), so that the page arrives already
// named; the narrator says the name as the page's headline lands. Bodoni 72 on its halo, ranged left; the address
// comes in small under it on the narrator's word (address()). o.x, o.y: the left edge of the ink and the baseline.
// THE LAYOUT OF S12, one rule: the page (the app unit's photograph) keeps to the left of PAGE_COLUMN.page; the
// right-hand column, PAGE_COLUMN.x0 to the margin, belongs to the kit: the caption and the address at its head, the
// insets and their labels in its middle, the small address at its foot. Nothing of the kit's is set over the page and
// nothing of the page comes into the column. pageBoxes() gives every box; src/type/check.mjs fails on a trespass.
export const PAGE_COLUMN = { page: 1240, x0: GRID.right - 560, x1: GRID.right };
// The caption and the small address stand on BOTH sides of the one dissolve inside S12 (the river's shot into the
// page's: the same scene twice). Two layers at the dissolve's weights w and 1 - w do not add up to one (at the middle
// they do not make one: the caption dipped to about 60% for a second, seen on the real cut at round 3's revision), so
// these two are set at full strength on a layer that is in a dissolve, as credits.js sets the address through the
// dissolve into S13. Nothing else in the kit overwrites the engine's alpha. (If S12 is ever cut so that a dissolve
// leads to a shot without the caption, take this out: the caption would cut off, not fade.)
const across = (g, fn) => { g.save(); if (g.globalAlpha > 0 && g.globalAlpha < 1) g.globalAlpha = 1; fn(); g.restore(); };
export const CAPTION_AT = { x: PAGE_COLUMN.x0, y: 170, address: 40 };         // the address's baseline is 40 px under the caption's
export function pageCaption(ctx, g, T, o = {}) {
  const c = { ...CUE.caption, ...o }, f = fade(T, c.in, c.out);
  let m; across(g, () => { m = bodoni(g, CAPTION, o.x ?? CAPTION_AT.x, o.y ?? CAPTION_AT.y, SIZE.line, { weight: 500, word: 0.02, alpha: f.a, halo: o.halo ?? 1, haloColour: o.haloColour ?? C.ground }); });
  return m;
}
// THE ADDRESS (T39). One string, on the frame from the caption to the end of the film's type, in five states:
//   1. small (mono 18, lower case, untracked) under the caption, on the caption's left edge, while the caption stands;
//   2. small at the foot of the frame, ranged right on the margin (x 1824, y 756: the corner the counter had all
//      film), through the whole of the page. 1 gives way to 2 over the frames the caption leaves in;
//   3. on "Go on, ask it something", in the second events.json gives it, the small one goes from its corner (eight
//      frames) and the address comes up at reading size (mono 46) in the dark above the delta: first a thin rule in
//      the four hues is drawn from left to right, exactly as wide as the address, its four lengths the unrounded
//      final shares, and under it the address arrives by opacity (frames 8 to 20). It does not travel: the way from
//      the corner to its place lies across the delta's names and its thirteen rivers, and for two thirds of a second
//      a growing line of type was set over saturated stripes (seen on the real cut at round 3's revision);
//   4. it stands there, ADDRESS_AT, in the dark above the delta (its descenders 50 px clear of the rivers' heads; the
//      rule on black), and on alone when the delta has fallen back: nine seconds at reading size, to be copied
//      (ruling 45), the roll coming up under it;
//   5. as the lamp comes up for the last picture it gives the frame to the lamp (ruling 39: the address small under
//      the licences; the final image is a picture). At reading size it goes, with its rule, over eighteen frames; and
//      it comes up through the bottom edge as the last line of the roll, mono 24 in ink, to rest on the foot line
//      under the fine print with everything else.
// ADDRESS_AT is the head of the last card's column. The final picture is Shot K's framing at night: the lamp, its
// beam and its pool fill the left third (x 170 to 650). So the column is ranged right on the margin and everything in
// it (address, rule, the two credits, the fine print) is ranged left on the address's left edge, x 830.
const ADDRESS_PX = SIZE.lead, ADDRESS_W = ADDRESS.length * 0.6 * ADDRESS_PX;      // mono is tabular: 36 characters of 27.6 px
export const ADDRESS_AT = { x: Math.round(GRID.right - ADDRESS_W), right: GRID.right, y: 200, w: Math.round(ADDRESS_W), ruleGap: 40, ruleH: 4 };
export const addressRuleBox = (o = {}) => ({ x: ADDRESS_AT.x, y: Math.round((o.y ?? ADDRESS_AT.y) - ADDRESS_PX * 0.727 - ADDRESS_AT.ruleGap), w: ADDRESS_AT.w, h: ADDRESS_AT.ruleH });
// the box the address and its rule stand in at reading size, [x0, y0, x1, y1]: the picture under it must be dark (the app unit keeps the delta and the page's headings out of it)
export const addressBox = (o = {}) => { const r = addressRuleBox(o); return [r.x, r.y, ADDRESS_AT.right, Math.round((o.y ?? ADDRESS_AT.y) + 0.24 * ADDRESS_PX)]; };
export function addressRule(ctx, g, alpha = 1, o = {}) {      // o.drawn: 0..1, how much of it is drawn, from the left
  const b = addressRuleBox(o), end = b.x + Math.round(b.w * (o.drawn ?? 1));
  withAlpha(g, alpha, () => { let x = b.x; STAGE[3].forEach((p, i) => { g.fillStyle = C.hue[i]; if (x < end) g.fillRect(x, b.y, Math.min(p * b.w, end - x), b.h); x += p * b.w; }); });
}
export function address(ctx, g, T, o = {}) {
  const c = { ...CUE.address, ...o }; if (T < c.in || T >= c.end) return;
  const halo = o.halo ?? 1, haloColour = o.haloColour ?? C.ground, small = { colour: C.ink, track: 0, weight: 400, halo, haloColour };
  if (T < c.foot) { const f = fade(T, c.in, c.foot); across(g, () => mono(g, ADDRESS, o.x ?? CAPTION_AT.x, (o.y ?? CAPTION_AT.y) + CAPTION_AT.address + f.rise, SIZE.small, { ...small, alpha: f.a })); }
  if (T >= c.foot - 8 * F && T < c.grow + 8 * F) { const f = fade(T, c.foot - 8 * F, c.grow + 8 * F, { inF: 8 }); mono(g, ADDRESS, GRID.right, GRID.foot, SIZE.small, { ...small, align: 'right', alpha: f.a }); }
  if (T >= c.grow && T < c.settle + 18 * F) {
    const a = 1 - smooth(span(T, c.settle - 0.5 * F, 18 * F)), arrive = smooth(span(T, c.grow + 7.5 * F, 12 * F));
    mono(g, ADDRESS, ADDRESS_AT.x, o.yEnd ?? ADDRESS_AT.y, ADDRESS_PX, { ...small, alpha: a * arrive });
    addressRule(ctx, g, a, { y: o.yEnd, drawn: ctx.ease.glide(span(T, c.grow, c.grown - c.grow)) });
  }
  if (T >= c.settle) mono(g, ADDRESS, ADDRESS_AT.x, GRID.foot + rollAt(T).second, SIZE.tag, { ...small, alpha: typeOutAt(T) });      // the roll's last line
}
// THE INSETS: a frame of the story beside the part of the page that is the same thing (ruling 45; the owner's second
// note). The app unit draws the picture; the kit says where and when, and sets the frame and its label so that all
// six are one object: a hairline in the kit's grey round the picture, and under its left corner the label, mono 18
// capitals in the second ink. insetAt(T, o) -> { id, a, box: [x, y, w, h], label, scene } for the inset on screen at
// T, or null: a is its strength on this frame (0 to 0.6, with events.json's twelve-frame fades); the box is 560 by
// 234 (the film's own shape), its right edge on the margin; o.y moves its top (default: centred on the frame's
// middle). inset(ctx, g, T, o) draws the hairline and the label at that strength (the label at full ink strength).
export const INSET = { w: 560, h: Math.round(560 * 804 / 1920), label: 26 };
export function insetAt(T, o = {}) {
  for (const [id, c] of Object.entries(CUE.insets)) if (T >= c.in && T < c.out) {
    const k = fade(T, c.in, c.out, { inF: c.inF, outF: c.outF }).a, w = c.width;
    return { id, k, a: k * c.strength, box: [o.x ?? GRID.right - w, o.y ?? Math.round(GRID.mid - INSET.h / 2), w, INSET.h], label: PAGE.insets[id], scene: c.scene };
  }
  return null;
}
export function inset(ctx, g, T, o = {}) {
  const s = insetAt(T, o); if (!s) return null;
  const [x, y, w, h] = s.box;
  withAlpha(g, s.k * 0.7, () => { g.strokeStyle = C.ink3; g.lineWidth = 1; g.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1); });
  mono(g, s.label, x, y + h + INSET.label, SIZE.small, { colour: C.ink2, alpha: s.k, halo: o.halo ?? 1, haloColour: o.haloColour ?? C.ground });
  return s;
}
// Every box the kit's type and frames take in S12, [x0, y0, x1, y1] in design px, for the app unit to keep its picture
// out of: the caption, the small address under it, the inset and its label, the small address at the foot (all in the
// right-hand column), and the address at reading size with its rule (addressBox: over the delta's sky).
export function pageBoxes(g, o = {}) {
  const cx = o.x ?? CAPTION_AT.x, cy = o.y ?? CAPTION_AT.y, cap = bodoni(g, CAPTION, cx, cy, SIZE.line, { weight: 500, word: 0.02, measure: true });
  const aw = ADDRESS.length * 0.6 * SIZE.small, iy = o.insetY ?? Math.round(GRID.mid - INSET.h / 2), ix = GRID.right - INSET.w;
  return { caption: [cx, cy - 0.76 * SIZE.line, cx + cap.r, cy + 0.24 * SIZE.line], addressUnder: [cx, cy + CAPTION_AT.address - 0.74 * SIZE.small, cx + aw, cy + CAPTION_AT.address + 0.24 * SIZE.small],
    inset: [ix, iy, ix + INSET.w, iy + INSET.h], insetLabel: [ix, iy + INSET.h + INSET.label - 0.74 * SIZE.small, ix + 0.72 * SIZE.small * Math.max(...Object.values(PAGE.insets).map(l => l.length)), iy + INSET.h + INSET.label + 4],
    addressFoot: [GRID.right - aw, GRID.foot - 0.74 * SIZE.small, GRID.right, GRID.foot + 0.24 * SIZE.small], address: addressBox(o) };
}
// THE THIRTEEN OTHER CASES, in plain words (src/type/page.json). caseLabel sets one name small under its river in the
// delta: Hanken 18 in two lines broken by sense, centred on o.x, first baseline o.y (so a column of 130 px holds it);
// it arrives over six frames when events.json brings its river in and stands to the frame the delta is gone.
// o.size = 'name' sets it at Hanken 28 on a 34 px leading: for a delta in two rows of rivers (seven and six), whose
// columns are 240 px wide (the jury called 18 px "very small captions"; thirteen columns cannot hold more).
// o.n: the case, 1 to 13 (**required**). o.alpha: the app unit's own dimming (the others while one is forward).
export const CASE_LEAD = 22;
export const caseForwardAt = T => CUE.cases.forward.find(f => T >= f.t0 - 1e-6 && T < f.t1 - 1e-6)?.n ?? 0;      // the case brought forward at T, or 0
export function caseLabel(ctx, g, T, o = {}) {
  const n = o.n, at = CUE.cases.at[n - 1]; if (!at) throw new Error('type.caseLabel: pass { n }, 1 to 13');
  const f = fade(T, at[0], at[1], { inF: 6, cutOut: true }), a = f.a * (o.alpha ?? 1);
  const px = o.size === 'name' ? SIZE.name : SIZE.small, leadPx = o.size === 'name' ? 34 : CASE_LEAD;
  PAGE_CASES[n - 1].lines.forEach((s, j) => { const m = hanken(g, s, o.x, o.y + j * leadPx + f.rise, px, { align: o.align ?? 'centre', weight: 500, alpha: a, colour: o.colour ?? C.ink, halo: o.halo ?? 0.9, haloColour: o.haloColour ?? C.ground });
    if (o.maxWidth && m.w > o.maxWidth) throw new Error(`type.caseLabel: "${s}" is ${Math.round(m.w)} px wide and the delta leaves ${o.maxWidth}`); });
}
// The case that is forward (three of them, each for the two and a half seconds of its words): its name on one line,
// Hanken 46 in ink, alone. The page's own question for the case stood under it in round 3's first pass (Bodoni 28,
// second ink): eleven to fifteen words on the frame for two seconds, where they ask five; it could not be read, so
// it is not set (o.question = true sets it, in ink, 48 px under the name, for an edit that gives a case four seconds).
// o.x, o.y: left edge and the name's baseline (default: the margin and the foot line); o.maxWidth throws if a line
// is wider. Arrives over six frames, leaves over six.
export function caseForward(ctx, g, T, o = {}) {
  const fw = CUE.cases.forward.find(f => T >= f.t0 - 1e-6 && T < f.t1 - 1e-6); if (!fw) return 0;
  const cse = PAGE_CASES[fw.n - 1], f = fade(T, fw.t0, fw.t1, { inF: 6, outF: 6 }), x = o.x ?? GRID.left, y = o.y ?? (o.question ? GRID.foot - 48 : GRID.foot - 16), halo = o.halo ?? 1, haloColour = o.haloColour ?? C.ground;
  const m = hanken(g, cse.name, x, y, SIZE.lead, { weight: 500, alpha: f.a, halo, haloColour });
  const q = o.question ? bodoni(g, cse.question, x, y + 48, SIZE.name, { colour: C.ink, alpha: f.a, halo, haloColour }) : { r: 0 };
  if (o.maxWidth && Math.max(m.w, q.r) > o.maxWidth) throw new Error(`type.caseForward: case ${fw.n} is ${Math.round(Math.max(m.w, q.r))} px wide and the picture leaves ${o.maxWidth}`);
  return fw.n;
}

/* ================================================================== S13 : the credits, the last card */
// The last card is one column, ranged left on the address's left edge (ADDRESS_AT.x) and ranged right on the margin,
// low on the right, the lantern high on the left: the two credits as one unit (y 430 and 503), under them the fine
// print (the six lines the sample licences ask for, mono 18 on a 24 px leading, y 588 to 708) and, last, the address
// (mono 24, ink, on the foot line). The fine print and the address are the roll's third and fourth items: they follow
// the second credit up through the bottom edge at the roll's rate and come to rest with it, 2.5 s before the type
// leaves; the Salamander clause, the one a licence compels, is in view for seven and a half seconds. A line that
// passes the margin throws.
const LAST = { lead: 24, indent: 2, under: 48 };      // under: from the last line of the fine print to the address
export function attributions(ctx, g, T, o = {}) {
  const c = { ...CUE.attributions, ...o }; if (T < c.in || T >= c.end) return;
  const y = (o.y ?? GRID.foot - LAST.under) - (ATTRIBUTIONS.length - 1) * LAST.lead + rollAt(T).second, x0 = o.x ?? ADDRESS_AT.x;
  const opt = { colour: C.ink3, weight: 400, alpha: typeOutAt(T), halo: o.halo ?? 0.9, haloColour: o.haloColour ?? C.ground };
  ATTRIBUTIONS.forEach((parts, i) => { let x = x0;
    for (const s of parts) { const lower = s === s.toLowerCase() && /[a-z]/.test(s), tr = lower ? 0 : 0.12; if (lower) x += LAST.indent * 0.6 * SIZE.small;
      const m = mono(g, s, x, y + i * LAST.lead, SIZE.small, { ...opt, track: tr }); x = m.x + m.w + tr * SIZE.small;
      if (m.x + m.w > GRID.right + 0.5) throw new Error(`type.attributions: "${s}" ends at x ${Math.round(m.x + m.w)}, past the margin`); } });
}
// The whole of S13's type in one call, for the scene that draws its picture: the address and its rule, the roll,
// the fine print. o.halo, o.haloColour as everywhere.
export function lastCard(ctx, g, T, o = {}) { address(ctx, g, T, o); creditLine(ctx, g, T, o); attributions(ctx, g, T, o); }
