import sys, os, json, hashlib, numpy as np
sys.argv = ['x', 'none']; exec(open(os.path.join(os.path.dirname(__file__), 'draft_sheets.py')).read().split("mode = sys.argv[1]")[0])
A = lambda im: np.asarray(im).astype(np.float32)
# 1. Shot K: four uses, 120 frames each, must be equal
uses = [60, 2760, 7200, 12924]; ref = None; res = []
for u in uses:
    g = grab(list(range(u, u + 120))); h = [hashlib.md5(g[f].tobytes()).hexdigest() for f in range(u, u + 120)]
    if ref is None: ref = h
    res.append(sum(a == b for a, b in zip(ref, h)))
print('Shot K: frames equal to the first use, of 120:', res)
# 2. matched frames and every cut: mean code, mean abs difference, hue
def stat(im):
    a = A(im); y = a @ np.array([0.2126, 0.7152, 0.0722], np.float32); return y.mean(), a.reshape(-1, 3).mean(0)
sh = TL['shots']; rows = []
fr = []
for a, b in zip(sh, sh[1:]): f = round(b['start'] * 24); fr += [f - 1, f]
g = grab(fr)
print('cut                              frame   Y before > after   jump   mean|diff|  R/B before > after')
for a, b in zip(sh, sh[1:]):
    f = round(b['start'] * 24); ya, ca = stat(g[f - 1]); yb, cb = stat(g[f]); d = np.abs(A(g[f - 1]) - A(g[f])).mean()
    print('%-15s > %-15s %6d  %6.1f > %6.1f  %+6.1f  %6.2f     %.2f > %.2f' % (a['id'], b['id'], f, ya, yb, yb - ya, d, ca[0] / max(cb[2] * 0 + ca[2], 1), cb[0] / max(cb[2], 1)))
