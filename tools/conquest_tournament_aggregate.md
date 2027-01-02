# Distributed Conquest AI tournament result aggregator (test-only)

This is a local, read-only companion to the #719/#721 policy-tournament harness. It does not import the game engine, launch a match, issue a command, fetch a network resource, or modify source. It independently checks six distributed `conquest_tournament_case.mjs` **v1** result JSONs from a fixed matrix. The caller must already have verified the actual workflow, harness checkout and engine provenance and obtained its complete local logs/artifacts. Matching reported hashes does not authenticate logs or recreate serialized game state from a hash.

## Input and execution

Provide a manifest with the exact pinned Node version, expected baseline/candidate engine Git subtree hashes and sorted changed file/blob identities, predeclared mirror case and all-candidate adapter case, and the six local result file paths (relative to the manifest directory or absolute). The adapter case must match the mirror public setup except its id/tick budget, and selects candidate in **every** seat. The six inputs can be raw one-result JSON objects, or complete downloaded job logs containing the wrapper's exact matched `AON_RESULT_START <lane>` and `AON_RESULT_END <lane>` lines around pretty JSON. The parser accepts GitHub ISO timestamp prefixes and SGR display color, rejects duplicate/nested/unclosed/malformed blocks, and never interprets command text. Do not use truncated excerpts.

Example manifest for the fixed #590 fictional game screening matrix (not a held-out study):

```json
{
  "version": 1,
  "node": "v22.17.0",
  "baseTree": "a3b656a22af24c2e9fc5152cef9566632b75f9f0",
  "candidateTree": "0486829b94fdbe15f764da2c75b16ef594987b18",
  "changed": [
    {"file":"warfare.mjs","before":"eecb19887fc6f068260e442ea5cc204e097db818","after":"337b691e3c9cc4985f0445873c1cb44909899a01"}
  ],
  "mapName": "Florida & Caribbean",
  "requireZeroSeaOverlap": true,
  "case": {
    "id":"mirror-caribbean731","seats":8,"map":15,"size":5,"seed":731,"ticks":7200,
    "teams":[0,0,0,0,0,0,0,0],"civs":[0,1,2,3,4,5,6,7],
    "participants":[0,4,5,6,7],"candidateSeatsA":[0,5,7],
    "hard":true,"conquest":true,"peace":false,"victory":"conquest","minutes":30
  },
  "adapterCase": {
    "id":"adapter-caribbean731","seats":8,"map":15,"size":5,"seed":731,"ticks":3600,
    "teams":[0,0,0,0,0,0,0,0],"civs":[0,1,2,3,4,5,6,7],
    "participants":[0,4,5,6,7],"candidateSeatsA":[0,5,7],
    "hard":true,"conquest":true,"peace":false,"victory":"conquest","minutes":30
  },
  "lanes": {
    "mirror-a":"mirror-a.log",
    "mirror-b":"mirror-b.log",
    "mirror-a-repeat":"mirror-a-repeat.log",
    "mirror-b-repeat":"mirror-b-repeat.log",
    "adapter-direct":"adapter-direct.log",
    "adapter-mixed":"adapter-mixed.log"
  },
  "provenance":{"workflowRun":53260534204,"harnessHead":"79d0b79baf323c65c38011cd68b3fdea9041a955"}
}
```

The optional `requireZeroSeaOverlap` enforces a predeclared scheduler-specific invariant on every lane's existing aggregate marker counts; omit it for ordinary comparisons that have no such rule. Optional provenance metadata is echoed for traceability, not online verification.

```sh
# Read local files only; output one aggregate JSON document.
node tools/conquest_tournament_aggregate.mjs --manifest /local/evidence/manifest.json > aggregate.json
# Synthetic local CLI/parser/schema tests; no game simulation.
node tools/conquest_tournament_aggregate_test.mjs
```

On missing or invalid evidence the CLI exits nonzero and emits only `{"valid":false,"error":"..." }` (never a partial strength ratio). It accepts no remote URL and does not retrieve job logs.

## Validation and interpretation

- Exactly six lanes, exact source trees/changed leaves, actual public case configuration, candidate/frozen labels from the **predeclared** participant mask and cohort A (B is its complement, outside participants always frozen in mirrors). Complete team sides when `teamHomogeneous` is set. Require identical opening and initial decoded World across all six lanes; no inference of a candidate-specific opening advantage. Direct candidate has no adapter dispatch counts, mixed lanes must have actual positive counts.
- Every reached 1,200-tick graph checkpoint, opening/final state, actual 600-tick seat sample, credited income and existing spending record, live pressures, age/growth, aggregate game objective/mission/sea scheduling counters, actual score/exit snapshot and decoded saved continuation must be present. No fabricated command-payment attribution: use the separate #596 receipt profiler for that.
- A versus A-repeat and B versus B-repeat must match exact invocation counts, complete ordered decoded checkpoints (graph hash and object count), per-seat accounting/lifecycle and restored World. All-candidate mixed adapter versus actual direct candidate must match the same state/receipts/restored World (not invocation counts, since the direct engine has no adapter). Same-source labels additionally require A/B state/metric parity ignoring labels. Raw checkpoint equality across contexts and each run's uninterrupted-versus-restored raw flag are reported **separately**: the decoded graph and restoration must be exact; a representation-only V8 raw mismatch is not falsely described as raw equality.
- Each pair is one independent match block. Group scores are existing public leaderboard points (defeated seats must provide exit-time score), normalized per eligible seat in both mirrored games; then take their geometric paired ratio (null if either score zero). Same-seat crossover report and cross-matched group totals cover each participant once as candidate and once as frozen. Outside-mask group totals are diagnostic and excluded from paired ratios. Raw live investment is not substituted for scoreboard or exit points.
- Victory-rule/terminal/censored status is actual output. Score leads at a still-running horizon are **not wins**. Terminal winner is labelled candidate/frozen/outside-mask only when an actual winning seat exists; draws and censored matches count separately. No automatic strength or release verdict from one paired block. Actual policy changes require repeated diverse held-out outcomes after a screened policy is frozen and the ordinary version/save/rejoin/package gates.

The tests include synthetic marked logs and explicit missing/duplicate/malformed result, wrong-source/label/setup, missing checkpoint, broken graph/receipt/restored parity, incorrect terminal/exit score, sea-overlap and carry failure examples. Odd-cohort normalization uses the score example from the prior verified #719 identical-source repeated fixture (2119 versus1042, then1042 versus2119; paired per-seat ratio1), with synthetic JSON metadata only. They do not run or claim additional simulated matches.
