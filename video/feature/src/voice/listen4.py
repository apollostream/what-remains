"""For the owner, who will listen: the recording before (vo3) beside the storyteller recording (vo4).

Run from video/feature/, after record4.py --assemble and measure4.py:   out/venv/bin/python src/voice/listen4.py
Reads   out/vo3/lines.json, out/vo3/lines/*.wav     draft 2's narration, the voice the owner approved
        out/vo4/lines.json, out/vo4/lines/*.wav     the storyteller narration, the same cast and method
        out/vo4/delivery.json                       the measures, for the small print under each passage
Writes  out/vo4/listen/<passage>_vo3.wav, _vo4.wav, out/vo4/listen.html

Seven passages: the prologue, the first telling, the lot, the mechanic, the walk-aways, the hundred endings and the
page. Each is the lines of that passage, as said, one after another, through the film's voice chain
(place.py chain(): the same for both recordings), with the script's pause between lines shortened to GAP at most so
the passage can be heard in one go (in the film the editor places the lines, and the wordless stretches are long).
The prologue is new: there is no vo3 take of it.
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
VO3 = P.VO3
VO4 = os.path.join(P.ROOT, "out", "vo4")
OUT = os.path.join(VO4, "listen")
GAP = 0.9

# (file name, heading, vo3 line ids, vo4 line ids, what to listen for)
PASSAGES = [
    ("prologue", "The prologue (new)", [], ["N0001", "N0002"],
     "Someone glancing up at the quotation and talking to a friend, not announcing a film. Does “So how do you think then?” sound asked?"),
    ("first_telling", "The first telling",
     ["N0201", "N0202", "N0203", "N0204", "N0205", "N0206", "N0207", "N0208"],
     ["N0201", "N0202", "N0203", "N0204", "N0205", "N0206", "N0207", "N0208"],
     "A story being told: the questions (“Well, why wouldn't you?”, “And the price?”), the long folder sentence, and “You drive home, "
     "you park it … and the years go by” as one sentence carried across four pictures."),
    ("lot", "The lot", ["N0401", "N0402", "N0403", "N0404"], ["N0401", "N0402", "N0403", "N0404"],
     "The densest explaining in the film. Can you follow it at one hearing, and does the voice move between the lines or does each "
     "start again from the same place?"),
    ("mechanic", "The mechanic", ["N0801", "N0802", "N0803", "N0804", "N0805", "N0806"], ["N0801", "N0802", "N0803", "N0804", "N0805", "N0806"],
     "“And then, the small thing. Remember?” as a turn of the head; “Now, be fair” as an aside; and the last line as wonder, not a summary. "
     "In the film there are thirteen seconds of silence and the door between “it's about half” and “The seller is still friendly”."),
    ("walk_aways", "The walk-aways", ["N0904"], ["N0904"],
     "Each name is now asked as a question and answered. Do the three “Walk away”s sound like one person saying it three times?"),
    ("hundred_endings", "The hundred endings", ["N1001", "N1002", "N1003", "N1004", "N1005"], ["N1001", "N1002", "N1003", "N1004", "N1005"],
     "The quiet part, a little slower. “Both are true.” said, not announced. In the film a long wordless stretch sits after "
     "“and it stays good”."),
    ("page", "The page (the app sequence)", ["N1201"], ["N1202", "N1203", "N1204", "N1205", "N1206", "N1207"],
     "An invitation: “you can do yourself”, the three clues named again in passing, and “Go on, ask it something.” The earlier recording "
     "had only the one line here."),
]


def passage(vo_dir, doc, ids):
    """(samples, seconds of voice) for the lines `ids` of a recording, one after another."""
    recs = {r["id"]: r for r in doc["lines"]}
    parts, voice = [np.zeros(int(0.15 * SR))], 0.0
    for k, i in enumerate(ids):
        r = recs[i]
        y, sr = sf.read(os.path.join(vo_dir, r["file"]), dtype="float64")
        x, _, _ = P.chain(np.concatenate([y, np.zeros(int(0.3 * SR))]), P.line_target(doc, r))
        parts.append(x[:len(y)])
        voice += len(y) / SR
        if k < len(ids) - 1:
            parts.append(np.zeros(int(min(GAP, max(0.3, r["pause_after"])) * SR)))
    parts.append(np.zeros(int(0.4 * SR)))
    x, _, _ = P.M.peak_stop(np.concatenate(parts))
    return x, voice


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        os.remove(os.path.join(OUT, f))
    d3 = json.load(open(os.path.join(VO3, "lines.json")))
    d4 = json.load(open(os.path.join(VO4, "lines.json")))
    dl = json.load(open(os.path.join(VO4, "delivery.json")))
    names = list(dl["per_line"])
    pl = {n: {p["id"]: p for p in dl["per_line"][n]} for n in names}
    t3 = {r["id"]: r["text"] for r in d3["lines"]}
    t4 = {r["id"]: r["text"] for r in d4["lines"]}

    def small(n, ids):
        ps = [pl[n][i] for i in ids]
        deep, units = sum(p["deep"] for p in ps), sum(p["units"] for p in ps)
        return (f"measured: pitch range of a line {np.mean([p['range_st'] for p in ps]):.1f} semitones, "
                f"{deep} of {units} sentence endings fall deep, {sum(p['words'] for p in ps) / sum(p['words'] / p['wpm'] for p in ps):.0f} words a minute")

    H = ["<!doctype html><meta charset='utf-8'><title>Narration: the storyteller recording beside the one before</title>",
         "<style>body{font:16px/1.5 Georgia,serif;max-width:900px;margin:2em auto;padding:0 1em;color:#222;background:#faf8f4}"
         "h1{font-size:1.5em}h2{font-size:1.15em;margin:2.2em 0 .2em;border-top:1px solid #ddd6c8;padding-top:1em}"
         "p.c{color:#444;margin:.3em 0 .8em}div.take{margin:.8em 0 1.2em}div.take b{font:600 13px sans-serif;color:#555;letter-spacing:.04em;text-transform:uppercase}"
         "p.t{margin:.35em 0 .2em;font-style:italic}p.t span{font:11px sans-serif;font-style:normal;color:#999;margin-right:.5em}"
         "audio{width:100%;height:36px;margin-top:.3em}small{color:#666;font:13px/1.45 sans-serif}</style>",
         "<h1>Narration: the storyteller recording beside the one before</h1>",
         "<p><small>“Before” is the voice you approved (draft 2's words). “After” is the same cast and the same method, saying the rewritten, "
         "storyteller's script, and directed for melody: every line was said several ways (the script's punctuation and others, a little "
         "quicker and a little slower, alone and in one go with the lines next to it) and the take kept is the one whose pitch moves most and "
         "whose sentences least often end on the same deep fall, provided a speech recogniser returns exactly the script's words. "
         "Asides are a little quicker and landings a little slower. Lines are no longer set to one identical loudness: each keeps a little "
         "of its own level (within 1.5 LU). Both go through the same voice chain here. The pauses between lines are shortened so each "
         "passage plays in one go; in the film the picture and the music have the long ones. Headphones, at the level you would watch a film. "
         "Nobody on the crew can hear: everything here was made and chosen by measurement, and you are the only ear.</small></p>"]
    rows = []
    for name, title, ids3, ids4, note in PASSAGES:
        H += [f"<h2>{html.escape(title)}</h2>", f"<p class='c'>Listen for: {html.escape(note)}</p>"]
        row = {"name": name}
        for tag, label, vo, doc, ids, texts, n in (("vo3", "Before (vo3)", VO3, d3, ids3, t3, names[0]), ("vo4", "After (vo4)", VO4, d4, ids4, t4, names[1])):
            if not ids:
                H.append(f"<div class='take'><b>{label}</b><p class='t'>There was no such passage in the earlier recording.</p></div>")
                continue
            x, voice = passage(vo, doc, ids)
            fn = f"{name}_{tag}.wav"
            sf.write(os.path.join(OUT, fn), x.astype(np.float32), SR, subtype="PCM_16")
            row[tag] = f"listen/{fn}"
            H.append(f"<div class='take'><b>{label}</b> <small>{voice:.0f} s of voice; {small(n, ids)}</small>"
                     f"<audio controls preload='none' src='listen/{fn}'></audio>"
                     + "".join(f"<p class='t'><span>{i}</span>{html.escape(texts[i])}</p>" for i in ids) + "</div>")
        rows.append(row)
    H += ["<h2>Then tell us</h2><p class='c'>Does it sound like someone telling you a story, or still like captions read aloud? "
          "Where does the melody feel put on, or the pace wrong? Is any line now too quick to follow, or any pause missing that you liked "
          "in the earlier recording? And any word that sounded wrong, clipped, swallowed, or followed by a hiss or a breath: "
          "we cannot find those ourselves. The line numbers beside the text are the ones to quote.</p>",
          "<p><small>Every line on its own: <code>out/vo4/lines/&lt;number&gt;.wav</code> (dry). The measurements: <code>out/vo4/delivery.md</code>.</small></p>"]
    open(os.path.join(VO4, "listen.html"), "w").write("\n".join(H) + "\n")
    json.dump(rows, open(os.path.join(OUT, "clips.json"), "w"), indent=1)
    for r in rows:
        print(r)


if __name__ == "__main__":
    main()
