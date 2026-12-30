# Battlefield powers

Click the gold counter at the top center of the battlefield. The cyan arc tracks progress toward the next point. Every nation starts with five points. Time, damage dealt and worker deliveries all contribute to the same meter. Each 30 seconds, 600 damage or 450 delivered resources fills one point, with partial amounts added together.

Spend points once to learn a power. Follow any lit incoming arrow to unlock the next tier. Close the tree with ×, Esc or right click. Select a learned ability on the left, then click visible ground. Right click or press Esc to cancel targeting. Cooldowns follow the simulation clock.

| Tier | Cost | Power | Effect | Cooldown |
| --- | ---: | --- | --- | ---: |
| I | 5 | Field medicine | Heal your units by 40% of maximum health | 45 s |
| I | 5 | Battle cry | Increase weapon damage by 35% for 20 s | 55 s |
| I | 5 | Golden harvest | Increase villager gathering and construction rates by 50% for 35 s | 65 s |
| II | 10 | Aegis | Reduce incoming enemy damage by 40% for 20 s | 75 s |
| II | 10 | Thunderbolt | Strike enemy ground targets for up to 145 damage | 60 s |
| III | 15 | Second wind | Restore full health and protect your units for 12 s | 95 s |
| III | 15 | Bomber wing | Two aircraft make a low pass and drop three bombs each | 100 s |
| IV | 25 | Skyfall | Seven staggered strikes across the target area | 150 s |

The fastest path to bombers costs 30 points. Learn Golden harvest or Battle cry, then Thunderbolt, then Bomber wing. Offensive powers spare allies. Support powers affect your own units in the target area at cast time. The bomber pass is temporary air support and does not occupy airport slots.

## PC test captures

These Godot 4.8 captures use a test balance of 80 points to reach the upper tiers quickly. Normal play starts with five.

![Learned branch and next unlock](unlocked.png)

![Twin bombers and successive impacts](impact.png)

![Thunderbolt during combat testing](thunder.png)

## Implementation

[Battle rules](../../engine/battle_powers.mjs) use one shared tree. To specialize a civilization, register a copy of the common tree with its overrides in `byCiv`, keeping the eight slot IDs. [HUD](../../battle_book.gd) reads the simulation's costs, prerequisites, descriptions and timers. [Flight and effect timing](../../battle_flights.gd) follows confirmed simulation events. Run `node tools/battle_powers_test.mjs` for the rules regression suite.

Custom scenarios and stress tests keep their own rules. Spectators can see effects without casting. The civilian Influence book remains separate. See the [source footage](../bfme/) for comparisons.
