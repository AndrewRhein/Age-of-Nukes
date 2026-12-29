# Age of Nukes

[Game vision and proposed balance rules](VISION.md) · [Current playable roster](ROSTER.md) · [PC playtest backlog and completed changes](TODO.md) · [Create a civilization](civs/START_HERE.md) · [BFME2 visual reference](references/BFME2.webp)

PC real-time strategy game. This repository is the editable source for the desktop version. To play the portable Windows build, extract the entire game archive and open **Age of Nukes.exe** beside the PCK and engine folder. Choose **Single Player** on the main menu to open the game setup screen. Pick the game mode (Standard 1970s opening, **Conquest** with an established base, **City start** with Modern Day equipment, **Frontline**, **Regicide**, **Death Match**, **King of the Hill**, **Wonder Race**, **Defend the Wonder** or the 2,000-unit benchmark), then each seat's nation, colour and team, one of twelve maps (including Heartland, a broad city-building landscape with four reservoirs, three island maps, and Great Desert, Desert Oasis and Dune Sea), map size, difficulty, starting resources, starting era, population limit, victory condition (Conquest, Headquarters or Time limit), reveal map, game speed and god mode. The preview shows the map shape and the start positions. The setup fills the whole screen, with up to twelve seats. **+ Add player** opens the next seat, the × on a row removes it, and the numbered team button steps through teams 1 to 6 with each click (right-click clears it). The screen remembers your last settings. **Model Library** holds the 3D unit study and the list of all models. In **Options → Health bars**, High contrast replaces the red/green health palette with a bright cyan fill and dark amber track, and doubles the thickness of selected field health bars. This is a local display preference and does not alter teams or match rules. **Options → Ground appearance** chooses the map default, green grass, dry grass, desert sand or snow for your own display and setup previews, without changing the terrain rules or vegetation.

Each human and computer player starts with a different random hero at headquarters. The match seed determines the draw from 37 models. A replacement trained at headquarters keeps that player's identity and the same two-bomber strike. Preview the heroes in **3D Unit Study → Hero**. In a match, click the portrait beside the idle-worker shortcut or press **F7** to find your hero. The card shows health, readiness and replacement training. It also follows your hero into a transport or garrison. When a fallen hero has no replacement yet, F7 selects headquarters. Every hero starts at Leadership level 1 and can reach level 4. Park the hero within seven tiles of friendly worker drop-offs: each Food, Timber or Steel delivered there grants the hero one XP per resource. Levels unlock at 75, 225 and 450 XP and are retained when the hero is replaced. When the hero is resting and has not recently been hurt, Community Stewardship adds 5%, 10% or 15% to nearby Food and Timber deliveries at levels 2, 3 or 4. Bonus resources do not themselves earn leadership XP or Exchange wing commission. A resting hero that has not taken damage in five seconds helps up to six wounded workers recover at 0.5/1/1.5/2 HP per second by rank (no military healing, workers must not be defending or recently hurt, no stacking with a hospital). The hero panel shows the progress and whether support is active. Select the hero to see its green support radius on the ground (dimmed while inactive); O toggles this along with the sight display.

## Shared rules and art handoff

[ROSTER.md](ROSTER.md) lists every trainable unit, the operator-launched drone, the sea mine and all buildings with stable IDs, production sources and current visuals. All nations share one baseline, listed in the nations array of [engine/roster.mjs](engine/roster.mjs). [engine/doctrine.mjs](engine/doctrine.mjs) holds what each one does differently. Current numbers are provisional.

- Edit class data, costs, vision and production in `engine/roster.mjs`. Preserve IDs even if the art or display name changes. Several classes deliberately share a temporary visual family.
- [art/illustrated.webp](art/illustrated.webp) contains the 96 px HUD sprites. Keep its cells in the same row order as `ICON_ROWS` in [command.gd](command.gd). Equipment upgrades use the base unit and a tier badge. Placement previews still use model art. After importing, run `godot --headless --script tools/icons_test.gd` to check atlas padding and roster coverage.
- **Building art:** [vehicle-models/building-standard](vehicle-models/building-standard/README.md) sets the look of every building. Read it before you make or change one. [REBUILD.md](vehicle-models/building-standard/REBUILD.md) tracks which buildings follow it.
- [tools/kit.mjs](tools/kit.mjs) selects shared assets by gameplay ID from the three model folders under `vehicle-models`. It bakes mobile meshes, turning weapons, muzzle offsets, fixed building sprites, infantry animation sheets and HUD portraits. Source files stay independent of gameplay. Keep the named pivots and sockets in sync when changing a model. Commit generated `engine/mounts.mjs` with the catalog.
- **National bonuses:** [engine/doctrine.mjs](engine/doctrine.mjs) lists each nation's bonuses, its own units and what it cannot build. `spec(player, kind)` gives that nation's numbers for a unit or building; engine code must ask it instead of reading `types` for cost, time, health, speed, damage, range or blast. The baker writes the same numbers to `national` in `data/atlas.json`, where the client reads them with `spec` in `command.gd`. The setup screen and the technology tree show the `text` lines. The United Kingdom has no bonuses yet. The heavy bomber (United States, Israel), super heavy tank and super heavy artillery (Germany) have models in `vehicle-models/special`; Iran's two one-way drones borrow the models named by `look` in the roster. `node tools/doctrine_test.mjs` checks every bonus. Sea mines are in [engine/mines.mjs](engine/mines.mjs), the French shared targets and shell dodging in [engine/scorpion.mjs](engine/scorpion.mjs).
- **National art:** regular nations share one appearance per universal unit in matches. The national sets below provide alternatives in 3D Unit Study. A nation in `engine/roster.mjs` uses the shared models until a folder under `vehicle-models` holds a `nation.mjs` for it. Russia, France, Israel, Iran, China and Japan each have one. Russia has its own soldiers, aircraft, ships and buildings, and shares the land vehicles, which are Russian machines. France, Israel and Iran have their own of everything, land vehicles included. China has its own of everything but the scout dog. Japan has its own units and shares the buildings. Iran also has its own one-way drone (role `fpv`) and a transport helicopter with two main rotors: tag the front one `rotor` and the rear one `rotor2`. To add another, copy [vehicle-models/russia/nation.mjs](vehicle-models/russia/nation.mjs), list which model plays which role, and add the building files under `vehicle-models/building-standard/<nation>`. A role you leave out keeps the shared model. The baked meshes are stored compressed (`tools/mesher.mjs`), because installed launchers refuse an update of more than 1 GiB unpacked or 512 MB to download; `tools/desktop.sh` stops a build that is larger. Each nation adds about 60 MB. Bake the building sprites with `node vehicle-models/building-standard/bake/bake.cjs nation=<nation>`, then run `node tools/bake.mjs`, or `node tools/bake_nation.mjs <nation>` for that nation alone. `godot --headless --script tools/nations_test.gd` checks every nation with its own art.
- The `art` field chooses a fallback visual family. Buildings use their own ID or an `img` tile in the town sheet. Mesh definitions and poses live in `tools/models.js` and `tools/abrams.js`. Bake them after editing. Keep the contact point at ground level and verify turret pivots, muzzle tips, team tint, recoil and shadows at gameplay scale.
- `visuals.gd` handles rendering, animation and lower-detail representations. `command.gd` handles the resource strip, portrait and command grid, production, roster and minimap. Check portraits in both production and selection panels when replacing a model.
- `engine/sim.mjs` runs the fixed 10 Hz simulation. `engine/formations.mjs` assigns facing-relative destination slots. `engine/bridge.mjs` sends visibility-filtered state over a private local connection to `main.gd`. `motion.gd` samples position and angle between snapshots each rendered frame. The field uses a fixed orthographic 2:1 view. Model inspection has independent controls.

## Run from source

Use Godot 4.8 and Node.js 22 or newer. The offline model baker uses the pinned Three.js and pngjs packages. The packaged game needs neither. On Windows place a copy of the Windows Node runtime at `engine/node.exe` before running from the editor. On Linux make node available on PATH. Run these commands from the repository root.

```sh
npm ci --prefix vehicle-models/tools --ignore-scripts --no-audit --no-fund
node tools/bake.mjs
godot --headless --import
godot
```

The bake generates the untracked mesh binary and image sheets, data/atlas.json, data/models.json and ROSTER.md. Building sprites in art/buildings/ come from vehicle-models/building-standard/bake/bake.cjs and are committed; see vehicle-models/building-standard/REBUILD.md. Repeat the bake after changes to definitions or models. Commit the updated catalog and roster alongside source changes.

Finished art is kept in `.bake/` and reused while everything behind it is the same: a unit (the shared set or one nation) bakes again only when a model, picture, script or unit number that it used has changed. `tools/bake_cache.mjs` records what that is, so there is no list to keep up to date. `BAKE_FRESH=1 node tools/bake.mjs` bakes everything.

## Custom civs

**Creating one with another chat?** Start with the [copyable brief and workflow](civs/START_HERE.md), then use the [illustrated art guide](civs/ART_GUIDE.md) and [role checklist](civs/ROLES.md).

Anyone can add a civ of their own: one folder in [civs](civs/README.md) with a text file, and as much art as they like. They come after the built-in nations in every nation list. The `custom-civs` branch collects them. Built-in nations, their art and their numbers are the same with and without custom civs.

[engine/civs.mjs](engine/civs.mjs) reads the folders and turns each into a doctrine. [tools/bake_civ.mjs](tools/bake_civ.mjs) draws their art into `data/civ-<key>.json` and [tools/civ_join.mjs](tools/civ_join.mjs) writes the list that [civs.gd](civs.gd) adds to the game. The installed game ships without them: at the main menu it compares its civs folder with the `civs` release, which [the workflow](.github/workflows/civs.yml) fills from the `custom-civs` branch, and downloads what is new. A civ file may hold only art and plain data (`harmless` in civs.gd). Players only meet in rooms when their civs are identical: the room protocol carries a fingerprint of them.

## PC updates

Every push to main runs [desktop.yml](.github/workflows/desktop.yml), which publishes the update when all checks pass. It carries finished art and imported pictures over from the last build. The checks are listed in `tools/desktop.sh`, one line each, and `tools/checks.mjs` runs them side by side; add a new test there. To rebuild everything, run the workflow by hand on main with **Rebuild everything** ticked. A run on another branch tries the build without publishing. The log ends with a fingerprint of the pack's contents: the same fingerprint means the same files.

## Play

- Right-click to move, gather, repair, board, attack or set a rally point. Shift queues waypoints or construction. X then click sends an attack-move. Delete removes one of your selected units or buildings; hold it to keep deleting, faster the longer it is held. An unstarted building plan is refunded. Stop has its own button.
- A move sends out a green ripple with a fading dot for each assigned formation slot. Attack-move uses red. Right-click an enemy for a red flash that tracks its visible position. Near the map edge, the whole formation shifts inward to keep its spacing. Obstacles can still change where units settle.
- Right-click a friendly transport with infantry selected to board. The nearest units fill it and the rest walk to the next nearest transport with seats; the transport drives, sails or flies to meet them until it is full or everyone is aboard. Trucks, personnel carriers, landing craft and transport helicopters carry infantry and workers only. Transport aircraft also take vehicles: capacity is 32 slots, a soldier takes 1, a recon vehicle 3, a personnel carrier or light tank 4, a main battle tank or artillery piece 6 and a heavy tank 8. A transport helicopter sets down to load and unload. A transport aircraft lands on a straight strip of open ground near the troops, rolls to a stop, loads, and takes off again; Unload lands it on clear ground ahead. On the ground it can be hit by ground fire. A loaded transport lights a row of cabin windows on its roof, one more for each share of its capacity filled. A helicopter picks one clear spot, comes down slowly over 2.6 seconds, waits for the squad to climb in, then rises once.
- Armed units with nothing to do move to attack any enemy they can see, and so do units on an attack-move. Stand ground units fire only at what comes into range, and No attack units hold fire. Workers, medics, trucks and other unarmed units never go looking for a fight.
- Units choosing their own opponents prioritize a recent attacker within their engagement area. A direct attack stays on that enemy until it dies or you replace the order, even if the path temporarily closes or the enemy boards a transport. Passive and stand-ground settings still limit automatic reactions. Shift-queued bomber drops retain their one-drop-per-target behavior.
- City start includes an advanced shipyard and two sample submarines. They dive to fire and resurface after disengaging. Submarines keep to deep water and stop at the edge of the shallows. Select Dive to stay underwater for up to 30 seconds. A full recharge takes 15 seconds. Dive is greyed out, with the reason in its tooltip, while the boat recharges, when it is already under, or in shallow water within about two and a half tiles of the shore, where a submerged boat also surfaces and fires from the surface. Sonar escorts can attack submerged boats. Radar and sonar mark contacts on the minimap. Firing leaves a two-minute marker at the firing position when the target leaves sight. Submarine missiles throw up a visible blast when they hit.
- The attack submarine is the Virginia class (N-038) and fires torpedoes. The missile submarine is the Ohio class (N-004) and opens its 24 covers in alternating banks. In the 3D viewer, select Missile submarine and press Fire to inspect a launch.
- A full tank gives 96 seconds of fixed-wing fuel before accounting for the return reserve. Each airfield supports twelve fixed-wing aircraft including reservations in production. New planes wait inside the hangar behind sliding doors, which open only for a plane about to roll out or one arriving. Select the airfield and click a ready plane beside **Launch** to send it out, or use the panel's **Send all aircraft**, **Send fighters** (fighters and strike fighters) or **Send bombers** (bombers and ground attack aircraft) buttons and right-click a destination or target. A plain right-click with the airfield selected sends every plane based there and sets the rally point. Set a rally point before takeoff to direct its first flight. Hover over the aircraft count for health bars in the flight roster. Hover over a ready plane for its current and maximum HP. This playtest draws fixed-wing models at 85% of the base sizes below, so a fighter appears about 2.17 tiles long. Helicopters and drones retain their original sizes. One plane can use the runway at a time. Aircraft are vulnerable to ground fire until liftoff and after touchdown. A bomber carries three bombing runs, each a stick of six bombs walked along the run line. Strike fighters drop a stick of three bombs on each pass at a surface target and use the gun against aircraft. Shift-click to assign successive targets. Aircraft reserve fuel for a return, disappear into the hangar for five seconds, then launch again. A carrier provides three alternate berths and an emergency strip provides one. Loss of the last reachable runway can cost a plane. Drones require no runway. Helicopters and drones need no fuel.
- Watch a Fighter or Strike fighter take off and turn. Each tailplane pivots separately in a bank. Fixed-wing aircraft lift their noses near the runway end, extend gear on a clear final approach and flare before touchdown. A dashed line under a selected plane marks its position on the ground. Centering the camera or double-tapping its control group frames the aircraft and its ground position when both fit. Airborne status still determines which weapons can engage them.
- Aircraft that return to an airfield repair their damage in its hangar while they refuel and rearm. They remain vulnerable on the runway.
- Aircraft launched without orders circle their base. A rally point or move command sends them elsewhere. Stop ends the current orders and starts a local orbit. Fixed-wing aircraft never stop in the air. Each type has a real turning radius, from tight fighter turns to wide bomber turns. Fighters and strike fighters attack in strafing passes: they fire only while the target is in the nose cone, overfly it, extend and come around for another pass. Bombers release on a straight run over the target and the bombs fall for almost a second before they hit. Select bombers and use **Attack ground** to carpet a point until stopped. Only helicopters and drones can hover. Every aircraft owns its airspace the way ground units own theirs: planes and helicopters sent to one point, circling one field or holding for one runway ease apart instead of stacking. Paths can still cross briefly. Covering fighters each fly their own ring around the base. Landing aircraft line up on a straight final before touchdown and go around if the runway is blocked. All aircraft share one size ladder in `visuals.gd` (`AIR_LENGTH`): each type's real overall length, rotors included, sets its on-screen size by the 0.55 power, so a Chinook-class transport helicopter sits between a fighter and a bomber and an attack helicopter matches a fighter. A fighter keeps its 2.56-tile footprint, and the runway taxi scale accounts for the new size. Returning aircraft fly a holding pattern while the runway is busy. The lowest-fuel aircraft nearby gets the next approach, and planes on final have priority over departures.
- Choose **Frontline** to jump straight into a two-army battle on Sapphire Coast. Both players also have functioning Conquest cities. Press H to jump back to your headquarters.
- Select your unarmed hero and choose **Bomber strike** in the bottom-left panel. Left-click a point inside the hero’s sight ring to send two heavy bombers. The strike recharges in 45 seconds of game time. If the hero dies, a replacement trained at headquarters inherits the time left.
- Select mortars, self-propelled artillery, rocket artillery or bombers and use **Attack ground** to bombard a point until stopped. A rocket launcher fires three rounds per salvo. Shots land where aimed, so an advancing group can avoid damage. Mortars reach 12 tiles. An ordinary move allows drive-by fire. Artillery holds at firing range on attack-move. Tanks keep advancing and firing.
- Every infantry role uses its own jointed model with 31 poses for movement, bracing, firing and falling. Riflemen and FPV operators have 24 directions. The other nine roles have 16. The bake checks all 5,952 frames for clipped edges. Stand Ground makes mobile infantry kneel when stationary. The mortar team carries its tube while moving and sets it down to fire.
- Vehicles are drawn as pictures in a match. [pictures.gd](pictures.gd) photographs the hull and turret of each kind from 64 sides on the player's own graphics card when it first appears, with the paint, light and depth of the real model, and [crowd.gd](crowd.gd) draws all of a kind at once. Barrels stay models so that they lift and recoil. A closer view than a match allows uses the models. `tools/grain.mjs` writes the noise the paint reads.
- Every round is a lit 3D object in the field ([projectiles.gd](projectiles.gd)) that leaves the firing unit's real muzzle: the barrel tip after the turret has traversed, a ship's gun, a soldier's weapon, an aircraft's hardpoint or a tower's gun. The round matches the weapon: tanks, tank destroyers and anti-tank guns fire a sabot dart with a tracer, autocannons and machine guns fire tracer bursts, rifles single tracers, anti-tank infantry rockets with a smoke trail, aircraft and helicopters missiles (helicopters alternate with gun bursts), air defense climbing missiles with white trails, warships naval shells or missiles against aircraft. Direct fire flies flat and straight. Only indirect fire arcs: howitzers raise their barrels and lob shells, mortars lob high, rocket artillery raises its pod and fires rockets with dense trails, and bombs fall forward from the bomber. Muzzle blasts, smoke and explosions are drawn in the same scene, so nearer units and buildings hide them. Damage lands when the round arrives, for every weapon. Direct fire follows its target and never misses; a target that dies or boards a transport first is not hit. Indirect fire lands where it was aimed.
- A nuclear launch opens the silo doors and vents steam while the Minuteman III rises on its elevator. At ignition smoke floods the pad, the missile hangs on its flame until the point of no return, then climbs ever faster into a smoke column that lingers. Seconds before impact the warhead falls steeply out of the sky with a glowing re-entry trail, and the detonation throws up a fireball, a mushroom cloud and a dust shockwave.
- Click or drag across any member of a trained rifle squad to select all deployed members. One white outline follows the outside of the squad, including on hover. A full squad marches five across and three deep. Riflemen can slip past friendly infantry, narrow their ranks through gaps, and straighten the formation when they arrive or you press Stop. A parked vehicle or held position can keep a spot occupied. Its portrait shows combined health and the number deployed. Shift-click the portrait to remove the whole squad from a group. Each rifleman still moves, fires and takes damage independently. Delete removes one soldier per press. Starting riflemen without a squad remain separate.
- Formations belong to each unit. Every unit starts in Line and keeps the last formation you chose for it. Choosing Line, Box, Staggered or Flank re-forms the selected units where they stand, around their centre and facing their current heading. A group move uses the most common formation among the selected units (Line wins a tie), and the command panel highlights that one. A group marches at the pace of its slowest member: stragglers catch up and the leaders ease off. Vehicles turn to face the formation when they reach their slot. Aggressive units close on visible targets. Defensive units return to their post. Stand ground fires in range. No attack waits for an explicit attack order. O toggles sight and weapon circles for a single selection.
- Tab cycles worker building groups. Shift-click a production button to request five units. Each producer can hold 15 orders including the active one. Click a queued portrait to cancel that specific job and refund its cost. Select multiple matching factories to split orders. **F8** cycles active construction, training, research and town service installations, **Shift+F8** cycles waiting queues, and **Ctrl+F8** locates idle production queues (including a town center that can train during a separate service installation). The top-bar production count includes queued jobs and separately installing town services; the overview shows each current job and its progress.
- Push the pointer against a side of the screen to move the camera. The arrows, a middle drag and the minimap move it too. H finds headquarters. I cycles idle workers. Shift+I selects all idle workers. B selects workers and G the military. Control groups 0–9 (number row or numpad): Ctrl+number stores the selection, Ctrl+Shift+number adds it to the group, the number selects the group, Shift+number adds the group to the selection and pressing the number twice quickly centres the camera on it. Space pauses solo play. F11 toggles fullscreen.
- Press Enter during a match to open chat, and Enter again to send and close it. Messages show the commander's name on the left. In solo play, send `/god` or `god mode` (or turn on God mode on the setup screen) for infinite resources, full map vision, instant construction and training, and the maximum population. Turning it off restores the stockpile from before activation. Online it works only when **Allow Cheats** was ticked in the lobby, which starts off for every room. Then each player turns it on or off for themselves. Press Escape to cancel a draft.
- Multiplayer uses the existing hosted lobby service. Play with other clients of the same PC version. Room names and nicknames are public. Offline play is independent of the service. The browser client is outside this repository.

## Civic initiatives

Select one completed headquarters or town center to see your civic credits and three emergency support orders. A town earns one credit per game minute, increasing up to four per minute as completed housing and occupied offices grow. The balance caps at eight. A lost government seat pauses accrual; rebuild it to resume. Credits and cooldowns are shared by all of your government buildings.

- **Civilian relief** (2 credits; 90-second cooldown) adds 140 Food and 100 Timber to your stockpile.
- **Invite workers** (1 credit per arriving worker; 120-second cooldown) invites up to three civilians at the selected building. Only available population and safe exits count; blocked exits are not charged. The workers follow that building’s rally point. Existing queues and their reserved population remain intact.
- **Municipal renewal** (3 credits; 150-second cooldown) restores up to 25% of maximum health to each of the four most damaged completed civilian sites. It covers housing, offices, barns, resource camps, markets and universities, not government seats, unfinished buildings or military facilities.

These policies give rebuilding and expanding cities something useful to work toward without adding another stockpile to manage. Computer cities also call on them in severe shortages. The game records relief as ordinary resource income.

### Town center service wings

A completed town center may install one permanent local service in 30 game seconds. The other choice then becomes unavailable at that site; other centers make their own choice. Installation does not interrupt the normal production queue. Cancel during installation for a full refund; a completed wing or destroyed center cannot be refunded.

- **Residential wing** (170 Timber, 60 Steel, 100 Money): adds 16 population and two homes' worth of tax and occupied-office support without consuming another building footprint. More expensive than two houses, but useful in compact cities.
- **Exchange wing** (190 Timber, 90 Steel, 120 Money): earns 1 Money (plus national income bonuses) for every ten worker resources actually unloaded at that particular town center. Place it near productive gathering routes; market purchases, refunds, transfers and deliveries to other buildings earn nothing. The selected building reports its total commission.

Wings disappear with the building, report their own installation progress, and count toward economic investment only when completed and standing. Residential capacity and tax are recalculated immediately after completion or loss. A well-funded late-game computer city can select a local service when it needs housing or has an active gathering district.

## Battlefield communication and results

- Press **F1** for a compact field manual or **F3** to see player colours, teams, eliminations and your allies’ population and production sites. Choose a resource beside a living ally to send 100 of it, or Shift-click to send 500. Transfers are immediate once the order is applied. They do not count as new income.
- **Enter** opens all chat. **Shift+Enter** opens team chat. Press Enter to send or Esc to discard. The HUD filters team messages and pings by alliance. As with other game commands, the relay distributes the inputs to all simulations. Do not use team chat for confidential information.
- **Alt + left click** marks an attack, **Alt + right click** requests defense and **Alt + Shift + click** requests help. Use either the ground or minimap. These signals never issue movement orders. Click any report to visit it. **F4** returns to the latest reported attack even after its marker fades.
- The objective strip shows the current victory condition. In Regicide, King of the Hill and both Wonder modes, click the objective or press **Ctrl+H** to find it. The hill and Wonder countdowns are clickable too. Press **F1** or hover over the headquarters button for the rules. Death Match keeps the victory condition selected during setup. Timed matches show the remaining time. F3 never shows opposing stockpiles or live military strength. When the entire match ends, the results show the objective alongside the map and elapsed time. Each player's combat record, spending, income, peak population and strategic launches and interceptions appear together. Explore the sortable Score, Military, Economy, Technology and Society tables, or open Timeline to graph economy and army asset values. The chart samples every 30 game seconds and compresses long matches. Press Esc to review the field and F3 to reopen results.
- Combat kills and structure kills credit the enemy that dealt the fatal hit. Damage excludes overkill and friendly fire. Lost units include friendly fire but exclude resignation cleanup, deletions and expended transient drones. Earnings include taxes, gathering, pumping, fishing and delivered trade. Spending tracks production, research, construction and rearming, net of refunds. Market swaps are excluded.
- Visible workers and combat engineers make short, directional hammer strikes while building or repairing. Nearby crews share one rhythm so large wall projects stay quiet enough to hear alerts. The two impacts are synthesized locally. The original, voice-free effects in `data/sfx_*.bin` are mono 44.1 kHz Ogg Vorbis streams. The existing data filter packs them for the desktop launcher. `field_sound.gd` mixes up to ten combat voices, five notification channels and one fading helicopter loop. Nearby attacks take priority, with per-weapon cooldowns, slight pitch variation and a peak limiter. The mix uses only visible match events and public strike warnings. Use the command menu to mute.
- Run `node tools/dispatch_test.mjs` and, after import, `godot --headless --script tools/dispatch_test.gd`. All participants must update together because a resource gift can affect simulation outcomes.

## Watching computer players

Choose **Watch a Match** on the main menu to set up a match in which every seat is a computer player. Pick 2 to 12 seats, nations, colours, teams, map and rules as usual, in Standard, Conquest, Frontline, Regicide, Death Match, King of the Hill, Wonder Race or Defend the Wonder mode, on Standard or Veteran difficulty. God mode, the city start and the benchmark are for matches you play yourself.

- The whole map is in view from the start. What you see never reaches the computer players: they still know only what they have scouted, and the same match plays out the same way with or without a viewer (`node tools/watch_test.mjs` checks this).
- The camera goes to the biggest fight by itself and looks in on each city in turn while it is quiet. In the final 30 game seconds of an uncontested hill hold or a winning Wonder countdown, it follows the objective. Moving the map yourself or clicking the countdown switches this off. **C** or the button under the table switches it back on.
- The table at the top right lists every player: population, army, buildings and units lost. Hover for era, workers and scores. Click a row, or press 1 to 9 (0 for the tenth, Shift+1 and Shift+2 for seats 11 and 12), to visit that player. **N** goes to the next one. Press **F10** for clean recording view; F10 or Esc restores the interface.
- Keep four local camera views: press **Ctrl+1–4** to save the current location and zoom, and **Alt+1–4** to recall it without switching player or sending orders. The + and numbered buttons in the Views strip do the same, even with the player table folded. They work in **F10** clean view and reset for each match. Recalling a view switches the camera director off; **C** restores it.
- Click any unit or building to look closer. The panels then show that player's supplies, production queues, research, workers and orders. **F2** opens their technology tree.
- Drag the ground, push the pointer against a side of the screen, or use the arrows or the minimap, to move. The mouse wheel zooms in and out. Space pauses, and the speed button steps through 1×, 2×, 4× and 8×. A large match runs as fast as the PC can manage.
- Nobody watching can give orders. The match ends when one side is left, and the result banner names the winner.

`engine/bridge.mjs` runs the match with `watch: true` and sends a `board` with one line per player. [watch.gd](watch.gd) holds the table, the camera and the keys.

## Scouting and the minimap

In solo play, turning off God mode restores your earlier sightings of buildings, harvestable resources and oil gauges outside current vision. Sites you can still see show their current state. The match keeps any harvesting, construction and destruction that occurred while God mode was on.

Construction previews use your team's sight and remembered obstacles. The ghost stays neutral while a check is pending. Green means the visible site looks clear. Amber marks an estimate through fog, including the route and price for a dragged line. Red means the preview found a problem. Scout again to confirm a route before spending supplies. Clicks go straight to the simulation, which still checks current conditions. Hold Shift to queue distinct sites or line segments. Right-click or press Escape to exit placement.

At normal zoom, trees, bushes and ore have 3D silhouettes. Oaks cast broad patches of shade, pines cast tapered shadows and palms leave gaps between fronds. Felling a tree removes its crown shadow. Zoom out for the original baked artwork. Both views use the same harvest stages. Look for a freshly cut stump and logs, fewer red berry clusters and lower ridges of steel ore as workers gather. The gravel stays in place as the veins wear down. An open oil field shows a red handwheel and three reserve lights. A red cross on a low cap marks a dry field.

With workers, headquarters or nothing selected, hover over a branch to see a gold diamond at the tree’s base. Where crowns overlap, the nearer visible surface takes priority. Right-clicking a crown with workers or headquarters selected places the order marker at the trunk.

On unoccupied oil fields, the amber gauge shows how much oil remains in thirds. A red cross on a sealed cap marks a dry field. It keeps seeping a quarter of the normal flow, rounded up, for good: 1, 2 or 2 oil/s as pumps improve. Existing pumps keep working and new pumps can be built there. Under fog, the gauge keeps its last observed reading until you or an ally return. Exact amounts require current sight.

The minimap shades hills and water depth. Unit, building and resource markers shrink on larger battlefields.

Enemy buildings remain where you last saw them under fog. A dim outline on the minimap marks an old sighting. The building is a frozen image. You cannot select it, target it or see new damage until you scout its center again. Use attack-ground to shell a suspected location. Enemy troops still disappear when you lose sight of them.

The bottom-left command panel only shows commands for the current selection: a house offers Esc and Demolish, an enemy or a resource only Esc. With nothing selected it offers headquarters, idle workers, workers, army and production. The minimap corners offer idle workers at top left, headquarters and production at top right, all workers at bottom left, and the army and map filter at bottom right. Shift-click idle to select all idle workers. The resource strip retains its keyboard and mouse shortcuts.

The panel above the minimap shows every player's current Economy and Military scores. Click its header or press **F6** to collapse or reopen it. Only the two totals are shared with rivals. Economy counts completed economy buildings and civilian units. Military counts other finished buildings, defenses, infrastructure and military units. Every ten resources of base cost are worth one point. Each surviving rifleman counts for one fifteenth of a squad’s price. Each category rounds down once after adding all shares. Embarked units count while their carrier survives, while stockpiles, unfinished projects, queues and disposable drones do not. These scores have no effect on victory.

## Nation panel

Click the flag beside the era, press **F5** or open **F2 → Nation** during a match. The panel shows your nation's bonuses, limitations and special units with their local prices. In Watch a Match it follows the player you are watching.

The Research header counts completed and queued upgrades and lists any national exclusions separately. Each row tracks research for one branch. A green check means complete, three dots mean queued, a lock marks a prerequisite and a construction icon means you need the production building. A red cross marks a permanent national restriction. Those upgrades are excluded from the totals, including when starting in a later era.

Hover for requirements and costs. When another player finishes an upgrade, nations with a research discount see their reduced price in the tree and on the production button. Queued research shows what you paid. Cancel it for that amount, even if the price has since dropped. Select an upgrade to find its producer, or a worker if the building is missing. Iran's sea mine is a naval order. Its card locates a minelayer if you have one. Press **Esc** or **F5** to return to the battlefield.

## Civilian orders and gathering

Your starting workers and new recruits wait for orders. Right-click a resource with headquarters selected to send future workers directly to it. Select a crew and right-click one tree or deposit to spread them over the same resource within five tiles. After a node runs out, they stay within twelve tiles of the original click. HQ recruits and Shift-queued crews remember the same twelve-tile patch even if the clicked node disappears before they arrive. Workers favor less crowded replacements of the same resource. When the patch runs out they wait for you.

Ground vehicles collide by their drawn hull: a disc about as wide as the hull, stretched along its heading, so tanks keep their spacing side by side and nose to tail. A unit with no way around an idle friendly unit asks it to step aside; units told to Stop or Stand ground hold their place. A unit that makes no progress for ten seconds plans a route around the occupied ground, and after forty seconds with nothing moving around it gives up and stops. `node tools/crowd_test.mjs` measures hull overlaps, wobble and formation keeping for group moves.

Place a building over friendly soldiers or workers. A paid plan reserves its tiles but anyone can walk across it. Enemies cannot see or attack it. Your own troops always make way for a builder: soldiers, vehicles and idle workers standing on the site or parked on the builder's route step to the nearest open cell. Only another player's units on the site bring up the clearance message. Builders step out of their own way. Construction turns the plan into an attackable structure. Fields, roads and other ground surfaces remain passable.

A blue plan stays walkable until builders start work. Solid buildings then show foundations, scaffolding at 30% and upper walls at 70%. Paused or abandoned sites keep their current appearance. Completion removes the scaffolding. Fields and ground surfaces keep their own visuals.

Adjacent 4×4 fields share continuous rows, including staggered plots. Open edges fade into the surrounding ground. Each plot still grows and replants independently.

After completing a mining camp, lumberyard, barn or field, builders without another assignment look for matching local work within nine tiles. A market or headquarters sends them to the nearest food, timber or steel. A barn prefers an available field to wild food. Each field supports one farmer, including while that worker delivers a load. When a group builds fields, each plot goes to the worker with the fewest unfinished fields on their current route. The nearest worker wins ties. Spare workers wait beside the plot. If the builder stops or takes a different assignment, another worker finishing construction nearby can take over the unfinished field. Right-click a free field to work it continuously. **Ctrl-right-click** a finished friendly field to spread a crew across available fields within twelve tiles. Add Shift to queue assignments.

Hold Shift while placing foundations to give a specific construction sequence. Explicit follow-up orders take priority. After the last job, builders without a new harvesting assignment walk to the nearest unfinished friendly site within their own sight, and keep going from site to site until nothing unfinished is in sight. They prefer sites no other crew has queued and leave pipeline sections for last. Otherwise they stop and wait for orders. A direct construction order replaces a gathering job. Shift-queue construction to finish the current delivery and return to the original patch afterwards, even if the new building accepts another resource. Repairing a completed building also preserves the gathering job. Move or Stop cancels the assignment. Paid plans stay available for later.

Click a visible tree, food source, metal deposit or unoccupied oil field to inspect its remaining stock. Steel deposits start with 4,400 steel. The readout disappears outside current sight. Trees, bushes and ore keep their last observed appearance under fog until you or an ally scout them again. A felled tree loses its canopy on the minimap, but workers can keep gathering from the stump until the timber runs out.

For food, timber and steel, the second line of stock information totals visible supplies of that type within five tiles, including the selected source. Gold dots mark the other sources counted. This is the area a crew searches on a direct order. Walls or terrain can still prevent access. Oil fields show how long a connected pump could run at your current extraction rate.

Workers compare walking routes to reachable collection points for food, timber and steel. A market on the open side of a wall can beat a closer lumberyard on the far side. Right-click a specific undamaged collection building with a loaded worker to override that choice for one delivery. If a depot falls during a return trip, they keep their cargo and try another reachable depot. If all exits are blocked, they wait and retry until a route becomes available, unless given a new order. Blocking a corridor can therefore interrupt resource deliveries. The red **!** count beside idle workers tracks blocked routes. Click it or press Ctrl+I to visit each blocked crew. Shift-click it or use Ctrl+Shift+I to select them together. Only idle workers appear in Shift+I. A new gathering order delivers the previous load before collecting more.

Hover over **Food**, **Timber** or **Steel** for the amount workers delivered in the last 60 game seconds, cargo in transit, blocked crews, labor time and capacity. Deliveries exclude trades, refunds, fishing and starting supplies. A loaded worker counts toward the resource being delivered until unloading. Click the resource to select active workers. **Shift-click** it to cycle through blocked workers for that resource. An orange border indicates a blockage.

Select a fishing boat and choose **Fish here** for 2 Food/s. Move or Stop ends fishing.

Workers keep their hard hat and work clothes when switching jobs. They use a hammer to build and repair, an axe for timber, a pickaxe for steel and a pitchfork for food. They carry timber as planks and other loads in sacks. Right-click an enemy to order a melee attack. Workers spread around the target to get within tool reach. They have to go around a wall to strike a vehicle behind it.

Right-click a visible wolf cave with workers or ground troops to attack it. Workers spread around the entrance. Wolves and workers cannot hit each other through a closed corner. Every 30 seconds the cave can replace one defender, up to three, if any of its four sides is open. Destroying the cave stops reinforcements and awards 175 Money to the player who lands the final blow.

Workers never start fights on their own and barely scratch armor or buildings. A worker under attack can leave a job to hit back against an enemy within four tiles, then return to work. **Stand ground** allows a worker to hit back only at contact. **No attack** keeps the worker on the job without retaliating.

Main battle tanks, heavy tanks, flame tanks, super heavy tanks and super heavy artillery knock down trees they drive through. Infantry and lighter vehicles can follow across the logs. The timber stays available to workers and still reserves its tile until harvested. Scout dogs from the town center can cross standing forest without knocking trees down.

Open **F2 → Gathering** to find the collection building and see costs and prerequisites. Buy each upgrade once for all crews. The 2000s upgrade takes 14 seconds and the Modern Day upgrade takes 19 seconds and requires the first. Bots use the same queues and pay the same costs.

| Resource | Building | 2000s | Modern Day |
| --- | --- | --- | --- |
| Food | Barn | Crop rotation | Precision farming |
| Timber | Lumberyard | Power saws | Timber harvesters |
| Steel | Mining camp | Power drills | Automated mining |
| Oil | Refinery | Pump controls | Smart pumps |

Food, Timber and Steel take 48, 38.4 and 30.8 seconds of work per load across the three epochs with research. Workers carry 17.5 at a time and must reach an enemy’s hull or building footprint to strike. A field takes two loads of labor to ripen, then produces three loads over the harvest cycle before replanting. Travel time stays the same. University Logistics raises capacity from 17.5 to 25. Send a crew to one field and each worker takes their own: the nearest free fields within 12 tiles are filled first, and anyone left over waits beside the crops. Oil upgrades increase each connected pump from 4 to 5 to 6 oil/s and exhaust the same reserve sooner.

## Steel trade

- **Road freight** — Select a worker or engineer, open **Roads** and drag **Road** between two markets. Shift-drag successive stretches to bend the road around danger. A road is two tiles wide, one lane each way. Each drag covers up to 240 tiles and finds its own way around whatever is in between. Keep dragging while the camera moves. Existing friendly road or bridge sections are free to reuse. Join tiles edge to edge. Finish a road beside the market to release a trained **Trade truck**. Both train trucks, and a truck trades between any two of them.
- **Sea freight** — Train a **Container vessel** at a fishing dock or naval yard. Pick a second dock or yard on connected water. Vessels are very slow.
- **Orders** — Right-click the other terminal with a trader selected, or set the home building’s rally on the other terminal before training. Choose sites at least eight tiles apart. You can trade with your own sites or another player's. Trade grants no ceasefire. Move or Stop cancels the route and forfeits the current load.
- **Freight models** — Your empty trade truck runs with just the cab and picks up a loaded trailer for the return trip. Your container ship loads its deck cargo when carrying Steel. Other players always see the full models. The viewer shows the complete vehicles, including shared models C-030 and C-048 and national variants. Trucks and road surfaces appear twice as wide. Road orders, construction costs and routing still use one tile per section.
- **Income** — Traders visit home, collect Steel at the other end and bring it home repeatedly. Select one to see the load and payout. Greater straight-line separation pays more. At 20 tiles a truck carries 5 Steel and a vessel carries 21, but a vessel sails at under a third of a truck's speed. A winding road takes longer for the same payout.
- **Market** — Workers unload food, timber and steel at a market, and one price list serves every player in the match, rivals included. Select a finished market to buy 100 food, timber, steel or oil with Money, or sell 100 for Money; Shift trades five lots. Each lot anyone buys raises that good's price by 3%, and each lot sold lowers it by 3%. Buying pays 15% over the mid price and selling takes 15% under it, so a round trip always loses. Prices drift back toward base slowly, closing about half the gap in three minutes. The market card shows live buy and sell prices and the trend against base. Click Reserve for each good to cycle Off, 500, 1,000, 2,000 or 5,000 retained resources. The optional private policy sells at most one 100-resource lot per good every five game seconds, only while you own a completed market and the sale leaves the requested reserve. It never buys automatically.
- **Raids** — Trucks use the shortest connected stretch of finished pavement, including bridges. A cut forces a detour or stops the trucks until repaired. Trucks slow down behind each other and wait for anything crossing the road. A go order takes a stuck truck off the road and straight to where you clicked. Parked armor can block traffic. Ctrl+I cycles blocked crews and traders. Killing a loaded trader denies the delivery.

## Island battlefields

Choose a battlefield on the Single Player setup screen, or in the lobby of an online room. Map size sets the size of the whole battlefield, sea included: Small is 184 tiles a side, Medium 224, Large 264 and Huge 312. This applies to every map. The desert maps carry dense palm and pine groves between the open sand.

- **Islands** gives every commander a separate home island. The large central island and four smaller outposts share one open sea. With other than two or four seats the home islands form one ring, sized to fit.
- **Team Islands** always plays north against south: the first, third, fifth and further odd seats hold the northern coast, the even seats the southern one. Three small islands divide the channel. More than three seats on one side use two staggered rows.

Iran’s patrol boats, corvettes, frigates and repair ships can **Lay sea mine**. Click reachable water and hold Shift to queue mine placements alongside movement orders. The ship must arrive before spending resources. A position that becomes blocked is skipped, and the next queued order can proceed. Surface ships can detect and shoot mines at close range.

## Seats and teams

Every map takes two to twelve seats. On the setup screen open more seats from the Commander column (the list grows as you open seats) and pick a nation, a colour (twelve) and a team for each. **None** plays free for all; Team 1 to Team 6 form alliances. Teammates share vision and victory, cannot target each other, and their direct fire, shells and bombs never hurt each other. Each commander keeps control of their own units and resources. Your own area fire still lands on your own troops, and a nuclear blast hurts everyone in it. If you lose your last producer, your teammate can still win for both of you. Computer players respect alliances.

Two and four seats keep the original start positions. Other seat counts place the starts on an even ring around the centre, each moved to the best nearby land, with teammates next to each other. Crowded rings on Small maps widen the land until every start fits. Every seat on a ring gets the same outlying woodlines, berries, steel and oil, nearer it than any other start, and the open ground between seats is copied to every gap. The preview shows the starts for the current seats and teams.

**Host a Game** opens a room at once, with the settings of your last match, and friends can join it from the list or with the room code. Everyone in the room sees the same setup screen and can change all of it until the host starts: map, rules, teams, colours, computer players and **Allow Cheats**. Each person picks their own nation. The conversation shows who changed what. A free seat goes to the next person who joins, and when every seat is taken by a computer player, the first one makes room. Guests press **Ready Up**; the host starts once everyone is ready. The relay service decides how many people it lets into one room.

The relay cannot change a room after it opened, so a change travels as a line of the room's conversation that holds the setup before and after it (`fold` in `engine/lobby.mjs`). Changes made at the same moment are combined, and the host's PC repeats the current setup now and then so that it never scrolls out of reach. When the match starts, every PC sends the settings it saw and the host's count, before the first tick.

Online matches keep going whatever happens to one connection:

- Every order takes effect a short moment after the relay receives it, the same tick on every PC. The moment follows the slowest connection in the room (0.2 to 0.8 s), so the battle moves at an even pace and no PC ever has to undo what it showed.
- A lost request is sent again at once, then with growing pauses. While a connection is down the match goes on for everyone else and a banner says how long it has been; the player's own units simply wait for orders.
- If the game closes, crashes or the engine stops, the match can be rejoined: the engine starts again by itself, or the main menu offers **Rejoin Match** at the next launch. The match replays out of sight and opens where it is now.
- If the relay ever delivers an order late, the PC returns to a copy of the match from a few seconds earlier, kept every ten seconds, instead of replaying from the start.
- `node tools/netplay.mjs 12 60 wan` runs twelve real engines against a local stand-in for the relay with added latency, jitter, loss, outages, crashes or out-of-order stamps (`clean`, `wan`, `rough`, `outage`, `crash`, `skew`, and `cheats` for settings changed by several people at once) and checks that every PC ends with the same battlefield.

Build a port early. Ships and aircraft can attack across the channels, and transports can carry troops to another shore. **City start** gives you a shipyard and both submarine types to try right away.

On Standard and Veteran, computer players build a fleet, clear the crossing and then land infantry in waves from several landing craft at once, 12 to a craft. They keep a home guard and try another beach when a landing is blocked. Watch for returning transports and guard the approaches to your production buildings.

## Match results

After the whole match ends, click **Full results** on the F3 summary or press **Tab**. Switch tabs with the left and right arrows. Press **Esc** or **Tab** to return to the battlefield. This also works in Watch a Match. If you are eliminated early, the results stay hidden until the remaining players finish. The banner tracks surviving allies and shows the countdown in timed, hill and Wonder matches. Click the hill or Wonder countdown or press **Ctrl+H** to center the hill or cycle through active Wonders. Your usual visibility rules still apply.

- **Score** shows the team outcome and each player's economy and army scores at exit. The total is the sum of the two minimap scores. The match objective determines victory.
  - In Regicide, **Status** shows who kept their command tank or how they were eliminated. An eliminated commander can still share a team win.
  - In King of the Hill, **Best hold** shows the longest run for each side. Contested time pauses the clock. Separate captures do not add up.
  - In Wonder matches, compare each commander's best attempt, including projects later destroyed. **Build** shows construction time and **Held** shows time defended after completion. F3 counts the cost of every paid attempt under **Spent**.
  - At a contested time limit, **Side value** shows the combined base cost of each side’s surviving, completed assets before score rounding. A commander who loses their last producer on the final tick is eliminated before this comparison. Squad shares count at full precision and display to two decimal places when needed. Hover for the commander’s contribution. Unspent resources and commanders already out are excluded. Ties go to the side with the lowest-numbered active seat among those tied.
- **Military** counts surviving ground, air and naval units and military losses, including units lost in transports. Forces cleared on elimination do not count as losses.
- **Economy** totals deliveries, fishing, trade, pumped oil and tax income. Starting supplies, refunds and market purchases are excluded.
- **Technology** shows when each era began. **Known / total** uses the same national limits as F5 and includes starting upgrades. **Researched** counts only upgrades completed during the match.
- **Society** compares population at exit, peak population, workers and completed buildings.
- **Timeline** plots population in game time up to each player's exit. Move over the graph to compare exact counts at the nearest recorded time. Click or press **Space** to pin or release the cursor. Use the mouse wheel or **Up** and **Down** to step between samples. **Home** and **End** jump to the first and last samples. Click a commander to highlight their line, then click again to compare everyone.
  - A pinned time and highlighted commander stay selected when you resize or visit another results tab. Returning to the battlefield clears both.
  - The heading shows command tank losses, hill control and hold time, the leading Wonder countdown or the time remaining in a timed match. Samples start ten game seconds apart and spread out in long matches. A brief contest or change of lead between samples may not appear.
  - **Out** means the commander had already left at that time. Hover over their name to see their peak population, exit time and reason.

## Victory and recovery

**Regicide** puts a gold crown over each player's original tank. Press **Ctrl+H** to select and center on yours or its transport. The tank starts on Stand Ground with normal combat stats. The **G** army shortcut skips it and Delete cannot scrap it. You can still select and move it yourself. When you load your command tank, its crown and **Ctrl+H** follow the transport, including the airfield while it is in the hangar. **G** and **Delete** skip the marked transport. Move the tank out before demolishing its airfield. Other players see the crown only when the tank itself is visible. Losing your command tank or your last producer eliminates you. If an airfield falls while the tank is inside a parked airlift, both the aircraft and tank are lost immediately. If all remaining sides lose their command tanks on the same tick, the match is a draw. Building another tank cannot replace it. Surviving teammates can still win.

**Death Match** starts every player with a Conquest base, Post Modern Day research for their nation and 50,000 of each resource. Spending draws down these reserves as usual. Choose Conquest, Headquarters or Time limit for victory. The top bar identifies Death Match beside the era. F3 and the results tabs show the chosen victory rule alongside Death Match after the game.

**King of the Hill** awards victory for holding the center for three game minutes. Press **Ctrl+H** to jump to the ring. It covers the lake banks on Sunset Basin and Desert Oasis. On Islands and Team Islands, land troops on the central island.

- Keep at least one armed ground unit inside. Workers, buildings, aircraft, ships and embarked troops do not count.
- Teammates share one clock. Extra troops help defend the hill without speeding it up. A rival inside pauses the countdown. If your whole side leaves or falls, progress resets.
- Everyone sees control, contests and time remaining. Fog still hides individual units. Losing your last producer still eliminates you.

**Wonder Race** goes to the first side to finish a Wonder. In **Defend the Wonder**, keep the completed Wonder standing for another five game minutes to win.

- From the 2000s onward, select a finished **University** and click the gold star. Each commander can run one project at a time. It costs 800 timber, 600 steel and 1,000 Money and takes three game minutes. Normal research can continue.
- The project uses your University's building and health. Its position and countdown are public from the start. **Ctrl+H** cycles through active sites or finds your University before the race begins.
- Destroying the University cancels its project without a refund. A replacement starts from scratch. Other projects keep their own clocks. Losing the last producer still eliminates a player.
- Damage and elimination resolve before the finish. Teammates share victory. If opposing sides finish on the same tick, the match is a draw.

Under **Conquest** victory, destroy the last completed unit producer of every rival. HQ, town centers, markets, docks and military recruitment facilities count. A finished Fortress counts when it has national units to train. Research labs, other defenses, missile silos and unfinished sites do not. A blocked exit or a missing unit prerequisite does not remove a producer. When the match ends the whole map opens up. Look around as long as you like, then choose **Leave match**. Losses are settled after the entire simulation tick, so a newly finished barracks can keep you alive. If no one survives, the game ends in a draw. Resignation and the first-use deadline still eliminate a player immediately at the end of the tick.

Hover over the HQ button at the upper right of the minimap to check how many producers you have left. After losing HQ, press **H** to cycle through surviving producers. While another producer survives, select a worker and open **Military** to build one replacement headquarters. It costs 230 timber and 120 steel and takes 25 seconds with one worker. Epochs and completed research are preserved. After placement, H locates the new site.

A **Town center** (Economy tab, up to four) is another headquarters: the same building, 400 timber, 250 steel and 300 Money, 40 seconds. It accepts food, timber and steel, trains workers and keeps a nation alive as a producer. Eras still advance only at the HQ. Under the Headquarters victory you lose only when the HQ and every finished town center are gone. Guard towers, the HQ and other defenses measure their range from their walls, so a guard tower outranges and shoots down attack and transport helicopters.

## Conquest rules

The four countries share the same baseline. A Conquest start gives every player a 2000s city with two barracks, tank and artillery factories, an armory, housing, a power plant, an office and starting forces. Online hosts can choose Standard, Conquest, Regicide, Death Match, King of the Hill, Wonder Race or Defend the Wonder. All players need the same build.

- A house provides eight population and 30 Money/min. Apartments count as three houses. An office adds another 40 Money/min for each of up to three house equivalents. Multiple offices share the same pool of housing. Hover over Money for the breakdown. Click it to select tax buildings.
- Outlying deposits usually occur in pairs six tiles apart. Each field contains 4,800 oil. A refinery costs 5,000 Money, 150 timber and 150 steel and can serve several fields. Pipelines still cost 3 timber and 4 steel a section. Select a worker, build an oil pump on the marker and place a refinery nearby. Under Roads, drag Pipeline between them. Pumps pass oil along: link pumps to each other and run one pipe from any of them back to the refinery. A completed link starts at 4 oil/s, and a spent field still gives a quarter of that. Click Oil to cycle pumps. Replace broken sections at the red marks, or build a second route. Workers cannot gather oil by hand. Conquest begins with a connected field.
- Infantry costs mostly Food: riflemen need 50 Food and 4 Money. A barracks trains one every three seconds. Specialist infantry can add a little Steel. Flamethrowers carry a short-range flame stream that burns infantry and buildings; the tank factory builds a flame tank with the same weapon. Every soldier and worker takes 1 population. Tanks, armored vehicles, artillery, aircraft, helicopters, warships, submarines and container vessels take 2. Drones, fishing boats, trucks and the recon vehicle and mobile radar take 1. All count toward the same population limit, up to 2,000 (170 to 500 for computer players, depending on how many are playing).
- Click the epoch strip or press F2 for the technology tree. From setup or the lobby, the **Tech Tree** guide lets you choose a nation, search entries and filter by era, units, research or national exclusives. As in Age of Empires II, each production building is a column, the eras are bands down the page and lines run from each building to what it trains and down through its upgrades. Locked items are dimmed and finished ones ticked; hover for costs, stats and requirements. Select an item to jump to its producer. Missing facilities take you to the worker building tab. Research, construction and training use the same requirements shown in the tree. Press H to find headquarters.
- Advance at headquarters. Research individual lines at their production building. The last upgrade requires a completed armory. Existing units retain their health percentage and new units inherit completed upgrades. See `engine/rules.mjs` for the shared tiers and per-country limits.
- Large formations share a distance map for each movement type and extend it as units need it. Scout dogs and tree-felling vehicles use forest routes when grouped with infantry. Units follow their own slots on approach and use individual paths nearby. On a move or building assault with 12 or more units, ranks cut off by water or a sealed wall form up on their own side. If a crossing opens while they are moving, they can continue toward the original order. Issue a fresh order to troops that have already stopped. A unit explicitly ordered to attack a particular enemy keeps that target when stopped by a wall or blocked crossing. It can continue when the enemy moves or the path opens. Weapons with sufficient range can still fire across the gap.
- A blocked production exit holds the completed order at 100%. Deselect your units to see waiting orders first, outlined in red. Click one to jump to the producer. Clear a connected exit and the queue resumes automatically. Barracks, factories, shipyards and transports cannot deploy through a sealed wall. A friendly gate can provide an exit unless occupied by a blocker. Unload beside open ground and retry after clearing a blocked path.

### Repair a pipeline

While dragging a pipeline, check the second line under its price. It shows whether the route reaches a refinery and how much oil per second it would add. The estimate assumes your existing construction orders finish and uses current reserves and research. A backup route to an already connected pump adds no production. A spent field adds a quarter of the normal flow.

Repair markers use the last obstacles your team observed. If another player builds over a gap outside your sight, the marker stays until you scout it. The game checks the actual gap again before charging for repairs.

Shift-click **Oil** in the top bar to cycle through red breaks without losing your selection. Select workers or combat engineers and hover over a red ×. The highlighted group shows the connected missing sections and the total price. Right-click to repair, or Shift-right-click to queue. This works with builder-only selections. You can still use Roads → Pipeline to replace a single tile or lay a bypass.

One repair covers up to 60 adjacent missing tiles of your own line at 3 Timber and 4 Steel each. Diagonal gaps, standing pipes and occupied building sites separate groups. No charge applies if the highlighted count changes before the command arrives. Crews divide the work, favor nearby reachable sections and can take over a teammate's unfinished work if that builder leaves. Keep the line protected while they work.

## Terrain and sunlight

Pine Inlet uses snow, Sunset Basin uses dead grass, and the desert maps use sand. Other maps use green grass. The setup preview and minimap use the same palette as the battlefield. Change `MAP_PAINT` in [terrain.gd](terrain.gd) to assign a visual surface by map index, or give both preview and match packets a `surface` value of `grass`, `dead_grass`, `desert` or `snow`. This leaves the gameplay biome, vegetation placement, resources, shoreline and pathfinding unchanged.

The mipmapped WebP atlas in `data/ground.bin` has grass and straw on top, sand and snow below. [map.gdshader](map.gdshader) mixes the quadrants in world space. [tools/sun.mjs](tools/sun.mjs) projects kit geometry along the light in [sun.gdshaderinc](sun.gdshaderinc). The normal bake writes compressed ground masks under `data/sun-*.bin`. Tanks turn the hull and gun channels independently. Infantry shadows reuse the walking and firing poses. Run `godot --headless --script tools/sunshine_test.gd` after baking and importing to test the surfaces and shadow batches.

## Building visuals and defenses

The **Fortress** holds 12 infantry and detects submerged submarines. Its gun hits one target for 54 base damage. Nearby enemies within 1.25 tiles take 38% of the shot's damage. A burst hits only the target's group (airborne, surface or submerged). Landed aircraft and surfaced submarines count as surface targets. Allies are safe.

Select a Fortress to train these units. Normal costs, population, era and research requirements apply. Research upgrades at the original production building.

| Nation | Fortress training |
|---|---|
| France | Machine gunner, Light armored vehicle |
| United States | Main battle tank, Special forces |
| Germany | Super heavy tank, Super heavy artillery |
| United Kingdom | Sniper, Tank destroyer |
| Russia | Self-propelled artillery, Heavy tank |
| Israel | Anti-tank infantry, Mobile SAM launcher |
| Iran | Mortar team, FPV drone operator |
| China | Rifleman squad, Anti-tank infantry |
| Japan | Mobile anti-aircraft gun, Main battle tank |

Custom nations retain their own Fortress unit permissions.

Click **All models** on the main menu to see every 3D model in the repository. Each model has a stable ID from its folder and file number: `G-` for `vehicle-models/ground-vehicles`, `V-` for `vehicle-models/vehicles` (aircraft and infantry), `N-` for `vehicle-models/navies` (warships of 19 countries), `C-` for `vehicle-models/civilians`, `R-` for `vehicle-models/projectiles`, `B-` for `vehicle-models/buildings-us/vehicles`, `RU-`, `FR-`, `IL-`, `IR-`, `CN-` and `JP-` for the `vehicles` folders of `vehicle-models/russia`, `vehicle-models/france`, `vehicle-models/israel`, `vehicle-models/iran`, `vehicle-models/china` and `vehicle-models/japan`, `X-` for `vehicle-models/special`, and `P-` for models built in code by `tools/models.js` and `tools/kit.mjs`. For example, `G-001` is `01-t90m.js`. The list shows whether the game uses each model and for which units, buildings or city styles. Filter by use or type, search by name, ID, nation or role, and click **View in 3D** to open a used model in the viewer. The viewer header shows the ID of the model on screen. `tools/model_index.mjs` writes the list to `data/models.json` during every bake. Run `node tools/model_index.mjs` alone after adding a model file without baking. Keep the numbers in its `PROCEDURAL` table when adding code-built models.

In **3D Unit Study**, select a unit role and preview its available models. Choose **Use for all regular nations** to use that appearance for every regular nation on this computer. To undo it, select **Shared models** and click **Restore default**. Each role has its own saved choice. Buildings, unique units and custom civilizations keep their own art. Team colors, unit stats and orders stay the same. For workers, use the action menu to compare walking, building, chopping, mining and gathering food.

After baking and importing, run `node tools/worker_sheets_test.mjs` to check the worker frames and `godot --headless -s tools/unit_models_test.gd` to check model selection, saved preferences and tools.

For houses, apartments, offices and markets, click **Style** to browse all 32 city models. In a match the snapped lot determines the style. Move the placement preview to see the choice. A completed building, its portrait, its last known appearance under fog and its debris all follow that choice. Variants share costs and gameplay. The 10 storefront designs represent markets.

The airfield uses the open hangar and runway from model 123. Its mesh occupies the existing 11 by 3 tiles. Press **R** while placing it to turn the runway a quarter turn; aircraft take off and land along whichever way it faces. Aircraft use a smaller display scale on the runway to fit the door, then return to flight scale as they climb. Model 124 supplies the seven-tile-square launch complex. It opens the two blast doors and raises the included Titan II. The same missile appears above the announced target during the last 2.4 seconds of flight. The public target is fixed at launch.

Run `node tools/airfield_clearance.mjs` after baking to compare larger lots. With the current models, a 15×5 lot fits both fighters at flight scale. A 25×7 lot fits all six aircraft using the existing wing margin and a conservative check for parking in either direction. Across 36 Conquest starts (three maps, three seeds, four seats), 12 had no legal 25×7 site in the 41×41 search window centered on HQ. All 36 had room for 11×3 and 15×5. These measurements cover static clearance and initial placement.

Run `node tools/airfield_paths.mjs` to fly real departures and arrivals on longer strips. It needs no bake. It launches six aircraft, sends them 32 tiles out and recalls them together, using the same turn radii, holding rings and straight final as a match. Results on map 0:

| Lot | Runway (tiles) | Launch 6 (s) | Recover 6 mixed (s) | Recover 6 heavy (s) | Go-arounds | Starts with no site |
|---|---|---|---|---|---|---|
| 11×3 | 7.7 | 14.5 | 31.1 | 42.5 | 0 | 0 of 36 |
| 15×5 | 10.5 | 19.3 | 42.7 | 65.3 | 6 | 0 of 36 |
| 19×5 | 13.3 | 24.1 | 51.9 | 67.3 | 8 | 1 of 36 |
| 25×7 | 17.5 | 31.3 | 53.1 | 78.8 | 8 | 12 of 36 |

A longer strip keeps each aircraft on the runway longer, so launches and recoveries slow down and later arrivals go around. The landing pattern stays on the map at every start for all four sizes. The 11×3 lot stays the default. A larger lot only pays off visually, and it would need a faster touchdown and rollout on the longer strip to keep the same sortie rate. Matches never stretch the runway: `b.stretch` is read only by this tool.

Standalone military buildings 84–90 remain in use. City lots 91–122 are selected by the PC baker. The other ballistic missile designs and additional soldiers stay available for future roles and national variations. Keep all model library sources intact. The runtime loads only the selected meshes and sprites.

Drag a reinforced wall straight or diagonally to place up to 240 panels. An uneven drag combines a 45-degree run and a straight section. If the route is blocked, check the preview for the detour and total cost. Existing friendly panels are skipped. Crews split across the line and give builders on a planned panel room to leave. Soldiers holding a position still have to be moved manually. Select Gate and click a completed friendly wall to replace six segments: a tower at each end and a door four tiles wide, or drag from one post to set the direction, including either diagonal. A diagonal gate replaces just the six highlighted tiles. You can build beside it on either side. Existing panels stay solid until work starts. Turns select a corner automatically. A gate beside reinforced wall uses the heavier frame. Your units and your allies' open it on approach. Select a finished gate and choose **Lock gate** to keep everyone in or out, allies included; anyone already in the doorway can finish leaving. A padlock marks a locked gate for your side. Hostile units remain blocked even during friendly passage. City start includes a sample perimeter.

To block traffic, park a ground unit on a gate or bridge. Use **Stop** and **Stand ground** to keep defenders in place, including in one-tile gaps between structures. Other troops must use an open route or stop short. Move or destroy the blocker to reopen passage. Give a fresh order to groups that have already stopped. A gate's four-tile door has room for parallel lanes. Stalled builders and gatherers check nearby traffic for a detour around a parked line. The units holding it stay in place.

Damaged buildings show chipped surfaces and smoke below 65% health. The fractures widen and catch fire below 42%. Smoke and flames follow fixed surfaces on the selected building style, wall corner or gate position. Large buildings burn at a second point below 25%. Below 25% health the walls are breached: the deepest part of each fracture opens through the outer wall, showing the dark interior of mesh buildings and whatever stands behind a city lot. The lowest course of wall, roads, fields and runways never open. Repairs reverse the effect. Destroyed buildings, including gates, walls, gun emplacements and silos, turn into ruins on the spot and leave cosmetic debris for 90 game seconds. Fields, pipelines and road, bridge and runway surfaces are exempt. The site can be rebuilt immediately.

## Computer players

Computer players run the same economy, queues, market and rules as you. They get no extra resources and no free sight on any difficulty. They know where each side started, like you do from the setup screen. Everything else has to be scouted, and they remember enemy units and buildings where they last saw them.

**Cities.** They grow outward in districts and found more towns with Town Centers, usually two or three. They add housing, crop farms, offices, camps next to distant crews, spare factories and defenses as they can afford them, and move workers to whatever is short. They research gathering, weapons and unit upgrades. Computer players train up to 58 workers on Standard and Peaceful and up to 84 on Veteran.

Workers cut off from their assigned patch give it six seconds to reopen, then take reachable work if they are empty-handed. They keep loaded cargo for delivery and continue retrying the original job if no alternative is reachable.

Computer players wait to repair pipes near spotted raiders and can keep restoring oil elsewhere while they defend the attacked district.

**Trade.** They sell surplus goods and buy what they lack at the shared market prices. Once the city stands they join their market to a distant one with a road and run ten or more trade trucks for Steel. On island maps they use fishing boats and container ships. Cutting that road or sinking those ships hurts them.

**Counters.** Dogs, scouts and drones look for your army, and the army they train answers what they have seen: anti-air for aircraft, rockets and armor for tanks, machine guns and splash for infantry. Choices come from each unit's own weapon, armor, range and price, so a new nation or unit needs no special list. Each computer player also has a style of its own (armor, infantry, artillery, airborne, raiding or balanced).

**War.** They gather an army at a camp, compare it with what they know of yours, and march when the odds are good. It forms up out of range and goes in together, often with a second group from another side, sends reinforcements while it is winning and pulls back when it is losing. The first offensive usually comes after seven to nine minutes in a Standard Skirmish and sooner on Veteran, in Conquest and in later eras. Between offensives, small groups of five to nine slip around known defenses to burn a refinery, an oil well, a market or trade trucks, helicopters land squads behind the lines, and aircraft strike guarded targets. When you attack and lose, expect a counterattack. Computer teammates help each other. Peaceful computer players only defend themselves.

Computer-controlled strike wings use the planes that have enough fuel to reach the target and get home. They can send aircraft from the hangar, runway or air, and avoid heavy concentrations of reported air defenses. They check moving targets against current sightings and fly toward the last known position of hidden buildings. Fighters can peel off to intercept aircraft spotted near their own city. Air transports and early warning planes keep their assignments.

Computer-controlled FPV operators use shared team vision and favor targets that an allied drone is not already tracking.

**Defense.** Nearby troops answer an attack in proportion to it and use weapons that can engage the raiders. A purely airborne attack brings out anti-air weapons while armor can continue its assignment. Workers move away from weapons that can hit them, then return. Damaged buildings are repaired. They can rebuild a lost HQ and try another oil field when one runs dry. Lone raids will not beat them, but a feint can pull their army out of place.

Starting a nuclear silo gives computer players a public warning. With enough resources they try to build two SAM batteries near HQ. A strike warning prompts ground and surface units to look for separate escape positions on reachable terrain, including when blast zones overlap. Dense crowds, a blocked route or a late warning can still cost them units. They do not build walls, gates or nuclear silos of their own.

The population limit for each computer player depends on how many are in the match: 500 with one or two, 400 with up to four, 300 with up to six, 240 with up to eight, 200 with up to ten and 170 with more. A lower limit on the setup screen still applies.

The code is in `engine/commander.mjs` (one turn of thinking), `city.mjs` (building, trade and workers), `forces.mjs` (training and research), `counters.mjs` (which unit beats which), `intel.mjs` (what it has seen) and `warfare.mjs` (defense, offensives and missions). Everything a computer player remembers lives on its player object, and it uses only the match's own random numbers, so every client in an online room replays the same decisions.

`node tools/arena.mjs` plays full matches between computer players without graphics and prints city growth, income, trade, plans, losses and step times. Pass a JSON object for one match, such as `'{"n":4,"map":2,"seed":7,"minutes":20}'`. Give `rival` a path to another copy of the commander and `rivals` a list of seats to play two versions against each other.

## Checks

```sh
node tools/mechanics.mjs
node tools/orders_test.mjs
node tools/conquest_test.mjs
node tools/objectives_test.mjs
node tools/navigation_test.mjs
node tools/oil_test.mjs
node tools/tree_test.mjs
node tools/civilians_test.mjs
node tools/trade_test.mjs
node tools/market_test.mjs
node tools/units_test.mjs
node tools/projects_test.mjs
node tools/building_test.mjs
node tools/ballistics_test.mjs
node tools/projectile_visibility_test.mjs --godot
node tools/airfields_test.mjs
node tools/naval_test.mjs
node tools/islands_test.mjs
node tools/strategy_test.mjs
node tools/commander_test.mjs
node tools/room_test.mjs
node tools/results_test.mjs
node tools/chat_test.mjs
node tools/check.mjs
node tools/benchmark.mjs
godot --headless --script tools/motion_test.gd
godot --headless --script tools/replay_test.gd
godot --headless --script tools/results_test.gd
godot --headless --script tools/nature_test.gd
godot --headless --script tools/nation_panel_test.gd
godot --headless --script tools/islands_test.gd
godot --headless --script tools/crew_test.gd
godot --headless --script tools/repair_test.gd
godot --headless --script tools/kit_test.gd
godot --headless -- --test=strategy
godot --headless -- --test=orders
godot --headless -- --test=controls
godot --headless -- --test=stress
godot --headless -- --test=market
```

The benchmark orders four armies of 500 through two crossings for 180 simulation steps. Compare mean, p95, maximum, steps over 100 ms, commands, heap use and combat activity on the same machine. It excludes rendering and networking. Pass another copy of `engine/sim.mjs` as the first argument for a baseline.

For graphical checks, set IT_CAPTURE to an existing absolute directory and run `godot -- --test=panel`, `godot -- --test=wide` or `godot -- --test=roster` with a display. The 2,000-unit scenario starts with four armies of 500. It bypasses the normal population cap and serves as a stress test. It does not establish a frame rate on any particular PC.

## Windows packaging

Install Godot's matching 4.8 export templates. After baking and importing, create a sibling release directory and run `godot --headless --export-release Windows`. Place every engine/*.mjs file, the Windows x64 Node runtime named node.exe and its LICENSE in release/engine. Include the font licenses from ui and Godot license and third-party notices in the release folder. Archive the whole folder, including the EXE and PCK. The launcher depends on the external engine files. This preview is unsigned and saves no ongoing matches.

### FPV teams and strategic escalation

Try **City start** as the United States, United Kingdom or France. A drone operator starts near HQ and a loaded silo stands beyond the housing and farms on the positive X/Y side of the base. Germany has the operator but no nuclear access under the current trial rules. In regular matches reach Modern Day and research Optics. Train the operator at a Military academy and place the silo through a worker’s Defense tab with a Military research center standing.

- Right-click a surface target with the operator. One small drone pursues it up to six seconds. Rifle or AA fire can shoot it down. Dedicated anti-air units and mobile AA guns can interrupt an automatic engagement for an in-range drone. A specific attack order still takes priority. Enemy minimaps omit it, but it is visible in normal sight. The operator reloads for 30 seconds once the flight ends. A persistent attack order repeats until the target dies or you change orders. Use scouts to spot targets beyond the operator's own sight. On attack-move or patrol, operators can launch at combatants within their own sight without stopping the advance. They prefer vehicles and ships, and automatically launched drones spread out across targets. No attack disables these automatic launches.
- A silo occupies 7×7 tiles. Its foundation announces construction to everyone. Select the finished silo, designate a point and click FIRE to confirm or OFF to cancel. The first user must win within eight game minutes even if stopped. Further launches do not restart the clock.
- If you saw the launching silo, follow the moving marker on the minimap between liftoff and final descent. A hidden launcher only reveals the public impact warning.
- Destroy the silo within five seconds to interrupt launch. The missile hits at 15 seconds. Move clear of the marked 16-tile radius or protect the target with two completed SAM batteries belonging to the same defender within 12 tiles of the center. The blast deals up to 4,200 damage to both sides. Heavy artillery shells, rocket barrages and bomber drops also damage friendlies in their blast areas. Rearm costs 1,800 steel, 1,300 oil and 4,000 Money and takes one minute.

### Prosperity victory

Choose **Prosperity** under Victory in a normal, Conquest, city or Death Match setup. The extra goal selector offers 5,000 / 10,000 / 20,000 / 40,000 / 80,000 earned resource points per original team seat. Every genuine resource delivered, caught, pumped or transported, plus taxes and town-center exchange commissions, advances your score. Initial or gifted stock, refunded costs, market sales/purchases, and civic relief do not count. God mode is off in this victory mode. Each starting member increases the team target, and previously earned contributions stay with a surviving ally. The highest proportion of the goal wins if several sides cross the target in the same tick; equal proportions go to the lowest surviving seat. Resolve eliminations first; the last surviving side still wins even below its goal. The HUD, F3 player list and observer table show public progress. Results report the final progress, individual contributions and the result reason. Other victory rules are unchanged.
