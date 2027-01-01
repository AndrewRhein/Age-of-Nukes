# Scenario builder V5: named civilian arrival and dwell regions

V5 extends the portable scenario format with **named rectangular regions**
and continuous civilian presence conditions. Authors can design tasks
such as moving a worker to a town square, keeping two workers at a civic
project for a period, gathering civilian cargo vessels in a harbor, or
starting a second regional task after completing an earlier objective.
No arbitrary scripts, custom actions, orders, targeting, weapon mechanics
or live hidden-state packets are introduced.

V5 keeps the complete [V4 authored layout and placement schema](SCENARIO_FORMAT_V4.md)
unchanged, including generic owned facilities and ready berths. Set the
outer `version` to 5 explicitly. The existing `triggers` property can
still be null, or the existing trigger-document version 2 from V2–V4
(with exactly the same behavior), or the new trigger-document version 3.
V1–V4 cannot contain new regional conditions and will not silently upgrade.
Their existing canonical bytes, hashes, runtime state and ordinary
multiplayer behavior stay unchanged.

## Regional trigger document

For a complete portable original V5 example, see
[tools/scenario_v5_regions_example.json](tools/scenario_v5_regions_example.json).
The nested trigger value is a version-3 document with these fields:

```json
{
  "format":"age-of-nukes-scenario-triggers",
  "version":3,
  "regions":[
    {"id":"town_yard","name":"Town yard","x":57,"y":43,"width":6,"height":8}
  ],
  "objectives":[
    {"id":"arrival","audience":0,"title":"Private arrival",
     "description":"Keep one worker at the town yard for 18 seconds."},
    {"id":"dwell","audience":"all","title":"Civic phase",
     "description":"Maintain the presence for another half second."}
  ],
  "triggers":[
    {"id":"arrive","name":"Town yard arrival",
     "when":[{"kind":"civilianRegion","seat":0,"region":"town_yard",
              "unit":"worker","atLeast":1,"holdTicks":180}],
     "effects":[{"kind":"complete","objective":"arrival"}]},
    {"id":"phase","name":"Second civic phase",
     "when":[{"kind":"objectiveComplete","objective":"arrival"},
             {"kind":"civilianRegion","seat":0,"region":"town_yard",
              "unit":"worker","atLeast":1,"holdTicks":5}],
     "effects":[{"kind":"complete","objective":"dwell"},
                {"kind":"message","audience":"all","title":"Civic milestone",
                 "text":"The town yard task is complete."}]}
  ]
}
```

The shape and bounds of all existing objectives, conditions and effects
are otherwise unchanged. The new `regions` field is required for a
version-3 trigger document (it may be empty when no region condition is
used). It contains at most 16 distinct IDs of up to 32 lowercase letters,
digits, underscore or hyphen, starting with a letter. Names are plain
single-line text up to 80 characters. The integer x/y top-left tile and
positive width/height must fit entirely inside the **actual** map edge,
including the actual expansion for a crowded seat layout. No clipping
or fractional coordinates. Named regions may overlap intentionally.
Canonical regions sort by ID, so equivalent named definitions in a
different input order have the same hash; trigger and effect order retains
its existing authored semantics.

A `civilianRegion` condition has precisely the fields shown:
- `seat`: zero-based eligible owning seat.
- `region`: ID of one of the named rectangles.
- `unit`: `worker`, `trade` (civilian trade vehicle), `fishing`, `cargo`
  (civilian freight vessel), or `any` (these four roles only).
- `atLeast`: required simultaneous count from 1 to 2,000.
- `holdTicks`: consecutive qualifying ticks from 1 to 216,000. Ten game ticks
  equal one simulation second; game speed changes wall-clock duration,
  not the authored number of ticks.

The object's actual position is inside when
`x <= position.x < x + width` and `y <= position.y < y + height`.
Only living owned approved civilian objects outside a facility or
transport count; units of other seats, dead/inside/support objects and
all other roster types are excluded. At least one eligible tick is
needed; a unit initially in the region can satisfy `holdTicks:1` on the
first actual game tick. Entering and leaving between sampled ticks does
not complete a dwell. Different eligible civilians may sustain the
required count; it is not a single tracked unit identity.

The existing trigger `when` list is still an AND of at most four
conditions. For each unfired trigger, the ordinary non-region conditions
are evaluated on the original pre-effect state. If any are false, all
its region dwell counters reset. During a qualifying phase, each region
condition receives its own consecutive-presence counter. If the measured
count falls below that condition's threshold, that counter resets to
zero. A trigger becomes ready only when all its guards and required
dwell thresholds are satisfied on the same tick. Once fired, the
existing one-shot effect behavior applies. Effects cannot satisfy a
later trigger on the same tick: an `objectiveComplete` dependency starts
the next phase no earlier than the next actual tick. Losing/forfeiting
the required seat stops its count.

This lets the designer make civic chains with existing timers, stock
thresholds, completed civilian site conditions and prerequisite
objectives, without executable branching code. Ordinary victory
settlement retains priority. Region occupancy does not alter movement,
visibility, resource income, combat, or the world terrain.

The engine groups active queries by actual seat and region, scans
approved civilian objects only and reuses each count for any conditions
that share that query. No region scan is required by ordinary matches or
legacy trigger-document version 2. The existing 16 objective / 32 trigger /
4 condition / 4 effect per trigger / 64 total effects and 64 KiB trigger
document bounds remain. Progress is only bounded per-condition tick
counters in version-3 trigger state. It is retained by deterministic
clone, binary save/rejoin and timeline rewind. Out-of-range or malformed
regional progress in a saved checkpoint is rejected by the existing
verified rejoin loader (which can replay the matching file/timeline);
the local checkpoint is not an authentication or anti-cheat guarantee.

## Native editor and local validation

V5 uses the existing V4 placement palette and actual World opening.
`scenario_preview` returns the normal actual terrain, base, authored
asset, berth and fairness fields plus `authoredRegions` only for V5.
Its array contains the canonical named rectangle rows from the authored
trigger document, or an empty array if there are no version-3 regions.
These are static editor annotations, not in-game live occupancy data.

The existing standalone `scenario_triggers_validate` request can validate
a V3 trigger document when the author explicitly supplies V5 context and
the actual edge from the current map preview:

```json
{"op":"scenario_triggers_validate","requestId":28,"scenarioVersion":5,
 "seatCount":2,"mapEdge":184,"document":"<raw version-3 trigger JSON string>"}
```

The validator returns the existing action `triggers_validate`, matching
request ID, canonical nested document/hash or error. The whole scenario
validator independently derives the real dimensions and never trusts a
caller-supplied edge. Ordinary version-2 standalone validation is unchanged
when the new context is omitted. Use raw JSON text for duplicate-field
detection. A future native editor can select a region rectangle, give it
an ID/name, and add a civilian-region condition with seat, allowed role,
count and hold time. Existing objective IDs and messages remain editable.
The V5 backend does not itself add native editor controls.

Atomic `scenario_apply` can set an entire validated new trigger document
with `set_triggers`; its version/map context is derived from the current
draft. Named rectangles are not copied by civilian region-copy operations.
After changing map dimensions/seat layout, explicitly update or clear
any now-out-of-bounds region document before final validation.

Actual play returns existing owner/public scenario objective status and
explicitly authored messages only. Report version is 3 for the
version-3 trigger document and retains version 2 for legacy trigger
documents, with the same objective/message/grant/outcome shape. No live
query counts, dwell counters, hidden conditions, rectangle coordinates or
another owner's private objectives/grants are sent to the battlefield HUD.
The portable file itself is shared explicitly by its author; this does
not conceal its authored definitions from players who import that file.

## Multiplayer versioning and verification

V5 uses scenario-only room protocol **AoN2027010215** and full digest
declaration `!scenario-v5 <sha256>`. V1–V4 use AoN2027010211–AoN2027010214. Ordinary rooms use AoN2027010210.
All six reject earlier builds with different deterministic gameplay rules.
Matching canonical manual import, immutable title digest prefix and full
on-wire confirmation, fixed setup, and historical replay/rejoin rules
are the same as before. Old builds reject V5 instead of entering an
unrecognized match. New builds can still host prior-version files with
matching current-build peers. No scenario data or path is sent to the relay.

The desktop gate runs the actual V5 World and local TCP test files.
For development, `tools/scenario_v5_legacy_compare.mjs <exact-pre-V5-backend>`
compares the frozen former backend with the new one by canonical documents,
preview, and decoded saved World graphs, not inference from a version
number.

The V5 actual two-bridge peer test adapter is
`tools/scenario_v5_peer_cases.mjs`. It is designed for the shared existing
`tools/scenario_multiplayer_qa.mjs` local relay QA harness, which lives on
the separate integrated verification branch. Integrate the following
small hooks when that shared harness is available; do not duplicate it:

- Import `registerV5Cases` from `./scenario_v5_peer_cases.mjs`.
- In the fake relay setup-order fault table, add `wrongV5Version`
  replacing `!scenario-v5 ` with `!scenario-v4 ` for only the guest setup
  command, just like the previous version mismatch cases.
- After the existing `scenarioV4` fixture/legacy cases, and before
  `ordinary-room`, invoke:

```js
if(only.startsWith('v5-'))await registerV5Cases({
  runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,
  importFile,joinFile,ready,prepareMatch,launchMatch,awaitConfirmations,
  confirmations,initFor,tickFor,first,readCheckpoint,restart,waitFor,ok,no,
  legacyFixtures:[[1,scenarioBase],[2,scenarioV2],[3,scenarioV3Civilian],[4,scenarioV4]]
})
```

Use `AON_SCENARIO_CASE=v5-region-rejoin`, `v5-version-mismatch` or
`v5-legacy-v1-peer` through `v5-legacy-v4-peer`. Set the existing
`AON_SCENARIO_V1_BACKEND` ... `AON_SCENARIO_V4_BACKEND` variables to the
exact frozen actual previous-version checkouts for mismatch/compatibility
cases. The test uses two separate actual desktop TCP bridge processes
and separate identities/caches with an isolated loopback HTTP relay
double. It deliberately does not claim contact with or deployment to a
public relay.
