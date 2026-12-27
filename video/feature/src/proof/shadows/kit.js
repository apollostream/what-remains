// kit.js : PROOF "shadows" (PLAN.md A2, B2, B4). Three people who are only ever shadows, and the way a drawn shadow is
// laid on the photographed road of Shot K. Nothing here is registered in the film; nothing outside src/proof is edited.
//
//   person(B, SPEC, pose)      a figure one unit tall, feet at the origin, drawn through any B that has fill and place
//                              (the picture book's B, or the recorder below). TALL (the mother: a knee coat, bobbed
//                              hair), SMALL (the short one: a big head, short legs, a duffle), HAT (the seller).
//   reach(S, shoulderSide, p)  two arm angles that put the hand on p (the figure's own units)
//   stride(u, amp)             a walk: leg angles for phase u
//   createLay(ctx, cam)        lay.cast(people, G, o) draws their shadows as a matte; lay.comp(under, o) lays the matte
//                              on a photographed frame: it takes away only the lamp's light, and never the haze.
import { smooth, ellipse, limb } from '../../book/book.js';
import { LAMP as LAMP_D } from '../../world/dims.js';

// ------------------------------------------------------------------------------------------------ the three people
// All lengths in the figure's own height. Y is down: the crown is at -1.
export const TALL = { name: 'tall', h: 1.68,
  headC: -0.937, headR: [0.047, 0.063], neck: [-0.885, -0.83, 0.024], shTop: -0.857, shY: -0.782, sh: 0.104, so: 0.128, waist: [0.07, -0.64], hip: [0.092, -0.52],
  coat: 0.118, hem: 0.345, legX: 0.047, hipY: -0.5, thigh: 0.245, shin: 0.235, legW: [0.047, 0.034, 0.021], foot: 0.052,
  upper: 0.165, fore: 0.15, hand: 0.045, armW: [0.035, 0.026, 0.019, 0.02], hair: 1 };
export const SMALL = { name: 'small', h: 1.12,
  headC: -0.905, headR: [0.074, 0.09], neck: [-0.835, -0.79, 0.03], shTop: -0.806, shY: -0.735, sh: 0.115, so: 0.14, waist: [0.115, -0.6], hip: [0.135, -0.5],
  coat: 0.165, hem: 0.4, legX: 0.06, hipY: -0.45, thigh: 0.215, shin: 0.215, legW: [0.058, 0.044, 0.03], foot: 0.07,
  upper: 0.15, fore: 0.14, hand: 0.05, armW: [0.044, 0.034, 0.026, 0.028] };
export const HAT = { name: 'hat', h: 1.8,
  headC: -0.937, headR: [0.05, 0.063], neck: [-0.885, -0.83, 0.03], shTop: -0.857, shY: -0.782, sh: 0.132, so: 0.163, waist: [0.112, -0.61], hip: [0.118, -0.52],
  coat: 0.118, hem: 0.47, legX: 0.059, hipY: -0.5, thigh: 0.245, shin: 0.235, legW: [0.061, 0.043, 0.024], foot: 0.056,
  upper: 0.165, fore: 0.15, hand: 0.045, armW: [0.046, 0.033, 0.022, 0.023], hat: 1 };

const pivot = (S, side) => [side * (S.so - 0.034), S.shY];
// pose: armR, armL, legR, legL = [upper, lower] radians from hanging (positive toward +x); lean (about the feet);
// face: -1, 0, 1 (which way the feet point; 0 turned out); head: the head's tilt about the neck; bow: the trunk's bend at the
// hips; drop: the shoulders' fall (a slump); keys / card: 'R' or 'L' (what that hand holds); hatRot, hatUp: the hat's own move; turn: -1..1, the head turned (a shake); big: the keys' scale.
export function person(B, S, p = {}) {
  const { armR = [0.13, 0.04], armL = [-0.13, -0.04], legR = [0.06, 0.03], legL = [-0.06, -0.03], lean = 0, face = 0, head = 0, bow = 0, drop = 0, keys = null, card = null, hatRot = 0, hatUp = 0, swing = 0, turn = 0, big = 1 } = p;
  const f = (pts, s) => B.fill(pts, 'umber', { seed: s, edge: 0.7, brush: 0 });
  B.place(0, 0, { rot: lean }, () => {
    [[-1, legL], [1, legR]].forEach(([side, [a, k]], i) => {
      const hx = side * S.legX, hy = S.hipY, kx = hx + Math.sin(a) * S.thigh, ky = hy + Math.cos(a) * S.thigh, ax = kx + Math.sin(k) * S.shin, ay = ky + Math.cos(k) * S.shin, d = face || side;
      f(limb(hx, hy, kx, ky, S.legW[0], S.legW[1]), 1 + i); f(limb(kx, ky, ax, ay, S.legW[1], S.legW[2]), 3 + i);
      f(limb(ax - d * 0.008, ay + 0.012, ax + d * S.foot + Math.sin(k) * 0.03, ay + 0.02, S.legW[2] * 0.9, S.legW[2] * 0.6), 5 + i);
    });
    B.place(0, S.hip[1], { rot: bow }, () => B.place(0, -S.hip[1], {}, () => {
      const t = S.shTop + drop, so = S.so, w = S.waist, h = S.hip;
      const half = [[0.03, t], [S.sh * 0.62, t + 0.015], [so - 0.012, t + 0.045], [so, t + 0.087], [so - 0.006, t + 0.157], w, h, [S.coat, -S.hem], [S.coat, -S.hem]];
      f(smooth([...half.map(([x, y]) => [-x, y]).reverse(), ...half], 2), 7);
      B.place(0.016 * turn, S.neck[1] + drop, { rot: head, sx: 1 - 0.2 * Math.min(Math.abs(turn), 1.6), sy: 1 }, () => B.place(0, -S.neck[1], {}, () => {   // turn: the head seen turning (a shake): it narrows and slides
        f(limb(0, S.neck[0], 0, S.neck[1], S.neck[2]), 8); f(ellipse(0, S.headC, S.headR[0], S.headR[1], 0, 24), 9);
        if (S.hair) f(smooth([[-0.05, -0.905], [-0.064, -0.925], [-0.06, -0.965], [-0.036, -1.0], [0, -1.008], [0.036, -1.0], [0.06, -0.965], [0.064, -0.925], [0.05, -0.905], [0.03, -0.9], [-0.03, -0.9]], 2), 20);
        if (S.hat) B.place(0, -0.967 - hatUp, { rot: hatRot }, () => B.place(0, 0.967, {}, () => {
          f(smooth([[-0.098, -0.97], [-0.05, -0.984], [0.05, -0.984], [0.098, -0.97], [0.094, -0.958], [-0.094, -0.958]], 1), 10);
          f(smooth([[-0.052, -0.975], [-0.047, -1.026], [0.047, -1.026], [0.052, -0.975]], 1), 11); }));
      }));
      [[-1, armL, 'L'], [1, armR, 'R']].forEach(([side, [a, e], n], i) => {
        const [sx, sy0] = pivot(S, side), sy = sy0 + drop, ex = sx + Math.sin(a) * S.upper, ey = sy + Math.cos(a) * S.upper, hx = ex + Math.sin(e) * S.fore, hy = ey + Math.cos(e) * S.fore;
        f(ellipse(sx, sy, S.armW[0] * 1.03, S.armW[0] * 1.03, 0, 16), 18 + i);
        f(limb(sx, sy, ex, ey, S.armW[0], S.armW[1]), 12 + i); f(limb(ex, ey, hx, hy, S.armW[1], S.armW[2]), 14 + i);
        const tx = hx + Math.sin(e) * S.hand, ty = hy + Math.cos(e) * S.hand;
        f(limb(hx, hy, tx, ty, S.armW[3], S.armW[3] * 0.68), 16 + i);
        if (keys === n) B.place(tx, ty, { rot: -swing, sx: big }, () => {                 // a ring, a fob key, a door key and the blank tag: hung from the fingers, drawn large as a shadow puppet's prop is
          for (let j = 0; j < 14; j++) { const a0 = j / 14 * 6.2832, a1 = (j + 1.2) / 14 * 6.2832; f(limb(0.026 * Math.sin(a0), 0.03 + 0.026 * Math.cos(a0), 0.026 * Math.sin(a1), 0.03 + 0.026 * Math.cos(a1), 0.0065), 30 + j); }
          f(limb(-0.012, 0.056, -0.03, 0.135, 0.011, 0.006), 45); f(ellipse(-0.014, 0.068, 0.019, 0.016, 0, 12), 46);
          f(limb(0.008, 0.056, 0.012, 0.118, 0.009, 0.005), 47);
          f([[0.022, 0.052], [0.054, 0.062], [0.047, 0.118], [0.012, 0.108]].map(q => q), 48); });
        if (card === n) B.place(tx, ty, { rot: -e + side * 1.45 }, () => f([[-0.012, -0.006], [0.105, -0.006], [0.105, 0.064], [-0.012, 0.064]], 49));
      });
    }));
  });
}
// The two arm angles that put the hand's middle on p. side: -1 the arm on the -x side, 1 the other. out: the elbow away from the body.
export function reach(S, side, p, { out = false, drop = 0 } = {}) {
  const [sx, sy0] = pivot(S, side), s = [sx, sy0 + drop], U = S.upper, R = S.fore + S.hand / 2;
  const dx = p[0] - s[0], dy = p[1] - s[1], d = Math.max(Math.min(Math.hypot(dx, dy), (U + R) * 0.999), Math.abs(U - R) * 1.001), th = Math.atan2(dx, dy);
  const al = Math.acos(Math.min(1, Math.max(-1, (U * U + d * d - R * R) / (2 * U * d))));
  const el = [th + al, th - al].map(a => [a, s[0] + U * Math.sin(a), s[1] + U * Math.cos(a)]).sort((a, b) => out ? side * (b[1] - a[1]) : b[2] - a[2])[0];
  const k = d / Math.hypot(dx, dy), q = [s[0] + dx * k, s[1] + dy * k];
  return [Math.atan2(Math.sin(el[0]), Math.cos(el[0])), Math.atan2(q[0] - el[1], q[1] - el[2])];
}
// A point of the stage (metres: x across, y up) in the units of a figure standing at X, h tall, leaning by lean.
export const into = (p, X, h, lean = 0, lift = 0) => { const u = (p[0] - X) / h, v = -(p[1] - lift) / h, c = Math.cos(-lean), s = Math.sin(-lean); return [u * c - v * s, u * s + v * c]; };
// A walk. u: phase (one is two steps). dir: 1 walks toward +x. The knee of the leg coming through is bent; the arms swing against the legs.
export function stride(u, amp = 1, dir = 1) {
  const s = amp * Math.sin(u * 2 * Math.PI), c = amp * Math.cos(u * 2 * Math.PI), bend = (x) => 0.55 * Math.max(0, x);
  return { legR: [dir * 0.4 * s, dir * (0.4 * s - bend(c) - 0.06 * amp)], legL: [-dir * 0.4 * s, dir * (-0.4 * s - bend(-c) - 0.06 * amp)],
    armR: [-dir * 0.3 * s, dir * (-0.3 * s + 0.22 * amp)], armL: [dir * 0.3 * s, dir * (0.3 * s + 0.22 * amp)], bob: -0.018 * amp * Math.abs(c), face: dir };
}
export const lerp = (a, b, u) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u;
export const sstep = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

// A recorder that stands in for the picture book's B: person() draws through it, and it keeps the polygons.
export function recorder() {
  let m = [1, 0, 0, 1, 0, 0]; const stack = [], polys = [];
  const R = {
    polys,
    fill(pts) { polys.push(pts.map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]])); return R; },
    place(x, y, { rot = 0, sx = 1, sy = sx } = {}, fn) {
      stack.push(m); const c = Math.cos(rot), s = Math.sin(rot), n = [c * sx, s * sx, -s * sy, c * sy, x, y];
      m = [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
      try { fn(); } finally { m = stack.pop(); } return R; },
  };
  return R;
}

// ------------------------------------------------------------------------------------- laying a shadow on Shot K's road
// The lamp is the kerb world's (dims.js). A figure is a flat cut-out standing on the road, turned square to the lens;
// every point of it is thrown from the lantern onto the ground, exactly: Q = L0 + (P - L0) * H / (H - y). So the
// shadow points away from the lamp's foot, is longer the farther the figure stands from it, and its head is drawn
// out more than its legs, as a street lamp does. The feet are put where the real camera sees that spot of road.
// What is NOT honest (declared): the plan of the shadow about its feet is then seen as if from `tip` (0 lying flat
// and edge-on, 1 from straight above), not from 0.75 m, where the true shadow is a sliver (honest.js). opts.tip 0
// gives the true lens for everything.
export function createLay(ctx, cam) {
  const L = ctx.layer(), H = LAMP_D.headY, L0 = [LAMP_D.x, LAMP_D.headZ];
  const n2 = v => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; };
  const toCam = n2([-cam.fwd[0], -cam.fwd[2]]), P = (x, z) => cam.project([x, 0, z]);
  let right = [toCam[1], -toCam[0]]; if (P(right[0], right[1])[0] < P(0, 0)[0]) right = [-right[0], -right[1]];
  const comp = ctx.shader(`uniform sampler2D uBase, uMask; uniform vec3 uFloor, uTint; uniform float uA, uRip, uKerb, uSeed, uPow; ${ctx.NOISE}
    void main(){
      vec3 b = texture(uBase, vUv).rgb;
      float below = max(PX.y - uKerb, 0.0);
      // the road is wet: the shadow's edge is carried sideways by the road's own ripple, row by row, more the nearer the lens
      float rip = (vnoise(vec2(PX.x * 0.013 + uSeed, PX.y * 0.3)) - 0.5) * 2.0 + 0.4 * (vnoise(vec2(PX.x * 0.05 + 7.0, PX.y * 0.9 + uSeed)) - 0.5);
      vec2 uv = vUv + vec2(rip * uRip * (0.25 + below / 110.0), 0.0) / vec2(${ctx.PW.toFixed(1)}, ${ctx.PH.toFixed(1)});
      float m = texture(uMask, uv).r;
      vec3 lamp = max(b - uFloor, 0.0);                       // what the lantern put there: a shadow can take away nothing else
      // the streak stands stops over white, so the shadow is counted in stops: what gets through falls as a power of the matte
      vec3 c = (b - lamp) + lamp * (1.0 - uA + uA * pow(1.0 - m, uPow)) * mix(vec3(1.0), uTint, m);
      o = vec4(c, 1.0); }`);
  const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a; };
  const lay = {
    L, P, right, toCam, L0, H,
    clear() { L.clear(); L.g.fillStyle = '#000'; L.g.fillRect(0, 0, ctx.PW, ctx.PH); },
    // people: [{ S, pose, X (metres across the stage, + toward screen right), Z (metres toward the lens), lift }]; G: [x, z] the stage's middle on the road.
    cast(people, G, { tip = 0.4, ease = 0.45, flare = 0.4, soft = [0.5, 7], alpha = [1, 0.78], bands = 12, persp = 1, slim = 0.74 } = {}) {
      const g = L.g, f0 = P(G[0], G[1]), f1 = P(G[0] + right[0], G[1] + right[1]), pxm = Math.hypot(f1[0] - f0[0], f1[1] - f0[1]), D = cam.focalPx / pxm;
      const screen = tip > 0
        ? Q => { const q = [Q[0] - G[0], Q[1] - G[1]], a = q[0] * right[0] + q[1] * right[1], c = q[0] * toCam[0] + q[1] * toCam[1], k = pxm * (1 + persp * c / D); return [f0[0] + a * k, f0[1] + c * tip * k]; }
        : Q => P(Q[0], Q[1]);
      for (const p of people) {
        const R = recorder(); person(R, p.S, p.pose);
        const sl = tip > 0 ? slim : 1, F = [G[0] + right[0] * p.X * sl + toCam[0] * (p.Z || 0), G[1] + right[1] * p.X * sl + toCam[1] * (p.Z || 0)], h = p.S.h * (p.scale || 1);   // slim: the whole stage is drawn narrower than the road's true scale, figures and the gaps between them alike, so that joined hands stay joined
        // the lamp's direction, eased: under the tipped view a true fan is spread by 1 / tip, so the lamp's foot is brought toward the figure's own line by `ease` (1: true)
        const dL = [F[0] - L0[0], F[1] - L0[1]], la = dL[0] * right[0] + dL[1] * right[1], e = tip > 0 ? ease : 1, Lf = [L0[0] + right[0] * la * (1 - e), L0[1] + right[1] * la * (1 - e)];
        const thrown = ([u, v]) => { const y = Math.min(Math.max(-v * h + (p.lift || 0), 0), H * 0.93), k = H / (H - y), kw = tip > 0 ? 1 + (k - 1) * flare : k, w = ((p.X + u * h) * kw - p.X) * sl;   // flare: how much of the lamp's widening of the far end is kept (1: all of it)
          return screen([F[0] + (F[0] - Lf[0]) * (k - 1) + right[0] * w, F[1] + (F[1] - Lf[1]) * (k - 1) + right[1] * w]); };
        const polys = R.polys.map(q => { const s = q.map(thrown); return area(s) < 0 ? s.reverse() : s; });
        const a = thrown([0, 0]), b = thrown([0, -1]), len = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], nx = [-ax[1], ax[0]];
        p.at = a; p.head = b;
        for (let i = 0; i < bands; i++) {
          const s0 = i === 0 ? -3 : i / bands * 1.25 - 2.5 / len, s1 = i === bands - 1 ? 9 : (i + 1) / bands * 1.25 + 2.5 / len, sm = Math.min((i + 0.5) / bands * 1.25, 1.25);
          const c0 = [a[0] + ax[0] * len * s0, a[1] + ax[1] * len * s0], c1 = [a[0] + ax[0] * len * s1, a[1] + ax[1] * len * s1], W = 3000;
          g.save(); g.beginPath();
          [[c0, -1], [c0, 1], [c1, 1], [c1, -1]].forEach(([c, sgn], j) => { const x = c[0] + nx[0] * W * sgn, y = c[1] + nx[1] * W * sgn; j ? g.lineTo(x, y) : g.moveTo(x, y); });
          g.closePath(); g.clip();
          g.filter = `blur(${((soft[0] + (soft[1] - soft[0]) * Math.pow(sm, 1.4)) * ctx.scale).toFixed(2)}px)`;
          const v = Math.round(255 * (alpha[0] + (alpha[1] - alpha[0]) * Math.min(sm, 1))); g.fillStyle = `rgb(${v},${v},${v})`; g.globalCompositeOperation = 'lighten';
          g.beginPath(); for (const q of polys) { q.forEach((v, j) => j ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); }
          g.fill('nonzero'); g.restore();
        }
      }
    },
    // under: the photographed frame (a target). floor: the scene-linear light the lamp did not put on the road. a: how much of the lamp's light the shadow takes.
    comp(under, { a = 1, pow = 2.2, floor = [0.004, 0.0045, 0.005], ripple = 3, tint = [1, 1, 1], seed = 0, kerb = 596 } = {}) {
      L.upload();
      ctx.pass(comp, { uBase: under, uMask: L.tex, uFloor: floor, uTint: tint, uA: a, uPow: pow, uRip: ripple, uKerb: kerb, uSeed: seed });
    },
  };
  return lay;
}
