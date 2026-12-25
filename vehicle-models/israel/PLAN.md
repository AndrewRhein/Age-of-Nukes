# Israeli civilization: references and plan

Israel is a new nation at the end of the list in `engine/roster.mjs`. Same method as `russia/PLAN.md` and `france/PLAN.md`. References are what the game draws today: `tools/kit.mjs` for units, `building-standard/buildings/` for buildings. Roles and files are in `roster.json`.

**Status, Dec 25, 2026:** every row below is built. `nation.mjs` lists which file plays which role; `node tools/bake_nation.mjs israel` bakes it.

| Role | Israeli version | Start from | Work |
|---|---|---|---|
| `humvee` | Plasan SandCat with a remote 12.7 mm gun | russia/01-ru-tigr, france/01-fr-vbl | new |
| `lav` | Eitan 8x8 with the 30 mm unmanned turret and a Spike box | france/02-fr-vbci | new |
| `apc` | Zelda, the IDF's M113 with Toga perforated steel side armour and a shielded 12.7 mm gun | ground-vehicles/06-bmp2m, france/03-fr-griffon | new |
| `bradley` | Namer IFV on the Merkava hull, 30 mm unmanned turret, Trophy | ground-vehicles/05-bmp3, france/06-fr-leclerc | new |
| `lightTank` | Sabra light tank (Elbit), 105 mm, low tracked hull | france/06-fr-leclerc, france/04-fr-amx10p | new |
| `tank` | Merkava Mk 4M with Trophy, ball-and-chain curtain under the turret rear | france/06-fr-leclerc, ground-vehicles/01-t90m | new |
| `heavyTank` | Merkava Barak (Mk 5) with extra modular armour (the armour is invented) | 06-il-merkava4 | new |
| `destroyer` | Pereh, the missile carrier disguised as a Magach tank, launcher raised for Spike NLOS, dummy gun | france/08-fr-jaguar, france/09-fr-flame | new |
| `flameTank` | Magach 7 flame tank (invented, Israel has none) | france/09-fr-flame | new |
| `arty` | Ro'em, 155 mm howitzer in an unmanned turret on a 10x10 truck | france/10-fr-caesar | new |
| `mlrs` | PULS (Lahav) rocket launcher, two pods, on an 8x8 truck | france/11-fr-lru, 10-il-roem | new |
| `aa` | Machbet, M113 with the 20 mm Gatling gun, radar and four Stingers | france/12-fr-amx30-dca, 03-il-zelda | new |
| `sam` | Mobile Iron Dome: twenty-cell launcher and a small radar on one 8x8 truck | france/13-fr-crotale, 11-il-puls | new |
| `radar` | EL/M-2084 radar on a truck | france/14-fr-gm200, russia/14-ru-radar | new |
| `recovery` | Nemmera, recovery vehicle on the Merkava hull | france/15-fr-dcl, 04-il-namer | new |
| `truck` | IDF supply truck, bonneted 6x6 with a canvas tilt | france/16-fr-gbc180, russia/16-ru-kamaz | new |
| `trade` | Israeli cab-over semi with a container trailer | france/17-fr-semi | new |
| `fishing` | Jaffa fishing boat, small Mediterranean trawler | france/18-fr-trawler | new |
| `cargo` | Israeli container ship | france/19-fr-cargoship | new |
| `drone` | Hermes 900 | france/21-fr-patroller, vehicles/69-tb2 | new |
| `strikeDrone` | Heron TP (Eitan) with missiles | russia/22-ru-orion, vehicles/39-mq9-reaper | new |
| `apache` | AH-64D Saraf | vehicles/31-ah64e | clean up |
| `lift` | CH-53 Yas'ur 2025 | russia/25-ru-mi8, france/25-fr-nh90 | new |
| `fighter` | F-35I Adir | vehicles/22-f35a | clean up |
| `jet` | F-16I Sufa, two seats, conformal tanks, long spine | vehicles/23-f16c | clean up |
| `cas` | A-4N Ayit, the late Skyhawk with the long tail pipe | france/28-fr-jaguar-a | new |
| `bomber` | F-15I Ra'am, heavy bomb load (Israel has no strategic bomber) | vehicles/24-f15e | clean up |
| `airlift` | C-130J Shimshon | vehicles/36-c130j | clean up |
| `awacs` | G550 Nahshon-Eitam with cheek and tail radars | russia/31-ru-a50, france/31-fr-e3f | new |
| `boat` | Super Dvora Mk III patrol boat | france/41-fr-patrol, russia/41-ru-raptor | new |
| `landing` | Nahshon landing ship with a bow ramp | france/42-fr-edar | new |
| `corvette` | Sa'ar 5 Eilat class | france/43-fr-lafayette, navies/33-il-saar6 | new |
| `frigate` | Sa'ar 6 | navies/33-il-saar6 | reuse |
| `ship` | Reshef class destroyer, 155 m, a larger Sa'ar 6 (invented) | navies/33-il-saar6, france/45-fr-forbin | new |
| `cruiser` | Haifa class missile cruiser, 185 m (invented) | 45-il-destroyer, france/46-fr-colbert | new |
| `battleship` | Negev class battleship, 235 m, three gun turrets, modern radar (invented) | france/47-fr-richelieu, 45-il-destroyer | new |
| `sub` | Dolphin II Tanin class | france/48-fr-suffren | new |
| `missileSub` | Dakar class with a lengthened missile section, 16 opening hatches (the hatches are invented) | france/49-fr-triomphant | new |
| `carrier` | Galil class carrier with a ski jump, F-35I and helicopters on deck, 260 m (invented) | navies/10-fr-cdg, navies/07-uk-qe | new |
| `tender` | Repair ship in the look of the Sa'ar 6 (invented) | france/51-fr-tender | new |
| `rifle` | Rifleman, X95 Tavor, mitznefet helmet cover | france/61-fr-rifle, vehicles/86-il-negev | new |
| `mg` | Negev NG7 gunner | vehicles/86-il-negev | copy, with the new helmet cover |
| `rocket` | Anti-tank soldier with the shoulder-fired Spike SR (vehicles/87-il-spike kneels at a tripod and cannot walk) | france/64-fr-akeron | new |
| `manpad` | Stinger gunner | vehicles/83-ua-stinger, france/65-fr-mistral | new |
| `sniper` | Sniper with the IWI DAN .338 | france/63-fr-sniper | new |
| `mortar` | Soltam 81 mm mortar crewman | france/66-fr-mortar | new |
| `medic` | Combat medic | france/67-fr-medic | new |
| `engineer` | Combat engineer | france/68-fr-sapper | new |
| `scout` | Scout in a bush hat | france/69-fr-scout | new |
| `operator` | FPV operator | france/70-fr-operator | new |
| `special` | Naval commando | france/71-fr-commando, vehicles/94-ru-spetsnaz | new |
| `flamer` | Flamethrower soldier (invented, Israel has none) | france/72-fr-flamer | new |
| `dog` | Belgian Malinois in an olive harness | france/73-fr-dog | recolour |
| `worker` | Builder, lumberjack, miner and farmer; the farmer in a kibbutz bucket hat | france/81 to 84 | new |

Buildings: the 71 that Russia and France have, in `building-standard/israel/<id>.js`, ids `il-<id>`. Roads, bridges, runways, fields, oilfields and pipes stay shared.
