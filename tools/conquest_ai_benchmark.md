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

All 16 cases completed: 12 default repeated windows and four additional short repeated comparisons.

Each row pairs equal seeds/settings with the other indicated difficulty. Counts are across seats; peak column sums individual lifetime peaks (not a simultaneous total). Low-stock and full-cap percentages use exact live-seat ticks; idle is sampled. F/T/S workers are actual gross unloads. All values are fictional game counters.

| Case / difficulty | Actual ticks | End workers | Sum pop peaks | Worker F/T/S | Low F/T/S % | Idle gov % | Idle producers % | Cap full % | Failed pays | Remaining / winner |
|---|---:|---:|---:|---|---|---:|---:|---:|---:|---|
| coast Peaceful | 3600 | 115 | 381 | 2582.5/1302.5/1500 | 0.0/4.9/3.8 | 38.9 | 69.8 | 14.0 | 0 | 2 / not ended |
| coast Normal | 3600 | 105 | 346 | 2635/1245/1475 | 2.7/5.0/5.7 | 41.7 | 69.3 | 14.0 | 0 | 2 / not ended |
| coast Hard | 3600 | 158 | 390 | 3110/1077.5/1757.5 | 2.9/11.3/10.1 | 11.1 | 64.0 | 5.9 | 0 | 2 / not ended |
| heartland Peaceful | 7200 | 116 | 754 | 9165/5227.5/7422.5 | 0.3/20.6/15.6 | 76.8 | 73.0 | 12.2 | 0 | 2 / not ended |
| heartland Normal | 7200 | 116 | 507 | 9195/4885/6897.5 | 1.6/4.7/24.6 | 76.8 | 75.4 | 10.4 | 0 | 2 / not ended |
| heartland Hard | 7200 | 168 | 602 | 11894.375/6107.5/9675 | 7.3/34.3/19.8 | 53.0 | 64.2 | 8.3 | 0 | 2 / not ended |
| islands Peaceful | 3600 | 232 | 810 | 4970/2112.5/4112.5 | 1.8/13.9/10.3 | 48.0 | 67.0 | 10.6 | 0 | 4 / not ended |
| islands Normal | 3600 | 230 | 875 | 4635/2180/4327.5 | 12.1/20.7/19.4 | 48.0 | 66.8 | 14.0 | 0 | 4 / not ended |
| islands Hard | 3600 | 267 | 848 | 5137.5/2565/4325 | 14.4/24.6/11.0 | 26.7 | 63.2 | 19.1 | 0 | 4 / not ended |
| alpine Peaceful | 1800 | 375 | 1621 | 2590/1207.5/1575 | 0.0/0.0/0.2 | 25.0 | 62.0 | 18.6 | 0 | 12 / not ended |
| alpine Normal | 1800 | 375 | 1621 | 2590/1207.5/1575 | 0.0/0.0/0.2 | 25.0 | 62.0 | 18.6 | 0 | 12 / not ended |
| alpine Hard | 1800 | 388 | 1601 | 3175/1075/2152.5 | 0.0/0.0/0.0 | 20.0 | 57.7 | 13.9 | 0 | 12 / not ended |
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
| heartland Hard | 7200 | 736.375/250.5/201/10887/603 | 159 | 2 | 0.1/0.0 | 4.7 | 70b2f36f1c1a7a8f |
| islands Peaceful | 3600 | 1960/160.5/692.5/13017/5474 | 207 | 4 | 0.2/0.0 | 5.8 | 781cbd9df4753304 |
| islands Normal | 3600 | 321/127/291.5/11882/5716 | 212 | 4 | 0.1/0.0 | 4.4 | 8eb3f8edc62ed8e6 |
| islands Hard | 3600 | 222.5/205/336/13744/4004 | 256 | 4 | 0.3/0.0 | 3.8 | 3d5f3546754883df |
| alpine Peaceful | 1800 | 13596/16387.5/5432/22438/45732 | 291 | 3 | 0.1/0.0 | 3.1 | 5682298fc8a60923 |
| alpine Normal | 1800 | 13596/16387.5/5388/22395/45732 | 291 | 3 | 0.1/0.0 | 3.1 | 6b0e20c72b318fb4 |
| alpine Hard | 1800 | 8318/13069/3104.5/21573/41366 | 312 | 9 | 0.3/0.0 | 3.4 | 01e8849367c91a11 |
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
- heartland Hard 7200 ticks; 176351 ms wall (repeat)
- islands Peaceful 3600 ticks; 110602 ms wall (repeat)
- islands Normal 3600 ticks; 122917 ms wall (repeat)
- islands Hard 3600 ticks; 113145 ms wall (repeat)
- alpine Peaceful 1800 ticks; 113661 ms wall (repeat)
- alpine Normal 1800 ticks; 132999 ms wall (repeat)
- alpine Hard 1800 ticks; 126115 ms wall (repeat)
- islands Normal 1200 ticks; 18726 ms wall (repeat)
- islands Hard 1200 ticks; 26525 ms wall (repeat)
- alpine Normal 1200 ticks; 84833 ms wall (repeat)
- alpine Hard 1200 ticks; 73387 ms wall (repeat)


## Reached phase samples

Actual Normal/Hard game checkpoints (the final budget is not necessarily the end of a match). All columns aggregate live seat samples at that tick. Timber delivered is cumulative actual unloads, rather than available stock.

| Case / difficulty | Tick | Workers | Timber stock | Cumulative timber unloads | Current pop / cap |
|---|---:|---:|---:|---:|---|
| coast Normal | 600 | 34 | 5380 | 35 | 164 / 204 |
| coast Normal | 1200 | 47 | 2166 | 175 | 223 / 252 |
| coast Normal | 3600 | 105 | 175 | 1245 | 296 / 476 |
| coast Hard | 600 | 34 | 5280 | 35 | 164 / 204 |
| coast Hard | 1200 | 49 | 2236.5 | 192.5 | 217 / 252 |
| coast Hard | 3600 | 158 | 56.5 | 1077.5 | 390 / 492 |
| heartland Normal | 600 | 34 | 6592.5 | 52.5 | 166 / 204 |
| heartland Normal | 1200 | 39 | 2941.5 | 157.5 | 207 / 228 |
| heartland Normal | 7200 | 116 | 853 | 4885 | 507 / 708 |
| heartland Hard | 600 | 34 | 6592.5 | 52.5 | 168 / 204 |
| heartland Hard | 1200 | 43 | 2941.5 | 157.5 | 207 / 228 |
| heartland Hard | 7200 | 168 | 250.5 | 6107.5 | 602 / 756 |
| islands Normal | 600 | 68 | 12168 | 70 | 322 / 408 |
| islands Normal | 1200 | 99 | 6555.5 | 227.5 | 459 / 528 |
| islands Normal | 3600 | 230 | 127 | 2180 | 853 / 1048 |
| islands Hard | 600 | 68 | 11868 | 70 | 326 / 408 |
| islands Hard | 1200 | 99 | 6375.5 | 227.5 | 459 / 528 |
| islands Hard | 3600 | 267 | 205 | 2565 | 828 / 1046 |
| alpine Normal | 600 | 204 | 36741.5 | 227.5 | 1004 / 1272 |
| alpine Normal | 1200 | 265 | 28896 | 805 | 1351 / 1546 |
| alpine Normal | 1800 | 375 | 16387.5 | 1207.5 | 1621 / 1820 |
| alpine Hard | 600 | 204 | 36755 | 175 | 1006 / 1272 |
| alpine Hard | 1200 | 300 | 26628.5 | 682.5 | 1376 / 1546 |
| alpine Hard | 1800 | 388 | 13069 | 1075 | 1583 / 1766 |

## Measured next-task ranking

1. **#579, inspect housing/queue capacity separately first.** Islands Hard is full for 22.0% vs 17.0% Normal in the 1200-tick opening, and 19.1% vs 14.0% in the 3600-tick window. At the opening the gross stock remains above 50 and no normal pay fails; later resource pressure coexists. This merits a capacity-planning audit, not automatic housing inflation. Coast/Heartland/Alpine Hard all have lower full-cap pressure than Normal; any later change needs map-sensitive evidence.
2. **#570, resource pressure persists but assignment mechanism must be validated.** Coast Hard has 50.5% more workers than Normal but 13.5% less actual timber delivered, and low timber for 11.3% vs 5.0% of living ticks. Alpine Hard has 3.5% more final workers yet 11.0% less timber delivered at 1800 ticks. Heartland Hard delivers 25.0% more timber but is below 50 for 34.3% vs 4.7% of live ticks, reinforcing that supply and paid demand must both be considered. The Standard connected-component worker reassignment path excludes Conquest; that is a possible cause, not proof. See controlled experiments separately. Do not enable an aggressive reassignment or assume all workers should gather one resource.
3. **#571, reserve discipline and #573 early growth: defer behind evidence-rich separate audit.** No observed failed normal-pay calls in these completed windows. This does not prove planning prechecks never prevent an order reaching pay. Hard government-idle observations are consistently lower in the full Coast, Heartland, Islands and Alpine windows; both difficulties grow workers from the normal opening. Idle producers may be deliberately idle; broad queue expansion and spending changes are not justified by these observations.
4. **Extended outcomes are still unmeasured.** All 16 games were censored at their tick budget with living seats and no declared winner; longest reached 7200 ticks (12 simulated minutes). No competitive win-rate or highest-population full-match claim; no tactical assessment. Actual high-population smoke at legal cap 2000 was only an opening test. A future benchmark should extend selected cases at larger budgets and more seeds before assessing full game quality.
