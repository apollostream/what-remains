"""audition.py : each designed sound alone, as wav and as a spectrogram sheet, with the numbers a real one has.
   python src/sound/audition.py  ->  out/sound/auditions/*.wav, out/stills/sound/audition_*.png, out/sound/auditions.md"""
import os, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import palette as P
from spec import spec_image, sheet

AUD = os.path.join(OUT, 'auditions'); os.makedirs(AUD, exist_ok=True)
ST = os.path.join(ROOT, 'out', 'stills', 'sound'); os.makedirs(ST, exist_ok=True)


def facts(x):
    """Centroid, strongest partials, and time to fall 20 and 40 dB after the peak."""
    m = x if x.ndim == 1 else x.mean(axis=1)
    X = np.abs(np.fft.rfft(m * np.hanning(len(m)))) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR)
    cen = (X * f).sum() / X.sum()
    sm = np.convolve(X, np.ones(5) / 5, 'same')
    pk = [i for i in range(3, len(sm) - 3) if sm[i] == sm[i - 3:i + 4].max() and sm[i] > sm.max() * 0.03 and f[i] > 60]
    pk = sorted(pk, key=lambda i: -sm[i])[:7]
    e = np.abs(m); w = n_of(0.002); e = np.sqrt(np.convolve(e ** 2, np.ones(w) / w, 'same'))
    i0 = e.argmax(); d = db(e[i0:] / e[i0])
    t20 = np.argmax(d < -20) / SR if (d < -20).any() else float('nan'); t40 = np.argmax(d < -40) / SR if (d < -40).any() else float('nan')
    band = lambda a, b: 10 * np.log10(X[(f >= a) & (f < b)].sum() / X.sum() + 1e-12)
    return dict(centroid=cen, partials=sorted(round(f[i]) for i in pk), t20=t20, t40=t40, lo=band(20, 60), b60=band(60, 250), b250=band(250, 2000), b2k=band(2000, 8000), b8k=band(8000, 24000))


items = []
def add(name, x, note):
    sf.write(os.path.join(AUD, name + '.wav'), (x / max(1e-9, np.abs(x).max()) * 0.5).astype(np.float32), SR, subtype='PCM_24')
    items.append((name, x, note, facts(x)))

add('key_1_touch', P.key_touch(), 'keys touch once (dry)')
add('key_3_on_metal', P.keys_on_metal(), 'keys land on the bonnet (dry)')
add('stone_03', P.stone(3), 'stone laid'); add('stone_11', P.stone(11), 'stone laid')
add('release_17', P.release(17), 'lamp release'); add('release_partial', P.release(36, True), 'partial release')
add('steel_tick', P.steel_tick(5, 0), 'light against steel')
add('paper_tap', P.paper_tap(7), 'light against paper')
add('card_on_paper', P.card_on_paper(), 'card laid on folder'); add('card_slides', P.card_slides(), 'card slides back')
add('tag_tick', P.tag_tick(0), 'tag against glass')
add('drip', P.drip(), 'one drip')
add('footstep_L', P.footstep(0, 0), 'footstep, wet'); add('footstep_R', P.footstep(1, 1), 'footstep, wet')
y, marks = P.folder_pages(); add('folder_pages', y, 'folder lands, cover lifts, three pages')
add('rain', P.rain(3.125), 'rain on glass, from inside')
b, log = P.birds(20, lambda t: 1.0); add('birds_20s', b, 'birds late in the day')
add('street_bed', P.street_bed(), 'ballast, far traffic, one drip')
add('room_tone', P.room_tone(n_of(6)), 'room tone'); add('day_air', P.day_air(n_of(12)), 'late-day air')

ims = [spec_image(x, f'{n}: {note}', w=620, h=200) for n, x, note, _ in items]
for k in range(0, len(ims), 8):
    sheet(ims[k:k + 8], os.path.join(ST, f'audition_{k // 8 + 1}.png'), cols=2)
with open(os.path.join(OUT, 'auditions.md'), 'w') as fh:
    fh.write('# Auditions: each designed sound alone\n\nWritten by src/sound/audition.py. Shares are of the sound\'s own energy, in dB.\n\n')
    fh.write('| sound | centroid Hz | strongest partials Hz | -20 dB after | -40 dB after | 20-60 | 60-250 | 250-2k | 2k-8k | 8k+ |\n|---|---|---|---|---|---|---|---|---|---|\n')
    for n, x, note, f in items:
        fh.write(f"| {n} | {f['centroid']:.0f} | {' '.join(map(str, f['partials']))} | {f['t20'] * 1000:.0f} ms | {f['t40'] * 1000:.0f} ms | {f['lo']:.0f} | {f['b60']:.0f} | {f['b250']:.0f} | {f['b2k']:.0f} | {f['b8k']:.0f} |\n")
print(open(os.path.join(OUT, 'auditions.md')).read())
