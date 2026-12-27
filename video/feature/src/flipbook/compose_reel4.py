#!/usr/bin/env python3
"""FLIPBOOK reel 4, "The instrument": the real page (out/flipbook/stills/page, from page_stills.cjs) beside the film's
picture (the table stills). Writes out/flipbook/stills/r4i_*.png, 1920 by 1080.   python3 src/flipbook/compose_reel4.py"""
import os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
ST = os.path.join(ROOT, "out/flipbook/stills"); PG = os.path.join(ST, "page")
GROUND = (16, 19, 23)
def font(n):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",):
        if os.path.exists(p): return ImageFont.truetype(p, n)
    return ImageFont.load_default()
def page(name, crop=None, ring=None):
    im = Image.open(os.path.join(PG, name + ".png")).convert("RGB")
    if crop:
        im = im.crop(crop); k = min(960 / im.width, 1040 / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if ring:
        d = ImageDraw.Draw(im); x, y, rx, ry = ring
        for w in range(5): d.ellipse((x - rx - w, y - ry - w, x + rx + w, y + ry + w), outline=(255, 255, 255))
    return im
def film(name, crop=None):
    im = Image.open(os.path.join(ST, name)).convert("RGB")
    if crop:
        x, y, w, h = crop; im = im.crop((round(x * im.width), round(y * im.height), round((x + w) * im.width), round((y + h) * im.height)))
    k = 900 / im.width; return im.resize((900, round(im.height * k)), Image.LANCZOS)
def make(out, left, right=None, label=""):
    c = Image.new("RGB", (1920, 1080), GROUND)
    c.paste(left, ((960 - left.width) // 2, (1080 - left.height) // 2))
    if right is not None:
        y = (1080 - right.height) // 2; c.paste(right, (990, y))
        ImageDraw.Draw(c).text((990, y - 44), label, fill=(170, 176, 186), font=font(26))
    c.save(os.path.join(ST, out)); print(out)
T = "_t0003.000_s0.5.png"
make("r4i_top.png", page("top"), film("table_all55.png"), "the film's picture: where I started, 55")
make("r4i_top11.png", page("top"), film("table_11.png"), "my afternoon, as it ended: the table at 11")
make("r4i_clue1.png", page("clue1"), film("table_30.png"), "the price: the table at 30")
make("r4i_clue2.png", page("clue2"), film("table_46.png"), "the folder: the table at 46")
make("r4i_clue3.png", page("clue3"), film("table_11.png"), "the no: the table at 11")
BOX = (0, 420, 520, 850); WALK = (0.0, 0.5, 0.34, 0.5)
make("r4i_bar85.png", page("bar85", BOX), film("r4_t11_dark_b85" + T, WALK), "the bar at 85: a good car in 11, under 15")
make("r4i_bar90.png", page("bar90", BOX), film("r4_t11_dark_b90" + T, WALK), "the bar at 90: a good car in 11, not under 10")
make("r4i_dials3.png", page("dials3", (420, 250, 960, 890), (784, 508, 40, 26)), film("table_11.png"), "the no: the table at 11")
make("r4i_question.png", page("question"))
