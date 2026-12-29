# Age of Nukes • Game vision

This is a living design proposal. All values, access rules, names and timings are open to balancing. This document describes the intended game. The [shared roster](ROSTER.md) describes the current build.

## Playable milestones

- **Conquest foundation** — Five resources, automatic housing and office taxes, a 500-population ceiling, faster infantry production, three epochs and shared upgrades for riflemen, light tanks, main battle tanks and artillery. Large groups share long-distance navigation. The [play guide](README.md) explains current rules.

The following sections describe targets. Do not assume every proposed system is active in the game.

## The match we want

A player can build a large city, raise an army in minutes, and win by breaking the opposing war economy or defeating its defenders. Aim for the pace of a deathmatch with a conquest objective. Start with generous stockpiles and allow several production buildings to work in parallel. Give players reasons to fight over territory early. Keep the research list short enough that commanding a battle is the main activity.

Design for thousands of units in a match. Use four armies of 500 as a repeatable first benchmark, then increase density. Measure input delay, simulation time, frame pacing and memory during pathfinding, bombardments, reinforcements and city assaults. A benchmark is a target to validate on real PCs. The normal population cap and the stress scenario are separate tuning knobs.

Every country starts from the same commands, resources, unit roles, counters and building functions. Distinctive strengths, equipment, missing technologies and a few special units should change how players approach the map. A player switching countries should be able to play immediately.

## Three epochs and a common technology tree

| Epoch | Intent | Example shared line |
|---|---|---|
| 1970s | Field useful combined forces immediately | Light tank I |
| 2000s | Improve capability and role specialization | Light tank II |
| Modern Day | Gain access to the highest available equipment | Light tank III |

Use a common stat line for each **role and epoch**. A country can field its own real tank model and name for each tier. Its model alone never grants better stats. Apply only explicit country bonuses, technologies and unique-unit exceptions, visible on the unit card. Placeholder art can repeat across countries until the national sets are ready.

- Each line has a producer, epoch, required buildings, prerequisite research and country availability. Show missing requirements on the locked button. Show a permanent national limit distinctly from an unmet requirement.
- A country missing the final light-tank technology keeps the 2000s model and stats. It can still field that line. Compensate through other strengths and check that every country retains an answer to armor, aircraft and massed troops.
- Start with one research purchase per line and tier, affecting surviving units and future production together. Skip repetitive upgrades that add little tactical choice. Allow a deathmatch preset with a later starting epoch and corresponding technologies already granted.

## Battlefield roles

Artillery, tanks, helicopters, fixed-wing aircraft and drones shape a battle. Infantry should be cheap, quick to replace and abundant enough to convey the scale of a breakthrough or bombing run. Basic infantry costs primarily Food and Money. Keep specialist squads useful even against expensive equipment.

- Infantry crossing open ground in a tight mass should suffer against armor, artillery and bombs. Spread formations, cover and supporting vehicles should materially improve survival.
- Infantry has jobs worth protecting. It can screen armor, occupy contested ground, ambush vehicles, escort engineers, raid pipelines and defend cities. Specialist anti-armor and anti-air teams should punish unsupported advances.
- Armor opens routes and protects fragile troops. Artillery punishes static concentrations but needs spotting and protection. Aircraft deliver bursts of force with downtime. Reconnaissance and supply disruption let a smaller force change a battle.
- Judge cost effectiveness across several fights, including replacement time and oil spent. Test exposed infantry, supported infantry and a resource raid against the same budget of armor.

## RTS-inspired progression and city identity

Treat the strengths of classic RTS games as design principles, not asset or ruleset copies. Battle for Middle-earth II is particularly useful for its cohesive battalions, distinctive heroes, earned powers and site-local upgrades; Age of Empires II remains our reference for readable economies, expansion and direct worker control. Empire Earth inspires visible epoch progression while keeping the match focused on modern-era conquest.

- **Battalions:** command a squad as one organized group, maintain ranks during a march and after a halt, and show one ground contour. Individual losses remain visible. Keep friendly infantry traffic forgiving without making solid buildings or held ground passable.
- **Heroes:** make every leader identifiable at ordinary gameplay zoom and quick to locate with a persistent portrait. Test a small, readable leadership progression that rewards actual civilian work and gives nearby workers a capped recovery benefit; keep it deterministic, transparent and local rather than a universal stat multiplier.
- **Civic powers:** earn a capped civic reserve from completed city growth. Spend it on recovery supplies, civilian recruitment, or municipal renewal of damaged completed civilian services through an established government building. Explain cost, cooldown, capacity and blocked exits; avoid free resources for idle or unfinished foundations. These are original support mechanics, not a copy of any spell names or effects.
- **Local city services:** prototype a mutually exclusive service wing at each developed town center. A residential wing or resource exchange should change that site's economic role and give placement real value, not add another repetitive global research tier. Show the selected wing, installation progress and meaningful tradeoff; do not add an extra resource merely to pay for it.
- **Match usability:** keep the technology guide searchable by nation and era, post-match tables sortable, and spectator camera controls useful for clean footage. The next candidates are compact production summaries, clearer worker-capacity and delivery previews before placing infrastructure, and scenario presets that let players experiment with different match pacing.

Prototype changes must pass deterministic save/replay and same-version multiplayer tests, a fresh art build, and the private Windows launcher playtest before marking the corresponding backlog items complete. Measure actual performance at high population; do not treat lower draw submissions alone as verified FPS improvement.

## Economy and cities

Five resources share one compact HUD. Use large, readable deposits and few routine inputs. Players should spend their attention on **where to expand and what to defend**.

| Resource | Supply | Main pressure |
|---|---|---|
| Food | Farms and other food sources | Workers and mass infantry |
| Timber | Large forests and lumberyards | Early construction and expansion |
| Steel | Large deposits, mining camps and returning trade convoys | Armor, production and fortifications |
| Oil | Finite fields feeding pumps, pipelines and refineries | Heavy equipment and sustained air operations |
| Money | Automatic taxes from homes and businesses | Personnel, procurement, research and strategic weapons |

Houses provide population capacity and recurring tax income. Apartments scale housing. Businesses and skyscrapers add tax revenue and make a dense city a valuable target. Start with flat income per completed building and a simple business bonus capped by available housing. Show the resulting income per minute before placement. Avoid zoning, individual tax settings or assigning citizens to offices. Make repeated placement and rebuilding fast. Losing housing should slow reinforcement without deleting existing units.

### Steel trade

Use an owned warehouse or harbor as the home terminal. Road-bound trucks and seagoing container vessels bring back Steel from a second domestic or foreign terminal. Pay on delivery. A distant partner is worth defending, and choosing a longer road through safe territory costs time. Preserve ambushes, road cuts, blockades and rerouting as alternatives to attacking the city directly. Keep the shared vehicle IDs `trade` and `cargo` when the dedicated models arrive.

### Oil supply

1. Workers build pumps on designated oil fields. They never carry oil back by hand. Provide long-lived, high-yield deposits with a visible remaining reserve.
2. Workers connect pumps to a refinery with a drag-to-place pipeline. Route around obstacles and show the price and connected status before confirming. A refinery credits oil automatically from all connected pumps.
3. A broken connection stops delivery from the isolated pumps. Preserve the oil still in the ground. Highlight the break and allow one repair order. Redundant paths should keep connected pumps working without duplicating output.
4. Fields eventually run dry. Warn early, favor expansion to fresh deposits, and keep infantry affordable when fuel is scarce. Start with oil paid on heavy-unit production and aircraft rearming. Avoid immobilizing an entire existing army when stocks hit zero.

Test a match where the richest city loses its oil route, then one where a fuel-rich player loses the tax base. Both should have meaningful recovery options.

## Air and naval operations

**Airports.** Give each airport a visible aircraft capacity and finite runway throughput. Aircraft taxi from the hangar, take off down the runway, spend fuel in flight and return with enough reserve to land. Landed and taxiing aircraft can be shot by ground units. Aircraft disappear into the hangar for refueling and rearming. Show hangar occupants, reserved landing slots and readiness. Route returning aircraft to the nearest reachable compatible airport with space, rerouting if it is destroyed. Decide how emergency landings and occupied hangars behave before balancing airport raids.

**Bombers.** Track fuel and bomb loads separately. One drop can consume only part of the payload. Allow queued targets while bombs remain. After the final drop, automatically return to the nearest eligible airport. Low fuel has priority over another run.

**Drones.** Large reconnaissance and attack drones operate without airports. Make them fragile, useful for slipping through gaps and less effective in a direct fight. Small one-way drones belong to a specialist infantry operator. Give the operator a long-range targeted order, a visible limit of one active drone and a long reload after detonation or interception. The drone should be very easy to destroy if detected.

**Submarines.** Travel on the surface and submerge for a limited fighting window. Weapons require submersion. Surface automatically to recharge when that window ends. A submerged boat remains faintly visible in the main view within normal vision. Hide it from the enemy minimap unless a nearby anti-submarine unit or detection system such as sonar can locate it. Firing reveals its minimap contact for roughly two minutes. Try a last-known-position marker after contact is lost so an attack has consequences without granting permanent tracking. Differentiate nuclear propulsion from nuclear weapons access.

## Strategic escalation

Only eligible countries can develop atomic missiles or bombs. All strategic weapons should demand a major investment, preparation time and a visible, vulnerable launch facility. A player losing the war should rarely be able to buy an instant reversal. Preserve counterplay through warnings, interception, dispersal and attacks on infrastructure. A successful strike should devastate a concentrated target while leaving the wider match playable.

Proposed first-use rule for testing:

1. Before the first launch, show a clear confirmation with the consequences. Announce the first launch to every player even if the weapon is intercepted.
2. The initiator must win within a visible countdown or be removed from power by their own nation. Start testing at **eight game minutes**, then tune against actual match lengths. In team games, test removing only the initiator while allies continue. Make the countdown and victory conditions visible to everyone.
3. The first launch opens unrestricted retaliation for everyone. Other players can use any strategic weapons they already qualify for without a new political penalty. Existing national limits, cost and preparation still apply. The original countdown remains, and further launches never reset it.
4. Reserve the same category for other exceptionally destructive weapons only if they warrant the same stakes. Test allied abuse, simultaneous launches and attempts to trigger escalation just before resigning.

Alternative if the countdown routinely decides games too abruptly: impose escalating domestic economic disruption on the initiator until victory. Test one penalty at a time.

## Country concepts to explore

| Country or regional concept | Proposed identity | Balance checks |
|---|---|---|
| United States | Data centers generate a small Money income with modest compounding growth, rewarding early investment. Best-in-class submarines, including nuclear-powered boats. | Cap the growth per center, show the next income increase, and make the investment vulnerable. Test whether naval superiority still has affordable counters. |
| Middle East concept, specific nation pending | Access to exceptionally expensive atomic weapons with an exemption from the first-use political countdown. A dangerous long-game opponent. | Keep preparation conspicuous and costly. First use still opens global retaliation. Test whether the exemption is worth its economic tradeoff. |

These are game-balance concepts. Choose real nations and equipment before assigning national rosters. Keep all special cases explicit in the technology tree.

## Suggested prototype order

1. Validate movement, readable formations, production throughput and performance at scale.
2. Test three shared unit tiers and a single missing upgrade before creating national variants.
3. Add automated taxes, finite connected oil networks and a mass-infantry economy.
4. Test runway capacity, refueling, bomber loads, drone operators and submarine detection in isolated scenarios.
5. Add country bonuses and escalation only after conventional wins and comebacks feel fair.
