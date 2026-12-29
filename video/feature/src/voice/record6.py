"""record6.py : the whole narration by the method the owner chose on out/vo6/listen.html (version F, 2026-12-28):
Chatterbox speaks each line in its stock voice (the read), then its voice converter gives the read the film's narrator's
voice (10 s of N0002 as the target). Three takes a line. Resumable: a file that exists is not made again.
Nothing is placed, mixed or locked here; choosing takes and the page are src/voice/listen6.py `takes` and `page61`.

    out/venv_tts/bin/python src/voice/record6.py speak      out/vo6/takes/<line>_t<k>_D.wav   (about 8 times slower than speech)
    out/venv_tts/bin/python src/voice/record6.py convert    out/vo6/takes/<line>_t<k>_F.wav
"""
import json
import os
import sys
import time

import soundfile as sf
import torch
import torchaudio

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "out", "vo6", "takes")
REF = os.path.join(ROOT, "out", "vo6", "raw", "reference_narrator.wav")
SEEDS = [7, 11, 23]
os.makedirs(OUT, exist_ok=True)
LINES = [(l["id"], l["text"]) for l in json.load(open(os.path.join(ROOT, "src", "voice", "timing4.json")))["lines"]]
torch.set_num_threads(6)


def speak():
    from chatterbox.tts import ChatterboxTTS
    model = ChatterboxTTS.from_pretrained(device="cpu")       # never given a reference: it would keep it
    for k, seed in enumerate(SEEDS, 1):                        # a whole pass of take 1 first, so there is a full set early
        for lid, text in LINES:
            fp = os.path.join(OUT, f"{lid}_t{k}_D.wav")
            if os.path.exists(fp):
                continue
            torch.manual_seed(seed)
            t0 = time.time()
            wav = torchaudio.functional.resample(model.generate(text), model.sr, 48000).squeeze(0).numpy()
            sf.write(fp + ".tmp.wav", wav, 48000, subtype="PCM_24"); os.replace(fp + ".tmp.wav", fp)
            print(f"{lid} take {k}: {len(wav) / 48000:.2f} s in {time.time() - t0:.0f} s", flush=True)


def speak_e():
    """Version E (the owner's corrected choice): Chatterbox speaks with ten seconds of the film's narrator as its
    reference. One step, no converter. out/vo6/takes/<line>_t<k>_E.wav"""
    from chatterbox.tts import ChatterboxTTS
    model = ChatterboxTTS.from_pretrained(device="cpu")
    for k, seed in enumerate(SEEDS, 1):
        for lid, text in LINES:
            fp = os.path.join(OUT, f"{lid}_t{k}_E.wav")
            if os.path.exists(fp):
                continue
            torch.manual_seed(seed)
            t0 = time.time()
            wav = torchaudio.functional.resample(model.generate(text, audio_prompt_path=REF), model.sr, 48000).squeeze(0).numpy()
            sf.write(fp + ".tmp.wav", wav, 48000, subtype="PCM_24"); os.replace(fp + ".tmp.wav", fp)
            print(f"{lid} take {k}: {len(wav) / 48000:.2f} s in {time.time() - t0:.0f} s", flush=True)


def convert():
    from chatterbox.vc import ChatterboxVC
    vc = ChatterboxVC.from_pretrained(device="cpu")
    for k in range(1, len(SEEDS) + 1):
        for lid, _ in LINES:
            src, fp = os.path.join(OUT, f"{lid}_t{k}_D.wav"), os.path.join(OUT, f"{lid}_t{k}_F.wav")
            if os.path.exists(fp) or not os.path.exists(src):
                continue
            wav = torchaudio.functional.resample(vc.generate(src, target_voice_path=REF), vc.sr, 48000).squeeze(0).numpy()
            sf.write(fp + ".tmp.wav", wav, 48000, subtype="PCM_24"); os.replace(fp + ".tmp.wav", fp)
            print(f"{lid} take {k}: converted", flush=True)


if __name__ == "__main__":
    {"speak": speak, "speak_e": speak_e, "convert": convert}[sys.argv[1]]()
