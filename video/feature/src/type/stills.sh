#!/usr/bin/env bash
# stills.sh : every text event of the film at its hold and in mid-transition (scene _type).
# S04 to S09 are shot over the river scene itself (bg real, its own type off); the rest over stand-in grounds.
#   bash src/type/stills.sh [OUTDIR] [PREFIX]      default out/titles/stills, t
set -e; cd "$(dirname "$0")/../.."
OUT=${1:-out/titles/stills}; R=${2:-t}; mkdir -p "$OUT"
s() { node tools/still.cjs --scene _type --out "$OUT" --name "$R-$1" --t "$2" --opts "$3" | sed 's/.*\///' ; }
s endcard          85.7,87,89.2,100,107.2,110   '{"bg":"bright","on":"light"}'
s endcard-dark     100,110                      '{"bg":"warm","on":"dark"}'
s lot              129.5,131,133.5,138,144,148  '{"bg":"real"}'
s rule             153,156.2,158                '{"bg":"real"}'
s listed           160.7,162                    '{"bg":"bright","on":"light","only":["listed"]}'
s listed-dark      162                          '{"bg":"ground","only":["listed"]}'
s plate            165.2,170                    '{"bg":"real"}'
s strike           175.8,176.1,180              '{"bg":"real"}'
s run              211.5,211.542,211.583,211.9,212.2,215 '{"bg":"real"}'
s openings         245.2,250                    '{"bg":"real"}'
s gate2            257,262                      '{"bg":"real"}'
s readout          275.3,280,286,292            '{"bg":"real"}'
s door             334,340,374.8                '{"bg":"real"}'
s onehalf          394.7,400                    '{"bg":"real"}'
s verdict          427.2,430                    '{"bg":"real","verdictX":326}'
s verdict-cut      430                          '{"bg":"real","verdictX":700,"verdictY":560,"onWhite":true}'
s holmes           508.6,512,515,518,520,521.4,521.6,523,524.7,525.2,528.1,528.6,531 '{"bg":"black"}'
s title            532.2,532.8,533.208,533.25,533.292,533.8,534.2,536,538.3 '{"bg":"black"}'
s credits          559.6,561,562.9,564,565.8    '{"bg":"ground"}'
s assumption       570                          '{"bg":"ground"}'
s page             578                          '{"bg":"page","caseN":1}'
s case01           584                          '{"bg":"page","caseN":1}'
s case06           590                          '{"bg":"page","caseN":6}'
s case13           599                          '{"bg":"page","caseN":13}'
s attributions     600.5                        '{"bg":"lot"}'
s lastcard         601.2,603,604.8              '{"bg":"ground"}'
