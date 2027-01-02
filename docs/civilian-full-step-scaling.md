# Whole-tick civilian stress comparison (read-only)

Individual CPU microbenchmarks do not establish FPS or even total simulation speed, so this harness measures full `World.step()` on staged peaceful ordinary game Worlds using the exact PC279 engine and the exact #679 combined backend. Each sample runs an independent process to keep transient global navigation state separate. No renderer, UI, online networking, combat orders, assets, or gameplay changes are involved.

The setup deliberately places civilian workers in districts near ordinary legal depots and resource nodes, with half starting with their unchanged normal carried load. Use the actual ordinary worker orders, actual 100 World steps and actual resource credits. Stock increase is checked. All sample initial and resulting encoded World bytes and decoded full graphs match; the first same-process comparison was not accepted, so process isolation is a requirement. It is a staged stress workload, not an ordinary unmodified match or an FPS benchmark.

```sh
CIVS=none node tools/civilian_tick_batch_probe.mjs /path/to/pc279/engine
CIVS=none node tools/civilian_tick_batch_probe.mjs /path/to/pc279/engine --repeat12
```

Pinned Node 22.17, three alternating measured independent pairs per case after one warmup, each measured run split into ten 10-tick batches. On the shared cloud host with other AI work also active, CPU ms/tick p50 / p95:

| Seats / workers | PC279 | #679 | Net resource credits in 100 ticks |
| --- | ---: | ---: | ---: |
| 4 / 200 | 7.72 / 34.28 | 7.49 / 27.98 | 1,260 |
| 4 / 2,000 | 35.73 / 120.67 | 33.85 / 113.10 | 12,250 |
| 12 / 2,000 | 23.61 / 114.24 | 27.88 / 118.87 | 12,180 |

Results are mixed; do not claim an overall improvement from this sample. Exact state parity and actual resource receipts are the robust finding. The 12-seat regression deserves replication on a quiet host. A separate single CPU-profiled exact 12-seat pair (filtered to `World.step` descendants) sampled 2.805 → 2.642 s; highest remaining sampled candidate self time was generic `steer` 380 ms, `moveTo` 343, `work` 270, `neighbors` 257. This is observational attribution, not a total speed or guaranteed FPS claim.

A separate six-pair 12-seat repeat with one warmup aggregates each entire run before taking quantiles rather than treating correlated 10-tick slices as independent. Exact initial/final bytes in every pair and the same 12,180 net credits. CPU mean-per-tick p50/p95 33.866/42.313 → 33.406/39.936 ms; wall 23.998/31.918 → 23.131/25.659. This did not reproduce the earlier 12-seat chunk-median regression, but the measured aggregate median gain is small, noisy and not a broad FPS claim.

Before optimizing further, compare exact ordered civilian movement, collision and actual saved graph on separate fresh Worlds. No changes to unit movement behavior, carry loads, economic rules or gameplay to obtain better timings.
