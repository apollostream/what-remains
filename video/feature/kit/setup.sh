#!/usr/bin/env bash
# Prepare a fresh copy of this repository to rebuild the film's sound, voice or picture. See kit/README.md.
#   bash kit/setup.sh sound      Python 3.12 for the score, the mix and the word timing; the finished narration; the sampler's measurements
#   bash kit/setup.sh voice      Python 3.14 with Chatterbox, to record new lines in the narrator's voice
#   bash kit/setup.sh picture    Playwright and its browser
# Needs uv (https://docs.astral.sh/uv/) for the first two and Node.js for the third. Made and tested on Linux.
set -euo pipefail
KIT="$(cd "$(dirname "$0")" && pwd)"; cd "$KIT/.."
[ $# -gt 0 ] || { sed -n 2,6p "$0"; exit 1; }
keep() { local d="${!#}" f; mkdir -p "$d"; for f in "${@:1:$#-1}"; do [ -e "$d/$(basename "$f")" ] || cp "$f" "$d/"; done; }      # copy, but never over a file that is there
reference() { mkdir -p out/vo6/raw; keep "$KIT/reference_narrator.wav" out/vo6/raw/; }
for part in "$@"; do case "$part" in
sound)
  [ -x out/venv/bin/python ] || uv venv -q --python 3.12 out/venv
  uv pip install -q --python out/venv/bin/python --no-deps -r "$KIT/requirements-sound.txt"
  mkdir -p out/music/cache out/vo6/rec/lines out/sound; keep "$KIT/picture_track.json" out/sound/; keep "$KIT"/registry.json "$KIT"/belief_trims.json out/music/cache/; keep "$KIT/narration/lines.json" out/vo6/rec/; reference
  out/venv/bin/python - "$KIT/narration" <<'E'
import glob, os, sys, soundfile as sf
for f in glob.glob(sys.argv[1] + "/*.flac"):
    d = "out/vo6/rec/lines/" + os.path.basename(f)[:-5] + ".wav"
    if not os.path.exists(d): x, sr = sf.read(f, dtype="int32"); sf.write(d, x, sr, subtype="PCM_24")
import json, numpy as np
beds = os.path.dirname(sys.argv[1]) + "/beds/"; os.makedirs("out/tmp/sound/cache", exist_ok=True)
for name, k in json.load(open(beds + "scale.json")).items():      # four background layers, where src/sound/build.py looks for them
    d = f"out/tmp/sound/cache/{name}.npy"
    if not os.path.exists(d): np.save(d, (sf.read(beds + name + ".flac", dtype="float64")[0] * k).astype(np.float32))
E
  ;;
voice)
  [ -x out/venv_tts/bin/python ] || uv venv -q --python 3.14 out/venv_tts
  uv pip install -q --python out/venv_tts/bin/python --no-deps --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match -r "$KIT/requirements-voice.txt"; reference ;;
picture) npm ci --no-audit --no-fund; npx playwright install chromium-headless-shell ;;
*) echo "unknown part: $part" >&2; exit 2 ;;
esac; echo "$part: ready"; done
