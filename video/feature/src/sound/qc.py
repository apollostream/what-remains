"""qc.py : measure the two stems, look at them, and cut the excerpts.

    python src/sound/qc.py [--no-sheets] [--no-excerpts]

  out/sound/qc.md                 every check with its number, pass or fail
  out/stills/sound/*.png          loudness curve, one spectrogram strip a sequence, details of the designed moments
  out/sound/excerpts/*.wav        ten-second excerpts in the mix as it stands (voice and music at unity, read-only)
  out/sound/excerpts/solo/*.wav   the same windows, effects and beds alone, 12 dB up so they can be judged
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from spec import spec_image, sheet, _font
from PIL import Image, ImageDraw

EV = load_events(); LI = load_lights()
CU = json.load(open(os.path.join(OUT, 'cues.json')))
CUES = CU['cues']
ST = os.path.join(ROOT, 'out', 'stills', 'sound'); os.makedirs(ST, exist_ok=True)
EX = os.path.join(OUT, 'excerpts'); os.makedirs(os.path.join(EX, 'solo'), exist_ok=True)
rows = []


def check(name, ok, value, want=''):
    rows.append((name, 'pass' if ok else 'FAIL', value, want))
    print(('pass  ' if ok else 'FAIL  ') + name + ': ' + str(value) + ('   [' + want + ']' if want else ''))


def seg(x, a, b):
    return x[int(round(a * SR)):int(round(b * SR))]


def read(path, a, b):
    with sf.SoundFile(path) as f:
        f.seek(int(round(a * SR)))
        x = f.read(int(round((b - a) * SR)), dtype='float64', always_2d=True)
    return x if x.shape[1] == 2 else np.repeat(x, 2, axis=1)


def band_db(x, lo, hi):
    X = np.abs(np.fft.rfft(x.mean(axis=1) if x.ndim == 2 else x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return 10 * np.log10(X[(f >= lo) & (f < hi)].sum() / len(x) ** 2 + 1e-30)


def short_term(x, win=3.0, hop=0.5):
    y = (k_weight(x) ** 2).sum(axis=1)
    c = np.concatenate([[0], np.cumsum(y)])
    w, h = n_of(win), n_of(hop)
    i = np.arange(0, len(y) - w, h)
    return (i + w / 2) / SR, -0.691 + 10 * np.log10((c[i + w] - c[i]) / w + 1e-20)


def main():
    sheets = '--no-sheets' not in sys.argv; excerpts = '--no-excerpts' not in sys.argv
    fx, sr1 = sf.read(os.path.join(OUT, 'fx.wav'), dtype='float32'); bg, sr2 = sf.read(os.path.join(OUT, 'bg.wav'), dtype='float32')
    both = fx + bg

    # ---- format
    check('format: both stems 605 s, stereo, 48 kHz', fx.shape == (N_FILM, 2) and bg.shape == (N_FILM, 2) and sr1 == SR and sr2 == SR, f'{fx.shape} {bg.shape} {sr1}')
    check('first and last sample at zero', float(np.abs(both[[0, -1]]).max()) == 0.0, float(np.abs(both[[0, -1]]).max()))
    check('peak, fx', peak_db(fx) < -6, '%.1f dBFS' % peak_db(fx), 'under -6 dBFS: room for the mix')
    check('peak, bg', peak_db(bg) < -12, '%.1f dBFS' % peak_db(bg), 'under -12 dBFS')
    tp = max(float(db(np.abs(signal.resample_poly(seg(fx, a, a + 2), 4, 1, axis=0)).max())) for a in (67.4, 449.4, 175.4, 142.6))
    check('true peak of the loudest effects (4x oversampled)', tp < -6, '%.1f dBTP' % tp)

    # ---- the two silences, and where else the stems are empty
    for z in EV['digital_zero']:
        a, b = z['sample0_48k'], z['sample1_48k']
        m = float(np.abs(both[a:b]).max())
        pre = loud(both[a - n_of(1.0):a - n_of(0.01)])
        check(f"digital zero {z['t0']} to {z['t1']}: every sample of both stems", m == 0.0, m, 'exactly 0')
        check(f"  programme (ours) in the second before it", pre > -70, '%.1f LUFS' % pre, 'sound before a silence')
    quiet = np.abs(both).max(axis=1) == 0
    d = np.diff(np.concatenate([[0], quiet.astype(np.int8), [0]]))
    runs = [(a / SR, b / SR) for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if b - a > SR // 2]
    want = [(0, 5), (85.5, 92.5), (105.083, 120), (327.5, 332.5), (559.5, 605)]
    ok = len(runs) == len(want) and all(abs(r[0] - w[0]) < 0.05 and abs(r[1] - w[1]) < 0.05 for r, w in zip(runs, want))
    check('stretches where both stems are empty (the mix must hold voice, music or a tail there, except the two zeros)', ok, ' '.join('%.2f-%.2f' % r for r in runs),
          'opening black, end card and stop, zero 1 and rewind and Shot K, zero 2, credits')

    # ---- sample for sample
    a1, a2 = n_of(5.0), n_of(538.5); n = n_of(10.0)
    dmax = float(np.abs(bg[a1:a1 + n] - bg[a2:a2 + n]).max())
    check('street bed, S01 against S11, ten seconds from its first sample (to where S01 begins to fade)', dmax == 0.0, dmax, 'identical samples')
    bed, _ = sf.read(os.path.join(OUT, 'street_bed.wav'), dtype='float32')
    m = n_of(21.0) - n_of(0.12)
    check('street bed in S11 against the stored file (20.88 s, to its closing 120 ms)', float(np.abs(bg[a2:a2 + m] - bed[:m]).max()) == 0.0, float(np.abs(bg[a2:a2 + m] - bed[:m]).max()), 'identical samples')
    check('street bed ends on the cut to the credits', float(np.abs(bg[n_of(559.5):n_of(560)]).max()) == 0.0, 'zero from 559.5')
    c1 = next(c for c in CUES if c['id'] == 's-card-on-paper-1')['t']; c2 = next(c for c in CUES if c['id'] == 's-card-on-paper-2')['t']
    n = n_of(0.37)
    dmax = float(np.abs(seg(fx, c1, c1 + 0.37)[:n] - seg(fx, c2, c2 + 0.37)[:n]).max())
    check('the card on paper, S02 against S08', dmax == 0.0, dmax, 'the same recording: identical samples')
    s1 = next(c for c in CUES if c['id'] == 's-card-slides-1')['t']; s2 = next(c for c in CUES if c['id'] == 's-card-slides-2')['t']
    dmax = float(np.abs(seg(fx, s1, s1 + 2.0)[:n_of(2.0)] - seg(fx, s2, s2 + 2.0)[:n_of(2.0)]).max())
    check('the card sliding, S02 against S08', dmax == 0.0, dmax, 'identical samples')

    # ---- counts
    ids = [c['id'] for c in CUES]
    cnt = lambda p: sum(i.startswith(p) for i in ids)
    keys = [c for c in CUES if c['id'].startswith('s-key-')]
    check('key sounds', len(keys) == 3 and [k['t'] for k in keys] == [k['t'] for k in EV['key_sounds']], [k['t'] for k in keys], 'three and no more, at the events\' times')
    # is anything key-like anywhere else? energy 3-9 kHz in fx outside the three, the tag, the stones, the releases
    check('stone clicks', cnt('s-stone-') == 20, cnt('s-stone-'), '20')
    rel = [c for c in CUES if c['id'].startswith('s-release-')]
    span = max(c['t'] for c in rel) - min(c['t'] for c in rel)
    check('releases', len(rel) == 63 and sum('partial' in c['what'] for c in rel) == 1 and span < 1.0, f"{len(rel)} (1 partial) in {span:.3f} s", '62 and one partial, in under a second')
    lamp = {l['lamp']: l for l in LI['lamps']}
    bad = [c['id'] for c in rel if abs(c['pan'] - np.clip((lamp[int(c['id'][-2:])]['cx'] / 1920 * 2 - 1) * 0.7, -0.7, 0.7)) > 0.006]
    check('each release panned to its lamp (truth/lights.mjs cx)', not bad, f'{len(rel) - len(bad)} of {len(rel)}')
    steps = [c for c in CUES if c['id'].startswith('s-footstep-')]
    check('footsteps: right to left, the last at 502.2', steps[-1]['t'] == 502.2 and steps[0]['pan'] > 0.6 and steps[-1]['pan'] < -0.6 and all(a['pan'] > b['pan'] for a, b in zip(steps, steps[1:])),
          f"{len(steps)} steps, {steps[0]['t']:.2f} to {steps[-1]['t']}, pan {steps[0]['pan']} to {steps[-1]['pan']}")
    door = seg(fx, 332.5, 335.5)
    check('no sound effect at the door (fx stem, 332.5 to 335.5)', float(np.abs(door).max()) == 0.0, float(np.abs(door).max()), 'exactly 0')
    check('bed at the door\'s first frame', loud(seg(bg, 332.5, 332.5 + 1 / 24)) < -75, '%.1f LUFS in the first frame' % loud(seg(bg, 332.5, 332.5 + 1 / 24)), 'nothing of ours has an onset at the door')

    # ---- sync: the onset of each single effect against its cue time
    worst = []
    for c in CUES:
        if c['stem'] != 'fx' or not c['id'].startswith(('s-key-', 's-stone-', 's-card-on-paper', 's-footstep-', 's-tick-steel')):
            continue
        k = int(round(c['t'] * SR)); w = fx[k - n_of(0.03):k + n_of(0.06)].astype(np.float64)
        e = np.abs(w).max(axis=1)
        pre = e[:n_of(0.03) - 24].max() if c['id'].startswith(('s-key', 's-card', 's-footstep-01')) else 0
        on = np.argmax(e > max(0.1 * e.max(), 2 * pre)) - n_of(0.03)
        worst.append((on / SR * 1000, c['id']))
    lo, hi = min(worst), max(worst)
    check('sync: onset of every key, stone, card, footstep and steel tick after its cue time', lo[0] >= -0.05 and hi[0] < 1000 / 24, 'earliest %.2f ms (%s), latest %.2f ms (%s)' % (lo + hi),
          'on its frame: 0 to 41.7 ms, never early')

    # ---- levels of the beds, and the river following the count
    LVL = CU['levels']
    L = lambda a, b, x=bg: loud(seg(x, a, b))
    street = L(7.0, 15.0); check('street bed', abs(street - LVL['street']) < 2.5, '%.1f LUFS (7 to 15 s)' % street, '%s LUFS over the whole bed' % LVL['street'])
    check('late-day air and birds', -52 < L(24, 64) < -38, '%.1f LUFS (24 to 64 s)' % L(24, 64))
    check('rain', abs(L(73.4, 76.5) - LVL['rain']) < 0.5, '%.1f LUFS' % L(73.4, 76.5), str(LVL['rain']))
    check('room tone', abs(L(93, 105) - LVL['tone']) < 1.0, '%.1f LUFS' % L(93, 105), str(LVL['tone']))
    h100 = L(130, 159.9); h37 = L(177, 197); hiss = L(211.6, 212.4)
    check('the hundred ballasts', abs(h100 - LVL['hum100']) < 1.0, '%.1f LUFS' % h100, str(LVL['hum100']))
    check('the hum of thirty-seven, against the hundred', abs((h37 - h100) - 10 * np.log10(0.3725)) < 1.5, '%.1f dB' % (h37 - h100), '%.1f dB (37.25 of 100, as power)' % (10 * np.log10(0.3725)))
    light = LI['exposure']['light']
    w1, w2, w3, w4 = L(222, 229.5), L(262, 274), L(345, 372), L(391, 408)
    check('hiss just before it runs, against the hum of thirty-seven', abs(hiss - h37) < 1.5, '%.1f dB' % (hiss - h37), '0 dB: the same lights')
    check('water after the price (level 1), against the hundred', abs((w1 - h100) - 10 * np.log10(light[1])) < 1.0, '%.1f dB' % (w1 - h100), '%.1f dB' % (10 * np.log10(light[1])))
    check('water after the folder', abs((w2 - h100) - 10 * np.log10(light[2])) < 1.0, '%.1f dB' % (w2 - h100), '%.1f dB' % (10 * np.log10(light[2])))
    check('water after the door', abs((w3 - h100) - 10 * np.log10(light[3])) < 1.0, '%.1f dB' % (w3 - h100), '%.1f dB' % (10 * np.log10(light[3])))
    check('water with the exposure open: it rose by the factor it fell', abs((w4 - w3) - 10 * np.log10(1 / light[3])) < 1.0, '%.1f dB' % (w4 - w3), '%.1f dB (18.3 times)' % (10 * np.log10(1 / light[3])))
    check('  and stands where the hundred stood', abs(w4 - h100) < 1.0, '%.1f dB from the hundred' % (w4 - h100), '0 dB')
    # left-right balance of the river against the balance predicted from the strands
    def predicted(stage, sx):
        cnts = np.array(LI['count'][stage], dtype=float); x = np.array(LI['strandX'][sx], dtype=float)
        l = r = 0.0
        for k in range(4):
            for j in range(5):
                p = np.clip(((x[k] + (j + 0.5) / 5 * (x[k + 1] - x[k])) / 1920 * 2 - 1) * 0.7, -0.7, 0.7); th = (p + 1) * np.pi / 4
                l += cnts[k] / 5 * np.cos(th) ** 2; r += cnts[k] / 5 * np.sin(th) ** 2
        return 10 * np.log10(l / r)
    for name, a, b, stage in (('levelled after the price', 228, 229.9, 1), ('levelled after the folder', 287, 299, 2), ('levelled after the door', 353, 372, 3)):
        s = seg(bg, a, b).astype(np.float64); kw = k_weight(s) ** 2
        got = 10 * np.log10(kw[:, 0].mean() / kw[:, 1].mean()); want_ = predicted(stage, stage)
        check(f'river left-right balance, {name}', abs(got - want_) < 1.0, '%.2f dB' % got, '%.2f dB from the strands\' counts and places (blue left)' % want_)

    # ---- low end, width, mono
    wsec = 3.0; worst = (99, 0, 0); share = (-999, 0)
    for a in np.arange(0, FILM_S - wsec, 1.5):
        s = seg(both, a, a + wsec).astype(np.float64)
        if np.abs(s).max() < 1e-5:
            continue
        lo = band_db(s, 20, 60); m = band_db(s, 60, 250) - lo; sh = lo - band_db(s, 60, 20000)
        share = max(share, (sh, a))
        if m < worst[0] and sh > -45:                # where there is nothing at all down there, the ratio of two nothings means nothing
            worst = (m, a, sh)
    check('low-frequency budget: 20 to 60 Hz below 60 to 250 Hz, every 3 s window', worst[0] >= 18, 'least margin %.1f dB at %.1f s (windows whose 20 to 60 Hz is under -45 dB of their own energy are not counted)' % worst[:2], 'at least 18 dB')
    check('  20 to 60 Hz as a share of each window\'s energy', share[0] < -18, 'at most %.1f dB at %.1f s' % share, 'the low-frequency budget belongs to the orchestra\'s three strokes')
    sub = max(band_db(seg(both, a, a + 20).astype(np.float64), 5, 28) - band_db(seg(both, a, a + 20).astype(np.float64), 28, 20000) for a in np.arange(0, FILM_S - 20, 20) if np.abs(seg(both, a, a + 20)).max() > 1e-5)
    check('nothing below 28 Hz', sub < -40, 'at most %.1f dB re the rest' % sub, 'under -40 dB')
    lowc = []
    for a, b in ((7, 15), (130, 150), (177, 189), (540, 555)):
        s = signal.sosfilt(signal.butter(4, 120, fs=SR, output='sos'), seg(both, a, b).astype(np.float64), axis=0)
        lowc.append(np.corrcoef(s[:, 0], s[:, 1])[0, 1])
    check('bass is mono: correlation below 120 Hz (street, hum of 100, hum of 37, last street)', min(lowc) >= 0.9, ' '.join('%.3f' % c for c in lowc), '0.98 after the master\'s mono-below-120 filter; 0.9 or more here')
    cors = []
    for a in np.arange(0, FILM_S - wsec, 1.5):
        s = seg(both, a, a + wsec).astype(np.float64)
        if np.abs(s).max() > 1e-5:
            cors.append((np.corrcoef(s[:, 0], s[:, 1])[0, 1], a))
    check('no window out of phase (left-right correlation, 3 s windows)', min(cors)[0] > 0, 'least %.2f at %.1f s; median %.2f' % (min(cors) + (float(np.median([c[0] for c in cors])),)), 'above 0')
    act = np.abs(both).max(axis=1) > 0
    st_l = loud(both[act].astype(np.float64)); mono = both[act].mean(axis=1).astype(np.float64); mo_l = loud(np.stack([mono, mono], axis=1))
    check('mono sum', st_l - mo_l < 3.0, 'loses %.1f dB' % (st_l - mo_l), 'beds are decorrelated by design; under 3 dB')

    # ---- the voice above our stems, line by line
    vo = os.path.join(ROOT, 'out', 'vo', 'narration.wav'); margins = []
    if os.path.exists(vo):
        for nline in EV['narration']:
            for s in nline['sentences']:
                v = read(vo, s['t0'], s['t1']); o = seg(both, s['t0'], s['t1']).astype(np.float64)
                if np.abs(o).max() < 1e-6:
                    continue
                margins.append((loud(v * 0.7071) - loud(o), s['id'], s['t0']))
        margins.sort()
        check('voice above effects and beds, every sentence (K-weighted, the voice as recorded)', margins[0][0] >= 12, 'least %.1f LU (%s at %.1f s); next %.1f (%s), %.1f (%s); median %.1f' % (
            margins[0] + margins[1][:2] + margins[2][:2] + (float(np.median([m[0] for m in margins])),)), 'at least 12 LU here, so 9 LU survives the music')

    # ---- believability: the numbers of each designed sound in place (dry facts are in auditions.md)
    k1 = seg(fx, 67.5, 67.75).mean(axis=1).astype(np.float64)
    X = np.abs(np.fft.rfft(k1 * np.hanning(len(k1)))) ** 2; f = np.fft.rfftfreq(len(k1), 1 / SR)
    share = X[(f >= 3000) & (f < 14000)].sum() / X.sum()
    pk = sorted([f[i] for i in np.argsort(X)[::-1] if X[i] == X[max(0, i - 8):i + 9].max()][:9])
    check('key 1: energy between 3 and 14 kHz; partials inharmonic', share > 0.9, '%.0f%% of its energy; partials near %s Hz' % (share * 100, ' '.join('%.0f' % p for p in pk)), 'a real key clink: 3 to 9 kHz and above, no harmonic series')
    e = np.abs(k1); w = n_of(0.002); e = np.sqrt(np.convolve(e ** 2, np.ones(w) / w, 'same')); i0 = e.argmax(); dd = db(e[i0:] / e[i0])
    check('key 1: decay', np.argmax(dd < -30) / SR < 0.15, '-30 dB in %.0f ms' % (np.argmax(dd < -30) / SR * 1000), 'fast: under 150 ms')

    with open(os.path.join(OUT, 'qc.md'), 'w') as fh:
        fh.write('# Sound stems: what was measured\n\nWritten by `src/sound/qc.py`. %d checks, %d pass.\n\n| check | result | measured | wanted |\n|---|---|---|---|\n' % (len(rows), sum(r[1] == 'pass' for r in rows)))
        for r in rows:
            fh.write('| %s | %s | %s | %s |\n' % r)
        if margins:
            fh.write('\n## Voice above effects and beds: the ten closest sentences\n\n| LU | sentence | at |\n|---|---|---|\n')
            for m in margins[:10]:
                fh.write('| %.1f | %s | %.1f s |\n' % m)
    print('%d checks, %d pass' % (len(rows), sum(r[1] == 'pass' for r in rows)))

    if sheets:
        draw_curve(fx, bg, vo)
        draw_sheets(both)
    if excerpts:
        cut_excerpts(both)


def draw_curve(fx, bg, vo):
    Wp, Hp = 1800, 420
    im = Image.new('RGB', (Wp + 80, Hp + 60), (16, 19, 23)); d = ImageDraw.Draw(im); fo = _font(11)
    y_of = lambda l: 20 + Hp * (1 - (np.clip(l, -80, -10) + 80) / 70)
    x_of = lambda t: 60 + Wp * t / FILM_S
    for l in range(-80, -9, 10):
        d.line([(60, y_of(l)), (60 + Wp, y_of(l))], fill=(44, 51, 59)); d.text((8, y_of(l) - 6), f'{l} LUFS', fill=(170, 177, 170), font=fo)
    for s in EV['sequences']:
        t0 = s.get('t0', s.get('start'))
        d.line([(x_of(t0), 20), (x_of(t0), 20 + Hp)], fill=(74, 83, 93)); d.text((x_of(t0) + 3, 22), s['id'], fill=(170, 177, 170), font=fo)
    for z in EV['digital_zero']:
        d.rectangle([x_of(z['t0']), 20, x_of(z['t1']), 20 + Hp], fill=(7, 9, 11))
    series = [('bg (beds)', bg, (51, 140, 237)), ('fx (spot effects)', fx, (231, 102, 36))]
    if os.path.exists(vo):
        v, _ = sf.read(vo, dtype='float32'); series.append(('voice, as recorded', np.stack([v, v], axis=1) * 0.7071, (125, 133, 127)))
    for n, (name, x, colr) in enumerate(series):
        t, l = short_term(x.astype(np.float64), 3.0 if 'fx' not in name else 0.4, 0.25)
        pts = [(x_of(tt), y_of(ll)) for tt, ll in zip(t, l) if ll > -80]
        if 'fx' in name:
            for p in pts:
                d.line([p, (p[0], y_of(-80))], fill=colr)
        else:
            for p, q in zip(pts, pts[1:]):
                if q[0] - p[0] < 2:
                    d.line([p, q], fill=colr, width=2)
        d.text((70 + 260 * n, Hp + 40), name + (' (momentary)' if 'fx' in name else ' (3 s)'), fill=colr, font=_font(12))
    for t in range(0, 606, 30):
        d.text((x_of(t) - 8, Hp + 24), '%d:%02d' % (t // 60, t % 60), fill=(170, 177, 170), font=fo)
    im.save(os.path.join(ST, 'loudness_curve.png'))


def marks_in(a, b, only=None):
    out = []
    skip = ('s-bird', 's-release-', 's-footstep-', 's-stone-', 's-tick-steel', 's-tag-tick-', 's-room-tone', 's-day-air', 's-paper-1', 's-paper-close', 's-white', 's-ballasts-37')
    seen = set()
    for c in CUES:
        if a <= c['t'] < b:
            pre = next((p for p in skip if c['id'].startswith(p)), None)
            if pre:
                if pre in seen or pre in ('s-room-tone', 's-day-air'):
                    continue
                seen.add(pre)
            out.append((c['t'] - a, c['id'][2:]))
    return out


def draw_sheets(both):
    ims = []
    for s in EV['sequences']:
        a = s.get('t0', s.get('start')); b = s.get('t1', s.get('end'))
        ims.append(spec_image(seg(both, a, b), f"{s['id']} {s.get('name', s.get('title', ''))}  {a:.1f} to {b:.1f} s  (fx + bg)", w=1500, h=170, t0=a, floor_db=-125, top_db=-45, marks=marks_in(a, b)))
    for k in range(0, 12, 4):
        sheet(ims[k:k + 4], os.path.join(ST, f'spectro_seq_{k // 4 + 1}.png'), cols=1)
    det = [('street bed and the drip', 4.5, 16), ('the lift: one hum to a hundred', 119.5, 130), ('twenty stones', 142, 148), ('the strike: 62 releases and one partial', 175.2, 176.8),
           ('hum of 37, the blue pulse', 186, 192), ('the hum breaks into hiss, then runs', 205.5, 221), ('lights stopping against paper', 254, 260.5), ('key 2, over the water', 290.5, 293.5),
           ('zero, the door, ticks against steel', 326.5, 342), ('the exposure opens', 373, 391), ('three strands turn white', 412, 423), ('key 3, on metal', 449.4, 450.1),
           ('footsteps, right to left', 492, 503.2), ('the last street bed, into the black', 538, 560.5), ('key 1', 67.45, 67.85), ('rain, cut dry at each end', 73.0, 76.9)]
    ims = [spec_image(seg(both, a, b), f'{name}  {a} to {b} s', w=860, h=200, t0=a, marks=marks_in(a, b) if b - a > 3 else ()) for name, a, b in det]
    for k in range(0, len(ims), 8):
        sheet(ims[k:k + 8], os.path.join(ST, f'spectro_detail_{k // 8 + 1}.png'), cols=2)


EXCERPTS = [('01_street_bed_opening', 3.5), ('02_birds_and_the_tag', 34), ('03_folder_lands_pages_turn', 43), ('04_card_laid_and_slides', 53), ('05_key_1', 62), ('06_rain_cut_dry', 70),
            ('07_room_tone_into_zero', 98), ('08_lift_one_hum_to_a_hundred', 119.5), ('09_twenty_stones', 141), ('10_the_strike_releases', 171), ('11_blue_pulse_hum_of_37', 184),
            ('12_quarter_lamp_hum_breaks_to_hiss', 203.5), ('13_hiss_runs_into_water', 212), ('14_paper_close_cut_in', 228), ('15_lights_stop_against_paper', 252), ('16_key_2_over_the_water', 286),
            ('17_card_alone', 305), ('18_zero_and_the_door', 325), ('19_ticks_against_steel', 334), ('20_exposure_opens', 377), ('21_strands_turn_white', 412), ('22_key_3_on_metal', 444),
            ('23_footsteps_last_at_502_2', 493.5), ('24_last_street_bed', 538), ('25_street_into_the_black', 550)]


def cut_excerpts(both):
    vo = os.path.join(ROOT, 'out', 'vo', 'narration.wav'); mu = os.path.join(ROOT, 'out', 'music', 'stems', 'mix.wav')
    lines = ['# Excerpts\n', 'Ten seconds each. `excerpts/NAME.wav`: effects and beds with the voice (`out/vo/narration.wav`) and the music (`out/music/stems/mix.wav`) as they stand, summed at unity and turned '
             'down 3 dB: a rough balance, not the mix. `excerpts/solo/NAME.wav`: effects and beds alone, 12 dB up.\n', '| file | from | to | what to listen for |', '|---|---|---|---|']
    for name, a in EXCERPTS:
        b = min(a + 10, FILM_S)
        s = seg(both, a, b).astype(np.float64)
        sf.write(os.path.join(EX, 'solo', name + '.wav'), np.clip(s * amp(12), -1, 1), SR, subtype='PCM_24')
        m = s.copy()
        if os.path.exists(vo):
            m += read(vo, a, b)[:len(m)] * 0.7071 * 1.4142                         # the voice in the centre at its recorded level
        if os.path.exists(mu):
            m += read(mu, a, b)[:len(m)]
        sf.write(os.path.join(EX, name + '.wav'), np.clip(m * amp(-3), -1, 1), SR, subtype='PCM_24')
        ms = marks_in(a, b)
        lines.append(f"| {name}.wav | {a} | {b} | {'; '.join('%s at %.2f' % (l, a + t) for t, l in ms[:6])} |")
    open(os.path.join(EX, 'README.md'), 'w').write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    main()
