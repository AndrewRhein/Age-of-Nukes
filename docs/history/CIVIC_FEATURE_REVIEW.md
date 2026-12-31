# Civic feature review (December 30)

These experimental civilian controls are retired from normal matches in response to playtesting feedback (#284). No menu or match setting enables them; keep them disabled until Andrew explicitly decides whether any belong in the game. The old implementation and its regression tests remain for review, not as a roadmap commitment.

| Former option | Intended purpose | Actual player impact |
| --- | --- | --- |
| Civilian Relief | Help a depleted city recover | Spend 2 civic credits to add 140 Food + 100 Timber immediately; 90-second cooldown. |
| Invite Workers | Recover lost workforce | Spend 1 credit per worker, up to 3 at a completed HQ/Town Center using legal exits and available population; 120-second cooldown. Unlike ordinary worker recruiting, no normal Food cost. |
| Municipal Renewal | Help a civilian economy recover after a raid | Spend 3 credits to restore up to 25% of max HP to four most damaged completed civilian sites; excludes government seats and military/defense structures; 150-second cooldown. |
| Repeat worker recruitment | Reduce repetitive economy clicks | Cycle a target of 10, 25, 50 or 100 living/queued workers. Each idle enabled center queues one ordinary paid worker per second if resources, population and exit allow. This is automation, not free units. |
| Residential wing | Compact housing expansion | Permanent per-town-center add-on: 170 Timber, 60 Steel, 100 Money; 30 seconds; +16 population, two homes' worth of taxes and occupied-office support. |
| Exchange wing | Specialize an economic town center | Alternative permanent add-on: 190 Timber, 90 Steel, 120 Money; 30 seconds; 1 Money per 10 genuine worker resources delivered there, subject to national income modifiers. |
| Depot annex | Shorten selected gathering routes | Pay 35 Timber, 20 Steel, 40 Money and 20 seconds to let a barn/lumberyard/mining camp accept one extra Food/Timber/Steel resource. No additional gathered resources or direct income. Introduces per-building configuration. |

The first three shared credits: completed housing and occupied offices increased passive earning from one to four credits/minute, capped at eight. Computer players also used emergency aid and could purchase the wings. These mechanics are now disabled for both ordinary human and computer players; the economy no longer secretly accrues credits or invokes those actions. Ordinary manual worker training, drop-off, housing, market automation, and paid research still work. Read-only economy dashboards and actual hero powers remain separate.

Saved games: previously paid worker production stays in the normal queue, but repeat automation stops. Existing district wings and paid installation work are honored so an existing city's housing capacity and prior spending do not vanish. Paid depot annex investments are refunded exactly once on loading; camps return to their default roles. Loaded workers headed toward a former extra-resource depot retain their cargo and re-route to a legal depot, or wait if none is accessible. The migration never creates income or refunds a free God-mode purchase. Prior results may retain historical civic statistics.

Recommendation: keep all seven options off for now. If economy automation is reconsidered, separately evaluate the paid repeat-worker control; avoid adding extra city currencies, free supplies or per-building resource configurations without a deliberate design decision.

Developer regression tests use an explicit test-only harness (`AON_TEST_CIVIC_REVIEW=1`), never a normal match setting; default-match regressions run without it, asserting hidden commands are rejected and saved-game handling remains safe.
