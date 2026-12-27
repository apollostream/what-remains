"""The re-recording mix, fourth mix (draft 4): mix3.py carried to the owner's notes on draft 3. Read mix.py's header for
the method (THE BALANCE, THE LIFT, THE VOICE'S PEAKS, THE ZEROS) and mix3.py's for the written rides. What differs here:

  voice    out/vo5/place/narration.wav (six lines re-recorded, one new: N0300 "Hold on." at 119.0); the voice's clock is
           src/voice/timing4.json. The picture's lock (src/events.json, src/voice/timing3.json) is not touched or rebuilt.
  rides    src/sound/mix4_rides.json: mix3's rides kept for every sentence of an unchanged line, solved again by
           src/sound/mix4_rides.py for the sentences of the seven changed lines
  THE STOP (115.0). The score is cut to digital zero at 115.0, mid-bow, with nothing after it. Two things are added by
           the mixer inside that named silence, on purpose, for this draft (src/edit/silences.json is not edited):
    the tail   what the hall would still be ringing with: the music bus of the 5 s before the cut, sent to the score's
               own hall (src/music/hall.npy) at TAIL_SEND_DB, and only what that returns AFTER 115.0 is kept, entering
               over the same 6 ms in which the score is cut. It is the hall's decay (about 2.1 s to -60 dB), not a fade.
    the pluck  one note, PLUCK (the score's own sampler, src/music/orchestra.py, in the same hall), sounding from 118.9,
               under "Hold on."; its fader PLUCK_DB is set so it stands about 13 LU under that sentence.
  gaps     src/music/check_gaps.py is run on the score proper as mixed (out/tmp/mixer4/music_bus.wav, without the tail and
           the pluck). The per-sentence "music under the voice" counts the tail and the pluck as music.
  memory   the same arithmetic as mix3 with fewer copies held at once (a picture render may be running beside it)
  report   out/mix/mix4.report.md (and mix4.json); `holdon` cuts out/mix/mix4_holdon.wav (110 to 126 s)

Run from video/feature/:
    out/venv/bin/python src/sound/mix4.py mix | plot | asr | holdon | sync out/what-remains-draft4.mp4
"""
import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
SR, FPS, FILM_S = 48000, 24, 660
N = SR * FILM_S
NAME = "mix4"
REPORT = "mix4.report.md"
RIDES_FILE = "mix4_rides.json"
VOICE_WAV = "out/vo5/place/narration.wav"
TAIL_AT, TAIL_FROM_S, TAIL_SEND_DB = 115.0, 5.0, -15.0     # the hall's return after the cut; the strings' own send is -13 to -14 dB, and the stems already carry their hall
PLUCK = dict(inst="solo_bass", pitch=33, art="pizz", dyn="p", at=118.9, dur=1.5)   # A1: the root of the dominant the cadence was cut on
PLUCK_DB = 18.0                                             # its fader, before the master gain (set from the measurement; see the report)

VOICE_DB = -1.5
MUSIC_DB = 6.0            # under speech: the gain the score supervisor measured the 10 to 14 LU at
STEMS = ["strings", "woodwinds", "brass", "harp_keys_percussion"]
MUSIC_OPEN_DB = 2.5       # added where nobody speaks for GAP_S or more
OPEN_DB_AT = {}           # a time inside an open stretch: its lift, where it is not MUSIC_OPEN_DB (filled below)
LANE_DB = {}              # stem: depth in dB of its dip under speech (filled below)
LANE_HZ, LANE_Q = 2200.0, 0.7
VOICE_HALL_DB = {}        # sequence id: send of the voice to the hall, dB (wet energy against dry); absent = dry
FX_DB, BG_DB = 0.0, 0.0
GAP_S = 7.0
DOWN_S, DOWN_BEFORE_S = 1.5, 0.3
UP_S, UP_AFTER_S = 2.0, 0.4
TARGET_LUFS = -16.0
CEILING_DBTP = -1.9       # the ruling is -1.5; four tenths are kept in hand for the AAC of the married file (it gave back 0.1 at -1.6)
END_FADE_S = 0.012        # the film ends inside the last chord's reverberation: closed, not cut
UNDER = (10.0, 14.0)      # ruling 29: the music under the voice, LU

OPEN_DB_AT = {
    362.5: 0.0,    # the door: it is the film's peak already; any lift would only be taken back by the guard
    414.0: 0.5,    # the forte: so the door stays the largest thing in the film by 3 LU
    205.5: 0.5,    # the strike: under the forte, as the score has it
}                  # (the last stretch is full by 597.8, under variations 11 and 12; the final chord at 601 decays untouched)
LANE_DB = {}
VOICE_HALL_DB = {}
VOICE_RIDES = [
    (229.35, 230.05, 3.0, "N0504 'curbs'"),   # start, end, dB, what. The same word as mix2's ride, in the new recording: without it both
]                                             # recognisers hear "curves" in the mix (the voice alone reads right); +2 dB wins one ear, +3 both
USE_RIDES = True          # the written rides on the music under named sentences (mix3_rides.json), if the file exists
RIDE_PAD_S, RIDE_EASE_S = 0.15, 1.2   # a ride holds from 0.15 s before its sentence to 0.15 s after; eased by a 1.2 s raised-cosine window
VOICE_STOP_DBTP = -4.0    # on the voice stem, before any gain (see THE VOICE'S PEAKS)

if os.environ.get("MIX_SET"):
    globals().update(json.loads(os.environ["MIX_SET"]))
    OPEN_DB_AT = {float(k): v for k, v in OPEN_DB_AT.items()}
TAG = os.environ.get("MIX_TAG")
OUT = os.path.join(ROOT, "out", "tmp", "mixer4", TAG) if TAG else os.path.join(ROOT, "out", "mix")

EV = json.load(open(os.path.join(ROOT, "src", "events.json")))
TIMING = json.load(open(os.path.join(ROOT, "src", "voice", "timing4.json")))
ZEROS = [(z["sample0_48k"], z["sample1_48k"]) for z in EV["digital_zero"]]


def out(name):
    return os.path.join(OUT, name)


def amp(d):
    return 10.0 ** (np.asarray(d) / 20.0)


def db(x):
    return 20.0 * np.log10(np.maximum(np.abs(x), 1e-12))


def sentences():
    """(start, end, id, line) of every spoken sentence."""
    return [(s["start"], s["end"], s["id"], s["line"]) for s in TIMING["sentences"]]


def lines():
    by = {}
    for a, b, _, lid in sentences():
        by[lid] = (min(a, by.get(lid, (a, b))[0]), max(b, by.get(lid, (a, b))[1]))
    return [(by[l["id"]][0], by[l["id"]][1], l["id"], l["seq"], l["text"]) for l in TIMING["lines"]]


# ------------------------------------------------------------------ the parts

def read(rel):
    x, sr = sf.read(os.path.join(ROOT, rel), dtype="float32")
    assert sr == SR and len(x) == N, rel
    return x


def seq_window(ids, ramp=0.5):
    """1 inside the named sequences, 0 outside, with half-second smooth edges (nobody speaks across them)."""
    w = np.zeros(N, np.float32)
    for q in EV["sequences"]:
        if q["id"] in ids:
            w[int(q["t0"] * SR):int(q["t1"] * SR)] = 1.0
    k = int(ramp * SR)
    return uniform_filter1d(uniform_filter1d(w.astype(np.float64), k // 2), k // 2).astype(np.float32) if ids else w


def hall_return(v, sends):
    """The voice in the orchestra's hall: (N,2), the wet only. `sends` is {sequence: dB}; the hall is unit energy,
    so the dB is the wet's energy against the dry's. High-passed at 250 Hz as the sound department sends to it."""
    ir = np.load(os.path.join(ROOT, "src", "music", "hall.npy")).astype(np.float64)
    ir /= np.sqrt((ir ** 2).sum(axis=0).mean())
    src = np.zeros(N)
    for d in sorted(set(sends.values())):
        src += v * seq_window([s for s, x in sends.items() if x == d]) * amp(d)
    src = signal.sosfilt(signal.butter(2, 250, btype="high", fs=SR, output="sos"), src)
    return np.stack([signal.fftconvolve(src, ir[:, c])[:N] for c in range(2)], axis=1).astype(np.float32)


def peak_stop(v, ceiling_db):
    """The voice department's stop, carried further: gain under 1 only within 1 ms of a pulse over the ceiling
    (true peak, four times oversampled). Returns the voice and what was done."""
    c = float(amp(ceiling_db))
    up = np.abs(signal.resample_poly(v.astype(np.float64), 4, 1))
    env = up.reshape(-1, 4).max(axis=1)
    del up
    need = np.minimum(1.0, c / np.maximum(env, 1e-9))
    k = int(0.001 * SR)
    g = uniform_filter1d(minimum_filter1d(need, 2 * k + 1), k)
    g = np.minimum(g, need)
    return (v * g).astype(np.float32), dict(ceiling_dbtp=ceiling_db, ms_touched=round(float((g < amp(-0.05)).sum() / SR * 1000), 1), max_db=round(float(-db(g.min())), 2),
                                            ms_over_1db=round(float((g < amp(-1.0)).sum() / SR * 1000), 1))


VOICE_STOP = {}


def voice():
    """The voice as delivered, its peaks stopped, checked silent in the two zeros; its hall return, if any, beside it."""
    v = read(VOICE_WAV).copy()
    if VOICE_RIDES:
        t = np.arange(N, dtype=np.float32) / SR
        for a, b, d, _ in VOICE_RIDES:
            i0, i1 = int((a - 0.1) * SR), int((b + 0.1) * SR)
            w = np.clip(np.minimum((t[i0:i1] - a) / 0.08 + 1, (b - t[i0:i1]) / 0.08 + 1), 0, 1)     # full from a to b, 80 ms either side
            v[i0:i1] *= amp(d * (0.5 - 0.5 * np.cos(np.pi * w))).astype(np.float32)
    if VOICE_STOP_DBTP is not None:
        v, st = peak_stop(v, VOICE_STOP_DBTP)
        VOICE_STOP.update(st)
    for z0, z1 in ZEROS:                                  # the stem's last bit of quantisation noise, and nothing else
        assert np.abs(v[z0:z1]).max() < 1e-4, "the voice speaks inside a digital zero"
        v[z0:z1] = 0.0
    wet = hall_return(v, VOICE_HALL_DB) if VOICE_HALL_DB else None
    return v, wet


def music_curve():
    """The written automation at 100 values a second: the lift in dB (0 under speech), and `open`, 0 under speech
    and 1 in every open stretch whatever its lift (the lane follows this one)."""
    rate = 100
    g = np.zeros(FILM_S * rate)
    op = np.zeros(FILM_S * rate)
    sp = sorted((a, b) for a, b, _, _ in sentences())
    edges = [(0.0, sp[0][0])] + [(sp[i][1], sp[i + 1][0]) for i in range(len(sp) - 1)] + [(sp[-1][1], float(FILM_S))]
    t = np.arange(len(g)) / rate
    moves = []
    for a, b in edges:
        if b - a < GAP_S:
            continue
        up0 = a + UP_AFTER_S if a > 0 else -UP_S                 # the film starts open
        dn1 = b - DOWN_BEFORE_S if b < FILM_S else FILM_S + DOWN_S  # and ends open
        up = np.clip((t - up0) / UP_S, 0, 1)
        dn = np.clip((dn1 - t) / DOWN_S, 0, 1)
        w = 0.5 - 0.5 * np.cos(np.pi * np.minimum(up, dn))
        depth = next((d for t0, d in OPEN_DB_AT.items() if a <= t0 < b), MUSIC_OPEN_DB)
        g = np.maximum(g, depth * w)
        op = np.maximum(op, w)
        moves.append(dict(db=depth, open_from=round(max(up0, 0), 2), full_from=round(max(up0 + UP_S, 0), 2),
                          down_from=round(dn1 - DOWN_S, 2), under_by=round(min(dn1, FILM_S), 2)))
    return g, op, moves


def load_rides():
    p = os.path.join(HERE, RIDES_FILE)
    return json.load(open(p))["rides"] if USE_RIDES and os.path.exists(p) else []


def ride_curve(rides):
    """The rides as one curve at 100 values a second, dB: each ride's value held over its sentence, the steps eased."""
    rate = 100
    g = np.zeros(FILM_S * rate)
    for r in rides:
        g[max(0, int(round((r["t0"] - RIDE_PAD_S) * rate))):int(round((r["t1"] + RIDE_PAD_S) * rate))] = r["db"]
    k = np.hanning(int(RIDE_EASE_S * rate) + 1)
    return np.convolve(g, k / k.sum(), mode="same")


def to_samples(curve):
    x = np.arange(N) / SR * 100.0
    return np.interp(x, np.arange(len(curve)), curve).astype(np.float32)


def peaking(f0, gain_db, q):
    a = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / SR
    al = np.sin(w) / (2 * q)
    b = np.array([1 + al * a, -2 * np.cos(w), 1 - al * a])
    aa = np.array([1 + al / a, -2 * np.cos(w), 1 - al / a])
    return b / aa[0], aa / aa[0]


def music(curve, op):
    """The four stems at one gain with the lift, each with its lane under speech. Returns the sum and what the lane
    did to each stem's loudness under speech (dB, K-weighted)."""
    gain = amp(MUSIC_DB + to_samples(curve))[:, None].astype(np.float32)
    under = (1.0 - to_samples(op))[:, None]
    spoken = np.zeros(FILM_S * 10, bool)
    for a, b, _, _ in sentences():
        spoken[int(a * 10):int(b * 10) + 1] = True
    m = np.zeros((N, 2), np.float32)
    lane = {}
    for name in STEMS:
        x = read(f"out/music/stems/{name}.wav")
        d = LANE_DB.get(name, 0.0)
        if d:
            p0 = kpower(x)[spoken].mean()
            b, a = peaking(LANE_HZ, d, LANE_Q)
            x += under * (signal.lfilter(b, a, x, axis=0).astype(np.float32) - x)
            lane[name] = dict(dip_db=d, loudness_change_under_speech_db=round(float(10 * np.log10(kpower(x)[spoken].mean() / p0)), 2))
        m += x * gain
        del x
    return m, lane


def hall_tail(m):
    """What the hall still holds after the cut at TAIL_AT: (first sample, (n,2) array, report). `m` is the music bus."""
    ir = np.load(os.path.join(ROOT, "src", "music", "hall.npy")).astype(np.float64)
    ir /= np.sqrt((ir ** 2).sum(axis=0).mean())                   # unit energy, as hall_return() uses it
    c, a = int(round(TAIL_AT * SR)), int(round((TAIL_AT - TAIL_FROM_S) * SR))
    src = m[a:c].astype(np.float64) * amp(TAIL_SEND_DB)
    src[:SR // 2] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(SR // 2) / (SR // 2)))[:, None]
    wet = np.stack([signal.fftconvolve(src[:, ch], ir[:, ch]) for ch in range(2)], axis=1)[c - a:]
    wet = wet[:len(ir)].astype(np.float32)
    k = int(0.006 * SR)
    wet[:k] *= np.linspace(0.0, 1.0, k, dtype=np.float32)[:, None]   # in as the score goes out
    wet[-2400:] *= np.linspace(1.0, 0.0, 2400, dtype=np.float32)[:, None]
    r = lambda x: round(rms_db(x) + 3.01, 1)
    return c, wet, dict(send_db=TAIL_SEND_DB, from_s=TAIL_AT, seconds=round(len(wet) / SR, 2),
                        score_last_100ms_dbfs=r(m[c - 4800 - 288:c - 288]),
                        tail_dbfs_by_half_second=[r(wet[i:i + SR // 2]) for i in range(0, len(wet) - SR // 2 + 1, SR // 2)])


def pluck():
    """The one plucked note from the score's sampler in the score's hall: (first sample, (n,2) array, report)."""
    cache = os.path.join(ROOT, "out", "tmp", "mixer4", "pluck_%s_%s_%s_%s.wav" % (PLUCK["inst"], PLUCK["pitch"], PLUCK["dyn"], PLUCK["dur"]))
    if not os.path.exists(cache):
        sys.path.insert(0, os.path.join(ROOT, "src", "music"))
        from orchestra import Orchestra
        import themes
        o = Orchestra(sr=SR, seed=themes.SEED)
        o.note(PLUCK["inst"], PLUCK["pitch"], 0.0, PLUCK["dur"], PLUCK["dyn"], PLUCK["art"], tight=True)
        os.makedirs(os.path.dirname(cache), exist_ok=True)
        sf.write(cache, o.render(6.0)["mix"], SR, subtype="FLOAT")
    x, _ = sf.read(cache, dtype="float32")
    x = x * amp(PLUCK_DB)
    on = int(np.argmax(np.abs(x).max(axis=1) > 0.05 * np.abs(x).max()))
    return int(round(PLUCK["at"] * SR)), x, dict(PLUCK, fader_db=PLUCK_DB, onset_s=round(PLUCK["at"] + on / SR, 3), peak_dbfs_before_master=round(float(db(np.abs(x).max())), 1))


def parts():
    """voice (N,), its hall return or None, music (N,2), fx+bg (N,2), the curve and its moves, the lane's report."""
    v, wet = voice()
    v *= amp(VOICE_DB)
    if wet is not None:
        wet *= amp(VOICE_DB)
    curve, op, moves = music_curve()
    curve = curve + ride_curve(load_rides())
    m, lane = music(curve, op)
    e = read("out/sound/fx.wav") * amp(FX_DB)
    e += read("out/sound/bg.wav") * amp(BG_DB)
    return v, wet, m, e, curve, moves, lane


EXTRA = {}


def add_extras(m):
    """The tail and the pluck, added to the music bus in place; what they are is left in EXTRA for the report."""
    c, w, rt = hall_tail(m)
    p, x, rp = pluck()
    m[c:c + len(w)] += w
    m[p:p + len(x)] += x
    EXTRA.update(tail=rt, pluck=rp)


# ------------------------------------------------------------------ meters (BS.1770)

_K = (([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]),
      ([1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]))


def kpower(x, hop=0.1):
    """K-weighted power, channels summed, in blocks of hop seconds."""
    x = x[:, None] if x.ndim == 1 else x
    h = int(hop * SR)
    p = np.zeros(len(x) // h)
    for c in range(x.shape[1]):
        y = x[:, c].astype(np.float64)
        for b, a in _K:
            y = signal.lfilter(b, a, y)
        p += (y[:len(p) * h].reshape(-1, h) ** 2).mean(axis=1)
    return p


def lk(p):
    return -0.691 + 10 * np.log10(np.maximum(p, 1e-12))


def sliding(p, blocks):
    """Loudness over the last `blocks` blocks (4 = momentary, 30 = short-term), stamped at the window's end."""
    c = np.concatenate([[0.0], np.cumsum(p)])
    out = np.full(len(p), -120.0)
    out[blocks - 1:] = lk((c[blocks:] - c[:-blocks]) / blocks)
    return out


def integrated(p400):
    """Gated integrated loudness from momentary powers at a 100 ms hop (75% overlap, as the standard)."""
    l = lk(p400)
    a = p400[l > -70]
    rel = lk(a.mean()) - 10
    return float(lk(a[lk(a) > rel].mean()))


def momentary_power(p):
    c = np.concatenate([[0.0], np.cumsum(p)])
    return (c[4:] - c[:-4]) / 4


def true_peak_env(x, chunk=1 << 20):
    """Largest absolute value of the four-times oversampled signal, per sample (max of the channels)."""
    env = np.zeros(len(x), np.float32)
    pad = 256
    for i in range(0, len(x), chunk):
        a, b = max(0, i - pad), min(len(x), i + chunk + pad)
        up = np.abs(signal.resample_poly(x[a:b], 4, 1, axis=0)).max(axis=1)
        e = up.reshape(-1, 4).max(axis=1)
        env[i:min(len(x), i + chunk)] = e[i - a:i - a + min(chunk, len(x) - i)]
    return env


def limit(x, ceiling_db):
    """True-peak guard: 5 ms look-ahead, 150 ms release. Returns the signal and the gain it applied (None if idle)."""
    c = amp(ceiling_db)
    env = true_peak_env(x)
    if env.max() <= c:
        return x, None, float(db(env.max()))
    need = np.minimum(1.0, c / np.maximum(env, 1e-9)).astype(np.float64)
    la = int(0.005 * SR)
    g = minimum_filter1d(need, 2 * la + 1)                        # the reduction is in place before the peak arrives
    rel = 1.0 - np.exp(-1.0 / (0.150 * SR))
    hot = np.flatnonzero(g < 1.0)
    i = 0
    while i < len(hot):                                           # release, written only where the guard acts
        n = hot[i]
        cur = g[n]
        while n < len(g) - 1 and cur < 0.9999:
            n += 1
            cur = min(g[n], cur + (1.0 - cur) * rel)
            g[n] = cur
        i = np.searchsorted(hot, n, side="right")
    g = uniform_filter1d(g, la)                                   # no corner in the gain
    g = np.minimum(g, minimum_filter1d(need, la + 1))
    return x * g[:, None].astype(np.float32), g, float(db(env.max()))


def ebur128(path):
    """ffmpeg's reading of a file: integrated, range, true peak. The outside witness for our own meter."""
    r = subprocess.run(["ffmpeg", "-nostats", "-hide_banner", "-i", path, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    tail = r[r.rfind("Summary:"):]
    f = lambda key: float(tail.split(key)[1].split()[0])
    return dict(integrated=f("I:"), lra=f("LRA:"), lra_low=f("LRA low:"), lra_high=f("LRA high:"), true_peak=f("Peak:"))


def band(x, lo=1000, hi=4000):
    sos = signal.butter(4, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def rms_db(x):
    return float(10 * np.log10(max(float(np.mean(np.square(x, dtype=np.float64))), 1e-24)))



# ------------------------------------------------------------------ the mix

def mix():
    os.makedirs(OUT, exist_ok=True)
    v, wet, m, e, curve, moves, lane = parts()
    bus = os.path.join(ROOT, "out", "tmp", "mixer4", TAG or "", "music_bus.wav")       # the score proper as mixed, before the master gain
    os.makedirs(os.path.dirname(bus), exist_ok=True)
    sf.write(bus, m, SR, subtype="FLOAT")
    add_extras(m)
    rest = m + e
    if wet is not None:
        rest += wet                                               # the voice's hall is counted with what the voice must be heard over
    y = rest + v[:, None]
    rep = dict(settings=dict(voice_db=VOICE_DB, music_db_under_speech=MUSIC_DB, music_open_db=MUSIC_OPEN_DB, open_db_at=OPEN_DB_AT, lane_db=LANE_DB, lane_hz=LANE_HZ, lane_q=LANE_Q,
                             voice_hall_db=VOICE_HALL_DB, voice_rides=VOICE_RIDES, fx_db=FX_DB, bg_db=BG_DB, gap_s=GAP_S, down_s=DOWN_S, up_s=UP_S, target_lufs=TARGET_LUFS, ceiling_dbtp=CEILING_DBTP),
               lane=lane, voice_peak_stop=dict(VOICE_STOP), rides=load_rides(), the_stop=dict(EXTRA),
               automation=dict(moves_down=sum(1 for mv in moves if mv["under_by"] < FILM_S and mv["db"] > 0), depth_db=max([mv["db"] for mv in moves] + [0]),
                               fastest_db_per_s=round(float(np.abs(np.diff(curve)).max() * 100), 2), moves=moves))
    np.save(out(NAME + "_music_gain.npy"), curve.astype(np.float32))

    # master: one static gain, then the guard
    pre = integrated(momentary_power(kpower(y)))
    gain = TARGET_LUFS - pre
    y *= amp(gain)
    y, g, tp_before = limit(y, CEILING_DBTP)
    rep["master"] = dict(sum_integrated_lufs=round(pre, 2), static_gain_db=round(gain, 2), true_peak_before_guard_dbtp=round(tp_before, 2))
    if g is None:
        rep["master"]["guard"] = "idle: it never acted"
    else:
        act = g < amp(-0.1)
        idx = np.flatnonzero(act)
        runs = np.split(idx, np.flatnonzero(np.diff(idx) > SR // 10) + 1) if len(idx) else []
        rep["master"]["guard"] = dict(max_reduction_db=round(float(-db(g.min())), 2), percent_of_film_over_0p1_db=round(100 * act.mean(), 4), places=len(runs),
                                      where=sorted([dict(t0=round(r[0] / SR, 3), t1=round(r[-1] / SR, 3), db=round(float(-db(g[r].min())), 2)) for r in runs], key=lambda w: -w["db"])[:40])
    del g
    nf = int(END_FADE_S * SR)
    y[-nf:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(1, nf + 1) / nf)).astype(np.float32)[:, None]
    y[0] = 0.0

    # ruling 30: outside the two zeros the track is never empty. Windows of 50 ms under -85 dBFS (before dither).
    pk = np.abs(y).max(axis=1)
    w50 = pk[:N // 2400 * 2400].reshape(-1, 2400).max(axis=1)
    quiet = w50 < amp(-85)
    for z0, z1 in ZEROS:
        quiet[z0 // 2400:-(-z1 // 2400) + 2] = False               # and the 0.1 s in which the stems return by a fade
    quiet[0] = False
    idx = np.flatnonzero(quiet)
    runs = np.split(idx, np.flatnonzero(np.diff(idx) > 1) + 1) if len(idx) else []
    rep["empty_outside_the_zeros"] = [dict(t0=round(r[0] * 0.05, 3), t1=round((r[-1] + 1) * 0.05, 3)) for r in runs]
    rep["quietest_50ms_outside_the_zeros_dbfs"] = round(float(db(np.where(quiet | (w50 == 0), 1.0, w50)[1:].min())), 1)
    del pk

    # 24 bit, triangular dither once, then the two zeros made exact
    r = np.random.default_rng(1890)
    lsb = 1.0 / (1 << 23)
    y += ((r.random(y.shape, dtype=np.float32) - r.random(y.shape, dtype=np.float32)) * lsb)
    for z0, z1 in ZEROS:
        y[z0:z1] = 0.0
    y[0] = 0.0
    y[-1] = 0.0
    sf.write(out(NAME + ".wav"), y, SR, subtype="PCM_24")
    del y
    gj = os.path.join(os.path.dirname(bus), "music_bus.gaps.json")
    r_ = subprocess.run([sys.executable, os.path.join(ROOT, "src", "music", "check_gaps.py"), bus, "--json", gj], capture_output=True, text=True)
    open(gj.replace(".json", ".log"), "w").write(r_.stdout + r_.stderr)
    g_ = json.load(open(gj)) if os.path.exists(gj) else dict(gaps=[], problems=["check_gaps wrote no json"], quietest_seconds=[], tolerance_s=1.5, floor_db=-60)
    rep["music_gaps"] = dict(file=os.path.relpath(bus, ROOT), exit=r_.returncode, gaps=g_.get("gaps", []), problems=g_.get("problems", []),
                             quietest_seconds=g_.get("quietest_seconds", []), tolerance_s=g_.get("tolerance_s"), floor_db=g_.get("floor_db"))
    rep["music_gaps"]["note"] = f"the bus is read before the master gain ({gain:+.2f} dB): its levels are that much lower than in the mix"
    for x_ in (v, rest, m, e):
        x_ *= np.float32(amp(gain))
    measure(rep, v, rest, m, e)
    return rep


def named_moments():
    s = sentences()
    last = max(b for _, b, _, _ in s)
    nxt = lambda t: min(a for a, _, _, _ in s if a > t)
    return [("the strike", 205.5, 209.5), ("the door", 362.5, 367.5), ("the forte (S09), before the voice", 410.0, nxt(410.0) - 0.1),
            ("the two players and the eighty-nine (S10), no voice", 487.5, nxt(487.5) - 0.1),
            ("the page (S12), under the voice", 580.0, last), ("the last chord and the credits", last + 0.5, 660.0)]


def measure(rep, v, rest, m, e):
    """Everything is measured on the file as written; the parts (at their master level) are used only for margins."""
    path = out(NAME + ".wav")
    y, _ = sf.read(path, dtype="float32")
    eb = ebur128(path)
    p = kpower(y)
    mom, st = sliding(p, 4), sliding(p, 30)
    own_i = integrated(momentary_power(p))
    tp = float(db(true_peak_env(y).max()))
    rep["delivery"] = dict(file=os.path.relpath(path, ROOT), seconds=len(y) / SR, samples=len(y), integrated_lufs=eb["integrated"], integrated_lufs_own_meter=round(own_i, 2),
                           loudness_range_lu=eb["lra"], lra_low=eb["lra_low"], lra_high=eb["lra_high"], true_peak_dbtp_ffmpeg=eb["true_peak"],
                           true_peak_dbtp_own=round(tp, 2), sample_peak_dbfs=round(float(db(np.abs(y).max())), 2))
    rep["zeros"] = [dict(t0=z0 / SR, t1=z1 / SR, largest_sample=float(np.abs(y[z0:z1]).max()),
                         last_100ms_before_dbfs=round(float(db(np.abs(y[z0 - 4800:z0]).max())), 1),
                         first_100ms_after_dbfs=round(float(db(np.abs(y[z1:z1 + 4800]).max())), 1)) for z0, z1 in ZEROS]
    nz = np.abs(y).max(axis=1) == 0
    idx = np.flatnonzero(nz)
    runs = [r_ for r_ in (np.split(idx, np.flatnonzero(np.diff(idx) > 1) + 1) if len(idx) else []) if len(r_) >= 480]
    rep["runs_of_exact_zero_10ms_or_more"] = [dict(t0=round(r_[0] / SR, 4), t1=round((r_[-1] + 1) / SR, 4)) for r_ in runs]

    # mono
    mono = y.mean(axis=1)
    pm = kpower(np.stack([mono, mono], axis=1))
    rep["mono"] = dict(integrated_lufs=round(integrated(momentary_power(pm)), 2), loss_db=round(own_i - integrated(momentary_power(pm)), 2),
                       correlation=round(float(np.corrcoef(y[:, 0], y[:, 1])[0, 1]), 3), by_sequence=[])
    lo = np.stack([signal.sosfilt(signal.butter(4, 120, btype="low", fs=SR, output="sos"), y[:, c_]).astype(np.float32) for c_ in range(2)], axis=1)
    rep["mono"]["correlation_below_120hz"] = round(float(np.corrcoef(lo[:, 0], lo[:, 1])[0, 1]), 3)
    del lo
    mid, side = y.mean(axis=1), (y[:, 0] - y[:, 1]) / 2
    rep["mono"]["side_under_mid_db"] = round(rms_db(mid) - rms_db(side), 1)
    del mid, side
    worst_corr, worst_at = 1.0, 0.0
    for q in EV["sequences"]:
        a, b = int(q["t0"] * SR), int(q["t1"] * SR)
        s_st, s_mo = rms_db(y[a:b]) + 3.01, rms_db(mono[a:b]) + 3.01
        rep["mono"]["by_sequence"].append(dict(seq=q["id"], correlation=round(float(np.corrcoef(y[a:b, 0], y[a:b, 1])[0, 1]), 2), loss_db=round(s_st - s_mo, 2)))
    for i in range(0, len(y) - 3 * SR, 3 * SR):
        w = y[i:i + 3 * SR]
        if np.abs(w).max() > amp(-40):
            c = float(np.corrcoef(w[:, 0], w[:, 1])[0, 1])
            if c < worst_corr:
                worst_corr, worst_at = c, i / SR
    rep["mono"]["least_3s_correlation"] = dict(value=round(worst_corr, 2), at=worst_at)
    del y, mono

    # the shape: where the loudest moments are
    t = (np.arange(len(p)) + 1) * 0.1
    def peak_in(a, b, curve):
        k = (t >= a) & (t <= b)
        j = np.flatnonzero(k)[np.argmax(curve[k])]
        return dict(lufs=round(float(curve[j]), 1), at=round(float(t[j]), 1))
    rep["shape"] = dict(loudest_momentary=peak_in(0, FILM_S, mom), loudest_short_term=peak_in(0, FILM_S, st),
                        named=[dict(what=nm, momentary=peak_in(a + 0.4, b, mom), short_term=peak_in(a + 3.0, b, st) if b - a > 3.5 else None) for nm, a, b in named_moments()])
    pv = kpower(np.stack([v, v], axis=1))
    vm = sliding(pv, 4)
    rep["shape"]["voice_alone"] = dict(integrated_lufs=round(integrated(momentary_power(pv)), 2), loudest_momentary=peak_in(0, FILM_S, vm))
    rep["shape"]["by_sequence"] = []
    for q in EV["sequences"]:
        k = (t > q["t0"] + 3) & (t <= q["t1"])
        rep["shape"]["by_sequence"].append(dict(seq=q["id"], short_term_max=round(float(st[k].max()), 1), short_term_median=round(float(np.median(st[k])), 1),
                                                short_term_min=round(float(st[k].min()), 1)))
    pmu, pe = kpower(m), kpower(e)
    np.save(out(NAME + "_curves.npy"), np.stack([t, mom, st, sliding(pv, 30), sliding(pmu, 30), sliding(pe, 30)]).astype(np.float32))

    # the step when the voice stops: the programme's 3 s loudness over the last 6 s of speech before each open stretch
    # against its median while the stretch is fully open
    steps = []
    for mv in rep["automation"]["moves"]:
        a0, a1, b0, b1 = mv["open_from"] - 6.4, mv["open_from"] - 0.4, mv["full_from"] + 3.0, mv["down_from"]
        if a0 < 0 or b1 - b0 < 1.0:
            continue
        ka, kb = (t >= a0) & (t <= a1), (t >= b0) & (t <= b1)
        steps.append(dict(open_from=mv["open_from"], lift_db=mv["db"], speech_before_lufs=round(float(st[ka].max()), 1), open_median_lufs=round(float(np.median(st[kb])), 1),
                          open_max_lufs=round(float(st[kb].max()), 1), music_open_median_lufs=round(float(np.median(sliding(pmu, 30)[kb])), 1)))
        steps[-1]["fall_lu"] = round(steps[-1]["speech_before_lufs"] - steps[-1]["open_median_lufs"], 1)
    rep["when_the_voice_stops"] = steps

    # the voice over everything else, and the music under the voice, sentence by sentence
    pr = kpower(rest)
    vb = band(v).astype(np.float32)
    rb = np.stack([band(rest[:, c_]).astype(np.float32) for c_ in range(2)], axis=1)
    rows = []
    for a, b, sid, lid in sentences():
        i0, i1 = int(round(a * 10)), max(int(round(b * 10)), int(round(a * 10)) + 1)
        lu = lk(pv[i0:i1].mean()) - lk(pr[i0:i1].mean())
        mu = lk(pv[i0:i1].mean()) - lk(pmu[i0:i1].mean())
        s0, s1 = int(a * SR), int(b * SR)
        v14 = rms_db(vb[s0:s1]) + 3.01                               # the voice is in both channels
        r14 = rms_db(rb[s0:s1]) + 3.01
        hop = int(0.4 * SR)
        wins = [(rms_db(vb[j:j + hop]) + 3.01 - rms_db(rb[j:j + hop]) - 3.01, j / SR) for j in range(s0, s1 - hop + 1, hop)
                if rms_db(vb[j:j + hop]) + 3.01 > v14 - 15]
        least = min(wins) if wins else (None, None)
        rows.append(dict(id=sid, line=lid, t0=round(a, 2), t1=round(b, 2), over_rest_lu=round(float(lu), 1), music_under_lu=round(float(mu), 1) if mu < 40 else None,
                         over_rest_1_4k_db=round(v14 - r14, 1),
                         least_400ms_1_4k_db=None if least[0] is None else round(least[0], 1), least_at=None if least[1] is None else round(least[1], 2)))
    und = [r_["music_under_lu"] for r_ in rows if r_["music_under_lu"] is not None]
    rep["music_under_voice"] = dict(sentences_with_music=len(und), least_lu=min(und), median_lu=float(np.median(und)), most_lu=max(und),
                                    inside=sum(UNDER[0] <= u <= UNDER[1] for u in und), target=list(UNDER),
                                    outside=[r_ for r_ in rows if r_["music_under_lu"] is not None and not UNDER[0] <= r_["music_under_lu"] <= UNDER[1]])
    rep["voice_margin"] = dict(least_lu=min(r_["over_rest_lu"] for r_ in rows), median_lu=float(np.median([r_["over_rest_lu"] for r_ in rows])),
                               under_9_lu=[r_ for r_ in rows if r_["over_rest_lu"] < 9], least_1_4k_db=min(r_["over_rest_1_4k_db"] for r_ in rows),
                               median_1_4k_db=float(np.median([r_["over_rest_1_4k_db"] for r_ in rows])),
                               under_12_db_1_4k=[r_ for r_ in rows if r_["over_rest_1_4k_db"] < 12],
                               closest=sorted(rows, key=lambda r_: r_["over_rest_1_4k_db"])[:12], sentences=rows)
    json.dump(rep, open(out(NAME + ".json"), "w"), indent=1)
    write_md(rep)
    return rep


def write_md(rep):
    d, mo, sh, vm, mu = rep["delivery"], rep["mono"], rep["shape"], rep["voice_margin"], rep["music_under_voice"]
    L = [f"# {NAME}: the fourth mix (draft 4, 660 s), as measured\n", f"Nobody has heard it. Every figure is read from `{d['file']}` as written, by `src/sound/mix4.py`.\n",
         "## Delivery\n", "| | Measured | Wanted |", "|---|---|---|",
         f"| Length | {d['seconds']:.3f} s, {d['samples']} samples | 660 s, 31,680,000 |",
         f"| Integrated loudness (ffmpeg ebur128) | {d['integrated_lufs']:.1f} LUFS (own meter {d['integrated_lufs_own_meter']:.2f}) | -16.0, within 0.5 |",
         f"| True peak | {d['true_peak_dbtp_ffmpeg']:.1f} dBTP (own meter {d['true_peak_dbtp_own']:.2f}) | under -1.5 |",
         f"| Loudness range | {d['loudness_range_lu']:.1f} LU ({d['lra_low']:.1f} to {d['lra_high']:.1f} LUFS) | 16 at most (ruling 29) |",
         f"| Music under the voice | {mu['sentences_with_music']} sentences with music: least {mu['least_lu']}, median {mu['median_lu']:.1f}, most {mu['most_lu']} LU; {mu['inside']} inside {mu['target'][0]:g} to {mu['target'][1]:g} | 10 to 14 LU (ruling 29) |",
         f"| Mono sum | loses {mo['loss_db']:.2f} dB; correlation {mo['correlation']:.2f} (below 120 Hz {mo['correlation_below_120hz']:.2f}); side {mo['side_under_mid_db']:.1f} dB under mid; least 3 s window {mo['least_3s_correlation']['value']:.2f} at {mo['least_3s_correlation']['at']:.0f} s | loss under 1.5 dB, never below 0 |"]
    for z in rep["zeros"]:
        L.append(f"| Zero {z['t0']:.3f} to {z['t1']:.3f} | largest sample {z['largest_sample']:.1e}; {z['last_100ms_before_dbfs']} dBFS in the 100 ms before, {z['first_100ms_after_dbfs']} in the 100 ms after | exactly 0 |")
    ms = rep["master"]
    guard = ms["guard"] if isinstance(ms["guard"], str) else f"acts in {ms['guard']['places']} places, {ms['guard']['percent_of_film_over_0p1_db']}% of the film, {ms['guard']['max_reduction_db']} dB at most. The deepest: " + ", ".join(f"{w['t0']:.2f} ({w['db']} dB)" for w in ms["guard"]["where"][:8])
    L += [f"| Master gain | {ms['static_gain_db']:+.2f} dB static (the sum measured {ms['sum_integrated_lufs']:.2f} LUFS); peak before the guard {ms['true_peak_before_guard_dbtp']:.2f} dBTP | one static gain |",
          f"| The voice's peak stop (voice only) | at {rep['voice_peak_stop'].get('ceiling_dbtp')} dBTP on the stem: {rep['voice_peak_stop'].get('ms_touched')} ms of the film touched, {rep['voice_peak_stop'].get('ms_over_1db')} ms by more than 1 dB, {rep['voice_peak_stop'].get('max_db')} dB at most | the voice only, 1 ms either side of a pulse |",
          f"| True-peak guard (whole mix) | {guard} | the door, 3 dB at most; elsewhere under 1 dB |",
          f"| Runs of exact zero, 10 ms or more | {', '.join('%.3f to %.3f' % (r['t0'], r['t1']) for r in rep['runs_of_exact_zero_10ms_or_more']) or 'none'} | the two zeros only (ruling 30) |",
          f"| 50 ms windows under -85 dBFS outside the zeros | {', '.join('%.2f to %.2f' % (r['t0'], r['t1']) for r in rep['empty_outside_the_zeros']) or 'none'}; the quietest is {rep['quietest_50ms_outside_the_zeros_dbfs']} dBFS | none |", ""]
    if rep["lane"]:
        L += ["## The lane (stems under speech)\n", f"A dip centred on {rep['settings']['lane_hz']:g} Hz, Q {rep['settings']['lane_q']:g}, under speech only.\n", "| Stem | Dip, dB | Its loudness under speech moves by, dB |", "|---|---|---|"]
        L += [f"| {k} | {x['dip_db']} | {x['loudness_change_under_speech_db']} |" for k, x in rep["lane"].items()] + [""]
    a = rep["automation"]
    L += ["## The one automation curve (music)\n",
          f"{a['moves_down']} moves down, {a['depth_db']:g} dB at most, the fastest {a['fastest_db_per_s']} dB a second. Music is +{rep['settings']['music_db_under_speech']:g} dB under speech.\n",
          "| Lift, dB | Opens from | Full from | Starts down | Under the voice by |", "|---|---|---|---|---|"]
    L += [f"| +{m_['db']:g} | {m_['open_from']:.2f} | {m_['full_from']:.2f} | {m_['down_from']:.2f} | {m_['under_by']:.2f} |" for m_ in a["moves"]]
    if rep.get("rides"):
        L += ["", "## Written rides on the music under named sentences\n",
              f"{len(rep['rides'])} sentences, {min(r['db'] for r in rep['rides']):+.1f} to {max(r['db'] for r in rep['rides']):+.1f} dB, each because at the one gain its music stood outside 10 to 14 LU under the voice "
              "(`was_lu`). Kept from mix3 for unchanged lines, solved again for the changed ones by `src/sound/mix4_rides.py` (`from`); the figures after the ride are in the table of sentences in `mix4.json`.\n",
              "| Sentence | from | to | Ride, dB | Music under the voice without it, LU | Ride from |", "|---|---|---|---|---|---|"]
        L += [f"| {r['id']} | {r['t0']} | {r['t1']} | {r['db']:+.2f} | {r.get('was_lu')} | {r.get('from', '')} |" for r in rep["rides"]]
    L += ["", "## When the voice stops\n", "The mix's 3 s loudness at its highest in the last 6 s of speech, against its median once the music is fully open.\n",
          "| Open from | Lift, dB | Speech before, LUFS | Open: median | Open: most | The fall, LU |", "|---|---|---|---|---|---|"]
    L += [f"| {s['open_from']:.1f} | {s['lift_db']:g} | {s['speech_before_lufs']} | {s['open_median_lufs']} | {s['open_max_lufs']} | {s['fall_lu']} |" for s in rep["when_the_voice_stops"]]
    L += ["", "## The shape\n", f"Loudest 400 ms of the film: {sh['loudest_momentary']['lufs']} LUFS at {sh['loudest_momentary']['at']} s. Loudest 3 s: {sh['loudest_short_term']['lufs']} LUFS at {sh['loudest_short_term']['at']} s. "
          f"The voice alone: {sh['voice_alone']['integrated_lufs']} LUFS integrated, its loudest 400 ms {sh['voice_alone']['loudest_momentary']['lufs']} LUFS.\n",
          "| Moment | Loudest 400 ms, LUFS | at | Loudest 3 s, LUFS | at |", "|---|---|---|---|---|"]
    L += [f"| {n['what']} | {n['momentary']['lufs']} | {n['momentary']['at']} | " + (f"{n['short_term']['lufs']} | {n['short_term']['at']} |" if n["short_term"] else "too short | |") for n in sh["named"]]
    L += ["", "| Sequence | 3 s loudness: least | median | most | Correlation | Mono loss, dB |", "|---|---|---|---|---|---|"]
    L += [f"| {s['seq']} | {s['short_term_min']} | {s['short_term_median']} | {s['short_term_max']} | {q['correlation']} | {q['loss_db']} |" for s, q in zip(sh["by_sequence"], mo["by_sequence"])]
    L += ["", "## The voice over everything else\n",
          f"K-weighted, over each of the {len(vm['sentences'])} sentences: least {vm['least_lu']} LU, median {vm['median_lu']:.1f} LU; {len(vm['under_9_lu'])} under 9 LU. "
          f"In 1 to 4 kHz: least {vm['least_1_4k_db']} dB, median {vm['median_1_4k_db']:.1f}; {len(vm['under_12_db_1_4k'])} sentences under 12 dB. The twelve tightest in 1 to 4 kHz:\n",
          "| 1 to 4 kHz, dB | weakest 400 ms, dB | LU over the rest | Music under, LU | Sentence | at |", "|---|---|---|---|---|---|"]
    L += [f"| {r['over_rest_1_4k_db']} | {r['least_400ms_1_4k_db']} at {r['least_at']} | {r['over_rest_lu']} | {r['music_under_lu']} | {r['id']} | {r['t0']} |" for r in vm["closest"]]
    if rep.get("the_stop"):
        tl, pk = rep["the_stop"]["tail"], rep["the_stop"]["pluck"]
        n0 = next((r_ for r_ in vm["sentences"] if r_["id"] == "N0300_1"), None)
        L += ["", "## The stop at 115.0: the tail and the pluck (deliberate exceptions inside a named silence)\n",
              f"- **The tail.** The music bus of the {TAIL_FROM_S:g} s before the cut, sent to the score's hall (`src/music/hall.npy`) at {tl['send_db']:g} dB; only its return after {tl['from_s']:g} s is used. "
              f"The score's last 100 ms before the cut: {tl['score_last_100ms_dbfs']} dBFS. The tail by half seconds from 115.0 (before the master gain): " + ", ".join(str(x) for x in tl["tail_dbfs_by_half_second"]) + " dBFS.",
              f"- **The pluck.** {pk['inst']} {pk['art']}, MIDI pitch {pk['pitch']}, {pk['dyn']}, placed at {pk['at']} s (its onset is at {pk['onset_s']} s), fader {pk['fader_db']:+.1f} dB, peak {pk['peak_dbfs_before_master']} dBFS before the master gain. "
              + (f"Under \"Hold on.\" ({n0['t0']} to {n0['t1']} s) the music (the pluck) stands {n0['music_under_lu']} LU under the voice; the voice is {n0['over_rest_lu']} LU over everything else." if n0 else ""),
              "- `src/edit/silences.json` names 115 to 130.458 a dramatic silence of the music and is not edited. `check_gaps.py` below reads the score proper, without these two."]
    if rep.get("music_gaps"):
        g = rep["music_gaps"]
        L += ["", "## The music does not drop out (ruling 44)\n",
              f"The music bus as mixed (four stems, the gain and the lift, the master gain; `{g['file']}`) read by `src/music/check_gaps.py`: "
              f"exit {g['exit']}, {len(g['gaps'])} gap(s) over {g['tolerance_s']:g} s under {g['floor_db']:g} dBFS outside the named silences of `src/edit/silences.json`; problems: {g['problems'] or 'none'}.\n",
              "Quietest seconds outside the named silences: " + ", ".join(f"{q['t']} s {q['db']} dBFS" for q in g["quietest_seconds"]) + "."]
    for extra in ("trials", "hall", "asr_summary", "notes"):
        pth = out(f"{NAME}_{extra}.md")
        if os.path.exists(pth):
            L += ["", open(pth).read().rstrip()]
    open(out(REPORT), "w").write("\n".join(L) + "\n")


# ------------------------------------------------------------------ the hall on the voice: a trial, not a setting

def halltest(sends=(-30.0, -24.0, -18.0)):
    """What a send of the voice to the orchestra's hall would do in S02, the only sequence the script leaves open.
    For each send: clarity C50 of voice plus hall (direct and first 50 ms against the rest); in each S02 sentence
    the voice's 1 to 4 kHz over everything else with the return counted as something to be heard over; and in the
    0.6 s after each sentence, the return against the music and effects there (can it be heard at all?)."""
    assert not VOICE_HALL_DB
    v, _, m, e, _, _, _ = parts()
    rest = m + e
    del m, e
    q = next(q for q in EV["sequences"] if q["id"] == "S02")
    a0, a1 = int(q["t0"] * SR), int(q["t1"] * SR)
    wet0 = hall_return(v, {"S02": 0.0})[a0:a1]
    v, rest = v[a0:a1], rest[a0:a1]
    ir = np.load(os.path.join(ROOT, "src", "music", "hall.npy")).astype(np.float64)
    ir /= np.sqrt((ir ** 2).sum(axis=0).mean())
    early = float((ir[:int(0.05 * SR)] ** 2).sum(axis=0).mean())
    vb, rb, wb = band(v), band(rest), band(wet0)
    pr, pw = kpower(rest), kpower(wet0)
    rows = []
    for s_db in sends:
        g = float(amp(s_db)) ** 2
        c50 = 10 * np.log10((1 + early * g) / ((1 - early) * g))
        dm, aud = [], []
        for a, b, sid, _ in sentences():
            if not q["t0"] <= a < q["t1"]:
                continue
            s0, s1 = int(a * SR) - a0, int(b * SR) - a0
            pv_, pr_, pw_ = np.mean(vb[s0:s1] ** 2) * 2, np.mean(rb[s0:s1] ** 2) * 2, np.mean(wb[s0:s1] ** 2) * 2 * g
            dm.append(10 * np.log10(pv_ / pr_) - 10 * np.log10(pv_ / (pr_ + pw_)))
            i0 = int(round((b - q["t0"]) * 10)) + 1
            aud.append(lk(pw[i0:i0 + 6].mean() * g) - lk(pr[i0:i0 + 6].mean()))
        rows.append(dict(send_db=s_db, c50_db=round(float(c50), 1), margin_1_4k_lost_db_worst=round(float(max(dm)), 2), margin_1_4k_lost_db_median=round(float(np.median(dm)), 2),
                         return_against_rest_after_sentence_lu_median=round(float(np.median(aud)), 1), return_against_rest_after_sentence_lu_most=round(float(max(aud)), 1)))
    json.dump(rows, open(out(NAME + "_hall.json"), "w"), indent=1)
    L = ["## The hall on the voice (a trial; the mix has the voice dry)\n",
         "The voice of S02 sent to the orchestra's hall (the script has it dry from S03 on). The return is counted with what the voice must be heard over.\n",
         "| Send, dB | Clarity C50, dB | 1 to 4 kHz margin lost: worst sentence, dB | median | Return against music and effects in the 0.6 s after a sentence, LU: median | most |", "|---|---|---|---|---|---|"]
    L += [f"| {r['send_db']:g} | {r['c50_db']} | {r['margin_1_4k_lost_db_worst']} | {r['margin_1_4k_lost_db_median']} | {r['return_against_rest_after_sentence_lu_median']} | {r['return_against_rest_after_sentence_lu_most']} |" for r in rows]
    open(out(NAME + "_hall.md"), "w").write("\n".join(L) + "\n")
    print("\n".join(L))


# ------------------------------------------------------------------ the plot

def plot():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    t, mom, st, v_st, m_st, e_st = np.load(out(NAME + "_curves.npy"))
    rep = json.load(open(out(NAME + ".json")))
    curve = np.load(out(NAME + "_music_gain.npy"))
    fig, axes = plt.subplots(3, 1, figsize=(26, 13), gridspec_kw=dict(height_ratios=[5, 5, 1.2]), constrained_layout=True)
    for row, (a, b) in enumerate([(0, 330), (330, 660)]):
        ax = axes[row]
        k = (t >= a) & (t <= b)
        for s0, s1, _, _ in sentences():
            if s1 > a and s0 < b:
                ax.axvspan(s0, s1, ymin=0, ymax=0.045, color="#c8553d", lw=0)
        ax.plot(t[k], m_st[k], color="#3b6ea5", lw=0.9, label="music, 3 s")
        ax.plot(t[k], e_st[k], color="#5a9a5a", lw=0.8, label="effects and beds, 3 s")
        ax.plot(t[k], v_st[k], color="#c8553d", lw=0.8, label="voice, 3 s")
        ax.plot(t[k], mom[k], color="#999999", lw=0.5, label="mix, 400 ms")
        ax.plot(t[k], st[k], color="k", lw=1.4, label="mix, 3 s")
        for q in EV["sequences"]:
            if a <= q["t0"] <= b:
                ax.axvline(q["t0"], color="k", lw=0.6, ls=":")
                ax.text(q["t0"] + 0.5, -4.5, f"{q['id']} {q['title']}", fontsize=8, va="top")
        for z0, z1 in ZEROS:
            if a <= z0 / SR <= b:
                ax.axvspan(z0 / SR, z1 / SR, color="#f0d060", alpha=0.6, lw=0)
                ax.text(z0 / SR, -66, "zero", fontsize=7)
        for n in rep["shape"]["named"]:
            if a <= n["momentary"]["at"] <= b:
                ax.annotate(f"{n['what'].split(',')[0].split(' (')[0]}\n{n['momentary']['lufs']}", (n["momentary"]["at"], n["momentary"]["lufs"]), xytext=(0, 9), textcoords="offset points", ha="center", fontsize=7)
        ax.axhline(-16, color="#888888", lw=0.5, ls="--")
        ax.set_xlim(a, b)
        ax.set_ylim(-70, -3)
        ax.set_ylabel("LUFS")
        ax.set_xticks(np.arange(a, b + 0.1, 5), minor=True)
        ax.grid(axis="y", lw=0.3)
        if row == 0:
            ax.legend(loc="lower left", ncol=5, fontsize=8, bbox_to_anchor=(0.0, 0.06))
            d, mu = rep["delivery"], rep["music_under_voice"]
            ax.set_title(f"{NAME}: loudness against time.  Integrated {d['integrated_lufs']:.1f} LUFS, range {d['loudness_range_lu']:.1f} LU, true peak {d['true_peak_dbtp_ffmpeg']:.1f} dBTP.  "
                         f"Music under the voice: median {mu['median_lu']:.1f} LU ({mu['least_lu']} to {mu['most_lu']}).  "
                         "Red ticks along the floor: the voice speaking.  Yellow: the two digital zeros.", fontsize=10, loc="left")
    ax = axes[2]
    ax.plot(np.arange(len(curve)) / 100, curve + MUSIC_DB, color="#3b6ea5", lw=1.2)
    ax.set_xlim(0, FILM_S)
    ax.set_ylim(MUSIC_DB - 0.5, MUSIC_DB + 5.5)
    ax.set_ylabel("music gain, dB")
    ax.set_xlabel("seconds")
    ax.set_title("the one written automation curve: the music's gain", fontsize=9, loc="left")
    for q in EV["sequences"]:
        ax.axvline(q["t0"], color="k", lw=0.6, ls=":")
    fig.savefig(out(NAME + "_loudness.png"), dpi=75)
    print("plot", out(NAME + "_loudness.png"))


# ------------------------------------------------------------------ the recogniser on the full mix

_models = {}


def hear(name, x):
    from faster_whisper import WhisperModel
    import soxr
    if name not in _models:
        _models[name] = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=2)
    pad = np.zeros(int(0.4 * 16000), np.float32)
    x16 = np.concatenate([pad, soxr.resample(x, SR, 16000, quality="HQ").astype(np.float32), pad])
    segs, _ = _models[name].transcribe(x16, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False)
    return " ".join(s.text for s in segs).strip()


def wer(ref, hyp):
    d = np.arange(len(hyp) + 1)
    for i, r in enumerate(ref, 1):
        prev, d[0] = d[0], i
        for j, h in enumerate(hyp, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (r != h))
    return int(d[-1])


def asr(only=None):
    """Every line of the full mix through base.en, then small.en where base.en is not word for word; the same for a
    150 Hz to 8 kHz copy (a small speaker). The voice alone, by the voice department, is the reference for each ear."""
    sys.path.insert(0, os.path.join(ROOT, "src", "voice"))
    import record                                                  # read-only: the voice department's word rule
    y, _ = sf.read(out(NAME + ".wav"), dtype="float32")
    mono = y.mean(axis=1)
    small = signal.sosfilt(signal.butter(4, [150, 8000], btype="band", fs=SR, output="sos"), mono).astype(np.float32)
    del y
    lv = json.load(open(os.path.join(ROOT, "out", "vo5", "place", "levels.json")))
    stem = {l["id"]: l for l in lv["lines"]}
    rows, tot = [], dict(words=0, err_mix=0, err_small=0)
    for a, b, lid, seq, text in lines():
        if only and lid not in only:
            continue
        i0, i1 = int(round((a - 0.3) * SR)), int(round((b + 0.3) * SR))
        ref = record.norm_words(text)
        row = dict(id=lid, seq=seq, t0=round(a, 2), text=text, words=len(ref), stem_ok_base=bool(stem[lid]["ok_base.en"]), stem_heard_base=stem[lid]["heard_base.en"])
        for key, sig in (("mix", mono), ("small_speaker", small)):
            h = hear("base.en", sig[i0:i1])
            row[key + "_base"], row[key + "_base_errors"] = h, wer(ref, record.norm_words(h))
            row[key + "_ok"] = row[key + "_base_errors"] == 0
            if not row[key + "_ok"]:                               # the second ear, as the voice department used it
                h2 = hear("small.en", sig[i0:i1])
                row[key + "_small"], row[key + "_small_errors"] = h2, wer(ref, record.norm_words(h2))
                row[key + "_ok"] = row[key + "_small_errors"] == 0
        tot["words"] += len(ref)
        tot["err_mix"] += min(row["mix_base_errors"], row.get("mix_small_errors", 99))
        tot["err_small"] += min(row["small_speaker_base_errors"], row.get("small_speaker_small_errors", 99))
        rows.append(row)
        print(lid, "ok" if row["mix_ok"] and row["small_speaker_ok"] else "MISS", "|", row["mix_base"][:100], flush=True)
    summary = dict(lines=len(rows), words=tot["words"],
                   mix_lines_exact_base=sum(r["mix_base_errors"] == 0 for r in rows), mix_lines_exact_either=sum(r["mix_ok"] for r in rows),
                   small_speaker_lines_exact_base=sum(r["small_speaker_base_errors"] == 0 for r in rows), small_speaker_lines_exact_either=sum(r["small_speaker_ok"] for r in rows),
                   stem_lines_exact_base=sum(r["stem_ok_base"] for r in rows),
                   word_errors_mix_best_ear=tot["err_mix"], word_errors_small_speaker_best_ear=tot["err_small"],
                   wer_mix_percent=round(100 * tot["err_mix"] / tot["words"], 2), wer_small_speaker_percent=round(100 * tot["err_small"] / tot["words"], 2))
    json.dump(dict(summary=summary, lines=rows), open(out(NAME + "_asr.json"), "w"), indent=1, ensure_ascii=False)
    if only:
        print(json.dumps(summary))
        return summary
    head = [f"- Full mix: {summary['mix_lines_exact_base']} of {summary['lines']} lines word for word on `base.en`, {summary['mix_lines_exact_either']} on either ear; "
            f"{summary['word_errors_mix_best_ear']} word errors in {summary['words']} words ({summary['wer_mix_percent']}%).",
            f"- Small speaker: {summary['small_speaker_lines_exact_base']} on `base.en`, {summary['small_speaker_lines_exact_either']} on either; "
            f"{summary['word_errors_small_speaker_best_ear']} word errors ({summary['wer_small_speaker_percent']}%).",
            f"- The voice alone (the voice department's figure): {summary['stem_lines_exact_base']} of {summary['lines']} on `base.en`, all on either."]
    L = [f"# {NAME}: what a recogniser hears in the full mix, line by line\n",
         f"Each line is cut from `out/mix/{NAME}.wav` (voice, music, effects and beds together), 0.3 s either side, summed to mono, and given to "
         "faster-whisper `base.en`; a line `base.en` does not return word for word is given to `small.en`, as the voice department did on the voice alone. "
         "The second pass is the same mix through a 150 Hz to 8 kHz band (a small speaker). Words are compared after the voice department's rule "
         "(numerals as words, kerb as curb, case and punctuation dropped).\n"] + head + ["",
         "| Line | at | Full mix | Small speaker | Voice alone, base.en | What was heard where it differs |", "|---|---|---|---|---|---|"]
    for r in rows:
        def cell(k):
            if r[k + "_base_errors"] == 0:
                return "exact"
            return "exact on small.en" if r[k + "_ok"] else f"{min(r[k + '_base_errors'], r[k + '_small_errors'])} word(s) wrong"
        heard = ""
        if r["mix_base_errors"] or r["small_speaker_base_errors"]:
            heard = "base.en: " + (r["mix_base"] if r["mix_base_errors"] else r["small_speaker_base"])
            if not (r["mix_ok"] and r["small_speaker_ok"]):
                heard += " / small.en: " + r.get("mix_small", r.get("small_speaker_small", ""))
        L.append(f"| {r['id']} | {r['t0']} | {cell('mix')} | {cell('small_speaker')} | {'exact' if r['stem_ok_base'] else 'exact on small.en only'} | {heard} |")
    open(out(NAME + "_asr.md"), "w").write("\n".join(L) + "\n")
    open(out(NAME + "_asr_summary.md"), "w").write("## Recognition on the full mix\n\n" + "\n".join(head) + f"\n\nThe table of all {summary['lines']} lines is `{NAME}_asr.md`.\n")
    print(json.dumps(summary, indent=1))
    return summary


# ------------------------------------------------------------------ looking, and a reel for the one who can hear

LISTEN = [("01_first_line", 5.0, "room tone, the street bed arrives; 'You've found the car.' Is the voice natural and present, said to a person?"),
          ("02_first_telling", 36.0, "the first telling: the tag and the folder. The strings now play up under the voice: can every word be followed without effort?"),
          ("03_keys_door_rain", 66.5, "the keys touch (67.5), the door at home, the rain shot (73.0 to 76.5), the years. The tightest effects against the voice"),
          ("04_the_stop", 96.0, "the dry voice over room tone, 'Keep your answer.', the first zero (104.9 to 107.0), the rewind"),
          ("05_hundred", 140.0, "the hundred ballasts, the stone clicks, the ground walking under the voice, the rule"),
          ("06_strike", 168.0, "the strike at 175.5 and the five seconds after it; the voice returns at 181.5"),
          ("07_music_alone", 272.0, "the voice stops at 273.9 and the music comes up 2.5 dB (it was 5 in the first mix), back under by 286.7: is the move heard as a move?"),
          ("08_door", 321.0, "'about half', two bars of zero from 327.5, the door at 332.5. Is the door the largest thing in the film?"),
          ("09_forte", 383.0, "the crescendo to forte with nobody speaking, and the first words over it at 396.0"),
          ("10_verdict", 409.0, "the three 'Walk away' lines over the brass and the water: the tightest speech of the film in the consonant band"),
          ("11_two_players", 470.0, "the two players alone with the years, lifted 2.5 dB; the first footsteps at 484.6"),
          ("12_last_line", 539.5, "'And the car's still on the curb...', the street bed, the last sentence at 551.0"),
          ("13_end", 590.0, "the chaconne's end under the last words, the last chord, the close")]


def excerpts():
    """Thirteen cuts of 15 s from the master, untouched, for the listening pass."""
    d = out("excerpts2")
    os.makedirs(d, exist_ok=True)
    L = [f"# Listening reel for {NAME}\n", f"Fifteen seconds each, cut from `out/mix/{NAME}.wav` with nothing done to them. Play them at one volume setting, the one at which `02` is comfortable. "
         "The first mix's reel is in `out/mix/excerpts/`; 02, 05, 07 and 09 are the ones to compare for ruling 29 (the music under the voice).\n",
         "| File | From | Listen for |", "|---|---|---|"]
    for name, t, why in LISTEN:
        y, _ = sf.read(out(NAME + ".wav"), start=int(t * SR), stop=int((t + 15) * SR), dtype="int32")
        assert len(y) == 15 * SR
        sf.write(os.path.join(d, name + ".wav"), y, SR, subtype="PCM_24")
        L.append(f"| `{name}.wav` | {int(t // 60)}:{t % 60:04.1f} | {why} |")
    open(os.path.join(d, "README.md"), "w").write("\n".join(L) + "\n")
    print("excerpts", d)


def sheet():
    """Spectrograms of eight passages of the master (mid channel), with the voice marked: what the mix looks like."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    wins = [(34, "S02: the tag and the folder; strings under the voice"), (66, "the keys (67.5), the door, the rain (73.0 to 76.5)"), (96, "the stop: zero 104.92 to 107, the rewind"), (168, "the strike at 175.5"),
            (270, "the voice stops; the music lifts 2.5 dB (274.3 to 286.7)"), (322, "zero 327.5 to 332.5; the door"), (394, "S09: the voice over brass and water (396 on)"), (589, "the chaconne's end; the last chord; the close")]
    fig, axes = plt.subplots(4, 2, figsize=(26, 15), constrained_layout=True)
    for ax, (t0, title) in zip(axes.ravel(), wins):
        y, _ = sf.read(out(NAME + ".wav"), start=int(t0 * SR), stop=min(N, int((t0 + 16) * SR)), dtype="float32")
        f, tt, S = signal.spectrogram(y.mean(axis=1), SR, nperseg=2048, noverlap=1536, window="hann")
        k = (f >= 30) & (f <= 16000)
        ax.pcolormesh(tt + t0, f[k], 10 * np.log10(S[k] + 1e-16), vmin=-125, vmax=-35, cmap="magma", shading="auto", rasterized=True)
        ax.set_yscale("log")
        ax.set_yticks([50, 100, 250, 500, 1000, 2000, 4000, 8000])
        ax.set_yticklabels(["50", "100", "250", "500", "1k", "2k", "4k", "8k"])
        for a, b, sid, _ in sentences():
            if b > t0 and a < t0 + 16:
                ax.plot([max(a, t0), min(b, t0 + 16)], [13000, 13000], color="#7fdfff", lw=4, solid_capstyle="butt")
        ax.set_xlim(t0, t0 + 16)
        ax.set_title(f"{t0} s: {title}", fontsize=10, loc="left")
    fig.suptitle(f"{NAME}, mid channel, 30 Hz to 16 kHz, -125 to -35 dB. Blue bars: the voice speaking.", fontsize=11)
    os.makedirs(os.path.join(ROOT, "out", "stills", "mixer"), exist_ok=True)
    pth = os.path.join(ROOT, "out", "stills", "mixer", f"{NAME}_spectro_sheet.png")
    fig.savefig(pth, dpi=70)
    print("sheet", pth)


# ------------------------------------------------------------------ the married file

# what, the event's frame, how the picture frame is found, the stem that carries the sound.
# "cut" is found by the largest change between frames. A landing is not: in the drawn shots the tag and the shadow go on
# moving after contact, so the contact frame is read off a strip of ten frames (out/stills/mixer/draft2_*.png) and written here.
SYNC_POINTS = []
MARRIED = "out/what-remains-draft4.mp4"


def sync(mp4):
    """The muxed file: its streams, its decoded audio against the mix, and three audio onsets against their picture frames."""
    def run(args):
        return subprocess.run(args, capture_output=True).stdout
    probe = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,duration,start_time,sample_rate,channels",
                            "-of", "json", mp4]))
    dec = np.frombuffer(run(["ffmpeg", "-v", "error", "-i", mp4, "-map", "0:a:0", "-f", "f32le", "-ac", "2", "-ar", "48000", "-"]), np.float32).reshape(-1, 2)
    ref, _ = sf.read(out(NAME + ".wav"), dtype="float32")
    eb = ebur128(mp4)
    eb["true_peak_own"] = round(float(db(true_peak_env(dec).max())), 2)
    rep = dict(file=os.path.relpath(os.path.abspath(mp4), ROOT), streams=probe["streams"], container_seconds=float(probe["format"]["duration"]),
               decoded_audio_samples=len(dec), mix_samples=len(ref), decoded=eb,
               zeros=[dict(t0=z0 / SR, t1=z1 / SR, loudest_dbfs_inside=round(float(db(np.abs(dec[z0 + 2400:z1 - 2400]).max())), 1)) for z0, z1 in ZEROS], lags=[], points=[])
    for t in (73.0, 207.0, 307.0, 449.0, 600.0, 650.0):                           # the decoded audio against the mix, sample for sample
        a = int(t * SR)
        x, y = dec[a:a + SR, 0].astype(np.float64), ref[a - 4800:a + SR + 4800, 0].astype(np.float64)
        c = signal.correlate(y, x, mode="valid")
        rep["lags"].append(dict(at=t, decoded_is_late_by_samples=int(4800 - np.argmax(c))))
    for what, f, kind, stem in SYNC_POINTS:
        if kind == "cut":
            raw = run(["ffmpeg", "-v", "error", "-i", mp4, "-vf", f"select='between(n\\,{f - 6}\\,{f + 6})',scale=480:270,format=gray", "-vsync", "0", "-f", "rawvideo", "-"])
            fr = np.frombuffer(raw, np.uint8).reshape(-1, 270, 480)[:, 35:235].astype(np.float64)       # the active picture, frames f-6 .. f+6
            pic, how = f - 5 + int(np.argmax(np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2)))), "largest change between frames"
        else:
            pic, how = kind, "read off the strip of frames"
        t = f / FPS
        a = int((t - 0.1) * SR)
        x, _ = sf.read(os.path.join(ROOT, "out", "sound", stem + ".wav"), start=a, stop=a + int(0.2 * SR), dtype="float32")
        blk = db(np.abs(x).max(axis=1).reshape(-1, 48).max(axis=1))    # 1 ms blocks from t - 100 ms, in the stem that carries the sound
        base = np.median(blk[:80])
        on = next(i for i in range(80, len(blk)) if blk[i] > max(base + 8, -70))
        onset = t - 0.1 + on / 1000.0
        lag = signal.correlate(ref[a - 480:a + 9600 + 480, 0].astype(np.float64), dec[a:a + 9600, 0].astype(np.float64), mode="valid")
        rep["points"].append(dict(what=what, event_frame=f, event_s=round(t, 3), picture_frame_found=pic, picture_found_by=how, stem=stem, audio_onset_s=round(onset, 3),
                                  decoded_late_by_samples_here=int(480 - np.argmax(lag)),
                                  audio_after_picture_ms=round((onset - pic / FPS) * 1000, 1), audio_after_picture_frames=round((onset - pic / FPS) * FPS, 2)))
    json.dump(rep, open(out("draft4_sync.json"), "w"), indent=1)
    v, au = next(s_ for s_ in probe["streams"] if s_["codec_type"] == "video"), next(s_ for s_ in probe["streams"] if s_["codec_type"] == "audio")
    L = ["# The married draft: " + rep["file"] + "\n", "| | Measured |", "|---|---|",
         f"| Container | {rep['container_seconds']:.3f} s |",
         f"| Video | {v['codec_name']} {v['width']} by {v['height']}, {v['r_frame_rate']} fps, {v['nb_frames']} frames, {float(v['duration']):.3f} s, starts {float(v['start_time']):.3f} |",
         f"| Audio | {au['codec_name']} {au['sample_rate']} Hz, {au['channels']} channels, {float(au['duration']):.3f} s, starts {float(au['start_time']):.3f}; decodes to {rep['decoded_audio_samples']} samples (the mix has {rep['mix_samples']}) |",
         f"| Decoded audio | {eb['integrated']:.1f} LUFS integrated, range {eb['lra']:.1f} LU, true peak {eb['true_peak']:.1f} dBTP (own meter {eb['true_peak_own']:.2f}; the mix itself is held to {CEILING_DBTP}) |",
         "| Decoded audio against the mix | " + ", ".join(f"{l['decoded_is_late_by_samples']} samples at {l['at']:.0f} s" for l in rep["lags"]) + " (decoded later than the mix) |"]
    L += [f"| Zero {z['t0']:.3f} to {z['t1']:.3f}, decoded | loudest sample inside (50 ms in from each edge) {z['loudest_dbfs_inside']} dBFS |" for z in rep["zeros"]]
    L += ["", "The sound's onset is read in the effects stem that carries it (under the orchestra a soft onset cannot be read off the mix); the married file's audio is then laid against the mix at that same place.\n",
          "| Event | Frame in the event list | Frame in the picture | Found by | Onset in the stem, s | Married audio against the mix there | Audio after picture |", "|---|---|---|---|---|---|---|"]
    L += [f"| {p_['what']} | {p_['event_frame']} ({p_['event_s']} s) | {p_['picture_frame_found']} | {p_['picture_found_by']} | {p_['audio_onset_s']} ({p_['stem']}) | {p_['decoded_late_by_samples_here']} samples | {p_['audio_after_picture_ms']} ms ({p_['audio_after_picture_frames']} frame) |" for p_ in rep["points"]]
    open(out("draft4_sync.md"), "w").write("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("all", "mix"):
        r = mix()
        print(json.dumps({k: r[k] for k in ("master", "delivery", "zeros", "runs_of_exact_zero_10ms_or_more", "empty_outside_the_zeros", "lane", "voice_peak_stop")}, indent=1))
        print(json.dumps(r["mono"], indent=None))
        print(json.dumps(r["shape"], indent=None))
        print(json.dumps(r["when_the_voice_stops"], indent=None))
        print(json.dumps({k: v for k, v in r["music_under_voice"].items()}, indent=None))
        print(json.dumps({k: v for k, v in r["voice_margin"].items() if k != "sentences"}, indent=None))
    if what in ("all", "plot"):
        plot()
    if what in ("all", "asr"):
        asr()
        write_md(json.load(open(out(NAME + ".json"))))
    if what == "asr_only":
        asr(only=sys.argv[2].split(","))
    if what == "holdon":
        y_, _ = sf.read(out(NAME + ".wav"), start=110 * SR, stop=126 * SR, dtype="int32")
        sf.write(out(NAME + "_holdon.wav"), y_, SR, subtype="PCM_24")
        print("excerpt", out(NAME + "_holdon.wav"), len(y_) / SR, "s")
    if what == "halltest":
        halltest()
    if what == "sync":
        sync(sys.argv[2])
