"""lastline6.py : the story's last line (N1104) said as a last line. The owner (2026-12-29): the words are right, the
read lacks finality. Candidates from the E method (Chatterbox, the narrator as reference) with the two things that
change its delivery: a lower guidance weight (slower, more deliberate) and a held beat written into the text.

    out/venv_tts/bin/python src/voice/lastline6.py make     out/vo6/last/<name>.wav
    out/venv/bin/python src/voice/lastline6.py page         measure the endings, write out/vo6/last_line.html
"""
import html
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
VO6 = os.path.join(ROOT, "out", "vo6")
OUT = os.path.join(VO6, "last")
LINE = sys.argv[2] if len(sys.argv) > 2 else "N1104"
LINES = {
    "N1104": ("And about one time in nine, it's the car you hoped for.",
              {"comma": "And about one time in nine, it's the car you hoped for.",
               "beat": "And about one time in nine... it's the car you hoped for."}),
    # the film's last words (the app coda). Owner, D3-8: "GO on, (pause) ASK it something!"
    "N1207": ("Whatever you're wondering about, put in what could be true, add the clues as they come, and see what remains. Go on, ask it something.",
              {"comma": "Whatever you're wondering about, put in what could be true, add the clues as they come, and see what remains. Go on, ask it something.",
               "beat": "Whatever you're wondering about, put in what could be true, add the clues as they come, and see... what remains. Go on. Ask it something!"}),
}
TEXT, WRITTEN = LINES[LINE]
if LINE != "N1104":
    OUT = os.path.join(VO6, "last_" + LINE)
PAGE = "last_line.html" if LINE == "N1104" else f"last_line_{LINE}.html"
CFG, SEEDS = (0.5, 0.3), (7, 11, 23)
HOLD = 0.6                                   # the held beat after "nine", seconds, where it is made in the edit


def make():
    import torch
    import torchaudio
    from chatterbox.tts import ChatterboxTTS
    os.makedirs(OUT, exist_ok=True)
    torch.set_num_threads(6)
    model = ChatterboxTTS.from_pretrained(device="cpu")
    ref = os.path.join(VO6, "raw", "reference_narrator.wav")
    for w, text in WRITTEN.items():
        for cfg in CFG:
            for seed in SEEDS:
                fp = os.path.join(OUT, f"{w}_cfg{cfg}_s{seed}.wav")
                if os.path.exists(fp):
                    continue
                torch.manual_seed(seed)
                wav = torchaudio.functional.resample(model.generate(text, audio_prompt_path=ref, cfg_weight=cfg), model.sr, 48000).squeeze(0).numpy()
                sf.write(fp, wav, 48000, subtype="PCM_24")
                print(os.path.basename(fp), round(len(wav) / 48000, 2), flush=True)


def page():
    sys.path.insert(0, HERE)
    import listen6 as L
    import record as R
    sys.path.append(os.path.join(ROOT, "out", "tmp", "voice_buyer", "pylib"))
    import parselmouth
    ears = R.ears()
    tk = json.load(open(os.path.join(VO6, "takes_E.json")))[LINE]
    cands = [(f"in the film now (take {tk['proposed']})", os.path.join(VO6, "takes", f"{LINE}_t{tk['proposed']}_E.wav"))]
    cands += [(f"earlier take {t['take']}", os.path.join(VO6, "takes", f"{LINE}_t{t['take']}_E.wav")) for t in tk["takes"] if t["take"] != tk["proposed"]]
    cands += [(f[:-4], os.path.join(OUT, f)) for f in sorted(os.listdir(OUT)) if f.endswith(".wav") and not f.startswith("page_")]
    cands = [c for i, c in enumerate(cands) if not any(open(c[1], "rb").read() == open(d[1], "rb").read() for d in cands[:i])]   # a new take that is an earlier one again
    ref, rows = None, []
    for name, fp in cands:
        y, _ = sf.read(fp); y = L.trim(y)
        ref = L.active_rms(y) if ref is None else ref
        y = y * 10 ** ((ref - L.active_rms(y)) / 20); y = y * min(1.0, 0.89 / np.abs(y).max())
        h = R.hear(ears[1], y.astype(np.float32)); ok = R.norm_words(h) == R.norm_words(TEXT)
        f0 = parselmouth.Sound(y, 48000).to_pitch(time_step=0.01, pitch_floor=60, pitch_ceiling=400).selected_array["frequency"]
        v = np.where(f0 > 0)[0]; st = 12 * np.log2(f0[v] / np.median(f0[v]))
        end_st = float(np.mean(st[-25:]))                           # the last quarter second of voiced sound against the line's median
        e = L.env(y); q = e < e.max() - 38
        runs, run = [], None
        for k, x in enumerate(list(q) + [False]):
            if x and run is None:
                run = k
            if not x and run is not None:
                if run > 0 and k < len(q):
                    runs.append((k - run, run))                     # a pause inside the line: (length, where), in 10 ms steps
                run = None
        n, at = max(runs) if runs else (0, 0)
        out = "page_" + os.path.basename(fp)
        sf.write(os.path.join(OUT, out), y, 48000, subtype="PCM_16")
        row = dict(name=name, file=out, ok=bool(ok), heard=h, seconds=round(len(y) / 48000, 2), end_st=round(end_st, 1), low_hz=round(float(np.mean(f0[v][-25:]))), beat=round(n / 100, 2))
        rows.append(row); print(row, flush=True)
        if ok and end_st <= -1.5 and 0.08 <= n / 100 < HOLD and LINE == "N1104":   # a take that falls: the same take with its pause held, made in the edit
            mid = (at + n // 2) * 480; add = int((HOLD - n / 100) * 48000)
            y2 = np.concatenate([y[:mid], np.zeros(add), y[mid:]]); f = 240
            y2[mid - f:mid] *= np.linspace(1, 0, f); y2[mid + add:mid + add + f] *= np.linspace(0, 1, f)
            out2 = out[:-4] + "_held.wav"; sf.write(os.path.join(OUT, out2), y2, 48000, subtype="PCM_16")
            rows.append(dict(row, name=name + " + beat held", file=out2, seconds=round(len(y2) / 48000, 2), beat=HOLD))
    now = rows[0]
    rest = sorted([r for r in rows[1:] if r["ok"]], key=lambda r: r["end_st"])     # the ending that falls furthest first
    bad = [r for r in rows[1:] if not r["ok"]]
    tr = lambda r: (f"<tr><th>{html.escape(r['name'])}</th><td><audio controls preload=none src='{os.path.basename(OUT)}/{r['file']}'></audio></td><td>{r['seconds']:.1f} s</td>"
                    f"<td>{r['end_st']:+.1f} st ({r['low_hz']} Hz)</td><td>{r['beat']:.2f} s</td><td class=s>{'' if r['ok'] else 'heard: ' + html.escape(r['heard'])}</td></tr>")
    doc = f"""<!doctype html><meta charset=utf-8><title>What Remains: the last line</title>
<style>body{{font:16px/1.45 system-ui,sans-serif;background:#101317;color:#eef1ec;margin:2em auto;max-width:1200px;padding:0 1em}}
table{{border-collapse:collapse;width:100%}}th,td{{border-top:1px solid #2c333b;padding:.6em;text-align:left;font-weight:400}}.s{{color:#7d857f;font-size:13px}}</style>
<h1>“{html.escape(TEXT)}”</h1>
<p>{'The story’s last line' if LINE == 'N1104' else 'The film’s last words'}, said as a last line. Same voice and method as the rest of the narration. Dry, same loudness. The first row is what the film has now; the others are in order of how far the voice falls at the end.</p>
<p class=s>Ending: how far below the line's own middle pitch the last quarter second sits, in semitones (more negative = a deeper fall). Beat: the longest pause inside the line; “+ beat held” is the same take with that pause lengthened to 0.6 s in the edit. Names: “beat” = written with a held pause before the turn; cfg0.3 = asked to be slower and more deliberate; s = which try.</p>
<table><tr><th>Take</th><th></th><th>Length</th><th>Ending</th><th>Beat</th><th></th></tr>{tr(now)}{''.join(tr(r) for r in rest)}{''.join(tr(r) for r in bad)}</table>"""
    open(os.path.join(VO6, PAGE), "w").write(doc)
    json.dump(rows, open(os.path.join(OUT, "measures.json"), "w"), indent=1)
    print(os.path.join(VO6, PAGE))


if __name__ == "__main__":
    {"make": make, "page": page}[sys.argv[1]]()
