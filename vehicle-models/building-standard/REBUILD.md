# Rebuild every building to the standard

The job, from the owner on Dec 23, 2026: "go through every building we currently use and re-build them in this method. Every building should have 3x stages of being built for the building animation, and 2x stages of being destroyed."

Read [README.md](README.md) first. It holds the look and the rules. This file holds the work order, the checklist and what the game needs.

**Scope:** 48 building types. 43 of them stand up and get six pictures each: 3 construction, 1 finished, 2 destroyed. Four of those types have 32 city styles between them. The other 5 are ground surfaces.

## Work order

1. **Pilot.** Finish `lumber` and `mill`, then build `port` from nothing. The naval yard proves that a completely different structure still fits. Show the owner all six states of all three side by side. **Stop until he approves.**
2. **Get the pilot into the game** (next section) and show him a match with all three. **Stop until he approves.**
3. **Everything else,** one table at a time, in the order below. After each table, show one picture of the whole group from the game camera, at the same scale, next to the two examples. Fix what he says, then go on. Tick the boxes here as part of the same commit.
4. When he corrects something that applies to every building, add it to README.md so it is never repeated.

One building at a time, designed for its own job. Do not write a script that stamps out variations of one shape. If you use helpers or subagents, give each one README.md and its own building, and check every result yourself against the examples.

Write each building to `buildings/<id>.js` (city styles: `buildings/<style>.js`). Leave the old models in `../buildings-us` alone. They keep their library IDs.

## Checklist

### Pilot (3)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [ ] | `lumber` | Lumberyard | 2 × 2 | B-061 | Model done. Add the five stages and pull the log piles and loader in so everything fits the lot |
| [ ] | `mill` | Tank factory | 4 × 4 | B-081 | Model done. Add the five stages and fit the lot |
| [ ] | `port` | Naval yard | 4 × 4 | B-086 | New. Dry dock, grey hull under construction, yellow portal crane |

### Military (11)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [ ] | `camp` | Barracks | 3 × 3 | B-078 | Dormitory block, watch tower, flag |
| [ ] | `academy` | Military academy | 4 × 4 | B-079 | Parade front, training tower, lecture hall |
| [ ] | `garage` | Vehicle factory | 4 × 4 | B-080 | Row of vehicle bays, one armored vehicle driving out |
| [ ] | `works` | Artillery factory | 4 × 4 | B-082 | Vaulted boring hall, big gun barrel on a test mount |
| [ ] | `airport` | Airfield | 11 × 3 | B-123 | Open hangar on the end of the runway. Moving aircraft pass through it, see Special cases |
| [ ] | `heliport` | Helipad | 3 × 3 | B-084 | Raised round pad with lights, small hangar and control cab |
| [ ] | `droneBase` | Drone facility | 3 × 3 | B-085 | Launch rail, small arched hangar, drone on a stand |
| [ ] | `shipyard` | Advanced shipyard | 5 × 5 | B-087 | Much larger than the naval yard: covered building hall and a submarine or large hull on a slipway |
| [ ] | `armory` | Armory | 3 × 3 | B-088 | Bunkered magazines with blast doors, shells and missiles |
| [ ] | `research` | Military research center | 4 × 4 | B-089 | Lab block, test dome, antenna |
| [ ] | `repair` | Repair depot | 3 × 3 | B-090 | Open service bay, overhead crane, tank on a lift |

### Economy (10)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [ ] | `hq` | Headquarters | 5 × 5 | B-056 | The most important building in the base: command tower with antennas and flag |
| [ ] | `farm` | Barn | 3 × 3 | B-059 | Modern barn with grain silos |
| [ ] | `mine` | Mining camp | 2 × 2 | B-062 | Headframe with winding wheel, ore conveyor |
| [ ] | `oil` | Oil pump | 3 × 3 | B-063 | Nodding pumpjack, wellhead, small tank |
| [ ] | `refinery` | Refinery | 4 × 4 | B-064 | Distillation columns, spherical tanks, flare stack |
| [ ] | `depot` | Warehouse | 2 × 2 | B-065 | High-bay warehouse with loading docks |
| [ ] | `dock` | Fishing dock | 4 × 4 | B-067 | Pier with cranes, ice house, moored boat |
| [ ] | `university` | University | 4 × 4 | B-068 | Library or clock tower and lecture halls |
| [ ] | `power` | Power plant | 4 × 4 | B-069 | Two cooling towers and a turbine hall |
| [ ] | `hospital` | Hospital | 3 × 3 | B-070 | White block, rooftop helipad, plain plus sign (no red cross) |

### Defense (10)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [ ] | `lookout` | Observation tower | 1 × 1 | B-036 | Tall lattice or concrete mast with a glass cab |
| [ ] | `guard` | Guard tower | 2 × 2 | B-037 | Concrete tower with firing slits and roof gun |
| [ ] | `bunker` | Machine gun bunker | 2 × 2 | B-038 | Low angled concrete, machine gun slit |
| [ ] | `atGun` | Anti-tank emplacement | 2 × 2 | B-039 | Gun in a concrete ring. Moving turret, see Special cases |
| [ ] | `flak` | Anti-aircraft emplacement | 2 × 2 | B-077 | Gatling gun on a tower. Moving turret, see Special cases |
| [ ] | `samSite` | SAM battery | 3 × 3 | B-041 | Missile launchers and radar on a raised platform |
| [ ] | `coastal` | Coastal battery | 3 × 3 | B-042 | Heavy naval gun in an armored house |
| [ ] | `lab` | Radar station | 3 × 3 | B-043 | Radar station: one huge dish or dome |
| [ ] | `fort` | Military base | 5 × 5 | B-047 | Walled stronghold with corner towers and a keep |
| [ ] | `silo` | Nuclear missile silo | 7 × 7 | B-124 | Blast doors in a hardened pad. Moving doors and missile, see Special cases |

### Walls (3 types)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [ ] | `wall` | Concrete wall | 1 × 1 | B-044, B-053 | Concrete panels, same on both faces. Straight and corner |
| [ ] | `reinforced` | Reinforced wall | 1 × 1 | B-045, B-055 | Heavier, steel-plated. Straight and corner |
| [ ] | `gate` | Gate | 1 × 4 | B-046, B-054 | Four tiles, open and closed, plus the version set in a concrete wall |

### Infrastructure (2 standing)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [ ] | `outpost` | Watch post | 1 × 1 | B-051 | Small guarded post on stilts |
| [ ] | `fieldRepair` | Field repair station | 2 × 2 | B-052 | Canopy with a workshop container and small crane |

### City styles (32)

These stay 32 separate designs. A match picks one per lot. Period styles such as Victorian or Deco keep their character, but look freshly maintained.

| Done | Style | Name | Lot (tiles) | Replaces |
|---|---|---|---|---|
| [ ] | `home-colonial` | Colonial House | 2 × 2 | B-091 |
| [ ] | `home-victorian` | Victorian House | 2 × 2 | B-092 |
| [ ] | `home-spanish` | Spanish Revival House | 2 × 2 | B-093 |
| [ ] | `home-modern` | Modern House | 2 × 2 | B-094 |
| [ ] | `home-townhouses` | Townhouses | 2 × 2 | B-095 |
| [ ] | `home-farmhouse` | Farmhouse | 2 × 2 | B-096 |
| [ ] | `home-craftsman` | Craftsman Bungalow | 2 × 2 | B-097 |
| [ ] | `home-midcentury` | Mid-Century Modern House | 2 × 2 | B-098 |
| [ ] | `flats-prewar` | Pre-war Apartments | 4 × 4 | B-099 |
| [ ] | `flats-loft` | Warehouse Lofts | 4 × 4 | B-100 |
| [ ] | `flats-terrace` | Terrace Apartments | 4 × 4 | B-101 |
| [ ] | `flats-garden` | Garden Apartments | 4 × 4 | B-102 |
| [ ] | `flats-deco` | Deco Apartments | 4 × 4 | B-103 |
| [ ] | `flats-mission` | Mission Court Apartments | 4 × 4 | B-104 |
| [ ] | `office-atrium` | Atrium Office | 3 × 3 | B-105 |
| [ ] | `office-chicago` | Chicago Block Office | 3 × 3 | B-106 |
| [ ] | `office-corporate` | Corporate Headquarters | 3 × 3 | B-107 |
| [ ] | `office-brutalist` | Brutalist Office Block | 3 × 3 | B-108 |
| [ ] | `office-tech` | Tech Campus Offices | 3 × 3 | B-109 |
| [ ] | `office-classical` | Bank & Trust Headquarters | 3 × 3 | B-110 |
| [ ] | `office-drum` | Drum Office | 3 × 3 | B-111 |
| [ ] | `office-courtyard` | Courtyard Office | 3 × 3 | B-112 |
| [ ] | `shop-diner` | Chrome Diner | 3 × 3 | B-113 |
| [ ] | `shop-cinema` | Movie Palace | 3 × 3 | B-114 |
| [ ] | `shop-mainstreet` | Main Street Block | 3 × 3 | B-115 |
| [ ] | `shop-mall` | Shopping Mall | 3 × 3 | B-116 |
| [ ] | `shop-gas` | Gas & Service Station | 3 × 3 | B-117 |
| [ ] | `shop-burger` | Drive-In Burger Restaurant | 3 × 3 | B-118 |
| [ ] | `shop-bank` | Town Bank | 3 × 3 | B-119 |
| [ ] | `shop-hotel` | Roadside Hotel | 3 × 3 | B-120 |
| [ ] | `shop-bowling` | Bowling Alley | 3 × 3 | B-121 |
| [ ] | `shop-autodealer` | Car Dealership | 3 × 3 | B-122 |

### Ground surfaces (5)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [ ] | `field` | Agricultural field | 3 × 3 | B-060 | Four growth stages instead of the six states |
| [ ] | `road` | Road | 1 × 1 | B-048 | No construction or destroyed art. Straight pieces in two directions |
| [ ] | `bridge` | Bridge | 1 × 1 | B-049 | As road |
| [ ] | `runway` | Runway | 3 × 3 | B-050 | As road |
| [ ] | `pipe` | Pipeline | 1 × 1 | built in code | Joint and links, built in code |

## Getting them into the game

Work on a branch and open a pull request. Merging to `main` builds and publishes a new PC version.

How it works today:

| Part | Where | Today |
|---|---|---|
| Finished picture | `siteSprite`, `cityLots` in `tools/kit.mjs` | Old models, one flat color per mesh |
| Construction | `stages()` in `tools/kit.mjs`, `art/construction.png` | Finished model cut off at 12%, 45% and 82% height, plus generic scaffold |
| Which stage shows | `visuals.gd`, look for `tile.work` | Below 30% progress, below 70%, then the third |
| Destroyed | `debris()` in `tools/kit.mjs`, `advance_remains` in `visuals.gd` | One squashed, darkened copy for 60 seconds |

What has to change:

1. **Colors and grain.** `collect()` reads one color per mesh, so this kit would come out plain white. At minimum read the per-vertex colors. The approved look also depends on the material grain, the hard shadows and the light from the right, which `raster()` does not have. Baked pictures have to match `reference/`. Rendering the sprites in a browser with the kit's own viewer and committing the PNGs is likely the closest match, because CI bakes with Node only and has no browser. Choose after the pilot and tell the owner why.
2. **Authored stages.** Use `build1` to `build3` in place of `stages()`. Keep the 30% and 70% switch points.
3. **Two destroyed stages.** Show `destroyed1` for about 4 seconds after the collapse, then `destroyed2` until the 60 seconds are up.
4. **One scale.** Scale and center all six states by the **finished** building's bounds, never by their own, or the building will jump and change size.
5. **Drop the grass.** Skip the mesh named `terrain`.

Known traps:

- **Team color.** `sprite.gdshader` recolors every pixel that is clearly blue. Solar panels, blue drums, blue signs and dark glass in this kit would turn team color too. Bake a separate team mask, or shift those blues.
- **Atlas space.** 43 types and 32 styles with six pictures each do not fit in the shared 256-slot sheet. Give buildings their own sheets.
- **Fire and damage.** `fireSeats()` finds smoke positions from the depth buffer of the finished picture. Whatever replaces the raster still has to supply `frame.fire`, `span` and `anchor`.
- **Portraits.** The command panel uses the finished picture as the portrait.
- **Light direction.** Units and the old buildings are lit differently. Until every building is replaced, old and new will look mixed in a match. Tell the owner before merging a partial set.
- **Model list.** `tools/model_index.mjs` scans fixed folders. Add this one so the new models get IDs.

Special cases:

- `atGun` and `flak` have a turning turret and barrel, so they are live meshes with pivots and a muzzle point, not flat pictures. Keep the parts named `turret` and `barrel`.
- `airport` is a live mesh that aircraft taxi through. Keep the opening and the empty groups `hangar_park`, `hangar_mouth` and `runway_end`.
- `silo` has moving `east` and `west` doors and a `missile`.
- Walls and gates need pieces for each direction, and gates an open and a closed version. Both faces look the same.

Do not change gameplay: IDs, lot sizes, costs, health and collision stay as they are in `engine/roster.mjs`.

Before you open the pull request, run the bake and the checks listed under "Checks" in the main [README](../../README.md), above all `tools/building_test.mjs` and `tools/kit_test.gd`. Those two describe the old single wreck and sliced stages, so update them on purpose and say so.
