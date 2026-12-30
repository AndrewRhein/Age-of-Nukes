# Local civilian planner: rescue stranded loads

The existing elective depot planner serves active gatherers with a reachable
but long haul. An isolated bank can instead lose its only drop-off: workers
with real held cargo stay blocked, even if a nearby idle worker could build
a replacement. This optional local Standard Solo civilian planner phase
recognizes that distinct condition.

- Only room `localPlaytestRulesVersion: 1`, `civilianPlanner: 1`, `mode: 0`
  and an actual bot can use it; absent, unversioned, Watch, fixed, remote
  and authored scenario rooms keep their former behavior.
- At least two own workers hold actual food, timber or steel in a blocked
  unloading state, on a shared connected region with no reachable completed
  or already-paid compatible drop. Their original source may be depleted.
- At least one own idle, empty, unassigned, unqueued worker can reach an
  ordinary valid lot and there are sufficient actual supplies for a Barn,
  Lumberyard or Mining camp. The deterministic bounded local search checks
  real reachability, usable lot, nearby cargo and existing building clearance.
  It consumes no random choices and introduces no new saved AI state.
- The normal development planner issues at most one emergency paid plan in
  its current decision, using the ordinary builder selection, price, receipt
  and labor. Loaded workers are not retasked or paid early. If a worker stops,
  ordinary upkeep can finish the existing foundation; a duplicate is never
  bought while that compatible plan is reachable. Cargo is only credited
  through the actual ordinary unload of a completed collection point.

`node tools/civilian_drop_rescue_test.mjs` exercises actual peaceful 2/4/12
seat World cargo after loss of a completed collection point, including real
partially or fully depleted food/timber/steel sources, the production develop
hook, exact one normal price and receipt, labor, unload, save/clone and
replayed simulation. Negative checks cover inadequate supplies, missing or
unreachable builder, queued worker, legacy/Watch/online/scenario/human,
existing reachable completed/unfinished drop, and Stop/resume. The simulation
fixture intentionally disables unrelated bot purchases to measure the exact
civilian ledger, then invokes the production planner with the actual bot flag.

`node tools/civilian_drop_rescue_legacy_test.mjs [prior-engine-directory]`
checks ordinary local default, unversioned, Watch, online and old-authored
marker cases with actual peaceful AI decisions, old saved bytes and resumed
World graphs. Paired comparison against the exact 88ba438 prior engine
passed all cases; no ordinary default rules or save marker changed.
