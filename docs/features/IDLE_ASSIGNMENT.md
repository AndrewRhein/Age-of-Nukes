# Explicit idle worker assignment

In a local Standard Solo match, open **Workforce → Assign idle**, choose
Food, Timber or Steel and a maximum crew of 5, 10, 25 or 50, then click
**Assign**. Nothing happens while choosing options. The one explicit order
is a practical shortcut for gathering with idle workers, not an ongoing
automation or an instruction to redistribute the economy.

The server rechecks each named current own deployed worker, rejecting busy,
carrying, moving, boarding, queued, reserved or otherwise assigned workers.
No worker is pulled off an existing job. It considers only currently
visible neutral resources within 18 tiles of each worker or a visible
completed, undamaged, unreserved own crop field (for Food). A source
must have a reachable working cell and a completed reachable own drop-off
using the existing normal drop-off/annex predicates. Workers are considered
in stable ID order; ordinary nearby resource claim weighting spreads crews,
and each field remains exclusive. Workers without eligible sources remain
idle. The ordinary authoritative game notice reports how many were
assigned. There are no charges, free supplies, teleportation, job-rate
changes or promised delivery times. Once assigned, the worker uses the
same existing anchored patch, labor, stock depletion, cargo, delivery and
normal continuation behavior as a direct resource order.

The feature is intentionally limited to local Standard Solo, not Watch,
online, authored scenarios, fixed modes or AI-controlled seats. The bridge
also rejects out-of-scope injected commands before dispatch. It uses
ordinary persistent worker task fields, without a new tick process, save
format or ordinary/scenario room protocol version.

Permanent QA runs a generated opening and controlled normal civilian
fixtures, actual fog and disconnected map regions, unavailable drop-offs,
exclusive fields, cap and protected-worker checks, true delivered resource
and depleted source checks, complete decoded save/clone equality,
Timeline replay and all unsupported modes. An optional exact frozen
backend additionally verifies complete decoded default World graphs
through 250 ticks in 14 rooms. The native TCP QA runs actual local and
Watch sessions; it verifies the single confirmed order, its actual game
result and no premature orders or charges, stale busy IDs and modal
scope, and font/hit bounds at 1024×600, 1600×900 and 1920×1080.
