"""listen6_convert.py : version F of the listening test (see listen6.py). The owner liked D's inflections and stresses
and E's deeper voice. F is D's own performance (its timing, stress and melody) re-voiced by Chatterbox's voice
converter with the film's narrator as the target, so nothing is spoken again: the read is D's, the timbre is ours.

    out/venv_tts/bin/python src/voice/listen6_convert.py
"""
import os

import soundfile as sf
import torch
import torchaudio

from chatterbox.vc import ChatterboxVC

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.normpath(os.path.join(HERE, "..", "..", "out", "vo6", "raw"))
torch.set_num_threads(6)
vc = ChatterboxVC.from_pretrained(device="cpu")
for lid in ["N0001", "N0102", "N0300", "N0707", "N1004"]:
    wav = vc.generate(os.path.join(RAW, f"{lid}_D.wav"), target_voice_path=os.path.join(RAW, "reference_narrator.wav"))
    wav = torchaudio.functional.resample(wav, vc.sr, 48000).squeeze(0).numpy()
    sf.write(os.path.join(RAW, f"{lid}_F.wav"), wav, 48000, subtype="PCM_24")
    print(lid, "F", round(len(wav) / 48000, 2), "s", flush=True)
