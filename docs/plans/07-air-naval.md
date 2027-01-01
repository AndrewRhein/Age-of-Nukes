# 07 Air and naval depth

Notes for every idea here. Numbers are final in-game values, after the multipliers in `engine/roster.mjs` (for example the Transport aircraft really has 690 HP and the Fighter 440). Speeds are tiles a second, one second is 10 ticks, costs are [Food, Timber, Steel, Oil, Money]. Every idea changes rules, so each needs a new protocol number in `engine/bridge.mjs`. Keep new state as plain data on units or on the world so `engine/clone.mjs` copies it, and check a round trip in `engine/save.mjs`.

## Paradrop assault

*Rank 2 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: engine/transport.mjs. Short name: `paradrop-assault`.*

**What the player gets.** A Drop order on the Transport aircraft. The plane flies a straight pass over the marked line and the soldiers jump out one by one under canopies. A full plane drops two rifle squads. Later, a heavy drop puts a light tank on three big parachutes.
**Why it's fun.** A sky full of canopies over an undefended oil field is a story players retell. The choice is where to risk 520 Food of riflemen and a 148 Steel plane. Flak under the flight line answers it, and so does a small reserve kept at home.
**How it works, first numbers.**
- Press Drop, drag a line up to 14 tiles long. One soldier leaves every 0.2 seconds, so 30 need about 6 seconds, or 35 tiles of flight at speed 5.8. If the line is shorter, the plane comes round for a second pass.
- Each jumper drifts for 4 seconds and lands within 1.5 tiles of the exit point. The offset comes from the match dice.
- In the air a jumper cannot shoot and takes 50% more damage. Rifles can hit canopies.
- A landed squad needs 3 seconds to regroup, then fights normally.
- Jumpers over water or blocked tiles slide to the nearest open ground within 3 tiles. Beyond that they are lost, and the order preview turns red first.
- If the plane dies with jumpers aboard, half of them bail out at once.
- Heavy drop: Airfield upgrade, [0,0,180,90,150], Modern Day. Light tank or APC only, lands at 85% HP.

**Files.** `engine/transport.mjs`: a `paradrop` order beside `disembark` and `dropStep`, which today need landed planes. `engine/airfields.mjs`: straight drop run, reusing the bomber line-up. `engine/sim.mjs`: parse the order, hold the `chute` state, block firing. `engine/roster.mjs`: heavy drop research. `engine/bridge.mjs`: chute height in the unit packet. `command_card.gd` and `command.gd`: button and line preview. `visuals.gd`: canopy and swing.
**Art and sound.** One canopy mesh in the nation color, one large canopy. Reuse infantry models and the bomber's drop path. Wind flap sound and one "green light" bark.
**AI.** `engine/warfare.mjs` scores a drop on oil pumps or artillery when `engine/intel.mjs` `corridor` reports low anti-air risk. The defender keeps one squad near oil after the first drop it suffers.
**Test.** `tools/paradrop_test.mjs` (new): 30 riflemen leave, 30 land, none on water. Killing the plane halfway loses only half the rest. Clone during descent gives the same landing tiles. On screen, canopies open and no soldier pops.
**First slice.** One rifle squad, one straight pass, no heavy drop.
**Risks.** Thirty falling actors per plane costs frames, so draw them in the crowd batch. Drops inside a base at minute eight could feel unfair, so require scouted ground.

## Downed pilots

*Rank 7 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: engine/airfields.mjs. Short name: `downed-pilots`.*

**What the player gets.** When a crewed plane dies, its pilot may eject and drift down. Bring the pilot home and the next plane is cheaper and better. Capture an enemy pilot and trade or hold them. Each pilot has a callsign and a kill count.
**Why it's fun.** A lost dogfight becomes a second, smaller mission instead of a shrug. You decide whether one ace is worth a helicopter, and the enemy can sit beside the pilot as bait.
**How it works, first numbers.**
- Fighter, strike fighter, ground attack plane, bombers: 60% eject chance from the match dice. One-way planes have no pilot.
- Pilot unit: 60 HP, speed 2.2, sight 8, pistol 3 damage at range 3, no population.
- A flare shows the landing spot to both sides for 10 seconds. After that normal sight rules apply.
- Rescue: load into any transport, or walk within 2 tiles of an own airfield or carrier. The reward is one plane of the lost type at 50% cost within 120 seconds, and it starts with the pilot's rank.
- Rank: one step for each 3 air kills, up to 3 steps, 5% damage a step.
- Capture: an enemy infantry squad within 1.5 tiles for 4 seconds. The captor walks the pilot to its headquarters for 150 Money. Until then the pilot can be freed.
- Pilot over water floats on a raft for 90 seconds.
- Most live pilots per player: 6. Extra ones are not created.

**Files.** `engine/pilots.mjs` (new): eject, capture, reward, limits. `engine/sim.mjs`: call it where aircraft are removed. `engine/roster.mjs`: `pilot` as a unit nobody can train. `engine/airfields.mjs`: rescue and discounted order. `engine/results.mjs`: aces and rescues. `engine/bridge.mjs`: callsign and rank. `airfield_traffic.gd`: names in the roster. `visuals.gd`: pilot, raft, flare.
**Art and sound.** Reuse the scout body with a helmet color, the paradrop canopy and a small raft. New original callsign list of 60 names. Radio beeps near the pilot.
**AI.** Sends one transport helicopter if the route is quiet, and the nearest idle squad for an enemy pilot within 25 tiles.
**Test.** `tools/pilots_test.mjs` (new): fixed seed gives the same ejects, rescue applies one discount only, capture pays once, the limit holds. Check the flare on screen.
**First slice.** Fighter pilots eject over land, walk home and give the discount.
**Risks.** Big air battles could litter the field, so the limit matters. Discounts must not stack with national discounts below 40% of list price.

## Boarding parties and prize ships

*Rank 9 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: engine/transport.mjs. Short name: `boarding-prizes`.*

**What the player gets.** Patrol boats, corvettes and landing craft can board a damaged ship. Win the deck fight and it is yours, guns, cargo and all. Container vessels can be taken with their Steel still aboard.
**Why it's fun.** Stealing a 280 Steel battleship with 62 Steel landing craft is the best heist at sea. The attacker must stop firing at the right moment. The defender can keep soldiers aboard, keep escorts near, or scuttle.
**How it works, first numbers.**
- Target must be a surface ship under 35% HP, or an unescorted container vessel at any HP.
- Boarding craft comes alongside within 1.2 tiles. Both hulls stop for the fight.
- Attack strength is the HP of infantry aboard the boat. Patrol boats and corvettes carry a built-in party worth 300. A landing craft may bring 12 riflemen, 876 HP, or 12 special forces, 1,476 HP. Two craft can board together.
- Defense strength: freighter 120, patrol boat and corvette 200, frigate and destroyer 400, cruiser 600, battleship and carrier 900. Infantry carried aboard adds its HP.
- Each second, both sides lose 8% of the other's starting strength. First to zero loses. A bar shows the fight.
- Prize ship keeps its HP, moves at 60% and cannot fire until it has spent 20 seconds within 4 tiles of an own naval yard.
- Scuttle: owner presses it during the fight, and the ship sinks after 6 seconds. Nearby hulls within 2 tiles take 150 damage.
- A prize counts toward population. At the limit it can be sold for 40% of its Steel.

**Files.** `engine/boarding.mjs` (new): the contest and ownership change. `engine/sim.mjs`: order, owner lists, selection cleanup. `engine/trade.mjs`: cargo paid to the captor, old route dropped. `engine/airfields.mjs`: carrier berths when the owner changes. `engine/results.mjs`: ships taken. `command_card.gd`: Board and Scuttle. `visuals.gd`: lines, flag change.
**Art and sound.** Rope lines, a flag lowered and raised, small muzzle flashes. Reuse infantry. Bell, shouting, a captain's surrender line.
**AI.** Hunts lone freighters. Scuttles when it is losing and no friend is within 15 tiles.
**Test.** `tools/boarding_test.mjs` (new): a fixed fight gives a fixed winner, captured cargo pays once, population stays right, saving in the middle works. Check ship color and minimap.
**First slice.** Patrol boats capture container vessels only.
**Risks.** Ownership change touches many caches in the simulation. Test control groups, queued orders and sonar lists.

## Carrier air wing

*Rank 64 of 153. Fun 8 of 10. Size L, about a week. Needs: engine/airfields.mjs. Short name: `carrier-air-wing`.*

**What the player gets.** Today a carrier holds three planes and builds only fighters. This gives it a real wing, one deck upgrade out of three, and a Strike package button that launches everyone to arrive together.
**Why it's fun.** A carrier becomes the heart of a fleet and a plan of its own. Deck choice says who you are. A full deck caught while refueling burns, so timing a raid against it is a thrill.
**How it works, first numbers.**
- Berths rise from 3 to 6. Population cost rises from 2 to 6, and price from [0,220,310,180] to [0,260,380,220].
- The carrier builds fighters, strike fighters and transport helicopters. Helicopters take one berth.
- One deck upgrade per ship, 25 seconds:

| Deck | Cost | Effect |
|---|---|---|
| Angled deck | [0,0,150,0,120] | Launch and land at once, launches every 2 seconds |
| Armored deck | [0,60,220,0,80] | +500 HP, deck fires half as strong |
| Hunter deck | [0,0,120,60,120] | Helicopters drop sonar buoys, range 9, last 60 seconds, 3 at a time |

- Strike package: pick a target. Fast planes wait in orbit so that all arrive within 1.5 seconds.
- Deck fire: if the ship takes over 200 damage in 5 seconds while planes are on deck, it burns for 15 HP a second for 12 seconds. A Repair ship within 5 tiles stops it in 3.
- Planes without a carrier look for any own or allied field in fuel range.

**Files.** `engine/airfields.mjs`: capacity, `available`, deck timing and rally wave. `engine/roster.mjs`: numbers and deck upgrades. `engine/sim.mjs`: carrier `orders`, queue and sonar buoy list. `engine/scenario_data.mjs`: berth limits. `engine/bridge.mjs`: deck state. `airfield_traffic.gd`, `command_card.gd`, `visuals.gd`: roster, buttons, parked planes, smoke.
**Art and sound.** Use the present carrier with parked plane models at 60% scale. Add catapult steam and deck crew dots. New alarm and catapult sounds.
**AI.** Keeps the carrier 25 tiles behind its destroyers, with two fighters overhead. Picks Hunter deck after losing a ship to a submarine.
**Test.** Extend `tools/carrier_production_test.mjs` and add `tools/carrier_wing_test.mjs` (new): no berth is used twice, strike arrival spread is at most 15 ticks, deck fire ends, planes divert when the ship sinks.
**First slice.** Six berths, strike fighters and the Strike package button.
**Risks.** Old saves hold three-berth carriers, so grow them safely on load. Watch six planes circling in a narrow bay.

## The war airship

*Rank 47 of 153. Fun 9 of 10. Size L, about a week. Needs: engine/transport.mjs. Short name: `war-airship`.*

**What the player gets.** One enormous armored airship per player in the Modern Day epoch. It crawls across the map, sees far, repairs what is below, lowers soldiers on ropes and carries one weapon deck. When it dies, it dies for eight seconds.
**Why it's fun.** Everyone on the map looks up when it arrives. It is a walking stage for a push, and killing it is a group project. The attacker must guard it. The defender decides whether to shoot it over their own city.
**How it works, first numbers.**
- Built at the Helipad for [0,200,700,350,1200] in 90 seconds. One alive per player, 10 population.
- 3,600 HP, speed 1.1, sight 26, needs no fuel, cannot be repaired within 12 seconds of taking damage.
- Carries 45 infantry, which is three rifle squads. Ropes land one squad every 6 seconds on open ground.
- Repair beam: 10 HP a second each to the 6 most damaged friendly vehicles within 7 tiles.
- One deck, chosen when ordering:

| Deck | Effect |
|---|---|
| Gun gallery | 6 guns, each 20 damage every second, range 9, ground only |
| Drone nest | Keeps 4 Attack drones flying, replaces one every 20 seconds |
| Hospital | Infantry within 7 tiles heal 4 HP a second |

- Anti-air fire always hits. Six fighters kill it in about 15 seconds.
- Crash: it glides 10 tiles along its heading for 8 seconds, then deals 500 damage within 5 tiles and 2,000 to buildings. The hull leaves 250 Steel for whoever sends workers.

**Files.** `engine/airship.mjs` (new): decks, ropes, crash path. `engine/roster.mjs`: unit and limit, like the hero limit. `engine/transport.mjs`: let it unload without landing. `engine/airfields.mjs`: a large value in `SPACE` so planes keep clear. `engine/sim.mjs`: hover movement and the falling state. `engine/bridge.mjs`, `visuals.gd`: height, damage stages, crash. `command_card.gd`: deck choice. `field_sound.gd`: engine drone.
**Art and sound.** New hull about 9 tiles long with national tail fins, a gondola, lamps and moving propellers. Three burn stages. Deep hum, creaking, a long groan when falling.
**AI.** Builds one when it leads in Steel and sends at least 8 escorts. Defenders call all anti-air within 40 tiles.
**Test.** `tools/airship_test.mjs` (new): limit of one, 45 seats, crash damage lands once, steel is paid once, save during the fall works. On screen, selection still works for units under it.
**First slice.** Hull, carrying troops, ropes and the crash. No decks.
**Risks.** It hides units from the camera, so fade the hull when the cursor is beneath it. Crash damage must not reward flying it into a headquarters on purpose: self-destruct and order-free crashes deal half.

## Raise the wrecks

*Rank 25 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: engine/naval.mjs. Short name: `raise-the-wrecks`.*

**What the player gets.** Every warship that sinks leaves a wreck marked on the water. A new Salvage ship strips it for Steel or raises the whole hull for its own side. Yesterday's enemy battleship returns with rust and your flag.
**Why it's fun.** Sea battles now leave something to fight over. The winner of the first clash must hold the water to profit. The loser can sneak in, or send a submarine to wait beside the bait.
**How it works, first numbers.**
- Wrecks come from ships with a Steel cost of 80 or more. They last 240 seconds. At most 24 exist, and the oldest goes first.
- Wrecks never block ships or building.
- Salvage ship from the Naval yard: [0,110,90,40], 14 seconds, 2000s, 300 HP, speed 2.3, unarmed, 2 population.
- Strip: 30 seconds within 1.5 tiles, pays 35% of the original Steel in steps of 5 seconds. A destroyer gives 51, a battleship 98.
- Raise: 45 seconds without a break and 30% of the original price. The hull returns at 30% HP, speed halved until it reaches 80% HP at a naval yard or beside a Repair ship.
- Either side may salvage any wreck. Damage to the Salvage ship pauses the work for 4 seconds.
- A raised ship cannot be raised a second time. It leaves no wreck.
- A rusty ship costs normal population. Raising needs free population first.

**Files.** `engine/salvage.mjs` (new): wreck list, timers, payout, ownership. `engine/sim.mjs`: add a wreck when a ship is removed, and the salvage order. `engine/roster.mjs`: the ship. `engine/recon.mjs`: wrecks seen once stay remembered. `engine/bridge.mjs`: wreck list for each seat. `visuals.gd`: keep a dim hull under water after the present sinking, cranes, rust tint. `engine/results.mjs`: ships raised.
**Art and sound.** Reuse each ship model, tilted and darkened below the surface, with a buoy above. Salvage ship can start as the Repair ship with a crane. Chain winch and a cheer.
**AI.** After winning a sea fight, sends one Salvage ship if no enemy ship was seen within 20 tiles for 20 seconds. Strips by default, raises cruisers and larger.
**Test.** `tools/salvage_test.mjs` (new): Steel totals are exact, two crews cannot both be paid, limits and age work, raised ships cannot loop. Check that fog hides wrecks nobody has seen.
**First slice.** Strip only, with the Repair ship doing the work.
**Risks.** Winners may snowball. Stripping pays well under the building price, and the crew stands still for a long time.

## Hovercraft and beach assault

*Rank 69 of 153. Fun 8 of 10. Size L, about a week. Needs: engine/regions.mjs, engine/traffic.mjs. Short name: `hovercraft-assault`.*

**What the player gets.** The first vehicle that crosses between water and land without stopping. An Assault hovercraft carries tanks and roars up the beach. A light Raider version hunts workers. Both pass over sea mines, and the Raider can sweep them.
**Why it's fun.** Coasts stop being safe walls. The defender must think about every flat beach, and the attacker picks one in secret. Coastal batteries, walls and forests all answer it.
**How it works, first numbers.**

| Unit | Cost | HP | Speed sea / land | Load and weapon |
|---|---|---|---|---|
| Assault hovercraft | [0,90,190,120], 18 s, 2000s | 420 | 4.2 / 2.6 | 16 slots: two main battle tanks, or 16 infantry. No gun |
| Raider hovercraft | [0,40,90,70], 11 s, 2000s | 210 | 4.8 / 3.2 | 10 damage each 0.8 s, range 6 |

- Trained at the Naval yard. Two population each.
- Cannot enter forest, buildings, walls or steep ground.
- Slides: it needs 1.2 seconds to turn a right angle and drifts up to 1.5 tiles.
- Unload takes 2 seconds on land. Troops get 20% faster movement for 6 seconds after landing.
- Mines ignore hovercraft. A Raider on Sweep clears mines within 2.5 tiles at one every 2 seconds.
- Coastal batteries can target them on water and on land. They take 25% more damage from that source.
- Land the same craft group within 5 seconds and a beach flag appears: a free rally point for 60 seconds.

**Files.** `engine/regions.mjs`: a new `hover` region key that joins water and open land. `engine/sim.mjs`: path and step checks that today split on `sea`. `engine/traffic.mjs`: drift and hull size. `engine/roster.mjs`, `engine/transport.mjs`: units and loading. `engine/mines.mjs`: ignore and sweep. `engine/landings.mjs`: AI ferry may aim inland. `visuals.gd`: skirt, spray, dust. `command_card.gd`: Sweep.
**Art and sound.** Two new models with big rear fans and a soft skirt. Spray over water, dust over land. Loud fan sound that changes with the surface.
**AI.** On island maps it groups 3 Assault craft and picks the beach with the lowest known risk, using the present landing risk score.
**Test.** `tools/hovercraft_test.mjs` (new): a route crosses a shoreline both ways, never enters forest, never triggers a mine, a tank loads and unloads on land. Run `tools/islands_test.mjs` and `tools/navigation_test.mjs` unchanged.
**First slice.** The Assault hovercraft, one beach, no drift and no sweeping.
**Risks.** A third movement type touches pathfinding caches, so measure large matches. Maps that relied on water for safety need a warning in the map notes.

## Ocean fort

*Rank 73 of 153. Fun 8 of 10. Size L, about a week. Needs: engine/placement.mjs, engine/oil.mjs. Short name: `ocean-fort`.*

**What the player gets.** A real base in open water. A slow construction barge anchors at a spot you pick and unfolds into a platform with four sockets. Each socket takes one module. It can guard a strait, feed planes or pump oil from the seabed.
**Why it's fun.** Nobody can own the middle of the sea today. Now a strait has a gatekeeper and a reason to fight there. Modules make every fort different. Submarines, battleships and boarding crews answer it, and it has no walls to hide behind.
**How it works, first numbers.**
- Construction barge from the Naval yard: [0,160,320,80,200], 40 seconds, 2000s, 500 HP, speed 1.0, 2 population.
- Anchors on 5 by 5 tiles of water at least 4 tiles from shore and 20 tiles from another fort. Unfolds in 25 seconds. Limit 2 per player.
- Platform: 14,000 HP, sight 18. A Fortress on land has 27,250.
- Modules take 20 seconds each and can be replaced:

| Module | Cost | Effect |
|---|---|---|
| Gun tower | [0,40,130] | 60 damage every 1.9 seconds, range 14, sea and land |
| Flak ring | [0,40,110] | 22 damage every 0.5 seconds, range 9, air only |
| Helideck | [0,60,90,40] | Builds and repairs helicopters, emergency strip for one plane |
| Dock | [0,80,80] | Repairs ships within 4 tiles at 12 HP a second, accepts fish |
| Oil rig | [0,120,180,0,400] | Only above a seabed field. 3 oil a second, no pipeline |

- Seabed fields: 2 to 4 per water map, 4,800 oil each, always an equal distance from paired starts.
- A burning rig explodes for 300 damage within 4 tiles when the platform dies.

**Files.** `engine/seafort.mjs` (new): anchor, sockets, modules. `engine/placement.mjs` and the placement preview in `main.gd`: water footprint and minimum distance. `engine/maps.mjs`, `engine/islands.mjs`: seabed fields. `engine/oil.mjs`: a rig that pays without a refinery. `engine/roster.mjs`: barge, platform, modules. `engine/regions.mjs`: platform blocks ships. `visuals.gd`, `command_card.gd`: model and socket buttons.
**Art and sound.** One platform on four legs, five modules made from existing tower, helipad and pump parts. Waves on the legs, a fog horn, a burning rig.
**AI.** On water maps it takes the seabed field nearest home after minute 12, with Oil rig first, then Flak ring. Attacks enemy forts with ships of range 13 or more.
**Test.** `tools/seafort_test.mjs` (new): bad spots are refused, ships path around it, rig pays 3 a second until dry, fields are fair for every seat, saved modules return. Run `tools/oil_test.mjs`.
**First slice.** Platform with Gun tower and Oil rig on the Islands map.
**Risks.** A fort in a narrow channel can block a whole side. Always refuse a spot that cuts the water region in two.

## Ghost squadron

*Rank 20 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: engine/recon.mjs, engine/airfields.mjs. Short name: `ghost-squadron`.*

**What the player gets.** One new plane that carries no bombs and can win the battle. It weakens radar and missiles around it. Once per flight it draws a ghost raid: eight false planes flying toward a place you choose.
**Why it's fun.** You send a fake raid east while the bombers come from the west. The enemy must decide which one is real. Sharp players learn the tells, so it is a game of bluff and not a switch that turns defense off.
**How it works, first numbers.**
- Jammer from the Airfield: [0,0,150,130,120], 18 seconds, Modern Day, 440 HP, speed 6.2, sight 16, 2 population, unarmed. Limit 3.
- Jam toggle, radius 13: enemy Early warning aircraft, Mobile radar and Reconnaissance drones see half as far. Enemy SAM batteries, launchers and anti-air infantry take 60% longer to reload. Guns are not affected.
- Several jammers do not add up.
- Cost of jamming: the plane appears on every enemy minimap as a bright cone, and SAMs reach 25% farther against it.
- Ghost raid: pick a start and an end up to 60 tiles apart. Eight false contacts fly it at speed 6.8 for up to 12 seconds. Once per refuel.
- Tells: ghosts cast no ground shadow, make no sound and vanish when a unit with sight 20 or more looks at them from within 10 tiles.
- SAMs do fire at ghosts, and each missile is wasted. Ghosts cannot block, damage or score.

**Files.** `engine/jamming.mjs` (new): jam field and ghosts. `engine/recon.mjs` and `sight` in `engine/roster.mjs`: shorter sight for marked units. `engine/sim.mjs`: reload factor and ghost targets. `engine/airfields.mjs`: one use per sortie. `engine/intel.mjs`: computer players may believe ghosts. `engine/bridge.mjs`: send ghosts to enemies as planes, and to the owner as ghosts. `visuals.gd`, `command_card.gd`: cone, flicker, buttons.
**Art and sound.** Reuse the strike fighter with two pods and a national stripe. Minimap snow and radio static at the edge of a jammed view.
**AI.** Uses ghosts only with a raid of 4 or more planes, aimed at the far side of the base. As a victim, it believes a ghost raid 70% of the time on lower settings and 35% on the hardest.
**Test.** `tools/jamming_test.mjs` (new): reload and sight factors, no stacking, ghosts never change HP or scores, owner and enemy packets differ as intended, every client stays in step.
**First slice.** The Jam toggle and the minimap cone. Add ghosts next.
**Risks.** The packet must not reveal which planes are false. Use ordinary looking IDs and no extra field for enemy seats.

## Flying tanker

*Rank 114 of 153. Fun 6 of 10. Size M, 1 to 3 days. Needs: engine/airfields.mjs. Short name: `flying-tanker`.*

**What the player gets.** A tanker that flies a racetrack where you place it. Thirsty planes line up behind it, drink and go back to work. You can win the air far from home without building a runway at the front.
**Why it's fun.** One fat plane keeps twelve others alive, so both sides start hunting and guarding it. Killing the tanker at the right moment makes the whole raid turn home.
**How it works, first numbers.**
- From the Airfield: [0,0,170,160], 17 seconds, 2000s, 690 HP, speed 5.3, sight 13, 2 population. Limit 3.
- Carries 480 seconds of fuel for others, which is 5 full tanks of 96 seconds. Its own fuel is separate.
- Two hoses. A plane joins within 1.2 tiles and takes 12 seconds of fuel every second, so a full drink takes 8 seconds.
- Joined planes fly straight, cannot fire and take 20% more damage.
- Planes below 30% fuel pick the tanker when it is closer than home and has fuel. A toggle on the airfield turns this off.
- It gives fuel only. Bombs and repairs still need a hangar, so empty bombers go home.
- Each full drink costs the owner 12 Oil. With no Oil, no fuel flows.
- When shot down with more than half its load, it bursts for 120 damage within 2.5 tiles in the air.

**Files.** `engine/refuel.mjs` (new): hose slots, queue, transfer. `engine/airfields.mjs`: choose tanker or home in the present low fuel decision, and keep a safe return reserve. `engine/roster.mjs`: unit. `engine/sim.mjs`: racetrack order and Oil charge. `engine/bridge.mjs`: load and joined pairs. `airfield_traffic.gd`: fuel left. `visuals.gd`: hoses and steady formation.
**Art and sound.** Reuse the Transport aircraft with two wing pods and hose lines. Soft clunk on contact and two calm radio lines.
**AI.** Builds one when its chosen target is more than 70 tiles from the nearest own field. Parks it 20 tiles behind the fighters. Enemy fighters give it extra target value.
**Test.** `tools/refuel_test.mjs` (new): fuel given equals fuel lost, Oil is charged once per drink, planes still get home when the tanker dies mid-drink, two planes never share a hose. Run `tools/airfields_test.mjs`.
**First slice.** One hose, one racetrack, strike fighters only.
**Risks.** Endless air cover could choke a match. The Oil charge, the limit and the missing ammunition are there to stop it. Check the numbers on the largest map.
