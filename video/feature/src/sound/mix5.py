"""The fifth mix: mix4.py's method and settings, unchanged, around the E narration (ruling 61).

  voice    out/vo6/place/narration.wav, placed by src/voice/place.py from src/edit/placement6.json; its clock is
           src/voice/timing5.json. The picture's lock is not touched: this is still the draft 5 clock (660 s).
  rides    src/sound/mix5_rides.json: every sentence solved again by src/sound/mix5_rides.py (the voice is new throughout)
  dropped  mix4's one ride on the voice (the word "curbs" at 229.35): it was a fix for the old recording

    out/venv/bin/python src/sound/mix5.py mix
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mix4 as M  # noqa: E402

M.NAME, M.REPORT, M.RIDES_FILE = "mix5", "mix5.report.md", "mix5_rides.json"
M.VOICE_WAV = "out/vo6/place/narration.wav"
M.TIMING = json.load(open(os.path.join(M.ROOT, "src", "voice", "timing5.json")))
M.VOICE_RIDES = []

if __name__ == "__main__":
    if sys.argv[1] == "mix":
        r = M.mix()
        for k in ("master", "delivery", "zeros", "music_under_voice"):
            print(k, json.dumps(r.get(k))[:600])
    elif sys.argv[1] == "asr":
        M.asr()
