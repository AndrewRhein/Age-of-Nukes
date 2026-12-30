# Civilian burst CPU benchmark

This developer-only probe provides a reproducible, correctness-gated baseline
for two measured civilian work bursts. It does **not** modify game code,
rules, art, protocol, launcher behavior, or any playtest checklist. It does
not measure combat, networking, GPU FPS, or a complete simulation/frame tick.
It is a manual developer benchmark, not an automatic timing gate.

## Invocation

Use the same pinned Node 22.17.0 toolchain, built-in civilizations only, and
the same host for paired comparisons:

    CIVS=none node tools/civilian_burst_benchmark.mjs

The default runs four generated timber crews with 50, 250, and 500 workers
per seat, followed by the 2,000-worker/80-depot adjacent-unload and routed
cargo waves. Each workload has 4 warmup pairs and 12 measured pairs. When no
baseline engine directory is supplied, both sides are independent Worlds
from the same engine: a deterministic correctness control, not an
improvement comparison.

To time only one workload, or to reproduce the earlier sample sizes:

    CIVS=none node tools/civilian_burst_benchmark.mjs --only=reassign --warmup=2 --samples=5
    CIVS=none node tools/civilian_burst_benchmark.mjs --only=cargo --warmup=6 --samples=24

To compare against a separate checkout of the **same game rules**, with an
unaltered baseline engine directory:

    CIVS=none node tools/civilian_burst_benchmark.mjs --baseline-engine=/path/to/unchanged-checkout/engine --warmup=6 --samples=24

Use the ordinary Node CPU profiler if investigating actual bottlenecks:

    CIVS=none node --cpu-prof --cpu-prof-dir=/tmp tools/civilian_burst_benchmark.mjs --only=reassign
    CIVS=none node --cpu-prof --cpu-prof-dir=/tmp tools/civilian_burst_benchmark.mjs --only=cargo

Filter profiler samples to actual reassign or cargo timed operations:
fixture generation and full graph comparisons are deliberately outside the
time sample. The whole script profile includes substantial test-only save
serialization and deep equality work, which is **not** evidence that game
save performance needs improvement.

## What is measured

**Resource reassignment:** use the real generated 448-tile map, seed 301,
four distinct built-in seats, and deliberately stage one depleted timber
anchor per crew with other nearby resources. Invoke the existing
Economy.resumeGather for each of 200, 1,000 or 2,000 staged civilians.
This is a worst-case simultaneous job resumption fixture, not a normal
opening or actual typical tick. Some staged positions are inaccessible;
report how many workers actually reassigned. Fresh deterministic Worlds
are used for each sample. An ordered assignment digest matching the earlier
audit shape is included, plus a stricter worker-state digest.

**Cargo dispatch:** reuse the established arrangement from
tools/city_haul_benchmark.mjs without altering that benchmark: four
civilian districts of 500 workers and 20 mine depots each. The actual
World.work method either unloads a full carried load at its adjacent depot
or begins its ordinary civilian delivery route. Include unchanged owning
array, replacement and same-tick append cases. The actual delivery sums,
destination IDs, paths and full saved World graph must match. The script
does not advance normal match ticks or issue any combat orders.

Recorded work is isolated CPU time from process.cpuUsage and elapsed
performance.now wall time. Setup, digesting, full World save/deserialize,
and comparison happen outside those timed calls. Baseline/current order
alternates each sample. Reports give p50, p95 (nearest rank), and maximum,
along with paired CPU-time ratios. No timing threshold is asserted. Exact
ordered result and saved World graph equality are mandatory before a
comparison is accepted. A game-rules change between checkouts can legitimately
fail parity; do not weaken the checks to claim a speed improvement.

## Earlier observed source baseline (not current-branch results)

These descriptive measurements were actually made on
48e5825fbb5e218dd4848e8b8afe924e59366592 using Node 22.17.0 on a shared cloud
CPU. They are not claims for the newer
5bfe826c789d6fd22543590ea2fefa6f3559331a base of this benchmark-only draft,
nor for actual Windows gameplay. Prior fixture p95 was not recorded;
maxima are reported where measured. The newer exact draft must be run
before reporting a newer baseline or paired improvement.

| Earlier workload | Actual workers | CPU median (ms) | CPU maximum (ms) |
| --- | ---: | ---: | ---: |
| Staged reassignment | 200 | 5.703 | 21.915 |
| Staged reassignment | 1,000 | 62.150 | 85.451 |
| Staged reassignment | 2,000 | 125.975 | 307.741 |
| Existing adjacent unload (same-engine pair) | 2,000 | 7.756–8.1315 | not recorded |
| Existing routed cargo dispatch (same-engine pair) | 2,000 | 29.226–29.8125 | not recorded |

Earlier reassignment outputs were deterministic over all five warmed
repetitions for each size. Actual reassigned counts were 76, 476 and 1,243.
Earlier ordered assignment SHA256 values:

- 200: b721874ed1dca47585e125ecf10229fff4592d6d81cf69f57cfa45e677b8bf8f
- 1,000: 13423d422c98b3763d0dc00cd9e1ae35109a3142b767bb47367b72cec6655dfe
- 2,000: 3372379180c75031504343c39df6da686c88313654fe1632a5b8009a2669e033

The earlier sampled CPU profile restricted to actual reassignment showed
repeated claim tally and ranking work, including claimsFor (15.7% sampled),
patch (4.6%), and access (3.8%). The cargo wave profile restricted to actual
work showed haul (19.8% sampled), estimate (15.7%), and shared region lookup
(10.4%). These are priorities for future investigation, not a proposed
change to the game's economy or route behavior.

For any later optimization, require identical civilian assigned sources,
jobs, precise cargo/debits/stock, destination/path order and complete saved
World graph, as well as ordinary staggered depletion, multiple seeds and
seat counts, save/clone/replay, and actual game-level acceptance. Report the
measured paired p50/p95 and limitations. Do not extrapolate to frame rate or
battle capacity.
