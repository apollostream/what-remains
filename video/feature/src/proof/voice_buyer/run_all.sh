#!/bin/bash
# Record the hearing's passages. Each invocation is capped at 280 s; what was synthesised and heard is cached,
# so a capped run is picked up where it stopped.
cd /home/mlthomps/projects/visionary/video/feature
for k in "$@"; do
  n=0
  while [ ! -f out/tmp/voice_buyer/takes/$k.json ] && [ $n -lt 12 ]; do
    nice -n 15 timeout 280 out/venv/bin/python src/proof/voice_buyer/record_buyer.py $k 2>&1 | grep -v Warning
    n=$((n+1))
  done
done
echo ALL DONE
