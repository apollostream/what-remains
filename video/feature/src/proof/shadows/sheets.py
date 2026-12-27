# sheets.py : PROOF "shadows". Builds the three contact sheets from the half-size stills of one round.
#   out/venv/bin/python src/proof/shadows/sheets.py out/proof/shadows/r6
# a.png: the last pose whole, the honest reference (round 1), then the eight poses as 2x crops of the road.
# b.png: one pose whole, then the twelve poses as 2x crops.   c.png: the twelve poses whole, then the hat alone across the no.
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
R = sys.argv[1]; OUT = os.path.dirname(R.rstrip('/'))
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 17)
except Exception: F = ImageFont.load_default()
def label(im, text, xy=(6, 4)):
    d = ImageDraw.Draw(im); w = d.textlength(text, font=F); d.rectangle([xy[0] - 4, xy[1] - 2, xy[0] + w + 4, xy[1] + 21], fill=(20, 20, 20)); d.text(xy, text, font=F, fill=(235, 235, 225)); return im
def grid(ims, cols, gap=4, bg=(40, 16, 16)):
    w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
    S = Image.new('RGB', (cols * w + (cols - 1) * gap, rows * h + (rows - 1) * gap), bg)
    for i, im in enumerate(ims): S.paste(im, ((i % cols) * (w + gap), (i // cols) * (h + gap)))
    return S
def stack(parts, gap=6, bg=(40, 16, 16)):
    W = max(p.size[0] for p in parts); S = Image.new('RGB', (W, sum(p.size[1] for p in parts) + gap * (len(parts) - 1)), bg); y = 0
    for p in parts: S.paste(p, (0, y)); y += p.size[1] + gap
    return S
def crop2(f, box, k=2): return Image.open(f).convert('RGB').crop(box).resize((int((box[2] - box[0]) * k), int((box[3] - box[1]) * k)), Image.LANCZOS)
tsec = lambda f: float(os.path.basename(f).split('_t')[1].split('_')[0])

A = sorted(glob.glob(f'{R}/a_t*.png')); B = sorted(glob.glob(f'{R}/b_t*.png')); C = sorted(glob.glob(f'{R}/c_t*.png'))
if A:
    box = (0, 282, 460, 402)
    whole = label(Image.open(A[-1]).convert('RGB'), f'(a) pose 8 of 8, {tsec(A[-1]):.0f} s: the whole frame, half size. Shot K stored frame, untouched, under drawn shadows')
    hon = Image.open(f'{OUT}/r1/honest_t0000.000_s0.5.png').convert('RGB').crop((40, 282, 500, 402)).resize((920, 240), Image.LANCZOS)
    hon = label(hon, 'reference: the TRUE shadows of two figures 3.5 m from the lamp, through this lens (kerb world, not drawn)')
    top = Image.new('RGB', (1844, 402), (40, 16, 16)); top.paste(whole, (0, 0)); top.paste(hon, (964, 81))
    tiles = [label(crop2(f, box), f'a{i + 1}  {tsec(f):.0f} s') for i, f in enumerate(A)]
    stack([top, grid(tiles, 2)]).save(f'{OUT}/a.png'); print(f'{OUT}/a.png')
if B:
    box = (0, 285, 460, 402)
    whole = label(Image.open(B[8]).convert('RGB'), f'(b) pose 9 of 12, {tsec(B[8]):.0f} s: the whole frame, half size. Night rig of kA_night at 1.8 s, Shot K lens')
    whole2 = label(Image.open(B[1]).convert('RGB'), f'(b) pose 2 of 12, {tsec(B[1]):.0f} s')
    top = Image.new('RGB', (1924, 402), (40, 16, 16)); top.paste(whole2, (0, 0)); top.paste(whole, (964, 0))
    tiles = [label(crop2(f, box), f'b{i + 1}  {tsec(f):.0f} s') for i, f in enumerate(B)]
    stack([top.crop((0, 0, 1844, 402)), grid(tiles, 2)]).save(f'{OUT}/b.png'); print(f'{OUT}/b.png')
if C:
    tiles = [label(Image.open(f).convert('RGB').resize((634, 265), Image.LANCZOS), f'c{i + 1}  {tsec(f):.2f} s') for i, f in enumerate(C)]
    hat = [label(crop2(f, (500, 30, 800, 215), 1.2), f'c{i + 1}  {tsec(f):.2f} s') for i, f in enumerate(C) if i >= 7]
    stack([grid(tiles, 3), grid(hat, 5)]).save(f'{OUT}/c.png'); print(f'{OUT}/c.png')
