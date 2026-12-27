#!/usr/bin/env python3
"""plates.py : FLIPBOOK stills for the one grammar of the three clues (ruling 57): beat 2, THE RULE, as a four-number
plate in draft 3's plate style (a small title, then how often each kind of car does this, in the kind's colour, over
the count picture). The numbers and colours are read from truth/facts.mjs --json; nothing is typed here.
Also the framed white lamp for "one of those curbs" (the owner: it must not be a blue one).
Run from video/feature/:  python3 src/flipbook/plates.py     writes out/flipbook/stills/plate_{price,folder,mechanic}.png, lot_white_framed.png
"""
import json, subprocess, os
from PIL import Image, ImageDraw, ImageFont
D, OUT, TMP = 'out/what-remains-draft3.mp4', 'out/flipbook/stills/', 'out/flipbook/cache/'
F = json.loads(subprocess.run(['node', 'truth/facts.mjs', '--json'], capture_output=True, text=True, check=True).stdout)
COL = [h['colour'] for h in F['HYP']]
def font(path, size, wght):
    f = ImageFont.truetype(path, size)
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f
NUM, TTL = font('src/fonts/SplineSansMono[wght].ttf', 30, 500), font('src/fonts/HankenGrotesk[wght].ttf', 17, 500)
def grab(t):
    os.makedirs(TMP, exist_ok=True); p = f'{TMP}plate_base_{t}.png'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', D, '-frames:v', '1', p], check=True)
    return Image.open(p).convert('RGB')
def plate(name, t, clue, title, xs, y):
    im = grab(t); d = ImageDraw.Draw(im)
    w = d.textlength(title, font=TTL); d.text(((xs[0] + xs[-1]) / 2 - w / 2, y - 34), title, font=TTL, fill=(232, 232, 232))
    for x, v, c in zip(xs, F['CLUES'][clue]['L_PCT'], COL):
        s = f'.{v:02d}'; w = d.textlength(s, font=NUM); d.text((x - w / 2, y), s, font=NUM, fill=c)
    im.save(OUT + name); print(OUT + name, F['CLUES'][clue]['L_PCT'])
plate('plate_price.png', 204, 0, 'How often the price is this low', [255, 550, 690, 815], 150)
plate('plate_folder.png', 275, 1, 'How often there is a full folder', [185, 440, 650, 835], 205)
plate('plate_mechanic.png', 352, 2, 'How often the seller minds a mechanic', [230, 580, 770, 895], 222)
# one curb framed, before any colour
im = grab(152); d = ImageDraw.Draw(im); x, y = FRAMED = (484, 288)
d.line([(x - 22, y + 14), (x - 12, y - 20), (x + 26, y - 20), (x + 20, y + 14), (x - 22, y + 14)], fill=(240, 240, 240), width=2)
im.save(OUT + 'lot_white_framed.png'); print(OUT + 'lot_white_framed.png')
