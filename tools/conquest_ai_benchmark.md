# Conquest AI: economy and production baseline (#575)

Read-only development benchmark for the fictional RTS. Initial exact game source: merged PC212 main `076d1c496f8982141b6301084449fa6b3fb798bd`, tree `b0055f24414d83f11c9797812db82f60e26ad5a5`. The benchmark has no engine edits, commands of its own, privileged extra stock, forced jobs, target intelligence, or game-policy changes. It uses the normal local Watch + Conquest mode, seeded map/opening, standard resources and legal population options, with all ordinary bots; difficulty flags are precisely the client's Peaceful (0), Normal (1), Hard (2). The measured comparison is domestic game economy only, not real-world military advice or a competitive win-rate study.

## Running

From repository root, with standard pinned Node and built-in civs:

```sh
CIVS=none node tools/conquest_ai_benchmark_test.mjs
CIVS=none node tools/conquest_ai_benchmark.mjs --repeat > conquest-baseline.jsonl
CIVS=none node tools/conquest_ai_benchmark.mjs --case islands --level 2 --ticks 1200 --sample 200 --repeat --control
CIVS=none node tools/conquest_ai_benchmark.mjs --case coast --level 2 --pop 2000 --seed 666 --ticks 1200
```

The small test is in the desktop gate; the opt-in longer benchmark is **not** run by default during publication. Each case is a JSON line; wall timings are stderr only (not FPS, not simulation inputs or digest fields). Use supported population values from the game, levels 0–2, 10–12,000 ticks, sample between 10 and 12,000, maximum 240 sample intervals. Default suite pairs the same map, seed, civs and cap for each difficulty. For future performance comparisons, split cases and use the same tick budget on both versions. A later-stage report is emitted only if a game actually reaches the sampled tick; a still-running match is censored at the budget, not a loss or a claimed win.

| Case | Map / seats | Seed | Cap | Simulated budget |
|---|---|---:|---:|---:|
| coast | Sapphire Coast / 2 | 41 | 500 | 3600 ticks, 6 min |
| heartland | Heartland / 2 | 151 | 500 | 7200 ticks, 12 min |
| islands | Islands / 4 | 77 | 300 | 3600 ticks, 6 min |
| alpine | Alpine Pass / 12 | 321 | 200 | 1800 ticks, 3 min |

Default samples every 300 ticks (30 simulated seconds). Use tick 0, the initial 60 s / 120 s, and later exact reached samples to compare early growth, intermediate capacity and extended progress. Conquest itself begins industrial, not at the lower Standard-mode opening; the benchmark does not force an era. Limited-duration windows and finite roster caps do not prove long-match performance at maximum population.

## Metric contract

- **Actual pay receipts:** the observer delegates unchanged to the real World.pay and records stock differences for successful purchases in broad construction, research, worker, other civilian production and other game production bins. Each receipt is checked against the legal purchase quote and normal expense-record difference; failed pays may not deduct resources. This is gross observed normal pay-path activity, not all other expense paths (market, bridge special charges, cancellations); the ordinary game net expense record and actual market transaction counter are separate. A command with no observed normal pay path is **not necessarily a refusal**.
- **Worker deliveries:** add the actual post-step cleared-and-written game-minute unload ring slot for each live-at-start seat; not estimated collection and not rolling sums. Separate credited gross income and completed freight returns are the existing game results recorder. Stocks are measured only after actual simulation ticks.
- **Pressure / utilization:** exact living seat ticks with any given stock below 50, full population and own policy hold deficit; the fixed 50 threshold is descriptive, not a universal economy target. Worker idle/blocked assignment, observed resource switches, completed qualifying city sites, queue entries, completed producer idle/government idle, queue-at-completion and broad composition are sampled observations. Idle producers may be intentionally idle and do not all need purchases. Resources carried or queued never become fictitious stock. Coarser sampling changes sampled ratios, not exact receipt totals, endpoint or semantic digest.
- **Decision evidence and result:** observe existing own-player hold, civilian study key and grouped notes without inventing a planner explanation. The `refusalNotes.other` bin includes informational messages; neither it nor unobserved-pay counts alone diagnose refusals. Exact normal World win/remaining seat status and elapsed ticks are recorded, not a tactical recommendation.
- **Determinism:** `--repeat` asserts two independently seeded whole reports are equal; `--control` asserts the same semantic SHA-256 from normal World with every benchmark hook absent. The short regression also performs a real save/reload at tick 300, compares the final full report, and verifies sample-frequency independence. SHA covers deterministic seeded/ownership/actor, legal queue, own economic and result state plus terrain arrays; opaque hash only, never raw opponent positions. It is a semantic checksum of those fields, not byte-identical V8 wrapper serialization or a promise to cover every renderer/cache field.

## Actual repeated baseline results

9 cases completed so far; remaining extended cases are in progress; no conclusions attributed to unrun cases.

Each row pairs equal seeds/settings with the other indicated difficulty. Counts are across seats; peak column sums individual lifetime peaks (not a simultaneous total). Low-stock and full-cap percentages use exact live-seat ticks; idle is sampled. F/T/S workers are actual gross unloads. All values are fictional game counters.

| Case / difficulty | Actual ticks | End workers | Sum pop peaks | Worker F/T/S | Low F/T/S % | Idle gov % | Idle producers % | Cap full % | Failed pays | Remaining / winner |
|---|---:|---:|---:|---|---|---:|---:|---:|---:|---|
| coast Peaceful | 3600 | 115 | 381 | 2582.5/1302.5/1500 | 0.0/4.9/3.8 | 38.9 | 69.8 | 14.0 | 0 | 2 / not ended |
| coast Normal | 3600 | 105 | 346 | 2635/1245/1475 | 2.7/5.0/5.7 | 41.7 | 69.3 | 14.0 | 0 | 2 / not ended |
| coast Hard | 3600 | 158 | 390 | 3110/1077.5/1757.5 | 2.9/11.3/10.1 | 11.1 | 64.0 | 5.9 | 0 | 2 / not ended |
| heartland Peaceful | 7200 | 116 | 754 | 9165/5227.5/7422.5 | 0.3/20.6/15.6 | 76.8 | 73.0 | 12.2 | 0 | 2 / not ended |
| heartland Normal | 7200 | 116 | 507 | 9195/4885/6897.5 | 1.6/4.7/24.6 | 76.8 | 75.4 | 10.4 | 0 | 2 / not ended |
| islands Normal | 1200 | 99 | 459 | 367.5/227.5/122.5 | 0.0/0.0/0.0 | 25.0 | 53.0 | 17.0 | 0 | 4 / not ended |
| islands Hard | 1200 | 99 | 459 | 385/227.5/105 | 0.0/0.0/0.0 | 25.0 | 53.7 | 22.0 | 0 | 4 / not ended |
| alpine Normal | 1200 | 265 | 1351 | 1172.5/805/367.5 | 0.0/0.0/0.3 | 31.0 | 55.1 | 27.9 | 0 | 12 / not ended |
| alpine Hard | 1200 | 300 | 1376 | 1172.5/682.5/437.5 | 0.0/0.0/0.0 | 26.2 | 55.4 | 18.1 | 0 | 12 / not ended |

| Case / difficulty | Actual ticks | Final stock F/T/S/Oil/Money | Paid worker orders | Modern seats | Sampled idle / blocked worker % | Sampled resource switch % | Digest prefix |
|---|---:|---|---:|---:|---|---:|---|
| coast Peaceful | 3600 | 818.5/385.5/121/4518/684 | 111 | 2 | 0.0/0.0 | 4.1 | f156561cf42a29d4 |
| coast Normal | 3600 | 375/175/163/4820/645 | 108 | 2 | 0.0/0.0 | 5.4 | 921e41f578e77e76 |
| coast Hard | 3600 | 163/56.5/129.5/5741/709 | 155 | 2 | 0.6/0.0 | 3.2 | 8fc7ae1f0d7acd56 |
| heartland Peaceful | 7200 | 555/408.5/458.5/12086/3521 | 100 | 2 | 0.1/0.0 | 3.6 | c0b1e03981388882 |
| heartland Normal | 7200 | 823/853/143.5/12498/3499 | 100 | 2 | 0.0/0.0 | 4.8 | cbcfb07133e92d41 |
| islands Normal | 1200 | 8096.5/6555.5/2449.5/6366/15776 | 71 | 0 | 0.2/0.0 | 1.6 | 518489fa0219f1b8 |
| islands Hard | 1200 | 7643/6375.5/2658/6622/15883 | 75 | 0 | 0.2/0.0 | 1.6 | 553b7aae561664e5 |
| alpine Normal | 1200 | 26479.5/28896/12041.5/20291/41093 | 180 | 0 | 0.2/0.0 | 1.9 | b52527426b940dc1 |
| alpine Hard | 1200 | 24825.5/26628.5/11737.5/21157/41324 | 228 | 0 | 0.1/0.0 | 2.0 | 500ec3b875571b52 |

Wall runtimes (two independent Worlds each, local cloud Node 24.24.0, elapsed wall not FPS):

- coast Peaceful 3600 ticks; 49897 ms wall (repeat)
- coast Normal 3600 ticks; 44602 ms wall (repeat)
- coast Hard 3600 ticks; 52371 ms wall (repeat)
- heartland Peaceful 7200 ticks; 165838 ms wall (repeat)
- heartland Normal 7200 ticks; 181295 ms wall (repeat)
- islands Normal 1200 ticks; 18726 ms wall (repeat)
- islands Hard 1200 ticks; 26525 ms wall (repeat)
- alpine Normal 1200 ticks; 84833 ms wall (repeat)
- alpine Hard 1200 ticks; 73387 ms wall (repeat)


## Measured next-task ranking (checkpoint)

1. **#570, civilian resource mix/reachable reassignment.** On Coast at 3600 ticks Hard has 158 workers vs Normal 105, but actual Timber unloads 1077.5 vs 1245, Timber low-stock pressure 11.3% vs 5.0% and Steel low-stock 10.1% vs 5.7% of live-seat ticks (all currencies fictional). On Alpine at 1200 ticks Hard has 300 vs 265 workers yet Timber unloads 682.5 vs 805. Hard has 35 additional workers, but timber receipts are lower; large early opening stock means no actual shortage yet on that short map. Islands at 1200 ticks has 99 workers on both levels and equal Timber unloads 227.5. Read-only source audit in `engine/city.mjs` confirms the existing bounded alternate-resource / connected-component transfer path excludes Conquest; its legacy fallback can return after the first unavailable worker/site while other eligible work remains. This is a plausible testable reason, not proven causation. Next candidate: narrowly scoped civil-job reallocation for Hard Conquest, preserve loaded/queued/ongoing labor, use the existing legal reachable work-site checks, compare paid receipts, shortage, sample retask/churn and CPU against all unchanged controls. No product changes in this draft.
2. **#579, housing/production capacity (map-sensitive).** Islands' early full-pop live pressure is 22.0% Hard vs 17.0% Normal, despite no observed low-50 stock or rejected pay, while Coast/Alpine full-cap pressure is lower on Hard than Normal. Inspect legal completed/pending housing and affordable queue opportunities before making a change; no justification for across-the-board capacity inflation. Idle production percentages are descriptive, not proof that every idle producer should be used.
3. **#571, reserve discipline and #573 opening growth: defer behind #570.** No observed failed normal-pay calls in these completed paired windows. This does not prove reserves never block an order before it reaches pay. Hard government-idle observations are lower on Coast (11.1% vs 41.7%) and Alpine (26.2% vs 31.0%), and both profiles already grew workers from the normal opening. Improving the resource assignment of these existing workers has stronger evidence than indiscriminate queue expansion or repeated-payment changes. No broader competitive win-rate or tactical conclusions from these windows; further extended trials continue.

These interim results identify the next controlled civilian experiment, not a guarantee that the proposed change will improve all maps. Do not change hidden visibility, game costs, art, roster, or lower-difficulty behavior.
