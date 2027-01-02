# 09 Weather, day and night, world events and new maps

Plans only. Checked against the repo on main. Units used here: tiles, tiles a second, ticks (10 a second), HP as the sim holds it. Building HP in `engine/roster.mjs` is written before a x5 factor, so a Guard tower is 6,500 HP in play.

What exists today, so nobody builds it twice: **Field atmosphere** (`atmosphere.gd`) is a local color mood with no gameplay. The powers **Wildfire**, **Earthquake** and **Tornado** (`engine/operations.mjs`) hurt the caster's enemies for a few seconds and never change the land. There is no weather, no night, no moving water and no neutral event.

Facts every idea here runs into:

- **Room code space.** `FIELDS` in `engine/lobby.mjs` already uses about 20 billion of the 56.8 billion codes that six base62 digits hold. New maps alone fit, up to about 50 in all. The options below do not. Plan one packed field, `world` (weather 0-2, night 0-1, events 0-1, so 12 values), and raise `HEAD` from 7 to 8 in the same protocol bump. Ship it once and let all ideas here share it.
- **Sight.** `sight(o,p)` in `engine/roster.mjs` does not know the world. It is called from about ten places. Fog of war itself is drawn by `observe()` in `engine/recon.mjs`.
- **Changing land.** `w.land`, `w.block` and `w.terrain` are set once in `engine/sim.mjs`. Any change must call `layoutChanged()` and clear `w.coasts` (cached by `engine/landings.mjs`). The client gets terrain once, from `terrain()` in `engine/bridge.mjs`, so a small terrain patch message is needed.
- **New map ids.** Ids 15 to 17 are the geographic maps. New generated maps start at 18 and need an entry in `maps` (`engine/roster.mjs`) and `biomes` (`engine/maps.mjs`). Do not touch `AUTHORED_FIELDS`, which freezes old saves.
- **Dice.** Event schedules should use their own seeded dice from `rng(seed)` stored on the world, like wildlife does, so turning weather off leaves every other roll of a match unchanged.

## Weather Fronts

*Rank 84 of 153. Fun 8 of 10. Size L, about a week. Needs: nothing else. Short name: `weather-fronts`.*

**What the player gets.** A wide band of weather crosses the battlefield every few minutes. A forecast strip at the top shows what is coming, from where and when, 90 seconds ahead. Temperate maps get thunderstorms and fog, snow maps get blizzards, desert maps get sandstorms.
**Why it's fun.** Weather is a clock everyone can see and nobody controls. Do you push your tanks in behind the sandstorm while his aircraft are grounded, or is he counting on the same thing? The counter is radar, scouts on the flanks and a garrison held back until the front passes.
**How it works, first numbers.** First front at 6:00, then one every 5 to 8 minutes. The band is 60 tiles deep, spans the map and moves at 1.2 tiles a second. Effects apply only inside it.

| Front | Sight | Ground speed | Extra |
|---|---|---|---|
| Thunderstorm | x0.8 | x0.9 off road | Helicopters and drones x0.75 speed, fires last half as long |
| Fog | x0.55 | x1 | Weapon range never drops, but units need a spotter to use it |
| Blizzard | x0.65 | x0.8 off road | Infantry more than 6 tiles from a building lose 1 HP every 3 s, never below 50% |
| Sandstorm | x0.5 | x0.85 | Aircraft already flying may land, no take-off from airfields inside it |

- Roads ignore the speed penalty. Trade trucks become storm proof, so roads gain value.
- Radar station and Mobile radar keep full sight in fog and storm, and half the loss in sand.
- Options: Off, Light (one front every 10 minutes), Full. Default Off for ranked style rooms and Light for solo.

**Files.**
- `engine/weather.mjs` (new): schedule, band position by tick, `at(w,x,y)` returning sight and speed factors, forecast report.
- `engine/recon.mjs`: scale radius in `observe()`. `engine/sim.mjs`: scale target sight near line 2253 and both speed lines that already hold the road 1.35 bonus.
- `engine/airfields.mjs`: block `dispatch()` under sand. `engine/match_options.mjs`, `engine/lobby.mjs`, `match_presets.gd`: the option.
- `engine/bridge.mjs`: send front kind, angle, offset and next forecast. `weather_paint.gd` and `weather.gdshader` (new): one screen layer. `main.gd`: forecast strip and minimap band.

**Art and sound.** One shader layer with four settings. Rain, wind and thunder are synthesized and played through `field_sound.gd`. Reuse `operation_cloud.gdshader` for the leading edge.
**AI.** Computer players read the same public forecast. They hold air sorties that would meet sand, and a bold personality may start its next ground push when a front covers its route.
**Test.** `tools/weather_test.mjs` (new): same seed gives the same schedule, factors apply only in the band, save and reload in mid storm gives the same hash, Off matches today's hashes. On screen: units stay readable in every front at full zoom out.
**First slice.** Fog and sandstorm only, sight effect only, with the forecast strip. Solo only.
**Risks.** Blinding the player is not fun, so never hide own units. Calling `at()` for each of 6,000 units each tick is waste, so cache factors on an 8-tile grid once a second. A front must cross every start equally over a match, so pick angles in opposite pairs.

## Night Battles

*Rank 72 of 153. Fun 8 of 10. Size L, about a week. Needs: nothing else. Short name: `night-battles`.*

**What the player gets.** A full day takes 12 minutes: 7 of day, 1 of dusk, 3 of night, 1 of dawn. At night armies see less, cities glow, tracers and explosions light the ground, and you can send up flares. Players can also pick All day or All night.
**Why it's fun.** Night is when a weaker player can steal a game. You sneak special forces past the front, he lights a flare, and your whole plan is standing in white light. Every light helps the owner see and helps the enemy find it, so switching one on is a real choice.
**How it works, first numbers.**
- Night sight is x0.6 for units and x0.75 for buildings. Dusk and dawn slide evenly between the two.
- Radar station, Mobile radar, Early warning aircraft and sonar are not affected. Scout dogs keep x0.9.
- **Lit** targets can be seen by any enemy within their daytime sight. A unit is lit for 2 s after it fires a tank gun, artillery or rockets, while it burns, and while it stands within 7 tiles of an enemy flare.
- **Flare:** mortar teams, self-propelled artillery and destroyers get a Flare order. Range 16, radius 7, lasts 15 s, costs 10 Money, 30 s cooldown per unit.
- **Blackout toggle:** one button for your whole nation. House and office lights go off and your buildings are no longer visible from afar at night, but tax income falls 15% while it is on.
- Modern Day research at the Armory, **Night vision**: [0,0,120,0,800], 45 s. Infantry and vehicles use x0.85 at night. Sniper and Special forces get it free.

**Files.**
- `engine/daylight.mjs` (new): phase from tick, sight factor, lit test, flares, blackout.
- `engine/recon.mjs` `observe()`, and the target search in `engine/sim.mjs` around lines 707, 1048, 2253 and 2292. Hero and Prophet casting range also uses `sight()`, so leave that one at daytime value and say so in the tooltip.
- `engine/roster.mjs` and `engine/rules.mjs`: the research. `engine/bridge.mjs`: phase, flares, lit flags.
- `atmosphere.gdshaderinc`: add a night grade after the field tone. `glow.gdshader`: pools under windows, headlights and muzzle flashes. `command_card.gd`, `hotkeys.gd`: Flare and Blackout.

**Art and sound.** `pictures.gd` bakes vehicles in sunlight, so darken by color grade and add light on top. No new baked pictures. Crickets, a flare pop and a distant city hum, all synthesized.
**AI.** Raiders prefer to leave at dusk. Defenders with mortars fire a flare when a building is hit by something unseen. Computer players turn on Blackout only after an air raid at night.
**Test.** `tools/daylight_test.mjs` (new): phase at known ticks, radar unchanged, a tank that fires becomes visible at 11 tiles and fades after 20 ticks, All day equals today's hashes. On screen: health bars, team colors and minimap stay as bright as by day.
**First slice.** The cycle, the sight factor, the color grade and lit-by-firing. No flares or blackout yet.
**Risks.** A screen that is too dark kills the mood fast, so cap the grade at 45% darker with a brightness slider. Night must not favor air, so planes use the same factor. Twelve-player glow needs a cap of about 200 light pools.

## Map: Tidewater Flats

*Rank 41 of 153. Fun 9 of 10. Size L, about a week. Needs: nothing else. Short name: `tidewater-flats-map`.*

**What the player gets.** A coastal map where the tide goes out and comes back on a clock. At high tide each base is its own island. At low tide broad sand flats link them, and ships can no longer pass there.
**Why it's fun.** The same ground belongs to the navy for five minutes and to tanks for the next three. Everyone watches the tide clock and asks the same thing: can I get there, win and get back before the water returns? Hovering near the shore with a fleet as an army crosses late is a story people retell.
**How it works, first numbers.**
- Tide cycle 9 minutes: 4:30 high, 0:45 falling, 3:00 low, 0:45 rising. The opening high tide is longer, so the first low tide starts at 7:00.
- Flats cover about 22% of the map. Ground speed on wet sand is x0.85. Nothing can be built there.
- Warning at 60, 30 and 10 seconds before the water turns. Flat tiles shimmer on the minimap.
- Ground units still on the flats when water arrives take 12% of maximum HP a second and walk toward the nearest shore on their own. Most units within 8 tiles of land survive.
- Ships caught by low tide are **beached**: they cannot move, take +50% damage and still fire. They float again at high tide.
- Each flat holds six small Steel nodes (600 each, against 4,400 in a normal node) and two Food shellfish beds of 240. The sea refills them at every high tide.

**Files.**
- `engine/maps.mjs`: map id 18, `terrainAt` branch with an island ring, flats stored as heights between -0.6 and 0. `engine/roster.mjs` `maps`, `biomes`.
- `engine/tides.mjs` (new): phase by tick, flips the prepared flat tiles in `w.land`, calls `layoutChanged()`, clears `w.coasts`, moves or drowns units, beaches ships.
- `engine/sim.mjs`: step hook and no-build mask. `engine/placement.mjs`: same mask for previews. `engine/bridge.mjs`: tide phase, flat mask once at start.
- `terrain.gd`, `map.gdshader`: water height uniform over the flat mask. `main.gd`: tide clock.

**Art and sound.** Reuse sand and beach shading. New: a foam line that moves with the water. Sound: a long wash and gulls.
**AI.** The commander treats flats as sea when fewer than 40 seconds of low tide remain after travel time. It uses landings (`engine/landings.mjs`) at high tide and ground pushes at low tide.
**Test.** `tools/tides_test.mjs` (new): land masks at each phase, a path from base to base exists only at low tide, every seat reaches the same number of flat tiles within 5%, save in mid turn restores. On screen: water never pops, it slides.
**First slice.** Two seats, one big flat in the middle, tide clock, drowning. No beached ships yet.
**Risks.** Flipping thousands of tiles forces new routes for everyone. Flip only twice per cycle, not gradually, and spread path requests over 20 ticks. Units with a move order across the flats need a clear "too late" rule, which is stop at the shore.

## Map: The Great Dam

*Rank 40 of 153. Fun 9 of 10. Size L, about a week. Needs: nothing else. Short name: `great-dam-map`.*

**What the player gets.** A river valley with a huge concrete dam at its head. Whoever holds the dam's control house earns Money. Anyone can also blow the dam, once, and send a wall of water down the whole valley.
**Why it's fun.** The best farmland and the shortest road both lie in the flood path. Do you build there and defend the dam, or live on the poor high ground and dream about breaking it? Holding the dam pays well, so the winning side wants it whole and the losing side has a comeback button the size of a mountain.
**How it works, first numbers.**
- Dam: neutral building, 60,000 HP, 30 tiles wide. Its top is a road that crosses the valley. Only hits from units with splash, bombs or missiles hurt it, so stray rifle fire does nothing.
- Control house: capture by keeping ground troops within 6 tiles for 20 s with no enemy there. Pays 180 Money a minute, equal to two Apartment complexes.
- At 50% HP cracks show and every player is told. At 0 HP it breaks.
- Flood: 8-second roar, then a wave down the valley at 5 tiles a second. Ground units in the path take 220 damage and are thrown 4 tiles downstream. Buildings take 2,500. Crops and trees in the path are gone.
- Water stays 90 seconds, then leaves mud for 3 minutes (ground speed x0.8). After that the valley has fresh soil: fields there gather 15% faster for the rest of the match.
- The valley floor holds 40% of the map's open farmland and four extra Steel groups. Every start is on high ground and never floods.

**Files.**
- `engine/maps.mjs`: map id 19, start from the River Valley branch in `terrainAt`. `engine/roster.mjs` `maps`, `biomes`, plus sites `dam` and `damHouse` that no player can build.
- `engine/flood.mjs` (new): prepared flood tiles sorted by distance from the dam, wave front by tick, damage, water, mud. Written so other maps and triggers can reuse it.
- `engine/sim.mjs`: neutral dam objects with seat -1 and the income hook. `engine/economy.mjs`: soil bonus. `engine/results.mjs`: timeline mark.
- `engine/bridge.mjs`: wave front position. `terrain.gd`, `map.gdshader`, `flood_paint.gd` (new): the wave and water sheet.

**Art and sound.** One hero model: the dam in three states (whole, cracked, broken), following `vehicle-models/building-standard/README.md`. Wave can begin as a foam strip with spray from `operation_vfx.gd`. Sound: siren, crack, long roar.
**AI.** Computer players fight for the control house like a hill. A losing computer with artillery or bombers attacks the dam if at least twice as much enemy value as its own stands in the valley. When cracks show, they pull armies and idle workers to high ground.
**Test.** `tools/great_dam_test.mjs` (new): dam ignores rifles, the wave reaches the far end at the predicted tick, no start tile is in the flood list, one flood only, save during the wave. On screen: the wave is visible at every zoom level and never covers alerts.
**First slice.** Dam, flood damage and 90 seconds of water. Control house income comes second.
**Risks.** One button must not end a game, which is why starts never flood. Sitting on the high ground and waiting to break the dam must not be the best plan, so compare income of both plans in `tools/arena.mjs` style runs. Depends softly on thrown soldiers, now being built. Without it, damage only.

## Burning Forests

*Rank 15 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: nothing else. Short name: `burning-forests`.*

**What the player gets.** Forests burn for real. Flamethrowers, flame tanks, bombs and lightning can light a tree, the wind carries the fire to the next one, and a burned wood is open ground for the rest of the match.
**Why it's fun.** Forest is a wall that blocks tanks, so burning it opens a new front door into a base. It also eats the Timber you need, and if the wind turns it can walk into your own town. The counter is simple and hands on: cut a gap, or keep a hospital and engineers near the tree line.
**How it works, first numbers.**
- This is separate from the Wildfire power, which hurts enemies in a circle for 10 seconds and leaves trees alone. That power should now also light trees in its circle.
- A tree burns 12 s, loses 20% of its Timber every 2 s and then is removed. Stock is 150 a tree today.
- Every 2 s a burning tree may light one tree within 2.2 tiles: 30% downwind, 12% sideways, 4% upwind. Fires die on their own at gaps of three tiles.
- Wind is one public arrow on the minimap. It turns up to 60 degrees every 3 minutes, announced 30 s before.
- Ground units within 1.2 tiles take 6 HP a second, armored units 2. Buildings within 1.5 tiles take 20 a second.
- Smoke over burning trees cuts sight through it by 40%.
- Combat engineers get **Firebreak**: clears a line of up to 8 trees in 10 s for half their Timber.
- Most burning trees at once: 150. Each fire front stops after 400 trees.
- Ignition: each flame weapon hit near a tree 25%, bomb or artillery splash 8%, rifle fire never.

**Files.**
- `engine/wildfire.mjs` (new): burning list ordered by object id, spread with its own dice, wind.
- `engine/ballistics.mjs` (splash and shells) and `engine/dispatch.mjs` (`damage`): ignition. `engine/operations.mjs`: the power also ignites. `engine/economy.mjs`: workers leave a burning tree and pick another.
- `engine/sim.mjs`: step hook, tree removal through the same path that harvesting uses. `engine/bridge.mjs`: burning ids.
- `tree_fall.gd`, `nature.gd`, `nature.gdshader`: char and ember tint, black stump. `main.gd`: wind arrow.

**Art and sound.** Flames and smoke already exist for burning buildings. Need a charred trunk, ember drift and a low crackle that grows with the number of burning trees.
**AI.** Workers flee at once. Computer players with flame units light a wood only when it stands between them and a target, the wind blows that way and no own building is within 15 tiles.
**Test.** `tools/wildfire_test.mjs` (new): same seed burns the same trees, a three-tile gap stops it, caps hold, Timber counts stay right, path opens after the burn. On screen: 150 burning trees with 1,000 soldiers stays smooth.
**First slice.** Flame units light trees, fire spreads with fixed wind, trees vanish. No engineers' order yet.
**Risks.** Removing trees one by one calls `layoutChanged()` each time. Batch removals once a second. Starting Timber near each base should sit apart from big forests so an early fire cannot end an economy. Limit it to Full in the world option.

## Map: Mount Cinder

*Rank 122 of 153. Fun 8 of 10. Size L, about a week. Needs: [Map: The Great Dam](09-weather-maps.md#map-the-great-dam). Short name: `mount-cinder-map`.*

**What the player gets.** An island with a volcano at its center. It rumbles, erupts and sends lava down channels you can see from the start. When lava cools it leaves rich Steel, and where it reaches the sea it builds new land.
**Why it's fun.** The richest Steel on the map is always the newest and nearest the crater. Every eruption redraws the map, so the perfect wall you built at minute 10 may face a brand new beach at minute 25. You win by betting on where the next flow goes.
**How it works, first numbers.**
- Eruption at 8:00, then every 7 minutes. Smoke thickens 60 s before, and the chosen channels glow 30 s before.
- Six channels, one in each sixth of the map. Each eruption uses two opposite channels, and never the same pair twice in a row.
- Lava moves 0.8 tiles a second, 5 tiles wide. Ground units in it take 60 HP a second, buildings 400. It is a wall to every ground unit.
- It cools after 75 s into black rock. Each channel then offers 6 Steel nodes of 1,500 each (a normal node holds 4,400), mined 60% faster than normal.
- Where a channel meets water it adds a 9-tile fan of land, up to three fans a channel. Late fans can link the main island to four outer islets with oil.
- **Lava bombs:** 10 shadows on the ground near the crater during each eruption. 3 s warning, radius 2, 150 damage.
- Ash cloud: aircraft within 25 tiles of the crater fly at x0.7 speed during an eruption.
- No start and no starting resource sits within 10 tiles of a channel.

**Files.**
- `engine/maps.mjs`: map id 20 with channels as tile lists built from seed. `engine/roster.mjs` `maps`, `biomes`.
- `engine/volcano.mjs` (new): schedule, flow front, cooling, land growth. Share the moving-front code with `engine/flood.mjs` (new, from The Great Dam).
- `engine/sim.mjs`: add nodes with the existing `node()` helper, step hook. `engine/regions.mjs` needs no change if `layoutChanged()` is called.
- `engine/bridge.mjs`: front, cooling state, new land patch. `terrain.gd`, `map.gdshader`: lava glow and black rock surface, as a new `MAP_PAINT` key.

**Art and sound.** Mountain: a large prop on impassable tiles, drawn like existing cliffs, with a smoke column. Lava is a scrolling emissive shader. Bombs reuse fireball art from `fantasy_vfx.gd`. Sound: deep rumble, hiss at the water.
**AI.** Computer players treat a glowing channel as blocked from the warning on, move workers out, and send a mining crew with an escort 20 s after cooling.
**Test.** `tools/volcano_test.mjs` (new): channel pairs are fair over 10 eruptions, nothing stands in lava after warning if it obeyed the flee order, new land is walkable and buildable, save in mid flow. On screen: lava reads as danger in color blind view.
**First slice.** One eruption cycle with flow, cooling and Steel. New land and bombs later.
**Risks.** Fast Steel near the center can snowball, so new Steel is capped at 18,000 per eruption, split over two opposite sides. Land growth can trap ships. Push them to open water first and skip tiles that still hold one.

## Falling Satellite

*Rank 19 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: nothing else. Short name: `falling-satellite`.*

**What the player gets.** Twice or three times a match a satellite burns across the sky and crashes in no man's land. Inside is a data core. Carry it to your Headquarters or a University and you get a strong reward of your choice.
**Why it's fun.** It starts a fight in a place nobody planned for, and puts every other plan on hold. The carrier is slow and everyone can see it, so the trip home is a chase scene. A small army with fast trucks can beat a big one that arrives late.
**How it works, first numbers.**
- First crash at 9:00, then every 9 to 12 minutes. At most three a match.
- Warning 45 s before: a streak in the sky and a circle of radius 20 on the minimap. The circle shrinks to the exact spot 10 s before.
- Impact: radius 3, 200 damage. Leaves 4 Steel nodes of 500 each.
- The landing spot is chosen from tiles whose nearest living teams are within 15% of the same travel distance. If none exist, the closest match is used.
- **Core:** any ground unit can pick it up in 4 s. Carrier speed is x0.6, it cannot enter a transport aircraft or helicopter, but may ride an armored personnel carrier at x0.8. Its position is shown to all players every 5 s. If the carrier dies the core drops.
- **Reward at delivery, pick one:** 1,500 Money. Or one free research you already have the building for. Or full map sight for 30 s. Or 8 points for the Battlefield Power Tree. Without an answer in 20 s you get the Money.
- If nobody takes it in 5 minutes it self-destructs: radius 4, 300 damage.

**Files.**
- `engine/crash_sites.mjs` (new): schedule, fair spot search, core state, delivery.
- `engine/transport.mjs`: refuse air lift for a carrier. `engine/traffic.mjs` `pace()`: carrier factor. `engine/battle_powers.mjs`: extra points in the wallet, kept in their own counter so damage points stay honest.
- `engine/results.mjs`: timeline mark. `engine/bridge.mjs`: streak, circle, core, offer. `main.gd`, `command_card.gd`: the choice card.
- `engine/lobby.mjs`: the events bit of the packed `world` field.

**Art and sound.** One wreck model and one glowing crate. The streak can reuse the drawing in `sky_arrivals.gd` after a look. Sound: a falling whistle, a radio beep that gets faster as you get near.
**AI.** Computer players send the army within 60 tiles that is not defending, plus one fast vehicle to carry. They pick Money when poor and research when rich. They chase a visible carrier only if they can reach it before home.
**Test.** `tools/crash_sites_test.mjs` (new): fairness of chosen spots over 200 seeds and 2, 4 and 12 seats, drop and pick up, reward once only, rejoin with an open choice. On screen: the circle and carrier mark are readable on a Colossal map.
**First slice.** One crash at 9:00, core and Money reward only.
**Risks.** Winners can win more. Keep rewards under about two minutes of income. On island maps the spot must be land reachable by landing craft, or use a floating core that any ship can take.

## Refugee Convoys

*Rank 57 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: nothing else. Short name: `refugee-convoys`.*

**What the player gets.** When a fight destroys houses, or at set times on quiet maps, a column of neutral families sets out on foot and in old buses. Send an escort and bring them to one of your towns, and they stay as workers and taxpayers.
**Why it's fun.** It is a gentle mission inside a loud war, and it gives a small force a purpose away from the front. Two enemies may even stop shooting for a minute because neither wants the blame. The choice is whether to spare 15 riflemen now for a bigger economy later.
**How it works, first numbers.**
- A convoy has 12 people and 2 buses. People 52 HP and 1.9 tiles a second, like a slow worker. Buses 250 HP.
- It starts at a neutral village on the map edge or at a town where three or more houses fell within 60 s. At most one convoy at a time and one every 6 minutes.
- **Escort:** keep two or more ground combat units within 8 tiles and the convoy walks toward your nearest Town center or Headquarters. If two sides escort it, it stops and waits.
- **Arrival:** 1 free worker for every 3 people, up to 4 workers, if you have room. The rest pay 10 Money each a minute for 5 minutes. Each bus brings 100 Food.
- **No gain from harm.** Units never target them on their own. There is no loot and no score. A nation that kills three or more in one convoy is named to all players, and its market prices are 15% worse for 3 minutes.
- Hospitals heal them. A hospital within 6 tiles of arrival raises the free workers to 5.

**Files.**
- `engine/refugees.mjs` (new): spawn, walk, escort test, arrival, conduct ledger.
- `engine/frontier.mjs`: reuse the neutral movement pattern used for wildlife. `engine/sim.mjs`: the hostility test near line 1510 must leave them out of automatic targeting. `engine/dispatch.mjs`: count who did the damage.
- `engine/market.mjs`: price penalty. `engine/bridge.mjs`: convoy positions and escort state. `main.gd`: marker and a short line in the alert list.

**Art and sound.** Reuse worker figures from `figures.gd` with bags and mixed clothes, no national marks. One worn bus from an existing truck model. Sound: footsteps and low voices with no words. Keep the tone respectful, no jokes.
**AI.** Economic personalities send one idle squad when a convoy is within 50 tiles and no threat is near home. Computer players never fire at a convoy and pause splash attacks within 4 tiles of one.
**Test.** `tools/refugees_test.mjs` (new): no automatic fire over a 3-minute battle beside them, escort switching, exact arrival count at full population, penalty starts and ends. On screen: convoy is clearly not an army at any zoom.
**First slice.** One timed convoy from a map-edge village with escort and worker reward.
**Risks.** Players may park buildings in the way. Convoys route around and give up after 3 minutes with no harm to anyone. Splash from a distant gun should not brand a player, so count only damage within 10 s of a direct order or at least three deaths.

## Map: Frozen Sound

*Rank 71 of 153. Fun 8 of 10. Size L, about a week. Needs: nothing else. Short name: `frozen-sound-map`.*

**What the player gets.** A winter map where a wide strait of ice separates the sides. Infantry cross it freely. Tanks can cross a few at a time. Shells punch holes, icebreaking ships cut lanes, and holes freeze over again.
**Why it's fun.** The ice is a battlefield you can take away from under somebody. You wait until nine heavy tanks bunch up in the middle, then call the artillery. The attacker answers by spreading out, sending infantry first and watching the cracks. It rewards careful hands over a giant blob.
**How it works, first numbers.**
- Ice covers about 30% of the map in 4 x 4 tile plates. Each plate has strength 100.
- Load a second on each plate: infantry 0, light vehicles 2, main battle tank 5, heavy tank 9, super heavy tank 20. With total load of 6 or less the plate holds forever. Above 6 it loses the excess load each second and shows cracks at 60 and 30.
- So one tank may stand forever, two tanks break a plate in 25 s, and a tank rolling through at 2.45 tiles a second is safe unless it queues.
- Artillery and bomb splash takes 35 from a plate, a heavy bomber load 100. Rifle fire does nothing.
- At 0 the plate is open water. Vehicles on it get 1.5 s to leave, then sink. Infantry fall in, take 40 damage and climb out on the nearest plate.
- Holes freeze again after 100 s. For the next 60 s the new plate has strength 50.
- Destroyers and larger ships break ice by moving into it at x0.35 speed. Submarines pass under the ice freely and can surface only in holes.
- Buildings cannot stand on ice. Ground units slide a little: x0.9 speed and slower turns for tracked vehicles.

**Files.**
- `engine/maps.mjs`: map id 21, two snowy coasts and an ice mask. `engine/roster.mjs` `maps`, `biomes`.
- `engine/ice.mjs` (new): plate arrays (typed arrays, so `engine/save.mjs` and `engine/clone.mjs` carry them as they are), load sum every 10 ticks, break, refreeze.
- `engine/sim.mjs`: ice counts as land for feet and hulls, as water for submarines. `engine/regions.mjs`: a `deep` key that includes ice. `engine/naval.mjs`: surfacing only in holes. `engine/ballistics.mjs`: splash to plates.
- `engine/bridge.mjs`: plate state as one byte each, sent only on change. `terrain.gd`, `map.gdshader`: ice, three crack stages, dark water.

**Art and sound.** Snow ground exists for Pine Inlet and Alpine Pass. New: ice surface with crack decals, a tilt and splash when a plate goes. Sound: creaks that rise in pitch with the load, one great crack.
**AI.** The commander limits armor to one vehicle a plate and leaves 5 tiles between tanks, or takes the land route around both ends. Computer artillery targets a plate when four or more enemy vehicles stand on it or next to it.
**Test.** `tools/ice_test.mjs` (new): strength math from the numbers above, a lone tank never breaks through, region labels split after a full lane is cut, refreeze timing, save with cracks. On screen: cracks are visible from full zoom out and on the minimap.
**First slice.** Ice plates, tank weight and artillery holes on a two-player map. No ships or submarines.
**Risks.** Losing an army to a path queue feels unfair. Cracking plates must flash and sound an alert, and the path cost should rise with load so routes spread out by themselves. Batch map changes to once a second.

## Breaking News

*Rank 132 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [Weather Fronts](09-weather-maps.md#weather-fronts), [Falling Satellite](09-weather-maps.md#falling-satellite). Short name: `breaking-news`.*

**What the player gets.** A news ticker interrupts the match with two headlines. All players vote in secret for the one that happens. The winning event changes the rules for everyone for a few minutes.
**Why it's fun.** You read the vote like a poker table. The player with all the oil pumps wants one thing, the three players without want the other, and the chat goes wild. Everyone gets the same event, so the edge comes from having prepared for it.
**How it works, first numbers.** First vote at 8:00, then every 8 minutes. 25 s to vote. One vote per living nation. A tie is settled by the nation with the lowest score, which gives the last-placed player a real say. Effects start 30 s after the result.

| Headline | Effect for everyone | Time |
|---|---|---|
| Oil strike | No oil pumped, market Oil price doubles | 2:30 |
| Bumper harvest | Fields and berries gather 40% faster | 3:00 |
| Peace march | Nobody can attack within 20 tiles of a Headquarters | 1:30 |
| Solar storm | Radar, drones and satellite scans off | 2:00 |
| Arms fair | Vehicles 20% cheaper, infantry 20% dearer | 2:00 |
| Fault line | A quake opens one 24-tile crack in the middle, impassable, then it fills | 4:00 |
| Meteor shower | 12 small impacts in no man's land, each leaves one Steel node of 500 | 0:40 |
| Ceasefire prize | The first nation to kill 30 units gets 1,000 Money | 3:00 |

- The deck is shuffled once from the match seed. No card repeats until all eight have been seen.
- Cards that cannot work on this map, such as Oil strike when nobody has a pump, are skipped before the vote.

**Files.**
- `engine/news.mjs` (new): deck, vote state, active event, one small handler for each card.
- `engine/bridge.mjs`: a `newsVote` order that travels like any other order, and the report. Votes stay secret on screen until the result, but they are in the order stream.
- `engine/oil.mjs` `pump()`, `engine/economy.mjs`, `engine/market.mjs`, `engine/recon.mjs`, and prices from `spec()` in `engine/doctrine.mjs`: read one shared modifier object. `engine/frontier.mjs` cliffs code can lay the crack.
- `engine/scenario_triggers.mjs`: later, a `startNews` effect for scenario makers. `news_ticker.gd` (new): ticker and vote card. `engine/lobby.mjs`: events bit of `world`.

**Art and sound.** One ticker panel, eight small icons, one four-note news jingle. Anchor lines written for an invented channel. Sample: "This is Channel Nine. The oil crews have put down their tools. So has your tank column."
**AI.** Each computer player scores both cards against its own stock, army mix and rank, then votes with a little personality noise. It reacts to the result: stocks Oil before a strike, or pulls back from a peace zone.
**Test.** `tools/news_test.mjs` (new): same deck from same seed, tie rule, a player who leaves does not block, every effect ends and restores the exact old values, rejoin in the middle of a vote. On screen: the card never covers the command card or takes keyboard focus.
**First slice.** Four cards that are only number changes: Oil strike, Bumper harvest, Solar storm, Arms fair.
**Risks.** Random rule changes annoy serious players, so it is a room option and off by default online. Teams can outvote a lone player, so in team games each team has one vote. The crack must never cut the only path between two starts, so test the region labels first and skip the card if it would.
