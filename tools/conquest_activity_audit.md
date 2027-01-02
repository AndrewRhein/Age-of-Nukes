# Conquest activity and civilian economy diagnostic

This is a development observer, not a new AI policy or release gate. It runs the normal local all-computer Conquest Watch World with the built-in civilizations, regular prices, stock, fog and game rules. No extra resources, commands, changes to game behavior, or custom pack or external service dependency are required. The profile records only aggregate existing fictional opponent activity states and ordinary own civilian economic receipts. It does not inspect or export targeting, destinations, weapon behavior, routes, or individual task details; its opaque digest cross-checks the observed World footprint.

## Reproduce

From the exact checkout under review:

```sh
CIVS=none node tools/conquest_activity_audit.mjs --case coast --level 2 --ticks 1800 --repeat --control
CIVS=none node tools/conquest_activity_audit.mjs --case coast --level 2 --control
CIVS=none node tools/conquest_activity_audit.mjs --case heartland --level 2
CIVS=none node tools/conquest_activity_audit.mjs --case coast-alt --level 2 --ticks 7200
```

Run without a case for the six-case ordinary/geographic suite and both Normal and Hard difficulties. `--repeat` checks complete independently observed reports for equality; `--control` compares the same World footprint with all observation hooks absent. These multiply runtime; 8- and 12-seat cases can be expensive. Read JSONL stdout, not wall-clock time, for game-state comparison. No FPS or human win-rate claim is made.

Metrics:

- `paidWorkers`, `paidCivilianConstruction`, `paidCivilianOther`, `paid` study counts and `civilianPaidStock` see exact ordinary successful payments; failed civilian pay may not deduct supplies. `workers`, `sites`, `workerDelivered`, `below50Ticks` and `capFullTicks` separate workforce/civilian expansion, genuine raw deliveries and per-live-seat shortages.
- `activeObjectivePulses` and `activeAbstractTaskPulses` observe the existing boolean objective/task states at actual scheduled AI decisions; they can overlap. They do not count every game action or mark objective success (in particular maritime modes use other states). `inactiveClockNotDuePulses` and `inactiveClockDuePulses` mean both observed states are absent and the existing generic clock is or is not due. They do **not** prove a legal game action is being skipped.
- `researchResidualPulses` screens for already affordable own civilian productivity studies in a ready site **after** a normal AI turn; this is not a claim that all original decision gates were satisfied before the action, or that research would be a better immediate use of supplies.
- `healthyWait` isolates natural inactive-clock-not-due windows with no held urgent project, Money at least 50, Food/Timber/Steel at the actual AI desire threshold, eight completed-capacity spaces, and the existing broad readiness constraint. Strict also requires meeting the actual planned workforce; relaxed allows at least 80% with a queued worker. It reports persistent runs, remaining clock time, and a later abstract activity transition within 40 ticks of a healthy wait when the original clock is actually due. These are conservative screening conditions, not permission to bypass any other existing readiness gate.

## Exact baseline and rejected experiments

Initial observations pinned PC279 main `e23d05b4bb7e0d395237f03f5ac9d5c3ad604ba4`. Direct comparison with `14a93d11b0107ba45c05fcddac473a699da84a53` (client/economy performance integration) found only one engine source changed, `engine/economy.mjs`, at exact blob `12f20075eb66d53115f97c49d77167aae1a91cd5`. The independently repeated and observer-free 120-tick Coast Hard report matched across both sources, digest `4c9914cb1ee6a9394ea39665e20ccce925e3d0781ad1437416d4d5bf6d85a65d`. A separate 1,800-tick newer-engine audit passed complete independent repeat and observer-free control with three actual paid study receipts, digest `d3acc181c7cdbf3081a8d55f38f9b1b9e9625ddeefca6957ac27de080e4a6ed4` (also matched the earlier PC279 observer). The complete 3,600-tick Coast Hard World observer-free control on the newer engine also matched PC279's digest `5882ace1efd78b2f9d4637fc4a4337e67707d989ba5cd56e836fe27ddd27cca7`, including 159 workers, 79 completed economy sites, 155 normal paid worker purchases, 63 paid economy builds, eight civilian studies, total direct worker deliveries of 2,985 Food / 1,127.5 Timber / 1,782.5 Steel.

Matched PC279 observations (ordinary local Watch, same seed/map and rules each difficulty pair; no extra game resources). Objective and task state pulses are separate and may overlap.

| Case / ticks | Level | End workers | Completed economy sites | Paid workers / civilian builds / studies | Objective / task pulses | Inactive clock due / not due |
|---|---|---:|---:|---:|---:|---:|
| Coast 2 seats / 3,600 | Hard | 159 | 79 | 155 / 63 / 8 | 124 / 0 | 0 / 236 |
| Coast 2 seats / 3,600 | Normal | 107 | 68 | 108 / 48 / 8 | 88 / 10 | 7 / 265 |
| Islands 4 seats / 3,600 | Hard | 279 | 166 | 262 / 121 / 16 | 0 / 0 | 290 / 430 |
| Islands 4 seats / 3,600 | Normal | 228 | 163 | 208 / 119 / 13 | 0 / 0 | 78 / 642 |
| Gaul 8 seats / 3,600 | Hard | 355 | 288 | 356 / 208 / 20 | 481 / 243 | 96 / 787 |
| Gaul 8 seats / 3,600 | Normal | 410 | 286 | 394 / 214 / 20 | 132 / 181 | 152 / 1,023 |
| Alpine 12 seats / 3,000 | Hard | 455 | 357 | 434 / 248 / 30 | 418 / 165 | 110 / 1,162 |
| Alpine 12 seats / 3,000 | Normal | 583 | 353 | 537 / 239 / 31 | 113 / 196 | 13 / 1,523 |

The Hard setting already produces greater aggregate objective activity in the three observed land-mode cases, but the Gaul and Alpine Hard economic outcomes have fewer workers (13.4% and 22.0%, respectively) than their matched Normal baselines. All twelve Alpine seats survived; Hard/Normal opaque digests are `69eb77eb0725b7662d2c3439b9a798a0332aacbb952a1c99fc29beb3ca95c074` and `2ba8f75fdfc0890a62eeb0844d106a17b0c36a3e6698dcc8c82ffdb5a1c7374d`. Zero observed objective/task pulses on Islands are not proof of absent maritime activity.

Two disposable-only earlier initial generic activity-clock experiments were rejected, not shipped: on Coast 41 the stronger variant moved the first observed abstract activities earlier but reduced end workers from 159 to 138 and paid studies from 8 to 5. Even the milder land-only variant with the original readiness and later cooldown preserved reduced workers to 143, civilian sites to 76 and Steel receipts from 1,782.5 to 1,217.5 (down 31.7%); below-50 Steel exposure rose from 326 to 1,220 of 7,200 live seat-ticks. On independent Coast 654 the milder variant raised workers 117 to 128 but reduced aggregate objective-state pulses 151 to 120, paid studies 9 to 6 and Steel receipts 1,427.5 to 1,300. No failed normal civilian payments occurred. This is not a robust aggression-plus-expansion improvement, so neither variant is in this branch.

On the current matching Coast Hard baseline there were 236 inactive clock-not-due pulses but **zero** strict or relaxed healthy-wait pulses in either seat. Six residual affordable civilian study screens lasted at most 60 ticks. These observations do not justify shortening the generic clock or bypassing the existing macro investment safeguards.

Extended natural current-source observations did not support a conditional early clock change either:

| Actual Hard case | End workers / completed economy sites | Strict / relaxed healthy-wait pulses | Residual civilian study screens | World digest |
|---|---:|---:|---:|---|
| Coast 41, 3,600 | 159 / 79 | 0 / 0 | 6 | `5882ace1efd78b2f9d4637fc4a4337e67707d989ba5cd56e836fe27ddd27cca7` |
| Heartland 151, 7,200 | 168 / 152 | 0 / 0 | 2 | `52ad75f31fb4fa3ca7e8a4b247e73eee52fdbe54d37ded15f7c005b2bef36e6f` |
| Coast 654, 7,200 | 155 / 115 | 0 / 0 | 4 | `74908198494e993b42b7df510bb2bd7166a9766f05d6b91d085b964790269eba` |

All six seat-runs remained alive for a total of 36,000 live seat-ticks. This limited natural sample supplies no healthy inactive-clock-not-due window and no evidence of a sustained lost civilian study purchase. Do not turn a controlled fixture or an aggregate activity count into a claim of robust game AI growth.
