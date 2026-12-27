#!/usr/bin/env python3
"""silhouettes.py : FLIPBOOK reel 3. The owner's ruling after reel 1: shadows in a wide shot with nobody there to cast
them read as eerie. This lays plain back-lit figures (no faces; the seller with a hat brim) onto the night-curb stills
curbD_*.png (curb.js, shadows only), standing at the feet of their shadows, and writes curbC_*.png. Rough, by hand:
the feet positions below were read off the stills. Run from video/feature/:  python3 src/flipbook/silhouettes.py
"""
from PIL import Image, ImageDraw, ImageFilter
S, D = 4, 'out/flipbook/stills/'
INK = (7, 8, 10)

def limb(d, a, b, w0, w1):
    (x0, y0), (x1, y1) = a, b
    d.polygon([(x0 - w0, y0), (x0 + w0, y0), (x1 + w1, y1), (x1 - w1, y1)], fill=255)
    d.ellipse([x1 - w1, y1 - w1, x1 + w1, y1 + w1], fill=255)

def figure(mask, fx, fy, h, hat=False, armR=None, armL=None, stride=0.0, coat=0.47):
    """feet at (fx, fy) px, h px tall. armR/armL: hand position in units of h from the feet (x right, y up), else hanging."""
    d = ImageDraw.Draw(mask)
    P = lambda u, v: ((fx + u * h) * S, (fy - v * h) * S)
    w = lambda k: k * h * S
    limb(d, P(-0.05, 0.50), P(-0.06 - stride, 0.0), w(0.045), w(0.028))
    limb(d, P(0.05, 0.50), P(0.06 + stride, 0.0), w(0.045), w(0.028))
    d.polygon([P(-0.125, 0.83), P(0.125, 0.83), P(0.115, coat), P(-0.115, coat)], fill=255)
    d.ellipse([*P(-0.125, 0.86), *P(0.125, 0.78)], fill=255)
    for side, arm in ((-1, armL), (1, armR)):
        hand = arm or (side * 0.15, 0.47)
        limb(d, P(side * 0.115, 0.81), P(*hand), w(0.036), w(0.026))
    d.rectangle([*P(-0.025, 0.89), *P(0.025, 0.83)], fill=255)
    d.ellipse([*P(-0.052, 0.99), *P(0.052, 0.865)], fill=255)
    if hat:
        d.ellipse([*P(-0.125, 0.985), *P(0.125, 0.955)], fill=255)
        d.rounded_rectangle([*P(-0.06, 1.05), *P(0.06, 0.965)], radius=w(0.015), fill=255)

def make(src, dst, buyer, seller_arm=None, keys=False, SX=249):
    im = Image.open(D + src).convert('RGB'); W, H = im.size
    m = Image.new('L', (W * S, H * S), 0)
    figure(m, SX, 306, 162, hat=True, armR=seller_arm, coat=0.36)
    if buyer: figure(m, **buyer)
    m = m.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.5))
    im.paste(Image.new('RGB', (W, H), INK), (0, 0), m)
    if keys and seller_arm:                                   # a glint where the keys hang from the seller's hand
        d = ImageDraw.Draw(im); x, y = SX + seller_arm[0] * 162, 306 - seller_arm[1] * 162 + 5
        d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(215, 215, 215)); d.line([(x, y), (x + 1, y + 7)], fill=(190, 190, 190), width=1)
    im.save(D + dst); print(D + dst)

# curbD_*: curb.js with the seller at hx 0.5 and the buyer beside the car (bx 1.9). The buyer's hands are at their
# sides throughout (the owner: the arm out to the roof was badly drawn; that staging is gone).
B = dict(fx=322, fy=306, h=152)
OUT = (0.27, 0.62)                                            # the seller's hand, held out toward the buyer
make('curbD_off.png', 'curbC_stand.png', dict(B))
make('curbD_off.png', 'curbC_keys.png', dict(B), seller_arm=OUT, keys=True)
make('curbD_step.png', 'curbC_step.png', dict(fx=306, fy=306, h=152), seller_arm=(0.2, 0.5), keys=True)
make('curbD_walk.png', 'curbC_walk.png', dict(fx=142, fy=306, h=152, stride=0.07), seller_arm=(0.2, 0.5), keys=True)
make('curbD_rim.png', 'curbC_rim.png', dict(fx=26, fy=307, h=152))
