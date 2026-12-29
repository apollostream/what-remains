"""pin6.py : after src/voice/place.py, measure how far each pinned sentence of the E narration starts from the time
src/voice/record6_lines.py asked for (PIN), and write the corrections to src/edit/pin6.json. Run record6_lines.py and
place.py again after it; repeat until it prints nothing over 0.004 s.

    out/venv/bin/python src/voice/pin6.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import record6_lines as L  # noqa: E402

T5 = json.load(open(os.path.join(HERE, "timing5.json")))
t = {s["id"]: s["start"] for s in T5["sentences"]}
it = iter(T5["words"])                               # a pinned word (sentence:word) stands where the recogniser's word time says, as the lock reads it
for s in T5["sentences"]:
    for _ in s["text"].split():
        w = next(it)
        t.setdefault(s["id"] + ":" + "".join(c for c in w["word"].lower() if c.isalpha()), w["start"])
corr, worst = dict(L.PIN_CORR), 0.0
for sid, want in L.PIN.items():
    err = t[sid] - want
    worst = max(worst, abs(err))
    corr[sid] = round(corr.get(sid, 0.0) - err, 3)
    print(sid, "asked", want, "stands", t[sid], "error %+.3f" % err)
json.dump({"about": "Written by src/voice/pin6.py: seconds added to each pinned sentence's asked time so that its measured start is the time asked for.", "corrections": corr},
          open(os.path.join(L.ROOT, "src", "edit", "pin6.json"), "w"), indent=1)
print("worst %.3f s" % worst)
