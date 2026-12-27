// type_standin.js : FOR LOOKING ONLY (opts.standin). Not the film's type: the film's type is src/type/type.js (ruling 17).
// While the kit cannot be imported against a new src/events.json, this lets the lot unit judge where the kit's
// texts will stand over the lot. Same calls, same strings and times (read from events.json), plain setting.
export function makeStandin(events) {
  const F = 1 / 24, tx = id => events.text.find(e => e.id === id), clamp = x => Math.min(1, Math.max(0, x));
  const C = { ink: '#eef1ec', ink2: '#aab1aa', ink3: '#9aa29b', hue: ['#338ced', '#e76624', '#00a888', '#d28e05'] }, SIZE = { small: 18, tag: 24, name: 28, lead: 46, line: 72 };
  const fade = (T, t0, t1) => T < t0 || T >= t1 ? { a: 0, rise: 0 } : { a: Math.min(clamp((T - t0) / (12 * F)), clamp((t1 - T) / (8 * F))), rise: Math.round(6 * (1 - clamp((T - t0) / (12 * F)))) };
  const set = (g, font, text, x, y, { align = 'left', colour = C.ink, alpha = 1 } = {}) => { if (alpha <= 0) return; g.save(); g.globalAlpha *= alpha; g.font = font; g.textAlign = align === 'centre' ? 'center' : align;
    g.shadowColor = 'rgba(7,9,11,0.9)'; g.shadowBlur = 8; g.fillStyle = colour; g.fillText(text, x, y); g.fillText(text, x, y); g.restore(); };
  const mono = (g, text, x, y, px, o = {}) => set(g, `${o.weight || 500} ${px}px "Spline Sans Mono"`, text, x, y, o);
  const ev = id => { const e = tx(id); return e ? [e.f0 * F, e.f1 * F, e] : [1e9, 1e9, null]; };
  const NAMES = [['A sound car', 'at a fair price'], ['A known fault'], ['Hidden damage'], ['Something else']];
  return { C, SIZE, fade, mono,
    counterAt(T) { for (const id of ['T05', 'T11']) { const [a, b, e] = ev(id); if (e && T >= a && T < b && !(e.hidden || []).some(h => T >= h.f0 * F && T < h.f1 * F)) return { lit: e.lit, of: e.of, string: e.string };
      } const [, b] = ev('T05'), [a2] = ev('T11'); return T >= b && T < a2 ? { lit: null, of: 100 } : null; },
    counter(ctx, g, T, o = {}) { const s = this.counterAt(T); if (!s) return; mono(g, s.lit === null ? `CURBS LIT ${o.lit} OF 100` : s.string, 1824, 756, 24, { align: 'right', colour: C.ink3 }); },
    groupLabels(ctx, g, T, o) { ['T06a', 'T06b', 'T06c', 'T06d'].forEach((id, i) => { const [a, b, e] = ev(id), [, nb] = ev('T06' + 'efgh'[i]); if (!e) return;
      const fc = fade(T, a, b), fn = fade(T, a, nb); mono(g, e.string, o.x[i], o.yCount + fc.rise, 72, { align: 'centre', colour: C.hue[i], alpha: fc.a });
      NAMES[i].forEach((s, j) => set(g, '500 28px "Hanken Grotesk"', s, Math.min(o.x[i], 1896 - 95), o.yName + j * 35 + fn.rise, { align: 'centre', alpha: fn.a })); }); },
    plate(ctx, g, T, o) { const [a, b, e] = ev('T10a'); if (!e) return; const f = fade(T, a, b); e.figures.forEach((s, i) => mono(g, s, o.x[i], o.y + f.rise, 24, { align: 'centre', colour: C.hue[i], alpha: f.a, weight: 600 }));
      mono(g, tx('T10b').string, 960, o.y + 30 + f.rise, 18, { align: 'centre', colour: C.ink2, alpha: f.a }); },
    stonesTag(ctx, g, T) { const [a, b, e] = ev('T07'); if (!e) return; const f = fade(T, a, b); mono(g, e.string, 304, 756 + f.rise, 24, { colour: C.ink2, alpha: f.a }); },
    rule(ctx, g, T, o) { ['T08a', 'T08b'].forEach((id, i) => { const [a, b, e] = ev(id); if (!e) return; const f = fade(T, a, b + 1); set(g, 'italic 400 72px "Bodoni Moda"', e.string, 960, o.y[i], { align: 'centre', alpha: Math.min(1, f.a * 2) }); }); },
  };
}
