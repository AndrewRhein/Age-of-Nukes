# French civilization: references and plan

France is nation 0 in `engine/roster.mjs` and has drawn the shared set until now. Same method as `russia/PLAN.md`. References are what the game draws today: `tools/kit.mjs` for units, `building-standard/buildings/` for buildings. Roles and files are in `roster.json`.

**Status, Dec 25, 2026:** every row below is built. `nation.mjs` lists which file plays which role; `node tools/bake_nation.mjs france` bakes it.

The shared ground vehicles are Russian machines, so France needs its own for every ground role.

| Role | French version | Start from | Work |
|---|---|---|---|
| `humvee` | Panhard VBL with a 12.7 mm gun ring | russia/01-ru-tigr | new |
| `lav` | VBCI, 25 mm turret, 8x8 | ground-vehicles/08-btr82a | new |
| `apc` | VBMR Griffon, 6x6, remote 12.7 | ground-vehicles/06-bmp2m, 08 | new |
| `bradley` | AMX-10P, tracked, 20 mm | ground-vehicles/05-bmp3 | new |
| `lightTank` | AMX-10 RCR, 105 mm, 6x6 | ground-vehicles/02-t72b3m, 08 | new |
| `tank` | Leclerc XLR | ground-vehicles/01-t90m | new |
| `heavyTank` | Leclerc Evolution, 140 mm (prototype, add-on armour) | ground-vehicles/04-t14-armata | new |
| `destroyer` | EBRC Jaguar, 40 mm and Akeron missiles | ground-vehicles/10-bmpt | new |
| `flameTank` | AMX-30 flame tank (invented, France has none) | ground-vehicles/14-tos1a | new |
| `arty` | CAESAR 6x6, 155 mm | ground-vehicles/11-2s19m2 | new |
| `mlrs` | LRU (tracked rocket launcher) | ground-vehicles/13-tornado-g | new |
| `aa` | AMX-30 DCA, twin 30 mm and radar | ground-vehicles/15-pantsir-s1 | new |
| `sam` | Crotale NG | ground-vehicles/17-buk-m3 | new |
| `radar` | Ground Master 200 truck | russia/14-ru-radar | new |
| `recovery` | DCL, recovery vehicle on the Leclerc hull | russia/15-ru-brem1 | new |
| `truck` | Renault GBC 180, 6x6 | russia/16-ru-kamaz | new |
| `trade` | French cab-over semi | russia/17-ru-semi | new |
| `fishing` | Breton trawler | russia/18-ru-trawler, civilians/47 | new |
| `cargo` | French container ship | russia/19-ru-cargoship, civilians/48 | new |
| `drone` | Patroller | russia/21-ru-orlan10, vehicles/69-tb2 | new |
| `strikeDrone` | nEUROn | russia/22-ru-orion | new |
| `apache` | Tiger HAD | vehicles/65-tiger-had | clean up |
| `lift` | NH90 Caiman | russia/25-ru-mi8 | new |
| `fighter` | Rafale C | vehicles/62-rafale | clean up |
| `jet` | Mirage 2000-5 | russia/27-ru-su35s | new |
| `cas` | SEPECAT Jaguar A | russia/28-ru-su25 | new |
| `bomber` | Mirage IV | russia/29-ru-tu160 | new |
| `airlift` | A400M Atlas | vehicles/66-a400m | clean up |
| `awacs` | E-3F Sentry, CFM56 engines | vehicles/38-e3-sentry | clean up |
| `boat` | Coast patrol boat | russia/41-ru-raptor | new |
| `landing` | EDA-R catamaran | russia/42-ru-zubr | new |
| `corvette` | La Fayette | russia/43-ru-steregushchiy | new |
| `frigate` | FREMM Aquitaine | navies/11-fr-fremm | reuse |
| `ship` | Forbin, Horizon class | navies/11-fr-fremm, russia/45 | new |
| `cruiser` | Colbert, missile cruiser | russia/46-ru-slava | new |
| `battleship` | Richelieu, with modern radar and missiles (invented refit) | russia/47-ru-kirov | new |
| `sub` | Suffren | russia/48-ru-yasen | new |
| `missileSub` | Le Triomphant, 16 opening hatches | navies/12-fr-triomphant, russia/49-ru-borei | clean up |
| `carrier` | Charles de Gaulle | navies/10-fr-cdg | reuse |
| `tender` | Jacques Chevallier support ship as a repair ship | russia/51-ru-irtysh, navies/40 | new |
| `rifle` | Rifleman, HK416F | russia/61-ru-rifle | new |
| `mg` | Minimi gunner | vehicles/80-fr-minimi | reuse, copied so it keeps its camouflage |
| `rocket` | Akeron MP gunner | vehicles/74-us-javelin | new |
| `manpad` | Mistral gunner, from the shoulder (the real one uses a stand) | russia/65-ru-manpad | new |
| `sniper` | FR F2 sniper (`vehicles/81-fr-hecate` lies prone and cannot walk) | vehicles/95-ru-svd | new |
| `mortar` | LLR 81 mm crewman | russia/66-ru-mortar | new |
| `medic` | French medic | russia/67-ru-medic | new |
| `engineer` | French sapper | russia/68-ru-sapper | new |
| `scout` | Mountain scout with the wide beret | russia/69-ru-scout | new |
| `operator` | FPV operator | russia/70-ru-operator | new |
| `special` | Navy commando | vehicles/94-ru-spetsnaz | new |
| `flamer` | Flamethrower soldier (invented, France has none) | vehicles/108-ru-rpo | new |
| `dog` | Belgian Malinois | russia/73-ru-dog | recolour |
| `worker` | Four French workers | russia/81 to 84 | new |

Buildings: the 71 that Russia has, in `building-standard/france/<id>.js`, ids `fr-<id>`. Roads, bridges, runways, fields, oilfields and pipes stay shared.
