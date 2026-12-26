#!/usr/bin/env python
"""measure.py : the title designer's measurements on stills (titles bible T2, T3, T4, T12).
  python src/type/measure.py hairline CLEAN.png FRAME.png [FRAME.png ...]
      CLEAN is the card with grain off. Thin horizontal strokes (ink runs 1 or 2 px tall and at least 6 px long: the
      crossbars of t and e, the serifs) are found on it. On every FRAME (a rendered or a decoded frame of the same
      card) it reports how much of the ink those strokes keep (T2 wants 0.70 before the encoder, T3 0.60 after),
      whether any is broken, and the frame-to-frame deviation on hairlines against thick strokes (T3: at most 1.5 times).
  python src/type/measure.py contrast FILE x0 y0 x1 y1 [dark]
      WCAG contrast of the type in the box against the 90th percentile of its ground (T4). 'dark': dark type on light.
  python src/type/measure.py still A.png B.png      number of differing pixels (T12, with grain off: must be 0).
"""
import sys, numpy as np
from PIL import Image
load = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(float)
def lum(a):
    c = a / 255.0; c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return c @ np.array([0.2126, 0.7152, 0.0722])
def hairline(clean, frames):
    c = load(clean).mean(2); ground = np.median(c); far = c[np.abs(c - ground) > 40]
    ink = np.median(far); k = (c - ground) / (ink - ground); m = k > 0.5
    up = np.zeros_like(m); up[1:] = m[:-1]; dn = np.zeros_like(m); dn[:-1] = m[1:]; dn2 = np.zeros_like(m); dn2[:-2] = m[2:]
    top = m & ~up; thin = top & (~dn | ~dn2)                        # the top pixel of a vertical run of 1 or 2
    runs = []
    for y in np.where(thin.any(1))[0]:
        xs = np.where(thin[y])[0]; s = xs[0]; p = s
        for x in list(xs[1:]) + [-9]:
            if x != p + 1:
                if p - s + 1 >= 6: runs.append((y, s, p))
                s = x
            p = x
    er = m.copy()
    for d in range(1, 4): er[d:] &= m[:-d]; er[:-d] &= m[d:]; er[:, d:] &= m[:, :-d]; er[:, :-d] &= m[:, d:]
    print(f'{clean}: ground {ground:.0f} ink {ink:.0f}; {len(runs)} thin horizontal strokes, {int(er.sum())} thick-stroke pixels')
    stack = []
    for f in frames:
        a = load(f).mean(2); kk = (a - ground) / (ink - ground); stack.append(kk)
        peak = np.array([np.maximum(kk[y, s:p + 1], kk[min(y + 1, kk.shape[0] - 1), s:p + 1]) for y, s, p in runs], dtype=object)
        med = np.array([np.median(v) for v in peak]); worst = np.array([v.min() for v in peak])
        print(f'  {f[-28:]:28s} hairline ink: median {np.median(med):.2f}  10th pct {np.percentile(med, 10):.2f}  weakest stroke {med.min():.2f}  broken (a pixel under 0.3): {int((worst < 0.3).sum())} of {len(runs)}')
    if len(stack) > 2:
        s = np.stack(stack).std(0) * abs(ink - ground); hm = np.zeros_like(m)
        for y, a, b in runs: hm[y, a:b + 1] = True
        print(f'  frame-to-frame deviation, codes: hairline {s[hm].mean():.2f}  thick stroke {s[er].mean():.2f}  ratio {s[hm].mean() / s[er].mean():.2f}')
def contrast(f, x0, y0, x1, y1, dark=False):
    l = lum(load(f))[y0:y1, x0:x1]; t = np.percentile(l, 0.5 if dark else 99.5); med = np.median(l)
    m = np.abs(l - med) > 0.35 * abs(t - med)                     # the type and its antialiased edge ...
    for d in (1, 2, 3): m[d:] |= m[:-d].copy(); m[:-d] |= m[d:].copy(); m[:, d:] |= m[:, :-d].copy(); m[:, :-d] |= m[:, d:].copy()
    g = l[~m] if (~m).sum() > 50 else l                           # ... are not its ground
    b = np.percentile(g, 10 if dark else 90)
    r = (max(t, b) + 0.05) / (min(t, b) + 0.05); print(f'{f[-34:]:34s} type {t:.4f} ground({"p10" if dark else "p90"}) {b:.4f}  {r:.1f} to 1'); return r
if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__)
    elif a[0] == 'hairline': hairline(a[1], a[2:])
    elif a[0] == 'contrast': contrast(a[1], *map(int, a[2:6]), dark=len(a) > 6)
    elif a[0] == 'still': print(int((load(a[1]) != load(a[2])).any(2).sum()), 'pixels differ')
