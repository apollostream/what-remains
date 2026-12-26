"""Recited or conversational? This recording against the two before it, by the same measures as measure2.py.

Run from video/feature/, after record3.py:   out/venv/bin/python src/voice/measure3.py
Reads   out/vo2/prev/ + out/vo2/prev/timing2.json   the recast as first recorded (one call a sentence, built gaps)
        out/vo2/ + src/voice/timing2.json           the conversational recording (one call a line; cued lines one call a piece)
        out/vo3/lines/ + out/vo3/lines.json         this recording (every line one call; cued lines cut afterwards)
Writes  out/vo3/delivery.json, out/vo3/delivery.md, out/vo3/natural_timing.json (the lines end to end, as said)

The measures are measure2.py's (its header defines them), and the sentences of a line are found on the waveform the
way record2.py found them, so the three columns are like for like; in the four lines that used to be recorded a
piece at a time the pieces are the units, as they were then. This recording is measured as it was said: the gaps
inside a line are the voice's own, the cued lines included, since nothing was built. Two things are added:
  * the same measures on the four lines that used to be said a piece at a time (N0207, N0904, N1101, N1201): this
    is where the recital sound was found to sit (out/tts2/measures.md);
  * pace by part of the film: the body, and S10 with S11.
Nobody on the crew can hear: these are measurements, not a judgment by ear.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure2 as M2  # noqa: E402
import record2 as R  # noqa: E402

A = M2.A
ROOT = M2.ROOT
VO2 = os.path.join(ROOT, "out", "vo2")
VO3 = os.path.join(ROOT, "out", "vo3")
WERE_CUED = ["N0207", "N0904", "N1101", "N1201"]
SLOW = {"S10", "S11"}


def natural_timing():
    """This recording as a timing document measure2.py can read: the line clips end to end, one second apart."""
    doc = json.load(open(os.path.join(VO3, "lines.json")))
    t, lines, takes, sents = 0.0, [], [], []
    for r in doc["lines"]:
        lines.append({"id": r["id"], "seq": r["seq"], "text": r["text"], "start": t, "end": t + r["duration"], "duration": r["duration"]})
        takes.append({"id": r["id"], "line": r["id"], "file": r["file"], "start": t})
        if len(r["pieces"]) > 1 and r["id"] in WERE_CUED:      # the phrases that used to be separate recordings
            spans = [(p["text"], p["onset"], p["offset"]) for p in r["pieces"]]
        else:                                                    # as record2.py found the sentences of a call
            y = sf.read(os.path.join(VO3, r["file"]), dtype="float32")[0]
            spans = R.sentence_spans(y, r["text"], r["words"])
        for k, (text, a, b) in enumerate(spans, 1):
            sents.append({"id": f"{r['id']}_{k}", "line": r["id"], "take": r["id"], "text": text, "start": round(t + a, 3),
                          "end": round(t + b, 3)})
        t += r["duration"] + 1.0
    path = os.path.join(VO3, "natural_timing.json")
    json.dump({"lines": lines, "takes": takes, "sentences": sents}, open(path, "w"), indent=1)
    return path


def part(vo_dir, timing_path, keep, gaps_of_cued):
    """Rate, falls, gaps, resets and likeness over the sentences of the lines for which keep(line id, seq) is true."""
    S, t = M2.sentences_of(vo_dir, timing_path)
    seq = {l["id"]: l["seq"] for l in t["lines"]}
    S = [s for s in S if keep(s[1], seq[s[1]])]
    sm = {s[0]: A.sentence_measures(s[3], s[2]) for s in S}
    ep = {s[0]: M2.edge_pitch(s[3]) for s in S}
    pairs = [(a, b) for a, b in zip(S[:-1], S[1:]) if a[1] == b[1]]
    land = np.array([sm[s[0]]["landing_st"] for s in S if "landing_st" in sm[s[0]] and sm[s[0]]["syl"] >= 3])
    reset = np.array([12 * np.log2(ep[b[0]][0] / ep[a[0]][1]) for a, b in pairs if ep[a[0]] and ep[b[0]]])
    cors = [np.corrcoef(sm[a[0]]["contour"], sm[b[0]]["contour"])[0, 1] for a, b in pairs if "contour" in sm[a[0]] and "contour" in sm[b[0]]]
    words = sum(sm[s[0]]["words"] for s in S)
    dur = sum(sm[s[0]]["dur"] for s in S)
    out = {"sentences": len(S), "words": int(words), "wpm_while_speaking": float(words / dur * 60),
           "syl_per_s": float(sum(sm[s[0]]["syl"] for s in S) / dur),
           "deep_fall_share": float((land <= -5).mean()), "deep_falls": int((land <= -5).sum()), "landings_counted": int(len(land)),
           "landing_mean_st": float(land.mean()), "landing_sd_st": float(land.std()),
           "pitch_reset_mean_st": float(reset.mean()) if len(reset) else None,
           "alike_r": float(np.mean(cors)) if cors else None}
    if gaps_of_cued:
        g = np.array([b[4] - a[5] for a, b in pairs])
        out.update({"gap_mean_s": float(g.mean()), "gap_min_s": float(g.min()), "gap_max_s": float(g.max())})
    return out


def main():
    nat = natural_timing()
    recs = {"recast, sentence by sentence": (os.path.join(VO2, "prev"), os.path.join(VO2, "prev", "timing2.json")),
            "recast, conversational (vo2)": (VO2, os.path.join(HERE, "timing2.json")),
            "this recording (vo3)": (VO3, nat)}
    res = {k: M2.delivery(*v) for k, v in recs.items()}
    # measure2.py leaves the gaps of the cued lines out (the picture set them). Here the voice set them: count them all.
    S, _ = M2.sentences_of(*recs["this recording (vo3)"])
    g = np.array([b[4] - a[5] for a, b in zip(S[:-1], S[1:]) if a[1] == b[1]])
    res["this recording (vo3)"].update({"gap_mean_s": float(g.mean()), "gap_sd_s": float(g.std()), "gap_median_s": float(np.median(g)),
                                        "gap_share_under_0.35_s": float((g < 0.35).mean()), "gaps_counted": int(len(g))})
    cued = {k: part(*v, lambda lid, seq: lid in WERE_CUED, k.startswith("this")) for k, v in recs.items()}
    rest = {k: part(*v, lambda lid, seq: lid not in WERE_CUED, False) for k, v in recs.items()}
    body = {k: part(*v, lambda lid, seq: seq not in SLOW, False) for k, v in recs.items()}
    slow = {k: part(*v, lambda lid, seq: seq in SLOW, False) for k, v in recs.items()}
    json.dump({"film": res, "lines_that_were_cued_piece_by_piece": cued, "all_other_lines": rest, "body": body, "S10_S11": slow},
              open(os.path.join(VO3, "delivery.json"), "w"), indent=1)
    names = list(res)
    f = lambda v, fmt: "-" if v is None else fmt.format(v)
    L = ["# Recited or conversational: this recording against the two before it", "",
         "Measured by `src/voice/measure3.py` with the measures of `src/voice/measure2.py` (definitions in its header).",
         "Nobody on the crew can hear; this is not a judgment by ear.", "",
         "## The whole film", "", "| measure | " + " | ".join(names) + " |", "|---|" + "---|" * len(names)]
    for k, lab, fmt in M2.ROWS:
        if k == "gap_mean_s":
            lab = "gap between sentences of a line, mean s (vo3: every line, as said; the others: cued lines left out)"
        L.append(f"| {lab} | " + " | ".join(fmt.format(res[n][k]) for n in names) + " |")
    L += ["", "## Pace by part", "", "| words a minute while speaking | " + " | ".join(names) + " |", "|---|" + "---|" * len(names),
          "| the body (S01 to S09, S12) | " + " | ".join(f"{body[n]['wpm_while_speaking']:.0f}" for n in names) + " |",
          "| S10 and S11 | " + " | ".join(f"{slow[n]['wpm_while_speaking']:.0f}" for n in names) + " |"]
    for title, d in (("The four lines that used to be said a piece at a time (N0207, N0904, N1101, N1201)", cued), ("Every other line", rest)):
        L += ["", "## " + title, "", "| measure | " + " | ".join(names) + " |", "|---|" + "---|" * len(names)]
        for k, lab, fmt in (("sentences", "sentences or phrases", "{:.0f}"), ("wpm_while_speaking", "words a minute while speaking", "{:.0f}"),
                            ("deep_fall_share", "share ending 5 st or more under their median", "{:.2f}"), ("deep_falls", "such endings", "{:.0f}"),
                            ("landing_mean_st", "landing, mean st", "{:.1f}"), ("landing_sd_st", "landing, spread st", "{:.2f}"),
                            ("pitch_reset_mean_st", "pitch reset at a start, mean st", "{:.1f}"), ("alike_r", "consecutive contours alike, r", "{:.2f}")):
            L.append(f"| {lab} | " + " | ".join(f(d[n][k], fmt) for n in names) + " |")
        if d is cued:
            n = names[-1]
            L.append(f"| gap the voice left between pieces, s (vo3 only: mean, least, most) | - | - | "
                     f"{d[n]['gap_mean_s']:.2f}, {d[n]['gap_min_s']:.2f}, {d[n]['gap_max_s']:.2f} |")
    open(os.path.join(VO3, "delivery.md"), "w").write("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    main()
