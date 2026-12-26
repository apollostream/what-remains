// state.js : the river world as a pure function of film time. S04 to S09: the lot, the strike, the pull-back,
// the run, three levellings, two gates, the dark, the one exposure change, the verdict.
//
//   const river = makeRiver(events);             events = src/events.json (the only clock)
//   const st = river.state(t);                   scalars: camera, exposure, strand boundaries, gates, counter ...
//   river.lights(t, out);                        every light: out[i*8 ..] = X, Y, level, tint, white, poolX, poolY, stopped
//
// Coordinates are VALLEY pixels: X across the valley, 0 at the blue bank, 1920 at the amber bank (the frame
// width: width is share); Y downstream. The lot is Y 0 to 804. Overhead, one valley pixel is one design pixel.
// Every count, width and brightness comes from truth/lights.mjs. Nothing here is random: seeded values only.
//
// How the water is staged (the choices that are this module's and not the script's):
//   * The lit lights travel as one PACK, LP pixels long, which the overhead camera frames whole, so the light
//     in the frame is the count of lit worlds and nothing else (rule 4). The lot is 804 long; the pack closes
//     up to LP = 640 as it runs, which leaves 164 px of dark water ahead of it for a gate to stand in.
//   * A gate is fixed in the valley. The pack is carried through it during the script's contact interval. A
//     light that does not pass stops against the upstream face, on paper or steel (never in an opening), and
//     goes to an ember over 8 frames. A light that passes is funnelled to gateX() from the truth module.
//   * Levelling moves every lit light from its arriving place to levelX() by one eased parameter, so the
//     strands stay evenly filled while their boundaries walk. The same parameter moves the boundaries.
import { HYP, ENTROPY } from '../../truth/facts.mjs';
import { FRAME, LOT, LAMPS, LIGHTS, LIT, COUNT, STRAND_X, STRAND_PX, GATES, STONES, EXPOSURE, levelX, gateX, lotXY, u as seeded, QUARTER_LAMP, YOU_LAMP, counterText } from '../../truth/lights.mjs';
import { span, settle, strike, glide, release } from '../engine/ease.js';

export const LP = 640;                              // length of the pack of lit lights, valley px
export const ROOM = FRAME.H - LP;                   // dark water ahead of the pack, where a gate stands
// The decision light is its own emitter (director's ruling 3), brighter than the hue it replaces. DECISION_GAIN is
// set so that the white water and the blue thread together hold TWICE the lot's light (one stop) and no more; the
// bloom at 422.5 lifts the white by BLOOM_PEAK for under two seconds and lets it go. These two are staging, not
// facts about the car: they belong in truth/lights.mjs once the director has signed them.
export const DECISION_GAIN = (2 * LIT[3] - COUNT[3][0]) / (LIT[3] - COUNT[3][0]);   // 2.128
export const BLOOM_PEAK = 0.5;
// The water is not pulled apart far upstream of a gate (director, round two): a light keeps its place across the
// valley until it is within FUNNEL px of the face at most (0.8 px of run for each px it has to cross, so it never
// goes much faster across than down and is not a dash in the shutter), then bears toward its opening, or to where it stops.
export const FUNNEL = 150;
// The far end of the lift from Shot K (ruling 30). The kerb lead's camera rises from the kerb for the first four
// seconds of the lift and arrives straight above your kerb; this scene's frame must still be close on that kerb
// then (5.4 cells wide at lift.t0 + 4, and already widening), and only after that does it pull back to the hundred.
export const LIFT_POW = 3;
export const HORIZON_Y = FRAME.H / 3;               // the low view: the water's vanishing line on the upper third
export const FOCAL = 35, SENSOR = 24.89;
export const H0 = FOCAL / SENSOR * FRAME.W;         // camera height at which a valley px is a design px (2700)
const TAN_X = SENSOR / (2 * FOCAL), ALPHA = Math.atan(TAN_X * FRAME.H / FRAME.W);   // half field of view, vertical
export const THETA_LOW = Math.atan((FRAME.H / 2 - HORIZON_Y) / (FRAME.H / 2) * Math.tan(ALPHA));   // the camera's depression that puts the horizon there
const FAR_ROW = (HORIZON_Y + 55 - FRAME.H / 2) / (FRAME.H / 2);   // in the low view the far end of the pack is drawn 55 px under the horizon
const F8 = 8 / FRAME.FPS, F20 = 20 / FRAME.FPS, TAU = 6.283185307179586;
const clamp01 = x => Math.min(1, Math.max(0, x));
// A pack with no ruled ends: where a light stands along the pack, from an even share u. The density rises from
// nothing over the first fifth (the tail) and the last twelfth (the head), so both ends thin out into stragglers.
const TAIL = 0.2, HEAD = 0.10, PLAT = 1 / (1 - (TAIL + HEAD) / 2);
const feather = u => u < PLAT * TAIL / 2 ? Math.sqrt(2 * u * TAIL / PLAT) : u > 1 - PLAT * HEAD / 2 ? 1 - Math.sqrt(2 * (1 - u) * HEAD / PLAT) : TAIL + (u - PLAT * TAIL / 2) / PLAT;
const PHI = 0.6180339887498949;
const sstep = (a, b, x) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };
const mix = (a, b, v) => a + (b - a) * v;
const frac = x => x - Math.floor(x);

/** The camera's map of the valley's length. v = state.view. wz(Y): distance along the ground from the near edge,
 *  in the camera's units; stretch(Y): d wz / d Y there. From overhead wz = nearY - Y and stretch = 1. */
export function depthMap(v) {
  const len = v.nearY - v.farY, k = v.kap, e1 = Math.expm1(k);
  return k > 1e-6 ? { wz: Y => v.zspan * Math.expm1(k * (v.nearY - Y) / len) / e1, stretch: Y => v.zspan / len * k * Math.exp(k * (v.nearY - Y) / len) / e1 }
                  : { wz: Y => (v.nearY - Y) * v.zs, stretch: () => v.zs };
}

export function makeRiver(events) {
  const pic = Object.fromEntries(events.picture.map(e => [e.id, e])), txt = Object.fromEntries(events.text.map(e => [e.id, e]));
  const N = LIGHTS.n, { kind, lamp, gates, rank } = LIGHTS;
  const ev = {
    lift: pic['lift'], colour: HYP.map(h => pic['group-lights-' + h.hue]), stones: pic['stones-laid'], strike: pic['gate-1-strike'],
    pulse: pic['blue-pulse'].t, you: pic['your-kerb'], moveIn: pic['move-in-quarter'], pull: pic['pull-back'], counterRuns: pic['counter-runs'], run: pic['lights-let-go'],
    level: [null, pic['level-1'], pic['level-2'], pic['level-3']], view: [null, null, pic['gate-2-in-view'], pic['gate-3-in-view']],
    contact: [null, null, pic['gate-2-contact'], pic['gate-3-contact']], stop: pic['camera-stops'].t, open: pic['exposure-opens'],
    walk: HYP.map((h, k) => k ? pic['walk-away-' + h.hue] : null), white: pic['white-current'], bloom: pic['bloom-peak'].t, warm: pic['warmth-trace'],
  };

  /* ---- the pack's journey: speed keys (t, valley px per second), integrated in closed form ---------------- */
  const SWEEP = LP + 12;                            // first light touches at contact.t0, the last is through at contact.t1
  const sweep = (c, vIn, vOut, ramp) => { const pk = (SWEEP - (vIn + vOut) / 2 * ramp) / (c.t1 - c.t0 - ramp); return [[c.t0, vIn], [c.t0 + ramp, pk], [c.t1 - ramp, pk], [c.t1, vOut]]; };
  // The paper weir stands ABOVE the counter's line from the frame it is cut to (dailies, round three: it used to rise
  // through the counter for six seconds, ink on lit paper). So the water has come close to the paper while the film
  // was away at the folder, and for the seventeen seconds of the figures it creeps: CREEP px a second.
  const CREEP = 1.1;
  const r = ev.run, RUN = 1300, CRUISE = 24, vr = (RUN - CRUISE * 1.1) / (r.t1 - r.t0 - 1.85);
  const keys = [[r.t0, 0], [r.t0 + 1.5, vr], [r.t1 - 2.2, vr], [r.t1, CRUISE],
    [ev.view[2].t0 - 1.5, CRUISE], [ev.view[2].t0 - 0.5, CREEP], [ev.contact[2].t0 - 2.5, CREEP], ...sweep(ev.contact[2], 2.2, 1.5, 1.2),   // slowly once a gate is in view, so it stands in frame from the cut; below a gate the camera all but waits, so the face and its drift of embers stay in frame until the water levels
    [ev.level[2].t0, 1.5], [ev.level[2].t0 + 2, 14], [ev.view[3].t0 - 1.5, 14], [ev.view[3].t0 - 0.5, 8],
    [ev.view[3].t0 + 6, 8], [ev.view[3].t0 + 8, 4], ...sweep(ev.contact[3], 4, 3, 0.6),
    [ev.level[3].t0, 3], [ev.level[3].t0 + 2, 8], [ev.level[3].t1, 8], [ev.stop - 4, 8], [ev.stop, 0]];
  const cum = [0]; for (let i = 1; i < keys.length; i++) cum.push(cum[i - 1] + (keys[i][1] + keys[i - 1][1]) / 2 * (keys[i][0] - keys[i - 1][0]));
  /** Valley Y of the pack's upstream end at time t. */
  function packTop(t) {
    if (t <= keys[0][0]) return 0;
    const n = keys.length - 1; if (t >= keys[n][0]) return cum[n];
    let i = 0; while (keys[i + 1][0] < t) i++;
    const dt = t - keys[i][0], D = keys[i + 1][0] - keys[i][0];
    return cum[i] + keys[i][1] * dt + (keys[i + 1][1] - keys[i][1]) / (2 * D) * dt * dt;
  }
  const timeAt = y => { let a = keys[0][0], b = keys[keys.length - 1][0]; for (let n = 0; n < 48; n++) { const m = (a + b) / 2; if (packTop(m) < y) a = m; else b = m; } return (a + b) / 2; };
  /** GATE_Y[g]: valley Y of the upstream face of gate g (2 = the paper weir, 3 = the steel door). */
  const GATE_Y = [null, null, packTop(ev.contact[2].t0) + LP + 4, packTop(ev.contact[3].t0) + LP + 4];
  const GATE_DEEP = [0, 0, 44, 40];                 // thickness of paper and of steel, valley px

  /* ---- per light, fixed at build ------------------------------------------------------------------------ */
  const lx = new Float32Array(N), ly = new Float32Array(N), jit = new Float32Array(N), lag = new Float32Array(N), ph = new Float32Array(N);
  const xs = [null, new Float32Array(N), new Float32Array(N), new Float32Array(N)], ys = [null, new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  const gx = [null, null, new Float32Array(N), new Float32Array(N)];      // where a light passes gate g, or where it stops on the face
  const passT = [null, null, new Float64Array(N), new Float64Array(N)];   // when it passes gate g
  const stopY = new Float32Array(N), stopT = new Float64Array(N).fill(Infinity);
  const tickT = new Float64Array(N).fill(Infinity);                       // a light ticking against the steel: when it first touches
  const PITCH_X = LOT.cellW / LOT.sub, PITCH_Y = LOT.cellH / LOT.sub;
  for (let i = 0; i < N; i++) {
    const [x, y] = lotXY(i);                        // its place in its lamp's ten by ten, and off the lattice by a third of the pitch: no grid for the eye
    lx[i] = x + (seeded(i, 0) - 0.5) * 0.7 * PITCH_X; ly[i] = y + (seeded(i, 2) - 0.5) * 0.7 * PITCH_Y;
    jit[i] = 0; lag[i] = 70 * seeded(i, 3) ** 2; ph[i] = TAU * seeded(i, 1);
    for (let s = 1; s <= gates[i]; s++) {
      xs[s][i] = levelX(i, s);
    }
  }
  // The water's front is not a ruled line: the pack is a little shorter here and there across the valley.
  const front = (x, s) => { const a = x / 210 + 7.3 * s, i0 = Math.floor(a), f = a - i0, h = n => { let v = Math.imul(n + 1013 * s, 0x9E3779B1); v ^= v >>> 15; v = Math.imul(v, 0x85EBCA6B); return ((v ^ (v >>> 13)) >>> 0) / 4294967296; };
    return h(i0) + (h(i0 + 1) - h(i0)) * f * f * (3 - 2 * f); };
  // The pack is water, not a slab (dailies, round two). Across the valley the lights stay evenly spread: that is
  // the reading, and it is the truth module's. ALONG it the water gathers in filaments and lets go in dark reaches,
  // lane by lane (a lane is LANE px of the valley's width), and each lane's tail and head end somewhere else, in
  // streamers. Every lane still holds its even share of the lights: only where they stand along the current changes.
  // along(x, s, u): valley px from the pack's upstream end, for a light at x with even share u of its lane, stage s.
  const LANE = 34, NL = Math.ceil(FRAME.W / LANE) + 2, MY = 128, cdf = [null, [], [], []];
  const hsh = (a, b, c) => { let v = Math.imul(a + 7919 * b + 104729 * c + 1, 0x9E3779B1); v ^= v >>> 15; v = Math.imul(v, 0x85EBCA6B); v ^= v >>> 13; v = Math.imul(v, 0xC2B2AE35); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return mix(mix(hsh(i, j, c), hsh(i + 1, j, c), sx), mix(hsh(i, j + 1, c), hsh(i + 1, j + 1, c), sx), sy); };
  for (let s = 1; s <= 3; s++) for (let j = 0; j < NL; j++) {
    const x = j * LANE, tail = LP * (0.02 + 0.20 * front(x, s) + 0.16 * Math.pow(vn(x / 75, 0.5, 20 + s), 2.0)), head = LP * (1 - 0.015 - 0.13 * front(x + 900, s) - 0.12 * Math.pow(vn(x / 60, 0.5, 30 + s), 2.0));
    const st0 = 0.03 + 0.5 * Math.pow(vn(x / 48, 1.5, 60 + s), 3), st1 = 0.03 + 0.5 * Math.pow(vn(x / 48, 2.5, 60 + s), 3);     // streamers: some lanes trail lights far up the valley, or send them ahead; most do not
    const c = new Float32Array(MY + 1); let acc = 0;
    for (let m = 0; m < MY; m++) { const y = (m + 0.5) / MY * LP;
      const xm = x + 60 * Math.sin(y / 150 + 1.7 * s + x / 700) + 26 * Math.sin(y / 57 + x / 210 + s);   // the filaments wind (the lights' places across the valley do not: only where the water is thick)
      const fil = vn(xm / 84, y / 300, 40 + s), fine = vn(xm / 50, y / 90, 50 + s);          // filaments long down the valley; knots in them
      const body = Math.pow(sstep(tail - 10, tail + LP * 0.07, y), 1.3) * sstep(head + 8, head - LP * 0.045, y);
      const d = (0.05 + 2.6 * Math.pow(fil, 2.8) + 1.2 * Math.pow(fine, 3.0)) * Math.max(body, mix(st0, st1, y / LP) * sstep(0, 26, y) * sstep(LP, LP - 16, y)) + 0.002;
      acc += d; c[m + 1] = acc; }
    for (let m = 0; m <= MY; m++) c[m] /= acc; cdf[s].push(c);
  }
  const inv = (c, u) => { let a = 0, b = MY; while (b - a > 1) { const m = (a + b) >> 1; if (c[m] <= u) a = m; else b = m; } return (a + (u - c[a]) / Math.max(c[b] - c[a], 1e-9)) / MY * LP; };
  const along = (x, s, u) => { const a = Math.min(NL - 2, Math.max(0, x / LANE)), j = Math.floor(a), f = a - j; return Math.min(LP - 3, Math.max(3, mix(inv(cdf[s][j], u), inv(cdf[s][j + 1], u), f * f * (3 - 2 * f)))); };
  // Even in two dimensions. Across the valley a light's place is its rank (the truth module). Along it: the ranks
  // of a strand are taken in runs as long as the strand is deep in lights, and each run is dealt one light to
  // each level of the pack's length, in seeded order: a jittered grid, with no lattice for the eye to find.
  for (let s = 1; s <= 3; s++) for (let k = 0; k < HYP.length; k++) {
    const n = COUNT[s][k], byRank = new Int32Array(n);
    for (let i = 0; i < N; i++) if (kind[i] === k && gates[i] >= s) byRank[rank[s][i]] = i;
    const m = Math.max(2, Math.round(Math.sqrt(n * LP / STRAND_PX[s][k])));
    for (let c = 0; c < n; c += m) {
      const run = Array.from(byRank.subarray(c, Math.min(n, c + m))), len = run.length;
      const off = seeded(run[0], 3);                // each run starts its levels somewhere else, so rows do not line up
      run.slice().sort((a, b) => seeded(a, 2) - seeded(b, 2)).forEach((i, j) => { ys[s][i] = along(levelX(i, s), s, frac((j + off + 0.15 + 0.7 * seeded(i, 1)) / len)); });
    }
  }
  const reach = dx => Math.min(FUNNEL, Math.max(30, 0.8 * Math.abs(dx)));
  const strikeT = i => ev.strike.t0 + LAMPS[lamp[i]].strike * (F20 - F8);   // every lamp is out inside the 20 frames
  for (let i = 0; i < N; i++) if (gates[i] === 0) stopT[i] = strikeT(i);
  for (const g of [2, 3]) {
    const G = GATES[g - 1], deep = LIT[g - 1] / FRAME.W * 17;              // depth of the drift of embers: the same for every strand, because the water arrived level
    for (let k = 0; k < HYP.length; k++) {
      const S0 = STRAND_X[g - 1][k], S1 = STRAND_X[g - 1][k + 1], o0 = G.x0[k], o1 = G.x0[k] + G.px[k];
      const stay = []; for (let i = 0; i < N; i++) if (kind[i] === k) { if (gates[i] >= g) gx[g][i] = gateX(i, g); else if (gates[i] === g - 1) stay.push(i); }
      stay.sort((a, b) => rank[g - 1][a] - rank[g - 1][b]);
      const wL = o0 - S0, wR = S1 - o1, nL = Math.round(stay.length * wL / (wL + wR));
      stay.forEach((i, j) => {                      // onto the solid face on its own side of the opening, in order, and not in a ruled row
        const left = j < nL, a = left ? S0 : o1, w = left ? wL : wR, n = left ? nL : stay.length - nL, jj = left ? j : j - nL;
        gx[g][i] = a + Math.min(w - 2, Math.max(2, (jj + 0.5 + 1.6 * (seeded(i, 0) - 0.5)) / n * w));
        const late = clamp01(1 - ys[g - 1][i] / LP + 0.16 * (seeded(i, 2) - 0.5));        // 0: first to arrive, lies against the face
        stopY[i] = GATE_Y[g] - 3 - (g === 2 ? 1.5 : 3.3) * deep * Math.pow(late, g === 2 ? 1.5 : 1.25) - 2.5 * seeded(i, 3);   // a drift that thins upstream, deep enough that each ember lies apart from the next
        stopT[i] = timeAt(stopY[i] - ys[g - 1][i]);
      });
      for (let i = 0; i < N; i++) if (kind[i] === k && gates[i] >= g) passT[g][i] = timeAt(GATE_Y[g] - ys[g - 1][i]);
    }
  }
  // A few lights tick against the steel (S08, 335.5 to 341.5): blue lights that reach the door late, touch it, back
  // off six pixels, touch again, and go out one by one. They are counted as lit until they go out.
  // They are four of the sixty-two that the slit lets through: the last of the thread, which meet the steel beside
  // the slit, and find it one by one. So no light is lit that will not pass, and the counter says 546 from the frame
  // the last stopped light stops (dailies, round two: it used to run on to 341).
  const tickX = new Float32Array(N), goT = new Float64Array(N).fill(Infinity);
  { const c3 = ev.contact[3], late = []; for (let i = 0; i < N; i++) if (kind[i] === 0 && gates[i] === 3) late.push(i);
    late.sort((a, b) => ys[2][a] - ys[2][b]);       // the tail of the thread first
    const G = GATES[2], o0 = G.x0[0], o1 = G.x0[0] + G.px[0];
    late.slice(0, 4).forEach((i, n) => { const right = n % 2 === 0 || o0 < 30;
      tickX[i] = right ? o1 + 7 + 9 * n : o0 - 7 - 9 * n; tickT[i] = timeAt(GATE_Y[3] - 2.5 - ys[2][i]); goT[i] = Math.max(tickT[i] + 1.2, c3.t1 + [1.3, 2.6, 3.7, 4.6][n]); passT[3][i] = goT[i] + 0.5; }); }
  const stops = Float64Array.from(stopT).filter(x => x < Infinity).sort();
  const HALF_OUT = Math.cbrt(0.5) * F8;             // a struck lamp is counted out on the frame it falls below half its light (strike(u) = u^3), so the number and the picture agree on any paused frame
  const lampOut = LAMPS.filter(l => l.lit < 1).map(l => ev.strike.t0 + l.strike * (F20 - F8) + HALF_OUT).sort((a, b) => a - b);
  const countBefore = (arr, t) => { let a = 0, b = arr.length; while (a < b) { const m = (a + b) >> 1; if (arr[m] <= t) a = m + 1; else b = m; } return a; };

  /* ---- scalars of time ---------------------------------------------------------------------------------- */
  // THE ONE EXPOSURE CHANGE, paced for the eye (dailies, round three). Its ends are the truth's (1 and 18.31); the
  // path between is staging. A ramp even in scene stops does not LOOK even: early, the light is a few hot cores the
  // tone curve has already compressed; in the middle the descent spreads it into discs, reflections and haze, which
  // the display shows more of; late, the highlights compress again. Measured on 15 frames a second apart with an
  // even ramp, the picture brightened by 0.10 to 0.53 stops a second (two passes of correction: 0.21 to 0.31 after). OPEN_RATE is the scene's rate in each of the
  // fourteenths of the move (relative), set against that measurement so the displayed rise is near even; the rate
  // is interpolated between their middles and eased from and to rest in the first and last twentieth. The scene's own rate runs from 0.13 to 0.42 stops a second.
  const OPEN_RATE = [1.69, 1.44, 1.36, 1.29, 1.18, 1.08, 0.89, 0.53, 0.59, 0.87, 1.10, 1.49, 1.62, 1.44], OPEN_N = 560;
  const openCum = (() => { const c = new Float64Array(OPEN_N + 1), n = OPEN_RATE.length;
    const rate = u => { const x = u * n - 0.5, i = Math.min(n - 2, Math.max(0, Math.floor(x))), f = Math.min(1, Math.max(0, x - i)); return (OPEN_RATE[i] + (OPEN_RATE[i + 1] - OPEN_RATE[i]) * f) * sstep(0, 0.05, u) * sstep(1, 0.95, u); };
    for (let k = 0; k < OPEN_N; k++) c[k + 1] = c[k] + rate((k + 0.5) / OPEN_N);
    for (let k = 0; k <= OPEN_N; k++) c[k] /= c[OPEN_N]; return c; })();
  const ramp = u => { const x = Math.min(1, Math.max(0, u)) * OPEN_N, i = Math.min(OPEN_N - 1, Math.floor(x)); return openCum[i] + (openCum[i + 1] - openCum[i]) * (x - i); };
  const lev = (s, t) => glide(span(t, ev.level[s].t0, ev.level[s].t1 - ev.level[s].t0));
  const runY = t => glide(span(t, r.t0 + 0.6, 5.6), 1);                    // the lot's rows dissolve into water as it runs
  // The pack is framed in the middle of the frame, dark water above it and below (dailies, round two). When a gate
  // is ahead the camera LEADS the pack by LEAD px, so the gate stands in frame before the water reaches it (it takes
  // the lead while the film is away at the folder and the card), and at the gate it lets the pack run ROOM_BEHIND
  // ahead, so the face and its drift stay in frame. Both are given back below the gate in proportion to the pack's
  // own travel, never faster than the pack moves: the camera only ever travels downstream (script rule 7).
  const MARGIN = (FRAME.H - LP) / 2, LEAD = [0, 0, MARGIN - 8, MARGIN - 22], ROOM_BEHIND = 46, BACK = [0, 0, 230, 168];
  const sm5 = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
  const camOff = t => { let o = 0; const P = packTop(t);
    for (const g of [2, 3]) { const back = sm5((P - packTop(ev.level[g].t0)) / BACK[g]);
      o += ROOM_BEHIND * (glide(span(t, ev.contact[g].t0, ev.contact[g].t1 - ev.contact[g].t0), 1) - back) - LEAD[g] * (sstep(ev.view[g].t0 - 5, ev.view[g].t0 - 0.5, t) - back); }
    return o; };
  const resolve = t => glide(span(t, ev.pull.t0 + 0.8, ev.pull.t1 - ev.pull.t0 - 2.2), 1);   // 0: a lamp is a pool. 1: a hundred lights
  const HAZE = ENTROPY.map(h => Math.min(0.45, Math.max(0, (h - 1.6) / 0.35 * 0.4)));        // uncertainty in bits -> share of light scattered
  const zl = 1920 / (4.2 * LOT.cellW), ql = LAMPS[QUARTER_LAMP], yl = LAMPS[YOU_LAMP];       // the close view: 4.2 cells wide

  /** The camera. Overhead it frames [cx - width/2, cx + width/2] by [farY, nearY]; theta is its depression in
   *  radians (pi/2 = straight down). nearY is the valley Y at the bottom edge of the frame, farY at the top. */
  function view(t) {
    let cx = 960, cy = 402, z = 1;
    if (t < ev.lift.t1) { const v = Math.pow(glide(span(t, ev.lift.t0, ev.lift.t1 - ev.lift.t0)), LIFT_POW); z = Math.exp(mix(Math.log(1920 / (4 * LOT.cellW)), 0, v)); cx = mix(yl.cx, 960, v); cy = mix(yl.cy, 402, v); }
    else if (t < r.t0) {
      const v = glide(span(t, ev.moveIn.t0, ev.moveIn.t1 - ev.moveIn.t0)) - glide(span(t, ev.pull.t0, ev.pull.t1 - ev.pull.t0));
      z = Math.exp(Math.log(zl) * v); cx = mix(960, ql.cx, v); cy = mix(402, ql.cy, v);
    } else cy = packTop(t) - camOff(t) + 402 - MARGIN * sstep(r.t0 + 2, r.t1, t);
    const w = glide(span(t, ev.open.t0, ev.open.t1 - ev.open.t0), 1), P = packTop(t);
    const theta = mix(Math.PI / 2, THETA_LOW, w);
    return { cx, cy, zoom: z, width: 1920 / z, theta, descent: w, top: cy - 402 / z, bottom: cy + 402 / z,   // top, bottom: the overhead frame in valley Y
      nearY: mix(cy + 402 / z, P + LP + 6, w), farY: mix(cy - 402 / z, P - 4, w) };
  }
  /** The same camera as eye, target and up in WORLD units for math.camera(): world = (-X, height, (nearY - Y) * zs).
   *  The bottom edge of the frame always shows exactly `width` of the valley, so at the near edge a strand's width
   *  on screen is its share. In the low view the valley is drawn longer than it is, so that the same pack runs
   *  from the near edge to just under the horizon (a framing choice, declared: no light moves in the valley):
   *  a light's distance along the ground goes from gb at the near edge to gt at the far end of the pack,
   *  geometrically (kap = ln(gt / gb): equal steps along the valley are equal ratios of distance), so the pack
   *  thickens toward the horizon as a real river does but is not all crushed against it. depthMap() has the map. */
  function camera(t) {
    const v = view(t), b = v.theta + ALPHA, a = v.theta + Math.atan(mix(-1, FAR_ROW, v.descent) * Math.tan(ALPHA));
    const h = v.width * Math.sin(b) / (2 * TAN_X * Math.cos(ALPHA)), gb = h / Math.tan(b), gt = h / Math.tan(a);
    const zs = (gt - gb) / (v.nearY - v.farY), eye = [-v.cx, h, -gb], fwd = [0, -Math.sin(v.theta), Math.cos(v.theta)];
    const kap = gb > 0 ? sstep(0.3, 0.9, v.descent) * Math.log(gt / gb) : 0;
    return { ...v, zs, kap, zspan: gt - gb, eye, target: [eye[0] + fwd[0], eye[1] + fwd[1], eye[2] + fwd[2]], up: [0, Math.cos(v.theta), Math.sin(v.theta)], fwd, focal: FOCAL, height: h };
  }

  /** THE LIFT (S04, ruling 30). The kerb lead's camera rises from Shot K until it looks straight down on your kerb;
   *  this scene is the far end of that move. liftFrame(t), for any t of the lift (events.json 'lift'), is the frame
   *  this scene draws at t, as the kerb world's plan camera takes it:
   *      world.cameras.cell({ halfW, halfH, centre })          metres, about the cell's own centre (dims.js CELL)
   *  with the car of YOUR kerb (lamp `lamp`, a blue one that the price leaves lit) in the cell under the lens. The
   *  frame's centre moves from that cell's centre (at lift.t0) to the lot's, and the frame widens from 4 cells to 20;
   *  rate: d ln(halfW) / dt, per second, so that the hand-over can be made with the camera moving. Also in lot px. */
  function liftFrame(t, CELL = { w: 8.4, h: 8.4 * 160.8 / 96, cx: -3.2, cz: -0.45 }) {
    const v = view(t), dt = 1 / 96, w1 = view(t + dt).width, w0 = view(t - dt).width, mPerPx = CELL.w / LOT.cellW;
    // cellCamera: right = -z (lot +X), up = -x (lot -Y): a lot px to the right is -z, a lot px down is +x
    const dX = v.cx - yl.cx, dY = v.cy - yl.cy;
    return { t, lamp: YOU_LAMP, col: yl.col, row: yl.row, cx: v.cx, cy: v.cy, width: v.width, cellsWide: v.width / LOT.cellW,
      halfW: v.width / 2 * mPerPx, halfH: v.width / 2 * mPerPx * FRAME.H / FRAME.W, centre: [CELL.cx + dY * mPerPx, CELL.cz - dX * mPerPx],
      rate: Math.log(w1 / w0) / (2 * dt) };
  }

  /** What the counter may say: { lit, of }, a true count on every frame. While it runs (18 frames) each lamp is
   *  counted as 2 by 2, 4 by 4, 6 by 6, 8 by 8 lights: 149 of 400 ... 2,384 of 6,400 are whole and true. */
  function count(t) {
    if (t < ev.counterRuns.t0) return { lit: 100 - countBefore(lampOut, t), of: 100 };
    if (t < ev.counterRuns.t1) { const m = 2 + 2 * Math.min(3, Math.floor((t - ev.counterRuns.t0) * FRAME.FPS / 4.5 + 1e-6)); return { lit: Math.round(LIT[1] / N * 100 * m * m), of: 100 * m * m }; }
    return { lit: N - countBefore(stops, t), of: N };
  }
  const counter = t => { const c = count(t); return counterText(c.lit, c.of); };

  function state(t) {
    const e = [0, lev(1, t), lev(2, t), lev(3, t)], P = packTop(t);
    const edges = STRAND_X[0].map((x, j) => { let v = x; for (let s = 1; s <= 3; s++) v += (STRAND_X[s][j] - STRAND_X[s - 1][j]) * e[s]; return v; });
    const stage = e[3] > 0 ? 2 + e[3] : e[2] > 0 ? 1 + e[2] : e[1], s0 = Math.min(2, Math.floor(stage));
    const lit = N - countBefore(stops, t), light = (N - countBefore(stops, t - F8 / 2)) / N;
    const w = glide(span(t, ev.open.t0, ev.open.t1 - ev.open.t0), 1);
    const F6 = 6 / FRAME.FPS, yk = ev.you, wm = ev.warm;
    const up = release(span(t, ev.bloom - 0.5, 0.5)), down = settle(span(t, ev.bloom, 1.75));
    return {
      t, packTop: P, packLen: mix(FRAME.H, LP, runY(t)), level: e, edges, blueEdge: edges[1],
      lit, light, counter: counter(t), count: count(t),
      exposure: Math.pow(EXPOSURE.gain, ramp(span(t, ev.open.t0, ev.open.t1 - ev.open.t0))),   // the one exposure change (see OPEN_RATE)
      you: { a: t >= yk.t0 && t < yk.t1 ? Math.min(span(t, yk.t0 - F6 / 6, F6), 1 - span(t, yk.t1 - F6, F6)) : 0, lamp: YOU_LAMP, x: yl.x, y: yl.y, w: LOT.cellW, h: LOT.cellH },   // the thin frame round your kerb (S04.3): on over 6 frames, off by the event's end
      warm: sstep(wm.t0, wm.t0 + 1.5, t) * (1 - sstep(wm.t1 - 1.5, wm.t1, t)),   // the trace of the first telling's warmth (S07): 1 at its middle
      resolve: resolve(t), running: t >= r.t0, runU: runY(t),
      haze: mix(HAZE[s0], HAZE[s0 + 1], stage - s0) * sstep(r.t0, r.t1, t),
      stonesLaid: STONES.groups * span(t, ev.stones.t0, ev.stones.t1 - ev.stones.t0),
      gates: [2, 3].map(g => ({ g, y: GATE_Y[g], deep: GATE_DEEP[g], x0: GATES[g - 1].x0, px: GATES[g - 1].px, figures: GATES[g - 1].figures })),
      tintOf: l => settle(span(t, ev.colour[LAMPS[l].kind].t0 + 1.1 * (LAMPS[l].col - LOT.kindX0[LAMPS[l].kind] / LOT.cellW) / LOT.colsByKind[LAMPS[l].kind], 0.9)),
      white: HYP.map((h, k) => k ? release(span(t, ev.walk[k].t0, F20)) : 0),
      bloom: BLOOM_PEAK * (up - down),              // the one bloom: the white water swells over 12 frames to 422.5 and lets go in under two seconds
      flow: sstep(r.t0 + 1, r.t1, t) * (1 - sstep(ev.open.t0 - 3, ev.open.t0, t)),   // the water's own motion; none once the exposure opens ("no light moves")
      view: camera(t),
    };
  }

  /** Every light at time t. out: Float32Array(N * 8): X, Y (valley px), level (1 lit .. 0 ember; above 1 in the
   *  blue pulse and the bloom), tint (0 neutral lamp .. 1 its hue), white (0 hue .. 1 decision white),
   *  poolX, poolY (where its share of the lamp's pool is drawn; equal to X, Y once resolved), stopped (0 or 1). */
  function lights(t, out) {
    const st = state(t), P = st.packTop, e = st.level, uy = runY(t), c = mix(0.62, 1, st.resolve), cy = mix(0.36, 1, st.resolve), amp = st.flow, E = st.edges;
    const bell = sstep(r.t0, r.t0 + 2, t) * (1 - sstep(r.t0 + 2.5, r.t1 - 0.5, t));
    const tint = LAMPS.map(l => st.tintOf(l.lamp));
    const pb = t - ev.pulse, pulse = pb > 0 && pb < 0.5 ? sstep(0, 0.125, pb) * (1 - sstep(0.125, 0.5, pb)) : 0;   // one stop, up in 3 frames, gone in 12
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const o = i * 8, g = gates[i], k = kind[i], l = LAMPS[lamp[i]];
      let X = lx[i], Y = ly[i], level = 1, stopped = 0;
      if (g === 0) { level = 1 - strike(span(t, stopT[i], F8)); stopped = t >= stopT[i] ? 1 : 0; }
      else {
        let yo = ly[i] + (ys[1][i] - ly[i]) * uy;
        X += (xs[1][i] - X) * e[1];
        if (g >= 2) { X += (xs[2][i] - X) * e[2]; yo += (ys[2][i] - yo) * e[2]; }
        if (g >= 3) { X += (xs[3][i] - X) * e[3]; yo += (ys[3][i] - yo) * e[3]; }
        Y = P + yo - lag[i] * bell;
        if (t >= stopT[i]) { X = gx[g + 1][i]; Y = stopY[i]; level = 1 - span(t, stopT[i], F8); stopped = 1; }
        else {
          if (amp > 0) {
            // The water moves. One current carries every strand (so no two kinds cross): it snakes across the valley
            // and bunches along it in waves that travel downstream through the pack. Whole waves fit the pack, so a
            // boundary's mean place is exact, and the sway dies away to nothing at a boundary. The banks do not move.
            let calm = Math.min(1, yo / 40, (LP - yo) / 40);
            for (let q = 2; q <= 3; q++) if (g >= q - 1) calm *= sstep(8, 110, Math.abs(GATE_Y[q] - Y));
            const a = amp * Math.max(0, calm), env = Math.min(1, X / 70, (1920 - X) / 70), inK = clamp01(Math.min(X - E[k], E[k + 1] - X) / 24);
            let dX = env * clamp01(Math.min(X - E[k], E[k + 1] - X) / 40) * (7 * Math.sin(TAU * (yo / 320 - t / 6.4) + X / 420) + 4 * Math.sin(TAU * (yo / 160 - t / 3.7) + 1.3 - X / 610));   // (a light at a strand's edge does not move across the valley at all: the edge is the reading, and it is ruled)
            let dY = 8 * Math.sin(TAU * (yo / 213.333 - t / 4.3) + X / 260);
            // The four ways of moving (animation bible, rule 7), each a wave passing down its own strand. Blue is
            // laminar: it has the current and nothing else.
            const p = ph[i];
            if (k === 1) dY += 8 * Math.sin(TAU * (yo / 128 - t / 2.9)) * (0.55 + 0.45 * Math.sin(0.83 * t + X / 500));        // hesitant: its speed dips, on a slow irregular period
            else if (k === 2) { const h = frac(t / 3.2 - yo / 640); dX += 9 * inK * (sstep(0, 0.06, h) - sstep(0.06, 0.32, h)); }   // a disguised limp: a sideways hitch every 3.2 s
            else if (k === 3) { dX += 6 * inK * (Math.sin(0.71 * t + p) + 0.6 * Math.sin(1.93 * t + 3.1 * p)) / 1.6; dY += 6 * Math.sin(1.13 * t + 1.7 * p); }   // unsettled: wander with no period
            X += a * dX; Y += a * dY;
          }
          for (let q = 2; q <= 3; q++) {            // the funnel: late and ragged upstream of the face; below it the strand opens out again in three seconds
            if (g >= q) { const d = GATE_Y[q] - Y, to = q === 3 && tickT[i] < Infinity ? tickX[i] : gx[q][i];
              X = d > 0 ? mix(X, to, 1 - sstep(3, reach(to - X), d)) : mix(gx[q][i], X, Math.max(sstep(0.1, 3.4, t - passT[q][i]), e[q])); }   // below the face the strand opens out again in three seconds
            else if (g === q - 1) X = mix(X, gx[q][i], 1 - sstep(2, reach(gx[q][i] - X), stopY[i] - Y));   // one that will stop bears toward the face it will lie against by the same law as one that will pass
          }
          if (t >= tickT[i] && t < goT[i] + 2.2) {   // touches the steel beside the slit, backs off six pixels, touches again; then finds the slit and goes after the thread
            const dt = t - goT[i], Yt = GATE_Y[3] - 5.5 + 3 * Math.cos(TAU * (t - tickT[i]) / 1.1);
            if (dt < 0) { X = tickX[i]; Y = Yt; } else { X = mix(mix(tickX[i], gx[3][i], sstep(0, 0.5, dt)), X, sstep(0.9, 2.2, dt)); Y = mix(Yt, Y, sstep(0.35, 2.2, dt)); }
          }
        }
        if (k === 0 && g >= 1 && pulse > 0 && l.lit === 1) level *= 1 + pulse;
      }
      const wh = st.white[k]; if (wh > 0) level *= 1 + (DECISION_GAIN * (1 + st.bloom) - 1) * wh;   // the decision light is its own emitter: brighter than the hue it replaces
      out[o] = X; out[o + 1] = Y; out[o + 2] = level; out[o + 3] = tint[l.lamp]; out[o + 4] = wh;
      out[o + 5] = l.cx + (lx[i] - l.cx) * c + (X - lx[i]); out[o + 6] = Y + (l.cy - ly[i]) * (1 - cy); out[o + 7] = stopped;
      sum += level;
    }
    st.lightSum = sum / N;                          // the frame's light as a share of the opening light (exact)
    return st;
  }

  /** One light, for inspection and tests. */
  const scratch = new Float32Array(N * 8);
  function lightAt(i, t) { lights(t, scratch); const o = i * 8; return { index: i, kind: kind[i], x: scratch[o], y: scratch[o + 1], level: scratch[o + 2], tint: scratch[o + 3], white: scratch[o + 4], stopped: scratch[o + 7] === 1 }; }

  return { state, lights, lightAt, packTop, camera, count, liftFrame, ev, txt, GATE_Y, N, LP, lot: { x: lx, y: ly } };
}
