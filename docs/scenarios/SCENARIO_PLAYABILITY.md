# Scenario editor: Playability Check

The Playability Check is an optional, local, **advisory** report about a real
validated tick-zero World. It complements strict scenario validation and
the existing optional fair-start gate. It never edits the scenario,
requests arbitrary scripts, simulates an attack, starts a match, or
changes the existing game rules.

A scenario that is deliberately asymmetric, resource-poor, island-based,
or starts with no workers can be completely legal. The author chooses
whether to act on the suggestions. Only the existing strict validation
rules block an invalid scenario from preview/play/hosting.

## Local editor request

```json
{"op":"scenario_lint","requestId":18,"scenario":"<the raw or canonical scenario JSON string>"}
```

The bridge accepts the same bounds and strict V1–V5 scenario parser as
ordinary validation, including raw JSON duplicate-field protection.
Prefer the original string for pasted JSON. A successful response contains
matching `requestId`, `scenario_result:true`, `action:"lint"`, `ok:true`,
the authoritative `canonical` scenario JSON and its SHA-256 `hash`, and
`report`. The report does not contain a second map preview image. It uses
the existing actual opening World construction once, then reads the
authoritative initial terrain, completed objects, player state and existing
fairness metrics. The checker preserves the World region-cache identity
and decoded saved state; the bridge discards the temporary World and
restores the original engine dimensions.

On a strict blocker, the response is `ok:false,error` with the same
validation error as the existing preview/validate operations, and no
partial report. The check cannot run during an active match. Existing
preview, play, import, template and transaction calls are unchanged and
do not calculate diagnostics implicitly. No profile, scenario cache,
relay or file writes occur.

A native client should send its current document revision, retain the
request ID and only present a report if the returned revision/hash and
request match. Warnings and informational findings must not disable
Playtest or Host for an otherwise validated file. Issue seat indices and
map coordinates can locate the affected start or worker; a null seat or
tile indicates a global finding. For group findings, inspect
`details.groups` and the seat table for the affected coordinates. Do not
silently apply any recommended changes.

## Stable report schema

```json
{
  "version":1,
  "summary":{"warning":1,"info":0},
  "issues":[{
    "code":"single-alliance",
    "severity":"warning",
    "seat":null,
    "tile":null,
    "objectives":["housing"],
    "message":"Actual observed condition in readable language.",
    "suggestion":"An actionable, optional correction.",
    "details":{"allianceCount":1}
  }],
  "seats":[{
    "seat":0,
    "tile":[40,40],
    "landGroup":0,
    "workerCount":2,
    "workersWithoutHQRoute":0,
    "workerProducers":1,
    "population":{
      "used":2,"pending":0,"capacity":24,"globalLimit":200,"free":22,
      "workerCost":[48],"workerCanQueue":true,"workerMissingStock":[]
    },
    "nearby":{"stock":[180,300,500],"fields":0,"nearest":[11.3,11.3,8],"oilStock":7200}
  }],
  "landGroups":[{"id":0,"tiles":32000,"seats":[0,1]}],
  "allianceCount":1,
  "fairnessWarnings":[]
}
```

Example values illustrate shape, not recommended thresholds. All seat
indices are zero-based. Tiles are zero-based integer coordinates.
`objectives` names affected canonical declarative IDs where applicable.
Severity is either `warning` or `info`. Strict invalid inputs never
produce advisory reports. Summary counts are exactly the issue counts.

`landGroups` lists only land/finished-bridge terrain components containing
actual start headquarters; each ID is deterministic for that document
and each tile count is measured from the actual terrain. The component
labels ignore removable obstacles such as buildings and resource nodes.
They do not assert that every present route is traversable or that
water transport is impossible. Individual worker-to-own-HQ/town-center
access uses the actual current worker-region and building access checks,
and may change when cities develop.

The worker count is live opening workers outside facilities; queues are
not future forecasts. `workerCanQueue` reports the current worker
producer/eligibility, actual cost and population constraints.
`workerMissingStock` lists whole units currently short by resource name.
Current lack of workers or funds is not proof that future income,
trade, authored grants, or new housing cannot resolve the condition.

Nearby metrics repeat the exact existing fairness measurement: reachable
finite Food/Timber/Steel deposits in a 24-tile radius of the headquarters,
reachable completed own fields, nearest measured deposit distance and
starting oil. It is not a comprehensive measure of wildlife, remote
income, trade, future access or final economic power. V1 uses that same
measurement for this advisory only; its ordinary preview and strict
validation stay unchanged. `fairnessWarnings` contains the existing
fairness comparison messages (which may be informational in a blank
canvas). Enabling `fairStarts:true` continues to make existing failures
strict blockers rather than lint warnings.

## Finding codes and suggestions

| Code | Severity | Actual condition |
|---|---|---|
| `single-alliance` | warning | Every eligible starting seat shares the same actual alliance. Normal first-tick match settlement wins before authored triggers advance. Team 0 normally means free-for-all; use actual alliance grouping, including special map rules. |
| `separate-land-starts` | info on island maps, warning otherwise | More than one land/finished-bridge terrain component contains headquarters. Distinct islands may be intentional. |
| `no-hq-worker-exit` | warning | No legal adjacent worker exit on a V1 opening; this condition already blocks V2+ in ordinary validation. |
| `no-nearby-resource` | info for intentionally blank empty canvas, warning otherwise | No counted reachable nearby finite resource (or completed own field for food). |
| `no-starting-workers` | info | No opening worker, but one may immediately be queued under actual rules. |
| `worker-training-blocked` | warning | No opening worker and no current worker queue eligibility, population space or supplies. Check the actual listed reasons. |
| `opening-population-full` | info | Existing opening workers, but no free population for an additional worker order. |
| `workers-no-hq-route` | info | At least one worker has no current ground route to any owned completed HQ/town center; coordinates identify the first affected worker. Remote camps and transport may be intentional. |
| `nearby-resource-imbalance` | warning | Comparable nonzero nearby finite stock differs by over 3×, using the existing fairness comparison. |
| `nearby-field-imbalance` | warning | Reachable completed field counts differ by over 3× when all starts have fields. |
| `objective-no-completion` | warning | An authored objective has no Complete objective effect in any trigger. Includes its exact ID and audience. Add a reachable completion effect, or remove the unused objective. |
| `objective-dependency-blocked` | warning | One or more triggers require objective completion that no structurally reachable trigger can produce. Triggers sharing the same unsatisfiable prerequisite set are grouped. Details identify trigger IDs, required objective IDs and genuinely unreachable completion IDs. Other effects, including messages and civilian grants, cannot run either. |
| `objective-site-limit` | warning | A declarative completed-site condition exceeds the actual site's permanent ordinary limit or uses a permanently unavailable site. Includes seat, HQ tile, trigger ID and affected completed-objective IDs. Does not guess eventual stock or timer feasibility. |

Objective dependency checks use an optimistic fixed point: every
non-objective condition (timer, site, stock, civilian region, etc.) is
considered potentially satisfiable. An objective is structurally reachable
if at least one trigger completing it has only reachable objective
prerequisites. This respects alternative producers, independent of trigger
order, and the actual audience semantics: private/public audience filters
who sees an objective, not whether another trigger can depend on it.
The check does not predict future supplies, population, player actions,
region access, or actual timing. A null trigger document yields no
structural findings. All supported trigger rows are enabled; unknown
fields like `enabled` still fail ordinary strict validation. These warnings
are local authoring advice only and never change canonical scenario content,
opening state, player reports, or whether a validated file can be hosted.

A report is deterministic for the same validated file and actual installed
civilization set. Fixing a warning is an explicit next authoring action
using regular edits or [atomic edit transactions](SCENARIO_TRANSACTIONS.md),
followed by a new revision check. Templates and authored maps remain
portable files; this report does not change a scenario version or
multiplayer negotiation.

## Native advisory panel (optional editor integration)

`scenario_playability.gd` is a standalone Control for the editor sidebar.
The parent retains the actual draft, request IDs, canonical hash, camera,
and strict validation state. Call `setup(report, context)` with:

- `current_hash` and `report_hash`: lowercase 64-character SHA-256 of the
  current canonical draft and returned report. Both must match; do not
  reuse a previous hash while the current raw revision is unresolved.
- `pending`: true while the exact current request is being checked.
- `error`: returned error (empty when successful); set `strict_error`
  true only for an actual strict validation blocker, not a service error.
- `map_size`: the current actual map dimension; optional `seat_names`
  array of display names in the same zero-based seat order.

The parent must discard out-of-order IDs and responses whose revision or
returned canonical hash does not match. The panel additionally withholds
old findings and map links when hashes mismatch, a request is pending,
or a strict/transport error is present. Refresh emits
`refresh_requested`, and a Locate action emits
`focus_requested(seat:int, tile:Vector2i)` for a bounded current report
coordinate. The parent rechecks revision/scope and moves only the
editor camera; neither signal implies a document change or game order.

Findings are grouped in warnings and information, with severity filters,
actual suggestions and affected objective IDs. Global land-area findings
link to affected seats' reported start tiles. The separate Seats tab
shows measured worker access, queue capacity, missing stock, nearby
resources and actual start labels. There is no automatically applied fix.
The native local TCP regression covers real strict/advisory distinction,
explicit refresh, current/stale focus, 12-seat diagnostics and layouts at
1024×600, 1600×900 and 1920×1080, without a public relay or gameplay changes.

In the native editor, open **Rules → Playability Check…**. The modal locks
other authoring inputs during inspection, and an explicit Refresh checks
the current revision again. Locate returns to the unchanged editor, zooms
and centers on the affected tile only when its ordinary validated preview
shares the exact report hash. Close or Escape preserves the draft/history.
A strict invalid draft can be checked for its validation error, and valid
advisories never disable Playtest or Host after closing the modal.
