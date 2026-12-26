#!/usr/bin/env bash
# Adds Iowa viola (arco ff), vibraphone (sustain ff) and bass clarinet (ff) to out/samples/iowa. Same terms page (iowa/MIS.html).
set -uo pipefail
D="$(cd "$(dirname "$0")/../.." && pwd)/out/samples/iowa"; mkdir -p "$D"
T="$(mktemp -d "$D/.idx.XXXX")"; P=https://theremin.music.uiowa.edu/MIS-Pitches-2012
for n in Viola Vibraphone; do curl -sS -f -m 60 -A "Mozilla/5.0 sample-fetch" -o "$T/idx_$n.html" "$P/MIS${n}2012.html"; done
curl -sS -f -m 60 -A "Mozilla/5.0 sample-fetch" -o "$T/idx_bcl.html" "$P/MISBbBassClarinet2012.html"
UA="Mozilla/5.0 sample-fetch"; B="https://theremin.music.uiowa.edu/sound%20files/MIS%20Pitches%20-%202014"
get(){ # dir urlpath file
  [ -s "$D/$1/$3" ] || curl -sS -f -m 240 --retry 3 -A "$UA" -o "$D/$1/$3" "$B/$2/$3" || echo "FAIL $3"; }
export -f get; export D UA B
mkdir -p "$D/Viola" "$D/Vibraphone" "$D/BassClarinet"
grep -o -E 'Viola\.arco\.ff\.sul[A-G]\.[A-Gb0-9]+\.stereo\.aif' $T/idx_Viola.html | sort -u | xargs -P 4 -I{} bash -c 'get Viola Strings/Viola {}'
grep -o -E 'Vibraphone\.sustain\.ff\.[A-Gb0-9]+\.stereo\.aif' $T/idx_Vibraphone.html | sort -u | xargs -P 4 -I{} bash -c 'get Vibraphone Percussion/Vibraphone {}'
grep -o -E 'BassClarinet\.ff\.[A-Gb0-9]+\.stereo\.aif' $T/idx_bcl.html | sort -u | xargs -P 4 -I{} bash -c 'get BassClarinet Woodwinds/Bass%20Clarinet {}'
du -sh $D/Viola $D/Vibraphone $D/BassClarinet; ls $D/Viola | wc -l; ls $D/Vibraphone | wc -l; ls $D/BassClarinet | wc -l
rm -rf "$T"
