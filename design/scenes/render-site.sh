#!/bin/bash
# Renders the wide pictures of the site and puts them into public/images/scenes. About ten minutes.
# Give names to render only some of them: ./render-site.sh europe band
set -e
cd "$(dirname "$0")"; OUT=${OUT:-/tmp/am-site-scenes}; mkdir -p "$OUT"
B="/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P scenes.py --"
for n in ${@:-europe band glint wdesk wdesknight wstage wnib wshelf}; do
  case $n in
    europe) $B europe night 1700 1326 ${SPP:-64} "$OUT/europe.png";;
    band) $B band night 2400 960 ${SPP:-80} "$OUT/band.png";;
    glint) for k in 0 1 2 3 4; do $B band night 1200 480 40 "$OUT/band-glint-$k.png" $(python3 -c "print($k/4)"); done;;
    wdesk) $B wdesk day 2200 1012 ${SPP:-80} "$OUT/desk-day.png";;
    wdesknight) $B wdesk night 2200 1012 ${SPP:-80} "$OUT/desk-night.png";;
    wnib) $B wnib day 2200 946 ${SPP:-80} "$OUT/nib-day.png";;
    wshelf) $B wshelf day 2200 946 ${SPP:-80} "$OUT/shelf-day.png";;
    wstage) $B wstage day 2200 946 ${SPP:-80} "$OUT/stage-day.png";;
  esac > "$OUT/$n.log" 2>&1
  echo "$n"
done
python3 pack.py "$OUT"
