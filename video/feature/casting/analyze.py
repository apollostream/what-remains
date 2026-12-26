"""Aggregate the audition measurements per candidate and rank them.

Run:  out/venv/bin/python casting/analyze.py     (after measure.py has merged measures.json)
Writes out/casting/ranking.tsv and prints the tables used in the craft bible.

The ranking is a sum of ranks (lower is better) over criteria that follow from the film:
  x3  wer_noise6   understood under a score louder than the voice
  x2  wer_noise    understood under a score as loud as the voice
  x2  wer_exact    the numbers passage in particular (mean of the two noisy conditions)
  x1  jumps_pct    freedom from pitch breaks (creak, glitches)
  x1  voicing      clean periodic tone
  x1  ident_sd     the same person in every clip: spread of median pitch across the nine clips, semitones
  x1  fall_st      sentences land (more negative is better)
  x1  range_fit    distance of pitch range from 11 semitones (alive, not sing-song)
  x1  sib_db       less sibilance is safer under strings and cymbals
Gate: mean clean word error rate must be 0.01 or less, not counting two phrases that the recogniser
mishears in nearly every voice ("hide a fault" as "high default", "thread" as "threat"). Those are
faults of the wording, reported to the writers, and would otherwise hide real differences between voices.
"""
import difflib
import sys
import json
import os
from collections import defaultdict

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CAST = os.path.join(HERE, "..", "out", "casting")


def load():
    return json.load(open(os.path.join(CAST, "measures.json")))


FRAGILE = {"hide", "a", "fault", "thread", "the"}


def clean_errors(ref_text, hyp_text):
    """Word errors in the clean transcript, not counting the fragile phrases."""
    sys.path.insert(0, HERE)
    import measure
    ref, hyp = measure.norm(ref_text), measure.norm(hyp_text)
    n = 0
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, ref, hyp, autojunk=False).get_opcodes():
        if op != "equal" and not (i2 > i1 and set(ref[i1:i2]) <= FRAGILE):
            n += max(i2 - i1, j2 - j1)
    return n / len(ref)


def per_candidate(m):
    man = json.load(open(os.path.join(CAST, "manifest.json")))["passages"]
    for r in m.values():
        r["wer_clean_x"] = clean_errors(man[r["passage"]], r["hyp_clean"])
    by = defaultdict(list)
    for fn, r in m.items():
        by[r["candidate"]].append(r)
    rows = {}
    for c, rs in by.items():
        g = lambda k, sel=None: float(np.mean([r[k] for r in rs if r[k] is not None and (sel is None or sel(r))]))
        f0 = np.array([r["f0_med_hz"] for r in rs])
        rows[c] = dict(
            f0_med=float(np.median(f0)),
            ident_sd=float(np.std(12 * np.log2(f0 / np.median(f0)))),
            range_st=g("f0_range_st"), sd_st=g("f0_sd_st"), fall_st=g("fall_st"),
            voicing=g("voicing"), jumps_pct=g("jumps_pct"),
            tilt=g("tilt_db_oct"), alpha=g("alpha_db"), sib=g("sib_db"),
            art=g("art_syl_s", lambda r: r["speed"] == 0.88), wpm=g("wpm", lambda r: r["speed"] == 0.88),
            pause_frac=g("pause_frac"), pause_mean=g("pause_mean_s"),
            wer_clean=g("wer_clean"), wer_clean_x=g("wer_clean_x"), wer_noise=g("wer_noise"), wer_noise6=g("wer_noise6"),
            wer_exact=float(np.mean([(r["wer_noise"] + r["wer_noise6"]) / 2 for r in rs if r["passage"] == "exact"])),
            logp_noise6=g("logp_noise6"),
        )
    return rows


def rank(rows):
    names = list(rows)
    score = dict.fromkeys(names, 0.0)

    def add(key, w, fn=lambda v: v):
        vals = np.array([fn(rows[n][key]) for n in names])
        order = vals.argsort().argsort().astype(float)
        # average ties
        for v in np.unique(vals):
            order[vals == v] = order[vals == v].mean()
        for n, o in zip(names, order):
            score[n] += w * o

    add("wer_noise6", 3); add("wer_noise", 2); add("wer_exact", 2)
    add("jumps_pct", 1); add("voicing", 1, lambda v: -v); add("ident_sd", 1)
    add("fall_st", 1); add("range_st", 1, lambda v: abs(v - 11.0)); add("sib", 1)
    for n in names:
        rows[n]["score"] = score[n]
        rows[n]["gate"] = rows[n]["wer_clean_x"] <= 0.01
    return sorted(names, key=lambda n: (not rows[n]["gate"], score[n]))


def main():
    m = load()
    rows = per_candidate(m)
    order = rank(rows)
    cols = ["score", "gate", "f0_med", "ident_sd", "range_st", "fall_st", "voicing", "jumps_pct", "tilt", "alpha",
            "sib", "art", "wpm", "pause_frac", "wer_clean", "wer_clean_x", "wer_noise", "wer_noise6", "wer_exact", "logp_noise6"]
    with open(os.path.join(CAST, "ranking.tsv"), "w") as fh:
        fh.write("candidate\t" + "\t".join(cols) + "\n")
        for n in order:
            fh.write(n + "\t" + "\t".join(f"{rows[n][c]:.3f}" if not isinstance(rows[n][c], bool) else str(rows[n][c])
                                          for c in cols) + "\n")
    print(f"{'candidate':30s} " + " ".join(f"{c[:9]:>9s}" for c in cols))
    for n in order:
        print(f"{n:30s} " + " ".join(f"{rows[n][c]:9.3f}" if not isinstance(rows[n][c], bool) else f"{str(rows[n][c]):>9s}"
                                    for c in cols))
    # speed table: means over all candidates
    print("\nby speed (all candidates): speed, art_syl_s, wpm, pause_frac, jumps, wer_clean, wer_noise, wer_noise6")
    for sp in (0.82, 0.88, 0.94):
        rs = [r for r in m.values() if r["speed"] == sp]
        print(sp, *[round(float(np.mean([r[k] for r in rs])), 3) for k in
                    ("art_syl_s", "wpm", "pause_frac", "jumps_pct", "wer_clean", "wer_noise", "wer_noise6")])
    print("\nby passage: passage, wpm, art, wer_clean, wer_noise, wer_noise6")
    for p in ("tender", "exact", "grand"):
        rs = [r for r in m.values() if r["passage"] == p]
        print(p, *[round(float(np.mean([r[k] for r in rs])), 3) for k in
                   ("wpm", "art_syl_s", "wer_clean", "wer_noise", "wer_noise6")])


if __name__ == "__main__":
    main()
