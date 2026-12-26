"""spec.py : spectrograms without a plotting library (numpy and PIL), so that sound can be looked at.

  spec_image(x, title)            one strip: log-frequency spectrogram, 40 Hz to 20 kHz, with a time axis
  sheet(images, path, cols)       a contact sheet of strips
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import signal
from lib import SR

FMIN, FMAX = 40.0, 20000.0
_ticks = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]


def _font(size=12):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', '/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf'):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()


def _colour(v):
    """v in 0..1 -> RGB, dark blue to warm white (monotone in lightness)."""
    v = np.clip(v, 0, 1)
    r = np.clip(1.6 * v - 0.35, 0, 1) ** 0.9
    g = np.clip(1.5 * v - 0.45, 0, 1) ** 1.1
    b = np.clip(0.25 + 1.2 * v * (1 - v) + 0.9 * np.clip(v - 0.75, 0, 1) * 4 * 0.25, 0, 1) * (0.25 + 0.75 * np.minimum(1, v * 3))
    return (np.stack([r, g, b], axis=-1) * 255).astype(np.uint8)


def spec_image(x, title='', w=900, h=220, t0=0.0, floor_db=None, top_db=None, nfft=None, marks=(), span_db=66.0):
    """x: mono or stereo. Returns a PIL image w+70 by h+34. marks: [(seconds from t0 of x, label)]."""
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 2:
        x = x.mean(axis=1)
    dur = len(x) / SR
    if nfft is None:
        nfft = 4096 if dur > 3 else (2048 if dur > 0.6 else 1024)
    hop = max(1, min(nfft // 4, int(len(x) / w)))
    x = np.concatenate([np.zeros(nfft // 2), x, np.zeros(nfft // 2 + nfft)])      # so an onset at sample 0 is seen whole
    f, t, S = signal.spectrogram(x, SR, window='hann', nperseg=nfft, noverlap=nfft - hop, mode='magnitude', scaling='spectrum')
    t = t - nfft / 2 / SR
    S = 20 * np.log10(S + 1e-12)
    if top_db is None:                                # by default the strip is scaled to its own loudest bin
        top_db = float(S[f > FMIN].max())
    if floor_db is None:
        floor_db = top_db - span_db
    fy = FMIN * (FMAX / FMIN) ** (1 - (np.arange(h) + 0.5) / h)
    tx = (np.arange(w) + 0.5) / w * dur
    ti = np.clip(np.searchsorted(t, tx), 0, len(t) - 1)
    fi = np.clip(np.searchsorted(f, fy), 1, len(f) - 1)
    # at high frequencies several bins fall in one row: take the maximum over the row's span
    edges = FMIN * (FMAX / FMIN) ** (1 - np.arange(h + 1) / h)
    img = np.empty((h, w))
    for y in range(h):
        a = max(1, np.searchsorted(f, edges[y + 1])); b = max(a + 1, np.searchsorted(f, edges[y]))
        img[y] = S[a:b][:, ti].max(axis=0)
    v = (img - floor_db) / (top_db - floor_db)
    im = Image.new('RGB', (w + 70, h + 34), (16, 19, 23))
    im.paste(Image.fromarray(_colour(v)), (56, 18))
    d = ImageDraw.Draw(im); fo = _font(11)
    d.text((56, 2), f'{title}   [{floor_db:.0f} to {top_db:.0f} dB]', fill=(238, 241, 236), font=_font(12))
    for tk in _ticks:
        y = 18 + h * (1 - np.log(tk / FMIN) / np.log(FMAX / FMIN))
        d.line([(52, y), (56, y)], fill=(170, 177, 170))
        d.text((4, y - 6), f'{tk if tk < 1000 else str(tk // 1000) + "k":>5}', fill=(170, 177, 170), font=fo)
    step = next(s for s in (0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60) if dur / s <= 12)
    k = 0
    while k * step <= dur + 1e-9:
        xx = 56 + w * k * step / dur
        d.line([(xx, 18 + h), (xx, 22 + h)], fill=(170, 177, 170))
        lab = f'{t0 + k * step:.2f}'.rstrip('0').rstrip('.') if step < 1 or t0 != int(t0) else f'{t0 + k * step:.0f}'
        d.text((xx - 10, 22 + h), lab, fill=(170, 177, 170), font=fo)
        k += 1
    for mt, lab in marks:
        xx = 56 + w * mt / dur
        d.line([(xx, 18), (xx, 18 + h)], fill=(255, 241, 214))
        d.text((xx + 3, 20), lab, fill=(255, 241, 214), font=fo)
    return im


def sheet(images, path, cols=2, pad=6):
    w = max(i.width for i in images); h = max(i.height for i in images)
    rows = (len(images) + cols - 1) // cols
    out = Image.new('RGB', (cols * (w + pad) + pad, rows * (h + pad) + pad), (7, 9, 11))
    for n, im in enumerate(images):
        out.paste(im, (pad + (n % cols) * (w + pad), pad + (n // cols) * (h + pad)))
    out.save(path)
    return path
