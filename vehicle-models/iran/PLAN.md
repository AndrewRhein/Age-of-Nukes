# Iranian civilization: references and plan

Iran is a new nation at the end of the list in `engine/roster.mjs`. Same method as `israel/PLAN.md`. References are what the game draws today: `tools/kit.mjs` for units, `building-standard/buildings/` for buildings. Roles and files are in `roster.json`.

**Status, Dec 25, 2026:** every row below is built. `nation.mjs` lists which file plays which role; `node tools/bake_nation.mjs iran` bakes it.

The owner asked for Iran to be **especially stereotypical**: the national look is pushed hard in architecture, ornament, paint and hardware. The people are as serious as every other nation's soldiers and workers.

| Role | File | Iranian version | Start from | Work |
|---|---|---|---|---|
| `humvee` | 01-ir-safir | Safir jeep, long bonnet, hard roof with a shielded 12.7 mm DShK on a ring (`T`, `GN`) | israel/01-il-sandcat, russia/01-ru-tigr | new |
| `lav` | 02-ir-makran | Makran, the BTR-60 hull rebuilt with a 30 mm unmanned turret, eight wheels | ground-vehicles/08-btr82a, israel/02-il-eitan | new |
| `apc` | 03-ir-boragh | Boragh tracked carrier with a shielded 12.7 mm gun | israel/03-il-zelda, ground-vehicles/06-bmp2m | new |
| `bradley` | 04-ir-bmp2 | Iranian BMP-2 with side skirts and a Toophan missile launcher on the turret | ground-vehicles/06-bmp2m | clean up, repaint |
| `lightTank` | 05-ir-tosan | Tosan light tank, from the Scorpion, 90 mm gun | france/06-fr-leclerc, israel/05-il-sabra | new |
| `tank` | 06-ir-karrar | Karrar, T-72 hull with a welded wedge turret, reactive tiles, bar armour at the rear, remote machine gun | ground-vehicles/01-t90m, israel/06-il-merkava4 | new |
| `heavyTank` | 07-ir-zulfiqar3 | Zulfiqar 3, large slab-sided welded turret, 125 mm gun, skirts | 06-ir-karrar, israel/07-il-barak | new |
| `destroyer` | 08-ir-toophan | Boragh missile carrier, raised box of four Toophan missiles (`GN`) | 03-ir-boragh, israel/08-il-pereh | new |
| `flameTank` | 09-ir-flame | Safir-74 (T-55 with reactive tiles) with a flame gun (the flame gun is invented) | france/09-fr-flame, israel/09-il-flame | new |
| `arty` | 10-ir-raad2 | Raad-2 tracked 155 mm howitzer, big box turret | ground-vehicles/11-2s19m2 | new |
| `mlrs` | 11-ir-fajr5 | Fajr-5, four huge 333 mm rocket tubes on a 6x6 truck | israel/11-il-puls, ground-vehicles/13-tornado-g | new |
| `aa` | 12-ir-zu23 | Aras 4x4 pickup truck with a remote twin ZU-23 cannon on the bed | israel/12-il-machbet, 01-ir-safir | new |
| `sam` | 13-ir-khordad | 3rd Khordad: three Taer missiles on a turning rail launcher with a radar face, 6x6 truck | ground-vehicles/17-buk-m3, israel/13-il-irondome | new |
| `radar` | 14-ir-meraj | Meraj-4 phased array radar on a truck, large turning panel (`T`) | israel/14-il-mmr | new |
| `recovery` | 15-ir-arv | Recovery vehicle on the T-72 hull, crane, winch, blade | israel/15-il-nemmera, 06-ir-karrar | new |
| `truck` | 16-ir-neynava | Neynava 6x6 cab-over army truck with a canvas tilt | israel/16-il-reo, russia/16-ru-kamaz | new |
| `trade` | 17-ir-semi | Old round-nosed Mercedes-type truck, the classic Iranian highway truck, painted orange-red with a decorated front, container trailer | israel/17-il-semi | new |
| `fishing` | 18-ir-lenj | Lenj, the wooden Persian Gulf dhow with a high carved stern and raked bow | israel/18-il-fisher | new |
| `cargo` | 19-ir-cargoship | Iranian container ship, turquoise-green hull, white house aft | israel/19-il-cargoship | new |
| `drone` | 21-ir-mohajer6 | Mohajer-6, twin booms, pusher propeller | vehicles/69-tb2, israel/21-il-hermes900 | new |
| `strikeDrone` | 22-ir-shahed149 | Shahed-149, large long-wing drone with V tail and missiles | israel/22-il-herontp, vehicles/39-mq9-reaper | new |
| `fpv` | 23-ir-shahed136 | Shahed-136, the delta-wing one-way attack drone with wingtip fins and a rear propeller | own work | new |
| `apache` | 24-ir-toufan | Toufan 2, the upgraded AH-1J Cobra with flat canopy and three-barrel cannon | vehicles/35-ah1z | new |
| `lift` | 25-ir-chinook | CH-47C Chinook in desert paint | vehicles/33-ch47f, israel/25-il-yasur | clean up |
| `fighter` | 26-ir-f14 | F-14A Tomcat in tan, brown and green, wings forward, Phoenix-type missiles | israel/29-il-raam, vehicles/25-fa18e | new |
| `jet` | 27-ir-saeqeh | Saeqeh, the F-5 with two canted tails | vehicles/25-fa18e, israel/27-il-sufa | new |
| `cas` | 28-ir-f4 | F-4E Phantom II in tan, brown and green, bombs under the wings | israel/28-il-ayit, 26-ir-f14 | new |
| `bomber` | 29-ir-su24 | Su-24MK, swing wing half forward, heavy bomb load | vehicles/42-su34, 26-ir-f14 | new |
| `airlift` | 30-ir-c130 | C-130H with four-blade propellers in desert camouflage | israel/30-il-shimshon | clean up |
| `awacs` | 31-ir-il76 | Il-76 radar aircraft with a dish | russia/31-ru-a50 | new |
| `boat` | (existing) | Armed speedboat with a rocket launcher | navies/29-ir-speedboat | reuse |
| `landing` | 42-ir-karbala | Karbala class landing craft with a bow ramp | israel/42-il-nahshon | new |
| `corvette` | 43-ir-catamaran | Catamaran missile corvette, faceted, angled missile cells, helicopter deck, 65 m | navies/28-ir-jamaran, israel/43-il-saar5 | new |
| `frigate` | (existing) | Jamaran, Moudge class | navies/28-ir-jamaran | reuse |
| `ship` | 45-ir-destroyer | Large destroyer grown from the Jamaran, 140 m, phased array mast (invented) | navies/28-ir-jamaran, israel/45-il-destroyer | new |
| `cruiser` | 46-ir-cruiser | Missile cruiser, 180 m, rows of slanted anti-ship missile tubes (invented) | 45-ir-destroyer, israel/46-il-cruiser | new |
| `battleship` | 47-ir-battleship | Battleship, 235 m, three gun turrets, banks of missile tubes (invented) | israel/47-il-battleship, 46-ir-cruiser | new |
| `sub` | 48-ir-fateh | Fateh class coastal submarine, grown a little for its role | israel/48-il-tanin | new |
| `missileSub` | 49-ir-missilesub | Missile submarine from the Kilo hull with a long missile section, 16 opening hatches (invented) | israel/49-il-dakar | new |
| `carrier` | 50-ir-dronecarrier | The Bagheri type drone carrier: converted container ship, angled deck and ski jump, delta drones and jets on deck, 240 m | israel/50-il-carrier | new |
| `tender` | 51-ir-makran | Makran type base ship, a converted tanker with cranes, workshop containers and speedboats on deck | israel/51-il-tender | new |
| `rifle` | 61-ir-rifle | Rifleman with an AK type rifle, desert camouflage, checked scarf | vehicles/129-ir-manpads, israel/61-il-rifle | new |
| `mg` | 62-ir-gunner | Gunner with a PKM | vehicles/73-ru-pkm, 61-ir-rifle | new |
| `sniper` | 63-ir-sayyad | Sniper with the AM-50 Sayyad heavy rifle, held at the low ready | vehicles/148-ir-irgc, israel/63-il-sniper | new |
| `rocket` | 64-ir-rpg | Anti-tank soldier with an RPG-7 and spare rounds on the back | vehicles/72-ru-rpg7 | new |
| `manpad` | (existing) | Misagh-2 gunner | vehicles/129-ir-manpads | reuse |
| `mortar` | 66-ir-mortar | 81 mm mortar crewman | israel/66-il-mortar | new |
| `medic` | 67-ir-medic | Combat medic, plain white armband, no crescent | israel/67-il-medic | new |
| `engineer` | 68-ir-sapper | Combat engineer | israel/68-il-sapper | new |
| `scout` | 69-ir-scout | Mountain scout, field cap, scarf over the shoulders, long Dragunov-type rifle | israel/69-il-scout | new |
| `operator` | 70-ir-operator | Drone operator | israel/70-il-operator | new |
| `special` | 71-ir-takavar | Takavar naval commando, green beret | israel/71-il-commando | new |
| `flamer` | 72-ir-flamer | Flamethrower soldier | israel/72-il-flamer | new |
| `dog` | 73-ir-dog | Sarabi mastiff, tawny with a black mask, tan harness | israel/73-il-dog | new |
| `worker` | 81-ir-builder, 82-ir-lumberjack, 83-ir-miner, 84-ir-farmer | Builder, lumberjack, miner and farmer; the farmer in a tall felt Qashqai hat, wide black trousers and waistcoat | israel/81 to 84 | new |

Names after another nation are in that nation's `vehicles/` folder, for example `israel/vehicles/02-il-eitan.js`; `vehicles/`, `navies/` and `ground-vehicles/` are the shared folders.

## Buildings

In `building-standard/iran/<id>.js`, ids `ir-<id>`. Roads, bridges, runways, fields, oilfields and pipes stay shared. The main masses, plan and main feature of the US building stay; this column says what the Iranian dress adds. The sign words are checked Persian.

| Building | Iranian version | Sign |
|---|---|---|
| `hq` | Command complex: turquoise dome on a tiled drum over the main block, tall tiled portal as entrance, broadcast tower with a round pod instead of the square one | ستاد |
| `camp` | Barracks: buff brick with pointed window bays, stepped merlons, tiled gate portal; watch tower with a wind-tower top | پادگان |
| `academy` | Officer school: columned hall with double-bull capitals (Persepolis), wide stair, turquoise dome | دانشکده افسری |
| `garage` | Vehicle factory: row of brick barrel vaults with tiled front arches | خودروسازی |
| `mill` | Tank factory: brick vaults in place of the saw teeth, giant pointed tank door framed in tile | کارخانه تانک |
| `works` | Artillery factory: brick and sand concrete, tall gun hall, tiled gable arches | توپ سازی |
| `airport` | Airfield: hangar with a tiled pointed-arch front, tower with a small turquoise dome | فرودگاه |
| `heliport` | Helipad: pad and hangar, brick vault, tiled control room | بالگرد |
| `droneBase` | Drone facility: sand concrete tunnels in a rocky mound with tiled portals, delta drones on their launch racks | پهپاد |
| `port` | Naval yard: brick arcades, big crane, wind towers | نیروی دریایی |
| `shipyard` | Advanced shipyard: gantry over a catamaran hull, tiled gate | کشتی سازی |
| `armory` | Armory: thick mud-brick keep with round corner towers and stepped merlons, like a desert citadel | زرادخانه |
| `research` | Military research center: white rings and turquoise glazed dome, centrifuge hall | پژوهشگاه |
| `repair` | Repair depot: two pointed work bays, crane | تعمیرگاه |
| `hospital` | Hospital: white and turquoise, portal, courtyard roof garden, no crescent: use a plain white H or the word | بیمارستان |
| `farm` | Barn: vaulted mud-brick barn, round pigeon tower as the silo, wind tower | مزرعه |
| `lumber` | Lumberyard: poplar poles, carved wooden columns, turquoise door frames | چوب بری |
| `mine` | Mining camp: headframe on a brick arcade base, domed ore store | معدن |
| `oil` | Oil pump: pump jack with a brick valve house and a small gas flare | نفت |
| `refinery` | Refinery: columns and flare stack with turquoise bands, brick control house with an arcade | پالایشگاه |
| `depot` | Warehouse: caravanserai, thick brick walls with a tiled gate and round corner towers | انبار |
| `dock` | Fishing dock: wind-tower boathouse, wooden lenj rib frame | شیلات |
| `university` | University: grand gate of white flared concrete ribs, tiled portal, dome | دانشگاه |
| `power` | Power plant: cooling towers with rings of turquoise tile pattern, brick turbine hall with pointed bays | نیروگاه |
| `lookout` | Observation tower: tall wind tower with a lookout loggia |  |
| `guard` | Guard tower: round citadel tower of mud brick with merlons |  |
| `bunker` | Machine gun bunker: low mud-brick and concrete dome with slits |  |
| `outpost` | Watch post: small domed brick post with a mast |  |
| `atGun` | Anti-tank emplacement: ring of mud-brick merlons and earth baskets round the gun (names T/TG/BG as in the original) |  |
| `flak` | Anti-aircraft emplacement: same family, twin gun |  |
| `samSite` | SAM battery: long tan missile tubes on erector trucks form, tiled control bunker |  |
| `coastal` | Coastal battery: slanted missile boxes in a rock shelter with tiled mouth |  |
| `lab` | Radar station: turquoise tiled radome on a brick drum |  |
| `fort` | Military base: a whole mud-brick citadel, corner towers, keep with dome | ارگ |
| `fieldRepair` | Field repair station |  |
| `silo` | Missile silo: tan missile with brown bands, sliding doors, tiled launch portal (names east/west/missile as in the original) | موشک |
| `wall` | Concrete wall: buff brick wall with stepped merlons and a turquoise tile strip |  |
| `reinforced` | Reinforced wall: thick mud-brick wall with buttress towers |  |
| `gate` | Gate: tiled pointed-arch gate between two round towers |  |
| `home-colonial` | Qajar mansion: tall columned porch, coloured glass lattice windows, stucco, low hipped roof |  |
| `home-craftsman` | Gilan house: timber balconies on carved posts, broad red-tile roof, white walls |  |
| `home-farmhouse` | Yazd farmhouse: mud brick, domed roofs, one tall wind tower |  |
| `home-midcentury` | 1960s Tehran villa: buff brick, turquoise panels, round porthole, evaporative cooler |  |
| `home-modern` | North Tehran villa: white marble, dark glass, turning timber boxes |  |
| `home-spanish` | Courtyard house: arcade round a turquoise pool, small domes |  |
| `home-townhouses` | Masuleh row: stepped ochre houses with wooden windows, roof of one is the terrace of the next |  |
| `home-victorian` | Abyaneh house: red earth walls, carved wooden balconies and lattice bays |  |
| `flats-deco` | 1930s Tehran corner block, buff brick, rounded corner |  |
| `flats-garden` | Block with hanging gardens and tiled balconies |  |
| `flats-loft` | Converted brick mill with vaults and tile bands |  |
| `flats-mission` | Arcaded block with wind towers and domes |  |
| `flats-prewar` | Neo-classical "Roman" marble facade with columns, much loved in Tehran |  |
| `flats-terrace` | Stepped terraces, travertine and turquoise |  |
| `office-atrium` | Glass tower with a giant pointed arch cut through it |  |
| `office-brutalist` | 1970s concrete with deep pointed vault bays |  |
| `office-chicago` | Brick tower with glazed-brick patterns |  |
| `office-classical` | Ministry with double-bull columns and relief frieze |  |
| `office-corporate` | Flat glass slab wrapped in a turquoise star lattice |  |
| `office-courtyard` | Offices round a tiled four-portal court with a pool |  |
| `office-drum` | Round tower with ribbed turquoise dome cap |  |
| `office-tech` | White twisted tower with star-pattern shading |  |
| `shop-autodealer` | Car showroom, boxy 1960s saloon car on the pylon (no brand) | نمایشگاه |
| `shop-bank` | Bank as a Persepolis palace: bull columns, relief stair, stepped merlons | بانک |
| `shop-bowling` | Bowling hall, domed, big pin with a tile band | بولینگ |
| `shop-burger` | Kebab house with a giant skewer of kebab on the roof | کباب |
| `shop-cinema` | Lalehzar cinema, 1950s neon front with a tiled arch | سینما |
| `shop-diner` | Tea house with a giant brass samovar on the roof | چایخانه |
| `shop-gas` | Petrol station with folded pointed-vault canopy | بنزین |
| `shop-hotel` | Caravanserai hotel: arcaded wings, tall tiled portal | هتل |
| `shop-mainstreet` | Bazaar: row of domes with skylights, vaulted shops, carpets hung on the front | بازار |
| `shop-mall` | Shopping passage with a great tiled dome and pointed glass portal | پاساژ |
