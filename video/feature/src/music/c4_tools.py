#!/usr/bin/env python3
"""c4_tools.py: the cue writer's bench for cues/c4.py (S10 to S12). Nobody can hear; this is how it is listened to.

    out/venv/bin/python src/music/c4_tools.py s10|s11|s12|LO HI   render that window of c4 alone and measure it:
                                              loudness every 1.25 s, the voice margins, clicks; a picture
                                              (spectrogram, loudness curve, sentences) in out/music/checks/
    out/venv/bin/python src/music/c4_tools.py --lines            the two players of S10 and the one line of S11,
                                              each rendered alone: cents and arrival of every note
    out/venv/bin/python src/music/c4_tools.py --tune             every plucked and tongued note alone: write its correction
                                              in cents to c4_tune.json (read by the cue)
    out/venv/bin/python src/music/c4_tools.py --balance          the last chord alone: its four stems against the shares
    out/venv/bin/python src/music/c4_tools.py --excerpts         ten-second excerpts for the director, from the rendered cue

Windows are rendered from c4's notes only (out/tmp/c4/), so a section can be heard again in a minute instead of
the whole cue in six. The numbers that go in the report come from check_cue.py on the full render.
"""
import importlib.util
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import proof as P                                             # noqa: E402
import themes as T                                            # noqa: E402
from orchestra import SECTIONS, Orchestra, detect_f0          # noqa: E402

SR = T.SR
TMP = os.path.join(T.FEATURE, "out", "tmp", "c4")
CHECKS = os.path.join(T.FEATURE, "out", "music", "checks")
EXC = os.path.join(T.FEATURE, "out", "music", "excerpts")
VOICE = os.path.join(T.FEATURE, "out", "vo", "narration.wav")
WINDOWS = {"s10": (452.0, 497.0), "s11": (511.0, 552.0), "s12": (559.0, 605.0), "title": (530.0, 546.0),
           "chaconne": (582.5, 605.0), "pizz": (559.0, 584.0)}


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def cue():
    spec = importlib.util.spec_from_file_location("cue_c4", os.path.join(HERE, "cues", "c4.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def orchestra(keep=None):
    o = Orchestra(sr=SR, seed=T.SEED)
    cue().build(o)
    if keep:
        o.notes = [n for n in o.notes if keep(n)]
        for i, n in enumerate(o.notes):
            n["idx"] = i
    return o


def kweight(x):
    k = sosfilt(butter(2, 38.0, "high", fs=SR, output="sos"), x.astype(np.float64), axis=0)
    return k + 0.58 * sosfilt(butter(2, 1500.0, "high", fs=SR, output="sos"), k, axis=0)


def momentary(x):
    k = kweight(x)
    p = np.concatenate([[0.0], np.cumsum(np.sum(k ** 2, axis=1))])
    w = int(0.4 * SR)
    return -0.691 + 10 * np.log10(np.maximum((p[w:] - p[:-w]) / w, 1e-14)), w


def band(x, lo=1000.0, hi=4000.0):
    return sosfilt(butter(4, [lo, hi], "band", fs=SR, output="sos"), x.astype(np.float64), axis=0)


def margins(mix, lo, hi):
    v, _ = sf.read(VOICE, dtype="float32", start=int(lo * SR), stop=int(hi * SR))
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    mb, vb = band(mix[:len(v)]), band(v)
    rows = []
    for s0, s1, sid in T.spoken():
        if s1 <= lo or s0 >= hi:
            continue
        i0, i1 = int((max(s0, lo) - lo) * SR), int((min(s1, hi) - lo) * SR)
        v_db, m_db = db(P.rms(vb[i0:i1])), db(P.rms(mb[i0:i1]))
        hop = int(0.4 * SR)
        wins = [db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])) for j in range(i0, i1 - hop + 1, hop)
                if db(P.rms(vb[j:j + hop])) > v_db - 15]
        rows.append((sid, s0, s1, v_db - m_db, min(wins) if wins else 0.0))
        print(f"voice {sid} {s0:7.2f}-{s1:7.2f}  1-4 kHz margin {v_db - m_db:5.1f} dB  least 400 ms {rows[-1][4]:5.1f}  "
              f"at the mix gain {v_db - m_db - T.MIX_GAIN_DB:5.1f}")
    return rows, v


def picture(mix, lo, hi, path, title):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    mo, w = momentary(mix)
    t = lo + (np.arange(len(mo)) + w / 2) / SR
    m = mix.mean(axis=1)
    fig, ax = plt.subplots(2, 1, figsize=(17, 8), sharex=True, gridspec_kw=dict(height_ratios=[3, 1.3]))
    ax[0].specgram(m + 1e-9, NFFT=4096, Fs=SR, noverlap=3072, xextent=(lo, hi), cmap="magma", vmin=-125, vmax=-45)
    ax[0].set_yscale("symlog", linthresh=200)
    ax[0].set_ylim(40, 8000)
    ax[0].set_yticks([50, 100, 200, 400, 800, 1600, 3200, 6400])
    ax[0].set_yticklabels(["50", "100", "200", "400", "800", "1.6k", "3.2k", "6.4k"])
    ax[0].set_title(title)
    for s0, s1, sid in T.spoken():
        if s1 > lo and s0 < hi:
            for a in ax:
                a.axvspan(s0, s1, color="#4fa3ff", alpha=0.16, lw=0)
            ax[1].text(max(s0, lo), -19, sid[1:], fontsize=7, color="#205080")
    ax[1].plot(t[::480], mo[::480], color="k", lw=1)
    ax[1].set_ylim(-62, -18)
    ax[1].set_ylabel("momentary LUFS")
    ax[1].grid(alpha=0.3)
    ax[1].set_xticks(np.arange(np.ceil(lo / 2.5) * 2.5, hi, 2.5))
    ax[1].tick_params(axis="x", labelsize=7)
    fig.tight_layout()
    fig.savefig(path, dpi=85)
    plt.close(fig)


def window(lo, hi, label):
    os.makedirs(TMP, exist_ok=True)
    o = orchestra()
    st = o.render(length_s=hi - lo, start_s=lo)
    mix = sum(st[s] for s in SECTIONS)
    sf.write(os.path.join(TMP, f"{label}.wav"), mix, SR, subtype="FLOAT")
    np.save(os.path.join(TMP, f"{label}.t0.npy"), np.array([lo, hi]))
    mo, w = momentary(mix)
    step = 1.25
    row = []
    t = np.ceil(lo / step) * step
    while t + step <= hi:
        i0, i1 = int((t - lo) * SR), int((t + step - lo) * SR) - w
        row.append(f"{t:7.2f} {mo[i0:max(i0 + 1, i1)].max():5.1f}")
        t += step
    print("momentary max LUFS per half bar:")
    for i in range(0, len(row), 8):
        print("   " + "   ".join(row[i:i + 8]))
    margins(mix, lo, hi)
    notes = [n for n in o.notes if lo <= n["start"] < hi]
    allow = [n["start"] - lo for n in notes]
    print("clicks:", P.clicks(mix, allow), " correlation:", round(P.correlation(mix), 2), " peak dBFS", round(db(np.abs(mix).max()), 1))
    for s in SECTIONS:
        print(f"   {s:<22} rms {db(P.rms(st[s])):6.1f} dBFS")
    os.makedirs(CHECKS, exist_ok=True)
    picture(mix, lo, hi, os.path.join(CHECKS, f"c4_{label}.png"), f"c4 {label}  {lo:g} to {hi:g} s  (blue: the voice)")


def track(x, t0, notes):
    rows = []
    for n in notes:
        w = n["x"].get("written", n["start"])
        dur = n["dur"] - (w - n["start"])
        f = T.hz(n["pitch"])
        a, b = int((w - t0 + min(0.5, 0.3 * dur)) * SR), int((w - t0 + min(dur - 0.1, 3.0)) * SR)
        f0 = detect_f0(x[a:b], SR, lo=f / 1.9, hi=f * 1.9)
        arrive = None
        for i in range(int((w - t0 - 0.3) * SR), int((w - t0 + 0.6) * SR), int(0.01 * SR)):
            if i < 0:
                continue
            g = detect_f0(x[i:i + int(0.05 * SR)], SR, lo=f / 1.9, hi=f * 1.9)
            if g and abs(1200 * np.log2(g / f)) < 50:
                arrive = (i + int(0.025 * SR)) / SR + t0
                break
        rows.append((T.name(n["pitch"]), w, None if not f0 else 1200 * np.log2(f0 / f), None if arrive is None else 1000 * (arrive - w)))
    return rows


def lines():
    for voice, lo, hi in (("two.vn", 452.0, 495.0), ("two.va", 452.0, 495.0), ("line", 538.0, 551.0), ("ask", 511.0, 533.0)):
        o = orchestra(lambda n: str(n["x"].get("voice", "")).startswith(voice) and lo <= n["start"] < hi and n["x"].get("tag") != "Q_complete")
        x = o.render(length_s=hi - lo, start_s=lo, hall=False)["mix"].mean(axis=1).astype(np.float64)
        print(voice)
        for nm, w, cents, late in track(x, lo, o.notes):
            print(f"   {nm:<4} written {w:8.3f}   {'%+5.1f cents' % cents if cents is not None else '   ?      '}   "
                  f"{'arrives %+4.0f ms' % late if late is not None else 'arrival not found'}")
        if voice == "ask":
            env = [db(P.rms(x[int((t - lo) * SR):int((t + 0.5 - lo) * SR)])) for t in np.arange(512.0, 532.0, 0.5)]
            print("   horn level every half second, dBFS:", " ".join(f"{v:.0f}" for v in env))


def balance():
    c = cue()
    o = Orchestra(sr=SR, seed=T.SEED)
    share = T.shares(3)
    want = T.belief_targets(share)
    for choir, inst, pitch, players, kw in T.VOICING[100]:
        kw = dict(kw)
        if pitch % 12 == 5:
            pitch += 1
        g = c.FINAL_TRIM[T.CHOIRS.index(choir)] + kw.pop("gain_db", 0.0)
        if choir == "harp_keys_percussion":
            o.note(inst, pitch, 0.0, 3.3, 0.48, "sus", gain_db=g, **kw)
        elif inst in c.WINDS:
            o.note(inst, pitch, 0.0, 3.3, 0.49, "sus", attack=0.25, release=0.6, gain_db=g, **kw)
        else:
            o.note(inst, pitch, 0.0, 3.3, 0.49, "sus", attack=0.3, release=0.7, players=players, gain_db=g, **kw)
    st = o.render(length_s=4.0, start_s=0.0)
    a, b = int(0.5 * SR), int(2.0 * SR)                         # the chord at its level, before it decays
    lv = [10 * np.log10(np.mean(np.square(st[s][a:b], dtype=np.float64)) + 1e-30) for s in T.CHOIRS]
    ref = lv[int(np.argmax(want))]
    amp = [10 ** ((v - ref) / 20) for v in lv]
    tot = sum(amp)
    print("choir                   share   target dB   measured dB   error    share as measured")
    for i, s in enumerate(T.CHOIRS):
        print(f"{s:<22} {100 * share[i]:6.2f}   {want[i]:8.2f}   {lv[i] - ref:10.2f}   {lv[i] - ref - want[i]:+6.2f}   {100 * amp[i] / tot:6.2f}")
    print("trims to use:", [round(c.FINAL_TRIM[i] - (lv[i] - ref - want[i]), 2) for i in range(4)])


def tune(rounds=2):
    """Measure every short note of the cue alone and write the correction each needs to c4_tune.json."""
    path = os.path.join(HERE, "c4_tune.json")
    for r in range(rounds):
        c = cue()
        o = orchestra()
        table = dict(c.TUNE)
        short = [n for n in o.notes if n["art"] in ("pizz", "stac", "mute", "spic")]
        rows = P.check_pitches(None, short)
        worst, changed = 0.0, 0
        for n, row in zip(short, rows):
            cents = row["cents"]
            worst = max(worst, abs(cents))
            if 7.0 < abs(cents) < 60.0:
                k = c.tune_key(n)
                table[k] = round(table.get(k, 0.0) - cents, 1)
                changed += 1
        json.dump(dict(sorted(table.items())), open(path, "w"), indent=0)
        print(f"tune, pass {r + 1}: {len(short)} short notes, worst {worst:.1f} cents, {changed} corrected, {len(table)} in the table")
        if not changed:
            break


def hits():
    """Every note marked hit=True, alone and dry: when its sound begins against its frame."""
    o = orchestra()
    rows = []
    for n in [n for n in o.notes if n["x"].get("hit")]:
        q = Orchestra(sr=SR, seed=T.SEED)
        q.notes = [dict(n, idx=0)]
        t0 = n["start"] - 0.1
        x = np.abs(q.render(0.6, start_s=t0, hall=False)["mix"]).max(axis=1)
        on = np.argmax(x > 0.1 * x.max()) / SR - 0.1
        first = np.argmax(x > 0.003 * x.max()) / SR - 0.1
        rows.append((n["start"], n["inst"], T.name(n["pitch"]), T.on_frame(n["start"]), 1000 * first, 1000 * on))
    for r in rows:
        print(f"   {r[0]:8.3f} {r[1]:<13}{r[2]:<4} on a frame: {r[3]}   first sound {r[4]:+5.1f} ms   a tenth of its height {r[5]:+5.1f} ms")
    print(f"hits: {len(rows)}; earliest first sound {min(r[4] for r in rows):+.1f} ms; latest tenth-height {max(r[5] for r in rows):+.1f} ms; "
          f"all on frames: {all(r[3] for r in rows)}")


def excerpts():
    folder = os.path.join(T.FEATURE, "out", "music", "cues", "c4")
    meta = json.load(open(os.path.join(folder, "meta.json")))
    mix = sum(sf.read(os.path.join(folder, s + ".wav"), dtype="float32")[0] for s in SECTIONS)
    t0 = meta["t0"]
    gain = 10 ** (T.MIX_GAIN_DB / 20)
    mo, w = momentary(mix)
    os.makedirs(EXC, exist_ok=True)
    for name, lo, hi in (("c4_two_players_the_years_472.5_to_486.5", 472.5, 486.5),
                         ("c4_horn_then_Q_complete_and_the_one_line_529.0_to_541.0", 529.0, 541.0),
                         ("c4_chaconne_thirteen_to_the_last_chord_583.0_to_605.0", 583.0, 605.0)):
        a, b = int((lo - t0) * SR), int((hi - t0) * SR)
        x = mix[a:b] * gain
        v, _ = sf.read(VOICE, dtype="float32", start=int(lo * SR), stop=int(hi * SR))
        v = v if v.ndim == 2 else np.stack([v, v], axis=1)
        sf.write(os.path.join(EXC, name + "_music.wav"), x, SR, subtype="PCM_24")
        y = x.copy()
        y[:len(v)] += v
        sf.write(os.path.join(EXC, name + "_with_voice.wav"), y, SR, subtype="PCM_24")
        print("excerpt", name, f"peak {db(np.abs(x).max()):.1f} dBFS, momentary max {mo[a:b - w].max() + T.MIX_GAIN_DB:.1f} LUFS "
              f"(music at the mix gain of +{T.MIX_GAIN_DB:g} dB; _with_voice adds narration.wav as it is)")


def main(argv):
    if "--lines" in argv:
        return lines()
    if "--tune" in argv:
        return tune()
    if "--hits" in argv:
        return hits()
    if "--balance" in argv:
        return balance()
    if "--excerpts" in argv:
        return excerpts()
    if argv[0] in WINDOWS:
        lo, hi = WINDOWS[argv[0]]
        return window(lo, hi, argv[0])
    lo, hi = float(argv[0]), float(argv[1])
    window(lo, hi, f"{lo:g}_{hi:g}")




def variations(label="chaconne"):
    """The thirteen, each measured inside its own half bar (from the last window rendered with that label)."""
    lo, hi = np.load(os.path.join(TMP, f"{label}.t0.npy"))
    mix, _ = sf.read(os.path.join(TMP, f"{label}.wav"), dtype="float32")
    mo, w = momentary(mix)
    row = []
    for k in range(1, 14):
        t = T.ev(f"m-variation-{k:02d}")[0]
        i0, i1 = int((t - lo) * SR), int((t + 1.25 - lo) * SR) - w
        row.append(f"{k}:{mo[i0:i1].max():.1f}")
    print("variations, momentary max LUFS:  " + "  ".join(row))
    for name, a, b in (("599.75-601.0", 599.75, 601.0), ("601.0-602.5", 601.0, 602.5), ("602.5-604", 602.5, 604.0), ("604-605", 604.0, 605.0)):
        i0, i1 = int((a - lo) * SR), int((b - lo) * SR) - w
        print(f"   {name}: {mo[i0:i1].max():.1f}", end="")
    print()


if __name__ == "__main__":
    if "--variations" in sys.argv:
        variations()
    else:
        main(sys.argv[1:])
