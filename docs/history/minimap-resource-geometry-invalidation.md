# Civilian resource minimap geometry cache

This narrow native data change retains the existing ordered non-tree supply geometry when only worker/unit rows or HUD data change. It does not alter the source/visibility decisions, positions, colors, drawing, chart redraw cadence, unit marker updates, or input behavior. The existing geometry rebuild remains byte-for-byte equivalent in its ordered vectors/colors.

The actual current Game owns a monotonic derived supply revision. New resource index, actual non-tree removal or new restoration, and nonempty incoming visibility update advance it. Tree/stage-only/no-op membership edits do not change supply geometry. The native Deck also keys on the existing layout/edge and the visibility Image instance ID as a replacement guard, and clears caches on reset. No full-row cache or Image reference is retained by the new scalar keys. Production visibility writes are the existing show_fog/set_fog entry points; explicit in-place fixture mutation invokes Game.invalidate_minimap_supplies at the write, just as an observed packet does. Other callers without the Game revision keep the old update_data invalidation.

The exact pre-change #455 source was profiled with pinned Godot 4.8 and Node 22.17: [actual existing baseline QA](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52804525741). Eight separated actual unchanged-resource/fog worker deltas caused eight identical resource geometry rebuilds, one when all eight coalesced. Colossal existing same-source geometry operation median 1,199.5 µs rebuild vs 1 µs cached draw; not a rendering or total-frame measurement.

Run the existing targeted gate with repository-pinned Godot and Node:
```
node tools/minimap_resource_gate.mjs
```
The new source event proof compares every output against an independent pre-existing ordered full-resource reference, tests actual 2/12-seat bridge deltas, same-count swaps, reset/resize, hidden/revealed/replaced/in-place visibility, nonempty actual packet updates, replay/loss/stage/tree behavior, and legacy fallback. Optional AON_SUPPLY_BASELINE_COMMAND points to the exact unchanged original command.gd for same-host native differential; otherwise the reference and forced original invalidation are used. Timings and engine-wide memory samples are descriptive only, not flaky thresholds or FPS. Targeted candidate result pending until actual CI; no release or checklist completion is implied.
