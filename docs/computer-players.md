# Computer players

In Standard local Solo and Watch matches, an AI's existing idle staging orders keep complete available game squads together. A normal assembly batch stays within its original limit, except that one complete squad may travel together rather than leaving a member behind. If a squad is still being filled, has a member on an assigned/queued order, or is unavailable, that idle assembly waits. Individual units still use the ordinary bounded batch. This is a cohesion and command-scheduling improvement only: difficulty settings, the existing staging destination calculation, cadence, movement rules and other decision code are unchanged. Multiplayer, fixed and special scenarios keep their previous assembly batching.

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

## Local AI economic personalities

Create a Standard Solo or Watch match, choose **Advanced → AI economy**, pick a computer seat, and select a civilian economy preference. The choice is per seat/color, saved in profiles, presets and portable setup codes. Solo's human seat ignores a saved choice; Watch can configure every computer seat and show its preference in the player's table hover. Conquest, fixed/objective openings and multiplayer ignore saved choices. Reset style, Reset player or Reset all restores Automatic.

- **Automatic:** the original computer economy with no added preference or changes to the existing seeded army style.
- **Builder:** prioritizes affordable spare housing and supported commercial blocks while preserving the original worker resource distribution plan. Extra projects require at least 100 Food, ordinary supplies and retained reserves. Existing housing, builder, available footprint, construction and tax rules still apply.
- **Scholar:** begins saving for a worthwhile legal civilian gathering/Logistics upgrade when an established workforce reaches 18–24 workers (scaled by its existing AI growth ceiling). Protects 60 Food in addition to the real study price and continues essential priorities, ordinary paid recruitment, queue, prerequisite and existing stalled-budget/backoff rules. No free research or supply bonuses.
- **Merchant:** prioritizes an affordable first Food shortage, buys other raw stock shortages more proactively using existing shared prices and protected Money reserves, and can open a normal affordable market/land freight plan earlier. Ordinary route, costs, workers, exits, cap, and actual completed round-trip delivery accounting remain unchanged; not every terrain or budget can support freight.

The preferences are tradeoffs rather than difficulty boosts. Every completed structure, study, market purchase and worker is handled through the same actual game orders and accounting. No additional income, grants, cheats, combat style, or multiplayer messages are introduced. The existing seeded AI behavior and decoded simulation state stay unchanged without a selected preference.

Developer paired control: `node tools/ai_economic_personality_benchmark.mjs [--seats 2|4|12] [--ticks N]`. Runs same-seed Peaceful Watch maps using the same nations/seat/opening rules, comparing original and mixed style worlds. Reports actual final completed civilian buildings, worker deliveries, real credited income, stock, population pressure, shortage ticks, observed resource reassignment comparisons, civilian tech/queue records, and actual market lot totals (shared match totals, not per-seat attribution). Positive or negative tradeoffs are reported, not a universal AI performance or FPS claim. Prepared mature-town focused tests separately establish earlier paid Builder housing, Scholar research with a real Food reserve, and Merchant market/land freight partner purchases; a planned partner market is not freight income. Compare unchanged default/fixed/online decoded simulation values, key order and reference topology against a pinned engine directory with `node tools/economic_personality_equivalence.mjs /path/to/unchanged/engine`.

## Measuring civilian AI

[Earlier planner measurements](history/planner-benchmarks.md) cover specific fixtures and revisions. Use the current benchmark for comparisons.

Run `node tools/ai_quality_benchmark.mjs` (Node 22.17) for four seeded, normal local Watch economic openings: two seats on Sapphire Coast, four on River Valley and Islands, twelve on Alpine Pass. This is the real game `World` and match results recorder, not a scripted economy simulator. Defaults are Peaceful and 3,000 game ticks (five minutes at ten ticks/second). To isolate a change, run the same command on the prior and candidate trees, with the same seed and options, for example:

```sh
node tools/ai_quality_benchmark.mjs --seats 4 --map 12 --size 1 --seed 123 --ticks 3600 --sample 100 --level 0 --json
node tools/ai_quality_benchmark.mjs --seats 2 --seed 151 --era 1 --workers 20 --ai-target 100 --ticks 6000 --json
node tools/ai_quality_benchmark_test.mjs
```

The numbered map and size choices match local setup indexes; `--help` lists flags. `--solo` leaves seat one human/uncommanded, `--level 1` and `2` select ordinary and hard game AI settings, and `--repeat` asserts identical independent reports. `--json` includes per-seat samples; `--timing` prints CPU/wall time separately, not game frame rate. No AI source, configuration defaults, save format or network protocol is changed.

- **Exact counters:** live ticks (active at end of tick), time at/above population cap (`used + pending >= cap`, not necessarily an unavailable recruitment order), time with each stock below 50 (a transparent diagnostic threshold, not an affordability test), cumulative gross worker cargo delivered (the authoritative ring slot after each actual tick). Food/Timber/Steel worker cargo is distinct from the rolling last-minute delivery display and from the match result recorder's credited income, which includes the other genuine sources. Net recorded spending includes recorded refunds; stocks are the actual balance.
- **Sampled observations:** worker job/resource distributions, idle/blocked proportions, surviving matched worker observation changes (not actual order counts), completed/planned/in-progress civilian sites, HQ/Town Center queue-idle share (not necessarily neglect; they may be at cap, waiting or saving), queued worker counts, selected civilian technology completion and observed distinct queue entries, simultaneous duplicate-tech samples, optional recorded study goal changes. New technologies exclude already-known starting grants. Sample cadence changes these observations, not the exact per-tick counters. A match that ends early stops at its actual tick.

These reports measure economic behavior only; Peaceful scenarios do not establish combat quality or how human a particular AI feels. There is deliberately no combined score or FPS claim.
