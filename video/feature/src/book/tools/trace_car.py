# trace_car.py : the kit's three-quarter car, worked out from the photographed car itself (ruling 35: one car).
# It rebuilds the body of src/world/glsl.js (the side profile of dims.js, its cross-section and its bowed plan) as
# a cloud of points, looks at it through Shot K's camera (src/world/world.js SHOT_K) and writes what a drawing
# needs, in Shot K's frame pixels, to src/book/car_k.js: the silhouette, the nose plane, the side glass and the
# windscreen, the wheels as true projected circles, the arches, the sill, the door cuts, the shoulder line.
#   node -e "import('./src/world/dims.js').then(d=>require('fs').writeFileSync('out/tmp/book3/dims.json',JSON.stringify(d)))"
#   out/venv/bin/python src/book/tools/trace_car.py            (writes src/book/car_k.js and out/tmp/book3/mask_k.png)
import json, sys, os
import numpy as np
from matplotlib.path import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from scipy.ndimage import gaussian_filter, binary_fill_holes

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..')
D = json.load(open(os.path.join(ROOT, 'out/tmp/book3/dims.json')))
CAR, PROFILE, DLO, PILLAR_B, WHEEL = D['CAR'], np.array(D['PROFILE']), np.array(D['DLO']), D['PILLAR_B'], D['WHEEL']
CL, HW, RW, XF, XR, ZW, TW, RIM = CAR['L'], CAR['halfW'], WHEEL / 2, CAR['xFront'], CAR['xRear'], CAR['track'], CAR['tyreHalfW'], CAR['rimR']
RA = RW + 0.05
EYE, TARGET, FOCAL = np.array([10.64, 0.75, 11.41]), np.array([-1.1, 1.30, -0.95]), 35.0
FPX = FOCAL / 24.89 * 1920

def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def crease(u): return 0.790 + 0.016 * u
def half_width(u, y):
    yc = crease(u); dy = y - 0.58
    w = HW - 0.075 * ss(0.44, 0.19, y) - 0.17 * dy * dy * (y <= yc) - 0.17 * (yc - 0.58) ** 2 * (y > yc) - 0.30 * np.maximum(y - yc, 0) - 0.16 * np.maximum(y - yc - 0.17, 0)
    w = w - 0.045 * ss(2.3, 3.9, u) * ss(0.95, 1.3, y)
    return w * (1 - 0.055 * ss(1.0, 0.0, u) - 0.04 * ss(3.3, 4.1, u))
def bow(u, z):
    z2 = np.minimum(z * z / (HW * HW), 1.6); f = ss(1.5, 0.0, u); r = ss(2.9, 4.0, u)
    return z2 * (0.17 + 0.20 * z2) * f - z2 * (0.07 + 0.11 * z2) * r
def side_coord(x, y, z):
    u = CL / 2 - x; z2 = np.minimum(z * z / (HW * HW), 1.6)
    return u - bow(u, z), y + 0.065 * z2 * ss(0.55, 0.95, y)

fwd = (TARGET - EYE) / np.linalg.norm(TARGET - EYE); right = np.cross(fwd, [0, 1, 0]); right /= np.linalg.norm(right); up = np.cross(right, fwd)
def project(P):
    P = np.atleast_2d(np.asarray(P, float)); d = P - EYE; w = d @ fwd
    return np.stack([960 + FPX * (d @ right) / w, 402 - FPX * (d @ up) / w], 1)

# ---- the body as a cloud of points
prof = Path(PROFILE)
st = 0.011
xs, ys, zs = np.arange(-2.12, 2.12, st), np.arange(0.12, 1.50, st), np.arange(-0.93, 0.93, st)
X, Y, Z = [a.ravel() for a in np.meshgrid(xs, ys, zs, indexing='ij')]
U = CL / 2 - X
su, sy = side_coord(X, Y, Z)
ins = prof.contains_points(np.stack([su, sy], 1)) & (np.abs(Z) < half_width(U, Y))
wcx = np.where(X > 0, XF, XR); rr = np.hypot(X - wcx, Y - RW)
ins &= ~((rr < RA) & (np.abs(Z) > 0.40))                                        # the wheel arches
P = np.stack([X, Y, Z], 1)[ins]; SU = su[ins]
W, H = 1920, 804
def mask_of(pts):
    q = project(pts); m = np.zeros((H, W), np.float32)
    for dx in (0, 1):
        for dy in (0, 1):
            xi = np.clip(np.floor(q[:, 0]).astype(int) + dx, 0, W - 1); yi = np.clip(np.floor(q[:, 1]).astype(int) + dy, 0, H - 1); m[yi, xi] = 1
    return binary_fill_holes(m > 0).astype(np.float32)
def simplify(p, eps):                                                            # Douglas-Peucker on an open chain
    if len(p) < 3: return p
    a, b = p[0], p[-1]; ab = b - a; L = np.hypot(*ab) or 1e-9
    d = np.abs(ab[0] * (p[:, 1] - a[1]) - ab[1] * (p[:, 0] - a[0])) / L
    i = int(d.argmax())
    if d[i] < eps: return np.array([a, b])
    return np.vstack([simplify(p[:i + 1], eps)[:-1], simplify(p[i:], eps)])
def outline(m, eps=0.7, sigma=1.2):
    g = gaussian_filter(m, sigma); cs = plt.contour(g, levels=[0.5]); segs = cs.allsegs[0]; plt.close('all')
    c = max(segs, key=len); c = c[:-1] if np.allclose(c[0], c[-1]) else c
    k = int(c[:, 0].argmin()); c = np.roll(c, -k, axis=0)                        # start at the left end, split in two so that a closed loop simplifies
    h = len(c) // 2
    out = np.vstack([simplify(c[:h + 1], eps)[:-1], simplify(np.vstack([c[h:], c[:1]]), eps)[:-1]])
    area = 0.5 * np.sum(out[:, 0] * np.roll(out[:, 1], -1) - np.roll(out[:, 0], -1) * out[:, 1])
    return out if area > 0 else out[::-1]                                        # clockwise on screen (y down)

body_m = mask_of(P)
body = outline(body_m)
face = outline(mask_of(P[SU < 0.17]), eps=1.0, sigma=3.0)                        # the nose: everything ahead of the bowed corner
SYp = sy[ins]; topv = np.vectorize(lambda u: top_y(u) if 0.02 < u < 4.0 else 9.0)
tu = np.linspace(0.03, 1.2, 60); tyv = np.array([prof.contains_points(np.stack([np.full(600, u), np.linspace(0.3, 1.5, 600)], 1)) for u in tu]); ty = np.array([np.linspace(0.3, 1.5, 600)[m].max() for m in tyv])
bonnet = outline(mask_of(P[(SU > 0.03) & (SU < 1.16) & (SYp > np.interp(SU, tu, ty) - 0.085)]), eps=1.0, sigma=2.0)   # the bonnet's crown: what faces the sky ahead of the screen
# what is under the sill and between the wheels: the car's own dark (the far wheels are in it)
under_pts = P[P[:, 1] < 0.215]
under = outline(mask_of(under_pts), eps=1.0)

# ---- the glass: the side lights on the near skin, the windscreen on the body's top surface
def on_side(u, y, inset=0.0): return np.stack([CL / 2 - u, y, half_width(u, y) - inset], 1)
def chaikin_dense(p, n=2):
    for _ in range(n):
        a, b = p, np.roll(p, -1, 0); p = np.stack([0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b], 1).reshape(-1, 2)
    return p
dlo = chaikin_dense(DLO, 1)
front = dlo.copy(); rear = dlo.copy()
def clip_u(poly, lo, hi):                                                        # the daylight opening between two distances back from the nose
    pa = Path(poly); n = 400; out = []
    us = np.linspace(lo, hi, 40)
    top, bot = [], []
    for u in us:
        yy = np.linspace(0.8, 1.5, n); inn = pa.contains_points(np.stack([np.full(n, u), yy], 1))
        if inn.any(): top.append([u, yy[inn].max()]); bot.append([u, yy[inn].min()])
    return np.array(top + bot[::-1])
g_front = clip_u(DLO, DLO[:, 0].min(), PILLAR_B - 0.05); g_rear = clip_u(DLO, PILLAR_B + 0.05, DLO[:, 0].max())
glass = [simplify(np.vstack([project(on_side(g[:, 0], g[:, 1])), project(on_side(g[:1, 0], g[:1, 1]))]), 0.5)[:-1] for g in (g_rear, g_front)]
# the top of the profile as a function of distance back from the nose (for the screen and the bonnet)
def top_y(u):
    yy = np.linspace(0.3, 1.5, 600); inn = prof.contains_points(np.stack([np.full(600, u), yy], 1)); return yy[inn].max()
def on_top(sx, z):                                                               # a point of the upper skin: profile distance sx at lateral z
    u = sx
    for _ in range(4): u = sx + bow(np.array(u), np.array(z))
    y = top_y(sx)
    for _ in range(4): yw = y - 0.065 * min(z * z / (HW * HW), 1.6) * ss(0.55, 0.95, np.array(y));
    return [CL / 2 - float(u), float(yw), z]
def screen_poly(s0, s1, inset, ymin):
    pts = []
    zl = lambda sx: float(half_width(np.array(sx), np.array(top_y(sx)))) - inset
    S = [s for s in np.linspace(s0, s1, 14) if top_y(s) > ymin]
    for s in S: pts.append(on_top(s, zl(s)))                                     # near edge, bottom to top
    for z in np.linspace(zl(S[-1]), -zl(S[-1]), 9)[1:]: pts.append(on_top(S[-1], z))
    for s in S[::-1][1:]: pts.append(on_top(s, -zl(s)))
    for z in np.linspace(-zl(S[0]), zl(S[0]), 9)[1:-1]: pts.append(on_top(S[0], z))
    return project(pts)
screen = screen_poly(1.115, 1.765, 0.085, 0.93)

# ---- the wheels: true circles of the car, seen through the camera
def circle(cx, z, r, n=40, y=RW): a = np.linspace(0, 2 * np.pi, n, endpoint=False); return project(np.stack([cx + r * np.cos(a), y + r * np.sin(a), np.full(n, z)], 1))
def hull(p):
    p = p[np.lexsort((p[:, 1], p[:, 0]))]
    def half(q):
        h = []
        for v in q:
            while len(h) > 1 and ((h[-1][0]-h[-2][0])*(v[1]-h[-2][1]) - (h[-1][1]-h[-2][1])*(v[0]-h[-2][0])) <= 0: h.pop()
            h.append(v)
        return h
    return np.array(half(p)[:-1] + half(p[::-1])[:-1])
wheels = []
for cx in (XR, XF):
    zo, zi = ZW + TW, ZW + TW - 0.13
    petals = []
    for k in range(5):
        a = -np.pi / 2 + (k + 0.5) * 2 * np.pi / 5; c = [cx + RIM * 0.56 * np.cos(a), RW - RIM * 0.56 * np.sin(a)]
        t = np.linspace(0, 2 * np.pi, 12, endpoint=False)
        petals.append(project(np.stack([c[0] + RIM * 0.25 * np.cos(t), c[1] + RIM * 0.25 * np.sin(t), np.full(12, zo - 0.03)], 1)))
    wheels.append(dict(tyre=hull(np.vstack([circle(cx, zo, RW), circle(cx, zi, RW)])), wall=circle(cx, zo, RW), rim=circle(cx, zo, RIM + 0.012), petals=petals,
                       cap=circle(cx, zo + 0.02, 0.045, 14), arch=circle(cx, HW - 0.05, RA + 0.02), ground=project([[cx, 0, zo]])[0]))
far = [hull(np.vstack([circle(cx, -ZW - TW, RW), circle(cx, -ZW + TW, RW)])) for cx in (XR, XF)]

# ---- drawn lines, on the near skin: the shoulder, the door cuts, the handles, the sill; the roof's edge from the silhouette
line = lambda us, yf, inset=-0.004: project(on_side(np.asarray(us, float), np.asarray([yf(u) for u in us], float), inset))
shoulder = line(np.linspace(0.62, 3.98, 16), crease)
cut_b = line([PILLAR_B] * 6, lambda u: 0, 0); cut_b = project(on_side(np.full(6, PILLAR_B), np.linspace(0.97, 0.24, 6), -0.004))
cut_a = project(on_side(np.array([1.20, 1.16, 1.20, 1.36]), np.array([0.95, 0.62, 0.42, 0.26]), -0.004))
cut_c = project(on_side(np.array([3.40, 3.44, 3.30, 3.12]), np.array([1.02, 0.80, 0.70, 0.66]), -0.004))
handles = [project(on_side(np.array([u, u + 0.17]), np.array([0.875 + 0.016 * u] * 2), -0.006)) for u in (PILLAR_B - 0.33, PILLAR_B + 0.74)]
sill = project(on_side(np.linspace(0.95, 3.25, 8), np.full(8, 0.235), -0.004))
tail = project(on_side(np.array([3.70, 3.90, 3.93, 3.76]), np.array([1.00, 0.97, 0.78, 0.82]), 0.0))   # the tail lamp, on the near corner
t = np.linspace(0, 2 * np.pi, 20, endpoint=False)
mirror = project(np.stack([CL / 2 - 1.335 + 0.085 * np.cos(t), 1.005 + 0.062 * np.sin(t), np.full(20, 0.925 + 0.06)], 1))
mirror_foot = project([[CL / 2 - 1.30, 0.985, 0.86]])[0]
top_chain = body[(body[:, 1] < body[:, 1].min() + 26)]                              # the roof's edge: the top of the silhouette
top_chain = top_chain[np.argsort(top_chain[:, 0])]
bonnet_lip = body[(body[:, 0] > screen[:, 0].max() - 6) & (body[:, 1] < project(on_side(np.array([0.3]), np.array([0.70])))[0, 1])]
bonnet_lip = bonnet_lip[np.argsort(bonnet_lip[:, 0])]
contact = dict(y_rear=float(wheels[0]['ground'][1]), y_front=float(wheels[1]['ground'][1]), x_rear=float(wheels[0]['ground'][0]), x_front=float(wheels[1]['ground'][0]))

r = lambda a: [[round(float(x), 1), round(float(y), 1)] for x, y in np.asarray(a)]
out = dict(body=r(body), face=r(face), bonnet=r(bonnet), under=r(under), glass=[r(g) for g in glass], screen=r(screen),
           wheels=[dict(tyre=r(w['tyre']), wall=r(w['wall']), rim=r(w['rim']), petals=[r(p) for p in w['petals']], cap=r(w['cap']), arch=r(w['arch'])) for w in wheels],
           far=[r(f) for f in far], shoulder=r(shoulder), cuts=[r(cut_a), r(cut_b), r(cut_c)], handles=[r(h) for h in handles], sill=r(sill), tail=r(tail),
           mirror=r(mirror), mirrorFoot=r([mirror_foot])[0], roof=r(top_chain), lip=r(bonnet_lip), contact=contact)
js = ('// car_k.js : written by src/book/tools/trace_car.py. Do not edit. The car of Shot K (src/world/dims.js and the body\n'
      '// of src/world/glsl.js) seen through Shot K\'s camera, in Shot K\'s frame pixels: what things.js carQuarter draws.\n'
      'export const K = ' + json.dumps(out, separators=(',', ':')).replace('],"', '],\n  "').replace('},"', '},\n  "') + ';\n')
open(os.path.join(ROOT, 'src/book/car_k.js'), 'w').write(js)
import PIL.Image as Im
Im.fromarray((body_m * 255).astype(np.uint8)).save(os.path.join(ROOT, 'out/tmp/book3/mask_k.png'))
print('body', len(body), 'face', len(face), 'under', len(under), 'glass', [len(g) for g in glass], 'screen', len(screen), 'roof', len(top_chain), 'lip', len(bonnet_lip))
print('bbox', body.min(0), body.max(0), 'contact', contact)
