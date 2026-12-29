"""Measure where the pauses fall inside the placed sentences, and carry the word times beside them.

Run from video/feature/ after src/voice/place.py:
    out/venv/bin/python src/edit/voice_words.py

Reads   src/voice/timing3.json, out/vo3/narration_dry.wav (the placed lines, film time, nothing done to them)
Writes  src/edit/voice.words.json

timing3.json gives the start and end of every sentence and piece, set on the waveform, and a recogniser's
time for every word (good to about 0.1 s). A number of picture events are cued to an instant inside a
sentence: a cut in a comma (the shadows in S02, the river on "at how many curbs", Shot K on "and you stand
there"), a word (eleven, ten thousand, ruled out). This file is where those instants come from, so that
truth/events.build.mjs can be rebuilt without anyone typing a time.

  pauses  every stretch of 100 ms or more inside a sentence in which the dry narration stays under -52 dBFS
          (5 ms windows). Exact to the window. A comma the voice really stops for is a pause; one it runs
          through is not, and neither is a stop consonant.
  words   [word, onset, end] in film time, copied from timing3.json. The generator uses a word onset only
          where no pause marks the place, and prefers the edge of a pause wherever there is one.

The file carries the SHA-256 of timing3.json; events.build.mjs refuses to build from a stale measurement.
"""
import hashlib
import json
import os

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
TIMING = os.path.join(ROOT, "src", "voice", "timing5.json")
WAV = os.path.join(ROOT, "out", "vo6", "place", "narration_dry.wav")
OUT = os.path.join(HERE, "voice.words.json")
WIN, FLOOR_DB, MIN_PAUSE = 0.005, -52.0, 0.100


def main():
    raw = open(TIMING, "rb").read()
    timing = json.loads(raw)
    x, sr = sf.read(WAV, dtype="float32")
    x = x.mean(axis=1) if x.ndim > 1 else x
    n = int(WIN * sr)
    frames = len(x) // n
    db = 10 * np.log10((x[: frames * n].reshape(frames, n) ** 2).mean(axis=1) + 1e-18)
    quiet = db < FLOOR_DB

    sentences = {}
    for s in timing["sentences"]:
        a, b = int(round(s["start"] / WIN)), int(round(s["end"] / WIN))
        pauses, i = [], a
        while i < b:
            if quiet[i]:
                j = i
                while j < b and quiet[j]:
                    j += 1
                if i > a and j < b and (j - i) * WIN >= MIN_PAUSE - 1e-9:      # inside the sentence, not its head or tail
                    pauses.append([round(i * WIN, 3), round(j * WIN, 3)])
                i = j
            else:
                i += 1
        sentences[s["id"]] = {"text": s["text"], "t0": s["start"], "t1": s["end"], "pauses": pauses, "words": []}
    # timing3.json lists the words of a sentence in order, under the sentence's piece
    it = iter(timing["words"])
    for s in timing["sentences"]:
        for _ in s["text"].split():
            w = next(it)
            assert w["line"] == s["line"], (w, s["id"])
            sentences[s["id"]]["words"].append([w["word"], w["start"], w["end"]])
    assert next(it, None) is None

    out = {
        "_": "Measured by src/edit/voice_words.py from out/vo4/narration_dry.wav and src/voice/timing3.json. pauses: [from, to] in film seconds, 100 ms or more under -52 dBFS inside the sentence. words: [word, onset, end] in film seconds, timing3.json's (a recogniser's, good to about 0.1 s; the first and last of a sentence are set on the waveform). Do not edit.",
        "timing_sha256": hashlib.sha256(raw).hexdigest(),
        "words": len(timing["words"]),
        "sentences": sentences,
    }
    json.dump(out, open(OUT, "w"), indent=1, ensure_ascii=False)
    n_p = sum(len(v["pauses"]) for v in sentences.values())
    print(f"voice_words.py: {len(sentences)} sentences, {n_p} pauses inside them, {len(timing['words'])} words. Wrote {OUT}")
    for k in ("N0202_1", "N0402_1", "N0702_2", "N0707_2", "N1102_2"):
        print("  ", k, sentences[k]["pauses"])


if __name__ == "__main__":
    main()
