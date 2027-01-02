# 10. Interface, controls and accessibility

Checked against the repo first. Already in the game and not proposed again: control groups with a strip, four camera bookmarks, hotkey editor for eight actions, construction finder, housing block planner, repeat worker recruitment, market restock, queues of 25, right-drag formations, sight and weapon circles (O), high contrast health bars, attack, defend and help pings, watch mode with a camera director, clean view (F10).

Two house rules for every idea here. Anything that changes the match is an ordinary order through `World.command`, so all clients agree. Anything that only changes the screen stays in Godot and never enters the sim.

## H-Hour: plan a strike, then launch it all at once

*Rank 36 of 153. Fun 9 of 10. Size L, about a week. Needs: control groups. Short name: `h-hour-planner`.*

**What the player gets.** Press Ctrl+J to enter planning. Orders you give now appear as gold dashed arrows instead of happening. Draw the tank push, the flank, the landing and the air strike, each with an arrival estimate. Press it again to choose "Go now" or "Arrive together", and the whole plan runs.
**Why it's fun.** Real generals plan, and most RTS players only click fast. A slower player can now pull off a three sided attack. The counter is simple: staging troops are visible to scouts, and an early raid breaks the timing.
**How it works, first numbers.**
- One plan per player. Up to 8 groups, 6 waypoints each, 300 units in total.
- Estimated travel is path length divided by the speed of the slowest member, in tiles a second. Example: 49 tiles takes a main battle tank (2.45) 20 seconds and artillery (1.8) about 27 seconds.
- Arrive together holds the faster groups. Here the tanks leave 7 seconds later. Longest hold is 90 seconds.
- Any direct order to a waiting group removes only that group from the plan. A group that is attacked while waiting fights by its own stance.
- No free speed, damage or sight. Planned points in fog use only terrain the player has seen.
- Pausing in solo still lets you plan. Multiplayer planning happens live.

**Files.** `engine/battle_plan.mjs` (new): validate a plan, estimate travel, release groups by tick. `engine/sim.mjs`: accept kind `plan`, store it on the player, call its tick. `engine/bridge.mjs`: pass the new order, report only your own plan, new protocol number. `engine/save.mjs`: confirm the plain plan data survives. `plan_overlay.gd` (new) draws arrows and timers. `main.gd` and `command.gd`: the planning mode and Go button. `field_desk.gd`: a manual entry.
**Art and sound.** Dashed arrows, group numbers and a clock ring, all drawn in code. Reuse the order sound. A short synthesized drum roll for launch can come later.
**AI.** None at first. Later `engine/warfare.mjs` can use the same release for its main army and raids, so bots attack on two sides.
**Test.** `tools/battle_plan_test.mjs` (new): two groups of different speed on open ground arrive within 2 seconds of each other, a direct order frees one group, dead units drop out, a saved plan resumes, and two peers give the same digest. On screen, check that arrows stay readable with 8 groups.
**First slice.** Move and attack-move for control groups 1 to 4, with Arrive together and one Go button.
**Risks.** Traffic and bridges spoil estimates, so show "about". Compute paths once per edit, never per tick. Group release must run in id order.

## Field officers: hand a front to someone else

*Rank 33 of 153. Fun 9 of 10. Size L, about a week. Needs: computer player army code. Short name: `field-officers`.*

**What the player gets.** Put a control group under one of three invented officers and give a single standing order: Hold this area, Raid trade, or Escort this convoy. The officer moves, retreats and reports in plain words. You can take the troops back at any moment.
**Why it's fun.** Large maps become a war with several fronts instead of a clicking contest. You learn to trust, or curse, your officers. Enemies can bait a bold one or starve a careful one.
**How it works, first numbers.**

| Officer | Retreats below | Chases up to | Flaw |
|---|---|---|---|
| Major Ilse Brandt, careful | 60% group health | 4 tiles | Gives up ground early |
| Captain Teo Marsh, steady | 40% | 10 tiles | No special strength |
| Colonel Rook Adeyemi, bold | 20% | 22 tiles | Easy to lure |

- Three officers at once, 60 population each. Hire cost 150 Money each. Changing an order has a 10 second delay.
- Officers decide every 2 seconds, the same pace as computer players. They see only what their owner sees.
- They never build, train, fire nuclear weapons, demolish or spend resources.
- Hold covers a circle of 8 to 20 tiles. Taking a unit back is instant: just give it an order.
- A lobby option turns officers off for a pure skill match.

**Files.** `engine/officers.mjs` (new): three behaviors on the public order path. `engine/warfare.mjs`: move shared target and retreat helpers out so both can call them. `engine/sim.mjs`: hire, assign and tick. `engine/bridge.mjs`, `engine/lobby.mjs` and `engine/match_options.mjs`: report, option and protocol. `command.gd`: officer badge on the group strip. `field_desk.gd`: report lines.
**Art and sound.** Three drawn portraits. Start with colored rank badges. Text reports first: "We are holding, but I have nine tanks left."
**AI.** Bots do not hire officers. They already manage several groups. Bots may respond to raids as they do now.
**Test.** `tools/officers_test.mjs` (new): each retreat limit fires, no officer targets unseen units, a direct order releases the unit in the same tick, save and load keep the assignment, and two peers match.
**First slice.** Captain Marsh with Hold this area only.
**Risks.** An officer that plays too well replaces the player, so it gets no focus fire or ability use. Lost troops will feel unfair unless the report says why.

## Army blueprints that refill themselves

*Rank 12 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: production queues. Short name: `army-blueprints`.*

**What the player gets.** Select an army and click Save as blueprint. It records the mix, for example 2 rifle squads, 6 main battle tanks, 2 artillery and 1 mobile AA gun. Turn on Refill and idle factories train what is missing, then send it to the group's meeting point.
**Why it's fun.** You decide what kind of army you run, not which button to press for the fortieth time. The danger is a stubborn recipe: a smart rival sees six tanks every time and sends attack helicopters.
**How it works, first numbers.**
- Five blueprints, each up to 12 unit kinds and 150 population. One can refill at a time per control group, two in total.
- Missing units are checked every 3 seconds. At most one job is added per idle factory per check, and a refill never places more than 2 jobs in one queue.
- Normal prices and times. The example needs 742 Food, 72 Money, 1,008 Steel and 502 Oil from empty. Six tanks at 105 Steel and 50 Oil, two guns at 150 and 85, and one AA at 78 and 32 make up the vehicle cost.
- A reserve slider keeps 0, 500, 1,000 or 2,000 of every resource untouched. Default is 500.
- Player jobs always go first. Refill stops when a needed building or study is missing and names it.
- New units gather at the meeting point until 30% of the gap or 5 units are ready, then walk together.

**Files.** `engine/blueprints.mjs` (new), using the patterns in `engine/recruitment.mjs`. `engine/sim.mjs`: save, toggle and tick, plus the meeting point on delivered units. `engine/squad_production.mjs`: count a squad once. `engine/bridge.mjs`: private report and protocol. `blueprint_panel.gd` (new) opened from `command.gd`. The names live in the local profile in `main.gd`.
**Art and sound.** Reuse unit icons and the production sound. Show a small ring that fills as the army returns to strength.
**AI.** None. `engine/forces.mjs` already picks units to answer what it has seen.
**Test.** `tools/blueprints_test.mjs` (new): a lost tank is replaced once, reserves are never crossed, two factories do not both order the same missing unit, canceling stops new jobs, and a save keeps the count.
**First slice.** One blueprint, one Refill button, default reserve of 500.
**Risks.** Double ordering is the main bug, so count living, queued and walking units in one place. Automation must not beat a good manual player on speed.

## Town stamps: place a whole neighborhood

*Rank 82 of 153. Fun 8 of 10. Size L, about a week. Needs: walkable building plans. Short name: `town-stamps`.*

**What the player gets.** Drag a box over part of your base and save it as a stamp. Later, turn it, see the full price, and place it as unstarted plans for your workers. Stamps have short share codes, so friends can trade their best farm ring or airfield fortress.
**Why it's fun.** Designing a neat base is a game of its own. It also lets players express a style and reuse it under pressure. A copied layout is a readable layout, so rivals learn where its weak corner is.
**How it works, first numbers.**
- Up to 24 structures in a box of 40 by 40 tiles. Twelve saved stamps. Four turns where the building allows it.
- Full normal price is paid on placement, like today's plans. Civil plans keep their existing refund rules. Military plans follow the normal cancel rules.
- "Place what I can" skips blocked lots and stops at the first lot that is too expensive. Skipped lots stay as red outlines on your screen for 60 seconds.
- Not allowed in a stamp: headquarters, silo, wonders, bridges, oil pumps and naval buildings, because the site decides those.
- Example: 1 barn and 6 fields costs 295 Timber. A barracks, 2 guard towers and 6 reinforced walls costs 373 Timber and 352 Steel.
- Buildings change to your nation's model. Locked buildings are skipped with a reason.

**Files.** `engine/stamps.mjs` (new): quote, snap and place, following `engine/housing_planner.mjs`, which today is limited to solo Standard. `engine/sim.mjs`: kind `stamp`. `engine/plan_receipts.mjs`: reuse, no change expected. `engine/bridge.mjs`: preview, size check and protocol. `stamp_book.gd` (new): library and codes, with the strict checks seen in `setup_share.gd`. `main.gd`: capture and ghost preview.
**Art and sound.** Existing building ghosts. A paper stamp sound can be synthesized later.
**AI.** None at first. Later, hand made stamps could give `engine/city.mjs` better looking towns.
**Test.** `tools/stamps_test.mjs` (new): quote equals charge, overlap and fog cases are refused without leaking hidden buildings, turned lots fit, a bad code is rejected, refunds are exact, and peers match.
**First slice.** Farm and house stamps only, no turning, all or nothing placement.
**Risks.** Wall ins can trap units, so run the normal site checks on each lot. A new order must keep its packet small: send building id and offset only.

## War map pen: draw the plan for your allies

*Rank 30 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: teams. Short name: `war-map-pen`.*

**What the player gets.** Hold the accent key beside 1 and draw. A fast stroke becomes a clean arrow, a closed stroke becomes a zone, and a click drops a numbered flag. Allies see it on the ground and minimap in your color. Short labels such as "Mine", "Meet here" or "Trap" can be attached.
**Why it's fun.** One big arrow explains more than three chat lines. It also creates the best team stories, including the heroic arrow that nobody followed. Enemies never see drawings, so there is no counter beyond beating the plan.
**How it works, first numbers.**
- A stroke is simplified to at most 24 points and 120 tiles. Each player keeps 6 strokes and 9 flags. The oldest disappears first.
- Drawings fade after 45 seconds. Pin keeps one until removed, with 2 pins each.
- Limit: 4 drawings in 10 seconds. Players can mute one ally's pen.
- In solo, drawings are private notes. In Watch a Match, they are local and can be used to explain a battle.
- A drawing never reveals ground, units or height that the viewer has not scouted.

**Files.** `engine/sketches.mjs` (new): bounds, limits and expiry by tick. `engine/sim.mjs`: kind `sketch`, handled before the check for selected units, like chat. `engine/bridge.mjs`: send allied drawings only, new protocol. `map_pen.gd` (new): capture and smoothing. `main.gd` and `command.gd`: ground and minimap drawing plus input. `field_desk.gd`: mute and manual text.
**Art and sound.** Code drawn chalk lines with a dark edge. A soft synthesized chalk tick, at most once a second.
**AI.** First version: none. Second version: an allied computer player treats an arrow that ends on a visible enemy base as a request. It answers Yes, or "I need 60 seconds", using its existing army plan in `engine/warfare.mjs`.
**Test.** `tools/sketches_test.mjs` (new): 25 points are rejected, rate limits hold, enemies receive nothing, expiry is exact, rejoin keeps pinned drawings, and peers match. On screen, test at 1280 by 720 with 6 allies drawing.
**First slice.** Arrows and zones on the minimap only, with fading.
**Risks.** Rude drawings and clutter. Mute, fast fading and small limits solve most of it. Draw in one mesh, not one node per point.

## Command wheel, with a gamepad cursor to follow

*Rank 51 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: nothing else. Short name: `command-wheel`.*

**What the player gets.** Hold the period key or a side mouse button to open a ring of eight choices around the pointer. Over ground with troops selected it offers Attack-move, Patrol, Guard, Stand ground, formations and Stop. Over an enemy with nothing selected it offers team messages such as "Target this", "Too strong" and "I need anti-air". Release to choose.
**Why it's fun.** Less hunting in the corner of the screen means more time in the battle. Good flick habits feel great. The ring is smaller than the full command panel, so learning the panel still matters.
**How it works, first numbers.**
- Opens after 0.12 seconds, 8 slots, 110 pixels radius at 720p. A flick made sooner chooses without showing the ring.
- Three pages: orders, formation and stance, team words. The wheel button changes page.
- Team words are 12 fixed lines, so they can be translated and muted. Limit 3 in 10 seconds. Each uses the existing ping report with one extra word code.
- The match never pauses in multiplayer. Solo may slow to half speed as an option.
- Gamepad stage: left stick moves a magnetic cursor at 900 pixels a second, right stick moves the camera at 24 tiles a second, left trigger opens the wheel, and the shoulder buttons cycle control groups. Holding A for 0.25 seconds draws a selection circle from 2 to 9 tiles.

**Files.** `command_wheel.gd` (new): slots, flick and drawing. `main.gd`: open and release input, then gamepad input in the second stage. `command.gd`: reuse the existing button actions so rules stay in one place. `hotkeys.gd`: let the key be changed. `engine/dispatch.mjs` and `engine/bridge.mjs`: word code on pings, new protocol. `project.godot` needs no change for basic gamepad events.
**Art and sound.** Reuse command icons. One synthesized soft click per slot.
**AI.** None at first. Allied bots can later answer "I need anti-air" from `engine/forces.mjs`.
**Test.** `tools/team_words_test.mjs` (new) for codes, limits and privacy. `tools/command_wheel_test.gd` (new) for flick direction, screen edges and disabled orders. Play one full match with a gamepad only.
**First slice.** Orders page only, mouse and keyboard, no protocol change.
**Risks.** Every free looking letter is already a command card key, so stay off letters. A gamepad player needs the wheel to cover building menus before the mode is honest.

## War photographer: photo mode with a front page

*Rank 31 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: solo pause. Short name: `war-photographer`.*

**What the player gets.** Press F12 in solo or Watch a Match. Time stops, the interface vanishes, and you can move in close, choose a look and frame the shot. Save it plain, as a poster with the commander's name, or as the front page of an invented paper, The Sapphire Courier.
**Why it's fun.** Explosions and thrown soldiers deserve to be frozen and shown around. The front page turns a silly disaster into a keepsake. It costs the player nothing and gives no battle advantage.
**How it works, first numbers.**
- Zoom from 0.5 to 4 times the normal view. The camera keeps its usual angle, because vehicles and buildings are partly flat pictures made for it. No orbit in version one.
- Six looks: natural, cold war film, night watch, sand, black and white, blueprint. Brightness, tilt up to 8 degrees, and edge blur sliders.
- Shapes: 16:9, 4:3, square and 9:16. Saved at up to 3840 pixels on the long side to `user://photos/`.
- Front page has 30 headline patterns filled from real match facts. Examples: "ARMOR STALLS AT RIVER CROSSING" and "GENERAL DENIES LOSING THE COW".
- Fog stays exactly as the player sees it. Player names are hidden unless switched on.
- Online players use it from the finished battlefield after the match.

**Files.** `photo_mode.gd` (new): controls, hidden interface and capture through a SubViewport. `photo_look.gdshader` (new). `front_page.gd` (new). `main.gd`: entry key, pause request, zoom exception and exit restore. `watch.gd`: share the clean view behavior. `hotkeys.gd`: today F12 may be chosen for other actions, so respect an existing binding.
**Art and sound.** One newspaper masthead and paper grain, made in code. A synthesized shutter click.
**AI.** None.
**Test.** `tools/photo_mode_test.gd` (new) for exact camera and pause restoration, file size and name hiding. Add `tools/front_page_test.mjs` (new) with a small headline data file to check that each pattern has all its facts. Inspect close shots of soldiers, tanks and a nuclear blast.
**First slice.** Freeze, zoom, three looks and Save as PNG.
**Risks.** A 4K capture can use much memory, so step down to 1920 if it fails. Close zoom will expose rough models. Limit the zoom by what looks good.

## Clear Battlefield: sight, text and sound for everyone

*Rank 149 of 153. Fun 6 of 10. Size L, about a week. Needs: nothing else. Short name: `clear-battlefield`.*

**What the player gets.** A first launch card asks three quick questions with a live sample battle: can you tell these teams apart, can you read this, can you hear this? It then sets team colors, badges, text size, captions and flash strength. All settings also live on one Options page.
**Why it's fun.** Nobody enjoys losing because red and green tanks looked the same. Relation colors also help everyone in an eight player fight: you blue, allies teal, enemies orange.
**How it works, first numbers.**
- Team colors: original, 12 color safe set, or relation mode. Each seat also gets one of 12 shapes, such as square, star, wave or double bar, on the ground ring and minimap dot.
- Text and panel scale: 100%, 115%, 130% and 150%. At 130% and up, long side panels use tabs instead of covering more map.
- Sound captions: up to 3 lines with an arrow toward the source. Example: "Artillery, left" or "Workers attacked, north". Each stays 2.5 seconds. Only sounds the player could already hear are written.
- Flash strength 0%, 25%, 50% or 100%. At 0%, a nuclear flash becomes a slow fade over 1.5 seconds. Camera motion gets the same slider.
- Hold or press choice for box selection and other long presses.
- These settings are local. Other players are not told.

**Files.** `clear_view.gd` (new): palettes, shapes and saved settings. `visuals.gd`: use its existing palette remap while keeping the original. `command.gd`: minimap shapes and font scale through `txt`. `main.gd`: options page and window scale. `field_sound.gd`: caption events where a sound is actually accepted. `blast.gd` and `operation_vfx.gd`: flash limit. `health_display.gd`: keep as is and link to it.
**Art and sound.** Twelve simple code drawn badges. No new sounds.
**AI.** None.
**Test.** `tools/clear_view_test.mjs` (new) over a shared palette data file: measure the difference between all 66 color pairs under three common color vision simulations, with a fixed minimum. `tools/clear_view_test.gd` (new) checks each panel for text outside its box at every scale at 1280 by 720.
**First slice.** Relation colors, seat shapes on the minimap and the flash slider.
**Risks.** `command.gd` places much text by fixed pixels, so scaling is most of the work. Ask players with different sight to test it. Do not call it done from simulations alone.

## War Room: a second screen for map and broadcast

*Rank 112 of 153. Fun 7 of 10. Size L, about a week. Needs: watch mode. Short name: `war-room-screen`.*

**What the player gets.** Open a second window with a large map, production lines, hero status and recent reports. Click the big map to move the main camera. A broadcast layout for Watch a Match shows both sides' armies, resources and power points beside the action.
**Why it's fun.** A giant map on the next monitor makes you feel like a commander. Streams become easier to follow. Players with one monitor lose no information, because the window only shows facts already available elsewhere.
**How it works, first numbers.**
- Three layouts: Commander, Logistics and Broadcast. Smallest window 800 by 450.
- Map refreshes 5 times a second and lists 2 times a second. Target cost is under 2 milliseconds a frame on average on the test PC.
- Commander shows up to 20 producers, 10 control groups, 8 recent reports and hero recharge.
- Broadcast compares two chosen players or two teams: population, army value, workers, five resources and the last 5 losses.
- Streamer privacy hides room codes, chat and player names. An optional 60, 120 or 180 second delay applies to the Broadcast window of a live match that the streamer plays. It delays this window only, and says so clearly.
- Watch mode is currently only for computer players. Human spectating belongs to the multiplayer plan.

**Files.** `war_room.gd` (new): a Godot Window and its three layouts. `broadcast_board.gd` (new): comparison view and delay buffer. `main.gd`: open, focus, close and share the current snapshot. `command.gd`: move minimap drawing into a reusable function. `watch.gd`: supply both chosen players. No engine change, because `engine/bridge.mjs` already filters the snapshot and builds the watch board.
**Art and sound.** Reuse icons, fonts and minimap textures. No sound.
**AI.** None.
**Test.** `tools/war_room_test.gd` (new): closing it never closes the game, no hidden enemy field is shown, clicks move only the camera, and the delay buffer stays bounded. `tools/broadcast_board_test.mjs` (new) checks the board fields from one recorded world.
**First slice.** Commander layout with the large map, clickable camera and 8 reports.
**Risks.** A second window can hurt frame rate on weak graphics cards. Keep it off by default and share textures. A delay needs compact rows, never full snapshots.

## Face-off card: size up the fight before you commit

*Rank 53 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: unit counters. Short name: `face-off-card`.*

**What the player gets.** Select your force, hold Alt and hover a visible enemy group. A small card shows a tug of war bar from Bad to Strong, the two biggest reasons, and the best answer you can build now. Choose two units in the tech tree to compare them in the same style.
**Why it's fun.** New players learn counters in the moment. Experts get a fast gut check but must still judge position, range and timing. The card can be fooled by troops hidden in fog, so scouting and ambushes stay powerful.
**How it works, first numbers.**
- Counts your selected fighters and visible enemy fighters within 10 tiles of the hovered unit. Current HP matters. Unknown troops are never counted or hinted at.
- Five bands from the existing force estimate: below 0.6 Bad, 0.6 to 0.85 Risky, 0.85 to 1.2 Even, 1.2 to 1.7 Good, above 1.7 Strong. No exact win percentage is shown.
- Example reason: "Your rifles cannot hit flying planes." Example advice: "2 mobile AA guns, 156 Steel, 64 Oil." Those are two at 78 Steel and 32 Oil.
- Direct unit comparison shows HP, speed, range, damage a second, sight, price and population. Main battle tank: 370 HP, 2.45 speed, 6.7 range. Tank destroyer: 246 HP, 2.7 speed, 9 range.
- Updates twice a second while hovered. Limit 150 against 150 units. A lobby option can turn battle estimates off. Plain stats stay available.

**Files.** `engine/face_off.mjs` (new): bands, reasons and advice using `dps`, `force` and `odds` in `engine/counters.mjs`. `engine/bridge.mjs`: a local read only request using the player's visible units. `face_off_card.gd` (new). `main.gd`: Alt hover. `guide.gd`: two unit compare. `engine/lobby.mjs` and `engine/match_options.mjs`: option to disable it, new protocol for that option.
**Art and sound.** Existing unit portraits and icons. Three code drawn arrows. No sound.
**AI.** None. Bots already use the same force estimate.
**Test.** `tools/face_off_test.mjs` (new): attack helicopters beat main battle tanks with no air defense, rifles score zero against flying planes, hidden units never change the answer, and advice names only units the player can train. Compare 40 simple simulated fights and require the favored side to win at least 30.
**First slice.** Two unit comparison in the tech tree, then the live card without advice.
**Risks.** A rough estimate can sound like a promise, so use bands and a "visible forces only" label. Alt click is already a ping. Hover must never consume that click.
