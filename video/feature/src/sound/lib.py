"""lib.py : the small tools every designed sound is built from. 48 kHz, stereo, float32, seeded.

Nothing here is a sound. palette.py holds the sounds, build.py places them in film time.
"""
import hashlib, json, os
import numpy as np
from scipy import signal

SR = 48000
FPS = 24
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILM_S = json.load(open(os.path.join(ROOT, 'src', 'events.json')))['meta']['seconds']     # the film's length is the lock's (660 s from round three)
N_FILM = int(round(FILM_S * SR))
SEED = 1890                      # the film's seed (truth/lights.mjs)
PAN_LIMIT = 0.7                  # nothing sits hard to one side (sound bible, mix chain)

OUT = os.path.join(ROOT, 'out', 'sound')
TMP = os.path.join(ROOT, 'out', 'tmp', 'sound')


def rng(name):
    """A named, seeded stream: the same name gives the same numbers on every run."""
    h = hashlib.sha256(f'{SEED}:{name}'.encode()).digest()
    return np.random.default_rng(int.from_bytes(h[:8], 'little'))


def n_of(seconds):
    return int(round(seconds * SR))


def db(x):
    return 20 * np.log10(np.maximum(np.abs(x), 1e-12))


def amp(d):
    return 10 ** (d / 20)


# ---------------------------------------------------------------- filters

def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x, axis=0)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x, axis=0)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x, axis=0)


def reson(x, f, q):
    """One resonance: a second-order band-pass of constant peak gain."""
    b, a = signal.iirpeak(f, q, fs=SR)
    return signal.lfilter(b, a, x, axis=0)


def tilt(x, db_per_octave, f0=1000.0):
    """Spectral tilt by FFT (for noise beds: exact, no ripple)."""
    n = len(x)
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = (np.maximum(f, 20.0) / f0) ** (db_per_octave / 6.0206)
    return np.fft.irfft(X * (g if x.ndim == 1 else g[:, None]), n, axis=0)


def slow_noise(r, n, rate_hz, ctrl=200):
    """Smooth random control signal, unit variance, band-limited near rate_hz (drifts, flutter, gusts)."""
    m = int(n / SR * ctrl) + 8
    x = r.standard_normal(m)
    x = signal.sosfiltfilt(signal.butter(2, min(rate_hz, ctrl * 0.45), 'lowpass', fs=ctrl, output='sos'), x)
    x /= x.std() + 1e-12
    return np.interp(np.arange(n) / SR, np.arange(m) / ctrl, x)


def env_ad(n, attack_s, decay_s, curve=1.0):
    """Attack and exponential decay (decay_s is the time to fall 60 dB)."""
    t = np.arange(n) / SR
    a = np.clip(t / max(attack_s, 1e-5), 0, 1) ** curve
    return a * np.exp(-6.908 * np.maximum(t - attack_s, 0) / decay_s)


def fade(x, n_in=0, n_out=0):
    x = np.array(x, dtype=np.float64, copy=True)
    if n_in:
        w = 0.5 - 0.5 * np.cos(np.pi * np.arange(n_in) / n_in)
        x[:n_in] = (x[:n_in].T * w).T
    if n_out:
        w = 0.5 + 0.5 * np.cos(np.pi * (np.arange(n_out) + 1) / n_out)
        x[-n_out:] = (x[-n_out:].T * w).T
    return x


# ---------------------------------------------------------------- struck things

def modal(freqs, t60, amps, dur, phase=None):
    """Impulse response of a struck body: a sum of decaying partials. t60 in seconds per partial."""
    n = n_of(dur)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for i, (f, d, a) in enumerate(zip(freqs, t60, amps)):
        if f >= SR * 0.46:
            continue
        ph = 0.0 if phase is None else phase[i]
        out += a * np.exp(-6.908 * t / d) * np.sin(2 * np.pi * f * t + ph)
    return out


def strike(ir, contact_ms, noise=0.0, r=None):
    """Excite a body with a contact of finite length: a Hann force pulse (longer contact = softer, duller blow),
    with a little roughness in the force if asked."""
    m = max(3, int(contact_ms * 1e-3 * SR))
    f = np.hanning(m + 2)[1:-1]
    if noise and r is not None:
        f = f * (1 + noise * r.standard_normal(m))
    f /= np.abs(f).sum()
    return signal.fftconvolve(ir, f)[:len(ir)]


def contact_gain(f, contact_ms):
    """How strongly a contact of finite length excites a partial at f: the spectrum of a Hann force pulse.
    For contacts shorter than a few samples (metal on metal), weight the partials with this instead of convolving."""
    x = np.asarray(f, dtype=np.float64) * contact_ms * 1e-3
    return np.abs(np.sinc(x) / np.where(np.abs(1 - x ** 2) < 1e-6, 1e-6, 1 - x ** 2))


# ---------------------------------------------------------------- space

def pan_lr(p):
    """Equal-power gains for a position p in -1 (left) .. +1 (right), limited to PAN_LIMIT."""
    p = np.clip(p, -PAN_LIMIT, PAN_LIMIT)
    th = (p + 1) * np.pi / 4
    return np.cos(th), np.sin(th)


def to_stereo(x, p=0.0):
    l, r = pan_lr(p)
    return np.stack([x * l, x * r], axis=1)


def lot(x, p=0.0, ground_ms=6.0, wall_ms=75.0, ground_db=-9.0, wall_db=-17.0):
    """The lot: outdoors. The direct sound, one reflection from the ground and one from a far wall, no tail.
    The wall comes back from the other side and has lost its treble."""
    n = len(x) + n_of(wall_ms / 1000) + 8
    y = np.zeros((n, 2))
    d = to_stereo(x, p)
    y[:len(x)] += d
    g = n_of(ground_ms / 1000)
    y[g:g + len(x)] += to_stereo(lp(x, 5000), p) * amp(ground_db)
    w = n_of(wall_ms / 1000)
    y[w:w + len(x)] += to_stereo(lp(x, 2500), -0.6 * p if abs(p) > 0.1 else 0.35) * amp(wall_db)
    return y


_hall = None


def hall(x_stereo, wet_db=-12.0, dry_db=0.0, predelay_ms=0.0, lowcut=250.0):
    """The orchestra's hall (src/music/hall.npy, read-only): the one long reverberation of the film."""
    global _hall
    if _hall is None:
        _hall = np.load(os.path.join(ROOT, 'src', 'music', 'hall.npy')).astype(np.float64)
        _hall = _hall / np.sqrt((_hall ** 2).sum(axis=0).mean())       # unit energy: wet_db is then honest
    pd = n_of(predelay_ms / 1000)
    n = len(x_stereo) + len(_hall) + pd
    y = np.zeros((n, 2))
    y[:len(x_stereo)] += x_stereo * amp(dry_db)
    src = hp(x_stereo, lowcut)
    for c in range(2):
        w = signal.fftconvolve(src[:, c], _hall[:, c])
        y[pd:pd + len(w), c] += w * amp(wet_db)
    return y


def scatter_ir(name, length_s=0.45, density=160, tail_db=-14.0):
    """Outdoor scatter: a short, sparse, decaying cloud of small reflections (trees, walls): distance without a room."""
    r = rng('scatter:' + name)
    n = n_of(length_s)
    ir = np.zeros((n, 2))
    k = int(density * length_s)
    for c in range(2):
        pos = (n_of(0.012) + r.random(k) ** 1.4 * (n - n_of(0.012) - 1)).astype(int)
        ir[pos, c] += r.standard_normal(k) * np.exp(-6.908 * pos / n)
    ir = lp(ir, 3500)
    ir *= amp(tail_db) / np.sqrt((ir ** 2).sum(axis=0).mean())
    ir[0] = 1.0
    return ir


def convolve_st(x_stereo, ir):
    return np.stack([signal.fftconvolve(x_stereo[:, c], ir[:, c]) for c in range(2)], axis=1)


# ---------------------------------------------------------------- measurement

_meter = None


def lufs(x):
    """Integrated loudness (BS.1770, pyloudnorm). x: (n,) or (n, 2); at least 0.4 s."""
    global _meter
    import pyloudnorm
    if _meter is None:
        _meter = pyloudnorm.Meter(SR)
    if len(x) < n_of(0.45):
        x = np.concatenate([x, np.zeros((n_of(0.45) - len(x),) + x.shape[1:])])
    return float(_meter.integrated_loudness(np.asarray(x, dtype=np.float64)))


_ksos = None


def k_weight(x):
    """The K-weighting filter of BS.1770 (shelf and high-pass), for gated-free loudness of quiet or short sounds."""
    global _ksos
    if _ksos is None:
        # coefficients for 48 kHz from ITU-R BS.1770-4
        b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]; a1 = [1.0, -1.69065929318241, 0.73248077421585]
        b2 = [1.0, -2.0, 1.0]; a2 = [1.0, -1.99004745483398, 0.99007225036621]
        _ksos = np.array([b1 + a1, b2 + a2])
    return signal.sosfilt(_ksos, x, axis=0)


def k_gain(f):
    """Power gain of the K-weighting at frequency f, so a level can be set by ear-weighted power on paper."""
    k_weight(np.zeros(8))
    w, h = signal.sosfreqz(_ksos, worN=np.atleast_1d(np.asarray(f, dtype=np.float64)), fs=SR)
    return np.abs(h) ** 2


def loud(x):
    """Ungated K-weighted loudness in LUFS of the whole of x (so a -58 LUFS bed is measurable)."""
    y = k_weight(np.asarray(x, dtype=np.float64))
    p = (y ** 2).mean(axis=0)
    return float(-0.691 + 10 * np.log10(np.sum(p) + 1e-20))


def set_loud(x, target):
    return x * amp(target - loud(x))


def momentary_max(x):
    y = k_weight(np.asarray(x, dtype=np.float64)) ** 2
    if y.ndim == 2:
        y = y.sum(axis=1)
    w = n_of(0.4)
    if len(y) < w:
        y = np.concatenate([y, np.zeros(w - len(y))])
    c = np.concatenate([[0], np.cumsum(y)])
    return float(-0.691 + 10 * np.log10((c[w:] - c[:-w]).max() / w + 1e-20))


def peak_db(x):
    return float(db(np.abs(x).max()))


def load_events():
    return json.load(open(os.path.join(ROOT, 'src', 'events.json')))


def load_lights():
    return json.load(open(os.path.join(ROOT, 'out', 'truth', 'lights.json')))


def load_track():
    return json.load(open(os.path.join(OUT, 'river_track.json')))


def load_picture():
    return json.load(open(os.path.join(OUT, 'picture_track.json')))
