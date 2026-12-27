"""palette.py : every designed sound of the film, built from physical behaviour. No recording exists.

Each generator is seeded by name, returns float64 at 48 kHz (mono unless it says stereo), and states the thing it
is: its material, how it is excited, and how it decays. build.py places them; qc.py checks them against what the
real thing looks like on a spectrogram.

One family (sound bible, principle 4):
  the lamp     ballast hum -> a hundred hums -> hiss -> water made of that hiss
  the paper    tag, folder pages, card, the paper weir
  the metal    keys (one object, three times), the bonnet, relay releases, steel
  the ground   stones, footsteps, the drip, the wet kerb
  the air      street, late-day air and birds, rain, room tone, the air of the lift

The first telling is a picture book (director's ruling 27), and its sounds are foley for a drawn film: the real
thing, close, but lighter and a little stylised. In practice, for the tag, the paper, the card, the keys, the
birds, the air and the rain: one clear gesture each, fewer and cleaner events, less low end and less noise
around the event, and the pitched ones (the tag on glass) sit on notes of the film's D. Each docstring says what
was drawn. The same recordings return, alone, when the object returns drained to grey.
"""
import numpy as np
from scipy import signal
from lib import (SR, rng, n_of, amp, db, bp, lp, hp, reson, tilt, slow_noise, env_ad, fade, modal, strike, contact_gain, k_gain,
                 to_stereo, lot, hall, scatter_ir, convolve_st, pan_lr)

# =============================================================== the lamp

# A magnetic ballast hums at twice the mains frequency (the iron core is squeezed once per half cycle), with a
# falling series of harmonics and a little lamination buzz. Real mains gives 100 Hz (G) or 120 Hz (B, a quarter
# tone flat). This film's street hums at 110 Hz: A2, the dominant of D, the note the score holds unresolved
# before the door. Believable as mains hum (it lies between the two real ones); tuned to the score (principle 11).
F0 = 110.0
HUM_DB = np.array([0, -3, -6, -10, -13, -17, -20, -24, -27, -31])       # partials 1..10 of the hum


def lamp_partials(name):
    """One lamp's own colour: partial levels a few dB either side of the family's, and its own phases. Every
    lamp has the same K-weighted power: one lamp counts as one."""
    r = rng('lamp:' + name)
    a = amp(HUM_DB + r.uniform(-3.5, 3.5, len(HUM_DB)))
    a[0] = amp(r.uniform(-1.5, 1.5))
    ph = r.uniform(0, 2 * np.pi, len(HUM_DB))
    det = 1.0                                                                      # one supply: every ballast hums at exactly 110 Hz
    a = a / np.sqrt(np.sum(k_gain(F0 * np.arange(1, len(a) + 1)) * a ** 2 / 2))
    return a, ph, det


def lamp_hum(name, n, t0=0.0):
    """One ballast, n samples from film-free time t0: returns (fundamental, upper partials), unit-level family.
    Partials by powers of one complex exponential, so a hundred lamps are cheap."""
    a, ph, det = lamp_partials(name)
    t = t0 + np.arange(n) / SR
    z = np.exp(2j * np.pi * F0 * det * t).astype(np.complex64)
    zh = z.copy()
    fund = a[0] * (zh * np.complex64(np.exp(1j * ph[0]))).imag
    up = np.zeros(n, dtype=np.float32)
    for h in range(1, len(a)):
        zh = zh * z
        up += (a[h] * (zh * np.complex64(np.exp(1j * ph[h]))).imag).astype(np.float32)
    return fund.astype(np.float32), up


def lamp_buzz(name, n, t0=0.0):
    """Lamination buzz: fine noise that opens twice in each mains cycle (once per squeeze of the core)."""
    r = rng('buzz:' + name)
    t = t0 + np.arange(n) / SR
    gate = np.abs(np.sin(np.pi * F0 * t + r.uniform(0, np.pi))) ** 6
    x = bp(r.standard_normal(n), 1400, 5200, 1) * gate
    return (x / (x.std() + 1e-12)).astype(np.float32)


def drip():
    """One drop from a gutter into a shallow puddle. The tick of the impact, then the bubble it traps: a damped
    tone near 1.8 kHz (Minnaert: a 1.8 mm bubble) that rises as the bubble nears the surface, and a smaller one."""
    r = rng('drip')
    n = n_of(0.16)
    t = np.arange(n) / SR
    y = np.zeros(n)
    tick = hp(r.standard_normal(n), 1800) * env_ad(n, 0.0002, 0.004)
    y += 0.25 * tick / np.abs(tick).max()
    for f1, rise, t60, a, at in [(1780, 0.22, 0.050, 1.0, 0.0045), (2950, 0.15, 0.024, 0.38, 0.0125), (1210, 0.10, 0.035, 0.22, 0.021)]:
        k = n_of(at)
        tt = t[:n - k]
        f = f1 * (1 + rise * (1 - np.exp(-tt / 0.012)))
        b = a * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-6.908 * tt / t60) * np.clip(tt / 0.0006, 0, 1)
        y[k:] += b
    y += 0.2 * modal([415], [0.03], [1.0], 0.16)[:n] * np.clip(t / 0.002, 0, 1)      # the puddle's small plop
    y = hp(y, 300, 2)
    return y / np.abs(y).max()


CAR_AT = 14.6      # seconds into the street bed at which the one far car is nearest (round three: in the hold after the last line)


def far_traffic(n, name='traffic', car_at=CAR_AT, car_s=1.5):
    """Traffic a long way off (stereo). Air has taken the treble: what arrives is a low wash, 70 to 600 Hz, that
    swells and thins as vehicles pass somewhere out of sight; and, late, one car a street away (car_at None: no car)."""
    r = rng(name)
    out = np.zeros((n, 2))
    mid = lp(hp(tilt(r.standard_normal(n), -7.5, 200.0), 85, 6), 650, 2)
    sw = np.clip(1 + 0.28 * slow_noise(r, n, 0.12) + 0.12 * slow_noise(r, n, 0.5), 0.3, 2)
    low = lp(mid, 170, 4)                                                         # below 170 Hz the wash is one signal: bass is mono
    for c in range(2):
        x = lp(hp(tilt(r.standard_normal(n), -7.5, 200.0), 85, 6), 650, 2)
        out[:, c] = (low + hp(0.8 * mid + 0.6 * x, 170, 4)) * sw
    out /= out.std()
    if car_at is None:
        return out
    # one car, a street away: tyre wash that brightens as it nears and darkens as it goes
    t = np.arange(n) / SR
    g = np.exp(-0.5 * ((t - car_at) / car_s) ** 2)
    car = hp(tilt(r.standard_normal(n), -5.0, 400.0), 60, 4)                         # nothing of ours lives below 28 Hz
    near = bp(car, 180, 1500, 2); far = bp(car, 120, 500, 2)
    car = (far / far.std() * (1 - g) + near / near.std() * g) * g
    p = 0.55 - 0.5 * (t - (car_at - 5.0)) / 8.5
    l, rr = pan_lr(p)
    clo = lp(car, 170, 4); chi = car - clo
    out += 0.9 * np.stack([clo * 0.7071 + chi * l, clo * 0.7071 + chi * rr], axis=1)
    return out


def street_bed(seconds=21.0):
    """THE STREET BED (stereo): a lamp ballast humming high and left, traffic a long way off, one drip.
    Made once, stored, and laid under S01 and under the last Shot K, sample for sample."""
    n = n_of(seconds)
    r = rng('street')
    f, u = lamp_hum('street', n)
    flut = 1 + 0.05 * slow_noise(r, n, 0.7) + 0.02 * slow_noise(r, n, 9)
    hum_c = f.astype(np.float64) * flut                                           # the fundamental stays in the centre (bass is mono)
    hum_u = (u.astype(np.float64) + 0.10 * lamp_buzz('street', n)) * flut
    ballast = np.stack([hum_c, hum_c], axis=1) * 0.7071 + to_stereo(hum_u, -0.42)
    ballast = ballast / ballast.std() * amp(-45.5) / 0.7                          # set by level below
    tr = far_traffic(n)
    d = lot(drip(), 0.28, ground_ms=3.0, wall_ms=62.0)
    bed = _to_level(ballast, -42.5) + _to_level(tr, -41.5)
    k = n_of(5.7)
    bed[k:k + len(d)] += d * amp(-25.0)
    return fade(bed, n_in=n_of(1.5))


def _put(y, x, k, g=1.0):
    m = min(len(x), len(y) - k)
    if m > 0:
        y[k:k + m] += g * x[:m]


def _to_level(x, target):
    from lib import set_loud
    return set_loud(x, target)


# =============================================================== the air

def room_tone(n, name='room'):
    """Room tone (stereo): air in a quiet room. Noise from 80 Hz to 6 kHz falling 4 dB an octave, drifting a
    decibel or so, partly decorrelated. No hum in it: the hum is the lamps'."""
    r = rng('tone:' + name)
    mid = r.standard_normal(n)
    out = np.zeros((n, 2))
    for c in range(2):
        x = 0.75 * mid + 0.66 * r.standard_normal(n)
        x = lp(hp(tilt(x, -4.0), 95, 4), 6000, 2)
        out[:, c] = x * amp(1.2 * np.clip(slow_noise(r, n, 0.15), -1.5, 1.5))             # a decibel or so, never more than two
    return out / out.std()


def day_air(n):
    """Late-day air outdoors (stereo): open air with a breeze that comes and goes. Brighter than a room, no walls."""
    r = rng('air')
    mid = r.standard_normal(n)
    out = np.zeros((n, 2))
    gust = slow_noise(r, n, 0.18)
    for c in range(2):
        x = 0.6 * mid + 0.8 * r.standard_normal(n)
        base = lp(hp(tilt(x, -3.0), 220, 4), 5000, 2)
        leaf = bp(tilt(r.standard_normal(n), -1.0), 1800, 7500, 1)               # leaves when the breeze lifts
        g = np.clip(gust + 0.5 * slow_noise(r, n, 0.6), -2, 2.5)
        out[:, c] = base / base.std() * amp(1.5 * g) + 0.10 * leaf / leaf.std() * np.clip(g, 0, None) ** 1.5   # drawn air: a gentler breeze, fewer leaves
    return out / out.std()


def _syll(r, f_pts, dur, rough=0.12, h2=-20.0, shape=0.6):
    """One bird syllable: a whistle whose pitch follows f_pts, with the slight roughness of a syrinx."""
    n = n_of(dur)
    u = np.linspace(0, 1, n)
    f = np.interp(u, np.linspace(0, 1, len(f_pts)), f_pts)
    f = f * (1 + 0.004 * slow_noise(r, n, 60))
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.sin(np.pi * u) ** shape * (1 + rough * slow_noise(r, n, 45))
    return e * (np.sin(ph) + amp(h2) * np.sin(2 * ph) + amp(h2 - 9) * np.sin(3 * ph))


def bird_song(r):
    """An evening songbird's phrase (blackbird family): four to six mellow fluted notes between 1.7 and 3.2 kHz,
    then a quiet high squeak. No two phrases alike."""
    out = np.zeros(n_of(3.4))
    t = 0.0
    base = r.uniform(1900, 2500)
    for _ in range(r.integers(4, 7)):
        d = r.uniform(0.13, 0.30)
        f0 = base * 2 ** (r.uniform(-4, 5) / 12)
        kind = r.integers(0, 4)
        pts = [[f0, f0 * 1.02, f0], [f0 * 0.86, f0, f0 * 1.01], [f0 * 1.12, f0, f0 * 0.97], [f0, f0 * 1.19, f0 * 1.17, f0 * 0.98]][kind]
        s = _syll(r, pts, d, rough=0.05, h2=-26) * r.uniform(0.6, 1.0)
        k = n_of(t); out[k:k + len(s)] += s
        t += d + r.uniform(0.03, 0.11)
    for _ in range(r.integers(2, 5)):                                             # the squeaky coda
        d = r.uniform(0.035, 0.07); f0 = r.uniform(4800, 6800)
        s = _syll(r, [f0, f0 * r.uniform(0.8, 1.25)], d, rough=0.25, h2=-14) * 0.22
        k = n_of(t); out[k:k + len(s)] += s
        t += d + r.uniform(0.015, 0.05)
    return out[:n_of(t + 0.05)]


def bird_chirps(r):
    """Sparrows under an eave: short dry chirps, 3.5 to 5.5 kHz, a strong second harmonic, in twos and threes."""
    out = np.zeros(n_of(2.2)); t = 0.0
    for _ in range(r.integers(1, 5)):
        f0 = r.uniform(3600, 4500)
        s = _syll(r, [f0 * 1.05, f0 * 1.28, f0 * 0.92, f0 * 0.8], r.uniform(0.07, 0.11), rough=0.3, h2=-9, shape=0.9) * r.uniform(0.5, 1.0)
        k = n_of(t); out[k:k + len(s)] += s
        t += r.uniform(0.2, 0.46)
    return out[:n_of(t)]


def bird_two_note(r):
    """A small bird repeating two notes, far off: high, then lower, three or four times."""
    out = np.zeros(n_of(2.5)); t = 0.0
    hi = r.uniform(4300, 4900); lo = hi * r.uniform(0.76, 0.82)
    for _ in range(r.integers(2, 5)):
        for f0, d in ((hi, 0.10), (lo, 0.13)):
            s = _syll(r, [f0 * 1.01, f0, f0 * 0.985], d, rough=0.1, h2=-26)
            k = n_of(t); out[k:k + len(s)] += s
            t += d + 0.05
        t += r.uniform(0.04, 0.1)
    return out[:n_of(t)]


def birds(seconds, density):
    """BIRDS LATE IN THE DAY (stereo), `seconds` long. density(t) in 0..1 thins them (the door at dusk). Three
    birds at three distances; each sings when it likes. Returns (audio, list of (t, which))."""
    n = n_of(seconds)
    out = np.zeros((n + n_of(4.5), 2))
    log = []
    plan = [  # name, generator, mean gap s, pan, level dB, distance low-pass Hz, scatter dB
        # drawn birds: each a little nearer than life (less air, a shorter scatter), so each phrase is one clean line
        ('song', bird_song, 7.5, -0.5, 0.0, 6500, -13.0),
        ('chirps', bird_chirps, 4.6, 0.55, -7.0, 9000, -18.0),
        ('two-note', bird_two_note, 11.0, 0.15, -11.0, 5600, -10.0),
    ]
    for name, gen, gap, p, lev, cut, sc in plan:
        r = rng('birds:' + name)
        ir = scatter_ir('birds:' + name, tail_db=sc)
        t = r.uniform(0.6, gap)
        while t < seconds - 0.5:
            d = float(density(t))
            if r.random() < d:
                s = lp(gen(r), cut)
                y = convolve_st(to_stereo(hp(s, 900, 2), p + r.uniform(-0.06, 0.06)), ir) * amp(lev + r.uniform(-3, 1))
                k = n_of(t); out[k:k + len(y)] += y[:len(out) - k]
                log.append((round(t, 3), name))
            t += gap * r.uniform(0.55, 1.6)
    return out[:n], sorted(log)


def rain(seconds):
    """RAIN ON GLASS (stereo), heard from inside the car, and drawn: a light, even rain in which every drop is
    one event. Nothing in it is a bed of filtered noise (a real roof in rain is a patter of separate impacts, and
    on a spectrogram it is grainy from 200 Hz to 5 kHz, not smooth).
      the roof     about 240 drops a second on lined sheet steel: each a dull knock, one of 28 places on the
                   panel (a mode between 310 and 1250 Hz, gone in 10 to 26 ms) with the broad thud of the contact;
      the glass    about 26 a second on the windscreen, close to the ear: a tick and two glassy partials, the
                   large ones heard singly, left to right across the screen;
      outside      the rain on the road, far and soft: the only continuous part, 14 dB under the rest.
    It has no tail: it is cut dry at both ends."""
    r = rng('rain')
    n = n_of(seconds)
    out = np.zeros((n + n_of(0.08), 2))
    # the roof
    V = 28
    for v in range(V):
        f = 310 * (1250 / 310) ** ((v + r.uniform(0, 1)) / V)
        t60 = r.uniform(0.012, 0.026) * (420 / f) ** 0.35
        ir = modal([f, f * r.uniform(1.5, 1.9), f * r.uniform(2.4, 3.1)], [t60, t60 * 0.7, t60 * 0.5], [1.0, 0.5, 0.28], 0.06)
        ir = strike(ir, r.uniform(0.7, 1.3))
        m = len(ir)
        th = bp(r.standard_normal(m), 320, 3200, 1) * env_ad(m, 0.0004, 0.008)          # the contact itself: broad and dull
        ir = ir / np.abs(ir).max() + 0.8 * th / np.abs(th).max()
        k = r.poisson(240 / V * seconds)
        pos = (r.uniform(0, seconds - 0.03, k) * SR).astype(int)
        a = np.clip(r.pareto(3.0, k) + 0.35, 0.35, 2.0)                             # an even rain: no drop much heavier than the rest
        p = r.uniform(-0.6, 0.6)
        tr = np.zeros(n); np.add.at(tr, pos, a)
        y = signal.fftconvolve(tr, ir)[:n]
        l, rr = pan_lr(p)
        out[:n, 0] += y * l; out[:n, 1] += y * rr
    roof = out[:n] / out[:n].std()
    # the glass
    k = r.poisson(26 * seconds)
    times = np.sort(r.uniform(0, seconds - 0.04, k))
    size = np.clip(r.pareto(2.2, k) + 0.25, 0.25, 2.6)
    drops = np.zeros((n + n_of(0.06), 2))
    for t, sz in zip(times, size):
        m = n_of(0.04)
        f1 = 1700 * (5600 / 1700) ** r.random() / sz ** 0.25                       # every drop finds its own place on the glass
        ir = modal([f1, f1 * r.uniform(1.45, 1.62)], [0.007 + 0.004 * sz, 0.005 + 0.002 * sz], [1.0, r.uniform(0.3, 0.6)], 0.04)
        d = strike(ir, 0.18 + 0.05 * sz)
        ck = hp(r.standard_normal(m), 2500) * env_ad(m, 0.0001, 0.0025)
        d = d / (np.abs(d).max() + 1e-9) + 0.45 * ck / np.abs(ck).max()
        d = d / (np.abs(d).max() + 1e-9) * sz
        l, rr = pan_lr(r.uniform(-0.7, 0.7))
        j = n_of(t)
        drops[j:j + m, 0] += d * l; drops[j:j + m, 1] += d * rr
    drops = drops[:n] / drops.std()
    drops = 5.0 * np.tanh(drops / 5.0)                                            # the largest are heard singly, not as shots
    far = np.zeros((n, 2))
    mid = r.standard_normal(n)
    for c in range(2):
        x = bp(tilt(0.5 * mid + 0.87 * r.standard_normal(n), -1.0), 900, 5200, 1) * (1 + 0.15 * slow_noise(r, n, 4.0))
        far[:, c] = x / x.std()
    y = 0.8 * roof + 0.7 * drops + amp(-14) * far
    y = hp(y, 230, 4)
    return fade(y / y.std(), n_in=96, n_out=96)                                   # 2 ms: a cut, not a fade


# =============================================================== the paper

def paper_move(name, dur, weight=1.0, bright=1.0, skew=0.6):
    """Paper flexing (mono): a sheet lifted or turned. The crackle is many tiny buckling events, each a click
    coloured by the sheet (broad peaks, 1.5 to 6 kHz); under it the hush of the surface moving through air and
    the low flutter of the sheet. Heavier stock (weight > 1) is lower and slower."""
    r = rng('paper:' + name)
    n = n_of(dur)
    u = np.arange(n) / n
    e = np.sin(np.pi * u ** skew) ** 1.6
    rate = 330 * e * (0.6 + 0.4 * (1 + slow_noise(r, n, 7)) / 2)                 # drawn paper: fewer buckles, each one heard
    imp = (r.random(n) < rate / SR) * np.clip(r.pareto(2.6, n) + 0.2, 0, 7) * r.choice([-1, 1], n)
    c = bp(imp, 1100 / weight, 7800 * bright, 1)
    c = c + 0.8 * reson(imp, 2150 / weight, 2.2) + 0.6 * reson(imp, 3500 / weight, 2.5) + 0.35 * reson(imp, 5400 * bright, 3)
    sw = bp(r.standard_normal(n), 2200, 9000 * bright, 1) * e * (1 + 0.5 * slow_noise(r, n, 22))
    bo = bp(r.standard_normal(n), 130 / weight, 520 / weight, 1) * e ** 2 * (1 + 0.6 * slow_noise(r, n, 12))
    y = c / (c.std() + 1e-9) + 0.26 * sw / sw.std() + 0.16 * bo / bo.std()        # and little of the sheet's low flutter
    return fade(hp(y, 240, 2), n_in=n_of(0.01), n_out=n_of(0.03))


def paper_pat(name, soft=1.0, low=1.0):
    """Paper coming to rest on paper (mono): no ring at all. A dull knock from the stack and a breath of air."""
    r = rng('pat:' + name)
    n = n_of(0.09)
    body = strike(modal(np.array([210, 330, 470]) * low, [0.035, 0.028, 0.02], [1, 0.7, 0.4], 0.09), 2.5 * soft)
    air = bp(r.standard_normal(n), 600, 3800 / soft, 2) * env_ad(n, 0.001, 0.035 * soft)
    y = body / np.abs(body).max() + 0.45 * air / np.abs(air).max()
    return y / np.abs(y).max()


def folder_lands():
    """The folder set on the bonnet (mono): a flat slap of card, and under it the bonnet, damped by the folder
    lying on it. The bonnet's modes are the ones the keys will find at the end."""
    r = rng('folder')
    n = n_of(0.35)
    slap = bp(r.standard_normal(n), 450, 4200, 1) * env_ad(n, 0.002, 0.055)
    bon = np.zeros(n); _put(bon, strike(bonnet_ir(0.5), 6.0), 0)
    settle = np.zeros(n); k = n_of(0.16)
    s2 = paper_move('folder-settle', 0.18, weight=1.4, bright=0.7)
    _put(settle, s2, k, 0.25)
    y = slap / np.abs(slap).max() + 0.30 * bon / np.abs(bon).max() + settle / (np.abs(s2).max() + 1e-9) * 0.25   # a light slap: card, with a little of the bonnet under it
    return y / np.abs(y).max()


FOLDER = dict(lands=0.46, cover_lifts=1.55, cover_open=2.45, leaves=[3.00, 4.75], air=6.95)     # the picture's own clock (src/scenes/bB_folder.js)


def folder_pages():
    """PAPER LIFTING (mono, 9.4 s, the folder shot's own clock, as the drawn shot has it). The folder is tossed
    and lands; the cover, which is only board, lifts, stands and falls open; two leaves turn, each lifted slowly,
    quick through upright and let down on the air under it; and the air tries the last leaf once more.
    Returns (audio, [(local t, what)])."""
    n = n_of(9.4)
    y = np.zeros(n)
    marks = []

    def put(t, x, g, what):
        k = n_of(t); y[k:k + len(x)] += x[:n - k] * g
        if what:
            marks.append((t, what))

    put(FOLDER['lands'], folder_lands(), 0.9, 'folder lands on the bonnet')
    cov = paper_move('cover', FOLDER['cover_open'] - FOLDER['cover_lifts'], weight=1.5, bright=0.75, skew=0.8)
    put(FOLDER['cover_lifts'], cov / np.abs(cov).max(), 0.85, 'cover lifts')          # drawn: the paper leads, and the landing is only a little louder than a page
    put(FOLDER['cover_open'], paper_pat('cover', soft=1.3, low=1.1), 0.30, 'cover lies open')
    for i, (t, d) in enumerate(zip(FOLDER['leaves'], (0.70, 0.66))):
        pg = paper_move(f'page{i}', d, weight=1.0, bright=1.0, skew=0.45)             # slow to lift, quick through upright
        put(t, pg / np.abs(pg).max(), 0.74 + 0.06 * i, f'leaf {i + 1} turns')
        put(t + d - 0.03, paper_pat(f'page{i}', soft=1.0, low=1.35), 0.17, f'leaf {i + 1} falls')
    air = paper_move('air', 0.9, weight=0.9, bright=0.9, skew=1.0)
    put(FOLDER['air'], air / np.abs(air).max(), 0.22, 'the air lifts the last leaf and lets it down')
    return hp(y, 140, 4), marks


def card_on_paper():
    """THE CARD ON PAPER (mono, 0.3 s): a small stiff card laid on the folder. The edge touches (a dry tick,
    1 to 4 kHz), the face follows (the stack's dull knock), and it slides a millimetre. Soft. One recording,
    used twice."""
    r = rng('card')
    n = n_of(0.30)
    y = np.zeros(n)
    edge = bp(r.standard_normal(n), 900, 3600, 2) * env_ad(n, 0.0004, 0.012)
    y += 0.75 * edge / np.abs(edge).max()
    k = n_of(0.024)
    pat = paper_pat('card', soft=0.85, low=1.45) * 0.55                            # drawn: the edge is heard, the stack only just
    y[k:k + len(pat)] += pat
    j = n_of(0.05)
    sl = bp(r.standard_normal(n - j), 1200, 4500, 2) * np.sin(np.pi * np.linspace(0, 1, n - j) ** 0.5) ** 2 * env_ad(n - j, 0.01, 0.16)
    y[j:] += 0.10 * sl / np.abs(sl).max()
    y = hp(y, 120, 2)
    return y / np.abs(y).max()


def card_slides(dur=2.0):
    """The card sliding back a hand's width on the folder (mono): dry friction, card on paper. Its loudness and
    brightness follow its speed (ease in, ease out); the grain is the paper's tooth catching and letting go."""
    r = rng('card-slide')
    n = n_of(dur)
    u = np.arange(n) / n
    # speed: a push, an all-but-pause, a second push (the picture, bB_card.js: 7.5417 to 9.5417)
    v = np.sin(np.pi * np.clip(u / 0.44, 0, 1)) ** 1.5 + 0.9 * np.sin(np.pi * np.clip((u - 0.54) / 0.46, 0, 1)) ** 1.5 + 0.04 * np.sin(np.pi * u)
    x = r.standard_normal(n)
    lo = bp(x, 700, 2400, 2); hi = bp(x, 1800, 5500, 2)
    tooth = 1 + 0.55 * slow_noise(r, n, 55) + 0.25 * slow_noise(r, n, 9)
    y = (lo / lo.std() * (1 - 0.6 * v) + hi / hi.std() * 0.9 * v) * v * np.clip(tooth, 0.1, 3)
    return y / np.abs(y).max()


# The tag on glass is the one pitched sound of the first telling, and it is drawn on the film's notes: the glass
# answers on D7 and A7 (2349 and 3520 Hz), the key of the cadence the first telling takes too early.
TAG_GLASS = np.array([2349.3, 3520.0, 5274.0])


def tag_tick(i):
    """A TAG TICKING AGAINST GLASS (mono): the corner of a card tag touching the inside of a windscreen. Card
    gives a tiny dry click; laminated glass answers with two high, quickly damped partials and a trace of a
    third. Drawn: the click is small, the glass is clean, and it rings a few milliseconds longer than life."""
    r = rng(f'tag:{i}')
    n = n_of(0.07)
    g = TAG_GLASS * r.uniform(0.992, 1.008)                                        # one pane: the partials move together
    ir = modal(g, [0.034, 0.024, 0.012], [1, 0.62, 0.22] * r.uniform(0.7, 1.0, 3), 0.07)
    y = strike(ir, 0.22)
    click = hp(r.standard_normal(n), 3500) * env_ad(n, 0.0001, 0.002)
    y = hp(y / np.abs(y).max() + 0.28 * click / np.abs(click).max(), 1400, 2)
    return y / np.abs(y).max() * r.uniform(0.55, 1.0)


def paper_tap(i):
    """One light stopping against the paper weir (mono, 30 ms): the softest knock there is. No ring: paper."""
    r = rng(f'tap:{i}')
    n = n_of(0.03)
    f = r.uniform(380, 900)
    body = strike(modal([f, f * 1.7, f * 2.6], [0.006, 0.005, 0.004], [1, 0.7, 0.45], 0.03), r.uniform(0.9, 1.8))
    air = bp(r.standard_normal(n), 350, r.uniform(1700, 2800), 2) * env_ad(n, 0.0007, 0.010)
    y = hp(0.6 * body / np.abs(body).max() + air / np.abs(air).max(), 220, 2)
    return y / np.abs(y).max()


# =============================================================== the metal

# The keys: one object. Two house keys and a small one on a split ring. A key is a small brass bar, free at both
# ends: its bending modes are inharmonic (a uniform bar gives 1 : 2.76 : 5.40; a key, with its wide head, a
# little less). They lie between 3 and 14 kHz and die in a tenth of a second or less.
KEYS = {
    # bending 1, torsion 1, bending 2, torsion 2, bending 3        time to fall 60 dB, hanging free
    'a': (np.array([3120.0, 5650.0, 7860.0, 10900.0, 13900.0]), np.array([0.13, 0.07, 0.075, 0.04, 0.035])),
    'b': (np.array([3890.0, 6480.0, 9420.0, 12050.0, 16100.0]), np.array([0.11, 0.06, 0.065, 0.035, 0.03])),
    'c': (np.array([5240.0, 8350.0, 12300.0]), np.array([0.08, 0.045, 0.04])),
    'ring': (np.array([4410.0, 6730.0, 11050.0]), np.array([0.045, 0.035, 0.025])),
}


def _keys_ir(weights, damp=1.0, dur=0.5, name='keys', contact_ms=0.09):
    r = rng('keys-ir:' + name)
    y = np.zeros(n_of(dur))
    for k, w in weights.items():
        f, d = KEYS[k]
        a = w * np.array([1.0, 0.45, 0.8, 0.3, 0.5])[:len(f)] * r.uniform(0.8, 1.0, len(f)) * contact_gain(f, contact_ms)
        y += modal(f, d * damp, a, dur, phase=r.uniform(0, 2 * np.pi, len(f)))
    return y


def key_touch():
    """THE KEY SOUND (mono, dry): two keys on a ring touch once. Brass on brass: a contact of a fifth of a
    millisecond, both keys ring, the ring and the third key answer through the ring 1.5 ms later, and the keys
    chatter once more, much softer, 9 ms on (they always do)."""
    r = rng('key-touch')
    n = n_of(0.5)
    main = _keys_ir({'a': 1.0, 'b': 0.85}, name='main', contact_ms=0.085)
    symp = _keys_ir({'c': 0.3, 'ring': 0.4}, name='symp', contact_ms=0.2)
    chat = _keys_ir({'a': 0.5, 'b': 0.6, 'ring': 0.25}, name='chat', contact_ms=0.12)
    y = np.zeros(n)
    _put(y, main, 0)
    _put(y, symp, n_of(0.0015))
    _put(y, chat, n_of(0.009), 0.24)
    tick = hp(r.standard_normal(n), 5000) * env_ad(n, 0.00005, 0.0012)
    y += 0.07 * np.abs(y).max() * tick / np.abs(tick).max()                       # drawn: less of the contact's grit, the ring left clean
    y = hp(y, 1500, 2)
    return y / np.abs(y).max()


def bonnet_ir(damp=1.0, dur=0.3):
    """The bonnet: a painted, braced steel sheet. A handful of low, well-damped modes, 115 to 640 Hz."""
    f = np.array([118.0, 171.0, 236.0, 322.0, 437.0, 590.0, 810.0])
    d = np.array([0.11, 0.10, 0.085, 0.07, 0.055, 0.045, 0.03]) * damp
    a = np.array([0.7, 1.0, 0.85, 0.7, 0.5, 0.35, 0.2])
    return modal(f, d, a, dur)


def keys_on_metal():
    """KEY SOUND 3 (mono, dry): the same keys let go onto the bonnet. They land together (three contacts inside
    16 ms), the bonnet answers low and short, the keys cannot ring because they are lying on steel (their decay
    is a quarter of what it was), and the ring settles once."""
    r = rng('keys-metal')
    n = n_of(0.6)
    y = np.zeros(n)
    hits = [(0.0, {'a': 1.0, 'ring': 0.5}, 1.0), (0.0065, {'b': 0.9, 'c': 0.4}, 0.8), (0.0155, {'c': 0.7, 'a': 0.3}, 0.55),
            (0.031, {'b': 0.5, 'ring': 0.6}, 0.3), (0.118, {'ring': 0.8, 'b': 0.3}, 0.14), (0.171, {'a': 0.4, 'ring': 0.3}, 0.06)]
    for i, (t, w, g) in enumerate(hits):
        k = n_of(t)
        s = _keys_ir(w, damp=0.25, name=f'm{i}', contact_ms=0.11)
        _put(y, s / np.abs(s).max(), k, g)
        pt = hp(r.standard_normal(n_of(0.004)), 2500) * env_ad(n_of(0.004), 0.00005, 0.002)       # metal on paint
        y[k:k + len(pt)] += 0.35 * g * pt / np.abs(pt).max()
        b = strike(bonnet_ir(0.8), 0.8)
        _put(y, b / np.abs(b).max(), k, 0.42 * g)
    y = hp(y, 95, 4)                                                               # nothing of the bonnet lives below its first mode
    return y / np.abs(y).max()


def release(i, partial=False):
    """A LAMP RELEASING (mono, 60 ms): the ballast's relay dropping out as the lamp goes dark. A small steel
    armature springs back against its stop: a click of three high partials (2.4 to 7 kHz, 10 ms), and the can
    of the ballast knocks once, lower (700 to 1100 Hz). Every lamp's relay is a little different. A partial
    release (the lamp that falls to a quarter) is the armature alone, half as hard: it does not seat."""
    r = rng(f'release:{i}')
    s = r.uniform(0.74, 1.36)
    arm = strike(modal(np.array([2450, 4120, 6700]) * s, [0.012, 0.010, 0.007], [1, 0.8, 0.5] * r.uniform(0.6, 1, 3), 0.06), 0.2)
    can = strike(modal(np.array([760, 1090]) * r.uniform(0.9, 1.12), [0.03, 0.022], [1, 0.6], 0.06), 0.7)
    y = hp(arm / np.abs(arm).max(), 500, 2)
    if partial:
        return 0.5 * y
    k = n_of(0.0012)
    _put(y, can / np.abs(can).max(), k, 0.13)
    return y / np.abs(y).max() * r.uniform(0.7, 1.0)


STEEL = np.array([1730.0, 2410.0, 3120.0, 4380.0, 5290.0, 6850.0, 8100.0])


def steel_tick(light, touch):
    """A LIGHT TICKING AGAINST STEEL (mono, 0.25 s): something very small touching a thick steel door. The door
    barely notices: a few of its high partials ring for a tenth of a second. Each light touches at its own
    place, so each has its own voice (weights fixed per light); each touch differs only a little."""
    r0 = rng(f'steel:{light}')
    w = r0.uniform(0.15, 1.0, len(STEEL)) / (1 + 0.25 * np.arange(len(STEEL)))
    r = rng(f'steel:{light}:{touch}')
    ir = modal(STEEL * r0.uniform(0.995, 1.005), 0.13 / (1 + 0.35 * np.arange(len(STEEL))), w * r.uniform(0.85, 1.0, len(STEEL)), 0.25)
    y = strike(ir, 0.14)
    n = len(y)
    click = hp(r.standard_normal(n), 4000) * env_ad(n, 0.00005, 0.0015)
    y = hp(y / np.abs(y).max() + 0.3 * click / np.abs(click).max(), 900, 2)
    return y / np.abs(y).max() * r.uniform(0.75, 1.0)


# =============================================================== the ground

def _thud(r, n, lo, hi, t60, attack=0.0006, slope=-5.0):
    """The dull part of a blow on something heavy: not a note. A burst of noise that falls with frequency
    (slope dB an octave) between lo and hi, gone in t60."""
    x = bp(tilt(r.standard_normal(n), slope, 300.0), lo, hi, 1)
    x = x * env_ad(n, attack, t60)
    return x / (np.abs(x).max() + 1e-12)


def stone(i):
    """A STONE LAID (mono, 0.13 s). Stone on paving: the contact lasts a sixth of a millisecond, so the click is
    broad and bright (1.5 to 12 kHz, 3 ms); a stone has almost no ring (two or three partials, under 10 ms);
    the ground answers with a dull thud that is not a note; and the stone rocks down onto its other corner: two
    or three smaller contacts, each sooner and softer than the last, each a different corner and so a different
    click. Twenty stones, twenty sizes."""
    r = rng(f'stone:{i}')
    size = r.uniform(0.82, 1.22)                                                  # bigger stone: lower, longer contact
    n = n_of(0.13)
    f = np.array([2650.0, 4300.0, 6900.0]) / size * r.uniform(0.95, 1.05, 3)
    t60 = np.array([0.009, 0.007, 0.004]) * size

    def contact(g, w, thud):
        m = n_of(0.05)
        y = modal(f, t60, np.array(w) * contact_gain(f, 0.15 * size), 0.05)
        click = hp(r.standard_normal(m), 1500 + 1500 * r.random()) * env_ad(m, 0.00005, 0.0012 + 0.0008 * r.random())
        y = y / np.abs(y).max() + 0.9 * click / np.abs(click).max() + thud * _thud(r, m, 140 / size ** 0.5, 900, 0.016 * size)
        return g * y / np.abs(y).max()

    y = np.zeros(n)
    _put(y, contact(1.0, [1.0, 0.75, 0.4], 0.5), 0)
    t = 0.0; gap = r.uniform(0.022, 0.034); g = r.uniform(0.2, 0.3)
    for _ in range(r.integers(2, 4)):                                             # it rocks, each time less, and is still
        t += gap
        _put(y, contact(g, r.uniform(0.15, 1.0, 3), 0.12), n_of(t))
        gap *= r.uniform(0.5, 0.68); g *= r.uniform(0.38, 0.55)
    y = hp(y, 160, 2)
    return y / np.abs(y).max() * r.uniform(0.8, 1.0)


def footstep(i, side):
    """A FOOTSTEP ON WET PAVEMENT (mono, 0.5 s). A hard heel on stone is not a drum: the heel lands with a
    dull thud that falls evenly from 90 Hz to 1.5 kHz and is gone in 40 ms (two body resonances are only just
    there), under the short hard click of the heel's edge (0.8 to 5 kHz, 6 ms) and two or three grains of grit;
    the sole rolls down a tenth of a second later, softer and broader; and each contact presses a film of water
    out from under the shoe: a short bright hiss with small bubbles in it, loudest under the sole."""
    r = rng(f'step:{i}')
    n = n_of(0.5)
    y = np.zeros(n)
    s = 1.0 if side == 0 else 1.07                                                # two feet are not one foot
    heel = _thud(r, n, 90 * s, 1500, r.uniform(0.034, 0.046), attack=0.0012, slope=-6.0)
    body = strike(modal(np.array([118.0, 176.0]) * s * r.uniform(0.95, 1.05), [0.032, 0.026], [0.8, 1.0], 0.2), 3.0)
    y += 1.5 * heel
    _put(y, body / np.abs(body).max(), 0, 0.45)
    edge = bp(r.standard_normal(n), 800, 5000 * s, 2) * env_ad(n, 0.0002, 0.006)
    y += 0.42 * edge / np.abs(edge).max()
    k = n_of(r.uniform(0.095, 0.125))
    for _ in range(r.integers(2, 4)):                                             # grit under the heel as the foot rolls
        j = int(r.uniform(0.012, k / SR - 0.01) * SR); m = n_of(0.006)
        gr = hp(r.standard_normal(m), r.uniform(2500, 5000)) * env_ad(m, 0.0001, 0.002)
        y[j:j + m] += r.uniform(0.04, 0.10) * gr / np.abs(gr).max()
    sole = _thud(r, n - k, 220, 2600, r.uniform(0.04, 0.055), attack=0.004, slope=-4.0)
    y[k:] += 0.62 * sole
    for at, g, d in ((0.003, 0.13, 0.06), (k / SR + 0.004, 0.26, 0.11)):         # the water
        j = n_of(at)
        m = n - j
        w = bp(r.standard_normal(m), 2000, 7500, 2) * env_ad(m, 0.004, d) * (1 + 0.7 * slow_noise(r, m, 90))
        bub = np.zeros(m)
        for _ in range(r.integers(2, 5)):
            b0 = int(r.uniform(0.005, 0.05) * SR); fb = r.uniform(2200, 5200)
            tt = np.arange(m - b0) / SR
            bub[b0:] += r.uniform(0.3, 1) * np.sin(2 * np.pi * fb * (1 + 0.1 * tt / 0.01) * tt) * np.exp(-tt / 0.004)
        y[j:] += g * (w / np.abs(w).max() + 0.25 * bub / (np.abs(bub).max() + 1e-9))
    y = hp(y, 85, 4)
    return y / np.abs(y).max() * r.uniform(0.82, 1.0)


# =============================================================== the lift (120 to about 124)

def lift_air(n, name='lift'):
    """THE AIR OF THE LIFT (stereo, unit level, no envelope): what the ear hears as it rises from a kerb to a
    height. Not a whoosh: open air moving past, 180 Hz to 3 kHz, falling 4 dB an octave, with slow gusts of a
    decibel or two and the two ears partly decorrelated. build.py gives it its rise and its fall, and darkens it
    with height (near the ground the air has the street in it; high up it is thin and low)."""
    r = rng('air:' + name)
    mid = r.standard_normal(n)
    out = np.zeros((n, 2))
    for c in range(2):
        x = 0.55 * mid + 0.83 * r.standard_normal(n)
        x = lp(hp(tilt(x, -4.0), 180, 4), 3000, 2)
        out[:, c] = x * amp(1.6 * slow_noise(r, n, 0.9))
    return out / out.std()


def near_ballast(n):
    """THE ONE BALLAST, CLOSE (returns fundamental, upper partials with buzz; mono each): the lamp of Shot K
    as the street bed has it (the same partials, the same flutter, the same buzz), for the first seconds of
    the lift, where it is still the only lamp in the world."""
    r = rng('street')                                                             # the street bed's own lamp
    f, u = lamp_hum('street', n)
    flut = 1 + 0.05 * slow_noise(r, n, 0.7) + 0.02 * slow_noise(r, n, 9)
    return f.astype(np.float64) * flut, (u.astype(np.float64) + 0.10 * lamp_buzz('street', n)) * flut


# =============================================================== round three: the lot as a place, the river travelled, the endings

def lot_air(n):
    """THE AIR OVER THE LOT (stereo, unit level): what a microphone on a crane hears over a hundred wet streets
    at night. The town a long way off (the street bed's own far wash, with no car in it), and open air: 150 Hz
    to 2.2 kHz falling 5 dB an octave, the two ears mostly their own. No hum: the hum is the lamps'."""
    r = rng('lot-air')
    wash = far_traffic(n, name='lot-wash', car_at=None)
    air = np.zeros((n, 2)); mid = r.standard_normal(n)
    for c in range(2):
        x = 0.45 * mid + 0.89 * r.standard_normal(n)
        air[:, c] = lp(hp(tilt(x, -5.0), 150, 4), 2200, 2) * amp(1.3 * slow_noise(r, n, 0.2))
    y = wash + 0.8 * air / air.std()
    return y / y.std()


def far_drip(i, metres):
    """WET GROUND (mono): one drop from a lamp arm or a gutter onto wet tarmac, a long way off. The street bed's
    own drip (the same bubble), heard across the lot: the air has taken its top (the further, the duller) and
    what is left is the small round plop of the bubble."""
    r = rng(f'far-drip:{i}')
    d = drip()
    s = r.uniform(0.8, 1.3)                                                        # each puddle traps its own bubble
    m = int(len(d) * s); d = np.interp(np.arange(m) / s, np.arange(len(d)), d)
    d = lp(d, float(np.clip(9000 * 40 / metres, 1400, 9000)), 2)
    return d / np.abs(d).max()


def weir_paper(n):
    """THE PAPER WEIR, STANDING IN THE CURRENT (mono, unit level): a sheet of heavy paper held across moving
    water. It does not ring. It drums: the sheet is pushed and let go by the current a few times a second (a low
    flutter, 90 to 420 Hz, each push its own size), and where it bows it buckles: small dry crackles, the folder's
    own paper, far fewer than a page turning. Heard growing as the lens comes down the valley toward it."""
    r = rng('weir-paper')
    push = np.clip(1 + 0.9 * slow_noise(r, n, 3.2) + 0.4 * slow_noise(r, n, 9), 0, 4)
    drum = bp(tilt(r.standard_normal(n), -4.0), 90, 420, 2) * push
    rate = 38 * np.clip(0.5 + 0.8 * slow_noise(r, n, 1.1), 0.05, 3)
    imp = (r.random(n) < rate / SR) * np.clip(r.pareto(2.6, n) + 0.2, 0, 6) * r.choice([-1, 1], n)
    cr = bp(imp, 800, 5200, 1) + 0.8 * reson(imp, 1450, 2.2) + 0.5 * reson(imp, 2350, 2.5)
    hush = bp(r.standard_normal(n), 500, 3200, 1) * np.clip(1 + 0.5 * slow_noise(r, n, 5), 0, 3)
    y = drum / drum.std() + 0.55 * cr / (cr.std() + 1e-9) + 0.35 * hush / hush.std()
    return hp(y / y.std(), 85, 4)


def weir_pour(n):
    """WATER THROUGH THE WEIR'S OPENINGS (four mono sources, one an opening): the hiss itself, forced through four gaps in a
    sheet of paper and falling a hand's height on the other side. Lower and fuller than the water of the open
    bed (220 Hz to 3.5 kHz, falling 3 dB an octave), never steady: each opening gulps on its own, several times
    a second. It is the water's own noise and nothing else: no recorded water."""
    r = rng('weir-pour')
    out = np.zeros((n, 2))
    out = np.zeros((n, 4))
    for j in range(4):                                                            # four openings across the valley, blue to amber: build.py puts each where the narrows has it
        x = bp(tilt(r.standard_normal(n), -3.0), 220, 3500, 2)
        g = np.exp(0.5 * slow_noise(r, n, 4.5) + 0.3 * slow_noise(r, n, 13) - 0.17)
        out[:, j] = x / x.std() * g * (1.0, 0.8, 0.7, 0.6)[j]                      # the blue opening is the widest
    return out


def lap(n, name='lap'):
    """WATER CLOSE TO THE LENS (stereo, unit level): the body of the moving water when the lens is low over it.
    The hiss's own noise an octave and more down (200 to 900 Hz, falling 3 dB an octave), in slow swells that
    cross from one ear to the other as the surface heaves past: the part of running water that a distant
    microphone loses first."""
    r = rng('lap:' + name)
    out = np.zeros((n, 2)); common = slow_noise(r, n, 0.9)
    for c in range(2):
        x = bp(tilt(r.standard_normal(n), -3.0), 200, 900, 2)
        sw = np.exp(0.42 * (0.7 * np.roll(common, n_of(0.19) * c) + 0.7 * slow_noise(r, n, 2.3)) - 0.09)
        out[:, c] = x * sw
    return out / out.std()


def stone_lap(i):
    """THE WATER BREAKING OVER ONE GROUP OF STONES (mono, about 0.2 s): three stones standing in the current.
    The water folds over each and traps air: two to four small bubbles (a closing cavity: a tone between 500 and
    1500 Hz that rises as it sounds, gone in 40 ms) inside a short breath of the hiss. Every group is its own."""
    r = rng(f'stone-lap:{i % 97}')
    n = n_of(r.uniform(0.16, 0.24))
    u = np.arange(n) / n
    y = bp(r.standard_normal(n), 420, 2600, 1) * np.sin(np.pi * u ** 0.6) ** 2 * (1 + 0.5 * slow_noise(r, n, 30))
    y = 0.5 * y / np.abs(y).max()
    for _ in range(r.integers(2, 5)):
        k = int(r.uniform(0.02, 0.6) * n); m = min(n - k, n_of(r.uniform(0.03, 0.055)))
        tt = np.arange(m) / SR; f0 = r.uniform(500, 1500)
        f = f0 * (1 + r.uniform(0.1, 0.3) * (tt / tt[-1]) ** 1.5)
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-4.6 * tt / tt[-1]) * np.clip(tt / 0.002, 0, 1)
        y[k:k + m] += r.uniform(0.35, 1.0) * b
    y = hp(y, 300, 2)
    return y / np.abs(y).max() * r.uniform(0.6, 1.0)


def tile_stop(i, kind):
    """ONE ENDING STOPS (mono, 90 ms): a drawn picture's window going to a coal. It is the strike again, in the
    picture book: the lamp's own release (the relay letting go), small, a fifth down and with its top taken off,
    as if heard through the page; and under it, 2 ms on, the page itself: a leaf of heavy paper touching the
    one beneath (dull, no ring, far quieter than the click). Each of the three kinds of wrong has its own
    pitch, so the forty-six, the thirty and the thirteen are three voices."""
    r = rng(f'tile:{i}')
    down = 1.5 * (1.0, 1.0, 1.12, 1.26)[kind] * r.uniform(0.94, 1.06)
    y = np.zeros(n_of(0.09))
    rel = release(1000 + i)
    m = int(len(rel) * down); rel = np.interp(np.arange(m) / down, np.arange(len(rel)), rel)
    rel = lp(rel, 5200, 2)
    _put(y, rel / np.abs(rel).max(), 0, 1.0)
    pat = hp(paper_pat(f'tile{i}', soft=r.uniform(0.8, 1.1), low=1.6), 260, 2)
    _put(y, pat / np.abs(pat).max(), n_of(0.002), 0.30)
    y = hp(y, 220, 2)
    return y / np.abs(y).max() * r.uniform(0.7, 1.0)


def lamp_post(i):
    """A LAMP POST ANSWERING ITS RELAY (mono, 0.25 s): the ballast sits in the foot of a hollow steel column, and
    when the armature springs back the column takes the knock: a dull, short ring between 290 and 520 Hz with two
    weak partials over it, gone in a sixth of a second. Only a near lamp gives it: the air and the distance
    leave a far lamp nothing but its tick."""
    r = rng(f'post:{i}')
    f1 = r.uniform(290, 520)
    ir = modal(f1 * np.array([1.0, 2.3, 3.9]), [0.16, 0.09, 0.05], [1.0, 0.5, 0.25] * r.uniform(0.6, 1.0, 3), 0.25)
    y = strike(ir, 1.2)
    return y / np.abs(y).max()


def rain_on_bonnet(seconds):
    """WHAT WAS SPARED, 1: RAIN ON A RAISED BONNET (stereo, unit level). The same light rain as the rain shot, one
    event a drop, but on a single sheet of painted steel propped open in the street: about 70 drops a second on
    the bonnet's own modes (the ones the keys find: 236 to 810 Hz, damped) with the dull contact of each, and
    the wet road under it, far and soft. No glass, no cabin: this is outside."""
    r = rng('bonnet-rain')
    n = n_of(seconds)
    out = np.zeros((n, 2))
    modes = np.array([236.0, 322.0, 437.0, 590.0, 810.0, 1120.0])
    for v, f in enumerate(modes):
        t60 = 0.03 * (300 / f) ** 0.4
        ir = strike(modal([f, f * r.uniform(1.6, 1.9)], [t60, t60 * 0.6], [1.0, 0.4], 0.08), r.uniform(0.6, 1.1))
        m = len(ir)
        th = bp(r.standard_normal(m), 500, 4200, 1) * env_ad(m, 0.0003, 0.006)
        ir = ir / np.abs(ir).max() + 1.1 * th / np.abs(th).max()
        k = r.poisson(70 / len(modes) * seconds)
        pos = (r.uniform(0, max(seconds - 0.09, 0.01), k) * SR).astype(int)
        a = np.clip(r.pareto(2.6, k) + 0.3, 0.3, 2.4)
        tr = np.zeros(n); np.add.at(tr, pos, a)
        y = signal.fftconvolve(tr, ir)[:n]
        l, rr = pan_lr(r.uniform(-0.35, 0.35))
        out[:, 0] += y * l; out[:, 1] += y * rr
    out /= out.std()
    road = np.zeros((n, 2)); mid = r.standard_normal(n)
    for c in range(2):
        x = bp(tilt(0.5 * mid + 0.87 * r.standard_normal(n), -1.5), 700, 4800, 1) * (1 + 0.15 * slow_noise(r, n, 4.0))
        road[:, c] = x / x.std()
    y = out + amp(-9) * road
    return hp(y / y.std(), 200, 4)


CHAIN = np.array([1380.0, 2260.0, 3410.0, 4950.0, 6600.0])     # a welded steel link: thick, short, well damped by its neighbours


def tow_chain():
    """WHAT WAS SPARED, 2: A TOW CHAIN (mono, 1.5 s). A recovery chain drawn through a towing eye and taken up:
    seven links knock over the eye, each sooner than the last as the slack goes (a link is a short thick steel
    ring: five inharmonic partials from 1.4 to 6.6 kHz that its neighbours kill in 40 ms, over the dull knock
    of its weight), a rattle of the loose end, and the chain comes taut: one heavier knock with the bumper's
    low answer under it. Steel, like the keys and the door, but heavy and dead."""
    r = rng('tow-chain')
    n = n_of(1.5)
    y = np.zeros(n)

    def link(g, heavy=1.0):
        w = r.uniform(0.3, 1.0, len(CHAIN)) / (1 + 0.3 * np.arange(len(CHAIN)))
        f = CHAIN * r.uniform(0.9, 1.1) / heavy ** 0.3
        x = strike(modal(f, 0.04 * heavy / (1 + 0.4 * np.arange(len(CHAIN))), w * contact_gain(f, 0.25 * heavy), 0.12), 0.25 * heavy)
        m = len(x)
        x = x / np.abs(x).max() + 0.7 * heavy * _thud(r, m, 180, 1400, 0.02 * heavy)
        return g * x / np.abs(x).max()

    t = 0.05; gap = 0.26
    for k in range(7):
        _put(y, link(r.uniform(0.35, 0.6) * (0.7 + 0.05 * k)), n_of(t))
        if k % 2:
            _put(y, link(r.uniform(0.1, 0.2)), n_of(t + r.uniform(0.02, 0.045)))      # the link behind it follows
        t += gap; gap *= 0.80
    for k in range(5):                                                              # the loose end
        _put(y, link(r.uniform(0.06, 0.14)), n_of(t + 0.03 + 0.035 * k + r.uniform(0, 0.012)))
    taut = t + 0.22
    _put(y, link(1.0, heavy=1.8), n_of(taut))
    b = strike(bonnet_ir(0.6), 2.5)
    _put(y, b / np.abs(b).max(), n_of(taut), 0.5)
    y = hp(y, 110, 4)
    return y / np.abs(y).max(), taut


def wiper(seconds=1.08):
    """THE WIPER'S ONE SWEEP (mono): rubber on wet glass, up and back in about a second. The blade's hush follows
    its speed (it slows at the top and turns), brighter on the way up; and it parks with one soft knock of the
    arm on its stop. Drawn: one clean gesture, no motor."""
    r = rng('wiper')
    n = n_of(seconds + 0.12)
    t = np.arange(n) / SR; u = np.clip(t / seconds, 0, 1)
    v = np.abs(np.sin(2 * np.pi * u)) ** 0.8 * (u < 1)                              # up, turn, back
    x = r.standard_normal(n)
    y = (bp(x, 500, 2600, 2) * (0.6 + 0.4 * (u < 0.5)) + 0.5 * bp(x, 1800, 5200, 2) * (u < 0.5)) * v * (1 + 0.25 * slow_noise(r, n, 40))
    y = y / np.abs(y).max()
    park = strike(modal([210.0, 340.0], [0.03, 0.02], [1, 0.6], 0.08), 3.0)
    _put(y, park / np.abs(park).max(), n_of(seconds), 0.5)
    y = hp(y, 150, 4)
    return y / np.abs(y).max()
