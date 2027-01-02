# Conquest civilian growth audit (diagnostic only)

Part of #569, with targeted screens for #570 (existing timber hauling),
#574 (natural-food quota) and #579 (paid housing). Unlike the aggregate
healthy-wait/study observer in #686, these scripts look for specific
remaining ordinary, affordable construction opportunities. They do not
change any game AI behavior, costs, worker carry loads, or release gates.
A sample is a snapshot after a game tick, not an actual planner invocation;
it does not prove that all intermediate ticks are free of mistakes.

Run on exact current main `14a93d11b0107ba45c05fcddac473a699da84a53`
(Node 22.17, CIVS=none), ordinary Hard Conquest Watch. No augmented
starting resources. Each CLI takes map index, seats, seed, size index,
ticks, audit flag (1 = samples; 0 = no sampling control). It records
paid decisions and serialized final World digest. Instrumented pay wrapper
is removed before final encoding. No renderer, win rate or timing claim.

## Timber and housing

```sh
CIVS=none node tools/conquest_civilian_growth_audit.mjs 15 8 731 5 3600 1
CIVS=none node tools/conquest_civilian_growth_audit.mjs 15 8 731 5 3600 0
CIVS=none node tools/conquest_civilian_growth_audit.mjs 0 2 41 0 3600 1
CIVS=none node tools/conquest_civilian_growth_audit.mjs 6 4 77 1 2400 1
CIVS=none node tools/conquest_civilian_growth_audit.mjs 13 12 321 2 1200 1
```

The timber screen uses the existing depotDemand helper on actual assigned
workers, live stock and accessibility, then observes original pending
depot, crew-based count and close-tree gates. Funded means the actual
lumberyard quote with remaining Timber at least the greater of the
existing hold and 35 Timber.
It does not quote new building lots or claim an eventual paid site.
The housing screen samples live cap below the AI's intentional limit,
checks actual paid Home/Apartment plans and any reachable living worker,
and whether a builder explicitly targets one of those sites. It is
conservative: other queued construction can provide coverage.

| Map / seats / ticks | Seat samples | Timber <50 | Funded low-timber | Samples with demand anchors | Funded depot gate misses | Cap bound below limit | Paid housing | Unreachable / unstaffed paid housing |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Caribbean 8 / 3600 |288|19|67|0|0|42|41|0 / 0|
| Coast 2 / 3600 |72|9|29|0|0|4|3|0 / 0|
| Islands 4 / 2400 |96|2|21|0|0|27|27|0 / 0|
| Alpine 12 / 1200 |144|0|0|0|0|23|21|0 / 0|
| Caribbean 8 / 3600, #684 |288|32|64|3|0|51|50|0 / 0|

The #684 exact isolated candidate `1cf8b88a` had two existing paid
lumberyard pending samples and one otherwise gated but reserve-unaffordable
demand sample. Both Caribbean simulations bought 13 actual lumberyards.
Baseline houses/apartments 15/37; candidate 22/32. There is no evidence
here for extra depot thresholds or duplicated emergency housing. Earlier
quick house threshold experiments (#579) produced mixed economics and
remain rejected. #684 is a narrow earlier settlement change with observed
timber scarcity tradeoff; this observer neither hides nor resolves it.

## Natural food and farm quota

```sh
CIVS=none node tools/conquest_food_quota_audit.mjs 0 2 41 0 3600 1
CIVS=none node tools/conquest_food_quota_audit.mjs 0 2 41 0 3600 0
CIVS=none node tools/conquest_food_quota_audit.mjs 6 4 77 1 2400 1
CIVS=none node tools/conquest_food_quota_audit.mjs 6 4 77 1 2400 0
```

This screen starts with existing relative Food scarcity and a 1.2-worker
deficit. It checks free fields, then existing berry-count suppression.
A conservative viability check discounts depleted or unreachable raw
natural nodes, using existing worker capacity without changing it and
requiring a reserve-safe real field quote plus 40 Timber. This only
counts potential opportunities, not actual legal building lots.

| Map | Samples | Food work deficit | Existing field | Berry quota suppressions | Reachable/remaining-stock deficit corrections | Funded |
|---|---:|---:|---:|---:|---:|---:|
| Coast |72|6|2|4|0|0|
| Islands |96|7|0|7|0|0|

No missed viable field opportunity observed. Existing finite farm room
option remains Standard-only; Conquest rules are unchanged. No new
production, auto-renewal, worker allocation or resource changes proposed.

## Remote settlement plot placement

The existing plot helper excludes food drop sites more than 60 tiles
from the initial town. A separate read-only screen checks whether a
completed legal town center actually exceeds that distance, then checks
its existing crew, economic food deficit and reserve.

```sh
CIVS=none node tools/conquest_remote_food_audit.mjs 0 2 41 0 3600 1
CIVS=none node tools/conquest_remote_food_audit.mjs 6 4 77 1 2400 1
```

Coast and Islands observed 28 and 14 completed additional-town
samples respectively, none beyond 60 tiles. Both exact final state
digests match the earlier independent controls. This does not exclude
late geographic-map cases; it provides no basis for a global plot change.

## Verification

Exact serialized final World digests:

- Caribbean baseline: `7971c655c8643210236555640957c21d90b1d18d019f2da2529af7891cca0de0`.
- Coast: `ba0b3d9ed475182b207c6d893132f35f216175484263636cf31ae4d593f34230`.
- Islands: `41045a5a92036ac28c0a894f9fe89e55982e8f48c6a6f459ae270cfeca8cb8f4`.
- Alpine: `32d50535ddfa8ef57422aea4eab753df24f506519728bb6038ceb791af14a5cf`.
- Caribbean #684: `6d69cc1f2acf8d203a9aa3ffa012f3807222828b16b1beb8643f787dedb7100f`.

The exact current-main Caribbean growth observer and no-audit control
matched final digest and every payment event; Coast and Islands natural
food audit and no-audit matched both, and the independent housing/timber
observer on each of those cases matched the same final digest. The Alpine 12-seat no-audit also matched the exact digest and every
paid event. The #684 no-audit control also matched exact final digest and every paid event.

No release-runner registration or multiplayer protocol change. Standalone
observational scripts only; #570/#574/#579 stay open for future evidence.
