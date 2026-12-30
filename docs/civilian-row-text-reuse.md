# Simple civilian worker delta row text reuse

Generic bridge delta encoding only. No gameplay, vision, ownership,
AI, display, roster or nonworker behavior change. On the existing
internal literal row arrays only, keep original JSON text in the
existing transient `told` Map. An eligible >=512-row snapshot may retain
an immutable simple-worker primitive/empty-array signature after two
identical serialized texts. Exactly equal next row reuses text;
changed or nonplain/complex/special value uses original stringify and
drops or avoids a signature. No live row/array reference is retained.
At most 4,096 current worker signatures of up to 64 slots. Other row
kinds and small packets stay text-only.

A cleared or zero-signature previous Map uses the original
stringify-before-ID path. It promotes only after text equality, and
stores a derived count only on the current Map when signatures exist.
Existing insertion order, gone order, full detection, correction and
terrain/changes Map.clear remain unchanged. No serialization of this
cache or protocol/state changes.

## Actual read-only evidence and QA candidates

Exact earlier current source `c0706d83aa10740b5d8bf12770419c937783e893`:
[actual current row profile 52784427433](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52784427433/job/163381360835)
established 1000 of 1124 visible normal rows and 2000 of 2247 Watch rows
simple worker shapes in peaceful initial packets; active normal retained
834–1000 stable simple workers, actual active Watch 1534–2000 (sampling
stopped before any noncivil row). Current delta encoding measurable.

The [first QA-only probe 52785073638](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52785073638/job/163383581528)
showed stable/active gains but ~7–9% median overhead on synthetic all
rows changing. This motivated the zero-signature original-path refinement.

[Refined QA-only exact current paired probe 52785517736](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52785517736/job/163385104291),
AMD EPYC 7763, Node 22.17.0, 10 warmups +48 pairs, exact wire/text order
and special/nested/owner/gone/correction parity:

| Earlier actual/controlled fixture | Baseline p50/p95 CPU ms | Refined QA p50/p95 CPU ms |
| --- | ---: | ---: |
| Small stable | .0155 / .0666 | .0154 / .0796 |
| Normal stable | 1.0667 / 1.0891 | .5230 / .6128 |
| Normal active | 1.0052 / 1.2552 | .7025 / .8566 |
| Normal startup | 1.0070 / 1.8317 | 1.0715 / 1.1157 |
| Normal all changed | 1.0493 / 1.1990 | 1.0840 / 1.2492 |
| Watch stable | 2.0786 / 2.2443 | 1.0329 / 1.1669 |
| Watch active | 2.0521 / 2.3180 | 1.5323 / 1.8247 |
| Watch startup | 1.9760 / 2.5563 | 1.9772 / 2.5090 |
| Watch all changed | 2.2529 / 3.0255 | 2.2971 / 2.9556 |

Stable 1000/2000 records ×37 scalar slots; after all-change zero.
Approximate candidate retained heap delta .595/1.244MB total vs noisy
baseline .245/-.08MB; structural cap is precise, heap observation isn't.
These are isolated transport CPU timings, not FPS/full match ticks.

## Actual latest source product proof

Target base `de57e3185e5bedd2b79b50eafeeda23d603752bf` (report function byte-identical to c070); exact
old bridge source must equal candidate source after the single import
and old row loop are reversed. No product timing claim until latest
actual paired run:

    CIVS=none node --expose-gc tools/civilian_row_cache_test.mjs /path/to/exact-de57-checkout
    CIVS=none node tools/scenario_v5_peer_gate.mjs

The actual test requires identical old/new raw TCP snapshots in peaceful
local normal/Watch, owner follow, actual worker assignment/queue/Stop,
God entry/exit, legacy/reuse and full-reset cases; exact ordered packet
strings and retained Map text in stable/active/start/small/all-change
and special/nonplain/alias/correction cases; bounded signatures and
approximate memory. Existing actual civilian V5 local peer saved/rejoin
replay is an additional regression. Private release/native/package
verification is separate.
