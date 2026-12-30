# Derived civilian source-claim index (draft verification)

Do not merge, publish, or advertise a timing improvement until the exact
unchanged `88ba438327df648f58b1fb0012dfd6a609b2d52c` engine comparison and
native package gates pass. This optimization has no new match setting,
persistent entity field, protocol value, scenario version, visual, economy
rule, combat/weapon changes, or timing threshold.

## Why this change

In the earlier measured generated 448-tile staged civilian resource
exhaustion wave, the same claim accounting scanned every owned row once
per reassign. Retain the exact row-major resource candidate order,
existing strict score/tie rule, original patch and original live
availability/access checks. A disposable, tick-local source-membership
index is keyed by the actual owned array. It indexes every source-bearing
row; overwriting the source passes through a single setter at the actual
seven existing statement locations. Same-tick appended rows enter on the
next lookup; a new or shortened array or a new tick rebuilds. The weak
array key does not retain rows removed from a replaced array.

Count only a queried candidate source, live-filtering seat, worker kind,
positive health, task, source and excluded worker exactly as before.
Integer counts are never persisted, shared across requests or guessed.
The candidate's nonnegative claim penalty cannot make a geometric lower
bound equal to or worse than the current best win a strict comparison;
avoid such queries. All other group assignment claims and actual
movement, cargo, queued orders and source eligibility remain unchanged.

This is not an asymptotic cure for a single huge concentrated patch. A
bucket can still contain many workers. The performance result and any
further optimization must be decided by paired measured data, not by
assuming the cache is beneficial.

## Required runs (same exact game rules and pinned Node 22.17.0)

From this candidate checkout, with an independent unmodified checkout
of the parent exact main above:

    CIVS=none node tools/civilian_claim_buckets_test.mjs /path/to/unchanged/engine
    CIVS=none node tools/civilian_burst_benchmark.mjs --only=reassign --baseline-engine=/path/to/unchanged/engine --warmup=6 --samples=24
    CIVS=none node tools/civilian_burst_benchmark.mjs --only=cargo --baseline-engine=/path/to/unchanged/engine --warmup=6 --samples=24
    CIVS=none node tools/civilians_test.mjs

The focused differential gate compares decoded key order, ordered
collections, exact values and alias topology through actual civilian
orders/resumptions, simultaneous/staggered exhaustion, one concentrated
patch, live task/seat/hp fixture states, same-tick append and replacement,
Stop, queued orders, carried cargo, old saved World, clone and civilian
command replay over 2/4/12-seat fixtures. It compares actual canonical
authored V1–V5 documents, previews and civilian assignment graphs; it
does not replace the existing scenario TCP/native test suites.

The separate benchmark is the unchanged correctness-gated script from
benchmark-only #348. Output 200/1000/2000 staged worker p50/p95 CPU and
wall time, ordered worker digests and full serialized World graph
parity. Record actual host/version, paired statistics, and limitations.
Never extrapolate isolated synthetic work into game frame rate or live
battle capacity. Cargo is a regression control, not an optimization in
this patch. Keep the ordinary civilian regression suite and existing
private desktop/native acceptance for the combined release.

Status: source-only draft; no paired runtime comparison or native
package verification as of initial checkpoint. The cloud read-only /
offline environment blocked executing the candidate. No performance
claim is made here. The open measured optimization backlog is #357.
