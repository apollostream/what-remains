# PROOF: contact strips. top row: upstream-looking proof; bottom row: the film as it is (draft 4), same times.
import sys, glob
from PIL import Image, ImageDraw, ImageFont
O = 'out/proof/river_upstream/'
SETS = {'weir': [(286, 'approach'), (287.4, 'first contact'), (289.75, 'mid-contact'), (293.5, 'survivors through'), (313, 'levelling'), (320, 'after, readout')],
        'door': [(361.8, 'approach'), (362.8, 'first contact'), (364, 'mid-contact'), (366.3, 'survivors through'), (372, 'levelling'), (377, 'after, readout')]}
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 20)
except Exception: F = ImageFont.load_default()
W, H, L = 960, 402, 30
for name, ts in SETS.items():
    sheet = Image.new('RGB', (3 * W, 4 * (H + L)), (20, 20, 20)); d = ImageDraw.Draw(sheet)
    for row, kind in enumerate(['PROOF lens upstream', 'FILM now (draft 4)']):
        for j, (t, lab) in enumerate(ts):
            if row == 0: im = Image.open(O + 'raw/up_t%s_s0.5.png' % ('%.3f' % t).rjust(8, '0')).convert('RGB')
            else:
                im = Image.open(O + 'film/film_%s.png' % (('%g' % t))).convert('RGB'); y0 = (im.height - H) // 2; im = im.crop((0, y0, W, y0 + H))
            x, y = (j % 3) * W, (row * 2 + j // 3) * (H + L)
            sheet.paste(im, (x, y + L)); d.text((x + 8, y + 4), '%s   %d:%05.2f (%.2f s)   %s' % (kind, t // 60, t % 60, t, lab), fill=(255, 255, 255) if row == 0 else (255, 200, 120), font=F)
    sheet.save(O + name + '_compare.png'); print(O + name + '_compare.png', sheet.size)
