"""record5.py build: choose the takes, join them into their lines, measure, check, level, chain, and write out/vo5/.

Writes  out/vo5/dry/<id>.wav            the line as place.py wants it (the format of out/vo4/lines: 48 kHz mono 24 bit, dry)
        out/vo5/chain/<id>.wav          the same through the film's voice chain (place.chain and the peak stop), at vo4's level
        out/vo5/dry|chain/<id>_A.wav, _B.wav   the two readings of the stress fixes (one of them is the kept take)
        out/vo5/old/<id>.wav            vo4's line through the same chain, for the listening page
        out/vo5/context/*.wav           a fix with the line after it at the film's spacing
        out/vo5/lines.json, lines.md    id, old text, new text, start, duration, slot, margin, measures, checks
        out/vo5/listen.html
"""
import html
import json
import os
import re
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vo5lib as V  # noqa: E402
import record5 as R5  # noqa: E402
import place as P  # noqa: E402

R, R3, R4, SR = V.R, V.R3, V.R4, V.SR
OUT, VO4, TAKES, D4, START, PRE = R5.OUT, R5.VO4, R5.TAKES, R5.D4, R5.START, R5.PRE
L4 = {r["id"]: r for r in json.load(open(os.path.join(VO4, "levels.json")))["lines"]}
NEXT = {a["id"]: b for a, b in zip(R5.T3["lines"][:-1], R5.T3["lines"][1:])}
END4 = {l["id"]: l["end"] for l in R5.T3["lines"]}

# the stress drawn further (take B): semitones up, times as long, dB louder, on the stressed syllable only
DRAW = {"go": (2.5, 1.18, 1.5), "look": (2.5, 1.18, 1.5), "and": (3.0, 1.25, 2.0), "ask": (3.0, 1.18, 1.5)}
ASK_PAUSE = 0.42      # s after "Go on," (D3-8: a clear pause)
AND_BEAT = 0.26       # s before the stressed "and" (D3-7: a small beat)
HOLD_AT = 119.0
STONES_END = 180.4
MIN_GAP = P.MIN_GAP


def cands(name):
    cs = json.load(open(os.path.join(TAKES, name + ".json")))
    for c in cs:
        fp = os.path.join(TAKES, c["key"] + ".npy")
        c["_y"] = np.load(fp) if os.path.exists(fp) and not c["fails"] else None
    return [c for c in cs if c["_y"] is not None]


def word(c, w, nth=0):
    hits = [x for x in c["words"] if x[0].lower().strip(".,?!…") == w]
    return hits[nth]


def set_pause(x, qa, qb, want):
    """x with the pause qa..qb (true silence) made `want` seconds long: silence put in, or taken out of, its middle."""
    have = qb - qa
    m = int((qa + have / 2) * SR)
    if want >= have:
        return np.concatenate([x[:m], np.zeros(int((want - have) * SR), np.float32), x[m:]]), want - have
    cut = int((have - want) * SR)
    a = m - cut // 2
    y = np.concatenate([x[:a], x[a + cut:]])
    return y, want - have


def pause_near(x, t, win=0.25):
    """The true silence in x nearest t (within win), or None."""
    ps = [p for p in R3.pauses_in(x) if p[0] - win <= t <= p[1] + win]
    return min(ps, key=lambda p: abs((p[0] + p[1]) / 2 - t)) if ps else None


def scale_to_lufs(x, lufs):
    return (x * 10 ** ((lufs - R4.lufs_of(x)) / 20)).astype(np.float32)


def match_gain(c, lid):
    """dB to bring a part cut from a new call to the level vo4's line has: the sentences the call shares with vo4's
    clip, measured in both (the same words, the same measure)."""
    old = R5.old_clip(lid)
    ds = []
    for k, lv in c["unchanged_levels_db"]:
        s = D4[lid]["sentences"][k]
        ds.append(V.level(old[int(s["start"] * SR):int(s["end"] * SR)]) - lv)
    return float(np.mean(ds))


def splice(lid, seg, on_s, resume_k=None):
    """vo4's clip of the line with the part that began sounding at on_s replaced by seg (which starts PRE before its
    first sound). resume_k: the index of the sentence of vo4's clip that is kept after it, at its own time."""
    old = R5.old_clip(lid)
    sents = D4[lid]["sentences"]
    a = int(round((on_s - PRE) * SR))
    n = max(len(old), a + len(seg))
    y = np.zeros(n, np.float32)
    if a > 0:
        prev = max(s["end"] for s in sents if s["end"] <= on_s + 1e-6)     # the pause before the part: prev..on_s
        h = int(min(prev + 0.08, on_s - PRE) * SR)
        y[:h] = R3.slice_piece(old, 0.0, h / SR, 0, 30)[:h] if False else old[:h]
        f = int(0.03 * SR)
        y[h - f:h] *= np.linspace(1, 0, f, dtype=np.float32)
    y[a:a + len(seg)] += seg
    end = a + len(seg)
    if resume_k is not None:
        s = sents[resume_k]
        r = int((s["start"] - 0.04) * SR)
        assert a + int(R5.onset_end(seg)[1] * SR) <= r, f"{lid}: the new part runs into the sentence kept after it"
        tail = old[r:].copy()
        f = int(0.01 * SR)
        tail[:f] *= np.linspace(0, 1, f, dtype=np.float32)
        y[r:] = 0
        y[r:r + len(tail)] = tail
        end = len(old)
    return y[:end]


def chain_line(dry, target):
    x, r1, r2 = P.chain(np.concatenate([dry.astype(np.float64), np.zeros(int(0.3 * SR))]), target)
    x, _, _ = P.M.peak_stop(x)
    return x[:len(dry)], r1, r2


def target_of(lufs):
    return P.TARGET_LUFS + (lufs - D4["N0102"].get("target_dry", -25.0) if False else lufs - (-25.0))
