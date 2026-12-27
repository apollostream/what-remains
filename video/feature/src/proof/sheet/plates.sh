#!/bin/sh
# renders the five plates at half size: plates.sh <version> ['{extra opts json fragment}']
cd /home/mlthomps/projects/visionary/video/feature
V=${1:-1}; X=${2:-}; N=${3:-$V}
for L in base dark sound tow hood empty; do
  node tools/still.cjs --scene ../proof/sheet/sheet --t 1 --half --out out/proof/sheet/plates --name v${N}_$L --opts "{\"layer\":\"$L\",\"v\":$V,\"look\":{\"grain\":0}$X}" | tail -1
done
