# Ordinary civilian worker recount fast path

Baseline exact PC296 product main `f643b27fd5ef1f1ea4a23b1847101f5a030e6d14` / tree `8bbf1503be2bea01059bcd790b95b3630a59c258`; exact engine tree `1c5e4b79b1d56363f52fae39a6628a09a3a0c935`. Pinned Node22.17.0. Only runtime change is a narrow ordinary World worker row in recount, after existing alive/owner/inside processing, with guard for standard non-sonar, non-squad, non-transient roster and ordinary external non-support, non-building worker. Original population addition and exact active/army row order, all other actors, paid queues, roster, resource rules and protocol untouched. Small worlds and custom subclasses retain the old path.

Direct repeat actual World recounts, all complete serialized World bytes and ordered active/army collections exact; mixed dead/inactive/inside/support worker rows and ordinary structures included. First trial before subclass guard and second final exact guard trial, 18 samples each. CPU ms per recount (not full frame):

| Workers / seats | trial 1 p50 | final trial p50 | final p95 |
|---|---:|---:|---:|
| 200 / 4 fallback | .0935→.0746 | .0589→.0536 | .6323→.4202 |
| 2,000 / 4 | .7148→.3398 | .4256→.2015 | .9302→.6775 |
| 2,000 / 12 | .8468→.4468 | .4961→.2146 | 2.5112→1.1185 |
| 6,000 / 12 | 1.1983→.5624 | 1.2461→.5333 | 3.1586→.9077 |

First trial 4-seat 2k p95 regressed 1.9082→2.1025 under concurrent host; final trial all p95 lower. Exact frozen generic recount via custom World fallback also verifies live health/support/inside changes, appended houses, replacement list and complete saved graph. Independent engine processes prove actual legal paid worker queues/orders and complete serialized graph every 4 ticks for 2 seats/100 workers→80 ticks and 4 seats/1,000 workers→40 ticks. A same-process dual-engine paid fixture showed a small-world (fast path disabled) graph difference; independent fresh-process tests with same legal payment fixtures eliminate shared runtime interference and pass exact decoded and byte comparisons.

Independent whole-tick peaceful 100-step probes, exact initial/final serialized worlds and real resource receipts: 4/200 CPU p50 15.878→10.502ms, p95 38.793→39.910; 4/2000 p50 27.258→27.077, p95 146.693→133.157; 12/2000 p50 23.315→23.321, p95 149.735→149.916. Further six independent full-run means for 12/2000 CPU median 40.832→37.877ms, p95 46.594→54.506; wall median 24.191→23.490, p95 33.469→37.305. Mixed whole-tick timing under shared CPU; no global FPS claim.

Reproduce deterministic generic fallback: `CIVS=none node tools/civilian_worker_recount_test.mjs`; direct profile `CIVS=none node tools/civilian_recount_probe.mjs /path/to/exact-baseline/engine`; actual paid fresh-process graph `CIVS=none node tools/civilian_recount_world_probe.mjs /path/to/exact-baseline/engine`. Existing actual whole-step probe: `CIVS=none node tools/civilian_tick_batch_probe.mjs /path/to/exact-baseline/engine --repeat12`. Worker load/carry and population rules unchanged.
