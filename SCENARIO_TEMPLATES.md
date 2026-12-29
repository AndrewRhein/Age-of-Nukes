# Scenario editor: original starter library

Start from a validated, ready-to-edit scenario instead of an empty document.
Five presets also offer [bounded configuration parameters](SCENARIO_TEMPLATE_PARAMETERS.md) for custom sizes, seats, seeds and appropriate civilian starts, while preserving every original default.
The templates are original, deterministic documents using the existing
portable scenario versions. They contain no user files, external references,
scripts, arbitrary unit overrides, or special multiplayer rules. All seven
are actual playable openings; selecting one obtains an authoritative World
preview before replacing a draft.

| Template | Scenario version | Seats / human slots | Starting point |
|---|---:|---:|---|
| River Valley classic | 1 | 2 / 2 | Medium seeded existing River Valley, normal generated opening. Add paint or resources. |
| Blank city canvas | 2 | 2 / 2 | Medium flat blank map, minimal mandatory headquarters/starting oil only. Intentional missing-food/timber/steel fairness warnings. |
| Balanced two townships | 2 | 2 / 2 | Small map with hand-placed starts, identical nearby deposits, one home and two workers per seat. |
| Four river crossings | 3 | 4 / 4 | Medium blank map hand-painted with a central shallow river and two broad dry corridors; four equal civilian openings. |
| Twelve boroughs | 3 | 12 / 12 | Colossal canvas, 12 generously spaced fixed starts and matching civilian opening resources, housing and workers. |
| Community prosperity | 2 | 3 / 2 | Medium map with two allied cooperative seats, one ordinary passive AI seat, and shared declarative housing and timber objectives. |
| Coastal logistics | 4 | 2 / 2 | Small hand-painted harbor, original owned port, rotated airport, transport pad, ordinary ready transports and civilian cargo vessel. |

The two partners in Community prosperity each need two completed homes
(first home is provided), then both must hold at least 300 timber. A start
message explains the shared objectives; actual declarative conditions and
effects complete them and award their allied side victory. This is an
editable example of the existing objective/trigger format, not a scripted
campaign with custom executable behavior. Ordinary match victory conditions
remain active. Template names, rules, resources and authored assets may be
changed like any ordinary scenario.

Fairness on the balanced, terrain, tutorial and logistics templates uses
the existing actual `fairStarts:true` validation. This reports nearby
reachable civilian resources, not a prediction of equal late-game strength.
The blank canvas intentionally does not assert fairness; the user is
expected to supply resources. V1 does not support the newer fairness report.

## Local bridge catalog

List the bounded starter catalog (no map World is constructed):

```json
{"op":"scenario_templates","requestId":10}
```

Response: `scenario_result:true`, `action:"templates"`, matching
`requestId`, `ok:true`, `templates:[...]`. Each metadata row contains
`id,name,description,category,version,map,size,seed,kind,opening,seatCount,humanCount,fairStarts`.
`kind` and `opening` are explicit catalog descriptions even when V1 does
not store them in the document (generated/standard). The fairness field is
null for V1, false for the intentionally blank starting canvas, true where
the actual template requires that validator. Do not present a static list
description as a measured fairness result: measured rows and warnings come
from the selected World preview.

When the user explicitly chooses a template:

```json
{"op":"scenario_template","requestId":11,"id":"community-prosperity"}
```

Response: `scenario_result:true`, `action:"template"`, matching
`requestId`, `ok:true`, the selected `id`, canonical scenario JSON
`canonical`, authoritative SHA-256 `hash` and the exact existing
`scenario_preview` fields, including the selected actual World terrain,
start coordinates, resource nodes, authored asset markers and fairness
where supported. A failed or unknown selection returns `ok:false,error`;
it does not supply a replacement document. Only the seven exact stable IDs
in this catalog are accepted; no caller-specified file path or arbitrary
template parameter is read.

Selection itself does not save, cache, import, start or upload anything, or
automatically replace an editor document. A native or future assistant
client should confirm replacement of a dirty draft, then accept the
successful response only if its request ID and current draft revision
still match. Build the editor from the returned exact version and
canonical document. Do not silently upgrade or change that version.
Selection is unavailable while a match is active. Metadata listing alone
is read-only. The ordinary scenario validation, explicit import/export
and playtest routes are unchanged.

For further fast editing, use [atomic scenario authoring transactions](SCENARIO_TRANSACTIONS.md)
with the returned canonical base and hash. A no-op returns the same hash;
each new edit derives a new independent revision. Selecting the original
template again returns the same original canonical bytes, regardless of
previous edits. To share a template-derived scenario with other players,
share the selected/edited portable JSON and use the ordinary
matching-file manual import flow for its version. The catalog is not a file
transfer service. No scenario or ordinary multiplayer protocol changes
are required.
