"""Are the voice lines of the married file where the lock says? Stretches of the mp4's own audio are decoded, given to
faster-whisper (base.en, word timestamps), and each recognised word's start is laid against the same word's start in
src/voice/timing4.json (the clock place.py wrote for this lock; line starts are out/vo5/place/placement.json's).

    out/venv/bin/python src/sound/mix4_sync_asr.py out/what-remains-draft4.mp4   -> out/mix/draft4_sync_asr.json, .md
"""
import difflib
import json
import os
import re
import subprocess
import sys

import numpy as np

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
STRETCHES = [(3, 31), (33, 60), (116, 146), (166, 182), (224, 264), (343, 372), (416, 446), (508, 546), (566, 602), (626, 650)]
NUM = {"0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine", "10": "ten", "11": "eleven"}


def norm(w):
    w = re.sub(r"[^a-z0-9']", "", w.lower())
    return NUM.get(w, w)


def main(mp4):
    from faster_whisper import WhisperModel
    model = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=3)
    T = json.load(open(os.path.join(ROOT, "src", "voice", "timing4.json")))
    P = json.load(open(os.path.join(ROOT, "out", "vo5", "place", "placement.json")))["lines"]
    rows, lines_seen = [], {}
    for a, b in STRETCHES:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(a), "-t", str(b - a), "-i", mp4, "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
        x = np.frombuffer(raw, np.float32)
        segs, _ = model.transcribe(x, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False, word_timestamps=True)
        hyp = [(norm(w.word), a + w.start) for s in segs for w in s.words if norm(w.word)]
        ref = [(norm(w["word"]), w["start"], w["line"]) for w in T["words"] if a <= w["start"] and w["end"] <= b and norm(w["word"])]
        sm = difflib.SequenceMatcher(a=[r[0] for r in ref], b=[h[0] for h in hyp], autojunk=False)
        d = []
        for blk in sm.get_matching_blocks():
            for k in range(blk.size):
                r, h = ref[blk.a + k], hyp[blk.b + k]
                d.append(h[1] - r[1])
                lines_seen.setdefault(r[2], []).append(h[1] - r[1])
        d = np.array(d) if d else np.zeros(1)
        rows.append(dict(t0=a, t1=b, ref_words=len(ref), heard_words=len(hyp), matched=int(len(d)) if len(ref) else 0, median_ms=round(float(np.median(d)) * 1000),
                         p10_ms=round(float(np.percentile(d, 10)) * 1000), p90_ms=round(float(np.percentile(d, 90)) * 1000), worst_ms=round(float(d[np.argmax(np.abs(d))]) * 1000),
                         heard=" ".join(h[0] for h in hyp)[:160]))
        print(rows[-1], flush=True)
    first = []
    for lid, ds in lines_seen.items():                               # each line seen: its first matched words against the placement
        w0 = next(w for w in T["words"] if w["line"] == lid)
        first.append(dict(line=lid, placement_start=P[lid]["start"], clock_first_word=w0["start"], words_matched=len(ds), median_ms=round(float(np.median(ds)) * 1000)))
    allm = [r["median_ms"] for r in first]
    rep = dict(file=os.path.relpath(os.path.abspath(mp4), ROOT), model="base.en", stretches=rows, lines=first,
               summary=dict(stretches=len(rows), lines=len(first), words_matched=sum(r["matched"] for r in rows), ref_words=sum(r["ref_words"] for r in rows),
                            line_median_ms_min=min(allm), line_median_ms_max=max(allm), film_median_ms=round(float(np.median(allm)))))
    json.dump(rep, open(os.path.join(ROOT, "out", "mix", "draft4_sync_asr.json"), "w"), indent=1)
    L = ["# Draft 4: the voice against the lock, by transcription of the married file\n",
         f"`{rep['file']}`: its own audio, decoded, {len(rows)} stretches, faster-whisper base.en with word times (a recogniser's word start is good to about 0.1 s). "
         "Heard minus clock: positive means the mp4's word is later than `src/voice/timing4.json` has it.\n",
         f"{rep['summary']['words_matched']} of {rep['summary']['ref_words']} clock words matched in {len(first)} lines; per-line median offset from {rep['summary']['line_median_ms_min']} to {rep['summary']['line_median_ms_max']} ms, median {rep['summary']['film_median_ms']} ms.\n",
         "| Stretch, s | Clock words | Matched | Median, ms | 10th to 90th percentile, ms | Worst word, ms |", "|---|---|---|---|---|---|"]
    L += [f"| {r['t0']} to {r['t1']} | {r['ref_words']} | {r['matched']} | {r['median_ms']} | {r['p10_ms']} to {r['p90_ms']} | {r['worst_ms']} |" for r in rows]
    L += ["", "| Line | Placement start, s | Words matched | Median offset, ms |", "|---|---|---|---|"]
    L += [f"| {r['line']} | {r['placement_start']} | {r['words_matched']} | {r['median_ms']} |" for r in first]
    open(os.path.join(ROOT, "out", "mix", "draft4_sync_asr.md"), "w").write("\n".join(L) + "\n")
    print(json.dumps(rep["summary"]))


if __name__ == "__main__":
    main(sys.argv[1])
