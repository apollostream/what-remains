"""listen6.py : a listening test of the narrator, after Gemini's notes on the voice chain (2026-12-28). Five key lines,
each in several versions, on one page for the owner's ear: out/vo6/listen.html. Nothing is placed, mixed or locked.

  A  as in the film (out/vo5/place/lines)
  B  Kokoro, the film's blend of three voices, at natural speed (1.0), the pauses lengthened in the edit
  C  Kokoro, one voice (am_michael), at natural speed, the pauses lengthened in the edit
  D, E  another model (Chatterbox), made by src/voice/listen6_chatterbox.py in its own environment: its stock voice,
        and the film's narrator as the reference

    out/venv/bin/python src/voice/listen6.py kokoro     B and C
    out/venv/bin/python src/voice/listen6.py page       level every version to A and write the page
"""
import html
import json
import os
import sys

import numpy as np
import soundfile as sf
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "out", "vo6")
SR = 48000
LINES = ["N0001", "N0102", "N0300", "N0707", "N1004"]
WHY = {"N0001": "the first words of the film", "N0102": "the line you chose take A2 for", "N0300": "the interruption after The End",
       "N0707": "the line Gemini called flat", "N1004": "the turn at 8:29"}
BLEND = {"am_michael": 0.55, "am_liam": 0.30, "af_heart": 0.15}
VERSIONS = [("A", "As in the film", "Kokoro, three voices blended, slowed to about 0.85, stress shaped by hand where noted before."),
            ("B", "Natural speed, same blend", "Kokoro, the same three-voice blend, at speed 1.0; the pauses are lengthened in the edit."),
            ("C", "Natural speed, one voice", "Kokoro, am_michael alone, at speed 1.0; the pauses are lengthened in the edit."),
            ("D", "Another model, its stock voice", "Chatterbox (open source, runs here), its own default voice, no reference."),
            ("E", "Another model, our narrator as reference", "Chatterbox given ten seconds of the film's narrator to match: its delivery, our timbre."),
            ("F", "D's read in E's voice", "D's own performance, re-voiced: Chatterbox's voice converter keeps D's timing, stress and melody and changes the voice to the film's narrator. Made by src/voice/listen6_convert.py."),
            ("G", "D's read, lowered", "D's own voice and performance, lowered two semitones with a slightly larger throat (Praat). Nothing else changed.")]


def text_of():
    t = json.load(open(os.path.join(ROOT, "src", "voice", "timing4.json")))
    return {l["id"]: l["text"] for l in t["lines"] if l["id"] in LINES}


def env(x, hop=480):                                   # 10 ms RMS, dB
    n = len(x) // hop
    return 10 * np.log10(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)


def trim(x, pad=0.03):
    e = env(x); on = np.where(e > e.max() - 45)[0]
    a, b = max(0, on[0] * 480 - int(pad * SR)), min(len(x), (on[-1] + 1) * 480 + int(0.12 * SR))
    return x[a:b]


def stretch_pauses(x, floor_db=40, least=0.15):
    """Lengthen each pause inside the line: a pause of g seconds becomes 1.5 g + 0.12 (at most 0.85). The speech is untouched."""
    e = env(x); quiet = e < e.max() - floor_db
    out, i, n, log = [], 0, len(quiet), []
    at = 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            g = (j - i) * 0.01
            if g >= least and i > 0 and j < n:
                mid = (i + j) // 2 * 480
                add = int((min(0.85, 1.5 * g + 0.12) - g) * SR)
                if add > 0:
                    seg = x[at:mid].copy(); f = min(240, len(seg)); seg[-f:] *= np.linspace(1, 0, f)
                    nxt_f = 240
                    out += [seg, np.zeros(add, dtype=x.dtype)]
                    x = x.copy(); x[mid:mid + nxt_f] *= np.linspace(0, 1, nxt_f)
                    at = mid; log.append((round(g, 2), round(g + add / SR, 2)))
            i = j
        else:
            i += 1
    out.append(x[at:])
    return np.concatenate(out), log


def kokoro():
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(ROOT, "out", "tts", "kokoro-v1.0.onnx"), os.path.join(ROOT, "out", "tts", "voices-v1.0.bin"))
    blend = sum(k.get_voice_style(n) * w for n, w in BLEND.items()).astype(np.float32)
    for lid, text in text_of().items():
        for v, voice in (("B", blend), ("C", "am_michael")):
            y, sr = k.create(text, voice=voice, speed=1.0, lang="en-us")
            y = trim(soxr.resample(y.astype(np.float64), sr, SR, quality="VHQ"))
            raw = len(y) / SR
            y, log = stretch_pauses(y)
            os.makedirs(os.path.join(OUT, "raw"), exist_ok=True)
            sf.write(os.path.join(OUT, "raw", f"{lid}_{v}.wav"), y, SR, subtype="PCM_24")
            print(f"{lid} {v}: {raw:.2f} s as spoken, {len(y) / SR:.2f} s with pauses {log}")


def lower():
    """G: D lowered two semitones, formants down 5%: deeper, the same performance."""
    sys.path.append(os.path.join(ROOT, "out", "tmp", "voice_buyer", "pylib"))
    import parselmouth
    from parselmouth.praat import call
    for lid in LINES:
        snd = parselmouth.Sound(os.path.join(OUT, "raw", f"{lid}_D.wav"))
        med = call(snd.to_pitch(pitch_floor=60, pitch_ceiling=400), "Get quantile", 0, 0, 0.5, "Hertz")
        out = call(snd, "Change gender", 60, 400, 0.95, med * 2 ** (-2 / 12), 1.0, 1.0)
        sf.write(os.path.join(OUT, "raw", f"{lid}_G.wav"), out.values[0], int(out.sampling_frequency), subtype="PCM_24")
        print(f"{lid} G: median pitch {med:.0f} Hz to {med * 2 ** (-2 / 12):.0f} Hz")


def active_rms(x):
    e = env(x); return 10 * np.log10(np.mean(10 ** (e[e > e.max() - 30] / 10)))


def page():
    texts, rows, table = text_of(), [], {}
    for lid in LINES:
        a, sr = sf.read(os.path.join(ROOT, "out", "vo5", "place", "lines", lid + ".wav")); assert sr == SR
        a = trim(a if a.ndim == 1 else a.mean(1)); ref = active_rms(a)
        cells = []
        for v, name, _ in VERSIONS:
            if v == "A":
                y = a
            else:
                fp = os.path.join(OUT, "raw", f"{lid}_{v}.wav")
                if not os.path.exists(fp):
                    cells.append("<td class=none>not made</td>"); continue
                y, sr = sf.read(fp); assert sr == SR
                y = y if y.ndim == 1 else y.mean(1)
                y = y * 10 ** ((ref - active_rms(y)) / 20)
            pk = np.abs(y).max()
            if pk > 0.89:
                y = y * 0.89 / pk
            f = f"{lid}_{v}.wav"; sf.write(os.path.join(OUT, f), y, SR, subtype="PCM_16")
            table[f] = round(len(y) / SR, 2)
            cells.append(f"<td><audio controls preload=none src='{f}'></audio><div class=s>{len(y) / SR:.1f} s</div></td>")
        rows.append(f"<tr><th><b>{html.escape(texts[lid])}</b><div class=s>{lid}: {WHY[lid]}</div></th>{''.join(cells)}</tr>")
    head = "".join(f"<th>{v}. {html.escape(n)}</th>" for v, n, _ in VERSIONS)
    notes = "".join(f"<li><b>{v}. {html.escape(n)}.</b> {html.escape(d)}</li>" for v, n, d in VERSIONS)
    doc = f"""<!doctype html><meta charset=utf-8><title>What Remains: the narrator, five lines, five ways</title>
<style>body{{font:16px/1.45 system-ui,sans-serif;background:#101317;color:#eef1ec;margin:2em auto;max-width:1900px;padding:0 1em}}
table{{border-collapse:collapse;width:100%}}th,td{{border-top:1px solid #2c333b;padding:.7em .6em;vertical-align:top;text-align:left}}
th{{font-weight:400}}tr>th:first-child{{width:24%}}.s{{color:#7d857f;font-size:13px}}.none{{color:#7d857f}}audio{{width:170px}}li{{margin:.3em 0}}</style>
<h1>The narrator: five lines, seven ways</h1>
<p>Every version is set to the same loudness and is dry: no music, no room. Listen across a row. Nothing here is in the film yet.</p>
<ul>{notes}</ul>
<table><tr><th>Line</th>{head}</tr>{''.join(rows)}</table>
<p class=s>Questions for your ear: does natural speed (B, C) sound more like a person than A? Does one voice (C) have more character than the blend (B)? Does the other model (D, E) carry the turns that Kokoro flattens, and is its voice one you would keep?</p>
"""
    open(os.path.join(OUT, "listen.html"), "w").write(doc)
    json.dump(table, open(os.path.join(OUT, "listen.json"), "w"), indent=1)
    print(os.path.join(OUT, "listen.html"), len(table), "files")


if __name__ == "__main__":
    {"kokoro": kokoro, "lower": lower, "page": page}[sys.argv[1]]()
