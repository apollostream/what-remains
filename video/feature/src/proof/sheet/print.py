"""PROOF "sheet": overprint the plates like a printmaker.
  print.py <version> [--law beer|cover|mix] [--tag name]
Plates are the engine's half-size stills (plates.sh). The shared drawing is the base (the paper state: window lit,
drive empty). Each ending's plate is what its picture adds in ink over the base: R_i = F_i / base, in linear light.
An ending with share p is printed as passes of thin ink out of a fixed total, each pass slightly out of register:
  beer : transmittance R^(n/N)      (Beer-Lambert: n passes of an ink N of which make full strength)
  cover: 1 - (n/N)(1 - R)           (halftone coverage)
Shares only from truth/facts.mjs (read through node)."""
import os, sys, json, subprocess, numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
OUT = ROOT + '/out/proof/sheet'
F = json.loads(subprocess.check_output(['node', '-e', "import('%s/truth/facts.mjs').then(f=>console.log(JSON.stringify({STAGE:f.STAGE,L:f.L,HYP:f.HYP.map(h=>h.key)})))" % ROOT]))
STAGE, LK = np.array(F['STAGE']), np.array(F['L'])
ORDER = ['sound', 'tow', 'hood', 'empty']          # facts order: sound, fault (the tow), accident (hood up in rain), other (empty drive)
lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
enc = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - 0.055)
def load(v, name): return lin(np.asarray(Image.open(f'{OUT}/plates/v{v}_{name}_t0001.000_s0.5.png').convert('RGB'), dtype=np.float64) / 255)
def shift(a, dx, dy):
    return np.roll(np.roll(a, dy, 0), dx, 1)
def plates(v):
    """base: the paper state (window lit). D: what putting the light out does to it (dark / base). R: each ending's
    ink over its own state (the sound car over the lit base; the others over the dark one)."""
    base = load(v, 'base')
    if int(v) < 2: return base, None, [np.clip(load(v, n) / np.maximum(base, 1e-4), 0.0, 1.0) for n in ORDER]
    dark = load(v, 'dark'); D = np.clip(dark / np.maximum(base, 1e-4), 0, 1)
    R = [np.clip(load(v, n) / np.maximum(base if n == 'sound' else dark, 1e-4), 0.0, 1.0) for n in ORDER]
    return base, D, R
WINDOW = 'cover'
OFFS = [[(0, 0), (2, -1), (-1, 1)], [(0, 0), (-3, 1), (2, 2)], [(0, 0), (3, 0), (-2, -1)], [(0, 0), (-2, -2), (1, 2)]]
def impress2(base, D, R, w, law='beer', reg=1.0):
    """v2+: the light is paper left bare, so it follows coverage exactly (the window is lit in w[0] parts of what is
    left, scaled to the ink on the sheet); the things in the drive are ink, three impressions each, out of register."""
    tot = sum(w); out = base * (1 - (tot - w[0]) * (1 - D)) if tot <= 1.0001 else base
    if WINDOW == 'area':
        # v5: in the pane itself coverage is drawn as area, at full strength: the dark passes close across the window
        # from the right like a curtain and the light keeps w[0] / tot of its width (pane: x 453..506, y 214..268 at half size)
        x0, x1, y0, y1 = 453, 506, 214, 269; lit = w[0] / tot; edge = x0 + lit * (x1 - x0)
        cov = np.clip(np.arange(base.shape[1]) - edge + 0.5, 0, 1)[None, :, None] * np.ones((base.shape[0], 1, 1))
        wob = np.sin(np.arange(base.shape[0]) * 0.21) * 0.7                                   # a hand-cut edge, fixed
        cov = np.clip(np.arange(base.shape[1])[None, :] - (edge + wob[:, None]) + 0.5, 0, 1)[..., None]
        pane = np.zeros(base.shape[:2], bool); pane[y0:y1, x0:x1] = True
        out = np.where(pane[..., None], base * (1 - cov * (1 - D)), out)
    # when the sheet is under-inked (passes pulled, not yet inked back) the dark passes are simply fewer: the window brightens
    for i, r in enumerate(R):
        for (dx, dy) in OFFS[i]:
            s = shift(r, int(round(dx * reg)), int(round(dy * reg))); q = w[i] / 3
            out = out * (s ** q if law == 'beer' else 1 - q * (1 - s) if law == 'cover' else 0.5 * s ** q + 0.5 * (1 - q * (1 - s)))
    return out
def impress(base, R, w, law='beer', passes=6, reg=1.6, seed=5, strength=None):
    """w: ink weights of the four endings (1 = full strength). Each ending goes down in `passes` impressions,
    each at its own small offset (fixed per ending and impression: registration never boils)."""
    rnd = np.random.RandomState(seed)
    offs = [[(int(round(rnd.normal(0, reg))), int(round(rnd.normal(0, reg * 0.6)))) for _ in range(passes)] for _ in R]
    out = base.copy()
    for i, r in enumerate(R):
        for (dx, dy) in offs[i]:
            s = shift(r, dx, dy); q = w[i] / passes
            if law == 'beer': out = out * s ** q
            elif law == 'cover': out = out * (1 - q * (1 - s))
            else: out = out * (0.5 * s ** q + 0.5 * (1 - q * (1 - s)))
    return out
def paper(img, seed=1, amt=0.012):
    rnd = np.random.RandomState(seed); return np.clip(img + rnd.normal(0, amt, img.shape[:2])[..., None], 0, 1)
def save(a, path): Image.fromarray((np.clip(enc(a), 0, 1) * 255 + 0.5).astype(np.uint8)).save(path); return path
def contact(imgs, cols, path, gap=6, bg=20):
    h, w = imgs[0].shape[:2]; rows = -(-len(imgs) // cols)
    S = np.full((rows * h + (rows - 1) * gap, cols * w + (cols - 1) * gap, 3), bg / 255.0)
    for k, im in enumerate(imgs):
        y, x = (k // cols) * (h + gap), (k % cols) * (w + gap); S[y:y + h, x:x + w] = enc(im)
    Image.fromarray((np.clip(S, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path); return path
if __name__ == '__main__':
    a = sys.argv[1:]; v = a[0]; law = a[a.index('--law') + 1] if '--law' in a else 'beer'; tag = a[a.index('--tag') + 1] if '--tag' in a else f'v{v}_{law}'
    if '--area' in a: WINDOW = 'area'
    base, D, R = plates(v)
    if D is not None: _imp = impress; impress = lambda b, R, w, law: impress2(b, D, R, w, law)
    stills = [paper(impress(base, R, STAGE[k], law)) for k in range(4)]
    for k, s in enumerate(stills): save(s, f'{OUT}/{tag}_k{k}_{round(STAGE[k][0]*1000)/10}.png')
    print(contact(stills, 2, f'{OUT}/{tag}_sheet4.png'))
    # the strip from 46 to 11: the mechanic's no pulls passes off (each ending keeps L of its ink), then the sheet is inked back up
    keep = LK[2]; fr = []
    for j in range(8):
        if '--pull' in a:                                   # pulled first (the sheet goes pale), then inked back
            if j < 5: u = j / 4; w = STAGE[2] * (1 + (keep - 1) * u)
            else: u = (j - 4) / 3; w0 = STAGE[2] * keep; w = w0 * (1 + (1 / w0.sum() - 1) * u)
        else:                                               # facts.gate(2, s).leave: pulled and inked back in the same stroke
            u = j / 7; w = STAGE[2] * (1 + (keep - 1) * u); w = w / w.sum()
        fr.append(paper(impress(base, R, w, law)))
    print(contact(fr, 4, f'{OUT}/{tag}_strip_46_11.png'))
    print(contact([base] + [base * r for r in R], 5, f'{OUT}/{tag}_plates.png'))
