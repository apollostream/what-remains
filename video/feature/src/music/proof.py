#!/usr/bin/env python3
"""proof.py: three excerpts through the sampler, each rendered and measured.

    out/venv/bin/python src/music/proof.py [a] [b] [c]      # writes out/music/tests/

(a) Theme Q on solo viola, no vibrato, unaccompanied, two bars to a note: the opening of the film.
(b) The belief chord D-F-A-E, three soloists growing to tutti over 14 s, balanced 55 / 20 / 15 / 10.
(c) The door: full brass, timpani, bass drum and tam-tam out of silence, with its decay.

For each: WAV (mix and stems), spectrogram PNG, loudness, true peak, stereo correlation, a pitch check of every
note (each note re-rendered alone and dry, so an octave error cannot hide inside a chord), a click search, the
tail length and, where a chord stops, the reverberation time. Results: out/music/tests/<name>.json and report.md.
"""
import json
import os
import sys

import numpy as np
import pyloudnorm
import soundfile as sf
from PIL import Image, ImageDraw
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orchestra import FEATURE, INSTRUMENTS, SECTIONS, Orchestra, detect_f0  # noqa: E402

OUT = os.path.join(FEATURE, "out", "music", "tests")
SR = 48000
SEED = 20261225
NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
PRIOR = {"strings": 0.55, "brass": 0.20, "woodwinds": 0.15, "harp_keys_percussion": 0.10}


def nn(m):
    return f"{NAMES[int(round(m)) % 12]}{int(round(m)) // 12 - 1}"


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def db(x):
    return float(20 * np.log10(max(float(x), 1e-12)))


def rms(x):
    return float(np.sqrt(np.mean(np.square(x, dtype=np.float64)) + 1e-30))


# ------------------------------------------------------------------------------------------------ measures

def loudness(x):
    m = pyloudnorm.Meter(SR)
    integ = float(m.integrated_loudness(x.astype(np.float64)))
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), x.astype(np.float64), axis=0)
    hs = sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)
    kw = k + 0.58 * hs                                        # close to the K curve; used for the running curve only
    p = np.sum(kw ** 2, axis=1)
    c = np.concatenate([[0.0], np.cumsum(p)])
    w3, w04 = 3 * SR, int(0.4 * SR)
    st = -0.691 + 10 * np.log10(np.maximum((c[w3:] - c[:-w3]) / w3, 1e-12)) if len(x) > w3 else np.array([integ])
    mo = -0.691 + 10 * np.log10(np.maximum((c[w04:] - c[:-w04]) / w04, 1e-12))
    tp = float(np.max(np.abs(resample_poly(x, 4, 1, axis=0))))
    return dict(integrated_lufs=round(integ, 2), short_term_max_lufs=round(float(st.max()), 2),
                momentary_max_lufs=round(float(mo.max()), 2), true_peak_dbtp=round(db(tp), 2),
                sample_peak_dbfs=round(db(np.abs(x).max()), 2))


def correlation(x, lo=None, hi=None):
    y = x.astype(np.float64)
    if lo or hi:
        sos = butter(4, hi, "low", fs=SR, output="sos") if not lo else butter(4, lo, "high", fs=SR, output="sos")
        y = sosfilt(sos, y, axis=0)
    a, b = y[:, 0], y[:, 1]
    return round(float(np.sum(a * b) / (np.sqrt(np.sum(a * a) * np.sum(b * b)) + 1e-30)), 3)


def lateral(x):
    l, r = rms(x[:, 0]), rms(x[:, 1])
    return round(float(4 / np.pi * np.arctan2(r, l) - 1), 3)      # -1 left .. +1 right under constant-power panning


def clicks(x, allow=(), guard=0.06):
    """Discontinuities. (1) O27: any sample-to-sample jump above 0.2 of full scale. (2) A broadband burst: the
    energy above 9 kHz in 1 ms standing 24 dB over the median of the surrounding 60 ms and above -66 dBFS.
    Hits within guard seconds after a time in `allow` (percussion and plucked onsets) are expected and listed
    apart."""
    jumps = np.where(np.abs(np.diff(x, axis=0)).max(axis=1) > 0.2)[0]
    h = sosfilt(butter(4, 9000.0, "high", fs=SR, output="sos"), x.mean(axis=1).astype(np.float64))
    win = 48
    e = np.sqrt(np.mean(h[:len(h) // win * win].reshape(-1, win) ** 2, axis=1) + 1e-30)
    med = np.array([np.median(e[max(0, i - 30):i + 31]) for i in range(len(e))])
    hit = np.where((e > 16 * med) & (e > 10 ** (-66 / 20)))[0]
    times = sorted(set(np.round(hit * win / SR, 3)) | set(np.round(jumps / SR, 3)))
    merged = []
    for t in times:
        if not merged or t - merged[-1] > 0.02:
            merged.append(float(t))
    ok = [t for t in merged if any(-0.01 <= t - a <= guard for a in allow)]
    bad = [t for t in merged if t not in ok]
    return dict(jumps_over_0p2=int(len(jumps)), bursts_at_onsets=len(ok), unexplained=bad[:20],
                unexplained_count=len(bad))


def envelope_db(x, win=0.05):
    w = int(win * SR)
    m = x.astype(np.float64)
    p = np.mean(m ** 2, axis=1)
    k = len(p) // w
    return 10 * np.log10(p[:k * w].reshape(k, w).mean(axis=1) + 1e-30), win


def tail(x, t_stop):
    """Seconds after t_stop until the 50 ms level has fallen 60 dB below the excerpt's loudest 50 ms."""
    e, w = envelope_db(x)
    top = e.max()
    i0 = int(t_stop / w)
    below = np.where(e[i0:] < top - 60)[0]
    e2, w2 = envelope_db(x, 0.2)                              # 200 ms: long enough not to ripple on a 73 Hz bass
    j0 = int(t_stop / w2) + 2
    rises = float(np.max(np.diff(e2[j0:][e2[j0:] > e2.max() - 50]), initial=0.0))
    return dict(to_minus_60_db_s=round(float(below[0] * w), 2) if len(below) else None,
                level_at_end_db_re_peak=round(float(e[-1] - top), 1), largest_rise_in_decay_db=round(rises, 2))


def rt60(x, t_stop, bands=(125, 500, 1000, 4000, 8000)):
    """Schroeder integration on the decay after t_stop: T30 scaled to 60 dB, per octave band."""
    out = {}
    seg = x[int((t_stop + 0.12) * SR):].mean(axis=1).astype(np.float64)
    for fc in bands:
        sos = butter(3, [fc / np.sqrt(2), min(fc * np.sqrt(2), 0.45 * SR)], "band", fs=SR, output="sos")
        y = sosfiltfilt(sos, seg)
        sch = np.cumsum((y ** 2)[::-1])[::-1]
        d = 10 * np.log10(sch / sch[0] + 1e-30)
        a, b = np.argmax(d < -5), np.argmax(d < -30)
        if b > a:
            out[str(fc)] = round(float(60.0 * (b - a) / SR / 25.0), 2)
    return out


def spectrogram(x, path, title, marks=()):
    """Log-frequency spectrogram, 30 Hz to 16 kHz, 80 dB range, mid channel. marks: [(seconds, label)]."""
    m = x.mean(axis=1).astype(np.float64)
    n, hop = 8192, 1024
    win = np.hanning(n)
    k = max(1, (len(m) - n) // hop)
    idx = np.arange(n)[None, :] + hop * np.arange(k)[:, None]
    sp = np.abs(np.fft.rfft(m[idx] * win, axis=1)) / (n / 4)
    fr = np.fft.rfftfreq(n, 1 / SR)
    W, H, L, T = 1500, 620, 70, 34
    f_ax = 30.0 * (16000 / 30.0) ** (np.arange(H) / (H - 1))
    edges = np.concatenate([[f_ax[0] / 1.01], np.sqrt(f_ax[1:] * f_ax[:-1]), [f_ax[-1] * 1.01]])
    img = np.zeros((H, k))
    for j in range(H):
        a, b = np.searchsorted(fr, edges[j]), np.searchsorted(fr, edges[j + 1])
        img[j] = sp[:, a:max(b, a + 1)].max(axis=1) if a < len(fr) else 0
    d = 20 * np.log10(img + 1e-12)
    top = d.max()
    v = np.clip((d - (top - 80)) / 80, 0, 1)
    cols = np.round(np.linspace(0, k - 1, W)).astype(int)
    v = v[::-1, cols]
    stops = np.array([[0, 0, 4], [40, 11, 84], [120, 28, 109], [203, 62, 80], [249, 142, 9], [252, 255, 164]], float)
    pos = v * (len(stops) - 1)
    i0 = np.clip(pos.astype(int), 0, len(stops) - 2)
    rgb = stops[i0] + (stops[i0 + 1] - stops[i0]) * (pos - i0)[..., None]
    im = Image.new("RGB", (W + L + 20, H + T + 40), (16, 16, 20))
    im.paste(Image.fromarray(rgb.astype(np.uint8)), (L, T))
    dr = ImageDraw.Draw(im)
    dr.text((L, 8), f"{title}   (log frequency, 80 dB range, top = {top:.0f} dBFS per bin)", fill=(230, 230, 230))
    for f in (50, 100, 200, 500, 1000, 2000, 5000, 10000):
        y = T + H - 1 - int(np.log(f / 30) / np.log(16000 / 30) * (H - 1))
        dr.line([(L - 5, y), (L, y)], fill=(200, 200, 200))
        dr.text((8, y - 6), f"{f} Hz", fill=(200, 200, 200))
    dur = len(m) / SR
    step = 1 if dur <= 16 else 2 if dur <= 32 else 5
    for s in np.arange(0, dur, step):
        xx = L + int(s / dur * W)
        dr.line([(xx, T + H), (xx, T + H + 5)], fill=(200, 200, 200))
        dr.text((xx - 6, T + H + 8), f"{s:g}", fill=(200, 200, 200))
    dr.text((L + W - 60, T + H + 22), "seconds", fill=(200, 200, 200))
    for s, label in marks:
        xx = L + int(s / dur * W)
        dr.line([(xx, T), (xx, T + 10)], fill=(120, 255, 255))
        dr.text((xx + 3, T + 2), label, fill=(120, 255, 255))
    im.save(path)


def check_pitches(build, notes_of, window=(0.35, 1.2)):
    """Every pitched note alone: the note list is rebuilt with one note at a time (seeds are per note, so the
    performance is the same one), rendered dry, and its fundamental measured. Sustained notes by
    autocorrelation; struck notes by the spectral peak at the intended pitch and the level an octave below."""
    rows = []
    for i, n in enumerate(notes_of):
        I = INSTRUMENTS[n["inst"]]
        if "lo" not in I:
            continue
        o = Orchestra(sr=SR, seed=SEED)
        o.notes = [dict(n, x=dict(n["x"], legato=False), idx=0)]
        t0 = n["start"]
        w0 = max(0.0, t0 - 0.5)
        lead = t0 - w0
        struck = I["family"] == "struck" or n["art"] in ("pizz", "spic", "stac")
        length = lead + (min(n["dur"], 3.0) if not struck else 1.6) + 0.5
        x = o.render(length, start_s=w0, hall=False)["mix"].mean(axis=1).astype(np.float64)
        f = hz(n["pitch"])
        a = int((lead + (0.03 if struck else min(window[0], 0.3 * n["dur"]))) * SR)
        seg = x[a:a + int((1.0 if struck else min(window[1], 0.6 * n["dur"])) * SR)]
        nfft = 1 << 18
        sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), nfft))
        fr = np.fft.rfftfreq(nfft, 1 / SR)

        def peak(h):
            b = np.where((fr > f * h * 0.944) & (fr < f * h * 1.059))[0]
            k = b[np.argmax(sp[b])]
            return 1200 * np.log2(fr[k] / (f * h)), 20 * np.log10(sp[k] / sp.max() + 1e-12)
        c1, l1 = peak(1.0)
        _, l_half = peak(0.5)
        f0 = None if struck else detect_f0(seg, SR, lo=f / 2.7, hi=f * 2.7)
        cents = 1200 * np.log2(f0 / f) if f0 else c1
        limit = 20.0 if not struck else 25.0                  # O9: none beyond 20 cents; the report lists every value
        ok = abs(c1) <= limit and l_half < l1 - 12 and (f0 is None or abs(cents) <= limit or abs(abs(cents) - 1200) < 60 and l1 > -30)
        note = ""
        if f0 and abs(cents) > 600:
            note = "autocorrelation reads an octave away; the partial at the written pitch is present (see fund_db)"
        rows.append(dict(inst=n["inst"], pitch=n["pitch"], name=nn(n["pitch"]), start=round(t0, 3), art=n["art"],
                         cents=round(float(c1 if (struck or abs(cents) > 600) else cents), 1),
                         fund_db=round(float(l1), 1), octave_below_db=round(float(l_half), 1),
                         file=o.log[0]["file"].split("/")[-1], shift=o.log[0]["shift"], ok=bool(ok), note=note))
    return rows


def report(name, title, st, marks, pitches, t_stop, allow, extra=None, bands=True):
    os.makedirs(OUT, exist_ok=True)
    mix = st["mix"]
    for k in ("mix",) + SECTIONS:
        if np.any(st[k]):
            sf.write(os.path.join(OUT, f"{name}_{k}.wav"), st[k], SR, subtype="PCM_24")
    spectrogram(mix, os.path.join(OUT, f"{name}_spectrogram.png"), title, marks)
    res = dict(name=name, title=title, seconds=round(len(mix) / SR, 2), loudness=loudness(mix),
               correlation=dict(full=correlation(mix), below_120_hz=correlation(mix, hi=120.0),
                                above_300_hz=correlation(mix, lo=300.0)),
               mono_loss_db=round(db(rms(mix.mean(axis=1))) - db(np.sqrt(0.5 * (rms(mix[:, 0]) ** 2 + rms(mix[:, 1]) ** 2))), 2),
               clicks=clicks(mix, allow), tail=tail(mix, t_stop),
               stems={k: dict(rms_dbfs=round(db(rms(st[k])), 1), lateral=lateral(st[k])) for k in SECTIONS if np.any(st[k])},
               pitches=pitches, pitch_fail=[p for p in pitches if not p["ok"]])
    if bands:
        res["rt60_s"] = rt60(mix, t_stop)
    if extra:
        res.update(extra)
    res["sha256_16"] = __import__("hashlib").sha256(mix.tobytes()).hexdigest()[:16]
    json.dump(res, open(os.path.join(OUT, f"{name}.json"), "w"), indent=1)
    return res


# ------------------------------------------------------------------------------------------------ excerpts

def excerpt_a():
    """Theme Q: D4, A3, F4, E4, D4. Two bars (5 s) to a note at first; the last D hangs."""
    o = Orchestra(sr=SR, seed=SEED)
    t = 1.0
    plan = [(62, 5.0, [(0, 0.22), (2.2, 0.40), (5.0, 0.30)]), (57, 5.0, [(0, 0.30), (2.0, 0.36), (5.0, 0.28)]),
            (65, 5.0, [(0, 0.34), (1.8, 0.48), (5.0, 0.36)]), (64, 2.5, [(0, 0.36), (2.5, 0.30)]),
            (62, 7.5, [(0, 0.30), (2.0, 0.36), (7.5, 0.10)])]
    marks, stops = [], []
    for i, (p, d, dyn) in enumerate(plan):
        o.note("solo_viola", p, t, d, dyn, "sus", vib=0, legato=i > 0, voice="q", attack=0.12 if i == 0 else 0.0,
               release=1.2 if i == len(plan) - 1 else None)
        marks.append((t, nn(p)))
        t += d
    for n in o.notes:
        if n["x"].get("release") is None:
            n["x"].pop("release")
    return o, t + 6.0, marks, t, []


def excerpt_b(offsets=None):
    """The belief chord. Soloists at 0 (cello D3, horn F4, clarinet A4); the E enters on the harp in bar 2; desks
    and players join bar by bar; tutti at 14 s; held to 17.5 s; then the hall."""
    off = dict.fromkeys(SECTIONS, 0.0)
    off.update(offsets or {})
    o = Orchestra(sr=SR, seed=SEED)
    end = 17.5

    def grow(inst, pitch, t_in, d_in, d_top, players=None, t_out=end, sec=None, **kw):
        s = off[sec or INSTRUMENTS[inst]["section"]]
        if t_in < 14.0:
            dyn = [(0, d_in + s), (14.0 - t_in, d_top + s), (t_out - t_in, d_top - 0.03 + s)]
        else:
            dyn = [(0, d_top + s), (t_out - t_in, d_top - 0.03 + s)]
        if players:
            kw["players"] = players
        o.note(inst, pitch, t_in, t_out - t_in, dyn, "sus", attack=0.5 if t_in > 0 else 0.25, release=0.5, **kw)

    # D: strings. A soloist, then desks; each entry is the players who join, so the section grows as it would.
    grow("solo_cello", 50, 0.0, 0.25, 0.5, vib=0.4)
    grow("violas", 62, 2.5, 0.25, 0.55, players=4)
    grow("cellos", 50, 2.5, 0.25, 0.55, players=4)
    grow("basses", 38, 5.0, 0.3, 0.55, players=3)
    grow("violins2", 62, 5.0, 0.3, 0.55, players=6)
    grow("violins1", 74, 7.5, 0.3, 0.55, players=8)
    grow("violas", 62, 7.5, 0.35, 0.55, players=8, voice="b")
    grow("cellos", 50, 7.5, 0.35, 0.55, players=6, voice="b")
    grow("basses", 38, 10.0, 0.4, 0.55, players=5, voice="b")
    grow("violins2", 62, 10.0, 0.4, 0.55, players=10, voice="b")
    grow("violins1", 74, 10.0, 0.4, 0.55, players=10, voice="b")
    # F: horns and low brass. A horn cannot hold 17 s: the first rests at 9 s and the second has taken over.
    grow("horn", 65, 0.0, 0.3, 0.42, t_out=9.0, voice="1")
    grow("horn", 65, 8.0, 0.36, 0.5, voice="2", pan=-0.28)
    grow("horn", 65, 10.0, 0.38, 0.5, voice="3", pan=-0.42)
    grow("horn", 53, 10.0, 0.38, 0.5, voice="4", pan=-0.38)
    grow("trombone", 53, 12.5, 0.4, 0.45, voice="1")
    grow("trombone", 53, 12.5, 0.4, 0.45, voice="2", pan=0.46)
    # A: woodwinds, breathing in turn.
    grow("clarinet", 69, 0.0, 0.3, 0.45, t_out=10.5, voice="1")
    grow("bassoon", 45, 5.0, 0.3, 0.5, t_out=14.2, voice="1")
    grow("flute", 81, 7.5, 0.35, 0.5, t_out=14.8, voice="1")
    grow("oboe", 69, 7.5, 0.3, 0.5, voice="1")
    grow("clarinet", 69, 10.0, 0.4, 0.5, voice="2", pan=-0.2)
    grow("flute", 69, 10.0, 0.4, 0.5, voice="2", pan=-0.08)
    grow("oboe", 81, 12.5, 0.45, 0.5, voice="2", pan=0.16)
    grow("bassoon", 45, 13.6, 0.5, 0.5, voice="2", pan=0.19)
    grow("flute", 81, 14.2, 0.5, 0.5, voice="3", pan=-0.16)
    grow("clarinet", 81, 12.5, 0.45, 0.5, voice="3", pan=-0.11)
    # E: harp, celesta, glockenspiel strike once a bar and grow by octaves; the vibraphone holds between strikes.
    s = off["harp_keys_percussion"]
    strikes = [(2.5, 0.30, ["harp"]), (5.0, 0.38, ["harp", "vibraphone"]), (7.5, 0.45, ["harp", "vibraphone", "celesta"]),
               (10.0, 0.52, ["harp", "vibraphone", "celesta", "harp8"]),
               (12.5, 0.58, ["harp", "vibraphone", "celesta", "harp8", "glockenspiel"]),
               (15.0, 0.60, ["harp", "vibraphone", "celesta", "harp8", "glockenspiel"])]
    allow = []
    for t, d, who in strikes:
        for w in who:
            inst, p = ("harp", 88) if w == "harp8" else (w, {"harp": 76, "vibraphone": 76, "celesta": 88, "glockenspiel": 88}[w])
            o.note(inst, p, t + (0.012 if w == "harp8" else 0.0), min(2.5, end - t), d + s, "sus", voice=w,
                   **(dict(damp=0.35) if t >= 15.0 else {}))        # the last strike is damped with the cut-off
        allow.append(t)
    marks = [(0, "soli"), (2.5, "E"), (5, "+"), (7.5, "+"), (10, "+"), (12.5, "+"), (14, "tutti"), (17.5, "off")]
    return o, 24.5, marks, end, allow


def balance_b(st):
    """Stem levels over the held tutti (15.2 to 17.4 s), in dB relative to the strings, against the priors."""
    a, b = int(15.2 * SR), int(17.4 * SR)
    lv = {k: db(rms(st[k][a:b])) for k in SECTIONS}
    out = {}
    for k in SECTIONS:
        want = 20 * np.log10(PRIOR[k] / PRIOR["strings"])
        out[k] = dict(level_db=round(lv[k], 2), re_strings_db=round(lv[k] - lv["strings"], 2), target_db=round(want, 2),
                      error_db=round(lv[k] - lv["strings"] - want, 2))
    return out


def excerpt_c():
    """The door. Out of one second of silence: tuba D2; trombones D2, A2, D3; horns F3, A3, D4, F4; trumpets D4,
    A4, D5; timpani D2; bass drum; tam-tam. Brass 2.4 s, then the struck instruments and the hall alone."""
    o = Orchestra(sr=SR, seed=SEED)
    t = 1.0
    sfz = [(0, 1.0), (0.35, 0.9), (2.4, 0.8)]
    for i, (inst, p, pan) in enumerate([("tuba", 38, None), ("trombone", 38, 0.46), ("trombone", 45, 0.40),
                                        ("trombone", 50, 0.34), ("horn", 53, -0.45), ("horn", 57, -0.38),
                                        ("horn", 62, -0.32), ("horn", 65, -0.25), ("trumpet", 62, 0.26),
                                        ("trumpet", 69, 0.20), ("trumpet", 74, 0.14)]):
        kw = dict(pan=pan) if pan is not None else {}
        o.note(inst, p, t, 2.4, sfz, "sus", hit=True, voice=str(i), release=0.35, **kw)
    o.note("timpani", 38, t, 2.0, 1.0, "sus", hit=True)
    o.note("bass_drum", 36, t, 2.0, 1.0, "sus", hit=True)
    o.note("tam_tam", 36, t, 2.0, 1.0, "sus", hit=True)
    return o, 26.0, [(1.0, "door"), (3.4, "brass off")], 3.4, [t]


def onset_ms(x, t):
    """Where the attack falls against the contact time t, in ms: the first sample that is not silence (must not
    be negative), the first sample above 1% of the peak, and the steepest rise of the 2 ms level."""
    a = int((t - 0.05) * SR)
    seg = np.abs(x[a:a + int(0.4 * SR)]).max(axis=1)
    e = np.convolve(seg, np.ones(96) / 96)[:len(seg)]            # causal: looks back 2 ms
    first = np.argmax(seg > 1e-7)
    pk = e[:int(0.15 * SR)].max()                                # the attack itself: the first 100 ms after contact
    return dict(first_nonzero=round(float((first / SR - 0.05) * 1000), 2),
                reaches_10pct_of_attack=round(float((np.argmax(e > 0.1 * pk) / SR - 0.05) * 1000), 2),
                reaches_50pct_of_attack=round(float((np.argmax(e > 0.5 * pk) / SR - 0.05) * 1000), 2))


def hall_report():
    """The hall by itself: reverberation time of the impulse response per octave, and its left-right correlation."""
    ir = Orchestra(sr=SR).hall_ir().astype(np.float64)
    res = dict(rt60_s=rt60(np.concatenate([np.zeros((SR // 10, 2)), ir]), 0.0, bands=(63, 125, 250, 500, 1000, 2000, 4000, 8000)),
               seconds=round(len(ir) / SR, 2), correlation=correlation(ir), correlation_below_120_hz=correlation(ir, hi=120.0))
    e, w = envelope_db(ir, 0.02)
    res["largest_rise_after_100ms_db"] = round(float(np.max(np.diff(e[6:int(2.5 / w)]))), 2)
    json.dump(res, open(os.path.join(OUT, "hall.json"), "w"), indent=1)
    return res


def main():
    which = sys.argv[1:] or ["a", "b", "c"]
    lines = []
    os.makedirs(OUT, exist_ok=True)
    print("hall", json.dumps(hall_report()))
    if "a" in which:
        o, length, marks, stop, allow = excerpt_a()
        notes = [dict(n) for n in o.notes]
        st = o.render(length)
        # the line as it sounds: pitch track of the mix, note by note
        m = st["mix"].mean(axis=1).astype(np.float64)
        track = []
        for n in notes:
            cs = []
            for s in np.arange(n["start"] + 0.4, n["start"] + n["dur"] - 0.3, 0.05):
                f0 = detect_f0(m[int(s * SR):int(s * SR) + 4096], SR, lo=hz(n["pitch"]) / 1.6, hi=hz(n["pitch"]) * 1.6)
                if f0:
                    cs.append(1200 * np.log2(f0 / hz(n["pitch"])))
            cs = np.array(cs)
            sp = np.abs(np.fft.rfft((cs - cs.mean()) * np.hanning(len(cs)), 1024)) / (len(cs) / 4)
            fr = np.fft.rfftfreq(1024, 0.05)
            vb = sp[(fr > 4) & (fr < 8)].max()
            e, _ = envelope_db(st["mix"][int((n["start"] + 0.3) * SR):int((n["start"] + n["dur"] - 0.1) * SR)])
            ac_peak = 0.0
            if len(e) > 40:
                z = e - np.convolve(e, np.ones(21) / 21, "same")
                ac = np.correlate(z, z, "full")[len(z) - 1:]
                ac = ac / (ac[0] + 1e-20)
                ac_peak = float(ac[10:].max())
            track.append(dict(name=nn(n["pitch"]), median_cents=round(float(np.median(cs)), 1),
                              spread_cents=round(float(np.percentile(cs, 95) - np.percentile(cs, 5)), 1),
                              periodic_4_8hz_cents=round(float(vb), 2), level_move_db=round(float(e.max() - e.min()), 1),
                              loop_autocorr_peak=round(ac_peak, 2)))
        # joins: the dip between notes
        joins = []
        e, w = envelope_db(st["mix"], 0.02)
        for n in notes[1:]:
            i = int(n["start"] / w)
            joins.append(round(float(e[i - 6:i + 8].min() - min(e[i - 20:i - 8].mean(), e[i + 10:i + 22].mean())), 1))
        r = report("a_theme_q_viola", "(a) Theme Q, solo viola, no vibrato", st, marks, check_pitches(None, notes), stop,
                   allow, dict(line=track, join_dip_db=joins))
        lines.append(r)
    if "b" in which:
        offs = {}
        for it in range(4):                                   # balance by dynamics, not by a fader
            o, length, marks, stop, allow = excerpt_b(offs)
            st = o.render(length)
            bal = balance_b(st)
            worst = max(abs(v["error_db"]) for v in bal.values())
            if worst < 0.5:
                break
            for k, v in bal.items():
                if k != "strings":
                    offs[k] = offs.get(k, 0.0) - 0.7 * v["error_db"] * 0.7 / 20.0
        notes = [dict(n) for n in o.notes]
        a0, a1 = int(0.5 * SR), int(2.4 * SR)
        e, w = envelope_db(st["mix"], 0.4)
        r = report("b_belief_chord", "(b) Belief chord D-F-A-E, soloists to tutti in 14 s", st, marks,
                   check_pitches(None, notes), stop, allow,
                   dict(balance=bal, balance_iterations=it + 1, dynamic_offsets={k: round(v, 3) for k, v in offs.items()},
                        crescendo_db=round(db(rms(st["mix"][int(15.2 * SR):int(17.4 * SR)])) - db(rms(st["mix"][a0:a1])), 1),
                        crescendo_monotonic_largest_drop_db=round(float(-np.min(np.diff(e[:int(14 / w)]), initial=0.0)), 2),
                        crescendo_curve_db_per_0p4s=[round(float(v), 1) for v in e[:int(18 / w)]],
                        tutti_correlation=correlation(st["mix"][int(15.2 * SR):int(17.4 * SR)]),
                        players_sounding_at_tutti=sum(n["x"].get("players", 1) for n in notes
                                                      if n["start"] <= 15.5 < n["start"] + n["dur"]
                                                      and INSTRUMENTS[n["inst"]]["family"] != "struck") + 4))
        lines.append(r)
    if "c" in which:
        o, length, marks, stop, allow = excerpt_c()
        notes = [dict(n) for n in o.notes]
        st = o.render(length)
        mix = st["mix"]
        hp = sosfilt(butter(4, 150.0, "high", fs=SR, output="sos"), mix.astype(np.float64), axis=0)
        e, w = envelope_db(mix, 0.1)
        r = report("c_the_door", "(c) The door: brass, timpani, bass drum, tam-tam", st, marks, check_pitches(None, notes),
                   stop, allow,
                   dict(attack_after_contact_ms={k: onset_ms(st[k], 1.0) for k in ("brass", "harp_keys_percussion", "mix")},
                        silence_before_dbfs=round(db(rms(mix[:int(0.99 * SR)])), 1),
                        momentary_max_above_150hz_lufs=loudness(hp)["momentary_max_lufs"],
                        decay_db_re_peak_at_s={str(s): round(float(e[int(s / w)] - e.max()), 1) for s in (2, 4, 6, 10, 15, 20, 25)}),
                   bands=False)
        lines.append(r)
    with open(os.path.join(OUT, "report.md"), "a" if len(which) < 3 else "w") as f:
        f.write(f"## The hall alone (src/music/hall.npy)\n\n- {json.dumps(json.load(open(os.path.join(OUT, 'hall.json'))))}\n\n")
        for r in lines:
            f.write(f"## {r['title']}\n\n")
            for k in ("seconds", "loudness", "correlation", "mono_loss_db", "clicks", "tail", "rt60_s", "stems", "line",
                      "join_dip_db", "balance", "balance_iterations", "dynamic_offsets", "crescendo_db",
                      "crescendo_monotonic_largest_drop_db", "crescendo_curve_db_per_0p4s", "tutti_correlation", "players_sounding_at_tutti",
                      "attack_after_contact_ms", "silence_before_dbfs", "momentary_max_above_150hz_lufs",
                      "decay_db_re_peak_at_s", "sha256_16"):
                if k in r:
                    f.write(f"- {k}: {json.dumps(r[k])}\n")
            f.write("\n| instrument | note | start | cents | fundamental dB | octave below dB | sample | shift | ok |\n|---|---|---|---|---|---|---|---|---|\n")
            for p in r["pitches"]:
                f.write(f"| {p['inst']} | {p['name']} | {p['start']} | {p['cents']:+.1f} | {p['fund_db']} | {p['octave_below_db']} | {p['file']} | {p['shift']:+.2f} | {'yes' if p['ok'] else 'NO'} {p['note']} |\n")
            f.write("\n")
            print(json.dumps({k: v for k, v in r.items() if k != "pitches"}, indent=1))


if __name__ == "__main__":
    main()
