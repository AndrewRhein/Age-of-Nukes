# 04 Campaign and scenarios

Shared setting for every idea here. All countries and people are invented.

| Country | Character of the country | Borrowed kit today (scenario `civ` key) |
|---|---|---|
| Republic of Osmera | Rich coast, proud navy, slow parliament | `france` |
| Veldmark | Factory state, heavy guns, short temper | `germany` |
| Karsk Union | Cold mountains, huge army, empty stores | `russia` |
| Talune Isles | Smugglers, ferries, one very good radio station | `japan` |

People: Colonel Ines Varro (player's field commander, dry and tired), Marshal Oskar Drenn (Veldmark, polite and ruthless), President Ludo Pell (Osmera, brave only on television), Dr. Amara Quill (silo scientist who wants out), Uncle Pim (Talune smuggler, sells to everyone).

What blocks a campaign today: scenario V7 triggers only see civilians. Conditions are `start`, `timer`, `stock`, `completedSite`, `objectiveComplete`, `counterCompare`, `civilianRegion`. Effects are `message`, `showCue`, `complete`, `grant`, `victory`, `setCounter`, `addCounter`, `setTriggerEnabled`. Nothing can react to a battle, spawn troops, steer the AI, change an owner or offer a choice. The first idea fixes that and most others lean on it.

## War triggers: scenario format V8

*Rank 113 of 153. Fun 7 of 10. Size L, about a week. Needs: scenario V7. Short name: `war-triggers`.*

**What the player gets.** Missions where things happen. Blow the bridge and the enemy column turns around. Hold the hill and a friendly tank company rolls in. Every map maker gets these tools in the existing editor.

**Why it's fun.** Current scenarios can only watch workers and stockpiles. War triggers let an author answer what the player just did. The decision becomes "which thing do I trigger first", and a clever player can break the enemy plan early.

**How it works, first numbers.** A new trigger document version 5, accepted only inside scenario V8.

| New conditions | Meaning |
|---|---|
| `unitRegion` | Seat has N of a roster unit, role or `any` in a region for H ticks |
| `lost` | Seat has lost at least N of a unit or site type |
| `tagDown`, `tagAlive` | A named placement is destroyed, or still stands |
| `siteHealth` | A tagged building is below a percent of its HP |
| `launched` | Seat has fired a nuclear missile |

| New effects | Meaning |
|---|---|
| `spawn` | Up to 40 population of roster units at a region edge, 200 population per document |
| `aiOrder` | AI seat is told to `attack`, `defend` or `hold` a region for 600 to 6,000 ticks |
| `giveTag` | A tagged object changes owner |
| `reveal` | Region visible to a seat for 50 to 600 ticks |
| `setTeam` | Seat joins team 0 to 6, at most 4 times a match |
| `defeat` | Seat is out |

- Keep 32 triggers and 4 effects each. Raise executed effects from 256 to 384.
- Spawns wait up to 100 ticks for clear ground, then use the nearest legal tile.
- Placements gain an optional `tag` of up to 32 letters, 64 tags per file.
- V7 lets counter triggers only show text, complete goals and switch triggers. V8 lifts that for the new effects, so a counter can cause a spawn.
- The scenario palette lacks `rocket`, `manpad`, `apache`, `drone`, `pipe`, `gate`, `samSite` and `silo`. V8 adds them, because later missions need them.

**Files.** `engine/scenario_triggers.mjs` (version 5 parsing, `advance`, progress checks), `engine/scenario_data.mjs` (VERSION8, tags, `checkScenarioRoom`), `engine/scenario_world.mjs` (install tags), `engine/scenario_lint.mjs` (dead tags, spawn in water), `engine/scenario_compare.mjs` and `engine/scenario_transactions.mjs` (tags), `engine/warfare.mjs` and `engine/commander.mjs` (read `aiOrder`), `engine/save.mjs` check, `engine/bridge.mjs` (new V8 room protocol number), `scenario_trigger_form.gd`, `scenario_triggers_editor.gd`, `scenario_objects.gd`, SCENARIO_FORMAT_V8.md (new).

**Art and sound.** None. Reuse `data/sfx_ready.bin` for reinforcements and `data/sfx_alarm.bin` for defeat warnings.

**AI.** `aiOrder` is a bias on the normal war plan. The AI still retreats from hopeless odds unless the order says `hold`.

**Test.** tools/scenario_v8_war_triggers_test.mjs (new): each condition fires on the exact tick, spawn totals obey the cap, two worlds match after 6,000 ticks, save at tick 3,000 and resume gives the same log, V1 to V7 hashes stay unchanged. On screen: build a three trigger mission in the editor and play it.

**First slice.** `unitRegion`, `tagDown`, `spawn` and `aiOrder`. Those four already carry a good mission.

**Risks.** Progress checks in V7 replay the log from authored effects. Battle facts cannot be replayed from the document, so V8 must store the observed tick and validate bounds. Spawning inside a wall ring would be unfair, so lint it. `setTeam` touches shared vision and belongs in a second slice.

## Crisis cards: choices in the middle of a battle

*Rank 97 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [War triggers: scenario format V8](04-campaign.md#war-triggers-scenario-format-v8). Short name: `crisis-cards`.*

**What the player gets.** A small card slides in while the war goes on. A character asks for a decision and shows two or three buttons with plain costs. The choice changes this mission and sets a flag for later ones.

**Why it's fun.** You decide under fire, with the result printed on the button. Uncle Pim sells you six tanks, but he sold your position too. Ignoring the phone is also an answer, and sometimes the best one.

**How it works, first numbers.**

- New effect `askChoice`: seat, speaker, 160 letters of text, 2 or 3 options of 48 letters each, timeout 200 ticks (20 seconds), one option marked as default.
- Each option sets one counter. Ordinary triggers do the rest, so there is no new branching language.
- At most 6 cards per mission, never two at once, at least 600 ticks apart.
- Sample cards:

| Card | Option A | Option B |
|---|---|---|
| Pim: "Six tanks. No receipts." | Pay 1,200 Money, get 6 main battle tanks | Refuse. Veldmark gets them in 90 seconds |
| Varro: "Refugees on the east bridge." | Keep the bridge 60 seconds, gain 8 workers | Blow it now, stop the armor |
| Quill: "I can slow the silo or come to you." | Enemy silo loses 3 minutes of work | Quill defects, your silo costs 25% less next mission |

- Mouse first. Keys come later as rebindable actions with no default, because Alt+1 to 4 and Ctrl+Alt+1 to 4 already belong to saved city views. No pause in multiplayer. Solo has an optional "slow to half speed while a card is up" setting, off by default.

**Files.** `engine/scenario_triggers.mjs` (effect, pending choice state, default on timeout), `engine/bridge.mjs` (a `choice` order that goes through the lockstep order log like any command), `engine/save.mjs` check for the pending card, `scenario_cues_ui.gd` (card layout next to the banner), `hotkeys.gd` (three optional actions), `scenario_trigger_form.gd` (authoring), `main.gd` (route clicks).

**Art and sound.** Five portraits. Start with unused faces already in `art/hero_portraits.webp` and replace them later. Phone ring: a new synthesized tone, `data/sfx_ping.bin` until then.

**AI.** AI seats answer with the default option after 30 ticks. Authors can set a different AI default.

**Test.** tools/scenario_choice_test.mjs (new): a choice order at tick 500 sets the counter at the same tick in two peers, a late answer after timeout is ignored, a wrong seat cannot answer, save with an open card and resume keeps the remaining time. On screen: card never covers the minimap or the selection panel at 1280 by 720.

**First slice.** One two-button card in one scenario, mouse only, with the 20 second default.

**Risks.** A card during a tank fight can annoy. Keep it small, at the left edge, and let Esc mean "default". In team games only the named seat may answer.

## The Glass Coast: a nine mission story campaign

*Rank 142 of 153. Fun 9 of 10. Size XL, more than a week. Needs: [War triggers: scenario format V8](04-campaign.md#war-triggers-scenario-format-v8), [Crisis cards: choices in the middle of a battle](04-campaign.md#crisis-cards-choices-in-the-middle-of-a-battle). Short name: `glass-coast-campaign`.*

**What the player gets.** A real single player campaign on the main menu. Osmera wakes up to Veldmark tanks on its only bridge. You play seven of the nine missions on any one run, each 15 to 35 minutes, each with a different job to do.

**Why it's fun.** Every mission teaches one system by making it matter, and the middle splits on your decision. The villain is charming, your own president is the bigger problem, and the last mission is about whether you press the button at all.

**How it works, first numbers.**

| # | Mission | Job | Map, size | Start force |
|---|---|---|---|---|
| 1 | Sunday Parade | Hold the bridge 8 minutes with parade troops | river-valley, small | 2 rifle squads, 4 light tanks, 20 workers |
| 2 | The Ferry Man | Land on Pim's island, buy or take his harbor | islands, small | 3 landing craft, 2 patrol boats |
| 3 | Black Pipe | Cut 3 pipelines, then feed your own refinery | sunset-basin, medium | HQ, 12 workers, 800 each |
| 4a | Night Train | Steal a Karsk freight convoy (if Pim was paid) | pine-inlet, medium | 1 special forces squad, 6 trucks |
| 4b | Empty Stores | Break a siege from inside (if Pim was robbed) | crossroads, medium | Fortress, 40 population, no oil |
| 5 | Drenn's Offer | Accept a truce or strike first, by crisis card | heartland, large | Full base, 2000s |
| 6a | Two Flags | Fight Karsk with Veldmark as an ally | alpine-pass, large | Full base |
| 6b | Alone | Fight both, and both hate each other too | alpine-pass, large | Full base plus 2 Fortresses |
| 7 | The Quiet Silo | Stop, steal or finish the missile | great-desert, large | Modern Day |

- Endings: Peace (silo destroyed), Crown (silo captured and not fired), Glass (you fire, and the 8 minute political countdown becomes the final fight).
- Rule `level` 0 means a peaceful AI, so it is no use as Easy. Easy is level 1 plus 1,000 of each resource, Normal is level 1, Hard is level 2. Each mission has 2 optional goals worth one medal each.

**Files.** campaign/glass-coast/index.json (new: nodes, flags, next mission rules), campaign/glass-coast/*.json (new: V8 scenarios), engine/campaign.mjs (new: pick next node from flags), `engine/bridge.mjs` (load by campaign node), `engine/scenario_data.mjs` (country display name per seat), campaign_ui.gd (new: mission list, briefing, debrief), `main.gd` (`home_menu_items`, results screen "Next mission"), `results.gd`.

**Art and sound.** One painted map page, five portraits, flat briefing cards with arrows drawn in code. Text only at first. Voice later.

**AI.** Uses `aiOrder` from war-triggers, plus normal AI building in missions 5 to 7.

**Test.** tools/campaign_glass_coast_test.mjs (new): all nine files are canonical and pass lint, every node is reachable, every flag combination has a next node, each mission reaches a win within 216,000 ticks with a scripted order list. On screen: play 1, 2, 3 in a row without touching the scenario menu.

**First slice.** Missions 1 to 3 in a straight line with text briefings. That is already an hour of play.

**Risks.** Silos are not in the scenario site list and `w.deadline` only starts on launch, so mission 7 needs the V8 palette with `silo` as a tagged site. Battle powers are switched off in scenarios today. Balance without them first. Nine missions is a lot of content, so ship in threes.

## The ones who made it: carry-over battalion

*Rank 152 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [The Glass Coast: a nine mission story campaign](04-campaign.md#the-glass-coast-a-nine-mission-story-campaign). Short name: `veterans-roster`.*

**What the player gets.** After each campaign mission you pick survivors to keep. They get a name, a mission count and one perk. Next mission they arrive with you. If they die, they are gone, and a small memorial page remembers them.

**Why it's fun.** One tank called "Late Again" becomes more precious than fifty fresh ones. You start choosing between winning fast and bringing people home. The counter is simple: the enemy shoots back, and veterans have normal HP.

**How it works, first numbers.**

- Keep up to 40 population per mission, out of everything alive at victory. A rifle squad counts its full 10 population and needs 5 of 15 alive. It refills to 15 for free.
- One perk after mission 1, a second after mission 4. Never more than two.

| Perk | Effect | For |
|---|---|---|
| Old Hands | Attack delay 8% shorter | Any weapon |
| Patched Twice | Main battle tank 370 HP becomes 407 | Vehicles |
| Light Packs | Speed +8%, rifleman 2.7 becomes 2.92 | Infantry |
| Long Eyes | Vision +3 | Recon vehicle, scout, aircraft |
| Mechanics | Repairs itself 2 HP a second after 20 s without damage | Vehicles |

- Names come from a fixed original list of 200, dealt by mission seed. Players can rename, 20 letters.
- Losing a mission and retrying restores the roster from before that mission.
- Ships and planes can be kept but only deploy in missions with a port or an airfield.

**Files.** engine/campaign_roster.mjs (new: choose, validate, encode), `engine/scenario_world.mjs` (place the roster in a marked arrival region at tick 0), `engine/doctrine.mjs` (a per unit perk multiplier next to `spec`), `engine/clone.mjs` and `engine/save.mjs` (plain `perk` and `nick` fields), `engine/results.mjs` (list survivors), campaign_ui.gd (new, roster and memorial page), `command_card.gd` (name and perk line), `engine/bridge.mjs` (send roster with the start message, beside the scenario so its hash stays fixed).

**Art and sound.** A small chevron beside the health bar, drawn in code. Perk icons can reuse cells from `art/icons.webp`.

**AI.** None for keeping. The AI treats veterans as ordinary units. It must not read names or perks when choosing targets.

**Test.** tools/campaign_roster_test.mjs (new): 41 population is refused, a squad with 4 alive is refused and with 5 refills to 15, perks change only the listed number, save and resume keep names, the same roster and seed give identical worlds. On screen: select a veteran and see its name and perk in under a second.

**First slice.** Keep up to 4 tanks between missions 1 and 2, with names and the Patched Twice perk only.

**Risks.** Snowballing. Cap population, not power, and tune missions for an empty roster so a bad run never dead-ends. Edited save files only affect solo play, so a plain checksum is enough.

## The fortress you built

*Rank 140 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: [The Glass Coast: a nine mission story campaign](04-campaign.md#the-glass-coast-a-nine-mission-story-campaign), [War triggers: scenario format V8](04-campaign.md#war-triggers-scenario-format-v8). Short name: `your-own-fortress`.*

**What the player gets.** Early in a campaign you build a base and hold it for 15 minutes. The story forces you to leave. Three missions later the enemy lives in it. Every wall, bunker and tower stands exactly where you put it, and you have to get in.

**Why it's fun.** You are fighting your own cleverness. You also know its weak corner, because you were lazy there. It also works between friends: export your fortress and dare someone to break it.

**How it works, first numbers.**

- At the end of the "build" mission the game saves every finished building and wall within 45 tiles of your HQ, up to 300 pieces.
- On return, Veldmark owns them. Damaged pieces come back at full HP. Unfinished plans are dropped.
- The enemy adds a garrison scaled to what you built:

| Your defense value (Timber + Steel spent on defenses) | Garrison population | Attacker's start |
|---|---|---|
| under 2,000 | 60 | 80 population, 1,500 each |
| 2,000 to 6,000 | 90 | 130 population, 2,500 each |
| over 6,000 | 120 | 180 population, 4,000 each |

- A guaranteed minimum: if you built fewer than 4 defenses, the enemy adds 4 guard towers (6,500 HP) and 2 bunkers (9,250 HP).
- One secret: before leaving you may mark one wall piece as "loose brick". It returns with 20% HP. Nobody tells the enemy.
- Duel version: both players get 12 minutes and 6,000 Timber and 6,000 Steel to build, then swap bases and race to destroy the HQ.

**Files.** engine/base_snapshot.mjs (new: read a finished world, write scenario site rows), `engine/scenario_data.mjs` (V8 accepts a `snapshot` layer), `engine/scenario_world.mjs` (place rows with owner swapped), `engine/barriers.mjs` check for gate rotation, `engine/bridge.mjs` (export at mission end), campaign_ui.gd (new, "loose brick" picker), `scenario_library.gd` (import a friend's fortress).

**Art and sound.** None to start. Later, enemy banners over your old buildings from `art/flags.webp`.

**AI.** The garrison gets `aiOrder` `hold` on the base and a small counterattack group of 30 population once a wall is breached. It repairs with 6 workers.

**Test.** tools/base_snapshot_test.mjs (new): build 40 pieces, snapshot, load, and compare type, tile and rotation one by one. Check that no gate loses its wall, that the file stays under the 512 KB scenario limit, and that two peers build the same world. On screen: the base looks the same from the same camera spot.

**First slice.** One two-part scenario, "Build it" and "Break it", with no story and a fixed garrison of 90.

**Risks.** A player can build a useless base on purpose to make the return easy. The guaranteed minimum handles that. A full wall ring with no gate must still be breakable in under 10 minutes with the attacker's start force, so test it.

## The Meridian War: conquest map campaign

*Rank 134 of 153. Fun 9 of 10. Size XL, more than a week. Needs: [War triggers: scenario format V8](04-campaign.md#war-triggers-scenario-format-v8). Short name: `meridian-war-table`.*

**What the player gets.** A painted map of an invented continent split into 24 territories and four nations. Each turn you move armies, build one thing and pick a fight. The fight loads as a normal match whose map, start and enemy come from the table. A full war takes 6 to 10 battles.

**Why it's fun.** Small matches gain weight, because losing one costs land you can see. You choose where to be strong and where to bluff. A nation that is losing can still win by taking your oil.

**How it works, first numbers.**

- Each territory has one trait: Oil (+150 Oil at battle start), Steel (+200 Steel), Farms (+200 Food), Factory (start with one tank factory), Port (ships allowed), Silo Range (only two exist).
- Turn order: 1 build, up to 3 army moves, 1 attack. Turn limit 20.
- Armies are stacks of 20, 40 or 60 population. You may bring up to 3 stacks to a battle.
- Battle rules by stakes:

| Battle | Map size | Pop cap | Deadline | Normal length |
|---|---|---|---|---|
| Border clash | small | 150 | 15 min | 10 to 15 min |
| Province | medium | 300 | 30 min | 20 to 30 min |
| Capital | large | 500 | none | 35 min and up |

- Skip a border clash with auto-resolve: compare stack value, apply the unit counters, one seeded roll of plus or minus 15%.
- Winner keeps 60% of surviving population as stacks. Loser retreats with 30%.
- Win by holding 14 territories or two enemy capitals.
- Silo Range: after you hold one for 3 turns you may ruin one territory. Everyone then attacks you for 3 turns.

**Files.** engine/war_table.mjs (new: state, turns, seeded resolve), engine/war_table_ai.mjs (new), data/meridian.json (new: territories, links, traits, battle settings), war_table.gd (new: map screen), `engine/bridge.mjs` (`war_table_*` messages, save between battles), `engine/match_options.mjs` (battle start stock), `engine/conquest.mjs` (reuse `deploy` for capital starts), `main.gd` (menu entry and return from results), `results.gd` ("Back to the table").

**Art and sound.** One 2D continent picture, drawn as polygons at first with flag colors. Army counters from `art/icons.webp`.

**AI.** The table AI scores each attack as land value times win chance, and never leaves its capital with under 40 population. Battles use the normal AI with difficulty from the table.

**Test.** tools/war_table_test.mjs (new): 200 full AI wars finish inside 20 turns, no nation wins more than 40%, the same seed gives the same war, auto-resolve never creates population, save and load mid-war match. On screen: table to battle and back in two clicks.

**First slice.** 12 territories, two nations, border clashes and one capital each, auto-resolve on. No silo, no traits beyond Oil and Steel.

**Risks.** Snowballing after turn 8. Give each nation a home defense bonus of 20 free population. Online play needs turns to run at the same time, so keep the first version solo.

## Two Keys: co-op missions with split jobs

*Rank 130 of 153. Fun 8 of 10. Size L, about a week. Needs: [War triggers: scenario format V8](04-campaign.md#war-triggers-scenario-format-v8). Short name: `two-keys-coop`.*

**What the player gets.** Four missions for exactly two players where each seat has half the tools. One has the base and no army. The other has the army and no base. Each mission runs 20 to 30 minutes.

**Why it's fun.** You need the other person. "Open the gate." "Which gate?" is the whole game. Roles swap on the second play, so the same mission feels new.

**How it works, first numbers.**

| Mission | Seat A | Seat B | Win together |
|---|---|---|---|
| Two Keys | 3 special forces squads inside the enemy city | Artillery: 6 self-propelled guns, no vision of the city | Both stand in the two key rooms, 40 tiles apart, within 5 seconds |
| Mother Ship | 1 aircraft carrier (1,200 HP), 4 fighters | Island base, 15 workers, 60 population | Carrier alive after 5 waves |
| The Long Pipe | Builds and repairs a 90 section pipeline | 80 population of escorts, cannot build | 4,000 Oil delivered |
| Divided City | West bank, all the food | East bank, all the steel | Both HQs alive at 25:00 |

- Seat limits come from a new per-seat `allow` list in the scenario: units and buildings that seat may train or build.
- "Key" check: `unitRegion` for both seats in one trigger, 50 tick window.
- Seat B sees only what A spots. Shared vision is the lifeline, so losing A's squads blinds the guns.
- Enemy waves scale: 40, 55, 75, 95, 120 population.
- If one player drops, the normal rejoin applies. After 60 seconds an AI partner holds position and obeys pings.

**Files.** `engine/scenario_data.mjs` (V8 seat `allow` list), `engine/rules.mjs` (`unavailable` reads it), `engine/scenario_triggers.mjs` (two seat window), `engine/scenario_lint.mjs` (each job possible with its list), `engine/bridge.mjs` and `engine/lobby.mjs` (two seat mission room, role swap), campaign/two-keys/*.json (new, four scenarios), `command_card.gd` (hide locked items), `scenario_players.gd` (edit the list).

**Art and sound.** Key rooms reuse the radar station and the Fortress. A bright ground ring marks each key. `data/sfx_ready.bin` when both are set.

**AI.** In solo, an AI takes seat B and follows three ping orders: fire here, hold, come. Enemy AI uses `aiOrder` waves.

**Test.** tools/two_keys_coop_test.mjs (new): a seat cannot train what its list forbids, one key alone never wins, 49 ticks apart wins and 51 does not, drop and rejoin keep the same world, both role orders can be won by scripted orders. On screen: two PCs play Two Keys from lobby to results.

**First slice.** The mission Two Keys alone, online or with AI partner set to "fire here" only.

**Risks.** One player waiting with nothing to do. Seat B always gets a second job such as a small air defense duty. Strict file matching for online scenarios already exists, so bundle the missions with the game.

## Marshal Drenn remembers: a rival who adapts

*Rank 151 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [The Glass Coast: a nine mission story campaign](04-campaign.md#the-glass-coast-a-nine-mission-story-campaign), more human AI. Short name: `marshal-drenn-remembers`.*

**What the player gets.** Marshal Oskar Drenn shows up in several missions and in ordinary solo games if you allow it. He keeps a short notebook about you. If you always rush tanks, he opens with anti-tank teams. He tells you so, politely.

**Why it's fun.** Your habits become a weakness you can use. Show him bombers for two games, then bring submarines. Beating a grudge feels better than beating "Hard".

**How it works, first numbers.**

- After each match the game stores eight numbers: population share by role (infantry, armor, guns, air, naval), time of first attack, defenses built by minute 10, silo fired or not. The last 5 matches count, newest weighted double.
- Drenn picks at most two preparations per match:

| If you did this | He prepares | Your answer |
|---|---|---|
| Armor over 45% | 20% of his first 100 population is anti-tank infantry and tank destroyers | Machine guns and mortars |
| Air over 30% | 3 anti-aircraft emplacements by minute 8 | Ground push |
| First attack before 5:00 | 2 bunkers and 1 guard tower at the front by 4:00 | Expand instead |
| Defenses over 8 | 4 self-propelled guns by minute 12 | Raid the guns |
| Silo fired | Paired SAM batteries at his HQ | Conventional push |

- No extra resources, no extra vision. He pays for everything.
- Once per match he is wrong on purpose: a 25% seeded chance that one note is out of date.
- Lines: "You are early today, Colonel. I had the coffee ready." "Six bunkers. You have met someone who disappointed you." "Submarines. Ah. That is new. That is very annoying."

**Files.** engine/rival.mjs (new: notebook summary and preparation choice), `engine/results.mjs` (export the eight numbers), `engine/commander.mjs` and `engine/counters.mjs` (preparation bias), `engine/forces.mjs` (first 100 population mix), `engine/bridge.mjs` (pass the chosen preparations in the room so the sim never reads files), `main.gd` (setup switch "Invite Marshal Drenn", reset notebook button), `leader_profiles.gd` (his page).

**Art and sound.** One portrait and about 30 text lines. Reuse a hero figure for him at first.

**AI.** This is the AI feature. It depends on the human-like AI work now under way and only biases its plan.

**Test.** tools/rival_notebook_test.mjs (new): five armor matches give the anti-tank preparation, mixed play gives none, never more than two, the same room gives the same match, and across 40 AI versus AI games Drenn wins 50% to 65% against a seat with a fixed habit. On screen: his opening line matches what he built.

**First slice.** Armor and air notes only, text lines in the chat area, Standard solo games.

**Risks.** It can feel like cheating. Show his notebook on the results screen so the player sees what he knew. Keep it out of ranked or online rooms.

## Ghost Column: a raid with no base

*Rank 138 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: [War triggers: scenario format V8](04-campaign.md#war-triggers-scenario-format-v8). Short name: `ghost-column`.*

**What the player gets.** A standalone mission with no HQ and no workers. You command a small column cut off behind enemy lines. You steal fuel, dodge patrols, rescue stranded soldiers and choose your road home.

**Why it's fun.** Every shot is a choice, because noise brings tanks. It is the opposite of a 500 population match. Runs differ, since each road offers other fuel and other trouble. Up to three friends can each take three vehicles.

**How it works, first numbers.**

- Start: 2 recon vehicles, 3 main battle tanks, 1 anti-aircraft gun, 1 recovery vehicle, 2 armored carriers with a rifle squad split between them.
- Map: Colossal, 448 tiles a side. Exit in the far corner. Target time 30 minutes.
- Column fuel: 900 Oil in the stockpile. Every moving vehicle burns 0.05 Oil a tile. At zero, vehicles move at 35% speed.
- Fuel sources: refinery raid +300, parked tanker trucks +80 each, 9 on the map.
- Alert level 0 to 4. A shot within 20 tiles of an enemy building raises it by 1, and 90 quiet seconds lower it by 1.

| Alert | Enemy answer |
|---|---|
| 0 | 4 fixed patrols of 2 recon vehicles |
| 1 | Nearest garrison sends 6 population |
| 2 | 12 population and a recon drone |
| 3 | 20 population and 2 attack helicopters |
| 4 | 35 population hunts for 2 minutes |

- Rescues: 5 spots, each gives one squad or tank. Medals: home with 6 of 9 vehicles, under 25 minutes, no alert 4.

**Files.** campaign/ghost-column.json (new, V8 scenario), `engine/scenario_triggers.mjs` (`alert` as a counter fed by a new `shotNear` condition), engine/column_fuel.mjs (new: burn and slow), `engine/march.mjs` (speed factor), `engine/rules.mjs` (a seat with no producers is alive while any tagged vehicle lives), `engine/scenario_data.mjs` (allow a seat with no HQ), `main.gd` (fuel and alert strip in place of the resource bar).

**Art and sound.** Existing models. Radio lines as text. Alert changes use `data/sfx_danger.bin`.

**AI.** Patrols and hunts are `aiOrder` groups. The enemy seat builds nothing and may not see you through fog.

**Test.** tools/ghost_column_test.mjs (new): fuel use for a 100 tile drive is exact, alert rises and falls on the right tick, a scripted quiet route reaches the exit with fuel over zero, a seat without an HQ is not defeated at tick 1. On screen: fuel strip and alert level readable at a glance.

**First slice.** Half the map, one road, fuel and alert 0 to 2, two fuel sites.

**Risks.** Today losing the last unit producer means defeat, and scenarios require a headquarters per seat. Both need a clean exception. Running dry far from fuel is a slow loss, so 35% speed must still let a clever player reach the next tanker.

## Hot Spots: six strange 20 minute scenarios

*Rank 153 of 153. Fun 7 of 10. Size L, about a week. Needs: [War triggers: scenario format V8](04-campaign.md#war-triggers-scenario-format-v8), [Crisis cards: choices in the middle of a battle](04-campaign.md#crisis-cards-choices-in-the-middle-of-a-battle). Short name: `hot-spots-pack`.*

**What the player gets.** A "Hot Spots" page with six short missions you can start in two clicks. Each has one unusual rule and a bronze, silver and gold score. No campaign needed.

**Why it's fun.** They suit an evening with 20 free minutes. Each asks a different question, including one you are meant to lose well.

**How it works, first numbers.**

| Mission | The odd rule | Gold |
|---|---|---|
| The Long Retreat | You will lose the city. Get civilians out on trucks and ships before 18:00 | 120 of 150 workers saved |
| President Pell's Parade | Pell insists on driving a 3 tile a second loop through the front. Keep the fool alive | Pell alive, 4 loops done |
| Dam Morning | Water rises. Every 4 minutes the lowest ring of land becomes shallow water | HQ alive at 20:00 |
| The Auction | Pim sells one tagged neutral Fortress every 3 minutes to the highest bidder | 4 of 6 Fortresses |
| Ten Good Tanks | 10 heavy tanks (565 HP each) against 300 infantry. No production | 6 tanks alive |
| False Dawn | The radar says a missile is coming. It lies half the time. Fire back, shelter, or wait | No first strike, city over 70% |

- Score is one number per mission, saved locally with the best time.
- Each runs on a Small or Medium map with a 20:00 limit.
- Two player versions: The Auction and Dam Morning as a duel, The Long Retreat as co-op.

**Files.** campaign/hot-spots/*.json (new, six V8 scenarios), campaign/hot-spots/index.json (new: score rule and medals), `engine/scenario_triggers.mjs` (effects `flood` for a region and `bid` as a timed crisis card), `engine/islands.mjs` and `engine/maps.mjs` check for terrain that changes mid-match, `engine/scenario_lint.mjs`, campaign_ui.gd (new, shared page), `engine/results.mjs` (score line), `main.gd` (menu entry and best scores in the profile).

**Art and sound.** Six small cards, screenshots at first. Water uses the existing terrain shader. Sirens from `data/sfx_alarm.bin`.

**AI.** Each mission sets its own orders. In The Auction the AI bids up to 35% of its Money and never twice in a row at its limit.

**Test.** tools/hot_spots_test.mjs (new): all six pass lint, a do-nothing player never earns bronze, a scripted good run earns gold, flooded tiles match in two peers after save and resume, a unit on a flooding tile moves out or is lost by one clear rule. On screen: each card starts its mission in two clicks.

**First slice.** The Long Retreat and Ten Good Tanks. Both need only war-triggers, with no flood and no bids.

**Risks.** Changing terrain mid-match touches pathfinding caches (`engine/regions.mjs`) and shared map state, so flood goes last. The Long Retreat must say on the briefing that the city will fall, or players will think they failed.

## Build order

1. war-triggers first slice, then hot-spots-pack first slice. This gives playable missions soonest.
2. crisis-cards, glass-coast missions 1 to 3, veterans-roster first slice.
3. two-keys-coop and your-own-fortress.
4. meridian-war-table once single battles feel good.
