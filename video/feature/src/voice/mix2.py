"""Assemble the narration from the timing, make the processed voice stem, measure it, cut the listening reel.

Run from video/feature/, after record2.py (the recast narrator; mix.py and out/vo/ are the first casting, untouched):
    out/venv/bin/python src/voice/mix2.py

Reads   src/voice/timing2.json, out/vo2/takes/*.wav
Writes  out/vo2/narration_dry.wav   605 s, mono, 48 kHz: the takes at their film times, nothing else done to them
        out/vo2/narration.wav      605 s, mono, 48 kHz: the processed stem (out/crew/sound.md, voice chain)
        out/vo2/levels.json        loudness of every line, the chain's settings, sibilance before and after,
                                   and what the recogniser hears in every line of the processed stem
        out/vo2/reel.wav           six lines for the director to hear

The chain, per line (a line is processed as one piece so its sentences keep their relation):
  1. high-pass 70 Hz, fourth order
  2. equaliser: -2.5 dB at 300 Hz (broad), +2 dB at 3 kHz (broad), +3 dB shelf from 8 kHz
     S02 (the first telling): the 300 Hz cut is left out and a +1.5 dB shelf below 200 Hz added, presence +1 dB:
     closer and warmer; then a short room (below)
  3. de-esser: 5 to 9 kHz band only, at most 6 dB, attack 1 ms, release 60 ms, working when that band
     is within 6 dB of the whole signal (an s sits 1 to 4 dB under it, so an s loses 2 to 5 dB: what
     the treble lift added, and a little more)
  4. the line set to -18 LUFS; then a 2:1 compressor, attack 15 ms, release 150 ms, at most 2 dB,
     to catch single syllables; then the line trimmed to -18 LUFS again
  5. S02 only: early reflections and a 0.25 s tail of a small room, 20 dB under the voice, mono, 300 Hz to 6 kHz.
     Every other line is dry and centred; the film's hall is the mixer's to add.
  6. on the assembled stem, a look-ahead peak stop at -2 dBFS, 1 ms either side. Speech at -18 LUFS
     peaks near 0 dBFS; this voice reaches +2.5 dBFS on 25 ms of glottal pulses in the whole film, which
     a 24-bit file would clip. The stop turns down those pulses only (about one second touched in all,
     4.5 dB at most); the loudness does not move. Reported in levels.json.
No gain rides inside a line, no synthetic treble.
"""
import json
import os
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "out", "vo2")
SR = 48000
FILM_S = 605.0
TARGET_LUFS = -18.0
ROOM_DB = -20.0
DRY_FILE_GAIN_DB = -2.0
REEL = ["N0204", "N0503", "N0904", "N0905", "N1101", "N1104"]
REEL_GAP = 3.0
METER = pyln.Meter(SR)


def peaking(f0, gain_db, q):
    a = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / SR
    al = np.sin(w) / (2 * q)
    b = [1 + al * a, -2 * np.cos(w), 1 - al * a]
    aa = [1 + al / a, -2 * np.cos(w), 1 - al / a]
    return np.array(b) / aa[0], np.array(aa) / aa[0]


def shelf(f0, gain_db, high=True):
    a = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / SR
    c, al = np.cos(w), np.sin(w) / 2 * np.sqrt(2)
    s = 1 if high else -1
    b = [a * ((a + 1) + s * (a - 1) * c + 2 * np.sqrt(a) * al), -s * 2 * a * ((a - 1) + s * (a + 1) * c),
         a * ((a + 1) + s * (a - 1) * c - 2 * np.sqrt(a) * al)]
    aa = [(a + 1) - s * (a - 1) * c + 2 * np.sqrt(a) * al, s * 2 * ((a - 1) - s * (a + 1) * c),
          (a + 1) - s * (a - 1) * c - 2 * np.sqrt(a) * al]
    return np.array(b) / aa[0], np.array(aa) / aa[0]


def equalise(x, warm):
    x = signal.sosfilt(signal.butter(4, 70, "high", fs=SR, output="sos"), x)
    stages = [peaking(3000, 1.0 if warm else 2.0, 0.8), shelf(8000, 3.0, True)]
    stages.append(shelf(200, 1.5, False) if warm else peaking(300, -2.5, 0.7))
    for b, a in stages:
        x = signal.lfilter(b, a, x)
    return x


def follower(level, attack_ms, release_ms):
    """One-pole attack and release on a level track (linear)."""
    a, r = np.exp(-1 / (SR * attack_ms / 1000)), np.exp(-1 / (SR * release_ms / 1000))
    out = np.empty_like(level)
    y = 0.0
    for i, v in enumerate(level):
        c = a if v > y else r
        y = c * y + (1 - c) * v
        out[i] = y
    return out


def de_ess(x, max_db=6.0, ratio_db=-6.0):
    """Split band: 5 to 9 kHz is turned down, by up to max_db, while it exceeds the whole signal's level
    plus ratio_db. The rest of the spectrum is untouched."""
    sos = signal.butter(4, [5000, 9000], "band", fs=SR, output="sos")
    band = signal.sosfiltfilt(sos, x)
    eb = follower(np.abs(band), 1, 60)
    ew = follower(np.abs(x), 1, 60)
    over = 20 * np.log10((eb + 1e-9) / (ew + 1e-9)) - ratio_db
    red = np.clip(over, 0, max_db)
    red[ew < 10 ** (-50 / 20)] = 0
    g = 10 ** (-red / 20)
    return x - band * (1 - g), float(red.max())


def compress(x, thresh_db, ratio=2.0, max_db=2.0):
    env = follower(np.abs(x), 15, 150)
    over = np.maximum(0, 20 * np.log10(env + 1e-9) - thresh_db)
    red = np.minimum(over * (1 - 1 / ratio), max_db)
    return x * 10 ** (-red / 20), float(red.max())


def room_ir():
    """A small furnished room: six early reflections in the first 35 ms and a 0.25 s tail. Fixed seed."""
    rng = np.random.default_rng(1887)
    n = int(0.30 * SR)
    ir = np.zeros(n)
    for ms, g in ((7.1, 0.80), (11.3, -0.62), (16.9, 0.55), (22.3, -0.44), (27.7, 0.36), (33.1, 0.30)):
        ir[int(ms * SR / 1000)] += g
    t = np.arange(n) / SR
    tail = rng.standard_normal(n) * 10 ** (-60 * t / 0.25 / 20) * 0.10
    tail[:int(0.030 * SR)] = 0
    ir += tail
    ir = signal.sosfilt(signal.butter(2, [300, 6000], "band", fs=SR, output="sos"), ir)
    return ir / np.sqrt((ir ** 2).sum())


def peak_stop(x, ceiling_db=-2.0, look_ms=1.0):
    """Gain of ceiling/|x| where the signal is over the ceiling, spread over look_ms either side."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = 10 ** (ceiling_db / 20)
    g = np.minimum(1.0, c / np.maximum(np.abs(x), 1e-9))
    n = int(SR * look_ms / 1000)
    g = uniform_filter1d(minimum_filter1d(g, size=2 * n + 1), size=n)
    return x * g, float((g < 0.999).sum() / SR * 1000), float(-20 * np.log10(g.min()))


def lufs(x):
    return float(METER.integrated_loudness(x))


def sibilance(x):
    """How loud the s sounds are against the vowels: 99th percentile of the 10 ms frame level in 5 to 9 kHz,
    less the 95th percentile of the whole-signal frame level, over sounding frames, in dB."""
    f, t, S = signal.stft(x, SR, nperseg=960, noverlap=480)
    P = np.abs(S) ** 2
    hi, tot = P[(f >= 5000) & (f < 9000)].sum(0), P.sum(0)
    on = tot > tot.max() * 1e-5
    return float(10 * np.log10(np.percentile(hi[on], 99) / np.percentile(tot[on], 95)))


def main():
    timing = json.load(open(os.path.join(HERE, "timing2.json")))
    n = int(FILM_S * SR)
    takes = {}
    for s in timing["takes"]:
        if s["file"] not in takes:
            takes[s["file"]], sr = sf.read(os.path.join(OUT, s["file"]), dtype="float64")
            assert sr == SR
    dry = np.zeros(n)
    wet = np.zeros(n)
    ir = room_ir()
    report = {"target_lufs": TARGET_LUFS, "lines": []}
    by_line = {}
    for s in timing["takes"]:      # a take is one call: a whole line, a cued piece, or what follows a held pause
        by_line.setdefault(s["line"], []).append(s)
    max_deess = max_comp = 0.0
    for line in timing["lines"]:
        a = int(round(line["start"] * SR))
        seg = np.zeros(int(round(line["duration"] * SR)) + int(0.5 * SR))  # half a second for the room to end
        for s in by_line[line["id"]]:
            i = int(round(s["start"] * SR)) - a
            y = takes[s["file"]]
            seg[i:i + len(y)] += y
        dry[a:a + len(seg)] += seg
        warm = line["seq"] == "S02"
        x = equalise(seg, warm)
        x, r1 = de_ess(x)
        x *= 10 ** ((TARGET_LUFS - lufs(x)) / 20)
        x, r2 = compress(x, thresh_db=-11.0)
        if warm:
            x = x + signal.fftconvolve(x, ir)[:len(x)] * 10 ** (ROOM_DB / 20)
        x *= 10 ** ((TARGET_LUFS - lufs(x)) / 20)
        wet[a:a + len(x)] += x
        max_deess, max_comp = max(max_deess, r1), max(max_comp, r2)
        report["lines"].append({"id": line["id"], "seq": line["seq"], "dry_lufs": round(lufs(seg), 2),
                                "lufs": round(lufs(x), 2), "peak_dbfs": round(20 * np.log10(np.abs(x).max()), 2),
                                "de_ess_max_db": round(r1, 2), "compressor_max_db": round(r2, 2), "room": warm})
    wet, stop_ms, stop_db = peak_stop(wet)
    # This voice's loudest glottal pulses reach +0.4 dBFS as the model makes them; a 24-bit file would clip.
    # The dry stem is written 2 dB down, uniformly (reported as dry_file_gain_db). Nothing else is done to it.
    sf.write(os.path.join(OUT, "narration_dry.wav"), (dry * 10 ** (DRY_FILE_GAIN_DB / 20)).astype(np.float32), SR, subtype="PCM_24")
    sf.write(os.path.join(OUT, "narration.wav"), wet.astype(np.float32), SR, subtype="PCM_24")

    for line, r in zip(timing["lines"], report["lines"]):  # as delivered, after the peak stop
        i, j = int(round(line["start"] * SR)), int(round(line["end"] * SR)) + int(0.5 * SR)
        r["lufs"] = round(lufs(wet[i:j]), 2)
        r["peak_dbfs"] = round(20 * np.log10(np.abs(wet[i:j]).max()), 2)
    L = np.array([r["lufs"] for r in report["lines"]])
    D = np.array([r["dry_lufs"] for r in report["lines"]])
    up = signal.resample_poly(wet, 4, 1)
    report["summary"] = {
        "stem_integrated_lufs": round(lufs(wet), 2), "dry_integrated_lufs": round(lufs(dry), 2),
        "line_lufs_min": float(L.min()), "line_lufs_max": float(L.max()), "line_lufs_spread": round(float(L.max() - L.min()), 2),
        "dry_line_lufs_min": float(D.min()), "dry_line_lufs_max": float(D.max()),
        "dry_line_lufs_spread": round(float(D.max() - D.min()), 2),
        "stem_true_peak_dbtp": round(20 * np.log10(np.abs(up).max()), 2),
        "dry_peak_dbfs": round(20 * np.log10(np.abs(dry).max()) + DRY_FILE_GAIN_DB, 2), "dry_file_gain_db": DRY_FILE_GAIN_DB,
        "peak_stop_ms_touched": round(stop_ms, 1), "peak_stop_max_db": round(stop_db, 2),
        "de_ess_max_db": round(max_deess, 2), "compressor_max_db": round(max_comp, 2),
        "sibilants_under_vowels_dry_db": round(sibilance(dry), 1),
        "sibilants_under_vowels_stem_db": round(sibilance(wet), 1),
    }

    # Reel: six lines from the processed stem, each with its own inner timing, three seconds between.
    by_id = {l["id"]: l for l in timing["lines"]}
    parts, marks, t = [np.zeros(int(1.0 * SR))], [], 1.0
    for lid in REEL:
        l = by_id[lid]
        a, b = int(round(l["start"] * SR)), int(round(l["end"] * SR)) + int(0.4 * SR)
        parts += [wet[a:b], np.zeros(int(REEL_GAP * SR))]
        marks.append({"id": lid, "at": round(t, 1), "text": l["text"]})
        t += (b - a) / SR + REEL_GAP
    reel = np.concatenate(parts)
    sf.write(os.path.join(OUT, "reel.wav"), reel.astype(np.float32), SR, subtype="PCM_24")
    report["reel"] = {"seconds": round(len(reel) / SR, 1), "lines": marks}

    if "--no-asr" not in sys.argv:  # what a recogniser hears in each line of the finished stem
        sys.path.insert(0, HERE)
        import record2 as record
        two = record.ears()
        misses = []
        for line, r in zip(timing["lines"], report["lines"]):
            a, b = int(round((line["start"] - 0.3) * SR)), int(round((line["end"] + 0.3) * SR))
            for name, asr in zip(("base.en", "small.en"), two):
                heard = record.hear(asr, wet[a:b].astype(np.float32))
                ok = record.norm_words(heard) == record.norm_words(line["text"])
                r["heard_" + name] = heard
                r["ok_" + name] = ok
                if ok:
                    break
            if not r["ok_base.en"]:
                misses.append({"id": line["id"], "base.en": r["heard_base.en"], "small.en": r.get("heard_small.en"),
                               "passes_on_small": r.get("ok_small.en", False)})
        report["summary"]["lines_heard_exactly_base_en"] = sum(r["ok_base.en"] for r in report["lines"])
        report["summary"]["lines_heard_exactly_either"] = sum(r["ok_base.en"] or r.get("ok_small.en", False) for r in report["lines"])
        report["recogniser_misses"] = misses
        json.dump(record._HEARD, open(os.path.join(record.CACHE, "heard.json"), "w"))
    json.dump(report, open(os.path.join(OUT, "levels.json"), "w"), indent=1, ensure_ascii=False)
    print(json.dumps(report["summary"], indent=1))
    print(json.dumps(report["reel"], indent=1))
    for m in report.get("recogniser_misses", []):
        print(m)


if __name__ == "__main__":
    main()
