# Age of Nukes • PC playtest backlog

These requests supersede older rules in the play guide. Check items off when the behavior ships through the private launcher. Keep shared rules across countries and leave contributor model sources intact.

- [ ] Measured civilian and renderer optimization follow-up: [#357](https://github.com/AndrewRhein/Age-of-Nukes/issues/357).

## Dec 28 playtest [#72](https://github.com/AndrewRhein/Age-of-Nukes/issues/72)

Keep these open until verified in the private PC launcher.

- [ ] Rifle squads move, select and fight as one. Keep members adjacent with about one tile of flexibility, shared targeting and one perimeter following the outside of the soldiers’ circles. Preserve individual damage and casualties. [Example to avoid — separated guards at the forest edge](references/squad-cohesion-failure.webp)
- [ ] Show health bars only for selected units, including enemies.
- [ ] Raise fixed-wing aircraft above helicopters and roofs while keeping their ground position clear.
- [ ] Improve melee approach and contact attacks, including workers.
- [ ] Test hero Donald Trump in every capital, following the supplied figurine reference. No basic attack. Bottom-left power sends two heavy bombers to a chosen point in his own vision. Recharge in 45 seconds.
- [ ] Add wild horses and cows.
- [ ] Add wolf caves with local defenders, replenishment until destroyed, and a reward for clearing them.
- [ ] Add more map layouts and two sizes above Huge.
- [ ] Add a tech tree in the lobby and match with a civilization dropdown and horizontal scrolling.
- [ ] Rework the Military Base as a tall, expensive fortress with high durability, all-target area defense, moderate damage and civilization-specific ground production.
- [ ] Animate defensive weapons, especially the guard tower. Match tracking, recoil, muzzle flashes and projectile origins to the visible weapons.
- [ ] Add flat impassable cliffs with rocky faces, turns and gaps that break up open terrain. No changes to range or elevation. Check pathfinding, construction, flight and firing across them.

## Playtest, Dec 26

### Performance

- [x] The game is very choppy now. Optimize it seriously without losing any of the experience.

### Boats

- [x] All boats are jittery, container vessels included. Make them move smoothly.
- [x] Scale container vessels up 50%.
- [x] Many boats get a black, smoke-like circle behind them. Remove it.
- [x] Give submarine missiles an explosion on impact.

### Trucks and roads

- [x] Scale trucks and roads up 2x.
- [x] Empty trucks bobtail: show the cab with no trailer at all, not an empty trailer.

### Aircraft, drones and infantry

- [x] Drone operators need to use their drones more. Find out why they aren't now.
- [x] Make planes smaller.
- [x] Airports heal the units inside them.
- [x] Snipers do less damage to armor.

### Controls and match setup

- [x] Move the camera by pushing the pointer against a side of the screen. Use W, A, S and D as shortcuts.
- [x] Keep dragging walls, roads and pipelines (and selections) while the camera moves.
- [x] Find a way around obstacles for walls, roads and pipelines.
- [x] Post Modern Day: start in Modern Day with everything researched.

### Economy and orders

- [x] Markets twice the size, with everything warehouses did. Remove warehouses.
- [x] Farms 20% bigger and worked straight into the ground, not a raised plot.
- [x] Nobody attacks roads, markets or bridges unless told to.
- [x] Workers fight hand to hand and stand right next to what they gather or build.
- [x] Planes dive nose first into the ground when they are shot down.
- [x] Silos take four times as long to build: 8 minutes, 24 for Iran.
- [x] Build over rubble at any time. It disappears at once.

### Ideas from Age of Empires II

- [ ] More game modes: Regicide, Death Match, King of the Hill, Wonder Race and Defend the Wonder.
- [ ] A match results screen with score, military, economy, technology, society and timeline tabs.
- [ ] A nation panel in the match with bonuses, unique units and a key for what is researched.

## Construction and workers

- [x] Keep the same angle and aspect ratio during placement, construction and completion.
- [x] Replace temporary previews with staged construction art later.
- [x] Treat unstarted placements as walkable, untargetable plans. Allow placement over friendly troops. Prompt the player to clear occupants when construction starts. Never trap, teleport or push soldiers through deliberate blockades.
- [x] Put fields and other ground surfaces under units.
- [x] Keep buildings within their actual footprints.
- [x] After a construction order, finish nearby friendly projects. Respect explicit orders and Stop. Leave unassigned workers idle.
- [x] Start local gathering after building a mining camp, lumberyard, barn or field. Limit each field to one farmer including during deliveries.
- [x] Allow drag placement of both wall types with a route preview and total price like pipelines.
- [x] Spread crowded wall crews across panels and clear active builders without moving parked troops.
- [x] Build six-segment gates with a lock over existing walls. Preserve ownership, pathfinding, corners, traffic blocks and safe replacement.
- [x] Make walls wider and taller. Strengthen walls, towers, anti-tank guns and other dedicated defenses.
- [x] Integrate 32 city styles, broaden narrow apartment models and fit the open runway hangar and taxiing aircraft to the 11 by 3 lot.
- [x] Evaluate larger airfield lots and full-size runway clearances. Keep 11 by 3. See the [airfield comparison](docs/checks.md#airfield-size-comparison).
- [x] Anchor fire to building surfaces, with eventual structural damage.
- [x] After finishing, go build any unfinished friendly site in sight, site after site, until given another order (Dec 24).
- [x] A group told to build fields takes one field per worker; extra workers wait beside the plots (Dec 24).
- [x] Friendly soldiers always move out of the way of a worker going to build (Dec 24).
- [x] Workers can fight but are very ineffective: attack on order, hit back when attacked (Dec 24).
- [x] Workers are construction workers with hard hat and hi-vis vest, using sledgehammer, axe, pickaxe or hoe for the job (Dec 24).
- [x] Placeholder scout dogs at the barracks: fast, no attack, run through forest (Dec 24). Final model and effects still to come.
- [x] Keep demolition rubble longer.

## Economy, match rules and interface

- [x] Watch a match of computer players only, with the whole map in view (Dec 24).
- [x] Bring Steel home via road-bound warehouse trucks or container vessels between docks and naval yards. Support road bends, rally orders, blockades and repairs.
- [x] Hook dedicated truck and container vessel art to the existing trade and cargo roles once available.
- [x] Make steel deposits last much longer and look metallic.
- [x] Select resource nodes to inspect type and remaining amount.
- [x] Group oil wells closer together and raise refinery cost so a few refineries serve longer pipeline networks.
- [x] Retain last-seen enemy buildings under fog until scouted again. Never leak unseen changes.
- [x] Lose on destruction of the last unit producer instead of HQ. Preserve resignation and political defeat. Update AI objectives and recovery.
- [x] Enter opens chat and submits named messages on the left. Add the “god mode” command for infinite resources and full vision with fair multiplayer handling.
- [x] Give commands, research and action buttons their own illustrated icons.
- [x] Left-align and compact the middle selection panel.
- [x] Place economy and army scores above the minimap and navigation shortcuts, including idle workers, at its four corners.
- [x] Scale bot production with sustained surpluses, available population and safe exits.
- [x] Up to 12 seats on every map with teams 1-6 or free for all, dynamic fair starts and resources, shared vision and team victory.
- [x] Nuclear detonations burn trees and berry bushes in the blast radius.

## Movement, weapons and effects

- [x] Make infantry a little faster than a regular tank.
- [x] Replace legacy infantry art across all 11 shared roles. Keep the unarmed civilian separate.
- [x] Launch visible tank shells on flat paths from the barrel. Draw physical artillery rounds and vary explosion effects.
- [x] Use moving missiles and torpedoes for submarines and other launchers, including a climbing and descending submarine missile.
- [x] Apply friendly fire to heavy artillery, bombing and nuclear blast areas.
- [x] Double strategic weapon costs, increase blast damage and radius substantially, and synchronize warnings and AI evacuation.
- [x] Use the detailed launch complex, sliding doors, rising missile and terminal descent to the designated impact point.
- [x] Extend the offscreen middle of strategic missile flight with a map trajectory.
- [x] Keep new planes inside the airport until dispatched and preserve mandatory return for service.
- [x] Double initial and refueled endurance for fixed-wing aircraft.
- [x] Keep fixed-wing aircraft moving through turns and bombing runs. Only helicopters and drones can hover. Give jets strafing passes and bombers straight release runs with falling bombs.
- [x] Normalize aircraft sizes, especially helicopters.

## For ChatGPT (not Claude)

- [ ] Rebuild the resource nodes and trees.

## Playtest, Dec 27 (afternoon)

### Squads (in progress)

- [x] Rifle squads, for testing: a squad of 15 riflemen for 10 population. Each shoots, runs and moves independently, but stays together as a unit (the shape of the formation can stretch a bit as they move or fight). Hordes of infantry that tanks can rip to shreds (run over, blasted apart) but that pack a punch by numbers. The BFME2 concept, not its exact system.

### Airports (next, after squads)

- [x] Airports - have a cancel button so they can stop sending out the planes.
- [x] Planes should heal while in the airports.
- [x] Planes should have double the health.
- [x] A single SAM missile should be able to shoot down ~2 bombers if they're flying through its area of detection, an AA gun should be able to shoot down ~1. But not crazy amounts.
- [x] Make sure all planes, including the Iran kamikaze planes, are flying, not just floating.

### Later list (after airports, in this order)

- [x] Reduce artillery range by 20%.
- [x] Make oil pumps last 1.5x as long.
- [x] Make all vehicles 20% more expensive.
- [x] All infantry 30% cheaper but 15% less health and damage.
- [ ] Add diagonal walls and gates. They don't happen currently.

### To do (after airports)

- [x] Tanks are spazing out, jittering all over while fighting. In general, they should only move when they actually move. They shouldn't just zip around while fighting. If they're pursuing or were told to go somewhere, they should be moving. They should never slide.
- [x] Reduce rate of fire of all vehicles by 20%, and movement speed by 15%.
- [x] Reduce artillery damage to buildings by 20%.
- [x] Make all buildings double their health or damage resistance.
- [x] Roads look absolutely awful now. There are spaces between each road segment now. Make it fit into the building's footprint. Make the footprint ~20% bigger though. (Each piece now fills its 2 x 2 plate exactly, 43% wider than the cut-down road; a 3-tile road is the next size up on the grid.)
- [x] Make scout dogs be produced at the town center, not from barracks.

## Playtest, Dec 27 (evening)

### Civilizations and unit appearance

- [ ] Match North Pole, Silverback Empire and Wild West shadows to the regular civilizations. Leave the rest of these packs alone.
- [ ] Use one instantly recognizable construction worker across regular nations and jobs. Keep the outfit fixed and animate the right tool and motions for each task.
- [ ] Use one shared appearance per universal unit across regular nations. Preserve national gameplay differences and unique units.
- [ ] Show every available model by universal unit role in-game or in the 3D viewer. Let Andrew choose and change the shared model for each role.

### Rifle squads

- [x] Check 5 × 3 ranks in simulation during diagonal marches, head-on crossings, a one-tile breach and Stop. Check one outline per squad on hover, selection and enemy inspection in the headless client.
- [ ] In the PC launcher, check the white perimeter at normal zoom and on bridges. Send two friendly squads through one another, then stop one just beyond a gap. Check for circling, flickering or individual foot rings.

- [ ] Treat a rifle squad as one selectable unit with one enclosing ring inspired by BFME2. Cover clicking, box selection, orders and the selection panel.
- [ ] Keep riflemen together through moves, turns, obstacles and combat. Individual soldiers still move, shoot, take damage and die independently.

### Terrain, workers and construction

- [ ] Let tanks and heavier vehicles drive through and knock down trees. Exempt light tanks and comparable light vehicles. Keep fallen timber harvestable and walkable.
- [ ] Cut worker carry capacity by 50% and require melee contact to attack.
- [ ] Make building placement responsive. Avoid redundant validation and stale rapid clicks after the player stops. Preserve intentional queued builds.
- [ ] Give working builders audible construction sounds.
- [ ] Fill farm lots to the edges, join neighboring fields seamlessly and soften exposed edges naturally into the terrain.

### Minimap and scores

- [ ] Show every player's economy and military scores above the minimap, with a visibility toggle.
- [ ] Rework the minimap for finer terrain detail and smaller markers that scale with map size. Preserve fog, camera navigation and warnings.

### Projectile visibility

- [ ] Investigate missing bombs and intermittent artillery shells. Verify release, visible flight and impact, including busy battles and large maps.
