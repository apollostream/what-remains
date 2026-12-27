#!/usr/bin/env bash
# stills.sh : every text event of the film at its hold and in mid-transition, at half size.
# The title designer's own shots are shot as scenes; everything else over the bench's stand-in grounds (scene _type).
#   bash src/type/stills.sh [OUTDIR]      default out/stills/titles3
set -e; cd "$(dirname "$0")/../.."
OUT=${1:-out/stills/titles3}; mkdir -p "$OUT"
sc() { node tools/still.cjs --scene "$1" --half --out "$OUT" --name "$2" --t "$3" --opts "${4:-{\}}" | sed 's/.*\///' ; }
sc cr_prologue pro  3,17,22,27,27.75,28.5,29,29.9          '{"quality":"preview"}'
sc endcard     end  1,3.5,5,6.9,7,16.5,23.9                '{"look":{"grain":0.6}}'
sc _type       rw   132.125,132.375                        '{"bg":"bright","on":"light"}'
sc _type       lot  164,175,186,198,227                    '{"bg":"lot"}'
sc _type       riv  282,312,372,380,440,452                '{"bg":"river","stage":3,"light":0.3}'
sc holmes      hol  4,7,11.5,13.3,18.3,21,26.5,27.3,27.6,28.2,29.2,33
sc _type       pg   588,592,596,599,618,644.5,646          '{"bg":"page","only":["page"]}'
sc _type       dl   629,630.5,633,636,640,645.5            '{"bg":"delta","only":["page","cases"]}'
sc credits     cred 2,4.5,7,9,12.2                         '{"quality":"preview"}'
