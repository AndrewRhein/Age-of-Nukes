# Hard Conquest: restore bounded Oil surplus cash recovery

A narrow fictional game-economy fix from #569/#571/#572. The civilian
`m.want` array has only three raw-resource demand entries; the otherwise
explicit Oil surplus threshold in the existing market planner takes
`Math.max(NaN, ...)` for its fourth entry and never qualifies. Do not
globally extend the demand array or relax the ordinary shared price limit.
Instead, after **all existing ordinary transaction priorities** have
already had their chance, an ordinary Hard Conquest bot with Money <600
and a completed owned market may sell one ordinary Oil lot on the
existing return path when there is no acceptable spare resource.
The remaining Oil must be at least max(1500, existing Oil hold), and
the live mid price must exceed the planner's existing .55× base floor.
Use the same actual ordinary market command, quote, civilization proceeds,
shared price movement and 100-unit lot. Record a cooldown timestamp only
after successful real sale; no further exception for 80 ticks. No new
money, no free goods, no worker carry-load changes, no new market subsidy.
Normal, Standard, authored, God and exceptional room rules remain
unchanged. Needs coordinated multiplayer versioning for the actual
decision change; this draft changes no room token or publication.

## Reason for the correction

Read-only actual market entry/return audit on exact prior main
`14a93d11`, Caribbean8 Colossal seed731 3600 ticks: 1154 actual market
pulses with undefined fourth demand floor, 1045 observed existing return
points with at least 1500 remaining Oil after one normal lot, 20 with
low cash and protected reserve, adequate ordinary shared price, and
completed owned eligible market. Zero actual Oil sales. Exact independent
no-observer final game digest
`7971c655c8643210236555640957c21d90b1d18d019f2da2529af7891cca0de0`.
Actual Coast end seats additionally held Oil 3280/2483 with cash 317/204.
An initial per-pulse one-lot experiment generated 24 real Oil sales on
Coast2, including 20-tick repeat intervals. That variant was rejected
in favor of a bounded cooldown; the current proposal never alters
existing higher-priority buy or sale selection.

## Exact current-main game observations

Pinned Node 22.17; exact parent `d265bfdc49e52ec07bf8ca17744ef0092e3c3667`.
Run actual ordinary Watch Worlds without augmented starting resources.
Baseline is the exact parent engine; copy the standalone benchmark to
both checkouts. Args map index, seats, seed, size index, ticks, level;
Hard=2, Normal=1. A test budget is not a full match, human win-rate,
renderer or FPS claim.

```sh
CIVS=none node tools/conquest_energy_market_benchmark.mjs 0 2 41 0 3600 2
CIVS=none node tools/conquest_energy_market_benchmark.mjs 0 2 654 0 3600 2
CIVS=none node tools/conquest_energy_market_benchmark.mjs 6 4 77 1 2400 2
CIVS=none node tools/conquest_energy_market_benchmark.mjs 11 4 91 1 3600 2
CIVS=none node tools/conquest_energy_market_benchmark.mjs 15 8 731 5 3600 2
CIVS=none node tools/conquest_energy_market_benchmark.mjs 13 12 321 2 1200 2
CIVS=none node tools/conquest_energy_market_benchmark.mjs 0 2 43 0 1800 1
```

| Map | End workers | End pop | Money <600 seat-ticks | F/T/S stock <50 seat-ticks | Actual new Oil sales / Money |
|---|---|---|---|---|---|
| Coast 41 (2) |159→160|392→405|1727→1678|280/883/326→391/664/375|21 / 2990|
| Coast 654 (2) |117→124|263→289|1335→1325|408/332/615→121/159/702|16 / 2376|
| Islands 77 (4) |168→168|660→660|227→120|20/95/60→20/81/60|4 / 682|
| Heartland 91 (4) |178→187|428→452|1640→801|1790/480/3310→1517/267/3438|12 / 1895|
| Caribbean 731 (8) |424→424|1272→1272|301→0|4012/1664/5579 unchanged|3 / 578|
| Alpine 321 (12) |300→300|1376→1376|0→0|0/0/0 unchanged|0|
| Normal Coast 43 (2) |57→57|263→263|0→0|0/0/0 unchanged|0|

Across all seven paired runs (85,200 live seat-ticks), actual 56 sales
returned 8521 Money, post-sale Oil never below 1500, actual repeated
sale on a given seat was never less than 80 ticks later. Cash-low ticks
5230→3924 (−25.0%), end workers 1403→1420, end population 4654→4717.
Total paid/completed town centers 30/19 unchanged, per-case cap-full
unchanged. Direct worker unloading Food/Timber/Steel
22471.75/8825.875/16752.5 → 22474.25/8703.375/16557.5.
Real net raw-resource inflow (worker deliveries + actual paid buy lots
minus actual sold lots, not including starting balances or all spending)
30971.75/8325.875/33852.5 → 31974.25/9203.375/33957.5.
Resource stock<50 combined 19854→19050 (−4.0%); component counts
6510/3454/9890 → 6061/2835/10154. **Steel shortage increased by 264
seat-ticks (0.31 percentage points of all observed seat-ticks)** and
Coast41 Food shortage increased 111, Steel 49. Coast654 Steel shortage
increased 87, Heartland Steel shortage increased 128; Heartland net
Steel inflow declined 32.5. These minor resource tradeoffs are disclosed,
not optimized away; cash recovery is the actual claim, not universally
stronger AI. Caribbean unchanged ordinary deliveries/shortages/worker
production and 3 reserve-safe sales solely recovered cash.

Exact current Coast41 and Islands baseline/candidate full JSON each
matched their corresponding prior-main run byte-for-byte. Normal and
Alpine baseline/candidate current exact reports were byte-identical.

### Full benchmark output SHA256 (one JSON line)

| Test | Baseline | Candidate |
|---|---|---|
| Coast41 |ff11ca00fd0dd57ef0717f6cd2ad41314dc8bc850dfa26112113ea505916141c|b4c7fd6a669c6ef0e184477158bab771c0a41c699867a64c36150655d1b2f437|
| Coast654 |5c6cbde1a179408c6f103bbf056a95ffb74a58103268b96e8edffa6f1ecaa821|2b7b871f132a38bcc9c7629023b1b23caae79fcc125ac0d56210be9f834c8fcb|
| Islands77 |1b5a3739f71de73340814ec99eaad18fa0237ad36d4e2f61a6cfde13f553fc52|472aeda9bb241ef0ddab6df11875a88e2564af9f50566ecb4033e593adf30799|
| Heartland91 |db44848ecf2c2f452bd4a6b56889858816041265f2ff79242c15ce945abfd508|ed102035abe6786a7794548798a46fcb8a50213354c3e0219c8af7b9f6d538ef|
| Caribbean731 |7f58d20991a8c1598da66919731db80331996d2620e59b0eece35ff28e8debce|010daa82ecb46ca050e98930b64881d9833b7d3eee23d69084b34600423c5147|
| Alpine321 |d86024d888bc51d5d41d00ab1d9f332e262750e6b7eda39ac4ada0db78730b5d|same|
| Normal43 |fd2e6b354e1f227c2c9c7ccce4dd77da99ae9a447b551f026cda341ab626a0e0|same|

## Focused checks

```sh
CIVS=none node tools/conquest_energy_surplus_test.mjs /path/to/frozen/d265bfdc/engine
CIVS=none node tools/market_test.mjs
CIVS=none node tools/market_restock_test.mjs
CIVS=none node tools/ai_civilian_market_shortfall_test.mjs
```

All passed on the exact current-main engine plus the scoped source
change. Controlled 2/4/12 actual legal completed market placements;
real 100-lot quote/proceeds and shared price movement, reserve boundary,
successful-sale cooldown including saved/clone continuation of exact
stock/cash/price/payment/record/random state, ordinary prior transaction
sequence. Full frozen serialized decision controls: Normal, Standard,
authored, human, God, alternate victory, insufficient energy, cash
threshold, held energy reserve, low price, incomplete market and
cooldown. New persistent runner entry is focused and bounded, not the
long standalone benchmark. Full native Windows release and integrated
protocol decision pending root, no publication in this draft.
