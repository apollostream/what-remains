// cr_figure.js : S12 shot 3, the silent figure. The whole course seen from straight above, as a drawing in ink on
// the ground: the lot at the top, three gates, the stones, the foot. The path of the blue edge is drawn down it as
// one ink line (x 1056, 567, 885, 217). Then the gates change places (the door first, then the paper, then the
// price): the three lines slide, each with its mark, and their openings are cut again. A second line is drawn in
// grey (x 1056, 297, 519, 217). A different path; the two lines meet, and the meeting stands for a second.
// No figure is set. The one line of type is the assumption (Type.assumption).
//
// Every x is the film's: the valley is the frame width. The lot's dots are the hundred lamps in their twenty columns.
// Each line is a staircase of the script's own numbers: it drops straight through a gate at the x it arrives with
// and levels to the next x of PATHS below it. The openings have the film's widths (GATES[k].px of truth/lights.mjs
// in the order told; the same rule, arriving strand times likelihood, for the other order). WHERE an opening lies
// inside its strand is a convention, not a figure of the script, and this drawing has its own, for the two strands
// that share the edge it is about: the blue opening lies against the blue edge and the orange one against it from
// the other side, so that the edge passes through open water. Green and amber are centred in their strands, as
// truth/lights.mjs has them. So the grey line comes within 9 px of the stones after the mechanic (0.49 points short,
// appendix A4) and does not cross them before the foot.
// A drawing has no light in it, so it is made on the type layer: ink lands as ink, hairlines stay hairlines.
import * as Type from '../type/type.js';
import { L as LIKELIHOOD, CARS } from '../../truth/facts.mjs';
import { FRAME, LOT, GATES, PATHS, STONES } from '../../truth/lights.mjs';
export const id = 'cr_figure';
export const START = Type.CUE.assumption.in;                     // 566.0
export const duration = Type.CUE.assumption.out - START;         // three bars, 7.5 s
const W = FRAME.W, F = 1 / 24;
// The clock of the drawing, local seconds. Its three parts are events.json's (figure-told, figure-gates-swap,
// figure-other); inside each the drawing keeps its own lengths: the ink line is drawn in the told part with a fifth
// of a second of plan before it and after it; the gates slide when the swap begins and their openings are cut again
// before it ends; the grey line is drawn in the first second of the last part, so the two lines meet a second and a
// half before the cut and the ring stands 36 frames. The marks do not travel: each goes out on the frame its gate
// starts to move and is back, at the gate's new place, on the frame it lands, so no mark ever crosses a line.
const PART = ['figure-told', 'figure-gates-swap', 'figure-other'].map(id => { const e = Type.pictureEvent(id); return [e.t0 - START, e.t1 - START]; });
export const WHEN = { ink: [PART[0][0] + 0.2, PART[0][1] - 0.2], swap: PART[1][0], slide: 30 * F, stagger: 6 * F, recut: [PART[1][0] + 1.35, PART[1][0] + 1.9], grey: [PART[2][0], PART[2][0] + 1.0] };
if (WHEN.recut[1] > PART[1][1] || WHEN.grey[1] > PART[2][1] - 0.9) throw new Error('cr_figure: events.json no longer leaves the drawing its time; look at the figure again');
// the page of the drawing, y down
const Y = { top: 44, lot: 58, lotRow: 17, gate: [246, 396, 546], foot: 694, straight: 14, level: 78 };      // under a gate: 14 px straight, 78 px to level, then straight water to the next
const TOLD = PATHS.told, OTHER = PATHS.other;
if (TOLD.x.join() !== '1056,567,885,217' || OTHER.x.join() !== '1056,297,519,217') throw new Error('cr_figure: the paths have changed in truth/lights.mjs; look at the figure again');

// the openings of the gate for clue k when it stands j-th in an order: [x0, width] for blue, orange, green, amber
function openings(k, j, P) {
  const share = P.stages[j].share, edge = P.x[j], w = share.map(p => p * W), told = P === TOLD;
  const o = told ? GATES[k].px : w.map((v, i) => Math.round(v * LIKELIHOOD[k][i]));          // the film's own widths, to the pixel
  let x = 0; const left = w.map(v => { const a = x; x += v; return a; });
  return o.map((ow, i) => i === 0 ? [edge - ow, ow] : i === 1 ? [edge, ow] : [told ? GATES[k].x0[i] : Math.round(left[i] + (w[i] - ow) / 2), ow]);
}
const GATE = [0, 1, 2].map(k => ({ k, a: openings(k, k, TOLD), b: openings(k, OTHER.order.indexOf(k), OTHER), ya: Y.gate[k], yb: Y.gate[OTHER.order.indexOf(k)] }));
// the blue edge down the drawing for one order: [y, x] knots joined by eased runs, straight between
function path(xs) {
  const pts = [[Y.top, xs[0]]];
  Y.gate.forEach((yg, j) => pts.push([yg + Y.straight, xs[j]], [yg + Y.straight + Y.level, xs[j + 1]]));
  pts.push([Y.foot, xs[3]]);
  return pts;
}
const PATH = { told: path(TOLD.x), other: path(OTHER.x) };
const smooth = u => u * u * (3 - 2 * u);
function xAt(pts, y) {
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [y0, x0] = pts[i - 1], [y1, x1] = pts[i]; return x0 + (x1 - x0) * smooth((y - y0) / (y1 - y0)); }
  return pts[pts.length - 1][1];
}
// the length of a path, so that the pen moves at one speed along the line and not down the page
function measure(pts) { const ys = [], ss = []; let s = 0, px = pts[0][1], py = pts[0][0];
  for (let y = pts[0][0]; y <= Y.foot + 1e-6; y += 0.5) { const x = xAt(pts, y); s += Math.hypot(x - px, y - py); px = x; py = y; ys.push(y); ss.push(s); }
  return { ys, ss, len: s }; }
const LEN = { told: measure(PATH.told), other: measure(PATH.other) };
const yAtLength = (m, s) => { let a = 0, b = m.ss.length - 1; while (a < b) { const c = (a + b) >> 1; if (m.ss[c] < s) a = c + 1; else b = c; } return m.ys[a]; };

let flat, ground;
export function init(ctx) { ground = ctx.sceneFor(Type.C.ground); flat = ctx.shader(`uniform vec3 uC; void main(){ o = vec4(uC, 1.0); }`); }
export function draw(ctx) { ctx.pass(flat, { uC: ground }); }

function stroke(g, pts, yTo, colour, width) {
  g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  const y0 = pts[0][0]; g.moveTo(xAt(pts, y0), y0);
  for (let y = y0 + 1; y < yTo; y += 1) g.lineTo(xAt(pts, y), y);
  g.lineTo(xAt(pts, yTo), yTo); g.stroke();
}
// the three clues as marks, so that a gate can be known when it has moved: a price tag, a sheet of the folder, a
// door with its slit. Each is drawn in a box 40 px high whose foot is at (x, y), in ink.
function mark(g, k, x, y, colour) {
  g.save(); g.translate(x, y); g.strokeStyle = colour; g.fillStyle = colour; g.lineWidth = 1.8; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
  if (k === 0) { g.moveTo(1, -16); g.lineTo(13, -29); g.lineTo(40, -29); g.lineTo(40, -3); g.lineTo(13, -3); g.closePath(); g.stroke(); g.beginPath(); g.arc(13.5, -16, 2.6, 0, 6.2832); g.fill(); }
  else if (k === 1) { g.moveTo(4, -40); g.lineTo(24, -40); g.lineTo(34, -30); g.lineTo(34, -1); g.lineTo(4, -1); g.closePath(); g.moveTo(24, -40); g.lineTo(24, -30); g.lineTo(34, -30); g.stroke();
    g.beginPath(); g.moveTo(11, -20); g.lineTo(27, -20); g.moveTo(11, -12); g.lineTo(27, -12); g.stroke(); }
  else { g.rect(6, -40, 28, 39); g.stroke(); g.beginPath(); g.lineWidth = 2.6; g.moveTo(20, -29); g.lineTo(20, -12); g.stroke(); }
  g.restore();
}

export function type(ctx, g, t) {
  const { span, settle, glide } = ctx.ease, T = START + t, C = Type.C;
  // 1. the ground plan arrives in the first half second: the lot, the stones, the foot
  const aLot = settle(span(t, 0, 0.5));
  g.save();
  for (let i = 0; i < CARS; i++) {                                  // a hundred lamps; the sound ones are filled
    const c = i % LOT.cols, r = Math.floor(i / LOT.cols), x = (c + 0.5) * LOT.cellW, y = Y.lot + r * Y.lotRow, a = aLot * settle(span(t, 0.012 * c, 0.3));
    if (a <= 0) continue;
    g.globalAlpha = a * (LOT.kindOfCol[c] === 0 ? 0.95 : 0.8); g.beginPath(); g.arc(x, y, 2.6, 0, 6.2832);
    if (LOT.kindOfCol[c] === 0) { g.fillStyle = C.ink; g.fill(); } else { g.strokeStyle = C.ink2; g.lineWidth = 1.2; g.stroke(); }
  }
  const yStones0 = Y.lot + 5 * Y.lotRow + 4, aSt = settle(span(t, 0.2, 0.6));          // the stones: the bar, a dotted rule down the course
  g.fillStyle = C.stones; g.globalAlpha = 0.75 * aSt;
  for (let y = yStones0; y <= yStones0 + (Y.foot - yStones0) * aSt; y += 12) g.fillRect(STONES.x - 1, y, 2, 4);
  g.globalAlpha = aSt; g.fillStyle = C.ink2; g.fillRect(0, Y.foot, W * settle(span(t, 0.25, 0.7)), 1);      // the foot

  // 2. the gates. Each is drawn from the blue bank. In the second bar they change places: the door's line goes up
  // and the price's comes down, each whole, with its openings and its mark, one after the other, across the paper's
  // line, which keeps its place. When they have landed the openings of all three are cut again, as that order cuts them.
  const recut = glide(span(t, WHEN.recut[0], WHEN.recut[1] - WHEN.recut[0]));
  GATE.forEach((G, n) => {
    const first = G.yb < G.ya, go = glide(span(t, WHEN.swap + (first ? 0 : WHEN.stagger), WHEN.slide));      // the door first
    const y = Math.round(G.ya + (G.yb - G.ya) * go) + 0.5, grow = settle(span(t, 0.1 + 0.12 * n, 0.55)) * W;
    const open = G.a.map(([x0, w], i) => [x0 + (G.b[i][0] - x0) * recut, w + (G.b[i][1] - w) * recut]);
    g.strokeStyle = C.ink2; g.lineWidth = 1.5; g.lineCap = 'butt'; g.globalAlpha = 1; g.beginPath();
    let x = 0;
    open.forEach(([x0, w], i) => {
      if (x < Math.min(x0, grow)) { g.moveTo(x, y); g.lineTo(Math.min(x0, grow), y); }
      const joined = i === 1 && Math.abs(x0 - x) < 0.5;                                              // blue and orange make one opening: no jamb between them
      for (const jx of joined ? [x0 + w] : [x0, x0 + w]) if (jx < grow && !(i === 0 && jx === x0 + w)) { g.moveTo(jx, y - 5); g.lineTo(jx, y + 5); }
      x = x0 + w; });
    if (x < grow) { g.moveTo(x, y); g.lineTo(grow, y); }
    g.stroke();
    const moving = G.yb !== G.ya && go > 0 && go < 1;                                                         // a cut out and a cut in: the mark is never seen in motion
    if (!moving) { g.globalAlpha = settle(span(t, 0.3 + 0.12 * n, 0.4)); mark(g, G.k, Type.GRID.left, y - 10.5, C.ink); }
  });
  g.globalAlpha = 1;

  // 3. the two lines. Grey under ink: where they are the same line (the lot to the first gate, and the last reach) ink covers it.
  const pen = (m, [t0, t1]) => yAtLength(m, m.len * span(t, t0, t1 - t0));
  const y2 = pen(LEN.other, WHEN.grey), y1 = pen(LEN.told, WHEN.ink);
  if (t >= WHEN.grey[0]) stroke(g, PATH.other, y2, C.ink3script, 3.5);
  if (t >= WHEN.ink[0]) stroke(g, PATH.told, y1, C.ink, 3.5);
  const head = (pts, y, colour, on) => { if (!on) return; g.fillStyle = colour; g.beginPath(); g.arc(xAt(pts, y), y, 5, 0, 6.2832); g.fill(); };
  head(PATH.other, y2, C.ink3script, t >= WHEN.grey[0] && y2 < Y.foot - 0.5);
  head(PATH.told, y1, C.ink, t >= WHEN.ink[0]);                    // the ink line ends in a point on the foot; the grey line ends in it
  if (t >= WHEN.grey[1]) {                                         // they meet: one ring opens round the point and stands
    const u = settle(span(t, WHEN.grey[1], 0.5)); g.strokeStyle = C.ink; g.lineWidth = 2; g.globalAlpha = 1;
    g.beginPath(); g.arc(TOLD.x[3], Y.foot, 5 + 23 * u, 0, 6.2832); g.stroke();
  }
  g.restore();
  Type.assumption(ctx, g, T, { halo: 0 });
}
