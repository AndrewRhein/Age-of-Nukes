#!/bin/bash
# unit.sh <model.js> [options]   Renders one unit in the realistic viewer and runs the floating-part check.
# options: --out dir  --views hero,front,rear,top,low,game  --dist .5 (closer)  --az 1.2 --el .3 (one custom view)  --w 1000 --h 700
D=$(cd "$(dirname "$0")" && pwd); f=$1; shift
exec xvfb-run -a -s "-screen 0 1280x1024x24" node "$D/shot.cjs" "$D/index.html" "$f" "$@"
