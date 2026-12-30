# Optional civic actions — owner review (Dec 30)

Andrew asked in #284 to remove unsolicited civic actions from the normal player-facing controls and explain them separately before any re-enable. This change hides Relief, Invite, Renew, Repeat Workers and Community Workday by default and rejects stale UI dispatch. It does **not** change the deterministic engine, protocol, paid queues or save schema. There is no normal setting that re-enables these controls.

## What the retained implementation does

| Action | Former behavior | Why it was added / tradeoff |
| --- | --- | --- |
| **Citizen Relief** (Civilian relief) | 2 civic credits, 90 game-second cooldown. Grants 140 Food and 100 Timber immediately to the player and records the income. | Intended as emergency civilian support for a developing town. Creates supplies without ordinary gathering, adding an unsolicited alternate economy. |
| **Invite workers** | 1–3 civic credits, 120 game-second cooldown. Up to three workers through ordinary valid government-building exits, bounded by available credits and free population, including queued population. A blocked exit consumes no credits. | Intended to recover a small workforce. It bypasses the ordinary Food purchase for those workers, so it changes expansion pacing. |
| **Municipal renewal** | 3 civic credits, 150 game-second cooldown. Restores up to 25% of maximum health to each of up to four most-damaged completed civilian services (housing, offices, farms, resource camps, markets and universities), capped at each site's maximum. No effect on unfinished plans or other sites. | Intended to help restore infrastructure. It adds free recovery outside ordinary paid construction/repair. |
| **Repeat worker recruitment** | Targets 0 (off), 10, 25, 50 or 100 workers across the player's economy. Once per game second, a completed eligible government building may submit ordinary paid Worker training only if its queue is empty, target/population/supplies permit, and a valid exit is available. It counts existing and queued workers across all facilities and does not jump ahead of manual orders. | Intended to reduce repetitive training clicks. It can quietly consume resources once enabled and adds another automation policy to manage. |
| **Community Workday** | Leadership level 2 required; the field hero must be resting safely for five seconds. 20 game seconds of +50% actual nearby civilian construction labor within 7 tiles, 90 game-second cooldown. Benefit is inactive while the hero is not resting; no new orders, grants, or repair orders. | Intended as temporary civilian leadership support. Adds an unrequested extra hero action and economic timing decision. |

Civic credits accrue only with a completed headquarters or town center and a living player. The cap is 8; the rate is 1–4 credits per game minute from completed housing and supported offices. Credits and cooldowns remain in saved game data. Existing computer towns can still use the retained Relief/Invite recovery logic; hiding a client button does not retire that simulation behavior. Source: `engine/initiatives.mjs` (POWERS, rate, invoke, aidComputer), `engine/recruitment.mjs` (TARGETS, count, tick, set), `engine/hero_leadership.mjs` (WORKDAY_SITES, WORKDAY_DURATION/COOLDOWN/RATE, workdayLabor).

## Legacy repeat policies

An old save or already-running match may contain an active repeat policy. It **can still spend ordinary resources until canceled**, because the existing engine has not changed. The only normal UI exception is a clearly labeled **Stop** card on that exact, currently selected, own completed government building while its existing policy target is nonzero. It sends the existing target-zero cancellation, never chooses a new target and never cancels already-paid production. Once the saved policy is cleared, the card disappears. Existing active temporary effects are not rewound.

Full retirement (including disabling computer aid and pausing legacy repeat policies automatically) would change deterministic match state. Coordinate a new ordinary and versioned scenario multiplayer protocol and compatible save behavior before doing so; do not silently diverge from an older peer running the original rules.

## Related optional economy systems — separate decision

These are not changed by this UI-only pause:

- **Residential wing:** one permanent town-center service choice. 170 Timber, 60 Steel, 100 Money; 30 seconds; +16 population and 60 base Money/min before national income modifiers, supports offices like two homes. Replaces the alternative Exchange wing at that site.
- **Exchange wing:** 190 Timber, 90 Steel, 120 Money; 30 seconds; earns approximately 1 Money per 10 genuine Food/Timber/Steel deliveries to that exact town center, adjusted by national income trait. Cancelling an unfinished wing refunds its recorded paid cost. Sources: `engine/districts.mjs`, `engine/rules.mjs`.
- **Depot annex:** Standard Solo's local human can permanently add one different accepted delivery resource to a completed barn, lumberyard or mining camp. 35 Timber, 20 Steel, 40 Money; 20 seconds. No added cargo, income or labor. Cancelling before completion refunds the recorded paid cost. Source: `engine/depot_annex.mjs`.

Both add extra per-building decisions that may work against straightforward RTS economy controls. #284 separately requests simplification of annex/depot acceptance. Preserve ordinary resource gathering and paid production; decide the fate of retained investments and compatibility before any engine retirement. No re-enable or further optional feature work until Andrew chooses.
