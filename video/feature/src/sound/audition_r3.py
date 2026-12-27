"""audition_r3.py : the sounds made in the third pass, each alone, so that each can be looked at and heard.

    python src/sound/audition_r3.py   -> out/sound/auditions/r3_*.wav, out/stills/sound/audition_r3_*.png
"""
import os, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import palette as P
from spec import spec_image, sheet

AU = os.path.join(OUT, 'auditions'); os.makedirs(AU, exist_ok=True)
ST = os.path.join(ROOT, 'out', 'stills', 'sound')


def norm(x, peak=-6.0):
    return x * amp(peak) / np.abs(x).max()


def main():
    S = lambda s: n_of(s)
    chain, taut = P.tow_chain()
    tiles = np.zeros(S(1.2))
    for k in range(9):
        x = P.tile_stop(k, 1 + k % 3); tiles[S(0.1 + 0.12 * k):S(0.1 + 0.12 * k) + len(x)] += x
    posts = np.zeros(S(1.6))
    for k in range(4):
        x = P.release(k); y = P.lamp_post(k); j = S(0.1 + 0.36 * k)
        posts[j:j + len(x)] += x; posts[j:j + len(y)] += y * amp(-8.0) * (1, 0.5, 0.2, 0.0)[k]
    laps = np.zeros(S(3.0))
    for k in range(9):
        x = P.stone_lap(k); laps[S(0.1 + 0.32 * k):S(0.1 + 0.32 * k) + len(x)] += x
    drips = np.zeros(S(3.0))
    for k, m in enumerate((20, 60, 150, 250, 300)):
        x = P.far_drip(k, m); drips[S(0.1 + 0.55 * k):S(0.1 + 0.55 * k) + len(x)] += x * (20 / m) ** 0.5
    things = [('tile_stop_nine', tiles, 'nine endings stopping: three kinds, three pitches'), ('release_with_post', posts, 'four releases: post at full, half, a fifth, none (near to far)'),
              ('tow_chain', chain, 'the tow chain: seven links, the loose end, taut at %.2f' % taut), ('rain_on_bonnet', P.rain_on_bonnet(2.0), 'rain on a raised bonnet, two seconds'),
              ('wiper', P.wiper(1.08), 'the wiper\'s one sweep'), ('stone_laps', laps, 'water over nine groups of stones'), ('far_drips', drips, 'a drip at 20, 60, 150, 250 and 300 m'),
              ('weir_paper', P.weir_paper(S(6.0)), 'the paper weir drumming in the current, six seconds'), ('weir_pour', P.weir_pour(S(6.0))[:, :2], 'the pour through two of the four openings'),
              ('lap', P.lap(S(8.0)), 'water close: the body, eight seconds'), ('lot_air', P.lot_air(S(8.0)), 'the air over the lot, eight seconds'),
              ('card_slides', P.card_slides(2.0), 'the card slid back: a push, an all-but-pause, a second push'), ('folder_pages', P.folder_pages()[0], 'the folder on the drawn folder\'s clock')]
    ims = []
    for name, x, what in things:
        x = np.asarray(x, dtype=np.float64)
        sf.write(os.path.join(AU, 'r3_' + name + '.wav'), norm(x).astype(np.float32), SR, subtype='PCM_24')
        ims.append(spec_image(x, what, w=860, h=200))
    for k in range(0, len(ims), 6):
        sheet(ims[k:k + 6], os.path.join(ST, f'audition_r3_{k // 6 + 1}.png'), cols=2)
    print(len(things), 'auditions written')


if __name__ == '__main__':
    main()
