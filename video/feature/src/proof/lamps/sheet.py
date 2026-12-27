# sheet.py : contact sheets for the lamps proof.  sheet.py OUT COLS [--crop x0,y0,x1,y1] [--w N] label=file ...
import sys
from PIL import Image, ImageDraw, ImageFont
a = sys.argv[1:]; out, cols = a[0], int(a[1]); a = a[2:]
crop = None; W = None
while a and a[0].startswith('--'):
    if a[0] == '--crop': crop = tuple(int(x) for x in a[1].split(','))
    if a[0] == '--w': W = int(a[1])
    a = a[2:]
items = [x.split('=', 1) for x in a]
ims = []
for lab, f in items:
    im = Image.open(f).convert('RGB')
    if crop: im = im.crop(crop)
    if W: im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    ims.append((lab, im))
w, h = ims[0][1].size; pad = 6; bar = 22
rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * (w + pad) + pad, rows * (h + bar + pad) + pad), (0, 0, 0))
d = ImageDraw.Draw(S)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 14)
except Exception: font = ImageFont.load_default()
for i, (lab, im) in enumerate(ims):
    x = pad + (i % cols) * (w + pad); y = pad + (i // cols) * (h + bar + pad)
    S.paste(im, (x, y + bar)); d.text((x + 2, y + 3), lab, fill=(200, 200, 200), font=font)
S.save(out); print(out, S.size)
