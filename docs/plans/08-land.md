# 08 Land warfare and squad depth

All numbers are final in-game values, after every balance pass in `engine/roster.mjs`. One second is 10 ticks. Costs are [Food, Timber, Steel, Oil, Money]. Reference points: rifle squad 15 x 73 HP for [260,0,0,0,25], main battle tank 370 HP for [0,0,126,60], bunker 9250 HP for [0,100,75], reinforced wall panel 9500 HP.

Every idea here changes the rules, so each needs a new `protocol` number in `engine/bridge.mjs`. New state must be plain data so `engine/save.mjs` and `engine/clone.mjs` carry it. Add each new test to the list in `tools/desktop.sh`.

## Dig in: trenches you draw

*Rank 65 of 153. Fun 8 of 10. Size L, about a week. Needs: thrown and knocked-over soldiers. Short name: `dig-in-trenches`.*

**What the player gets.** Select any infantry, press Dig, and drag a line the way you drag a wall. The soldiers dig it themselves. Anyone standing in it is hard to hit from the front and shrugs off tank blasts. The trench stays on the map and anyone can use it, including the enemy who takes it.
**Why it's fun.** A poor player can hold a ridge against tanks with shovels. The attacker must choose: burn it, flank it, shell it for a long time, or drive heavy armor over it. Taking a trench and using it against its makers is a story every time.

**How it works, first numbers.**

| Rule | Value |
|---|---|
| Cost | 4 Timber a tile, up to 40 tiles a drag |
| Digging | 6 seconds of work a tile for one soldier, up to 3 soldiers a tile, engineers count double |
| Room | One soldier a tile, with 0.76 spacing kept along the line |
| Direct fire from the front | 50% less damage |
| Blast and splash | 65% less damage, no knockdown |
| Fire from within 45 degrees of the trench line | Full damage, so flanking pays |
| Flamethrower and flame tank | 50% more damage |
| Vehicles | All cross at half speed. Heavy and super heavy tanks collapse a tile after 2 seconds on it |
| Limit | 160 tiles a player, oldest empty tile fills in first |

- Trenches have no HP, block nobody and are never a target. Artillery fills in a tile after 400 damage lands on it.
- Workers cannot dig. This keeps it a soldier's job.

**Files.**
- `engine/trenches.mjs` (new): a Map from tile to {axis, owner, work, wear}, plus dig, cover and collapse functions.
- `engine/sim.mjs`: a `dig` command beside `build`, a dig job, and the vehicle crossing rule in the movement budget.
- `engine/ballistics.mjs`: ask for cover inside `hurt` in `land`.
- `engine/barriers.mjs`: reuse `lineQuote` ideas for the preview. Do not add a building kind.
- `engine/formations.mjs` and `engine/ranks.mjs`: soldiers ordered onto a trench take slots along it.
- `engine/bridge.mjs`: send changed tiles only, under fog rules. `command.gd` and `main.gd`: button, drag preview. `terrain.gd`: the cut in the ground.

**Art and sound.** A dark strip with raised dirt lips, drawn like the field surface. Four pieces: straight, diagonal, bend, end. Reuse worker digging swings and `data/sfx_build.bin`. Later add duckboards, sandbags and a helmet row.
**AI.** A computer player on Hold digs 12 to 20 tiles facing the last attack at its camp. When attacking, `engine/counters.mjs` raises the value of flame units and artillery against entrenched troops.
**Test.** `tools/trenches_test.mjs`: cost is taken once, 15 soldiers dig 15 tiles in 6 seconds, frontal tank damage halves, flank damage does not, a heavy tank collapses a tile, save and clone keep the map equal. On screen: a squad drops in without jitter and the lips read at normal zoom.
**First slice.** Straight trenches only, frontal cover and the flame bonus. No collapse.
**Risks.** Infantry stalemates: the flank rule, tile limit and flame bonus must ship together. Cover checks run on every hit, so keep them to one Map lookup.

## Hold the block: fighting for buildings

*Rank 37 of 153. Fun 9 of 10. Size L, about a week. Needs: engine/transport.mjs. Short name: `hold-the-block`.*

**What the player gets.** Infantry can enter houses, apartments and office towers and shoot from the windows. Enemy infantry can storm the same building. A fight then runs inside, floor by floor, with muzzle flashes moving up the windows. Win it and the building becomes your strongpoint until you leave.
**Why it's fun.** Cities stop being soft targets and become the hardest ground on the map. The attacker chooses between losing soldiers to take the tower intact or losing time and steel to flatten it. The defender risks tax income for a fortress.

**How it works, first numbers.**

| Building | Soldiers | Floors | Window range bonus |
|---|---|---|---|
| House | 6 | 1 | +0 |
| Office tower | 15 | 3 | +1.5 |
| Apartment complex | 30 | 2 | +1 |

- Entering takes 2 seconds for each squad. At most 8 soldiers fire out of one side at a time, at normal damage.
- Soldiers inside take no damage from gunfire outside. When the building loses HP, they share 15% of that damage.
- Storming: move a squad onto an enemy-held building and it breaches the door in 4 seconds. Each second both sides trade damage at point blank. Defenders deal 25% more on every floor above the ground.
- Special forces and flamethrowers deal double damage inside. Snipers, mortars and anti-tank crews deal half.
- While held by an enemy, a building pays its owner no tax and its housing does not count for new training. It cannot produce for the invader.
- If it collapses, everyone inside dies except one in four, who crawl out at 30% HP.

**Files.**
- `engine/urban.mjs` (new): occupation, window fire and room fights.
- `engine/transport.mjs`: `accepts`, `load` and `disembark` learn about non-transport buildings and hostile entry. Keep the existing bunker and fortress rules.
- `engine/roster.mjs`: a `rooms` and `floors` value on `home`, `office`, `flats`.
- `engine/sim.mjs`: the early return for `u.inside` in the unit step needs a window-fire path. Tax and cap count in the player tally.
- `engine/bridge.mjs`: occupied state, hidden under fog unless seen firing.
- `command.gd`, `main.gd`, `visuals.gd`: storm cursor, floor meter, window flashes.

**Art and sound.** Reuse all city models. Add a small flash quad at preset window points and a team flag on the roof. Reuse `sfx_rifle.bin` with a low-pass filter for indoor fire.
**AI.** Defenders under attack send idle rifle squads into the nearest office or apartment within 10 tiles. Attackers storm only with twice the soldiers, otherwise they shell it.
**Test.** `tools/urban_test.mjs`: capacity holds, tax stops and returns, 15 special forces beat 15 riflemen on equal floors, collapse leaves the right survivors, no soldier is stranded after save and rejoin. On screen: check a roof flag and window flashes on several of the 32 city styles.
**First slice.** Garrison and window fire in office towers only. Storming comes second.
**Risks.** Victory rules must ignore occupied homes. Window flashes must not leak hidden garrisons. Cap window shooters to protect frame time and balance.

## Squad legends: named squads with a war diary

*Rank 13 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: engine/squad_replenishment.mjs. Short name: `squad-legends`.*

**What the player gets.** Every infantry squad and tank counts its own deeds. At three ranks it earns a small bonus, a chevron and a name drawn from what happened, such as "The Bridge Wolves" for a squad that fought on a bridge. Click the name to read its diary. The results screen shows the most famous squad on each side.
**Why it's fun.** Units stop being replaceable. Do you pull back four survivors of a legendary squad to refill them, or spend them to hold the line? The enemy can see the chevron and hunt it for a bounty.

**How it works, first numbers.**

| Rank | Deed points | Bonus |
|---|---|---|
| Regular | 0 | None |
| Veteran | 150 | +5% damage, +5% HP |
| Elite | 450 | +10% damage, +10% HP, sight +1 |
| Legend | 1000 | +15% damage, +15% HP, name shown to all who see it |

- One point for each 10 HP of hostile damage by the squad. Killing a unit gives 20. Surviving a fight with under a third of the members gives 60.
- Attacking a squad worth less than a quarter of your own value gives half points.
- Killing a Legend pays the killer 150 Money and a headline.
- A squad standing within 5 tiles of a finished hospital or barracks, out of combat for 15 seconds, regains one member every 8 seconds for its normal price share. New recruits cost the squad 4% of its points each.
- Diary: at most 12 entries, each {tick, type, place, number}.

**Files.**
- `engine/legends.mjs` (new): points, ranks, name tables, diary. Store records in a Map keyed by squad ID, or unit ID for vehicles.
- `engine/dispatch.mjs`: `damage` already knows the attacker and credited amount, so call one hook there.
- `engine/doctrine.mjs`: do not touch `spec`. Apply the rank multiplier where `engine/sim.mjs` computes fired power, and raise `max` once at promotion.
- `engine/squad_replenishment.mjs`: reuse its clear-ground placement for paid refills.
- `engine/results.mjs` and `results.gd`: a famous squads strip. `command.gd`: rank, name, diary popup. `crowd.gd`: one chevron per squad.

**Art and sound.** Three chevron icons, a gold banner for Legends. Short original promotion sting made from existing `sfx_ready.bin`. Names come from 60 original first words and 60 second words, seeded.
**AI.** Computer players withdraw a Veteran or better squad at 35% strength when a hospital is reachable. They add 20% target value to enemy Legends.
**Test.** `tools/legends_test.mjs`: same log gives same names on two worlds, farming cheap targets pays half, a dead squad frees its record, refills charge correctly, old saves load with no ranks. On screen: chevrons stay readable in a 500 population fight.
**First slice.** Points, three ranks, names and the chevron. Diary and bounty later.
**Risks.** Snowballing. The cap of 15% and the recruit dilution keep a lead beatable. Friendly fire and god mode must give zero points.

## Abandoned armor: steal their tanks

*Rank 3 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: engine/transport.mjs. Short name: `abandoned-armor`.*

**What the player gets.** Some vehicles do not explode when beaten. The crew bails out and the hull sits smoking. Any engineer, special forces squad or recovery vehicle can claim it. A Russian tank can end the day in your army, still in its old shape with your color on it.
**Why it's fun.** Every tank battle leaves a second battle over the leftovers. Do you hold the field for prizes or push on? Losing a super heavy tank to three engineers is a disaster people will talk about.

**How it works, first numbers.**
- A ground vehicle brought to 0 HP by gunfire has a 25% chance to be abandoned. Super heavy units always are. Flame, mine, bomb and nuclear kills never leave a hull.
- The hull has 30% of full HP, belongs to nobody, blocks movement like a parked vehicle, and burns out after 75 seconds.
- Two crew (36 HP, slow, unarmed) run for the nearest own building. If they return, the owner gets back 20% of the vehicle's price.

| Claimer | Time to claim | Result |
|---|---|---|
| Combat engineers (3) | 10 seconds | Vehicle at 30% HP |
| Special forces | 14 seconds | Vehicle at 30% HP |
| Recovery vehicle | 6 seconds | Tows it home at 1.0 tiles a second, pays 40% of its Steel, or repairs it at a repair depot |

- Claiming needs free population, 2 for a tank and 4 for a super heavy. With none free, you can only scrap it.
- Any shot can destroy a hull. Players may right-click it to deny it.
- A stolen vehicle keeps its first nation's model and base stats. Your nation's bonuses do not apply.

**Files.**
- `engine/hulls.mjs` (new): abandon roll, claim, tow, crew and burn timer. Use the match dice `w.random()`.
- `engine/sim.mjs`: the death path that currently removes units and adds the boom effect. Claim job near the repair job.
- `engine/roster.mjs`: a transient `hull` type and a transient `crew` type.
- `engine/doctrine.mjs`: `spec` reads `u.origin` only through a new helper for stolen units.
- `engine/clone.mjs` needs no change if state is plain. `engine/bridge.mjs`: origin nation in the unit row.
- `crowd.gd`, `visuals.gd`: reuse wreck drawing with the clean mesh tilted and smoking. `command_card.gd`: claim, scrap, deny.

**Art and sound.** Reuse the real model with light smoke, an open hatch and a grey tint. Crew use the worker model. Add a metal clank and engine cough made from `sfx_tank.bin`.
**AI.** After a won fight, send the nearest engineer or recovery vehicle if no enemy is within 12 tiles. When losing, shoot own super heavy hulls.
**Test.** `tools/hulls_test.mjs`: the same seed abandons the same tanks, population limits hold, the hull expires at 750 ticks, two players claiming on the same tick resolve by lower unit ID. On screen: original model with new team color.
**First slice.** Abandoned main battle tanks and engineers claiming them. No tow and no crew.
**Risks.** Hulls could jam narrow passes. Let armor shove them aside at half speed. Each player can own at most 20 stolen vehicles.

## Pinned and broken: fire that stops men

*Rank 56 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: thrown and knocked-over soldiers, melee troops. Short name: `pinned-and-broken`.*

**What the player gets.** Machine guns and shells build up pressure on a squad. Under enough pressure it drops prone, crawls and shoots badly. Keep pressing and it breaks and runs for home for a few seconds. A hero, a flank or a smoke screen turns it around.
**Why it's fun.** Machine guns get a real job: hold them down while your other squad goes round the side. Winning without killing everyone feels clever. The defender answers with smoke, tanks that ignore pressure, or a hero in the front rank.

**How it works, first numbers.** Each squad has one pressure meter from 0 to 100.

| Source | Pressure |
|---|---|
| Machine gun hit or near miss | +3 |
| Rifle hit | +0.5 |
| Tank, mortar or artillery blast in range | +12 |
| Flame hit | +4 |
| Losing a member | +6 |
| No new pressure for 2 seconds | -12 a second |

- At 50 the squad is pinned: speed 40%, damage 60%, takes 25% less gunfire damage.
- At 100 it breaks: runs 10 tiles toward its nearest finished barracks for 5 seconds, then resets to 30. It cannot break again for 30 seconds.
- A hero within 6 tiles cuts pressure gained by half. Special forces gain half. Workers, dogs and vehicles have no meter.
- New squad order, Charge: clears pressure, +30% speed for 4 seconds, then no fire for 2 seconds. Recharge 45 seconds.
- Holding position in a bunker or trench stops breaking, but not pinning.

**Files.**
- `engine/pressure.mjs` (new): one record for each squad ID, updated in squad batches.
- `engine/ballistics.mjs`: feed `land` and `shoot`. `engine/sim.mjs`: speed and damage multipliers, the break route, the `charge` order beside the stance orders.
- `engine/operations.mjs`: smoke doubles recovery. Its existing `suppressed` export means "cannot fire", so do not reuse that name.
- `engine/hero_leadership.mjs`: read only, to find the living hero. `engine/bridge.mjs`: one byte for each squad.
- `crowd.gd`, `motion.gd`: prone crawl and run poses. `command.gd`: a thin meter under the squad name.

**Art and sound.** Prone pose can start from the fall and recover motion already used when soldiers are knocked down. Dust flicks around pinned squads. Shouts: original lines such as "Heads down!" and "Move, move, move!"
**AI.** Attack groups put machine gunners on the widest target and send rifles 60 degrees round. Computer players use Charge when a pinned squad is within 6 tiles of its target.
**Test.** `tools/pressure_test.mjs`: 6 machine gunners pin a rifle squad within 3 seconds, never pin a tank, a break ends after 50 ticks, no squad can be locked forever, meter survives save. On screen: the whole squad changes pose together and recovers.
**First slice.** Pinning only, from machine guns and blasts. Add breaking and Charge after a playtest.
**Risks.** Losing control is annoying, so breaking must stay rare, short and clearly shown. Check that 60 machine gunners cannot freeze a whole army.

## Armored trains

*Merged into [Iron Roads](05-diplomacy-economy.md#iron-roads). Kept for its detail.*

**What the player gets.** Build a rail depot, drag track across the map, and order a locomotive. Add up to five wagons: troops, cannon, anti-air, repair or freight. The train moves fast, hits hard and carries an army. It can only go where you laid track, and everyone can see where that is.
**Why it's fun.** It is the biggest toy on land and it has an obvious weakness. One special forces squad that cuts the track behind it can trap it. Track becomes the most contested line on the map.

**How it works, first numbers.**

| Piece | Cost | HP | What it does |
|---|---|---|---|
| Rail depot, 4 x 6 | [0,220,260,0,150] | 5500 | Builds and repairs trains, needs 2000s |
| Track, 2 x 2 | [0,6,9] | 1200 | Ground units cross freely |
| Locomotive | [0,0,300,160,200] | 900 | Speed 3.6, 4 population |
| Troop wagon | [0,40,90] | 500 | Carries 30 infantry, windows fire for 8 |
| Cannon wagon | [0,0,260,40] | 650 | Two tank guns: 74 damage, range 8 |
| Anti-air wagon | [0,0,170,20] | 450 | 18 damage, every 8 ticks, range 9, air only |
| Repair wagon | [0,0,120,30] | 400 | Heals the train and track 10 HP a second when stopped |
| Freight wagon | [0,60,60] | 350 | Pays Steel on the road trade rules, 3 truck loads |

- Each wagon costs 1 population and lowers speed by 0.3.
- Trains stop before broken track and can reverse at 60% speed. Driving at speed over a section destroyed within 2 tiles derails the first two wagons for 300 damage each.
- A train pushes infantry aside and deals 200 damage to a vehicle on the line, losing 100 HP itself.
- One train for each depot, two for each player.

**Files.**
- `engine/rail.mjs` (new): track graph, train path, wagon followers, derailing.
- `engine/roster.mjs`: depot, track and wagons. `engine/barriers.mjs` and `engine/infrastructure.mjs`: drag laying, modelled on roads, kept as a separate kind so trucks do not use it.
- `engine/trade.mjs`: freight payment helper. `engine/transport.mjs`: troop wagon as a carrier. `engine/traffic.mjs`: trains ignore normal steering and others yield.
- `engine/mounts.mjs` is generated, so add the guns through `tools/kit.mjs`.
- `road_corridor_view.gd`, `crowd.gd`, `command_card.gd`: track drawing, wagons, a train builder strip.

**Art and sound.** New locomotive, five wagons, depot by the building standard, four track shapes. First pass: freight truck trailer on rail wheels. Original horn, wheel clatter and brake squeal.
**AI.** First release: computer players do not build trains, but they attack enemy track with raiders and never treat it as a wall. Later they link HQ and a forward town center.
**Test.** `tools/rail_test.mjs`: wagons keep spacing on bends, cutting track stops or derails at the stated distance, passengers survive reversing, trains never leave track, clone and save resume mid-bend. On screen: six pieces bend smoothly at 1x and 8x speed.
**First slice.** Locomotive with troop and cannon wagons on straight and 90 degree track.
**Risks.** Pathfinding around a moving wall. Two trains meeting on one track need a clear rule: both stop nose to nose.

## Sapper tunnels

*Rank 74 of 153. Fun 8 of 10. Size L, about a week. Needs: engine/barriers.mjs. Short name: `sapper-tunnels`.*

**What the player gets.** Combat engineers dig a tunnel from a hidden entrance to a spot you choose. At the far end you pick: open an exit and pour squads out, or collapse the ground under a wall. The defender hears digging and can dig a counter-shaft to fight it.
**Why it's fun.** A turtle behind three rows of walls suddenly has to listen. The attacker sweats while the bar fills. The defender guesses whether the noise is real, because a tunnel can be started as a bluff.

**How it works, first numbers.**

| Rule | Value |
|---|---|
| Entrance | 2 x 2, 2000 HP, [0,90,40,0,60], needs a finished military academy |
| Length | 8 to 40 tiles in a straight line, not under water or cliffs |
| Digging | 1 tile every 3 seconds for an engineer squad, at most two squads |
| Travel | 30 soldiers inside at once, speed 2.0, no vehicles |
| Exit | Opens in 3 seconds, with dust and noise for all in sight |
| Collapse | Uses up the tunnel, 9000 damage to walls and 2500 to other buildings within 2.5 tiles |
| Warning | Enemies within 8 tiles of the digging head hear it. The owner sees a pulsing circle 10 tiles wide, not the exact spot |
| Counter | Any engineer squad inside that circle listens for 8 seconds, then sees the exact digging head. A 40 Timber counter-shaft floods the line and kills half of those inside |

- One active tunnel for each player, three finished.
- HQ, town center and silo take half collapse damage.

**Files.**
- `engine/tunnels.mjs` (new): heads, noise, travel queue, exit and collapse.
- `engine/roster.mjs`: the entrance. `engine/sim.mjs`: dig and enter orders. `engine/transport.mjs`: hold soldiers underground using `inside`, with safe ejection when the entrance dies.
- `engine/placement.mjs`: valid exits. `engine/regions.mjs`: do not link regions, because paths should use a tunnel only on order.
- `engine/bridge.mjs`: send a fuzzed center from the match dice, never the true head. `command.gd`, `main.gd`, `field_sound.gd`: aiming line, listening circle, muffled digging.

**Art and sound.** A timber-framed hole with a dirt heap and a small tarp. Dust burst and sinking wall reuse `blast.gd` and the rubble pieces. New muffled pick sound, filtered from `sfx_build.bin`.
**AI.** Use a tunnel when two frontal attacks on a walled base have failed. Defenders hearing noise send one engineer squad and hold six riflemen near the circle.
**Test.** `tools/tunnels_test.mjs`: dig time, wall breach size, no exit in a building, soldiers are never lost when either end dies, the enemy view never contains true coordinates. On screen: the squad climbs out in order and forms up.
**First slice.** Entrance, dig and exit for one squad. Collapse and counter-shaft next.
**Risks.** Instant base trades. The 3 second opening, noise and the one tunnel limit are the safety valves. Leaking the head through rejoin data would ruin it.

## The Land Leviathan

*Rank 96 of 153. Fun 9 of 10. Size XL, more than a week. Needs: armored-trains helpful, not required, melee troops. Short name: `land-leviathan`.*

**What the player gets.** Each player may build one giant: a six-tracked land battleship as big as a headquarters. It has four separate gun mounts, a repair bay and deck space for two squads. Every part can be shot off. Enemy infantry can climb aboard, fight across the deck and take it.
**Why it's fun.** The whole map stops and looks. The owner must escort it. Enemies can strip its guns, trap it behind water and cliffs, bomb it, or go for the heist of the match. It gives rich players an ending that is not the silo.

**How it works, first numbers.**

| Part | HP | Effect when lost |
|---|---|---|
| Hull | 9000 | Destroyed, blast radius 6, 300 damage |
| Main gun: 260 damage, 6 second reload, range 13, blast 3.5 | 2200 | Cannot bombard |
| Two side guns: 53 damage, 1.5 seconds, range 7 | 900 each | Blind side |
| Anti-air mount: 22 damage, 0.5 seconds, range 10 | 800 | Open to bombers |
| Tracks | 2500 | Speed falls from 0.7 to 0.25 |

- Cost [0,0,2600,1400,2400], 180 seconds, 20 population, Modern Day, built on open ground beside a Fortress. All players hear when it starts and when it rolls.
- Right-click a part to aim at it. Plain attack orders hit the hull.
- Parts repair at 20 HP a second while it stands still with engineers aboard.
- Boarding: soldiers within 1.5 tiles climb up in 3 seconds. Deck fights use melee rules. Hold the deck alone for 12 seconds and it changes sides with all guns silent for 20 seconds.
- It flattens trees, trenches and light pieces. Walls stop it for 5 seconds each. It cannot use bridges.

**Files.**
- `engine/leviathan.mjs` (new): part records, aiming, boarding, capture. Parts are child records, not normal units, so selection and population stay simple.
- `engine/roster.mjs`: unit `leviathan`. `engine/ballistics.mjs`: a `part` field on shots. `engine/traffic.mjs`: a wide hull radius and slow turning. `engine/march.mjs`: its own clearance field, 5 tiles wide.
- `engine/transport.mjs`: deck passengers who may fire. `engine/strategic.mjs`: reuse the announcement helper.
- `engine/scenario_palette.mjs`: allow placing it as a boss. `command.gd`: part diagram. `crowd.gd`, `visuals.gd`: part meshes and damage states.

**Art and sound.** One original model with separable guns, in `vehicle-models/special`. First pass: the super heavy tank model scaled 3.2 times with extra turrets from the baked set. Low engine drone, a horn, groaning metal. Camera tremor within 15 tiles, with an off switch.
**AI.** Computer players build one when they hold 2.5 times the cost and have a land route. They escort it with 8 anti-air and 30 infantry. Against one, they aim at tracks first, then bombers, then artillery.
**Test.** `tools/leviathan_test.mjs`: parts die alone, aimed shots never spill twice, boarding flips owner once, population moves to the new owner even above the cap, it never squeezes through gaps under 5 tiles, save works mid-boarding. On screen: size beside an HQ, and smoke on dead parts.
**First slice.** Hull, main gun and breakable tracks as a neutral boss in one scenario. Then make it buildable.
**Risks.** Blocked paths on tight maps: refuse the order if no 5 tile route leaves the build site. Add a lobby switch for players who want none.

## Forward supply bases

*Rank 115 of 153. Fun 6 of 10. Size M, 1 to 3 days. Needs: engine/trade.mjs, engine/traffic.mjs. Short name: `forward-supply`.*

**What the player gets.** Engineers set up a small supply base anywhere on land. Trucks drive to it by themselves from your nearest market or HQ. While it has stock, your army around it fires faster, heals and can be refilled on the spot. When it runs dry it is just a tent.
**Why it's fun.** An attack gets a heart that must be kept beating. Behind the lines, raiders finally have a target that changes the battle in a minute. Nothing punishes players who ignore it: supply gives bonuses, it never takes normal strength away.

**How it works, first numbers.**

| Rule | Value |
|---|---|
| Supply base | 3 x 3, 2500 HP, [0,80,60,0,80], 30 seconds for one engineer squad, two for each player |
| Stock | Holds 300, starts with 60 |
| Supply truck | Two free trucks for each base, 100 HP, speed 2.9, 40 stock a trip, replaced after 30 seconds if lost |
| Price | Each load costs 10 Food, 5 Steel and 5 Oil on departure |
| Radius | 12 tiles |
| Steady bonus | Armed ground units reload 12% faster, 1 stock for each 400 damage they deal |
| Healing | 2 HP a second when out of combat, 1 stock for each 60 HP |
| Refill | A squad missing members regains one each 6 seconds, for its price share and 4 stock |

- Trucks use roads when they can and open ground otherwise. Roads give their usual 35% speed.
- Destroying a full base makes a 4 tile blast of 150 damage. Capturing one is possible by standing alone in it for 10 seconds, and it keeps its stock.

**Files.**
- `engine/supply.mjs` (new): stock, truck dispatch, bonuses, capture.
- `engine/roster.mjs`: `supplyBase` and a transient `supplyTruck`. Use new names, since the old transport truck was removed and stays removed. Nobody can train or command these trucks.
- `engine/construction.mjs`: engineers may build it. `engine/sim.mjs`: reload and heal hooks. `engine/squad_replenishment.mjs`: placing refills.
- `engine/traffic.mjs`: truck routing. `engine/bridge.mjs`, `command.gd`, `freight_board.gd`: stock bar, route line, lost-truck alert.

**Art and sound.** Tents, crates, a net and a stock pile with three fill levels. Trucks reuse the `trade` cab with a canvas back. Reuse existing truck sounds.
**AI.** Computer players place one at the staging camp that `staging` in `engine/warfare.mjs` chooses, and raid groups rate enemy supply trucks above lone workers.
**Test.** `tools/supply_test.mjs`: stock is never negative, trucks recover from a cut road, bonuses stop at zero, capture moves the right trucks, free trucks use no population. On screen: route line and fill levels.
**First slice.** Base, trucks and the reload bonus. Refill and capture follow.
**Risks.** Extra traffic near crowded camps. Cap it at four trucks for each player and let soldiers step aside for them.

## Zero Hour battle plans

*Merged into [H-Hour: plan a strike, then launch it all at once](10-interface.md#h-hour-plan-a-strike-then-launch-it-all-at-once). Kept for its detail.*

**What the player gets.** Open the plan board, give each group a route and a target, and pick who opens the attack. Nobody moves yet. Press Zero Hour and the game sets departure times so tanks, infantry and shells arrive together. Allies can add their arrows to your plan.
**Why it's fun.** A slower player can beat a faster one with a better plan. Watching three pincers close on the same beat feels like directing a war film. The plan can still go wrong: an ambushed column arrives late and you must decide whether to call it off.

**How it works, first numbers.**

| Rule | Value |
|---|---|
| Arrows | Up to 6 for each player, each with up to 4 bends |
| Orders on an arrow | Attack-move, move, bombard for 10 to 40 seconds, hold at a start line |
| Earliest strike | Slowest group's travel time plus 5 seconds |
| Strike window | Groups aim to cross their mark within 2 seconds of each other |
| Late column | More than 6 seconds late raises an alert with Go now or Call off |
| Rolling barrage | Artillery on an arrow shifts its fire 1 tile every 2 seconds along the line. It stays 5 tiles ahead of the infantry |
| Team plan | Allies mark Ready. The host of the plan starts a 10 second count |

- No combat bonus at all. The reward is timing.
- Any normal order to a unit takes it out of the plan at once.
- Travel time comes from real path length and group speed, and is updated once a second. Groups ahead of time slow to no less than 60%.

**Files.**
- `engine/battle_plan.mjs` (new): plans, timing, late checks, barrage steps.
- `engine/sim.mjs`: `plan` orders through the lockstep log. `engine/march.mjs`: path length from existing distance fields, and a pace cap beside `pace` in `engine/traffic.mjs`.
- `engine/warfare.mjs`: read how `runWar` already forms computer attacks up, and share the timing helper.
- `engine/bridge.mjs`: send plans to the owner and allies only. `engine/save.mjs`: confirm a half-run plan resumes.
- `plan_board.gd` (new), `command.gd`, `hotkeys.gd`: drawing, count, alerts. Drawing stays local until the player confirms an arrow.

**Art and sound.** Hand-drawn style arrows on the ground and minimap in team colors. A ticking watch in the last 10 seconds and one original whistle blast at zero.
**AI.** Computer allies accept a plan if their army has at least 60% of the strength they know at the target. They join with one arrow. Enemy computer players use the same helper for two-sided attacks on Veteran.
**Test.** `tools/battle_plan_test.mjs`: a 1.1 speed heavy tank group and a 2.7 speed rifle group cross their marks within 20 ticks, a manual order removes a unit, a dead group does not stall the plan, an enemy view holds no arrows. On screen: a three-arrow assault on a bot base.
**First slice.** Two to six arrows for one player with matched arrival. Barrage and team plans later.
**Risks.** Travel estimates fail in traffic, so show a live spread in seconds instead of promising perfection. Never recompute paths for every soldier each tick.
