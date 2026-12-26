"""Second casting: an American narrator who thinks aloud. Auditions, measured.

Run from video/feature/:
    out/venv/bin/python casting/audition2.py A            every candidate, speed 1.0, the library's own row
    out/venv/bin/python casting/audition2.py B n1 n2 ...  the named candidates across speeds and row policies
    out/venv/bin/python casting/audition2.py old          the first casting's takes (out/vo/takes), same measures
    out/venv/bin/python casting/audition2.py table        ranking.tsv and ranking.md from measures.json

Writes out/casting2/wav/<config>__<passage>.flac, out/casting2/measures.json, ranking.tsv, ranking.md.

Every sentence is its own call to the model, as in the film. No one on the crew can hear: "lively" is
defined here as numbers (see LIVELY in this file and the report in ranking.md).
"""
import json
import os
import re
import sys

import numpy as np
import soundfile as sf
import soxr
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, ".."))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "src", "voice"))
import measure  # noqa: E402
import record2  # noqa: E402

OUT = os.path.join(ROOT, "out", "casting2")
WAV = os.path.join(OUT, "wav")
TMP = os.path.join(ROOT, "out", "tmp", "recast")
MEAS = os.path.join(OUT, "measures.json")
SR = 48000

# The six test passages, by take id (line_sentence), plus the quiet lines that must still land.
PASSAGES = {
    "warm": ["N0201_1", "N0201_2", "N0202_1", "N0202_2", "N0202_3", "N0203_1", "N0203_2", "N0204_1", "N0204_2", "N0204_3"],
    "rule": ["N0404_1", "N0404_2", "N0404_3"],
    "numbers": ["N0503_1", "N0503_2", "N0503_3", "N0503_4"],
    "turn": ["N0705_1", "N0705_2", "N0705_3", "N0706_1"],
    "verdict": ["N0904_1", "N0904_2", "N0904_3", "N0904_4", "N0904_6", "N0905_1", "N0905_2", "N0905_3", "N0906_1", "N0906_2"],
    "last": ["N1103_1", "N1103_2", "N1104_1"],
    "quiet": ["N0208_1", "N1004_1", "N1004_2", "N1004_3"],
}
GAP = 0.5  # s between sentences in an audition clip

SINGLES = ["am_michael", "am_fenrir", "am_puck", "am_eric", "am_liam", "am_adam", "am_echo", "am_onyx"]
BLENDS = {
    "x_michael60_fenrir40": {"am_michael": .6, "am_fenrir": .4},
    "x_michael50_puck50": {"am_michael": .5, "am_puck": .5},
    "x_michael70_puck30": {"am_michael": .7, "am_puck": .3},
    "x_fenrir60_puck40": {"am_fenrir": .6, "am_puck": .4},
    "x_fenrir50_michael50": {"am_fenrir": .5, "am_michael": .5},
    "x_michael60_eric40": {"am_michael": .6, "am_eric": .4},
    "x_michael50_fenrir25_puck25": {"am_michael": .5, "am_fenrir": .25, "am_puck": .25},
    "x_liam50_michael50": {"am_liam": .5, "am_michael": .5},
    "x_fenrir50_adam50": {"am_fenrir": .5, "am_adam": .5},
    "x_puck60_adam40": {"am_puck": .6, "am_adam": .4},
    "x_michael80_heart20": {"am_michael": .8, "af_heart": .2},
    "x_fenrir80_heart20": {"am_fenrir": .8, "af_heart": .2},
    "x_puck80_bella20": {"am_puck": .8, "af_bella": .2},
    "x_michael55_puck30_heart15": {"am_michael": .55, "am_puck": .3, "af_heart": .15},
}
BLENDS2 = {   # second round: around the two leaders of round A (michael: varied tunes; liam: wide and bright)
    "x_michael65_liam35": {"am_michael": .65, "am_liam": .35},
    "x_michael75_liam25": {"am_michael": .75, "am_liam": .25},
    "x_michael60_liam25_adam15": {"am_michael": .6, "am_liam": .25, "am_adam": .15},
    "x_michael50_liam30_eric20": {"am_michael": .5, "am_liam": .3, "am_eric": .2},
    "x_michael70_adam30": {"am_michael": .7, "am_adam": .3},
    "x_michael55_liam30_heart15": {"am_michael": .55, "am_liam": .3, "af_heart": .15},
}
BLENDS.update(BLENDS2)
CANDS = {**{n: {n: 1.0} for n in SINGLES}, **BLENDS}
POLICIES = {"nat": ("nat",), "pin30": ("pin", 30), "pin40": ("pin", 40), "pin80": ("pin", 80), "floor80": ("floor", 80), "band40_80": ("band", 40, 80), "band60_120": ("band", 60, 120), "pin60": ("pin", 60), "pin120": ("pin", 120), "pin200": ("pin", 200),
            "floor25": ("floor", 25), "floor40": ("floor", 40), "floor60": ("floor", 60), "band25_60": ("band", 25, 60),
            "band20_45": ("band", 20, 45)}


def script_takes():
    s = json.load(open(record2.SCRIPT))
    out = {}
    for line in s["lines"]:
        for n, text, sp, at in record2.pieces_of(line):
            out[f"{line['id']}_{n}"] = (text, sp)
    return out


# ---------------------------------------------------------------- measures

def sentence_measures(y, text):
    """One finished take (48 kHz) -> the numbers that stand for delivery."""
    x = soxr.resample(y.astype(np.float64), SR, 16000, quality="HQ")
    f0, st, hop = measure.f0_track(x, 16000)
    ok = ~np.isnan(f0)
    v = f0[ok]
    m = {"dur": len(y) / SR, "syl": measure.syllables(text), "words": len(re.findall(r"[A-Za-z'-]+", text))}
    if len(v) < 12:
        return m
    med = float(np.median(v))
    semi = 12 * np.log2(v / med)
    m["f0_med"] = med
    m["range_st"] = float(np.percentile(semi, 95) - np.percentile(semi, 5))
    m["sd_st"] = float(semi.std())
    pair = ok[1:] & ok[:-1]
    d = 12 * np.log2(f0[1:][pair] / f0[:-1][pair])
    m["jumps"] = float((np.abs(d) > 6).mean())
    d = d[np.abs(d) <= 6]
    m["vel_st_s"] = float(np.abs(d).mean() / 0.010)          # how fast the pitch is moving, on average
    m["landing_st"] = float(np.median(semi[-15:]))            # last 150 ms of voicing against the sentence median
    m["end_move_st"] = float(np.median(semi[-8:]) - np.median(semi[-26:-12])) if len(semi) > 30 else 0.0
    m["peak_pos"] = float(np.argmax(signal.medfilt(semi, 5)) / len(semi))   # where the highest pitch falls, 0 to 1
    sm_ = signal.medfilt(semi, 5)
    body = sm_[:max(8, int(len(sm_) * 0.75))]                 # the sentence before its final fall
    m["body_range_st"] = float(np.percentile(body, 95) - np.percentile(body, 5))
    m["up_st"] = float(np.percentile(semi, 95))               # how far above its middle the voice reaches
    pk, _ = signal.find_peaks(sm_, prominence=1.5, distance=8)
    m["accents"] = int(len(pk))                               # pitch peaks: words picked out
    m["voiced_s"] = len(semi) * 0.010
    m["voicing"] = float(st[ok].mean())
    # contour, 24 points across the voiced frames, for comparing one sentence's tune with the next
    m["contour"] = [round(float(c), 2) for c in np.interp(np.linspace(0, len(semi) - 1, 24), np.arange(len(semi)), semi)]
    fr = 160
    n = len(x) // fr
    db = 10 * np.log10((x[:n * fr].reshape(n, fr) ** 2).mean(1) + 1e-12)
    on = db > db.max() - 30
    m["emod_db"] = float(db[on].std())                        # loudness movement while sounding
    f, p = signal.welch(x, 16000, nperseg=1024)
    m["alpha_db"] = float(measure.band_db(f, p, 1000, 5000) - measure.band_db(f, p, 50, 1000))
    m["centroid_hz"] = float((f * p).sum() / p.sum())
    return m


def noisy(x16, db, seed=7):
    nz = measure.pink(len(x16), np.random.default_rng(seed))
    nz *= np.sqrt((x16 ** 2).mean() / (nz ** 2).mean()) * 10 ** (db / 20)
    return (x16 + nz).astype(np.float32)


def transcribe(asr, x16):
    segs, _ = asr.transcribe(x16.astype(np.float32), language="en", beam_size=5, temperature=0.0,
                             condition_on_previous_text=False)
    return " ".join(s.text for s in segs).strip()


def config_measures(takes, texts, asr, hard=True):
    """takes: {take id: finished 48 kHz take}. Returns per-passage clips and the config's numbers."""
    sm = {tid: sentence_measures(y, texts[tid]) for tid, y in takes.items()}
    out = {"sent": {t: {k: v for k, v in m.items() if k != "contour"} for t, m in sm.items()}}
    live_ids = [t for p, ids in PASSAGES.items() if p != "quiet" for t in ids]
    full = [t for t in live_ids if sm[t]["syl"] >= 5 and "sd_st" in sm[t]]
    A = lambda k, ids=full: float(np.mean([sm[t][k] for t in ids if k in sm[t]]))
    meds = np.array([sm[t]["f0_med"] for t in live_ids if "f0_med" in sm[t]])
    film_med = float(np.median(meds))
    out["f0_med_hz"] = film_med
    dev = 12 * np.log2(meds / film_med)
    out["identity_sd_st"] = float(dev.std())
    out["identity_worst_st"] = float(np.abs(dev).max())
    out["range_st"] = A("range_st")
    out["sd_st"] = A("sd_st")
    out["vel_st_s"] = A("vel_st_s")
    out["body_range_st"] = A("body_range_st")
    out["up_st"] = A("up_st")
    out["accents_per_s"] = float(sum(sm[t]["accents"] for t in full) / sum(sm[t]["dur"] for t in full))
    out["jumps_pct"] = 100 * A("jumps")
    out["voicing"] = A("voicing")
    out["emod_db"] = A("emod_db")
    out["alpha_db"] = A("alpha_db")
    out["centroid_hz"] = A("centroid_hz")
    land = np.array([sm[t]["landing_st"] for t in live_ids if "landing_st" in sm[t]])
    endm = np.array([sm[t]["end_move_st"] for t in live_ids if "end_move_st" in sm[t]])
    out["landing_mean_st"] = float(land.mean())
    out["landing_sd_st"] = float(land.std())            # variety of sentence endings
    out["end_rise_share"] = float((endm > 1.0).mean())  # endings that go up
    out["end_level_share"] = float((np.abs(endm) <= 1.0).mean())
    out["peak_pos_sd"] = float(np.std([sm[t]["peak_pos"] for t in full]))
    cors = []
    for p, ids in PASSAGES.items():
        if p == "quiet":
            continue
        for a, b in zip(ids[:-1], ids[1:]):
            if "contour" in sm[a] and "contour" in sm[b]:
                cors.append(np.corrcoef(sm[a]["contour"], sm[b]["contour"])[0, 1])
    out["tune_repeat_r"] = float(np.mean(cors))         # 1 = every sentence has the tune of the one before
    syl = sum(sm[t]["syl"] for t in live_ids)
    words = sum(sm[t]["words"] for t in live_ids)
    dur = sum(sm[t]["dur"] - 0.07 for t in live_ids)
    out["syl_s"] = syl / dur
    out["wpm"] = words / dur * 60
    # the quiet lines: do they still land (fall), unhurried, in the same voice?
    q = PASSAGES["quiet"]
    out["quiet"] = {t: {"landing_st": round(sm[t].get("landing_st", 0), 2), "end_move_st": round(sm[t].get("end_move_st", 0), 2),
                        "off_voice_st": round(12 * np.log2(sm[t]["f0_med"] / film_med), 2) if "f0_med" in sm[t] else None,
                        "syl_s": round(sm[t]["syl"] / (sm[t]["dur"] - 0.07), 2), "range_st": round(sm[t].get("range_st", 0), 1)}
                    for t in q}
    out["quiet_landing_st"] = float(np.mean([out["quiet"][t]["landing_st"] for t in ("N0208_1", "N1004_3")]))
    out["quiet_syl_s"] = float(np.mean([out["quiet"][t]["syl_s"] for t in ("N0208_1", "N1004_3")]))
    clips, w = {}, {"clean": [], "n0": [], "n6": []}
    out["heard"] = {}
    for p, ids in PASSAGES.items():
        gap = np.zeros(int(GAP * SR), np.float32)
        parts = [gap[:SR // 5]]
        for t in ids:
            parts += [takes[t].astype(np.float32), gap]
        clip = np.concatenate(parts)
        clips[p] = clip
        if asr is None or p == "quiet":
            continue
        ref = " ".join(texts[t] for t in ids)
        x16 = soxr.resample(clip, SR, 16000, quality="HQ").astype(np.float32)
        for tag, sig in (("clean", x16), ("n0", noisy(x16, 0.0)), ("n6", noisy(x16, 6.0))):
            if tag == "n6" and not hard:
                continue
            hyp = transcribe(asr, sig)
            n = len(measure.norm(ref))
            w[tag].append((measure.wer(ref, hyp) * n, n))
            if tag != "clean" or measure.norm(ref) != measure.norm(hyp):
                out["heard"][f"{p}/{tag}"] = hyp
    for tag, lst in w.items():
        if lst:
            out["wer_" + tag] = float(sum(a for a, _ in lst) / sum(b for _, b in lst))
    return clips, out


# ---------------------------------------------------------------- running

def load():
    return json.load(open(MEAS)) if os.path.exists(MEAS) else {}


def save(db):
    json.dump(db, open(MEAS + ".tmp", "w"), indent=1, ensure_ascii=False)
    os.replace(MEAS + ".tmp", MEAS)


def run_config(name, cast, speed, pol, asr, texts, db, resay=None, hard=True, keep_wav=True, tag=""):
    key = f"{name}__s{int(round(speed * 100)):03d}__{pol}{tag}"
    if key in db:
        return key
    booth = record2.Booth(cast, POLICIES[pol], cache=os.path.join(TMP, "cache"))
    takes, rows = {}, {}
    for ids in PASSAGES.values():
        for t in ids:
            text, sspeed = texts[t]
            say = (resay or {}).get(t, text)
            sp = round(speed - (0.92 - sspeed) * (0.08 / 0.07), 2)   # the script's slower lines stay slower
            raw, ph = booth.raw(say, sp)
            y, eng = record2.engineer(raw, ph)
            takes[t], rows[t] = y, booth.last_row
    clips, m = config_measures(takes, {t: v[0] for t, v in texts.items()}, asr, hard)
    m.update({"candidate": name, "cast": cast, "speed": speed, "policy": pol, "rows": rows})
    if keep_wav:
        os.makedirs(WAV, exist_ok=True)
        for p, c in clips.items():
            sf.write(os.path.join(WAV, f"{key}__{p}.flac"), c, SR, subtype="PCM_16")
    db[key] = m
    save(db)
    print(f"{key:48s} f0 {m['f0_med_hz']:5.0f} rng {m['range_st']:4.1f} sd {m['sd_st']:.2f} vel {m['vel_st_s']:4.1f} "
          f"body {m['body_range_st']:4.1f} up {m['up_st']:.1f} acc {m['accents_per_s']:.2f} id {m['identity_sd_st']:.2f}/{m['identity_worst_st']:.1f} rep {m['tune_repeat_r']:.2f} wpm {m['wpm']:.0f} "
          f"wer {m.get('wer_clean', -1):.3f} {m.get('wer_n0', -1):.3f} {m.get('wer_n6', -1):.3f} quiet {m['quiet_landing_st']:.1f}", flush=True)
    return key


def old_cast(asr, texts, db):
    """The first casting, from its finished takes."""
    takes = {}
    reuse = {"N0904_5": "N0904_3", "N0904_7": "N0904_3"}
    for ids in PASSAGES.values():
        for t in ids:
            y, sr = sf.read(os.path.join(ROOT, "out", "vo", "takes", reuse.get(t, t) + ".wav"), dtype="float32")
            takes[t] = y
    clips, m = config_measures(takes, {t: v[0] for t, v in texts.items()}, asr)
    m.update({"candidate": "OLD x_george60_emma40", "cast": {"bm_george": .6, "bf_emma": .4}, "speed": 0.88, "policy": "pin120"})
    os.makedirs(WAV, exist_ok=True)
    for p, c in clips.items():
        sf.write(os.path.join(WAV, f"OLD__{p}.flac"), c, SR, subtype="PCM_16")
    db["OLD"] = m
    save(db)
    print("OLD", {k: round(v, 2) for k, v in m.items() if isinstance(v, float)})


# What "lively" means here. Each is a mean over the test sentences of five syllables or more.
LIVELY = {  # measure: (weight, sign)
    "body_range_st": (1.5, +1),    # pitch span of the sentence before its final fall: movement that is not just landing
    "up_st": (1.0, +1),            # reach above the voice's middle (curiosity goes up; gravity goes down)
    "vel_st_s": (1.0, +1),         # how fast the pitch moves
    "accents_per_s": (1.0, +1),    # pitch peaks a second: words picked out
    "landing_sd_st": (1.0, +1),    # variety of sentence endings (the first casting ended every sentence the same way)
    "tune_repeat_r": (1.5, -1),    # likeness of each sentence's tune to the one before: sing-song when high
    "emod_db": (0.5, +1),          # loudness movement
    "alpha_db": (1.0, +1),         # presence, 1 to 5 kHz against below 1 kHz: brightness, the heard "smile"
}
GATES = {  # a config that fails one is not cast, however lively
    "one narrator": lambda m: m["identity_sd_st"] <= 1.0 and m["identity_worst_st"] <= 2.5,
    "understood": lambda m: m.get("wer_clean", 0) <= 0.02 and m.get("wer_n0", 0) <= 0.06,
    "clean pitch": lambda m: m["jumps_pct"] <= 3.5,
    "not sing-song": lambda m: m["tune_repeat_r"] <= 0.62 and m["range_st"] <= 18.0,
    "quiet lines land": lambda m: m["quiet_landing_st"] <= -3.0 and all(q["end_move_st"] < 1.0 for q in m["quiet"].values()),
    "pace": lambda m: 150 <= m["wpm"] <= 185,
}
COLS = ["f0_med_hz", "wpm", "syl_s", "range_st", "body_range_st", "sd_st", "up_st", "vel_st_s", "accents_per_s",
        "landing_mean_st", "landing_sd_st", "end_level_share", "end_rise_share", "tune_repeat_r", "emod_db", "alpha_db",
        "centroid_hz", "identity_sd_st", "identity_worst_st", "jumps_pct", "voicing", "quiet_landing_st", "quiet_syl_s",
        "wer_clean", "wer_n0", "wer_n6"]


def table(db, skip_gates=()):
    keys = [k for k in db if k != "OLD"]
    z = {}
    for c, (w, sg) in LIVELY.items():
        v = np.array([db[k][c] for k in keys])
        mu, sd = v.mean(), v.std() + 1e-9
        for k in list(keys) + ["OLD"]:
            z.setdefault(k, 0.0)
            z[k] += w * sg * (db[k][c] - mu) / sd
    tot = sum(w for w, _ in LIVELY.values())
    rows = []
    for k in list(keys) + ["OLD"]:
        m = db[k]
        failed = [g for g, f in GATES.items() if g not in skip_gates and not f(m)]
        rows.append((len(failed) > 0, -z[k] / tot, k, failed))
    rows.sort()
    with open(os.path.join(OUT, "ranking.tsv"), "w") as fh:
        fh.write("rank\tconfig\tlively_z\tgates_failed\t" + "\t".join(COLS) + "\n")
        for i, (bad, nz, k, failed) in enumerate(rows):
            fh.write(f"{i + 1}\t{k}\t{-nz:.2f}\t{'; '.join(failed) or '-'}\t" +
                     "\t".join(f"{db[k].get(c, float('nan')):.3g}" for c in COLS) + "\n")
    return rows, z


def main():
    mode = sys.argv[1]
    texts = script_takes()
    db = load()
    if mode == "table":
        rows, _ = table(db)
        for i, (bad, nz, k, failed) in enumerate(rows):
            m = db[k]
            print(f"{i + 1:3d} {k:46s} z {-nz:+.2f} wpm {m['wpm']:.0f} body {m['body_range_st']:.1f} up {m['up_st']:.1f} vel {m['vel_st_s']:.0f} "
                  f"acc {m['accents_per_s']:.2f} lsd {m['landing_sd_st']:.1f} rep {m['tune_repeat_r']:.2f} a {m['alpha_db']:.1f} "
                  f"id {m['identity_sd_st']:.2f}/{m['identity_worst_st']:.1f} j {m['jumps_pct']:.1f} q {m['quiet_landing_st']:.1f} "
                  f"wer {m.get('wer_clean', 0):.3f}/{m.get('wer_n0', 0):.3f}/{m.get('wer_n6', -1):.2f} {'; '.join(failed)}")
        return
    from faster_whisper import WhisperModel
    asr = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=2)
    if mode == "old":
        old_cast(asr, texts, db)
    elif mode == "A":
        for name, cast in CANDS.items():
            run_config(name, cast, 1.0, "nat", asr, texts, db)
    elif mode == "B":
        pols = [a[4:].split(",") for a in sys.argv if a.startswith("pol=")]
        speeds = [[float(v) for v in a[6:].split(",")] for a in sys.argv if a.startswith("speed=")]
        names = [a for a in sys.argv[2:] if "=" not in a]
        for name in names:
            for sp in (speeds[0] if speeds else [1.0]):
                for pol in (pols[0] if pols else ["nat"]):
                    run_config(name, CANDS[name], sp, pol, asr, texts, db, hard=False, keep_wav=False)


if __name__ == "__main__":
    main()
