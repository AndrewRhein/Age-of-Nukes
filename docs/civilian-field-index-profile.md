# Ordered ordinary civilian field candidate index

Baseline PC291 product `871057aab0e1951fba5d38008679a32dc49851f6`, engine tree `0a157fd54820e1d98b3844f2818c54b653d2a6a9`; pinned Node 22.17.0. Only runtime change is a bounded same-tick, same-layout static field-kind row index for ordinary World instances with at least 512 owned rows. First four searches scan original owned rows; later calls share ordered field references, scan new appends, invalidate on tick/layout/shrink/replacement. All actual ownership, position, health, stock, construction, current farmer and access checks stay live and in the original order. Custom World subclasses and small lists use the old scan. No capacity or resource rule changes.

Actual game World objects, open-field and ordered worker group search results, issued ordinary farm orders and complete serialized graph matched the exact baseline. Additional live stock/health/owner/build state, append, replacement, tick/layout and subclass controls use the frozen original selection implementation. Field-haul, finite-farm, queued harvest and save/replay controls retain existing worker 17.5/25 load.

CPU milliseconds per full staged same-tick search wave (not frame time or ordinary full gameplay). Each wave performs one query per actual worker. Alternating two independent runs, 12 measured samples each; a third profile invalidates tick before each wave to include cold index construction:

| Workers / seats / fields | Warm run 1 p50 | Warm run 2 p50 | Cold tick p50 |
|---|---:|---:|---:|
| 200 / 4 / 80 | .426 → 1.272 | .562 → .491 | .838 → .958 |
| 2,000 / 4 / 400 | 25.508 → 10.056 | 41.186 → 17.307 | 71.974 → 29.102 |
| 2,000 / 12 / 360 | 25.782 → 8.197 | 37.771 → 12.817 | 64.638 → 23.664 |
| 6,000 / 12 / 900 | 185.489 → 53.723 | 489.947 → 140.024 | 1001.721 → 208.779 |

Small fallback results are mixed and no small-match speed claim is made. Larger repeated-query waves consistently reduce scoped CPU median by roughly 58–79%, and all large p95 measurements improved (e.g. cold 6k 1211.691 → 336.830ms). These are descriptive stress samples, not timing gates or an assertion that such a wave is executed every simulation tick.

Reproduce `CIVS=none node tools/civilian_field_index_test.mjs`; optional exact independent baseline profile `CIVS=none node tools/civilian_field_index_probe.mjs /path/to/exact-baseline/engine [--cold]`.
