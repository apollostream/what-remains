"""For the owner, who will listen: the recast as first recorded against the conversational recording.

Run from video/feature/, after record2.py and mix2.py:
    out/venv/bin/python src/voice/compare2.py

Reads   out/vo2/prev/narration.wav + out/vo2/prev/timing2.json   the recast as first recorded: 0.65 am_michael +
                                                                0.35 am_liam, one call a sentence, the old wording
        out/vo2/narration.wav + src/voice/timing2.json           the conversational recording: the owner's cast,
                                                                one call a line, the new wording
Writes  out/vo2/compare/<line>_before.wav, _after.wav            eight lines across the film
        out/vo2/compare/first_telling_before.wav, _after.wav    N0201 to N0208 as one continuous clip, film timing
        out/vo2/compare.html, out/vo2/compare.json
        out/vo2/reel.wav       about 75 s of the new recording, lines in film order, their own inner timing
"""
import html
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import record2  # noqa: E402

ROOT = record2.ROOT
SR = 48000
OUT = os.path.join(ROOT, "out", "vo2")
PREV = os.path.join(OUT, "prev")
CMP = os.path.join(OUT, "compare")

PAIRS = [
    ("N0202", "The first telling. Listen for: one easy breath, the way you would list a car's good points to a friend."),
    ("N0205", "The small thing. Listen for: is the last sentence thrown away, as if it did not matter?"),
    ("N0402", "The lot. Listen for: someone working it out aloud, not announcing it."),
    ("N0503", "Numbers. Listen for: can you still repeat the three numbers after one hearing, now that it is quicker?"),
    ("N0705", "The turn. Listen for: \"It's a share\" should arrive as a small discovery, not a pronouncement."),
    ("N0903", "The reasoning. Listen for: three sentences that follow from one another, at talking speed."),
    ("N0906", "The verdict. Listen for: one thought completed, friendly, not slowed down to sound profound."),
    ("N1004", "The quiet line. Listen for: \"Both are true.\" said, not declaimed. If it sounds hurried or chirpy, tell us."),
]
REEL = ["N0201", "N0202", "N0203", "N0204", "N0404", "N0502", "N0503", "N0705", "N0706", "N0905", "N0906", "N1004", "N1103", "N1104"]
REEL_GAP = 0.9
REEL_TARGET = 75.0


def cut(stem, a, b, lead=0.15, tail=0.5):
    return stem[int(round((a - lead) * SR)):int(round((b + tail) * SR))]


def main():
    os.makedirs(CMP, exist_ok=True)
    for f in os.listdir(CMP):          # the earlier comparison's clips are in out/vo2/prev/ as stems; start clean
        os.remove(os.path.join(CMP, f))
    t_prev = {l["id"]: l for l in json.load(open(os.path.join(PREV, "timing2.json")))["lines"]}
    t_new = {l["id"]: l for l in json.load(open(record2.TIMING))["lines"]}
    prev, _ = sf.read(os.path.join(PREV, "narration.wav"), dtype="float64")
    new, _ = sf.read(os.path.join(OUT, "narration.wav"), dtype="float64")
    rows = []
    for lid, caption in PAIRS:
        b, a = cut(prev, t_prev[lid]["start"], t_prev[lid]["end"]), cut(new, t_new[lid]["start"], t_new[lid]["end"])
        sf.write(os.path.join(CMP, f"{lid}_before.wav"), b.astype(np.float32), SR, subtype="PCM_16")
        sf.write(os.path.join(CMP, f"{lid}_after.wav"), a.astype(np.float32), SR, subtype="PCM_16")
        rows.append((lid, t_prev[lid]["text"], t_new[lid]["text"], caption, len(b) / SR - 0.65, len(a) / SR - 0.65))
    ft = {}
    for tag, stem, tm in (("before", prev, t_prev), ("after", new, t_new)):
        x = cut(stem, tm["N0201"]["start"], tm["N0208"]["end"], lead=0.3, tail=0.8)
        sf.write(os.path.join(CMP, f"first_telling_{tag}.wav"), x.astype(np.float32), SR, subtype="PCM_16")
        ids = [f"N02{k:02d}" for k in range(1, 9)]
        ft[tag] = {"seconds": len(x) / SR, "voice_seconds": sum(tm[i]["duration"] for i in ids),
                   "text": " ".join(tm[i]["text"] for i in ids)}

    parts, marks, t = [np.zeros(int(0.5 * SR))], [], 0.5
    for lid in REEL:
        seg = cut(new, t_new[lid]["start"], t_new[lid]["end"], tail=0.3)
        if t + len(seg) / SR > REEL_TARGET + 1.0:
            continue
        parts += [seg, np.zeros(int(REEL_GAP * SR))]
        marks.append({"id": lid, "at": round(t, 1), "text": t_new[lid]["text"]})
        t += len(seg) / SR + REEL_GAP
    reel = np.concatenate(parts)
    sf.write(os.path.join(OUT, "reel.wav"), reel.astype(np.float32), SR, subtype="PCM_24")

    name = lambda c: " + ".join(f"{w:g} {v}" for v, w in c.items())
    e = html.escape
    H = ["<!doctype html><meta charset='utf-8'><title>Narration: recited against conversational</title>",
         "<style>body{font:16px/1.5 Georgia,serif;max-width:860px;margin:2em auto;padding:0 1em;color:#222;background:#faf8f4}"
         "h1{font-size:1.5em}h2{font-size:1.1em;margin:1.8em 0 .2em}p.t{font-style:italic;margin:.2em 0}p.c{color:#444;margin:.3em 0 .6em}"
         "table{border-collapse:collapse;width:100%}td{padding:.25em .5em;vertical-align:middle}td.l{width:9.5em;font:13px sans-serif;color:#555}"
         "audio{width:100%;height:34px}small{color:#666;font:13px sans-serif}</style>",
         "<h1>Narration: the recast as first recorded, and the conversational recording</h1>",
         f"<p><small>Before: {e(name(record2.PREVIOUS_CAST))}, speed 0.94, one call a sentence with built silences, the earlier wording. "
         f"After: {e(name(record2.CAST))} (the voice you preferred), speed {record2.BASE_SPEED:g}, one call a line so the voice carries its own flow, "
         "the new wording. Both through the same voice chain at -18 LUFS. Headphones, at the level you would watch a film. "
         "Nobody on the crew can hear: these were made and checked by measurement, and you are the only ear.</small></p>",
         "<h2>The first telling, whole (N0201 to N0208), at film timing</h2>",
         "<p class='c'>The lines start where the picture has them, so the silences between lines are the film's. "
         "Listen for: does it sound like someone telling you about a car they went to see?</p><table>",
         f"<tr><td class='l'>before<br>{ft['before']['voice_seconds']:.0f} s of voice in {ft['before']['seconds']:.0f} s</td><td><audio controls preload='none' src='compare/first_telling_before.wav'></audio></td></tr>",
         f"<tr><td class='l'>after<br>{ft['after']['voice_seconds']:.0f} s of voice in {ft['after']['seconds']:.0f} s</td><td><audio controls preload='none' src='compare/first_telling_after.wav'></audio></td></tr></table>",
         f"<p class='t'>{e(ft['after']['text'])}</p>",
         f"<h2>The reel: {len(reel) / SR:.0f} seconds of the new recording</h2>",
         "<p class='c'>Lines from across the film with short gaps. Listen for: is this one person talking to you, at a pace you would enjoy for ten minutes? "
         "Does any word sound wrong, clipped, or followed by a hiss or an extra syllable?</p>",
         "<audio controls preload='none' src='reel.wav'></audio>"]
    for lid, tb, ta, cap, db, da in rows:
        H += [f"<h2>{lid}</h2><p class='c'>{e(cap)}</p><table>",
              f"<tr><td class='l'>before<br>{db:.1f} s</td><td><p class='t'>{e(tb)}</p><audio controls preload='none' src='compare/{lid}_before.wav'></audio></td></tr>",
              f"<tr><td class='l'>after<br>{da:.1f} s</td><td><p class='t'>{e(ta)}</p><audio controls preload='none' src='compare/{lid}_after.wav'></audio></td></tr></table>"]
    H.append("<h2>Then tell us</h2><p class='c'>Closer to talking, or still recited; too fast, right, or too slow; and any word that sounded wrong. "
             "We cannot find those ourselves.</p>")
    open(os.path.join(OUT, "compare.html"), "w").write("\n".join(H) + "\n")
    json.dump({"reel_seconds": round(len(reel) / SR, 1), "reel_lines": marks, "first_telling": ft,
               "pairs": [{"id": r[0], "before_s": round(r[4], 2), "after_s": round(r[5], 2)} for r in rows]},
              open(os.path.join(OUT, "compare.json"), "w"), indent=1, ensure_ascii=False)
    print(json.dumps({"reel_seconds": round(len(reel) / SR, 1), "reel_lines": [m["id"] for m in marks],
                      "first_telling_voice_s": {k: round(v["voice_seconds"], 1) for k, v in ft.items()}}, indent=1))


if __name__ == "__main__":
    main()
