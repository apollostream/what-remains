// plan.js : the app sequence's clock and camera. Every time is read from src/events.json (the editor's final lock;
// src/edit/EDIT_NOTES.md "The page: shot list"); every place on the page from out/page/app/app.json (the capture).
// What is the app unit's own is said where it is set: the framings, the lengths of its own fades.
import EV from '../events.json' with { type: 'json' };
const FPS = 24, fr = t => Math.round(t * FPS) / FPS;
const pic = id => { const e = EV.picture.find(p => p.id === id); if (!e) throw new Error(`app/plan: src/events.json has no picture event ${id}`); return e; };
const seq = id => { const e = EV.sequences.find(p => p.id === id); if (!e) throw new Error(`app/plan: src/events.json has no sequence ${id}`); return e; };
const iv = id => { const e = pic(id); return [fr(e.t0), fr(e.t1)]; };
export const PIC = pic;

export const T = {
  start: fr(seq('S12').t0), end: fr(seq('S12').t1),
  river: iv('river-returns'),                       // the last river of S09 comes out of the lamp's pool
  rise: iv('river-becomes-page'),                   // the camera rises; the river flattens onto the page's river
  draws: iv('page-draws-in'),                       // the rest of the page draws in around its river
  top: iv('page-top-held'),
  moves: ['page-move-1', 'page-move-2', 'page-move-3', 'page-move-4'].map(iv),
  stops: ['page-stop-price', 'page-stop-folder', 'page-stop-mechanic'].map(iv),
  pinch: iv('page-pinch'), widen: iv('page-widen'),
  // the app unit's: each count ENDS on the number the narrator says (dailies: the picture's numbers came a second late):
  // thirty by 600.0, forty-six by 606.6, the thread at 11 by 612.0. The editor's page-pinch and page-widen say on which words.
  count: [[fr(pic('page-pinch').t0 - 0.75), fr(pic('page-pinch').t0 + 1.35)], [fr(pic('page-widen').t0 - 0.55), fr(pic('page-widen').t0 + 1.55)], [fr(pic('page-stop-mechanic').t0 + 0.2), fr(pic('page-stop-mechanic').t0 + 2.0)]],
  foot: iv('page-foot-held'), slide: iv('page-slides-away'),
  forward: ['case-forward-01', 'case-forward-03', 'case-forward-09'].map(id => ({ n: pic(id).case, t0: fr(pic(id).t0), t1: fr(pic(id).t1) })),
  cases: Array.from({ length: 13 }, (_, i) => fr(pic('case-' + String(i + 1).padStart(2, '0')).t0)),
  headings: ['heading-1', 'heading-2', 'heading-3'].map(iv),
  headingText: ['heading-1', 'heading-2', 'heading-3'].map(id => pic(id).heading),
  address: iv('address-grows'), fall: iv('delta-falls-back'),
};
// crop: [u, v, w, h] of the story's frame (default: all of it). gain: the app unit's lift for a frame shown small.
// The source of each inset, in the story's own time. shot: the id under which its unit registers the picture in
// src/timeline.d (the scene, its clock and its night grade are read from there, so the inset is the film's frame);
// at(T): the FILM time of the story shown at film time T of the inset.
const I = id => pic(id), amber = pic('group-lights-amber'), stones = pic('stones-laid'), slide = pic('card-slides-again'), n89 = pic('eighty-nine');
// night: the book's objects are shown between their two tellings: the first telling's paint, most of the way to the lamp's night
// (at the full night of S05 to S08 they are grey on grey at this size and could not be told apart: dailies). The app unit's choice.
export const INSETS = {
  'inset-lot':         { file: 'lot',   shot: 'S04-hundred', at: T => amber.t1 + 0.25 + (T - I('inset-lot').t0) },
  'inset-tag':         { file: 'bookB', shot: 'S05-tag',     night: 0.5, crop: [0.13, 0.06, 0.5, 0.5], at: (T, s) => s.start + 1.0 + 0.5 * (T - I('inset-tag').t0) },
  'inset-folder':      { file: 'bookB', shot: 'S07-folder',  night: 0.5, crop: [0.36, 0.36, 0.62, 0.62], at: (T, s) => s.start + 3.6 + 0.5 * (T - I('inset-folder').t0) },      // open on the bonnet
  'inset-card':        { file: 'bookB', shot: 'S08-card',    night: 0.5, crop: [0.06, 0.2, 0.76, 0.76], at: T => slide.t0 + (T - (I('inset-card').t0 + 0.5)) },       // the slide begins half a second into the inset (the editor's 610.88)
  'inset-stones':      { file: 'lot',   shot: 'S04-hundred', crop: [0.1, 0.2, 0.8, 0.8],           // the lot from one line of stones to the other (D3-5: two lines, 288 and 1632 of 1920, a street's width outside each), as they are laid
                          at: T => stones.t0 + (T - I('inset-stones').t0) * (stones.t1 - stones.t0) / (I('inset-stones').t1 - I('inset-stones').t0 - 0.9) },   // laid whole 0.9 s before it goes
  'inset-white-river': { scene: 'river', warm: true, crop: [0.1, 0.22, 0.78, 0.78], at: T => n89.t0 - 1 + (T - I('inset-white-river').t0) },      // the river's local time is film time
};
// The river that comes out of the pool: S09's hold, white water and the blue thread (the river's local time is film time).
const hold = EV.shots.find(s => s.id === 'S09.6'); if (!hold) throw new Error('app/plan: src/events.json has no shot S09.6');
export const riverTime = T => hold.t0 + 1.5 + (T - fr(pic('river-returns').t0));
// The lamp's pool carried over from S11: the kerb team's night, whose local time 0 is the frame after Shot K's last.
const k4 = EV.shot_k.find(k => k.use === 4);
export const poolTime = T => T - k4.t1;

/* ---- the rostrum camera over the page. K: film px to one CSS px of the page. y0: the document's CSS y on the frame's top row.
   The page's column (CSS x 20 to 780) always stands on the film's left margin, x 96.
   NOTHING SCROLLS (the owner: "it scrolls by too fast"; dailies: every move was a comb of copies). There are three framings and the
   camera never travels between them: one dissolves into the next. The top and the gates are at ONE scale, so the river stands on the
   same film px in both and is the thing that does not change through the dissolve. All three clues are in ONE frame (the gates): the
   page's three pinches are seen together for eighteen seconds, as the film's three gorges were one valley (ruling 47); what moves from
   clue to clue is the light. The foot is the decision box alone, enlarged (2 film px to a CSS px: the plate's own pixels). */
export const LEFT = 96, KC = 1.14;
export function framings(app) {
  const g = app.G, s = app.strata.y;
  const gates = { K: KC, y0: Math.round(app.cards[1].y) };                           // from the first clue's card to under the third gate
  if ((s + g.yw[2] + g.z[2] - gates.y0) * KC > 802 || (s + g.yw[0] - g.z[0] - gates.y0) * KC < 2) throw new Error('app/plan: the three gates of the page no longer fit one frame');
  const top = { K: KC, y0: Math.round(app.ask.y + 22) };                             // the question, the bar, its key, the head of the river
  const foot = { K: 2.0, y0: Math.round(app.decide.y - 17) };    // the decision box, its head just under the frame's top (the paragraph over it is out of the frame)
  return { gates, top, foot };
}
// The app unit's own cuts inside the editor's windows: each is a dissolve of one second (nothing has to be read in it).
const mid = ([a, b]) => [fr((a + b) / 2 - 0.5), fr((a + b) / 2 + 0.5)];
export const X = {
  toTop: [fr(T.draws[1] + 0.1), fr(T.draws[1] + 1.1)],        // the gates, as the river landed on them, give way to the top (before "Here's our afternoon on it")
  toGates: mid(T.moves[0]),                                    // the editor's first move
  toFoot: mid(T.moves[3]),                                     // the editor's fourth
  out: [T.slide[0], fr(T.slide[0] + 0.7)],                     // the lamp goes off the page: it does not slide (dailies: the rivers arrived over it)
};
const sm = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, sp = (t, [a, b]) => (t - a) / (b - a);
// The view at film time T: { a: the framing under, b: the framing coming in (or null), w: how far in it is }
export function viewAt(F, Tm) {
  if (Tm < X.toTop[1]) return { a: F.gates, b: Tm > X.toTop[0] ? F.top : null, w: sm(sp(Tm, X.toTop)), ia: 'land', ib: 'top' };
  if (Tm < X.toGates[1]) return { a: F.top, b: Tm > X.toGates[0] ? F.gates : null, w: sm(sp(Tm, X.toGates)), ia: 'top', ib: 'gates' };
  if (Tm < X.toFoot[1]) return { a: F.gates, b: Tm > X.toFoot[0] ? F.foot : null, w: sm(sp(Tm, X.toFoot)), ia: 'gates', ib: 'foot' };
  return { a: F.foot, b: null, w: 0, ia: 'foot', ib: null };
}
// The page's animation clocks at film time T: clue k is being counted (0 to 1, linear, as the page runs it). As the river lands the
// afternoon is whole on it (three gorges); once the top is all there is to see the clues are taken off, out of the frame, to be added
// one at a time.
export const animAt = Tm => Tm < X.toTop[1] ? [1, 1, 1] : T.count.map(([a, b]) => Math.min(1, Math.max(0, (Tm - a) / (b - a))));
// Which clue the light is on at T, as a place between them: 0, 1, 2 (it glides in the editor's second and third moves).
export const lampAt = Tm => sm(sp(Tm, T.moves[1])) + sm(sp(Tm, T.moves[2]));
// The thirteen arrive once the lamp is off the used-car page (dailies: they arrived on top of it), in the editor's order and
// at four tenths of the editor's spacing, so that the delta stands whole when the first case is brought forward.
export const caseIn = i => fr(X.out[1] + 0.05 + (T.cases[i] - T.cases[0]) * 0.4), CASE_FLOW = 0.7;
