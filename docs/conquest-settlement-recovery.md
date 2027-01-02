# Recover funded civilian settlement opportunities in Hard Conquest

This is a narrow ordinary-game expansion exception, not a broad AI difficulty,
unit, or resource rebalance. The original first/second settlement workforce,
town count, development age, funds gate, resource ranking, map ownership tests
and ordinary paid builder command remain. When temporary builder unavailability
would invalidate a hard-Conquest survey, wait rather than permanently
blacklisting the anchor. If the original legal lot is unreachable to all
existing builders or no lot exists, a funded town may search the original
cluster and at most two distinct alternatives ranked by the **existing**
civilian survey. Each additional search uses at most 40 candidate lots, the
ordinary site predicate and at least one available empty, unqueued builder's
actual connectivity, and avoids rival lots. The existing reserved purchase
budget plus an additional Food 80, Timber 140, Steel 90 and Money 100 cushion
must remain after the actual quoted town center purchase. It issues at most
one normal paid building command. No new resource node knowledge, workers,
carry loads, prices or hidden subsidies. Alternate search RNG is isolated:
ordinary initial survey draws remain, lookahead does not advance the shared
dice, and unsuccessful lookahead retains the old blacklist.

The exception is scoped to living, ordinary hard Conquest bots; ordinary
Normal/Standard, authored and special modes keep their existing behavior.
This is intentionally a behavior change requiring coordinated multiplayer
versioning and actual release verification; this draft does not change the
room token or publish.

## Focused exact verification

```sh
CIVS=none node tools/conquest_settlement_reach_test.mjs /path/to/frozen/engine
CIVS=none node tools/ai_civilian_expansion_defer_test.mjs
CIVS=none node tools/conquest_ai_benchmark_test.mjs
```

Pinned Node 22.17; all three commands passed on exact current main 14a93d11
plus the four scoped files, including frozen engine controls and existing
normal-world test coverage. Actual legal game Worlds. Controlled channel fixtures
exercise 2/4/12 seats, an inaccessible original nearest lot and a reachable
same-anchor lot, a blocked region with a second viable cluster, fully blocked
alternatives (original RNG and blacklist), thin reserves, unavailable hands,
actual normal paid receipt, reachable workers, exact saved and cloned World
continuation, and complete prior serialized state through Normal, Standard,
authored, existing-reserve and unsuccessful controls. The controlled
settlements are not broad playthrough performance claims.

## Actual paired normal-world observations

Initially frozen PC279 e23d05b4; exact current main 14a93d11 independently
repeated Caribbean baseline/recovered and Coast recovered byte-identically.
Current main Normal Coast 2/1800 seed43 baseline/recovered also byte-identical.
Legal ordinary Hard Conquest Watch, no augmented starting
resources or gameplay inputs. Metrics are fixed-tick observations of the actual
game, with actual pay receipts and current unit counts—not a win rate, fully
completed matches or FPS. Completion times sampled every 20 ticks.

```sh
CIVS=none node tools/conquest_settlement_benchmark.mjs 15 8 731 5 3600 2
CIVS=none node tools/conquest_settlement_benchmark.mjs 0 2 41 0 3600 2
CIVS=none node tools/conquest_settlement_benchmark.mjs 6 4 77 1 2400 2
CIVS=none node tools/conquest_settlement_benchmark.mjs 17 4 732 5 2400 2
CIVS=none node tools/conquest_settlement_benchmark.mjs 13 12 321 2 1200 2
```

| Map / seats / ticks | Paid / complete centers | End workers | End population | Food, Timber, Steel delivered | Food, Timber, Steel stock <50 seat-ticks |
|---|---|---|---|---|---|
| Caribbean 8 / 3600 baseline | 9 / 8 | 424 | 1272 | 9214, 3621, 8188 | 4012, 1664, 5579 |
| Caribbean 8 / 3600 recovered | 9 / 8 | 437 | 1281 | 9270, 3756, 7820 | 3494, 2812, 4993 |
| Coast 2 / 3600 original-search control | 2 / 2 | 159 | 392 | 2985, 1128, 1782 | 280, 883, 326 |
| Islands 4 / 2400 both | 4 / 4 | 168 | 660 | 1808, 730, 1835 | 20, 95, 60 |
| Gaul 4 / 2400 both | 5 / 3 | 169 | 535 | 2008, 682, 1330 | 51, 40, 170 |
| Alpine 12 / 1200 both | 6 / 0 | 300 | 1376 | 1172, 682, 438 | 0, 0, 0 |

Specifically on Caribbean, one bot previously discarded an anchor twice,
paid its first center at tick 1520 and completed it by 2460. The bounded
alternative paid at 1120 and completed by 2060, allowing earlier ordinary
worker recruitment. Aggregate end workers rose 3.1%; **completed center
count is unchanged at 3600**, and total recorded F/T/S delivery fell
about 0.8%. Timber-short seat-ticks rose 1148 (3.99 percentage points of
28,800 seat-ticks); Food and Steel-short ticks fell 518 and 586, so the
combined shortage count rose only 44 (0.4%). Cap-full ticks rose 4139 to
4916. This is a concrete earlier settlement opportunity with a disclosed
economic tradeoff, not a general improvement to all resources. The version
that allowed fallback searching to advance the shared RNG had only 414
workers and 7 completed centers and was rejected. The previously tested
blanket earlier 20-worker threshold also regressed Coast economic
performance (159 to 123 workers; see #573 exact receipt), so the
ordinary 26-worker threshold remains unchanged.

No worker-load reduction, art change, new game-unit production preference
or real-world advice. Full native Windows package and agreed multiplayer
protocol integration remain separate.
