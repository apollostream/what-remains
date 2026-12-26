"""For the owner, who will listen: old voice, new voice and understudy on six lines, and a 75-second reel.

Run from video/feature/, after record2.py and mix2.py:
    out/venv/bin/python src/voice/compare2.py

Reads   out/vo/narration.wav + src/voice/timing.json     (first casting, read only)
        out/vo2/narration.wav + src/voice/timing2.json   (the recast)
Writes  out/vo2/compare/<line>_old.wav, _new.wav, _understudy.wav
        out/vo2/compare.html
        out/vo2/reel.wav       about 75 s of the new voice, lines in film order, their own inner timing
The understudy's lines are recorded here with the same engineering and the same voice chain as the film.
"""
import html
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mix2  # noqa: E402
import record2  # noqa: E402

ROOT = record2.ROOT
SR = 48000
OUT = os.path.join(ROOT, "out", "vo2")
CMP = os.path.join(OUT, "compare")

PAIRS = [
    ("N0204", "The warm first telling. Listen for: does the new voice sound pleased to have found the folder, as if telling a friend? "
              "Is \"Somebody cared for this car\" warm without being sold to you?"),
    ("N0404", "The rule. Listen for: is it someone letting you in on a trick, with the weight on \"how many\"? It must not sound like a slogan."),
    ("N0503", "Numbers. Listen for: can you repeat all three numbers after one hearing? Do the counts stay plain while the voice stays awake?"),
    ("N0705", "The turn. Listen for: \"It is a share\" should arrive as a small discovery, quieter than the line before it, not sung."),
    ("N0906", "The verdict. Listen for: the two sentences should feel like one thought completed, slower than the rest, still friendly."),
    ("N1004", "The quiet line. Listen for: \"Both are true.\" must land and stay down. If it sounds chirpy or hurried, tell us."),
]
REEL = ["N0201", "N0202", "N0203", "N0204", "N0404", "N0503", "N0705", "N0706", "N0905", "N0906", "N1004", "N1103", "N1104"]
REEL_GAP = 0.9
REEL_TARGET = 75.0


def cut(stem, line, tail=0.5):
    a, b = int(round((line["start"] - 0.15) * SR)), int(round((line["end"] + tail) * SR))
    return stem[a:b]


def understudy_line(booth, ears, line, script_line):
    """One line in the understudy's voice: same takes pipeline, same gaps, same chain as mix2."""
    t, parts = 0.15, []
    for j, (n, text, sspeed, at) in enumerate(record2.pieces_of(script_line)):
        sp = record2.film_speed(sspeed, record2.UNDERSTUDY_SPEED)
        if n in record2.SLOW_SENTENCES.get(line["id"], ()):
            sp = min(sp, round(record2.UNDERSTUDY_SPEED - (record2.BASE_SPEED - record2.SLOW_BY_DELIVERY), 2))
        say = record2.SAY.get(f"{line['id']}_{n}", (text, ""))[0]
        raw, ph = booth.raw(say, sp)
        y, eng = record2.engineer(raw, ph)
        if j:
            t += record2.gap2(script_line["sentence_gap"])
        parts.append((t, y))
        t += len(y) / SR
    seg = np.zeros(int((t + 0.5) * SR))
    for at, y in parts:
        i = int(at * SR)
        seg[i:i + len(y)] += y
    warm = line["seq"] == "S02"
    x = mix2.equalise(seg, warm)
    x, _ = mix2.de_ess(x)
    x *= 10 ** ((mix2.TARGET_LUFS - mix2.lufs(x)) / 20)
    x, _ = mix2.compress(x, thresh_db=-11.0)
    if warm:
        from scipy import signal
        x = x + signal.fftconvolve(x, mix2.room_ir())[:len(x)] * 10 ** (mix2.ROOM_DB / 20)
    x *= 10 ** ((mix2.TARGET_LUFS - mix2.lufs(x)) / 20)
    x, _, _ = mix2.peak_stop(x)
    heard = record2.hear(ears[1], x.astype(np.float32))
    return x, record2.norm_words(heard) == record2.norm_words(line["text"]), heard


def main():
    os.makedirs(CMP, exist_ok=True)
    script = {l["id"]: l for l in json.load(open(record2.SCRIPT))["lines"]}
    t_old = {l["id"]: l for l in json.load(open(record2.OLD_TIMING))["lines"]}
    t_new = {l["id"]: l for l in json.load(open(record2.TIMING))["lines"]}
    old, _ = sf.read(os.path.join(ROOT, "out", "vo", "narration.wav"), dtype="float64")
    new, _ = sf.read(os.path.join(OUT, "narration.wav"), dtype="float64")
    booth = record2.Booth(record2.UNDERSTUDY, record2.ROW)
    ears = record2.ears()
    rows, checks = [], []
    for lid, caption in PAIRS:
        o, n = cut(old, t_old[lid]), cut(new, t_new[lid])
        u, ok, heard = understudy_line(booth, ears, t_new[lid], script[lid])
        checks.append({"id": lid, "understudy_heard_exactly": bool(ok), "heard": heard})
        for tag, x in (("old", o), ("new", n), ("understudy", u)):
            sf.write(os.path.join(CMP, f"{lid}_{tag}.wav"), x.astype(np.float32), SR, subtype="PCM_16")
        rows.append((lid, script[lid]["text"], caption, len(o) / SR, len(n) / SR, len(u) / SR))

    parts, marks, t = [np.zeros(int(0.5 * SR))], [], 0.5
    for lid in REEL:
        seg = cut(new, t_new[lid], tail=0.3)
        if t + len(seg) / SR > REEL_TARGET + 1.0:
            continue
        parts += [seg, np.zeros(int(REEL_GAP * SR))]
        marks.append({"id": lid, "at": round(t, 1), "text": script[lid]["text"]})
        t += len(seg) / SR + REEL_GAP
    reel = np.concatenate(parts)
    sf.write(os.path.join(OUT, "reel.wav"), reel.astype(np.float32), SR, subtype="PCM_24")

    name = lambda c: " + ".join(f"{w:g} {v}" for v, w in c.items())
    H = ["<!doctype html><meta charset='utf-8'><title>Narrator recast: listen</title>",
         "<style>body{font:16px/1.5 Georgia,serif;max-width:860px;margin:2em auto;padding:0 1em;color:#222;background:#faf8f4}"
         "h1{font-size:1.5em}h2{font-size:1.1em;margin:1.8em 0 .2em}p.t{font-style:italic;margin:.2em 0}p.c{color:#444;margin:.3em 0 .6em}"
         "table{border-collapse:collapse;width:100%}td{padding:.25em .5em;vertical-align:middle}td.l{width:9.5em;font:13px sans-serif;color:#555}"
         "audio{width:100%;height:34px}small{color:#666;font:13px sans-serif}</style>",
         "<h1>Narrator recast: old voice, new voice, understudy</h1>",
         f"<p><small>Old: 0.6 bm_george + 0.4 bf_emma, speed 0.88. New: {html.escape(name(record2.CAST))}, speed {record2.BASE_SPEED}. "
         f"Understudy: {html.escape(name(record2.UNDERSTUDY))}, speed {record2.UNDERSTUDY_SPEED}. All three through the same voice chain at -18 LUFS. "
         "Headphones, at the level you would watch a film. Nobody on the crew can hear: these were chosen by measurement, and you are the only ear.</small></p>",
         f"<h2>The reel: {len(reel) / SR:.0f} seconds of the new voice</h2>",
         "<p class='c'>Listen for: is this one person thinking aloud and inviting you along, at a pace you would enjoy for ten minutes? "
         "Does any word sound wrong, clipped, or followed by a hiss or an extra syllable?</p>",
         "<audio controls preload='none' src='reel.wav'></audio>"]
    for lid, text, cap, do, dn, du in rows:
        H += [f"<h2>{lid}</h2><p class='t'>{html.escape(text)}</p><p class='c'>{html.escape(cap)}</p><table>"]
        for tag, lab, d in (("old", "old voice", do), ("new", "new voice", dn), ("understudy", "understudy", du)):
            H.append(f"<tr><td class='l'>{lab}<br>{d:.1f} s</td><td><audio controls preload='none' src='compare/{lid}_{tag}.wav'></audio></td></tr>")
        H.append("</table>")
    H.append("<h2>Then tell us</h2><p class='c'>New voice, understudy, or neither; too fast, right, or too slow; and any word that sounded wrong. "
             "We cannot find those ourselves.</p>")
    open(os.path.join(OUT, "compare.html"), "w").write("\n".join(H) + "\n")
    json.dump({"reel_seconds": round(len(reel) / SR, 1), "reel_lines": marks, "understudy_checks": checks},
              open(os.path.join(OUT, "compare.json"), "w"), indent=1, ensure_ascii=False)
    print(json.dumps({"reel_seconds": round(len(reel) / SR, 1), "reel_lines": [m["id"] for m in marks], "understudy": checks}, indent=1))


if __name__ == "__main__":
    main()
