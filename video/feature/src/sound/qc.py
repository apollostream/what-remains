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

EV = load_events(); LI = load_lights(); PIC_ = {e['id']: e for e in EV['picture']}
CU = json.load(open(os.path.join(OUT, 'cues.json')))
CUES = CU['cues']
ST = os.path.join(ROOT, 'out', 'stills', 'sound'); os.makedirs(ST, exist_ok=True)
VO = os.path.join(ROOT, 'out', 'vo4', 'narration.wav')        # the voice of record: the storyteller (ruling 43)
PT = load_picture(); TR = load_track()
SHOT = {e['id']: e for e in EV['shots']}; SN = {e['id']: e for e in EV['sound']}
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


def cue_of(id):
    return next(c for c in CUES if c['id'] == id)


def main():
    sheets = '--no-sheets' not in sys.argv; excerpts = '--no-excerpts' not in sys.argv
    fx, sr1 = sf.read(os.path.join(OUT, 'fx.wav'), dtype='float32'); bg, sr2 = sf.read(os.path.join(OUT, 'bg.wav'), dtype='float32')
    both = fx + bg
    P_ = PIC_; Z = EV['digital_zero']; LVL = CU['levels']
    L = lambda a, b, x=bg: loud(seg(x, a, b))
    FRT = np.array([r[0] for r in TR['frames']]) / 24; COL = {c: np.array([r[i] for r in TR['frames']], dtype=np.float64) for i, c in enumerate(TR['columns'])}

    # ---- format
    check('format: both stems %g s (the lock\'s length), stereo, 48 kHz' % FILM_S, fx.shape == (N_FILM, 2) and bg.shape == (N_FILM, 2) and sr1 == SR and sr2 == SR, f'{fx.shape} {bg.shape} {sr1}')
    check('first and last sample at zero', float(np.abs(both[[0, -1]]).max()) == 0.0, float(np.abs(both[[0, -1]]).max()))
    check('peak, fx', peak_db(fx) < -6, '%.1f dBFS' % peak_db(fx), 'under -6 dBFS: room for the mix')
    check('peak, bg', peak_db(bg) < -12, '%.1f dBFS' % peak_db(bg), 'under -12 dBFS')
    K = [k['t'] for k in EV['key_sounds']]
    tp = max(float(db(np.abs(signal.resample_poly(seg(fx, a - 0.1, a + 1.9), 4, 1, axis=0)).max())) for a in (K[0], K[2], EV['stone_clicks'][-1]['t'], P_['gate-1-strike']['t0'] + 0.3))
    check('true peak of the loudest effects (4x oversampled)', tp < -6, '%.1f dBTP' % tp)

    # ---- the two silences, and where else the stems are empty
    for z in Z:
        a, b = z['sample0_48k'], z['sample1_48k']
        m = float(np.abs(both[a:b]).max())
        pre = loud(both[a - n_of(1.0):a - n_of(0.01)])
        check(f"digital zero {z['t0']} to {z['t1']}: every sample of both stems", m == 0.0, m, 'exactly 0')
        check(f"  programme (ours) in the second before it", pre > -70, '%.1f LUFS' % pre, 'sound before a silence')
    w = n_of(0.05); p = (both.astype(np.float64) ** 2).sum(axis=1); c = np.concatenate([[0], np.cumsum(p)])
    rms = 10 * np.log10((c[w::w // 2] - c[:-w:w // 2]) / w + 1e-30); tw = np.arange(len(rms)) * (w // 2) / SR
    inz = np.zeros(len(rms), bool)
    for z in Z:
        inz |= (tw + 0.05 > z['t0'] - 0.003) & (tw < z['t1'] + 0.1)      # and the first 0.1 s after each: we return from silence by a fade, under the orchestra
    edge = (tw < 0.3) | (tw > FILM_S - 0.55)                # the first 0.3 s rises from the file's first sample; the last 0.5 s goes with the picture's final fade
    low = (rms < -85) & ~inz & ~edge
    runs = []
    for i in np.where(low)[0]:
        if runs and tw[i] - runs[-1][1] < 0.06:
            runs[-1][1] = tw[i] + 0.05
        else:
            runs.append([tw[i], tw[i] + 0.05])
    check('ruling 30: no stretch outside the two digital zeros where the stems fall under -85 dBFS (50 ms windows)', not runs, ' '.join('%.2f-%.2f' % tuple(r) for r in runs) or 'none; quietest window %.1f dBFS at %.2f s' % (
        rms[~inz & ~edge].min(), tw[~inz & ~edge][rms[~inz & ~edge].argmin()]), 'none')
    exact = np.abs(both).max(axis=1) == 0
    d = np.diff(np.concatenate([[0], exact.astype(np.int8), [0]]))
    zr = [(a / SR, b / SR) for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if b - a > n_of(0.01)]
    want = [(z['t0'], z['t1']) for z in Z]
    check('runs of exact zero longer than 10 ms', len(zr) == 2 and all(abs(r[0] - w_[0]) < 0.002 and abs(r[1] - w_[1]) < 0.002 for r, w_ in zip(zr, want)), ' '.join('%.3f-%.3f' % r for r in zr), 'the two named silences and nothing else')

    # ---- the prologue (ruling 42): a room, then the street arriving
    ar, b1, b2 = SN['s-street-bed-0'], SN['s-street-bed-1'], SN['s-street-bed-2']; cut = P_['prologue-cut']['t']
    v = L(1.0, ar['t0']); check('the room of the prologue (1.0 to %.2f)' % ar['t0'], abs(v - LVL['room_open']) < 1.0, '%.1f LUFS' % v, '%s LUFS: near silence, but a room' % LVL['room_open'])
    cur = [L(t, t + 1.0) for t in np.arange(ar['t0'], cut - 1.0, 1.0)]
    check('  the street arrives from nothing: 1 s windows from %.2f to the cut never fall' % ar['t0'], all(b_ - a_ > -1.5 for a_, b_ in zip(cur, cur[1:])) and cur[-1] - cur[0] > 15, ' '.join('%.0f' % x for x in cur), 'rising (the room gives way as it comes: never more than 1.5 dB down); more than 15 dB in all')
    step = L(cut, cut + 1.5) - L(cut - 1.5, cut)
    check('  the cut to Shot K is a cut in picture only: 1.5 s after it against 1.5 s before', abs(step) < 1.5, '%+.1f dB' % step, 'under 1.5 dB')
    def line110(t):                                              # the lamp's fundamental alone: 0.25 s against a 110 Hz phasor (4 Hz wide)
        x = seg(bg, t, t + 0.25).astype(np.float64).mean(axis=1); ph = np.exp(-2j * np.pi * 110.0 * (int(round(t * SR)) + np.arange(len(x))) / SR)
        return (x * ph * np.hanning(len(x))).sum()
    hb = np.array([line110(t) for t in np.arange(b1['t0'] - 1.5, b1['t0'] + 3.0, 0.25)])
    mean = hb.sum() / abs(hb.sum()); dph = np.abs(np.angle(hb / mean)).max()
    lev = [20 * np.log10(np.abs(hb[k:k + 6]).mean()) for k in range(0, len(hb), 6)]            # 1.5 s each: before, the hand-over, after
    check('  one lamp, not two: the phase of the 110 Hz line through the hand-over to the stored bed (quarter seconds, %.1f to %.1f), and its level before, in and after' % (b1['t0'] - 1.5, b1['t0'] + 3.0), dph < 0.9 and max(lev) - min(lev) < 3.0,
          'phase within %.2f rad of its mean; level %s dB' % (dph, ' '.join('%+.1f' % (v - lev[0]) for v in lev)), 'one phase (within 0.9 rad through the wash that lies over it), no dip (under 3 dB: the wash moves the line by 1.5 dB either way on its own)')
    street = L(b1['t0'] + 2.0, P_['drift-in']['t0']); check('street bed', abs(street - LVL['street']) < 2.5, '%.1f LUFS (%.1f to %.1f s)' % (street, b1['t0'] + 2, P_['drift-in']['t0']), '%s LUFS over the whole bed' % LVL['street'])

    # ---- room tones
    for name, a, b, key in (('room tone when the film stops', P_['the-stop']['t0'], P_['the-stop']['t1'], 'tone'), ('room tone under the rewind and Shot K', Z[0]['t1'] + 0.5, P_['lift']['t0'] - 0.1, 'tone_low'),
                            ('room tone under the page and the credits', b2['t1'] + 1, FILM_S - 1, 'tone_low')):
        v = L(a, b); check('%s (%.1f to %.1f)' % (name, a, b), abs(v - LVL[key]) < 1.0, '%.1f LUFS' % v, '%s LUFS' % LVL[key])
    a0 = SN['s-rain']['t1'] + 0.6
    check('nothing but tone when the film stops: fx stem %.1f to the first zero' % a0, float(np.abs(seg(fx, a0, Z[0]['t0'])).max()) == 0.0, 'fx is exactly 0' if float(np.abs(seg(fx, a0, Z[0]['t0'])).max()) == 0.0 else 'not empty')
    s_ = seg(bg, P_['the-stop']['t1'] + 1, Z[0]['t0'] - 0.5).mean(axis=1).astype(np.float64); X = np.abs(np.fft.rfft(s_ * np.hanning(len(s_)))) ** 2; f = np.fft.rfftfreq(len(s_), 1 / SR)
    sm = np.convolve(X, np.ones(201) / 201, 'same'); k = (f > 100) & (f < 5000)
    check('room tone is not tonal: strongest bin against its neighbourhood (100 Hz to 5 kHz)', 10 * np.log10((X[k] / sm[k]).max()) < 13, '%.1f dB' % (10 * np.log10((X[k] / sm[k]).max())), 'under 13 dB: noise, no line')

    # ---- sample for sample
    a1, a2 = n_of(b1['t0']), n_of(b2['t0']); n = n_of(P_['drift-in']['t0'] - b1['t0']); n0 = n_of(1.5)     # under its first 1.5 s S01 also holds the end of the street arriving
    dmax = float(np.abs((bg[a1 + n0:a1 + n] - bg[a2 + n0:a2 + n])).max())
    check('street bed, S01 against S11, from 1.5 s in to where S01 begins to fade (%.1f s)' % ((n - n0) / SR), dmax < 1e-7, dmax, 'identical samples')
    bed, _ = sf.read(os.path.join(OUT, 'street_bed.wav'), dtype='float32')
    m = n_of(b2['t1'] - b2['t0'] - 1.25); tone_in = n_of(1.3)
    dmax = float(np.abs(bg[a2 + tone_in:a2 + m] - bed[tone_in:m]).max())
    check('street bed in S11 against the stored file (to its closing 1.2 s)', dmax < 2e-4, dmax, 'the stored samples (under them, only the last of the room tone it comes in over)')
    e1, e2 = L(b2['t1'] - 3.0, b2['t1'] - 1.5), L(b2['t1'] + 0.3, b2['t1'] + 1.8)
    check('the pool is held: the street bed stands to %.1f and is let go by %.1f' % (b2['t1'] - 1.2, b2['t1']), abs(e1 - LVL['street']) < 3 and abs(e2 - LVL['tone_low']) < 2.5, '%.1f LUFS before, %.1f after' % (e1, e2), 'the bed, then very low room tone')
    carw = L(b2['t0'] + 13.6, b2['t0'] + 15.6) - L(b2['t0'] + 6.5, b2['t0'] + 9.5)
    check('  the far car passes in the hold after the last line (%.1f): 200 to 1500 Hz against the bed earlier' % (b2['t0'] + 14.6), 0.3 < carw < 6, '%+.1f dB' % carw, 'heard, and no more than 6 dB over the bed')
    c1 = cue_of('s-card-on-paper-1')['t']; c2 = cue_of('s-card-on-paper-2')['t']
    n = n_of(0.37)
    dmax = float(np.abs(seg(fx, c1, c1 + 0.37)[:n] - seg(fx, c2, c2 + 0.37)[:n]).max())
    check('the card on paper, S02 against S08', dmax == 0.0, dmax, 'the same recording: identical samples')
    s1 = cue_of('s-card-slides-1')['t']; s2 = cue_of('s-card-slides-2')['t']
    dmax = float(np.abs(seg(fx, s1, s1 + 2.0)[:n_of(2.0)] - seg(fx, s2, s2 + 2.0)[:n_of(2.0)]).max())
    check('the card sliding, S02 against S08', dmax == 0.0, dmax, 'identical samples')
    t1_, t2_ = cue_of('s-tag-tick-1-1')['t'], cue_of('s-tag-tick-2-1')['t']
    dmax = float(np.abs(seg(fx, t1_, t1_ + 0.3)[:n_of(0.3)] - seg(fx, t2_, t2_ + 0.3)[:n_of(0.3)]).max())
    check('the tag\'s one tick, S02 against S05 (%.3f and %.3f)' % (t1_, t2_), dmax == 0.0, dmax, 'identical samples')

    # ---- counts, and what is read from the picture
    ids = [c['id'] for c in CUES]
    cnt = lambda p: sum(i.startswith(p) for i in ids)
    keys = [c for c in CUES if c['id'].startswith('s-key-')]
    check('key sounds', len(keys) == 3 and [k['t'] for k in keys] == K, [k['t'] for k in keys], 'three and no more, at the events\' times')
    check('stone clicks', cnt('s-stone-') == 20, cnt('s-stone-'), '20')
    st = [c for c in CUES if c['id'].startswith('s-stone-')]
    lv = [float(c['level'].split()[0]) for c in st]
    check('  the stones come nearer: the last laid against the first', lv[-1] - lv[0] > 2 and st[0]['pan'] < 0 and st[-1]['pan'] < 0, 'first %.1f dBFS, last %.1f dBFS; pan %.2f to %.2f' % (lv[0], lv[-1], st[0]['pan'], st[-1]['pan']), 'the near end louder; on the left')
    rel = [c for c in CUES if c['id'].startswith('s-release-')]
    span = max(c['t'] for c in rel) - min(c['t'] for c in rel)
    check('releases', len(rel) == 63 and sum('partial' in c['what'] for c in rel) == 1 and span < 1.0, f"{len(rel)} (1 partial) in {span:.3f} s", '62 and one partial, in under a second')
    heads = {l['lamp']: l for l in PT['lamps']}
    bad = [c['id'] for c in rel if abs(c['pan'] - np.clip((heads[int(c['id'][-2:])]['craneX'] / 1920 * 2 - 1) * 0.7, -0.7, 0.7)) > 0.012]
    check('each release where its lamp stands in the crane\'s frame (src/lot/geom.js)', not bad, f'{len(rel) - len(bad)} of {len(rel)}')
    rr = [(heads[int(c['id'][-2:])]['row'], float(c['level'].split()[0])) for c in rel if 'partial' not in c['what']]
    near = np.mean([l for r_, l in rr if r_ == 4]); far = np.mean([l for r_, l in rr if r_ == 0])
    check('the strike is in a space: releases of the near row against the far row', 3.5 < near - far < 9, '%.1f dB louder' % (near - far), 'near ones closer: 3.5 to 9 dB')
    tiles = [c for c in CUES if c['id'].startswith('s-tile-stop-')]; want_t = sorted(t['t'] for t in PT['tiles'] if not t['warm'])
    check('the eighty-nine stop', len(tiles) == 89 and sorted(c['t'] for c in tiles) == want_t and P_['tiles-stop']['t0'] <= want_t[0] and want_t[-1] <= P_['tiles-stop']['t1'],
          '%d, %.3f to %.3f' % (len(tiles), want_t[0], want_t[-1]), 'eighty-nine, each on its own frame of the picture, inside tiles-stop')
    steps = [c for c in CUES if c['id'].startswith('s-footstep-')]
    check('footsteps: one for each footfall of the drawn shadow, right to left, the last at %.1f' % SN['s-last-footstep']['t'],
          [c['t'] for c in steps] == PT['footfalls'] and steps[-1]['t'] == SN['s-last-footstep']['t'] and steps[0]['pan'] > 0.6 and steps[-1]['pan'] < -0.6 and all(a['pan'] >= b['pan'] for a, b in zip(steps, steps[1:])),
          f"{len(steps)} steps, {steps[0]['t']:.2f} to {steps[-1]['t']}, one every {PT['stepT']:.3f} s, pan {steps[0]['pan']} to {steps[-1]['pan']}")
    c3 = P_['gate-3-contact']
    door = seg(fx, c3['t0'], c3['t1'])
    check('no sound effect at the door (fx stem, %.1f to %.1f)' % (c3['t0'], c3['t1']), float(np.abs(door).max()) == 0.0, float(np.abs(door).max()), 'exactly 0')
    check('bed at the door\'s first frame', L(c3['t0'], c3['t0'] + 1 / 24) < -75, '%.1f LUFS in the first frame' % L(c3['t0'], c3['t0'] + 1 / 24), 'nothing of ours has an onset at the door')
    ap = SHOT['S08.2']
    check('the door is not heard before it is struck: fx stem from its first sight (%.1f) to the end of the contact' % ap['t0'], float(np.abs(seg(fx, ap['t0'], c3['t1'])).max()) == 0.0, float(np.abs(seg(fx, ap['t0'], c3['t1'])).max()), 'exactly 0: it has no sound of its own; only the water comes close')

    # ---- sync: the onset of each single effect against its cue time
    worst = []; tick_t = sorted(c['t'] for c in CUES if c['id'] == 's-tick-steel'); crowded = 0
    for c in CUES:
        if c['stem'] != 'fx' or not c['id'].startswith(('s-key-', 's-stone-', 's-card-on-paper', 's-footstep-', 's-tick-steel', 's-tag-tick-')):
            continue
        if c['id'] == 's-tick-steel' and any(0 < c['t'] - u < 0.04 for u in tick_t):
            crowded += 1; continue
        k = int(round(c['t'] * SR)); w = fx[k - n_of(0.03):k + n_of(0.06)].astype(np.float64)
        e = np.abs(w).max(axis=1)
        pre = e[:n_of(0.03) - 24].max() if c['id'].startswith(('s-key', 's-card', 's-footstep-01', 's-tag')) else 0
        on = np.argmax(e > max(0.1 * e.max(), 2 * pre)) - n_of(0.03)
        worst.append((on / SR * 1000, c['id']))
    lo, hi = min(worst), max(worst)
    check('sync: onset of every key, stone, card, tag tick, footstep and steel tick after its cue time', lo[0] >= -0.05 and hi[0] < 1000 / 24, 'earliest %.2f ms (%s), latest %.2f ms (%s); %d steel ticks not timed (another within 40 ms before)' % (lo + hi + (crowded,)),
          'on its frame: 0 to 41.7 ms, never early')

    # ---- the first telling
    rn = SN['s-rain']
    check('late-day air and birds', -56 < L(P_['drift-in']['t1'] + 5, P_['keys-received']['t0']) < -40, '%.1f LUFS' % L(P_['drift-in']['t1'] + 5, P_['keys-received']['t0']), 'light')
    check('rain', abs(L(rn['t0'] + 0.3, rn['t1']) - LVL['rain']) < 0.6, '%.1f LUFS' % L(rn['t0'] + 0.3, rn['t1']), str(LVL['rain']))
    fo = [c for c in CUES if c['id'] == 's-paper-1']; fl = CU['read_from_picture']['folder_local_s']; t0f = SHOT['S02.4']['t0']
    wantf = [fl['lands'], fl['cover_lifts'], fl['leaves'][0], fl['leaves'][1], fl['air']]
    check('the folder follows the drawn folder (bB_folder.js): lands, cover lifts, two leaves, the air', all(any(abs(c['t'] - (t0f + w_)) < 1e-3 for c in fo) for w_ in wantf), ' '.join('%.2f' % (c['t'] - t0f) for c in fo), ' '.join('%.2f' % w_ for w_ in wantf) + ' s into the shot')

    # ---- the lift and the lot (ruling 32)
    lift0, lift1 = P_['lift']['t0'], P_['lift']['t1']
    hum_band = lambda a, b: band_db(seg(bg, a, b).astype(np.float64), 100, 1200)
    st_b, l0, l8 = hum_band(b1['t0'] + 2, P_['drift-in']['t0']), hum_band(lift0 + 0.5, lift0 + 1.5), hum_band(lift1 + 0.5, lift1 + 2.0)
    check('the lift begins on one lamp at about the street bed\'s level (100 to 1200 Hz, its first second against the bed)', abs(l0 - st_b) < 6, '%.1f dB re the street bed' % (l0 - st_b), 'within 6 dB: the same lamp')
    check('  and ends in the hundred, louder than the one', 3 < l8 - l0 < 14, '%.1f dB above the first second' % (l8 - l0), 'it multiplies: 3 to 14 dB')
    cur = [L(lift0 + k * 0.5, lift0 + k * 0.5 + 1.0) for k in range(0, int((lift1 - lift0) * 2) + 2)]
    check('  the level through the lift (1 s windows every 0.5 s) never jumps', max(abs(np.diff(cur))) < 4.5 and max(cur) - cur[-1] < 4.0, ' '.join('%.0f' % v for v in cur), 'steps under 4.5 dB, and no hump more than 4 dB over where it ends')
    check('  nothing of the street under Shot K before the lift (100 to 1200 Hz against the lift\'s first second)', l0 - hum_band(lift0 - 4.9, lift0 - 0.1) > 10, '%.1f dB' % (l0 - hum_band(lift0 - 4.9, lift0 - 0.1)), 'more than 10 dB')
    tag = SHOT['S05.1']; strike = P_['gate-1-strike']
    h100 = L(lift1 + 1.0, tag['t0'] - 0.3); h37 = L(P_['after-strike']['t1'], P_['move-in-quarter']['t0']); hiss = L(P_['lights-let-go']['t0'] - 0.9, P_['lights-let-go']['t0'] - 0.1)
    check('the hundred ballasts, from the crane (%.1f to %.1f; with the air of the lot under them)' % (lift1 + 1, tag['t0'] - 0.3), abs(h100 - LVL['hum100']) < 1.2, '%.1f LUFS' % h100, str(LVL['hum100']))
    check('the hum of thirty-seven, against the hundred', abs((h37 - h100) - 10 * np.log10(0.3725)) < 1.5, '%.1f dB' % (h37 - h100), '%.1f dB (37.25 of 100, as power)' % (10 * np.log10(0.3725)))
    air = band_db(seg(bg, lift1 + 2, tag['t0'] - 1).astype(np.float64), 1250, 1400) - band_db(seg(bg, P_['the-stop']['t0'], P_['the-stop']['t1']).astype(np.float64), 1250, 1400)
    check('the lot has air: 1250 to 1400 Hz (between the hum\'s partials and its buzz) against the room tone of the stop', air > 3, '%.1f dB' % air, 'more than 3 dB: a place, not a tone')
    drips = [c for c in CUES if c['id'].startswith('s-lot-drip-')]
    check('wet ground: far drips on the lot, none in the tag shot or the five seconds after the strike', len(drips) >= 8 and not any(tag['t0'] - 0.3 <= c['t'] < tag['t1'] or strike['t0'] - 0.5 <= c['t'] < P_['after-strike']['t1'] for c in drips),
          '%d, %.1f to %.1f s, %.0f to %.0f m off' % (len(drips), drips[0]['t'], drips[-1]['t'], min(float(c['what'].split(',')[-1].split()[0]) for c in drips), max(float(c['what'].split(',')[-1].split()[0]) for c in drips)))
    mi = P_['move-in-quarter']; pb = P_['pull-back']
    close = L(mi['t1'] + 1, pb['t0'] - 0.5) - h37
    check('the approach brings the lens among the lamps: close on the quarter lamp against the thirty-seven from the crane', 3 < close < 9, '%+.1f dB' % close, 'closer and fuller, ridden: 3 to 9 dB')
    bz = lambda a, b: band_db(seg(bg, a, b).astype(np.float64), 2000, 5000) - band_db(seg(bg, a, b).astype(np.float64), 100, 600)
    check('  and a near lamp\'s buzz is heard: 2 to 5 kHz against the hum, close against the crane', bz(mi['t1'] + 1, pb['t0'] - 0.5) - bz(P_['after-strike']['t1'], mi['t0']) > 3, '%+.1f dB' % (bz(mi['t1'] + 1, pb['t0'] - 0.5) - bz(P_['after-strike']['t1'], mi['t0'])), 'more than 3 dB')
    check('hiss just before it runs, against the hum of thirty-seven', abs(hiss - h37) < 1.5, '%.1f dB' % (hiss - h37), '0 dB: the same lights')

    # ---- the river travelled (rulings 32, 47): the count at the reading height, the water close, the stones, the weir
    light = LI['exposure']['light']
    s75, s86, s91, s96 = SHOT['S07.5'], SHOT['S08.6'], SHOT['S09.1'], SHOT['S09.6']
    w1 = L(P_['lights-let-go']['t1'] + 0.5, SHOT['S07.1']['t0'] - 0.3); w2 = L(s75['t0'] + 1.5, s75['t1'] - 0.5); w3 = L(s86['t0'] + 1.5, s86['t1'] - 0.3); w3b = L(s91['t0'] + 3, s91['t1'] - 0.5); w4 = L(P_['exposure-opens']['t1'] + 1, s96['t1'] - 1)
    check('water after the price, against the hundred (the lens a little under the reading height)', -0.8 < (w1 - h100) - 10 * np.log10(light[1]) < 2.2, '%.1f dB' % (w1 - h100), '%.1f dB by count, and up to 2 dB of closeness' % (10 * np.log10(light[1])))
    check('water after the folder, at the reading height', abs((w2 - h100) - 10 * np.log10(light[2])) < 1.2, '%.1f dB' % (w2 - h100), '%.1f dB: the count and nothing else' % (10 * np.log10(light[2])))
    check('water after the door, at the reading height', abs((w3 - h100) - 10 * np.log10(light[3])) < 1.2, '%.1f dB' % (w3 - h100), '%.1f dB: the count and nothing else' % (10 * np.log10(light[3])))
    check('water with the exposure open: it rose by the factor it fell', abs((w4 - w3b) - 10 * np.log10(1 / light[3])) < 1.5, '%.1f dB' % (w4 - w3b), '%.1f dB (18.3 times)' % (10 * np.log10(1 / light[3])))
    check('  and stands where the hundred stood', abs(w4 - h100) < 1.0, '%.1f dB from the hundred' % (w4 - h100), '0 dB')
    body = lambda a, b: band_db(seg(bg, a, b).astype(np.float64), 170, 420) - band_db(seg(bg, a, b).astype(np.float64), 2500, 6000)
    zc = Z[1]['t0']
    cl = body(zc - 2.5, zc - 0.05) - body(s75['t0'] + 1.5, s75['t1'] - 0.5)
    check('WATER CLOSE: the body of the water (170 to 420 Hz against 2.5 to 6 kHz) in the last seconds before the door, against the reading height', cl > 6, '%+.1f dB' % cl, 'more than 6 dB: the lens is low over it')
    gr = L(zc - 2.0, zc - 0.05) - L(ap['t0'] + 0.3, ap['t0'] + 2.3)
    check('  and it grows through the approach to the door (last 2 s against first 2 s)', gr > 0.3, '%+.1f dB' % gr, 'rising')
    # the narrows in the ear: width of the bed on the marked row against the stereo width of the water
    def side(a, b):
        s2 = seg(bg, a, b).astype(np.float64); mid = s2.sum(axis=1); sd = s2[:, 0] - s2[:, 1]
        return 10 * np.log10((sd ** 2).mean() / (mid ** 2).mean())
    wd = COL['sx4'] - COL['sx0']; m_ = (FRT > P_['gate-2-contact']['t1'] + 6) & (FRT < s75['t0']); tn = float(FRT[m_][wd[m_].argmin()])
    nar = side(tn - 1.0, tn + 1.0) - side(SHOT['S07.6']['t0'] + 1, SHOT['S07.6']['t1'] - 1)
    check('ruling 47 in the ear: the water in the narrows below the paper (%.1f s, %.0f px wide) against the opened bed (1920 px)' % (tn, wd[m_].min()), nar < -2, '%+.1f dB of side against mid' % nar, 'narrower: under -2 dB (measured once the weir has fallen behind)')
    wf = SHOT['S07.2']['t0']; c2_ = P_['gate-2-contact']; drum = lambda a, b: band_db(seg(bg, a, b).astype(np.float64), 90, 160)
    check('THE WEIR APPROACHED: the paper\'s drumming (90 to 160 Hz), the two seconds before the lights reach it against the first two of the approach', drum(c2_['t0'] - 2, c2_['t0']) - drum(wf + 0.2, wf + 2.2) > 3,
          '%+.1f dB' % (drum(c2_['t0'] - 2, c2_['t0']) - drum(wf + 0.2, wf + 2.2)), 'it grows with the approach: more than 3 dB in that band, where the water\'s own body lies over it')
    swell = L(c2_['t1'] - 1.2, c2_['t1'] - 0.2) - L(c2_['t1'] + 4, c2_['t1'] + 8); swell0 = L(c2_['t1'] - 1.2, c2_['t1'] - 0.2) - L(c2_['t0'] - 6, c2_['t0'] - 1)
    check('THE GATE HAS A BODY OF SOUND (jury, editor and programmer): the last second of the contact against the water after it, and against the approach', swell > 5 and swell0 > 3, '%+.1f dB over what follows, %+.1f dB over the approach' % (swell, swell0), 'more than 5 and more than 3 dB')
    passed = drum(c2_['t1'] + 6, c2_['t1'] + 9) - drum(c2_['t1'] - 1, c2_['t1'])
    check('  and it passes: the weir, 6 to 9 s after the lens has crossed it', passed < -12, '%+.1f dB' % passed, 'gone: under -12 dB')
    sp = cue_of('s-stones-pass')
    check('the stones pass at the rate of travel', 'groups a second' in sp['note'], sp['note'].split(':')[0], 'one lap a group of stones')

    # ---- S10: what was spared
    to = P_['tile-opens']
    sr_ = L(to['t0'] + 0.5, to['t1'] - 0.5) - L(to['t1'] + 0.3, to['t1'] + 1.3)
    check('WHAT WAS SPARED: rain on a bonnet inside the opened tile, and shut off with it', sr_ > 8 and abs(L(to['t1'] + 0.3, to['t1'] + 1.3) - LVL['tone']) < 1.5, '%+.1f dB over the room tone that follows' % sr_, 'more than 8 dB; then the room')
    ch = cue_of('s-spared-chain'); tt = float(ch['level'].split('at ')[-1].rstrip(')'))
    pk = seg(fx, ch['t'], to['t1'] + 0.1); ipk = np.abs(pk).max(axis=1).argmax() / SR + ch['t']
    check('  the tow chain comes taut inside the two seconds, as the tile begins to shut', to['t0'] < ch['t'] and abs(ipk - tt) < 0.03 and tt < to['t1'] - 0.3, 'links from %.2f, taut at %.2f (loudest sample %.2f); the tile shuts %.2f to %.2f' % (ch['t'], tt, ipk, to['t1'] - 10 / 24, to['t1']))
    check('  nothing of ours in the three seconds after the eighty-nine stop but room tone', peak_db(seg(fx, P_['tiles-held']['t0'] + 0.3, P_['tiles-held']['t1'])) < -100 and abs(L(P_['tiles-held']['t0'] + 0.3, P_['tiles-held']['t1']) - LVL['tone']) < 1.0,
          'fx empty; bed %.1f LUFS' % L(P_['tiles-held']['t0'] + 0.3, P_['tiles-held']['t1']), 'three seconds in which nothing changes')
    # ---- the page
    pg = seg(fx, SN['s-none']['t0'], FILM_S)
    ech = [c for c in CUES if c['id'].startswith('s-echo-')]
    check('the page: no interface sounds; the three clues remembered, far off', len(ech) in (0, 3) and peak_db(pg) < -30, '%d cues, fx peak %.1f dBFS from %.0f s to the end' % (len(ech), peak_db(pg), SN['s-none']['t0']), 'none, or the three; never over -30 dBFS')

    # ---- low end, width, mono
    wsec = 3.0; worst = (99, 0, 0); share = (-999, 0)
    for a in np.arange(0, FILM_S - wsec, 1.5):
        s = seg(both, a, a + wsec).astype(np.float64)
        if np.abs(s).max() < 1e-5:
            continue
        lo_ = band_db(s, 20, 60); m = band_db(s, 60, 250) - lo_; sh = lo_ - band_db(s, 60, 20000)
        share = max(share, (sh, a))
        if m < worst[0] and sh > -45:
            worst = (m, a, sh)
    check('low-frequency budget: 20 to 60 Hz below 60 to 250 Hz, every 3 s window', worst[0] >= 18, 'least margin %.1f dB at %.1f s (windows whose 20 to 60 Hz is under -45 dB of their own energy are not counted)' % worst[:2], 'at least 18 dB')
    check('  20 to 60 Hz as a share of each window\'s energy', share[0] < -18, 'at most %.1f dB at %.1f s' % share, 'the low-frequency budget belongs to the orchestra\'s three strokes')
    hw = np.hanning(n_of(20.0))[:, None]                        # (a window with soft ends: a bed that is cut by the window's edge is not a low sound)
    sub = max(band_db(seg(both, a, a + 20).astype(np.float64) * hw, 5, 28) - band_db(seg(both, a, a + 20).astype(np.float64) * hw, 28, 20000) for a in np.arange(0, FILM_S - 20, 10) if np.abs(seg(both, a, a + 20)).max() > 1e-5)
    check('nothing below 28 Hz', sub < -40, 'at most %.1f dB re the rest' % sub, 'under -40 dB')
    lowc = []
    for a, b in ((b1['t0'] + 2, P_['drift-in']['t0']), (lift1 + 2, tag['t0'] - 1), (P_['after-strike']['t1'], mi['t0']), (b2['t0'] + 2, b2['t0'] + 12)):
        s = signal.sosfilt(signal.butter(4, 120, fs=SR, output='sos'), seg(both, a, b).astype(np.float64), axis=0)
        lowc.append(np.corrcoef(s[:, 0], s[:, 1])[0, 1])
    check('bass is mono: correlation below 120 Hz (street, hum of 100, hum of 37, last street)', min(lowc) >= 0.9, ' '.join('%.3f' % c for c in lowc), '0.9 or more here; the master makes it mono below 120')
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
    vo = VO; margins = []
    if os.path.exists(vo):
        for nline in EV['narration']:
            for s in nline['sentences']:
                v = read(vo, s['t0'], s['t1']); o = seg(both, s['t0'], s['t1']).astype(np.float64)
                if np.abs(o).max() < 1e-6:
                    continue
                margins.append((loud(v * 0.7071) - loud(o), s['id'], s['t0']))
        margins.sort()
        check('voice above effects and beds, every sentence (K-weighted, the storyteller as recorded)', margins[0][0] >= 12, 'least %.1f LU (%s at %.1f s); next %.1f (%s), %.1f (%s); median %.1f' % (
            margins[0] + margins[1][:2] + margins[2][:2] + (float(np.median([m[0] for m in margins])),)), 'at least 12 LU here, so 9 LU survives the music')

    # ---- believability in place
    k1 = seg(fx, K[0], K[0] + 0.25).mean(axis=1).astype(np.float64)
    X = np.abs(np.fft.rfft(k1 * np.hanning(len(k1)))) ** 2; f = np.fft.rfftfreq(len(k1), 1 / SR)
    share = X[(f >= 3000) & (f < 14000)].sum() / X.sum()
    check('key 1: energy between 3 and 14 kHz', share > 0.9, '%.0f%% of its energy' % (share * 100), 'a real key clink: no harmonic series, nothing low')

    with open(os.path.join(OUT, 'qc.md'), 'w') as fh:
        fh.write('# Sound stems: what was measured\n\nWritten by `src/sound/qc.py` on the round 3 lock (%g s). %d checks, %d pass.\n\n| check | result | measured | wanted |\n|---|---|---|---|\n' % (FILM_S, len(rows), sum(r[1] == 'pass' for r in rows)))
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
    for t in range(0, int(FILM_S) + 1, 30):
        d.text((x_of(t) - 8, Hp + 24), '%d:%02d' % (t // 60, t % 60), fill=(170, 177, 170), font=fo)
    im.save(os.path.join(ST, 'loudness_curve.png'))


def marks_in(a, b, only=None):
    out = []
    skip = ('s-bird', 's-release-', 's-footstep-', 's-stone-', 's-tick-steel', 's-tile-stop-', 's-lot-drip-', 's-room-tone', 's-day-air', 's-paper-1', 's-paper-close', 's-white', 's-ballasts-37', 's-nothing', 's-lift', 's-water-close', 's-stones-pass', 's-door-approach', 's-none')
    seen = set()
    for c in CUES:
        if a <= c['t'] < b:
            pre = next((p for p in skip if c['id'].startswith(p)), None)
            if pre:
                if pre in seen or pre in ('s-day-air',):
                    continue
                seen.add(pre)
            out.append((c['t'] - a, c['id'][2:]))
    return out


def details():
    P_ = PIC_; K = [k['t'] for k in EV['key_sounds']]; st = EV['stone_clicks']; Z = EV['digital_zero']; r_ = lambda v: round(v, 2)
    b1, b2 = SN['s-street-bed-1'], SN['s-street-bed-2']; c2, c3 = P_['gate-2-contact'], P_['gate-3-contact']; to = P_['tile-opens']; ts = P_['tiles-stop']
    mi, pb, run = P_['move-in-quarter'], P_['pull-back'], P_['lights-let-go']
    return [('PROLOGUE: a room; the street arrives; the cut to Shot K; the stored bed', 0, r_(b1['t0'] + 8)),
            ('the stop: room tone, the first zero, the rewind', r_(P_['the-stop']['t0'] - 6), r_(P_['lift']['t0'])),
            ('THE LIFT: one lamp recedes, a hundred come on, air; then the lot', r_(P_['lift']['t0'] - 1.5), r_(P_['lift']['t1'] + 6)),
            ('twenty stones, coming nearer', r_(st[0]['t'] - 0.5), r_(st[-1]['t'] + 1.0)),
            ('THE STRIKE in a space: 62 releases and one partial', r_(P_['gate-1-strike']['t0'] - 0.3), r_(P_['gate-1-strike']['t1'] + 0.9)),
            ('the lot: hum of 37, air, far drips, the blue pulse', r_(P_['blue-pulse']['t'] - 6), r_(P_['blue-pulse']['t'] + 4)),
            ('THE APPROACH to the quarter lamp, close, and the step back into hiss', r_(mi['t0'] - 1), r_(run['t0'] + 1)),
            ('the lights run: hiss into water, the stones begin to pass', r_(run['t0'] - 1), r_(run['t1'] + 6)),
            ('THE WEIR APPROACHED (paper drumming grows), the pour, the knocks, and it passes', r_(SHOT['S07.2']['t0'] - 1), r_(c2['t1'] + 9)),
            ('the weir: the contact', r_(c2['t0'] - 1), r_(c2['t1'] + 2)),
            ('stones passing, three seconds on the approach to the paper', r_(c2['t0'] - 6), r_(c2['t0'] - 3)),
            ('key 2, over the water', r_(K[1] - 1.3), r_(K[1] + 1.7)),
            ('THE DOOR APPROACHED: the water comes close; zero; the door; ticks against steel', r_(SHOT['S08.2']['t0'] - 0.5), r_(c3['t1'] + 6)),
            ('the exposure opens', r_(P_['exposure-opens']['t0'] - 3), r_(P_['exposure-opens']['t1'] + 3)),
            ('three strands turn white', r_(P_['walk-away-orange']['t0'] - 0.5), r_(P_['white-current']['t0'] + 2)),
            ('key 3, on metal', r_(K[2] - 0.1), r_(K[2] + 0.6)),
            ('THE EIGHTY-NINE STOP, and three seconds of nothing', r_(ts['t0'] - 0.3), r_(ts['t1'] + 1.5)),
            ('eighty-nine stop: half a second', r_(ts['t0'] + 0.6), r_(ts['t0'] + 1.1)),
            ('WHAT WAS SPARED: rain on a bonnet, a tow chain', r_(to['t0'] - 0.4), r_(to['t1'] + 0.4)),
            ('the tow chain', r_(to['t0'] + 0.15), r_(to['t1'] - 0.3)),
            ('the walker: footsteps, right to left, to the cut to black', r_(SN['s-footsteps']['t0'] - 0.5), r_(SN['s-last-footstep']['t'] + 1.5)),
            ('one footstep', r_(SN['s-last-footstep']['t'] - 0.05), r_(SN['s-last-footstep']['t'] + 0.4)),
            ('THE ENDING: the last street bed, the far car, the pool held, into the page', r_(b2['t0'] - 2), r_(b2['t1'] + 4)),
            ('THE PAGE: room tone and the three clues remembered', r_(P_['page-stop-price']['t0']), r_(P_['page-stop-mechanic']['t1'])),
            ('the tag: one tick and the card\'s shiver (S02)', r_(SHOT['S02.3']['t0'] + PT['tagTickLocal'] - 0.1), r_(SHOT['S02.3']['t0'] + PT['tagTickLocal'] + 0.5)),
            ('folder lands, cover falls open, two leaves, the air', r_(SHOT['S02.4']['t0']), r_(SHOT['S02.4']['t1'])),
            ('card laid, and slid back in two pushes', r_(SHOT['S02.5']['t0']), r_(P_['card-slides']['t1'] + 0.5)),
            ('rain, cut dry at each end; the wiper\'s one sweep', r_(SN['s-rain']['t0'] - 0.4), r_(SN['s-rain']['t1'] + 0.4)),
            ('key 1', r_(K[0] - 0.05), r_(K[0] + 0.35)),
            ('the last frames: tone goes with the picture', r_(FILM_S - 2), r_(FILM_S))]


def draw_sheets(both):
    ims = []
    for s in EV['sequences']:
        a = s['t0']; b = s['t1']
        ims.append(spec_image(seg(both, a, b), f"{s['id']} {s.get('title', '')}  {a:.1f} to {b:.1f} s  (fx + bg)", w=1500, h=170, t0=a, floor_db=-125, top_db=-45, marks=marks_in(a, b)))
    for k in range(0, len(ims), 4):
        sheet(ims[k:k + 4], os.path.join(ST, f'spectro_seq_{k // 4 + 1}.png'), cols=1)
    det = details()
    ims = [spec_image(seg(both, a, b), f'{name}  {a} to {b} s', w=860, h=200, t0=a, marks=marks_in(a, b) if 3 < b - a < 40 else ()) for name, a, b in det]
    for k in range(0, len(ims), 6):
        sheet(ims[k:k + 6], os.path.join(ST, f'spectro_detail_{k // 6 + 1}.png'), cols=2)


def excerpt_list():
    P_ = PIC_; K = [k['t'] for k in EV['key_sounds']]; Z = EV['digital_zero']; f = lambda v: round(float(v), 1)
    b1, b2 = SN['s-street-bed-1'], SN['s-street-bed-2']; c2, c3 = P_['gate-2-contact'], P_['gate-3-contact']
    return [('01_prologue_a_room', 0.0, 'the room: is it near silence, and still a room?'), ('02_prologue_the_street_arrives', f(P_['prologue-cut']['t'] - 9), 'the street comes up under the pool of light; the cut to Shot K at %.0f should not be heard' % P_['prologue-cut']['t']),
            ('03_street_bed_and_the_drip', f(b1['t0'] + 1), 'the stored bed; one drip at %.1f' % (b1['t0'] + 5.7)), ('04_the_tag_one_tick', f(SHOT['S02.3']['t0']), 'birds; the tag meets the glass once'),
            ('05_folder_lands_leaves_turn', f(SHOT['S02.4']['t0']), 'lands, cover falls open, two leaves'), ('06_card_laid_and_slid_back', f(SHOT['S02.5']['t0']), 'the card laid; two pushes'),
            ('07_key_1_and_the_rain', f(K[0] - 2), 'the keys touch once; then rain, a wiper, cut dry'), ('08_the_stop_room_tone', f(P_['the-stop']['t0'] - 3), 'the film stops: only the room'),
            ('09_zero_and_rewind', f(Z[0]['t0'] - 4), 'true silence, then very low tone'), ('10_the_lift', f(P_['lift']['t0'] - 1), 'one lamp close; it recedes; the others come on; air'),
            ('11_the_lot_and_twenty_stones', f(EV['stone_clicks'][0]['t'] - 3), 'a hundred ballasts with air; stones laid from far to near'), ('12_the_strike_in_a_space', f(P_['gate-1-strike']['t0'] - 3), 'sixty-three releases across a place; then five seconds of thirty-seven'),
            ('13_blue_pulse_and_far_drips', f(P_['blue-pulse']['t'] - 5), 'the hum of 37; a drop on wet ground far off; the pulse'), ('14_approach_to_the_quarter_lamp', f(P_['move-in-quarter']['t0'] - 1), 'the lens comes down among the lamps: they grow and pass'),
            ('15_close_then_hum_breaks_to_hiss', f(P_['pull-back']['t0'] - 4), 'the quarter lamp close, its buzz; the step back; hiss'), ('16_the_lights_run', f(P_['lights-let-go']['t0'] - 1), 'hiss into water; the stones begin to pass'),
            ('17_weir_approached', f(c2['t0'] - 9), 'the paper drumming, growing; stones passing on the left'), ('18_weir_the_gate', f(c2['t0'] - 1), 'the pour through the openings, 2,055 knocks; it passes behind'),
            ('19_key_2_over_the_water', f(K[1] - 4), 'the same keys, far, in the hall'), ('20_card_alone', f(SHOT['S08.1']['t0'] + 1), 'the card and its slide, alone over room tone'),
            ('21_door_approached_into_zero', f(Z[1]['t0'] - 9), 'the water comes close as the lens comes down; then nothing'), ('22_the_door_and_ticks_on_steel', f(Z[1]['t1'] - 2), 'no effect at the door; the water returns thin; ticks'),
            ('23_exposure_opens', f(P_['exposure-opens']['t0'] + 2), 'the still hiss rises by the factor it fell'), ('24_strands_turn_white', f(P_['walk-away-orange']['t0'] - 2), 'three bands open to white'),
            ('25_key_3_on_metal', f(K[2] - 5), 'the keys on the bonnet: the last time'), ('26_the_eighty_nine_stop', f(P_['tiles-stop']['t0'] - 2), 'eighty-nine leaves fall shut; three seconds of nothing'),
            ('27_what_was_spared', f(P_['tile-opens']['t0'] - 3), 'two seconds: rain on a bonnet, a tow chain'), ('28_the_walker', f(SN['s-footsteps']['t0'] - 1), 'steps arriving from outside the frame'),
            ('29_last_footstep_into_black', f(SN['s-last-footstep']['t'] - 7), 'right to left; the last heel; black'), ('30_last_street_bed', f(b2['t0'] - 2), 'the street again, the same samples'),
            ('31_the_pool_held_far_car', f(b2['t1'] - 9), 'a car a street away under the end of the last line; the bed let go'), ('32_the_page_clues_remembered', f(P_['page-stop-price']['t0']), 'far off: the tick, a leaf, the card'),
            ('33_the_last_frames', f(FILM_S - 10), 'tone goes with the picture')]


def cut_excerpts(both):
    vo = VO; mu = os.path.join(ROOT, 'out', 'music', 'stems', 'mix.wav')
    mu_ok = os.path.exists(mu) and abs(sf.info(mu).frames / sf.info(mu).samplerate - FILM_S) < 0.01
    what = 'the music stem on disk when this was cut (`out/music/stems/mix.wav`, %s)' % ('the film\'s length' if mu_ok else 'NOT the film\'s length: left out')
    lines = ['# Excerpts\n', 'Ten seconds each. `excerpts/NAME.wav`: effects and beds with the voice of record (`out/vo4/narration.wav`) and ' + what + ', summed at unity and turned '
             'down 3 dB: a rough balance, not the mix. `excerpts/solo/NAME.wav`: effects and beds alone, 12 dB up.\n', '| file | from | to | what to listen for | cues in it |', '|---|---|---|---|---|']
    for old in os.listdir(EX) + ['solo/' + f_ for f_ in os.listdir(os.path.join(EX, 'solo'))]:
        if old.endswith('.wav'):
            os.remove(os.path.join(EX, old))
    EXC = excerpt_list()
    for name, a, hear in EXC:
        a = max(0.0, min(a, FILM_S - 10)); b = a + 10
        s = seg(both, a, b).astype(np.float64)
        sf.write(os.path.join(EX, 'solo', name + '.wav'), np.clip(s * amp(12), -1, 1), SR, subtype='PCM_24')
        m = s.copy()
        if os.path.exists(vo):
            m += read(vo, a, b)[:len(m)] * 0.7071 * 1.4142                         # the voice in the centre at its recorded level
        if mu_ok:
            m += read(mu, a, b)[:len(m)]
        sf.write(os.path.join(EX, name + '.wav'), np.clip(m * amp(-3), -1, 1), SR, subtype='PCM_24')
        ms = marks_in(a, b)
        lines.append(f"| {name}.wav | {a} | {b} | {hear} | {'; '.join('%s at %.2f' % (l, a + t) for t, l in ms[:6])} |")
    open(os.path.join(EX, 'README.md'), 'w').write('\n'.join(lines) + '\n')
    rows_ = ''.join(f'<tr><td>{max(0.0, min(a, FILM_S - 10)):g} s</td><td><b>{name[3:].replace("_", " ")}</b><br><span>{hear}</span></td><td><audio controls preload="none" src="{name}.wav"></audio></td><td><audio controls preload="none" src="solo/{name}.wav"></audio></td></tr>\n' for name, a, hear in EXC)
    open(os.path.join(EX, 'listen.html'), 'w').write('<!doctype html><meta charset="utf-8"><title>Sound excerpts</title><style>body{font:15px/1.5 system-ui;background:#101317;color:#eef1ec;max-width:1200px;margin:2em auto}'
        'td,th{padding:.35em .8em;text-align:left;border-bottom:1px solid #2c333b;vertical-align:top}span{color:#aab1aa;font-size:13px}audio{height:32px;width:300px}</style><h1>Sound design, third pass: excerpts</h1>'
        '<p>Ten seconds each, on the round 3 lock (660 s). "In the film": effects and beds with the storyteller voice and the music stem as it stood when this was cut (a rough balance, not the mix). '
        '"Alone": effects and beds only, 12 dB up. Headphones, please: several of these are meant to be barely there.</p>'
        '<table><tr><th>from</th><th>what, and what to listen for</th><th>in the film</th><th>alone, +12 dB</th></tr>\n' + rows_ + '</table>\n')


if __name__ == '__main__':
    main()
