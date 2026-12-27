#!/usr/bin/env bash
# Keep the fixed Windows Godot and Node binaries in the installed launcher.
set -euo pipefail
cd "$(dirname "$0")/.."
dest=${RUNNER_TEMP:-$(mktemp -d)}
out=$(mktemp -d "$dest/pc-update.XXXXXXXX")
mkdir -p "$out/engine"
npm ci --prefix vehicle-models/tools --ignore-scripts --no-audit --no-fund
cp data/models.json "$out/models-before-bake.json"
node tools/bake.mjs
node tools/model_index_test.mjs "$out/models-before-bake.json"
node tools/mechanics.mjs
node tools/orders_test.mjs
node tools/conquest_test.mjs
node tools/objectives_test.mjs
node tools/navigation_test.mjs
node tools/formation_test.mjs
node tools/crowd_test.mjs
node tools/oil_test.mjs
node tools/tree_test.mjs
node tools/civilians_test.mjs
node tools/trade_test.mjs
node tools/roads_test.mjs
node tools/market_test.mjs
node tools/units_test.mjs
node tools/doctrine_test.mjs
node tools/projects_test.mjs
node tools/building_test.mjs
node tools/ballistics_test.mjs
node tools/airfields_test.mjs
node tools/naval_test.mjs
node tools/transport_test.mjs
node tools/strategy_test.mjs
node tools/commander_test.mjs
node tools/lobby_test.mjs
node tools/room_test.mjs
node tools/timeline_test.mjs
node tools/clone_test.mjs
node tools/save_test.mjs
node tools/balance_test.mjs
node tools/netplay_test.mjs
node tools/chat_test.mjs
node tools/dispatch_test.mjs
node tools/results_test.mjs
node tools/islands_test.mjs
node tools/setup_test.mjs
node tools/workers_test.mjs
node tools/players_test.mjs
node tools/squads_test.mjs
node tools/airdefense_test.mjs
node tools/watch_test.mjs
node tools/manners_test.mjs
node tools/check.mjs
godot --headless --import
for test in sound fleet results nation_panel sunshine; do
 timeout 45 godot --headless --audio-driver Dummy --script "tools/${test}_test.gd" 2>&1 | tee "$out/$test.log"
 grep -q '^Pass:' "$out/$test.log"
 if grep -q 'ERROR:' "$out/$test.log"; then exit 1; fi
done
timeout 60 godot --headless --script tools/dispatch_test.gd 2>&1 | tee "$out/dispatch.log"
grep -q "Field desk verified" "$out/dispatch.log"
if grep -q "ERROR:" "$out/dispatch.log"; then exit 1; fi
timeout 35 godot --headless --script tools/library_test.gd
godot --headless --script tools/motion_test.gd
timeout 35 godot --headless --script tools/replay_test.gd
timeout 35 godot --headless --script tools/nature_test.gd
godot --headless --script tools/crew_test.gd 2>&1 | tee "$out/crew.log"
if grep -q "ERROR:" "$out/crew.log"; then exit 1; fi
timeout 60 godot --headless --script tools/lobby_test.gd 2>&1 | tee "$out/lobby.log"
if grep -q "ERROR:" "$out/lobby.log"; then exit 1; fi
timeout 60 godot --headless --audio-driver Dummy --script tools/lobby_room_test.gd
timeout 35 godot --headless --script tools/repair_test.gd 2>&1 | tee "$out/repair.log"
if grep -q "ERROR:" "$out/repair.log"; then exit 1; fi
godot --headless --script tools/kit_test.gd
timeout 60 godot --headless --script tools/nations_test.gd 2>&1 | tee "$out/nations.log"
if grep -q "ERROR:" "$out/nations.log"; then exit 1; fi
godot --headless --script tools/fx_test.gd
timeout 60 godot --headless --audio-driver Dummy --script tools/crowd_slots_test.gd 2>&1 | tee "$out/crowd_slots.log"
grep -q "^Pass:" "$out/crowd_slots.log"
timeout 60 godot --headless --audio-driver Dummy --script tools/hills_test.gd 2>&1 | tee "$out/hills.log"
grep -q "^Pass:" "$out/hills.log"
timeout 60 godot --headless --script tools/transport_test.gd
timeout 60 godot --headless --script tools/battlefield_test.gd 2>&1 | tee "$out/battlefield.log"
if grep -q "ERROR:" "$out/battlefield.log"; then exit 1; fi
timeout 60 godot --headless --script tools/islands_test.gd 2>&1 | tee "$out/islands.log"
if grep -q "ERROR:" "$out/islands.log"; then exit 1; fi
timeout 35 godot --headless -- --test=strategy 2>&1 | tee "$out/strategy.log"
if grep -q "ERROR:" "$out/strategy.log"; then exit 1; fi
timeout 35 godot --headless -- --test=strategy --civ=4 2>&1 | tee "$out/strategy-russia.log"
if grep -q "ERROR:" "$out/strategy-russia.log"; then exit 1; fi
timeout 35 godot --headless -- --test=strategy --civ=0 2>&1 | tee "$out/strategy-france.log"
if grep -q "ERROR:" "$out/strategy-france.log"; then exit 1; fi
timeout 35 godot --headless -- --test=strategy --civ=5 2>&1 | tee "$out/strategy-israel.log"
if grep -q "ERROR:" "$out/strategy-israel.log"; then exit 1; fi
timeout 35 godot --headless -- --test=strategy --civ=6 2>&1 | tee "$out/strategy-iran.log"
if grep -q "ERROR:" "$out/strategy-iran.log"; then exit 1; fi
timeout 35 godot --headless -- --test=strategy --civ=7 2>&1 | tee "$out/strategy-china.log"
if grep -q "ERROR:" "$out/strategy-china.log"; then exit 1; fi
timeout 35 godot --headless -- --test=strategy --civ=8 2>&1 | tee "$out/strategy-japan.log"
if grep -q "ERROR:" "$out/strategy-japan.log"; then exit 1; fi
timeout 60 godot --headless -- --test=mines --civ=6 2>&1 | tee "$out/mines.log"
grep -q "Sea mine laid" "$out/mines.log"
if grep -q "ERROR:" "$out/mines.log"; then exit 1; fi
timeout 35 godot --headless -- --test=roster 2>&1 | tee "$out/roster.log"
if grep -q 'ERROR:' "$out/roster.log"; then exit 1; fi
timeout 35 godot --headless -- --test=orders 2>&1 | tee "$out/orders.log"
if grep -q 'ERROR:' "$out/orders.log"; then exit 1; fi
timeout 35 godot --headless -- --test=branches 2>&1 | tee "$out/branches.log"
if grep -q 'ERROR:' "$out/branches.log"; then exit 1; fi
timeout 35 godot --headless -- --test=runway 2>&1 | tee "$out/runway.log"
grep -q 'bomber sortie complete' "$out/runway.log"
if grep -q 'ERROR:' "$out/runway.log"; then exit 1; fi
timeout 35 godot --headless -- --test=commands 2>&1 | tee "$out/commands.log"
if grep -q 'ERROR:' "$out/commands.log"; then exit 1; fi
timeout 60 godot --headless -- --test=watch 2>&1 | tee "$out/watch.log"
grep -q 'Watched match verified' "$out/watch.log"
if grep -q 'ERROR:' "$out/watch.log"; then exit 1; fi
timeout 35 godot --headless -- --test=launch 2>&1 | tee "$out/launch.log"
if grep -q 'ERROR:' "$out/launch.log"; then exit 1; fi
timeout 35 godot --headless -- --test=groups 2>&1 | tee "$out/groups.log"
grep -q 'Verified per-unit Box formation' "$out/groups.log"
if grep -q 'ERROR:' "$out/groups.log"; then exit 1; fi
timeout 60 godot --headless -- --test=board 2>&1 | tee "$out/board.log"
grep -q 'Transport loaded' "$out/board.log"
if grep -q 'ERROR:' "$out/board.log"; then exit 1; fi
timeout 150 godot --headless -- --test=market 2>&1 | tee "$out/market.log"
grep -q 'Market card verified' "$out/market.log"
if grep -q 'ERROR:' "$out/market.log"; then exit 1; fi
godot --headless --export-pack Windows "$out/Age of Nukes.pck"
cp engine/*.mjs "$out/engine/"
cp ROSTER.md "$out/"
cd "$out"
cp "$(command -v godot)" "$out/health-check"
nonce=$(python3 -c 'import secrets; print(secrets.token_hex(16))')
timeout 50 "$out/health-check" --headless --main-pack 'Age of Nukes.pck' -- --test=controls --ready="$nonce" > smoke.log 2>&1 || { cat smoke.log; exit 1; }
cat smoke.log
grep -q 'Model cycle complete' smoke.log
test "$(cat "$out/ready-$nonce")" = ok
if grep -q 'ERROR:' smoke.log; then exit 1; fi
python3 - "$dest" <<'PY'
import pathlib, sys, zipfile
target = pathlib.Path(sys.argv[1])/'Age-of-Nukes-Update.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for f in ['Age of Nukes.pck','ROSTER.md',*sorted(pathlib.Path('engine').glob('*.mjs'))]:
        z.write(f)
    unpacked = sum(i.file_size for i in z.infolist())
packed = target.stat().st_size
print(target, f'{packed/1e6:.0f} MB to download, {unpacked/1e6:.0f} MB unpacked')
# Installed launchers (tools/launcher/Launcher.cs) refuse anything larger.
if unpacked > 1024**3 or packed > 512*1024**2:
    sys.exit('Too large for the installed launcher')
PY
