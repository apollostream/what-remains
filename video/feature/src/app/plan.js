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
  thread: [fr(pic('page-stop-mechanic').t0 + 0.5), fr(pic('page-stop-mechanic').t0 + 3.0)],      // the app unit's: the third clue is counted as it is said
  foot: iv('page-foot-held'), slide: iv('page-slides-away'),
  forward: ['case-forward-01', 'case-forward-03', 'case-forward-09'].map(id => ({ n: pic(id).case, t0: fr(pic(id).t0), t1: fr(pic(id).t1) })),
  cases: Array.from({ length: 13 }, (_, i) => fr(pic('case-' + String(i + 1).padStart(2, '0')).t0)),
  headings: ['heading-1', 'heading-2', 'heading-3'].map(iv),
  address: iv('address-grows'), fall: iv('delta-falls-back'),
};
// crop: [u, v, w, h] of the story's frame (default: all of it). gain: the app unit's lift for a frame shown small.
// The source of each inset, in the story's own time. shot: the id under which its unit registers the picture in
// src/timeline.d (the scene, its clock and its night grade are read from there, so the inset is the film's frame);
// at(T): the FILM time of the story shown at film time T of the inset.
const I = id => pic(id), amber = pic('group-lights-amber'), stones = pic('stones-laid'), slide = pic('card-slides-again'), n89 = pic('eighty-nine');
export const INSETS = {
  'inset-lot':         { file: 'lot',   shot: 'S04-hundred', at: T => amber.t1 + 0.25 + (T - I('inset-lot').t0) },
  'inset-tag':         { file: 'bookB', shot: 'S05-tag',     at: (T, s) => s.start + (T - I('inset-tag').t0) },
  'inset-folder':      { file: 'bookB', shot: 'S07-folder',  at: (T, s) => s.start + (T - I('inset-folder').t0) },
  'inset-card':        { file: 'bookB', shot: 'S08-card',    at: T => slide.t0 + (T - (I('inset-card').t0 + 0.5)) },       // the slide begins half a second into the inset (the editor's 610.88)
  'inset-stones':      { file: 'lot',   shot: 'S04-hundred', crop: [0.0, 0.3, 0.5, 0.5], gain: 1.4,      // the left half of the lot, where the stones are, twice as large
                          at: T => stones.t0 + (T - I('inset-stones').t0) * (stones.t1 - stones.t0) / (I('inset-stones').t1 - I('inset-stones').t0 - 0.75) },   // laid whole 0.75 s before it goes
  'inset-white-river': { scene: 'river', warm: true,         at: T => n89.t0 - 1 + (T - I('inset-white-river').t0) },      // the river's local time is film time
};
// The river that comes out of the pool: S09's hold, white water and the blue thread (the river's local time is film time).
const hold = EV.shots.find(s => s.id === 'S09.6'); if (!hold) throw new Error('app/plan: src/events.json has no shot S09.6');
export const riverTime = T => hold.t0 + 1.5 + (T - fr(pic('river-returns').t0));
// The lamp's pool carried over from S11: the kerb team's night, whose local time 0 is the frame after Shot K's last.
const k4 = EV.shot_k.find(k => k.use === 4);
export const poolTime = T => T - k4.t1;

/* ---- the rostrum camera over the page. K: film px to one CSS px of the page. y0: the document's CSS y on the frame's top row.
   The page's column (CSS x 20 to 780) always stands on the film's left margin, x 96. */
export const LEFT = 96, KC = 1.4474;                        // close: the column is 1100 film px, the body type 23 px
export function framings(app) {
  const gate = k => app.strata.y + app.G.yw[k], H = 804 / KC;
  const land = { K: KC, y0: app.strata.y + app.G.top + 10 };                        // the river's head just above the frame: banks from top to bottom
  const top = { K: 1.2, y0: Math.round(app.ask.y + 24) };                           // the question, the bar, the head of the river: the whole top of the page
  const stop = k => ({ K: KC, y0: Math.round(gate(k) - 175) });                     // a gate 253 px down the frame, its card beside it, the card before it out of the top
  const foot = { K: KC, y0: Math.round(app.decide.y + app.decide.h + 20 - H) };     // the decision box stands on the foot
  return { land, top, stops: [0, 1, 2].map(stop), foot };
}
const mixF = (a, b, u) => ({ K: a.K + (b.K - a.K) * u, y0: a.y0 + (b.y0 - a.y0) * u });
// The camera at film time T. glide: the engine's easing for camera moves.
export function cameraAt(F, Tm, glide) {
  const seg = [[T.draws[0], T.draws[1], F.land, F.top], [T.moves[0][0], T.moves[0][1], F.top, F.stops[0]], [T.moves[1][0], T.moves[1][1], F.stops[0], F.stops[1]],
               [T.moves[2][0], T.moves[2][1], F.stops[1], F.stops[2]], [T.moves[3][0], T.moves[3][1], F.stops[2], F.foot]];
  let c = F.land;
  for (const [t0, t1, a, b] of seg) { if (Tm < t0) break; c = Tm >= t1 ? b : mixF(a, b, glide((Tm - t0) / (t1 - t0), 1)); }
  return c;
}
// The page's animation clocks at film time T: clue k is being counted (0 to 1, linear, as the page runs it).
export const animAt = Tm => [T.pinch, T.widen, T.thread].map(([a, b]) => Math.min(1, Math.max(0, (Tm - a) / (b - a))));
