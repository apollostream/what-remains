"""Directed audition reels for the listening guide, and the checks the craft bible's standard asks for.

Run:  out/venv/bin/python casting/reels.py     (from video/feature/)
For each finalist: the three passages, spoken line by line with a pinned style row, set speeds and
written pauses (the way the film's narration will be built). Writes
  out/casting/reels/<letter>_<candidate>__<passage>.wav   24 kHz mono, peak -3 dBFS
  out/casting/reels/<letter>_<candidate>__all.wav         the three passages in order
  out/casting/reels/cues.json                             cue sheets and per-line measurements
  out/casting/listen.html                                 a page with players, for the director
"""
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import direct  # noqa: E402
import measure  # noqa: E402

OUT = os.path.join(HERE, "..", "out")
CAST = os.path.join(OUT, "casting")
REELS = os.path.join(CAST, "reels")

FINALISTS = [
    ("A", "x_george60_emma40", {"bm_george": 0.6, "bf_emma": 0.4}, "en-gb", "first choice: the in-between voice"),
    ("B", "x_george60_lewis40", {"bm_george": 0.6, "bm_lewis": 0.4}, "en-gb", "understudy: British baritone"),
    ("C", "am_fenrir", {"am_fenrir": 1.0}, "en-us", "third: American baritone, the brightest"),
    ("D", "af_sarah", {"af_sarah": 1.0}, "en-us", "extra: a woman's voice, the most animated"),
    ("E", "bm_george", {"bm_george": 1.0}, "en-gb", "extra: plain George, the voice used in earlier tests"),
]

CUES = {
    "tender": [
        ("You have found a car.", 0.76, 1.0),
        ("The paint is good, and the evening light is kind to it.", 0.76, 1.2),
        ("For a moment, you have already driven it home.", 0.76, 1.6),
        ("Hold that moment.", 0.76, 1.1),
        ("It is a wish,", 0.76, 0.45),
        ("and it has not yet met the world.", 0.76, 2.0),
    ],
    "exact": [
        ("Picture a hundred cars that look just like this one.", 0.82, 1.2),
        ("Fifty-five are sound.", 0.82, 0.8),
        ("Twenty hide a fault the seller knows about.", 0.82, 0.8),
        ("Fifteen have had an accident covered up.", 0.82, 0.8),
        ("Ten have something else wrong.", 0.82, 1.5),
        ("The price is fifteen percent under the market.", 0.82, 1.4),
        ("Sixty-three cars are struck out.", 0.82, 1.6),
        ("Of the thirty-seven that remain,", 0.82, 0.5),
        ("eleven are sound.", 0.80, 2.0),
    ],
    "grand": [
        ("Every possible world is a thread of water,", 0.76, 0.4),
        ("and all of them are running.", 0.76, 1.4),
        ("Each clue is a gate.", 0.76, 1.0),
        ("What cannot pass is gone,", 0.76, 0.5),
        ("and it does not come back.", 0.76, 1.8),
        ("When you have eliminated the impossible,", 0.76, 0.6),
        ("whatever remains,", 0.76, 0.4),
        ("however improbable,", 0.76, 0.5),
        ("must be the truth.", 0.76, 2.2),
        ("Walk away.", 0.74, 1.6),
        ("Eighty-nine in a hundred.", 0.78, 1.0),
    ],
}


def main():
    from faster_whisper import WhisperModel
    from kokoro_onnx import Kokoro

    os.makedirs(REELS, exist_ok=True)
    k = Kokoro(os.path.join(OUT, "tts", "kokoro-v1.0.onnx"), os.path.join(OUT, "tts", "voices-v1.0.bin"))
    asr = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=4)
    report = {}
    for letter, name, w, lang, note in FINALISTS:
        st = direct.blend(k, w)
        tracks = {}
        report[name] = {"letter": letter, "note": note, "passages": {}}
        for pk, cues in CUES.items():
            track, sheet = direct.assemble(k, cues, st, lang)
            tracks[pk] = track
            for c in sheet:  # per-line pitch: is it one person from line to line?
                a = track[int(c["start"] * direct.SR):int(c["end"] * direct.SR)].astype(np.float64)
                f0, _, _ = measure.f0_track(a, direct.SR)
                v = f0[~np.isnan(f0)]
                c["f0_med_hz"] = round(float(np.median(v)), 1) if len(v) > 5 else None
                c["f0_last_hz"] = round(float(np.median(v[-15:])), 1) if len(v) > 20 else None
            report[name]["passages"][pk] = {"sheet": sheet}
        peak = max(np.abs(t).max() for t in tracks.values())
        gain = 10 ** (-3 / 20) / peak
        gap = np.zeros(int(1.5 * direct.SR), np.float32)
        allp = []
        for pk, t in tracks.items():
            fp = os.path.join(REELS, f"{letter}_{name}__{pk}.wav")
            sf.write(fp, t * gain, direct.SR, subtype="PCM_16")
            text = " ".join(c[0] for c in CUES[pk])
            m = measure.measure(fp, text, asr)
            report[name]["passages"][pk]["measure"] = m
            allp += [t * gain, gap]
        sf.write(os.path.join(REELS, f"{letter}_{name}__all.wav"), np.concatenate(allp[:-1]), direct.SR, subtype="PCM_16")
        json.dump(report, open(os.path.join(REELS, "cues.json"), "w"), indent=1)
        print(letter, name, flush=True)

    rows = []
    for letter, name, w, lang, note in FINALISTS:
        cells = "".join(
            f'<td><audio controls preload="none" src="reels/{letter}_{name}__{pk}.wav"></audio></td>' for pk in CUES)
        rows.append(f'<tr><th>{letter}</th><td>{note}<br><code>{name}</code></td>{cells}'
                    f'<td><audio controls preload="none" src="reels/{letter}_{name}__all.wav"></audio></td></tr>')
    html = f"""<!doctype html><meta charset="utf-8"><title>Narrator auditions</title>
<style>body{{font:16px/1.5 Georgia,serif;max-width:1200px;margin:2em auto;padding:0 1em;background:#101412;color:#dfe5df}}
table{{border-collapse:collapse;width:100%}}td,th{{border-top:1px solid #39413c;padding:.6em;vertical-align:top;text-align:left}}
audio{{width:210px}}code{{color:#8fa39a;font-size:13px}}h1{{font-weight:normal}}li{{margin:.3em 0}}</style>
<h1>Narrator auditions</h1>
<p>No one on the crew can hear. These five were chosen by measurement. Listen to A, B and C first; D and E are there if none of the three is right.
Use headphones or good speakers, at the level you would watch the film.</p>
<table><tr><th></th><th>voice</th><th>tender</th><th>exact</th><th>grand</th><th>all three</th></tr>{''.join(rows)}</table>
<h2>What to listen for</h2><ol>
<li><b>Tender, last line</b> ("and it has not yet met the world"): does it sound like a thought, or like a sentence being read?</li>
<li><b>Exact</b>: can you repeat every number after one hearing? Do "fifteen" and "fifty-five" sound different?</li>
<li><b>Grand</b>: "Walk away." Is it the same person who said everything before it, and does it sound final?</li>
<li>Any buzz, lisp, metallic edge, drawled vowel or odd word? Note the word.</li>
<li>Which voice would you still want to hear in minute nine?</li></ol>
<p>The full guide is in <code>crew/casting-voice.md</code>, section 8. Every clip of the first round is in <code>casting/wav/</code>.</p>"""
    open(os.path.join(CAST, "listen.html"), "w").write(html)


if __name__ == "__main__":
    main()
