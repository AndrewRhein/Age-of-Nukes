# Scenario editor: semantic revision comparison

Complex scenarios are easier to review if the editor can describe what
changed, instead of displaying a raw JSON text diff. The optional
read-only comparison checks both ordinary portable scenario revisions,
reports exact changed tiles and bounded readable details, and compares
their actual validated opening terrain and deposits. It is useful for
reviewing a proposed bulk edit, a saved revision or a future assistant's
candidate before explicitly accepting it. It never generates, merges,
imports, overwrites or undoes a scenario automatically.

## Local desktop request

```json
{
  "op":"scenario_compare",
  "requestId":27,
  "before":"<original raw or canonical scenario JSON>",
  "after":"<candidate raw or canonical scenario JSON>",
  "expectedBeforeHash":"<optional known canonical SHA-256>",
  "expectedAfterHash":"<optional known canonical SHA-256>",
  "detailLimit":16
}
```

Both documents use the existing strict V1–V5 parser and separate 512 KiB
canonical input bounds. Prefer the original raw strings for duplicate
JSON key detection. Each expected hash is optional independently; if
supplied, it must be its document's exact lowercase SHA-256 or the request
fails. The optional `detailLimit` is a whole number from 0 to 32 per
section (default 16). The two canonical documents are validated against
actual opening Worlds. For identical canonical hashes, only one World
needs construction; alternate formatting or equivalent canonical row
ordering does not create changes.

A successful response contains `scenario_result:true`, matching
`requestId`, `action:"compare"`, `ok:true`, `beforeHash`, `afterHash` and
`report`. It does not echo the two full files or replace the current
editor preview. The client already owns the input revisions and should
keep them independent; ignore an asynchronous report if either revision
or request ID is stale.

On failure, the response has `ok:false`, `stage` (`request`, `before`,
`after`, `compare`), the actionable `error` and known revision hashes
(or null), but no partial report. Strict invalid geometry, resource,
trigger or other errors match the existing scenario validators for the
affected revision. Error text is capped at 512 characters. First both
raw inputs/hash guards are checked; then actual World validation occurs.
An active match refuses comparison before creating a World.
No profile/cache/file writes, relay traffic or simulation steps occur.
Ordinary validation, preview, transactions, playtest and multiplayer
routes and protocols are unchanged.

## Report overview

The stable report starts with:

- `version:1`: report format (not scenario file version).
- `sameHash`: true only for identical canonical content.
- `before,after`: each contains `hash,version,edge,seatCount,humanCount`.
- `validation:{worlds:1|2}`: actual opening constructions (one for
  identical canonical content, two otherwise).
- `alignment:{authoredEdge,actualComparable}`: authored coordinates use
  the common top-left origin and the larger of the two actual map edges.
  Actual terrain and resource tile comparison is available only when the
  two dimensions are equal; nothing is rescaled or feature-matched.
- `detailLimit`, `detailsTruncatedForBudget`, `summary`: exact high-level
  change counts suitable for an overview.

Summary carries `versionChanged,triggerVersionChanged`,
`metadataFields,templateFields,ruleFields,seatChanges`,
`authoredTerrainTiles,resourceChanges,removalChanges,siteChanges,unitChanges`,
`berthRowsAdded,berthRowsRemoved,objectiveChanges,triggerChanges,regionChanges`,
`objectiveOrderChanged,triggerOrderChanged,actualStartChanges`,
`actualTerrainTiles,actualNeutralChanges` (the last two are null if the
actual coordinate frames cannot be compared).

## Exact authored semantic sections

| Section | Meaning |
|---|---|
| `fields.metadata`, `fields.template`, `fields.rules` | Arrays of changed `{field,before,after}` values. |
| `seats` | Added/removed/modified stable seat index, complete before/after normalized seat and changed fields. This detects team, color, bot, civilization, stock, era and explicit start changes. |
| `terrain` | Authored brush cells, not generated underlying terrain: before/after painted cell counts, added/removed/modified and unchanged-painted counts, exact transition counts and changed-cell bitset. Samples are row runs with `x,y,length,before,after` brush (null for no authored brush). |
| `resources`, `removals`, `sites`, `units` | Canonical authored rows matched by their exact tile anchor. At the same anchor, changed owner/kind/stock/group/rotation is modified. Moving an object is a removed and an added row, never a guessed identity. Details include `change,tile,before,after`. |
| `berths` | Multiset of exact ready berth rows. Counts of added/removed/retained rows; `changeRecords` is the number of distinct row keys whose multiplicity changed. Samples include `row,tile,beforeCount,afterCount`. |
| `triggerDocument` | Before/after nested trigger-document version or null, and `changed`. |
| `objectives`, `triggers` | Canonical authored records keyed by stable declared ID. Full changed before/after samples, exact count summary. A renamed ID is removal + addition; no inferred identity. |
| `objectiveOrder`, `triggerOrder` | Exact before/after bounded ID order, `changed` for any order-list change, `relativeOrderChanged` when common IDs really moved relative to one another. Insertion/removal alone is not a relative reorder. |
| `regions` | V5 named rectangle records keyed by ID, and `affectedRegionMask`: the union of old/new footprints of changed records, including a changed label on the same footprint. This is not a terrain-change mask. |

For cross-version semantic review, implicit legacy defaults are normalized:
V1 metadata description/tags to empty, template defaults to
generated/standard/no strict fair-start gate and absent custom starts to
null; V2 group absence to null; pre-V4 site rotation to zero. Missing
later-version authored arrays are empty. This avoids incorrectly
reporting a mass change just because a compatible row shape acquired
a new default field. A file or trigger version change is still explicitly
reported; comparison does not convert either document or assert that
different versions can play together. Every actual revision must pass
its own version's placement/geometry rules.

All row/ID sections report exact before/after counts, added, removed,
modified, unchanged and total `changeRecords` (berths use exact
multiset-specific row counts), `details`, and `omitted`.
Terrain details count contiguous changed horizontal runs, not individual
cells. For other coordinate sections, `changeRecords` is the number of
changed anchored records; multiple changes can occupy one exact mask tile.
The direction of each change is from the before file to the after file.

## Exact spatial masks and actual World comparisons

Spatial sections include `mask` (or `regions.affectedRegionMask`):

```json
{"edge":184,"encoding":"base64-bitset-lsb0","changedTiles":3,
 "bounds":[70,70,3,1],"bits":"<base64 bitset>"}
```

Tile index is `j=x+y*edge`, byte index `j>>3`, bit `1<<(j&7)`.
One set bit means the tile is affected. A nonempty bitset has exactly
`ceil(edge*edge/8)` bytes before base64 encoding. It includes every
changed coordinate, even when readable details were truncated; repeated
changes at the same coordinate count once in `changedTiles`.
`bounds` is the smallest inclusive bounding rectangle expressed as
top-left x/y, width and height. Zero changes return `bits:""`,
`changedTiles:0`, `bounds:null`. For an authored cross-size comparison,
coordinates outside one document's edge have no authored row/brush;
use the reported common authored edge for masks.

The separate `actual` section compares:

- `starts`: actual headquarters base coordinates, including generated
  starts that move when a template/seed changes. Report by seat index,
  even if the coordinate frames differ.
- `terrain`: when dimensions match, exact numerical terrain/land-grid
  differences, `terrainChanged`, `landChanged`, `landToWater`,
  `waterToLand`, exact bitset and bounded changed horizontal runs
  including before/after terrain codes and land bits. A map/biome art
  palette change is reported in template fields, not inferred from
  equal terrain codes. This does not claim visual texture equivalence or
  complete actual movement/structure connectivity.
- `neutralResources`: actual finite neutral Food/Timber/Steel deposits
  and oil reserves, including required starting oil. Exact resource
  totals by kind (before/after object count and stock, count and stock
  delta), plus same-edge row changes grouped by tile and kind, exact
  affected mask and bounded row samples `[x,y,kind,count,stock]`. There
  is no assumption about future wildlife, renewable fields, trade,
  income or a player's economic performance.

When actual dimensions differ, terrain and neutral tile-level results
are `comparable:false,reason:"different map dimensions"`; resource
totals remain measured on both real openings. No resampling or false
tile alignment is performed. Authored masks still compare explicitly
authored top-left coordinate anchors.

Readable sample rows can be limited independently of total exact counts.
The report has a separate fixed maximum of 512 KiB UTF-8 JSON. If
necessary it removes bounded sample arrays deterministically and sets
`detailsTruncatedForBudget:true`; exact totals, order arrays, hashes,
field/seat changes, and bitsets remain. `omitted` is then adjusted.
A native map overlay can decode the exact selected layer bitset or
highlight the bounding rectangle without requiring unbounded per-cell
JSON arrays. No automatic merge or "accept changes" action is implied:
actual edit acceptance remains a separate explicit author/editor step.

## Verification

The desktop gate runs actual V1–V5 World and TCP comparison tests. They
check equivalent canonical formatting, explicit revision-hash guards,
strict invalid geometry before/after, authored and actual terrain
bitsets, separate generated resource changes, cross-size alignment,
legacy upgrade defaults, owner/anchor/group/berth attributes, named
regions, trigger order, same-hash single-World validation, inverse
counts, deterministic reports and no writes or active-match mutation.
A real 12-seat Colossal comparison includes 2,000 workers in each input,
240 homes, 4,000 changed worker anchors and over 36,000 terrain cells.
Counts and exact changed masks do not depend on the sample detail limit.
