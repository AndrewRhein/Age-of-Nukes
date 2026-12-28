#!/usr/bin/env bash
# Checks, draws and packs every civ in civs/ into a folder (.github/workflows/civs.yml).
#   bash tools/publish_civs.sh <folder>
set -euo pipefail
out=$(realpath -m "$1")
cd "$(dirname "$0")/.."
npm ci --prefix vehicle-models/tools --ignore-scripts --no-audit --no-fund
node tools/civs_test.mjs
node tools/civ.mjs check
# Three at a time: each can take 3 GB.
for civ in civs/[a-z]*/; do basename "$civ"; done | xargs -P3 -n1 node tools/bake_civ.mjs
node --input-type=module -e "(await import('./tools/civ_join.mjs')).joinCivs()"
godot --headless --import
node tools/civ_pack.mjs "$out"
