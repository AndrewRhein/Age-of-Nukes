# 06 Nuclear and strategic play

Current rules these ideas build on, checked in `engine/strategic.mjs` and `engine/roster.mjs`:

- Silo: 7 x 7 tiles, 4,200 HP, 2,800 Timber, 4,800 Steel, 2,700 Oil, 9,000 Money, 480 seconds to build, one missile included. Rearm: 1,800 Steel, 1,300 Oil, 4,000 Money, 60 seconds.
- Launch: 50 ticks (5 seconds) to kill the silo, impact at 150 ticks. Blast radius 16 tiles, 12,600 damage, full within 6 tiles.
- Two SAM batteries of one defender within 12 tiles of the target always stop the missile.
- The first user must win in 4,800 ticks (8 minutes). Iran is exempt. Germany has no silo.
- Computer players answer silos and strikes, but never build or fire one. Idea 1 fixes that and makes every other idea matter in solo play.

Every idea changes shared rules, so each needs a new protocol number in `engine/bridge.mjs`. All new state lives as plain data on the World so that `engine/save.mjs` and `engine/clone.mjs` carry it.

## Computer leaders with a nuclear temper

*Rank 1 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: more human AI. Short name: `nuclear-temper-ai`.*

**What the player gets.** Computer players can finally go nuclear. Each one gets a temper at match start: Cautious, Bluffer, Avenger or Gambler. They build silos, send warnings in chat and launch only when their temper says so.

**Why it's fun.** The name of the game becomes a real threat in solo play. You read a rival's mood, then choose to back off, call the bluff or race an army to the silo. Counterplay is the existing set: scout, raid, disperse, or pair SAM batteries.

**How it works, first numbers.**

| Temper | Starts a silo when | Launches when |
|---|---|---|
| Cautious | An enemy silo exists | It was struck first |
| Bluffer | Minute 18, rich | Army value falls under 40% of its peak |
| Avenger | Minute 22 | HQ is lost or it was struck |
| Gambler | Minute 20 | It holds 1.3 times the army value of the next rival, so it can win inside 8 minutes |

- Needs Modern Day, Armory and Optics, plus the full silo price and 25% spare. Easy computers never build one.
- Only one silo per computer player. One computer silo per team under construction at a time.
- Target score: known enemy building value within 10 tiles, minus 3 times its own or allied value. Never fire if an ally's HQ is within 18 tiles.
- A public threat is sent at least 60 seconds before a first launch. Gambler skips the threat.
- After launching first, the army attacks nonstop for the whole 8 minutes.

**Files.** `engine/nuclear_ai.mjs` (new): temper, threat timer, target score. `engine/city.mjs`: add the silo to `agenda`. `engine/commander.mjs`: call the new module and store the temper in the computer's memory. `engine/warfare.mjs`: all-in push after first use. `engine/strategic.mjs`: reuse `control` through the normal command path. `field_desk.gd`: show threats as an alert.

**Art and sound.** None new. Reuse the silo, the alarm cue and chat.

**AI.** This is the AI work. It must use only sighted or remembered targets from `engine/intel.mjs`.

**Test.** `tools/nuclear_ai_test.mjs` (new). Assert the same seed gives the same temper and launch tick, Cautious never fires first, no launch endangers an allied HQ, Germany never tries, and an unseen base is never targeted. On screen, play one 30 minute match against three computers and check that each threat came before its launch.

**First slice.** Avenger only: one computer builds a silo after minute 22 and fires back if its HQ falls.

**Risks.** Early computer nukes would feel cheap, so keep minute 18 as a hard floor. Resource saving for a silo can starve its army. Cap the saving at 30% of income.

## Fallout zones

*Rank 11 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: strategic strikes. Short name: `fallout-zones`.*

**What the player gets.** A nuclear hit leaves a glowing crater zone and a plume that drifts with the wind. Soldiers and workers sicken inside it. Vehicles pass through with little harm, so the ruins belong to armor for a while.

**Why it's fun.** A strike now denies ground and does not just delete it. You can cut a trade road, seal a pass or poison your own advance by firing into the wind. Counterplay: watch the wind arrow, go around, ride in APCs, or clean it up.

**How it works, first numbers.**

| Zone | Radius | Life | Foot units | Vehicles | Buildings |
|---|---|---|---|---|---|
| Crater | 10 tiles | 180 s | 3 HP/s | 1 HP/s | none |
| Plume | 7 tiles | 90 s | 1.5 HP/s | none | none |

- A 52 HP worker lasts about 17 seconds in the crater. A 370 HP main battle tank lasts about six minutes.
- The plume starts at the crater and drifts 0.25 tiles a second, so it travels about 22 tiles.
- Wind has eight directions. It is set from the map seed and turns one step every 120 seconds. An arrow sits beside the minimap.
- Units inside a transport take nothing. Aircraft in flight and ships take nothing.
- Farm plots and trees in the crater give no harvest until it fades.
- Three combat engineers standing within 3 tiles of the center clear a crater in 45 seconds. They take half damage.
- Zones damage all sides, and never overlap in effect. The strongest one counts.

**Files.** `engine/fallout.mjs` (new): zones, wind, damage every 10 ticks. `engine/strategic.mjs`: `impact` adds the zone. `engine/sim.mjs`: one call each tick and the harvest block. `engine/economy.mjs`: skip sites in a crater. `engine/commander.mjs`: route avoidance. `engine/bridge.mjs`: send zones. `command.gd`: minimap stain and wind arrow. `main.gd`, `projectiles.gd`: ground stain and dust.

**Art and sound.** Reuse `operation_ground.gdshader` with a sickly green tint and `operation_cloud.gdshader` for the plume. Add a soft ticking loop for selected units inside.

**AI.** Foot units treat a zone as they treat a strike today and move out. New foot orders path around it. Armor may cross.

**Test.** `tools/fallout_test.mjs` (new). Assert exact damage over 100 ticks, no damage inside an APC, expiry on the exact tick, the same drift after save and load, and engineer cleanup at 45 seconds. On screen, check the stain edge matches the damage edge.

**First slice.** A fixed crater with foot damage and a visible stain. Add wind and plume next.

**Risks.** Poison deaths can look like a bug, so sick units need a marker. Cap live zones at 12 and merge craters closer than 4 tiles. Damage should credit the launcher but earn no Battlefield Power points.

## Shelters and the siren button

*Rank 58 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: strategic strikes. Short name: `civil-shelters`.*

**What the player gets.** A new civil shelter with a heavy blast door, plus one Siren button. Press it and every nearby worker and loose foot soldier runs for the closest free place. Press All clear and workers go back to their old jobs.

**Why it's fun.** The 15 second warning becomes a scramble, not a shrug. You watch the door and decide when to shut it on the last runner. Counterplay: a fake alarm costs you work time, and enemy troops can camp on the exit.

**How it works, first numbers.**

- Shelter: 3 x 3 tiles, 1,500 HP, 220 Timber, 180 Steel, 150 Money, 20 seconds, 2000s epoch, limit 6.
- Holds 20 foot units or workers. It cannot fire.
- Door closed: the building takes at most 60% of its maximum HP from one nuclear blast, and everyone inside lives. The limit applies only to nukes. Artillery can still destroy it.
- Door closes in 2 seconds and opens in 3 seconds. An open door gives no blast protection.
- The siren reaches workers and foot units within 18 tiles of any shelter. They run 25% faster for 15 seconds.
- A worker at 2.05 tiles a second covers about 38 tiles in those 15 seconds, so spacing matters but is fair.
- If the building falls to normal fire, occupants step out with half their current health.
- All clear restores each worker's old gather or build job.
- Siren cooldown: 45 seconds.

**Files.** `engine/shelters.mjs` (new): siren, door, job memory. `engine/roster.mjs`: the site. `engine/transport.mjs`: accept workers and foot units, reserve places. `engine/strategic.mjs`: blast limit for a closed door. `engine/sim.mjs`: commands. `engine/civs.mjs`: add it to the defenses group. `command.gd`: build slot, Siren, Door and All clear buttons. `civs/ROLES.md`: role entry.

**Art and sound.** `vehicle-models/building-standard/buildings/shelter.js` (new): a low grass mound with a steel door. Use the bunker model at first. Add a rising siren, distinct from the attack alarm.

**AI.** Builds one shelter near HQ and one near its largest work site when an enemy starts a silo. Sounds the siren if any strike lands within 20 tiles of workers.

**Test.** `tools/shelters_test.mjs` (new). Assert 20 places exactly, no double booking, survival with the door shut, death with it open, old jobs restored, and save and load in mid run. On screen, run a 60 worker alarm and check for a jam at the door.

**First slice.** One shelter type, a siren for workers only, and a door that always closes at impact.

**Risks.** Players could hide an army forever. Count occupants as population and give them no healing. Sixty path requests in one tick can spike, so spread them over 5 ticks in ID order.

## A missile shield you can fight through

*Rank 107 of 153. Fun 7 of 10. Size L, about a week. Needs: strategic strikes. Short name: `layered-missile-shield`.*

**What the player gets.** Missile defense becomes a visible duel in the sky. Defenders build Shield sites and stock interceptors. Attackers may add decoys to their missile to drain them.

**Why it's fun.** Today two SAM batteries always win, so the biggest weapon in the game has a cheap off switch. Now both sides spend and guess. Attackers can also bomb the shield first, which creates a proper battle before the launch.

**How it works, first numbers.**

- Shield site: 3 x 3 tiles, 1,400 HP, 150 Timber, 500 Steel, 180 Oil, 600 Money, 40 seconds, Modern Day, limit 4. It covers 14 tiles and cannot shoot planes.
- It starts with 2 interceptors and holds 4. Each extra costs 250 Steel, 100 Oil and 300 Money, and takes 30 seconds.
- A missile has 1 warhead. Before launch the owner may buy 1 to 3 decoys at 400 Steel and 500 Money each.
- From tick 90 to tick 140 of the flight, each site in range fires one interceptor every 15 ticks, so 4 shots at most.
- Each shot removes one incoming object, decoys first. With a completed Radar station within 20 tiles, the real warhead is hit second at the latest.
- Each SAM battery within 12 tiles of the target removes one decoy only. Two paired batteries still stop a missile that has no decoys, so old habits still work.
- No random rolls. The result depends only on objects, shots and radar.

**Files.** `engine/missile_shield.mjs` (new): flight objects and shots. `engine/strategic.mjs`: decoy purchase in `control`, shield check in `impact`. `engine/roster.mjs`: the site and its stock. `engine/doctrine.mjs`: give Israel's SAM discount to it. `engine/city.mjs`: computer building. `engine/bridge.mjs`: send shots and remaining objects. `command.gd`: stock counter, decoy buttons. `projectiles.gd`: climbing interceptors and mid air bursts.

**Art and sound.** `vehicle-models/building-standard/buildings/shieldSite.js` (new). Start with `samSite.js` drawn 20% larger. Reuse missile trails and flak bursts high in the sky.

**AI.** Builds one Shield site after its second SAM battery if an enemy silo exists. Its own launch buys one decoy per visible enemy site, up to 3.

**Test.** `tools/missile_shield_test.mjs` (new). Assert full outcome tables for 0 to 3 decoys against 0 to 4 interceptors, with and without radar. Assert allied sites help, unfinished sites do not, and replay is identical. On screen, check each burst matches a removed object.

**First slice.** Shield site, two interceptors and one optional decoy. Radar and restocking come after.

**Risks.** Team games could stack shields until nothing lands, so at most two sites may fire at one missile. Show the outcome rule in the tooltip, or losses will feel random.

## The launcher that will not sit still

*Rank 60 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: strategic strikes. Short name: `road-missile-launcher`.*

**What the player gets.** A road launcher carries one small warhead. It must stop, raise its missile and fire, and then it is public knowledge. Between shots it hides, drives and sweats.

**Why it's fun.** The silo is a fortress you besiege. This is a manhunt. The owner picks roads, woods and escorts while hunters send scouts, drones and special forces.

**How it works, first numbers.** These are final values, after the vehicle adjustments in `engine/roster.mjs`.

| Value | Road launcher |
|---|---|
| Built at | Artillery factory, Modern Day, needs Optics and one finished silo |
| Cost | 900 Steel, 700 Oil, 2,500 Money, 120 seconds, 4 population, limit 2 |
| Body | 420 HP, speed 1.3, sight 9, no other weapon |
| Range | 20 to 90 tiles |
| Warhead | 9 tile radius, 5,000 damage, full within 3 tiles |
| Firing | 8 seconds to raise, 5 more seconds to lift, 10 seconds of flight |
| Rearm | At the silo: 900 Steel, 600 Oil, 2,000 Money, 90 seconds |

- Destroying it before lift stops the launch. It cannot move from the start of the raise until 6 seconds after lift.
- The first shot counts as first use and starts the same 8 minute clock.
- When it fires, every enemy gets a 12 tile search ring on the minimap for 30 seconds. Its center is off by up to 8 tiles, chosen from tick and unit ID.
- While parked beside trees for 10 seconds it can only be seen from within 6 tiles.
- Losing it after it has fired has no extra penalty. Losing it while loaded makes a normal 2 tile explosion, never a nuclear one.

**Files.** `engine/strategic.mjs`: let a strike come from a unit and carry its own radius, damage and lift time. `engine/roster.mjs`: the unit and limit. `engine/sim.mjs`: command and locked movement. `engine/recon.mjs`: tree cover. `engine/commander.mjs`: read the strike's own radius. `engine/warfare.mjs`: hunt party. `engine/bridge.mjs`, `command.gd`, `visuals.gd`: raise animation, buttons and ring. `ROSTER.md`: row.

**Art and sound.** Reuse `vehicle-models/ground-vehicles/18-iskander-m.js`, with the missile tube split so it can rise. Reuse the silo steam and launch sound at a higher pitch.

**AI.** Keeps it 15 tiles behind its HQ with two anti-air vehicles. When hunting, sends recon vehicles and one helicopter group to the ring.

**Test.** `tools/road_launcher_test.mjs` (new). Assert range limits, the lift cut off, the correct small blast, the first use clock, the ring offset repeating from the same seed, and save and load in mid raise. On screen, check the ring never sits exactly on the launcher.

**First slice.** The truck fires once from a fixed stance with the smaller blast and search ring. Tree cover can wait.

**Risks.** Hard coded blast radius is used in several places, so search for every use of `blastRadius`. Two launchers plus a silo could be too much burst. Share one cooldown of 90 seconds across all launches by one player.

## Dummy silos and ghost launches

*Rank 8 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: strategic strikes. Short name: `ghost-launch`.*

**What the player gets.** You can build a plywood silo that looks real to everyone else. It can also stage a fake launch with the same alarm and the same impact countdown. Radar owners may learn the truth in time.

**Why it's fun.** Every warning becomes a question. Scatter now and lose the battle, or stand firm and hope it is fake? When the sky stays empty and a banner pops up over the target, everyone laughs except the victim. Counterplay is radar, scouts and nerve.

**How it works, first numbers.**

- Dummy silo: 7 x 7 tiles, 700 HP, 600 Timber, 100 Steel, 400 Money, 60 seconds of work, limit 1, Modern Day.
- It triggers the normal public message that a silo has begun. To rivals its site progress is shown at silo speed, 8 minutes.
- Rivals see 4,200 maximum HP. Any damage taken reveals it at once.
- Ghost launch: 400 Steel, 300 Oil, 500 Money, 180 second cooldown. A real silo may use it too, without spending its missile.
- It shows the usual 15 second warning and target. No damage. It never starts the first use clock.
- Radar: an enemy with a completed Radar station or an Early warning aircraft sees "Unconfirmed track" at once. After 7 seconds it turns to "False track" or "Confirmed". That leaves 8 seconds to run if real.
- Rivals with no radar learn only at impact time.
- A fooled player gets 150 Money back as a laugh prize, which also softens repeated tricks.

**Files.** `engine/deception.mjs` (new): what each seat believes. `engine/strategic.mjs`: ghost strikes that skip `impact`. `engine/roster.mjs`: the dummy. `engine/sim.mjs`: announcement and damage reveal. `engine/bridge.mjs`: per seat view of HP, kind and track status. `engine/intel.mjs`: computers store the belief, not the truth. `command.gd`, `main.gd`: buttons and banner states.

**Art and sound.** Reuse the silo model. When revealed, swap to a tan plywood texture with visible props. A ghost impact drops a parachute banner and plays a sad horn, made locally.

**AI.** Without radar it trusts 100% of warnings at first, and 60% after two ghosts from the same player. With radar it waits 7 seconds if its units need less than 8 seconds to escape.

**Test.** `tools/ghost_launch_test.mjs` (new). Assert no damage, no clock, per seat reports that hide the fake, radar reveal on tick 70, and that the packet sent to a rival holds no field that gives it away. On screen, compare the real and fake silo side by side from a rival seat.

**First slice.** Ghost launch from a real silo plus the radar check. Add the dummy building second.

**Risks.** Any leaked field spoils the trick, including build time, HP and the unit list in watch mode. Watchers may see the truth. Spam is annoying, so the cooldown must be per player, not per site.

## The red phone

*Rank 144 of 153. Fun 7 of 10. Size L, about a week. Needs: [Computer leaders with a nuclear temper](06-nuclear.md#computer-leaders-with-a-nuclear-temper). Short name: `hotline-deals`.*

**What the player gets.** A red phone panel lets you offer one of four simple deals to any rival, human or computer. Each deal has a timer and a cash bond held by the game. Break your word and you lose the bond in front of everyone.

**Why it's fun.** Nuclear standoffs are about talking while your finger is on the button. A two minute truce can save a city or buy time for a betrayal. Counterplay: refuse, ask for a larger bond or watch the clock.

**How it works, first numbers.**

| Deal | Lasts | What counts as breaking it |
|---|---|---|
| Ceasefire | 120 s | Dealing over 200 damage to the other side |
| No first use | 300 s | Launching at anyone while it is unused |
| Silo inspection | 30 s | Nothing. Both sides see each other's silos and stock |
| Scrap together | 60 s | Failing to dismantle one loaded missile each |

- Bond: each side pays 500, 1,500 or 3,000 Money. Kept deals return it in full.
- A breaker's bond goes to the other side. The breaker also gets a public Oathbreaker mark for 300 seconds, and computers then refuse every offer.
- During a ceasefire units do not attack that side on their own. A direct attack order still works, after one warning click.
- Scrap together pays each side 2,500 Money. The silo stays and can rearm at the normal price.
- Offers expire after 20 seconds. One open offer for each pair of players. Wait 60 seconds after a refusal.
- Deals never change victory. Ceasefire partners are not allies.

**Files.** `engine/hotline.mjs` (new): offers, bonds, breach checks. `engine/dispatch.mjs`: parse `/deal` messages beside `/give`, and count breach damage. `engine/sim.mjs`: automatic target choice respects a ceasefire. `engine/strategic.mjs`: breach check on launch, missile removal. `engine/recon.mjs`: inspection sight. `engine/commander.mjs`: answers. `engine/bridge.mjs`: state for each seat. `field_desk.gd`: the phone panel.

**Art and sound.** A red phone icon and a loud old bell. Reuse leader portraits for the caller.

**AI.** Accepts a ceasefire when its army is below 70% of yours or it fights on two fronts. Accepts No first use if it has no silo. Gambler breaks a deal if it can win within 8 minutes.

**Test.** `tools/hotline_test.mjs` (new). Assert bond totals never create Money, breach fires at 201 damage and not at 200, expired offers do nothing, two offers on one tick resolve in seat order, and save and rejoin keep timers. On screen, check that units stop shooting within one second of a truce.

**First slice.** Ceasefire with a fixed 500 bond between a human and a computer.

**Risks.** Three players can gang up in free for all. Limit each player to two live deals. Shots already in the air must not count as a breach, so ignore damage in the first 3 seconds.

## Dead Hand

*Rank 17 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: strategic strikes. Short name: `dead-hand`.*

**What the player gets.** A control room upgrade for a silo. Choose a target in secret, arm it, and the silo will launch if your nation is destroyed. Everyone is told that you have it, but not where it points.

**Why it's fun.** Now finishing a beaten enemy is a puzzle. Do you storm the HQ, or go for the silo first? The loser gets one last dramatic act and the winner gets a fair warning. Counterplay: kill the silo, cut its relay or evacuate before the final blow.

**How it works, first numbers.**

- Upgrade at a loaded silo: 1,500 Steel, 800 Oil, 2,500 Money, 90 seconds. Arming is announced to all.
- Trigger: the owner would be eliminated by losing the last producer or, in headquarters victory, the HQ. Resigning, time limits and losing power after first use never trigger it.
- When triggered, the silo and one relay stay standing for 20 seconds while all else falls. The public alarm shows the target for those 20 seconds, then the normal launch sequence begins.
- Total warning from defeat to impact is 35 seconds.
- Relay mast: 2 x 2 tiles, 900 HP, 80 Timber, 160 Steel, 15 seconds, limit 2. Dead Hand needs at least one standing mast within 40 tiles of the silo. Destroy every mast and it is off.
- The target must be at least 20 tiles from any ally's HQ.
- Changing the target takes 30 seconds and is silent.
- No political clock, since the owner has already lost. The owner can still watch and gets credit for damage.
- If the strike destroys the last rival on the same tick the match can end as a draw.

**Files.** `engine/dead_hand.mjs` (new): arm, trigger, grace period. `engine/sim.mjs`: `settleDefeats` keeps the silo and mast for the grace period. `engine/strategic.mjs`: a launch with no living owner. `engine/roster.mjs`: mast and upgrade. `engine/results.mjs`: credit and ending text. `engine/bridge.mjs`: hide the target until triggered. `command.gd`, `results.gd`: buttons and last act card.

**Art and sound.** `vehicle-models/building-standard/buildings/relayMast.js` (new), a striped mast with a red lamp. Use the Radar station model at half size first. Add a slow beeping that speeds up.

**AI.** Avenger and Cautious computers buy it. Attackers with a known mast send a strike wing at it before the last push.

**Test.** `tools/dead_hand_test.mjs` (new). Assert the trigger on last producer loss, no trigger on resignation or political defeat, cancel when masts fall, exact impact at 350 ticks, team play with a living ally, and save during the grace period. On screen, finish a computer player and time the warning.

**First slice.** Arm at the silo with no masts, and a 20 second grace period after the last producer dies.

**Risks.** Defeat code assumes a dead seat owns nothing, so every owned list needs care. A player could arm and then throw a game to spoil a third player. The ban on resigning covers the easy case, and the 35 second warning softens the rest.

## Loose warhead

*Merged into [Loose Warhead](03-modes.md#loose-warhead). Kept for its detail.*

**What the player gets.** In Modern Day a neutral convoy drives across the map with one warhead on board. Beat the escort, take the truck and drive it home. Load it into your silo, or sell it to the disarmament agency for Money and goodwill.

**Why it's fun.** It is a moving treasure that pulls every army into one brawl. The thief becomes the target for the whole trip home. Countries without a silo still want the cash, so nobody sits out.

**How it works, first numbers.**

- Lobby option, off by default in multiplayer and on in solo. First convoy at 20 minutes, then every 10 minutes. One at a time.
- Route: from one map edge to the opposite edge through the middle third, chosen from the map seed. A public 60 second notice draws the route.
- Warhead truck: 900 HP, speed 1.6, no weapon. Escort: 2 light armored vehicles, 1 main battle tank and 1 rifle squad of 15.
- At zero HP the truck is disabled, not destroyed. Any foot unit takes it by standing within 2 tiles for 6 seconds with no enemy inside 5 tiles.
- The captor drives it at speed 1.3. Its position shows to all players every 10 seconds.
- Deliver to a spent or empty silo: free missile, ready after 20 seconds. Saves 1,800 Steel, 1,300 Oil and 4,000 Money.
- Deliver to an HQ or Town center: 3,000 Money and 2 civic credits, within the normal cap of 8.
- If nobody claims it in 4 minutes, or it reaches the far edge, it leaves.
- It never goes off by accident.

**Files.** `engine/loose_warhead.mjs` (new): timer, route, capture, delivery. `engine/sim.mjs`: tick hook and neutral orders. `engine/strategic.mjs`: accept a delivered missile. `engine/initiatives.mjs`: credit grant. `engine/shared_rules.mjs`, `engine/match_options.mjs`, `engine/lobby.mjs`: the option. `engine/maps.mjs`: edge route check. `engine/warfare.mjs`: join or ambush. `engine/bridge.mjs`, `command.gd`, `main.gd`: route line, marker, option row.

**Art and sound.** Reuse the truck family in `vehicle-models/ground-vehicles/`, such as `vehicle-models/ground-vehicles/20-typhoon-k.js`, with a yellow stripe and a flashing lamp. Add a two tone convoy horn.

**AI.** Sends a raid if its army is at least 25% stronger than the escort. Otherwise waits at the thief's likely road home. Computers without a silo always sell.

**Test.** `tools/loose_warhead_test.mjs` (new). Assert a legal route on every land map, the same route from the same seed, one owner after a tied capture, both delivery rewards, credit cap, expiry, and save while carried. On screen, play one convoy with four computers and check they really fight for it.

**First slice.** One convoy at 20 minutes with the sell reward only.

**Risks.** Island maps may have no land route. Use a container vessel there, or switch the event off. A leading player may win every convoy, so start routes on the side away from the top score.

## Brink: a mode where the world can lose

*Rank 141 of 153. Fun 8 of 10. Size L, about a week. Needs: [Shelters and the siren button](06-nuclear.md#shelters-and-the-siren-button), [Computer leaders with a nuclear temper](06-nuclear.md#computer-leaders-with-a-nuclear-temper). Short name: `brink-mode`.*

**What the player gets.** A new 25 minute game mode. Each player starts in Modern Day with a city and a loaded silo. You win by having the most people safely housed at the end. Every detonation pushes a shared Winter meter, and at 100% everybody loses.

**Why it's fun.** It is a party game about nerve. One nuke can win it, and so can someone else's panic. The last five minutes are all threats, bluffs and broken plans. Counterplay is shelter, shields, raids on silos and talking rivals down.

**How it works, first numbers.**

- Start: completed HQ, 12 houses, 3 apartment complexes, 20 workers, one rifle squad, one SAM battery, one loaded silo and 4,000 of each resource. The Money stock is 8,000.
- The first use clock is off in this mode. All nations may use a silo, Germany included.
- Score: housing places in completed homes still standing. That is 8 for a house and 24 for an apartment complex, so the start score is 168.
- Winter meter: each detonation adds 100 divided by (3 + number of players), rounded up. Four players reach 100% on the seventh blast. Twelve reach it on the fifteenth.
- It falls by 1 point every 30 seconds.

| Winter | Effect on everyone |
|---|---|
| 25% | Food income down 20% |
| 50% | Food income down 40%, sight down 2 tiles |
| 75% | Food income down 60%, sight down 4 tiles, foot units 15% slower |
| 100% | The world is lost. No winner |

- At 100% the match ends as a draw with its own ending card. The player who launched most is named the villain.
- No silo may fire in the first 4 minutes. A rearm costs the normal price.
- Losing your HQ does not remove you. Zero housing does.

**Files.** `engine/brink.mjs` (new): start layout, meter, score. `engine/lobby.mjs`: new mode 10 in `MODES` and `modeRules`. `engine/shared_rules.mjs`, `engine/match_options.mjs`: allow the mode. `engine/sim.mjs`: setup, effects, and the existing no winner result of -2. `engine/strategic.mjs`: meter hook and clock switch. `engine/rules.mjs`: lift the silo ban here. `engine/results.mjs`, `results.gd`: score and ending. `main.gd`, `match_presets.gd`: menu. `command.gd`: meter. `atmosphere.gd`: darker light and snow tint.

**Art and sound.** A dark blue light grade for each winter step. Reuse snow ground tints. Add a low wind loop, plus one calm piano sting for the ending.

**AI.** Uses its nuclear temper, with the meter added. Cautious stops launching at 50%. Gambler launches only when behind and below 75%. All computers favor the score leader.

**Test.** `tools/brink_test.mjs` (new). Assert meter steps for 2, 4, 7 and 12 players, the draw at exactly 100, housing score after damage, room codes that round trip with the new mode, and identical replay. On screen, run a four computer match and check at least one ends with a winner.

**First slice.** Start layout, 25 minute clock, housing score and the 100% draw. Leave out the middle winter effects.

**Risks.** A losing player may end the world on purpose. A player who causes the last blast gets last place in the results, and launches are limited to three for each player. Adding a mode changes the room code range, so check `OPTION_COUNT` still fits in `engine/lobby.mjs`.
