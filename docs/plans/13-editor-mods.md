# Map editor, mods and creation tools

Shared facts for every idea here. The lobby relay carries only a 48 character room title, members, chat lines of up to 90 characters, and orders. It never carries files. So every creation below is plain data, capped in size, named by its SHA-256 digest, kept in a local content store, and checked by every PC before tick 1. That is how scenarios already work (`engine/scenario_store.mjs`, `announcedHash` in `engine/scenario_data.mjs`). No creation may contain code.

Good build order: share-cards, civ-forge, map-dials, house-rules, then the rest.

## Civ Forge: build a nation inside the game

*Rank 89 of 153. Fun 9 of 10. Size L, about a week. Needs: engine/civs.mjs custom civ rules, [Share Cards and the Creation Shelf](13-editor-mods.md#share-cards-and-the-creation-shelf). Short name: `civ-forge`.*

**What the player gets.** A Civ Forge button on the main menu. Pick a name, flag colors, bonuses, one weakness, special units and soldier outfits. A live figure turns on a stand while you dress it. Press Play and your nation is in the next match. No terminal, Node or Godot needed.
**Why it's fun.** Everyone wants to ask "what if my guys were fast and broke?" The point budget turns that into a puzzle: every strength must be paid for with a flaw the enemy can attack. Opponents see your whole sheet in the lobby and can plan against the flaw.

**How it works, first numbers.**
- Budget: 100 points. At most 5 bonus rows, 4 perks, 2 special units.
- At least one weakness is required, worth 10 points or more. Weaknesses refund half their price, capped at 40.

| Choice | Points | Limit |
|---|---|---|
| Infantry or tank cost, each 1% cheaper | 2 | 20% |
| Infantry or tank health or damage, each 1% | 2 | 15% |
| Speed or range for one group, each 1% | 2.5 | 15% |
| `everything` group, any stat, each 1% | 8 | 5% |
| Income perk, each 1% | 3 | 20% |
| Oil perk, each 1% | 1.5 | 25% |
| `sharedSight` | 20 | once |
| Super heavy tank or super heavy artillery | 25 | 2 in total |

- Example: infantry 15% faster (37.5), infantry 10% cheaper (20), oil +20% (30), super heavy artillery (25), planes 15% less health (refund 15). Total 97.5.
- Art comes from `borrow` in the civ format, so a forged nation starts with a built-in nation's buildings. Soldier outfits need a baked sheet; until that runs in game, show the borrowed sheet with new team colors.

**Files.** `civ_forge.gd` (new) for the screen, opened from `main.gd`. `engine/civ_budget.mjs` (new) for prices and strict validation. `engine/civs.mjs` to accept forged data from the same JSON shape fetched packs use, and include it in `mark`. `engine/doctrine.mjs` only to clear its cache after a new civ. `engine/bridge.mjs` for `civ_forge_validate` and `civ_forge_save`. `civs.gd` to list forged civs behind fetched ones. `tools/civ.mjs` gets `export` so a forged nation can grow into a full pack.
**Art and sound.** Reuse `figures.gd` for the live soldier, existing flags art with two color stripes and 20 emblems (new, drawn in house).
**AI.** Computer players can already play any civ. Add a "Random forged nation" choice that spends 100 points from the match seed.
**Test.** `tools/civ_budget_test.mjs` (new): legal sheets pass, 101 points fails, no weakness fails, unknown fields fail, and the same sheet always gives the same digest. Run 20 random legal sheets through `tools/arena.mjs` against a nation with no bonuses; none should win more than 70%. On screen: forge, play, reopen and edit.
**First slice.** Names, colors, bonuses, perks and the budget bar, solo only, with borrowed art.
**Risks.** Prices will be wrong at first, so keep them in one table with a version number. Engine lists of nations load at start, so the first slice may restart the local engine process after saving.

## Unit Workshop: weld your own war machine

*Rank 143 of 153. Fun 9 of 10. Size XL, more than a week. Needs: [Civ Forge: build a nation inside the game](13-editor-mods.md#civ-forge-build-a-nation-inside-the-game), [Share Cards and the Creation Shelf](13-editor-mods.md#share-cards-and-the-creation-shelf). Short name: `unit-workshop`.*

**What the player gets.** A garage where you pick a hull, a weapon and one quirk, name the result, and watch it fire at dummies. Your nation then trains it in the right factory. Each forged nation may field two such units.
**Why it's fun.** Building a rocket truck that outruns everything but pops in three hits is a story before the match even starts. The enemy can always click it and read hull, weapon and quirk, and every combination keeps a hard counter.

**How it works, first numbers.** The unit starts from real roster values. Main battle tank today: 370 HP, 1.67 speed, 6.7 range, 74.2 damage every 1.9 s, cost 126 Steel and 60 Oil.

| Part | Effect | Design points |
|---|---|---|
| Scout hull | 122 HP, 3.16 speed, 1 population | 20 |
| Tank hull | 370 HP, 1.67 speed, 2 population | 45 |
| Giant hull | 900 HP, 0.9 speed, 4 population | 90 |
| Cannon | 74 damage, 1.9 s, range 6.7 | 40 |
| Flak gun | 25 damage, 0.8 s, range 7.4, hits air | 30 |
| Howitzer | 46 damage, 2.6 s, range 14, splash | 60 |
| Quirk: Ram | Crushes walls and trees, 60 contact damage, 8 s recharge | 15 |
| Quirk: Passenger deck | Carries 6 soldiers | 15 |
| Quirk: Last laugh | Explodes on death, 60 damage in 2.5 tiles, hurts friends | 10 |

- Maximum 140 points. Price: 1.5 Steel and 0.7 Oil per point. Training time: 0.14 s per point, minimum 7 s.
- The tank hull and cannon cost 85 points, so 128 Steel and 60 Oil: almost exactly the real tank.
- Every design must be weak to one class (foot, armor or air). The workshop states it in plain words.

**Files.** `engine/custom_units.mjs` (new): parts, price, validation, registers fixed slots `custom1` and `custom2` in `types`. `engine/roster.mjs` and `engine/doctrine.mjs` for the two slots and who may train them. `engine/counters.mjs`, `engine/save.mjs`, `engine/clone.mjs` to check that custom stats survive. `engine/bridge.mjs` to send part names. `unit_workshop.gd` (new). `armor.gdshader` and `model_table.gd` for combined sprites.
**Art and sound.** First version maps each of the 3 x 3 hull and weapon pairs to an existing model, with `grow` from 0.9 to 1.4. Later, bake 6 hulls and 8 turrets that share one mount point.
**AI.** `engine/counters.mjs` already rates units from stats, so computer players can train and counter a design once it is in `types`. Cap custom units at 35% of an AI army.
**Test.** `tools/custom_units_test.mjs` (new): price rises with every part, every combination within 140 points validates, save and rejoin keep stats, and equal-cost fights against the tank stay between 0.6 and 1.6 in value lost.
**First slice.** One custom slot, 3 hulls, 3 weapons, no quirks, solo.
**Risks.** Two cheap parts may combine into one broken unit. Every pair must be simulated before release. Mixed room slots must have identical data on each PC.

## Map Dials: pull your own battlefield out of the ground

*Rank 70 of 153. Fun 8 of 10. Size L, about a week. Needs: engine/maps.mjs generator. Short name: `map-dials`.*

**What the player gets.** A new map choice called Custom. Slide water, forest, chokepoints, riches, island count, climate and symmetry, and watch the minimap change. Press the dice to change one thing at a time. A 12 character code recreates the exact map.
**Why it's fun.** You can tune the kind of war you want: one narrow pass, a flooded swamp, or a rich center everyone must grab. Scouting matters again because nobody has memorized the map.

**How it works, first numbers.**

| Dial | Steps | Meaning |
|---|---|---|
| Water | 0 to 9 | 0% to 63% of tiles, 7% a step |
| Forest | 0 to 9 | 2% to 38% of dry tiles, 4% a step |
| Chokepoints | 0 to 5 | Number of ridge or river gaps between neighbors, 0 means open |
| Riches | 0 to 5 | Shares of Steel and oil moved from home to center, 15% a step |
| Islands | 0 to 3 | None, shared, one each, scattered |
| Climate | 0 to 3 | Temperate, pine, desert, marsh |
| Symmetry | 0 to 2 | Rotated, mirrored by team, natural |

- Every seat keeps a dry circle of 20 tiles, two deposits of each starting kind within 24 tiles, and one oil field within 45 tiles.
- If a start fails the fairness check, the generator tries the next seed, up to 12 times, then lowers water by one step and says so.
- Code: 3 characters for dials, 6 for the seed, 1 for size, 1 for version, 1 check character.
- Generation limit: 600 ms on a Huge map (312 tiles wide).

**Files.** `engine/map_dials.mjs` (new) for terrain from dials. `engine/maps.mjs` for the map id, `biomes`, `startPoints` and `terrainAt`. `engine/sim.mjs` where land and deposits are laid. `engine/lobby.mjs` to carry the dials: its 48 character title is nearly full, so the host sends the dial code as a reserved chat line before Ready. `engine/bridge.mjs` for the preview. `main.gd` for the panel and `map_seed.gd` for the code. `setup_share.gd` to keep it in setup codes.
**Art and sound.** Existing ground, trees and water. Soft tick sound on each dial from the current click sound.
**AI.** None beyond existing region and island logic. Test all four island choices.
**Test.** `tools/map_dials_test.mjs` (new): 500 random dial sets give equal terrain twice, all seats can reach an enemy by land or have a shore, and resource totals within 30 tiles differ by less than 10%. Check the preview against the real match on screen.
**First slice.** Water, forest, chokepoints and seed on the temperate climate for 2 and 4 seats.
**Risks.** Extreme settings can trap armies. Use the same connected region check as `engine/regions.mjs` before accepting a map.

## House Rules: a deck of silly and serious rule cards

*Rank 100 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: engine/match_options.mjs, [Share Cards and the Creation Shelf](13-editor-mods.md#share-cards-and-the-creation-shelf). Short name: `house-rules`.*

**What the player gets.** A row of five empty card slots in match setup. Drag in cards such as Glass Cannons or Oil Crisis, or write your own card from a safe list of numbers. Save a favorite set as a named rules mod.
**Why it's fun.** Two cards together create a new game for the evening. Friends can each bring one card, which starts the trash talk in the lobby. Cards apply to everyone, so the counterplay is to adapt first.

**How it works, first numbers.** 16 built-in cards to start. Examples:

| Card | Change |
|---|---|
| Glass Cannons | All mobile units +60% damage, minus 40% health |
| Oil Crisis | Wells hold half as much oil, markets charge double for it |
| Big Boots | Infantry health +80%, population per soldier doubled |
| No Fly Zone | No airfields or helipads; anti-air cannot be built |
| Fire Sale | Everything costs 50% less for the first 5 minutes |
| Paper Walls | Buildings have 40% health and build twice as fast |
| One Big Push | No losses count toward victory before minute 15 |

- Custom card: up to 4 rows. Each row is one group from `engine/civs.mjs`, one stat, and a change from minus 60% to +100%.
- At most 5 cards. Combined health, damage and cost multipliers clamp at 0.25 to 4. Population still caps at 500.
- Cards apply after nation bonuses and before unit ranks. Each card shows its maker and a short plain summary.

**Files.** `engine/house_rules.mjs` (new): catalog, validation, combined multiplier table. `engine/doctrine.mjs`: `spec` multiplies by the match table kept on each player, with the card set in the cache key. `engine/market.mjs`, `engine/oil.mjs`, `engine/construction.mjs` for the few special cards. `engine/match_options.mjs` and `engine/shared_rules.mjs` to mark the match. `engine/bridge.mjs`, `engine/save.mjs`, `engine/clone.mjs` so cards survive rejoin. `house_rules.gd` (new) for the card row, `main.gd` to open it, `match_presets.gd` and `setup_share.gd` to remember it.
**Art and sound.** Card frame from `ui/` styles, icons from `art/icons.webp`. A short card slap sound made from `data/sfx_select.bin`.
**AI.** It reads `spec`, so choices follow the new numbers. Add one exception: No Fly Zone removes the airfield goal in `engine/city.mjs`.
**Test.** `tools/house_rules_test.mjs` (new): every card changes the promised stat only, order of cards does not matter, no card means byte-identical old results, and a save with 5 cards resumes to the same state.
**First slice.** Eight stat-only cards in solo matches.
**Risks.** The `spec` cache must not leak cards into the next match; call `forget` on start. The ladder or any ranked list must exclude matches with cards.

## Rival Maker: design the general who hates you

*Rank 49 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: the more human AI being built now, [Share Cards and the Creation Shelf](13-editor-mods.md#share-cards-and-the-creation-shelf). Short name: `rival-maker`.*

**What the player gets.** A card for a computer general with a face, a name, six temper sliders, a favorite opening, one bad habit and five lines of chat. Save rivals to a roster and put them in any computer seat. Each rival keeps a win and loss record against you.
**Why it's fun.** You can build a coward who hides behind towers, or a raider who never sleeps. Beating "Auntie Mortar" for the first time after six losses feels personal. The bad habit is the counterplay: scout it, learn it, punish it.

**How it works, first numbers.**

| Slider, 0 to 10 | 0 | 5 (middle) | 10 |
|---|---|---|---|
| Nerve | Attacks at 1.45 times enemy strength | 1.12 on hard | Attacks at 0.85 |
| Raids | Half as often | 1.0 | Twice as often |
| Greed | 10 workers before the first factory | 16 | 24 |
| Grudge | Picks the easiest target | Mixed | Chases whoever hit it last for 4 minutes |
| Towers | None outside home | 1 per town | 4 per town |
| Curiosity | 1 scout | 2 scouts | 5 scouts |

- Favorite arm: one of the six tastes already in `engine/forces.mjs`, with a bias from 1.0 to 1.3.
- Bad habits: sends a raid at every 5 minute mark, never guards oil, panics and recalls everyone when headquarters is hit, or overspends on tanks when rich.
- Chat: 5 lines of up to 60 characters, at most one every 90 s.
- No slider grants resources, sight or faster production.

**Files.** `engine/rivals.mjs` (new): schema, clamps and sheet to plan. `engine/commander.mjs`: `mind` reads the sheet before falling back to the seeded style. `engine/forces.mjs` and `engine/warfare.mjs` for bias, attack and raid timing. `engine/city.mjs` for greed and towers. `engine/save.mjs`: the style marker saves only an index today, so store the sheet and rebuild its bias function. `rival_maker.gd` (new). `seat_ai_economy.gd` for the pick per computer seat.
**Art and sound.** Portraits from `leader_profiles.gd`, filtered to invented characters. No voice at first.
**AI.** This is the AI. Ship 8 authored rivals, two each for easy, normal, hard and comic.
**Test.** `tools/rivals_test.mjs` (new): an all-5 sheet stays close to the balanced style, extreme sheets finish 20 arena games without stalls, save and resume give equal state, and raid counts differ by at least 2 times between Raids 0 and 10.
**First slice.** Nerve, Raids, favorite arm, name and portrait in solo.
**Risks.** Extreme rivals may never attack or may die early. Floor defense at a safe level whatever the sliders say. Write this after the human AI branch lands, since both change `engine/commander.mjs`.

## Share Cards and the Creation Shelf

*Rank 110 of 153. Fun 7 of 10. Size L, about a week. Needs: engine/scenario_store.mjs pattern. Short name: `share-cards`.*

**What the player gets.** Every nation, rival, rule deck, map and unit can be saved as a trading card picture. Drag a friend's card onto the game window and it lands on your Shelf, ready to play. The Shelf also browses the approved community nations, with favorites and an off switch for each.
**Why it's fun.** The card is the brag. It shows the artwork, the stats, the maker and the record. Collecting strange rivals and nations from friends makes the Shelf a toy box, and the one line flaw on each card starts the "I can beat that" talk.

**How it works, first numbers.**
- Card size 1200 x 800 pixels. A strip of 200 x 30 cells along the bottom, 6 pixels each, holds 750 bytes: 500 bytes of compressed data and 250 bytes of repair data.
- Forged nations, rivals, rule decks and map dials must fit in 500 bytes. Scenarios are too large, so their card shows the digest and travels with the file.
- A text code is always offered too, starting `AON1-`, up to 800 characters.
- The Shelf keeps 500 items, 512 KB each at most.
- Room sync: the host's list of digests goes in chat. Anyone missing a small creation gets it in numbered chat lines of 80 characters, about 9 lines for 500 bytes. Ready stays locked until every digest matches.
- Community tab: reads the existing list of approved packs once per start. Each entry shows a picture, flaw, size and date. No comments, votes or open uploads.

**Files.** `engine/creations.mjs` (new): type registry, canonical JSON, size limits, digest. `engine/creation_store.mjs` (new), modeled on `engine/scenario_store.mjs`. `share_card.gd` (new) to draw and read cards. `creation_shelf.gd` (new). `civs.gd` to expose downloaded packs and turn one off. `engine/civs.mjs` so `mark` covers the active set only. `engine/bridge.mjs` and `engine/lobby.mjs` for the digest list and transfer. `main.gd` for file drop and menu.
**Art and sound.** One card frame per type, drawn in house. Reuse nation flags, figures and the map preview. A paper slide sound when a card lands.
**AI.** None.
**Test.** `tools/creations_test.mjs` (new): round trip for each type, one changed byte is rejected, oversize is rejected, unknown type is rejected. `tools/share_card_test.gd` (new): a card still reads after scaling to 75% and saving as JPEG at quality 80.
**First slice.** Text codes and the local Shelf for rule decks and rivals. Pictures second, room sync third.
**Risks.** Shared names can be rude: limit to 24 characters and add a hide names option. Treat every byte as hostile input and never load scenes or scripts.

## Game Master: one friend runs the war

*Rank 34 of 153. Fun 9 of 10. Size L, about a week. Needs: watch mode, new combat events beside scenario V7. Short name: `game-master`.*

**What the player gets.** One person takes the Game Master seat instead of a nation. They see the full map and play event cards: a bandit raid, a supply drop, a crashed bomber to salvage, a bounty on the leader. Everyone else fights for the prizes and survives the surprises.
**Why it's fun.** It is a tabletop night inside an RTS. The Master builds tension and rescues boring stretches; the players bargain, accuse and beg. Counterplay comes from a 20 s public warning before every hostile event.

**How it works, first numbers.** The Master earns 1 drama point every 6 s, holds at most 40, and starts with 10.

| Card | Points | Effect | Recharge |
|---|---|---|---|
| Supply drop | 6 | 300 of one resource at a spot, first 5 workers to arrive claim it | 60 s |
| Bandit raid | 12 | 15 riflemen and 2 recon vehicles attack the nearest town | 90 s |
| Lost super tank | 20 | An idle 1,250 HP super heavy tank; hold within 4 tiles for 30 s to own it | 300 s |
| Bounty | 8 | 500 Money for the next enemy factory destroyed | 120 s |
| Sudden fog | 10 | All sight minus 30% for 45 s | 180 s |
| Truce bell | 15 | No attack damage between players for 40 s | 240 s |

- Nothing may spawn within 18 tiles of a headquarters.
- Fairness meter: a seat may be the target of at most 40% of hostile points in any 10 minutes.
- At the end players give the Master one medal: Fair, Cruel or Brilliant.

**Files.** `engine/game_master.mjs` (new): points, card rules, warnings and timers as ordinary orders. `engine/sim.mjs` to advance it each tick. `engine/lobby.mjs` and `engine/bridge.mjs` for a seat with no nation, full sight for that PC and order checks on every PC. `engine/save.mjs`, `engine/clone.mjs` tests. `engine/results.mjs` for the medals. `watch.gd` as the base of the Master view. `game_master.gd` (new) for the card tray.
**Art and sound.** Reuse the Gaia owner colors. One supply crate model is new; until then a trade truck load stands in. The super tank uses its normal art. `data/sfx_alarm.bin` for warnings. Event banners use the V7 cue style.
**AI.** Computer players treat bandits as Gaia enemies and may send workers to a supply drop within 35 tiles. Later add an automatic Master for solo.
**Test.** `tools/game_master_test.mjs` (new): only the Master seat can play cards, points and recharge hold, no spawn near headquarters, the 40% limit holds, and two peers stay equal through 30 events.
**First slice.** Supply drop, bandit raid and bounty in a three person room.
**Risks.** A Master on voice chat can leak enemy positions. Label it a party mode and keep it out of any ladder. Full sight on one PC is a client trust matter, as with watching.

## Shared Map Table and Map Duel

*Rank 75 of 153. Fun 8 of 10. Size L, about a week. Needs: scenario V7, engine/scenario_transactions.mjs. Short name: `shared-map-table`.*

**What the player gets.** Open a scenario as a shared table. Up to four friends paint terrain, place deposits and see each other's colored cursors. Map Duel makes it a game: each player gets five minutes and a budget to build half of the map in secret. The halves are joined, you swap starting sides by coin flip, then you fight.
**Why it's fun.** The coin flip is the trick. If you build a death trap for your opponent, you may have to live in it. Building together is also the quickest way to get a map that the whole group likes.

**How it works, first numbers.**
- Table: 2 to 4 editors, cursor updates 5 times a second, one undo stack per person with 50 steps.
- Edits are the existing transaction rows, at most 32 rows per send and 4 sends a second. Each send names the digest it was made on. A stale edit is replayed on the new version or refused with a clear note.
- Duel: 300 s on a Medium map. Budget 100: 25 tiles of water or land paint cost 1, Timber deposit 3, Steel or Food deposit 6, oil field 12. All are brushes and deposits the scenario format already has.
- Each half keeps a free starting circle of 20 tiles, three land exits at least 6 tiles wide, one oil field and equal basic deposits, all free and locked.
- The front line strip, 24 tiles wide in the middle, is neutral ground neither side can edit.

**Files.** `engine/scenario_session.mjs` (new): ordered edits, digest checks, undo and duel budget. `engine/scenario_transactions.mjs` for a zone limit on each operation. `engine/scenario_lint.mjs` to test exits and starts. `engine/bridge.mjs` to carry edit rows in the ordered room stream. `scenario_editor.gd`, `scenario_canvas.gd` for cursors, locked zones and names. `map_duel.gd` (new) for clock, budget and coin flip. `main.gd` for the entry.
**Art and sound.** Cursor arrows in seat colors. Coin flip made from two existing flags. Last ten seconds use `data/sfx_ping.bin`.
**AI.** None in the builder. For solo practice, generate the opposing half from Map Dials later.
**Test.** `tools/scenario_session_test.mjs` (new): two peers sending crossed edits end on the same digest, late joiners catch up, edits outside a zone fail, and every accepted duel map passes the playability check.
**First slice.** Two people painting terrain together and pressing Playtest. Then the duel.
**Risks.** A secret half sits on the other PC in a lockstep world. In duels exchange only a digest first, then reveal both halves when the clock ends.

## Model Drop: put your own 3D models on the field

*Rank 147 of 153. Fun 7 of 10. Size L, about a week. Needs: custom civ art pipeline, [Share Cards and the Creation Shelf](13-editor-mods.md#share-cards-and-the-creation-shelf). Short name: `model-dropbox`.*

**What the player gets.** Drag a `.glb` file onto the game, choose which unit it replaces, click the turret, barrel and team color parts, and watch it on a turntable. One minute later it is in your army. It changes looks only.
**Why it's fun.** Your own tank, boat or flying sofa rolling into battle is the quickest delight a creator can have. Today it needs command line tools and a full art bake, which stops most people. Enemies keep readable targets because size and unit icon stay fixed.

**How it works, first numbers.**
- File limit 20 MB, 20,000 triangles kept, 4 materials, textures up to 2,048 pixels. Larger models are reduced, with a before and after view.
- Automatic fit: longest side matches the replaced unit's hull within 10%. The maker can go from 0.85 to 1.15, not further.
- Three clicks mark the front, turret and muzzle. If skipped, the front tip fires.
- Checks: at least 8% team color seen from above, no see-through hulls, ground contact within 0.05 tiles.
- Target: import and sprite drawing in under 60 s on the owner's PC, stored at 8 MB or less per unit.
- Multiplayer: others see the normal model unless they already hold the same file. Missing art never blocks a match, because rules do not change.

**Files.** `model_drop.gd` (new) for the wizard, using Godot's runtime glTF reader. `sprite_baker.gd` (new): draws headings in an off-screen view, matching the camera and light in `tools/bake.mjs`. `model_table.gd` and `model_assignments.gd` to assign the result. `library.gd` to show imported models. `visuals.gd` to load sheets from the user folder. `civs/README.md` to describe the easy path.
**Art and sound.** None new. Wrecks and burn marks come from `armor_burnt.gdshader`.
**AI.** None.
**Test.** `tools/model_drop_test.gd` (new): a tiny box model imports, oversize and broken files fail politely, and the same file makes the same sheet. `tools/model_cosmetic_test.mjs` (new): room identity and the state of a 2,000 tick match do not change. On screen, compare facing and size with the original at 8 headings.
**First slice.** Tank only, no turret, solo, cached on disk.
**Risks.** Files from strangers can crash an importer, so check size and structure first and never read linked external files. The in-game light may differ from the baked light; compare side by side. Remind creators to use their own work.

## Proving Ground: the instant what-if battle

*Rank 23 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: scenario preview and playtest path. Short name: `proving-ground`.*

**What the player gets.** A flat test field with a tray of every unit. Paint a red army and a blue army, set epochs and nations, and press Go. Slow it down, rewind to the start, change one thing and run again. A scoreboard says who won, by how much, and which units did the work.
**Why it's fun.** "Could 30 riflemen beat two tanks?" is a question every player asks. Here the answer is a fight you can watch. It is also the place to try forged nations, custom units and rule cards before inviting victims.

**How it works, first numbers.**
- Each side gets up to 150 population. A Fair button fills the other side to equal resource value using an exchange rate of 1 for each resource.
- Fields: open, forest edge, river ford, walled town. Each is 96 x 96 tiles of play space with no economy or fog.
- Speed: quarter, normal, 4 times. Restart returns the exact opening in under 1 s.
- Ten runs: play the same fight with 10 fixed seeds without drawing it. Show wins, average survivors and the closest run, then let the player watch that one.
- Time limit 180 s per fight. The side with more value left wins.
- Three starter riddles ship with it, such as "Stop 4 main battle tanks with 600 resources." Players can save riddles as share cards later.

**Files.** `engine/proving_ground.mjs` (new): builds the armies, runs fights and sums value. `engine/sim.mjs` for a test room flag that skips economy defeat rules. `engine/bridge.mjs` for setup, restart and the ten runs, done in short slices so the window stays alive. `proving_ground.gd` (new) for the tray and scoreboard. `scenario_objects.gd` as a model for placement. `main.gd` for the menu entry. `tools/arena.mjs` can share the value count.
**Art and sound.** All existing. Chalk style start lines from `marks.gdshader`. Use the results screen look.
**AI.** Both sides use attack-move by default. A switch gives one side to the player and the other to the normal war AI.
**Test.** `tools/proving_ground_test.mjs` (new): the same setup and seed give the same survivors, restart equals a fresh start, swapping colors on a mirrored field keeps the winner in 9 of 10 runs, and ordinary matches are unchanged.
**First slice.** Open field, attack-move, Go, Restart and a winner line.
**Risks.** Attack-move undervalues artillery, aircraft and clever play, so say "straight fight" on the result. Ten large fights may take long; show progress and allow Stop. Results will expose balance faults quickly, which is useful.
