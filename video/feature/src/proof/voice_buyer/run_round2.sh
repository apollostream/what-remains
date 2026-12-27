#!/bin/bash
# The three lines changed after the owner's hearing. One process at a time, low priority, capped runs resumed from cache.
cd /home/mlthomps/projects/visionary/video/feature
src/proof/voice_buyer/run_all.sh prologue telling
n=0
while ! grep -q "Y0902 DONE" out/tmp/voice_buyer/y0902.log 2>/dev/null && [ $n -lt 12 ]; do
  nice -n 15 timeout 280 out/venv/bin/python src/proof/voice_buyer/record_y0902.py 2>&1 | grep -v Warning > out/tmp/voice_buyer/y0902.log
  n=$((n+1))
done
echo ROUND2 DONE
