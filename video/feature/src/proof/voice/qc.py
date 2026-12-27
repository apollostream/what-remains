"""PROOF "voice": every clip of the hearing read back from disk and heard again by both recognisers, whole, after the
voice chain and the loudness match. Writes out/proof/voice/qc.json.     out/venv/bin/python src/proof/voice/qc.py
A clip passes when either recogniser returns exactly the words of its lines, in order (record2.norm_words, with the
number normaliser of record_proof.py)."""
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import record_proof as RP  # noqa: E402  (points every cache at out/proof/voice/cache)

R = RP.R
OUT = RP.OUT
m = json.load(open(os.path.join(OUT, "measures.json")))
texts = {l["id"]: l["text"] for l in RP.SD.lines_of() + RP.SD.FATHER + [RP.SD.CURB_JOINED]}
texts.update({r["id"]: r["text"] for r in json.load(open(os.path.join(RP.ROOT, "out", "vo4", "lines.json")))["lines"]})
two = R.ears()
rows = []
todo = [(c["file"], " ".join(texts[i] for i in c["ids"])) for c in m["clips"].values()]
todo += [(a["file"], a.get("text") or texts["A0101"]) for a in m["the_short_one_three_ways"]]
for f, text in todo:
    y, sr = sf.read(os.path.join(OUT, f), dtype="float32")
    assert sr == 48000
    heard = [R.hear(a, y) for a in two]
    ok = [R.norm_words(h) == R.norm_words(text) for h in heard]
    rows.append({"file": f, "seconds": round(len(y) / sr, 2), "lufs": round(float(RP.R4.R3.METER.integrated_loudness(y.astype(np.float64))), 2),
                 "peak_dbfs": round(float(20 * np.log10(np.abs(y).max())), 2), "exact_base_en": ok[0], "exact_small_en": ok[1], "ok": any(ok),
                 **({} if any(ok) else {"heard": heard, "want": text})})
    print(f, rows[-1]["lufs"], rows[-1]["peak_dbfs"], ok, flush=True)
json.dump({"about": "qc.py: each finished clip heard again whole from disk by faster-whisper base.en and small.en",
           "failing": [r["file"] for r in rows if not r["ok"]], "lufs_min": min(r["lufs"] for r in rows), "lufs_max": max(r["lufs"] for r in rows), "rows": rows},
          open(os.path.join(OUT, "qc.json"), "w"), indent=1, ensure_ascii=False)
RP.save_caches()
