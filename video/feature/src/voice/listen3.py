"""For the owner, who will listen: the previous take against this one.

Run from video/feature/, after record3.py:   out/venv/bin/python src/voice/listen3.py
Reads   out/vo2/narration.wav + src/voice/timing2.json   the previous take (processed stem, film timing)
        out/vo3/lines.json, out/vo3/lines/*.wav, out/vo3/placement.first.json   this take
Writes  out/vo3/listen/<name>_before.wav, _after.wav, out/vo3/listen.html

Both takes go through the same voice chain at -18 LUFS, except that the previous take's first telling has the
short room it was mixed with and this one has none (one dry voice throughout). The first telling is cut from each
take at its own timing: the previous one at the film's old line starts, this one at the first placement. The
other lines are each a single clip as said; for the two cued lines there is a third clip, as first placed: divided
where the voice itself paused and put on the old picture cues, so the cuts themselves can be heard.
"""
import html
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import place as P  # noqa: E402

SR = 48000
VO2 = os.path.join(P.ROOT, "out", "vo2")
VO3 = P.VO3
OUT = os.path.join(VO3, "listen")
FIRST = ["N0201", "N0202", "N0203", "N0204", "N0205", "N0206", "N0207", "N0208"]
PAIRS = [
    ("N0904", "The three verdicts. Before, each phrase was its own recording and the same \"Walk away.\" was played three times. "
              "Now it is one sentence said in one go. Listen for: does it sound like someone ticking off a list to you, and do the three "
              "\"Walk away\"s sound like one person saying it three times?"),
    ("N1101", "The detective's sentence. Before, four phrases recorded apart. Now one sentence. Listen for: is it quoted, the way you "
              "would quote something you half remember, and not declaimed?"),
    ("N0503", "Numbers at the new pace (a little slower than last time). Listen for: can you repeat the three numbers after one hearing? "
              "Does the slower pace drag?"),
    ("N1004", "The quiet line, in the slower part of the film. Listen for: \"Both are true.\" said, not announced. Too slow?"),
]
SPREAD = {"N0904", "N1101"}


def cut(stem, a, b, lead=0.15, tail=0.4):
    return stem[max(0, int(round((a - lead) * SR))):int(round((b + tail) * SR))]


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        os.remove(os.path.join(OUT, f))
    doc = json.load(open(os.path.join(VO3, "lines.json")))
    script = {l["id"]: l for l in json.load(open(os.path.join(P.ROOT, "script", "narration.json")))["lines"]}
    first = json.load(open(os.path.join(VO3, "placement.first.json")))["lines"]
    t2 = {l["id"]: l for l in json.load(open(os.path.join(HERE, "timing2.json")))["lines"]}
    prev, _ = sf.read(os.path.join(VO2, "narration.wav"), dtype="float64")

    timing, laid = P.plan(first, doc)                      # this take at the first placement
    _, new, _ = P.render(doc, timing, laid)
    t3 = {l["id"]: l for l in timing["lines"]}
    # the same take with the cued lines left whole, exactly as they were said
    whole = json.loads(json.dumps(first))
    for lid in SPREAD:
        whole[lid] = {"start": first[lid]["start"]}
    timing_w, laid_w = P.plan(whole, doc)
    _, new_w, _ = P.render(doc, timing_w, laid_w)
    t3w = {l["id"]: l for l in timing_w["lines"]}

    def write(name, x):
        sf.write(os.path.join(OUT, name), x.astype(np.float32), SR, subtype="PCM_16")
        return f"listen/{name}", len(x) / SR

    voiced = lambda t, ids: sum(t[i]["duration"] for i in ids)
    rows = []
    b, bs = write("first_telling_before.wav", cut(prev, t2[FIRST[0]]["start"], t2[FIRST[-1]]["end"]))
    a, as_ = write("first_telling_after.wav", cut(new, t3[FIRST[0]]["start"], t3[FIRST[-1]]["end"]))
    H = ["<!doctype html><meta charset='utf-8'><title>Narration: the previous take and this one</title>",
         "<style>body{font:16px/1.5 Georgia,serif;max-width:860px;margin:2em auto;padding:0 1em;color:#222;background:#faf8f4}"
         "h1{font-size:1.5em}h2{font-size:1.1em;margin:1.8em 0 .2em}p.t{font-style:italic;margin:.2em 0}p.c{color:#444;margin:.3em 0 .6em}"
         "table{border-collapse:collapse;width:100%}td{padding:.25em .5em;vertical-align:middle}td.l{width:10.5em;font:13px sans-serif;color:#555}"
         "audio{width:100%;height:34px}small{color:#666;font:13px sans-serif}</style>",
         "<h1>Narration: the previous take and this one</h1>",
         f"<p><small>Same cast (0.55 am_michael + 0.30 am_liam + 0.15 af_heart), same words. What changed: every line is now said in one go, "
         f"including the four lines that used to be recorded a phrase at a time to hit picture cues; the pace is a little slower "
         f"(speed {doc['speed_body']} in the body and {doc['speed_quiet']} in the last two sequences, against 0.96); and the first telling "
         f"no longer has its own small room. Both through the same voice chain at -18 LUFS. Headphones, at the level you would watch a film. "
         f"Nobody on the crew can hear: these were made and checked by measurement, and you are the only ear.</small></p>",
         "<h2>The first telling, whole (N0201 to N0208)</h2>",
         "<p class='c'>Each at its own timing: before, on the first cut's line starts; after, on the first placement of this take "
         "(the editor will move it). Listen for: someone telling you about a car they went to see. In particular the four short sentences from "
         "\"You drive home\": before they were four separate recordings; now they are one.</p><table>",
         f"<tr><td class='l'>before<br>{voiced(t2, FIRST):.0f} s of voice in {bs:.0f} s<br>with the small room</td><td><audio controls preload='none' src='{b}'></audio></td></tr>",
         f"<tr><td class='l'>after<br>{sum(r['duration'] for r in doc['lines'] if r['id'] in FIRST):.0f} s of voice in {as_:.0f} s<br>dry</td><td><audio controls preload='none' src='{a}'></audio></td></tr></table>",
         "<p class='t'>" + html.escape(" ".join(script[i]["text"] for i in FIRST)) + "</p>"]
    rows.append({"name": "first telling", "before": b, "after": a})
    for lid, note in PAIRS:
        b, bs = write(f"{lid}_before.wav", cut(prev, t2[lid]["start"], t2[lid]["end"]))
        a, as_ = write(f"{lid}_after.wav", cut(new_w if lid in SPREAD else new, t3w[lid]["start"], t3w[lid]["end"]))
        H += [f"<h2>{lid}</h2><p class='c'>{html.escape(note)}</p><p class='t'>{html.escape(script[lid]['text'])}</p><table>",
              f"<tr><td class='l'>before<br>{bs - 0.55:.1f} s{', on its picture cues' if lid in SPREAD else ''}</td><td><audio controls preload='none' src='{b}'></audio></td></tr>",
              f"<tr><td class='l'>after, as said<br>{as_ - 0.55:.1f} s</td><td><audio controls preload='none' src='{a}'></audio></td></tr>"]
        row = {"name": lid, "before": b, "after": a}
        if lid in SPREAD:
            c, cs = write(f"{lid}_after_on_cues.wav", cut(new, t3[lid]["start"], t3[lid]["end"]))
            H.append(f"<tr><td class='l'>after, divided where the voice paused and put on the old picture cues<br>{cs - 0.55:.1f} s</td><td><audio controls preload='none' src='{c}'></audio></td></tr>")
            row["after_on_cues"] = c
        H.append("</table>")
        rows.append(row)
    H += ["<h2>Then tell us</h2><p class='c'>Closer to talking, or still recited. Too fast, right, or too slow, in the body and at the end. "
          "Whether the lines cut apart onto cues still sound like one person talking, or whether the editor should keep them whole. "
          "And any word that sounded wrong, clipped, or followed by a hiss. We cannot find those ourselves.</p>"]
    open(os.path.join(VO3, "listen.html"), "w").write("\n".join(H) + "\n")
    json.dump(rows, open(os.path.join(OUT, "clips.json"), "w"), indent=1)
    print("\n".join(f"{r['name']}: {r}" for r in rows))


if __name__ == "__main__":
    main()
