# Atomic scenario authoring (V1–V5)

The desktop engine exposes an editor-only transaction boundary for a future
assistant, native editor tools, or other local authoring clients. It is a
small, declarative data API, not a scripting language. No new scenario file
version or multiplayer protocol is needed. The accepted result is the
ordinary portable scenario JSON for the version of the input file.

A client first uses `scenario_preview` or `scenario_validate` to get the
canonical JSON and SHA-256 digest. Retain those as the current accepted
revision. Then send an ordered batch on the existing **local** desktop
bridge:

```json
{
  "op": "scenario_apply",
  "requestId": 42,
  "scenario": "<the canonical JSON string returned by preview>",
  "expectedHash": "<64 lowercase hexadecimal SHA-256 characters>",
  "operations": [
    {"op": "set_metadata", "changes": {"name": "River workshop"}},
    {"op": "paint", "x": 70, "y": 70, "width": 12, "height": 8, "brush": "water"},
    {"op": "put_resource", "row": [48, 48, "food", 180]}
  ],
  "preview": true
}
```

Use a single JSON line per bridge request, as for preview. `operations` can
also be the original JSON array **as a string**, which preserves duplicate
key detection before an intermediate parser loses ambiguous fields. Prefer
the original raw JSON string when pasting/importing external operation data.
The same is true of the base scenario JSON. A successful response contains
`scenario_result:true`, `action:"apply"`, the matching `requestId`, `ok:true`,
`baseHash`, `operationCount`, the final `canonical` JSON string and `hash`.
With preview enabled (the default), it also contains the exact same preview
fields as `scenario_preview` for that canonical result, including terrain
and authored object markers. `preview:false` omits those fields, but still
constructs and validates the real opening World once.

There is no server-side mutable draft. The expected hash protects the
supplied revision from stale or mismatched edit requests; the caller must
also discard asynchronous responses if its visible revision or request ID
has changed. A client can keep an undo/redo stack of canonical revisions,
batch an entire brush gesture into one operation list, and replace the
current revision only when that request succeeds. Use the separate [read-only revision comparison](SCENARIO_REVISION_COMPARE.md) to review the exact authored and actual opening changes before accepting a candidate. For multiplayer, share the
final ordinary JSON file using the existing explicitly imported matching-file
workflow. Transactions themselves are never sent to the relay.

## Operation catalog

Coordinates are integer map tiles (zero-based); seats are zero-based stable
indices in the current canonical seat array. Operations require precisely
the fields listed. Values and role IDs use the corresponding version's
[scenario specification](SCENARIO_FORMAT.md),
[V2](SCENARIO_FORMAT_V2.md), [V3](SCENARIO_FORMAT_V3.md),
[V4](SCENARIO_FORMAT_V4.md), or [V5](SCENARIO_FORMAT_V5.md). Use the authoritative `scenario_palette`
endpoint for available authored placement IDs, not arbitrary type names.

| Op | Required fields in addition to `op` | Version | Meaning |
|---|---|---|---|
| `paint` | `x,y,width,height,brush` | 1+ | Rectangular land, water or deep-water authored paint; last paint wins. |
| `erase_paint` | `x,y,width,height` | 1+ | Remove authored paint, revealing underlying template. |
| `copy_region` | `source,destination,transform,layers,terrainMode,seatMap` | 1+ (civilian layers 2+) | Copy, mirror or rotate selected authored layers from a source rectangle into a destination. See below. |
| `paste_region` | `sourceScenario,sourceHash,source,destination,transform,layers,seatMap` | 1+ (civilian layers 2+) | Paste selected authored layers from an independent exact same-version canonical document, with explicit owner mapping and no overwrites. |
| `move_region` | `source,destination,transform,layers` | 1+ (civilian layers 2+) | Relocate selected authored layers, optionally mirror/rotate, preserving owner IDs and rejecting unrelated destination collisions. |
| `put_resource` | `row:[x,y,kind,stock]` | 1+ | Add or replace an authored neutral resource at that tile; V1 excludes oil. |
| `remove_resource` | `x,y` | 1+ | Remove a matching authored addition (not a generated resource). |
| `add_resources` | `rows:[[x,y,kind,stock],...]` | 1+ | Add distinct authored neutral deposits without replacing existing tiles. |
| `remove_resources` | `tiles:[[x,y],...]` | 1+ | Remove distinct existing authored deposits by tile; never removes generated resources. |
| `remove_generated` | `row:[x,y,expectedKind]` | 2+ | Record a generated neutral removal; exact generated target checked by final World. |
| `restore_generated` | `row:[x,y,expectedKind]` | 2+ | Remove a matching explicit removal record. |
| `set_rules` | `changes:{...}` | 1+ | Patch known rules: level, resources, era, pop, victory, minutes, reveal, speed. |
| `set_metadata` | `changes:{...}` | 1+ | Patch name; V2+ also description and tags. |
| `set_seat` | `seat,changes:{...}` | 1+ | Patch civ/team/color/bot/stock/era; V2+ also start. |
| `set_seats` | `seats:[...]` | 1+ | Replace the entire version-correct seat array. |
| `append_seats` | `seats:[...]` | 2+ | Append 1–10 new explicit-start seats without altering existing seat IDs on an unchanged-size blank/minimal map (12 total maximum). |
| `set_template` | `template:{...}` | 1+ | Replace the whole version-correct map/size/seed and (V2+) kind/opening/fairStarts. |
| `set_triggers` | `document` | 2+ | Replace with a canonically validated declarative trigger document or null. |
| `append_trigger_rows` | `version,objectives,triggers` (+ `regions` for existing trigger V3) | 2+ | Append typed rows to the existing trigger document without replacing old objectives, trigger order, or audiences. |
| `rename_objective` | `from,to` | 2+ | Rename one existing objective ID and update only its typed condition/effect references. |
| `rename_region` | `from,to` | 5 (regional trigger document V3) | Rename one existing named region ID and update only matching `civilianRegion` conditions. |
| `set_region_rect` | `region,x,y,width,height` | 5 (regional trigger document V3) | Set a named region’s explicit bounded rectangle, retaining its ID, name and references. |
| `add_sites` | `rows:[...]` | 2+ | Add author-allowed completed site rows; V4+ includes required quarter turn. |
| `add_units` | `rows:[...]` | 2+ | Add author-allowed unit rows; V3+ include required group ID/null. |
| `remove_civilian_sites` | `rows:[...]` | 2+ | Remove exact distinct version-correct authored civilian site rows, without cascading other placements. |
| `remove_civilian_units` | `rows:[...]` | 2+ | Remove exact distinct version-correct authored civilian unit rows, without affecting other owned rows. |
| `remove_site`, `remove_unit` | `seat,x,y` | 2+ | Remove one matching owned authored row. |
| `remove_group` | `seat,group` | 3+ | Remove exactly that owner-scoped authored squad group. |
| `add_berths` | `rows:[...]` | 4+ | Add allowed ready berth rows at owned authored facilities. |
| `remove_berth` | `row:[seat,kind,facilityX,facilityY]` | 4+ | Remove one exact matching berth; identical rows count individually. |
| `clear_berths` | `seat,x,y` | 4+ | Clear all authored berths at that owned facility anchor. |
| `clear_authored` | `starts:false/true` | 1+ | Clear all authored terrain/resources and V2+ removal/site/unit/berth rows. With true (V2+) also clear custom starts. Preserve metadata, rules and triggers. |

Paint rectangles must fit within actual map bounds. Final validation rejects
protected start geometry, illegal stock or ownership, occupied/invalid
terrain, malformed group/berth relations, unsupported placement, and all
other existing scenario constraints. Removing a V4 facility requires
removing its dependent authored berths in the same batch; no implicit
deletion occurs. Changing dimensions or seat count requires clearing existing
authored geometry and custom starts first, even if a map dimensions change
would appear to leave some edits in bounds. Same-size reseeding retains
the rows explicitly; the new actual World must still validate. The separate `append_seats` operation is an explicit safe exception for
expanding an already-authored **blank, minimal-opening** scenario without
changing the actual dimensions. All existing and appended seats must have
explicit legal starts; supply only the new version-correct seat rows, in
the desired order. It does not modify existing seat records, custom starts,
terrain, resources, owned placements, berth rows, metadata or trigger
references. Existing seat IDs stay stable. Ordinary color uniqueness,
human-prefix roles, start separation and footprint constraints still apply;
the final actual World must validate. Generated or standard-opening
scenarios, null starts, resizing, removal and renumbering are not supported
by this operation. `set_seats` retains its original clearing guard.

For example, append one human seat to a two-human authored scenario, then
place a civilian worker for that new seat in the same batch (V2 row shape):

```json
[
  {"op":"append_seats","seats":[{"civ":"builtin:france","team":0,"color":2,"bot":false,"stock":null,"era":null,"start":[140,40]}]},
  {"op":"add_units","rows":[[2,"worker",142,45]]}
]
```

Choose a free color and genuinely legal unused start in the actual map;
these coordinates are illustrative. In V3–V5 the worker row ends with
`null` for its group. Later operations may explicitly add the new seat's
resources, sites or objectives while retaining all ordinary constraints.
Existing
trigger references are preserved unless explicitly replaced or cleared,
and are validated for the final seat count. Seat color swaps can use
multiple individually well-formed patches in one transaction; uniqueness
is checked on the completed document.

For example, move a civilian asset without intermediate invalid openings:

```json
[
  {"op":"remove_site","seat":0,"x":34,"y":36},
  {"op":"add_sites","rows":[[0,"home",35,38,0]]}
]
```

(The final zero is the required V4 site rotation field; V2/V3 use four
fields.) To build from a blank editor document, supply a complete V2+ blank
template and seat array with legal start coordinates, then add bounded
civilian/resource rows. To create a neutral-resource replacement on a
generated map, explicitly remove the expected generated row and put a new
resource in the same batch. To move a V4 facility, explicitly remove its
berths, remove the site, add the replacement site and add its matching
ready berths as separate ordered operations in the same batch.

## Bulk neutral deposits

For a large, varied resource distribution, use one atomic operation instead
of one operation per tile. Each bulk operation requires 1–2,048 distinct
rows; a scenario may contain at most 2,048 authored deposits in total. The
ordinary 256-operation and 512 KiB transaction limits remain unchanged.

```json
[
  {"op":"add_resources","rows":[[80,90,"food",250],[86,90,"timber",900],[92,90,"steel",1800]]},
  {"op":"remove_resources","tiles":[[80,90],[92,90]]}
]
```

Adds reject any already-authored tile (even identical stock/kind); removals
require every requested tile to be currently authored. Duplicate coordinates,
invalid version-specific kinds (including oil in V1), bounds, stock and
final actual World occupancy/protected-start failures reject the entire
batch. Operations run in order, so explicit remove-then-add is allowed.
The existing single `put_resource` retains its replace-at-tile behavior.
Generated deposits still require their separate exact removal operation.
Preview and Apply remain one undoable edit, regardless of deposit count.

## Bulk civilian placements

Existing `add_sites` and `add_units` already accept multiple rows in one
operation. To selectively remove a large authored civilian district or
working population, use `remove_civilian_sites` or `remove_civilian_units`.
Supply the **full existing canonical rows**, with owner, civilian kind,
anchor tile and the version's required rotation or null group suffix. For
example (V4/V5):

```json
[
  {"op":"remove_civilian_units","rows":[[0,"worker",45,45,null],[1,"worker",145,145,null]]},
  {"op":"remove_civilian_sites","rows":[[0,"home",34,36,0],[1,"home",134,136,0]]}
]
```

Use only authored civilian palette rows, not generated opening placements.
Each nonempty operation is bounded by the existing 1,024-site or 4,096-unit
cap, and the transaction still has its ordinary byte and operation limits.
An incorrect owner, kind, anchor, version suffix, missing or repeated row
rejects the whole batch. Dependent berth rows are never implicitly deleted.
Removing necessary housing without providing sufficient capacity in the
final World also rejects the entire batch. Existing single-row remove
operations retain their original behavior; other authored geometry,
starts, metadata, rules and objectives are left untouched. A validated
batch can be applied and undone in one step.

## Reuse a district from an independent scenario

Unlike `copy_region`, `paste_region` reads only the supplied literal source
document rather than the current draft. Obtain that document's exact
canonical string and SHA-256 from its own preview. No filename, library
ID, generated map state or script is read. Use the same scenario version
in both documents; the actual map dimensions and seat counts may differ.

```json
{
  "op":"paste_region",
  "sourceScenario":"<exact canonical JSON returned for the source>",
  "sourceHash":"<source canonical SHA-256>",
  "source":[70,70,16,16],
  "destination":[100,100],
  "transform":"copy",
  "layers":["terrain","resources","civilian-sites","civilian-units"],
  "seatMap":[[0,11]]
}
```

Source coordinates are bounded by the **source** actual dimensions;
destination coordinates and the transformed rectangle are bounded by the
current draft's dimensions. Transform and layer names match region copy
below. Each owner mapping is explicitly one-to-one from the source seat
array into the destination seat array, with every pasted civilian asset
covered. Neutral-only pastes use an empty mapping. Starts, generated
terrain/resources/removals, objectives, berth rows, non-civilian placements,
source metadata and rules never transfer.

Paste is overlay-only: empty source brush cells leave destination authored
paint alone, and a nonempty source brush cell colliding with any authored
destination brush (even the same material) rejects the operation. Existing
resource or authored site/unit anchor collisions also reject; actual World
validation catches cross-layer footprints, protected starts and all other
ordinary opening constraints. There is no `terrainMode` override.

The supplied canonical string counts toward the existing 512 KiB encoded
operation budget. The requested rectangle is subject to the existing
cumulative brush work limit (three touches per cell for paste: read,
collision check and write); paste uses bounded source-run intersections
and an independent snapshot, never a source World construction or mutable
store. The source hash confirms canonical content, not a separate claim of
playability: preview the source first if that matters. The final destination
always receives the existing real World validation. Apply/Undo/Redo remain
one edit and the source scenario is never modified.

## Scoped region copy, mirror and rotation

To quickly duplicate a settlement district, design a symmetrical map or
reuse a hand-painted terrain section, use one atomic `copy_region`
operation. For example, mirror a region horizontally into a second seat:

```json
{
  "op":"copy_region",
  "source":[31,35,19,16],
  "destination":[131,135],
  "transform":"mirror-x",
  "layers":["resources","civilian-sites","civilian-units"],
  "terrainMode":null,
  "seatMap":[[0,1]]
}
```

`source` is the top-left x/y tile, width and height; `destination` is
the top-left x/y tile of the transformed target rectangle. Coordinates
increase right and down. Width and height must be positive. Both the
source rectangle and transformed destination must fit entirely inside the
actual map; nothing clips automatically.

| Transform | Mapped source offset `(a,b)` in destination | Destination size |
|---|---|---|
| `copy` | `(a,b)` | width × height |
| `mirror-x` | `(width-1-a,b)` | width × height |
| `mirror-y` | `(a,height-1-b)` | width × height |
| `rotate-180` | `(width-1-a,height-1-b)` | width × height |
| `rotate-90` | `(height-1-b,a)` | height × width |
| `rotate-270` | `(b,width-1-a)` | height × width |

The quarter turns are clockwise. Choose a nonempty, distinct subset of the
following exact layer names:

- `terrain`: copy only authored paint, **not** the generated template
  terrain. Specify `terrainMode:"overlay"` to keep existing destination
  paint wherever the source has no authored brush, or
  `terrainMode:"replace"` to set the entire destination brush mask to the
  transformed source (including explicitly clearing destination paint
  where the source is empty). With no terrain layer, set
  `terrainMode:null`.
- `resources`: copy authored neutral additions inside the source by
  x/y tile anchor, retaining the exact kind and stock; generated deposits
  and generated-removal rows never copy. Existing authored target
  coordinates are never overwritten, even if their kind matches. Oil
  still needs its actual legal reserve footprint in supported versions.
- `civilian-sites` and `civilian-units` (V2+): copy only the original V2
  civilian placement allowlists inside the source by requested tile
  anchor, preserving each version's row shape (V3+ individual units have
  a null group; V4+ civilian sites have zero quarter turn). Map each copied
  source owner explicitly to a destination owner in
  `seatMap:[[from,to],...]`. Indices are zero-based. Mappings must be
  one-to-one and in range; copying a same-owner district is allowed.
  A mapped source with no eligible asset is harmless, but every selected
  copied civilian row needs a mapping. Use `seatMap:[]` if no civilian
  layer is selected. Existing target site/unit anchor collisions with any
  authored row are rejected instead of overwritten. The final actual
  World validates cross-layer occupancy, footprint snapping, terrain,
  ownership, era, population and all other existing constraints.

The operation does not copy mandatory headquarters or starting oil,
custom start markers, player rules or stock, generated resources,
generated removals, non-civilian V3/V4 roster entries, squad groups,
facility berths, or trigger documents. Other selected source rows are
left alone. This is deliberately a safe civilian/map authoring copy,
not a general simulation-state duplicator.

The source is snapshotted at the moment of the operation, including
earlier valid operations in the same transaction. An overlapping terrain
destination is allowed: it uses a separate snapshot, so writes never
feed back into the source within that operation. Only the destination
range changes, but if that range overlaps the source, those cells are
also part of the destination and change accordingly. Authored resource
and civilian copies can also use overlapping rectangles if their new
anchors do not collide. Object replacement is never implicit; explicitly
remove a conflicting authored row in an earlier operation if you intend
to replace it. A source with no selected paint or eligible rows is a
no-op in overlay mode. Replacement with empty paint still clears
destination paint.

Each terrain region copy consumes twice the source area from the
transaction's cumulative brush-work budget (one bounded snapshot read,
one destination write). All output rows obey the existing resource,
site, unit and document bounds. The transaction's final actual World
validation is the authority: a transformed request may be geometrically
in bounds but still illegal because it overlaps a protected opening,
occupied footprint, unsupported terrain or another actual constraint.
The client receives an indexed operation collision or final World
diagnostic and **no partial revision**. On success, use the returned
authoritative canonical hash/preview; the previous canonical revision
remains available to the caller as one undo step. No live match simulation state or persistent data is changed; ordinary playtest and import remain explicit actions.

A native editor can offer drag-selection, layer/owner choices and a
transformed destination rectangle preview before submitting the local
transaction. This backend does not itself provide that native UI.

## Relocate a district without duplicating it

Use `move_region` to shift, mirror or rotate a selected authored region
as one atomic edit. For example, move an already-authored civilian district
one tile east even when source and destination overlap:

```json
{
  "op": "move_region",
  "source": [79,79,18,20],
  "destination": [80,79],
  "transform": "copy",
  "layers": ["terrain","resources","civilian-sites","civilian-units"]
}
```

Bounds and the six transform coordinate mappings are identical to
`copy_region` above; `transform:"copy"` means translation without rotation,
not duplication. The selected source layers are snapshotted, their old
rows or paint are cleared, and the transformed snapshot is placed at the
new location. Overlapping source/destination is supported, including a
same-anchor no-op. Explicit owner IDs, resource stocks, and versioned
civilian row suffixes are retained; `seatMap` and `terrainMode` are not
accepted. Resource/site/unit anchors outside the selected source rows are
never overwritten. Incoming authored paint refuses any existing authored
paint outside the source rectangle at the same destination cell (even the
same material); moving an empty source cell does not erase unrelated
paint in the destination. If deliberate replacement is intended, clear
that target layer explicitly in an earlier operation. Generated terrain,
generated resources/removal records, custom starts, non-civilian objects,
groups, facility berths and trigger/region documents are not relocated.
Ordinary full World validation still decides terrain occupancy, footprint
snapping, ownership, population and cross-layer placement constraints.

A terrain move consumes four times the source area from the shared brush
budget (snapshot read, destination check, source clear, destination write).
Existing `copy_region` behavior/budget are unchanged. The result is the
same portable file as an equivalent explicit remove/erase/add batch;
Preview/Apply remains one native undoable edit. No source document or
active match changes if any operation or final World validation fails.

## Append a cooperative objective chain

Use `append_trigger_rows` to extend an already-authored trigger document
with new objective steps without re-sending every old objective, private
audience, condition, effect or region. Supply the exact **trigger document**
version (2 or 3), not the outer scenario version. Trigger V3 in outer
scenario V5 additionally requires a `regions` array. Each array may be empty
but at least one new row is required. For example, in an existing V2
trigger document where `supplies` is an existing objective:

```json
{
  "op":"append_trigger_rows",
  "version":2,
  "objectives":[{"id":"town_ready","title":"Town ready","audience":"all"}],
  "triggers":[{"id":"town_ready","name":"Town ready","when":[
    {"kind":"objectiveComplete","objective":"supplies"},
    {"kind":"timer","ticks":120}
  ],"effects":[{"kind":"complete","objective":"town_ready"}]}]
}
```

All new rows are added in their supplied objective/trigger order after
existing rows. Named regions retain their existing canonical ID sorting.
References may point to earlier rows or any row in the new addition; the
combined document, not the fragment on its own, is checked by the ordinary
strict trigger parser. Duplicate IDs in a namespace, unknown references,
dependency cycles, invalid owners/audiences/region bounds, combined byte,
row, effect and grant budgets reject the entire edit. An existing document
is required; create one or deliberately replace it with `set_triggers`.
No existing row is replaced, deleted, reordered or version-upgraded by
append. Any actual final World validation failure also discards the batch.
Use the existing native Apply edit batch panel to validate and apply the
entire extension as one Undo/Redo edit.

## Maintain objective and named-region references

For targeted edits to a current canonical trigger document, use the typed
operations instead of replacing the entire document with `set_triggers`.
For example, after relocating an authored district, explicitly move its
civilian objective area and rename the relevant objective/region IDs:

```json
[
  {"op":"move_region","source":[79,79,18,20],"destination":[80,79],"transform":"copy","layers":["terrain","resources","civilian-sites","civilian-units"]},
  {"op":"rename_objective","from":"yard","to":"arrival"},
  {"op":"rename_region","from":"yard","to":"town_yard"},
  {"op":"set_region_rect","region":"town_yard","x":81,"y":80,"width":8,"height":6}
]
```

Objective and region IDs are independent namespaces, so identical IDs can
legitimately exist in both. `rename_objective` updates only the matching
`objectiveComplete` conditions and `complete` effects. `rename_region`
updates only matching `civilianRegion` conditions, not objective IDs.
Neither renames trigger IDs, names, titles, descriptions, literal message
text, audiences, owners, grant amounts or other conditions/effects.
The source must exist, and the destination must be a valid unused ID in
that same namespace (1–32 lowercase letters/digits/underscore/hyphen,
starting with a letter). Renaming to the identical existing ID is a no-op;
no deletion or merging is performed. Named-region edits require a V5
scenario and regional trigger document version 3. Rectangle coordinates
must be explicit whole tiles and fit the current actual map dimensions;
setting an identical rectangle is a no-op. Region overlap remains allowed
by the existing canonical parser. `move_region` does not implicitly move
any objective region; use an explicit `set_region_rect` when needed.

Each operation checks the current trigger document using the normal
canonical parser, then the final transaction checks the entire resulting
scenario and actual World. For a shrinking map, fix any affected region
rectangles before reducing its dimensions; the existing resize and all
other validation constraints remain unchanged. Preview/Apply is one
undoable edit, and a missing ID, collision, invalid rectangle or later
failed operation does not adopt partial content.

## Limits, diagnostics and side effects

One transaction permits 1–256 operations, at most 512 KiB of operation JSON
and at most 401,408 cumulative rectangle tile touches (two Colossal map
areas). Existing canonical scenario limits still apply, including its
separate 512 KiB document limit and per-version terrain, neutral-resource,
site, unit, berth, group and trigger bounds. Bulk row operations avoid one
request or World generation per object. Rectangles are applied to a bounded
tile mask and compacted into canonical row runs before validation.

On failure, `ok:false` contains an actionable `error`, `stage`,
`operationIndex` (zero-based when the error identifies a particular
operation, null otherwise), and `baseHash` when known. Stages:

- `base`: malformed base or expected-hash mismatch.
- `operations`: malformed, ambiguous, excessive or otherwise invalid
  operation envelope.
- `operation`: a specific invalid operation; index identifies it.
- `final`: the combined draft fails canonical structural constraints.
- `world`: actual final World validation failed, or a match is active.

Cross-operation/final errors may identify a tile, role or seat in the error
message; the engine does not guess which edit caused a cross-constraint
failure. No replacement canonical document or preview is returned on any
failure. A successful or failed apply never writes the profile, imports or
caches a scenario, starts a match, sends relay data, executes code, loads
arbitrary files, or changes an active match. Explicit import, export and
playtest remain separate user/editor actions. The base is copied; no partial
state is committed. No arbitrary scenario version upgrades, custom unit
stats, scripts, orders, or unsupported fields are allowed.

## Native resource and clear controls

In the Paint tab, **Resource stock per node** is editable for every resource
brush supported by the current file version, including Oil in V2–V5. Enter
a stock value from 1–20,000 and confirm it before painting. Terrain, removal
and erase brushes do not need a resource stock value. V1 does not expose
Oil. The preview still validates actual placement and footprint rules.

**Clear authored edits** removes all authored map layers in one undoable
operation. Its confirmation lists the exact terrain-cell, resource-addition,
removal-record, site, unit and berth-row counts for the current version.
Generated-removal records are cleared, revealing the underlying generated
resources again. Custom starts, template, metadata, player settings, rules
and objectives/triggers remain unchanged. Cancel leaves the exact draft
untouched. Undo and Redo restore the full prior or cleared document, and
ordinary validation remains required before saving, playtesting or hosting.

## Verified local save and export

Save locally and Export JSON use the same bounded native file writer.
It never opens the destination in a truncating mode. Same-content saves
leave the existing file and modification time alone. New canonical bytes
are written and flushed to a uniquely named sibling stage, then read back
and checked against the exact validated bytes and SHA-256. For an explicit
replacement, the existing bounded file is checked for write access, and
its exact bytes and digest are saved to a separately verified sibling
backup before replacement. The destination is checked again before the
same-directory rename and verified again afterward. Content-addressed
local library saves never replace another file; they use the full-digest
filename on a short-name conflict or report a conflict.

If staging or backup fails, the prior destination has not been replaced.
If replacement cannot be verified, a definitely absent destination may
be restored from another verified stage; unknown destination bytes
are not overwritten in recovery. A retained recovery backup's exact
path is reported when needed. A failed export does not mark the new
revision saved. Linked/directory destinations and existing files larger
than the scenario limit are rejected; choose a different location.
An abrupt process interruption may leave a recognizable hidden sibling
`.aon-scenario-*.stage` or `.aon-scenario-*.backup`; these are not local
library JSON files. Keep a recovery backup until the destination is
verified. This does not claim filesystem crash-atomicity on every
platform or guarantee persistence through power loss.

The permanent actual native/TCP gate is
`tools/scenario_export_durable_native_tcp_qa.gd`. On Linux, the separate
`bash tools/scenario_export_failure_test.sh` verifies that a real process
file-size failure during either the stage or backup write leaves the
original exact scenario bytes intact. It uses only private temporary
fixtures and does not modify any user export.

## V6 authored ground appearance
 
V6 only: `paint_surface` requires `x,y,width,height,surface` (one of grass, dead_grass, desert, snow); `erase_surface` requires `x,y,width,height`. They author or clear the independent visual-only surface layer, not gameplay terrain. Actual coordinates and existing brush work limits apply. The canonical result retains both layers.
 
`copy_region`, `paste_region`, and `move_region` permit the additional explicit layer `"surfaces"` in V6. Copy uses the existing `terrainMode` overlay/replace setting for the chosen paint layer(s); without either terrain or surfaces it must remain null. Paste and move reject unrelated existing destination appearance and remain all-or-nothing. The independent appearance layer will be retained unless explicitly selected; clearing all authored geometry clears it too. Older scenario versions reject these new operations/layer and retain old behavior.
