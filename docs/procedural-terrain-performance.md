# Faster procedural World terrain fill

Follow-up to the fixed geographic initialization improvement. For each new nonblank procedural World, compute the map scale, seed variation, Willow Marsh rotation constants and transformed desert pond centers once. The original per-point query remains available to all other callers. Prepared values are scoped to one synchronous fill, never stored on a World or reused between matches.

City aprons retain the exact original maximum-height rule. A tile whose current height is already at least 17, or whose best possible contribution from a base (upper bounded by its larger coordinate distance with a conservative floating-point margin) is below the current height, cannot be raised by that base. Skip only that redundant `hypot` call. Every retained calculation and original iteration order is unchanged.

Pinned Node 22.17, source baseline #659's exact geographic-only candidate, 6 alternating measured actual World constructor pairs after 2 warmups. Full encoded World bytes matched for every sample. CPU ms p50/p95, only constructor work, not frame time or whole startup:

| Procedural opener (12 seats, Colossal) | Prior | New |
| --- | ---: | ---: |
| Sapphire Coast (0) | 450.13 / 532.52 | 380.92 / 435.87 |
| Map 3 | 459.60 / 561.75 | 383.24 / 415.91 |
| Desert Oasis (4) | 518.68 / 626.35 | 415.02 / 493.78 |
| Dune Sea (5) | 491.83 / 638.95 | 352.51 / 399.78 |
| Islands (6) | 530.06 / 549.65 | 437.38 / 470.37 |
| Heartland (11) | 480.52 / 532.88 | 308.76 / 353.86 |
| River Valley (12) | 513.97 / 711.60 | 431.87 / 479.85 |
| Alpine Pass (13) | 548.82 / 600.21 | 444.07 / 593.57 |
| Willow Marsh (14) | 445.93 / 471.90 | 299.55 / 481.46 |

Small 2-seat control: Sapphire Coast CPU p50 31.89→40.06 ms (wall 25.65→21.39 ms); Desert Oasis 41.71→29.27 ms. Shared host scheduling and GC vary; strongest consistent benefit in the large procedural fixtures, small/tails mixed.

Run the independent raw-height parity and optional exact old/new World comparisons:

```sh
CIVS=none node tools/procedural_terrain_performance.mjs
CIVS=none node tools/procedural_terrain_performance.mjs --baseline-engine=/path/to/659/engine
CIVS=none node tools/procedural_terrain_performance.mjs --baseline-engine=/path/to/659/engine --benchmark
```

Raw unrounded `terrainAt` values must be bit-identical across every tested cell; full actual World bytes and decoded graphs checked against baseline for 2, 4 and 12 seats on every procedural map. No rule, worker load, terrain asset, map composition or room token changes. Full current Windows and mixed-peer gates still required.
