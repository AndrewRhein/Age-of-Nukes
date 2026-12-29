# Configurable scenario starter templates

The optional configurable-template API creates ready-to-edit variants of
five of the original seven starter documents. It is a convenience for
scenario authors and future assistant clients, not a procedural scripting
interface. The original catalog, seven IDs, fixed default scenario versions
and canonical default bytes are unchanged.

| Starter ID | Available parameters |
|---|---|
| `river-valley-classic` | Generated map, map size, total seats, human slots, seed. Existing normal generated opening. |
| `blank-city-canvas` | Size, seats, human slots, seed, auto/grid/ring starts. Blank terrain, mandatory HQ and starting oil only. |
| `balanced-two-townships` | Size, seats, human slots, seed, auto/grid/ring starts, authored deposit stock tier, workers per seat. |
| `four-river-crossings` | Size, seats, human slots, seed, stock tier and workers. Scaled two-bank starts with two wide dry river crossings. |
| `twelve-boroughs` | Size, seats, human slots, seed, auto/grid/ring starts, stock tier and workers. |
| `community-prosperity` | Fixed curated objective/seat geometry; load and edit the ordinary document if desired. |
| `coastal-logistics` | Fixed curated harbor/facility geometry; load and edit the ordinary document if desired. |

Resource **stock** tiers affect authored quantities in the balanced city
and river presets. They do not change the simulation's generated deposit
density, yield, resources already on a normal generated map, or actual
terrain generation algorithms. The original generated starter offers all
fourteen existing map keys and six map sizes, using the same seeded
ordinary opening. No new map or version-specific multiplayer protocol is
introduced.

## Read applicable parameter choices

```json
{"op":"scenario_template_options","requestId":14,"id":"balanced-two-townships"}
```

Response: `scenario_result:true`, matching `requestId`,
`action:"template_options"`, `ok:true`, `id`, `configurable`,
`defaults`, `fields`, and a plain-language `note`. Each field is either
`{key,label,kind:"choice",values:[...]}` or
`{key,label,kind:"integer",min,max}`. The human-slots integer field also
contains `maxFrom:"seatCount"`. This metadata is from a small known
template catalog; no World construction takes place. Fixed curated
templates return `configurable:false,defaults:{},fields:[]`. Do not offer
controls unavailable for the selected starter.

| Key | Valid values (when available) |
|---|---|
| `map` | One exact existing stable map key from metadata (generated preset only). |
| `size` | `small`, `medium`, `large`, `huge`, `vast`, `colossal`. |
| `seatCount` | Whole number 2–12. |
| `humanCount` | Whole number 1–configured seat count. Seats after the human slots are ordinary AI seats. One human slot is useful for local playtest; existing multiplayer hosting requires at least two. |
| `seed` | Whole number 0–2,147,483,646; zero is explicit, not random. |
| `layout` | `auto`, `grid`, or `ring`. Blank/balanced/boroughs only. |
| `resourceStock` | `sparse` = 90/150/250; `standard` = 180/300/500; `rich` = 360/600/1,000 Food/Timber/Steel stock per authored start. |
| `startWorkers` | One of 0, 2, 4, 6, 8 or 12 starting workers per seat (balanced/river presets, each with one home). |

Choose the parameters explicitly rather than assuming every template
accepts every key. If `seatCount` changes and `humanCount` is omitted,
all new slots default to human in these five configurable starters;
an explicit human count is never silently clamped or reinterpreted.

The default `layout:"auto"` retains the original exact starts whenever
the map size and seat count remain unchanged. Otherwise it uses a
spacious deterministic grid. `grid` explicitly rebuilds a grid even
at the default dimensions; `ring` explicitly arranges starts around
a quantized circular perimeter. The scaled river preset keeps its
specific two-bank arrangement instead of exposing an unrelated layout
choice. Custom positions are computed from the actual native map edge,
including any engine-defined size expansion for crowded settings, and
must satisfy existing start spacing/bounds. The actual opening validator
still checks all footprints and reachable resource balance. The returned
preview edge `n` is authoritative, not a guessed pixel map size.

The balanced variants keep the standard mandatory HQ/oil and one
authored home per seat; changing worker count to zero yields a minimal
civilian opening that can train workers normally. Changing only seed,
human count, stock or worker count does not silently move existing
default start anchors. A seed changes the normal existing RNG identity;
blank canvas terrain remains blank. The bank layout scales the width of
the hand-painted river and two crossings with the actual map size.

## Generate and preview a configured revision

```json
{
  "op":"scenario_template_configure",
  "requestId":15,
  "id":"four-river-crossings",
  "parameters":{
    "size":"colossal","seatCount":12,"humanCount":2,"seed":0,
    "resourceStock":"rich","startWorkers":12
  }
}
```

`parameters` is a partial plain JSON object (or the raw JSON object
string), at most 2 KiB. Unknown fields, nested values, unsupported
choices, ambiguous duplicate raw keys, malformed data, impossible slot
counts and dimensions are rejected. The direct data API only accepts
plain own enumerable scalar properties; it does not invoke user-supplied
accessors, custom serialization, or scripts. Missing fields use that
template's stated defaults (with the human-count rule above). An empty
object or all exact default values produces **exactly the original
template's canonical JSON and SHA-256**, including fixed curated
templates. The old `scenario_template` request remains unchanged.
Generated variants may update the descriptive scenario name when a
different map or seat count is selected; the original catalog ID/name is
not changed.

A success response contains `scenario_result:true`, matching request ID,
`action:"template_configure"`, `ok:true`, selected `id`, resolved
`parameters`, `baseTemplateHash` (the original fixed template's hash),
`canonical` (the configured revision's ordinary portable JSON),
configured `hash`, and the complete existing **actual** World preview
fields. The backend builds and validates the real candidate once; fair
authored configurations retain the existing strict fair-start gate.
There is no silent clipping, resource relocation, fallback template, or
automatic geometry repair. If validation fails, it returns
`ok:false,error` and no replacement document or preview.

Selections are independent and deterministic. This operation does not
apply to or mutate a caller's existing scenario draft; the caller should
confirm replacement of a dirty draft and discard a stale response if
the request or draft revision no longer matches. Use the configured
`hash` (not `baseTemplateHash`) as the expected revision for
[atomic authoring operations](SCENARIO_TRANSACTIONS.md). No selection
writes profile, disk cache, relay, arbitrary path, or starts a match.
Explicit import/export/playtest remain separate. Configuration is refused
while a match is active; read-only parameter choices may still be listed.

For multiplayer, export or share the actual configured canonical file
using the existing matching-file import workflow. Older compatible peers
need only the ordinary scenario file, not the parameter generator. The
output is still the original template's V1, V2 or V3 portable data; V4
and V5 files and all existing scenario/ordinary protocols are preserved.

## Verification

The desktop gate runs `tools/scenario_template_config_test.mjs` and
`tools/scenario_template_config_bridge_test.mjs`. Set
`AON_TEMPLATE_FULL_MATRIX=1` to additionally run every generated map
across all six sizes at 2/4/12 seats plus every other admitted seat
count at the minimum size. The actual authored matrix exercises every
2–12 count/all six sizes and all three supported custom layouts,
resource stock tiers and worker counts. Explicit seed-zero, deterministic
repeat, no default drift, fixed curated configuration rejection, and
actual local TCP selection/preview/no-write/active match guards are
covered.

The optional `tools/scenario_template_config_peer_case.mjs` adapter is
for the existing shared development-only actual two-bridge relay QA
harness. When that harness is available, import
`registerConfiguredTemplateCase` from that file and before
`ordinary-room` add:

```js
if(only==='configured-template-peers')await registerConfiguredTemplateCase({
 runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,
 importFile,joinFile,ready,launchMatch,awaitConfirmations,confirmations,
 initFor,first,ok,no
})
```

Run with `AON_SCENARIO_CASE=configured-template-peers` and
`AON_SCENARIO_V3_BACKEND` set to the exact frozen earlier V3 checkout.
The adapter proves independent actual current configurations match,
the configured 12-seat two-human file still works with a frozen actual V3
peer, and a different seed/file fails before join. It uses only the
existing isolated loopback relay double, not the public service.
