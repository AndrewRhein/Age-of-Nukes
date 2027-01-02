# 01 New real-world nations

Shared notes for every nation here.

- Unit numbers are final in-game values, after all the multipliers in `engine/roster.mjs`. Costs are [Food, Timber, Steel, Oil, Money]. Times are seconds. Building times are for one worker.
- Packs named India, South Korea, Sweden, Brazil and Poland are already published from a separate source repo (see `CIV_ECONOMY_BALANCE.md`). They hold two or three economy tweaks and no unique units. The plans below replace those thin rules and keep the art and names. Vietnam, Singapore and Ukraine are new.
- Every unit, building and person is invented. No living people, no real product names.
- New rules need a new protocol number in `engine/bridge.mjs` and a save and rejoin check.

## Deep nation kit

*Merged into [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Kept for its detail.*

**What the player gets.** Nations that truly differ. Today a civ pack can change percentages, names and art, and borrow six special units. It cannot add a new unit, building, power or AI habit. This work opens those four doors so each nation below is a small job.
**Why it's fun.** Nobody plays this directly. It pays off when the nation menu shows a new toy for every flag. Players can also scout a flag and know what to fear.
**How it works, first numbers.**
- A nation may own up to 3 new units, 1 new building and 2 replaced powers.
- Each new thing names a `look` it borrows, as Iran's heavy drone does today.
- Each nation has an `opening`: 6 to 10 ordered steps for the computer player, each with a 180 second give-up timer.
- A budget check prints health times damage per second per cost against the nearest shared unit. It warns above 1.35 times.
- Behavior stays in engine modules. Packs send plain data only, so a downloaded civ can never run code.

**Files.**
- `engine/doctrine.mjs`: accept `powers` and `opening`, and read `units` for new kinds.
- `engine/civs.mjs`: widen `specials`, add the new fields to `print` so the room mark changes.
- `engine/roster.mjs`: register nation units in one block at the end, after all balance passes.
- `engine/battle_powers.mjs`: fill the existing empty `byCiv` map by nation name. Let `bot` read power order from the tree instead of its fixed list.
- `engine/openings.mjs` (new): runs the steps. `engine/commander.mjs` calls it before normal planning.
- `civs/README.md`, `tools/civ.mjs`, `tools/civ_pack.mjs`: document, check and ship the fields.
- `nation.gd`: list the building and replaced powers.

**Art and sound.** None new. Borrowed looks with the `grow` value.
**AI.** Computer players get openings here. If a step fails, they fall back to normal play.
**Test.** `tools/deep_nation_test.mjs` (new): a fake nation gets its unit, others cannot train it, its power tree differs, saves match after decode, and a stuck opening ends at 180 seconds. On screen, open the nation panel and train the unit.
**First slice.** One new unit and one replaced power for Wild West, with borrowed art.
**Risks.** Nation numbers shift when packs are added, so key everything by name. Check what the unique units team has already built before starting.

## Vietnam: the tunnel nation

*Rank 93 of 153. Fun 9 of 10. Size L, about a week. Needs: [Deep nation kit](01-nations.md#deep-nation-kit). Short name: `nation-vietnam`.*

**What the player gets.** An infantry nation that moves under the map. Workers dig hidden tunnel mouths. Squads walk in at one and climb out at any other. Identity: you never fight where the enemy wants you to.
**Why it's fun.** Every quiet forest becomes a threat. The Vietnam player picks where to appear. The enemy picks what to guard, and hunts for mouths with the humble scout dog.
**How it works, first numbers.**
- Bonuses: infantry costs 10% less. Infantry standing still in or beside trees for 3 seconds is hidden beyond 5 tiles. Guard towers and bunkers cost 15% less. Houses build 20% faster.
- Weakness: vehicles cost 20% more and have 10% less health. No heavy tank.
- Unique building, Tunnel mouth: 2 x 2, [0,60,20,0,0], 2,000 health, 32 seconds, limit 6. Holds 30 infantry in the network. Travel takes 0.25 seconds per tile, 4 seconds at least. One soldier exits every 0.3 seconds. Hidden beyond 4 tiles, or 9 for a scout dog. A lost mouth does not kill those inside unless it was the last one.

| Unit | From | Health | Speed | Range | Damage / delay | Cost | Notes |
|---|---|---|---|---|---|---|---|
| Bamboo sapper, squad of 4 | Barracks | 66 | 2.9 | 2.5 | 30 / 24 | [220,20,12,0,0] | Double damage to buildings |
| Bicycle column | Barracks | 90 | 3.3 | 0 | 0 | [60,30,0,0,0] | Heals 4 a second in 4 tiles, uses tunnels |
| Hill gun | Artillery factory | 190 | 0.9 | 15 | 48 / 30, blast 3 | [60,0,190,40,0] | Fits in tunnels, takes 8 places |

- Power twist: Smoke screen becomes Monsoon. 10 tiles, 20 seconds, enemy sight and aircraft damage cut by 40%.

**Files.** `engine/tunnels.mjs` (new) for travel. `engine/transport.mjs` for the inside state. `engine/recon.mjs`, `engine/regions.mjs` and `engine/sim.mjs` for hiding, orders and the step. `engine/roster.mjs`, `engine/doctrine.mjs`, `engine/save.mjs`. `main.gd` for a mouth picker.
**Art and sound.** One earthwork hatch with a lifting lid. Reuse mortar, soldier and worker models. Soft digging sound.
**AI.** Opening: 2 barracks, then mouths at home and in the nearest wood to the enemy by minute 5. Raids workers with 15 rifles, leaves when 6 are lost. Other AIs bring one dog per attack.
**Test.** `tools/nation_vietnam_test.mjs` (new): travel time, capacity, exit order, hidden distance, dog reveal, mouth loss. Watch 15 soldiers leave without stacking.
**First slice.** Two mouths and rifle squads only.
**Risks.** Surprise base kills. A mouth cannot be dug within 14 tiles of an enemy building. Flamethrowers hit everyone exiting, which is the counter.

## Singapore: the island that grows

*Rank 133 of 153. Fun 9 of 10. Size XL, more than a week. Needs: [Deep nation kit](01-nations.md#deep-nation-kit). Short name: `nation-singapore`.*

**What the player gets.** A small, rich, high-tech city. It fields fewer people than anyone. Barges pour sand into shallow water and make real new ground. Identity: a pocket superpower with no room and no excuses.
**Why it's fun.** You redraw the map. Fill a bay to add housing, or creep a causeway toward an enemy port. Rivals see the barges and can sink them.
**How it works, first numbers.**
- Bonuses: trained units have 15% more health and 10% more damage. Market purchases cost 12% less. Naval yards cost 15% less. Apartments and offices may be stacked once for 70% of the price, doubling people and tax.
- Weakness: population stops at 320, not 500. Units cost 15% more. Barns and fields cost 40% more.
- Reclaiming: a barge turns one shore water tile to land in 6 seconds for [0,4,2,0,6]. Limit 250 tiles a match. Never within 12 tiles of an enemy building. Never closes the last sea lane between two ports.
- Unique building, Sky garden: 4 x 4, [0,220,180,0,400], 6,000 health, 90 seconds, limit 4, from 2000s. Houses 30 and makes 1.5 Food a second.

| Unit | From | Health | Speed | Range | Damage / delay | Cost | Notes |
|---|---|---|---|---|---|---|---|
| Sand barge | Naval yard | 300 | 1.6 | 0 | 0 | [0,90,60,20,0] | Limit 4, unarmed |
| Harbor guardian, robot boat | Naval yard | 170 | 4.0 | 8 | 24 / 9 | [0,30,80,30,60] | 1 population, shoots air |
| Lion guard, squad of 6 | Academy | 140 | 2.9 | 5.5 | 11 / 8 | [620,0,40,0,160] | May drop from helicopters without landing |

- Power twist: Stimulus checks becomes Trade surge. Market prices do not move against you for 30 seconds.

**Files.** `engine/reclaim.mjs` (new) changes `land`, `terrain` and `block`, then calls `layoutChanged` in `engine/sim.mjs`. `engine/regions.mjs`, `engine/naval.mjs`, `engine/rules.mjs` for the population cap, `engine/market.mjs`, `engine/clone.mjs`, `engine/save.mjs`. `terrain.gd` and `main.gd` to redraw changed shore chunks.
**Art and sound.** Barge with a sand arc, one garden tower, a second tier for apartments. Reuse patrol boat and special forces.
**AI.** Opening: port first, 4 fishing boats, market by minute 4, then fills a fixed 6 x 6 block beside home. It never builds causeways.
**Test.** `tools/nation_singapore_test.mjs` (new): filled tile is walkable and ships route around it, sea lane rule holds, cap is 320, save and rejoin hash match. Watch the shoreline redraw.
**First slice.** The barge and filled tiles on Islands, one chunk redraw.
**Risks.** Path maps must rebuild at most once a second, in a batch. Land maps give little water, so the nation card should say "best near sea".

## Ukraine: tractors and sea drones

*Rank 92 of 153. Fun 9 of 10. Size L, about a week. Needs: [Deep nation kit](01-nations.md#deep-nation-kit). Short name: `nation-ukraine`.*

**What the player gets.** A scrappy inventor nation. Farm tractors drag wrecks home from the battlefield. Workshops return them painted in your color. Cheap robot boats threaten huge ships. Identity: nothing is wasted.
**Why it's fun.** The fight is not over when the tank stops. Both sides rush for the wreck. A tractor towing an enemy super heavy tank is the story people retell.
**How it works, first numbers.**
- Bonuses: fields yield 10% more Food. Recovery vehicles cost 30% less. Drones train 20% faster. Workers repair 25% faster.
- Weakness: aircraft have 15% less health. Cruisers, battleships and carriers are not offered.
- Wrecks: in a match with this nation, a ground vehicle that dies leaves a hulk for 60 seconds. Anyone may shoot it. It has 30% of the vehicle's health. Flame and mine kills leave none.
- Towing: one tractor per hulk, at 60% speed. At a workshop it returns at half health for 35% of its price, in 70% of its training time. Population rules apply.
- Unique building, Field workshop: 3 x 3, [0,90,60,0,0], 3,000 health, 40 seconds, limit 3, from 1970s.

| Unit | From | Health | Speed | Range | Damage / delay | Cost | Notes |
|---|---|---|---|---|---|---|---|
| War tractor | Field workshop | 210 | 2.1 | 0 | 0 | [0,40,60,15,0] | 1 population, tows hulks and plows a 1 tile path through trees |
| Wasp sea drone | Naval yard, 2000s | 70 | 4.6 | 0.7 | 320 once, blast 2 | [0,0,80,50,20] | 1 population, ships only |
| Night owl crew, squad of 2 | Academy, Modern | 63 | 2.9 | 15 | 62 / 120 | [210,0,40,0,40] | Drops small loads on still targets, does not hit moving ones |

- Power twist: Nanobot swarm becomes Village workshop. Repairs 4% a second for 12 seconds and keeps hulks in the circle for 60 more seconds.

**Files.** `engine/wrecks.mjs` (new), created from deaths in `engine/sim.mjs`. `engine/strategic.mjs` for the owl, which follows the FPV operator path. `engine/mines.mjs` as a pattern for hull contact. `engine/roster.mjs`, `engine/doctrine.mjs`, `engine/save.mjs`. `visuals.gd` and `damage.gdshaderinc` for tow and paint.
**Art and sound.** Tractor with chain. Burnt hull art already exists in `armor_burnt.gdshader`. Reuse the patrol boat shrunk to 50%. Rattling diesel sound.
**AI.** Opening: 3 barns, workshop by minute 3, 2 tractors behind every army. Fetches a hulk only when no enemy is within 12 tiles. Others shoot hulks when idle.
**Test.** `tools/nation_ukraine_test.mjs` (new): hulk life, one tractor per hulk, price, population refusal, owner change, save in mid tow. Watch turret and team color.
**First slice.** Tractors tow your own and enemy main battle tanks only.
**Risks.** Snowballing. Cap at 12 restored vehicles alive. Cap hulks at 40 on the map, oldest removed first.

## Sweden: every road is a runway

*Rank 126 of 153. Fun 8 of 10. Size L, about a week. Needs: [Deep nation kit](01-nations.md#deep-nation-kit). Short name: `nation-sweden`.*

**What the player gets.** A quiet northern nation with no big airfield to bomb. Jets land on short road bases spread through the forest. Its strange turretless tank digs in and waits. Identity: hit, vanish, hit from somewhere else.
**Why it's fun.** The enemy must hunt for planes instead of bombing one obvious base. You juggle many small bases and keep moving crews. It feels clever even when outnumbered.
**How it works, first numbers.**
- Bonuses: fighters and strike fighters refuel and rearm 30% faster and cost 10% less. Houses cost 12% less. Roads build twice as fast. Corvettes and submarines have 10% more speed.
- Weakness: no airfield, no bombers of any kind. Infantry trains 15% slower. Markets cost 15% more.
- Unique building, Road base: replaces a straight road stretch of 6 x 2, [0,70,90,30,0], 2,200 health, 40 seconds, limit 5, from 2000s. Berths 3 planes and trains fighters, strike fighters and early warning aircraft. Trucks still pass, but wait while a plane rolls. Seen only within 8 tiles while idle.

| Unit | From | Health | Speed | Range | Damage / delay | Cost | Notes |
|---|---|---|---|---|---|---|---|
| Wedge ambush tank | Tank factory | 330 | 1.9 | 8.5 | 92 / 24 | [0,0,150,65,0] | No turret, turns its hull to aim. Still for 4 seconds: 30% less damage from the front |
| Lynx jet | Road base | 420 | 7.2 | 8 | 58 / 14 | [0,0,140,90,20] | Hits air and ground, needs half the landing length |
| Skerry sub | Naval yard, 2000s | 240 | 2.6 | 8 | 88 / 24 | [0,60,120,60,0] | Works in shallow water, sonar finds it only within 6 |

- Power twist: Blitzkrieg becomes Scatter. All planes in the circle launch at once and share fuel for 40 seconds.

**Files.** `engine/airfields.mjs` has the taxi, door and berth rules to extend. `engine/placement.mjs` for building on roads. `engine/traffic.mjs` for waiting trucks. `engine/recon.mjs`, `engine/naval.mjs`, `engine/roster.mjs`, `engine/doctrine.mjs`. `airfield_traffic.gd` and `road_corridor_view.gd` for the picture.
**Art and sound.** Painted road markings, two camouflage shelters, one wedge tank. Reuse the strike fighter and attack submarine.
**AI.** Opening: 2 wood camps, tank factory, then a looped road behind the base. Builds 3 road bases at least 15 tiles apart. Moves planes when one base falls below half health.
**Test.** `tools/nation_sweden_test.mjs` (new): three planes land in turn, a truck waits and then passes, a broken base frees its planes, sight limit holds. Watch for wings over trees.
**First slice.** One road base that serves normal fighters.
**Risks.** Road blocking can jam trade. Cap a plane's road time at 6 seconds. Maps with few straight gaps need a clear placement hint.

## South Korea: everybody to the line

*Rank 101 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [Deep nation kit](01-nations.md#deep-nation-kit). Short name: `nation-south-korea`.*

**What the player gets.** A fast, wired nation that lives under threat. One button calls up reservists. Workers drop their tools, grab rifles and run to the wall. Big guns fire and drive off before the reply lands. Identity: peace at full speed, war at full speed.
**Why it's fun.** The bell is a nerve test. Ring it early and your economy stops. Ring it late and the base is gone. Enemies can fake an attack to make you ring it.
**How it works, first numbers.**
- Bonuses: units queue 15% faster in every factory. Copied research costs 20% less. Universities cost 15% less. Artillery fires 15% sooner.
- Weakness: barns and fields cost 20% more. If the headquarters falls, all production slows by 25% until it is rebuilt.
- Call-up: up to 40 workers near the headquarters or a town center, 7 Food each, lasts 90 seconds, then 180 seconds before the next. Each fights with 73 health, range 4.3 and 4.5 damage every 1 second. Their jobs come back afterwards.
- Unique building, Sentry post: 2 x 2, [0,60,110,20,0], 5,000 health, 36 seconds, limit 10, from 2000s. Range 9, 14 damage every 0.5 seconds against soldiers. Turns off for 9 seconds under EMP.

| Unit | From | Health | Speed | Range | Damage / delay | Cost | Notes |
|---|---|---|---|---|---|---|---|
| Thunderclap gun | Artillery factory | 240 | 1.7 | 17 | 44 / 24, blast 3.5 | [0,0,310,170,0] | Optional toggle: fires 2 shots, moves 5 tiles |
| Loudspeaker van | Vehicle factory | 160 | 2.8 | 10 | 0 | [0,0,90,40,60] | Enemy soldiers in reach fire 15% slower, no stacking |
| Night patrol, squad of 6 | Academy | 118 | 3.2 | 5 | 9.5 / 8 | [640,0,30,0,80] | Sees hidden units 8 tiles away |

- Power twist: Battle cry becomes Encore. 7 tiles, 20 seconds, allies deal 25% more damage and ignore slowing effects.

**Files.** `engine/reserves.mjs` (new) stores each worker's job and turns it back. `engine/labor.mjs`, `engine/recruitment.mjs`, `engine/sim.mjs`, `engine/roster.mjs`, `engine/doctrine.mjs`, `engine/save.mjs`. `command_card.gd` for the bell and toggle. `field_sound.gd` for the bell and van.
**Art and sound.** Helmet and rifle on worker figures. Recon vehicle with speakers. An original 8 second synth tune.
**AI.** Opening: university early, 2 guns by the 2000s. Rings only if home threat is over 1.3 times home defense and within 18 tiles.
**Test.** `tools/nation_south_korea_test.mjs` (new): jobs return, cargo is kept, cost and timers hold, a dead reservist stays dead, save works mid call-up. Watch 40 workers change without a freeze.
**First slice.** The bell alone.
**Risks.** Reservist rushes. They cannot go beyond 30 tiles from a government building. The move after firing must stay an off-by-default order, since automatic dodging was removed.

## India: the license office

*Rank 121 of 153. Fun 8 of 10. Size L, about a week. Needs: [Deep nation kit](01-nations.md#deep-nation-kit). Short name: `nation-india`.*

**What the player gets.** A giant that buys ideas from everyone and mixes them. At each new era you choose one partner from three. Your army may hold French style wheels, heavy American bombers and homemade rockets. Identity: no two games have the same army.
**Why it's fun.** A real draft choice sits in the middle of the match. You scout the enemy, then pick the answer. The elephant engineers make people laugh, then open your wall.
**How it works, first numbers.**
- Bonuses: workers cost 10% less. Universities cost 12% less. Houses hold 1 extra person. Healing in hospitals is 30% faster.
- Weakness: refineries cost 15% more. Vehicles train 10% slower because parts never quite match.
- Unique building, License office: 3 x 3, [0,160,80,0,300], 4,000 health, 56 seconds, limit 1, from 2000s. Each deal costs 600 Money and takes 40 seconds. One deal per era, no refunds. If the office falls, licensed units stop training until it is rebuilt.

| Era | Deal A | Deal B | Deal C |
|---|---|---|---|
| 2000s | Wheels: light vehicles and APCs 15% faster | Guns: artillery 10% more range | Yards: ships build 20% faster |
| Modern | Heavy bomber at +25% price, limit 4 | Air shield: SAMs 15% more range and damage | Heavy one-way drone at +15% price |

| Unit | From | Health | Speed | Range | Damage / delay | Cost | Notes |
|---|---|---|---|---|---|---|---|
| Elephant engineers | Academy | 620 | 1.5 | 1 | 120 / 25, buildings only | [420,40,0,0,60] | 3 population, walks through trees, builds bridges 50% faster |
| Glacier guard, squad of 6 | Academy | 128 | 2.9 | 6 | 9 / 8 | [600,0,20,0,60] | 25% less damage while standing still |
| Chariot rocket cart | Artillery factory | 170 | 1.7 | 18 | 30 / 34, blast 6 | [0,40,220,120,0] | Cheap, wide and inaccurate |

- Power twist: Economic boom becomes Festival week. Workers gather 60% faster for 40 seconds, and nearby soldiers heal 2 a second.

**Files.** `engine/licenses.mjs` (new). `engine/doctrine.mjs` must let `spec` depend on a player's deals, so its per-nation cache needs a per-deal key. `engine/rules.mjs`, `engine/roster.mjs`, `engine/sim.mjs`, `engine/save.mjs`, `nation.gd`, `command_card.gd`.
**Art and sound.** One elephant with a harness and hard hat, one rocket cart, an office with many flags. Deal stamp sound.
**AI.** Opening: early worker boom, office 60 seconds into the 2000s. Chooses guns against many defenses, wheels on huge maps, yards on islands, air shield against planes.
**Test.** `tools/nation_india_test.mjs` (new): one deal per era, two India players with different deals get different numbers, loss stops training, save keeps deals. Check the nation panel text after a deal.
**First slice.** The office with the three 2000s deals, shared units only.
**Risks.** The cache mistake would leak one player's bonuses to another. Test that first. Elephants are never harmed in close-up: they flee the field at zero health.

## Brazil: run the war on sugar

*Rank 137 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: [Deep nation kit](01-nations.md#deep-nation-kit). Short name: `nation-brazil`.*

**What the player gets.** A green giant that does not need an oil field. Distilleries turn crops into fuel. Armies with many kinds of units move and heal better together. Identity: grow it, burn it, dance to it.
**Why it's fun.** You can settle where nobody else would. Yet every tank now competes with soldiers for Food. Enemies can burn the cane fields and stop your engines.
**How it works, first numbers.**
- Bonuses: fields and barns cost 15% less. Trees you cut leave saplings that regrow in 240 seconds, up to 80 per player. Patrol boats and landing craft cost 15% less.
- Weakness: oil pumps deliver 25% less. Burning fields take double fire damage. Offices cost 15% more.
- Parade bonus: a group with 4 or more kinds of unit within 9 tiles of a Carnival float gains 10% speed and heals 1 a second when not fighting.
- Unique building, Cane distillery: 3 x 3, [0,110,80,0,150], 3,600 health, 48 seconds, limit 6, from 1970s. Turns 2 Food into 1 Oil each second, against 4 a second from a basic oil pump. Can be paused. When destroyed it deals 60 damage in 3 tiles.

| Unit | From | Health | Speed | Range | Damage / delay | Cost | Notes |
|---|---|---|---|---|---|---|---|
| Carnival float | Vehicle factory | 420 | 1.7 | 0 | 0 | [80,60,90,0,120] | Limit 2, gives the parade bonus |
| Jaguar scout, squad of 4 | Barracks | 68 | 3.3 | 4.5 | 7 / 8 | [230,0,8,0,20] | Walks through trees |
| River anaconda gunboat | Naval yard, 2000s | 380 | 3.0 | 9 | 34 / 12 | [0,90,90,40,0] | Carries 6 soldiers, uses one lane rivers |

- Power twist: Golden harvest becomes Bumper crop. Fields in 8 tiles yield double for 30 seconds.

**Files.** `engine/distillery.mjs` (new). `engine/gathering.mjs` for saplings. `engine/oil.mjs` for the pump rate. `engine/transport.mjs`, `engine/operations.mjs` for field fire, `engine/roster.mjs`, `engine/doctrine.mjs`, `engine/save.mjs`. `nature.gd` for small trees. `economy_needs.gd` to show the Food drain.
**Art and sound.** One float with moving feathers and a drum loop, original. One copper distillery. Reuse patrol boat and scout models.
**AI.** Opening: 2 barns and 10 fields by minute 4, 2 distilleries before the first tank. Pauses them below 300 Food. Others target fields with fire.
**Test.** `tools/nation_brazil_test.mjs` (new): exact Food in and Oil out over 600 ticks, pause at zero Food, four kinds rule, sapling limit, save and restore.
**First slice.** The distillery with a pause button.
**Risks.** Players may starve themselves. Default to an automatic stop at 200 Food. Saplings must not grow on units, sites or roads.

## Poland: never beaten

*Rank 90 of 153. Fun 9 of 10. Size L, about a week. Needs: [Deep nation kit](01-nations.md#deep-nation-kit). Short name: `nation-poland`.*

**What the player gets.** A nation that gets dangerous when it is losing. Destroyed buildings leave hidden cells. Spend them to raise fighters behind the front. Winged cars charge, and a brave bear carries shells. Identity: you can take the city, but you cannot keep it.
**Why it's fun.** Comebacks are the best stories in strategy games. The enemy must sweep the ruins or face an uprising later. Losing ground stops being boring.
**How it works, first numbers.**
- Bonuses: houses and apartments have 15% more health. Hospitals and repair depots cost 10% less. Infantry deals 10% more damage within 12 tiles of its own ruins.
- Weakness: offices cost 15% more. Artillery costs 15% more. No super units and no silo.
- Cells: each completed building worth over 100 total resources leaves one when an enemy destroys it. Limit 8. Hidden beyond 3 tiles, or 7 for scouts and dogs. 400 health. Lasts 6 minutes. Selling or deleting your own building gives none.
- Raising a cell: 120 Food, 10 seconds, makes 6 resistance fighters. Or wait and spend 3 cells at once for Uprising: 24 fighters, one time each 5 minutes.
- Government in exile: when the last headquarters falls in normal rules, 2 or more cells give 120 seconds to rebuild before defeat.
- Unique building, Underground press: 2 x 2, [0,90,20,0,120], 2,600 health, 36 seconds, limit 2, from 1970s. Cells last 3 minutes longer and show enemies within 8 tiles.

| Unit | From | Health | Speed | Range | Damage / delay | Cost | Notes |
|---|---|---|---|---|---|---|---|
| Resistance fighter | Cell | 64 | 2.9 | 4 | 7 / 10 | Cell only | Half a population each |
| Winged hussar car | Vehicle factory | 210 | 3.0 | 4.8 | 20 / 8 | [0,0,105,45,0] | Charge every 20 seconds: double speed for 3 seconds, knocks soldiers down |
| Corporal Bear | Artillery factory | 480 | 2.3 | 1 | 35 / 14 | [260,0,0,0,80] | Limit 1. Guns within 6 tiles load 20% faster |

- Power twist: Propaganda becomes Free radio. It reveals one enemy base for 15 seconds and adds 1 cell there, if you have destroyed a building in that base.

**Files.** `engine/resistance.mjs` (new). `engine/dispatch.mjs` for who destroyed a building. `engine/sim.mjs` for defeat, `engine/strategic.mjs` and `engine/rules.mjs` for the silo ban (Germany's is partly tied to its nation number), `engine/results.mjs`, `engine/recon.mjs`, `engine/roster.mjs`, `engine/doctrine.mjs`, `engine/save.mjs`. `main.gd` and `command_card.gd` for cell markers.
**Art and sound.** Cellar door in rubble, wings for a recon vehicle, one bear with a shell. Whistle and radio crackle. Knockdown reuses the thrown soldiers work.
**AI.** Opening: 2 barracks and hospital early, press by minute 4. Holds cells until the main enemy army is 30 tiles away. Other AIs leave 4 soldiers to sweep ruins.
**Test.** `tools/nation_poland_test.mjs` (new): enemy kills make cells, own deletion does not, cap, timers, exile countdown, defeat at the end, save works during it. Watch that rubble never traps fighters.
**First slice.** Cells and fighters, no exile rule.
**Risks.** Matches that never end. Exile happens once per match and is off in Regicide and King of the Hill. Cell counts must never reach an enemy's snapshot unless seen.
