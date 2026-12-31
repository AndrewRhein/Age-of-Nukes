# Civilian worker nearest-boundary memo

The existing deterministic route and path reuse stay unchanged. The only product call-site change is for an ordinary worker in the existing region-boundary fallback; every other unit and call continues to use the original nearest function. The memo is an external WeakMap keyed by the already-built immutable region map; an exact finite geometry/owner/region/layout key and fixed 256-entry cap per map preserve original answers. Invalid/nonstandard input follows the original function. A layout change replaces the map, and clone/decode/replay get distinct maps; no memo state enters the World/save format. No A* or movement-route memo, protocol, art or rules change.

Reproducible developer-only differential (actual generated peaceful river maps, 2/12 seats, 30/2,000 workers, ordinary move/gather plus staged carried loads, real finite harvest and civilian home blockage). Supply the exact independent unchanged source in a sibling checkout; do not substitute unrelated source:

```
CIVS=none node tools/civilian_worker_nearest_test.mjs . /path/to/exact-d905-baseline
```

The gate compares independent processes' full deserialized World graphs, ordered cyclic/alias/Map/Set/typed traversal, ordinary route/movement/nearest results, and actual original saved checkpoint resume plus later civilian actions against uninterrupted original graphs. Raw V8 byte differences are explicitly reported and not confused with graph differences. The actual product pure function is also paired against the unchanged nearest calculation using captured query inputs, unique input and saturated cap stress, exact hit and invalidation instrumentation on copied real region maps, fallback behavior, and noisy global memory observations. Timing is descriptive isolated CPU, never a flaky threshold or complete tick/FPS claim.

Pre-change audit [actual baseline](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52810884735) and [QA-only probe](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52811798968) verified exact graphs and showed repeated region-boundary queries as the opportunity, not complete A* inputs. The source-frozen product candidate's actual differential proof is pending until its targeted QA completes; neither release nor checklist completion is implied.
