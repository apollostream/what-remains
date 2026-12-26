"""Second round of auditions: the short list under closer tests.

Run:  out/venv/bin/python casting/round2.py [a b c d e]     (from video/feature/)
  a  blends near the leading candidate, speed 0.88, all three passages
  b  the short list at slower speeds 0.70 and 0.76 (tender and exact): where does slowing break the voice?
  c  presence equalisation: +4 dB high shelf above 2 kHz on the 0.88 clips, then the noise tests again
  d  style-row test: the same lines spoken with the natural row and with pinned rows
  e  determinism: the same line synthesised twice must be bit-identical
Writes out/casting/round2.json and clips under out/casting/wav2/.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import audition  # noqa: E402
import direct  # noqa: E402
import measure  # noqa: E402

OUT = os.path.join(HERE, "..", "out")
CAST = os.path.join(OUT, "casting")
W2 = os.path.join(CAST, "wav2")

NEAR = {
    "x_george60_emma40": {"bm_george": 0.6, "bf_emma": 0.4},
    "x_george40_emma60": {"bm_george": 0.4, "bf_emma": 0.6},
    "x_george45_lewis15_emma40": {"bm_george": 0.45, "bm_lewis": 0.15, "bf_emma": 0.40},
    "x_george50_lily50": {"bm_george": 0.5, "bf_lily": 0.5},
    "x_george40_lewis25_fenrir35": {"bm_george": 0.40, "bm_lewis": 0.25, "am_fenrir": 0.35},
}
SHORT = ["x_george50_emma50", "x_george60_lewis40", "bm_george", "am_fenrir", "bf_lily", "af_sarah", "am_adam", "bf_emma"]
EQ = ["x_george50_emma50", "x_george60_lewis40", "bm_george", "am_fenrir", "bf_lily"]


def weights(name):
    if name in NEAR:
        w = NEAR[name]
        return w, "en-gb" if sum(v for k, v in w.items() if k[0] == "b") >= 0.5 else "en-us"
    return audition.candidates()[name]


def high_shelf(x, sr, f0=2000.0, gain_db=4.0):
    a_ = 10 ** (gain_db / 40)
    w0 = 2 * np.pi * f0 / sr
    al = np.sin(w0) / 2 * np.sqrt(2)
    c = np.cos(w0)
    b = [a_ * ((a_ + 1) + (a_ - 1) * c + 2 * np.sqrt(a_) * al), -2 * a_ * ((a_ - 1) + (a_ + 1) * c),
         a_ * ((a_ + 1) + (a_ - 1) * c - 2 * np.sqrt(a_) * al)]
    a = [(a_ + 1) - (a_ - 1) * c + 2 * np.sqrt(a_) * al, 2 * ((a_ - 1) - (a_ + 1) * c),
         (a_ + 1) - (a_ - 1) * c - 2 * np.sqrt(a_) * al]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)


def main():
    from faster_whisper import WhisperModel
    from kokoro_onnx import Kokoro

    os.makedirs(W2, exist_ok=True)
    which = set(sys.argv[1:]) or set("abcde")
    k = Kokoro(os.path.join(OUT, "tts", "kokoro-v1.0.onnx"), os.path.join(OUT, "tts", "voices-v1.0.bin"))
    asr = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=4)
    path = os.path.join(CAST, "round2.json")
    res = json.load(open(path)) if os.path.exists(path) else {}
    P = audition.PASSAGES

    def synth_measure(name, pk, sp, tag):
        fn = f"{name}__{pk}__s{int(round(sp * 100)):03d}.wav"
        fp = os.path.join(W2, fn)
        if not os.path.exists(fp):
            w, lang = weights(name)
            a, sr = k.create(P[pk], voice=direct.blend(k, w), speed=sp, lang=lang)
            sf.write(fp, a, sr, subtype="PCM_16")
        res.setdefault(tag, {})[fn] = {"candidate": name, "passage": pk, "speed": sp, **measure.measure(fp, P[pk], asr)}
        json.dump(res, open(path, "w"), indent=1)

    if "a" in which:
        for name in NEAR:
            for pk in P:
                synth_measure(name, pk, 0.88, "near")
            print("a", name, flush=True)
    if "b" in which:
        for name in SHORT:
            for pk in ("tender", "exact"):
                for sp in (0.70, 0.76):
                    synth_measure(name, pk, sp, "slow")
            print("b", name, flush=True)
    if "c" in which:
        os.makedirs(os.path.join(CAST, "wav_eq"), exist_ok=True)
        for name in EQ:
            for pk in P:
                for sp in (0.82, 0.88, 0.94):
                    fn = f"{name}__{pk}__s{int(round(sp * 100)):03d}.wav"
                    x, sr = sf.read(os.path.join(CAST, "wav", fn))
                    y = high_shelf(x, sr)
                    y *= np.sqrt((x ** 2).mean() / (y ** 2).mean())
                    fp = os.path.join(CAST, "wav_eq", fn)
                    sf.write(fp, y, sr, subtype="PCM_16")
                    res.setdefault("eq", {})[fn] = {"candidate": name, "passage": pk, "speed": sp,
                                                    **measure.measure(fp, P[pk], asr)}
            json.dump(res, open(path, "w"), indent=1)
            print("c", name, flush=True)
    if "d" in which:
        lines = {"short": "Walk away.", "number": "Eighty-nine in a hundred.",
                 "long": "When you have eliminated the impossible, whatever remains, however improbable, must be the truth."}
        for name in ("x_george50_emma50", "x_george60_lewis40"):
            w, lang = weights(name)
            st = direct.blend(k, w)
            for lk, text in lines.items():
                for row in (None, 40, 120, 300):
                    a = direct.say(k, text, st, 0.88, lang, row)
                    fp = os.path.join(W2, f"row__{name}__{lk}__{row}.wav")
                    sf.write(fp, a, direct.SR, subtype="PCM_16")
                    m = measure.measure(fp, text, None)
                    res.setdefault("rows", {})[f"{name}|{lk}|{row}"] = {
                        q: m[q] for q in ("dur_s", "f0_med_hz", "f0_range_st", "tilt_db_oct", "alpha_db", "art_syl_s")}
        json.dump(res, open(path, "w"), indent=1)
        print("d done", flush=True)
    if "e" in which:
        st = direct.blend(k, weights("x_george50_emma50")[0])
        a1 = direct.say(k, P["tender"], st, 0.88)
        a2 = direct.say(k, P["tender"], st, 0.88)
        res["determinism"] = {"identical": bool(np.array_equal(a1, a2)), "max_abs_diff": float(np.abs(a1 - a2).max())}
        json.dump(res, open(path, "w"), indent=1)
        print("e", res["determinism"], flush=True)


if __name__ == "__main__":
    main()
