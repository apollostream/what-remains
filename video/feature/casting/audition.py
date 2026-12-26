"""Casting auditions: synthesise three test passages with every candidate voice and blend.

Run:  out/venv/bin/python casting/audition.py            (from video/feature/)
Writes out/casting/wav/<candidate>__<passage>__s<speed>.wav (mono, 24 kHz, 16 bit)
and out/casting/manifest.json. Deterministic: same inputs give the same samples.
"""
import json
import os
import sys
import time

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "out")
CAST = os.path.join(OUT, "casting")
WAV = os.path.join(CAST, "wav")

PASSAGES = {
    # tender: the wish before the evidence
    "tender": (
        "You have found a car. The paint is good, and the evening light is kind to it. "
        "For a moment, you have already driven it home. Hold that moment. "
        "It is a wish, and it has not yet met the world."
    ),
    # exact: every number spoken as a word, as the script will write them
    "exact": (
        "Picture a hundred cars that look just like this one. Fifty-five are sound. "
        "Twenty hide a fault the seller knows about. Fifteen have had an accident covered up. "
        "Ten have something else wrong. The price is fifteen percent under the market. "
        "Sixty-three cars are struck out. Of the thirty-seven that remain, eleven are sound."
    ),
    # grand: the river and the verdict
    "grand": (
        "Every possible world is a thread of water, and all of them are running. "
        "Each clue is a gate. What cannot pass is gone, and it does not come back. "
        "When you have eliminated the impossible, whatever remains, however improbable, "
        "must be the truth. Walk away. Eighty-nine in a hundred."
    ),
}

SPEEDS = [0.82, 0.88, 0.94]

# name -> (weights, espeak language)
SINGLES = [
    "bm_george", "bm_fable", "bm_lewis", "bm_daniel",
    "bf_emma", "bf_isabella", "bf_alice", "bf_lily",
    "am_michael", "am_onyx", "am_fenrir", "am_echo", "am_adam", "am_eric",
    "af_heart", "af_bella", "af_nicole", "af_sarah", "af_kore", "af_aoede",
]
BLENDS = {
    "x_george70_fable30": {"bm_george": 0.7, "bm_fable": 0.3},
    "x_george60_lewis40": {"bm_george": 0.6, "bm_lewis": 0.4},
    "x_fable60_daniel40": {"bm_fable": 0.6, "bm_daniel": 0.4},
    "x_emma60_isabella40": {"bf_emma": 0.6, "bf_isabella": 0.4},
    "x_emma70_heart30": {"bf_emma": 0.7, "af_heart": 0.3},
    "x_george60_onyx40": {"bm_george": 0.6, "am_onyx": 0.4},
    "x_lewis50_onyx50": {"bm_lewis": 0.5, "am_onyx": 0.5},
    "x_george50_michael25_fable25": {"bm_george": 0.5, "am_michael": 0.25, "bm_fable": 0.25},
    "x_fable50_emma50": {"bm_fable": 0.5, "bf_emma": 0.5},
}
BLENDS["x_george50_emma50"] = {"bm_george": 0.5, "bf_emma": 0.5}


def candidates():
    out = {}
    for n in SINGLES:
        out[n] = ({n: 1.0}, "en-gb" if n[0] == "b" else "en-us")
    for n, w in BLENDS.items():
        gb = sum(v for k, v in w.items() if k[0] == "b")
        out[n] = (w, "en-gb" if gb >= 0.5 else "en-us")
    return out


def style(k, weights):
    """A blend is a weighted sum of the (510, 1, 256) style tables, weights summing to 1."""
    tot = sum(weights.values())
    return sum(k.get_voice_style(n) * (w / tot) for n, w in weights.items()).astype(np.float32)


def main():
    from kokoro_onnx import Kokoro

    os.makedirs(WAV, exist_ok=True)
    k = Kokoro(os.path.join(OUT, "tts", "kokoro-v1.0.onnx"), os.path.join(OUT, "tts", "voices-v1.0.bin"))
    only = set(sys.argv[1:])
    man = []
    t0 = time.time()
    for name, (w, lang) in candidates().items():
        if only and name not in only:
            continue
        st = style(k, w)
        for pk, text in PASSAGES.items():
            for sp in SPEEDS:
                fn = f"{name}__{pk}__s{int(round(sp * 100)):03d}.wav"
                path = os.path.join(WAV, fn)
                if not os.path.exists(path):
                    audio, sr = k.create(text, voice=st, speed=sp, lang=lang)
                    sf.write(path, audio, sr, subtype="PCM_16")
                man.append({"file": fn, "candidate": name, "weights": w, "lang": lang, "passage": pk, "speed": sp})
        print(f"{name:32s} {time.time() - t0:6.0f}s", flush=True)
    if not only:
        json.dump({"passages": PASSAGES, "speeds": SPEEDS, "clips": man},
                  open(os.path.join(CAST, "manifest.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
