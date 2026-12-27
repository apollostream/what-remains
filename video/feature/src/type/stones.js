// stones.js : the type of the TWO lines of stones (the owner's note D3-5 on draft 3: the bar of 85 is one number and
// two lines, one to walk away and one to buy; one line alone gave the ending away).
// A module of its own, beside the kit, so that only the scenes that show the stones lean on it (the lot, the river,
// the page): src/type/type.js is not touched, and no other scene's frames change key. It sets nothing the kit does
// not: the kit's faces, sizes, inks, halo and fades; T07's own cue; every number from truth/facts.mjs.
//
//   stoneTags(ctx, g, T, o)   T07's cue, on the lot: the two lines and the three ZONES the blue edge can stand in (the
//                             director's ruling: zones, not names for the lines, so that WALK AWAY is not read as a
//                             name for the blue block). One row read across the lot:
//                                 WALK AWAY  85        KEEP LOOKING        85  BUY IT
//                             The figure 85 stands centred on each line. WALK AWAY is outside the left line (where the
//                             edge must fall to), BUY IT outside the right line (where it must climb to), KEEP LOOKING
//                             midway between them. The actions are truth/facts.mjs HYP[].action; KEEP LOOKING is the
//                             page's word for a bar not passed (facts.mjs VERDICT.pill's other value; the type check
//                             reads it there). T07's locked words ENOUGH TO ACT are no longer set here: they are the
//                             page's pill once a bar IS passed, and S12 shows them on the page.
//                             o.x: [the foot of the walk-away line, the foot of the buy line] in the scene's view
//                             (default: lot x 288 and 1632); o.y: the baseline (default 40 above the counter's, which
//                             stands on the kit's foot line at the right, under BUY IT).
//   insetStones(ctx, g, T, o) the hairline and the label of S12's inset of the stones: Type.inset() with the label
//                             LABEL in place of src/type/page.json's, which still says one line.
import * as Type from './type.js';
import { HYP, BAR_PCT } from '../../truth/facts.mjs';

const W = 1920;
/** Where the blue edge must stand for each action to pass the bar, as lot x (the valley's x): 288 and 1632. */
export const LINES = { walk: (100 - BAR_PCT) * W / 100, buy: BAR_PCT * W / 100 };
const actionOf = sound => { const a = [...new Set(HYP.filter((h, i) => (i === 0) === sound).map(h => h.action))]; if (a.length !== 1) throw new Error('type/stones.js: truth/facts.mjs no longer has one action for ' + (sound ? 'the sound car' : 'the three kinds of wrong')); return a[0].toUpperCase(); };
export const WORDS = { keep: 'KEEP LOOKING', walk: actionOf(false), buy: actionOf(true), figure: String(BAR_PCT) };
export const GAP = 12, TAG_Y = Type.GRID.foot - 40;
export const LABEL = 'THE TWO LINES OF STONES';

export function stoneTags(ctx, g, T, o = {}) {
  const c = { ...Type.CUE.stonesTag, ...o }, f = Type.fade(T, c.in, c.out); if (f.a <= 0) return;
  const [xw, xb] = o.x ?? [LINES.walk, LINES.buy], y = (o.y ?? TAG_Y) + f.rise, S = Type.SIZE;
  const word = { colour: Type.C.ink, alpha: f.a, halo: o.halo ?? 0.9, haloColour: o.haloColour }, fig = { ...word, track: -0.02, weight: 500 };
  const hw = Type.mono(g, WORDS.figure, 0, 0, S.lead, { ...fig, measure: true }).w / 2;
  Type.mono(g, WORDS.figure, xw, y, S.lead, { ...fig, align: 'centre' });                          // the bar, on each line
  Type.mono(g, WORDS.figure, xb, y, S.lead, { ...fig, align: 'centre' });
  Type.mono(g, WORDS.walk, xw - hw - GAP, y, S.tag, { ...word, align: 'right' });                  // the zones: outside, between, outside
  Type.mono(g, WORDS.keep, o.cx ?? (xw + xb) / 2, y, S.tag, { ...word, align: 'centre' });
  Type.mono(g, WORDS.buy, xb + hw + GAP, y, S.tag, word);
}

// The verdict (T18's cue): the kit sets the one figure, 89, beside the walk-away line. In the low view both lines are
// small dark stones among the lights, so the line that has been reached is named as it was on the lot: the action
// beside the 89. Nothing is set at the buy line (the director's ruling on D3-5: the verdict frame carries one figure).
// o.x: [the 89's left edge]; o.y: the baseline.
export function verdictTags(ctx, g, T, o = {}) {
  const c = { ...Type.CUE.verdict, ...o }, f = Type.fade(T, c.in, c.out, { inF: 6 }); if (f.a <= 0) return;
  const S = Type.SIZE, y = o.y ?? Type.GRID.foot, gap = 0.75 * S.tag, word = { alpha: f.a, halo: o.halo ?? 0.9, haloColour: o.haloColour };
  const n = Type.mono(g, '00', o.x[0], y, S.line, { track: -0.02, weight: 500, measure: true });
  Type.mono(g, WORDS.walk, n.x + n.w + gap, y, S.tag, { ...word, colour: Type.C.ink });
}

export function insetStones(ctx, g, T, o = {}) {
  const s = Type.insetAt(T, o); if (!s) return null;
  const [x, y, w, h] = s.box;
  if (s.k > 0) { g.save(); g.globalAlpha *= Math.min(1, s.k * 0.7); g.strokeStyle = Type.C.ink3; g.lineWidth = 1; g.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1); g.restore(); }
  Type.mono(g, LABEL, x, y + h + Type.INSET.label, Type.SIZE.small, { colour: Type.C.ink2, alpha: s.k, halo: o.halo ?? 1, haloColour: o.haloColour ?? Type.C.ground });
  return { ...s, label: LABEL };
}
