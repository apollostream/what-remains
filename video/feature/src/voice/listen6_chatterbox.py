"""listen6_chatterbox.py : versions D and E of the listening test (see listen6.py), from Chatterbox, an open-source model
that takes a reference recording. Runs in its own environment, on the processor (no graphics card here).

    out/venv_tts/bin/python src/voice/listen6_chatterbox.py

D: the model's stock voice. E: ten seconds of the film's own narrator (line N0002) as the reference, so the timbre is
ours and the delivery is the model's. No real person's voice is used as a reference.
"""
import json
import os
import time

import numpy as np
import soundfile as sf
import torch
import torchaudio

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "out", "vo6")
LINES = ["N0001", "N0102", "N0300", "N0707", "N1004"]
SEED = 7

from chatterbox.tts import ChatterboxTTS  # noqa: E402

os.makedirs(os.path.join(OUT, "raw"), exist_ok=True)
t = json.load(open(os.path.join(ROOT, "src", "voice", "timing4.json")))
texts = {l["id"]: l["text"] for l in t["lines"] if l["id"] in LINES}

ref = os.path.join(OUT, "raw", "reference_narrator.wav")
y, sr = sf.read(os.path.join(ROOT, "out", "vo5", "place", "lines", "N0002.wav"))
sf.write(ref, y[:int(10 * sr)], sr)

torch.set_num_threads(6)
model = ChatterboxTTS.from_pretrained(device="cpu")
# every D before any E: once the model is given a reference it keeps it for later calls that give none
for v, prompt in (("D", None), ("E", ref)):
    for lid in LINES:
        torch.manual_seed(SEED)
        t0 = time.time()
        kw = {"audio_prompt_path": prompt} if prompt else {}
        wav = model.generate(texts[lid], **kw)
        wav = torchaudio.functional.resample(wav, model.sr, 48000)
        x = wav.squeeze(0).numpy().astype(np.float64)
        sf.write(os.path.join(OUT, "raw", f"{lid}_{v}.wav"), x, 48000, subtype="PCM_24")
        print(f"{lid} {v}: {len(x) / 48000:.2f} s of sound in {time.time() - t0:.0f} s", flush=True)
