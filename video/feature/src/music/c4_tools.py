#!/usr/bin/env python3
"""c4_tools.py: the cue writer's bench for cues/c4.py (S10 to S13, 470.458 to 660 s). Nobody can hear; this is how
it is listened to. Third pass: the final round 3 lock, 660 s, the storyteller's voice (out/vo4).

    out/venv/bin/python src/music/c4_tools.py s10|duo|years|s11|top|stops|foot|cases|end|LO HI
                                              render that window of c4 alone and measure it: loudness every 1.25 s,
                                              the voice margins, ruling 44's holes, clicks; a picture (spectrogram,
                                              loudness curve, sentences) in out/music/checks/
    out/venv/bin/python src/music/c4_tools.py --score            the cue printed as a score, voice by voice
    out/venv/bin/python src/music/c4_tools.py --lines            the two players of S10, the horn and the one line,
                                              each rendered alone: cents and arrival of every note
    out/venv/bin/python src/music/c4_tools.py --eleven           the nine who join the two, each alone: its level
    out/venv/bin/python src/music/c4_tools.py --tune             every plucked and tongued note alone: write its correction
                                              in cents to c4_tune.json (read by the cue)
    out/venv/bin/python src/music/c4_tools.py --balance          the last chord alone: its four stems against the shares
    out/venv/bin/python src/music/c4_tools.py --excerpts         listening excerpts for the owner, from the rendered cue
    out/venv/bin/python src/music/c4_tools.py --render           the whole cue to out/music/cues/c4/ (as render_score.py c4 would)
    out/venv/bin/python src/music/c4_tools.py --check            the rendered cue measured: lint, pitch of every note, passages,
                                              each sentence (LU under the voice, 1 to 4 kHz room), ruling 44 (no stretch
                                              over 1.5 s under -60 dBFS outside src/edit/silences.json; with c3's stems
                                              across the keys), clicks, the end
    out/venv/bin/python src/music/c4_tools.py --asr              the voice over the rendered cue, given to the recogniser
    out/venv/bin/python src/music/c4_tools.py --hits             every hit point alone: its first sound against its frame

Windows are rendered from c4's notes only (out/tmp/c4/), so a section can be heard again in a minute instead of
the whole cue in eight. themes.FILM_S is the composer's and may still say 605: this tool reads the length from
events.json and sets it for its own run only.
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
T.FILM_S = float(T.events()["meta"]["seconds"])                # themes.FILM_S is the composer's and may still say 605:
                                                              # the length is read from events.json for this run only
TMP = os.path.join(T.FEATURE, "out", "tmp", "c4")
CHECKS = os.path.join(T.FEATURE, "out", "music", "checks")
EXC = os.path.join(T.FEATURE, "out", "music", "excerpts")
VOICE = os.path.join(T.FEATURE, "out", "vo4", "narration.wav")       # the storyteller's voice, as placed
WINDOWS = {"s10": (469.5, 532.5), "duo": (469.5, 492.5), "years": (492.5, 532.5), "s11": (535.5, 575.0), "title": (555.0, 575.0),
           "horn": (535.5, 558.0), "top": (579.5, 598.0), "stops": (594.5, 618.0), "foot": (616.5, 628.0), "cases": (626.5, 648.5),
           "end": (636.5, 660.0), "s12": (579.5, 660.0)}
HOLE_DB, HOLE_S = -60.0, 1.5                                  # ruling 44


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
    km, kv = kweight(mix[:len(v)]), kweight(v)
    lk = lambda k, a, b: -0.691 + 10 * np.log10(max(float(np.mean(np.sum(k[a:b] ** 2, axis=1))), 1e-14))   # noqa: E731
    G = T.MIX_GAIN_DB
    rows = []
    for s0, s1, sid in T.spoken():
        if s1 <= lo or s0 >= hi:
            continue
        i0, i1 = int((max(s0, lo) - lo) * SR), int((min(s1, hi) - lo) * SR)
        v_db, m_db = db(P.rms(vb[i0:i1])), db(P.rms(mb[i0:i1]))
        hop = int(0.4 * SR)
        wj = [j for j in range(i0, i1 - hop + 1, hop // 2) if db(P.rms(vb[j:j + hop])) > v_db - 15]
        wins = [db(P.rms(vb[j:j + hop])) - db(P.rms(mb[j:j + hop])) for j in wj]
        t_least = lo + wj[int(np.argmin(wins))] / SR if wins else 0.0
        lu = lk(kv, i0, i1) - lk(km, i0, i1) - G
        rows.append(dict(id=sid, t0=s0, t1=s1, music_lufs=round(lk(km, i0, i1), 1), lu_under=round(lu, 1),
                         room_1_4k=round(v_db - m_db - G, 1), least_400ms=round((min(wins) if wins else 0.0) - G, 1)))
        r = rows[-1]
        flag = ("" if r["music_lufs"] < -90 else "  <-- outside 10..14" if not 10 <= lu <= 14 else "") + \
               ("  <-- band under 12" if r["room_1_4k"] < 12 else "")
        print(f"voice {sid} {s0:7.2f}-{s1:7.2f}  music {r['music_lufs']:6.1f} LUFS (stem)  {lu:5.1f} LU under at +{G:g}   "
              f"1-4 kHz room {r['room_1_4k']:5.1f} dB, least 400 ms {r['least_400ms']:5.1f} at {t_least:6.1f}{flag}")
    return rows, v


def holes(mix, a, t0, t1, quiet=False):
    """Ruling 44. Every stretch of the stem sum (no mix gain) that stays under -60 dBFS (RMS over 100 ms, stepped
    25 ms) for more than 1.5 s, outside the music's named silences (src/edit/silences.json); the quietest 100 ms
    outside them; and the least level in each passage the editor calls thin."""
    sil = json.load(open(os.path.join(T.FEATURE, "src", "edit", "silences.json")))
    w, hop = int(0.1 * SR), int(0.025 * SR)
    p = np.concatenate([[0.0], np.cumsum(np.mean(mix.astype(np.float64) ** 2, axis=1))])
    i0, i1 = max(0, int((t0 - a) * SR)), min(len(mix) - w, int((t1 - a) * SR) - w)
    ts = np.arange(i0, i1, hop)
    lv = 10 * np.log10(np.maximum((p[ts + w] - p[ts]) / w, 1e-20))
    tt = a + ts / SR
    named = np.zeros(len(tt), bool)
    for z in sil["silences"]:
        named |= (tt + 0.1 > z["t0"]) & (tt < z["t1"])
    low = (lv < HOLE_DB) & ~named
    runs, k = [], 0
    while k < len(low):
        if low[k]:
            j = k
            while j < len(low) and low[j]:
                j += 1
            runs.append((round(float(tt[k]), 2), round(float(tt[j - 1] + 0.1), 2), round(float(lv[k:j].min()), 1)))
            k = j
        else:
            k += 1
    bad = [r for r in runs if r[1] - r[0] > HOLE_S]
    q = int(np.argmin(np.where(named, 0.0, lv)))
    out = dict(span=[round(t0, 3), round(t1, 3)], threshold_db=HOLE_DB, longest_allowed_s=HOLE_S, holes=bad, under_threshold=runs,
               quietest_100ms_db=round(float(lv[q]), 1), quietest_at=round(float(tt[q]), 2))
    if not quiet:
        print(f"ruling 44, {t0:g} to {t1:g}: {len(bad)} holes over {HOLE_S} s under {HOLE_DB:g} dBFS; {len(runs)} shorter dips "
              f"{runs[:8]}; quietest 100 ms outside the named silences {out['quietest_100ms_db']} dBFS at {out['quietest_at']}")
        for r in bad:
            print("    HOLE", r)
    return out


def score():
    """The cue as a score: every voice, its notes in order."""
    o = orchestra()
    rows = {}
    for n in o.notes:
        rows.setdefault((n["inst"], str(n["x"].get("voice", "")), n["art"]), []).append(n)
    for key in sorted(rows, key=lambda k: min(n["start"] for n in rows[k])):
        ns = sorted(rows[key], key=lambda n: n["start"])
        print(f"{key[0]} [{key[1]}] {key[2]}: {len(ns)} notes, {ns[0]['start']:.2f} to {ns[-1]['start'] + ns[-1]['dur']:.2f}")
        line = "   "
        for n in ns:
            w = n["x"].get("written", n["start"])
            cell = f"{T.name(n['pitch'])}@{w:.2f}{'~' if n['x'].get('legato') else ''}{'!' if n['x'].get('hit') else ''}  "
            if len(line) + len(cell) > 150:
                print(line)
                line = "   "
            line += cell
        print(line)


def nine():
    """Each of the nine who join the two in S10, alone and dry, 519 to 529: its level, so that they are one level."""
    c = cue()
    for inst, voice, home, trim, kw in c.NINE:
        o = orchestra(lambda n: n["x"].get("voice") == voice and n["start"] > 510)
        x = o.render(length_s=4.0, start_s=522.5, hall=False)["mix"]
        print(f"   {voice:<8}{inst:<11} trim {trim:+5.1f} dB   rms {db(P.rms(x)):6.1f} dBFS   notes {[T.name(n['pitch']) for n in o.notes]}")
    o = orchestra(lambda n: str(n["x"].get("voice", "")).startswith("two.") and n["start"] > 510)
    x = o.render(length_s=4.0, start_s=522.5, hall=False)["mix"]
    print(f"   the two, together: rms {db(P.rms(x)):6.1f} dBFS")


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
    holes(mix, lo, max(lo, T.ev("m-two-players")[0]), hi)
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
    for voice, lo, hi in (("two.vn", 470.0, 531.0), ("two.va", 470.0, 531.0), ("line", 563.0, 587.0), ("ask", 536.0, 557.5)):
        o = orchestra(lambda n: str(n["x"].get("voice", "")).startswith(voice) and lo <= n["start"] < hi and n["x"].get("tag") != "Q_complete")
        x = o.render(length_s=hi - lo, start_s=lo, hall=False)["mix"].mean(axis=1).astype(np.float64)
        print(voice)
        for nm, w, cents, late in track(x, lo, o.notes):
            print(f"   {nm:<4} written {w:8.3f}   {'%+5.1f cents' % cents if cents is not None else '   ?      '}   "
                  f"{'arrives %+4.0f ms' % late if late is not None else 'arrival not found'}")
        if voice == "ask":
            env = [db(P.rms(x[int((t - lo) * SR):int((t + 0.5 - lo) * SR)])) for t in np.arange(536.5, 557.0, 0.5)]
            print("   horn level every half second, dBFS:", " ".join(f"{v:.0f}" for v in env))


def balance():
    """The last chord as the film plays it, its own notes alone (tag belief: without the roll's tune and bass, which
    are also strings): its four stems against the shares, while it falls (0.5 to 2.0 s) and while it stands."""
    t_ch = T.ev("m-final-chord")[0]
    o = orchestra(lambda n: n["x"].get("tag") == "belief")
    st = o.render(length_s=13.0, start_s=t_ch - 0.5)
    share = T.shares(3)
    want = T.belief_targets(share)
    c = cue()
    for a, b in ((0.5, 2.0), (0.5, 2.5), (3.5, 8.0), (8.0, 11.0)):
        i0, i1 = int((0.5 + a) * SR), int((0.5 + b) * SR)
        lv = [10 * np.log10(np.mean(np.square(st[s_][i0:i1], dtype=np.float64)) + 1e-30) for s_ in T.CHOIRS]
        ref = lv[int(np.argmax(want))]
        amp = [10 ** ((v - ref) / 20) for v in lv]
        tot = sum(amp)
        print(f"{a:g} to {b:g} s: shares as measured " + " / ".join(f"{100 * x / tot:.2f}" for x in amp) + "   wanted "
              + " / ".join(f"{100 * x:.2f}" for x in share) + "   error dB " + " ".join(f"{lv[i] - ref - want[i]:+.2f}" for i in range(4)))
        if b <= 2.0:
            print("   trims to use:", [round(c.FINAL_TRIM[i] - (lv[i] - ref - want[i]), 2) for i in range(4)])


def tune(rounds=2):
    """Measure every short note of the cue alone and write the correction each needs to c4_tune.json."""
    path = os.path.join(HERE, "c4_tune.json")
    for r in range(rounds):
        c = cue()
        o = orchestra()
        table = dict(c.TUNE)
        short = [n for n in o.notes if n["art"] in ("pizz", "stac", "mute", "spic") or n["x"].get("tag") == "eleven"
                 or (n["inst"] == "horn" and n["x"].get("voice") == "ask" and n["x"].get("tag") == "Q")]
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
    for old in os.listdir(EXC):                                 # the first pass's excerpts of this cue are stale
        if old.startswith("c4_"):
            os.remove(os.path.join(EXC, old))
    for name, lo, hi in (("c4_the_eleven_493_to_509", 492.5, 509.5), ("c4_all_hundred_question_and_mirror_509_to_531", 509.0, 531.5),
                         ("c4_the_page_three_stops_594_to_618", 594.0, 618.0), ("c4_the_invitation_and_the_credits_636_to_660", 636.0, 660.0)):
        a, b = int((lo - t0) * SR), int((hi - t0) * SR)
        x = mix[a:b] * gain
        v, _ = sf.read(VOICE, dtype="float32", start=int(lo * SR), stop=int(hi * SR))
        v = v if v.ndim == 2 else np.stack([v, v], axis=1)
        y = x.copy()
        y[:len(v)] += v[:len(y)]
        sf.write(os.path.join(EXC, name + ".wav"), y, SR, subtype="PCM_24")
        print("excerpt", name, f"peak {db(np.abs(x).max()):.1f} dBFS, momentary max {mo[a:b - w].max() + T.MIX_GAIN_DB:.1f} LUFS "
              f"(music at the mix gain of +{T.MIX_GAIN_DB:g} dB, with out/vo4/narration.wav as it is)")


def render():
    """The whole cue to out/music/cues/c4/, as render_score.py writes it (40 s pieces, float stems, meta.json).
    Only c4 is built: no line of c3 is slurred across the cut at 470.458, so the audio is what the runner would make."""
    import time
    import render_score as RS
    o = orchestra()
    for n in o.notes:
        n["x"]["cue"] = "c4"
    notes = o.notes
    folder = os.path.join(T.FEATURE, "out", "music", "cues", "c4")
    a = max(0.0, np.floor(min(n["start"] for n in notes) - 0.5))
    b = min(T.FILM_S, max(n["start"] + (n["dur"] if n["x"].get("damp") or n["inst"] not in RS.RING else RS.RING[n["inst"]])
                          for n in notes) + 8.0)
    os.makedirs(folder, exist_ok=True)
    files = {s: sf.SoundFile(os.path.join(folder, s + ".wav"), "w", SR, 2, "FLOAT") for s in SECTIONS}
    t, clock = a, time.time()
    while t < b - 1e-6:
        length = min(RS.CHUNK_S, b - t)
        st = o.render(length_s=length, start_s=t)
        for s in SECTIONS:
            files[s].write(st[s][:int(round(length * SR))])
        t += length
    for f in files.values():
        f.close()
    json.dump(dict(cue="c4", t0=a, t1=b, range=list(cue().RANGE), notes=len(notes), digest="c4_tools"), open(os.path.join(folder, "meta.json"), "w"))
    print(f"c4: {len(notes)} notes, {a:.1f} to {b:.1f} s, rendered in {time.time() - clock:.0f} s")


def check():
    """The rendered cue, measured: lint, pitch of every note, loudness, the voice, clicks, space. Writes
    out/music/checks/c4.json and c4.png."""
    c = cue()
    o = orchestra()
    folder = os.path.join(T.FEATURE, "out", "music", "cues", "c4")
    meta = json.load(open(os.path.join(folder, "meta.json")))
    st = {s: sf.read(os.path.join(folder, s + ".wav"), dtype="float32")[0] for s in SECTIONS}
    mix = sum(st.values())
    t0, t1 = meta["t0"], meta["t1"]
    res = dict(cue="c4", window=[t0, t1], notes=len(o.notes))
    # lint, as the runner does it
    problems = []
    for n in o.notes:
        where = f"{n['inst']} {T.name(n['pitch'])} at {n['start']:.3f}"
        if not (c.RANGE[0] - 1e-6 <= n["start"] < c.RANGE[1]):
            problems.append(where + " starts outside the cue's range")
        top = max(v for _, v in n["dyn"]) if isinstance(n["dyn"], list) else n["dyn"]
        if top > T.CEILING[T.sequence_of(n["start"])] + 1e-6:
            problems.append(where + f" is written at {top:.2f}, above the ceiling")
        if n["x"].get("hit") and not T.on_frame(n["start"]):
            problems.append(where + " is a hit and is not on a frame")
    res["lint"] = problems
    print(f"lint: {len(o.notes)} notes, {len(problems)} problems")
    for p_ in problems:
        print("   ", p_)
    rows = P.check_pitches(None, o.notes)
    res["pitch"] = rows
    bad = [r for r in rows if not r["ok"]]
    cs = sorted(abs(r["cents"]) for r in rows)
    print(f"pitch: {len(rows)} notes, worst {cs[-1]:.1f} cents, median {np.median(cs):.1f}, over 10 cents: {sum(x > 10 for x in cs)}, "
          f"over 15: {sum(x > 15 for x in cs)}, failures {len(bad)}")
    for r in sorted(rows, key=lambda r: -abs(r["cents"]))[:6]:
        print(f"   {r['inst']:<12}{r['name']:<4}{r['art']:<5} at {r['start']:8.3f}  {r['cents']:+6.1f} cents  {'' if r['ok'] else 'FAIL'}")
    for r in bad:
        print("   FAIL", r)
    mo, w = momentary(mix)
    passages = (("S10 the duo on the cut", 470.5, 473.2), ("S10 the duo under the voice", 473.25, 486.9), ("S10 the stop", 487.5, 490.0),
                ("S10 the hall", 490.6, 492.9), ("S10 the sentence finished", 493.0, 497.0), ("S10 the eleven", 497.0, 500.5),
                ("S10 the nine leave", 500.5, 505.0), ("S10 one house", 505.0, 509.5), ("S10 under N1004", 509.5, 518.1),
                ("S10 all hundred: Q and its mirror", 518.5, 523.5), ("S10 under N1005", 523.5, 526.7), ("S10 the last three seconds", 526.7, 529.7),
                ("S11 the horn", 536.2, 557.0), ("S11 the title", 557.0, 563.5), ("S11 the line in the clear", 563.9, 566.5),
                ("S11 the line under the voice", 566.5, 571.5), ("S11 the line's last leap", 571.5, 572.7),
                ("S12 the line returns", 580.4, 582.6), ("S12 the river becomes the page", 582.6, 585.3), ("S12 the top of the page", 585.3, 595.0),
                ("S12 move 1", 595.0, 597.0), ("S12 stop 1, the price", 597.0, 602.0), ("S12 move 2", 602.0, 603.5),
                ("S12 stop 2, the folder", 603.5, 608.5), ("S12 move 3", 608.5, 610.0), ("S12 stop 3, the mechanic", 610.0, 615.0),
                ("S12 move 4", 615.0, 617.0), ("S12 the foot of the page", 617.0, 627.0), ("S12 the thirteen arrive", 627.0, 629.5),
                ("S12 three cases forward", 629.5, 637.0), ("S12 Q complete, quietly", 637.0, 647.5), ("S13 the last chord", 647.5, 649.5),
                ("S13 the chord held", 650.0, 655.5), ("S13 after the glockenspiel", 655.5, 658.5))
    res["passages"] = []
    print("passage                             momentary LUFS at the stem: least, median, most")
    for nm, a, b in passages:
        seg = mo[int((a - t0) * SR):int((b - t0) * SR) - w]
        res["passages"].append(dict(name=nm, t0=a, t1=b, least=round(float(seg.min()), 1), median=round(float(np.median(seg)), 1),
                                    most=round(float(seg.max()), 1)))
        print(f"   {nm:<34}{seg.min():7.1f}{np.median(seg):7.1f}{seg.max():7.1f}")
    res["loudness"] = P.loudness(mix)
    print("loudness:", res["loudness"])
    res["voice"], _ = margins(mix, t0, t1)
    lus = [r["lu_under"] for r in res["voice"] if r["music_lufs"] > -90]
    rooms = [r["room_1_4k"] for r in res["voice"] if r["music_lufs"] > -90]
    print(f"under the voice: {len(lus)} sentences with music; LU under least {min(lus):.1f}, median {np.median(lus):.1f}, most {max(lus):.1f}; "
          f"1 to 4 kHz room least {min(rooms):.1f}, median {np.median(rooms):.1f}")
    allow = [n["start"] - t0 for n in o.notes]
    res["clicks"] = P.clicks(mix, allow)
    mono = mix.mean(axis=1)
    res["correlation"] = round(float(P.correlation(mix)), 2)
    res["mono_loss_db"] = round(db(P.rms(mix)) - db(P.rms(np.stack([mono, mono], axis=1))), 2)
    res["end_dbfs"] = round(db(np.abs(mix[-int(0.02 * SR):]).max()), 1)
    res["peak_dbfs"] = round(db(np.abs(mix).max()), 1)
    print("clicks:", res["clicks"], " correlation:", res["correlation"], " mono loss dB:", res["mono_loss_db"],
          " peak dBFS:", res["peak_dbfs"], " last 20 ms dBFS:", res["end_dbfs"])
    # ruling 44: this cue alone from its first note; and with c3's stems, which hold the chord under the keys
    t_first = min(n["start"] for n in o.notes)
    res["ruling_44"] = holes(mix, t0, t_first, T.FILM_S)
    c3 = os.path.join(T.FEATURE, "out", "music", "cues", "c3")
    if os.path.exists(os.path.join(c3, "meta.json")):
        m3 = json.load(open(os.path.join(c3, "meta.json")))
        lo, hi = T.ev("m-tail")[0] - 1.0, min(m3["t1"], t_first + 6.0)
        both = np.zeros((int((hi - lo) * SR), 2), np.float32)
        for s_ in SECTIONS:
            x3, _ = sf.read(os.path.join(c3, s_ + ".wav"), dtype="float32", start=int((lo - m3["t0"]) * SR), stop=int((hi - m3["t0"]) * SR))
            both[:min(len(x3), len(both))] += x3[:len(both)]
        i0 = int((t0 - lo) * SR)
        both[i0:] += mix[:len(both) - i0]
        print("seam with c3 (its stems as rendered), the keys and the cut to the warm door:")
        res["seam"] = holes(both, lo, lo, hi)
        lv = [round(db(P.rms(both[int((t - lo) * SR):int((t + 0.25 - lo) * SR)])), 1) for t in np.arange(t_first - 1.5, t_first + 1.5, 0.25)]
        print(f"   level every quarter second across the cut at {t_first:.3f}: {lv}")
        res["seam"]["levels_across_cut"] = lv
    else:
        print(f"seam: c3 is not rendered; c4 writes nothing before {t_first:.3f}")
    os.makedirs(CHECKS, exist_ok=True)
    json.dump(res, open(os.path.join(CHECKS, "c4.json"), "w"), indent=1)
    for nm, a, b in (("s10", t0, 532.0), ("s11", 534.0, 575.0), ("s12", 579.0, 628.0), ("s12b", 626.0, t1)):
        a, b = max(a, t0), min(b, t1)
        picture(mix[int((a - t0) * SR):int((b - t0) * SR)], a, b, os.path.join(CHECKS, f"c4_{nm}.png"), f"c4 {nm} (blue: the voice)")


def asr():
    """The voice with this cue under it at the mix gain, given to the recogniser: every line from the cue's first note on,
    word for word against events.json (base.en, then small.en for a line base.en misses)."""
    import re
    from faster_whisper import WhisperModel
    folder = os.path.join(T.FEATURE, "out", "music", "cues", "c4")
    t0 = json.load(open(os.path.join(folder, "meta.json")))["t0"]
    mix = sum(sf.read(os.path.join(folder, s + ".wav"), dtype="float32")[0] for s in SECTIONS)
    v, _ = sf.read(VOICE, dtype="float32", start=int(t0 * SR), stop=int(t0 * SR) + len(mix))
    v = v if v.ndim == 2 else np.stack([v, v], axis=1)
    y = (mix[:len(v)] * 10 ** (T.MIX_GAIN_DB / 20) + v).mean(axis=1)
    norm = lambda s_: re.sub(r"[^a-z0-9 ]", "", s_.lower().replace("-", " ").replace("11", "eleven").replace("30", "thirty").replace("46", "forty six")
                                    .replace("85", "eighty five").replace("89", "eighty nine")).split()   # noqa: E731
    models, ok, rows = {}, 0, []
    lines = [n for n in T.events()["narration"] if n["t0"] - 0.4 >= t0]        # (N1001, under the keys, is c3's)
    for n in lines:
        a, b = int((n["t0"] - 0.4 - t0) * SR), int((n["t1"] + 0.4 - t0) * SR)
        seg = y[max(0, a):b:3].astype(np.float32)                      # 16 kHz
        got = None
        for name in ("base.en", "small.en"):
            if name not in models:
                models[name] = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=2)
            text = " ".join(x.text for x in models[name].transcribe(seg, language="en", beam_size=5)[0])
            if norm(text) == norm(n["text"]):
                got = name
                break
        ok += got is not None
        rows.append((n["id"], got, text.strip()))
        print(f"   {n['id']}  {'word for word on ' + got if got else 'DIFFERS: ' + text.strip()}")
    print(f"recognition with the music at +{T.MIX_GAIN_DB:g} dB: {ok} of {len(lines)} lines word for word")


def main(argv):
    if "--asr" in argv:
        return asr()
    if "--score" in argv:
        return score()
    if "--eleven" in argv:
        return nine()
    if "--render" in argv:
        return render()
    if "--check" in argv:
        return check()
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




if __name__ == "__main__":
    main(sys.argv[1:])
