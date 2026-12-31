# Local adaptive civilian planner: inaccessible paid housing

The existing normal housing strategy correctly counts paid foundations as
future capacity, chooses quick Houses at low headroom, and resumes viable
building sites. It could nevertheless deadlock if a paid apartment became
unreachable from every living worker. The projected roof then indicated
capacity that could never actually arrive, even while real population was
full and an accessible House was affordable.

On the exact previous #374 core engine (all 90 engine blobs verified), a
paid 132 Timber + 52 Steel apartment was isolated on a prepared disconnected
bank. In actual peaceful 2/4/12-seat local simulations, cap stayed 46 and
headroom reached zero through tick 320, with the old 600 labor ticks intact.
The all-civilian-population fixture (12 workers plus ordinary trade trucks)
recruited only one additional worker to fill its original vacancy. It had
more than enough Timber and a legal reachable House lot.

## Scope and rule

- Explicit Standard Solo `localPlaytestRulesVersion: 1`, `civilianPlanner: 1`,
  mode 0, actual bot only. Default/Watch/online/fixed/authored scenarios and
  manual human construction are unchanged.
- Actual headroom at most two, cap below the ordinary bot growth ceiling,
  at least one existing own paid unfinished home, and no live land worker
  can reach any pending housing construction perimeter. An occupied worker
  able to reach a pending site still makes that plan credible.
- Respect the existing held economic reserve and actual normal House
  price. Try at most four genuinely eligible existing empty workers near
  their own reachable ordinary legal lot: idle/no assignment first, then
  zero-invested-labor raw gatherers with no cargo or queues. No crop work,
  invested labor or queued task is overridden. The original raw task uses
  the existing ordinary builder completion/resumption path.
- Only one ordinary paid short House per recovery decision, using the
  existing city lot and build routines. A new reachable paid foundation
  prevents a second rescue. No free population, bonus labor, forced move,
  deletion or refund of the old plan. Existing Stop and upkeep remain.

In the same current fixed 2/4/12 fixtures, cap actually rose 46→54 only upon
ordinary completion of a single 55-Timber House, and actual civilian worker
count grew beyond the old one vacant slot. On the earlier isolated core
14–15 workers had completed by tick 320. In the latest combined core the
additional ordinary paid worker was still in the queue at tick 320 (6 or
26 labor ticks remaining), so the integrated test verifies its actual
receipt and allows at most 120 additional simulated ticks to confirm
completion. No production timing or cost was changed. The
old paid apartment and its 600 labor ticks remained untouched. The normal
recruitment ceiling of 50 remained in force despite the discrete eight-place
House top-up.

`node tools/civilian_housing_rescue_test.mjs` verifies real normal bot
placement/payment/receipt, population accounting only after completion,
worker recruitment, exact save/clone replay, viable pending/occupied worker,
no reachable site, insufficient held reserve, excluded rules/human,
cargo/partial/queued/field work preservation, raw task resume and Stop. The
paired `node tools/civilian_housing_rescue_legacy_test.mjs [prior-engine-dir]`
verifies default, adaptive without this deadlock, raw marker, Watch, online
and authored scenarios' exact old World graphs, old-save decode and resume.
