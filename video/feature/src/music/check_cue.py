#!/usr/bin/env python3
"""check_cue.py: measure a rendered cue. Nobody can hear; this is how a cue is listened to.

    out/venv/bin/python src/music/check_cue.py c01 [--from 10 --to 34] [--no-pitch]

Reads out/music/cues/<id>/ (render it first). Writes out/music/checks/<id>.json, <id>.png (spectrogram with the
note names and the narration marked) and prints:
  pitch      every pitched note re-rendered alone and dry: cents from the written pitch, the file, the repitch
  line       an unaccompanied line tracked in the cue itself: cents and the moment each note arrives
  loudness   per bar: momentary maximum and the players written; the cue's integrated and short-term maximum
  voice      under every sentence: music against voice in 1 to 4 kHz, and in 400 ms windows (M13: 12 dB)
  clicks     bursts that are not a written attack; jumps
  space      stereo correlation, mono loss, the level left 8 s after the last note
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import proof as P                                             # noqa: E402
import render_score as RS                                     # noqa: E402
import themes as T                                            # noqa: E402
from orchestra import INSTRUMENTS, SECTIONS, detect_f0        # noqa: E402

SR = T.SR
OUT = os.path.join(T.FEATURE, "out", "music", "checks")
VOICE = os.path.join(T.FEATURE, "out", "vo", "narration.wav")


def band(x, lo=1000.0, hi=4000.0):
    return sosfilt(butter(4, [lo, hi], "band", fs=SR, output="sos"), x.astype(np.float64), axis=0)


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def track(x, t0, notes):
    """An unaccompanied line: median cents of each note and the time its pitch arrives (first 30 ms frame
    within 50 cents of the written pitch, searching from 0.3 s before the written start)."""
    rows = []
    for n in notes:
        n = dict(n, dur=n["dur"] - (n["x"].get("written", n["start"]) - n["start"]), start=n["x"].get("written", n["start"]))
        f = T.hz(n["pitch"])
        a = int((n["start"] - t0 + min(0.5, 0.3 * n["dur"])) * SR)
        b = int((n["start"] - t0 + min(n["dur"] - 0.1, 3.0)) * SR)
        f0 = detect_f0(x[a:b], SR, lo=f / 1.9, hi=f * 1.9)
        cents = 1200 * np.log2(f0 / f) if f0 else None
        arrive = None
        hop = int(0.01 * SR)
        for i in range(int((n["start"] - t0 - 0.3) * SR), int((n["start"] - t0 + 0.6) * SR), hop):
            g = detect_f0(x[i:i + int(0.05 * SR)], SR, lo=f / 1.9, hi=f * 1.9)
            if g and abs(1200 * np.log2(g / f)) < 50:
                arrive = (i + int(0.025 * SR)) / SR + t0
                break
        rows.append(dict(name=T.name(n["pitch"]), written=n["start"], cents=None if cents is None else round(float(cents), 1),
                         arrives=None if arrive is None else round(arrive, 3),
                         late_ms=None if arrive is None else round(1000 * (arrive - n["start"]))))
    return rows


def main(argv):
    cid = argv[0]
    mods = RS.load_cues()
    o, problems = RS.build_all(mods)
    notes = RS.cue_notes(o, cid)
    meta = json.load(open(os.path.join(RS.OUT, "cues", cid, "meta.json")))
    st = {s: sf.read(os.path.join(RS.OUT, "cues", cid, s + ".wav"), dtype="float32")[0] for s in SECTIONS}
    t0 = meta["t0"]
    lo = float(argv[argv.index("--from") + 1]) if "--from" in argv else t0
    hi = float(argv[argv.index("--to") + 1]) if "--to" in argv else meta["t1"]
    a, b = int(round((lo - t0) * SR)), int(round((hi - t0) * SR))
    mix = sum(st.values())
    res = dict(cue=cid, window=[lo, hi], lint=problems)
    os.makedirs(OUT, exist_ok=True)

    # ---- pitch of every note against intent
    if "--no-pitch" not in argv:
        rows = P.check_pitches(None, [n for n in notes if lo <= n["start"] < hi])
        res["pitch"] = rows
        bad = [r for r in rows if not r["ok"]]
        worst = max((abs(r["cents"]) for r in rows), default=0)
        print(f"pitch: {len(rows)} notes, worst {worst:.1f} cents, median {np.median([abs(r['cents']) for r in rows]):.1f}, "
              f"largest repitch {max(abs(float(r['shift'])) for r in rows):.2f} semitones, failures {len(bad)}")
        for r in bad:
            print("   FAIL", r)
    # ---- an exposed line, tracked in the cue itself (notes of solo instruments while nothing else sounds)
    solo = [n for n in notes if INSTRUMENTS[n["inst"]]["solo"] and INSTRUMENTS[n["inst"]]["family"] == "strings" and n["art"] == "sus"
            and not any(m is not n and m["inst"] != n["inst"] and m["start"] < n["start"] + 0.6 * n["dur"] and m["start"] + m["dur"] > n["start"]
                        for m in notes)]
    if solo:
        res["line"] = track(mix.mean(axis=1).astype(np.float64), t0, solo)
        for r in res["line"]:
            print("line:", r)
    # ---- loudness
    seg = mix[a:b]
    res["loudness"] = P.loudness(seg)
    print("loudness:", res["loudness"])
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), mix.astype(np.float64), axis=0)
    k = k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)
    p = np.concatenate([[0.0], np.cumsum(np.sum(k ** 2, axis=1))])
    w = int(0.4 * SR)
    mo = -0.691 + 10 * np.log10(np.maximum((p[w:] - p[:-w]) / w, 1e-14))
    bars = []
    for bar in range(int(lo // T.BAR_S) + 1, int(np.ceil(hi / T.BAR_S)) + 1):
        i0, i1 = int(((bar - 1) * T.BAR_S - t0) * SR), int((bar * T.BAR_S - t0) * SR) - w
        if i0 < 0 or i1 <= i0 or i1 > len(mo):
            continue
        t_a, t_b = (bar - 1) * T.BAR_S, bar * T.BAR_S
        players = sum(int(n["x"].get("players", INSTRUMENTS[n["inst"]].get("players", 1))) for n in o.notes
                      if n["start"] < t_b - 0.3 and n["start"] + n["dur"] > t_a + 0.3 and n["art"] in ("sus", "trem", "vib", "mute"))
        bars.append(dict(bar=bar, t=t_a, momentary_max=round(float(mo[i0:i1].max()), 1), players=players))
    res["bars"] = bars
    print("bar: momentary max LUFS (players)  " + "  ".join(f"{r['bar']}:{r['momentary_max']:.0f}({r['players']})" for r in bars))
    # ---- against the voice
    v, vsr = sf.read(VOICE, dtype="float32", start=int(lo * SR), stop=int(hi * SR))
    assert vsr == SR
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    mb, vb = band(seg), band(v[:len(seg)])
    rows = []
    for s0, s1, sid in T.spoken():
        if s1 <= lo or s0 >= hi:
            continue
        i0, i1 = int((max(s0, lo) - lo) * SR), int((min(s1, hi) - lo) * SR)
        m_db, v_db = db(P.rms(mb[i0:i1])), db(P.rms(vb[i0:i1]))
        hop = int(0.4 * SR)
        margins = [db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])) for j in range(i0, i1 - hop + 1, hop)
                   if db(P.rms(vb[j:j + hop])) > v_db - 15]
        full = db(P.rms(v[i0:i1])) - db(P.rms(seg[i0:i1]))
        rows.append(dict(id=sid, t0=s0, t1=s1, voice_1_4k_db=round(v_db, 1), music_1_4k_db=round(m_db, 1), margin_db=round(v_db - m_db, 1),
                         windows=len(margins), windows_under_12=int(sum(m < 12 for m in margins)),
                         least_window_db=round(min(margins), 1) if margins else None, voice_over_music_db=round(full, 1),
                         at_mix_gain=dict(margin_db=round(v_db - m_db - T.MIX_GAIN_DB, 1),
                                          least_window_db=round(min(margins) - T.MIX_GAIN_DB, 1) if margins else None,
                                          voice_over_music_db=round(full - T.MIX_GAIN_DB, 1))))
    res["voice"] = rows
    for r in rows:
        g = r["at_mix_gain"]
        print(f"voice: {r['id']} {r['t0']:.2f}-{r['t1']:.2f}  1-4 kHz margin {r['margin_db']:.1f} dB (least 400 ms window {r['least_window_db']}); "
              f"at the mix gain {g['margin_db']:.1f} (least {g['least_window_db']}); voice over music, full band, at the mix gain {g['voice_over_music_db']:.1f} dB")
    # ---- clicks, space, tail
    allow = [n["start"] - lo for n in notes if n["art"] in ("pizz", "spic", "stac") or INSTRUMENTS[n["inst"]]["family"] == "struck"]
    res["clicks"] = P.clicks(seg, allow)
    res["correlation"] = dict(full=P.correlation(seg), below_120_hz=P.correlation(seg, hi=120.0))
    res["mono_loss_db"] = round(db(P.rms(seg.mean(axis=1))) - db(np.sqrt(0.5 * (P.rms(seg[:, 0]) ** 2 + P.rms(seg[:, 1]) ** 2))), 2)
    res["end_level_dbfs"] = round(db(P.rms(mix[-int(0.5 * SR):])), 1)
    res["stems"] = {s: dict(rms_dbfs=round(db(P.rms(st[s][a:b])), 1), lateral=P.lateral(st[s][a:b])) for s in SECTIONS if np.any(st[s][a:b])}
    print("clicks:", res["clicks"], " correlation:", res["correlation"], " mono loss dB:", res["mono_loss_db"],
          " level at the end of the file dBFS:", res["end_level_dbfs"])
    print("stems:", res["stems"])
    marks = [(n["start"] - lo, T.name(n["pitch"])) for n in notes if n["x"].get("tag", "").startswith("Q") and lo <= n["start"] < hi]
    marks += [(s0 - lo, "v") for s0, s1, _ in T.spoken() if lo <= s0 < hi]
    P.spectrogram(seg, os.path.join(OUT, cid + ".png"), f"{cid}  {lo:g} to {hi:g} s   (v = a sentence begins)", marks)
    json.dump(res, open(os.path.join(OUT, cid + ".json"), "w"), indent=1, default=float)


if __name__ == "__main__":
    main(sys.argv[1:])
