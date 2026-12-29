"""final_peak.py : the last step before the film is married. The AAC coder overshoots on one consonant of the voice (the t of
"isn't" in N0707, 319.541 s on the film's clock): the mix is at -3.5 dBFS there and the coded track came out at +0.4 dBFS
(+2.3 dBTP). The 8 ms around it are lowered by 5 dB with a raised-cosine dip, and the result is coded and measured.

    out/venv/bin/python src/edit/final_peak.py        out/mix/final.wav -> out/mix/final_married.wav
"""
import os
import numpy as np
import soundfile as sf

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
DIPS = [(319.5410, 0.008, -5.0)]          # centre (s), width (s), dB

x, sr = sf.read(os.path.join(ROOT, "out", "mix", "final.wav"), dtype="float64")
for c, w, db in DIPS:
    n = int(w * sr); i0 = int(c * sr) - n // 2
    g = 1 - (1 - 10 ** (db / 20)) * np.hanning(n)
    x[i0:i0 + n] *= g[:, None]
sf.write(os.path.join(ROOT, "out", "mix", "final_married.wav"), x, sr, subtype="PCM_24")
print("out/mix/final_married.wav", len(x) / sr, "s; sample peak %.2f dBFS" % (20 * np.log10(np.abs(x).max())))
