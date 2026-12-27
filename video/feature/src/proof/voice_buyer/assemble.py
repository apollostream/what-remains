"""PROOF "voice_buyer": cut the buyer's two clips, match their loudness, measure them against the narration of record
(and, where its measures are on disk, the child version), write the page.

Run from video/feature/, after record_buyer.py:   out/venv/bin/python src/proof/voice_buyer/assemble.py
Reads   out/tmp/voice_buyer/takes/*.json, *.npy   the takes kept
        out/vo4/lines.json, out/vo4/lines/*.wav   the narration of record, as recorded and approved (read only)
        out/proof/voice/measures.json             the child version's measures, if written (read only)
Writes  out/proof/voice_buyer/buyer_first_minute.wav, buyer_last_minute.wav     48 kHz mono 16 bit
        out/proof/voice_buyer/measures.json, measures.md, listen.html

Copied from src/proof/voice/assemble.py (the child version's), so the chain and the measures are the same code:
every clip goes through the film's voice chain (src/voice/place.py chain()), line by line, with the pauses between
lines shortened so each plays in one go; then each whole clip is set to one integrated loudness and peak-stopped.
"""
import html
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "src", "voice"))
sys.path.insert(0, HERE)
import record4 as R4  # noqa: E402
import place as P  # noqa: E402
import measure2 as M2  # noqa: E402
import script_data as SD  # noqa: E402

R = R4.R
SR = 48000
OUT = os.path.join(ROOT, "out", "proof", "voice_buyer")
TAKES = os.path.join(ROOT, "out", "tmp", "voice_buyer", "takes")
CHILD = os.path.join(ROOT, "out", "proof", "voice")
VO4 = os.path.join(ROOT, "out", "vo4")
GAP, GAP_BEAT = 0.9, 1.6        # most silence left between two lines of a beat, and between two beats, in a clip
LOUD = -18.0                    # LUFS, every clip


def load_new():
    """{id: record} for the lines recorded here, levelled by record4's rule against the recording of record's median."""
    d4 = json.load(open(os.path.join(VO4, "lines.json")))
    mid, target = d4["model_lufs_median"], d4["target_dry_lufs"]
    out = {}
    for f in sorted(os.listdir(TAKES)):
        if not f.endswith(".json"):
            continue
        for lid, t in json.load(open(os.path.join(TAKES, f))).items():
            y = np.load(os.path.join(TAKES, lid + ".npy")).astype(np.float64)
            raw = R4.lufs_of(y)
            want = target + float(np.clip(raw - mid, -R4.LEVEL_BAND, R4.LEVEL_BAND))
            y = y * 10 ** ((want - raw) / 20)
            out[lid] = {"id": lid, "line": t["line"], "seq": t["line"]["seq"], "text": t["line"]["text"], "y": y, "lufs": want, "model_lufs": raw,
                        "kept": t["kept"], "takes": t["takes"], "lay": (t["sentences"], t["pieces"], t["cuts"], t["words"]),
                        "pause_after": t["line"]["pause_after"]}
    return out, d4


def load_record(d4, ids):
    script = {l["id"]: l for l in json.load(open(os.path.join(ROOT, "script", "narration.json")))["lines"]}
    recs = {r["id"]: r for r in d4["lines"]}
    out = {}
    for i in ids:
        r = recs[i]
        y, sr = sf.read(os.path.join(VO4, r["file"]), dtype="float64")
        assert sr == SR
        out[i] = {"id": i, "line": script[i], "seq": r["seq"], "text": r["text"], "y": y, "lufs": r["lufs"], "model_lufs": r["model_lufs"],
                  "kept": {"speed": r["speed"], "why": r["say_why"], "context": r["context"], "passed": r["passed"]}, "takes": r["takes"],
                  "lay": (r["sentences"], r["pieces"], r["cuts"], r["words"]), "pause_after": r["pause_after"]}
    return out


def clip(recs, ids, d4):
    """The lines one after another through the voice chain, at one loudness. (samples, seconds of voice)."""
    parts, voice = [np.zeros(int(0.2 * SR))], 0.0
    for k, i in enumerate(ids):
        r = recs[i]
        y = r["y"]
        x, _, _ = P.chain(np.concatenate([y, np.zeros(int(0.3 * SR))]), P.TARGET_LUFS + (r["lufs"] - d4["target_dry_lufs"]))
        parts.append(x[:len(y)])
        voice += len(y) / SR
        if k < len(ids) - 1:
            cap = GAP if recs[ids[k + 1]]["seq"] == r["seq"] else GAP_BEAT
            parts.append(np.zeros(int(min(cap, max(0.3, r["pause_after"])) * SR)))
    parts.append(np.zeros(int(0.5 * SR)))
    x = np.concatenate(parts)
    x = x * 10 ** ((LOUD - P.M.lufs(x)) / 20)
    x, _, _ = P.M.peak_stop(x)
    x = x * 10 ** ((LOUD - P.M.lufs(x)) / 20)
    return x, voice


def telephone(x):
    """The same samples through a telephone's band (300 to 3400 Hz) and a little of a small speaker's squash."""
    sos = signal.butter(4, [300, 3400], btype="band", fs=SR, output="sos")
    y = signal.sosfilt(sos, x)
    y = np.tanh(2.2 * y / (np.abs(y).max() + 1e-9)) / 2.2 * np.abs(y).max()
    y = y * 10 ** ((LOUD - P.M.lufs(y)) / 20)
    y, _, _ = P.M.peak_stop(y)
    return y * 10 ** ((LOUD - P.M.lufs(y)) / 20)


# ---------------------------------------------------------------- measures

def units(rec):
    """[(text, samples)]: the cued pieces of a cued line, otherwise its sentences (as record4.tune takes them)."""
    y = rec["y"].astype(np.float32)
    return [(t, y[int(a * SR):int(b * SR)]) for t, a, b in R4.units_for_tune(rec["line"], y, rec["lay"])]


def measure(recs, ids):
    A = R4._a()
    rows, per_line, resets, cors = [], [], [], []
    for i in ids:
        r = recs[i]
        y = r["y"].astype(np.float32)
        tu = R4.tune(r["line"], y, r["lay"])
        us = units(r)
        ms = [(t, A.sentence_measures(x, t)) for t, x in us]
        eps = [M2.edge_pitch(x) for t, x in us]
        for (ta, ma), (tb, mb), ea, eb in zip(ms[:-1], ms[1:], eps[:-1], eps[1:]):
            if ea and eb:
                resets.append(12 * np.log2(eb[0] / ea[1]))
            if "contour" in ma and "contour" in mb:
                cors.append(float(np.corrcoef(ma["contour"], mb["contour"])[0, 1]))
        for t, m in ms:
            rows.append({"line": i, "text": t, "words": m["words"], "syl": m["syl"], "dur": m["dur"],
                         "wpm": m["words"] / m["dur"] * 60, "body_range_st": m.get("body_range_st"), "range_st": m.get("range_st"),
                         "landing_st": m.get("landing_st"), "end_move_st": m.get("end_move_st"), "f0_med": m.get("f0_med")})
        words = sum(m["words"] for _, m in ms)
        dur = sum(m["dur"] for _, m in ms)
        per_line.append({"id": i, "speed": r["kept"]["speed"], "said": r["kept"]["why"] if r["kept"].get("context", "alone") == "alone" else "in one call: " + r["kept"]["context"],
                         "words": words, "wpm": words / dur * 60, "range_st": tu["range_st"], "movement_st": tu["movement_st"],
                         "deep": tu["deep_falls"], "units": len(tu["landings"]), "landings": tu["landings"], "final_landing_st": tu["final_landing_st"],
                         "questions": tu["questions"], "questions_rising": tu["questions_rising"], "f0_med": tu["f0_med_hz"],
                         "takes": len(r["takes"]), "takes_passing": sum(1 for t in r["takes"] if t["passed"]), "model_lufs": r["model_lufs"]})
    land = np.array([u["landing_st"] for u in rows if u["landing_st"] is not None and u["syl"] >= 3])
    body = [u["body_range_st"] for u in rows if u["body_range_st"] is not None and u["syl"] >= 4]
    words, dur, syl = sum(u["words"] for u in rows), sum(u["dur"] for u in rows), sum(u["syl"] for u in rows)
    long = [p for p in per_line if p["words"] >= 6]
    f0 = np.array([p["f0_med"] for p in per_line])
    both = sum(1 for a, b in zip(per_line[:-1], per_line[1:]) if a["final_landing_st"] is not None and b["final_landing_st"] is not None
               and a["final_landing_st"] <= -5 and b["final_landing_st"] <= -5)
    short = [u for u in rows if u["words"] <= 5 and u["landing_st"] is not None and u["syl"] >= 3]
    return {"lines": len(ids), "units": len(rows), "words": words, "seconds_speaking": dur,
            "words_per_sentence": words / len(rows), "short_units_share": float(np.mean([u["words"] <= 5 for u in rows])),
            "wpm_while_speaking": words / dur * 60, "syl_per_s": syl / dur,
            "pace_sd_wpm": float(np.std([p["wpm"] for p in long])), "pace_min_wpm": min(p["wpm"] for p in long), "pace_max_wpm": max(p["wpm"] for p in long),
            "line_range_mean_st": float(np.mean([p["range_st"] for p in per_line])),
            "movement_mean_st": float(np.mean(body)), "line_movement_mean_st": float(np.mean([p["movement_st"] for p in per_line])),
            "deep_falls": int((land <= -5).sum()), "landings": int(len(land)), "deep_fall_share": float((land <= -5).mean()),
            "landing_mean_st": float(land.mean()), "landing_sd_st": float(land.std()),
            "lines_ending_deep_share": float(np.mean([p["final_landing_st"] <= -5 for p in per_line if p["final_landing_st"] is not None])),
            "pairs_of_lines_both_ending_deep": both, "line_pairs": len(per_line) - 1,
            "short_units_deep": int(sum(u["landing_st"] <= -5 for u in short)), "short_units": len(short),
            "pitch_reset_mean_st": float(np.mean(resets)) if resets else None, "alike_r": float(np.mean(cors)) if cors else None,
            "questions": sum(p["questions"] for p in per_line), "questions_rising": sum(p["questions_rising"] for p in per_line),
            "median_pitch_hz": float(np.median(f0)), "line_median_pitch_sd_st": float((12 * np.log2(f0 / np.median(f0))).std()),
            "model_level_sd_lu": float(np.std([p["model_lufs"] for p in per_line])),
            "takes_measured": sum(p["takes"] for p in per_line), "takes_passing": sum(p["takes_passing"] for p in per_line),
            "per_line": per_line, "per_unit": rows}


ROWS = [("words", "words", "{:.0f}"), ("units", "sentences (or cued pieces)", "{:.0f}"), ("words_per_sentence", "words a sentence, mean", "{:.1f}"),
        ("short_units_share", "share of sentences of five words or fewer", "{:.2f}"),
        ("movement_mean_st", "PITCH MOVEMENT: pitch range of a sentence before its final fall, mean, semitones", "{:.1f}"),
        ("line_range_mean_st", "pitch range of a whole line (5th to 95th percentile), mean, semitones", "{:.1f}"),
        ("deep_fall_share", "DEEP FINAL FALLS: share of sentences ending 5 semitones or more under their own median", "{:.2f}"),
        ("landing_mean_st", "where a sentence lands against its median, mean, semitones", "{:.1f}"),
        ("landing_sd_st", "the same, spread (more is more varied endings)", "{:.2f}"),
        ("lines_ending_deep_share", "share of lines whose last sentence ends on a deep fall", "{:.2f}"),
        ("alike_r", "consecutive sentences with the same tune, r (less is better)", "{:.2f}"),
        ("pitch_reset_mean_st", "climb back up at a sentence start, mean, semitones (a reciter climbs to the same height every time)", "{:.1f}"),
        ("wpm_while_speaking", "PACE: words a minute while speaking", "{:.0f}"), ("syl_per_s", "syllables a second", "{:.2f}"),
        ("pace_sd_wpm", "pace between lines of six words or more: spread, words a minute", "{:.1f}"),
        ("pace_min_wpm", "slowest such line, words a minute", "{:.0f}"), ("pace_max_wpm", "quickest such line, words a minute", "{:.0f}"),
        ("median_pitch_hz", "median pitch, Hz", "{:.0f}"), ("line_median_pitch_sd_st", "median pitch between lines: spread, semitones", "{:.2f}"),
        ("model_level_sd_lu", "level between lines as the model said them: spread, LU", "{:.2f}")]


def table(cols, names):
    L = ["| measure | " + " | ".join(names) + " |", "|---|" + "---|" * len(names)]
    for k, lab, fmt in ROWS:
        L.append(f"| {lab} | " + " | ".join("-" if c[k] is None else fmt.format(c[k]) for c in cols) + " |")
    L.append("| sentences of five words or fewer that end on a deep fall | " + " | ".join(f"{c['short_units_deep']} of {c['short_units']}" for c in cols) + " |")
    L.append("| neighbouring lines that both end on a deep fall | " + " | ".join(f"{c['pairs_of_lines_both_ending_deep']} of {c['line_pairs']}" for c in cols) + " |")
    L.append("| questions that end above where they were / questions | " + " | ".join(f"{c['questions_rising']} / {c['questions']}" for c in cols) + " |")
    L.append("| takes measured (passing every check) | " + " | ".join(f"{c['takes_measured']} ({c['takes_passing']})" for c in cols) + " |")
    return L


def main():
    new, d4 = load_new()
    first = [l["id"] for l in SD.lines_of("first")]
    last = [l["id"] for l in SD.lines_of("last")]
    stop = [l["id"] for l in SD.lines_of("stop")]
    missing = [i for i in first + last + stop if i not in new]
    assert not missing, f"not recorded yet: {missing}"
    failing = [i for i in first + last + stop if not new[i]["kept"]["passed"]]
    rec = load_record(d4, SD.RECORD_FIRST + SD.RECORD_LAST)
    info = {}
    for name, title, ids in (("buyer_first_minute", "The buyer: the first minute", first), ("buyer_last_minute", "The buyer: the last minute", last),
                             ("buyer_table_and_bar", "The buyer: the four endings and the bar", stop)):
        x, voice = clip(new, ids, d4)
        sf.write(os.path.join(OUT, name + ".wav"), x.astype(np.float32), SR, subtype="PCM_16")
        info[name] = {"title": title, "ids": ids, "file": name + ".wav", "seconds": len(x) / SR, "seconds_of_voice": voice,
                      "lufs": P.M.lufs(x), "peak_dbfs": float(20 * np.log10(np.abs(x).max())), "words": sum(SD.words(new[i]["text"]) for i in ids)}
    M = {"Y_stop": measure(new, stop), "Y_first": measure(new, first), "Y_last": measure(new, last), "Y": measure(new, first + last),
         "B_first": measure(rec, SD.RECORD_FIRST), "B_last": measure(rec, SD.RECORD_LAST), "B": measure(rec, SD.RECORD_FIRST + SD.RECORD_LAST)}
    child = None
    cm = os.path.join(CHILD, "measures.json")
    if os.path.exists(cm):
        child = json.load(open(cm))["measures"]
    json.dump({"clips": info, "failing_the_exact_words_check": failing, "measures": M}, open(os.path.join(OUT, "measures.json"), "w"), indent=1, default=float)

    L = ["# The buyer against the narration of record: what can be measured", "",
         "Made by `src/proof/voice_buyer/assemble.py` with the measures of `out/vo4/delivery.md` (record4.py `tune()`, casting/audition2.py",
         "`sentence_measures()`), on the dry clips, the same code for every column. **Nobody on the crew can hear. These are measurements,",
         "not a judgment by ear.** The words differ between the columns, so a difference can be the writing as much as the saying.", "",
         "## The two stretches together", ""]
    cols, names = [M["Y"], M["B"]], ["the buyer (first + last minute)", "the narration of record (same stretches)"]
    if child:
        cols.append(child["A"]); names.append("the child version (first + last minute)")
    L += table(cols, names)
    L += ["", "For scale, the whole narration of record (`out/vo4/delivery.md`): pitch movement 13.3 st, deep final falls 0.41, 189 words a minute,",
          "consecutive sentences alike r 0.25, pitch reset 6.6 st.", "", "## By stretch", ""]
    L += table([M["Y_first"], M["B_first"], M["Y_last"], M["B_last"]], ["buyer first minute", "of record, first stretch", "buyer last minute", "of record, last stretch"])
    L += ["", "The table and the bar (not in the two-stretch figures above):", ""] + table([M["Y_stop"]], ["buyer, the stop"])
    L += ["", "## The clips, as written to disk", "", "| clip | lines | words | seconds | seconds of voice | loudness LUFS | peak dBFS |", "|---|---|---|---|---|---|---|"]
    for k, c in info.items():
        L.append(f"| `{c['file']}` | {', '.join(c['ids'])} | {c['words']} | {c['seconds']:.1f} | {c['seconds_of_voice']:.1f} | {c['lufs']:.2f} | {c['peak_dbfs']:.1f} |")
    L += ["", "Lines kept although no take passed the exact-words check: " + (", ".join(failing) or "none") + ".", "",
          "## The buyer, line by line", "", "| line | speed | how it was said | takes (passing) | words a minute | range st | movement st | deep falls | landings st |", "|---|---|---|---|---|---|---|---|---|"]
    for p in M["Y"]["per_line"]:
        L.append(f"| {p['id']} | {p['speed']:.2f} | {p['said'][:70]} | {p['takes']} ({p['takes_passing']}) | {p['wpm']:.0f} | {p['range_st']:.1f} | {p['movement_st']:.1f} | "
                 f"{p['deep']}/{p['units']} | {', '.join(f'{v:+.1f}' for v in p['landings'])} |")
    L += ["", "## The buyer, sentence by sentence", "", "| line | sentence | words | words a minute | movement st | lands at st |", "|---|---|---|---|---|---|"]
    for u in M["Y"]["per_unit"]:
        f = lambda v: "-" if v is None else f"{v:+.1f}"
        L.append(f"| {u['line']} | {u['text']} | {u['words']} | {u['wpm']:.0f} | {'-' if u['body_range_st'] is None else format(u['body_range_st'], '.1f')} | {f(u['landing_st'])} |")
    open(os.path.join(OUT, "measures.md"), "w").write("\n".join(L) + "\n")

    e = html.escape

    def small(m):
        return (f"measured: {m['wpm_while_speaking']:.0f} words a minute while speaking; pitch movement {m['movement_mean_st']:.1f} semitones; "
                f"{m['deep_falls']} of {m['landings']} sentence endings fall deep")

    def block(name, label, listen, m):
        c = info[name]
        text = "".join(f"<p class='t{' ch' if new[i]['line'].get('changed') else ''}'><span>{i}{' · changed' if new[i]['line'].get('changed') else ''}</span>{e(new[i]['text'])}</p>" for i in c["ids"])
        return (f"<section><div class='l'><b>{e(label)}</b><p class='c'><i>Listen for:</i> {e(listen)}</p>"
                f"<audio controls preload='metadata' src='{c['file']}'></audio>"
                f"<p class='m'>{c['seconds']:.0f} s, {c['words']} words. {small(m)}.</p></div><div class='r'>{text}</div></section>")

    H = ["<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>",
         "<title>Who speaks: the buyer</title>",
         "<style>body{font:17px/1.55 Georgia,serif;max-width:1080px;margin:2em auto;padding:0 1.2em;color:#222;background:#faf8f4}"
         "h1{font-size:1.6em;margin-bottom:.2em}h2{font-size:1.2em;margin:2.4em 0 .3em;border-top:1px solid #d9d2c3;padding-top:1.1em}"
         "p.lead{color:#444;max-width:46em}section{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:2em;margin:1.2em 0 1.8em}"
         "@media(max-width:760px){section{grid-template-columns:1fr;gap:.6em}}"
         "div.l b{font:600 14px/1.3 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#333}"
         "p.c{margin:.5em 0 .7em}audio{width:100%;height:40px;margin:.2em 0}p.m{font:13px/1.45 system-ui,sans-serif;color:#666;margin:.5em 0 0}"
         "div.r{border-left:2px solid #d9d2c3;padding-left:1.2em}p.t{margin:.1em 0 .7em;font-style:italic}"
         "p.t.ch{background:#fff3c9;border-left:4px solid #c98a00;padding:.35em .6em;margin-left:-.75em}p.t.ch span{color:#8a5a00;font-weight:600}"
         "p.t span{font:11px system-ui,sans-serif;font-style:normal;color:#999;margin-right:.6em}"
         "table{border-collapse:collapse;font:14px/1.4 system-ui,sans-serif;margin:.8em 0}td,th{border-bottom:1px solid #e3ddcf;padding:.35em .9em .35em 0;text-align:left;vertical-align:top}"
         "td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}p.small{font:13.5px/1.5 system-ui,sans-serif;color:#555;max-width:52em}</style>",
         "<h1>Who speaks: the buyer</h1>",
         "<p class='lead'>No child and no parent. The person who wanted the car tells the afternoon themselves, looking back. "
         "The picture book is the story they had told themselves before they got off the bus. Same cast and recording method as the narration you approved; only the words and who is speaking change.</p>",
         "<p class='small'>Headphones, at the level you would watch a film. Both clips are set to the same loudness "
         f"({LOUD:.0f} LUFS; measured {min(c['lufs'] for c in info.values()):.1f} and {max(c['lufs'] for c in info.values()):.1f}) and went through the film's voice chain. "
         "No music, no picture. Pauses between lines are shortened to about a second so each clip plays in one go: in the film the picture has the long ones "
         "(some seventeen seconds of dark sit after “a good car”, and the wordless keys and the bus sit before “So I took the bus home”). Nobody on the crew can hear; every take was chosen by measurement.</p>",
         "<p class='small'><b>Changed since your first hearing</b> (marked in yellow beside the players): Y0001, the prologue, rewritten and said slower; "
         "Y0202, the mechanic line, with your sentence; Y0902, the three questions. On Y0902: the voice model would not raise these questions however they were written "
         "(about 150 takes, all falling), so the line was said in four calls and the pitch of the end of each question, and nothing else, was redrawn upward with Praat. "
         "Measured afterwards, the three questions rise by 3.9, 3.6 and 3.2 semitones over their last syllable. The pause between a question and its answer is 0.22 s, "
         "and between pairs 0.45 s. Listen for whether the upturns sound spoken or processed.</p>",
         "<h2>The first minute</h2>",
         block("buyer_first_minute", "The buyer: prologue, the curb, the first telling",
               "whether the prologue is now warm and curious and not curt; whether “he” in the mechanic line is plainly the seller; and whether “and I wanted that car” sounds like someone owning up to a friend.", M["Y_first"]),
         "<h2>The last minute</h2>",
         block("buyer_last_minute", "The buyer: what remains, the concession, home, the last line",
               "Y0902 first: does each question turn up at its end, does each answer sit with its question, and are the three “Walk away”s different? Then whether the last line lands as a confession and not a slogan.", M["Y_last"]),
         "<h2>Also: the four endings and the bar (1:45 to 2:30)</h2>",
         block("buyer_table_and_bar", "The buyer: the stop, the table of stakes, the bar",
               "whether the four endings sound like someone counting on their fingers for a friend, or like a list being read; and whether eighty-five sounds chosen.", M["Y_stop"]),
         "<h2>What was measured</h2>",
         "<table><tr><th>over both stretches</th><th class='n'>the buyer</th><th class='n'>the narration of record</th>" + ("<th class='n'>the child version</th>" if child else "") + "</tr>"]
    for k, lab, fmt in (("words", "words", "{:.0f}"), ("words_per_sentence", "words a sentence", "{:.1f}"),
                        ("movement_mean_st", "pitch movement before the final fall, semitones (more is livelier)", "{:.1f}"),
                        ("deep_fall_share", "share of sentences ending on a deep fall (more is the recited sound)", "{:.2f}"),
                        ("alike_r", "consecutive sentences with the same tune, r (less is better)", "{:.2f}"),
                        ("wpm_while_speaking", "words a minute while speaking", "{:.0f}")):
        H.append(f"<tr><td>{e(lab)}</td><td class='n'>{fmt.format(M['Y'][k])}</td><td class='n'>{fmt.format(M['B'][k])}</td>" + (f"<td class='n'>{fmt.format(child['A'][k])}</td>" if child else "") + "</tr>")
    H.append("</table>")
    H.append("<p class='small'>The narration of record is measured over the same stretches of the film (its prologue, kerb and start of the first telling; its verdict and last lines). "
             "The whole script, beat by beat, is <a href='script_buyer.md'>script_buyer.md</a>; every measure and every take is in <a href='measures.md'>measures.md</a>.</p>")
    if os.path.exists(os.path.join(CHILD, "listen.html")):
        H.append("<p><a href='../voice/listen.html'>the child version, the current narrator and the father's message</a></p>")
    H.append("</html>")
    open(os.path.join(OUT, "listen.html"), "w").write("\n".join(H) + "\n")
    for k, c in info.items():
        print(f"{k:<20} {c['seconds']:.1f} s  {c['words']} words  {c['lufs']:.2f} LUFS  peak {c['peak_dbfs']:.1f}")
    print("failing:", failing)
    for n in ("Y", "B", "Y_first", "B_first", "Y_last", "B_last"):
        m = M[n]
        print(f"{n:<8} move {m['movement_mean_st']:.1f} line-range {m['line_range_mean_st']:.1f} deep {m['deep_falls']}/{m['landings']} ({m['deep_fall_share']:.2f}) wpm {m['wpm_while_speaking']:.0f} alike {m['alike_r']:.2f} "
              f"reset {m['pitch_reset_mean_st']:.1f} short-deep {m['short_units_deep']}/{m['short_units']} w/sent {m['words_per_sentence']:.1f} pace sd {m['pace_sd_wpm']:.1f}")
    if child:
        m = child["A"]
        print(f"child A  move {m['movement_mean_st']:.1f} deep {m['deep_falls']}/{m['landings']} ({m['deep_fall_share']:.2f}) wpm {m['wpm_while_speaking']:.0f} alike {m['alike_r']:.2f}")


if __name__ == "__main__":
    main()
