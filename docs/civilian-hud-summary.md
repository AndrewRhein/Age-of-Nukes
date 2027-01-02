# Civilian command panel summary

The command panel rebuilds its lists from the live unit rows at each scheduled refresh. When the ordered [ownership index](../hud_owned_rows.gd) is available, it supplies the rows for the current seat. Full snapshots, long bursts, seat changes and small matches can instead require a scan of every visible row.

On that scan the accepted snapshot path reads the seat once and compares it to the owner field `u[2]`, the same test as `Main.own`. Direct callers still use their own predicate. No summary carries over to the next refresh. The panel checks carried resources only for gathering, returning and blocked workers. Someone reassigned while carrying a load still counts toward the old resource until delivery. A field waiting for supplies stays separate from stalled routes.

## Reproduce the comparison

From a checkout imported with Godot 4.8, use Node 22 or later. Run these commands from the repository root with the baseline commit available locally.

```sh
work=$(mktemp -d)
git show e23d05b4bb7e0d395237f03f5ac9d5c3ad604ba4:command.gd > "$work/command.gd"
CIVS=none AON_QA_DELTA_FIXTURE=1 AON_QA_HUD_SUMMARY=1 node tools/minimap_resource_fixture.mjs "$work"
AON_MINIMAP_FIXTURE_DIR="$work" AON_HUD_BASELINE_COMMAND="$work/command.gd" godot --headless --audio-driver Dummy --script tools/civilian_hud_summary_test.gd
```

The test verifies the baseline file digest before loading it. Both scripts receive copies of the same generated bridge rows for 2, 4 and 12 seats. Direct, full-scan and indexed summaries must match in order, resource totals, current row references, production, installation lists and Economy Needs callbacks. The mixed cases stage jobs, queues and prior cargo on copies of real worker rows.

The profile alternates the two scripts for eight warmups and 48 measured pairs. Each sample averages 24 refreshes on Small or eight on larger maps. Indexed samples exclude index maintenance. Results are microseconds per summary and have no timing threshold. Use `node tools/minimap_resource_gate.mjs` for coalesced receive, selection, replay, privacy and chart checks, and `node tools/worker_locator_live_gate.mjs` for worker shortcuts between refreshes.

The earlier [installation lookup comparison](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52780507937) covered a separate change that limited installation checks to town centers, farms, lumber camps and mines.
