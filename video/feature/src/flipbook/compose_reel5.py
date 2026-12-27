#!/usr/bin/env python3
"""FLIPBOOK reel 5, credits: plain type cards on black in the look of draft 3's type (Bodoni Moda italic, Spline Sans Mono).
No personal name on any card. Writes out/flipbook/stills/r5_card_*.png, 1920 by 1080.   python3 src/flipbook/compose_reel5.py"""
import os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
ST = os.path.join(ROOT, "out/flipbook/stills"); F = os.path.join(ROOT, "src/fonts")
def font(name, size, wght=None):
    f = ImageFont.truetype(os.path.join(F, name), size)
    if wght:
        try: f.set_variation_by_axes([wght] if "Spline" in name or "Hanken" in name else [f.get_variation_axes()[0]["default"], wght])
        except Exception: pass
    return f
SERIF, MONO = "BodoniModa-Italic[opsz,wght].ttf", "SplineSansMono[wght].ttf"
def card(out, lines):
    """lines: (text, font file, size, grey 0..255); set centred, one under another"""
    im = Image.new("RGB", (1920, 1080), (9, 11, 14)); d = ImageDraw.Draw(im)
    fs = [font(n, s) for _, n, s, _ in lines]; hs = [round(s * 1.5) for _, _, s, _ in lines]
    y = (1080 - sum(hs)) / 2
    for (t, _, s, g), f, h in zip(lines, fs, hs):
        w = d.textlength(t, font=f); d.text(((1920 - w) / 2, y + (h - s) / 2), t, font=f, fill=(g, g, g)); y += h
    im.save(os.path.join(ST, out)); print(out)
card("r5_card_title.png", [("What Remains", SERIF, 150, 240)])
card("r5_card_invented.png", [("The buyer and the afternoon are invented.", SERIF, 60, 240)])
card("r5_card_address.png", [("What Remains", SERIF, 96, 240), ("github.com/apollostream/what-remains", MONO, 40, 215)])
card("r5_card_story.png", [("A story.", SERIF, 110, 240)])
