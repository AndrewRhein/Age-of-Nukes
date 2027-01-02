# Ordinary civilian score scan profile

Exact baseline: PC291 product `871057aab0e1951fba5d38008679a32dc49851f6`, engine tree `0a157fd54820e1d98b3844f2818c54b653d2a6a9`. Pinned Node 22.17.0. The only runtime change is an ordinary-worker branch after all original validity/stranded checks. The original service values (town-center district, resource annex, university charter/archive) are necessarily zero on a worker because their own kind guards reject it. No change to price, population, carried loads, score privacy, map state, other entities or protocol.

Actual game World objects and complete encoded World graph remained byte-identical before/after reporting; exact prior and candidate per-seat standings and per-row credit values. The persistent test separately retains the full original scalar formula and covers living/dead/building-state, surviving/stranded/wrong-owner outer links, stale building-service fields on workers, and actual eligible service building investments.

Two alternating independent process runs, 20 measured samples each. CPU milliseconds per full standings scan (not FPS, not whole-match CPU):

| Actual workers (seats), total rows | Pass 1 p50 prior → current | Pass 2 p50 prior → current | Pass 1 p95 | Pass 2 p95 |
|---|---:|---:|---:|---:|
| 200 (4), 288 | .0335 → .0236 | .0469 → .0293 | .0377 → .0317 | .0530 → .0336 |
| 2,000 (4), 2,088 | .2272 → .1387 | .5844 → .3307 | .2519 → .1598 | .6554 → .3686 |
| 2,000 (12), 2,264 | .2549 → .1735 | .2716 → .1667 | .2899 → .1961 | .4552 → .2714 |
| 6,000 (12), 6,264 | .7015 → .4430 | 1.0093 → .6346 | .7749 → .5261 | 1.0891 → .7110 |

Scoped median reduction about 29%–43%, absolute benefit at the largest fixture .26–.37 ms per complete scan. Descriptive measurements, not a timing gate. Separate exact prior/current real localhost bridge proof: 43 decoded packet witnesses (small normal 8, Colossal normal 8, Colossal Watch 10, legacy 7, ordinary God 10); all actual JSON bytes identical; private queue/rally boundaries and fog bytes unchanged.

Reproduce focused deterministic test with `CIVS=none node tools/civilian_worker_score_test.mjs`. Optional profile: `CIVS=none node tools/civilian_worker_score_profile.mjs /path/to/exact-baseline/engine`. Actual bridge regression: `CIVS=none node tools/fog_transport_test.mjs /path/to/exact-baseline`.
