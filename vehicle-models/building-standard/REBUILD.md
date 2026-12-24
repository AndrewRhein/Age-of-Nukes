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
| [x] | `lumber` | Lumberyard | 2 × 2 | B-061 | Model done. Add the five stages and pull the log piles and loader in so everything fits the lot |
| [x] | `mill` | Tank factory | 4 × 4 | B-081 | Model done. Add the five stages and fit the lot |
| [x] | `port` | Naval yard | 4 × 4 | B-086 | New. Dry dock, grey hull under construction, yellow portal crane |

### Military (11)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [x] | `camp` | Barracks | 4 × 4 | B-078 | Dormitory block and watch tower |
| [x] | `academy` | Military academy | 4 × 4 | B-079 | Parade front, training tower, lecture hall |
| [x] | `garage` | Vehicle factory | 4 × 4 | B-080 | Row of vehicle bays, an armored vehicle visible inside one |
| [x] | `works` | Artillery factory | 4 × 4 | B-082 | Vaulted boring hall, big gun barrel on a test mount |
| [x] | `airport` | Airfield | 11 × 3 | B-123 | Open hangar on the end of the runway. Moving aircraft pass through it, see Special cases |
| [x] | `heliport` | Helipad | 4 × 4 | B-084 | Raised round pad with lights, small hangar and control cab |
| [x] | `droneBase` | Drone facility | 4 × 4 | B-085 | Rebuilt Dec 23: gabled hangar with a drone on the apron, ground control station with radomes, comms mast with radar, rail launcher |
| [x] | `shipyard` | Advanced shipyard | 5 × 5 | B-087 | Much larger than the naval yard: covered building hall and a submarine or large hull on a slipway |
| [x] | `armory` | Armory | 4 × 4 | B-088 | Rebuilt Dec 23: buttressed concrete arsenal, huge blast-door portal with a missile coming out, hoist tower with jib crane, armor test plate |
| [x] | `research` | Military research center | 4 × 4 | B-089 | Lab block, test dome, antenna |
| [x] | `repair` | Repair depot | 4 × 4 | B-090 | Open service bay, overhead crane, tank on a lift |

### Economy (10)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [x] | `hq` | Headquarters | 5 × 5 | B-056 | The most important building in the base: command tower with antennas |
| [x] | `farm` | Barn | 3 × 3 | B-059 | Modern barn with grain silos |
| [x] | `mine` | Mining camp | 2 × 2 | B-062 | Headframe with winding wheel, ore conveyor |
| [x] | `oil` | Oil pump | 3 × 3 | B-063 | Nodding pumpjack, wellhead, small tank |
| [x] | `refinery` | Refinery | 4 × 4 | B-064 | Distillation columns, spherical tanks, flare stack |
| [x] | `depot` | Warehouse | 3 × 3 | B-065 | High-bay warehouse with loading docks |
| [x] | `dock` | Fishing dock | 4 × 4 | B-067 | Pier with cranes, ice house, moored boat |
| [x] | `university` | University | 4 × 4 | B-068 | Library or clock tower and lecture halls |
| [x] | `power` | Power plant | 4 × 4 | B-069 | Two cooling towers and a turbine hall |
| [x] | `hospital` | Hospital | 3 × 3 | B-070 | White block, rooftop helipad, plain plus sign (no red cross) |

### Defense (10)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [x] | `lookout` | Observation tower | 1 × 1 | B-036 | Tall lattice or concrete mast with a glass cab |
| [x] | `guard` | Guard tower | 2 × 2 | B-037 | Concrete tower with firing slits and roof gun |
| [x] | `bunker` | Machine gun bunker | 2 × 2 | B-038 | Low angled concrete, machine gun slit |
| [x] | `atGun` | Anti-tank emplacement | 2 × 2 | B-039 | Gun in a concrete ring. Moving turret, see Special cases |
| [x] | `flak` | Anti-aircraft emplacement | 2 × 2 | B-077 | Gatling gun on a tower. Moving turret, see Special cases |
| [x] | `samSite` | SAM battery | 3 × 3 | B-041 | Missile launchers and radar on a raised platform |
| [x] | `coastal` | Coastal battery | 3 × 3 | B-042 | Heavy naval gun in an armored house |
| [x] | `lab` | Radar station | 3 × 3 | B-043 | Radar station: one huge dish or dome |
| [x] | `fort` | Military base | 5 × 5 | B-047 | Walled stronghold with corner towers and a keep |
| [x] | `silo` | Nuclear missile silo | 7 × 7 | B-124 | Blast doors in a hardened pad. Moving doors and missile, see Special cases |

### Walls (3 types)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [x] | `wall` | Concrete wall | 1 × 1 | B-044, B-053 | Concrete panels, same on both faces. Straight and corner |
| [x] | `reinforced` | Reinforced wall | 1 × 1 | B-045, B-055 | Heavier, steel-plated. Straight and corner |
| [x] | `gate` | Gate | 1 × 4 | B-046, B-054 | Four tiles, open and closed, plus the version set in a concrete wall |

### Infrastructure (2 standing)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [x] | `outpost` | Watch post | 1 × 1 | B-051 | Small guarded post on stilts |
| [x] | `fieldRepair` | Field repair station | 2 × 2 | B-052 | Canopy with a workshop container and small crane |

### City styles (32)

These stay 32 separate designs. A match picks one per lot. Period styles such as Victorian or Deco keep their character, but look freshly maintained.

| Done | Style | Name | Lot (tiles) | Replaces |
|---|---|---|---|---|
| [x] | `home-colonial` | Colonial House | 2 × 2 | B-091 |
| [x] | `home-victorian` | Victorian House | 2 × 2 | B-092 |
| [x] | `home-spanish` | Spanish Revival House | 2 × 2 | B-093 |
| [x] | `home-modern` | Modern House | 2 × 2 | B-094 |
| [x] | `home-townhouses` | Townhouses | 2 × 2 | B-095 |
| [x] | `home-farmhouse` | Farmhouse | 2 × 2 | B-096 |
| [x] | `home-craftsman` | Craftsman Bungalow | 2 × 2 | B-097 |
| [x] | `home-midcentury` | Mid-Century Modern House | 2 × 2 | B-098 |
| [x] | `flats-prewar` | Pre-war Apartments | 4 × 4 | B-099 |
| [x] | `flats-loft` | Warehouse Lofts | 4 × 4 | B-100 |
| [x] | `flats-terrace` | Terrace Apartments | 4 × 4 | B-101 |
| [x] | `flats-garden` | Garden Apartments | 4 × 4 | B-102 |
| [x] | `flats-deco` | Deco Apartments | 4 × 4 | B-103 |
| [x] | `flats-mission` | Mission Court Apartments | 4 × 4 | B-104 |
| [x] | `office-atrium` | Atrium Office | 3 × 3 | B-105 |
| [x] | `office-chicago` | Chicago Block Office | 3 × 3 | B-106 |
| [x] | `office-corporate` | Corporate Headquarters | 3 × 3 | B-107 |
| [x] | `office-brutalist` | Brutalist Office Block | 3 × 3 | B-108 |
| [x] | `office-tech` | Tech Campus Offices | 3 × 3 | B-109 |
| [x] | `office-classical` | Bank & Trust Headquarters | 3 × 3 | B-110 |
| [x] | `office-drum` | Drum Office | 3 × 3 | B-111 |
| [x] | `office-courtyard` | Courtyard Office | 3 × 3 | B-112 |
| [x] | `shop-diner` | Chrome Diner | 4 × 4 | B-113 |
| [x] | `shop-cinema` | Movie Palace | 4 × 4 | B-114 |
| [x] | `shop-mainstreet` | Main Street Block | 4 × 4 | B-115 |
| [x] | `shop-mall` | Shopping Mall | 4 × 4 | B-116 |
| [x] | `shop-gas` | Gas & Service Station | 4 × 4 | B-117 |
| [x] | `shop-burger` | Drive-In Burger Restaurant | 4 × 4 | B-118 |
| [x] | `shop-bank` | Town Bank | 4 × 4 | B-119 |
| [x] | `shop-hotel` | Roadside Hotel | 4 × 4 | B-120 |
| [x] | `shop-bowling` | Bowling Alley | 4 × 4 | B-121 |
| [x] | `shop-autodealer` | Car Dealership | 4 × 4 | B-122 |

### Ground surfaces (5)

| Done | ID | Building | Lot (tiles) | Replaces | What makes it itself |
|---|---|---|---|---|---|
| [x] | `field` | Agricultural field | 3 × 3 | B-060 | Four growth stages instead of the six states |
| [x] | `road` | Road | 1 × 1 | B-048 | No construction or destroyed art. Straight pieces in two directions |
| [x] | `bridge` | Bridge | 1 × 1 | B-049 | As road |
| [x] | `runway` | Runway | 3 × 3 | B-050 | As road |
| [x] | `pipe` | Pipeline | 1 × 1 | built in code | Joint and links, built in code in `pipeline()` in tools/kit.mjs: lapped steel sections, flanges, sleepers, manifold with handwheel |
| [x] | `oilfield` | Oil field (map art) | 3 × 3 | HUD square only | Not a game type: ground art under every oil reserve. Oil-soaked earth, capped wellhead, puddles, stakes, drums. `visuals.gd` draws it from the start message's `oilFields` |

## Getting them into the game

Work on a branch and open a pull request. Merging to `main` builds and publishes a new PC version.

How it works now (December 2026):

| Part | Where | Now |
|---|---|---|
| Finished picture | `bake/bake.cjs` writes `art/buildings/<id>.png` and `data/building-sprites.json` | Rendered with this kit's own WebGL light, grain and hard shadows, the same as `check.py` |
| Game data | `standardSites()` and `siteStates()` in `tools/kit.mjs` | Reads the committed sheets, fills the catalog and copies each finished frame into the shared atlas as the portrait |
| Construction | `build1` to `build3` | Which stage shows is unchanged: below 30% progress, below 70%, then the third |
| Destroyed | `destroyed1`, then `destroyed2` | `advance_remains` in `visuals.gd` shows `destroyed1` for 4 seconds after the collapse, then `destroyed2` until 60 seconds |
| Live meshes | `atGun`, `flak`, `silo`, `airport` | Built from these files with per-face colors from the kit; their construction, wrecks and portrait come from the sheets |

Each sheet has a row per variant (wall directions and corners, open and closed gates, road directions) and a column per state.
Sheets load in Godot on first use. All six states are scaled and centered by the finished building, the grass patch is dropped,
anything below ground is clipped, the team color is baked from a mask so other blues stay blue, and the fire seats only land on
solid pixels.

**When you change a building,** rebake its sheet and commit the PNG and JSON with the model. CI has no GPU, so it uses what is committed:

```
(cd vehicle-models/building-standard/bake && npm install)
xvfb-run -a -s "-screen 0 1280x1024x24" node vehicle-models/building-standard/bake/bake.cjs only=mill,port
node tools/bake.mjs
```

Leave out `only=` to rebake everything (about two minutes).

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

Do not change gameplay: IDs, costs, health and collision stay as they are in `engine/roster.mjs`. Lot sizes changed once on the owner's word (Dec 23): military production buildings are at least the tank factory's 4 × 4 (barracks, armory, repair depot, helipad and drone facility went from 3 to 4), the market went from 3 to 4 and the warehouse from 2 to 3. The bake fits each model to its lot, so a size change only needs a rebake.

Before you open the pull request, run the bake and the checks listed under "Checks" in the main [README](../../README.md), above all `tools/building_test.mjs` and `tools/kit_test.gd`. Those two describe the old single wreck and sliced stages, so update them on purpose and say so.
