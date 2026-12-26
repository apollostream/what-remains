"""The re-recording mix: voice, score, effects and beds into one stereo master, measured, and read back by a recogniser.

Run from video/feature/:
    out/venv/bin/python src/sound/mix.py            mix, measure, plot, recognise   (about 6 minutes)
    out/venv/bin/python src/sound/mix.py mix        the mix and its measurements only (about 1 minute)
    out/venv/bin/python src/sound/mix.py plot | asr | sheet | excerpts
    out/venv/bin/python src/sound/mix.py sync out/what-remains-draft1.mp4     the married file against the mix and the picture

Reads   out/vo/narration.wav (the processed voice, mono), src/voice/timing.json (the clock),
        out/music/stems/mix.wav (the sum of the four score stems, checked equal to them by the score supervisor),
        out/sound/fx.wav, out/sound/bg.wav, src/events.json (sequences, the two zeros, the cues)
Writes  out/mix/mix1.wav            605 s, stereo, 48 kHz, 24 bit: the master
        out/mix/mix1.json, mix1.md  every measurement
        out/mix/mix1_loudness.png   loudness against time with sequences and narration marked
        out/mix/mix1_asr.md, .json  what a recogniser hears in every line of the full mix
        out/mix/music_gain.npy      the one written automation curve (100 values a second, dB)
        out/mix/excerpts/           thirteen cuts of 15 s for the listening pass; out/stills/mixer/mix1_spectro_sheet.png

THE BALANCE. Four numbers and one curve.
  voice   -1.5 dB, the same in both channels: dry and centred (the first telling's short room is already in the stem)
  music   +6 dB under speech (the gain the score was written at), up to +11 dB where nobody speaks
  fx, bg  0 dB, as the sound department balanced them
  master  whatever static gain gives -16 LUFS integrated (about +1.2 dB), then a true-peak guard at -1.6 dBTP
The voice is nearly all of the film's integrated loudness (everything else falls under the meter's gate while it
speaks), so it lands near -15.4 LUFS whatever is done; the choice is how far under it the world sits. With the voice
at 0 dB the median sentence stood 21 LU over everything else and the range was 15.8 LU; at -1.5 dB it is 20 LU.
THE CURVE. Where nobody speaks for 7 s or more the music comes up, and it is back under the voice before the first
word: down over 1.5 s ending 0.3 s before the first syllable, up over 2 s starting 0.4 s after the last, raised
cosines, 5 dB at most, a dozen moves in ten minutes. It is written from the timing file; no compressor listens to
anything. The lift is 5 dB except in the stretches named in OPEN_DB_AT:
  the door     0    its peak is 10 dB over its loudness, so at -16 LUFS it is already against the ceiling; the
                    guard takes 1.9 dB off its first second, and any lift would only be taken back
  the forte    1.5  so that it stays 2 LU under the door, as the score has it, and clear of the guard
  the strike   2.5  so that it stays under the forte
  543.8-551    0    two notes on one violin between two sentences: nothing to bring up
  the last chord 0  it follows the chaconne at the chaconne's level and decays; a gain rising under it would bend the decay
The lift is what brings the loudness range inside 14 LU: without it the music-alone passages sit 13 to 20 LU under
the voice and the range is 16.
THE VOICE. One edit: the last sentence of N0803 ("With something wrong, about half.") is slid four frames earlier,
because as recorded its last consonant hangs 0.155 s into the two bars of digital zero before the door (the lock's
warning 'voice-over-approach'). The gap before it goes from 0.80 s to 0.63 s. No picture event is cued to it.
THE ZEROS. The two silences are forced to exact zero after everything else, dither included.
No bus compressor, no multiband, no equaliser on the bus: the shape made in the stems is the shape delivered.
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
OUT = os.path.join(ROOT, "out", "mix")
SR, FPS, FILM_S = 48000, 24, 605
N = SR * FILM_S

VOICE_DB = -1.5
MUSIC_DB = 6.0            # under speech: themes.MIX_GAIN_DB, the gain the score's voice margins were measured at
MUSIC_OPEN_DB = 5.0       # added where nobody speaks for GAP_S or more
OPEN_DB_AT = {332.5: 0.0, 389.0: 1.5, 175.5: 2.5, 547.0: 0.0, 600.0: 0.0}   # a time inside the stretch: its lift (see above)
FX_DB, BG_DB = 0.0, 0.0
GAP_S = 7.0
DOWN_S, DOWN_BEFORE_S = 1.5, 0.3
UP_S, UP_AFTER_S = 2.0, 0.4
TARGET_LUFS = -16.0
CEILING_DBTP = -1.6       # the ruling is -1.5; a tenth is kept in hand
SLIDE = dict(sentence="N0803_4", frames=4)
END_FADE_S = 0.012        # the film ends inside the last chord's reverberation: closed, not cut

EV = json.load(open(os.path.join(ROOT, "src", "events.json")))
TIMING = json.load(open(os.path.join(ROOT, "src", "voice", "timing.json")))
ZEROS = [(z["sample0_48k"], z["sample1_48k"]) for z in EV["digital_zero"]]


def amp(d):
    return 10.0 ** (d / 20.0)


def db(x):
    return 20.0 * np.log10(np.maximum(np.abs(x), 1e-12))


def sentences():
    """(start, end, id, line) of every spoken sentence, with the one slide applied."""
    out = []
    for s in TIMING["sentences"]:
        d = SLIDE["frames"] / FPS if s["id"] == SLIDE["sentence"] else 0.0
        out.append((s["start"] - d, s["end"] - d, s["id"], s["line"]))
    return out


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


def voice():
    v = read("out/vo/narration.wav").copy()
    s = next(s for s in TIMING["sentences"] if s["id"] == SLIDE["sentence"])
    prev = max(x["end"] for x in TIMING["sentences"] if x["end"] <= s["start"])
    k = SLIDE["frames"] * SR // FPS
    a, b = int((s["start"] - 0.1) * SR), int((s["end"] + 0.25) * SR)
    assert a - k > int(prev * SR) + 2400 and np.abs(v[int(prev * SR) + 2400:a]).max() < 1e-4, "the slide would cut speech"
    seg = v[a:b].copy()
    v[a:b] = 0.0
    v[a - k:b - k] = seg
    for z0, z1 in ZEROS:                                  # the stem's last bit of quantisation noise, and nothing else
        assert np.abs(v[z0:z1]).max() < 1e-4, "the voice speaks inside a digital zero"
        v[z0:z1] = 0.0
    return v


def music_curve():
    """The written automation, dB against time at 100 values a second: 0 under speech, MUSIC_OPEN_DB in the open."""
    rate = 100
    g = np.zeros(FILM_S * rate)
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
        moves.append(dict(db=depth, open_from=round(max(up0, 0), 2), full_from=round(max(up0 + UP_S, 0), 2),
                          down_from=round(dn1 - DOWN_S, 2), under_by=round(min(dn1, FILM_S), 2)))
    return g, moves


def to_samples(curve_db):
    x = np.arange(N) / SR * 100.0
    return np.interp(x, np.arange(len(curve_db)), curve_db).astype(np.float32)


def parts():
    """voice (N,), music (N,2) with its curve applied, fx+bg (N,2), the curve in dB and its moves. Pre-master levels."""
    v = voice() * amp(VOICE_DB)
    curve, moves = music_curve()
    m = read("out/music/stems/mix.wav")
    m *= amp(MUSIC_DB + to_samples(curve))[:, None]
    e = read("out/sound/fx.wav") * amp(FX_DB)
    e += read("out/sound/bg.wav") * amp(BG_DB)
    return v, m, e, curve, moves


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
    v, m, e, curve, moves = parts()
    rest = m + e
    y = rest + v[:, None]
    rep = dict(settings=dict(voice_db=VOICE_DB, music_db_under_speech=MUSIC_DB, music_db_open=MUSIC_DB + MUSIC_OPEN_DB, fx_db=FX_DB, bg_db=BG_DB,
                             gap_s=GAP_S, down_s=DOWN_S, up_s=UP_S, target_lufs=TARGET_LUFS, ceiling_dbtp=CEILING_DBTP, slide=SLIDE),
               automation=dict(moves_down=sum(1 for mv in moves if mv["under_by"] < FILM_S and mv["db"] > 0), depth_db=MUSIC_OPEN_DB,
                               fastest_db_per_s=round(float(np.abs(np.diff(curve)).max() * 100), 2), moves=moves))
    np.save(os.path.join(OUT, "music_gain.npy"), curve.astype(np.float32))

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
        rep["master"]["guard"] = dict(max_reduction_db=round(float(-db(g.min())), 2), percent_of_film_over_0p1_db=round(100 * act.mean(), 4),
                                      where=[dict(t0=round(r[0] / SR, 3), t1=round(r[-1] / SR, 3), db=round(float(-db(g[r].min())), 2)) for r in runs][:40])
    nf = int(END_FADE_S * SR)
    y[-nf:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(1, nf + 1) / nf)).astype(np.float32)[:, None]
    y[0] = 0.0

    # silences that are not the two zeros (before dither): the mix should hold something everywhere else
    quiet = np.abs(y).max(axis=1) < amp(-100)
    for z0, z1 in ZEROS:
        quiet[z0:z1] = False
    idx = np.flatnonzero(quiet)
    runs = [r for r in (np.split(idx, np.flatnonzero(np.diff(idx) > 1) + 1) if len(idx) else []) if len(r) > SR // 20]
    rep["empty_outside_the_zeros"] = [dict(t0=round(r[0] / SR, 3), t1=round((r[-1] + 1) / SR, 3)) for r in runs]

    # 24 bit, triangular dither once, then the two zeros made exact
    r = np.random.default_rng(1890)
    lsb = 1.0 / (1 << 23)
    y += ((r.random(y.shape, dtype=np.float32) - r.random(y.shape, dtype=np.float32)) * lsb)
    for z0, z1 in ZEROS:
        y[z0:z1] = 0.0
    y[0] = 0.0
    y[-1] = 0.0
    path = os.path.join(OUT, "mix1.wav")
    sf.write(path, y, SR, subtype="PCM_24")
    del y
    measure(rep, v * amp(gain), rest * amp(gain), m * amp(gain), e * amp(gain))
    return rep


def measure(rep, v, rest, m, e):
    """Everything is measured on the file as written; the parts (at their master level) are used only for margins."""
    path = os.path.join(OUT, "mix1.wav")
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

    # mono
    mono = y.mean(axis=1)
    pm = kpower(np.stack([mono, mono], axis=1))
    rep["mono"] = dict(integrated_lufs=round(integrated(momentary_power(pm)), 2), loss_db=round(own_i - integrated(momentary_power(pm)), 2),
                       correlation=round(float(np.corrcoef(y[:, 0], y[:, 1])[0, 1]), 3), by_sequence=[])
    lo = signal.sosfilt(signal.butter(4, 120, btype="low", fs=SR, output="sos"), y, axis=0)
    rep["mono"]["correlation_below_120hz"] = round(float(np.corrcoef(lo[:, 0], lo[:, 1])[0, 1]), 3)
    del lo
    mid, side = y.mean(axis=1), (y[:, 0] - y[:, 1]) / 2
    rep["mono"]["side_under_mid_db"] = round(rms_db(mid) - rms_db(side), 1)
    worst_corr = 1.0
    for q in EV["sequences"]:
        a, b = int(q["t0"] * SR), int(q["t1"] * SR)
        s_st, s_mo = rms_db(y[a:b]) + 3.01, rms_db(mono[a:b]) + 3.01
        rep["mono"]["by_sequence"].append(dict(seq=q["id"], correlation=round(float(np.corrcoef(y[a:b, 0], y[a:b, 1])[0, 1]), 2), loss_db=round(s_st - s_mo, 2)))
    for i in range(0, len(y) - 3 * SR, 3 * SR):
        w = y[i:i + 3 * SR]
        if np.abs(w).max() > amp(-70):
            c = float(np.corrcoef(w[:, 0], w[:, 1])[0, 1])
            if c < worst_corr:
                worst_corr, worst_at = c, i / SR
    rep["mono"]["least_3s_correlation"] = dict(value=round(worst_corr, 2), at=worst_at)

    # the shape: where the loudest moments are
    t = (np.arange(len(p)) + 1) * 0.1
    def peak_in(a, b, curve):
        k = (t >= a) & (t <= b)
        j = np.flatnonzero(k)[np.argmax(curve[k])]
        return dict(lufs=round(float(curve[j]), 1), at=round(float(t[j]), 1))
    named = [("the strike", 175.5, 179.5), ("the door", 332.5, 337.5), ("the forte (S09), before the voice", 385.0, 392.9), ("D major alone (S09)", 421.5, 423.4),
             ("the title, theme Q complete", 532.2, 538.9), ("the chaconne, under the voice", 580.0, 595.6), ("the last chord", 596.1, 605.0)]
    rep["shape"] = dict(loudest_momentary=peak_in(0, FILM_S, mom), loudest_short_term=peak_in(0, FILM_S, st),
                        named=[dict(what=nm, momentary=peak_in(a + 0.4, b, mom), short_term=peak_in(a + 3.0, b, st) if b - a > 3.5 else None) for nm, a, b in named])
    pv = kpower(np.stack([v, v], axis=1))
    vm = sliding(pv, 4)
    rep["shape"]["voice_alone"] = dict(integrated_lufs=round(integrated(momentary_power(pv)), 2), loudest_momentary=peak_in(0, FILM_S, vm))
    rep["shape"]["by_sequence"] = []
    for q in EV["sequences"]:
        k = (t > q["t0"] + 3) & (t <= q["t1"])
        rep["shape"]["by_sequence"].append(dict(seq=q["id"], short_term_max=round(float(st[k].max()), 1), short_term_median=round(float(np.median(st[k])), 1),
                                                short_term_min=round(float(st[k].min()), 1)))
    np.save(os.path.join(OUT, "curves.npy"), np.stack([t, mom, st, sliding(pv, 30), sliding(kpower(m), 30), sliding(kpower(e), 30)]).astype(np.float32))

    # the voice over everything else, sentence by sentence
    pr = kpower(rest)
    vb, rb = band(v), band(rest)
    rows = []
    for a, b, sid, lid in sentences():
        i0, i1 = int(round(a * 10)), max(int(round(b * 10)), int(round(a * 10)) + 1)
        lu = lk(pv[i0:i1].mean()) - lk(pr[i0:i1].mean())
        s0, s1 = int(a * SR), int(b * SR)
        v14 = rms_db(vb[s0:s1]) + 3.01                               # the voice is in both channels
        r14 = rms_db(rb[s0:s1]) + 3.01
        hop = int(0.4 * SR)
        wins = [(rms_db(vb[j:j + hop]) + 3.01 - rms_db(rb[j:j + hop]) - 3.01, j / SR) for j in range(s0, s1 - hop + 1, hop)
                if rms_db(vb[j:j + hop]) + 3.01 > v14 - 15]
        least = min(wins) if wins else (None, None)
        rows.append(dict(id=sid, line=lid, t0=round(a, 2), t1=round(b, 2), over_rest_lu=round(float(lu), 1), over_rest_1_4k_db=round(v14 - r14, 1),
                         least_400ms_1_4k_db=None if least[0] is None else round(least[0], 1), least_at=None if least[1] is None else round(least[1], 2)))
    rep["voice_margin"] = dict(least_lu=min(r["over_rest_lu"] for r in rows), median_lu=float(np.median([r["over_rest_lu"] for r in rows])),
                               under_9_lu=[r for r in rows if r["over_rest_lu"] < 9], least_1_4k_db=min(r["over_rest_1_4k_db"] for r in rows),
                               under_12_db_1_4k=[r for r in rows if r["over_rest_1_4k_db"] < 12],
                               closest=sorted(rows, key=lambda r: r["over_rest_lu"])[:10], sentences=rows)
    json.dump(rep, open(os.path.join(OUT, "mix1.json"), "w"), indent=1)
    write_md(rep)
    return rep


def write_md(rep):
    d, mo, sh, vm = rep["delivery"], rep["mono"], rep["shape"], rep["voice_margin"]
    L = ["# mix1: the first mix, as measured\n", "Nobody has heard it. Every figure is read from `out/mix/mix1.wav` as written, by `src/sound/mix.py`.\n",
         "## Delivery\n", "| | Measured | Wanted |", "|---|---|---|",
         f"| Length | {d['seconds']:.3f} s, {d['samples']} samples | 605 s, 29,040,000 |",
         f"| Integrated loudness (ffmpeg ebur128) | {d['integrated_lufs']:.1f} LUFS (own meter {d['integrated_lufs_own_meter']:.2f}) | -16.0, within 0.5 |",
         f"| True peak | {d['true_peak_dbtp_ffmpeg']:.1f} dBTP (own meter {d['true_peak_dbtp_own']:.2f}) | under -1.5 |",
         f"| Loudness range | {d['loudness_range_lu']:.1f} LU ({d['lra_low']:.1f} to {d['lra_high']:.1f} LUFS) | 9 to 14 |",
         f"| Mono sum | loses {mo['loss_db']:.2f} dB; correlation {mo['correlation']:.2f} (below 120 Hz {mo['correlation_below_120hz']:.2f}); side {mo['side_under_mid_db']:.1f} dB under mid; least 3 s window {mo['least_3s_correlation']['value']:.2f} at {mo['least_3s_correlation']['at']:.0f} s | loss under 1.5 dB, never below 0 |"]
    for z in rep["zeros"]:
        L.append(f"| Zero {z['t0']:.3f} to {z['t1']:.3f} | largest sample {z['largest_sample']:.1e}; {z['last_100ms_before_dbfs']} dBFS in the 100 ms before, {z['first_100ms_after_dbfs']} in the 100 ms after | exactly 0 |")
    ms = rep["master"]
    guard = ms["guard"] if isinstance(ms["guard"], str) else f"acts on {ms['guard']['percent_of_film_over_0p1_db']}% of the film, {ms['guard']['max_reduction_db']} dB at most: " + ", ".join(f"{w['t0']:.2f} ({w['db']} dB)" for w in ms["guard"]["where"][:12])
    L += [f"| Master gain | {ms['static_gain_db']:+.2f} dB static (the sum measured {ms['sum_integrated_lufs']:.2f} LUFS); peak before the guard {ms['true_peak_before_guard_dbtp']:.2f} dBTP | one static gain |",
          f"| True-peak guard | {guard} | under 1% of the film, 3 dB at most |",
          f"| Empty stretches outside the two zeros | {', '.join('%.2f to %.2f' % (r['t0'], r['t1']) for r in rep['empty_outside_the_zeros']) or 'none'} | none after the first sound |", ""]
    a = rep["automation"]
    L += ["## The one automation curve (music)\n",
          f"{a['moves_down']} moves down, {a['depth_db']:g} dB at most, the fastest {a['fastest_db_per_s']} dB a second. Music is +{rep['settings']['music_db_under_speech']:g} dB under speech and +{rep['settings']['music_db_open']:g} dB in the open.\n",
          "| Lift, dB | Opens from | Full from | Starts down | Under the voice by |", "|---|---|---|---|---|"]
    L += [f"| +{m_['db']:g} | {m_['open_from']:.2f} | {m_['full_from']:.2f} | {m_['down_from']:.2f} | {m_['under_by']:.2f} |" for m_ in a["moves"]]
    L += ["", "## The shape\n", f"Loudest 400 ms of the film: {sh['loudest_momentary']['lufs']} LUFS at {sh['loudest_momentary']['at']} s. Loudest 3 s: {sh['loudest_short_term']['lufs']} LUFS at {sh['loudest_short_term']['at']} s. "
          f"The voice alone: {sh['voice_alone']['integrated_lufs']} LUFS integrated, its loudest 400 ms {sh['voice_alone']['loudest_momentary']['lufs']} LUFS.\n",
          "| Moment | Loudest 400 ms, LUFS | at | Loudest 3 s, LUFS | at |", "|---|---|---|---|---|"]
    L += [f"| {n['what']} | {n['momentary']['lufs']} | {n['momentary']['at']} | " + (f"{n['short_term']['lufs']} | {n['short_term']['at']} |" if n["short_term"] else "too short | |") for n in sh["named"]]
    L += ["", "| Sequence | 3 s loudness: least | median | most | Correlation | Mono loss, dB |", "|---|---|---|---|---|---|"]
    L += [f"| {s['seq']} | {s['short_term_min']} | {s['short_term_median']} | {s['short_term_max']} | {q['correlation']} | {q['loss_db']} |" for s, q in zip(sh["by_sequence"], mo["by_sequence"])]
    L += ["", "## The voice over everything else\n",
          f"K-weighted, over each of the {len(vm['sentences'])} sentences: least {vm['least_lu']} LU, median {vm['median_lu']:.1f} LU; {len(vm['under_9_lu'])} under 9 LU. "
          f"In 1 to 4 kHz: least {vm['least_1_4k_db']} dB; {len(vm['under_12_db_1_4k'])} sentences under 12 dB.\n",
          "| LU over the rest | 1 to 4 kHz, dB | weakest 400 ms, dB | Sentence | at |", "|---|---|---|---|---|"]
    L += [f"| {r['over_rest_lu']} | {r['over_rest_1_4k_db']} | {r['least_400ms_1_4k_db']} at {r['least_at']} | {r['id']} | {r['t0']} |" for r in vm["closest"]]
    open(os.path.join(OUT, "mix1.md"), "w").write("\n".join(L) + "\n")


# ------------------------------------------------------------------ the plot

def plot():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    t, mom, st, v_st, m_st, e_st = np.load(os.path.join(OUT, "curves.npy"))
    rep = json.load(open(os.path.join(OUT, "mix1.json")))
    curve = np.load(os.path.join(OUT, "music_gain.npy"))
    fig, axes = plt.subplots(3, 1, figsize=(26, 13), gridspec_kw=dict(height_ratios=[5, 5, 1.2]), constrained_layout=True)
    for row, (a, b) in enumerate([(0, 302.5), (302.5, 605)]):
        ax = axes[row]
        k = (t >= a) & (t <= b)
        for s0, s1, _, _ in sentences():
            if s1 > a and s0 < b:
                ax.axvspan(s0, s1, ymin=0, ymax=0.045, color="#c8553d", lw=0)
        ax.plot(t[k], m_st[k], color="#3b6ea5", lw=0.8, label="music, 3 s")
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
        ax.set_xticks(np.arange(a if a == 0 else 305, b + 0.1, 5), minor=True)
        ax.grid(axis="y", lw=0.3)
        if row == 0:
            ax.legend(loc="lower left", ncol=5, fontsize=8, bbox_to_anchor=(0.0, 0.06))
            d = rep["delivery"]
            ax.set_title(f"mix1: loudness against time.  Integrated {d['integrated_lufs']:.1f} LUFS, range {d['loudness_range_lu']:.1f} LU, true peak {d['true_peak_dbtp_ffmpeg']:.1f} dBTP.  "
                         "Red ticks along the floor: the voice speaking.  Yellow: the two digital zeros.", fontsize=10, loc="left")
    ax = axes[2]
    ax.plot(np.arange(len(curve)) / 100, curve + MUSIC_DB, color="#3b6ea5", lw=1.2)
    ax.set_xlim(0, FILM_S)
    ax.set_ylabel("music gain, dB")
    ax.set_xlabel("seconds")
    ax.set_title("the one written automation curve: the music's gain", fontsize=9, loc="left")
    for q in EV["sequences"]:
        ax.axvline(q["t0"], color="k", lw=0.6, ls=":")
    fig.savefig(os.path.join(OUT, "mix1_loudness.png"), dpi=75)
    print("plot", os.path.join(OUT, "mix1_loudness.png"))


# ------------------------------------------------------------------ the recogniser on the full mix

def asr():
    sys.path.insert(0, os.path.join(ROOT, "src", "voice"))
    import record                                                  # read-only: the voice department's ears and word rule
    from faster_whisper import WhisperModel
    import soxr
    y, _ = sf.read(os.path.join(OUT, "mix1.wav"), dtype="float32")
    mono = y.mean(axis=1)
    small = signal.sosfilt(signal.butter(4, [150, 8000], btype="band", fs=SR, output="sos"), mono).astype(np.float32)
    del y
    stem = {l["id"]: l for l in json.load(open(os.path.join(ROOT, "out", "vo", "levels.json")))["lines"]}
    models = {}

    def hear(name, x):
        if name not in models:
            models[name] = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=3)
        pad = np.zeros(int(0.4 * 16000), np.float32)
        x16 = np.concatenate([pad, soxr.resample(x, SR, 16000, quality="HQ").astype(np.float32), pad])
        segs, _ = models[name].transcribe(x16, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False)
        return " ".join(s.text for s in segs).strip()

    def wer(ref, hyp):
        d = np.arange(len(hyp) + 1)
        for i, r in enumerate(ref, 1):
            prev, d[0] = d[0], i
            for j, h in enumerate(hyp, 1):
                prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (r != h))
        return int(d[-1])

    rows, tot = [], dict(words=0, err_mix=0, err_small=0)
    for a, b, lid, seq, text in lines():
        i0, i1 = int(round((a - 0.3) * SR)), int(round((b + 0.3) * SR))
        ref = record.norm_words(text)
        row = dict(id=lid, seq=seq, t0=round(a, 2), text=text, words=len(ref), stem_ok_base=stem[lid]["ok_base.en"])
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
    json.dump(dict(summary=summary, lines=rows), open(os.path.join(OUT, "mix1_asr.json"), "w"), indent=1, ensure_ascii=False)
    L = ["# mix1: what a recogniser hears in the full mix, line by line\n",
         "Each line is cut from `out/mix/mix1.wav` (voice, music, effects and beds together), 0.3 s either side, summed to mono, and given to "
         "faster-whisper `base.en`; a line `base.en` does not return word for word is given to `small.en`, as the voice department did on the voice alone. "
         "The second pass is the same mix through a 150 Hz to 8 kHz band (a small speaker). Words are compared after the voice department's rule "
         "(numerals as words, kerb as curb, case and punctuation dropped).\n",
         f"- Full mix: {summary['mix_lines_exact_base']} of {summary['lines']} lines word for word on `base.en`, {summary['mix_lines_exact_either']} on either ear; "
         f"{summary['word_errors_mix_best_ear']} word errors in {summary['words']} words ({summary['wer_mix_percent']}%).",
         f"- Small speaker: {summary['small_speaker_lines_exact_base']} on `base.en`, {summary['small_speaker_lines_exact_either']} on either; "
         f"{summary['word_errors_small_speaker_best_ear']} word errors ({summary['wer_small_speaker_percent']}%).",
         f"- The voice alone (the voice department's figure): {summary['stem_lines_exact_base']} of {summary['lines']} on `base.en`, all on either.\n",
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
    open(os.path.join(OUT, "mix1_asr.md"), "w").write("\n".join(L) + "\n")
    print(json.dumps(summary, indent=1))


# ------------------------------------------------------------------ looking, and a reel for the one who can hear

LISTEN = [("01_first_line", 5.0, "the street bed arrives; 'You have found the car.'"), ("02_first_telling", 40.0, "the first telling: the voice close and warm over the strings"),
          ("03_rain", 70.0, "the rain shot: the tightest line of the film against effects"), ("04_the_stop", 99.0, "'Keep your answer.', the first zero, the rewind"),
          ("05_hundred", 140.0, "the hundred ballasts, the stone clicks, the voice dry and centred"), ("06_strike", 170.0, "the strike and the five seconds after it"),
          ("07_music_alone", 274.0, "the voice stops and the music comes up 5 dB, then goes back under: is the move heard?"), ("08_door", 322.0, "'about half', two bars of zero, the door"),
          ("09_forte", 383.0, "the crescendo to forte and the first words after it"), ("10_verdict", 414.0, "the three 'Walk away' lines and D major"),
          ("11_two_players", 466.0, "the two players alone, lifted 5 dB"), ("12_last_line", 547.0, "the last sentence, the street bed, black, the pizzicato"), ("13_end", 590.0, "the chaconne's end, the last chord, the close")]


def excerpts():
    """Thirteen cuts of 15 s from the master, untouched, for the listening pass."""
    d = os.path.join(OUT, "excerpts")
    os.makedirs(d, exist_ok=True)
    L = ["# Listening reel for mix1\n", "Fifteen seconds each, cut from `out/mix/mix1.wav` with nothing done to them. Play them at one volume setting, the one at which `02` is comfortable.\n",
         "| File | From | Listen for |", "|---|---|---|"]
    for name, t, why in LISTEN:
        y, _ = sf.read(os.path.join(OUT, "mix1.wav"), start=int(t * SR), stop=int((t + 15) * SR), dtype="int32")
        sf.write(os.path.join(d, name + ".wav"), y, SR, subtype="PCM_24")
        L.append(f"| `{name}.wav` | {int(t // 60)}:{t % 60:04.1f} | {why} |")
    open(os.path.join(d, "README.md"), "w").write("\n".join(L) + "\n")
    print("excerpts", d)


def sheet():
    """Spectrograms of eight passages of the master (mid channel), with the voice marked: what the mix looks like."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    wins = [(22, "S02 the first telling begins"), (68, "the key, the door, the rain (73.4 to 76.5)"), (98, "the stop: zero 105.08 to 107, the rewind"), (168, "the strike at 175.5"),
            (270, "the voice stops; the music lifts 5 dB (274.7 to 286.2)"), (322, "zero 327.5 to 332.5; the door"), (380, "the forte and the voice at 393"), (590, "the last chord; the close")]
    fig, axes = plt.subplots(4, 2, figsize=(26, 15), constrained_layout=True)
    for ax, (t0, title) in zip(axes.ravel(), wins):
        y, _ = sf.read(os.path.join(OUT, "mix1.wav"), start=int(t0 * SR), stop=min(N, int((t0 + 16) * SR)), dtype="float32")
        f, tt, S = signal.spectrogram(y.mean(axis=1), SR, nperseg=2048, noverlap=1536, window="hann")
        k = (f >= 30) & (f <= 16000)
        ax.pcolormesh(tt + t0, f[k], 10 * np.log10(S[k] + 1e-16), vmin=-125, vmax=-35, cmap="magma", shading="auto", rasterized=True)
        ax.set_yscale("log")
        ax.set_yticks([50, 100, 250, 500, 1000, 2000, 4000, 8000])
        ax.set_yticklabels(["50", "100", "250", "500", "1k", "2k", "4k", "8k"])
        for a, b, sid, _ in sentences():
            if b > t0 and a < t0 + 16:
                ax.plot([max(a, t0), min(b, t0 + 16)], [13000, 13000], color="#7fdfff", lw=4, solid_capstyle="butt")
        ax.set_title(f"{t0} s: {title}", fontsize=10, loc="left")
    fig.suptitle("mix1, mid channel, 30 Hz to 16 kHz, -125 to -35 dB. Blue bars: the voice speaking.", fontsize=11)
    os.makedirs(os.path.join(ROOT, "out", "stills", "mixer"), exist_ok=True)
    fig.savefig(os.path.join(ROOT, "out", "stills", "mixer", "mix1_spectro_sheet.png"), dpi=70)
    print("sheet", os.path.join(ROOT, "out", "stills", "mixer", "mix1_spectro_sheet.png"))


# ------------------------------------------------------------------ the married file

SYNC_POINTS = [("the rain shot's cut (rain begins on it)", 1761, "cut"), ("the card comes to rest on the paper", 7374, "rest"), ("the keys land on the bonnet (key sound 3)", 10788, "rest")]


def sync(mp4):
    """The muxed file: its streams, its decoded audio against the mix, and three audio onsets against their picture frames."""
    def run(args):
        return subprocess.run(args, capture_output=True).stdout
    probe = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,duration,start_time,sample_rate,channels",
                            "-of", "json", mp4]))
    dec = np.frombuffer(run(["ffmpeg", "-v", "error", "-i", mp4, "-map", "0:a:0", "-f", "f32le", "-ac", "2", "-ar", "48000", "-"]), np.float32).reshape(-1, 2)
    ref, _ = sf.read(os.path.join(OUT, "mix1.wav"), dtype="float32")
    eb = ebur128(mp4)
    rep = dict(file=os.path.relpath(os.path.abspath(mp4), ROOT), streams=probe["streams"], container_seconds=float(probe["format"]["duration"]),
               decoded_audio_samples=len(dec), mix_samples=len(ref), decoded=eb,
               zeros=[dict(t0=z0 / SR, t1=z1 / SR, loudest_dbfs_inside=round(float(db(np.abs(dec[z0 + 2400:z1 - 2400]).max())), 1)) for z0, z1 in ZEROS], lags=[], points=[])
    for t in (73.0, 307.0, 449.0, 600.0):                           # the decoded audio against the mix, sample for sample
        a = int(t * SR)
        x, y = dec[a:a + SR, 0].astype(np.float64), ref[a - 4800:a + SR + 4800, 0].astype(np.float64)
        c = signal.correlate(y, x, mode="valid")
        rep["lags"].append(dict(at=t, decoded_is_late_by_samples=int(4800 - np.argmax(c))))
    hp = signal.butter(4, 3000, btype="high", fs=SR, output="sos")
    for what, f, kind in SYNC_POINTS:
        raw = run(["ffmpeg", "-v", "error", "-i", mp4, "-vf", f"select='between(n\\,{f - 6}\\,{f + 6})',scale=480:270,format=gray", "-vsync", "0", "-f", "rawvideo", "-"])
        fr = np.frombuffer(raw, np.uint8).reshape(-1, 270, 480)[:, 35:235].astype(np.float64)       # the active picture, frames f-6 .. f+6
        d = np.abs(np.diff(fr, axis=0))                               # d[i] is the change into frame f-5+i
        if kind == "cut":
            pic = f - 5 + int(np.argmax(d.mean(axis=(1, 2))))
        else:                                                         # the frame on which the moving thing arrives: the last frame of strong local motion
            bm = d.reshape(len(d), 25, 8, 60, 8).mean(axis=(2, 4)).max(axis=(1, 2))[:8]    # changes into frames f-5 .. f+2
            pic = f - 5 + int(np.flatnonzero(bm > 0.6 * bm.max())[-1])
        t = f / FPS
        a = int((t - 0.2) * SR)
        h = np.abs(signal.sosfilt(hp, dec[a:a + int(0.4 * SR)], axis=0)).max(axis=1)
        blk = db(h[:len(h) // 48 * 48].reshape(-1, 48).max(axis=1))    # 1 ms blocks from t - 200 ms
        base = np.median(blk[40:180])
        on = next(i for i in range(140, len(blk) - 30) if blk[i] > base + 10 and (blk[i:i + 30] > base + 10).sum() >= 3)
        onset = t - 0.2 + on / 1000.0
        rep["points"].append(dict(what=what, event_frame=f, event_s=round(t, 3), picture_frame_found=pic, audio_onset_s=round(onset, 3),
                                  audio_after_picture_ms=round((onset - pic / FPS) * 1000, 1), audio_after_picture_frames=round((onset - pic / FPS) * FPS, 2)))
    json.dump(rep, open(os.path.join(OUT, "draft1_sync.json"), "w"), indent=1)
    v, au = next(s_ for s_ in probe["streams"] if s_["codec_type"] == "video"), next(s_ for s_ in probe["streams"] if s_["codec_type"] == "audio")
    L = ["# The married draft: " + rep["file"] + "\n", "| | Measured |", "|---|---|",
         f"| Container | {rep['container_seconds']:.3f} s |",
         f"| Video | {v['codec_name']} {v['width']} by {v['height']}, {v['r_frame_rate']} fps, {v['nb_frames']} frames, {float(v['duration']):.3f} s, starts {float(v['start_time']):.3f} |",
         f"| Audio | {au['codec_name']} {au['sample_rate']} Hz, {au['channels']} channels, {float(au['duration']):.3f} s, starts {float(au['start_time']):.3f}; decodes to {rep['decoded_audio_samples']} samples (the mix has {rep['mix_samples']}) |",
         f"| Decoded audio | {eb['integrated']:.1f} LUFS integrated, range {eb['lra']:.1f} LU, true peak {eb['true_peak']:.1f} dBTP |",
         "| Decoded audio against the mix | " + ", ".join(f"{l['decoded_is_late_by_samples']} samples at {l['at']:.0f} s" for l in rep["lags"]) + " (decoded later than the mix) |"]
    L += [f"| Zero {z['t0']:.3f} to {z['t1']:.3f}, decoded | loudest sample inside (50 ms in from each edge) {z['loudest_dbfs_inside']} dBFS |" for z in rep["zeros"]]
    L += ["", "| Event | Frame in the event list | Frame found in the picture | Audio onset found, s | Audio after picture |", "|---|---|---|---|---|"]
    L += [f"| {p_['what']} | {p_['event_frame']} ({p_['event_s']} s) | {p_['picture_frame_found']} | {p_['audio_onset_s']} | {p_['audio_after_picture_ms']} ms ({p_['audio_after_picture_frames']} frame) |" for p_ in rep["points"]]
    open(os.path.join(OUT, "draft1_sync.md"), "w").write("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("all", "mix"):
        r = mix()
        print(json.dumps({k: r[k] for k in ("master", "delivery", "zeros", "empty_outside_the_zeros")}, indent=1))
        print(json.dumps(r["mono"], indent=None))
        print(json.dumps(r["shape"], indent=None))
        print(json.dumps({k: v for k, v in r["voice_margin"].items() if k != "sentences"}, indent=None))
    if what in ("all", "plot"):
        plot()
    if what in ("all", "asr"):
        asr()
    if what in ("all", "sheet"):
        sheet()
    if what in ("all", "excerpts"):
        excerpts()
    if what == "sync":
        sync(sys.argv[2])
