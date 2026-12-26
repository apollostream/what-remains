"""Old narrator against new, measured on every sentence of the film; the final configs on the audition
passages; and a small test of whether punctuation or stress marks add movement without changing the words.

Run from video/feature/, after src/voice/record2.py:   out/venv/bin/python casting/compare_casts.py
Writes out/casting2/old_vs_new.json, out/casting2/punctuation.json; adds the final configs to measures.json.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import audition2 as A  # noqa: E402
import record2  # noqa: E402

ROOT = A.ROOT


def film(vo, timing):
    t = json.load(open(timing))
    sm, order = {}, []
    for s in t["sentences"]:
        y, _ = sf.read(os.path.join(ROOT, "out", vo, s["file"]), dtype="float32")
        sm[s["id"]] = A.sentence_measures(y, s["text"])
        sm[s["id"]]["line"] = s["line"]
        order.append(s["id"])
    full = [i for i in order if sm[i]["syl"] >= 5 and "sd_st" in sm[i]]
    mean = lambda k: float(np.mean([sm[i][k] for i in full]))
    meds = np.array([sm[i]["f0_med"] for i in order if "f0_med" in sm[i]])
    fm = float(np.median(meds))
    dev = 12 * np.log2(meds / fm)
    cors = [np.corrcoef(sm[a]["contour"], sm[b]["contour"])[0, 1] for a, b in zip(order[:-1], order[1:])
            if sm[a]["line"] == sm[b]["line"] and "contour" in sm[a] and "contour" in sm[b]]
    land = np.array([sm[i]["landing_st"] for i in order if "landing_st" in sm[i]])
    endm = np.array([sm[i]["end_move_st"] for i in order if "end_move_st" in sm[i]])
    gaps = [b["start"] - a["end"] for a, b in zip(t["sentences"][:-1], t["sentences"][1:]) if a["line"] == b["line"]]
    q = {i: {k: round(sm[i][k], 2) for k in ("landing_st", "end_move_st", "range_st", "dur")} |
            {"off_voice_st": round(12 * np.log2(sm[i]["f0_med"] / fm), 2), "syl_s": round(sm[i]["syl"] / (sm[i]["dur"] - 0.07), 2)}
         for i in ("N0208_1", "N0705_3", "N1004_3", "N0906_2")}
    return {"median_pitch_hz": fm, "range_st": mean("range_st"), "sd_st": mean("sd_st"), "body_range_st": mean("body_range_st"),
            "up_st": mean("up_st"), "vel_st_s": mean("vel_st_s"),
            "accents_per_s": float(sum(sm[i]["accents"] for i in full) / sum(sm[i]["dur"] for i in full)),
            "landing_mean_st": float(land.mean()), "landing_sd_st": float(land.std()),
            "ends_level_share": float((np.abs(endm) <= 1).mean()), "ends_rising_share": float((endm > 1).mean()),
            "tune_repeat_r": float(np.mean(cors)), "emod_db": mean("emod_db"), "presence_alpha_db": mean("alpha_db"),
            "centroid_hz": mean("centroid_hz"), "identity_sd_st": float(dev.std()), "identity_worst_st": float(np.abs(dev).max()),
            "jumps_pct": 100 * mean("jumps"), "voicing": mean("voicing"),
            "syl_per_s": float(sum(sm[i]["syl"] for i in order) / sum(sm[i]["dur"] - 0.07 for i in order)),
            "wpm_speaking": t["summary"]["words_per_minute_while_speaking"], "wpm_over_lines": t["summary"]["words_per_minute_over_lines"],
            "voiced_seconds": t["summary"]["voiced_seconds"], "percent_of_film": t["summary"]["percent_of_film"],
            "gap_inside_lines_median_s": float(np.median(gaps)), "gap_inside_lines_mean_s": float(np.mean(gaps)),
            "voice_free_8s_blocks_s": t["summary"]["seconds_in_voice_free_blocks_of_8s_or_more"], "quiet_lines": q}


def punctuation(asr2):
    booth = record2.Booth()
    tests = {
        "N0204_2": ["Every service, every receipt, in order.", "Every service — every receipt — in order.", "Every service; every receipt; in order.",
                    "Every service, every receipt... in order."],
        "N0404_3": ["Ask at how many curbs it would happen.", "Ask, at how many curbs it would happen.", "Ask: at how many curbs, it would happen.",
                    "ph:STRESS how"],
        "N1103_2": ["You leave knowing how sure you are.", "You leave, knowing how sure you are.", "You leave knowing — how sure you are.", "ph:STRESS how"],
        "N0705_2": ["And belief is not a count.", "And belief, is not a count.", "And belief — is not a count.", "ph:STRESS not"],
        "N0302_1": ["Would you have bought it?", "Would you have bought it.", "Would you, have bought it?"],
        "N0603_1": ["You know more than you did, and you are less sure.", "You know more than you did — and you are less sure.",
                    "You know more than you did... and you are less sure."],
    }
    stress = {"how": ("hˌaʊ", "hˈaʊ"), "not": ("nˌɑːt", "nˈɑːt")}
    out = {}
    for tid, vs in tests.items():
        ref = vs[0]
        base_ph = booth.phonemes(ref)
        rows = []
        for v in vs:
            if v.startswith("ph:STRESS"):
                a, b = stress[v.split()[1]]
                say = "ph:" + base_ph.replace(a, b)
                if say[3:] == base_ph:
                    continue
            else:
                say = v
            raw, ph = booth.raw(say, record2.BASE_SPEED)
            y, _ = record2.engineer(raw, ph)
            m = A.sentence_measures(y, ref)
            h = [record2.hear(e, y) for e in asr2]
            rows.append({"sent": say, "dur": round(m["dur"], 2), "range_st": round(m["range_st"], 1), "body_range_st": round(m["body_range_st"], 1),
                         "up_st": round(m["up_st"], 1), "accents": m["accents"], "landing_st": round(m["landing_st"], 1),
                         "end_move_st": round(m["end_move_st"], 1),
                         "words_heard": [record2.norm_words(x) == record2.norm_words(ref) for x in h], "heard": h[1]})
            print(tid, rows[-1], flush=True)
        out[tid] = rows
    return out


if __name__ == "__main__":
    res = {"old": film("vo", os.path.join(ROOT, "src", "voice", "timing.json")),
           "new": film("vo2", os.path.join(ROOT, "src", "voice", "timing2.json"))}
    json.dump(res, open(os.path.join(A.OUT, "old_vs_new.json"), "w"), indent=1)
    for k in res["old"]:
        if k != "quiet_lines":
            print(f"{k:28s} {res['old'][k]:8.2f} {res['new'][k]:8.2f}")
    print(json.dumps({k: v["quiet_lines"] for k, v in res.items()}))
    two = record2.ears()
    json.dump(punctuation(two), open(os.path.join(A.OUT, "punctuation.json"), "w"), indent=1, ensure_ascii=False)
    db, texts = A.load(), A.script_takes()
    A.run_config("x_michael65_liam35", record2.CAST, record2.BASE_SPEED, "floor60", two[0], texts, db, tag="__FIRST_CHOICE")
    A.run_config("x_michael55_liam30_heart15", record2.UNDERSTUDY, record2.UNDERSTUDY_SPEED, "floor60", two[0], texts, db, tag="__UNDERSTUDY")
