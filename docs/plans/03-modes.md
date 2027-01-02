## Last Light

*Rank 39 of 153. Fun 9 of 10. Size L, about a week. Needs: warfare AI, results screen. Short name: `last-light-siege`.*

**What the player gets.** A survival mode for 1 to 4 allied players. Twenty waves march on one shared city from up to three map edges. Each wave is announced 60 seconds early with its edge and its unit types. Survive wave 20, or keep going in Endless for a best wave score.
**Why it's fun.** You read the warning and choose: more guns on the east wall, or one more oil pump? After every fifth wave the team picks one of three rewards, and each has a price. Friends blame each other loudly for the unguarded side.
**How it works, first numbers.**
- Waves are measured in population. Wave n brings 20 + 12n population, times 0.6 + 0.4 for each living defender at the start. Wave 20 is 260 solo and 572 with four players.
- First wave at 6:00, then one every 90 seconds. Wave 20 lands at 34:30.
- No more than 400 raiders live at once. The rest enter as others die.
- Waves 5, 10, 15 and 20 have a leader: one super heavy tank (1,250 HP), then two, then two plus two super heavy artillery, then four plus four.
- Reward cards, team vote, 20 seconds: 1,500 of one resource each, all walls and towers repaired to full, or 30 free riflemen in two squads each. The unchosen pair is lost.
- The city has one Beacon with 20,000 HP at the map center of the defenders. Lose it and the match ends.
**Files.**
- `engine/siege.mjs` (new): wave table, spawn edges, vote, Beacon, score. State is plain data on `w.siege`.
- `engine/sim.mjs`: create and tick it beside `this.hill`. Exempt the raider seat from `settleDefeats`, since it owns no producers.
- `engine/commander.mjs`: the raider seat skips `runCity` and `raiseForces`.
- `engine/lobby.mjs`, `engine/shared_rules.mjs`, `engine/match_options.mjs`: new mode number (append to `MODES`; it changes every room code, but leave the fixed `AUTHORED_FIELDS` alone). `engine/bridge.mjs`: report and new protocol number.
- `main.gd`: `MODES`, `SPECIAL_MODES`, wave strip. `engine/results.mjs`, `results.gd`: waves column.
**Art and sound.** Reuse `data/sfx_alarm.bin` for warnings and the finished Wonder model for the Beacon. Later: a lit tower that dims with damage.
**AI.** Raiders use a real hidden seat because neutral units (seat -1) are never hostile in `World.hostile`. They attack move to the Beacon. Computer allies defend as now and each claims one edge.
**Test.** `tools/siege_test.mjs`: wave sizes match the formula, the live cap holds, Beacon loss ends the match, a save at wave 7 resumes to an identical wave 8. On screen: warning arrows point at the right edge.
**First slice.** Solo, one edge, ten waves of riflemen and light tanks, no votes.
**Risks.** 400 raiders plus four cities is heavy pathing, so share one route per group. The hidden seat uses one of 12 seats. Turtling behind walls is answered by artillery from wave 8.

## Goliath

*Rank 35 of 153. Fun 9 of 10. Size L, about a week. Needs: warfare AI, battle powers. Short name: `goliath`.*

**What the player gets.** Two to five allies fight one huge computer nation that fills a third of the map. Goliath starts fully built with five named districts. Each district powers one terrible ability. Knock a district out and that ability is gone for good, but the survivors get angrier.
**Why it's fun.** It is a raid boss made of a country. The team argues over the order: kill the air base first and live without bombers, or the foundry and face a faster army? Solo players lead computer allies.
**How it works, first numbers.**
- Goliath has 800 population, 20,000 of each resource, and cannot rebuild a fallen district core.

| District | Core HP | What it does every cycle |
|---|---|---|
| Air Command | 18,000 | Six heavy bombers strike one ally every 4:00 |
| Foundry | 22,000 | Vehicles train 60% faster |
| Listening Post | 12,000 | Reveals every ally army for 15 s each 90 s |
| Gun Park | 18,000 | Eight shells on the largest enemy group each 2:30 |
| Citadel | 40,000 | Shielded (80% less damage) while three or more others stand |

- Every strike shows its target ring 12 seconds ahead.
- After each lost core Goliath sends everything in its nearest 120 population within 30 seconds.
- Goliath income is 0.5 + 0.5 per ally, so small teams get a smaller giant.
- Win by destroying the Citadel. Lose if every ally falls or 60 minutes pass.
**Files.**
- `engine/goliath.mjs` (new): placement, cores, cycles, rage.
- `engine/maps.mjs`: a lopsided start layout in `startPoints`, one seat with a 60 tile clear area.
- `engine/commander.mjs`, `engine/warfare.mjs`: rage order and a larger home guard.
- `engine/sim.mjs`: tick and win rule. `engine/lobby.mjs`, `engine/bridge.mjs`, `main.gd`, `results.gd`: mode, protocol, core health strip and "damage to cores" column.
**Art and sound.** Cores reuse fortress, airfield, tank factory and radar art at 1.3 size with a red light. Reuse `data/sfx_danger.bin` for strikes. Later: a voice for Goliath.
**AI.** Computer allies follow the human leader's pinged core, or attack the weakest core if none is pinged.
**Test.** `tools/goliath_test.mjs`: each dead core stops only its own ability, the shield drops when two others remain, strikes always warn for 120 ticks, rage fires once per core. On screen: the strip matches the map.
**First slice.** Two cores and the Citadel on Heartland, two allies, no rage.
**Risks.** 800 population passes the 500 limit in `ceiling` of `engine/commander.mjs`, so start at 500 and measure. Nukes must do at most 30% of a core's HP or the mode ends with one button.

## Fallout Ring

*Rank 66 of 153. Fun 8 of 10. Size L, about a week. Needs: packable headquarters. Short name: `fallout-ring`.*

**What the player gets.** A 20 to 25 minute free for all for 4 to 12 seats. Glowing fallout creeps in from the map edge in six steps. Buildings in it crumble and soldiers sicken. You can pack your headquarters onto trucks and run for clean ground. The last nation standing wins.
**Why it's fun.** Your comfortable city is always temporary. Leave early and lose income, or stay late and lose everything. Convoys of fleeing governments meet on the same bridge. That story writes itself.
**How it works, first numbers.**
- The safe circle starts at 100% of map radius. It shrinks at 5:00, 8:30, 12:00, 15:00, 17:30 and 20:00 to 80, 62, 46, 32, 20 and 0%. Each move takes 60 seconds and the next circle is drawn 90 seconds early.
- The next center is picked from the match seed inside the present circle and never on deep water.
- Fallout does 2% of maximum HP each second to units and 1% to buildings. Aircraft in flight take 1%.
- **Pack HQ:** costs 300 Timber and 300 Money, 20 seconds. Becomes a Government Convoy: 2,500 HP, speed 2.2, no weapon. Unpacks in 20 seconds into a full headquarters.
- Supply caches land inside each new circle, three per step: 800 of a random resource to the first unit that touches it.
- Starts are faster: 12 workers instead of 8, gathering pace 150%.
- At 20:00 the circle closes. Last alive wins, and any tie goes to the most damage dealt.
**Files.**
- `engine/fallout.mjs` (new): circle schedule, damage, caches.
- `engine/roster.mjs`: `govConvoy` unit. `engine/sim.mjs`: `pack` and `unpack` orders in `command`, producer check counts the convoy.
- `engine/city.mjs`: no new sites outside the next circle. `engine/warfare.mjs`: staging inside it.
- `engine/lobby.mjs`, `engine/bridge.mjs`, `main.gd`, `command.gd`: mode, protocol, rings on map and minimap. `map.gdshader`: ground tint.
**Art and sound.** Green haze from the existing `atmosphere.gd` layer. The convoy reuses three trade trucks. Geiger style ticks are synthesized.
**AI.** Computers pack when the next circle excludes their headquarters and 75 seconds remain. Raider style bots hunt convoys.
**Test.** `tools/fallout_test.mjs`: circle positions are identical for two runs of a seed, a packed seat is not defeated, HP loss is exact, the match always ends by 23:00. On screen: both circles readable at all zoom levels.
**First slice.** Circle, damage and last alive. No packing: players rebuild with a town center instead.
**Risks.** Island maps strand people, so block them at first. Damage ticks once a second by sector to stay cheap.

## Relay War

*Rank 26 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: king of the hill scoring. Short name: `relay-war`.*

**What the player gets.** A team mode for 2 to 12 seats with five relay stations across the map. Each side has 600 tickets. Holding more relays drains the other side. Every relay also gives its holder a different small perk, so they are not interchangeable.
**Why it's fun.** King of the Hill is one giant scrum. This is five small wars at once, with feints and back door captures. A losing side can always turn it by taking one quiet relay.
**How it works, first numbers.**
- Capture radius 7 tiles. Ground fighters only, same unit test as `scoreHill`. Capture takes 15 seconds alone and freezes while contested. A held relay must first be neutralized for 10 seconds.
- Every 5 seconds the side holding fewer relays loses 1 ticket per relay of difference. A 3 to 2 lead drains 12 a minute. A 5 to 0 lead drains 60 a minute, which ends a full match in 10 minutes.
- Losing a headquarters or town center costs its side 40 tickets.

| Relay | Perk while held |
|---|---|
| Weather Mast | 26 tile sight around it |
| Toll Exchange | 150 Money a minute for the side, split |
| Repair Yard | 6 HP a second to vehicles within 8 tiles |
| Field Clinic | 5 HP a second to infantry within 8 tiles |
| Ammo Dump | 10% shorter reload for units within 10 tiles |

- Three sides or more: each side has its own tickets and loses to the leader only.
- Relays cannot be destroyed. Nothing may be built within 4 tiles of one.
**Files.**
- `engine/relays.mjs` (new): placement by symmetry, capture, tickets, perks.
- `engine/sim.mjs`: call it beside `scoreHill`. `engine/placement.mjs`: keep clear zone.
- `engine/warfare.mjs`: extend `contestHill` to choose among points.
- `engine/lobby.mjs`, `engine/shared_rules.mjs`, `engine/match_options.mjs`, `engine/bridge.mjs`: mode and protocol.
- `main.gd`, `command.gd`: reuse `draw_hill` five times, ticket bars. `results.gd`: captures column.
**Art and sound.** Radar station art with a flag in team color. Reuse `data/sfx_ping.bin` for capture.
**AI.** Score each relay by distance, seen defenders and perk value. Hold with 12 population, attack with 1.3 times the seen force, keep at most three groups out.
**Test.** `tools/relays_test.mjs`: five fair positions on every land map, exact ticket drain, contested freeze, simultaneous zero is a draw, save and restore keeps capture progress. On screen: five colored dots on the minimap.
**First slice.** Three relays, no perks, two teams.
**Risks.** Snowballing. The side more than 150 tickets behind captures 25% faster. Water maps need relays on shared land only. A new entry in the lobby `MODES` list changes every room code, so leave `AUTHORED_FIELDS` at 7.

## Loose Warhead

*Rank 4 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: king of the hill scoring. Short name: `loose-warhead`.*

**What the player gets.** A single armed warhead waits on a flatbed truck at the map center. Any nation can take it by clearing the guards and standing next to it. Drive it to your own launch pad and load it for three minutes to win. Everyone sees where it is, always.
**Why it's fun.** It is capture the flag with a bomb. The carrier is everyone's target, so the leader is always in danger. You can take the long safe road, the short deadly bridge, or let a rival do the driving and ambush them at their own gate.
**How it works, first numbers.**
- Truck: 3,000 HP, speed 1.9 (a main battle tank is 2.45), road bonus 35% as usual, no weapon, cannot be airlifted or shipped.
- Capture: one side's ground fighters alone within 5 tiles for 8 seconds. Then that side can order it.
- At 0 HP it does not explode. It stalls for 20 seconds, loses its owner, then returns to 50% HP.
- Each seat gets a free launch pad beside its headquarters: 8,000 HP, cannot be moved, rebuilds free 90 seconds after it falls.
- Loading takes 180 seconds and the whole map hears it. Kill or capture the truck on the pad and progress drops by half.
- Allies may use each other's pads. Ordinary silos are disabled in this mode.
- Until 4:00 the truck is locked and guarded by 2 bunkers, so nobody rushes it with starting troops.
- Overtime at 45:00: loading needs only 60 seconds.
**Files.**
- `engine/loose_warhead.mjs` (new): truck owner, stall, pads, loading.
- `engine/roster.mjs`: `warheadTruck` and `launchPad`, both hidden from production.
- `engine/sim.mjs`: move ownership inside the tick, win rule by alliance. `engine/transport.mjs`: refuse the truck.
- `engine/warfare.mjs`: escort, intercept and pad defense goals.
- `engine/lobby.mjs`, `engine/shared_rules.mjs`, `engine/match_options.mjs`, `engine/bridge.mjs`, `main.gd`, `command.gd`, `results.gd`: mode, protocol, permanent map marker, longest carry column.
**Art and sound.** Trade truck body plus the existing missile model, scaled to fit. `data/sfx_alarm.bin` while loading. Later: original shouted lines such as "Who taught you to drive that?"
**AI.** The nearest bot sends 40% of its army. A carrier surrounds the truck with its best 12 units. Bots attack the pad when loading passes 90 seconds.
**Test.** `tools/loose_warhead_test.mjs`: one truck always exists, capture and stall timers are exact, two sides in range block capture, half progress after a pad hit, a rejoin keeps the owner. On screen: marker follows the truck in fog.
**First slice.** Two players, truck, pads, capture and win. No guards or overtime.
**Risks.** The truck must never be walled in, so it crushes walls slowly (200 damage a second). Use land maps only at first.

## Musical Nations

*Rank 10 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: bridge seat routing. Short name: `musical-nations`.*

**What the player gets.** A party mode for 3 to 8 seats. A siren sounds and every commander moves to the next nation around the table: its cities, armies, debts and ongoing disasters. You score for how well each nation does while you run it. The best commander wins, not the strongest country.
**Why it's fun.** You inherit someone's half built silo, no food and a war on two fronts. You leave the next person 40 tanks parked in a lake shore trap. Everyone tells the story afterward.
**How it works, first numbers.**
- A turn lasts 6:00. The match lasts one full lap, and at least four turns: 4 seats is 24 minutes, 8 seats is 48.
- Warning at 30 seconds and a 10 second countdown. All selections and control groups clear at the swap. Queues and orders stay.
- The next seat is always the next living seat, so you never return before the lap ends.
- Score per turn: 1 point for each 700 enemy damage (the power tree rate), 1 for each 1,000 net standing worth gained, minus 1 for each 1,000 worth lost. Cap of 40 each turn.
- **Anti sabotage:** no demolition, deletion, giving up, gifts or market dumping over 500 goods in the last 60 seconds.
- A 90 second turn recap names the commander who ruled before you and their three biggest choices.
- If a nation dies, its commander joins the rotation with a fresh refugee start: headquarters, 6 workers and 1,000 of each resource.
**Files.**
- `engine/rotation.mjs` (new): table of commander to seat, score and lock window.
- `engine/bridge.mjs`: today `seat` is fixed after joining. Route every order and report through the table, with swaps tied to a sim tick. New protocol number.
- `engine/sim.mjs`: store the table in the world, swap bot state and the `bot` flag too. `engine/save.mjs`: keep both.
- `engine/results.mjs`, `results.gd`: rows by commander. `main.gd`: countdown, camera jump, clear selection. `engine/lobby.mjs`: mode, no teams.
**Art and sound.** `data/sfx_chain.bin` for the siren. A flag wipe across the screen in the new nation's color.
**AI.** Bots rotate as well. Their plan state stays with the nation, while their style from `engine/forces.mjs` travels with the commander.
**Test.** `tools/rotation_test.mjs`: after one lap every commander ruled every seat once, orders sent before the swap but due after it are dropped, all peers agree on the hash, rejoin lands in the right seat. On screen: fog belongs to the new nation at once.
**First slice.** Solo against three bots with one score: damage dealt.
**Risks.** Fog memory must not leak from the old seat. Players seeing old nations is part of the fun, but live chat plans are not preventable.

## The Long Haul

*Rank 81 of 153. Fun 8 of 10. Size L, about a week. Needs: roads and bridges, relay-war mode plumbing. Short name: `long-haul`.*

**What the player gets.** An asymmetric escort mode for 2 to 8 seats in two teams. Haulers must move six giant trucks from one end of the map to the other. Raiders have no fixed front and must stop them. After round one the sides swap, and the better delivery wins.
**Why it's fun.** Haulers pick a route at each fork while raiders guess which. Blow the bridge, fake an ambush, or let the convoy pass and hit the slowest truck. Both teams play the same puzzle, so it is fair by design.
**How it works, first numbers.**
- Each round is 15 minutes. Setup takes the first 2:00.
- Six hauler rigs: 2,000 HP, speed 1.6 off road and 2.15 on road. They stop if no friendly fighter is within 10 tiles.
- Three forks split the route in two. The choice is locked 30 seconds before the fork and raiders see it then.
- Haulers start with 120 population, one field repair station and 2,000 of each resource. They may build only bridges, roads and field repair.
- Raiders start with 80 population and three hidden camps (2,500 HP each). Each camp sends 8 population of new troops every 45 seconds while it stands.
- Gates at 33% and 66% give haulers a rest: repair 50 HP a second for 40 seconds and 30 population of fresh troops.
- Score: 100 a rig delivered plus up to 50 for its remaining HP. Ties go to the faster first delivery.
**Files.**
- `engine/haul.mjs` (new): route graph, rigs, forks, camps, round swap.
- `engine/maps.mjs`: a corridor map named "Overland" with two routes and three bridges.
- `engine/sim.mjs`: round reset that clears and rebuilds both teams from the same seed. `engine/traffic.mjs`: rig spacing.
- `engine/warfare.mjs`: escort and ambush plans. `engine/roster.mjs`: `rig`, `raidCamp`.
- `engine/lobby.mjs`, `engine/bridge.mjs`, `main.gd`, `results.gd`: mode, protocol, route strip, round score.
**Art and sound.** Trade truck with two trailers at 1.5 size. Engine sound is a slowed `data/sfx_rotor.bin` at first.
**AI.** Hauler bots scout both forks and take the one with less seen force. Raider bots split 60 to 40 until the choice shows, then converge.
**Test.** `tools/haul_test.mjs`: round two has the same terrain and deposits, a rig stops without escort, the fork lock hides the route until its tick, score math. On screen: the strip shows six rigs and next fork.
**First slice.** One round, one fork, three rigs, solo as haulers.
**Risks.** One traffic jam ruins a round, so rigs pass through friendly infantry. Raider mines are limited to 12 per round.

## Push Lines

*Rank 24 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: death match stock rules. Short name: `push-lines`.*

**What the player gets.** A tug of war for two teams of 1 to 3. You pick which units each lane trains and which powers to use. Your troops then march and fight by themselves. It is easy for a new player and lasts about 18 minutes.
**Why it's fun.** All the thinking, none of the frantic clicking. You see six enemy tanks in the left lane and answer with tank destroyers, or ignore them and win the right lane first. It is the best mode for a friend who has never played.
**How it works, first numbers.**
- Three lanes of 120 tiles. Each side has two bunkers per lane and a Command Core with 30,000 HP.
- Income: 600 War Funds every 30 seconds. Each enemy bunker destroyed adds 90 per payment for good. Destroyed bunkers stay down.
- A lane has six production slots. Every 30 seconds each filled slot sends its unit at once.

| Slot unit | Price to fill once | Upkeep each wave |
|---|---|---|
| Rifle squad (15) | 300 | 60 |
| Anti-tank infantry x4 | 260 | 50 |
| Light tank | 240 | 45 |
| Main battle tank | 380 | 70 |
| Self-propelled artillery | 480 | 90 |
| Attack helicopter | 560 | 110 |

- Refilling a slot with another unit returns 50% of its price.
- Saved funds earn 5% a payment, up to 100, so waiting is a real choice.
- Four team powers from the battle tree are paid with funds: Field Medicine 200, Battle Cry 250, Thunderbolt 350 and Bomber Wing 600.
- From 15:00 both cores lose 50 HP a second, so a stalemate ends by 25:00.
**Files.**
- `engine/push_lines.mjs` (new): lanes, slots, funds, waves, overtime.
- `engine/maps.mjs`: mirrored three lane map. `engine/sim.mjs`: tick, reject move and attack orders. `engine/battle_powers.mjs`: fund price hook.
- `lane_panel.gd` (new): 18 slot board. `main.gd`, `engine/lobby.mjs`, `engine/bridge.mjs`: mode and protocol.
**Art and sound.** All units exist. The core reuses the fortress at 1.3 size.
**AI.** `engine/counters.mjs` already says what beats what. The bot fills the lane with the worst matchup and saves when ahead.
**Test.** `tools/push_lines_test.mjs`: mirror teams with equal choices draw, no move order works, fund math over ten payments, match ends by 25:10. On screen: the panel works at 1280 by 720.
**First slice.** One lane, four unit types, solo against a simple bot.
**Risks.** Crowding. Limit each side to 240 population, and waves wait outside when full.

## War Council Draft

*Rank 61 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: lobby setup lines. Short name: `war-council-draft`.*

**What the player gets.** An extra two minute round before any Standard or Conquest match. Players ban two units for everybody, then take turns picking four cards each from a shared table. Cards bend one rule for your nation. Every match begins with a different puzzle.
**Why it's fun.** You take the card your rival needs, not the one you need. The bans are an argument in themselves. Counterplay starts before the first worker moves, because every pick is public.
**How it works, first numbers.**
- Bans: one per team, or one each from the first two seats, from any military unit except riflemen and main battle tanks.
- Table: 4 cards per seat plus 4 extra, dealt from 40 by match seed. Snake order, 12 seconds a pick, lowest numbered card on timeout.
- Eight sample cards, each with a cost:

| Card | Gain | Price |
|---|---|---|
| Rust Bucket Armada | Tanks cost 30% less | 20% less HP |
| Night Shift | Factories 25% faster | Workers gather 10% slower |
| Glass Cannons | 20% more damage | 15% less HP |
| Paved With Gold | Trade income 40% higher | Towers cost 50% more |
| Paper Generals | First hero free | No second hero |
| Long Barrels | Artillery range +2 | 25% slower reload |
| Scrap Dealers | 15% refund on lost vehicles | No repair depots |
| Early Birds | 4 extra starting workers | Next epoch costs 20% more |

- Three of a kind is not possible: each card exists once.
**Files.**
- `engine/draft.mjs` (new): deck, turn order, validation.
- `engine/doctrine.mjs`: `spec` and `banned` take the seat's cards after the nation traits. Its stat cache must include them, or two seats with one nation share numbers.
- `engine/lobby.mjs`: picks travel as setup chat lines like `merge` and `fold`. `engine/bridge.mjs`: freeze picks at start, new protocol.
- `engine/save.mjs` needs no change if cards are plain ids on the player.
- `draft_board.gd` (new), `main.gd`, `nation.gd`, `results.gd`: board, in-match card list, picks shown in results.
**Art and sound.** Card frames in the magic icon style from `magic_icons.gd`, drawn by us. `data/sfx_select.bin` on a pick.
**AI.** Each bot style has a fixed rating for each card, plus 3 points for one that hurts the strongest human.
**Test.** `tools/draft_test.mjs`: same seed gives the same table, no duplicate picks, a dropped player gets the timeout card, two Chinas with different cards have different tanks. On screen: every price is readable before picking.
**First slice.** Solo, no bans, 12 cards, two picks.
**Risks.** Balance drift. Log win rate per card from Watch runs and hold each between 44% and 56%.

## Daily Dispatch

*Merged into [Friday Orders: one shared challenge every week](12-multiplayer.md#friday-orders-one-shared-challenge-every-week). Kept for its detail.*

**What the player gets.** One new 15 to 20 minute challenge every day on the main menu. The date picks the map, nation, goal and two twists, so every player gets the same battle without any server. The first finish is official. Later tries are practice. A short result code can be pasted to a friend.
**Why it's fun.** It gives you a reason to play a nation you never touch. It also turns a solo game into a conversation: "You did that with only helicopters?"
**How it works, first numbers.**
- Day number comes from the local date in the client, never inside the sim. It becomes the match seed.
- Six goals: destroy a marked base by 18:00, hold the hill 180 seconds, earn 12,000 resources, survive ten waves, lose fewer than 60 soldiers, or finish a Wonder by 20:00.
- 24 twists, two a day, from a tested pair list. Examples: no tanks, double oil prices, walls free, all unit speed +20%, half map already visible, every lost vehicle explodes for 60 damage in 2 tiles.
- Medals: bronze 1,000, silver 1,800, gold 2,600 points. Score is 1,000 for the goal, up to 1,000 for speed, up to 600 for army value saved, and 200 for each optional twist.
- Two optional harder twists may be turned on for extra score.
- A streak counter with one free missed day each week, so nobody feels punished.
- Code: day, score, medal, check digits, 14 characters. It is for fun between friends, not proof.
- Co-op version: two to four friends load the same day in a private room with 1.5 times the rival stock.
**Files.**
- `engine/daily.mjs` (new): day number to setup, pair list, score.
- `engine/match_options.mjs`: accept twists by id. `engine/doctrine.mjs`: a match-wide modifier layer in `spec`.
- `daily_panel.gd` (new): card, calendar, streak. Save beside `user://setup.cfg` in its own file.
- `main.gd`: menu entry. `setup_share.gd`: the short code. `results.gd`: medal. `engine/bridge.mjs`: pass the day, new protocol for co-op.
**Art and sound.** A telegram card with typed text. `data/sfx_ready.bin` for medals.
**AI.** Normal bots. Each twist carries an AI note such as "do not plan tanks", passed through the same ban list they already read.
**Test.** `tools/daily_test.mjs`: 365 days all build a valid world, the same day gives the same hash, no pair makes its goal impossible, a Veteran bot wins at least 30% of a 40 day sample. On screen: date change at midnight does not alter a running match.
**First slice.** Two goals, six twists, local best score, no streak.
**Risks.** Game updates change old days, so the code includes the protocol number. Changing the PC clock lets you cheat, which is harmless here.
