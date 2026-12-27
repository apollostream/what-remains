// stones.js : the type of the TWO lines of stones (the owner's note D3-5 on draft 3: the bar of 85 is one number and
// two lines, one to walk away and one to buy; one line alone gave the ending away).
// A module of its own, beside the kit, so that only the scenes that show the stones lean on it (the lot, the river,
// the page): src/type/type.js is not touched, and no other scene's frames change key. It sets nothing the kit does
// not: the kit's faces, sizes, inks, halo and fades; T07's own cue; every number from truth/facts.mjs.
//
//   stoneTags(ctx, g, T, o)   T07, at the feet of the two lines, as one row read across the lot:
//                                 85 WALK AWAY        ENOUGH TO ACT        BUY IT 85
//                             Each figure stands 16 px inside its own line (the kit's gap); the action beside it is the
//                             page's own word for it (truth/facts.mjs HYP[].action, in capitals: the page's decision
//                             box prints the same two). T07's words stand once, midway, because they are said of both.
//                             o.x: [the foot of the walk-away line, the foot of the buy line] in the scene's view
//                             (default: lot x 288 and 1632); o.y: the baseline (default 40 above the counter's, which
//                             stands on the kit's foot line at the right: the buy line's tag would run into it).
//   insetStones(ctx, g, T, o) the hairline and the label of S12's inset of the stones: Type.inset() with the label
//                             LABEL in place of src/type/page.json's, which still says one line.
import * as Type from './type.js';
import { HYP, BAR_PCT } from '../../truth/facts.mjs';

const W = 1920;
/** Where the blue edge must stand for each action to pass the bar, as lot x (the valley's x): 288 and 1632. */
export const LINES = { walk: (100 - BAR_PCT) * W / 100, buy: BAR_PCT * W / 100 };
const actionOf = sound => { const a = [...new Set(HYP.filter((h, i) => (i === 0) === sound).map(h => h.action))]; if (a.length !== 1) throw new Error('type/stones.js: truth/facts.mjs no longer has one action for ' + (sound ? 'the sound car' : 'the three kinds of wrong')); return a[0].toUpperCase(); };
export const WORDS = { head: 'ENOUGH TO ACT', walk: actionOf(false), buy: actionOf(true), figure: String(BAR_PCT) };
export const GAP = 16, TAG_Y = Type.GRID.foot - 40;
export const LABEL = 'THE TWO LINES OF STONES';

export function stoneTags(ctx, g, T, o = {}) {
  const c = { ...Type.CUE.stonesTag, ...o }, f = Type.fade(T, c.in, c.out); if (f.a <= 0) return;
  const [xw, xb] = o.x ?? [LINES.walk, LINES.buy], y = (o.y ?? TAG_Y) + f.rise, S = Type.SIZE, gap = 0.75 * S.tag;
  const word = { colour: Type.C.ink, alpha: f.a, halo: o.halo ?? 0.9, haloColour: o.haloColour }, fig = { ...word, track: -0.02, weight: 500 };
  const a = Type.mono(g, WORDS.figure, xw + GAP, y, S.lead, fig);                                  // the walk-away line: figure, then its action, reading inward
  Type.mono(g, WORDS.walk, a.x + a.w + gap, y, S.tag, word);
  const b = Type.mono(g, WORDS.figure, xb - GAP, y, S.lead, { ...fig, align: 'right' });           // the buy line: the same, mirrored
  Type.mono(g, WORDS.buy, b.x - gap, y, S.tag, { ...word, align: 'right' });
  Type.mono(g, WORDS.head, o.cx ?? (xw + xb) / 2, y, S.tag, { ...word, align: 'centre' });         // said of both: once, midway
}

// The verdict (T18's cue): the kit sets the one figure, 89, beside the walk-away line. In the low view both lines are
// small dark stones among the lights, so their names are set at their feet as they were on the lot: the action beside
// the 89 it has reached, and across the water BUY IT 85 in the second ink, where the blue edge would have had to come.
// No figure is added: 85 is the bar itself. o.x: [the 89's left edge, the foot of the buy line]; o.y: the baseline.
export function verdictTags(ctx, g, T, o = {}) {
  const c = { ...Type.CUE.verdict, ...o }, f = Type.fade(T, c.in, c.out, { inF: 6 }); if (f.a <= 0) return;
  const S = Type.SIZE, y = o.y ?? Type.GRID.foot, gap = 0.75 * S.tag, word = { alpha: f.a, halo: o.halo ?? 0.9, haloColour: o.haloColour };
  const n = Type.mono(g, '00', o.x[0], y, S.line, { track: -0.02, weight: 500, measure: true });
  Type.mono(g, WORDS.walk, n.x + n.w + gap, y, S.tag, { ...word, colour: Type.C.ink });
  const b = Type.mono(g, WORDS.figure, o.x[1] - GAP, y, S.lead, { ...word, colour: Type.C.ink2, track: -0.02, weight: 500, align: 'right' });
  Type.mono(g, WORDS.buy, b.x - gap, y, S.tag, { ...word, colour: Type.C.ink2, align: 'right' });
}

export function insetStones(ctx, g, T, o = {}) {
  const s = Type.insetAt(T, o); if (!s) return null;
  const [x, y, w, h] = s.box;
  if (s.k > 0) { g.save(); g.globalAlpha *= Math.min(1, s.k * 0.7); g.strokeStyle = Type.C.ink3; g.lineWidth = 1; g.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1); g.restore(); }
  Type.mono(g, LABEL, x, y + h + Type.INSET.label, Type.SIZE.small, { colour: Type.C.ink2, alpha: s.k, halo: o.halo ?? 1, haloColour: o.haloColour ?? Type.C.ground });
  return { ...s, label: LABEL };
}
