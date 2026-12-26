"""Recited or conversational? The three recordings of the narration, measured sentence by sentence.

Run from video/feature/, after record2.py:   out/venv/bin/python src/voice/measure2.py
Reads   out/vo/takes + src/voice/timing.json            first casting (one call a sentence, built gaps)
        out/vo2/prev/takes + out/vo2/prev/timing2.json  the recast as first recorded (one call a sentence, built gaps)
        out/vo2/takes + src/voice/timing2.json          the conversational recording (one call a line)
Writes  out/vo2/delivery.json, out/vo2/delivery.md

What stands for "recited" (each is reported for all three):
  rate                     words a minute while the voice is sounding, and syllables a second
  gaps                     silence between consecutive sentences of a line: mean, spread, share under 0.35 s
                           (lines whose pieces are cued to picture are left out: the picture sets those gaps)
  deep falls               share of sentences whose last 150 ms sit 5 st or more under the sentence's own median
                           (a deep fall on every sentence is the recital sound), and the mean landing
  pitch reset              pitch at the start of a sentence (first 200 ms voiced) less pitch at the end of the one
                           before it (last 200 ms voiced), in semitones: mean and spread. A reciter climbs back to
                           the same height every time; a talker often carries on from where they were.
  start height             pitch at the start of a sentence against the narrator's median: spread (variety of openings)
  alike                    correlation of each sentence's 24-point pitch contour with the next one's in the line
And the liveliness measures of the casting (out/casting2/ranking.md), for comparison with the earlier table.
Nobody on the crew can hear: these are measurements, not a judgment by ear.
"""
import json
import os
import re
import sys

import numpy as np
import soundfile as sf
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "casting"))
import audition2 as A  # noqa: E402
import measure  # noqa: E402

SR = 48000
OUT = os.path.join(ROOT, "out", "vo2")
CUED = {l["id"] for l in json.load(open(os.path.join(ROOT, "script", "narration.json")))["lines"] if "cues" in l}


def sentences_of(vo_dir, timing_path):
    """[(id, line, text, samples, film start, film end)] for a recording, in film order."""
    t = json.load(open(timing_path))
    cache, out = {}, []
    takes = {k["id"]: k for k in t.get("takes", [])}
    for s in t["sentences"]:
        if "take" in s:   # one call a line: the sentence is a span of its take
            tk = takes[s["take"]]
            if tk["file"] not in cache:
                cache[tk["file"]] = sf.read(os.path.join(vo_dir, tk["file"]), dtype="float32")[0]
            y = cache[tk["file"]]
            a, b = int(round((s["start"] - tk["start"]) * SR)), int(round((s["end"] - tk["start"]) * SR))
            y = y[max(0, a):b]
        else:
            y = sf.read(os.path.join(vo_dir, s["file"]), dtype="float32")[0]
        out.append((s["id"], s["line"], s["text"], y, s["start"], s["end"]))
    return out, t


def edge_pitch(y):
    """(median f0 of the first 200 ms of voicing, of the last 200 ms, of the whole), Hz; None if too little voicing."""
    x = soxr.resample(y.astype(np.float64), SR, 16000, quality="HQ")
    f0, _, _ = measure.f0_track(x, 16000)
    v = f0[~np.isnan(f0)]
    if len(v) < 30:
        return None
    return float(np.median(v[:20])), float(np.median(v[-20:])), float(np.median(v))


def delivery(vo_dir, timing_path):
    S, t = sentences_of(vo_dir, timing_path)
    sm = {i: A.sentence_measures(y, text) for i, _, text, y, _, _ in S}
    ep = {i: edge_pitch(y) for i, _, _, y, _, _ in S}
    order = [s[0] for s in S]
    line = {s[0]: s[1] for s in S}
    full = [i for i in order if sm[i]["syl"] >= 5 and "sd_st" in sm[i]]
    mean = lambda k: float(np.mean([sm[i][k] for i in full]))
    pairs = [(a, b) for a, b in zip(S[:-1], S[1:]) if a[1] == b[1]]
    gaps = np.array([b[4] - a[5] for a, b in pairs if a[1] not in CUED])   # cued pieces sit where the picture puts them
    land = np.array([sm[i]["landing_st"] for i in order if "landing_st" in sm[i] and sm[i]["syl"] >= 3])
    meds = np.array([sm[i]["f0_med"] for i in order if "f0_med" in sm[i]])
    fm = float(np.median(meds))
    reset = np.array([12 * np.log2(ep[b[0]][0] / ep[a[0]][1]) for a, b in pairs if ep[a[0]] and ep[b[0]]])
    height = np.array([12 * np.log2(ep[i][0] / fm) for i in order if ep[i]])
    cors = [np.corrcoef(sm[a[0]]["contour"], sm[b[0]]["contour"])[0, 1] for a, b in pairs
            if "contour" in sm[a[0]] and "contour" in sm[b[0]]]
    words = np.array([sm[i]["words"] for i in order])
    sounding = sum(sm[i]["dur"] for i in order)
    syl = sum(sm[i]["syl"] for i in order)
    return {
        "sentences": len(order), "words": int(words.sum()),
        "words_per_sentence_mean": float(words.mean()), "words_per_sentence_sd": float(words.std()),
        "wpm_while_speaking": float(words.sum() / sounding * 60), "syl_per_s": float(syl / sounding),
        "wpm_over_lines": float(words.sum() / sum(l["duration"] for l in t["lines"]) * 60),
        "voice_seconds": float(sounding), "line_seconds": float(sum(l["duration"] for l in t["lines"])),
        "gap_mean_s": float(gaps.mean()), "gap_sd_s": float(gaps.std()), "gap_median_s": float(np.median(gaps)),
        "gap_share_under_0.35_s": float((gaps < 0.35).mean()), "gaps_counted": int(len(gaps)),
        "deep_fall_share": float((land <= -5).mean()), "deep_falls": int((land <= -5).sum()), "landing_mean_st": float(land.mean()), "landing_sd_st": float(land.std()),
        "pitch_reset_mean_st": float(reset.mean()), "pitch_reset_sd_st": float(reset.std()), "resets_counted": int(len(reset)),
        "start_height_mean_st": float(height.mean()), "start_height_sd_st": float(height.std()),
        "alike_r": float(np.mean(cors)), "alike_counted": int(len(cors)),
        "median_pitch_hz": fm, "identity_sd_st": float((12 * np.log2(meds / fm)).std()),
        "body_range_st": mean("body_range_st"), "up_st": mean("up_st"), "vel_st_s": mean("vel_st_s"),
        "accents_per_s": float(sum(sm[i]["accents"] for i in full) / sum(sm[i]["dur"] for i in full)),
        "emod_db": mean("emod_db"), "presence_alpha_db": mean("alpha_db"), "jumps_pct": 100 * mean("jumps"),
    }


ROWS = [("words", "words", "{:.0f}"), ("sentences", "sentences", "{:.0f}"), ("words_per_sentence_mean", "words a sentence, mean", "{:.1f}"),
        ("words_per_sentence_sd", "words a sentence, spread", "{:.1f}"),
        ("wpm_while_speaking", "words a minute while speaking", "{:.0f}"), ("syl_per_s", "syllables a second", "{:.2f}"),
        ("wpm_over_lines", "words a minute over lines, gaps included", "{:.0f}"), ("voice_seconds", "seconds of voice", "{:.0f}"),
        ("gap_mean_s", "gap between sentences of a line (cued lines left out), mean s", "{:.2f}"), ("gap_sd_s", "gap, spread s", "{:.2f}"),
        ("gap_share_under_0.35_s", "share of gaps under 0.35 s", "{:.2f}"),
        ("deep_fall_share", "share of sentences ending 5 st or more under their median", "{:.2f}"),
        ("deep_falls", "such endings in the film", "{:.0f}"),
        ("landing_mean_st", "landing, mean st", "{:.1f}"), ("landing_sd_st", "landing, spread st", "{:.2f}"),
        ("pitch_reset_mean_st", "pitch reset at a sentence start, mean st", "{:.1f}"), ("pitch_reset_sd_st", "pitch reset, spread st", "{:.1f}"),
        ("start_height_sd_st", "sentence start height, spread st", "{:.1f}"),
        ("alike_r", "consecutive sentences alike, r", "{:.2f}"),
        ("median_pitch_hz", "median pitch Hz", "{:.0f}"), ("identity_sd_st", "sentence-to-sentence median pitch, sd st", "{:.2f}"),
        ("body_range_st", "body range st", "{:.1f}"), ("up_st", "reach up st", "{:.1f}"), ("vel_st_s", "pitch velocity st/s", "{:.1f}"),
        ("accents_per_s", "accents a second", "{:.2f}"), ("emod_db", "level movement dB", "{:.1f}"),
        ("presence_alpha_db", "presence dB", "{:.1f}"), ("jumps_pct", "pitch jumps %", "{:.1f}")]


def main():
    recs = {"first casting": (os.path.join(ROOT, "out", "vo"), os.path.join(HERE, "timing.json")),
            "recast, sentence by sentence": (os.path.join(OUT, "prev"), os.path.join(OUT, "prev", "timing2.json")),
            "recast, conversational": (OUT, os.path.join(HERE, "timing2.json"))}
    res = {k: delivery(*v) for k, v in recs.items()}
    json.dump(res, open(os.path.join(OUT, "delivery.json"), "w"), indent=1)
    names = list(res)
    L = ["# Recited or conversational: the three recordings measured", "",
         "Measured by `src/voice/measure2.py` (definitions in its header). Nobody on the crew can hear; this is not a judgment by ear.", "",
         "| measure | " + " | ".join(names) + " |", "|---|" + "---|" * len(names)]
    for k, lab, f in ROWS:
        L.append(f"| {lab} | " + " | ".join(f.format(res[n][k]) for n in names) + " |")
    open(os.path.join(OUT, "delivery.md"), "w").write("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    main()
