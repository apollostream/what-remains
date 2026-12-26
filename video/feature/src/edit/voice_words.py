"""Measure where the words and the pauses fall inside the recorded sentences.

Run from video/feature/:
    out/venv/bin/python src/edit/voice_words.py

Reads   src/voice/timing.json, out/vo/narration.wav (the dry assembled narration, film time)
Writes  src/edit/voice.words.json

timing.json gives the start and end of every sentence. A few picture events are cued to a word or a comma
inside a sentence (the cut to the river on "and ask anyway", Shot K on "and you stand there", the three
ember waves of the Holmes sentence). This file is where those instants come from, so that
truth/events.build.mjs can be rebuilt without anyone typing a time.

Two measurements, neither of them a judgement:
  pauses  every stretch of 150 ms or more inside a sentence in which the narration stays under -50 dBFS
          (5 ms windows). Exact to the window. A comma is a pause; a stop consonant is too short to count.
  words   word onsets from a speech recogniser (faster-whisper small.en, word timestamps). Good to about a
          tenth of a second, and worse where a pause follows: the generator uses a word onset only where no
          pause marks the place, and prefers the end of a pause wherever there is one.

The file carries the SHA-256 of timing.json; events.build.mjs refuses to build from a stale measurement.
"""
import hashlib
import json
import os

import numpy as np
import soundfile as sf
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
TIMING = os.path.join(ROOT, "src", "voice", "timing.json")
WAV = os.path.join(ROOT, "out", "vo", "narration.wav")
OUT = os.path.join(HERE, "voice.words.json")
WIN, FLOOR_DB, MIN_PAUSE = 0.005, -50.0, 0.150


def main():
    raw = open(TIMING, "rb").read()
    timing = json.loads(raw)
    x, sr = sf.read(WAV, dtype="float32")
    x = x.mean(axis=1) if x.ndim > 1 else x
    n = int(WIN * sr)
    frames = len(x) // n
    db = 10 * np.log10((x[: frames * n].reshape(frames, n) ** 2).mean(axis=1) + 1e-18)
    quiet = db < FLOOR_DB

    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=2)
    segs, _ = model.transcribe(soxr.resample(x, sr, 16000).astype("float32"), word_timestamps=True, vad_filter=True,
                               beam_size=5, condition_on_previous_text=False)
    words = [(w.word.strip(), float(w.start), float(w.end)) for s in segs for w in s.words]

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
    order = timing["sentences"]
    for w, t0, t1 in words:
        mid = (t0 + t1) / 2
        best = min(order, key=lambda s: 0 if s["start"] - 0.2 <= mid <= s["end"] else min(abs(mid - s["start"]), abs(mid - s["end"])))
        sentences[best["id"]]["words"].append([w, round(t0, 2), round(t1, 2)])

    out = {
        "_": "Measured by src/edit/voice_words.py from out/vo/narration.wav. pauses: [from, to] in film seconds, 150 ms or more under -50 dBFS inside the sentence. words: [word, onset, end] from faster-whisper small.en, good to about 0.1 s. Do not edit.",
        "timing_sha256": hashlib.sha256(raw).hexdigest(),
        "words_recognised": len(words),
        "sentences": sentences,
    }
    with open(OUT, "w") as f:
        f.write("{\n")
        for k in ("_", "timing_sha256", "words_recognised"):
            f.write(f' {json.dumps(k)}: {json.dumps(out[k])},\n')
        f.write(' "sentences": {\n')
        items = list(sentences.items())
        for i, (k, v) in enumerate(items):
            f.write(f'  {json.dumps(k)}: {json.dumps(v)}{"," if i < len(items) - 1 else ""}\n')
        f.write(" }\n}\n")
    with_pause = sum(1 for v in sentences.values() if v["pauses"])
    print(f"voice_words.py: {len(words)} words in {len(sentences)} sentences; {with_pause} sentences have a pause inside. Wrote {OUT}")


if __name__ == "__main__":
    main()
