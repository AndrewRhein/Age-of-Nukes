# Adaptive civilian economy: shorter raw-material trips
Only the explicit version-1 Standard Solo Adaptive civilian economy rule
can use this decision. A genuinely full raw-material load must already
have been ordinarily delivered. The marker is a single current task,
source, drop and tick, not a history. It expires within the next ordinary
planner cadence and is invalidated by an accepted order, queue, different
source/drop, invested labor or cargo. Existing resource transfers and actual
lost-drop recovery have priority.

The worker is still near the same live compatible drop, empty and doing
the same raw collection job. Consider an unclaimed reachable ordinary
source with at least two full loads remaining; avoid a source whose legal
paid replacement drop is already being built. The existing acceptable
source predicate is reused. A candidate must save at least eight tiles
geometrically and more than sixteen actual projected round-trip tiles;
a connected but circuitous route is not assumed to be efficient. Only two
workers and two candidate sources per worker are quoted (at most twelve
existing pathfinder calls), and at most one normal gather order is issued
per existing transfer cadence. No route overrides or resource grants.

The actual peaceful 2-, 4- and 12-seat focused work/labor/haul fixtures
delivered the first full load normally. With the new order the next took
272 ticks rather than 417; the saved 145 ticks is fixture-specific, not
a general throughput guarantee. The actual scheduled city AI pulse at
tick 347 reached the next load in 284 rather than 417 ticks. Four
simultaneous ordinary full unloads produced one reassignment with six
projected route calls and no additional decision within cadence. Tests
also cover the exact ordinary paid worker queue, stock conservation,
copy/save replay, unreachable or circuitous paths, candidate saturation,
insufficient real stock, paid replacement, changed tasks, queue/Stop,
legacy room scope, partial loads and the pre-existing recovery priority.
