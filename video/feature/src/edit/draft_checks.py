# draft_checks.py : continuity of a rendered draft, measured on its lossless chunks (DRAFT=draft3 by default).
#   python src/edit/draft_checks.py            Shot K's four uses, then every boundary of the timeline
# For each boundary: mean code before and after, the jump, the mean difference, and the 99.9th percentile of the
# difference after a 2 px blur (so grain does not count), set beside the same figure for the frame pair before and
# the pair after (what the shots do anyway from one frame to the next: a matched cut is no worse than those).
import sys, os, json, hashlib, numpy as np
from PIL import ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.argv = ['x', 'none']; exec(open(os.path.join(HERE, 'draft_sheets.py')).read().replace('os.path.dirname(__file__)', repr(HERE)).split("mode = sys.argv[1]")[0])
A = lambda im: np.asarray(im).astype(np.float32)
uses = [k['f0'] for k in EV['shot_k']]; ref = None; res = []
for u in uses:
    g = grab(list(range(u, u + 120))); h = [hashlib.md5(g[f].tobytes()).hexdigest() for f in range(u, u + 120)]
    if ref is None: ref = h
    res.append(sum(a == b for a, b in zip(ref, h)))
print('Shot K: frames equal to the first use, of 120:', res)
sh = TL['shots']; fr = []
for a, b in zip(sh, sh[1:]): f = round(b['start'] * 24); fr += [f - 2, f - 1, f, f + 1]
g = grab(fr)
def stat(im): a = A(im); return (a @ np.array([0.2126, 0.7152, 0.0722], np.float32)).mean(), a.reshape(-1, 3).mean(0)
def d99(p, q): return np.percentile(np.abs(A(p.filter(ImageFilter.GaussianBlur(2))) - A(q.filter(ImageFilter.GaussianBlur(2)))).max(2), 99.9)
print('boundary                              frame  kind      Y before > after   jump  mean|d|  d99 at the cut (pair before, pair after)   R/B before > after')
for a, b in zip(sh, sh[1:]):
    f = round(b['start'] * 24); ya, ca = stat(g[f - 1]); yb, cb = stat(g[f]); d = np.abs(A(g[f - 1]) - A(g[f])).mean()
    tr = (b.get('transition') or {}).get('type', 'cut'); same = a['scene'] == b['scene']
    print('%-17s > %-17s %6d  %-8s %6.1f > %6.1f  %+6.1f  %6.2f   %5.0f (%3.0f, %3.0f)%s   %.2f > %.2f' % (a['id'], b['id'], f, tr if not same or tr != 'cut' else 'one take', ya, yb, yb - ya, d,
        d99(g[f - 1], g[f]), d99(g[f - 2], g[f - 1]), d99(g[f], g[f + 1]), '' , ca[0] / max(ca[2], 1), cb[0] / max(cb[2], 1)))
