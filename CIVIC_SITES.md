# Civic Sites
Open **Civic Sites** from the Workforce dashboard (Ctrl+B by default) or
Economy needs. The register shows existing own civilian economy sites
(HQ, town center, houses, apartments, offices, fields, barns, lumberyards,
mining camps, oil pumps, refineries, markets and universities).
It excludes facilities with military, defense or infrastructure roles.
The overall totals distinguish completed/ready sites from unfinished
sites, queued orders, independent service installations and waiting
sites. Select **All sites**, **Unfinished**, **Queued / installing** or
**Waiting**. Rows are grouped by type; Inspect opens a stable-ID detail
list, Select selects every current matching own site, and Locate cycles
matching sites or focuses one detailed row. Work remaining is
simulation work time, not a promised completion ETA. Exit waiting
uses the actual zero-remaining queue head. Plans with the actual priority
flag are labelled; no inferred allocation or automatic work order.

The register is deliberately read-only, available only to an active
own-seat player. Neither inspection, selection nor camera focus sends a
gameplay packet, changes a queue, spends any supplies or reads another
seat's private state. It closes on correction, defeat or match end.
Actions re-read the latest authoritative rows and require the same
seat/type/filter/site scope; pre-resize hit regions and stale removed or
transferred sites cannot select a different object. A page change simply
restores normal field controls. One classification pass per new
snapshot/filter plus sorted type groups supports large towns; drawing
detail pages never sorts or scans all rows again.

The permanent native QA gate launches the actual pinned local match
bridge, starts an ordinary two-seat match, pauses and creates a normal
paid civilian house plan and worker production order. It verifies real
snapshot totals, group filters, detail, select/locate and no game packets
from the UI. The same regression tests local stale seat/ownership/replay,
resize, blocked queue presentation and 2,000-site/12-seat presentation
fixtures. No public relay, combat/weapon behavior or simulation rule
changes.
