# Incremental snapshot presentation reconciliation

Full snapshots (including legacy packets without flags) and multiple removals examine old units in original dictionary order. One removal looks up that ID directly. An incremental packet with an empty `gone` list cannot remove a previous ID, so it skips the disappearance scan. All paths still reconcile remembered buildings against current sight.

## Empty incremental packets

If the changed-row index and removal list are both empty, reuse the unit table. A changed row, append, removal or full snapshot still builds a fresh table. Stable-ID replay pruning and local art probes detach before editing. The animation clock tracks the frame pair independently of table identity, including a replacement at the same tick. Fog, effects, selection, panel updates and resource changes still run on every packet.

The `empty delta batch` comparison uses the real consecutive empty packets at the start of each trace, indexed by `intake.gd` before timing. Both arms use the current disappearance logic. Only the control unconditionally copies the table. The harness compares ordered presentation state, counts copied entries, alternates run order, warms up four times and samples 24 batches per arm.

Headless Godot 4.8 stable, Node 24.24.0, base `e23d05b4bb7e0d395237f03f5ac9d5c3ad604ba4`. Times are **µs per batch, p50 / p95**, from one paired run.

| Map / seats | Packets | Entries copied before → after | Rows before | Rows after | Receive before | Receive after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 184 / 2 | 6 | 204 → 0 | 29 / 36 | 13.5 / 18 | 556 / 864 | 529 / 1292 |
| 224 / 4 | 5 | 180 → 0 | 25.5 / 164 | 11 / 15 | 590.5 / 2023 | 453.5 / 1313 |
| 448 / 12 | 3 | 6741 → 0 | 861 / 1033 | 11 / 14 | 1495 / 1893 | 541 / 1143 |

Small-map receive p95 rose in this sample and fell in a second run (930 → 749 µs). The second Colossal sample measured 1510 / 2928 → 512 / 1327 µs for receive. Only state parity and eliminated copies are assertions. These measurements cover native packet handling with fixture visuals and exclude rendering, simulation and launcher performance.

Run `godot --headless --audio-driver Dummy --script tools/motion_test.gd` for shared-table step timing, buffered frames, same-tick replies and rewind.

## Disappearance scan and shared fixture

Reuse the shared local generated bridge fixture and headless native Godot 4.8 / Node 22.17.0 gate:

    node tools/minimap_resource_gate.mjs

The fixture opts into the same incremental rows and unchanged-fog protocol used by the local desktop. It captures the initial real generated civilian snapshot and its first eight actual incremental packets. Small: 2 seats, 30 workers, 34 initial rows, changed-row counts `0,0,0,0,0,0,15,14`; Colossal: 12 seats, 2,000 workers, 2,247 initial rows, changed-row counts `0,0,0,147,313,466,633,629`. All eight have no disappeared IDs; some append new rows.

The native harness drives real `main.receive` and forces the old previous-unit scan only in its prior-path comparison. Both paths execute the same methods; alternating warmed batches include row merge, current fog/remembered processing, panel data, motion/selection and other existing packet overhead. It checks exact ordered unit, remembered, owner, resource, selection, motion and visual removal records on both paths, including full and legacy packets, nonempty gone, hidden/revealed remembered-building cleanup with no removals, same-tick reappearance/ownership, God view entry/exit and full or incremental replay correction. The previous-unit stage and full receive wall-clock measurements are descriptive native CPU measurements, not FPS, GPU, public networking, or simulation time.

Actual paired native run on the pinned 4.8 / Node 22.17 fixture: full eight-packet previous-unit scan visits **273** Small IDs and **17,979** Colossal IDs (later packets append real rows); new path visits zero. The first two paired runs measured Colossal disappearance+memory stage medians 1.962/2.052 ms before and 0.034/0.034 ms after for the eight packets; actual full receive medians 8.087/7.574 ms before vs 5.964/6.366 ms after. Small stage medians 46/45 µs before vs 18/19 µs after; total receive 609/572 µs before vs 572/507 µs after. Native host CPU scheduling is variable, so exact removed checks and behavior parity are the primary proof. No timing pass/fail threshold.
