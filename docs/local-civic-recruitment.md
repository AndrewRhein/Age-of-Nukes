# Local civic center recruitment

The existing completed owned Headquarters (HQ) and Town center are both ordinary paid recruitment sites in eligible Standard Solo:

- **Prophet:** the existing local test recruit is available at both. Its ordinary configured price, queue, population, exit and cancellation/refund are unchanged; multiple units may be trained if paid and within capacity.
- **Replacement hero:** when the existing versioned local hero-choice rule is enabled, either center offers the existing hero roster after loss of the player's hero. Both use the ordinary paid hero receipt, global one-living-or-queued hero limit, available identity check, blocked-exit retry and refund. The portrait keeps the current identity until successful completion; its locator finds the actual queued center. With no active hero or queue, the primary HQ remains the first locator, and a completed Town center is the fallback if HQ is lost.

This is a narrow local recruitment consistency change, not a merger or rename of building types. Literal HQ/Town center/hero/Prophet IDs, canonical roster facility IDs, primary HQ rebuilding, victory, worker/drop-off/era rules, costs, powers, existing art, shared/online room rules and authored scenarios remain unchanged. Without the existing local hero-choice rule, the ordinary HQ-only hero replacement remains unchanged. Watch, scripted/special modes and computer players receive no additional recruitment offers.

Eligible older local Standard saves can offer the newly available recruitment action when reopened; no receipt, identity, building or world state is automatically migrated. Existing legal commands and saves remain deterministic; old TC Prophet and HQ hero command sequences were compared against exact previous engine source through queued receipt, saved state, resumed simulation and replay clone.

Verification: tools/prophet_test.mjs (both facilities, all installed civs); tools/civic_recruitment_test.mjs (actual World, old-source comparison optional path to prior engine); tools/civic_recruitment_bridge_test.mjs (ordinary paid site and queues through actual local TCP); tools/civic_recruitment_ui_test.gd (real native cards, chooser and locator at all three viewport sizes). No provider capability is inferred from optional government-center era progression.
