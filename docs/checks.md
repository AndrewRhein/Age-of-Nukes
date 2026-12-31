# Local checks and packaging

Run from the repository root after the [source setup](../README.md#run-from-source). The [desktop check list](../tools/desktop.sh) tracks the build requirements. This page collects focused commands and comparison cases.

## Checks

```sh
node tools/mechanics.mjs
node tools/orders_test.mjs
node tools/conquest_test.mjs
node tools/objectives_test.mjs
node tools/navigation_test.mjs
node tools/oil_test.mjs
node tools/tree_test.mjs
node tools/civilians_test.mjs
node tools/trade_test.mjs
node tools/market_test.mjs
node tools/units_test.mjs
node tools/projects_test.mjs
node tools/building_test.mjs
node tools/ballistics_test.mjs
node tools/projectile_visibility_test.mjs --godot
node tools/airfields_test.mjs
node tools/naval_test.mjs
node tools/islands_test.mjs
node tools/strategy_test.mjs
node tools/commander_test.mjs
node tools/room_test.mjs
node tools/results_test.mjs
node tools/chat_test.mjs
node tools/check.mjs
node tools/benchmark.mjs
godot --headless --script tools/motion_test.gd
godot --headless --script tools/replay_test.gd
godot --headless --script tools/results_test.gd
godot --headless --script tools/nature_test.gd
godot --headless --script tools/nation_panel_test.gd
godot --headless --script tools/islands_test.gd
godot --headless --script tools/crew_test.gd
godot --headless --script tools/repair_test.gd
godot --headless --script tools/kit_test.gd
godot --headless -- --test=strategy
godot --headless -- --test=orders
godot --headless -- --test=controls
godot --headless -- --test=stress
godot --headless -- --test=market
```

The benchmark orders four armies of 500 through two crossings for 180 simulation steps. Compare mean, p95, maximum, steps over 100 ms, commands, heap use and combat activity on the same machine. It excludes rendering and networking. Pass another copy of `engine/sim.mjs` as the first argument for a baseline.

For a civilian hauling comparison, run `node tools/city_haul_benchmark.mjs [baseline-engine-directory]` with Node 22.17. The synthetic city has four 500-worker crews and 80 collection depots; it measures the real cargo-to-depot assignment and neighboring unload branches or route searches, including a recount and candidate rebuilds after owned-array replacement. An unchanged engine directory provides alternating paired CPU measurements and exact serialized World-state comparisons after every batch. It excludes movement across a full harvest cycle, rendering, networking and FPS. Run `node tools/drop_candidates_test.mjs` for same-tick construction, eligibility, destruction, retry, ownership and save/clone regression checks.

For the civilian resource-depletion regression, run `node tools/depleted_patch_test.mjs [baseline-engine-directory]` with Node 22.17. It uses real gathering assignments and final fractional loads in four 500-worker seats (80 separate resource districts) plus a 12-worker baseline. After the last source is exhausted, workers still stop or continue to a reachable replacement exactly as before, but an empty patch no longer scans all crew claims. With a pinned unchanged baseline, paired process CPU measurements cover only the 1,920 actual residual gathering continuation calls, not setup, whole-game ticks, rendering or FPS. The test compares complete decoded save graphs, then exercises a real order timeline with timber and steel depletion, exact delivered income, save, clone and replay. Set `AON_DEPLETION_PROFILE=1` to sample the isolated exhausted-patch workload with Node’s inspector.

For graphical checks, set IT_CAPTURE to an existing absolute directory and run `godot -- --test=panel`, `godot -- --test=wide` or `godot -- --test=roster` with a display. The 2,000-unit scenario starts with four armies of 500. It bypasses the normal population cap and serves as a stress test. It does not establish a frame rate on any particular PC.

## Airfield size comparison

Run `node tools/airfield_clearance.mjs` after baking to compare larger lots. With the current models, a 15×5 lot fits both fighters at flight scale. A 25×7 lot fits all six aircraft using the existing wing margin and a conservative check for parking in either direction. Across 36 Conquest starts (three maps, three seeds, four seats), 12 had no legal 25×7 site in the 41×41 search window centered on HQ. All 36 had room for 11×3 and 15×5. These measurements cover static clearance and initial placement.

Run `node tools/airfield_paths.mjs` to fly real departures and arrivals on longer strips. It needs no bake. It launches six aircraft, sends them 32 tiles out and recalls them together, using the same turn radii, holding rings and straight final as a match. Results on map 0:

| Lot | Runway (tiles) | Launch 6 (s) | Recover 6 mixed (s) | Recover 6 heavy (s) | Go-arounds | Starts with no site |
|---|---|---|---|---|---|---|
| 11×3 | 7.7 | 14.5 | 31.1 | 42.5 | 0 | 0 of 36 |
| 15×5 | 10.5 | 19.3 | 42.7 | 65.3 | 6 | 0 of 36 |
| 19×5 | 13.3 | 24.1 | 51.9 | 67.3 | 8 | 1 of 36 |
| 25×7 | 17.5 | 31.3 | 53.1 | 78.8 | 8 | 12 of 36 |

A longer strip keeps each aircraft on the runway longer, so launches and recoveries slow down and later arrivals go around. The landing pattern stays on the map at every start for all four sizes. The 11×3 lot stays the default. A larger lot only pays off visually, and it would need a faster touchdown and rollout on the longer strip to keep the same sortie rate. Matches never stretch the runway: `b.stretch` is read only by this tool.

## Windows packaging

Install Godot's matching 4.8 export templates. After baking and importing, create a sibling release directory and run `godot --headless --export-release Windows`. Place every engine/*.mjs file, the Windows x64 Node runtime named node.exe and its LICENSE in release/engine. Include the font licenses from ui and Godot license and third-party notices in the release folder. Archive the whole folder, including the EXE and PCK. The launcher depends on the external engine files. This preview is unsigned.
