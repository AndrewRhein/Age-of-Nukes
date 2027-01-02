# 15. Espionage, intelligence, propaganda and national power trees

Shared notes for every idea here.

- The game already has the powers Satellite recon, Smoke screen, EMP and Propaganda (villager riots) in `engine/operations.mjs`. Nothing below repeats them.
- `byCiv` in `engine/battle_powers.mjs` exists but is empty. Every nation has the same book today.
- Secrets live in two places. The simulation knows the truth on every machine. `engine/bridge.mjs` decides what each seat is shown, row by row. Any disguise or lie must be applied there and in what computer players see (`engine/intel.mjs` and `engine/recon.mjs`), or the AI will cheat.
- Every rule change needs a new protocol number in `engine/bridge.mjs`, a place in its state hash, and a round trip through `engine/save.mjs` and `engine/clone.mjs`.
- Ten ticks are one second. Costs are [Food, Timber, Steel, Oil, Money].

## The Field Agent

*Rank 79 of 153. Fun 8 of 10. Size L, about a week. Needs: dog, gate. Short name: `field-agent`.*

**What the player gets.** A single spy trained at the Military academy. Press Disguise while looking at an enemy unit and the spy looks like that unit to everyone hostile. The spy can walk through enemy gates, enter a building and choose one job: peek, jam or blow the fuse box.

**Why it's fun.** Every odd worker walking alone becomes a suspect. The attacker sweats through a slow walk across an enemy city. The defender gets a real use for scout dogs, which now sniff spies out.

**How it works, first numbers.**

| Item | Value |
| --- | --- |
| Cost | [120,0,0,0,220], 20 s, 2 population, limit 2, from the 2000s |
| Body | HP 60, speed 2.7, sight 14, pistol range 3, damage 6 |
| Disguise | 4 s standing still, needs a visible enemy foot unit within 12 tiles |
| Peek | 6 s inside, then shows that building's queue and sight for 60 s |
| Jam | 8 s inside, production stops for 25 s |
| Fuse box | 12 s inside, 35% of maximum HP, never the last 10%, spy is revealed |
| Dog | reveals any spy within 4 tiles |
| Towers | a guard tower reveals a spy who stays within 3 tiles for 8 s |

- Firing, running a fuse box or being hit drops the disguise for 10 s.
- Headquarters, town centers, wonders and silos can be peeked at only.

**Files.**
- `engine/espionage.mjs` (new): disguise, entry, jobs, discovery, and `seenAs(w,u,seat)`.
- `engine/roster.mjs`: unit `agent`, added to the academy list.
- `engine/sim.mjs`: `can()` refuses disguised targets, the gate check near line 1415 accepts them, the step calls espionage.
- `engine/bridge.mjs`: send the false kind, owner, HP and maximum HP to hostile seats. Hide the click target too.
- `engine/intel.mjs`: remember the false kind.
- `command_card.gd`, `hotkeys.gd`: Disguise and the three jobs.

**Art and sound.** Reuse the special forces figure in a long coat tint. The owner sees a small mask icon overhead. One zip sound for disguise, one electrical pop for the fuse box.

**AI.** Hard computer players send one agent after minute 12 to the nearest known factory. When an agent hits an AI, it trains two dogs and patrols them around its factories.

**Test.** `tools/espionage_test.mjs` (new) asserts that a hostile seat's row shows the false owner, towers hold fire, a dog at 4 tiles reveals, jobs take exact ticks, and a save in mid job continues identically. On screen, check both seats of one match side by side.

**First slice.** Disguise as a worker, Jam, and dogs that reveal. Nothing else.

**Risks.** Leaks are the main trap. HP, selection names, team color, sounds and the population count can all give the spy away. Route all of them through `seenAs`.

## Turned Agents and False Reports

*Rank 104 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [The Field Agent](15-espionage-powers.md#the-field-agent). Short name: `turned-agent`.*

**What the player gets.** A spy caught by your dog is arrested, not killed. You choose: jail, ransom or turn. A turned agent keeps working for the other side as far as they can tell, but every report they send home is one you wrote.

**Why it's fun.** You can tell your rival you have no anti-air, then meet their bombers with ten launchers. The spy's owner must ask if good news is too good. It is the best story a team will tell after the match.

**How it works, first numbers.**
- Arrest: a dog reveals the spy, then any friendly infantry within 2 tiles for 3 s makes the arrest.
- Jail: the spy is removed. You gain 150 Money.
- Ransom: the owner gets a 20 s offer, 300 Money to take the spy home. No answer means jail.
- Turn: 200 Money and 30 s in your Barracks. The owner sees "Lost contact" for 30 s, then "Back in place".
- Pick one lie, and change it every 60 s if you like:

| Lie | What the spy's owner sees |
| --- | --- |
| Asleep | Empty queues in every building peeked at |
| Massing east or west | Eight ghost tanks on the chosen side of your base |
| Going naval | Four ships queued at the nearest naval yard |
| Broke | A report card with one fifth of your real stock |

- Loyalty test: the owner can recall the agent for 60 Money. The walk home takes at least 25 s. A turned agent refuses, which reveals the lie.
- A turned agent lasts 240 s at most, then vanishes with the message "Contact gone for good".

**Files.**
- `engine/espionage.mjs` (new, from field-agent): arrest, prisoner record, lies.
- `engine/bridge.mjs`: build the peek report from the lie for that one seat. Ghost rows need their own id range so a click never targets a live unit.
- `engine/save.mjs`, `engine/clone.mjs`: confirm the prisoner record round trips.
- `field_desk.gd`: a small Intelligence page with prisoners and the lie menu.
- `engine/results.mjs`: count agents caught and lies believed.

**Art and sound.** No new models. A paper file card, a rubber stamp sound, and a short radio hiss on each report.

**AI.** An AI turns the agent if it has 600 Money, and picks Asleep while its army is strong. An AI that owns the spy trusts reports for 90 s and runs the loyalty test if what its scouts see disagrees.

**Test.** `tools/turned_agent_test.mjs` (new) asserts that both machines hash the same, the owner's packet holds only the lie, and the match results page tells the truth afterwards.

**First slice.** Arrest, jail or turn, with only the Asleep lie.

**Risks.** Teammates share sight, so the lie must reach the whole side. Watch mode must show the truth with a clear label.

## The Inflatable Army

*Rank 5 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: nothing else. Short name: `inflatable-army`.*

**What the player gets.** Three blow-up fakes from the Vehicle factory: main battle tank, artillery and SAM launcher. Enemies see the real thing with a full health bar. The first hit makes it sag, whistle and fly off sideways.

**Why it's fun.** Ten fake tanks on the left make the real push on the right work. Every scout now has to get close. The reveal is funny for both sides.

**How it works, first numbers.**

| Fake | Cost | HP | Looks like |
| --- | --- | --- | --- |
| Rubber tank | [0,15,0,0,20] | 25 | Main battle tank |
| Rubber gun | [0,20,0,0,30] | 25 | Self-propelled artillery |
| Rubber launcher | [0,20,0,0,30] | 25 | Mobile SAM launcher |

- A real tank costs 126 Steel and 60 Oil with HP 370, so a fake is about one fifth of the price.
- 5 s to make, 0 population, limit 12 a player, from the 2000s.
- Two hidden crew drag it at speed 1.0. Every real tank except the super heavies is faster, so a fast column is always real.
- Every 4 s a fake near an enemy flashes its barrel. No damage.
- Foot scouts, dogs and recon drones within 5 tiles see the truth. So does anyone once it is hit.
- Splash from a popped fake: none. Damage done to fakes gives no battlefield power points.

**Files.**
- `engine/roster.mjs`: three kinds with `fake:'tank'` and so on.
- `engine/decoys.mjs` (new): who sees through it, and the flash timer.
- `engine/dispatch.mjs`: no damage credit for `fake`. Do not use the existing `transient` flag, because the AI ignores those.
- `engine/bridge.mjs`: false kind and false HP per seat.
- `engine/intel.mjs`: store the false kind until the AI sees through it.
- `engine/results.mjs`: "Shots wasted on rubber".
- `motion.gd`, `field_sound.gd`: the deflate flight and the whistle.

**Art and sound.** Use the real models with a slightly shiny, wrinkled tint that only the owner sees. The deflated skin is one flat mesh. One long raspberry whistle, in three pitches.

**AI.** An AI counts fakes as real in `force()`. Hard AIs build six and leave them on the side they are not attacking from. An AI fooled twice in a match sends a scout before it reacts to a parked group.

**Test.** `tools/decoys_test.mjs` (new) asserts that a hostile packet says tank at 370 HP from 12 tiles and rubber at 4 tiles, that power points stay at zero after popping ten, and that towers will shoot them.

**First slice.** The rubber tank alone, without the barrel flash.

**Risks.** National bonuses change tank HP. Copy the owner's real spec or a Russian fake at 370 gives itself away.

## Defector Radio

*Rank 108 of 153. Fun 7 of 10. Size L, about a week. Needs: nothing else. Short name: `defector-radio`.*

**What the player gets.** A truck with giant speakers. It plays terrible promises at enemy infantry. Soldiers who are hurt or outnumbered slowly lose faith, raise their hands and walk over to you.

**Why it's fun.** It rewards surrounding a squad rather than deleting it. The defender has clear answers: shoot the truck, bring the hero, or pull the wounded back. Hearing your own men leave is a strong moment.

**How it works, first numbers.**

| Item | Value |
| --- | --- |
| Truck | [0,0,110,50,120], 14 s, HP 170, speed 2.2, sight 12, 2 population, limit 2 |
| Reach | 8 tiles, only while parked for 3 s |
| Doubt | a soldier gains 1 a second if below 50% HP, and 1 more if his side is outnumbered two to one within 8 tiles |
| Defects at | 14 doubt. Doubt falls by 2 a second out of reach |
| Cap | 12 converted soldiers alive for each truck |

- Two trucks do not stack on one soldier.
- Infantry only. Heroes, dogs, special forces and anyone within 10 tiles of their own hero are immune.
- A defector walks for 3 s with hands up and cannot be attacked by the side he is joining. His old friends may shoot him.
- He needs free population. With none free, he drops his rifle and leaves the map, and you get 15 Money.
- Converted soldiers join a new squad with a small colored armband.

**Files.**
- `engine/defection.mjs` (new): doubt, walking over, and one safe `transfer(w,u,seat)`. No unit changes owner in the game today, so this function is the real work.
- `engine/roster.mjs`: unit `speakers` in the Vehicle factory.
- `engine/squad_commands.mjs`, `engine/ranks.mjs`: leave the old squad, form the new one.
- `engine/dispatch.mjs`: count as lost for one side, never as a kill.
- `engine/bridge.mjs`, `unit_effect_paint.gd`: doubt pips over the soldier's head, visible to both sides.
- `field_sound.gd`: the broadcast.

**Art and sound.** The mobile radar truck with four speaker horns in place of the dish. Original lines, recorded through a tinny filter: "We have soup. Real soup." "Your commander spells your name wrong." "Bring a friend, get a chair."

**AI.** An AI adds one truck when it faces 30 or more infantry, and parks it behind its front line. An AI under broadcast targets the truck first, or moves its hero into range.

**Test.** `tools/defection_test.mjs` (new) asserts exact tick of conversion, population and squad totals on both sides after a transfer, immunity near a hero, and equal hashes after save and load mid walk.

**First slice.** The truck converts riflemen below half health. No outnumbered rule yet.

**Risks.** Infinite swings. The cap, the HP rule and the immunity near heroes hold it down. Watch China, whose cheap infantry makes it the best victim.

## National War Books, Part One

*Rank 42 of 153. Fun 9 of 10. Size L, about a week. Needs: battle_powers byCiv. Short name: `national-war-books-one`.*

**What the player gets.** The United States, Russia, China, Germany and the United Kingdom each replace Thunderbolt, Bomber wing and Skyfall with three powers of their own. The other five powers on the Battle page and the other pages stay shared. Costs and positions in the tree stay the same.

**Why it's fun.** The late fight against Russia feels different from the late fight against China. You learn what to fear, and you plan around it.

**How it works, first numbers.** Columns are unlock cost and recharge, as in the slots they replace.

| Nation | 10 points, 120 s | 15 points, 210 s | 25 points, 300 s |
| --- | --- | --- | --- |
| United States | **Top cover.** Three temporary fighters circle a point for 30 s, radius 10. They hit aircraft only | **Hot turnaround.** All your landed planes refuel and rearm now. +25% damage for 40 s | **Night wing.** Four bombers drop twelve bombs on a 24 tile lane, 170 damage, radius 3. Anti-air cannot fire until the first bomb lands |
| Russia | **Answering guns.** Every enemy gun that fired in the last 10 s within 16 tiles takes one 150 damage shell, six at most | **Deep winter.** Radius 9 for 20 s. Enemies move 30% slower and reload 20% slower | **Wall of fire.** 24 shells roll along 18 tiles in 5 s, 120 damage, radius 2.5 |
| China | **Great works.** Builders within 10 tiles work at two and a half times speed for 30 s | **Volunteers.** One free rifle squad of 15 at each of up to two barracks. Needs the population | **Thousand drums.** All your infantry gain 25% speed and take 30% less damage for 20 s |
| Germany | **Breach.** Walls and gates within 4 tiles lose 4,000 HP. Your vehicles there gain 30% speed for 12 s | **Night shift.** Your vehicles within 9 tiles below 35% HP return to 70% | **Steel wedge.** Up to 12 vehicles within 8 tiles deal 40% more and take 40% less for 18 s |
| United Kingdom | **Open mail.** See every rival production queue for 45 s | **Convoy rush.** Truck and ship trade pays double for 45 s | **Big guns offshore.** 14 shells over 7 s, 130 damage, radius 2.5, 20 tiles wide. Shown 3 s before |

**Files.**
- `engine/battle_powers.mjs`: fill `byCiv` by nation name, not by a fixed number. Keep the keys `bolt`, `raid` and `tempest` and add an `act` field. This keeps the tree layout, the AI unlock order and old saves working.
- `engine/national_powers.mjs` (new): the fifteen effects.
- `battle_book.gd`: read names and text from the packet, which already carries `powers`.
- `battle_flights.gd`, `operation_vfx.gd`, `magic_icons.gd`: visuals chosen by `act`.
- `docs/battle-power-progression.md`: the new table.

**Art and sound.** Fifteen icons. Start with existing bomber, shell, glow and frost effects in new colors.

**AI.** Each `act` needs a short "good moment" rule in `bot()`. Example: Breach when an attack group is within 8 tiles of a wall. Without this, the AI treats all three as plain attacks.

**Test.** `tools/national_powers_test.mjs` (new) casts each of the fifteen, checks the exact effect, the expiry tick, God mode damage accounting and a save in mid effect. Extend `tools/balance_test.mjs` with mirrored AI matches.

**First slice.** Russia against the United States only.

**Risks.** A healing or economy power in a damage slot can leave a nation with no finisher. Watch China and Germany first.

## National War Books, Part Two

*Rank 123 of 153. Fun 8 of 10. Size L, about a week. Needs: [National War Books, Part One](15-espionage-powers.md#national-war-books-part-one). Short name: `national-war-books-two`.*

**What the player gets.** The remaining four built-in nations get their three powers each. They bend rules more than the first five: armies that jump, workers who pick up rifles, a strait that closes, and a machine with legs.

**Why it's fun.** These are the ones players will shout about. Each has a clear warning and a clear answer.

**How it works, first numbers.** Same costs and recharge times as part one.

| Nation | 10 points, 120 s | 15 points, 210 s | 25 points, 300 s |
| --- | --- | --- | --- |
| France | **One eye.** Units within 10 tiles gain 6 sight and 1 range for 25 s | **Rapid landing.** Up to 12 infantry population fly to visible ground within 40 tiles. 6 s delay, smoke marks the spot | **Marked men.** The ten costliest enemies within 12 tiles are marked. After 4 s each takes 320 damage unless it has moved 5 tiles |
| Israel | **Closed sky.** Two of every three shells, rockets, drones and bombs entering radius 10 vanish for 20 s | **Call up.** Up to 15 workers within 10 tiles become riflemen for 60 s, then return to work | **Single stone.** One visible building loses 60% of its maximum HP. Never destroys it alone |
| Iran | **Night garden.** Eight hidden land mines on an 8 tile line, 180 damage each, gone after 180 s | **Swarm.** Ten drones of 60 HP fly in from your edge of the map, 110 damage each, and can be shot down | **Close the strait.** Enemy trade and oil delivery within 20 tiles stops for 45 s. Ships there move at half speed |
| Japan | **Perfect timing.** One production building works at three times speed for 30 s | **Divine wind.** Your ships and planes gain 30% speed for 30 s. Ships gain 2 range | **Iron guardian.** A walking machine arrives for 60 s. 4,000 HP, 180 damage, range 7, one shot every 2 s, speed 1.4 |

- Closed sky counts shots one, two, pass. No dice, so both machines agree.
- Nuclear missiles ignore Closed sky.
- The guardian takes double damage from rockets and cannot enter water.

**Files.**
- `engine/national_powers.mjs` (new, from part one): twelve more effects.
- `engine/ballistics.mjs`: the shot counter for Closed sky, checked in `land`.
- `engine/trade.mjs`, `engine/oil.mjs`: the pause for Close the strait.
- `engine/roster.mjs`: hidden kinds `guardian` and `landMine`, never trainable.
- `engine/mines.mjs`: reuse the sea mine visibility rule on land.
- `engine/bridge.mjs`: hide mines from rivals.
- `battle_flights.gd`, `motion.gd`, `model_table.gd`: landing planes, drones and the guardian's walk.

**Art and sound.** One new hero model: an original guardian, all rivets and shoulder lamps, about as tall as a guard tower. Each footstep shakes the camera within 15 tiles. The rest can reuse current parts.

**AI.** Call up when the home city is under attack. Close the strait when a rival has four or more traders. Rapid landing beside an undefended barn.

**Test.** `tools/national_powers_two_test.mjs` (new) asserts that workers return with their old jobs, landed troops never appear in walls or water, two of three shells vanish, and a guardian leaves on tick 600.

**First slice.** Japan's guardian and Israel's Closed sky.

**Risks.** Rapid landing into a base is the strongest raid in the game. Bar it within 8 tiles of an enemy headquarters. A temporary rifleman who dies must count as one lost worker, not two.

## Overhead Pass

*Rank 116 of 153. Fun 6 of 10. Size M, 1 to 3 days. Needs: radar station. Short name: `overhead-pass`.*

**What the player gets.** A Modern Day launch from the Radar station. Your satellite crosses the map every 150 s and lights up a strip 14 tiles wide. You steer the next strip. Rivals get a warning and try to hide.

**Why it's fun.** The instant recon power answers one question. This one sets a rhythm. Before each pass, both sides freeze, scatter or show off. It is a shared moment, and the smart player plans the attack for just after it.

**How it works, first numbers.**
- Launch: [0,0,900,400,1500], 60 s, one alive for each player. Needs a completed Radar station.
- The pass takes 20 s from edge to edge. Each tile stays lit for about 3 s.
- Aim: horizontal, vertical or either diagonal, plus where the strip crosses. Locked 15 s before the pass.
- Warning: at 15 s all rivals see the strip on their minimap and hear three soft beeps.
- Under nets: a land unit that has stood still for 5 s within 2 tiles of trees or its own building shows only as a gray question mark, with no type or owner.
- Anything moving shows in full, and so does every building.
- Shoot it down: a SAM battery can buy High shot for [0,0,250,100,600], 30 s. It blinds the satellite for 300 s during its next pass over that battery's side of the map.

**Files.**
- `engine/satellites.mjs` (new): orbit, aim, warning, blinding.
- `engine/recon.mjs`: `observe` lights the moving strip for the owner's side.
- `engine/bridge.mjs`: gray contacts as rows with no kind or owner.
- `engine/intel.mjs`: store gray contacts as "some unit", worth half a tank.
- `engine/roster.mjs`: launch and High shot as studies on `lab` and `samSite`.
- `main.gd`: minimap strip, countdown and aim control.

**Art and sound.** Reuse the satellite already drawn in `operation_vfx.gd`. Add a thin moving shadow line on the ground and a soft beep.

**AI.** An AI aims at the rival base it has gone longest without seeing. When warned, a hard AI halts half of its army beside trees if it is not in a fight.

**Test.** `tools/satellites_test.mjs` (new) asserts the exact lit columns at given ticks, that a still unit under nets sends no kind in the packet, that the sweep matches on small and Colossal maps, and that a save in mid pass continues.

**First slice.** Horizontal and vertical passes with a warning. No High shot, no nets.

**Risks.** Twelve players could fill the sky. Cache the lit tiles once per side per tick, and offset launches so passes do not stack.

## Codebreakers

*Rank 50 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: radar station, radar. Short name: `codebreakers`.*

**What the player gets.** The mobile radar gains a Listen mode. While it listens near enemy buildings, a code bar fills. Once cracked, you see arrows for that rival's large army orders, until they change their code.

**Why it's fun.** Reading a real order feels like cheating, but fair. The victim can change codes, go silent, or send a fake order on purpose to walk you into a trap. That last one is where the legends come from.

**How it works, first numbers.**
- Listen: mobile radar ([0,0,102,72], HP 126) parks and loses its sight bonus, from 26 down to 8 tiles.
- It hears any headquarters, town center, barracks or radar station of a rival within 24 tiles.
- The code needs 90 points. One radar gives 1 a second. A second gives half. More give nothing.
- Cracked: any order to 20 population or more shows as a red arrow from start to goal for 6 s. You get direction and size, never unit types.
- Traffic gauge: each player has one. It rises with orders. Above 40 orders a minute, rivals listen 50% faster.
- Change codes: 250 Money at the Radar station, 20 s. All cracks against you reset to zero. Can be used every 120 s.
- Radio silence: a button for one group. Its orders cannot be read for 60 s, but it moves 15% slower.
- The victim is told "Our code may be broken" 30 s after a crack, not at once.

**Files.**
- `engine/codebreaking.mjs` (new): code points, traffic count, cracked orders.
- `engine/sim.mjs`: report group move and attack orders to it at the command entry point.
- `engine/bridge.mjs`: arrows go only to the side that cracked the code.
- `engine/roster.mjs`: text for `radar`, and the code change study on `lab`.
- `main.gd`: arrows on the ground and the minimap.
- `command_card.gd`: Listen, Change codes, Radio silence.

**Art and sound.** The radar model stays as it is, with a slow sweep light. Sound is numbers read in a flat voice, then a click when the code breaks.

**AI.** AI orders pass through the same function, so a human can read them. An AI changes codes at the 30 s message if it holds 1,000 Money. A hard AI that reads an arrow toward its base moves its reserve there.

**Test.** `tools/codebreaking_test.mjs` (new) asserts the exact crack tick for one and two radars, no arrow under 20 population, silence hides the order, and no arrow data in a third player's packet.

**First slice.** Listen, crack, arrows, and Change codes.

**Risks.** AI players issue many small orders. Count traffic by group order, never by unit, or every AI is an open book.

## Network Raiders

*Rank 150 of 153. Fun 6 of 10. Size L, about a week. Needs: gate, trade. Short name: `network-raiders`.*

**What the player gets.** A Modern Day building, the Network Bureau. It slowly earns Access, which you spend on short, loud tricks against machines. Everything is a game effect with a cartoon feel. Each trick draws a glowing line back to your building.

**Why it's fun.** An open gate at the right second wins a siege. But each trick tells the victim where your bureau is. It trades mischief for exposure.

**How it works, first numbers.**

| Item | Value |
| --- | --- |
| Bureau | [0,140,120,0,600], 56 s, HP 3,900, size 3, limit 2 |
| Access | 1 every 6 s, 20 at most. Two bureaus earn 1 every 4 s |

| Trick | Access | Effect |
| --- | --- | --- |
| Open sesame | 6 | One enemy gate swings open for 10 s, even if locked |
| Wrong turn | 7 | One loaded enemy trade truck sells its next load to your nearest market |
| Ghost blips | 8 | Six false tanks on one rival's minimap for 20 s. They vanish when seen up close |
| Coffee break | 10 | One production building pauses for 15 s |
| Blind spot | 12 | One defense loses its sight and range bonus and fires at half speed for 12 s |

- The trace: a line shows from target to bureau for 6 s, visible to the victim's side, through fog.
- Pull the plug: in the first 3 s the victim may click the target. It ends the trick but shuts that building down for 8 s.
- Firewall: a side with its own bureau makes each trick against it cost 2 more.
- No trick works on headquarters, silos, heroes or nuclear missiles.

**Files.**
- `engine/network.mjs` (new): Access, tricks, traces, firewall.
- `engine/roster.mjs`: the building, in Military, age 2.
- `engine/barriers.mjs`, `engine/sim.mjs`: forced open gates.
- `engine/trade.mjs`: the one load diversion.
- `engine/ballistics.mjs`: the slowed defense.
- `engine/bridge.mjs`: ghosts and traces per seat.
- `command_card.gd`, `hotkeys.gd`, `pictures.gd`: controls and icon.

**Art and sound.** A low concrete block with a roof of mismatched dishes and one lit window, built by `vehicle-models/building-standard/README.md`. Radar station model as a stand-in. Sound: a dial tone that laughs.

**AI.** The AI saves 6 Access for a siege with a gate in the way. It spends on Wrong turn when it sees trucks. A victim AI sends bombers or a raid along the trace if its strength odds are above even.

**Test.** `tools/network_test.mjs` (new) asserts costs, exact durations, that a gate never closes on a unit standing in it, that the diverted load is paid once, and that only the victim's side sees the trace.

**First slice.** The building, Open sesame, Coffee break and the trace.

**Risks.** Being paused is not fun twice in a row. Give each building 45 s of immunity after any trick.

## The Blueprint Heist

*Rank 78 of 153. Fun 8 of 10. Size L, about a week. Needs: special, offered units. Short name: `blueprint-heist`.*

**What the player gets.** Special forces can break into an enemy university, armory or Fortress and come out with a glowing briefcase. Carry it home and you win a prize: three of the victim's own unique units, or a study you lack.

**Why it's fun.** It turns a raid into a chase. The case can be dropped, grabbed back and passed along. Seeing your own super heavy tank roll toward you in the wrong color is a wound that lasts.

**How it works, first numbers.**
- Break in: four special forces within 2 tiles of the building for 12 s. Being hit does not stop it. Falling below four does.
- The victim hears an alarm at 4 s and sees a ring on the building.
- The case: one soldier carries it, at 80% speed. Everyone sees it on the minimap from that moment.
- If the carrier dies, the case lies there for 45 s. Any infantry can pick it up in 1 s. The victim's side destroys it by carrying it to any of its own headquarters.
- It may ride in an APC or transport helicopter, but the marker stays on.
- Home is the thief's headquarters or town center.
- Each building can be robbed once every 300 s. Each thief may win two heists a match.

| Victim | Prize at home |
| --- | --- |
| Germany | Up to three super heavy tanks or super heavy artillery, at normal price, from the Fortress |
| United States or Israel | Up to three heavy bombers, at normal price |
| Iran | Up to six heavy one-way drones |
| Anyone else | The cheapest study they have and you lack, free |
| No study to take | 600 Money |

**Files.**
- `engine/heist.mjs` (new): break in, case, carrier, prize.
- `engine/doctrine.mjs`: `offered` takes only a nation today. Add a check on the player's `loot` with a count left.
- `engine/sim.mjs`: call the heist step, and use the loot count when queuing.
- `engine/transport.mjs`: case stays with its carrier on board.
- `engine/bridge.mjs`: public case marker, and prize units in the command panel.
- `engine/results.mjs`: a timeline event for each heist.
- `main.gd`, `command_card.gd`: marker, Break in button.

**Art and sound.** A steel briefcase chained to a wrist, lit from inside. Alarm bell, then a brushed drum loop while any case is moving near your view. Original tune.

**AI.** AI with six special forces and a known lab tries it once after minute 15. An AI victim sends its fastest free units to the carrier's path home, not to the lab.

**Test.** `tools/heist_test.mjs` (new) asserts alarm and break in ticks, pick up and drop, one prize for each case, the loot count after a canceled queue, and save in mid chase.

**First slice.** University only, with a free study as the prize, and no vehicles.

**Risks.** Stolen units use the victim's base numbers but the thief's bonuses. Check Russia with super heavy tanks, where +15% health stacks. In team games the whole team helps, but only the thief gets the prize.
