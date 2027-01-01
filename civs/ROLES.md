# Civilization role checklist

[Start here](START_HERE.md) · [Art guide](ART_GUIDE.md) · [Game roster](../ROSTER.md)

Use these IDs as filenames or as keys in `civ.mjs`. For example, `models/tank.glb` works directly. To use `models/breakwater.glb` instead, set `models: { tank: 'breakwater' }`. A custom name alone does not change the model. Run `node tools/civ.mjs ids` for current names. The [roster](../engine/roster.mjs) defines roles and the [baker](../tools/kit.mjs) defines which ones accept custom art.

## Keep a small coverage ledger

Copy this table into your working notes. Use one row per role. Status can be **custom**, **variant**, **shared**, **borrowed** or **unavailable**. Count unique source files separately from role mappings. A passing check for four mappings to one picture still leaves four jobs to distinguish.

| ID | Source | Status | Recognizable by | Check at game zoom |
|---|---|---|---|---|
| `tank` | `models/tank.glb` | Custom | Low turret, central gun | Shots leave the bore during turns |
| `heavyTank` | Shared tank chassis with a new armored turret | Variant | Wide skirt, squared shoulders | Heavier even when standing alone |
| `airport` | Built-in airfield | Shared | Runway and hangar | Aircraft taxi clear of neighboring buildings |

When time is tight, finish frequently seen roles and keep the others clearly recognizable with shared art. Reuse **parts** wherever possible. For example, put the same faction trim and base stonework on four defenses, then fit four different tops.

## Building pictures

Numbers in parentheses are the side length in tiles of the square lot. Verify against the current roster if the game has been rebalanced. All IDs below accept PNG pictures. A supplied `hq` also supplies the town center unless you provide `townCenter`.

| Family | IDs and sizes | Recognition cues |
|---|---|---|
| Leadership | `hq` (5), `townCenter` (5) | Command mast and secure compound versus public square and entrances |
| Housing | `home` (2), `flats` (4), `office` (3) | Small dwelling, repeated balconies, glazed tower |
| Collection | `farm` (3), `lumber` (2), `mine` (2) | Barn doors and produce, saw and log stacks, ore bins and hoist |
| Oil | `oil` (3), `refinery` (4) | Pump mechanism versus tanks and processing towers |
| Commerce and learning | `market` (4), `university` (4) | Loading court versus lecture hall |
| Troops | `camp` (4), `academy` (4), `armory` (4), `fort` (5) | Training yard, drill hall, weapon racks, fortified perimeter |
| Production | `garage` (4), `mill` (4), `works` (4) | Wheeled chassis, tracks and gantry, long barrels and hoist |
| Support | `repair` (4), `fieldRepair` (2), `hospital` (3) | Service bays, portable tools, ambulance entrance |
| Air and sea | `heliport` (4), `port` (4), `shipyard` (5) | Landing pad, slipway, large dry dock and crane |
| Defenses | `guard` (2), `bunker` (2), `samSite` (3), `coastal` (3) | Tall lookout, low firing slit, upward launcher rack, long seaward gun |
| Detection | `lab` (3) | Fixed radar dish. The mobile radar unit is `radar` |

**Keep shared** for `field`, `airport`, `atGun`, `flak`, `reinforced`, `gate`, `silo`, `pipe`, `road`, `bridge` and `runway`. These use surfaces or special rendering paths outside the custom building importer.

## People

Give these roles individual overrides under `soldiers` and `workers` as needed. Use `everyone` separately in each section for shared clothing. See [figure options](README.md#people).

| Group | IDs | Check |
|---|---|---|
| Line and specialist infantry | `rifle`, `mg`, `sniper`, `scout`, `special` | Different weapon lengths, optics, field kit and outlines |
| Heavy weapons | `rocket`, `manpad`, `mortar`, `flamer` | Anti-tank tube, anti-air launcher, mortar and fuel pack |
| Hand to hand | `raider`, `breacher`, and with `specialUnits` `lancer`, `brute`, `krampus`, `shield` | Short weapons and bulk. No firearm in the hands |
| Support | `medic`, `engineer`, `operator` | Aid bag, tools, drone controller |
| Worker outfits | `builder`, `lumberjack`, `miner`, `farmer` | Hammer, axe, pick and hoe remain visible during work |

The `worker` unit draws from its job outfits. The scout dog `dog` keeps its shared model.

## Models

Use [named parts](ART_GUIDE.md#vehicles-ships-and-aircraft) for moving components. Check which special roles your civilization actually offers before spending time on their art.

| Family | Model IDs | Recognition cues |
|---|---|---|
| Transport and reconnaissance | `humvee`, `lav`, `apc` | Compact scout, light gun vehicle, broad troop compartment |
| Armor | `lightTank`, `tank`, `heavyTank`, `superTank` | Increase protection and bulk along the line. Give each a different turret profile |
| Specialist armor | `destroyer`, `flameTank` | Long anti-tank barrel versus short nozzle and tanks |
| Artillery | `arty`, `superArty`, `mlrs` | Elevated gun, heavy gun and rocket pods |
| Air defense | `aa`, `sam` | Twin guns versus missile rack |
| Support | `radar`, `recovery` | Antenna versus recovery boom |
| Trade and food | `trade`, `cargo`, `fishing` | Truck and vessel need removable freight. Keep fishing gear separate |
| Drones | `drone`, `strikeDrone`, `shahed` | Camera, attack payload, one-way profile |
| Helicopters | `apache`, `lift` | Narrow weapons platform versus deep transport body |
| Combat aircraft | `fighter`, `jet`, `cas`, `kamikaze` | Interceptor, strike fighter, close support, one-way plane |
| Large aircraft | `bomber`, `heavyBomber`, `airlift`, `awacs` | Bomb bay, broad wings, cargo ramp, radar disc |
| Light vessels | `boat`, `landing`, `corvette`, `frigate` | Patrol craft, bow ramp, compact escort, larger escort |
| Fleet | `ship`, `cruiser`, `battleship`, `carrier` | Destroyer, missile deck, gun batteries, flight deck |
| Specialist ships | `sub`, `tender` | Low conning tower, repair crane |

**Keep shared** for `fpv`, `seaMine` and `missileSub`. The operator can still have a custom outfit. The **tank destroyer** is `destroyer`, the **naval destroyer** is `ship`, the **trade truck** is `trade` and the **tank factory** is `mill`.

## Three shortcuts worth taking

- Share a basic vehicle chassis and swap turrets, equipment, silhouettes and muzzle points for each job.
- Use a common material palette across a building family, then vary the roof, visible equipment and floor plan. Reserve numbered skins such as `home-2.png` for variations of one job.
- Leave an unfinished role on the shared model or [borrow one](README.md#another-nations-look). Record it so the next chat can replace it without redoing finished work.
