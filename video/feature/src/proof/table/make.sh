#!/bin/sh
# PROOF "table": every still of one iteration.  make.sh <v> <tag> '<extra opts json fragment, e.g. ,"slant":0.26>'
cd /home/mlthomps/projects/visionary/video/feature
V=${1:-4}; TAG=${2:-v$V}; X=${3:-}; O=out/proof/table/$TAG; mkdir -p $O
R="node tools/still.cjs --scene ../proof/table/table --half --out $O"
$R --t 0 --name cells --opts "{\"v\":$V,\"mode\":\"cells\",\"look\":{\"grain\":0.6}}" | tail -1
$R --t 0,1,2,3,10,11,12,13,14,15,16,17 --name table --opts "{\"v\":$V,\"look\":{\"grain\":0.6}$X}" | tail -1
$R --t 3 --name walk --opts "{\"v\":$V,\"mode\":\"walk\",\"look\":{\"grain\":0.6}$X}" | tail -1
$R --t 3 --name walkdark --opts "{\"v\":$V,\"dark\":0.86,\"look\":{\"grain\":0.6}$X}" | tail -1
T=$O/table_t00
python3 src/proof/table/contact.py $O/table_4.png 2 ${T}00.000_s0.5.png ${T}01.000_s0.5.png ${T}02.000_s0.5.png ${T}03.000_s0.5.png
python3 src/proof/table/contact.py $O/strip_46_11.png 4 ${T}10.000_s0.5.png ${T}11.000_s0.5.png ${T}12.000_s0.5.png ${T}13.000_s0.5.png ${T}14.000_s0.5.png ${T}15.000_s0.5.png ${T}16.000_s0.5.png ${T}17.000_s0.5.png
python3 src/proof/table/contact.py $O/shuffled_4.png 2 ${T}02.000_s0.5.png ${T}00.000_s0.5.png ${T}03.000_s0.5.png ${T}01.000_s0.5.png
