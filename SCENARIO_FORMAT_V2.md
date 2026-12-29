# Scenario builder: version 2 authored openings

Version 2 extends the [version 1 portable format](SCENARIO_FORMAT.md) with blank terrain, custom starts, explicit civilian opening objects, generated-resource removal, metadata, optional start-resource fairness and declarative objectives. Version 1 files retain their original meaning and multiplayer compatibility. V2 uses the same actual desktop World for validation, preview, local play and multiplayer; no script or external asset can be executed from a scenario file.

## A complete minimal opening example

    {
      "format":"age-of-nukes-scenario",
      "version":2,
      "name":"Two new settlements",
      "description":"Build a city from the ground up.",
      "tags":["city","blank"],
      "template":{"map":"heartland","size":"small","seed":42,"kind":"blank","opening":"minimal","fairStarts":false},
      "rules":{"level":0,"resources":1,"era":0,"pop":200,"victory":"conquest","minutes":30,"reveal":2,"speed":1},
      "seats":[
        {"civ":"builtin:france","team":1,"color":0,"bot":false,"stock":null,"era":null,"start":[40,40]},
        {"civ":"builtin:united-states","team":2,"color":1,"bot":false,"stock":null,"era":null,"start":[140,140]}
      ],
      "terrain":[[80,80,6,"water"]],
      "resources":[[48,48,"food",180],[32,48,"timber",300],[48,40,"steel",500],
                   [148,148,"food",180],[132,148,"timber",300],[148,140,"steel",500]],
      "removals":[],
      "sites":[[0,"home",34,36],[0,"farm",48,37],[1,"home",134,136]],
      "units":[[0,"worker",42,45],[0,"worker",43,45],[1,"worker",142,145],[1,"worker",143,145]],
      "triggers":null
    }

All v1 fields and limits remain unless an explicitly stated V2 extension applies. V2 requires all of the fields above: description can be empty or ≤240 trimmed single-line characters, tags are 0–8 distinct trimmed labels ≤24 characters, and tags sort canonically. Every seat has start:null for the template's generated marker or [x,y] for its own actual zero-based starting tile.

## Template and starts

- Kind generated preserves the existing map's seed, terrain, resources, wildlife and cliffs. Explicit start markers are used before generating the terrain and any opening object, not by teleporting players after generation.
- Kind blank begins as uniform land, with no generated global neutral scatter, cliffs or wildlife. The map key still selects the existing visual style and land/island gameplay classification. Paint water, deep water and land on the canvas. All six actual sizes and up to twelve seats work; V2 terrain runs can cover the actual complete map area, within the existing 16,384 run and 512 KiB input limits.
- Opening standard retains the normal starter kit and hero assignment; minimal creates only a legal Headquarters and its required starting oil reserve for each seat, with no automatic houses, workers, army or starting hero. Use explicit worker/site rows and starting stock to design a civilian-focused scenario. The ordinary simulation can subsequently train units and build cities as usual. The start oil reserve is required to keep existing civic/economy planning valid.
- Custom start centers must be at least 18 tiles from map edges and 32 tiles from other starting centers. Every normal opening footprint and reserve is checked against the actual generated terrain; invalid starts fail with seat and location. Starting aprons, sites, oil fields and units are protected from later terrain painting. A new marker may change generated resources/terrain; the editor must revalidate all authored edits instead of silently moving them.

## Resources and opening assets

- V2 neutral additions extend V1's food/timber/steel rows with oil. An oil addition is [x,y,"oil",stock] and uses the game's actual oil reserve validator, including a clear 3×3 land footprint and required separation. The same 1–20000 stock bound applies. Resource positions are real tiles, not decorative models.
- Removals are [x,y,expectedType], up to 4,096 distinct rows, for generated food, timber, steel or nonstarting oil. The exact expected resource must already exist at the stated tile. Starting aprons and required starting oil reserves remain protected. Removing a node clears its authoritative occupancy; terrain painting and replacement resources follow. A blank template has no generated neutral removals.
- Authored completed civilian sites: [seat,kind,x,y], up to 1,024 rows. Kinds home, flats, office, farm, field, lumber, mine, market, townCenter, university, oil, refinery, hospital, road, bridge, port. Coordinates are requested tile anchors; actual footprint snapping, land/water/shore/oil placement, ownership, era/prerequisites, per-kind limits and unit clearance use the existing validators. No arbitrary building kinds or scripts. Authored sites are opening assets, not purchases during play.
- Authored civilian units: [seat,kind,x,y], up to 4,096 rows. Kinds worker, trade, fishing, cargo. The actual ground/water movement tile must be legal; no two authored units may occupy the same tile. Complete housing/population capacity is checked after placement, so a city can author thousands of workers if enough valid homes are also placed. Stock is the explicit opening amount, not spent again on authored assets.

Preview returns actual bases, authoredSites and authoredUnits with rows [seat,kind,inputX,inputY,actualX,actualY], oilFields [x,y,stock], plus removalMask (base64 row-major bytes: 0 unavailable, 1 food, 2 timber, 3 steel, 4 oil). V1's editMask and resourceMask are still binary; the latter is useful for single-tile resources, while oil requires its additional actual reserve checks. Generated neutral resources are marked for removal only when confirmed removable. Editing an authored resource or asset is a document edit/undo operation rather than an in-game command.

## Optional actual start fairness check

Each seat receives an actual report of reachable finite Food/Timber/Steel stock within 24 tiles of its Headquarters, measured from a legal worker exit using the game's connectivity. The report also counts reachable completed own fields in that range, nearest reachable finite resource distances to a tenth of a tile, and starting oil stock. This is a practical opening check, not a prediction of how strong the final city will be.

With fairStarts false, intentionally asymmetric scenarios remain legal and the preview explains warnings. With it true, a scenario is rejected if any seat lacks nearby reachable Food (or its own completed field), Timber or Steel, or if comparable finite-stock supply varies by more than 3×. Renewable fields are reported separately, not converted to an invented finite stock value; if all starts have fields their counts must also be within 3×. A Headquarters must have an actual worker exit even in an intentionally asymmetric scenario.

The V2 preview returns fairness:{rows:[{seat,stock:[food,timber,steel],fields,nearest:[distanceOrNull,distanceOrNull,distanceOrNull],oilStock}],warnings:[text]}. Failed validations provide the specific reason. Disable fairness to inspect and correct a deliberately uneven layout.

## Declarative objectives and triggers

Triggers is null, or a version-2 document with format age-of-nukes-scenario-triggers, objectives and triggers, as in tools/scenario_triggers_example.json. Its own strict canonical validator checks conditions, bounded civilian/economic effects, message audiences, dependency cycles and limits. The canonical nested document becomes part of the whole scenario SHA256. It is installed once at tick zero after the authored opening, before the normal first sample; the existing deterministic trigger runtime then advances after normal World settlement. No arbitrary executable actions are introduced.

A native trigger panel may call op:"scenario_triggers_validate", document (raw JSON text), seatCount and requestId. The bridge returns scenario_result:true, action:"triggers_validate", ok, document, canonical, hash or error. Actual play sends scenarioObjectives only through the selected player's owner/public filtered report, omitting other players' private objectives, messages and grants. The local snapshot also carries scenarioObjectiveSeat, the exact seat used by that report. The read-only field objective HUD requires this tag to match the current selected/followed seat; an asynchronous Watch follow cannot display an older seat’s report under the new seat. Snapshots with no trigger document omit both fields. Empty trigger panels serialize as null.

## Sharing and version compatibility

V2 uses separate scenario room build token AoN2026122946 and full digest announcement !scenario-v2 <sha256>. V1 remains AoN2026122945 with its original announcement. Identical-file manual import is required before joining. Both versions retain immutable digest-prefix room titles, full anchored announcements, fixed slots/rules and original same-file peer confirmations before play/rejoin. Normal multiplayer rooms remain separately encoded. There is no automatic upload or file transfer, no arbitrary scripts, and no promise of public relay support beyond the pre-existing title/chat/order interface.

For future AI-assisted authoring: first choose a version, template/opening/seed, metadata, seats and starts; use the actual map preview and masks to construct row-run brush transactions, remove only expected generated deposits, place legal civilian assets, check fairness/capacity and validate optional objectives. The returned canonical text and digest are authoritative. All authored rows have deterministic order; the editor can keep document-level undo/redo and brush batches while requesting a debounced actual preview.

## Native authoring workflow

In the Scenario Builder version menu, create a new V2 document or upgrade a current V1 draft explicitly. Import preserves the source version. Paint terrain and neutral additions, use the removal brush only on highlighted removable template deposits, and erase authored layers separately. A player start is placed from that player's seat editor; the service returns the actual validated position. Civilian assets are selected by type and owner and placed with a map click; the preview shows actual snapped sites/units and precise validation errors instead of inventing successful placements. The map setup tabs show the actual current fairness report. All these edits are reversible through the native document history. The objectives/trigger form's JSON adapter validates original text in the actual service before replacing the form, and committing the trigger document is part of scenario undo/redo and canonical validation. The local Playtest/Watch return preserves the same draft and viewport.
