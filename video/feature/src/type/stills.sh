#!/usr/bin/env bash
# stills.sh : every text event of the film at its hold and in mid-transition.
# The title designer's own shots are shot as scenes; every other text event over the REAL film frame (the merged
# src/timeline.json), at half size; and three motion strips on consecutive frames at full size (the roll into its
# halt, the title's capitals, the roll of S13 coming to rest).
#   bash src/type/stills.sh [OUTDIR]      default out/stills/titles3/r2      (about ten minutes: the film frames are slow)
set -e; cd "$(dirname "$0")/../.."
OUT=${1:-out/stills/titles3/r2}; mkdir -p "$OUT"
sc() { node tools/still.cjs --scene "$1" ${5:---half} --out "$OUT" --name "$2" --t "$3" --opts "${4:-{\}}" | sed 's/.*\///' ; }
seq24() { node -e "console.log(Array.from({length:$2},(_,i)=>($1+i/24).toFixed(4)).join(','))"; }
sc cr_prologue pro  3,20,26,27.625,27.875,28.125,28.375,28.9,29.5   '{"quality":"preview"}'
sc endcard     end  2,4,5.5,7,16.5,23.9                            '{"look":{"grain":0.6}}'
sc holmes      hol  12,13.4,13.6,13.8,18.3,22,26.5,28.2,33
sc credits     cred 0.5,1.4,2.5,4.5,6.3,6.8,7.5,8.5,10.3,10.8,11.5 '{"quality":"preview"}'
sc endcard     rollf "$(seq24 6.75 8)"   '{"look":{"grain":0.6}}' "--scale 1"      # full size, consecutive: into the halt at local 7.0
sc holmes      capf  "$(seq24 27 20)"    '{}'                      "--scale 1"      # the capitals drawn in
sc credits     restf "$(seq24 6.4 6)"    '{"quality":"preview"}'   "--scale 1"      # the first credit stops (local 6.583); the rest goes on
# the type over the real picture
node tools/still.cjs --half --out "$OUT" --name film --t 166,175,187,198,227,283,312,372,426,442.2,452,584.6,585.83,586.6,592,599,618.5,623,631,645.5,648.5,648.9,649.4,651 | sed 's/.*\///'
