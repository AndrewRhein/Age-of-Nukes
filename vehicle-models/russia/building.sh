#!/bin/bash
# building.sh <building.js> [options]   Same for a building: game, close, left, back and all six states.
# extra options: --nostages 1  --id <one registered id>
D=$(cd "$(dirname "$0")" && pwd); S=$D/../building-standard; f=$1; shift; X=(--extra "$S/building-kit.js"); [ -f "$S/russia-kit.js" ] && X+=(--extra "$S/russia-kit.js")
exec xvfb-run -a -s "-screen 0 1280x1024x24" node "$D/shot.cjs" "$S/index.html" "$f" "${X[@]}" "$@"
