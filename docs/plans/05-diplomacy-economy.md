# Diplomacy and economy

Shared notes for every idea here. New state lives as plain data on `World` so `engine/save.mjs` and `engine/clone.mjs` carry it without special cases. All draws use the match dice, never Math.random. All times are game seconds (10 ticks each). Unit prices quoted are the final ones after the balance passes at the end of `engine/roster.mjs`: a main battle tank costs 126 Steel and 60 Oil and has 370 HP. A house costs 55 Timber and earns 30 Money a minute. Online options need a new flag in `engine/shared_rules.mjs`, where all six bits are used (mask 63), so the first idea built must widen the mask, its room code in `engine/lobby.mjs` and the protocol number in `engine/bridge.mjs`.

## Soldiers for Hire

*Rank 6 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: market, squad combat. Short name: `soldiers-for-hire`.*

**What the player gets.** Every few minutes a mercenary company offers itself to the whole match. Everyone has 30 seconds to bid Money. The winner gets a ready army at home at once. When the contract ends the company goes back on the block, with its scars, and the next buyer may be the player it was just shelling.

**Why it's fun.** Bidding wars are loud. You can win a company, or bid a rich rival up and leave them broke. Counterplay is simple: kill the company, outbid its owner at renewal, or wait for the contract to run down before you fight.

**How it works, first numbers.**

| Company | Force | Opening bid | Quirk |
|---|---|---|---|
| Iron Mules | 6 main battle tanks, 1 recovery vehicle | 1,600 | Leaves 30 s early if it loses 4 tanks |
| Night Post | 2 special forces squads, 2 transport helicopters | 1,200 | +3 sight |
| The Accountants | 3 rifle squads, 2 machine gun squads | 900 | Renewal costs 20% less for the same owner |
| Thunder Choir | 4 self-propelled guns, 2 mobile AA guns | 1,800 | Never fires on nuclear silos |

- First auction at 6:00, then every 5:00. One company per auction. Night Post and Thunder Choir only appear once any nation has reached the 2000s.
- A bid must beat the last by 10%. A bid in the last 5 s resets the clock to 5 s, at most four times.
- The top bid is taken from stock when made and returned when beaten.
- Contract: 240 s. Mercenaries use 0 population. One company per seat.
- At the end survivors walk to the map edge nearest them, cannot be shot for 10 s, heal to 70% and return to the pool. A wiped out company is gone for good.

**Files.** `engine/mercenaries.mjs` (new): pool, bids, spawn, expiry. `engine/sim.mjs`: call its step beside `market.recover`, route an `up` command named `bid`, skip population for units with a `merc` mark. `engine/warfare.mjs`: include hired units. `engine/results.mjs`: wages line. `engine/bridge.mjs`: public auction report. `mercenary_auction.gd` (new): bid strip with two buttons, opened from `field_desk.gd`.

**Art and sound.** Reuse existing models in a grey and orange coat plus one company pennant each. Gavel knock, coin sweep and a short original drum sting.

**AI.** A computer player bids up to 35% of its Money, or 60% when its army is smaller than the one it has scouted. It saves the company for its next offensive, and launches that with at least 120 s left on the contract.

**Test.** `tools/mercenaries_test.mjs` (new): losing bids return every coin, ties go to the earlier command, late bids extend four times only, population stays put, a save in mid-auction plays on identically. On screen: coat color, countdown over the company, the walk home.

**First slice.** Iron Mules only, one auction at 6:00, no renewal.

**Risks.** Rich leaders could snowball, so cap companies at one a seat. Blocked spawns need the normal safe-exit search, with a full refund if none is found in 15 s.

## Free Towns

*Rank 67 of 153. Fun 8 of 10. Size L, about a week. Needs: animals and dens (being built), trade trucks. Short name: `free-towns`.*

**What the player gets.** Two to four small independent towns sit between the starting positions. Each has a name, a mayor and a need. Win a town's trust and it pays you, shows you its surroundings and offers one special service. Or march in and take it, and watch the other towns turn cold.

**Why it's fun.** It gives the middle of the map something to care about besides ore. Kindness is slow and strong. Force is fast and costs reputation. A rival can outspend you, scare your trucks off or liberate a town you occupied.

**How it works, first numbers.**

- A town is 5 houses, 1 market and a town hall on an 18 x 18 clearing. Buildings cannot be attacked in the first version.
- Trust runs 0 to 100 per alliance. The first side to 60 becomes its friend. A rival takes over only by leading by 15.
- Your trade truck may use the town market as a far terminal. Each delivery home gives +4 trust.
- Answer its need: 300 Food, 300 Timber or 150 Steel, new every 120 s, +15 trust.
- Kill a wolf or enemy combat unit within 14 tiles of the hall: +1, up to 10 a minute.
- Friendship pays 120 Money a minute, gives sight 14, and one service.
- Services: Mill Town trains workers 20% faster for you. Harbor Town repairs ships at 8 HP a second. Radio Town reveals one random enemy building every 60 s.
- Occupy: keep 20 infantry within 8 tiles for 45 s with no enemy there. Pays 60 Money a minute, no service, and every other town loses 20 trust in you. It ends when fewer than 10 soldiers remain.

**Files.** `engine/towns.mjs` (new): placement, trust, needs, services. `engine/frontier.mjs`: pattern for neutral state, keep dens 20 tiles away. `engine/maps.mjs`: fair sites from start distance. `engine/trade.mjs`: accept a town terminal. `engine/sim.mjs`: step and gift command. `engine/recon.mjs` and `engine/bridge.mjs`: fogged town rows. `engine/city.mjs`: computer routes. `towns.gd` (new): nameplate, mood bar, mayor card.

**Art and sound.** Reuse the city house and market styles with a striped awning and a town flag. Mayor portraits can start as painted badges. Bell, market murmur and a cheer at friendship.

**AI.** Merchant personalities send two trucks to the nearest town by 7:00. Others answer needs when stock is above 800. An aggressive one occupies a town within 30 tiles of its army camp.

**Test.** `tools/towns_test.mjs` (new): mirrored distances on every map size, trust limits, the 15 point takeover, occupation loss, no income while contested, save and rejoin. On screen: mood change is readable at normal zoom.

**First slice.** One town in the centre, truck deliveries, one need, 120 Money a minute.

**Risks.** Close towns could decide a match by luck, so reject layouts where start distances differ by more than 10%. Path cost of new building blocks on old maps needs a check.

## Bonded Pacts

*Rank 32 of 153. Fun 9 of 10. Size L, about a week. Needs: free for all or three or more teams. Short name: `bonded-pacts`.*

**What the player gets.** In matches with three or more sides you can offer a rival a pact, with Money locked up on both sides. Units of both sides hold fire for its length. Either side can break it at any time, in public, and the bond goes to the victim.

**Why it's fun.** Trust gets a price you can read. Is a 2,000 Money bond enough to believe them while your army is away? The best moment is the red banner when someone decides that it was not. Third parties can offer the traitor more than the bond.

**How it works, first numbers.**

| Pact | Length | Effect | Bond each |
|---|---|---|---|
| Ceasefire | 120 s | No automatic or ordered attacks between the two | 500 |
| Quiet Border | 240 s | Ceasefire, and both see a 10 tile strip at the midpoint | 1,000 |
| Joint War | 300 s | Ceasefire, shared sight, one named target | 2,000 |

- An offer lasts 30 s. Two active pacts per side at most.
- Breaking: press Break, wait 8 s while a siren plays for both, then weapons are free. The bond pays out at once.
- Nuclear launch at a partner breaks the pact with no warning and pays double: the bond plus up to the same again from stock.
- Stray splash does not break a pact. Above 1,500 total splash damage it ends and both bonds return.
- Pacts never count as shared victory. When only pact partners remain all pacts end after 20 s.
- Teammates sign as one side. The lowest living human seat holds the pen.

**Files.** `engine/pacts.mjs` (new). `engine/sim.mjs`: `hostile()` must consult pacts, and so must the scan bins near line 1450 that compare alliance numbers directly, or units will still fire. Keep `allied()` unchanged so gates, healing and victory are not shared. `engine/strategic.mjs`: launch rule. `engine/intel.mjs`, `engine/warfare.mjs`: target choice. `engine/recon.mjs`: shared strip. `engine/bridge.mjs`: offers only to those involved, active pacts to all. `field_desk.gd`: buttons on the F3 player list.

**Art and sound.** A white ribbon beside the seat color on the score list, a dotted border line on the minimap, pen scratch, tearing paper and siren.

**AI.** A computer player offers a ceasefire when fighting two sides or when its known strength is below 60% of the enemy's. It accepts from a weaker neighbor if another rival leads the score by 20%. Each has a fixed honesty value of 50 to 100 from the match dice. Low honesty breaks when victory odds pass 75% and the victim's army is far away.

**Test.** `tools/pacts_test.mjs` (new): no shots across 1,200 ticks of mixed units at close range, 8 s warning, exact bond totals, splash limit, last partners become enemies, save with an open offer. On screen: banner names both sides and the remaining time.

**First slice.** Ceasefire only, in free for all, human to computer.

**Risks.** Any weapon that bypasses `hostile()` leaks damage, so test every type in the roster. Ganging up on one player is part of the game, but the host needs an off switch.

## The Bank and the Repo Crew

*Rank 27 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: market. Short name: `bank-and-repo-crew`.*

**What the player gets.** A finished market can take a loan. The cash comes now and the payments come every minute. Default and a neutral repo crew drives in with lights flashing, hooks up your own vehicles and drives off.

**Why it's fun.** It is a bet on your own attack. The laugh is an armored column losing its last tank to a tow truck. Rivals who scout your debt know exactly when you must strike, and can raid your income to cause the default.

**How it works, first numbers.**

| Loan | Cash now | Payment each 60 s | Payments | Needs |
|---|---|---|---|---|
| Starter | 1,000 | 240 | 5 | Market |
| War chest | 2,500 | 530 | 6 | 2000s |
| Mega project | 6,000 | 1,000 | 8 | Modern Day and a university |

- One loan at a time. Early payoff takes 10% off what remains.
- First miss: 20 s warning. Second miss: default.
- On default, 3 tow trucks arrive from the nearest map edge. Each has 600 HP, speed 3, no weapon. They tow the nearest uncrewed value first: idle ground vehicles, up to the unpaid sum at the vehicle's listed price counted at base market rates.
- No vehicles left: the bank freezes market use for 180 s and ends the debt.
- You may shoot the tow trucks. Each one destroyed adds 400 to the debt and the next crew brings 2 humvees.
- Debt is public on the score list as a small red bar, with no amount.

**Files.** `engine/bank.mjs` (new): loans, payments, seizure list. `engine/sim.mjs`: step, `up` commands `loan0` to `loan2` and `repay`. `engine/roster.mjs`: tow truck, never trainable. `engine/market.mjs`: freeze check in `recordedTrade`. `engine/results.mjs`: borrowed and interest. `engine/bridge.mjs`: private loan report. `command.gd`: loan row beside the market policies. `engine/city.mjs`: computer borrowing.

**Art and sound.** The recovery vehicle model in yellow with a beacon, towed vehicle drawn on a hook behind. Stamp thud, reverse beeps, a polite original phone message: "This is about your tank."

**AI.** Borrows the War chest only when its next attack is ready within 90 s and its income covers two payments. It raids indebted rivals' markets and offices more often. It never shoots the crew unless the seized set is worth over 800.

**Test.** `tools/bank_test.mjs` (new): exact payment ticks, no negative stock, early payoff sum, seizure never exceeds the debt by more than one vehicle, elimination clears loans. On screen: tow hook follows through turns and gates.

**First slice.** Starter loan with market freeze as the only penalty, then add the crew.

**Risks.** Early rushes get stronger, so lock loans before 3:00. Neutral movers must be legal targets although seat -1 is never hostile. Give them one explicit exception. Do not count borrowed cash as income in Prosperity.

## Hostile Takeover

*Rank 68 of 153. Fun 8 of 10. Size L, about a week. Needs: market, prosperity victory. Short name: `buyout-mode`.*

**What the player gets.** A new victory mode. Each nation is split into 100 shares. You start with 40 of your own and the other 60 are for sale to anyone. Hold 51 of a rival and survive the proxy fight, and that nation is out. Ordinary conquest still works too.

**Why it's fun.** Armies now protect a balance sheet. Every coin is a choice between tanks, shares in a rival and shares in yourself. A poor but fierce player can win by burning the buyer's exchange during the fight.

**How it works, first numbers.**

- Build a Stock Exchange: 300 Timber, 200 Steel, 600 Money, 48 s for one worker, 4,500 HP, limit 1, needs 2000s.
- Share price starts at 100 Money plus a tenth of that nation's tax income a minute, kept between 100 and 250. Recount every 30 s.
- Each share sold raises the price 2%. Each sold back lowers it 2% and pays 85%. The pressure fades by 1% a second of its gap.
- At a base price of 150, buying 51 in one go costs about 13,100 Money.
- Dividends: each 10 shares you hold in a rival pay you 2% of its tax income. This is new Money, not taken from the rival.
- You buy your own shares at 10% off. You may sell your own for quick cash, at your peril.
- At 51 a 120 s proxy fight starts, shown to all. Destroy the buyer's exchange, or push the buyer below 51 by buying a loose share back with a 50% premium, to stop it. Only one tender of up to 5 shares is allowed every 30 s.
- In teams, shares held by teammates add up. You cannot buy an ally.

**Files.** `engine/buyout.mjs` (new), modelled on `engine/prosperity.mjs` and its `settle` and `report`. `engine/lobby.mjs`: add to `VICTORIES`. `engine/roster.mjs`: the exchange. `engine/sim.mjs`: step, commands, forfeit text. `engine/results.mjs`: ownership table. `engine/bridge.mjs`: public share register. `engine/commander.mjs`: victory goal. `buyout_board.gd` (new): one row per nation, colored ownership bar. `vehicle-models/building-standard/README.md`: rules for the building art.

**Art and sound.** A columned hall with a rolling ticker. Start with an office tower model and a sign. Bell at the open of a proxy fight, rising hand-made ticker clicks.

**AI.** Merchants buy the weakest rival in lots of 5 and keep 1,500 Money back. All computer players buy their own shares once any rival holds 35, and send the main army at the exchange during a proxy fight.

**Test.** `tools/buyout_test.mjs` (new): shares always total 100, price math in cents, team sums, timer cancel in both ways, two takeovers ending on one tick resolve by lowest seat. On screen: the bar reads well with 12 nations.

**First slice.** One against one, buy and sell, 51 wins after 120 s.

**Risks.** Passive play, so the exchange must be costly to lose: its destruction sells 10 of your foreign shares at half price. With 12 sides early exits feel bad, so use a 15 minute opening with no proxy fights.

## Iron Roads

*Rank 136 of 153. Fun 8 of 10. Size XL, more than a week. Needs: roads and trade trucks, thrown soldiers (being built). Short name: `freight-railways`.*

**What the player gets.** A heavy, expensive step above trucks. Two stations and a line of track let a train haul five times a truck's Steel. The same train can load an army at one end and drop it at the other in seconds. Cut the track in front of it and the whole thing derails.

**Why it's fun.** Trains are huge, loud and fixed to a line everyone can see. The owner plans a route worth guarding. The raider waits with two engineers and a grin.

**How it works, first numbers.**

- Station: 220 Timber, 160 Steel, 300 Money, 56 s for one worker, 4 x 8 tiles, 5,000 HP, needs 2000s.
- Track: 10 Timber and 14 Steel a 2 x 2 plate, against 7 and 4 for road. 400 HP, far weaker than the 1,800 of a road plate, so raids work. Trucks and tanks may cross it.
- Train: engine and 4 cars, 260 Steel, 90 Oil, 200 Money, 900 HP for the engine and 350 a car, 4 population, speed 5.
- Freight per round trip: 5 times the truck's payload on the same distance, about 25 Steel at 20 tiles and 120 at 60. Minimum distance 20 tiles.
- War load: 32 slots, the same counting as the transport aircraft, so five main battle tanks. Loading takes 6 s, unloading 4 s.
- One train per line in the first version. Two stations per player, then four in Modern Day.
- Derailment: if the next plate is missing at full speed the engine takes 500 damage, cars scatter within 3 tiles, riders take 30% of their health and freight is lost. A train that sees the break 12 tiles away stops instead. A plate destroyed closer than that means a wreck.
- Wrecks block the line until a worker clears them in 10 s.

**Files.** `engine/rail.mjs` (new): route, block rule, derail. `engine/trade.mjs`: share terminal and payout helpers. `engine/infrastructure.mjs`: drag quote and build for track. `engine/transport.mjs`: load and unload at stations. `engine/traffic.mjs`: crossings give way to trains. `engine/roster.mjs`, `engine/sim.mjs`, `engine/bridge.mjs`: new kinds, step, car positions. `engine/city.mjs`: build a line. `rail_view.gd` (new): curved rails and car following. `freight_board.gd`: train rows. `tools/bake.mjs`: new meshes.

**Art and sound.** Engine, flat car, box car, station, straight and turn track, buffer stop. Horn, rail clatter, steel screech. National paint comes later.

**AI.** Replaces its busiest road pair after 14:00 when Steel income is below its army plan. Its raid groups treat track as a target, and wait until a train is within 15 tiles when they have sight.

**Test.** `tools/rail_test.mjs` (new): payout at 20, 40 and 60 tiles, 12 tile stop rule, derail losses, no riders inside blocked tiles, twelve trains within the tick budget of `tools/benchmark.mjs`, save in mid-derail. On screen: cars follow bends without gaps.

**First slice.** Straight track, one freight train, no army loading, train stops at a break.

**Risks.** The biggest job here. Long vehicles break the one-circle unit model, so move only the engine and let cars trail its stored path. Old rule: nobody auto-attacks roads. Keep that for track.

## Motherlode

*Rank 22 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: workers, trade trucks. Short name: `motherlode-heist`.*

**What the player gets.** Twice a match a radio call names a spot where rare metal has been found. Bring workers, drill it out under fire, then drive one glowing crate home. Whoever gets it home picks one of three prototype upgrades for a small elite force.

**Why it's fun.** A bank robbery in the middle of a war. You need a drill crew, an escort and a getaway route. Letting an enemy do the drilling and stealing the truck is the best plan and everyone knows it.

**How it works, first numbers.**

- Strikes at 10:00 and 18:00, announced 75 s ahead. The point is within 8% of equal walking distance from every living side.
- Drilling needs 180 worker-seconds of labor, with at most 10 workers. Progress belongs to the vein, not to a side. Anyone can finish it.
- At the end a crate truck appears: 900 HP, speed 2.6, belongs to the side whose worker struck the last blow.
- Kill the truck and the crate drops. Any infantry squad standing on it for 5 s claims a new truck.
- It needs no road. It cannot fly or enter transports. It is always visible to all.
- Reach your headquarters or town center and pick one within 30 s:

| Prototype | Effect |
|---|---|
| Ghost plates | Your next 8 tanks have +30% HP |
| Long ears | Your radar stations see 12 tiles further |
| Hot loads | Your next 6 artillery vehicles fire 25% faster |

- No pick gives 1,200 Money. An unclaimed crate vanishes after 240 s.

**Files.** `engine/motherlode.mjs` (new): site choice, labor, crate, rewards. `engine/maps.mjs`: fair point search. `engine/labor.mjs`: drilling as a labor job. `engine/sim.mjs`: step, job, command `prototype0` to `prototype2`, marks on the next units. `engine/doctrine.mjs`: leave `spec` alone and apply marks per unit. `engine/warfare.mjs`: contest and escort goals. `engine/bridge.mjs`: public objective row. `motherlode.gd` (new): beacon, progress ring, reward card.

**Art and sound.** A cracked boulder with blue seams, a drill rig, the trade truck with a glowing crate. Glassy sparkle, drill grind, a chase drum loop.

**AI.** Every bot with 8 or more combat vehicles sends 6 workers and a third of its army. A weaker one waits 15 tiles along the likely winner's road home.

**Test.** `tools/motherlode_test.mjs` (new): fair distance on all 18 maps or a clean skip, labor total with mixed sides, tie on the last blow goes to the lowest seat, one reward only, mark counts survive save. On screen: the crate is easy to follow in a crowd.

**First slice.** One strike at 10:00 that pays 1,200 Money on delivery.

**Risks.** Island maps need a shoreline version, so skip them at first. Rewards must stay small or the first winner runs away with the match.

## The Night Market

*Rank 29 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: market, fog of war. Short name: `night-market`.*

**What the player gets.** An invented smuggler, Uncle Velvet, parks his van somewhere quiet and opens for 90 seconds. He sells odd, single-stock goods for cash or for resources nobody else wants. You have to find him with a scout before anyone else does.

**Why it's fun.** It rewards scouting all game long. The stock is a puzzle: is a crate of unknown contents worth 400? Rivals can buy first, guard the spot or follow your scout.

**How it works, first numbers.**

- First visit at 5:00, then a new spot every 4:00. Three hint circles of 25 tile radius show on everyone's minimap. One is true.
- To trade, keep an infantry unit or a humvee within 4 tiles. He cannot be attacked. If anyone fires within 10 tiles he leaves in 8 s.
- He carries 3 of these goods, one of each, first come first served:

| Good | Price | Effect |
|---|---|---|
| Hot oil | 250 Food | 300 Oil now |
| Borrowed uniforms | 400 Money | Two scout squads that auto-target ignores for 90 s, until they shoot |
| Mystery crate | 400 Money | Even odds: a main battle tank, 500 Steel, 2 scout dogs or 40 rubber ducks |
| Old map | 200 Money | Reveals one enemy headquarters area, radius 12, for 20 s |
| Spare turret | 350 Money | One guard tower kit, built in 5 s by a worker |

- The rubber ducks are 40 tiny props that squeak when driven over. They do nothing else.

**Files.** `engine/night_market.mjs` (new): spots, stock, sales. `engine/sim.mjs`: step, `up` command `velvet0` to `velvet2` with a nearness check, the ignore mark in the target scan. `engine/recon.mjs`: seen or not. `engine/city.mjs`, `engine/commander.mjs`: scouting and buying. `engine/bridge.mjs`: hints to all, stock only to seats in range. `night_market.gd` (new): van card and minimap circles.

**Art and sound.** Humvee stand-in at first, then a small van with a canopy, string lights and a folding table. Soft lounge tune, squeak for ducks. Sample lines: "Fell off a very large truck." "No receipts. No questions. No ducks returned."

**AI.** Sends its nearest scout or dog to the closest hint, then an infantry unit. Buys hot oil when Oil is below 200, the turret when under threat, the crate when Money is above 1,500.

**Test.** `tools/night_market_test.mjs` (new): spots are open land 30 tiles from any start, same odds from the same seed, two buyers on one tick resolve by seat order, no stock leaks to unseen seats, uniforms end on the first shot. On screen: three circles do not hide attack pings.

**First slice.** Two goods, hot oil and mystery crate, with one true circle.

**Risks.** Seat order on ties favors low seats, so rotate the order by visit number. The disguise overlaps with espionage plans. Keep it short and share one mark.

## Lend-Lease

*Rank 55 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: teams, resource gifts. Short name: `lend-lease`.*

**What the player gets.** Today you can gift resources to an ally but never soldiers. Now you select units, pick an ally, a length and a rent, and they change hands. When time is up they drive home. Survivors return with a painted tally of what they destroyed abroad.

**Why it's fun.** Teams can specialize. One builds tanks, one flies, one pays. It rescues a friend under siege without you driving both armies. The bill creates jokes, and losing a borrowed column creates better ones.

**How it works, first numbers.**

- Select 1 to 20 units of your own, no heroes, one-way weapons or silos.
- Length: 120, 240 or 480 s. Rent: 0, 50 or 100% of a fair rate. Fair rate is 5% of the units' price a minute at base market value, so about 15 Money a minute for a main battle tank.
- The ally has 20 s to accept and pays the whole rent up front. Population stays with the lender, so a full borrower can still take help.
- Borrowed units keep the lender's nation stats and wear the borrower's color with a stripe of the lender's.
- At the end they become yours where they stand and get a move order to your headquarters. Aircraft return to their airfield.
- Borrower may return early with no refund. If the borrower is beaten the units return at once. If the lender is beaten they stay with the borrower for good and count against the borrower's population.
- Each side may have 30 units on loan. New loans of the same unit wait 60 s.
- Kills count for the borrower in results, and for both as a line called Arms abroad.

**Files.** `engine/lease.mjs` (new). `engine/sim.mjs`: a clean change of owner that clears orders, targets, control and squad links. `engine/squad_commands.mjs`: move whole squads only. `engine/airfields.mjs`: berth on return. `engine/doctrine.mjs`: callers pass the lender for `spec`. `engine/investment.mjs`, `engine/results.mjs`: count for the lender, and Arms abroad. `engine/bridge.mjs`: offers and timers. `field_desk.gd`: Lend button on each ally row beside the resource gift.

**Art and sound.** A second color stripe through the existing owner paint. Salute sting on handover, small tally marks on hulls.

**AI.** A computer ally lends up to a quarter of its idle tanks for free when a teammate has more than 3 known threats at home and it has none. It accepts any free loan and uses it in defense. It never pays above 50%.

**Test.** `tools/lease_test.mjs` (new): population, rent and scores before, during and after, a half-dead squad, loaded transports refused, lender and borrower beaten on the same tick, save in mid-loan. On screen: stripe is readable and selection clears for the old owner.

**First slice.** Free 240 s loan of ground vehicles only, human to human.

**Risks.** The owner seat is read in hundreds of places, so the change must be one function with a thorough test. Nation stats tied to the owner are the main trap. Ship with vehicles that share common stats if needed.

## The World Council

*Rank 59 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: market, three or more sides. Short name: `world-council`.*

**What the player gets.** Every six minutes the Council puts two motions in front of every nation. You have 40 seconds to vote, and may spend Money on extra votes. The winning motion becomes a rule of the match for a few minutes.

**Why it's fun.** Small nations can gang up on a leader without firing a shot. You can vote to ban the weapon you do not own. The targeted player can lobby, bribe others with gifts, or hurry an attack before it starts.

**How it works, first numbers.**

- First session at 8:00, then every 6:00. Matches need at least three sides. Each living seat has 10 votes, scaled so every side totals the same.
- Lobbying: 200 Money for 2 more votes, then 400, then 800. Three purchases a session. Money is spent even if you lose.
- Votes are hidden until the end, then shown by name. A tie means no motion passes.
- Motions, drawn without repeats until all have been used:

| Motion | Effect for 180 s |
|---|---|
| Sanctions on a named nation | Its market sales pay 40% less and purchases cost 25% more |
| Quiet Skies | New aircraft sorties need 10 s longer to re-arm |
| Oil Cap | Oil price on the market is fixed at 200 |
| Relief Fund | The poorest side gets 800 Food and 400 Money, once |
| Open Books | Every stockpile is visible to all |
| Scrap Drive | Each enemy vehicle you destroy pays 10% of its Steel price |

- The sanctions target is the side with the highest public score. The same side cannot be named twice in a row.

**Files.** `engine/council.mjs` (new): sessions, votes, active rule. `engine/market.mjs`: price changes inside `quote` and `proceeds` callers, so computer and human prices match. `engine/airfields.mjs`: re-arm time. `engine/dispatch.mjs`: scrap pay on a kill. `engine/sim.mjs`: step and vote commands. `engine/bridge.mjs`: session report with votes hidden until the count. `council.gd` (new): two cards, a lobby button and a timer. `field_manual.gd`: short page.

**Art and sound.** A round chamber painting, flags in seat colors, a wooden gavel. An invented chair, Madame Quill: "The motion carries. Kindly stop shelling the building."

**AI.** Votes for whatever hurts the leader, or helps itself when it leads. Scores each motion by its own stock, air share and rank. Lobbies once when it has over 2,000 Money and cares strongly.

**Test.** `tools/council_test.mjs` (new): equal side totals with uneven teams, tie fails, hidden votes never leave early in any seat's report, effects end on the exact tick, sanctions alter both buy and sell. On screen: cards never cover the command panel.

**First slice.** Sanctions against Relief Fund, one vote each, no lobbying.

**Risks.** Popups during a battle annoy people, so dock the cards at the edge and default to abstain. Public stockpiles must be a real field in the report, not a leak of private rows. Keep names neutral and invented.
