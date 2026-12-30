# Dome Surge (experimental Prophet power)

In local Solo matches, select a Prophet and choose **Dome Surge** from the spellbook. The caster swells a translucent procedural energy dome before releasing an expanding radial wave. This ability shares its gameplay recharge with the other sixteen test spells.

## Game behavior
- 14 game-tile radius, 12 simulation-tick charge, 8-tick wave.
- 28 game HP damage per enemy mobile ground unit, one hit per cast; surviving units are displaced up to 3 game tiles with normal terrain checks.
- A 22-tick reaction pauses normal orders. Riflemen fall, hold, then rise using the existing sprite animation frames; squad membership is preserved.
- 150-tick shared cooldown following successful release, bypassed by God mode. A movement/stop command can interrupt charging.
- Local Solo only; allied, out-of-range, building, air, sea and transient entities are unaffected. The bridge sends reactions only for visible riflemen.

## Presentation
The native renderer uses a curved translucent energy shell, animated procedural filaments, a brief shell rupture, a luminous rolling ground crest, rounded toroidal wave and bounded batches of mist and sparks. The same confirmed game tick drives both sprite and batched-crowd rifleman poses. Effects expire and free their materials and instances.

## Validation
- `node tools/dome_surge_test.mjs /tmp/surge-match.json` runs the actual simulation with four 15-member enemy rifleman squads, testing hit-once, damage, outward movement, recovery, preservation of squads, terrain, local-only guards, interrupted charges and mid-charge save determinism.
- `godot --headless --path . --script tools/dome_surge_native_test.gd` checks native effect geometry, lifetime and shared rifleman poses.
- `godot --headless --path . --script tools/fantasy_vfx_test.gd` checks the full Prophet spellbook and routing.
- `tools/dome_surge_gallery.gd` is a staged native visual showcase of the actual world trace, with the production sprite shader and baked rifleman/worker sheets. It takes trace and art metadata paths through AON_SURGE_FIXTURE and AON_SURGE_PEOPLE. It is not a live full-game performance benchmark.
