#!/bin/bash
# The flipbook's remaining lines, in film order, one process at a time at low priority. After each passage is kept,
# its lines are exported to out/flipbook/voice/ and lines.json is updated.
cd /home/mlthomps/projects/visionary/video/feature
for k in telling price folder instrument; do
  src/proof/voice_buyer/run_all.sh $k
  nice -n 15 out/venv/bin/python src/proof/voice_buyer/export_lines.py 2>&1 | grep -v Warning | head -1
done
echo FLIPBOOK VOICE DONE
