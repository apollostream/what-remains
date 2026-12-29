"""Put the recorded narration lines where the editor says, and build the voice stems and the voice clock.

Run from video/feature/:
    out/venv/bin/python src/voice/place.py                 build from src/edit/placement.json
    out/venv/bin/python src/voice/place.py --check         read the placement, report misfits, write nothing
    out/venv/bin/python src/voice/place.py --asr           also ask the recognisers what they hear in each placed line
    options: --placement FILE   another placement file
             --out DIR          where the stems and levels.json go (default out/vo4)
             --vo DIR           the recording to place (default out/vo4; out/vo3 is the recording before it, kept)
             --timing FILE      where the clock goes (default src/voice/timing3.json)

Reads   src/edit/placement.json     the editor's: {"lines": {"N0101": {"start": 8.0},
                                                             "N0207": {"start": 68.8, "pieces": {"N0207_c2": 70.9, ...}}}}
                                    start   film time, s, at which the line's clip begins (sound starts 20 ms later)
                                    pieces  cued lines only (N0207, N0302, N0904, N1004, N1101, N1201): film time at which
                                            a later piece begins. A piece left out follows the one before it exactly as
                                            the voice said it. No "pieces" at all: the line plays unbroken.
        out/vo4/lines.json, out/vo4/lines/<id>.wav          from record4.py (the storyteller narration, ruling 43)
Writes  out/vo4/narration_dry.wav   the film's length, mono 48 kHz: the clips at their film times, nothing else done to them
        out/vo4/narration.wav       the film's length, mono 48 kHz: the processed stem
        out/vo4/levels.json         loudness of every line dry and processed, the chain's settings, misfits
        src/voice/timing3.json      lines, takes (pieces), sentences and words in film time: the shape of timing2.json

The chain is mix2.py's, per line, with one change: the first telling (S02) no longer gets its own equaliser and
room. One natural, present, dry voice from the first line to the last.
  1. high-pass 70 Hz   2. -2.5 dB at 300 Hz, +2 dB at 3 kHz, +3 dB shelf from 8 kHz   3. de-esser, 5 to 9 kHz, at most 6 dB
  4. the line set to its level; 2:1 compressor, at most 2 dB; the line set to its level again. A line's level is
     -18 LUFS plus what its dry clip keeps of its own level against the recording's target (lines.json: lufs less
     target_dry_lufs; record4.py holds that within 0.75 LU either way, so the lines differ by at most 1.5 LU and are
     not flattened; for out/vo3, whose clips are all at the target, every line is at -18 as before)
  5. on the assembled stem a look-ahead peak stop at -2 dBFS
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mix2 as M  # noqa: E402  the chain: equalise, de_ess, compress, peak_stop, lufs, sibilance

ROOT = M.ROOT
SR = 48000
VO3 = os.path.join(ROOT, "out", "vo3")     # the recording before this one, kept (listen3.py, measure3.py)
VO = os.path.join(ROOT, "out", "vo4")      # the recording of record: the storyteller narration
TARGET_LUFS = -18.0


def film_clock():
    """({sequence id: start s, ..., "END": film length}, film length, where it was read).

    The lock rules: src/events.json's sequences, if the lock holds every sequence the script's lines are in. Until the
    editor has relocked for the prologue (S00) and the page (S12, S13), the script's proposed sequence map
    (script/narration.json "sequences") stands in, and says so."""
    script = json.load(open(os.path.join(ROOT, "script", "narration.json")))
    need = {l["seq"] for l in script["lines"]}
    ev = json.load(open(os.path.join(ROOT, "src", "events.json")))
    if need <= {s["id"] for s in ev["sequences"]}:
        start = {s["id"]: float(s["t0"]) for s in ev["sequences"]}
        end, src = float(ev["meta"]["seconds"]), "src/events.json (the lock)"
    else:
        start = {s["id"]: float(s["start"]) for s in script["sequences"]}
        end = max(s["start"] + s["seconds"] for s in script["sequences"])
        src = "script/narration.json sequences (proposed: src/events.json is not yet locked for these sequences)"
    start = dict(sorted(start.items(), key=lambda kv: kv[1]))
    start["END"] = float(end)
    return start, float(end), src


SEQ_START, FILM_S, CLOCK_FROM = film_clock()
SEQS = list(SEQ_START)
MIN_GAP = 0.25           # least silence between two lines, or two separately placed pieces, before it is a misfit


def arg(name, default):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def fade(x, head_ms, tail_ms):
    x = x.copy()
    if head_ms:
        n = int(SR * head_ms / 1000)
        x[:n] *= 0.5 * (1 - np.cos(np.linspace(0, np.pi, n)))
    if tail_ms:
        n = int(SR * tail_ms / 1000)
        x[-n:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, n)))
    return x


def lay(rec, entry):
    """[(film start of a span, clip from, clip to, piece ids, head fade ms, tail fade ms)] for one line.

    Pieces that follow one another as the voice said them are kept as one unbroken span of the clip."""
    ps = rec["pieces"]
    given = entry.get("pieces") or {}
    unknown = set(given) - {p["id"] for p in ps[1:]}
    if unknown:
        raise SystemExit(f"placement: {rec['id']} has no later piece called {sorted(unknown)}")
    spans = [[entry["start"], ps[0]["from"], ps[0]["to"], [ps[0]["id"]], 0, 0]]
    for prev, p in zip(ps[:-1], ps[1:]):
        if p["id"] in given:
            spans[-1][2] = prev["to"]
            spans[-1][5] = prev["fade_out_ms"]
            spans.append([given[p["id"]], p["from"], p["to"], [p["id"]], p["fade_in_ms"], 0])
        else:
            spans[-1][2] = p["to"]
            spans[-1][3].append(p["id"])
    return spans


def plan(placement, doc):
    """The clock: (timing document in the shape of timing2.json, how each line's clip is laid)."""
    missing = [r["id"] for r in doc["lines"] if r["id"] not in placement]
    if missing:
        raise SystemExit(f"placement: no start for {missing}")

    lines, takes, sents, words, misfits, laid = [], [], [], [], [], {}
    est = {l["id"]: l["est_duration"] for l in json.load(open(os.path.join(ROOT, "script", "narration.json")))["lines"]}
    t2 = os.path.join(HERE, "timing2.json")     # the previous recording's clock, for seeing what moved
    was = {l["id"]: l for l in json.load(open(t2))["lines"]} if os.path.exists(t2) else {}
    for r in doc["lines"]:
        spans = lay(r, placement[r["id"]])
        laid[r["id"]] = spans
        off = {}                                    # piece id -> film time of clip time 0 for that piece
        for s, a, b, ids, _, _ in spans:
            for pid in ids:
                off[pid] = s - a
        for p in r["pieces"]:
            o = off[p["id"]]
            takes.append({"id": p["id"], "line": r["id"], "text": p["text"], "file": r["file"], "from": p["from"], "to": p["to"],
                          "start": round(o + p["from"], 3), "end": round(o + p["to"], 3), "sound_start": round(o + p["onset"], 3),
                          "sound_end": round(o + p["offset"], 3), "speed": r["speed"],
                          "cued": p["id"] in (placement[r["id"]].get("pieces") or {})})
        for s in r["sentences"]:
            o = off[s["piece"]]
            # a piece may begin inside a sentence (a word the lock pins, ruling 64): each word stands with the piece that holds it
            pof = lambda i: next((q["id"] for q in reversed(r["pieces"]) if "words" in q and q["words"][0] <= i < q["words"][1]), s["piece"])
            o_end = off[pof(s["words"][1] - 1)]
            sents.append({"id": s["id"], "line": r["id"], "take": s["piece"], "text": s["text"],
                          "start": round(o + s["start"], 3), "end": round(o_end + s["end"], 3)})
            for i, (w, a, b) in enumerate(r["words"][s["words"][0]:s["words"][1]], s["words"][0]):
                words.append({"line": r["id"], "take": pof(i), "word": w, "start": round(off[pof(i)] + a, 3), "end": round(off[pof(i)] + b, 3),
                              "exact": r["word_times_exact"]})
        start, end = spans[0][0], spans[-1][0] + spans[-1][2] - spans[-1][1]
        lines.append({"id": r["id"], "seq": r["seq"], "text": r["text"], "start": round(start, 3), "end": round(end, 3),
                      "duration": round(end - start, 3), "script_start": r["earliest_start"], "script_est_duration": est.get(r["id"]),
                      "pause_after": r["pause_after"], "clip_duration": r["duration"], "speed": r["speed"],
                      "was_start": was.get(r["id"], {}).get("start"), "was_end": was.get(r["id"], {}).get("end")})
        for (s1, a1, b1, i1, _, _), (s2, a2, b2, i2, _, _) in zip(spans[:-1], spans[1:]):
            if s2 < s1 + (b1 - a1):
                misfits.append({"id": i2[0], "kind": "piece starts before the piece before it has ended",
                                "start": s2, "previous_ends": round(s1 + b1 - a1, 3)})
        if start < r["earliest_start"] - 1e-6:
            misfits.append({"id": r["id"], "kind": "starts before the script's earliest_start", "start": start,
                            "earliest_start": r["earliest_start"]})
        if start < SEQ_START[r["seq"]] or end > SEQ_START[SEQS[SEQS.index(r["seq"]) + 1]]:
            misfits.append({"id": r["id"], "kind": "outside its sequence", "start": start, "end": round(end, 3)})
    for a, b in zip(lines[:-1], lines[1:]):
        a["silence_after"] = round(b["start"] - a["end"], 3)
        if a["silence_after"] < MIN_GAP:
            misfits.append({"id": b["id"], "kind": "crowds the line before it" if a["silence_after"] >= 0 else "overlaps the line before it",
                            "start": b["start"], "previous_ends": a["end"]})
        elif a["silence_after"] < a["pause_after"] - 1e-6:
            misfits.append({"id": b["id"], "kind": "closer than the script's pause_after", "silence": a["silence_after"],
                            "pause_after": a["pause_after"]})
    lines[-1]["silence_after"] = round(FILM_S - lines[-1]["end"], 3)
    if lines[-1]["end"] > FILM_S:
        misfits.append({"id": lines[-1]["id"], "kind": "runs past the end of the film", "end": lines[-1]["end"]})

    span = sum(t["sound_end"] - t["sound_start"] for t in takes)
    speaking = sum(s["end"] - s["start"] for s in sents)
    blocks, edges = [], [(0.0, 0.0)] + [(l["start"], l["end"]) for l in lines] + [(FILM_S, FILM_S)]
    for (a0, a1), (b0, b1) in zip(edges[:-1], edges[1:]):
        if b0 - a1 >= 8.0:
            blocks.append({"from": round(a1, 2), "to": round(b0, 2), "seconds": round(b0 - a1, 2)})
    timing = {"film_seconds": FILM_S, "sample_rate": SR,
              "about": "Built by src/voice/place.py from src/edit/placement.json and the recording's lines.json (see recording). A take is a piece of a line "
                       "(the whole line unless it is cued): start..end is where its samples lie, sound_start..sound_end where it "
                       "is heard. Sentence and take ids are those of timing2.json; was_start and was_end are the line in timing2.json. A sentence starts where its sound starts (the first of a line: where the clip starts, 20 ms earlier). Word times are a recogniser's, good to about 0.1 s; "
                       "the first and last word of every sentence are set on the waveform.",
              "summary": {"words": len(words), "calls": len(doc["lines"]), "pieces": len(takes), "sentences": len(sents), "lines": len(lines),
                          "voiced_seconds": round(speaking, 2), "percent_of_film": round(100 * speaking / FILM_S, 1),
                          "words_per_minute_while_speaking": round(len(words) / speaking * 60, 1),
                          "words_per_minute_inside_pieces": round(len(words) / span * 60, 1),
                          "words_per_minute_over_lines": round(len(words) / sum(l["duration"] for l in lines) * 60, 1),
                          "seconds_in_voice_free_blocks_of_8s_or_more": round(sum(g["seconds"] for g in blocks), 1)},
              "voice_free_blocks": blocks, "misfits": misfits, "lines": lines, "takes": takes, "sentences": sents, "words": words}
    return timing, laid


def chain(seg, target):
    """The voice chain on one line: (processed samples, de-esser's most dB, compressor's most dB)."""
    x = M.equalise(seg, False)
    x, r1 = M.de_ess(x)
    x *= 10 ** ((target - M.lufs(x)) / 20)
    x, r2 = M.compress(x, thresh_db=-11.0 + (target - TARGET_LUFS))
    x *= 10 ** ((target - M.lufs(x)) / 20)
    return x, r1, r2


def line_target(doc, rec):
    """The processed level of a line: TARGET_LUFS plus what its dry clip keeps of its own level."""
    return TARGET_LUFS + (rec.get("lufs", doc["target_dry_lufs"]) - doc["target_dry_lufs"])


def render(doc, timing, laid, vo_dir=None):
    """The stems: (dry, processed, levels report)."""
    vo_dir = vo_dir or VO
    lines = timing["lines"]
    n = int(FILM_S * SR)
    dry, wet = np.zeros(n), np.zeros(n)
    report = {"target_lufs": TARGET_LUFS, "lines": []}
    max_deess = max_comp = 0.0
    for r, line in zip(doc["lines"], lines):
        y, sr = sf.read(os.path.join(vo_dir, r["file"]), dtype="float64")
        assert sr == SR
        a0 = int(round(line["start"] * SR))
        seg = np.zeros(int(round(line["duration"] * SR)) + int(0.3 * SR))
        for s, a, b, ids, hm, tm in laid[r["id"]]:
            x = fade(y[int(round(a * SR)):int(round(b * SR))], hm, tm)
            i = int(round(s * SR)) - a0
            seg[i:i + len(x)] += x
        seg = seg[:max(0, n - a0)]
        dry[a0:a0 + len(seg)] += seg
        x, r1, r2 = chain(seg, line_target(doc, r))
        wet[a0:a0 + len(x)] += x
        max_deess, max_comp = max(max_deess, r1), max(max_comp, r2)
        report["lines"].append({"id": r["id"], "seq": r["seq"], "target_lufs": round(line_target(doc, r), 2), "dry_lufs": round(M.lufs(seg), 2), "de_ess_max_db": round(r1, 2),
                                "compressor_max_db": round(r2, 2)})
    wet, stop_ms, stop_db = M.peak_stop(wet)
    for line, rr in zip(lines, report["lines"]):
        i, j = int(round(line["start"] * SR)), min(n, int(round(line["end"] * SR)) + int(0.3 * SR))
        rr["lufs"] = round(M.lufs(wet[i:j]), 2)
        rr["peak_dbfs"] = round(float(20 * np.log10(np.abs(wet[i:j]).max())), 2)
    L = np.array([rr["lufs"] for rr in report["lines"]])
    D = np.array([rr["dry_lufs"] for rr in report["lines"]])
    up = signal.resample_poly(wet, 4, 1)
    report["summary"] = {
        "stem_integrated_lufs": round(M.lufs(wet), 2), "dry_integrated_lufs": round(M.lufs(dry), 2),
        "line_lufs_min": float(L.min()), "line_lufs_max": float(L.max()), "line_lufs_spread": round(float(L.max() - L.min()), 2),
        "dry_line_lufs_min": float(D.min()), "dry_line_lufs_max": float(D.max()), "dry_line_lufs_spread": round(float(D.max() - D.min()), 2),
        "stem_true_peak_dbtp": round(float(20 * np.log10(np.abs(up).max())), 2),
        "dry_peak_dbfs": round(float(20 * np.log10(np.abs(dry).max())), 2),
        "peak_stop_ms_touched": round(stop_ms, 1), "peak_stop_max_db": round(stop_db, 2),
        "de_ess_max_db": round(max_deess, 2), "compressor_max_db": round(max_comp, 2),
        "sibilants_under_vowels_dry_db": round(M.sibilance(dry), 1), "sibilants_under_vowels_stem_db": round(M.sibilance(wet), 1),
        "room": "none: every line dry and centred, S02 included"}
    report["misfits"] = timing["misfits"]
    return dry, wet, report


def main():
    placement = json.load(open(arg("--placement", os.path.join(ROOT, "src", "edit", "placement.json"))))["lines"]
    vo_dir = arg("--vo", VO)
    out_dir = arg("--out", vo_dir)
    # the clock keeps its name: truth/events.build.mjs, truth/check_events.py and src/edit/voice_words.py read timing3.json
    timing_path = arg("--timing", os.path.join(HERE, "timing3.json"))
    doc = json.load(open(os.path.join(vo_dir, "lines.json")))
    print(f"recording {os.path.relpath(vo_dir, ROOT)}; film clock from {CLOCK_FROM}: {FILM_S:g} s")
    timing, laid = plan(placement, doc)
    timing["recording"], timing["clock_from"] = os.path.relpath(vo_dir, ROOT), CLOCK_FROM
    for m in timing["misfits"]:
        print("MISFIT", json.dumps(m))
    if "--check" in sys.argv:
        print(json.dumps(timing["summary"], indent=1))
        return
    if any(m["kind"].startswith(("overlaps", "piece starts", "runs past")) for m in timing["misfits"]):
        raise SystemExit("placement: voice would be laid over voice (see MISFIT above); nothing written")
    dry, wet, report = render(doc, timing, laid, vo_dir)
    lines, n = timing["lines"], len(wet)
    os.makedirs(out_dir, exist_ok=True)
    sf.write(os.path.join(out_dir, "narration_dry.wav"), dry.astype(np.float32), SR, subtype="PCM_24")
    sf.write(os.path.join(out_dir, "narration.wav"), wet.astype(np.float32), SR, subtype="PCM_24")

    if "--asr" in sys.argv:      # what a recogniser hears in each line of the finished stem, as placed
        import record3
        R = record3.R
        two = R.ears()
        miss = []
        for line, rr in zip(lines, report["lines"]):
            a, b = int(round((line["start"] - 0.3) * SR)), min(n, int(round((line["end"] + 0.3) * SR)))
            for name, asr in zip(("base.en", "small.en"), two):
                heard = R.hear(asr, wet[a:b].astype(np.float32))
                ok = R.norm_words(heard) == R.norm_words(line["text"])
                rr["heard_" + name], rr["ok_" + name] = heard, ok
                if ok:
                    break
            if not rr["ok_base.en"]:
                miss.append({"id": line["id"], "base.en": rr["heard_base.en"], "small.en": rr.get("heard_small.en"),
                             "passes_on_small": rr.get("ok_small.en", False)})
        report["summary"]["lines_heard_exactly_base_en"] = sum(rr["ok_base.en"] for rr in report["lines"])
        report["summary"]["lines_heard_exactly_either"] = sum(rr["ok_base.en"] or rr.get("ok_small.en", False) for rr in report["lines"])
        report["recogniser_misses"] = miss
        json.dump(R._HEARD, open(os.path.join(R.CACHE, "heard.json"), "w"))
        for m in miss:
            print("HEARD", json.dumps(m, ensure_ascii=False))
    json.dump(report, open(os.path.join(out_dir, "levels.json"), "w"), indent=1, ensure_ascii=False)
    json.dump(timing, open(timing_path, "w"), indent=1, ensure_ascii=False)
    print(json.dumps(timing["summary"], indent=1))
    print(json.dumps(report["summary"], indent=1))


if __name__ == "__main__":
    main()
