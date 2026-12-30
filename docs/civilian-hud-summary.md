# Civilian HUD summary: skip impossible installation lookups

One product line in `command.gd:update_data`. Every owned row formerly
called `site_installation`; its exact helpers can only return installation
data for a town center, farm, lumber camp or mine. Leave all drawing,
selection, row order, current references, visibility, coalescing, cache
invalidation, worker/resource figures and EconomyNeeds callbacks as they
were. No simulation, persistent state, protocol, weapon or model change.

Initial exact-source independent QA [run 52780507937](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52780507937/job/163367901300)
used current-at-time main `88ba438327df648f58b1fb0012dfd6a609b2d52c`,
pinned Godot 4.8/Node 22.17.0, Intel Xeon 8370C, actual generated local
civilian bridge packets, 8 warmups + 48 pairs of 8/24 rebuilds and an
in-memory one-line source probe. Every ordered summary, live row alias,
needs callback, paid site/legacy/owner case agreed.

| Actual old-source native summary | Baseline p50/p95 µs | Probe p50/p95 µs |
| --- | ---: | ---: |
| 2 seats / no observer | 56.21 / 57.17 | 39.73 / 41.58 |
| 2 seats / needs observer | 110.77 / 112.54 | 92.13 / 94.00 |
| 4 seats / no observer | 36.13 / 37.38 | 26.88 / 28.00 |
| 4 seats / needs observer | 74.81 / 77.88 | 64.13 / 65.13 |
| 12 seats / no observer | 1128.56 / 1151.50 | 929.56 / 951.75 |
| 12 seats / needs observer | 1525.63 / 1555.13 | 1312.38 / 1343.50 |

Colossal had 2,247 actual snapshot rows, 188 owned, 167 owned workers,
all 188 guaranteed empty installation lookups. This is isolated native
CPU summary work, not rendered frames, FPS or a whole match tick.

Product source now targets exact newer main `c0706d83aa10740b5d8bf12770419c937783e893`; its six relevant
HUD methods are byte-identical to 88ba, but other native/bridge code
advanced. Require separate actual current-source parity and profile.

From candidate checkout with pinned native engine and Node:

    CIVS=none AON_QA_DELTA_FIXTURE=1 AON_QA_HUD_SUMMARY=1 node tools/minimap_resource_fixture.mjs /tmp/civilian-hud
    AON_MINIMAP_FIXTURE_DIR=/tmp/civilian-hud AON_HUD_BASELINE_COMMAND=/path/to/exact-c070/command.gd godot --headless --audio-driver Dummy --script tools/civilian_hud_summary_test.gd

The test requires the inverse one-line edit to equal the supplied actual
unchanged command source byte for byte. It exercises actual 2/4/12-seat
packets, full/delta/current owner/seat/replay row replacement, civilian
jobs and queued/carry fields, active/inactive paid installation metadata,
civic-review scope and legacy shorter rows, existing cache invalidation,
current row-reference identity and exact needs observer output. Record
actual current p50/p95 before a release claim; no timing threshold.
