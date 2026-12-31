# Scenario builder: version 3 existing roster and squad placement

Version 3 extends [version 2 authored openings](SCENARIO_FORMAT_V2.md) with a larger, authoritative palette of ordinary existing game objects and explicit squad groups. The first two scenario formats retain their original meanings. This is scenario layout: it does not add unit types, configure weapon statistics, edit orders, or replace movement/combat rules.

## File changes from version 2

Use the same V2 metadata, template, rules, seats, terrain, resources, removals, sites and optional declarative triggers, with version:3.

Sites retain the existing [seat,kind,x,y] rows. The V3 backend permits additional ordinary, already-existing game buildings with generic placement footprints. The actual engine's site and snap validators, starting era and civilization eligibility, prerequisites, normal per-kind limits and occupied-tile checks remain authoritative. All rows are completed opening assets, not free purchases during play.

A unit row now has five fields: [seat,kind,x,y,group]. The last field is null for individual units (including existing V2 civilian worker/transport rows), or an integer group ID for a unit kind that normally belongs to a squad. The expanded specialist infantry palette creates groups for new placements; old V3–V5 specialist rows with null group remain valid individual placements, preserving their canonical bytes and former population.

Example opening excerpt:

    "version": 3,
    "sites": [[0,"home",32,35],[0,"camp",36,50]],
    "units": [
      [0,"rifle",50,50,1],
      [0,"rifle",51,50,1],
      [0,"rifle",52,50,1],
      [0,"medic",58,53,null],
      [0,"worker",42,45,null]
    ]

The rifle rows are three members of one existing game's squad; the others are ordinary individual objects. The schema does not contain health, damage, range, equipment, target coordinates, orders, cooldowns, arbitrary attributes or scripts.

Group IDs are integers 1–4096, scoped per seat. Members must use the same existing squad kind, have no more members than that kind's normal squad size, and fit together within the game's existing squad leash on connected walkable ground. Partial squads are permitted. The engine assigns actual internal squad IDs deterministically. A full squad uses the normal population accounting; the palette shows its full squad population and member count.

Ground rows must be on ordinary legal movement tiles, not occupied building tiles, and satisfy the same generic starting clearance constraints used by normally spawned ground objects (symmetric conservative clearance for larger vehicles). Authored objects use actual existing type, default state and player ownership. They receive no custom actions or targeting behavior. Population/civilization/era constraints remain enforced across both the original template's assets and authored rows.

Canonical sorting remains row-major by semantic seat, with group IDs included in the content hash. Reordering equivalent authored rows is not a new scenario; changing a group changes its identity. To explicitly convert a V2 file to V3, change version to 3 and append null to each existing civilian unit row, then validate again. Imported V1 and V2 files are never silently upgraded.

## Authoritative placement palette

The editor asks the current desktop engine for the actual allowed roster:

    { "op":"scenario_palette", "version":3, "civ":"builtin:france", "era":1, "requestId":1 }

The reply is a normal scenario result with action:"palette", ok, version, sites, units and limitations. Each site has id, display name, category, footprint [width,height], age, existing per-kind limit or null, surface flag, terrain class (land, shore, water-crossing, oil-field), required site/research labels, available and reason. Units provide id, name, category, full-squad/individual population cost, normal squadSize (0 for individual units), requiresGroup, terrain, suggested brush spacing, age, per-kind limit, prerequisite labels, available/reason.

The catalog is intentionally a finite explicit allowlist. It checks existing permanent nation restrictions and era; an authored document still goes through full actual-world validation, including final prerequisites and placement. It does not expose weapon statistics or behavior. Only the listed ordinary existing ground roster and V2 civilian transport are supported. Aircraft, most naval objects, complex berth/deployment/transient/strategic assets, heroes and special gate/airfield/runway/pipe layouts are not part of this version. The UI should hide or clearly disable unsupported entries. Existing wildlife has gameplay behavior and is not treated as an inert decorative prop.

V3 preview preserves V2 terrain, removal masks, oil fields, fairness and snapped authored site rows. authoredUnits rows have [seat,kind,inputX,inputY,actualX,actualY,group] so the editor can display actual placements and group identity, undo full group brush transactions, or edit a partial squad without inventing a simulation order. The selected-seat local playtest and Watch initialize the actual field, including those groups.

## Compatibility and testing

Scenario V3 uses build token AoN2027010134 and announcement !scenario-v3 followed by the full SHA256 digest. V2 uses AoN2027010133 and V1 uses AoN2027010132. The canonical documents and ordinary room format are unchanged. Peers must use matching deterministic rules. Preimport the identical scenario file on each computer; no automatic file transfer. Every peer verifies the original full digest before field simulation, and saved matches retain group identities with all other opening/trigger state.

The engine's version-3 tests exercise actual 12-seat scenarios on all six map sizes, a real Colossal authored 2,000-unit opening including 120 groups and civilian workers, legal housing/population, rejected invalid/unsupported objects and groups, canonical twins/save state, and the actual desktop palette/preview/playtest bridge. These are authored opening and consistency tests, not combat or real-world weapon performance tests.
