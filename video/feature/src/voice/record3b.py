"""Record again only the narration lines whose words changed, by record3.py's method, and patch out/vo3/.

Run from video/feature/:
    out/venv/bin/python src/voice/record3b.py            every line whose text in script/narration.json differs from
                                                         the text recorded in out/vo3/lines.json
    out/venv/bin/python src/voice/record3b.py --check    no recording: the checks on the clips as they lie on disk

Same cast, same speeds, same engineer, same checker, each line ONE call (record3.record_line). Synthesis is
deterministic, so a line whose words did not change would come out sample for sample as it is: it is left alone.

Writes  out/vo3/lines/<id>.wav            the new clip (48 kHz mono 24 bit, dry, -23 LUFS by one gain)
        out/vo3/lines.json                the changed lines' records replaced, the summary recomputed
        out/vo3/prev/<id>.wav             the clip the line had before (never overwritten once kept)
        out/vo3/prev/lines.before-jury2.json   lines.json as it was
        out/vo3/alt/<name>.wav            ALTERNATES below: offered to the editor, not lines of record, not in lines.json
        out/vo3/rerecord.json, .md        what changed and the checks, for the report
It does not build the film-length stem: the editor places the lines (src/voice/place.py).

Checks, beyond record3's own (the clip transcribes to its text; pitch in the voice's band; no breath or cut at the
line's end): the file as written is transcribed again by both recognisers; its loudness is measured from the file;
its median pitch and its long-term spectrum are compared with the unchanged lines of its own sequence and with the
spread among all unchanged lines; the last 60 ms and first 20 ms are measured for a step or a click.
"""
import json
import os
import shutil
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import record3 as R3  # noqa: E402

R = R3.R
SR = R3.SR
OUT = R3.OUT
PREV = os.path.join(OUT, "prev")
ALT = os.path.join(OUT, "alt")

# Offered to the editor, not of record: (file name, sequence, text, why).
ALTERNATES = [
    ("N0401_short", "S04", "From here, this car is one of a hundred you can't tell apart.",
     "S04 is close to full after ruling 33. If the rule needs air, this takes the list off N0401."),
]

BANDS = [(100, 200), (200, 400), (400, 800), (800, 1600), (1600, 3200), (3200, 6400), (6400, 12000)]


def spectrum(y):
    """Long-term level in seven octave bands, dB relative to the clip's total (the shape of the voice, not its level)."""
    n = 2048
    hop = n // 2
    w = np.hanning(n)
    fr = [y[i:i + n] * w for i in range(0, len(y) - n, hop)]
    p = np.mean([np.abs(np.fft.rfft(f)) ** 2 for f in fr if np.sqrt((f ** 2).mean()) > 1e-3], axis=0)
    f = np.fft.rfftfreq(n, 1 / SR)
    tot = p[(f >= 100) & (f < 12000)].sum()
    return np.array([10 * np.log10(p[(f >= a) & (f < b)].sum() / tot + 1e-12) for a, b in BANDS])


def edges(y):
    """(level of the first 5 ms, level of the last 5 ms, largest sample step in the last 60 ms), dB re the clip's peak."""
    pk = np.abs(y).max()
    db = lambda v: round(float(20 * np.log10(max(v, 1e-9) / pk)), 1)
    n = int(0.005 * SR)
    return db(np.abs(y[:n]).max()), db(np.abs(y[-n:]).max()), db(np.abs(np.diff(y[-int(0.06 * SR):])).max())


def lufs_of(y):
    return float(R3.METER.integrated_loudness(np.concatenate([y.astype(np.float64), np.zeros(SR // 2)])))


def level(y):
    raw = lufs_of(y)
    g = R3.TARGET_DRY_LUFS - raw
    return (y.astype(np.float64) * 10 ** (g / 20)).astype(np.float32), raw, g


def qc(doc, ids, two):
    """The checks on the clips as they lie on disk. Returns {id: {...}} and prints a table."""
    by = {r["id"]: r for r in doc["lines"]}
    same = [r for r in doc["lines"] if r["id"] not in ids]
    S = {r["id"]: spectrum(sf.read(os.path.join(OUT, r["file"]), dtype="float32")[0]) for r in doc["lines"]}
    mean_all = np.mean([S[r["id"]] for r in same], axis=0)
    # how far an unchanged line's spectrum lies from the mean of the other unchanged lines (rms over bands, dB)
    dist = lambda s, ref: float(np.sqrt(((s - ref) ** 2).mean()))
    spread = sorted(dist(S[r["id"]], mean_all) for r in same)
    f0s = [r["f0_med_hz"] for r in same]
    out = {}
    for i in ids:
        r = by[i]
        y, sr = sf.read(os.path.join(OUT, r["file"]), dtype="float32")
        assert sr == SR and y.ndim == 1
        heard = [R.hear(a, y) for a in two]
        ok = [R.norm_words(h) == R.norm_words(r["text"]) for h in heard]
        nb = [q for q in same if q["seq"] == r["seq"]] or same
        nb_f0 = float(np.mean([q["f0_med_hz"] for q in nb]))
        nb_spec = np.mean([S[q["id"]] for q in nb], axis=0)
        e = edges(y)
        o = {"file_lufs": round(lufs_of(y), 2), "file_peak_dbfs": round(float(20 * np.log10(np.abs(y).max())), 2),
             "heard_base": heard[0], "heard_small": heard[1], "words_base": ok[0], "words_small": ok[1],
             "f0_med_hz": r["f0_med_hz"], "neighbours": [q["id"] for q in nb], "neighbours_f0_hz": round(nb_f0, 1),
             "f0_vs_neighbours_st": round(12 * np.log2(r["f0_med_hz"] / nb_f0), 2),
             "f0_range_unchanged_hz": [min(f0s), max(f0s)],
             "spectrum_vs_neighbours_db": round(dist(S[i], nb_spec), 2), "spectrum_vs_all_db": round(dist(S[i], mean_all), 2),
             "spectrum_spread_unchanged_db": {"median": round(float(np.median(spread)), 2), "p90": round(spread[int(0.9 * len(spread))], 2),
                                              "max": round(spread[-1], 2)},
             "first_5ms_db": e[0], "last_5ms_db": e[1], "largest_step_last_60ms_db": e[2],
             "tail": r["tail"], "tail_noise_db": r["tail_noise_db"], "tail_noise_ms": r["tail_noise_ms"],
             "syl_per_s": r["syl_per_s"], "speed": r["speed"], "tries": len(r["attempts"])}
        fails = []
        if not any(ok):
            fails.append("neither recogniser returns the text from the file")
        if abs(o["file_lufs"] - R3.TARGET_DRY_LUFS) > 0.1:
            fails.append(f"file at {o['file_lufs']} LUFS")
        if not min(f0s) <= r["f0_med_hz"] <= max(f0s):
            fails.append("median pitch outside the range of the unchanged lines")
        if o["spectrum_vs_all_db"] > spread[-1]:
            fails.append("spectrum further from the voice's mean than any unchanged line")
        if e[0] > -40 or e[1] > -40:
            fails.append(f"edge not silent: first {e[0]} dB, last {e[1]} dB")
        o["fails"] = fails + list(r["fails"])
        out[i] = o
        print(f"{i} {'ok  ' if not o['fails'] else 'FAIL'} {r['duration']:6.2f}s {o['file_lufs']} LUFS peak {o['file_peak_dbfs']} | "
              f"f0 {r['f0_med_hz']} Hz ({o['f0_vs_neighbours_st']:+.2f} st from its sequence) | spectrum {o['spectrum_vs_neighbours_db']} dB from "
              f"its sequence, {o['spectrum_vs_all_db']} from all (unchanged lines: median {o['spectrum_spread_unchanged_db']['median']}, "
              f"max {o['spectrum_spread_unchanged_db']['max']}) | edges {e[0]}, {e[1]} dB | {heard[0]}"
              + ("" if not o["fails"] else "  << " + "; ".join(o["fails"])), flush=True)
    return out


def main():
    script = json.load(open(R.SCRIPT))
    fp = os.path.join(OUT, "lines.json")
    doc = json.load(open(fp))
    by = {r["id"]: r for r in doc["lines"]}
    assert [l["id"] for l in script["lines"]] == [r["id"] for r in doc["lines"]]
    os.makedirs(PREV, exist_ok=True)
    keep = os.path.join(PREV, "lines.before-jury2.json")
    if not os.path.exists(keep):
        shutil.copy2(fp, keep)
    before = {r["id"]: r for r in json.load(open(keep))["lines"]}
    todo = [l for l in script["lines"] if l["text"] != by[l["id"]]["text"]]
    changed = [l["id"] for l in script["lines"] if l["text"] != before[l["id"]]["text"]]
    two = R.ears()
    if "--check" not in sys.argv and todo:
        booth = R.Booth(cache=R3.CACHE)
        for line in todo:
            lid = line["id"]
            old = os.path.join(R3.LINES, lid + ".wav")
            if not os.path.exists(os.path.join(PREV, lid + ".wav")):
                shutil.copy2(old, os.path.join(PREV, lid + ".wav"))
            for p in by[lid]["pieces"]:
                if p.get("file") and not os.path.exists(os.path.join(PREV, os.path.basename(p["file"]))):
                    shutil.copy2(os.path.join(OUT, p["file"]), os.path.join(PREV, os.path.basename(p["file"])))
            y, rec, words, lay = R3.record_line(booth, two, line)
            if lay is None:
                words, _ = R.word_times(two[1], y, line["text"])
                lay = R3.lay_out(line, y, words)
            sents, pieces, cuts, words = lay
            rec.update({"duration": round(len(y) / SR, 3), "words": words, "word_times_exact": rec["word_times_from"] is not None,
                        "sentences": sents, "pieces": pieces, "cuts": cuts, "earliest_start": line["earliest_start"],
                        "pause_after": line["pause_after"]})
            y, raw, g = level(y)
            rec.update({"file": f"lines/{lid}.wav", "model_lufs": round(raw, 2), "gain_db": round(g, 2),
                        "lufs": R3.TARGET_DRY_LUFS, "peak_dbfs": round(float(20 * np.log10(np.abs(y).max())), 2)})
            assert rec["peak_dbfs"] < -1.0, lid
            sf.write(old, y, SR, subtype="PCM_24")
            for f in os.listdir(R3.PIECES):                     # pieces of the old saying are no longer true
                if f.startswith(lid + "_"):
                    os.remove(os.path.join(R3.PIECES, f))
            if len(pieces) > 1:
                for p, x in zip(pieces, R3.piece_audio(y, pieces, cuts)):
                    p["file"] = f"pieces/{p['id']}.wav"
                    sf.write(os.path.join(R3.PIECES, p["id"] + ".wav"), x, SR, subtype="PCM_24")
            doc["lines"][[r["id"] for r in doc["lines"]].index(lid)] = rec
            print(f"{lid} {'ok  ' if rec['passed'] else 'FAIL'} {rec['speed']:.2f} {rec['duration']:5.2f}s {rec['f0_med_hz']} Hz "
                  f"[{rec['tail']}] {len(rec['attempts'])} tries | {rec['heard']}" + ("" if rec["passed"] else "  << " + "; ".join(rec["fails"])), flush=True)
        # every line's earliest_start is the script's request and may have moved without its words changing
        for l in script["lines"]:
            r = next(r for r in doc["lines"] if r["id"] == l["id"])
            r["earliest_start"], r["pause_after"] = l["earliest_start"], l["pause_after"]
        out = doc["lines"]
        nwords = sum(len(r["words"]) for r in out)
        speaking = sum(s["end"] - s["start"] for r in out for s in r["sentences"])
        doc["summary"].update({"lines": len(out), "words": nwords, "seconds_of_clips": round(sum(r["duration"] for r in out), 2),
                               "seconds_speaking": round(speaking, 2), "words_per_minute_while_speaking": round(nwords / speaking * 60, 1),
                               "failing": [r["id"] for r in out if not r["passed"]],
                               "said_again": [{"id": r["id"], "speed": r["speed"], "sent": r["say"], "why": r["attempts"][-1]["why"],
                                               "first_try": r["attempts"][0]["fails"]} for r in out if len(r["attempts"]) > 1],
                               "recorded_again_after_the_draft_2_jury": changed,
                               "previous_clips": "out/vo3/prev/<id>.wav, records in out/vo3/prev/lines.before-jury2.json"})
        json.dump(doc, open(fp, "w"), indent=1, ensure_ascii=False, default=float)

    if "--check" not in sys.argv:
        booth = R.Booth(cache=R3.CACHE)
        os.makedirs(ALT, exist_ok=True)
        alts = []
        for name, seq, text, why in ALTERNATES:
            line = {"id": name[:5], "seq": seq, "text": text, "calls": [text], "speed": 0.92}
            y, rec, words, lay = R3.record_line(booth, two, line)
            y, raw, g = level(y)
            sf.write(os.path.join(ALT, name + ".wav"), y, SR, subtype="PCM_24")
            alts.append({"file": f"alt/{name}.wav", "replaces": name[:5], "text": text, "why": why, "passed": rec["passed"], "fails": rec["fails"],
                         "heard": rec["heard"], "duration": round(len(y) / SR, 3), "speed": rec["speed"], "f0_med_hz": rec["f0_med_hz"],
                         "words": lay[3] if lay else None, "lufs": R3.TARGET_DRY_LUFS, "gain_db": round(g, 2),
                         "not_of_record": True})
            print(f"alt {name} {'ok' if rec['passed'] else 'FAIL'} {alts[-1]['duration']}s | {rec['heard']}", flush=True)
        json.dump(alts, open(os.path.join(ALT, "alt.json"), "w"), indent=1, ensure_ascii=False, default=float)
        json.dump(R._HEARD, open(os.path.join(R3.CACHE, "heard.json"), "w"))
        json.dump(R3._WORDS, open(os.path.join(R3.CACHE, "words3.json"), "w"))

    # unchanged lines are the same files they were
    doc = json.load(open(fp))
    for r in doc["lines"]:
        if r["id"] not in changed:
            b = before[r["id"]]
            assert all(r[k] == b[k] for k in ("text", "duration", "words", "peak_dbfs", "gain_db")), r["id"]
    checks = qc(doc, changed, two)
    json.dump(R._HEARD, open(os.path.join(R3.CACHE, "heard.json"), "w"))
    by = {r["id"]: r for r in doc["lines"]}
    rep = {"changed": [{"id": i, "was": before[i]["text"], "now": by[i]["text"], "duration_was": before[i]["duration"],
                        "duration_now": by[i]["duration"], "speed": by[i]["speed"], "passed": by[i]["passed"],
                        "sentences": [[s["id"], s["text"], s["start"], s["end"]] for s in by[i]["sentences"]],
                        "checks": checks[i]} for i in changed],
           "alternates": json.load(open(os.path.join(ALT, "alt.json"))) if os.path.exists(os.path.join(ALT, "alt.json")) else [],
           "seconds_of_clips": {"was": round(sum(r["duration"] for r in before.values()), 2), "now": doc["summary"]["seconds_of_clips"]}}
    json.dump(rep, open(os.path.join(OUT, "rerecord.json"), "w"), indent=1, ensure_ascii=False, default=float)
    M = ["# Lines recorded again after the draft 2 jury (ruling 33)", "",
         "Written by `src/voice/record3b.py`. Nobody on the crew can hear: every statement here is a measurement or a recogniser's return.", "",
         "| line | clip was, s | clip now, s | speed | tries | heard as its text (base.en, small.en) | file LUFS | peak dBFS | median pitch Hz | from its sequence, st | "
         "spectrum from its sequence, dB | last 5 ms, dB | end |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for c in rep["changed"]:
        k = c["checks"]
        M.append(f"| {c['id']} | {c['duration_was']:.2f} | {c['duration_now']:.2f} | {c['speed']} | {k['tries']} | {'yes' if k['words_base'] else 'no'}, "
                 f"{'yes' if k['words_small'] else 'no'} | {k['file_lufs']} | {k['file_peak_dbfs']} | {k['f0_med_hz']} | {k['f0_vs_neighbours_st']:+.2f} | "
                 f"{k['spectrum_vs_neighbours_db']} | {k['last_5ms_db']} | {k['tail']} |")
    k = next(iter(checks.values())) if checks else None
    if k:
        M += ["", f"Spectrum: rms difference over seven octave bands (100 Hz to 12 kHz) between a line's long-term spectrum and the mean of the "
                  f"unchanged lines of its sequence. Among the {len(doc['lines']) - len(changed)} unchanged lines the same measure against their common "
                  f"mean has median {k['spectrum_spread_unchanged_db']['median']} dB and maximum {k['spectrum_spread_unchanged_db']['max']} dB. "
                  f"Median pitch of the unchanged lines runs from {k['f0_range_unchanged_hz'][0]} to {k['f0_range_unchanged_hz'][1]} Hz.", ""]
    M += ["## Where the words fall in the new clips (seconds from the start of the clip)", ""]
    for c in rep["changed"]:
        M.append(f"- **{c['id']}** " + " / ".join(f"{s[1]} [{s[2]:.2f} to {s[3]:.2f}]" for s in c["sentences"]))
    if rep["alternates"]:
        M += ["", "## Alternates (not of record, not in lines.json)", ""]
        for a in rep["alternates"]:
            M.append(f"- `out/vo3/{a['file']}`, {a['duration']:.2f} s, heard: {a['heard']}. {a['why']}")
    open(os.path.join(OUT, "rerecord.md"), "w").write("\n".join(M) + "\n")
    bad = [i for i in changed if checks[i]["fails"]]
    print("changed:", changed, "| failing:", bad)


if __name__ == "__main__":
    main()
