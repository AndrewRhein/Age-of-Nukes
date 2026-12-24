# Russian civilization: references and plan

Traced on Dec 24, 2026 from what the game loads today: `data/atlas.json` (`catalog[*].source`), `tools/kit.mjs` (`vehicles`, `planes`, `guns`, `soldiers`, `navy`, `submarines`, `freight`, `workerSprite`, `standardSites`, `facilities`) and `building-standard/bake/bake.cjs`.

Only these files are references. `buildings-us/` is superseded by `building-standard/buildings/`; the game does not draw it, apart from the Minuteman (`125`) inside the silo.

**Current standard for units:** the realistic generation (graded paint, true proportions, weathering). That is `ground-vehicles/01` to `17` and `21` to `23`, `navies/`, `projectiles/`, `civilians/`. Files `ground-vehicles/18` to `20` and `24` to `36`, and the aircraft in `vehicles/21` to `70`, are the older blocky generation. A Russian model from that generation is a source of facts, not a finished model.

**Status, Dec 24, 2026:** every row below is built and in the game. `nation.mjs` lists which file plays which role; `node tools/bake_nation.mjs russia` bakes it.

## Units

| Role | Drawn today | Russian version | Work |
|---|---|---|---|
| `tank` | ground-vehicles/01-t90m | T-90M | reuse |
| `lightTank` | ground-vehicles/02-t72b3m | T-72B3M | reuse |
| `heavyTank` | ground-vehicles/04-t14-armata | T-14 Armata | reuse |
| `bradley` | ground-vehicles/05-bmp3 | BMP-3 | reuse |
| `apc` | ground-vehicles/06-bmp2m | BMP-2M | reuse |
| `lav` | ground-vehicles/08-btr82a | BTR-82A | reuse |
| `destroyer` | ground-vehicles/10-bmpt | BMPT | reuse |
| `arty` | ground-vehicles/11-2s19m2 | 2S19M2 | reuse |
| `mlrs` | ground-vehicles/13-tornado-g | Tornado-G | reuse |
| `flameTank` | ground-vehicles/14-tos1a | TOS-1A | reuse |
| `aa` | ground-vehicles/15-pantsir-s1 (guns) | Pantsir-S1 | reuse |
| `sam` | ground-vehicles/15-pantsir-s1 (tubes) | Buk-M3, ground-vehicles/17 | reuse |
| `humvee` | ground-vehicles/19-tigr-m (old generation) | Tigr-M | rebuild |
| `radar` | ground-vehicles/15 without its turret | Radar vehicle | new |
| `recovery` | ground-vehicles/09-btr-mdm | BREM-1 | new |
| `truck` | ground-vehicles/13 without its launcher | KamAZ-5350 | new |
| `drone` | vehicles/69-tb2 | Orlan-10 | new |
| `strikeDrone` | vehicles/39-mq9-reaper | Orion | new |
| `apache` | vehicles/31-ah64e | Ka-52 | rebuild |
| `lift` | vehicles/32-uh60m | Mi-8AMTSh | rebuild |
| `fighter` | vehicles/21-f22-raptor | Su-57 | rebuild |
| `jet` | vehicles/22-f35a | Su-35S | rebuild |
| `cas` | vehicles/26-a10c | Su-25SM3 | rebuild |
| `bomber` | vehicles/27-b2-spirit | Tu-160 | rebuild |
| `airlift` | vehicles/37-c17 | Il-76MD | rebuild |
| `awacs` | vehicles/38-e3-sentry | A-50U | new |
| `boat` | navies/39-us-pt | Project 03160 Raptor | new |
| `landing` | ground-vehicles/27-zubr (old generation) | Zubr | rebuild |
| `corvette` | navies/30-se-visby | Project 20380 Steregushchiy | new |
| `frigate` | navies/11-fr-fremm | Admiral Gorshkov | rebuild |
| `ship` | navies/02-us-burke | Project 1155 Udaloy | new |
| `cruiser` | navies/14-cn-type055 | Project 1164 Slava | new |
| `battleship` | navies/03-us-zumwalt | Kirov | rebuild |
| `sub` | navies/38-us-virginia | Yasen-M | new |
| `missileSub` | navies/04-us-ohio | Borei-A, opening hatches | new |
| `carrier` | navies/01-us-ford | Admiral Kuznetsov | rebuild |
| `tender` | navies/40-hospital | Project 320 hospital ship | new |
| `trade` | civilians/30-semi | KamAZ-54901 semi | new |
| `fishing` | civilians/47-fishingboat | Russian trawler | rebuild |
| `cargo` | civilians/48-cargoship | Russian container ship | new |
| `worker` | civilians/01-builder, 05-lumberjack, 07-miner, 03-farmer | four Russian workers | new |
| `rifle` | vehicles/71-us-marine | Ratnik rifleman, AK-12 | new |
| `mg` | vehicles/93-us-m250 | vehicles/73-ru-pkm | reuse, check |
| `rocket` | vehicles/74-us-javelin | vehicles/72-ru-rpg7 | reuse, check |
| `manpad` | vehicles/83-ua-stinger | Verba gunner | new |
| `sniper` | vehicles/95-ru-svd | vehicles/95-ru-svd | reuse |
| `mortar` | vehicles/91-fi-mortar | 2B14 Podnos crewman | new |
| `medic` | vehicles/92-us-medic | Russian medic | new |
| `engineer` | vehicles/101-de-breacher | Russian sapper | new |
| `scout` | vehicles/187-ph-scout | Russian scout | new |
| `operator` | vehicles/75-us-drone-op | Russian FPV operator | new |
| `special` | vehicles/118-us-seal | vehicles/94-ru-spetsnaz | reuse, check |
| `flamer` | vehicles/108-ru-rpo | vehicles/108-ru-rpo | reuse |
| `dog` | built in code | East-European shepherd | recolour |
| `fpv` | built in code | shared | none |

## Buildings

Reference for each is `building-standard/buildings/<id>.js`, the file named by the game ID. All need a Russian version with the same lot, layout and main feature, and all six states.

- **Economy:** hq (also `townCenter`), farm, lumber, mine, oil, refinery, depot, dock, university, power, hospital
- **Military:** camp, academy, garage, mill, works, airport, heliport, droneBase, port, shipyard, armory, research, repair
- **Defense:** lookout, guard, bunker, atGun, flak, samSite, coastal, lab, wall, reinforced, gate, fort, silo
- **Infrastructure:** outpost, fieldRepair
- **City styles:** 8 homes, 6 apartment blocks, 8 offices, 10 shops
- **Shared, no Russian version:** road, bridge, runway, field, oilfield, pipe

`gate.js` changes with the gameplay branch (6 tiles wide, 4-wide door). Start the gate from that version, not from the one before it.
