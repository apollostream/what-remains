#!/usr/bin/env python3
"""orchestra.py: the film's orchestra, a deterministic sampler. Read SAMPLER.md for how to write for it.

    from orchestra import Orchestra
    orch = Orchestra(sr=48000, seed=7)
    orch.note("solo_viola", 62, 0.0, 5.0, 0.35, "sus", vib=0)
    stems = orch.render(12.0)       # {"strings", "brass", "woodwinds", "harp_keys_percussion", "mix", "hall"}

Notes are stored and performed at render time, so a note can know its neighbours (legato) and a change to one
note changes nothing else. Every random value comes from a generator seeded by (seed, instrument, voice, start,
pitch). Samples: out/samples (VSCO-2 CE, VCSL, Salamander, University of Iowa; Sonatina only with sso=True).
Pitch 69 is A 440. Pitches are sounding pitch; C4 = 60.
"""
import hashlib
import json
import os
import re

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, oaconvolve, resample_poly, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
FEATURE = os.path.dirname(os.path.dirname(HERE))
SAMPLES = os.path.join(FEATURE, "out", "samples")
CACHE = os.path.join(FEATURE, "out", "music", "cache")
HALL_PATH = os.path.join(HERE, "hall.npy")
SECTIONS = ("strings", "brass", "woodwinds", "harp_keys_percussion")
MASTER_DB = -12.0          # so that the film's loudest stroke (the door, fff) peaks near -6 dBFS in the float stems
DYN = {"ppp": 0.1, "pp": 0.2, "p": 0.35, "mp": 0.5, "mf": 0.6, "f": 0.75, "ff": 0.9, "fff": 1.0}

# ------------------------------------------------------------------------------------------------ registry

NOTE = re.compile(r"(?<![A-Za-z])([A-Ga-g])(#|b(?=-?\d))?(-?\d)(?!\d)")
SEMI = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}
WORDS = {"pp": 1, "p": 2, "mp": 3, "mf": 4, "f": 5, "ff": 6, "fff": 7, "soft": 2, "medium": 4, "loud": 6}
# Principal tones of the five VSCO timpani, found by fitting the partial series 1 : 1.5 : 2 : 2.5 to hit spectra
# (the strongest partial is usually the fifth above, which is why naive detection reads them wrong).
TIMP_HZ = {1: 90.0, 2: 122.1, 3: 143.0, 4: 169.6, 5: 191.8}


def named_midi(stem):
    hits = NOTE.findall(stem)
    if not hits:
        return None
    letter, acc, octv = hits[-1]
    m = SEMI[letter.lower()] + 12 * (int(octv) + 1)
    return m + 1 if acc == "#" else m - 1 if (acc == "b" and letter.isupper()) else m


def layer_key(stem):
    m = re.search(r"_v(\d+)", stem) or re.search(r"[0-9]v(\d+)$", stem)
    if m:
        return int(m.group(1))
    for t in re.split(r"[_.\- ]", stem):
        if t in WORDS:
            return WORDS[t]
    return 0


def detect_f0(x, sr, lo=24.0, hi=4500.0):
    """Fundamental of a steady tone by autocorrelation (as out/samples/tools/measure.py); Hz or None."""
    n = min(len(x), 1 << 15)
    if n < 2048:
        return None
    x = x[:n] - np.mean(x[:n])
    if np.max(np.abs(x)) < 1e-5:
        return None
    spec = np.fft.rfft(x * np.hanning(n), 2 * n)
    ac = np.fft.irfft(np.abs(spec) ** 2)[:n]
    ac /= ac[0] + 1e-20
    ac /= np.maximum(1e-6, 1 - np.arange(n) / n)
    a, b = max(2, int(sr / hi)), min(int(sr / lo), n // 2)
    seg = ac[a:b]
    if len(seg) < 3 or seg.max() < 0.3:
        return None
    idx = np.where((seg[1:-1] > seg[:-2]) & (seg[1:-1] >= seg[2:]) & (seg[1:-1] > 0.9 * seg.max()))[0]
    if len(idx) == 0:
        return None
    k = idx[0] + 1 + a
    p, q, r = ac[k - 1], ac[k], ac[k + 1]
    return sr / (k + 0.5 * (p - r) / (p - 2 * q + r + 1e-20))


def measure_file(path):
    """What the sampler needs to know about one file. Deterministic."""
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    if x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    x = x[:, :2]
    n = len(x)
    hop = int(0.01 * sr)
    raw = x.mean(axis=1)
    a = np.abs(raw)
    on = int(np.argmax(a > 0.1 * a.max())) if n else 0
    env = np.sqrt(np.convolve(raw.astype(np.float64) ** 2, np.ones(2 * hop) / (2 * hop), "same")[::hop] + 1e-20)
    k_on = on // hop
    body = env[k_on + 20:] if len(env) > k_on + 40 else env[k_on:]
    live = body[body > 0.25 * body.max()] if len(body) else np.array([1e-6])
    steady = float(np.median(live))
    above = np.where(env > 0.5 * steady)[0]
    end = int(above[-1] * hop) if len(above) else n
    full = np.where(env[k_on:] > 0.8 * steady)[0]
    t_full = (k_on + (int(full[0]) if len(full) else 0)) * hop / sr          # when the note has spoken
    # the part that is mostly played: from where the note has spoken, for about two seconds
    s0 = int(t_full * sr) + int(0.1 * sr)
    s1 = min(s0 + int(2.2 * sr), end - int(0.2 * sr))
    if s1 - s0 < 2048:
        s0, s1 = on, max(end, min(n, on + int(0.4 * sr)))
    rl = float(np.sqrt(np.mean(x[s0:s1, 0].astype(np.float64) ** 2)) + 1e-12)
    rr = float(np.sqrt(np.mean(x[s0:s1, 1].astype(np.float64) ** 2)) + 1e-12)
    g = np.sqrt(rl * rr)
    # The instrument is ONE microphone (the louder channel), not the sum of the two: the sum of a spaced pair is
    # comb-filtered and, in some files (VSCO flute, tuba, several piano notes), nearly cancels. The side keeps
    # the recorded width and is added back around the panned instrument.
    ch = 0 if rl >= rr else 1
    m = x[:, ch] * (g / (rl, rr)[ch])
    sd = 0.5 * (x[:, 0] * (g / rl) - x[:, 1] * (g / rr))
    rms = float(np.sqrt(np.mean(m[s0:s1].astype(np.float64) ** 2)) + 1e-12)
    proj = float(np.mean(sd[s0:s1].astype(np.float64) * m[s0:s1]) / rms ** 2)   # the side is made orthogonal to the
    sd = sd - proj * m                                                        # instrument, so it widens without leaning
    sm = float(np.sqrt(np.mean(sd[s0:s1].astype(np.float64) ** 2)) / rms)
    win = int(0.4 * sr)
    if n > win:
        c = np.concatenate([[0.0], np.cumsum(m.astype(np.float64) ** 2)])
        pk = float(np.sqrt(np.max(c[win:] - c[:-win]) / win))
    else:
        pk = float(np.sqrt(np.mean(m.astype(np.float64) ** 2)) + 1e-12)
    # the pitch where notes are mostly played: the first two seconds after the attack has settled
    fs = [detect_f0(m[on + int(min(q * sr, 0.6 * (end - on))):][:1 << 15].astype(np.float64), sr) for q in (0.35, 0.9, 1.6)]
    fs = sorted(f for f in fs if f)
    f0 = fs[len(fs) // 2] if fs else None
    seg = m[s0:s1].astype(np.float64)
    sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2 if len(seg) > 64 else np.ones(4)
    fr = np.fft.rfftfreq(max(len(seg), 6), 1 / sr)[:len(sp)]
    hf = float(10 * np.log10((np.sum(sp[fr > 3000]) + 1e-30) / (np.sum(sp) + 1e-30)))   # brightness: share above 3 kHz
    return {"sr": sr, "n": n, "t_on": on / sr, "t_end": end / sr, "rms": rms, "pk": pk, "f0": f0,
            "bal": [rl, rr], "hf": hf, "t_full": t_full, "sm": sm, "ch": ch, "proj": proj}


def peak_cents(path, t_on, f, span=90.0):
    """Tuning of a struck or plucked note: the spectral peak within span cents of f, in cents from f, or None
    when no clear partial is there. Autocorrelation is unreliable for bells, bars, drums and high piano."""
    x, sr = sf.read(path, dtype="float64", always_2d=True)
    m = x.mean(axis=1)
    a = int((t_on + 0.04) * sr)
    seg = m[a:a + int(0.9 * sr)]
    if len(seg) < 2048:
        return None
    n = 1 << 18
    sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n))
    fr = np.fft.rfftfreq(n, 1 / sr)
    band = np.where((fr > f * 2 ** (-span / 1200)) & (fr < f * 2 ** (span / 1200)))[0]
    wide = (fr > 0.4 * f) & (fr < 2.6 * f)
    k = band[np.argmax(sp[band])]
    if k in (band[0], band[-1]) or sp[k] < 0.03 * sp[wide].max():
        return None
    p, q, r = np.log(sp[k - 1] + 1e-30), np.log(sp[k] + 1e-30), np.log(sp[k + 1] + 1e-30)
    fk = (k + 0.5 * (p - r) / (p - 2 * q + r)) * sr / n
    return float(1200 * np.log2(fk / f))


def S(folder, rx=None, off=0, nat=None, dry=False, kind="sus", trust=150.0, sso=False, fb=False):
    """One source folder. off: semitones added to the pitch a file name claims (the VSCO octave trap).
    nat: natural dynamic (0..1) of each layer, soft to loud. kind: sus (loopable), ring (decays), short, unp."""
    return dict(folder=folder, rx=rx, off=off, nat=nat, dry=dry, kind=kind, trust=trust, sso=sso, fb=fb)


V = "vsco2-ce/"
_STR = dict(family="strings", section="strings", rng=20, solo=False, desks=3, maxshift=3, csd=5, tsd=12,
            rel=0.22, width=0.4)
_WW = dict(family="winds", section="woodwinds", rng=16, solo=True, desks=1, maxshift=3, csd=3, tsd=8, rel=0.12,
           width=0.2)
_BR = dict(family="brass", section="brass", rng=26, solo=True, desks=1, maxshift=3, csd=3, tsd=8, rel=0.14,
           width=0.25)
_HK = dict(family="struck", section="harp_keys_percussion", rng=20, solo=True, desks=1, maxshift=3, csd=0,
           tsd=4, rel=0.25, width=0.3)


def _strings(seat, lo, hi, ref, name, pz="pizz", sp="spic", solo_fb=True, **kw):
    arts = {"sus": [S(V + f"Strings/{name}/sus" + ("Vib" if "Violin" in name else "vib"), off=12)],
            "trem": [S(V + f"Strings/{name}/" + ("Trem" if "Violin" in name else "trem"), off=12)],
            "pizz": [S(V + f"Strings/{name}/{pz}", off=12, kind="short")],
            "spic": [S(V + f"Strings/{name}/{sp}", off=12, kind="short")]}
    if solo_fb:                                     # above the section's top sample: the solo violin, layered
        arts["sus"].append(S(V + "Strings/Solo Violin/Arco Vib", nat=[0.4, 0.8], fb=True))
        arts["trem"].append(S(V + "Strings/Solo Violin/Trem", off=12, fb=True))
        arts["pizz"].append(S(V + "Strings/Solo Violin/Pizz", kind="short", nat=[0.4, 0.8], fb=True))
        arts["spic"].append(S(V + "Strings/Solo Violin/spic", off=12, kind="short", fb=True))
    return dict(_STR, seat=seat, lo=lo, hi=hi, ref=ref, arts=arts, **kw)


INSTRUMENTS = {
    # ---- strings. ref is the level in dBFS RMS of the whole section (before panning) at forte (dynamic 0.75).
    "violins1": _strings("vn1", 55, 100, -23, "Violin Section", "Pizz", "Spic", players=18),
    "violins2": _strings("vn2", 55, 100, -24, "Violin Section", "Pizz", "Spic", players=16, alt=1),
    "violas": _strings("va", 48, 88, -24, "Viola Section", solo_fb=False, players=12),   # nat fixed below
    "cellos": _strings("vc", 36, 79, -23, "Cello Section", "pizzT", solo_fb=False, players=10),
    "basses": dict(_STR, seat="cb", lo=26, hi=62, ref=-24, players=8, desks=5, arts={
        "sus": [S(V + "Strings/Solo Contrabass/SusVib", off=12, nat=[0.35, 0.8]),
                S(V + "Strings/Solo Contrabass/SusNV", off=12, nat=[0.35, 0.8])],
        "trem": [S(V + "Strings/Solo Contrabass/Trem", off=12)],
        "pizz": [S(V + "Strings/Solo Contrabass/Pizz", off=12, kind="short")],
        "spic": [S(V + "Strings/Solo Contrabass/Spic", off=12, kind="short")]}),
    "solo_violin": dict(_STR, seat="vn1", lo=55, hi=98, ref=-26, players=1, desks=1, solo=True, maxshift=2,
                        csd=3, tsd=8, width=0.25, arts={
        "sus": [S(V + "Strings/Solo Violin/Arco Vib", nat=[0.4, 0.8])],
        "trem": [S(V + "Strings/Solo Violin/Trem", off=12)],
        "pizz": [S(V + "Strings/Solo Violin/Pizz", kind="short", nat=[0.4, 0.8])],
        "spic": [S(V + "Strings/Solo Violin/spic", off=12, kind="short")]}),
    "solo_viola": dict(_STR, seat="va", lo=48, hi=88, ref=-26, players=1, desks=1, solo=True, maxshift=2, csd=2,
                       tsd=8, width=0.2, vib=0.7, rel=0.3, arts={
        "sus": [S("iowa/Viola", rx=r"arco", nat=[0.85], dry=True)]}),
    "solo_cello": dict(_STR, seat="vc", lo=36, hi=81, ref=-26, players=1, desks=1, solo=True, maxshift=2, csd=2,
                       tsd=8, width=0.2, vib=0.7, rel=0.3, arts={
        "sus": [S("iowa/Cello", rx=r"arco", nat=[0.85], dry=True)]}),
    "solo_bass": dict(_STR, seat="cb", lo=26, hi=62, ref=-26, players=1, desks=1, solo=True, csd=3, tsd=8,
                      width=0.25, arts={
        "sus": [S(V + "Strings/Solo Contrabass/SusNV", off=12, nat=[0.35, 0.8])],
        "vib": [S(V + "Strings/Solo Contrabass/SusVib", off=12, nat=[0.35, 0.8])],
        "trem": [S(V + "Strings/Solo Contrabass/Trem", off=12)],
        "pizz": [S(V + "Strings/Solo Contrabass/Pizz", off=12, kind="short")],
        "spic": [S(V + "Strings/Solo Contrabass/Spic", off=12, kind="short")]}),
    # ---- woodwinds. ref is one player at forte.
    "flute": dict(_WW, seat="fl", lo=60, hi=98, ref=-29, rng=16, width=0.3, arts={
        "sus": [S(V + "Woodwinds/Flute/susNV", off=12)],
        "vib": [S(V + "Woodwinds/Flute/susvib", off=12, nat=[0.55]),
                S(V + "Woodwinds/Flute/expvib", off=12, nat=[0.7])],
        "stac": [S(V + "Woodwinds/Flute/stac", off=12, kind="short")]}),
    "piccolo": dict(_WW, seat="fl", lo=77, hi=105, ref=-29, rng=12, arts={
        "sus": [S(V + "Woodwinds/Piccolo/Sus", off=12, nat=[0.6])],
        "stac": [S(V + "Woodwinds/Piccolo/Stac", off=12, kind="short", nat=[0.6])]}),
    "oboe": dict(_WW, seat="ob", lo=58, hi=91, ref=-29, rng=12, arts={
        "sus": [S(V + "Woodwinds/Oboe/Sus", off=12)],
        "vib": [S(V + "Woodwinds/Oboe/Vib", off=12)],
        "stac": [S(V + "Woodwinds/Oboe/Stacc", off=12, kind="short")]}),
    "clarinet": dict(_WW, seat="cl", lo=50, hi=92, ref=-29, rng=22, arts={
        "sus": [S(V + "Woodwinds/Clarinet/susLong", off=12)],
        "stac": [S(V + "Woodwinds/Clarinet/stac", off=12, kind="short")]}),
    "bass_clarinet": dict(_WW, seat="cl", lo=37, hi=77, ref=-29, rng=20, maxshift=2, arts={
        "sus": [S("iowa/BassClarinet", nat=[0.85], dry=True, trust=80.0)]}),
    "bassoon": dict(_WW, seat="bn", lo=34, hi=77, ref=-28, rng=16, arts={
        "sus": [S(V + "Woodwinds/Bassoon/sus", off=12)],
        "vib": [S(V + "Woodwinds/Bassoon/vib", off=12)],
        "stac": [S(V + "Woodwinds/Bassoon/stac", off=12, kind="short")]}),
    "contrabassoon": dict(_WW, seat="bn", lo=22, hi=58, ref=-28, rng=12, arts={
        "sus": [S("sso/Sonatina Symphonic Orchestra/Samples/Contrabassoon", nat=[0.6], sso=True)]}),
    # ---- brass. ref is one player (horn, trumpet, trombone, tuba) or the whole group (horns, trumpets, trombones).
    "horn": dict(_BR, seat="hn", lo=35, hi=77, ref=-25, maxshift=2, arts={
        "sus": [S(V + "Brass/F Horn/sus", off=12, nat=[0.25, 0.45, 0.65, 0.85]),
                S("iowa/Horn", nat=[0.9], dry=True)],
        "mute": [S(V + "Brass/F Horn/mute", off=12)],
        "stac": [S(V + "Brass/F Horn/stac", off=12, kind="short")]}),
    "trumpet": dict(_BR, seat="tp", lo=52, hi=86, ref=-22, arts={
        "sus": [S(V + "Brass/Trumpet/sus", off=12, nat=[0.35, 0.85])],
        "vib": [S(V + "Brass/Trumpet/susvib", off=12, nat=[0.35, 0.6])],
        "mute": [S(V + "Brass/Trumpet/straightM-sus", off=12)],
        "harmon": [S(V + "Brass/Trumpet/harmonM-sus", off=12)],
        "stac": [S(V + "Brass/Trumpet/stac", off=12, kind="short")]}),
    "trombone": dict(_BR, seat="tb", lo=34, hi=72, ref=-22, rng=28, arts={
        "sus": [S(V + "Brass/Tenor Trombone/sus", rx=r"_v[23]_", off=12, nat=[0.5, 0.8])],
        "stac": [S(V + "Brass/Tenor Trombone/stac", rx=r"_v[234]_", off=12, kind="short")]}),
    "tuba": dict(_BR, seat="tu", lo=31, hi=65, ref=-22, rng=20, arts={
        "sus": [S(V + "Brass/Tuba/sus", off=12)],
        "stac": [S(V + "Brass/Tuba/stac", off=12, kind="short")]}),
    # ---- harp, keyboards, percussion. ref is the loudest 0.4 s of one stroke at forte.
    "harp": dict(_HK, seat="hp", lo=24, hi=103, ref=-27, rng=18, arts={
        "sus": [S(V + "Strings/Harp", nat=[0.6], kind="ring")]}),
    "piano": dict(_HK, seat="pf", lo=21, hi=108, ref=-25, rng=30, damped=True, arts={
        "sus": [S("salamander/Samples", nat=[0.25, 0.5, 0.7, 0.9], kind="ring")]}),
    "vibraphone": dict(_HK, seat="mal", lo=53, hi=89, ref=-28, rng=20, maxshift=2, arts={
        "sus": [S("iowa/Vibraphone", nat=[0.85], dry=True, kind="ring")]}),
    # No celesta with a clean licence is on disk. The substitute is the Iowa vibraphone with its ring shortened
    # to a celesta's (tau) and, above F6, the VCSL glockenspiel darkened. With sso=True the Sonatina celeste.
    "celesta": dict(_HK, seat="cel", lo=60, hi=108, ref=-30, rng=14, maxshift=4, tau=0.9, arts={
        "sus": [S("sso/Sonatina Symphonic Orchestra/Samples/Celeste", rx=r"hard", nat=[0.7], kind="ring",
                  sso=True),
                S("iowa/Vibraphone", nat=[0.95], dry=True, kind="ring"),
                S("vcsl/Idiophones/Struck Idiophones/Glockenspiel", rx=r"medium", off=12, nat=[0.95],
                  kind="ring")]}),
    "glockenspiel": dict(_HK, seat="mal", lo=79, hi=108, ref=-31, rng=16, maxshift=4, arts={
        "sus": [S("vcsl/Idiophones/Struck Idiophones/Glockenspiel", rx=r"medium|loud", off=12, nat=[0.5, 0.8],
                  kind="ring")]}),
    "marimba": dict(_HK, seat="mal", lo=41, hi=96, ref=-28, rng=18, maxshift=4, arts={
        "sus": [S(V + "Percussion/Marimba", off=12, nat=[0.7], kind="ring")]}),
    "xylophone": dict(_HK, seat="mal", lo=65, hi=108, ref=-28, rng=18, maxshift=4, arts={
        "sus": [S(V + "Percussion/Xylo", off=12, nat=[0.8], kind="ring")]}),
    "timpani": dict(_HK, seat="timp", lo=38, hi=58, ref=-22, rng=30, maxshift=4, arts={
        "sus": [S(V + "Percussion/Timpani", rx=r"_v[34]_", nat=[0.55, 0.85], kind="timp")],
        "roll": [S(V + "Percussion/Timpani/Rolls", nat=[0.5, 0.85], kind="timproll")]}),
    "bass_drum": dict(_HK, seat="perc", ref=-20, rng=30, arts={
        "sus": [S(V + "Percussion", rx=r"^BDrumNewhit", kind="unp")]}),
    "tam_tam": dict(_HK, seat="perc", ref=-21, rng=30, arts={
        "sus": [S("vcsl/Idiophones/Struck Idiophones/Gong 1", rx=r"^gong_(2_)?(p|mp|mf|f|fff)$",
                  nat=[0.3, 0.45, 0.6, 0.78, 1.0], kind="unp")]}),
    "snare": dict(_HK, seat="perc", ref=-26, rng=28, arts={
        "sus": [S(V + "Percussion", rx=r"^Snare2-HitSN", kind="unp")],
        "roll": [S(V + "Percussion", rx=r"^Snare2-rollSN", kind="unproll")]}),
    # No woodblock on disk: claves (a struck wooden bar) stand in.
    "woodblock": dict(_HK, seat="perc", ref=-28, rng=20, arts={
        "sus": [S(V + "Percussion", rx=r"^Claves1_Hit", kind="unp")]}),
    "cymbal": dict(_HK, seat="perc", ref=-27, rng=28, arts={
        "sus": [S(V + "Percussion", rx=r"^susCymb1-hit_", nat=[0.2, 0.5, 0.75, 1.0], kind="unp")]}),
    "triangle": dict(_HK, seat="perc", ref=-33, rng=18, arts={
        "sus": [S(V + "Percussion", rx=r"^Triangle3-Hit_", kind="unp")]}),
}
INSTRUMENTS["violas"]["arts"]["sus"][0]["nat"] = [0.6, 0.6]     # its two "layers" measure the same: two takes
for _name, _base, _n, _ref in (("horns", "horn", 4, -21), ("trumpets", "trumpet", 3, -19),
                               ("trombones", "trombone", 3, -19)):
    INSTRUMENTS[_name] = dict(INSTRUMENTS[_base], solo=False, desks=_n, players=_n, ref=_ref, csd=4, tsd=10,
                              width=0.5)
ALIASES = {"arco": "sus", "legato": "sus", "sustain": "sus", "tremolo": "trem", "pizzicato": "pizz",
           "spiccato": "spic", "staccato": "stac", "hit": "sus", "nv": "sus"}

# Seating (orchestration bible 5.5). pos -1 left .. +1 right; width of the group; distance in metres from the
# main pair; direct trim dB; early reflections dB; hall send dB; shelf above 6 kHz dB.
SEATS = {
    "vn1": (-0.60, 0.40, 5.0, 0.0, -12, -14, 0.0), "vn2": (-0.25, 0.35, 6.5, -1.0, -11, -13, -0.5),
    "va": (0.20, 0.35, 6.5, -1.0, -11, -13, -0.5), "vc": (0.50, 0.35, 5.5, 0.0, -12, -14, 0.0),
    "cb": (0.70, 0.25, 8.0, -1.5, -10, -13, -1.0), "hp": (-0.50, 0.15, 8.0, -1.5, -10, -12, -1.0),
    "pf": (-0.35, 0.20, 8.0, -1.5, -10, -12, -1.0), "cel": (0.45, 0.10, 8.5, -2.0, -10, -12, -1.0),
    "fl": (-0.12, 0.12, 9.0, -2.0, -9, -11, -1.5), "ob": (0.12, 0.12, 9.0, -2.0, -9, -11, -1.5),
    "cl": (-0.15, 0.12, 10.0, -2.5, -8, -10, -2.0), "bn": (0.15, 0.12, 10.0, -2.5, -8, -10, -2.0),
    "hn": (-0.35, 0.25, 11.5, -3.0, -6, -9, -3.0), "tp": (0.20, 0.15, 12.0, -3.0, -8, -9, -2.0),
    "tb": (0.40, 0.20, 12.0, -3.0, -8, -9, -2.0), "tu": (0.55, 0.08, 12.0, -3.0, -8, -9, -2.5),
    "timp": (0.00, 0.15, 13.0, -3.5, -7, -8, -2.5), "perc": (-0.40, 0.20, 13.0, -3.5, -7, -8, -2.5),
    "mal": (0.30, 0.25, 13.0, -3.5, -7, -8, -2.5),
}


def make_hall(sr=48000, seed=20261225, length=3.6):
    """The one hall: octave-band noise, each band with its own decay (orchestration bible 5.6). Stereo, unit
    energy per channel, diffuse field building over 70 ms, left and right the same below about 120 Hz."""
    rt = {63: 2.4, 125: 2.5, 250: 2.4, 500: 2.2, 1000: 2.1, 2000: 1.8, 4000: 1.4, 8000: 0.9}
    rng = np.random.default_rng(seed)
    n = int(length * sr)
    t = np.arange(n) / sr
    out = np.zeros((n, 2))
    common = rng.standard_normal(n)
    sides = rng.standard_normal((n, 2))
    for fc, T in rt.items():
        lo, hi = fc / np.sqrt(2), min(fc * np.sqrt(2), 0.45 * sr)
        if fc == 63:
            sos = butter(4, hi, "low", fs=sr, output="sos")
        elif fc == 8000:
            sos = butter(4, lo, "high", fs=sr, output="sos")
        else:
            sos = butter(2, [lo, hi], "band", fs=sr, output="sos")
        mix = 1.0 if fc <= 63 else 0.85 if fc == 125 else 0.6 if fc == 250 else 0.45    # share common to both sides
        env = np.exp(-6.908 * t / T)
        tilt = 10 ** (-1.5 * np.log2(fc / 500.0) / 20) if fc > 500 else 1.0            # air: -1.5 dB an octave
        for c in range(2):
            src = np.sqrt(mix) * common + np.sqrt(1 - mix) * sides[:, c]
            out[:, c] += sosfilt(sos, src) * env * tilt
    build = np.clip((t - 0.004) / 0.07, 0, 1)
    out *= (0.5 - 0.5 * np.cos(np.pi * build))[:, None]
    fade = int(0.4 * sr)
    out[-fade:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fade)))[:, None]
    out /= np.sqrt(np.sum(out ** 2, axis=0, keepdims=True))
    return out.astype(np.float32)


def _early_taps(pos, dist, sr):
    """Image-source early reflections for one seat in a 28 x 42 x 17 m shoebox with a canopy at 9 m.
    Returns [(delay samples L, gain L, delay samples R, gain R)], gains with unit total energy."""
    sx, sy, sz = pos * 9.0, dist, 1.2
    mz = 3.0
    rear = 15.0
    imgs = [((-28.0 - sx, sy, sz), 1), ((28.0 - sx, sy, sz), 1), ((sx, 2 * rear - sy, sz), 1),
            ((sx, sy, -sz), 1), ((sx, sy, 18.0 - sz), 1),
            ((-28.0 - sx, 2 * rear - sy, sz), 2), ((28.0 - sx, 2 * rear - sy, sz), 2),
            ((sx, 2 * rear - sy, 18.0 - sz), 2), ((-28.0 - sx, sy, 18.0 - sz), 2), ((28.0 - sx, sy, 18.0 - sz), 2)]
    d0 = np.sqrt(sx * sx + sy * sy + (sz - mz) ** 2)
    taps = []
    for (x, y, z), order in imgs:
        d = np.sqrt(x * x + y * y + (z - mz) ** 2)
        g = (d0 / d) * (0.8 ** order)
        az = np.arctan2(x, y)
        p = float(np.clip(np.sin(az) * 0.9, -1, 1))
        th = (p + 1) * np.pi / 4
        dt = (d - d0) / 343.0
        itd = 0.00035 * np.sin(az)
        taps.append((int(round((dt + max(0, itd)) * sr)), g * np.cos(th),
                     int(round((dt + max(0, -itd)) * sr)), g * np.sin(th)))
    e = np.sqrt(sum(a * a + b * b for _, a, _, b in taps))
    return [(dl, gl / e, dr, gr / e) for dl, gl, dr, gr in taps]


def _curve(spec, t, dur):
    """A dynamic or other expression given as a number or as [(seconds, value), ...], sampled at times t."""
    if np.isscalar(spec):
        return np.full(len(t), float(spec))
    pts = sorted((float(a), float(b)) for a, b in spec)
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])


def _read(src, pos):
    """Catmull-Rom read of src (n, c) at fractional positions pos."""
    i = np.floor(pos).astype(np.int64)
    f = (pos - i).astype(np.float32)[:, None]
    i = np.clip(i, 1, len(src) - 3)
    p0, p1, p2, p3 = src[i - 1], src[i], src[i + 1], src[i + 2]
    return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))


def _onepole(x, fc, sr):
    a = float(np.exp(-2 * np.pi * fc / sr))
    return lfilter([1 - a], [1, -a], x, axis=0)


class Orchestra:
    def __init__(self, sr=48000, seed=1, sso=False, hall_db=0.0, samples=SAMPLES, verbose=False):
        self.sr, self.seed, self.sso, self.hall_db, self.root, self.verbose = sr, seed, sso, hall_db, samples, verbose
        self.notes = []
        self.log = []                       # one dict per performed player: for audits and the note log
        self._reg = None
        self._pools = {}
        self._audio = {}
        self._audio_bytes = 0
        self._taps = {}
        self._ranges = {}

    # -------------------------------------------------------------------------------------------- registry
    def _registry(self):
        if self._reg is None:
            os.makedirs(CACHE, exist_ok=True)
            self._reg_path = os.path.join(CACHE, "registry.json")
            self._reg = json.load(open(self._reg_path)) if os.path.exists(self._reg_path) else {}
            self._reg_dirty = False
        return self._reg

    def _pool(self, src):
        """All samples of one source folder: list of dicts sorted by pitch, with layer index and natural dynamic."""
        key = (src["folder"], src["rx"])
        if key in self._pools:
            return self._pools[key]
        reg = self._registry()
        folder = os.path.join(self.root, src["folder"])
        rx = re.compile(src["rx"]) if src["rx"] else None
        out = []
        for fn in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
            stem, ext = os.path.splitext(fn)
            if ext.lower() not in (".wav", ".flac", ".aif", ".aiff") or (rx and not rx.search(stem)):
                continue
            rel = os.path.join(src["folder"], fn)
            if rel not in reg:
                reg[rel] = measure_file(os.path.join(self.root, rel))
                self._reg_dirty = True
            m = reg[rel]
            kind = src["kind"]
            if kind in ("unp", "unproll"):
                midi = 60.0
            else:
                if kind in ("timp", "timproll"):
                    drum = int(re.search(r"Timpani(\d)", stem).group(1))
                    midi = float(69 + 12 * np.log2(TIMP_HZ[drum] / 440.0))
                else:
                    nm = named_midi(stem)
                    if nm is None:
                        continue
                    midi = float(nm + src["off"])
                if kind in ("ring", "timp", "short"):       # the file's own tuning, corrected at render
                    if "pkc" not in m:
                        m["pkc"] = peak_cents(os.path.join(self.root, rel), m["t_on"], 440.0 * 2 ** ((midi - 69) / 12))
                        self._reg_dirty = True
                    if m["pkc"] is not None and (kind != "short" or abs(m["pkc"]) <= 40):
                        midi += m["pkc"] / 100.0
                elif m["f0"] and kind == "sus":
                    d = 69 + 12 * np.log2(m["f0"] / 440.0) - midi
                    if abs(d) * 100 <= src["trust"]:
                        midi += d
                    elif -12.6 < d < -11.4:                 # a period twice as long is never a detector slip:
                        midi += d                           # the file sounds an octave below its folder's rule
            rrm = re.search(r"rr(\d)", stem, re.I) or re.search(r"_(\d)$", stem)
            sul = re.search(r"sul([A-G])", stem)
            pos = 0.0
            if sul:                                         # Iowa strings: how far up the string the note is stopped
                opens = {"C": 48, "G": 55, "D": 62, "A": 69} if "Viola" in stem else {"C": 36, "G": 43, "D": 50, "A": 57}
                pos = named_midi(stem) - opens[sul.group(1)]
            out.append(dict(rel=rel, midi=midi, lay=layer_key(stem), rr=int(rrm.group(1)) if rrm else 1,
                            kind=kind, dry=src["dry"], pos=pos,
                            **{k: m[k] for k in ("sr", "n", "t_on", "t_end", "rms", "pk", "hf", "t_full")}))
        lays = sorted({s["lay"] for s in out})
        nat = src["nat"] if src["nat"] and len(src["nat"]) == len(lays) else \
            [0.35 + 0.45 * i / max(1, len(lays) - 1) for i in range(len(lays))] if len(lays) > 1 else [src["nat"][0] if src["nat"] else 0.6]
        for s in out:
            s["nat"] = nat[lays.index(s["lay"])]
        # even out brightness between neighbouring samples: each file's share above 3 kHz against the trend of
        # its own layer over pitch. The residual is taken out by the tone filter (at most 8 dB).
        for lay in lays:
            grp = [s for s in out if s["lay"] == lay and s["kind"] not in ("unp", "unproll")]
            if len(grp) >= 4:
                xs = np.array([s["midi"] for s in grp])
                ys = np.clip(np.array([s["hf"] for s in grp]), -70, 0)
                co = np.polyfit(xs, ys, 2 if len(grp) >= 8 else 1)
                for s, r in zip(grp, ys - np.polyval(co, xs)):
                    s["eq"] = float(np.clip(-0.7 * r, -8, 8))
        for s in out:
            s.setdefault("eq", 0.0)
        if self._reg_dirty:
            json.dump(reg, open(self._reg_path, "w"))
            self._reg_dirty = False
        self._pools[key] = out
        return out

    def _load(self, s):
        """One microphone and the side of a sample at twice its own rate, float32 (n, 2). Cached, up to 600 MB."""
        rel = s["rel"]
        if rel in self._audio:
            return self._audio[rel]
        x, sr = sf.read(os.path.join(self.root, rel), dtype="float32", always_2d=True)
        if x.shape[1] == 1:
            x = np.repeat(x, 2, axis=1)
        bal = self._registry()[rel]["bal"]
        g = np.sqrt(bal[0] * bal[1])
        l, r = x[:, 0] * (g / bal[0]), x[:, 1] * (g / bal[1])
        m = self._registry()[rel]
        side = min(1.0, 0.7 / max(m["sm"], 1e-6))                 # the side never above 0.7 of the instrument
        one = (l, r)[m["ch"]]
        ms = np.stack([one, (0.5 * (l - r) - m["proj"] * one) * side], axis=1)
        ms = resample_poly(ms, 2, 1, axis=0).astype(np.float32)
        if self._audio_bytes > 600e6:
            self._audio.clear()
            self._audio_bytes = 0
        self._audio[rel] = ms
        self._audio_bytes += ms.nbytes
        return ms

    def range(self, instrument, art="sus"):
        """(lowest, highest) playable MIDI pitch of one articulation, or (None, None) for unpitched."""
        I = INSTRUMENTS[instrument]
        art = ALIASES.get(art, art)
        key = (instrument, art)
        if key not in self._ranges:
            ms = self._midis(I, art)
            if "lo" not in I:
                self._ranges[key] = (None, None)
            elif not ms:
                self._ranges[key] = (1, 0)
            else:
                ext = I["maxshift"] + (0.5 if art == "sus" else 2.5)
                self._ranges[key] = (max(I["lo"], int(np.ceil(min(ms) - ext))), min(I["hi"], int(np.floor(max(ms) + ext))))
        return self._ranges[key]

    def _midis(self, I, art):
        return [s["midi"] for src in I["arts"][art] if self.sso or not src["sso"] for s in self._pool(src)]

    def instruments(self):
        """{name: (lowest, highest, [articulations])} for everything playable with the current licence setting."""
        out = {}
        for k, I in INSTRUMENTS.items():
            arts = [a for a, ss in I["arts"].items() if any(self.sso or not s["sso"] for s in ss)]
            if arts:
                out[k] = (*self.range(k, "sus"), arts)
        return out

    # ----------------------------------------------------------------------------------------------- notes
    def note(self, instrument, pitch, start, dur, dyn=0.6, art="sus", **expr):
        """Store one note. pitch: MIDI number, sounding (may be fractional). start, dur: seconds. dyn: 0..1 or
        a name ("pp") or [(seconds from the note's start, 0..1), ...]. Expression keywords: vib (0..1 depth,
        0 = none), legato (join from the previous note of the same instrument and voice), voice (any label),
        players (how many of the section play), attack (extra fade-in seconds), release (seconds), hit (True:
        the attack lands 5 to 30 ms after start and never before), damp (seconds: stop a ringing instrument
        after dur over this long), gain_db (trim), pan (override -1..1), cents (detune), tight (no timing
        humanisation), trim ([(seconds from the note's start, dB), ...]: a level curve added to the note, which
        changes neither its tone nor its sample; the supervisor's stand_back writes it). Unpitched instruments
        ignore pitch."""
        if instrument not in INSTRUMENTS:
            raise KeyError(f"no instrument {instrument!r}; have {sorted(INSTRUMENTS)}")
        I = INSTRUMENTS[instrument]
        art = ALIASES.get(art, art)
        if art not in I["arts"]:
            raise KeyError(f"{instrument} has no articulation {art!r}; has {sorted(I['arts'])}")
        if not any(self.sso or not src["sso"] for src in I["arts"][art]):
            raise ValueError(f"{instrument} {art} exists only in the Sonatina library: Orchestra(sso=True), if the director allows it")
        lo, hi = self.range(instrument, art)
        if lo is not None:
            if not (lo <= pitch <= hi):
                raise ValueError(f"{instrument} {art}: pitch {pitch} outside {lo}..{hi}")
            reach = I["maxshift"] + (0.6 if art == "sus" else 2.6)
            if min(abs(pitch - m) for m in self._midis(I, art)) > reach:
                raise ValueError(f"{instrument} {art}: no sample within reach of pitch {pitch} (a hole in the library)")
        if isinstance(dyn, str):
            dyn = DYN[dyn]
        self.notes.append(dict(inst=instrument, pitch=float(pitch), start=float(start), dur=float(dur), dyn=dyn,
                               art=art, x=expr, idx=len(self.notes)))
        return self

    def _rng(self, n, salt=""):
        h = hashlib.sha256(f"{self.seed}|{n['inst']}|{n['x'].get('voice', '')}|{n['start']:.4f}|{n['pitch']:.2f}|{n['art']}|{salt}".encode()).digest()
        return np.random.default_rng(int.from_bytes(h[:8], "little"))

    def _candidates(self, I, n):
        """Samples that may play this note, best first: [(cost, sample, shift in semitones)]."""
        d0 = float(np.mean(_curve(n["dyn"], np.linspace(0, n["dur"], 8), n["dur"])))
        out = []
        for pri, src in enumerate(I["arts"][n["art"]]):
            if (src["sso"] and not self.sso) or (src["fb"] and out):
                continue                                    # fallback sources only when nothing else reaches
            for s in self._pool(src):
                sh = n["pitch"] - s["midi"] if s["kind"] not in ("unp", "unproll") else 0.0
                if abs(sh) > I["maxshift"] + (0.6 if n["art"] == "sus" else 2.6):
                    continue
                cost = abs(sh) / max(1, I["maxshift"]) + 2.0 * abs(s["nat"] - d0) + 0.6 * pri
                cost += 0.05 * s["pos"] + (0.12 if s["pos"] == 0 and s["dry"] and "sul" in s["rel"] else 0.0)
                out.append((cost, s, sh))
        if not out:
            raise ValueError(f"{n['inst']} {n['art']}: no sample within {I['maxshift']} semitones of {n['pitch']}")
        out.sort(key=lambda c: (round(c[0], 6), c[1]["rel"]))
        return out

    # ---------------------------------------------------------------------------------------- one player
    def _extend(self, x, a, b, need, period, rng, solo):
        """Make a sustain longer than its file: jump back from b into the steady part [a, b) under a crossfade,
        to a different place each time, phase-aligned for solo tones."""
        xf = int(min(1.2 * (b - a) / 3, (0.5 if solo else 0.9) * 2 * 44100))
        if b - a < 4000 or xf < 800:
            return x
        parts, y_end = [x[:b - xf]], x[b - xf:b]
        total = b - xf
        W = min(xf, 4096)
        while total < need:
            a2 = a + int(rng.integers(0, max(1, (b - a - 2 * xf) // 2)))
            lin = False
            if solo and period > 2:
                ref = y_end[:W, 0]
                span = int(min(period * 1.5, xf // 2))
                seg = x[a2:a2 + W + span, 0]
                cc = np.correlate(seg, ref, "valid")
                k = int(np.argmax(cc))
                a2 += k
                den = np.sqrt(np.sum(ref ** 2) * np.sum(x[a2:a2 + W, 0] ** 2)) + 1e-20
                lin = cc[k] / den > 0.5
            seg = x[a2:b]
            u = np.linspace(0, 1, xf, dtype=np.float32)[:, None]
            fi, fo = (u, 1 - u) if lin else (np.sin(0.5 * np.pi * u), np.cos(0.5 * np.pi * u))
            parts.append(y_end * fo + seg[:xf] * fi)
            parts.append(seg[xf:-xf])
            y_end = seg[-xf:]
            total += len(seg) - xf
        parts.append(y_end)
        return np.concatenate(parts)

    def _player(self, I, n, s, shift, rng, k, desks):
        """One player's performance of one note. Returns (mid, side, lead samples before the written start)."""
        sr = self.sr
        x = self._load(s)
        sr2 = 2 * s["sr"]
        kind = s["kind"]
        ex = n["x"]
        sustained = kind in ("sus", "timproll", "unproll")
        lead = int(0.006 * sr)
        legato_in = bool(n.get("_legato_in")) and sustained
        skip = 0.0
        fade_in = 0.003 + float(ex.get("attack", 0.0))
        if legato_in:
            skip = min(max(0.1, s["t_full"] - s["t_on"]) + 0.03 + 0.04 * rng.random(), 0.5 * (s["t_end"] - s["t_on"]))
            fade_in = n["_xf"]                              # past the attack: the new note is already speaking
        elif sustained and k > 0 and desks > 1:
            skip, fade_in = 0.25 * k * rng.random(), max(fade_in, 0.04 + 0.06 * rng.random())   # desks start at different places in the bow
        rel = float(ex.get("release", n.get("_rel", I["rel"])))
        rate0 = (sr2 / sr) * 2 ** (shift / 12)
        if sustained:
            N = lead + int(n["dur"] * sr) + int(rel * sr)
        else:
            avail = (len(x) - (s["t_on"] * sr2)) / rate0
            N = lead + int(avail) - 8
            if "damp" in ex or I.get("damped") or kind == "short":
                stop = lead + int(n["dur"] * sr) + int((ex.get("damp") or rel) * sr)
                if kind != "short" or "damp" in ex:
                    N = min(N, stop)
        t = (np.arange(N) - lead) / sr
        # ---- pitch: static detune, slow drift, vibrato, legato scoop
        cents = np.full(N, float(ex.get("cents", 0.0)) + (rng.normal(0, I["csd"]) if I["csd"] else 0.0))
        if sustained and kind == "sus":
            for _ in range(2):
                cents += (1.2 if I["solo"] else 2.2) * rng.uniform(0.5, 1) * np.sin(2 * np.pi * rng.uniform(0.07, 0.3) * t + rng.uniform(0, 6.28))
            vib = float(ex.get("vib", I.get("vib", 0.0)))
            if vib > 0 and s["dry"]:
                d_t = _curve(n["dyn"], np.maximum(t, 0), n["dur"])
                onset = rng.uniform(0.03, 0.1) if legato_in else rng.uniform(0.18, 0.4)   # a joined note keeps its vibrato
                ramp = np.clip((t - onset) / (0.25 if legato_in else 0.55), 0, 1) ** 1.5
                fv = rng.uniform(5.2, 5.9) * (1 + 0.05 * np.sin(2 * np.pi * 0.23 * t + rng.uniform(0, 6.28)))
                ph = 2 * np.pi * np.cumsum(fv) / sr + rng.uniform(0, 6.28)
                cents += 22.0 * vib * (0.55 + 0.6 * d_t) * ramp * np.sin(ph)
            if legato_in and "_from" in n:
                cents += np.clip(n["_from"] - n["pitch"], -2, 2) * 28.0 * np.exp(-np.maximum(t + n["_xf"] / 2, 0) / 0.035)
        rate = rate0 * 2 ** (cents / 1200)
        p0 = max(1.0, (s["t_on"] + skip) * sr2 - lead * rate0)
        pos = p0 + np.cumsum(rate) - rate[0]
        need = int(pos[-1]) + 8
        if sustained:
            b = int(s["t_end"] * sr2) - int(0.12 * sr2)
            a = int(s["t_on"] * sr2) + int(max(0.3 * sr2, 0.2 * (b - s["t_on"] * sr2)))
            if need > b:
                x = self._extend(x, a, b, need, sr2 / (440.0 * 2 ** ((s["midi"] - 69) / 12)), rng, I["solo"])
        if need > len(x):
            keep = int(np.searchsorted(pos, len(x) - 8))
            pos, t, N = pos[:keep], t[:keep], keep
        y = _read(x, pos) / (s["pk"] if kind in ("ring", "short", "timp", "unp") else s["rms"])
        # ---- dynamics: level and tone together
        tc = np.clip(t, 0, n["dur"])
        d = _curve(n["dyn"], tc, n["dur"])
        if sustained and np.isscalar(n["dyn"]) and n["dur"] > 1.2 and not ex.get("flat"):
            d = d + 0.05 * np.sin(np.pi * tc / n["dur"]) ** 0.8 - 0.03 * (tc / n["dur"]) ** 2     # no note is flat
        if not sustained:
            d = np.full(N, d[min(lead, N - 1)])
        d = np.clip(d, 0.0, 1.05)
        level = MASTER_DB + I["ref"] + I["rng"] * (d - 0.75) / 0.7 + float(ex.get("gain_db", 0.0))
        if sustained:
            for _ in range(2):
                level = level + 0.5 * np.sin(2 * np.pi * rng.uniform(0.1, 0.33) * t + rng.uniform(0, 6.28))
        if ex.get("trim"):                                  # level only, in dB against note time: the tone and the sample stay
            tr = ex["trim"]
            level = level + np.interp(tc, [p[0] for p in tr], [p[1] for p in tr])
        slope = 18.0 if len({c["lay"] for c in self._pool(I["arts"][n["art"]][0])}) > 1 else 20.0
        tilt = (d - s["nat"]) * slope
        if sustained:                                       # the tone moves a little too, as bow and breath do
            tilt = tilt + 0.8 * np.sin(2 * np.pi * rng.uniform(0.15, 0.45) * t + rng.uniform(0, 6.28))
        tilt = np.clip(tilt, -14.0, 4.0) + s["eq"]
        f0 = 440.0 * 2 ** ((n["pitch"] - 69) / 12) if kind not in ("unp", "unproll") else 150.0
        if kind == "sus" and f0 > 30:                       # nothing a player makes lies below the fundamental
            y = sosfilt(butter(6, 0.84 * f0, "high", fs=sr, output="sos"), y, axis=0)
        elif kind in ("ring", "short") and f0 > 40:
            y = sosfilt(butter(2, 0.7 * f0, "high", fs=sr, output="sos"), y, axis=0)
        lp = _onepole(y, float(np.clip(2.0 * f0, 400.0, 3500.0)), sr)
        y = lp + (10 ** (tilt / 20))[:, None] * (y - lp)
        g = 10 ** (level / 20)
        fi = max(8, int(fade_in * sr))
        env = np.ones(N)
        env[:min(fi, N)] = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi)))[:min(fi, N)] ** (0.7 if legato_in else 1.0)
        if sustained or "damp" in ex or I.get("damped"):
            r0 = lead + int(n["dur"] * sr)
            if r0 < N:                                      # a legato join dips by about 1 dB, not the 3 of a plain crossfade
                env[r0:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, N - r0))) ** (0.7 if "_rel" in n else 1.0)
        elif N > 400:                                       # a ringing file ends in its own noise floor: let it go
            k = max(400, N // 4)                            # under a long fade, never a cut
            env[-k:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, k))
        if I.get("tau") and not s["rel"].startswith("sso/"):
            env *= np.exp(-np.maximum(t, 0) / I["tau"])
        y = (y * (g * env)[:, None]).astype(np.float32)
        return y[:, 0], y[:, 1], lead

    # --------------------------------------------------------------------------------------------- render
    def _perform(self, n, dry, send, origin):
        sr = self.sr
        I = INSTRUMENTS[n["inst"]]
        ex = n["x"]
        rng = self._rng(n)
        cands = self._candidates(I, n)
        desks = I["desks"]
        players = int(ex.get("players", I.get("players", 1)))
        full = I.get("players", 1)
        if not I["solo"]:
            desks = max(1, min(desks, players))
        if cands[0][1]["kind"] in ("short", "timp", "unp", "ring") and I["solo"]:
            desks = 1
        if I.get("alt") and len(cands) > 1:
            cands = cands[1:] + cands[:1]                  # second violins lead with the neighbouring sample
        if I["solo"] or cands[0][1]["kind"] in ("timp", "unp", "short"):
            # round robin: struck and short notes never repeat the last file when there is a choice; a held
            # note changes file only if the same file sounded within the last two seconds (a solo line keeps
            # its string otherwise)
            last, t_last = self._last.get(n["inst"], (None, -1e9))
            near = cands[0][1]["kind"] != "sus" or n["start"] - t_last < 2.0
            if len(cands) > 1 and cands[0][1]["rel"] == last and near and cands[1][0] - cands[0][0] < 0.5:
                cands = cands[1:] + cands[:1]
            self._last[n["inst"]] = (cands[0][1]["rel"], n["start"] + n["dur"])
        pos, width, dist, trim, er_db, send_db, shelf = SEATS[I["seat"]]
        if "pan" in ex:
            pos = float(ex["pan"])
        wts = np.array([np.exp(-4.0 * abs(cands[k % len(cands)][1]["nat"] - float(np.mean(_curve(n["dyn"], [0, n["dur"]], n["dur"]))))) for k in range(desks)])
        wts = wts / np.sqrt(np.sum(wts ** 2)) * np.sqrt(players / full) * 10 ** (trim / 20)
        tsd = 0.0 if ex.get("tight") or n.get("_legato_in") else I["tsd"] / 1000.0
        t_note = rng.normal(0, 0.4 * tsd)
        back = min(0.012, max(0.0, dist - 5.0) * 0.0015)
        pad = int(0.08 * sr)
        streams = []
        for k in range(desks):
            _, s, sh = cands[k % len(cands)]
            prng = self._rng(n, f"desk{k}")
            off = t_note + prng.normal(0, tsd) + back * (k / max(1, desks - 1) if desks > 1 else 0)
            if ex.get("hit"):
                off = 0.010 + min(0.018, abs(off))
            m, sd, lead = self._player(I, n, s, sh, prng, k, desks)
            streams.append((m * wts[k], sd * wts[k], int(round(off * sr)) - lead,
                            pos + width * ((k + 0.5) / desks - 0.5)))
            self.log.append(dict(note=n["idx"], inst=n["inst"], pitch=n["pitch"], start=n["start"], dur=n["dur"],
                                 file=s["rel"], shift=round(sh, 3), desk=k))
        lo = min(o for _, _, o, _ in streams)
        L = max(o - lo + len(m) for m, _, o, _ in streams) + 16
        buf = np.zeros((L, 2), np.float32)
        mono = np.zeros(L, np.float32)
        w = I["width"]
        for m, sd, o, p in streams:
            th = (np.clip(p, -1, 1) + 1) * np.pi / 4
            gl, gr = np.cos(th), np.sin(th)
            itd = int(round(abs(p) * 0.0002 * sr))
            i0 = o - lo
            dl, dr = (itd, 0) if p > 0 else (0, itd)
            buf[i0 + dl:i0 + dl + len(m), 0] += (gl * m + w * sd)[:L - i0 - dl]
            buf[i0 + dr:i0 + dr + len(m), 1] += (gr * m - w * sd)[:L - i0 - dr]
            mono[i0:i0 + len(m)] += m
        if shelf:
            lp6 = _onepole(buf, 6000.0, sr)
            buf = (lp6 + 10 ** (shelf / 20) * (buf - lp6)).astype(np.float32)
        at = int(round(n["start"] * sr)) + lo - origin
        sec = SECTIONS.index(I["section"])
        self._add(dry[sec], buf, at)
        # early reflections of this seat (4 dB lower for libraries that carry their own room)
        if I["seat"] not in self._taps:
            self._taps[I["seat"]] = _early_taps(SEATS[I["seat"]][0], dist, sr)
        ge = 10 ** ((er_db - (0 if cands[0][1]["dry"] else 4)) / 20)
        e = _onepole(mono, 4500.0, sr).astype(np.float32) * ge
        for dl, gl, dr, gr in self._taps[I["seat"]]:
            self._add(dry[sec][:, 0], e * gl, at + dl)
            self._add(dry[sec][:, 1], e * gr, at + dr)
        gs = 10 ** ((send_db + self.hall_db) / 20)
        th = (np.clip(0.6 * pos, -1, 1) + 1) * np.pi / 4
        pre = int((0.012 + 0.023 * np.clip((16 - dist) / 11, 0, 1)) * sr)
        self._add(send[sec][:, 0], mono * (gs * np.cos(th) * 1.414), at + pre)
        self._add(send[sec][:, 1], mono * (gs * np.sin(th) * 1.414), at + pre)

    @staticmethod
    def _add(dst, src, at):
        if at < 0:
            src, at = src[-at:], 0
        k = min(len(src), len(dst) - at)
        if k > 0:
            dst[at:at + k] += src[:k]

    def render(self, length_s=None, start_s=0.0, hall=True):
        """Perform every stored note that sounds in [start_s, start_s + length_s). Returns a dict of float32
        stereo arrays: one per section with the hall applied, "mix" (their sum) and "hall" (the hall return
        alone, already inside the others). No normalisation: levels are absolute and repeatable."""
        sr = self.sr
        notes = sorted(self.notes, key=lambda n: (n["start"], n["inst"], n["pitch"], n["idx"]))
        if length_s is None:
            length_s = max((n["start"] + n["dur"] for n in notes), default=0.0) + 5.0 - start_s
        pre = min(start_s, 40.0)                             # long enough for a tam-tam struck before the window
        origin = int(round((start_s - pre) * sr))
        total = int(round((pre + length_s) * sr))
        dry = [np.zeros((total, 2), np.float32) for _ in SECTIONS]
        send = [np.zeros((total, 2), np.float32) for _ in SECTIONS]
        # legato: a note marked legato takes over from the previous note of its instrument and voice
        prev = {}
        for n in notes:
            for k in ("_legato_in", "_from", "_xf", "_rel"):
                n.pop(k, None)
        for n in notes:
            key = (n["inst"], n["x"].get("voice", ""))
            p = prev.get(key)
            if n["x"].get("legato") and p is not None and abs(p["start"] + p["dur"] - n["start"]) < 0.3:
                xf = 0.045 if INSTRUMENTS[n["inst"]]["family"] != "strings" else 0.09
                n["_legato_in"], n["_from"], n["_xf"] = True, p["pitch"], xf
                p["_rel"] = xf
                p["dur"] = n["start"] - p["start"]           # the old note ends as the new one crosses in
            prev[key] = n
        self._last = {}
        self.log = []
        for n in notes:
            if n["start"] > start_s + length_s or n["start"] + n["dur"] < start_s - pre:
                continue
            self._perform(n, dry, send, origin)
        ir = self.hall_ir() if hall else None
        lo_sos = butter(2, 120.0, "low", fs=sr, output="sos")
        hp_sos = butter(2, 60.0, "high", fs=sr, output="sos")
        cut = int(round(pre * sr))
        out = {}
        wet_sum = np.zeros((total - cut, 2), np.float32)
        for i, name in enumerate(SECTIONS):
            d = dry[i]
            if np.any(d):
                low = sosfilt(lo_sos, d, axis=0)
                mid = low.mean(axis=1, keepdims=True)
                d = d - 0.75 * (low - mid)                      # below 120 Hz every seat moves most of the way to the centre
            wet = np.zeros_like(d)
            if hall and np.any(send[i]):
                sx = sosfilt(hp_sos, send[i], axis=0)
                for c in range(2):
                    wet[:, c] = oaconvolve(sx[:, c], ir[:, c])[:total]
            out[name] = (d + wet)[cut:].astype(np.float32)
            wet_sum += wet[cut:]
        out["mix"] = sum(out[s] for s in SECTIONS)
        out["hall"] = wet_sum
        return out

    def hall_ir(self):
        if not hasattr(self, "_ir"):
            if os.path.exists(HALL_PATH):
                self._ir = np.load(HALL_PATH)
            else:
                self._ir = make_hall(self.sr)
                np.save(HALL_PATH, self._ir)
        return self._ir

    @staticmethod
    def write(folder, stems, sr=48000, prefix=""):
        os.makedirs(folder, exist_ok=True)
        for k, v in stems.items():
            sf.write(os.path.join(folder, f"{prefix}{k}.wav"), v, sr, subtype="FLOAT")


if __name__ == "__main__":
    o = Orchestra()
    for name, (lo, hi, arts) in o.instruments().items():
        print(f"{name:14s} {lo}..{hi}  {', '.join(arts)}")
