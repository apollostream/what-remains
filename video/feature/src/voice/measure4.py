"""Melody and dynamics: the storyteller recording (out/vo4) against the recording of record before it (out/vo3).

Run from video/feature/, after record4.py --assemble:   out/venv/bin/python src/voice/measure4.py
Reads   out/vo3/lines.json, out/vo3/lines/     the conversational recording (draft 2's words, 53 lines)
        out/vo4/lines.json, out/vo4/lines/     this recording (the storyteller's words, 60 lines)
Writes  out/vo4/delivery.json, out/vo4/delivery.md, out/vo4/natural_timing.json, out/vo4/vo3_natural_timing.json

The measures are measure2.py's (its header defines them), taken as measure3.py took them: each recording as it was
said, the line clips end to end; the units are the sentences of a line, found on the waveform, and in a cued line
the cued pieces. Added here, because ruling 43 names them:
  per line   pitch range (5th to 95th percentile of the whole line, st), pitch movement (mean over the line's units of
             the range in the first three quarters of each: the tune before the final fall), deep falls, pace
  between lines   the spread of pace (words a minute while speaking, line by line), of level (LUFS of the dry clip, and
             of the model's own level before any gain) and of median pitch
The words differ between the two recordings (the script was rewritten), so this compares two deliveries of two
texts; only N0802 and N0804 are the same words. Nobody on the crew can hear: these are measurements.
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
SR = 48000
VO3 = os.path.join(ROOT, "out", "vo3")
VO4 = os.path.join(ROOT, "out", "vo4")
VO3_CUED = ["N0207", "N0904", "N1101", "N1201"]
SCRIPT = json.load(open(os.path.join(ROOT, "script", "narration.json")))
VO4_CUED = [l["id"] for l in SCRIPT["lines"] if "cues" in l]
PARTS = [("the prologue (S00)", {"S00"}), ("the first telling (S01 to S03)", {"S01", "S02", "S03"}),
         ("the counting (S04 to S09)", {"S04", "S05", "S06", "S07", "S08", "S09"}),
         ("the ending (S10, S11)", {"S10", "S11"}), ("the page (S12)", {"S12"})]


def natural_timing(vo_dir, cued, path):
    """A recording as a timing document measure2.py can read: the line clips end to end, one second apart."""
    doc = json.load(open(os.path.join(vo_dir, "lines.json")))
    t, lines, takes, sents = 0.0, [], [], []
    for r in doc["lines"]:
        lines.append({"id": r["id"], "seq": r["seq"], "text": r["text"], "start": t, "end": t + r["duration"], "duration": r["duration"]})
        takes.append({"id": r["id"], "line": r["id"], "file": r["file"], "start": t})
        if len(r["pieces"]) > 1 and r["id"] in cued:
            spans = [(p["text"], p["onset"], p["offset"]) for p in r["pieces"]]
        else:
            y = sf.read(os.path.join(vo_dir, r["file"]), dtype="float32")[0]
            spans = R.sentence_spans(y, r["text"], r["words"])
        for k, (text, a, b) in enumerate(spans, 1):
            sents.append({"id": f"{r['id']}_{k}", "line": r["id"], "take": r["id"], "text": text, "start": round(t + a, 3), "end": round(t + b, 3)})
        t += r["duration"] + 1.0
    json.dump({"lines": lines, "takes": takes, "sentences": sents}, open(path, "w"), indent=1)
    return path, doc


def per_line(vo_dir, timing_path, doc):
    """[{id, seq, range_st, movement_st, deep, units, wpm, lufs, model_lufs, f0_med}] for every line of a recording."""
    S, t = M2.sentences_of(vo_dir, timing_path)
    recs = {r["id"]: r for r in doc["lines"]}
    out = []
    for l in t["lines"]:
        y = sf.read(os.path.join(vo_dir, recs[l["id"]]["file"]), dtype="float32")[0]
        whole = A.sentence_measures(y, l["text"])
        units = [(s[2], A.sentence_measures(s[3], s[2])) for s in S if s[1] == l["id"]]
        land = [m["landing_st"] for _, m in units if "landing_st" in m and m["syl"] >= 3]
        body = [m["body_range_st"] for _, m in units if "body_range_st" in m and m["syl"] >= 4]
        qs = [m for tx, m in units if tx.rstrip("”\"").endswith("?") and "end_move_st" in m]
        words = sum(m["words"] for _, m in units)
        dur = sum(m["dur"] for _, m in units)
        out.append({"id": l["id"], "seq": l["seq"], "range_st": whole.get("range_st"), "movement_st": float(np.mean(body)) if body else whole.get("body_range_st"),
                    "deep": int(sum(v <= -5 for v in land)), "units": len(land), "final_landing_st": land[-1] if land else None,
                    "questions": len(qs), "questions_rising": int(sum(1 for m in qs if m["end_move_st"] > 0.5 or m["landing_st"] > 0)),
                    "wpm": words / dur * 60, "words": words, "syl_s": sum(m["syl"] for _, m in units) / dur, "lufs": recs[l["id"]]["lufs"], "model_lufs": recs[l["id"]]["model_lufs"],
                    "speed": recs[l["id"]]["speed"], "f0_med": whole.get("f0_med"), "emod_db": whole.get("emod_db")})
    return out


def between(P):
    """How much the lines of a recording differ from one another, and the per-line means."""
    long = [p for p in P if p["words"] >= 6]
    wpm = np.array([p["wpm"] for p in long])
    f0 = np.array([p["f0_med"] for p in P if p["f0_med"]])
    alt = sum(1 for a, b in zip(P[:-1], P[1:]) if a["final_landing_st"] is not None and b["final_landing_st"] is not None
              and a["final_landing_st"] <= -5 and b["final_landing_st"] <= -5)
    return {"lines": len(P), "line_range_mean_st": float(np.mean([p["range_st"] for p in P])),
            "line_range_sd_st": float(np.std([p["range_st"] for p in P])),
            "line_movement_mean_st": float(np.mean([p["movement_st"] for p in P])),
            "deep_fall_share": float(sum(p["deep"] for p in P) / sum(p["units"] for p in P)),
            "lines_ending_deep_share": float(np.mean([p["final_landing_st"] <= -5 for p in P if p["final_landing_st"] is not None])),
            "pairs_of_lines_both_ending_deep_share": alt / (len(P) - 1),
            "questions": int(sum(p["questions"] for p in P)), "questions_rising": int(sum(p["questions_rising"] for p in P)),
            "pace_mean_wpm": float(wpm.mean()), "pace_sd_wpm": float(wpm.std()), "pace_min_wpm": float(wpm.min()), "pace_max_wpm": float(wpm.max()),
            "pace_sd_syl_s": float(np.std([p["syl_s"] for p in long])),
            "speed_settings": sorted({round(p["speed"], 2) for p in P}),
            "level_sd_lu": float(np.std([p["lufs"] for p in P])), "level_spread_lu": float(np.ptp([p["lufs"] for p in P])),
            "model_level_sd_lu": float(np.std([p["model_lufs"] for p in P])), "model_level_spread_lu": float(np.ptp([p["model_lufs"] for p in P])),
            "line_median_pitch_sd_st": float((12 * np.log2(f0 / np.median(f0))).std())}


def part(vo_dir, timing_path, keep):
    """measure3.part: rate, falls, resets and likeness over the units of the lines for which keep(line id, seq)."""
    S, t = M2.sentences_of(vo_dir, timing_path)
    seq = {l["id"]: l["seq"] for l in t["lines"]}
    S = [s for s in S if keep(s[1], seq[s[1]])]
    if not S:
        return None
    sm = {s[0]: A.sentence_measures(s[3], s[2]) for s in S}
    ep = {s[0]: M2.edge_pitch(s[3]) for s in S}
    pairs = [(a, b) for a, b in zip(S[:-1], S[1:]) if a[1] == b[1]]
    land = np.array([sm[s[0]]["landing_st"] for s in S if "landing_st" in sm[s[0]] and sm[s[0]]["syl"] >= 3])
    reset = np.array([12 * np.log2(ep[b[0]][0] / ep[a[0]][1]) for a, b in pairs if ep[a[0]] and ep[b[0]]])
    cors = [np.corrcoef(sm[a[0]]["contour"], sm[b[0]]["contour"])[0, 1] for a, b in pairs if "contour" in sm[a[0]] and "contour" in sm[b[0]]]
    body = [sm[s[0]]["body_range_st"] for s in S if "body_range_st" in sm[s[0]] and sm[s[0]]["syl"] >= 5]
    words = sum(sm[s[0]]["words"] for s in S)
    dur = sum(sm[s[0]]["dur"] for s in S)
    return {"sentences": len(S), "words": int(words), "wpm_while_speaking": float(words / dur * 60),
            "deep_fall_share": float((land <= -5).mean()), "deep_falls": int((land <= -5).sum()),
            "landing_mean_st": float(land.mean()), "landing_sd_st": float(land.std()),
            "pitch_reset_mean_st": float(reset.mean()) if len(reset) else None,
            "alike_r": float(np.mean(cors)) if cors else None, "body_range_st": float(np.mean(body)) if body else None}


def main():
    n3, d3 = natural_timing(VO3, VO3_CUED, os.path.join(VO4, "vo3_natural_timing.json"))
    n4, d4 = natural_timing(VO4, VO4_CUED, os.path.join(VO4, "natural_timing.json"))
    recs = {"vo3 (the recording before)": (VO3, n3, d3, VO3_CUED), "vo4 (this recording)": (VO4, n4, d4, VO4_CUED)}
    names = list(recs)
    res, lines, btw, cued, rest, parts = {}, {}, {}, {}, {}, {}
    for k, (vo, nat, doc, cu) in recs.items():
        res[k] = M2.delivery(vo, nat)
        S, _ = M2.sentences_of(vo, nat)
        g = np.array([b[4] - a[5] for a, b in zip(S[:-1], S[1:]) if a[1] == b[1]])     # every gap is the voice's own
        res[k].update({"gap_mean_s": float(g.mean()), "gap_sd_s": float(g.std()), "gap_median_s": float(np.median(g)),
                       "gap_share_under_0.35_s": float((g < 0.35).mean()), "gaps_counted": int(len(g))})
        lines[k] = per_line(vo, nat, doc)
        btw[k] = between(lines[k])
        cued[k] = part(vo, nat, lambda lid, seq: lid in cu)
        rest[k] = part(vo, nat, lambda lid, seq: lid not in cu)
        parts[k] = {title: part(vo, nat, lambda lid, seq, ss=ss: seq in ss) for title, ss in PARTS}
    json.dump({"film": res, "between_lines": btw, "cued_lines": cued, "other_lines": rest, "parts": parts, "per_line": lines},
              open(os.path.join(VO4, "delivery.json"), "w"), indent=1)

    f = lambda v, fmt: "-" if v is None else fmt.format(v)
    row = lambda lab, vals: f"| {lab} | " + " | ".join(vals) + " |"
    head = lambda first: [f"| {first} | " + " | ".join(names) + " |", "|---|" + "---|" * len(names)]
    s4 = d4["summary"]
    L = ["# Melody and dynamics: the storyteller recording (vo4) against the recording before it (vo3)", "",
         "Measured by `src/voice/measure4.py` with the measures of `src/voice/measure2.py` (definitions in its header), each recording as it",
         "was said. The words differ: vo3 is draft 2's narration (53 lines), vo4 is the storyteller's rewrite (60 lines); only N0802 and",
         "N0804 are the same words in both. Nobody on the crew can hear; this is not a judgment by ear.", "",
         "## What ruling 43 asked to be beaten", ""] + head("measure")
    B = [("line_range_mean_st", "pitch range of a line (5th to 95th percentile), mean st", "{:.1f}"),
         ("line_movement_mean_st", "pitch movement of a line before its final falls, mean st", "{:.1f}"),
         ("deep_fall_share", "share of sentences and cued pieces ending 5 st or more under their median", "{:.2f}"),
         ("lines_ending_deep_share", "share of lines whose last sentence ends so", "{:.2f}"),
         ("pairs_of_lines_both_ending_deep_share", "share of neighbouring lines that both end so", "{:.2f}"),
         ("pace_sd_wpm", "pace between lines (six words or more): spread, words a minute", "{:.1f}"),
         ("pace_sd_syl_s", "the same in syllables a second (less at the mercy of long words)", "{:.2f}"),
         ("pace_min_wpm", "slowest such line, words a minute", "{:.0f}"), ("pace_max_wpm", "quickest such line, words a minute", "{:.0f}"),
         ("model_level_sd_lu", "level between lines as the model said them: spread LU", "{:.2f}"),
         ("level_sd_lu", "level between lines as delivered (dry clips): spread LU", "{:.2f}"),
         ("level_spread_lu", "loudest line over quietest as delivered, LU", "{:.2f}"),
         ("line_median_pitch_sd_st", "median pitch between lines: spread st", "{:.2f}")]
    for k, lab, fmt in B:
        L.append(row(lab, [fmt.format(btw[n][k]) for n in names]))
    L.append(row("questions that end above where they were / questions", [f"{btw[n]['questions_rising']} / {btw[n]['questions']}" for n in names]))
    L.append(row("consecutive sentences alike, r", ["{:.2f}".format(res[n]["alike_r"]) for n in names]))
    L.append(row("pitch reset at a sentence start, mean st", ["{:.1f}".format(res[n]["pitch_reset_mean_st"]) for n in names]))
    L.append(row("speed settings used (model scale)", [", ".join(f"{v:.2f}" for v in btw[n]["speed_settings"]) for n in names]))
    L += ["", f"vo4: {s4['takes_measured']} takes were measured for {s4['lines']} lines ({s4['takes_passing']} passed every check); "
              f"{len(s4['kept_from_a_call_with_neighbours'])} lines were kept from a call with their neighbours, "
              f"{len(s4['kept_with_other_punctuation'])} with a punctuation other than the script's, "
              f"{len(s4['kept_off_directed_speed'])} at 0.02 off their directed speed. Lines failing a check: "
              f"{', '.join(s4['failing']) or 'none'}.", "",
          "### Read with these in mind", "",
          "- **Beaten:** deep final falls (sentences, line ends, and neighbouring lines that both end on one), pitch movement before the "
          "final fall, and level between lines (vo3 set every clip to one loudness; here a clip keeps its own level within 0.75 LU of the target).",
          "- **Not beaten:** the 5th-to-95th percentile range of a whole line is a little narrower, because it counts the final fall itself and "
          "there are fewer deep ones; pitch movement before the fall is the fairer measure of melody. The spread of pace between lines is "
          "smaller than vo3's although twelve speed settings were used against three: line pace is set mostly by the words (vo3's script had "
          "more very short lines), and the speed range allowed (0.80 to 0.92) is all in use. Contour likeness and pitch reset are level with vo3.",
          "- **Questions.** The measure counts a question as rising when its last 80 ms sit above the stretch before, or its ending is above its "
          "own median. English wh-questions (how often, why wouldn't you, what would you do) fall when spoken naturally; the yes-or-no and "
          "echo questions are the ones that should rise. The line-by-line table and `lines.json` (tune.questions_rising) say which did.",
          "- **The choice is by measurement.** Picking the best-scoring of several takes favours takes the measure happens to like; whether "
          "they are the takes an ear would pick is for the owner (`out/vo4/listen.html`).", "",
          "## The whole film, by measure2.py", ""] + head("measure")
    for k, lab, fmt in M2.ROWS:
        if k == "gap_mean_s":
            lab = "gap between sentences of a line, as said, mean s"
        L.append(row(lab, [fmt.format(res[n][k]) for n in names]))
    L += ["", "## By part of the film", ""]
    for title, _ in PARTS:
        L += ["### " + title, ""] + head("measure")
        for k, lab, fmt in (("sentences", "sentences or phrases", "{:.0f}"), ("wpm_while_speaking", "words a minute while speaking", "{:.0f}"),
                            ("body_range_st", "body range st", "{:.1f}"),
                            ("deep_fall_share", "share ending 5 st or more under their median", "{:.2f}"),
                            ("landing_mean_st", "landing, mean st", "{:.1f}"), ("landing_sd_st", "landing, spread st", "{:.2f}"),
                            ("pitch_reset_mean_st", "pitch reset at a start, mean st", "{:.1f}"), ("alike_r", "consecutive contours alike, r", "{:.2f}")):
            L.append(row(lab, [f(parts[n][title][k] if parts[n][title] else None, fmt) for n in names]))
        L.append("")
    for title, d in ((f"The lines cut to picture cues (vo3: {', '.join(VO3_CUED)}; vo4: {', '.join(VO4_CUED)})", cued), ("Every other line", rest)):
        L += ["## " + title, ""] + head("measure")
        for k, lab, fmt in (("sentences", "sentences or phrases", "{:.0f}"), ("wpm_while_speaking", "words a minute while speaking", "{:.0f}"),
                            ("deep_fall_share", "share ending 5 st or more under their median", "{:.2f}"), ("deep_falls", "such endings", "{:.0f}"),
                            ("landing_mean_st", "landing, mean st", "{:.1f}"), ("landing_sd_st", "landing, spread st", "{:.2f}"),
                            ("pitch_reset_mean_st", "pitch reset at a start, mean st", "{:.1f}"), ("alike_r", "consecutive contours alike, r", "{:.2f}")):
            L.append(row(lab, [f(d[n][k], fmt) for n in names]))
        L.append("")
    v3 = {p["id"]: p for p in lines[names[0]]}
    L += ["## Line by line (vo4; the vo3 line of the same number beside it where there was one, though its words differ)", "",
          "| line | speed | said | words a minute | range st | movement st | deep falls | level LU re target | vo3: range st | vo3: deep falls |",
          "|---|---|---|---|---|---|---|---|---|---|"]
    r4 = {r["id"]: r for r in d4["lines"]}
    for p in lines[names[1]]:
        o = v3.get("N1201" if p["id"] == "N1206" else p["id"])
        r = r4[p["id"]]
        said = ("with " + r["context"].replace(p["id"], "").strip("+").replace("++", "+")) if r["context"] != "alone" else r["say_why"]
        L.append(f"| {p['id']} | {p['speed']:.2f} | {said[:60]} | {p['wpm']:.0f} | {p['range_st']:.1f} | {p['movement_st']:.1f} | {p['deep']}/{p['units']} | "
                 f"{p['lufs'] - d4['target_dry_lufs']:+.2f} | " + (f"{o['range_st']:.1f} | {o['deep']}/{o['units']} |" if o else "- | - |"))
    open(os.path.join(VO4, "delivery.md"), "w").write("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    main()
