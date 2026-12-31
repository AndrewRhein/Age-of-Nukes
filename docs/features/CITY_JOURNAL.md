# City Journal
Open **City Journal** from Economy needs or the Controls tab of the
field manual (F1). The journal retains up to 128 actually received
own-seat civilian reports in the current active session. It includes
ordinary civilian construction completions, existing economic research
completions, and warnings about own civilian sites or workers. It does
not read hidden objects, troop reports, strategic reports, team pings
or military research. The existing live dispatch feed, minimap cues,
audio, alert timing, engine packets and simulation are unchanged.

This is an **observed report history**, not a full match log. The game
already sends the most recent eight dispatch entries for approximately
ten game seconds, using the same existing front/event deduplication.
Journal remembers the entries it actually received; it cannot recover
an older unreceived report. Exact repeated event identity is deduped
and recent dedupe metadata has an independent 512-entry bound. Game
time stamps refer to the existing packet's tick. Search by report
description, or filter all, completions, warnings or unread. Acknowledge
individual reports or mark all read, locally only; this does not mute
ordinary alerts. Locate moves the camera to the original historical
reported coordinate and marks that report read, without selecting or
tracking a live object or issuing any field order.

Only an active own-seat player can open the journal. A new match,
seat/scope change, backward tick, replay correction, elimination or
match end clears old history; a correction can accept the fresh
authoritative reports in the corrected current packet only. The
journal is not written to disk or transmitted. Old hit regions are
invalidated after new reports, resizing, filters or scope changes.
Native search consumes text keys without passing control-group or
game commands through the modal.

The desktop native QA launches the actual local ordinary match bridge,
uses existing civilian build and research orders, receives actual house
completion and crop rotation reports, and waits for their genuine live
dispatch expiry while verifying local retention. It tests native typed
search, read/filter states, historical camera location without selection
or packets, three viewport sizes, stale resize/revision/seat, correction,
observer/end isolation and bounded history. Warning/filter and high
volume fixtures are controlled presentation-only records, not simulated
attacks; no public relay or gameplay rule changes.

The integrated native build also classifies the existing, paid civilian
Site Planning, Prefabrication, Building Care, Road Freight Standards and
Ocean Manifests studies, using the same original observed dispatch
mechanism. Other research remains excluded. The combined Needs footer
keeps independent Civic Budget and City Journal entries.
