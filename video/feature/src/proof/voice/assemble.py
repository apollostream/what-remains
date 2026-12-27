"""PROOF "voice": cut the hearing's clips, match their loudness, measure A against B, write the page.

Run from video/feature/, after record_proof.py:   out/venv/bin/python src/proof/voice/assemble.py
Reads   out/proof/voice/takes/*.json, *.npy     the takes kept for A (the short one) and C (the father)
        out/vo4/lines.json, out/vo4/lines/*.wav the narration of record, as recorded and approved (read only)
        script/narration.json                   (read only: which lines of record are cut to picture cues)
Writes  out/proof/voice/clips/*.wav             48 kHz mono 16 bit
        out/proof/voice/measures.json, measures.md
        out/proof/voice/listen.html

Every clip goes through the film's voice chain (src/voice/place.py chain(): equaliser, de-esser, compressor), line by
line, exactly as out/vo4/listen.html does it, with the pauses between lines shortened so each plays in one go. Then
each whole clip is set to one integrated loudness (LOUD, by one gain) and peak-stopped at -2 dBFS.
The measures are record4.py's tune() and casting/audition2.py's sentence_measures(), the ones out/vo4/delivery.md
reports, taken on the dry clips, the same code for A, B and C.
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
OUT = os.path.join(ROOT, "out", "proof", "voice")
CLIPS = os.path.join(OUT, "clips")
TAKES = os.path.join(OUT, "takes")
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


def other_takes(new, d4, lid, whys):
    """Takes of a line that were measured and not kept, said again from the booth's cache (synthesis is deterministic):
    [(why, speed, clip samples, tune)] in the order of `whys`. For the one line the plan turns on."""
    booth = R.Booth(cache=os.path.join(OUT, "cache"))
    line = new[lid]["line"]
    out = []
    for why in whys:
        t = next((t for t in new[lid]["takes"] if t["why"] == why and t["passed"] and t["context"] == "alone"), None)
        if t is None:
            continue
        raw, ph = booth.raw(R4.to_say(booth, line, t["say"]), t["speed"])
        y, _ = R.engineer(raw, ph)
        lu = R4.lufs_of(y.astype(np.float64))
        want = d4["target_dry_lufs"] + float(np.clip(lu - d4["model_lufs_median"], -R4.LEVEL_BAND, R4.LEVEL_BAND))
        rec = {lid: dict(new[lid], y=y.astype(np.float64) * 10 ** ((want - lu) / 20), lufs=want)}
        x, _ = clip(rec, [lid], d4)
        out.append((why, t["speed"], x, t))
    return out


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
    os.makedirs(CLIPS, exist_ok=True)
    new, d4 = load_new()
    a_first = [l["id"] for l in SD.lines_of("first")]
    a_last = [l["id"] for l in SD.lines_of("last")]
    c_ids = [l["id"] for l in SD.FATHER]
    missing = [i for i in a_first + a_last + c_ids if i not in new]
    assert not missing, f"not recorded yet: {missing}"
    failing = [i for i in a_first + a_last + c_ids if not new[i]["kept"]["passed"]]
    rec = load_record(d4, SD.RECORD_FIRST + SD.RECORD_LAST)
    both = dict(new, **rec)
    sets = [("A_first", "A. The short one: the first minute", new, a_first), ("A_last", "A. The short one: the last minute", new, a_last),
            ("B_first", "B. The narration of record: the same first stretch", rec, SD.RECORD_FIRST),
            ("B_last", "B. The narration of record: the same last stretch", rec, SD.RECORD_LAST),
            ("C_first", "C. A father's message: the first minute", new, c_ids)]
    info = {}
    for name, title, recs, ids in sets:
        x, voice = clip(recs, ids, d4)
        sf.write(os.path.join(CLIPS, name + ".wav"), x.astype(np.float32), SR, subtype="PCM_16")
        info[name] = {"title": title, "ids": ids, "file": f"clips/{name}.wav", "seconds": len(x) / SR, "seconds_of_voice": voice,
                      "lufs": P.M.lufs(x), "peak_dbfs": float(20 * np.log10(np.abs(x).max())), "words": sum(SD.words(recs[i]["text"]) for i in ids)}
        if name == "C_first":
            y = telephone(x)
            sf.write(os.path.join(CLIPS, "C_first_telephone.wav"), y.astype(np.float32), SR, subtype="PCM_16")
            info["C_first_telephone"] = {"title": "C, as a message would be heard: the same take through a telephone's band", "ids": ids,
                                         "file": "clips/C_first_telephone.wav", "seconds": len(y) / SR, "seconds_of_voice": voice,
                                         "lufs": P.M.lufs(y), "peak_dbfs": float(20 * np.log10(np.abs(y).max())), "words": info[name]["words"]}
    alts = []
    for k, (why, sp, x, t) in enumerate(other_takes(new, d4, "A0101", ["as written", "the short one waited for", "a beat after I"])):
        fn = f"A0101_way{k + 1}.wav"
        sf.write(os.path.join(CLIPS, fn), x.astype(np.float32), SR, subtype="PCM_16")
        alts.append({"file": "clips/" + fn, "why": why, "speed": sp, "kept": bool(t.get("kept")), "hold_wpm": (t.get("hold_wpm") or [None])[0],
                     "landing_st": t["tune"]["landings"][1], "score": t["tune"]["score"], "lufs": P.M.lufs(x)})
    if "A0101b" in new:      # the trial of other words: the two of them in one sentence
        x, _ = clip(new, ["A0101b"], d4)
        sf.write(os.path.join(CLIPS, "A0101_way4_joined.wav"), x.astype(np.float32), SR, subtype="PCM_16")
        k = new["A0101b"]["kept"]
        s0 = new["A0101b"]["lay"][0][0]
        alts.append({"file": "clips/A0101_way4_joined.wav", "why": "other words: “The tall one is my mother, and I was the short one.”", "speed": k["speed"], "kept": False,
                     "other_words": True, "hold_wpm": None, "landing_st": k["tune"]["landings"][0], "score": k["tune"]["score"], "lufs": P.M.lufs(x),
                     "text": new["A0101b"]["text"], "sentence_wpm": round(11 / (s0["end"] - s0["start"]) * 60)})
    M = {"A_first": measure(new, a_first), "A_last": measure(new, a_last), "A": measure(new, a_first + a_last),
         "B_first": measure(rec, SD.RECORD_FIRST), "B_last": measure(rec, SD.RECORD_LAST), "B": measure(rec, SD.RECORD_FIRST + SD.RECORD_LAST),
         "C": measure(new, c_ids)}
    json.dump({"clips": info, "the_short_one_three_ways": alts, "failing_the_exact_words_check": failing, "measures": M}, open(os.path.join(OUT, "measures.json"), "w"), indent=1, default=float)

    # ------------------------------------------------------------ measures.md
    notes = open(os.path.join(HERE, "measures_notes.md")).read() if os.path.exists(os.path.join(HERE, "measures_notes.md")) else ""
    L = ["# The short one (A) against the narration of record (B): what can be measured", "",
         "Made by `src/proof/voice/assemble.py` with the measures of `out/vo4/delivery.md` (record4.py `tune()`, casting/audition2.py",
         "`sentence_measures()`), on the dry clips, the same code for every column. **Nobody on the crew can hear. These are measurements,",
         "not a judgment by ear.** The words differ between A and B, so a difference here can be the writing as much as the saying.", "",
         "## A against B, the two stretches together", ""]
    L += table([M["A"], M["B"], M["C"]], ["A, the short one (first + last minute)", "B, the narration of record (same stretches)", "C, the father (first minute)"])
    L += ["", "For scale, the whole narration of record (`out/vo4/delivery.md`): pitch movement 13.3 st, deep final falls 0.41, 189 words a minute,",
          "consecutive sentences alike r 0.25, pitch reset 6.6 st.", "",
          "## By stretch", ""]
    L += table([M["A_first"], M["B_first"], M["A_last"], M["B_last"]], ["A first minute", "B first stretch", "A last minute", "B last stretch"])
    L += ["", "## The clips, as written to disk", "", "| clip | lines | words | seconds | seconds of voice | loudness LUFS | peak dBFS |", "|---|---|---|---|---|---|---|"]
    for k, c in info.items():
        L.append(f"| `{c['file']}` | {', '.join(c['ids'])} | {c['words']} | {c['seconds']:.1f} | {c['seconds_of_voice']:.1f} | {c['lufs']:.2f} | {c['peak_dbfs']:.1f} |")
    L += ["", "Lines kept although no take passed the exact-words check: " + (", ".join(failing) or "none") + ".", ""]
    for key, title in (("A", "A, line by line"), ("C", "C, line by line"), ("B", "B, line by line (as recorded for vo4)")):
        L += [f"## {title}", "", "| line | speed | how it was said | takes (passing) | words a minute | range st | movement st | deep falls | landings st |", "|---|---|---|---|---|---|---|---|---|"]
        for p in M[key]["per_line"]:
            L.append(f"| {p['id']} | {p['speed']:.2f} | {p['said'][:70]} | {p['takes']} ({p['takes_passing']}) | {p['wpm']:.0f} | {p['range_st']:.1f} | {p['movement_st']:.1f} | "
                     f"{p['deep']}/{p['units']} | {', '.join(f'{v:+.1f}' for v in p['landings'])} |")
        L.append("")
    L += ["## A, sentence by sentence", "", "| line | sentence | words | words a minute | movement st | lands at st |", "|---|---|---|---|---|---|"]
    for u in M["A"]["per_unit"]:
        f = lambda v: "-" if v is None else f"{v:+.1f}"
        L.append(f"| {u['line']} | {u['text']} | {u['words']} | {u['wpm']:.0f} | {'-' if u['body_range_st'] is None else format(u['body_range_st'], '.1f')} | {f(u['landing_st'])} |")
    L += ["", notes]
    open(os.path.join(OUT, "measures.md"), "w").write("\n".join(L) + "\n")

    # ------------------------------------------------------------ listen.html
    e = html.escape
    A, B, C = M["A"], M["B"], M["C"]

    def small(m):
        return (f"measured: {m['wpm_while_speaking']:.0f} words a minute while speaking; pitch movement {m['movement_mean_st']:.1f} semitones; "
                f"{m['deep_falls']} of {m['landings']} sentence endings fall deep")

    def block(name, label, listen, recs, m, extra=""):
        c = info[name]
        text = "".join(f"<p class='t'><span>{i}</span>{e(recs[i]['text'])}</p>" for i in c["ids"])
        return (f"<section><div class='l'><b>{e(label)}</b><p class='c'><i>Listen for:</i> {e(listen)}</p>"
                f"<audio controls preload='metadata' src='{c['file']}'></audio>{extra}"
                f"<p class='m'>{c['seconds']:.0f} s, {c['words']} words. {small(m)}.</p></div><div class='r'>{text}</div></section>")

    tel = info["C_first_telephone"]
    H = ["<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>",
         "<title>Who speaks: three first minutes, one sitting</title>",
         "<style>body{font:17px/1.55 Georgia,serif;max-width:1080px;margin:2em auto;padding:0 1.2em;color:#222;background:#faf8f4}"
         "h1{font-size:1.6em;margin-bottom:.2em}h2{font-size:1.2em;margin:2.4em 0 .3em;border-top:1px solid #d9d2c3;padding-top:1.1em}"
         "p.lead{color:#444;max-width:46em}section{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:2em;margin:1.2em 0 1.8em}"
         "@media(max-width:760px){section{grid-template-columns:1fr;gap:.6em}}"
         "div.l b{font:600 14px/1.3 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#333}"
         "p.c{margin:.5em 0 .7em}audio{width:100%;height:40px;margin:.2em 0}p.m{font:13px/1.45 system-ui,sans-serif;color:#666;margin:.5em 0 0}"
         "p.sub{font:13px/1.45 system-ui,sans-serif;color:#555;margin:.9em 0 .1em}"
         "div.r{border-left:2px solid #d9d2c3;padding-left:1.2em}p.t{margin:.1em 0 .7em;font-style:italic}"
         "p.t span{font:11px system-ui,sans-serif;font-style:normal;color:#999;margin-right:.6em}"
         "table{border-collapse:collapse;font:14px/1.4 system-ui,sans-serif;margin:.8em 0}td,th{border-bottom:1px solid #e3ddcf;padding:.35em .9em .35em 0;text-align:left;vertical-align:top}"
         "td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}small,p.small{font:13.5px/1.5 system-ui,sans-serif;color:#555}</style>",
         "<h1>Who speaks: three first minutes, one sitting</h1>",
         "<p class='lead'>The reinvention plan asks whether the narrator should become a grown man who was the child at the curb. This page is for "
         "deciding that by ear. A is the plan's narrator, B is the narration you approved, C is the alternative two of the masters argued for. "
         "The cast and the recording method are the same in all three; only the words and who is speaking change.</p>",
         "<p class='small'>Headphones, at the level you would watch a film. All clips are set to the same loudness "
         f"({LOUD:.0f} LUFS; measured {min(c['lufs'] for c in info.values()):.1f} to {max(c['lufs'] for c in info.values()):.1f}) and went through the film's voice chain. "
         "There is no music and no picture. Pauses between lines are shortened to about a second so each clip plays in one go: in the film the "
         "picture has the long ones (in A's last minute, some seventeen seconds of dark sit after “a good car”). "
         "Nobody on the crew can hear. Every take here was chosen by measurement, and you are the first ear.</p>",
         "<h2>The first minute</h2>",
         block("A_first", "A. The short one", "a man remembering, or a narrator reading the word “I”? The test is “I was the short one” and the child's list after “Here's how it went.”", new, M["A_first"]),
         block("B_first", "B. The narration of record", "the voice you approved, over the same stretch of film: the prologue, the kerb, the start of the first telling.", rec, M["B_first"]),
         block("C_first", "C. A father's message", "“Hey, it's Dad.” If you wince there, this version is finished. If you don't, notice whether he is talking to her or to you.", new, M["C"],
               extra=f"<p class='sub'>The same take as a message would be heard, through a telephone's band (an effect, not another recording):</p><audio controls preload='metadata' src='{tel['file']}'></audio>"),
         "<h2>The one sentence the plan turns on, four ways</h2>",
         "<p class='lead'>“I was the short one.” The voice closes this sentence on a deep fall in every one of the nine takes that passed, and unless a "
         "pause is put inside it, says it at about 250 words a minute. Which of these, if any, sounds like a man saying it about himself?</p>",
         "<section><div class='l'>" + "".join(
             f"<p class='sub'><b>{k + 1}. {e(a['why'])}</b>{' (the one used in A above)' if a['kept'] else ''}: "
             + (f"the joined sentence lands {a['landing_st']:+.1f} semitones" if a.get("other_words") else f"“I was the short one” at {a['hold_wpm']} words a minute, landing {a['landing_st']:+.1f} semitones")
             + f"</p><audio controls preload='metadata' src='{a['file']}'></audio>" for k, a in enumerate(alts))
         + "</div><div class='r'><p class='t'><span>A0101</span>" + e(new["A0101"]["text"]) + "</p>"
         "<p class='small'>The words are the same in the first three. Only the punctuation sent to the voice differs: as written; "
         "“…my mother… I was the short one”; and “I… was the short one”. The fourth changes the words: the two of them in one sentence, "
         "so that “the short one” is not a five-word sentence standing alone. “Landing” is how far below its own middle the sentence ends: "
         "five semitones or more is the closed, recited sound.</p></div></section>",
         "<h2>The last minute</h2>",
         block("A_last", "A. The short one", "“She knew that without any of this”: is it said about a person? And does the last line land as a thought, or as a slogan?", new, M["A_last"]),
         block("B_last", "B. The narration of record", "the verdict and the last lines you approved. Which ending would you rather be left with?", rec, M["B_last"]),
         "<h2>What was measured, A against B</h2>",
         "<table><tr><th>over both stretches</th><th class='n'>A, the short one</th><th class='n'>B, of record</th></tr>"]
    for k, lab, fmt in (("words", "words", "{:.0f}"), ("words_per_sentence", "words a sentence", "{:.1f}"),
                        ("movement_mean_st", "pitch movement before the final fall, semitones (more is livelier)", "{:.1f}"),
                        ("deep_fall_share", "share of sentences ending on a deep fall (more is the recited sound)", "{:.2f}"),
                        ("alike_r", "consecutive sentences with the same tune, r (less is better)", "{:.2f}"),
                        ("wpm_while_speaking", "words a minute while speaking", "{:.0f}")):
        H.append(f"<tr><td>{e(lab)}</td><td class='n'>{fmt.format(A[k])}</td><td class='n'>{fmt.format(B[k])}</td></tr>")
    H.append(f"<tr><td>sentences of five words or fewer that end on a deep fall</td><td class='n'>{A['short_units_deep']} of {A['short_units']}</td><td class='n'>{B['short_units_deep']} of {B['short_units']}</td></tr></table>")
    H += [open(os.path.join(HERE, "listen_notes.html")).read() if os.path.exists(os.path.join(HERE, "listen_notes.html")) else "",
          "<h2>Then tell us</h2>",
          "<p class='lead'>One answer is enough: A, B or C. If A: did you believe he was there? If not A, the plan keeps the narrator of record and "
          "everything else in it stands, because the picture plan does not depend on who speaks. And any word that sounded wrong, swallowed or "
          "false: the line numbers beside the text are the ones to quote.</p>",
          "<p class='small'>The whole of A's script, beat by beat: <code>script_short_one.md</code>. Every measure and every take: <code>measures.md</code>. "
          "Both are in this folder.</p></html>"]
    open(os.path.join(OUT, "listen.html"), "w").write("\n".join(H) + "\n")
    for k, c in info.items():
        print(f"{k:<20} {c['seconds']:.1f} s  {c['words']} words  {c['lufs']:.2f} LUFS  peak {c['peak_dbfs']:.1f}")
    print("failing:", failing)
    for n in ("A", "B", "C", "A_first", "B_first", "A_last", "B_last"):
        m = M[n]
        print(f"{n:<8} move {m['movement_mean_st']:.1f} deep {m['deep_falls']}/{m['landings']} ({m['deep_fall_share']:.2f}) wpm {m['wpm_while_speaking']:.0f} alike {m['alike_r']:.2f} "
              f"reset {m['pitch_reset_mean_st']:.1f} short-deep {m['short_units_deep']}/{m['short_units']} w/sent {m['words_per_sentence']:.1f}")


if __name__ == "__main__":
    main()
