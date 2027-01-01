# 16 Cities, wonders, new epochs and late game

Shared notes for every idea below.

- Sim time is 10 ticks a second. Costs are always [Food, Timber, Steel, Oil, Money].
- Building HP is the final number after `BUILDING_HP` in `engine/roster.mjs`. For scale: House 1,950, Office tower 4,800, Headquarters 9,500, Silo 21,000, Fortress 27,250.
- Unit numbers are also final match values, as `types` reports them after all balance factors. For scale: Main battle tank 126 Steel and 60 Oil, 370 HP, 74 damage every 19 ticks, range 6.7, speed 1.67. Recon vehicle speed 3.16.
- A big late city of 20 apartment complexes and 20 office towers earns about 4,200 Money a minute.
- Every new rule needs a new number on `protocol` in `engine/bridge.mjs` and must keep its state as plain data on the World or player, so `engine/save.mjs` and `engine/clone.mjs` carry it. Older saves must load with the feature absent.
- None of these bring back civic credits, free supply drops, wings or depot annexes. Those were retired (see `CIVIC_FEATURE_REVIEW.md`).

## Near Future: the fourth epoch

*Rank 95 of 153. Fun 9 of 10. Size XL, more than a week. Needs: epoch table in engine/rules.mjs. Short name: `near-future-epoch`.*

**What the player gets.** A fourth button at headquarters: Advance to Near Future. It raises every unit line one more tier and opens four new machines: a Railgun tank, a Drone swarm carrier, a Strider walker and a Laser defense tower. The city changes with it, with glowing roofs and cargo drones. The match gets a real endgame instead of a long trade of the same tanks.
**Why it's fun.** The choice is sharp: spend 7,300 resources on tomorrow, or on 20 tanks that win today. The advance is announced to everyone, so rivals get a 60 second window to punish it. Each new machine has an old, cheap answer, so a player who stays behind can still fight.
**How it works, first numbers.**

| Item | Cost | Time | HP | Damage, delay | Range | Notes |
|---|---|---|---|---|---|---|
| Advance to Near Future | 800, 600, 900, 500, 4500 | 60 s | | | | Needs Armory, University and all of Modern Day |
| Railgun tank | 0, 0, 340, 120, 300 | 24 s | 480 | 260, 60 ticks | 13 | Pierces up to 3 units in a straight line. Must stand still 1 s to fire. Pop 3 |
| Drone swarm carrier | 0, 0, 260, 180, 250 | 22 s | 260 | 12 drones, 14 each | 12 | Drones die to any AA hit. 20 s to refill. Pop 3 |
| Strider walker | 0, 0, 700, 300, 800 | 45 s | 1,900 | 90, 14 ticks | 8 | Steps over reinforced walls and forest. Limit 3. Pop 6 |
| Laser defense tower | 0, 150, 350, 120, 500 | 72 s | 5,500 | 60, 10 ticks | 12 | Air, drones and missiles only. Stops firing 15 s after 6 shots |

- Existing lines get a fourth tier at factor 1.34 (today: .82, 1, 1.18).
- Counters: infantry squads swarm the Railgun tank, flak clears drones, anti-tank infantry do 1.5x to the Strider, artillery outranges the Laser tower.
- Host option "Last epoch": Modern Day or Near Future. Default stays Modern Day until balance is proven.

**Files.**
- `engine/rules.mjs`: fourth entry in `epochs`, fourth tier factor, default limit 3, `setEpoch` for the new advance tech.
- `engine/roster.mjs`: advance tech and four units and buildings. `engine/doctrine.mjs`: national caps that say 2 today must be reviewed.
- `engine/sim.mjs`: the era list (`p.era<2`) and the tech finish line (`ind` and `avi`), wall stepping in `walkable`. `engine/ballistics.mjs`: piercing shot.
- `engine/city.mjs`, `engine/forces.mjs`: about 16 tests on the era across the engine treat 2 as the last one. Change exact matches to "2 or more".
- `engine/lobby.mjs`: era and last epoch options. The start option 3 already means Post Modern Day, so add the new one as 4, never reuse 3.
- `main.gd`, `seat_eras.gd`, `scenario_players.gd`, `scenario_objects.gd`, `tech_turntable.gd`, `command.gd`: names, icons and a fourth column.

**Art and sound.** `vehicle-models/vehicles/163-us-2045.js` already is a future soldier and can be the shared fourth infantry look. New models for four machines. The first version can tint today's models with a cyan emissive strip. Railgun needs a charge whine and a crack, both synthesized.
**AI.** Hard bots advance when they hold 1.5x the price and are not under attack. All bots answer a seen Strider with anti-tank infantry through `engine/counters.mjs`.
**Test.** `tools/near_future_epoch_test.mjs` (new): a three epoch match gives the same hash as before with the option off; advancing costs the exact price once; each line gains a tier; the railgun hits at most 3 units; save and restore halfway through the advance match an unbroken run. On screen: the tech tree scrolls to a fourth column and no label is cut off.
**First slice.** The advance, the fourth tier and only the Railgun tank, offered in local Standard matches.
**Risks.** Snowballing, since the richest player gets there first. Hard coded era checks. The Strider's path rules can cost time, so cap it at 3 per nation.

## 1940s start: the War Era

*Rank 94 of 153. Fun 9 of 10. Size XL, more than a week. Needs: epoch table in engine/rules.mjs, near-future-epoch (shared table work). Short name: `war-era-1940s`.*

**What the player gets.** An earlier starting age before the 1970s. You open with conscript squads, a light tank, a heavy slow tank, a towed field gun and propeller planes that take off from a dirt strip. Armies are bigger, cheaper and die faster. Then you climb through the 1970s into the missile age, and your old tanks can come along as veterans.
**Why it's fun.** Air and armor exist from minute three, but nothing is guided, so mass and aim decide fights. Racing to the 1970s is a real gamble: 90 cheap tanks are coming while you research. The laugh is a propeller plane that survives to chase an attack drone in the last minute.
**How it works, first numbers.**

| Unit | Cost | Time | HP | Damage, delay | Range | Speed | Notes |
|---|---|---|---|---|---|---|---|
| Conscript squad, 20 men | 240, 0, 0, 0, 0 | 16 s | 55 each | 5, 12 ticks | 3.8 | 2.6 | Pop 10 |
| War tank | 0, 0, 70, 25, 0 | 8 s | 210 | 36, 20 ticks | 5.2 | 2.2 | Swarm tank, pop 2 |
| Heavy war tank | 0, 0, 190, 70, 0 | 18 s | 520 | 70, 34 ticks | 6.2 | 1.1 | Rear hits do 1.5x |
| Towed field gun | 0, 30, 90, 0, 0 | 12 s | 120 | 60, 36 ticks | 12 | 1.3 | 3 s to set up before firing |
| Propeller fighter | 0, 20, 60, 30, 0 | 10 s | 200 | 22, 8 ticks | 5 | 5.0 | Can shoot propeller planes, helicopters and drones |
| Dive bomber | 0, 20, 80, 45, 0 | 12 s | 180 | 120 once | 1 | 4.6 | One bomb a trip |

- Dirt airstrip: 0, 90, 30, 0, 0, size 2 by 6, 2,600 HP, holds 4 propeller planes, built with no epoch need.
- Advance to the 1970s: 200, 80, 60, 0, 0 and 40 s at headquarters.
- Old units stay useful. A refit costs 60 percent of the price difference to the next tank in the line and is done at the Tank factory.
- No missiles, no helicopters, no radar and no silo in this age.

**Files.**
- `engine/rules.mjs`: an age before 0 is the hard part. Do not renumber: 0, 1 and 2 are stored in saves and scenarios. Use -1 as the War Era and make `epochs` lookups go through one function.
- `engine/roster.mjs`: a new unit block with `age:-1` and `retires:1`, and the airstrip. `engine/airfields.mjs`: small strip with no hangar doors.
- `engine/sim.mjs`: `options()` clamps the era to 0..3 today; allow -1. `engine/handicaps.mjs` uses -1 for "inherit", so the seat option needs its own code such as 9.
- `engine/lobby.mjs`, `seat_eras.gd`, `main.gd`, `tech_turntable.gd`: the choice and a first column.

**Art and sound.** Ready today: `vehicle-models/vehicles/161-su-1943.js`, `162-us-1944.js` and the old heavy tank `vehicle-models/ground-vehicles/23-t35.js`. New models needed: two propeller planes, one war tank, one field gun. One synthesized piston engine loop.
**AI.** Bots open with two barracks and one tank factory, advance at 30 workers or when they see a 1970s enemy, and scrap dirt strips after they own an airfield.
**Test.** `tools/war_era_test.mjs` (new): a War Era start offers no missile unit; advancing opens exactly today's 1970s roster; matches that start at 0, 1, 2 and 3 keep their old hash; a scenario that says "inherit" still inherits. On screen: 200 conscripts and 40 war tanks hold the frame rate.
**First slice.** War Era start with the conscript squad, the war tank and the field gun. Planes come second.
**Risks.** Early rushes can end matches at minute four, so start with a 3 minute build grace option. Squads of 20 raise unit counts. Stored era numbers must never shift.

## National Wonders

*Rank 43 of 153. Fun 9 of 10. Size L, about a week. Needs: engine/doctrine.mjs. Short name: `national-wonders`.*

**What the player gets.** One huge landmark per nation, buildable in every normal mode, with a power nobody else has. It is the tallest thing on the map. Today's Wonder is an order on a university that only exists in two race modes. This is a real 7 by 7 building with a visible construction story.
**Why it's fun.** It is a late money sink that changes your play, not your numbers. Everyone hears when it starts and sees it on the minimap, so it also picks the next battlefield. Losing one hurts, and destroying one pays.
**How it works, first numbers.**

- Cost 0, 1500, 1800, 600, 5000. Needs Modern Day and a University. 360 s for one worker at the roster's final pace, up to 10 workers help. 18,000 HP. Limit one, and one rebuild per match.
- The start is announced. The site shows through fog for everyone once it is half built.
- Destroying a finished wonder gives the killer 20 battle power points and 1,500 Money.

| Nation | Wonder | Power while it stands |
|---|---|---|
| United States | Liberty Spire | One free Heavy bomber every 180 s, at most 2 alive from this source |
| Russia | The Iron Bell | Every 240 s it tolls: tanks within 30 tiles ignore the first 150 damage for 15 s |
| China | The Long Gate | Six free reinforced wall sections repair themselves every 10 s within 25 tiles |
| Japan | Sky Terminal | Production sites may run two orders at once, each at 60 percent speed |
| United Kingdom | The World Exchange | Your market sales never pay less than 85 percent of the opening price |
| Germany | The Great Works | One Super heavy tank at a time may be built for half price |
| France | Tower of Signals | See the destination of any enemy group of 30 or more in your sight |
| Israel | The Shield Hall | Blocks one nuclear missile, then recharges for 600 s |
| Iran | The Thousand Workshops | Every destroyed one-way drone has a 1 in 4 chance, rolled on match dice, to come back free |

**Files.**
- `engine/national_wonders.mjs` (new): the table, start, effects, loss and reward.
- `engine/roster.mjs`: one `nationalWonder` site. `engine/doctrine.mjs`: wonder name and text per nation. `engine/civs.mjs`: custom civs pick one of the nine powers by name.
- `engine/sim.mjs`: call it from `step`. `engine/strategic.mjs`: the Shield Hall check in `impact` and the announcements. `engine/dispatch.mjs`: the Iron Bell buffer and the kill reward.
- `engine/bridge.mjs`: report progress. `command.gd`, `nation.gd`, `field_manual.gd`: card, star on the map (reuse `wonder_star`) and text.

**Art and sound.** Nine buildings by the rules in `vehicle-models/building-standard/README.md`, each with three build stages. At first use the enlarged national university with a gold beacon. One deep bell, one crowd cheer.
**AI.** Bots start one when they own 2x the price and no base is under attack. Rivals with more than 40 percent of their population in troops send an attack at 50 percent progress, through the target choice in `engine/warfare.mjs`.
**Test.** `tools/national_wonders_test.mjs` (new): one wonder per seat; the power stops on the tick it dies; the reward is paid once and never to an ally; the Shield Hall stops exactly one missile; save and restore keep the recharge. On screen: the site is readable at the widest zoom in all nine colors.
**First slice.** The building plus three powers: Liberty Spire, Iron Bell and Shield Hall. Other nations get the Iron Bell until theirs is ready.
**Risks.** Nine powers are nine balance problems, so ship three at a time. Wonder Race and Defend the Wonder keep their own rule and must not mix with this one.

## Space Race

*Rank 76 of 153. Fun 8 of 10. Size L, about a week. Needs: Modern Day epoch. Short name: `space-race`.*

**What the player gets.** A new victory mode. Build a Spaceport, then launch three missions in order: Satellite, Crewed Orbit and Moon Landing. Every launch has a public 60 second countdown on a real pad with steam, lights and a crowd. Land on the moon first and you win. Blow up the pad and that rocket is gone.
**Why it's fun.** It is a race with three cliffhangers instead of one timer. Each countdown is an invitation: defend for one minute, or throw everything at it. Rivals can stop a launch without beating the whole city, so the underdog always has a play.
**How it works, first numbers.**

| Step | Cost | Assembly | HP on pad | Reward while racing |
|---|---|---|---|---|
| Spaceport, 7 by 7 | 0, 900, 1400, 500, 3000 | 300 s for one worker | 14,000 | |
| Satellite | 0, 0, 800, 600, 1500 | 120 s | 900 | Shows all enemy buildings for 60 s, once |
| Crewed Orbit | 600, 0, 1400, 1000, 3000 | 180 s | 1,200 | Your units see 2 tiles farther |
| Moon Landing | 1000, 0, 2400, 1800, 6000 | 240 s | 1,600 | Victory 120 s after lift off |

- Lift off takes 60 s of countdown. The pad area of 20 tiles is revealed to all during it.
- If the pad falls under half HP the countdown holds. If the rocket dies, you pay again, but finished missions are kept.
- During the last 120 s the landing can still be stopped by destroying the Spaceport, which is mission control.
- Teams share missions. Any ally's Spaceport can launch the next one.
- A mission needs Modern Day. Tie on the same tick is a draw, the same way the Wonder modes end.

**Files.**
- `engine/space_race.mjs` (new): stages, countdown, hold, victory.
- `engine/roster.mjs`: `spaceport` site. `engine/sim.mjs`: `victory` list in `options`, a call in `step`, resolve after `settleDefeats` beside `scoreWonders`.
- `engine/lobby.mjs`: mode 10 in `MODES` and `modeRules`. This changes the room code, so it needs the format care described at the top of that file.
- `engine/results.mjs`, `results.gd`: a missions row. `engine/recon.mjs`, `engine/warfare.mjs`: the pad as an objective. `field_desk.gd`, `main.gd`: objective strip and the mode name.

**Art and sound.** The silo's launch complex, doors and rising missile already exist and can stand in. New: one rocket in three paint jobs, a gantry, a smoke skirt. Ten spoken countdown words, recorded or synthesized.
**AI.** Bots plan the Spaceport like the silo in `engine/city.mjs`: save, build behind the city, keep a third of the army within 15 tiles during a countdown. Rivals attack every countdown they can reach.
**Test.** `tools/space_race_test.mjs` (new): order is forced; the hold stops the clock exactly; a dead rocket keeps earlier missions; allies share progress; same tick landings draw; a save taken in the countdown lands on the same tick. On screen: the rocket clears roofs and the camera does not jump.
**First slice.** Spaceport with one mission, the Moon Landing, against one bot.
**Risks.** Turtling on islands. Counter it with the revealed pad and long range bombers. This must stay a mode, not a hidden win in Standard.

## Take the City

*Rank 45 of 153. Fun 9 of 10. Size L, about a week. Needs: rifle squads. Short name: `take-the-city`.*

**What the player gets.** Infantry can occupy damaged enemy buildings. When the last defender is gone, your flag climbs the pole and the building is yours. Then you choose: Keep it, Loot it or Raze it. Cities change hands during a war instead of turning into empty ground.
**Why it's fun.** It gives foot soldiers the job no tank can do, and the last ten minutes of a won match become a street by street land grab. Every capture asks a question: hold this tank factory, or grab the money and run? The defender answers with one squad kept at home.
**How it works, first numbers.**

- A building can be seized when it is finished, under 50 percent HP, has at least 5 enemy infantry within 3 tiles, and no armed defender of its owner within 6 tiles. Workers do not count as defenders.
- Capture time is 30 s with 5 soldiers and 15 s with 15 or more. It runs back at double speed when a defender arrives.
- Capture is by order only: right-click with infantry on the new Seize command. Normal attacks still destroy.

| Choice | Effect |
|---|---|
| Keep | Yours at its present HP. Population room, tax and production count after 60 s of unrest |
| Loot | 25 percent of its price at once, then it drops to 10 percent HP and stays with the owner |
| Raze | Collapses in 8 s. No reward, no rubble delay |

- Never seizable: Headquarters, town centers, silos, fortresses, towers, walls, roads and pipes. Headquarters still fall the old way.
- A seized factory builds your own nation's roster. Its old queue is refunded to the old owner.
- The old owner can take it back under the same rule.

**Files.**
- `engine/occupation.mjs` (new): eligibility, progress, the three outcomes, unrest timer.
- `engine/sim.mjs`: new order in `command`, a call in `step` before `settleDefeats`, and one `changeOwner` helper that cleans rally points, queues, markets, limits and `p.sites` through `recount`.
- `engine/dispatch.mjs`: "building seized" alert. `engine/results.mjs`: seized and lost counts.
- `engine/bridge.mjs`: progress per building and a new owner for a known id. `command.gd`, `command_card.gd`, `visuals.gd`: Seize button, flag and progress ring, owner color and national art swap.

**Art and sound.** Nothing large. One flag pole with a team colored cloth, a small crate and truck prop for looting, one boots and cheer sound. Keep the building's original national look so a captured city still tells its history.
**AI.** Hard bots add one rifle squad per siege and seize factories first, flats second. They loot when an enemy force larger than half of theirs is within 25 tiles. Defending bots send the nearest squad to any building at 30 percent capture.
**Test.** `tools/take_the_city_test.mjs` (new): each eligibility line blocks alone; 5 soldiers need 300 ticks; a defender reverses it; looting pays once; the last producer seized defeats its owner on that tick; population never goes below zero; save and restore in mid capture. On screen: color and flag change at once in both clients.
**First slice.** Seize and Keep for houses, flats, offices and the barracks, local matches only.
**Risks.** Changing an owner is new to this engine, and many caches assume it never happens. Snowballing is real, so keep the 60 s unrest. Allies may not seize from each other.

## Government in Exile

*Rank 14 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: nothing else. Short name: `government-in-exile`.*

**What the player gets.** When your last unit producer falls you are not out yet. Three vehicles burst from the smoke: a government car and two escorts. Drive them to safety within three minutes and found a new headquarters. Do it once a match and you are back.
**Why it's fun.** It turns the dullest moment in an RTS into a car chase. The winner must finish the job, and the loser gets a story to tell. In a team game an ally can send a tank column to meet you.
**How it works, first numbers.**

- Trigger: the tick `settleDefeats` would mark you dead for losing the last producer. Once a match per seat. Not in Regicide or King of the Hill, and never after you resign.
- Government car: 600 HP, speed 4.2, no weapon, holds your government. Two escorts: Recon vehicles at 244 HP, double the normal 122.
- The convoy appears at the lost headquarters, on the nearest legal ground at least 8 tiles from enemy troops, and takes no damage for 5 s.
- Clock: 180 s. Every 20 s its position is pinged to all enemies.
- Found a capital: stop on open ground at least 30 tiles from any enemy building. A headquarters rises in 30 s with no worker. You get 8 workers and 600 Food, 600 Timber, 400 Steel, 0 Oil, 500 Money. Old stock is lost. Research stays.
- Refuge: reaching an ally's headquarters founds you beside it at once.
- Killing the car ends you and pays the killer 15 battle power points.
- Surviving troops keep fighting but cannot be ordered until the capital stands.

**Files.**
- `engine/exile.mjs` (new): trigger, convoy, clock, ping, founding.
- `engine/sim.mjs`: `settleDefeats` asks the module before it sets `p.dead`; `command` blocks other orders in exile.
- `engine/roster.mjs`: `governmentCar`, with no producer. `engine/conquest.mjs` shows how opening troops are placed on free ground.
- `engine/lobby.mjs`: on or off option. `engine/results.mjs`: an "escaped" mark. `field_desk.gd`, `main.gd`: clock, arrow and announcements.

**Art and sound.** The Recon vehicle model in black with small flags is enough for day one. Later a long armored car of its own. A siren loop and a distant crowd.
**AI.** A bot convoy picks the best site by distance from seen enemies, then mines and fields near it, with the placement search in `engine/city.mjs`. Bots that see the ping send their fastest 6 vehicles or aircraft. A bot that comes back builds a barracks first.
**Test.** `tools/government_in_exile_test.mjs` (new): the trigger fires once; timeout and car death both defeat the seat on the exact tick; founding restores control and the right stock; team victory waits while an ally is in exile; no exile in Regicide; save and restore in the chase. On screen: the convoy is easy to find and the camera offers to jump to it.
**First slice.** Convoy, clock and founding in local Standard matches, with plain markers.
**Risks.** It can feel like stalling. One use, 180 s and the pings keep it short. On island maps give the convoy a landing craft if no legal site is reachable by land.

## Doctrine Draft

*Rank 18 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: nothing else. Short name: `policy-cards`.*

**What the player gets.** When you start, and each time you reach a new epoch, three policy cards slide up. Choose one and it is yours for the match. By Modern Day you have three, and your China is not the same China as last night. Everyone is offered the same three cards at the same step.
**Why it's fun.** It is a small, fast, big-feeling choice with no upkeep and no menu to manage. Each card has a price printed on it, so there is no safe pick. Rivals see your choice, so they can play against it.
**How it works, first numbers.** One pick each at the 1970s, 2000s and Modern Day. 45 s to choose, then the left card is taken. The game does not pause. Cards:

| Step | Card | You gain | You give up |
|---|---|---|---|
| 1970s | Draft Notice | Infantry trains 30 percent faster | Infantry has 10 percent less HP |
| 1970s | Motor Nation | Ground vehicles move 12 percent faster | Houses hold 7 people, not 8 |
| 1970s | Bread First | Farms yield 20 percent more | Steel mining 10 percent slower |
| 1970s | Scrap Drive | 30 percent of Steel back from your lost vehicles | No selling Steel at the market |
| 2000s | Glass Towers | Office towers earn 30 percent more | Office towers have 40 percent less HP |
| 2000s | Night Shift | Factories work 20 percent faster | Every order costs 8 percent more Money |
| 2000s | Long Guns | Artillery range up 10 percent | Artillery moves 20 percent slower |
| 2000s | Free Port | Ship and truck trade pays 25 percent more | Trade vehicles are visible to all |
| Modern | Total War | 40 population over the match limit | House tax income is halved |
| Modern | Smart Army | All units gain 2 sight and 5 percent range | Units cost 10 percent more |
| Modern | Never Again | SAM batteries reload 30 percent faster | You may not build a silo |
| Modern | Last Argument | Silo builds 35 percent faster | Your silo is shown on every map from its first stone |

**Files.**
- `engine/policies.mjs` (new): the deck, the seeded draw, the pick order and its timeout.
- `engine/doctrine.mjs`: `spec` and `trait` also read the picks. They are cached per nation today, so the cache key must include the card set.
- `engine/sim.mjs`: offer on start and on the epoch tech finish line; order handling in `command`.
- `engine/lobby.mjs`: on or off. `engine/bridge.mjs`: offers and every seat's picks. `nation.gd`, `field_desk.gd`, `watch.gd`: card tray, rival list, spectator view.

**Art and sound.** Twelve poster style card pictures with original slogans, such as "Eight to a house. Seven is plenty." They can start as the existing command icons on a colored card. One paper slap and one stamp sound.
**AI.** Each bot style scores cards from its plan: an armor style wants Motor Nation, a rich style wants Glass Towers. Bots never take Never Again when they own a silo site.
**Test.** `tools/policies_test.mjs` (new): all seats see the same three; the draw is the same after save and restore; a late pick takes the left card at tick 450; each card changes only the stats it names; off means the old hash. On screen: the tray never covers the command card and works with keys 1, 2 and 3.
**First slice.** The four 1970s cards, chosen at the start of a local match.
**Risks.** Stacking with national bonuses, for example Long Guns on Russia or Germany. Cap total artillery range at 25 percent over base. This is not the retired civic system: no credits, no cooldowns, no free supplies.

## Election Night

*Rank 52 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: invented politicians (in progress). Short name: `election-night`.*

**What the player gets.** At minute 10, 20 and 30 your nation votes. Two invented candidates appear with a promise each, a demand you can do on the battlefield. Back one. Keep the promise in four minutes and the new leader gives you a strong perk until the next vote. Fail, and the whole world reads the headline.
**Why it's fun.** It pulls players out of their base at set moments and gives a quiet mid game a goal. Rivals see your promise, so they can ruin it. The characters bring the laughs.
**How it works, first numbers.** 40 s to choose, 240 s to deliver, then a term of 300 s.

| Candidate | Promise | Perk for the term | If it fails |
|---|---|---|---|
| General Otto Brask | Destroy 3 enemy buildings | Tanks reload 12 percent faster | Tanks reload 6 percent slower for 120 s |
| Mayor Pilar Quince | Finish 6 houses or 2 apartment complexes | Builders work 25 percent faster | Builders 10 percent slower for 120 s |
| Dot Merriweather, grain tycoon | Hold 2,000 Food at the deadline | Infantry costs 15 percent less | Food at the market costs 20 percent more for 120 s |
| Captain Ines Vole | Lose no aircraft, and own 4 | Planes repair twice as fast at base | Planes launch 20 percent slower for 120 s |
| Professor Lum | Finish 2 studies | Research costs 20 percent less | The next study costs 20 percent more |
| "Honest" Abel Crook | Pay 1,500 Money into the campaign | Taxes up 20 percent | Cannot fail once paid. But he keeps 300 Money every minute after the first two |

- Progress shows on the objective strip. Rivals see the candidate, not the numbers.
- An optional host rule. Off by default in multiplayer at first.
- A promise is only offered if it can be done. Captain Vole needs an Airfield, for example.

**Files.**
- `engine/elections.mjs` (new): calendar, seeded pairs, promise counters, perks.
- `engine/sim.mjs`: call from `step`. `engine/dispatch.mjs` and `p.record` already count buildings and losses, so read deltas from there.
- `engine/doctrine.mjs`: a timed modifier input, shared with the Doctrine Draft if both are built.
- `engine/lobby.mjs`, `engine/bridge.mjs`: option and public state. `field_desk.gd`, `hero_choice.gd` (portrait layout to copy): ballot, strip and headline.

**Art and sound.** Six invented portraits in the style described in `HERO_PORTRAITS.md`. Lines are text first. Samples: Brask: "I promised rubble. Bring me rubble." Crook: "Every cent is accounted for. By me." Headline on failure: "QUINCE DELIVERS FOUR HOUSES, CALLS IT SIX."
**AI.** Bots score each promise by how close they already are. A bot with an attack under way takes Brask. A bot never starts a hopeless attack just to keep a promise.
**Test.** `tools/elections_test.mjs` (new): votes land on ticks 6000, 12000 and 18000; each promise passes and fails at its edge; perks end on time; two seats can hold the same candidate; save and restore in a term. On screen: the ballot can be ignored with no harm, which means no candidate and no perk.
**First slice.** One election at minute 10 with Brask and Quince.
**Risks.** Events can annoy players in the middle of a fight, so never cover the battlefield and never take the camera. Winning players keep promises more easily, so perks stay under 25 percent.

## City on Fire

*Rank 16 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: building damage art. Short name: `city-on-fire`.*

**What the player gets.** Fire becomes real. A badly hit building can ignite, lose health and pass flames to close neighbors. Fire engines race out with hoses, and workers help with repairs. Flamethrowers, flame tanks and bombers turn into true city weapons.
**Why it's fun.** City layout finally matters. Roads and gaps act as fire breaks, so tight blocks are rich but risky. The attacker can start a fire and leave, and the defender must choose between the front and the flames. Saving a burning district is a small victory of its own.
**How it works, first numbers.**

- A finished building under 35 percent HP rolls once a second on match dice: 4 percent to ignite, or 20 percent if flame weapons or bombs hit it in the last 3 s.
- A burning building loses 0.5 percent of its full HP a second. An Office tower loses 24 HP a second and lasts about 70 s from 35 percent.
- Every 15 s each fire has a 25 percent chance to spread to one building within 2 tiles. A road tile between them cuts that to 5 percent.
- Fires burn out after 90 s or when the building is above 50 percent HP. At most 12 fires per player, 60 in a match.
- Walls, roads, pipes, silos, bunkers and fortresses do not burn. Refineries burn at double speed.

| Unit | Cost | Time | HP | Speed | Effect |
|---|---|---|---|---|---|
| Fire engine, Vehicle factory | 0, 30, 60, 20, 0 | 9 s | 180 | 3.8 | Puts out one fire in 6 s from 4 tiles. Pop 1. Helps alone within 20 tiles when idle |

- Any Hospital or headquarters lowers the spread chance to 10 percent within 12 tiles.

**Files.**
- `engine/fires.mjs` (new): a list of fires by building id, sorted by id so order never changes.
- `engine/sim.mjs`: call in `step` after damage resolves. Repair in `work` may clear a fire. `engine/ballistics.mjs`: mark hits by flame and bombs.
- `engine/roster.mjs`: `fireEngine`, 2000s epoch. `engine/dispatch.mjs`: "fire in the city" alert, grouped by area.
- `engine/bridge.mjs`: a burning flag per visible building. `visuals.gd`, `damage.gdshaderinc`, `atmosphere.gd`: flames on the surface, smoke column, hose stream, light at a distance. `engine/lobby.mjs`: Off, Normal, Inferno.

**Art and sound.** Fire on building surfaces exists, so first use needs only a stronger flame and a spread spark. New: one fire engine model. A crackle loop, a hose hiss, a siren that plays once per call.
**AI.** Bots keep one fire engine per 40 buildings, two on Hard, and send idle workers to repair burning flats first. Attack styles that like raids prefer dense housing for bombing runs.
**Test.** `tools/fires_test.mjs` (new): the same seed gives the same fires on two engines; a road cuts spread; caps hold with 300 buildings; a building lost to fire credits the player who lit it; save and restore keep every timer. On screen: 60 fires at the widest zoom stay above the frame target.
**First slice.** Ignite, burn and repair with no spread, plus the fire engine. Add spread after the numbers feel fair.
**Risks.** Death spirals for the losing side. The caps, the burn out time and the cheap engine limit it. Particle cost must be shared across fires.

## Famous Quarters

*Rank 54 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: nothing else. Short name: `famous-quarters`.*

**What the player gets.** Put the right buildings close together and the area becomes a named quarter. Four office towers by a market become a financial district with neon and traffic. Three factories by an armory become an arsenal. No button and no cost. The city simply notices what you built and gives it a name.
**Why it's fun.** Placing buildings becomes a small puzzle with a visible reward. It also paints a target: break one piece and the bonus stops. Attackers learn to ask "where is their arsenal?" and scouts get a real job.
**How it works, first numbers.** All parts must be finished and within 9 tiles of the group's center, or 14 for the Flight line because airfields are 11 tiles long. One quarter of each kind per player.

| Quarter | Needs | Bonus while whole |
|---|---|---|
| Financial district | 4 office towers, 1 market | Those offices earn 20 percent more, about 96 Money a minute for four |
| Arsenal | 3 of tank, artillery or vehicle factory, 1 armory | Those factories work 10 percent faster |
| Old Town | 6 houses, 1 hospital, 1 barn | Workers trained within 20 tiles arrive 20 percent sooner |
| Campus | 1 university, 1 military academy, 2 apartment complexes | Research there is 15 percent faster |
| Harbor front | 2 naval yards, 1 market | Docked ships repair 5 HP a second |
| Flight line | 2 airfields, 1 radar station | Aircraft refuel and rearm 15 percent faster |

- It takes 20 s to form and ends at once when a part dies. It can form again.
- Forming a quarter shows its name on the ground for 6 s, such as "Copper Exchange" or "Lantern Quarter". Names come from a list of 20 per nation group, drawn from the match seed.
- Enemies who scout it see the name too. Breaking one pays 3 battle power points, once per quarter per 5 minutes.

**Files.**
- `engine/quarters.mjs` (new): search on building change only, never every tick. Sort candidates by id.
- `engine/sim.mjs`: call from `recount` when `layout` changes; read bonuses in the production step. `engine/rules.mjs`: `revenue` takes the office bonus.
- `engine/placement.mjs`, `hatch.gd`: a ghost outline during placement that says "3 of 4 offices". `engine/bridge.mjs`: quarters in view.
- `city_views.gd`, `command.gd`, `visuals.gd`: name label, list entry and paving.

**Art and sound.** A ground decal per kind and a few props: neon signs, cranes, trees, bollards. The shop models in `vehicle-models/building-standard/buildings/`, such as `shop-bank.js` and `shop-diner.js`, can fill gaps as decoration with no collision. One soft chime.
**AI.** When `lot` in `engine/city.mjs` scores a site, add a bonus if it completes a quarter and a penalty if it puts all offices in reach of known artillery. Attack plans add 20 percent value to a part of a seen quarter.
**Test.** `tools/quarters_test.mjs` (new): each recipe forms at its edge distance and not past it; the order of building does not matter; a lost part ends the bonus on the same tick; only one of a kind; cost with 400 buildings stays under 1 ms per change. On screen: the placement hint is correct in both grid sizes and the label hides at close zoom.
**First slice.** Financial district and Arsenal, with the placement hint.
**Risks.** It can become a required recipe. Keep bonuses at 20 percent or less. `VISION.md` says to avoid zoning, so there is nothing to assign or manage. It must stay automatic, unlike the retired wings.
