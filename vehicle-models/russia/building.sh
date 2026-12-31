#!/bin/bash
# building.sh <building.js> [options]   Same for a building: game, close, left, back and all six states.
# extra options: --nostages 1  --id <one registered id>
D=$(cd "$(dirname "$0")" && pwd); S=$D/../building-standard; f=$1; shift; X=(--extra "$S/building-kit.js"); for k in russia france israel iran china japan germany uk; do [ -f "$S/$k-kit.js" ] && X+=(--extra "$S/$k-kit.js"); done
exec xvfb-run -a -s "-screen 0 1280x1024x24" node "$D/shot.cjs" "$S/index.html" "$f" "${X[@]}" "$@"
