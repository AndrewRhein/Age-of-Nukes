# Combined safe generic civilian transport integration

Exact latest separate core candidate #374 `2ca172fd1630a647cd0104fd5174fbded3ff55c8` (tree
`a8426f5c1a259f44067318f1e68af740967c7038`, actual main parent de57)
plus two already measured independently verified transport candidates:

- #398 fog explored/light byte merge `d39b9661a487826052fffeb6167cc68182b2a4e3` (exact helper blob
  `030fbde44d68b2e8471825b8669b3ff367d64414`), actual proof
  [52783488030](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52783488030).
- #407 simple civilian worker delta row text reuse `72698d173ae30d2acef8670c29519334ed2ec10c` (exact
  helper blob `33589133777449718cb39050144523497c477e92`), actual proof
  [52786653627](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52786653627).

Both exact safe source hunks are independently disjoint in latest core
bridge. Preserve all newer core gameplay, private field/status/hero
metadata, report fields, visibility decisions, shade and output ordering.
Only the generic explored/light merge and internal delta serialization
loop are replaced by the exact prior pure helpers. The inverse of both
hunks and imports equals the exact core bridge byte for byte. No game
rule, simulation, AI, targeting, display/model, native HUD or protocol
alteration.

Both existing focused tests are preserved with test-only source inverse
awareness of the other independent transport helper. The fog test
extracts only the exact fogFrame function before the newer core's
following helper. No test assertion or payload parity relaxed.
Run from candidate with exact independent unchanged #374 checkout:

    CIVS=none node tools/fog_transport_test.mjs /path/to/exact-core374
    CIVS=none node --expose-gc tools/civilian_row_cache_test.mjs /path/to/exact-core374
    CIVS=none node tools/scenario_v5_peer_gate.mjs

Both old/new actual peaceful local TCP comparisons, exhaustive byte/state
fallbacks, private queue/rally, Watch/owner, God, legacy/reuse/full reset,
civilian orders, correction, stable/active/start/small/all-change and
bounded signature memory use exact current core as baseline. Existing
actual local V5 civilian peer saved replay regression complements them.
Re-measure both operations on the same pinned Node22.17.0 host; earlier
independent metrics do not establish this integration's performance.
Core180 gate, broader native package, release and publication remain
separate and untouched. No checklist completion or main merge.
