// river.js : the page's river, drawn by the page's own routine. No imports: src/app/check.cjs loads this file as text.
//
// index.html draws its river on two canvases: #base (ghosts, bands, labels, gate numbers, the mouth's fade: drawBase)
// and #live (the drifting specks: drawLive). The film cannot use a photograph of them: the river has to be seen at
// 1.2 to 1.45 film px to one CSS px, in motion, and at any moment of the page's own animation (a clue being counted:
// the page's `anim` clock for that clue, 0 to 1). So chain(), X() and drawBase() below are the page's own, line for
// line, with the page's globals (C, D, G, colors) passed in; src/app/check.cjs draws them beside the page's own
// canvas at four moments and counts the pixels that differ. If index.html changes its river, that check fails.
// The specks are the page's too, with one change: the page moves them by a time step and re-draws a random number
// when one leaves; a scene must be a pure function of time, so here a speck's place is closed form in t and its two
// random numbers are hashed from its index and its lap.
//
//   const D = chain(model, a)                 model: { hyps: [{ w }], ev: [{ l: [..], out }] }; a: per clue 0..1 (omit: all counted)
//   drawBase(g, model, D, G, colours, opts)   g: a 2D context whose transform puts the page's #strata CSS px where you want them
//   drawSpecks(g, model, D, G, colours, t, opts)
const ease = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const clampP = p => Math.min(.999, Math.max(.001, Number.isFinite(+p) ? +p : .5));
export const pct = p => p < .01 ? (p * 100).toFixed(1) + "%" : p > .99 ? (p * 100).toFixed(1) + "%" : Math.round(p * 100) + "%";
const LET = "ABCDEF";
const monoFont = '"Spline Sans Mono", ui-monospace, Menlo, monospace';
function withAlpha(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }

export function chain(c, a) {
  const H = c.hyps, tot = H.reduce((s, h) => s + h.w, 0) || 1;
  let p = H.map(h => h.w / tot);
  const stages = [p], gates = [];
  c.ev.forEach((e, k) => {
    const L = H.map((h, i) => {
      let l = clampP(e.l[i]); if (e.out === false) l = 1 - l;
      if (a && a[k] !== undefined && a[k] < 1) l = 1 + (l - 1) * ease(a[k]);
      return l;
    });
    const joint = p.map((x, i) => x * L[i]), pe = joint.reduce((s, b) => s + b, 0);
    gates.push({ L, pe });
    p = joint.map(x => x / pe); stages.push(p);
  });
  const cum = stages.map(s => { const r = [0]; s.forEach(x => r.push(r[r.length - 1] + x)); r[r.length - 1] = 1; return r; });
  return { stages, gates, p, cum, wa: gates.map(g => Math.max(g.pe, .035)) };
}
// The page's measure(), for a river that is not on the page (the thirteen): n gates evenly down a river w by h.
export function geometry(w, h, n) {
  const d = h / (n + 1);
  return { w, h, x0: 0, W: w, cx: w / 2, top: 0, bot: h, yw: Array.from({ length: n }, (_, k) => d * (k + 1)), z: Array.from({ length: n }, () => Math.min(60, d * .34)) };
}
// x position of world-coordinate c (in reach k's layout); cN is the same world's coordinate in the next reach
export function X(G, D, k, c, cN, y) {
  const n = G.yw.length;
  if (k > 0) { const yw = G.yw[k - 1], z = G.z[k - 1]; if (y < yw + z) { const wa = D.wa[k - 1]; return G.cx + (c - .5) * G.W * (wa + (1 - wa) * ease((y - yw) / z)); } }
  if (k < n) { const yw = G.yw[k], z = G.z[k]; if (y > yw - z) { const a = G.x0 + c * G.W, b = G.cx + (cN - .5) * G.W * D.wa[k]; return a + (b - a) * ease((y - (yw - z)) / z); } }
  return G.x0 + c * G.W;
}
const reachOf = (G, y) => { let k = 0; while (k < G.yw.length && G.yw[k] <= y) k++; return k; };

// opts: labels, gateNumbers, ghosts, mouth (the fade into the verdict): all on by default, as on the page.
// y0, y1: draw only this stretch (CSS px of the strata), for a window on a long river. step: the page's 2 px.
export function drawBase(ctx, C, D, G, colors, o = {}) {
  const n = G.yw.length, H = C.hyps.length, y0 = Math.max(G.top, o.y0 ?? G.top), y1 = Math.min(G.bot, o.y1 ?? G.bot);
  if (y1 <= y0) return;
  ctx.save();
  // ghosts: where each band stood before the clue thinned it
  if (o.ghosts !== false) for (let k = 0; k < n; k++) {
    const yw = G.yw[k], z = G.z[k], ck = D.cum[k];
    if (yw + z * .9 < y0 || yw - z > y1) continue;
    for (let j = 0; j < H; j++) {
      const lost = 1 - D.gates[k].L[j]; if (lost < .01) continue;
      const g = ctx.createLinearGradient(0, yw - z, 0, yw + z * .9);
      ctx.globalAlpha = 1;
      g.addColorStop(0, withAlpha(colors.s[j], .26 * Math.pow(lost, .6))); g.addColorStop(1, withAlpha(colors.s[j], 0));
      ctx.fillStyle = g;
      const xa = G.x0 + ck[j] * G.W + 1, xb = G.x0 + ck[j + 1] * G.W - 1;
      if (xb > xa) ctx.fillRect(xa, yw - z, xb - xa, z * 1.9);
    }
  }
  // bands
  const step = o.step ?? 2, ys = []; for (let y = y0; y <= y1; y += step) ys.push(y); ys.push(y1);
  const kOf = ys.map(y => reachOf(G, y));
  for (let j = 0; j < H; j++) {
    ctx.beginPath();
    for (let i = 0; i < ys.length; i++) { const k = kOf[i]; const x = X(G, D, k, D.cum[k][j], k < n ? D.cum[k + 1][j] : 0, ys[i]) + 1; i ? ctx.lineTo(x, ys[i]) : ctx.moveTo(x, ys[i]); }
    for (let i = ys.length - 1; i >= 0; i--) { const k = kOf[i]; const xl = X(G, D, k, D.cum[k][j], k < n ? D.cum[k + 1][j] : 0, ys[i]) + 1; const x = Math.max(xl + .6, X(G, D, k, D.cum[k][j + 1], k < n ? D.cum[k + 1][j + 1] : 0, ys[i]) - 1); ctx.lineTo(x, ys[i]); }
    ctx.closePath();
    ctx.globalAlpha = 1; ctx.fillStyle = colors.paper; ctx.fill();
    ctx.globalAlpha = colors.alpha; ctx.fillStyle = colors.s[j]; ctx.fill();
  }
  ctx.globalAlpha = 1;
  // labels in the calm reaches
  if (o.labels !== false) {
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    const la = o.labelAlpha ?? 1;
    for (let k = 0; k <= n; k++) {
      const ya = k ? G.yw[k - 1] + G.z[k - 1] : G.top, yb = k < n ? G.yw[k] - G.z[k] : G.bot - 26;
      if (yb - ya < 20) continue;
      const ym = k === 0 ? Math.min(ya + 26, (ya + yb) / 2) : (ya + yb) / 2;
      if (ym < y0 - 10 || ym > y1 + 10) continue;
      for (let j = 0; j < H; j++) {
        const wpx = D.stages[k][j] * G.W; if (wpx < 20) continue;
        const x = G.x0 + (D.cum[k][j] + D.cum[k][j + 1]) / 2 * G.W;
        const t = wpx >= 62 ? LET[j] + " " + pct(D.stages[k][j]) : wpx >= 38 ? pct(D.stages[k][j]) : LET[j];
        ctx.font = "600 12px " + monoFont; ctx.lineWidth = 3.5; ctx.strokeStyle = colors.paper; ctx.globalAlpha = .8 * la; ctx.strokeText(t, x, ym);
        ctx.globalAlpha = la; ctx.fillStyle = colors.ink; ctx.fillText(t, x, ym);
      }
    }
    ctx.globalAlpha = 1;
  }
  // gate numbers
  if (o.gateNumbers !== false) {
    ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = "500 11.5px " + monoFont; ctx.fillStyle = colors.ink3; ctx.strokeStyle = colors.ink3; ctx.lineWidth = 1;
    for (let k = 0; k < n; k++) {
      const y = Math.round(G.yw[k]) + .5, xr = G.x0 + G.W;
      if (y < y0 || y > y1) continue;
      ctx.beginPath(); ctx.moveTo(G.cx + D.wa[k] * G.W / 2 + 4, y); ctx.lineTo(xr + 4, y); ctx.setLineDash([2, 3]); ctx.stroke(); ctx.setLineDash([]);
      if (G.w > 150) ctx.fillText(String(k + 1), xr + 9, y);
    }
  }
  // the mouth fades into the verdict
  if (o.mouth !== false && y1 > G.bot - 30) {
    const fade = ctx.createLinearGradient(0, G.bot - 30, 0, G.bot);
    fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgba(0,0,0,1)");
    ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = fade; ctx.fillRect(0, G.bot - 30, G.w, 34); ctx.globalCompositeOperation = "source-over";
  }
  ctx.restore();
}

/* ---------- possible worlds, drifting downstream ---------- */
const hash = (a, b, c) => { let h = (Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 7, 0x85EBCA77) ^ Math.imul(c + 13, 0xC2B2AE3D)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D) >>> 0; h ^= h >>> 12; h = Math.imul(h, 0x297A2D39) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296; };
// The page's seed(): N specks, shared between the reaches by their length; each has a speed of 16 to 36 CSS px a second.
export function seedSpecks(G, seed = 1, density = 1) {
  const n = G.yw.length, total = G.bot - G.top, P = [];
  const N = Math.round(density * Math.min(4200, Math.max(260, G.W * total / 170)));
  for (let k = 0; k <= n; k++) {
    const ya = k ? G.yw[k - 1] : G.top, yb = k < n ? G.yw[k] : G.bot, cnt = Math.round(N * (yb - ya) / total);
    for (let i = 0; i < cnt; i++) { const q = P.length; P.push({ k, q, y: hash(q, 1, seed) * (yb - ya), s: 16 + hash(q, 2, seed) * 20 }); }
  }
  return P;
}
// o.size: the speck's [w, h] in CSS px (the page: 1.8 by 3.2). o.alpha: all of them. o.y0, o.y1: the window. o.rate: time's rate.
export function drawSpecks(ctx, C, D, G, colors, P, t, o = {}) {
  const n = G.yw.length, H = C.hyps.length, [sw, sh] = o.size || [1.8, 3.2], y0 = o.y0 ?? G.top, y1 = o.y1 ?? G.bot, A = o.alpha ?? 1, seed = o.seed ?? 1;
  ctx.save();
  for (const q of P) {
    const k = q.k, ya = k ? G.yw[k - 1] : G.top, yb = k < n ? G.yw[k] : G.bot, lapLen = yb - ya + (k < n ? G.z[k] * .7 : 0);
    const run = q.y + q.s * t * (o.rate ?? 1), lap = Math.floor(run / lapLen), y = ya + run - lap * lapLen;
    if (y < y0 || y > y1) continue;
    const u = hash(q.q, 3 + 2 * lap, seed), r = hash(q.q, 4 + 2 * lap, seed);
    const cum = D.cum[k], st = D.stages[k];
    let j = 0; while (j < H - 1 && cum[j + 1] <= u) j++;
    const doomed = k < n && r > D.gates[k].L[j];
    if (!doomed && y > yb) continue;
    let x, a = .82;
    if (doomed && y > yb - G.z[k]) {
      const tt = (y - (yb - G.z[k])) / (G.z[k] * 1.7);
      x = G.x0 + u * G.W; a *= (1 - tt) * (1 - tt);
    } else {
      const v = st[j] > 0 ? (u - cum[j]) / st[j] : 0;
      const cN = k < n ? D.cum[k + 1][j] + v * D.stages[k + 1][j] : 0;
      x = X(G, D, k, u, cN, y);
      if (k > 0) a *= Math.min(1, (y - ya) / 30);
      if (k < n) a *= Math.min(1, Math.max(0, (yb - y) / 12));
      else a *= Math.min(1, Math.max(0, (yb - y) / 34));
    }
    if (a <= .02) continue;
    if (o.emit) { o.emit(x, y, j, a * A); continue; }             // the film's use: the same specks, drawn by the caller (as lights, through a camera)
    ctx.globalAlpha = a * A; ctx.fillStyle = colors.s[j]; ctx.fillRect(x - sw / 2, y - sh / 2, sw, sh);
  }
  ctx.restore();
}
