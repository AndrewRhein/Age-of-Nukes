# Combined civilian performance candidate (isolated draft)

Source parents are the exact independently tested, safe civilian
optimizations based on the same verified actual main:

- Main/baseline: `88ba438327df648f58b1fb0012dfd6a609b2d52c`
- Claim buckets [#361](https://github.com/AndrewRhein/Age-of-Nukes/pull/361):
  `46e0eef6dde64834d9b1cf49c1d7d158e708f3c5`, measured large burst result and small/quiet controls in
  [run 52776427446](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52776427446).
- Cargo heuristic [#370](https://github.com/AndrewRhein/Age-of-Nukes/pull/370):
  `12f358f2492a5ea7f466388a6cc85d6af6aa9b0b`, independent measured parity and civilian cargo tests.

The only overlapping product file is `engine/economy.mjs`. Cargo's exact
unchanged-from-source block is before the claim-bucket/pick/reassign code;
both diffs apply independently. It preserves the original scalar cargo
heuristic/route/debit behavior and the original claim/source/rank
behavior. No shared derived data, serialized field, protocol or scenario
rule, local gameplay feature, model/visual or blast change. Existing
source test gates and the one unchecked optimization backlog link carry
through. Do not publish or merge until combined verification, clean
independent cargo gate, and the separate release/native gates pass.

## Exact combined node-only proof (same frozen baseline)

Use pinned Node 22.17.0, built-in civilizations, same host paired runs.
From this candidate, independently checkout exact baseline above.

    CIVS=none node tools/civilian_claim_buckets_test.mjs /path/to/baseline/engine
    CIVS=none node tools/cargo_estimate_memo_test.mjs /path/to/baseline/engine
    CIVS=none node tools/civilian_burst_benchmark.mjs --only=reassign --baseline-engine=/path/to/baseline/engine --warmup=6 --samples=24
    CIVS=none node tools/civilian_burst_benchmark.mjs --only=cargo --baseline-engine=/path/to/baseline/engine --warmup=6 --samples=24
    CIVS=none AON_HAUL_SMALL=1 node tools/city_haul_benchmark.mjs /path/to/baseline/engine
    CIVS=none node tools/civilians_test.mjs
    CIVS=none node tools/civilian_depots_test.mjs

The independent focused 2/4/12-seat tests and paired benchmark tool require
exact ordered civilian outcomes and complete saved World graphs. Run the
quiet 1/8-query regression controls used by the previous isolated proof
as well, with their exact script and source baseline. Dense and small
cargo fixture measurements, host and p50/p95 must be recorded separately;
do not infer a combined speedup from the original independent measurements.
No FPS, weapon behavior, full simulation capacity or native release claim.
