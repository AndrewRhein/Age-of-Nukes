# 14 Onboarding and progression

Shared facts for every idea here. The player profile today is `user://setup.cfg` (setup choices only). Nothing records past matches. The Field Manual (F1 style help in `field_desk.gd`), the Tech Tree (`guide.gd`) and the results screen (`results.gd`) exist, but nothing teaches by playing. Build order that works best: lesson watcher, service record, then everything else. All progress in this file is local, free and never changes a match rule.

## Boot Camp: five playable lessons

*Rank 63 of 153. Fun 8 of 10. Size L, about a week. Needs: scenario V7. Short name: `boot-camp`.*

**What the player gets.** A Boot Camp button on the main menu with five missions of 6 to 10 minutes: Roots (workers and houses), Boots (squads and formations), Steel (tanks, counters, artillery), Wings (airfield, fuel, air defense) and The Button (silo, countdown, interception). Sergeant Odalys Brack, an invented instructor, talks you through it. Each mission ends in a real small fight, not a quiz.
**Why it's fun.** You learn by winning something. The sergeant reacts to what you really did: build the houses first and she skips that lecture. Veterans can skip any mission, or race the clock.

**How it works, first numbers.**
- Every mission is a fixed map on Small (184 tiles), one human, one passive or scripted AI seat.
- Steps are checks on the live match. Example for Roots: own 12 workers (start is 8, each 48 food), 2 houses (55 timber each, +8 population), 2 fields, then hold off one squad of 15 riflemen with a guard tower (70 timber, 95 steel).
- A step unfinished after 45 seconds shows a pointer on the exact button or ground spot. After 90 seconds the sergeant offers Show me, which plays a ghost cursor.
- Failing a fight restarts only that step, from a world copy made when the step began.
- Medals: bronze for finishing, silver under 8 minutes, gold under 6 with no building lost.

**Files.**
- `engine/lessons.mjs` (new): a read only watcher, called after each tick like `Results`. It checks unit counts, sites, kills, tech and positions. It never writes to the World.
- `engine/lesson_data.mjs` (new): the five step lists and lines.
- `engine/bridge.mjs`: attach the watcher, send a `lesson` field, keep a `clone()` per step.
- `engine/scenario_data.mjs`: no change. Roots and Boots can be ordinary V7 files in `data/lessons/` (new). The V7 palette has no anti-tank squad (`rocket`), SAM battery, bomber or silo, so the other three missions place their forces from a local builder in `engine/lesson_data.mjs` at tick 0.
- `boot_camp.gd` (new): mission list, pointer, speech panel. `main.gd`: menu item in `home_menu_items`, and UI events such as "selected a squad".

**Art and sound.** One original portrait in the style of `art/leader_profiles.webp`. Text only at first. Pointer reuses the View area banner of scenario cues.
**AI.** No commander. Attackers are placed on the map from the start. The lesson sends them forward with ordinary orders for their seat when a step begins, so the watcher itself still changes nothing.
**Test.** `tools/lessons_test.mjs` (new): a scripted player completes all five missions with ordinary orders, every step fires once and in order, and the World hash is the same with and without the watcher. On screen: pointer lands on the right button at 1280 x 720 and 2560 x 1440.
**First slice.** Roots only, with text, pointers and the closing fight.
**Risks.** UI moves break pointers, so point by command id, never by pixel. Scenarios turn battle powers off, so teach those elsewhere. Balance changes must not make gold times impossible: the test prints margins.

## Proving Grounds: one minute skill drills

*Rank 124 of 153. Fun 8 of 10. Size L, about a week. Needs: [Boot Camp: five playable lessons](14-onboarding-progression.md#boot-camp-five-playable-lessons). Short name: `proving-grounds`.*

**What the player gets.** Twelve drills of 45 to 120 seconds, each about one skill. Retry is instant with one key. Your best run plays beside you as a faint ghost line on the score bar, so you always know if you are ahead.
**Why it's fun.** This is the "one more go" part of the game. Each drill has a trick to discover, like hiding trucks behind a hull or splitting before the shells land. It also gives friends something to brag about.

**How it works, first numbers.**

| Drill | You have | Goal | Bronze / silver / gold |
|---|---|---|---|
| Scatter | 3 rifle squads (45 men) | Cross 40 tiles under 4 mortar teams | 15 / 25 / 35 alive |
| Can Opener | 4 anti-tank squads (16 men) | Kill 5 main battle tanks | 3 / 4 / 5 kills |
| Bread Line | 8 workers, normal opening stock | Most workers at 2:00 | 12 / 14 / 16 |
| Needle | 2 bombers | Destroy a market behind 1 flak site and 1 SAM | 60% / 100% / 100% with both home |
| Last Bridge | 1 bunker, 300 steel, 300 timber | Hold a bridge against 6 squads | 60 / 90 / 120 s |
| Dog Show | 1 scout dog (38 HP) | Touch 8 flags through forest and patrols | 5 / 7 / 8 flags |

- Six more for submarines, fuel, pipelines, walls, hero leadership and artillery range.
- Fixed seed, fixed speed, no pause in scored runs.
- A run is stored as its order list, usually under 20 KB, so a best run can be shown again exactly.

**Files.**
- `engine/drills.mjs` (new): setups, scoring function, medal lines. Scoring reads the World only.
- `engine/bridge.mjs`: a `drill` op that starts, scores and restarts from a prepared `clone()` in under 200 ms, and logs orders with ticks.
- `engine/scenario_data.mjs`: reused for placement. Drills that need forces outside the palette use a local builder in `engine/drills.mjs`.
- `drills.gd` (new): card wall, medals, retry key, ghost bar. `main.gd`: menu entry.

**Art and sound.** Medal icons from `magic_icons.gd` style drawing. Flag markers reuse the rally flag. Short original brass sting for gold, baked as `data/sfx_medal.bin` (new).
**AI.** Enemies follow fixed orders, no commander, so each run is the same test.
**Test.** `tools/drills_test.mjs` (new): every drill starts, a stored gold run still scores gold, the same orders twice give the same score, and doing nothing earns no medal. On screen: retry takes under half a second.
**First slice.** Scatter, Can Opener and Bread Line with instant retry and medals, no ghost.
**Risks.** Each balance change can break medal lines and old runs. Store the protocol number with a run and grey out runs from older rules. Keep scores local until ladder rules exist.

## War Room Staff: advisors who disagree

*Rank 87 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [Service Record: your career on one page](14-onboarding-progression.md#service-record-your-career-on-one-page). Short name: `war-room-staff`.*

**What the player gets.** Pick two of three advisors before a match. Quartermaster Ilse Tamm cares about supplies. Colonel Basho Renn wants to attack now. Dr. Wren Okoro counts rockets and worries. They speak up in one line, with a button that jumps to the problem. When they disagree you see both lines side by side.
**Why it's fun.** Advice becomes a choice, not a nag. Renn says hit the east base while their tanks are away. Tamm says you have 9 idle workers. You pick, and at the end the staff comments on your call.

**How it works, first numbers.**
- One line at most every 25 seconds, and 60 seconds before a topic repeats. Hard cap 30 lines a match. Silent during a big fight unless it is an emergency.
- Triggers use only what you can legally see: 5 or more idle workers for 15 s, population within 4 of housing, 1,500 or more of one good unspent for 40 s, enemy armor seen with no anti-tank squad owned, airfield with fighters all unfueled, silo seen.
- Agree button: follows the line by selecting units or opening the panel. It never gives the order for you.
- Trust: each advisor has 0 to 10 trust across matches. Followed advice adds 1, ignored twice in a row removes 1. At 7 they use your name and give sharper lines. At 2 they sulk, which is only a joke.
- Settings: Off, Quiet (emergencies), Normal, Chatty. Normal for the first ten matches, then asks once to go quiet.

**Sample lines.** Tamm: "Nine people are holding shovels and nothing else. Shall I find them a field?" Renn: "Their tanks went north. Their front door did not." Okoro: "That building has a very round lid. I do not like round lids."

**Files.**
- `engine/advice.mjs` (new): pure rules over one seat's visible state, returns topic, place and numbers.
- `engine/bridge.mjs`: send `advice` only to the local player. Not an order, not in the lockstep log.
- `staff.gd` (new): panel, text lines, trust. `field_desk.gd`: keep clear of `alert_area()`.
- `main.gd`: option rows. `economy_needs.gd` stays the source for idle and housing facts.

**Art and sound.** Three original portraits. Text first, later a soft radio click from `field_sound.gd`.
**AI.** None. The same rules can also label what an AI got wrong in Watch mode.
**Test.** `tools/advice_test.mjs` (new): each trigger fires in a built world, never mentions anything under fog, respects gaps and caps, and leaves the World hash unchanged. On screen: no overlap with alerts at 1280 x 720.
**First slice.** Tamm and Renn with six triggers, no trust.
**Risks.** Fairness online: a room switch must let hosts turn it off for everyone. Too much talk kills it, so tune gaps first.

## Take It Back: replay the moment you lost

*Rank 44 of 153. Fun 9 of 10. Size L, about a week. Needs: results screen. Short name: `take-it-back`.*

**What the player gets.** The results screen gets a Lessons tab with up to three moments: "You lost 31 soldiers at the bridge in 40 seconds", "Your steel sat at 2,100 for five minutes", "The silo was seen 6 minutes before it fired". Each has a Take It Back button. It drops you into that exact match 45 seconds earlier, with one clear goal.
**Why it's fun.** Losing turns into a dare. You get to prove the bridge could be held. It teaches better than any text, because it is your own army and your own mistake.

**How it works, first numbers.**
- While a solo match runs, keep a world copy every 60 seconds. Keep the last 10, and 6 more at the worst moments so far. Nothing is kept above 300 MB.
- Worst moments are scored from facts: value lost minus value destroyed in any 40 second window, longest time with one good above 1,500, longest time at the housing cap, first fall of a headquarters or town center.
- A retry lasts 120 seconds. Goals are simple: lose fewer than half as many, keep the building alive, or spend 1,000 within 60 seconds.
- Passing stamps the moment "Corrected" in your service record. You can also choose Keep playing and fight the match out from there. That match is marked as a retry and never counts as a win.
- Winners get one moment too: the closest call.

**Files.**
- `engine/turning_points.mjs` (new): reads a rolling 10 second sample of losses and stock, ranks moments.
- `engine/bridge.mjs`: the online rewind code already keeps `marks` with `clone(w)`. Add a separate solo list, a `takeback` op, and a fresh `Results` recorder for the retry.
- `engine/results.mjs`: add loss value and stock to samples, as an optional final column.
- `results.gd`: Lessons tab and buttons. `main.gd`: start, goal strip and return to results.

**Art and sound.** Film style rewind smear on the whole screen for 0.8 s, one shader, `rewind.gdshader` (new). Reuse the danger and built cues.
**AI.** The computer continues from its copied plan, so it makes the same attack unless you change things.
**Test.** `tools/turning_points_test.mjs` (new): a built disaster at a known tick is ranked first, a copy replayed with the same orders reaches the same hash, memory cap holds in a 60 minute match. On screen: from click to playing in under 2 seconds.
**First slice.** One moment, the worst fight, with a Keep playing button and no goal check.
**Risks.** Copying a 12 seat world can cause a hitch. Spread copies to quiet ticks and measure on Huge. Online matches are out, since rewinding them would need everyone.

## The Rival Ladder: twelve generals to beat

*Rank 62 of 153. Fun 9 of 10. Size L, about a week. Needs: more human AI, [Service Record: your career on one page](14-onboarding-progression.md#service-record-your-career-on-one-page). Short name: `rival-ladder`.*

**What the player gets.** Twelve duels against named generals, easiest to hardest. Each one fights in a way you can read and answer. Beat one and you take their cap as a trophy. Lose and they remember, and gloat about it next time.
**Why it's fun.** It is the real tutorial for people who never play tutorials. Every general teaches one counter without saying so. Rematches have history: "You brought aircraft last time. I brought flak."

**How it works, first numbers.**

| Rung | General | Habit | The lesson |
|---|---|---|---|
| 1 | Mayor Pip Lundqvist | Builds a lovely town, 20 soldiers at most | Attack at all |
| 2 | Captain Oda Mbeki | Three squads at 4:00, every time | Scout and hold |
| 4 | Madame Corvane | Tanks only | Anti-tank squads and tank destroyers |
| 6 | The Brothers Aske | Two weak seats that attack together | Beat one first |
| 9 | Air Marshal Tindle | Everything flies by 14:00 | Flak, SAM, airfield raids |
| 11 | Dr. Halloran Voss | Turtles for a silo | Break a fortress in time |
| 12 | The Quiet General | Counters what you used in your last three wins | Change your plan |

- Rungs 3, 5, 7, 8 and 10: artillery, raiders, navy, infantry floods, rich trader.
- Small map to rung 6, Medium after. Real prices and fog for everyone. Starting stock handicap from 50% at rung 1 to 150% at rung 12, shown openly.
- Three losses in a row to one general unlocks a scouting report with two hints. Skipping a rung is allowed after five.
- Grudge: they keep your last three unit mixes and shift up to 25% of training toward the counter.

**Files.**
- `engine/rivals.mjs` (new): per general numbers for style, target size, timings, favorite units and grudge.
- `engine/forces.mjs` and `engine/commander.mjs`: accept a fixed style and plan from the room in place of the hashed pick.
- `engine/bridge.mjs`: accept a checked `rival` field on solo start. `engine/handicaps.mjs` is reused as is.
- `rivals.gd` (new): ladder page, portraits, taunts. `main.gd`: menu entry. Results go to the service record.

**Art and sound.** Twelve original portraits. Caps are small icons first, models later for the museum. Text lines first.
**AI.** This is AI content. Each general is numbers on the normal commander, not a separate brain.
**Test.** `tools/rivals_test.mjs` (new): each rival follows its habit in a 15 minute run (Corvane trains 80% armor, Mbeki attacks between 3:30 and 5:00), rung 12 beats rung 2 in 8 of 10 seeds, and the same grudge gives the same match.
**First slice.** Rungs 1, 2, 4 and 9 with text taunts.
**Risks.** A narrow plan can look stupid, so every general keeps a minimum 15% general army. Difficulty must be measured with simulated matches after every balance pass.

## Service Record: your career on one page

*Rank 118 of 153. Fun 6 of 10. Size M, 1 to 3 days. Needs: results screen. Short name: `service-record`.*

**What the player gets.** A Record page on the main menu. It shows your commander, a career rank from Cadet to Field Marshal, wins by nation and mode, favorite and deadliest units, longest war, biggest comeback, and the last 500 matches with their full results pages.
**Why it's fun.** Wars stop vanishing when you close the results screen. You can look back at the 74 minute one, and see that you now reach the 2000s three minutes earlier than last month. This is also the base every other progression idea stands on.

**How it works, first numbers.**
- Career points: 10 for a finished match over 8 minutes, +15 for a win, +5 for each enemy seat above one, +10 for beating Veteran computers, +20 for a win against people. Losses never take points away.
- Ranks at 0, 50, 150, 350, 700, 1,200, 2,000, 3,500 and 6,000 points. A normal player gains the first rank in about three matches.
- Not counted: God mode, Watch, Benchmark, matches under 3 minutes, resumed retries.
- Each match stores nation, mode, map, seed, length, results rows and a timeline, about 12 KB. At 500 the oldest keeps only its summary line.
- Comeback: won after holding less than half of the strongest enemy's total score for 3 minutes.

**Files.**
- `service_record.gd` (new): atomic store in `user://service_record.json`, written to a temporary file then renamed, the same way `main.gd` already writes `user://match_presets.cfg`.
- `record_page.gd` (new): page, filters, charts, Export and Erase buttons.
- `results.gd`: hand the finished packet over once, and accept a stored packet to show an old match.
- `engine/results.mjs`: add kills and losses per unit kind. `engine/dispatch.mjs` `damage()` is where a kill is known, so count there through the recorder.
- `main.gd`: menu entry and a small rank line on the home page.

**Art and sound.** Nine rank insignia drawn in code. Flags from `art/flags.webp`.
**AI.** None.
**Test.** `tools/service_record_test.gd` (new): a finished match is added once even if the results page opens twice, a broken file is set aside and never crashes the game, 500 match cap holds, points match the table. `tools/results_test.mjs`: per kind kills add up to `record.kills`.
**First slice.** Store every match and show a list with totals. Ranks second.
**Risks.** Per unit counters add work in big fights, so use one array index per kill. Files can be edited by hand, so never use local ranks for matchmaking. Do not show one player's record to others without a choice.

## Classified Files: strange feats with secret stories

*Rank 85 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [Service Record: your career on one page](14-onboarding-progression.md#service-record-your-career-on-one-page). Short name: `classified-files`.*

**What the player gets.** Forty achievements, called files. Each one you earn removes the black bars from a page about the invented Bureau of Improbable Warfare. Put together, the pages tell one story with an ending. Half show their goal, half give only a riddle.
**Why it's fun.** The feats push you to try silly or brave plans you would never pick for winning. The reward is the next page, so you want to know what happened to Agent Marrow.

**How it works, first numbers.** Examples:

| File | Feat |
|---|---|
| Good Boy | A scout dog (38 HP) alive for 30 minutes that finds 3 enemy bases |
| Shovel Ready | Workers destroy a main battle tank (370 HP) |
| Return to Sender | Intercept 2 nuclear missiles in one match |
| Toll Booth | Hold a gate for 20 minutes while 10 enemy units die within 8 tiles |
| Not One Step | Win with your headquarters under 5% health at some point |
| Loud Library | Own 4 universities and no military producer at 20:00, then win |
| Dry Feet | Win on an island map without building a ship |
| The Long Walk | One rifle squad crosses 600 tiles and never falls below 5 men |

- Ten easy (first day), fifteen medium, ten hard, five riddles. No feat needs hundreds of matches.
- Same exclusions as the service record. Online matches count, but feats that ask friends to lose on purpose are left out.
- One quiet toast, held back until no fight is on screen, and never more than one in 20 seconds.
- No rule changes or power rewards. File 40 opens an ending page and a gold stamp for your banner.

**Files.**
- `engine/feats.mjs` (new): read only trackers on the local seat, with a small state kept outside the World. Uses `p.record`, unit ids and positions every 10 ticks.
- `engine/bridge.mjs`: attach like `Results`, send newly earned ids, recompute after a rewind by taking the tracker's own saved state for that tick.
- `engine/save.mjs`: store tracker state beside an online save so a rejoin keeps progress.
- `classified.gd` (new): folder page, black bars, toast. `data/classified.json` (new): text. `main.gd`: menu entry.

**Art and sound.** Paper page and stamp drawn in code with `art/grain.png`. A typewriter click and a stamp thump, both synthesized.
**AI.** None.
**Test.** `tools/feats_test.mjs` (new): each feat fires in a built world, a near miss does not, a rewind never grants twice, and the World hash is unchanged.
**First slice.** Ten feats and the first five pages.
**Risks.** Online rewinds can show a feat that is then undone. Only confirm an online feat when its tick can no longer be rewound. Balance changes may make a feat trivial, so keep numbers in one table.

## Nation Mastery: earn your colors

*Rank 105 of 153. Fun 8 of 10. Size L, about a week. Needs: [Service Record: your career on one page](14-onboarding-progression.md#service-record-your-career-on-one-page). Short name: `nation-mastery`.*

**What the player gets.** Every nation, custom packs included, has a mastery track of ten steps. Steps come from playing that nation well, not from time. Each step unlocks something to show: camouflage patterns, a banner, hull numbers, a parade salute, a headquarters flag. Nothing can ever be bought.
**Why it's fun.** It gives a reason to try the nations you ignore. Your friends see your winter stripes roll over the hill and know you earned them.

**How it works, first numbers.**
- Three steps are shared: finish 2, 6 and 15 matches with the nation.
- Seven are its own, built on its doctrine. Russia: destroy 25 units with artillery beyond 14 tiles in one match. China: field 12 rifle squads at once. Japan: run 6 factories at the same time for 3 minutes. United Kingdom: earn 6,000 Money from trade in one match.
- Rewards by step: 1 badge, 2 banner shape, 3 pattern A, 4 hull numbers, 5 headquarters flag, 6 pattern B, 7 dog collar, 8 salute on victory, 9 pattern C, 10 gold trim.
- Team color always covers at least 60% of its current area. Patterns stay within 15% brightness of the normal paint.
- Host and viewer switches: Show everyone's liveries, Only mine, None.

**Files.**
- `engine/mastery.mjs` (new): goals per nation, read only, sharing the tracker code from classified-files. Custom packs may add `mastery` rows in their own pack file (see `civs/README.md`), checked by `tools/civs_test.mjs`.
- `armor.gdshader`, `armor.gdshaderinc`, `crowd.gdshader`: one pattern index and strength per seat.
- `visuals.gd`: pass the seat's pattern. `nation.gd`: progress strip in the nation panel.
- `engine/lobby.mjs` and `engine/bridge.mjs`: a small `look` code per seat, presentation only, ignored by the sim. Old clients must see a default.
- `mastery.gd` (new): track page with a live 3D preview through `tech_turntable.gd`.

**Art and sound.** Eight tileable grey pattern masks shared by all nations at first, then one special pattern each. No model changes.
**AI.** Computer seats wear a random pattern in Watch mode so matches look varied.
**Test.** `tools/mastery_test.mjs` (new): every goal is reachable in a built world, looks never change the World hash, unknown look codes fall back to plain. On screen: twelve seats stay easy to tell apart, also in high contrast mode.
**First slice.** Badge, banner and two patterns for three nations, solo only.
**Risks.** Readability comes first: a pattern that hides team color is a real advantage. Extra shader work on large armies must cost under 0.2 ms. Do not trust claimed unlocks from other players for anything but looks.

## The War Museum: walk past your own history

*Rank 106 of 153. Fun 8 of 10. Size L, about a week. Needs: [Service Record: your career on one page](14-onboarding-progression.md#service-record-your-career-on-one-page). Short name: `war-museum`.*

**What the player gets.** A museum hall you can glide through from the main menu. It starts nearly empty, with one dusty rifle case. It fills from your real matches: the tank that got 31 kills stands on a plinth, scarred, with its name plate. Your greatest battle sits under glass as a tiny diorama.
**Why it's fun.** Big numbers become objects with stories. You will want to save one tank because it has a shot at the plinth. It is also a good place to look at the models up close.

**How it works, first numbers.**
- Six halls: Armor, Air, Sea, People, The Bomb, Oddities. 8 exhibits each, 48 in all.
- After each match the curator offers up to two exhibits. You keep one or pass. Full hall means you must retire something.
- Exhibit rules: a unit with 15 or more kills, a worker who built 40 sites, the last survivor of a squad, the first nuclear launch, the building that stood longest under fire.
- Name plates are written from facts: "Main battle tank, Germany. 31 kills. Lost at 42:10 on Alpine Pass, eleven tiles from the enemy capital."
- Diorama: one 24 by 24 tile square, frozen at the busiest moment, at most 150 figures and 20 buildings, about 30 KB.
- Ten cases are locked with a hint until a classified file or a beaten rival fills them.

**Files.**
- `engine/exhibits.mjs` (new): watches kills by unit id, picks candidates, captures the square.
- `engine/dispatch.mjs`: pass the attacker id already given to `damage()` to the recorder. No new World fields.
- `engine/bridge.mjs`: send candidates with the final report, only from what your seat could see or the match has revealed.
- `museum.tscn` and `museum.gd` (new): hall, camera rail, plates. `visuals.gd` and `tech_turntable.gd` show how models are drawn.
- `service_record.gd` (new, from that idea): storage. `main.gd`: menu entry.

**Art and sound.** One modular hall kit (wall, plinth, glass case, door), built to the rules in `vehicle-models/building-standard/README.md`. Every exhibit uses existing models with the burnt shader `armor_burnt.gdshader` for wrecks. Quiet room tone and footsteps, synthesized.
**AI.** Computer heroes you killed can appear as portraits in People.
**Test.** `tools/exhibits_test.mjs` (new): the top killer is offered, ties settle by lowest unit id, a capture is under 40 KB, and watching does not change the World hash. On screen: the full museum holds 60 fps on the benchmark PC.
**First slice.** One hall with 8 plinths, kill based tanks and name plates.
**Risks.** Model updates change old exhibits, so store kind and nation, not meshes, and accept the new look. Kill credit in splash damage must match the results screen.

## Weekly Orders: one strange war for everyone

*Merged into [Friday Orders: one shared challenge every week](12-multiplayer.md#friday-orders-one-shared-challenge-every-week). Kept for its detail.*

**What the player gets.** A new special operation every Monday, the same for all players, with no server. Same map seed, same nation, same twist. Three goals, as many tries as you like, and a result card you can paste to a friend.
**Why it's fun.** It is the "did you do this week's one?" talk. The twist breaks your habits, and everyone faced exactly the same problem, so comparing is fair.

**How it works, first numbers.**
- The week number picks the operation from a fixed list of 52, made from a recipe: map, nation, rivals, one twist, three goals.
- Twist examples: No Roads (trade trucks cannot be trained). Dog Days (scout dogs cost nothing, no radar). Rich and Hungry (Very high stock, start with no farms and no fishing). Glass War (12 minute limit, half the map already yours). Loud Neighbors (two enemies who fight each other first).
- Goals: win, win with a limit, do one odd thing. Example: win, lose fewer than 120 units, destroy 3 markets.
- Target length 15 to 25 minutes. Standard difficulty, with a Veteran star.
- Streak counts weeks played, not won. Missing a week only pauses it. Any past week stays playable, marked "archive". No timer pressure and no lost rewards.
- Card text: `Week 14 Dog Days: won 18:42, 97 lost, 3 of 3, code 7KQ2M`. The code holds setup and result with a checksum, for honest friends, not for prizes.
- Co-op: two humans can host the week as a room with the same seed.

**Files.**
- `engine/weekly.mjs` (new): recipe list, week number from a date passed in by the client, goal checks. The sim itself never reads a clock.
- `engine/match_options.mjs`: a small validated `twist` field. `engine/rules.mjs` `unavailable()` honors blocked units, and price changes use the same path as doctrine.
- `engine/save.mjs`, `engine/clone.mjs`, `engine/lobby.mjs`: carry the twist. New protocol number.
- `setup_share.gd`: extend the code format for result cards. `weekly.gd` (new): page with goals and card. `main.gd`: banner on the home page.

**Art and sound.** One poster frame with the nation flag and a large title. Reuses map previews.
**AI.** Must obey the twist. Each of the 52 is run with a computer in the player seat to prove it can be won.
**Test.** `tools/weekly_test.mjs` (new): every week builds, the same week gives the same World hash on two engines, blocked units are refused for people and computers, and a card with one changed letter is rejected.
**First slice.** Six weeks that only use existing setup options and goals, no twists, solo only.
**Risks.** Updates between Monday and Sunday change the fight, so print the protocol on the card. Use UTC for the week. Keep generous timing so nobody feels chased.
