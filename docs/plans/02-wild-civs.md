# Invented and wild civilizations

Ten ideas. The first is the shared engine work. The other nine are civs, and each one breaks one rule of the game.

**What the civ pack format cannot do today** (checked in `engine/civs.mjs`, `engine/doctrine.mjs`, `tools/civ.mjs`): a pack can change percentages on existing units, set a few economy perks, rename, redress, ban kinds and borrow from six built-in special units. It cannot add a new unit or building, cannot change opening units, cannot change how something is trained or paid for, and cannot react when something dies, moves or is built. Every civ below names the exact hook it needs. Build `civ-rulebook` first.

All delays below are in ticks (10 a second). Costs are [Food, Timber, Steel, Oil, Money]. Building times are for one worker, after the roster's `BUILD_PACE`. Building health is final, after `BUILDING_HP`. For scale: main battle tank 370 HP, 74.2 damage, delay 19, range 6.7, cost [0,0,126,60]. Headquarters 9500 HP. Starting stock [435,555,360,205,300].

## Civ rulebook: packs with new units, buildings and rules

*Rank 148 of 153. Fun 6 of 10. Size L, about a week. Needs: civs/ pack format. Short name: `civ-rulebook`.*

**What the player gets.** Custom civs stop being renamed armies. A pack can bring up to three units of its own, one landmark building and one signature rule. The nation panel shows the rule in plain words, so you know what you are facing before the first shot.
**Why it's fun.** Every later wild civ needs this. It also gives pack makers real toys. Opponents read the rule card and plan against it.
**How it works, first numbers.**
- New optional pack keys: `units` (max 3), `landmark` (max 1), `rule` (one id from a fixed list), `opening` (starting units).
- A new unit starts `from` an existing one and overrides numbers: `{k:'scrapGolem',from:'heavyTank',hp:700,cost:[0,0,150,0,0],train:'mill'}`. It is offered to that civ only.
- `rule` ids point at engine code. Packs stay plain data and never ship code.
- Stat budget: (HP x damage per second) divided by total cost may be at most 1.35 times the `from` unit. `check` refuses more.
- Hook points per rule: `start`, `added`, `died`, `tick` (every 10 ticks), `trainCost`, `canPlace`, `defeated`.
- New ids are prefixed with the pack key, so two packs never collide.

**Files.** `engine/civ_rules.mjs` (new): rule table and hook calls. `engine/civs.mjs`: read the keys, build rule text, and add all four keys to `print`, which today hashes only six. `engine/roster.mjs`: register pack units after the shared ones. `engine/doctrine.mjs`: `owners()` must include pack units. `engine/sim.mjs`: call hooks in `add`, `step`, `settleDefeats` and the dead object filter. `engine/civ_list.mjs`, `civs.gd`, `nation.gd`, `command_card.gd`: show new kinds. `tools/civ.mjs`, `tools/civ_pack.mjs`, `tools/kit.mjs`: check, pack and bake. `civs/README.md`, `civs/_template/civ.mjs`: document. `engine/bridge.mjs`: new protocol number.
**Art and sound.** None at first. New units fall back to the model of their `from` unit through the existing `look` and `grow` fields.
**AI.** New kinds carry a `role` copied from `from`, so `engine/forces.mjs` can buy them like the original.
**Test.** `tools/civ_rules_test.mjs` (new): no packs gives byte-identical built-in specs, a pack unit trains only for its owner, changing any new key changes `mark`, save and restore in mid-match matches a continuous run. On screen: nation panel and train buttons.
**First slice.** One pack unit with a `from` base, trainable, saved and shown with borrowed art.
**Risks.** Old saves and old clients: the room mark must differ. Keep hooks free when no rule is in play, because most matches have none.

## The Grand Traveling Circus

*Rank 129 of 153. Fun 8 of 10. Size L, about a week. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `the-big-top`.*

**What the player gets.** Your whole town is on wheels. Press Strike the Tents and any building folds into a wagon, drives off and unfolds elsewhere. Your capital can be at the enemy's oil field by minute eight.
**Why it's fun.** It breaks the rule that bases stay put. You choose between settling for income and running from trouble. Counterplay is clear: wagons are slow, unarmed and earn nothing. Catch the parade on the road and you win.
**How it works, first numbers.**
- Packing takes 12 s, unfolding 15 s. Headquarters take 25 s each way. The wagon keeps the building's health share and holds 30% of its maximum.
- Wagon: speed 1.5, population 0, range 0, selectable as a unit. Queues pause. Barn, field, oil pump, refinery, silo, airfield, naval yards, walls, roads and bridges cannot move.
- Bonuses: all movable buildings 20% cheaper, trade and market sales +10%, infantry +10% speed, and +15% Money for 90 s after the headquarters unfolds at least 40 tiles from its last pitch.
- Weakness: buildings have 30% less health. No reinforced walls or Fortress.

| Unit | From | HP | Speed | Range | Damage / delay | Cost | Train |
|---|---|---|---|---|---|---|---|
| Human Cannonball crew | mortar, squad of 2 | 64 | 2.55 | 14 | 30 / 45, splash 1.5 | [160,0,20,0,20] | 12 s |
| War Elephant "Duchess" | tank, melee | 620 | 1.9 | 0.9 | 60 / 16, knocks over infantry | [260,0,60,0,60] | 18 s |
| Clown Car | humvee, carries 15 | 150 | 3.4 | 0 | none | [0,0,80,30] | 9 s |

- Landmark, the Big Top: size 5, 9000 HP, [0,300,150,0,200], 120 s. Friendly troops within 10 tiles heal 4 HP a second. One per player. It can move too.

**Files.** `engine/caravan.mjs` (new): pack, drive, unfold. `engine/sim.mjs`: `command` gets `strikeTents`. Packing removes the footprint and calls `layoutChanged`. `seated` and `settleDefeats` must count a headquarters wagon as alive. `engine/placement.mjs`: unfold check. `engine/transport.mjs`: 15 slots for the car. `civs/big-top/civ.mjs` (new). `command_card.gd`: button and ghost.
**Art and sound.** One wagon model with a team-color tarp, drawn larger for bigger buildings. Duchess can start as a grown animal from the wild animal work. Sound: original calliope loop, tent flap, honk.
**AI.** The bot packs up when its headquarters is under 50% and no defenders are near, or when nearby deposits are empty. Enemy bots give moving wagons top target priority.
**Test.** `tools/caravan_test.mjs` (new): footprint freed and retaken, no duplicate building, losing the last wagon ends the seat, save while folded. On screen: unfold on a slope and beside a road.
**First slice.** Headquarters, barracks and houses can move. No new units.
**Risks.** Endless running in Standard. Cap it: if no headquarters stands for 180 s, every rival sees the wagons.

## The Underhill Union

*Rank 135 of 153. Fun 9 of 10. Size XL, more than a week. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `the-underhill`.*

**What the player gets.** A nation of short-sighted, very polite moles. They show only hatches on the surface. They dig tunnels between hatches, and armies walk through them unseen.
**Why it's fun.** It breaks the rule that walls and rivers decide where fights happen. The defender hears digging and sees a moving ripple, then must guess where it will surface. Counters exist: radar stations hear tunnels, heavy artillery collapses them, and a hatch is weak.
**How it works, first numbers.**
- Tunnel: drag from hatch to hatch, up to 40 tiles, [0,2,1] per tile. Digging moves 1 tile every 2 s. It may pass under walls, buildings and cliffs, not under water.
- Travel speed inside is 3.0 for everyone. Exit rate is one soldier every 0.3 s or one vehicle every 2 s, so a surprise arrives in a trickle.
- Detection: radar station 26 tiles, mobile radar 14, scout dog 8. Detected tunnels are drawn as a dashed ripple for that team.
- Collapse: 400 blast damage on one tile cuts the tunnel. Units within 3 tiles lose 50% health and surface there.
- Bonuses: Steel gathering +20%, buildings take 25% less blast damage, infantry sight is not reduced in tunnels.
- Weakness: all surface units have 20% less sight. No planes at all.

| Unit | From | HP | Speed | Range | Damage / delay | Cost | Train |
|---|---|---|---|---|---|---|---|
| Sapper Mole squad of 6 | engineer | 90 | 2.4 | 0.8 | 7 / 9, triple to buildings | [300,0,24,0,20] | 20 s |
| The Big Drill | heavyTank | 640 | 1.0 | 1.2 | 90 / 20 | [0,0,260,120,60] | 20 s |
| Canary Scout | drone | 30 | 4.6 | 0 | none, sees tunnels 12 tiles | [25] | 4 s |

- The Big Drill makes its own hatch anywhere it stops, in 6 s.
- Landmark, the Great Burrow: size 3, 7000 HP, [0,220,300,0,0], 100 s. Hides 40 population of housing below ground. Nuclear blasts do it half damage.

**Files.** `engine/tunnels.mjs` (new): path cells, digging, travel, collapse. `engine/naval.mjs`: model for the hidden state, since submarines already have `depth` and `detected`. `engine/transport.mjs`: reuse `inside` for travelers. `engine/warfare.mjs`, `engine/dispatch.mjs`: blast reaches tunnels. `engine/bridge.mjs`: never send undetected tunnels to rivals. `civs/underhill/civ.mjs` (new).
**Art and sound.** Hatch picture, drill model, ground ripple decal. Short velvet-coated figures from the `height` and `extra` options. Original muffled digging loop with direction.
**AI.** The bot digs one tunnel toward the weakest enemy edge per attack. Enemy bots build one radar station after the first tunnel attack and keep 15% of the army home.
**Test.** `tools/tunnels_test.mjs` (new): dig time, exit rate, wall bypass, collapse damage, and a snapshot for a rival without radar that contains no tunnel data. On screen: ripple clarity at far zoom.
**First slice.** Hatches as paired doors with a fixed travel time, 40 tiles apart at most.
**Risks.** Hidden attacks feel unfair without sound and ripple. Ship those two in the first version.

## Goldmark Holdings

*Rank 99 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `goldmark-holdings`.*

**What the player gets.** A nation run by a board of directors. Workers only build. Everything is priced in Money, units arrive fast by paid delivery, and the company can outbid you for your own soldiers.
**Why it's fun.** It breaks the rule that you gather five resources. You ask one question all match: invest it, spend it or bribe with it? Rivals answer by burning offices. Each lost office hurts right away.
**How it works, first numbers.**
- Every price converts to Money: Food 0.6, Timber 0.6, Steel 1.0, Oil 1.4 per unit, Money 1.0. A main battle tank is 210 Money. Workers still cost 48 Food, paid as 29 Money.
- Workers cannot gather. The other four stocks stay at 0. Starting stock becomes 2200 Money.
- Dividend: the company earns 4% of its unspent Money each minute, at most 400 a minute.
- Offices earn a flat 90 Money a minute with no houses needed, cost 400 Money, and may be built from the 1970s. Limit 10.
- Express button: pay 50% more and training takes half the time.
- Weakness: no Fortress, units have 8% less health, and at 0 Money all units fight at 75% damage.

| Unit | From | HP | Speed | Range | Damage / delay | Cost | Train |
|---|---|---|---|---|---|---|---|
| Contractor squad of 6 | special | 110 | 2.9 | 5.5 | 9 / 8 | 620 Money | 15 s |
| Repo Truck | recovery | 260 | 2.2 | 4 | tows, no damage | 260 Money | 12 s |
| The Negotiator | medic, limit 2 | 90 | 2.8 | 7 | bribes, no damage | 450 Money | 20 s |

- Repo Truck: an enemy vehicle under 25% health within 4 tiles for 5 s becomes yours, at 25% health.
- Negotiator: channels 6 s on one enemy squad or vehicle, pays 2.0 times its value, and it changes sides. Cooldown 45 s. Heroes, ships and aircraft refuse. Damage stops the channel.
- Landmark, Head Office: size 3, 8000 HP, 900 Money, 120 s. Raises the dividend cap to 700.

**Files.** `engine/company.mjs` (new): price conversion, dividend, bribe, repossession. `engine/roster.mjs`: `price()` asks the rule. `engine/economy.mjs`: refuse gather orders. `engine/rules.mjs`: `revenue` office rule. `engine/sim.mjs`: an owner change helper that fixes squads, queues and the population count. `engine/city.mjs`: bot economy branch. `civs/goldmark/civ.mjs` (new).
**Art and sound.** Suited soldiers with ties need no models. Glass tower can reuse the office art. Cash register on purchase, polite original lines such as "We have acquired you."
**AI.** The bot builds offices to the cap, banks to 2500 Money, then buys one counter army in a burst.
**Test.** `tools/company_test.mjs` (new): price table, dividend cap, a bribed squad keeps its members, population moves between seats, and no stock goes negative.
**First slice.** Money-only prices, dividend and offices. Add bribes second.
**Risks.** Snowballing. The dividend cap and the public "Goldmark is rich" warning at 5000 Money keep it visible.

## The Rustyard Republic

*Rank 91 of 153. Fun 9 of 10. Size L, about a week. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `rustyard-republic`.*

**What the player gets.** When a Rustyard player is in the match, destroyed ground vehicles leave real wrecks. Rustyard crews drag them home or patch them up on the spot. Your lost heavy tank comes back with a shopping trolley welded to the front.
**Why it's fun.** It breaks the rule that dead is dead. The fight after the fight matters: who holds the field? Opponents can deny it by shooting wrecks, burning them or simply winning ground. Losing a big tank push against Rustyard is a disaster you will tell friends about.
**How it works, first numbers.**
- Wreck: from any ground vehicle of any owner. 25% of its maximum HP, lasts 120 s, does not block movement. At most 80 on the map, oldest removed first.
- Revive: a crew within 1.5 tiles works 8 s, or 15 s for a super heavy. Costs 30% of its Steel and Oil. It returns at 50% HP, with 85% damage for good, under Rustyard colors. A revived machine leaves no second wreck.
- Scrap: dragging a wreck to a mining camp, market or headquarters gives 35% of its Steel.
- Bonuses: repairs 25% faster, scouts see wrecks anywhere within 30 tiles, tanks cost 10% less.
- Weakness: new vehicles have 10% less health, tier research costs 30% more, planes have 15% less health.

| Unit | From | HP | Speed | Range | Damage / delay | Cost | Train |
|---|---|---|---|---|---|---|---|
| Wrecker Crew squad of 3 | engineer | 78 | 2.8 | 3 | 4.6 / 9, revives | [190,0,10,0,10] | 13 s |
| Magnet Crane | recovery | 300 | 1.6 | 5 | drags 2 wrecks; slows 1 enemy vehicle by 35% | [0,0,170,70] | 14 s |
| Frankentank | heavyTank | 700, +60 per wreck fed, max 5 | 1.0 | 7.1 | 95 / 24, +6 per wreck | [0,0,230,100] | 18 s |

- Landmark, the Crusher: size 4, 7500 HP, [0,200,260,0,0], 110 s. Turns a wreck into 60% of its Steel. Every fifth wreck makes a free light tank.

**Files.** `engine/wrecks.mjs` (new): a separate `world.wrecks` list. Do not use `World.add` with owner -1, because neutral objects block the ground there. `engine/sim.mjs`: create wrecks in the dead object filter beside `results.loss`. `engine/save.mjs`, `engine/clone.mjs`: confirm the new list survives. `engine/bridge.mjs`: send only wrecks in sight. `engine/recon.mjs`: wreck sight. `outlines.gd`, `visuals.gd`: draw and select. `civs/rustyard/civ.mjs` (new).
**Art and sound.** A wreck is the normal model tilted, darkened and smoking. Revived machines get three bolt-on scrap pieces and one missing wheel cover. Sound: engine cough, hammer, cheer.
**AI.** The Rustyard bot sends two crews 12 tiles behind each attack. Other bots fire at wrecks when a crew is within 6 tiles.
**Test.** `tools/wrecks_test.mjs` (new): no list exists without the civ, lifetime, cap, revive price, ownership and population refusal at the cap. On screen: 80 wrecks at normal zoom.
**First slice.** Wrecks plus the Wrecker Crew revive.
**Risks.** Snowballing after one big win. The 120 s life, the damage loss and the population cap limit it.

## The Sky Corsairs

*Rank 146 of 153. Fun 8 of 10. Size XL, more than a week. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `sky-corsairs`.*

**What the player gets.** Your headquarters is a patched airship called the Merry Overdraft. It drifts over forests, rivers and walls, drops crews on ropes and steals what other people gathered. You have almost no town to attack.
**Why it's fun.** It breaks the rule that a headquarters sits on the ground, and the rule that you make your own goods. Rivals must guard trucks, barns and pumps, and build real anti-air early. The pirate must pick targets without flying into a battery.
**How it works, first numbers.**
- Flagship: 7000 HP, speed 0.9, range 7, 30 damage, delay 12, hits ground and air. Trains workers and crews. It gets 50% less damage from rifles. SAM launchers and anti-air guns do full damage.
- It repairs 20 HP a second only when anchored. Anchoring takes 6 s and lowers it, so ground units can hit it.
- Plunder: damage to an enemy drop-off, market or refinery steals 1 unit of goods per 12 HP removed, at most 400 a minute per victim. Killing a trade truck or container vessel takes 80% of its load value.
- Bonuses: airships need no fuel or airfield, infantry +10% speed, market sales +10%.
- Weakness: workers carry 30% less, no Fortress or tank factory, housing holds 25% fewer.
- Losing the flagship does not end you if a finished Corsair Cove stands. A new one costs [0,500,400,150,600] and takes 120 s.

| Unit | From | HP | Speed | Range | Damage / delay | Cost | Train |
|---|---|---|---|---|---|---|---|
| Rope Boarder squad of 6 | special | 88 | 3.0 | 1.0 | 10 / 8, captures trucks in 4 s | [360,0,0,0,40] | 20 s |
| Sloop, small airship | apache | 260 | 3.0 | 6.5 | 26 / 11, no planes | [0,90,70,40] | 12 s |
| Broadside Barge | arty | 520 | 1.6 | 9 | 40 / 30, splash 2.5, flies | [0,140,210,110] | 20 s |

- Landmark, Corsair Cove: size 4, 8000 HP, [0,350,120,0,0], 110 s. Trains airships. Stolen goods count 15% more.

**Files.** `engine/flagship.mjs` (new). `engine/sim.mjs`: player start, `seated`, `settleDefeats`, and unit queues, which the carrier already uses in `stepUnit`. `engine/dispatch.mjs`: plunder inside `damage`. `engine/airfields.mjs`: airships count like rotor craft, never fixed wing. `engine/trade.mjs`: cargo capture. `engine/warfare.mjs`, `engine/city.mjs`: bots treat the flagship as a base. `civs/sky-corsairs/civ.mjs` (new).
**Art and sound.** Three balloon hulls sharing one kit, patched in the team color. Creaking rope loop, accordion sting on a theft. Original lines: "Finders, keepers, flyers!"
**AI.** The bot circles the edge, raids the least defended drop-off every 90 s, and retreats to anchor under 45% HP.
**Test.** `tools/flagship_test.mjs` (new): defeat rules, plunder cap, no negative stock, truck capture changes owner, and every starting nation has one 1970s answer (mobile anti-air gun). On screen: shadow and height above roofs.
**First slice.** Flagship that moves, trains and anchors, plus plunder.
**Risks.** Early rush over walls. The flagship gun is off for the first 180 s.

## Unit Zero

*Rank 131 of 153. Fun 8 of 10. Size L, about a week. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `unit-zero`.*

**What the player gets.** A robot nation that builds one machine, the Frame. A Frame can turn into six roles at any time. There is no food, no housing and no training of counters. There is only one question: what are you right now?
**Why it's fun.** It breaks the rule that you must train the right counter in advance. The fight becomes a game of feints. Frames are helpless while changing, so a rival who baits a change and then strikes wins big. Cutting the signal from the Core also works.
**How it works, first numbers.**
- Frame: 260 HP, population 3, [0,0,110,40], 11 s at the Assembler. Changing takes 5 s, cooldown 20 s. It cannot fire while changing and takes 25% more damage.
- Health share carries over between roles.

| Role | HP | Speed | Range | Damage / delay | Note |
|---|---|---|---|---|---|
| Worker | 260 | 2.0 | 0 | 3 / 12 | builds, gathers, carries 20 |
| Gunner | 260 | 2.3 | 5.3 | 8 / 4 | strong against infantry |
| Lance | 300 | 1.7 | 7.5 | 66 / 21 | strong against armor |
| Skyward | 240 | 2.0 | 10 | 34 / 16 | air only |
| Siege | 230 | 1.1 | 14 | 36 / 30, splash 3 | needs 2000s |
| Wall | 900 | 0 | 0 | none | blocks like a wall, size 1 |

- Population: 20 at start, then +12 for each Relay. Relay: size 2, 1800 HP, [0,0,60,10], 24 s.
- Signal: Frames more than 30 tiles from a Relay, Core or Carrier Mast act at 70% speed and damage.
- Losing the Core freezes every Frame for 6 s, then the signal penalty stays until it is rebuilt.
- Weakness: no healing by hospitals. Electric disruption from battlefield powers lasts twice as long.
- Unique units: the Frame, the Carrier Mast (from mobile radar, 180 HP, speed 2.2, [0,0,90,60], a moving signal of 18 tiles) and Prime (limit 1, 1100 HP, population 8, [0,0,420,200,200], 36 s), which changes role in 2 s.
- Landmark, the Core: replaces the headquarters, same 9500 HP.

**Files.** `engine/frames.mjs` (new): role table, change, signal. `engine/doctrine.mjs`: `spec` is cached by civ and kind, so make each role its own kind and swap `u.k` in one helper. `engine/sim.mjs`: swap updates radius, maximum HP, squad state and indexes. `engine/rules.mjs`: starts at tier by era. `engine/forces.mjs`: role mix. `command_card.gd`: six role buttons. `civs/unit-zero/civ.mjs` (new).
**Art and sound.** One body with six toolkits, which is cheap to model. Short folding motion and a rising chirp. Flat, funny original lines: "I am now a wall."
**AI.** Every 10 s the bot counts visible enemy armor, infantry and aircraft and changes at most 30% of its Frames, never under fire.
**Test.** `tools/frames_test.mjs` (new): all 30 role changes keep the health share, no population drift, a Wall blocks paths and frees them again. On screen: roles readable at far zoom.
**First slice.** Worker, Gunner and Lance, with no signal rule.
**Risks.** Perfect counters in skilled hands. Tune the cooldown first.

## Greenwrath

*Rank 120 of 153. Fun 8 of 10. Size L, about a week. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `greenwrath`.*

**What the player gets.** The plants have had enough. You have no workers. You plant seeds, and they become buildings, walls and soldiers. Your town creeps across the map unless someone mows it.
**Why it's fun.** It breaks the rule that workers build everything. Early on you look harmless. Later you are a jungle. Rivals get a clear job: scout, burn and trim. Flamethrowers finally have their favorite enemy.
**How it works, first numbers.**
- Growth: green ground spreads from finished plants, 1 tile every 6 s, up to 9 tiles. Seeds need green ground. Plants grow with no builder, at the speed of two workers.
- Roots: a Root Node within 6 tiles of trees, berries or Steel gathers 2.2 units a second with no walking. Oil still needs a pump and refinery.
- Seeds cost normal building prices, paid up front. At most 6 may grow at the same time.
- On green ground your units heal 2 HP a second and enemy infantry moves 15% slower. Roads stop the spread.
- Bonuses: houses cost 25% less, walls regrow 20 HP a second, units in forest are hidden past 5 tiles.
- Weakness: flame weapons and bombs do 75% more to plants. Green ground burns off for 60 s. No planes and no silo.

| Unit | From | HP | Speed | Range | Damage / delay | Cost | Train |
|---|---|---|---|---|---|---|---|
| Thornling squad of 15 | rifle | 62 | 2.8 | 3.6 | 5.6 / 10 | [200,60] | 16 s |
| Old Stumpy | heavyTank, crosses forest | 820 | 1.0 | 1.2 | 105 / 24, splash 1.5 | [120,260,60] | 20 s |
| Pollen Puffer | mortar, squad of 2 | 58 | 2.3 | 11 | 12 / 30, splash 2.5; targets lose 25% range for 5 s | [140,40] | 12 s |

- Landmark, the Grandmother Tree: size 5, 9000 HP, [0,600,100,0,0], 140 s. Green ground reaches 18 tiles from her. Once every 180 s all growing seeds within 18 tiles finish at once.

**Files.** `engine/growth.mjs` (new): a byte grid of green ground and root income. `engine/construction.mjs`: growth without builders. `engine/economy.mjs`: root gathering from real node stock. `engine/operations.mjs`, `engine/dispatch.mjs`: fire burns the grid. `engine/city.mjs`: a seed planner in place of worker jobs. `engine/bridge.mjs`: send grid changes only in sight. `terrain.gd`, `nature.gd`: draw moss. `civs/greenwrath/civ.mjs` (new).
**Art and sound.** Growth can reuse staged construction with a scale rise. A moss texture is blended into terrain. Leafy original grumbles: "Keep off. I mean it."
**AI.** The bot plants toward the nearest deposit, then toward the enemy. Enemy bots add two flamethrower squads once 250 green tiles are in sight.
**Test.** `tools/growth_test.mjs` (new): exact spread over 600 ticks, roads stop it, node stock falls by the amount earned, fire clears cells, and a 300-tile garden costs under 0.3 ms a tick.
**First slice.** Seeds on a fixed 9 tile circle and root income, with no spreading.
**Risks.** Grid traffic online. Send changed cells in batches of 10 ticks.

## The Golden Acres Retirement Republic

*Rank 103 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `golden-acres`.*

**What the player gets.** A tiny nation of retired heroes. You get 120 population while everyone else gets 500. Each fighter is slow, grumpy and terrifying. When one is beaten, they go home for a nap and come back.
**Why it's fun.** It breaks the rule that armies grow to 500. You care about every single person, and they have names. Opponents win by spreading out. Golden Acres cannot be in three places at once.
**How it works, first numbers.**
- Population cap 120. Workers use 1 each. Units train alone, not in squads.
- All soldiers: 3.6 times health, 2.6 times damage, 25% slower, +15% range. Infantry cost is 3.2 times the price of one squad member.
- Nap: a soldier who falls leaves the field and returns at a hospital after 75 s, free, with full health. Without a finished hospital they are gone for good. Each person naps at most 3 times.
- Pension: +6 Money a minute for each soldier older than 5 minutes in this match.
- Early to bed: every 6 minutes all units move 20% slower for 30 s. A clock warns both sides 20 s before.
- Weakness: vehicles take double boarding time, and nuclear silo time is doubled because nobody can find the key.

| Unit | From | HP | Speed | Range | Damage / delay | Cost | Train |
|---|---|---|---|---|---|---|---|
| Mobility Scooter Lancer | humvee | 420 | 2.9 | 1.0 | 70 / 15 on a charge, 30 after | [60,0,70,20] | 11 s |
| The Knitting Circle | medic, limit 3 | 260 | 1.9 | 6 | heals 9 HP/s; ties one vehicle for 3 s every 20 s | [180,0,0,0,40] | 14 s |
| The Colonel's Sofa | heavyTank | 1150 | 0.8 | 7.5 | 140 / 24 | [0,0,420,180] | 24 s |

- Landmark, the Bingo Hall: size 4, 7000 HP, [0,260,120,0,100], 100 s. Every 120 s it calls a number. The owner picks one of three rewards: 250 of one resource, 20% faster movement for 30 s, or one nap refunded.

**Files.** `engine/retirement.mjs` (new): nap list, pension, bedtime, bingo. `engine/sim.mjs`: player cap beside `p.cap`, the squad size override, and the nap in the dead object filter. `engine/squad_production.mjs`, `engine/squad_replenishment.mjs`: skip squads for this civ. `engine/commander.mjs`: `ceiling` uses the player's own cap. `engine/results.mjs`: count naps apart from losses. `hud_owned_rows.gd`: names and nap timers. `civs/golden-acres/civ.mjs` (new).
**Art and sound.** All people come from figure options: cardigans, white beards, glasses. One armchair tank. Original lines: "Back in my day we flanked on foot." "Is this thing loaded?"
**AI.** The bot keeps one main army plus a hospital near the front, and never splits below 40 population.
**Test.** `tools/retirement_test.mjs` (new): cap 120, nap return and count, no nap without a hospital, pension totals, and a saved nap resumes. Bots against three built-in nations should win 40% to 60% of 30 matches.
**First slice.** The cap, the stat changes and the nap. No bingo.
**Risks.** Area damage and tank trampling. Test heavy tanks running over a 263 HP rifleman.

## The Do-Over Dominion

*Rank 127 of 153. Fun 8 of 10. Size L, about a week. Needs: [Civ rulebook: packs with new units, buildings and rules](02-wild-civs.md#civ-rulebook-packs-with-new-units-buildings-and-rules). Short name: `do-over-dominion`.*

**What the player gets.** A nation of clockmakers who refuse to accept results. Press Do Over on a circle of ground, and your units there return to where they stood 10 seconds ago, with the health they had. The fallen stand up again.
**Why it's fun.** It breaks the rule that a mistake is final. You can walk into the trap, see it, and take it back. Rivals learn to fake: retreat to draw out the rewind, then attack for real while the clock recharges.
**How it works, first numbers.**
- Do Over: radius 8, returns units to their state 10 s ago. Costs 150 Money plus 8 for each unit brought back from death. Cooldown 120 s. The ground glows for 1.5 s first, so the enemy can react.
- It restores place and health only. Goods, ammunition timers, research and buildings never rewind. Units younger than 10 s are ignored. Enemy losses stay.
- Each unit can return from death once. Returned squads keep their group.
- If the old spot is blocked, the unit appears at the nearest free cell within 4 tiles, or stays put.
- Bonuses: research 20% faster, buildings refund 75% when you cancel or delete them within 60 s, reload 5% faster.
- Weakness: infantry and vehicles have 12% less health, Money from building tax is 10% lower, no super heavy weapons.

| Unit | From | HP | Speed | Range | Damage / delay | Cost | Train |
|---|---|---|---|---|---|---|---|
| Second Hand squad of 6 | special | 96 | 3.2 | 4.6 | 8 / 8; one 5 s self rewind each 60 s | [420,0,24,0,60] | 24 s |
| Pendulum Tank | tank | 340 | 1.7 | 6.7 | 50, then 75, then 100, repeats / 19 | [0,0,150,70] | 14 s |
| Yesterday's Courier | scout, one rider | 70 | 4.0 | 0 | shows enemies where they were 15 s ago, 20 tiles | [60,0,0,0,20] | 6 s |

- Landmark, the Grand Clock: size 4, 7500 HP, [0,240,260,0,200], 120 s. Cuts the cooldown to 80 s. If destroyed, no Do Over for 120 s.

**Files.** `engine/rewind.mjs` (new): each second store id, place and health for this civ's units, ring of 11. `engine/sim.mjs`: `command` gets `doOver`; the dead object filter hands fallen units to the ring before the id is deleted. `engine/save.mjs`, `engine/clone.mjs`: ring is plain data. `engine/results.mjs`: reverse the loss count. `engine/battle_powers.mjs`: points the enemy already earned stay earned. `magic_vfx.gd`, `command_card.gd`: circle and timer. `civs/do-over/civ.mjs` (new).
**Art and sound.** Ghost trails from old to new place, using existing models faded. Reversed bell, fast ticking. Original line: "That did not happen."
**AI.** The bot fires when at least 12 units in one circle died or lost half their health in the last 8 s, and the enemy there is not already 3 times stronger.
**Test.** `tools/rewind_test.mjs` (new): exact place and health, one return each, blocked cell fallback, population may not pass the cap, save inside the 1.5 s glow, and two peers match after 20 rewinds.
**First slice.** Rewind living units only. Add return from death second.
**Risks.** Memory and save size: 500 units times 11 entries is small, but store numbers only, never whole units.
