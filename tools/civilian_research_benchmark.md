# Civilian AI research budget probe

Run `node tools/civilian_research_benchmark.mjs` with Node 22.17.0. The script prepares identical, generated peaceful maps with a staged civilian midgame: 36 workers per seat from legal ordinary exits, completed houses/flats and collection camps placed only on legal footprints, real reachable resource nodes, and the same constrained stock per seat. This *is not an ordinary opening or a claim about competitive play*. It measures actual accepted civilian research queue purchases and completion over 1,200 game ticks (120 game seconds). `--poor` starts with lower reserves; `--ticks=N` changes the horizon.

To reproduce the baseline, use the parent commit `9ccabf285cc34c36c4e70fe272fce315de7a7485` with the same benchmark script copied into `tools/`, same Node version and nation pack. The paired probe varied seat count, seed and difficulty; every match was peaceful and all-bot.

| Scenario | Baseline accepted purchases | Candidate | Baseline completed | Candidate |
|---|---:|---:|---:|---:|
| 2 seats, seed 151, normal | 0 | 1 | 0 | 0 |
| 4 seats, seed 81, hard | 1 | 1 | 0 | 1 |
| 12 seats, seed 198, normal | 6 | 8 | 4 | 7 |
| Total | 7 | 10 | 4 | 8 |

All six runs recorded zero known-invalid reserved facilities at AI decision samples and zero repeated accepted purchases of the same civilian study by a seat. Active reserve-decision counts rose from 840 to 1,033, as expected for a more deliberate savings policy; this is not a blanket efficiency or win-rate claim. A short 440-tick constrained probe, before a full ordinary worker harvesting cycle, produced zero purchases in both versions. No tactical or combat behavior is assessed here.

The package regression separately covers actual legal/paid research, idle facility and prereq guards, goal stability, starvation bounds (60-second stall, 120-second continuous maximum, 10-second budget-free window, 30-second per-goal backoff), 2/4/12-seat peaceful AI pulses, save/clone/late command replay, and actual Standard Watch playback. Staged mode-guard probes on the online, scripted city and established Conquest scope produced byte-for-byte matching civilian decisions/stock/queues against the baseline.
