# Prophet gameplay test spellbook

In **Standard Solo**, select a completed Town Center and train **Prophet**.
Every built-in and installed custom civilization can buy this unarmed
test unit in the first era for 80 Food and 50 Money (8 seconds, 1 population,
no special Prophet limit). It uses the existing shared civilian
worker art as a temporary body, with an original gold test sigil and icon.
The normal paid queue, cancellation, population and resource limits still apply.
The authority only exposes this experiment to the local human seat; bots,
Watch, online and other special match modes do not receive a test-unit offer.

Select a Prophet, choose one of eight spell buttons, and left-click
visible ground within the Prophet's sight. **PAGE** switches between the
two sets of eight. Right-click/Escape cancels the current choice. The ordinary
movement and stop commands remain available. The server now accepts each spell as a real test command, with one shared
15-game-second recharge per Prophet. Dome Surge begins that same recharge on
successful release. God mode bypasses recharge, not a charge in progress or
the bounded overlapping-effect limit. Multiple Prophets have independent clocks
and individually selectable, paged portraits. Failed targeting costs no recharge.
All effects are abstract in-game HP/tile rules; no terrain alteration or real-world
physics. Older saved Dome cooldowns retain their stored remaining time.

Damage targets eligible enemies, never allies; completed buildings take half.
Mobile aerial units must be landed, and ships are excluded except surfaced
non-submarine ships in Tide Surge. Verdant Mend restores up to 30% max HP of allied
mobile units; Sanctuary Veil gives allied mobile units 40% damage reduction for
four game seconds. Confirmed events are emitted once by the match clock; clients
do not play speculative visuals. Per-unit buff indicators and automatic
movement into casting range remain separate tasks.

## Effects

| Visual key | Name | Original visual concept | Game effect |
|---|---|---|---|
| fireball | Fireball | Existing refined fireball core, continuous wake, smoke and grounded fire | 32 HP at impact, 2.2-tile radius |
| azureComet | Azure Comet | Bright cyan arc, shimmering tail and cool impact wave | 40 HP at impact, 2.4 tiles |
| violetOrb | Violet Orb | Rich purple drifting orb with a contracting pulse | 32 HP at impact, 2.4 tiles |
| sunLance | Sun Lance | Thin focused golden light ribbon and luminous endpoint | 35 HP along a narrow line |
| emberFan | Ember Fan | Wide sweeping fan of orange flame | 26 HP in a forward fan |
| dawnWave | Dawn Wave | Full-circle golden crest and advancing radiant motes | 28 HP in a 4-tile circle |
| stormArc | Storm Arc | Irregular blue-white electrical filaments | 28 HP along an arc/line |
| cinderBloom | Cinder Bloom | Expanding overlapping fiery clouds and soot | 34 HP in a 3.3-tile bloom |
| voidCollapse | Void Collapse | Inward-moving purple tendrils and an imploding dark core | 30 HP in a 3.5-tile collapse |
| verdantMend | Verdant Mend | Green ground seal and ascending restoration motes | Heal 30% max HP, 1.85 tiles |
| sanctuaryVeil | Sanctuary Veil | Translucent blue-gold protection veil and rings | 40% allied damage reduction, 1.8 tiles |
| earthwake | Earthwake | Ground ripple, irregular fissure art, rising stone-colored pieces and dust | 32 HP in a 3.8-tile circle |
| brimstoneRain | Brimstone Rain | Staggered descending magical embers and short-lived ground fire | 12 HP per pulse, three pulses, 2.8 tiles |
| frostNova | Frost Nova | Expanding icy wave and crystalline fragments | 30 HP in a 3.25-tile circle |
| shadowMist | Shadow Mist | Low flowing, fading violet smoke | 8 HP per pulse, three pulses, 2.8 tiles |
| tideSurge | Tide Surge | Broad advancing blue wave with a pale crest | 28 HP in a forward fan |

## Rendering API and budget

Use `Visuals.fx.play_fantasy(id, origin: Vector3, target: Vector3)` from a
confirmed or explicitly local presentation event. It returns false for an
unknown, non-finite or over-budget request. The caller is responsible for
any ownership, visibility, game-rule and ability decisions. The library
is independent of the existing artillery appearance switch and of
production Invoker/Powerbook art and gameplay.

The original Fireball is rendered with the same refined fireball shader
and smoke/impact helper as the earlier artillery appearance test. The
15 additional effects share one 320-instance native 3D MultiMesh and one
original spatial shader. The local renderer caps overlapping casts at 12
and simplifies detailed layers when more than four are in progress.
Smoke and light reuse the existing bounded batches; there are no
per-particle game units, extra network messages, whole-screen distortion
passes or per-cast texture allocations.

## Verification and visual gallery

```sh
node tools/prophet_test.mjs
node tools/prophet_spells_test.mjs
node tools/prophet_bridge_test.mjs
godot --headless --script tools/fantasy_vfx_test.gd
```

These tests exercise actual paid multiple recruitment across installed
civilizations, ordinary resource/population bounds, all sixteen gameplay effects,
shared cooldown and God bypass, independent caster clocks, save/restore,
actual desktop command/snapshot flow, native VFX caps, targeting guards and
confirmed rendering. The ordinary Invoker and fireball regressions remain independent.

To record the four-panel spell catalog using the game terrain shader and
native effect renderer, after normal art import, on a graphical display:

```sh
godot --audio-driver Dummy --rendering-method gl_compatibility --fixed-fps 30 \
  --write-movie prophet-spell-gallery.avi --script tools/fantasy_vfx_gallery.gd
```

The gallery is an isolated native renderer preview, not a live match or
hardware frame-rate benchmark. It needs only the committed terrain inputs,
not a full model bake. A full installed game build is still needed to
play the Prophet from the Town Center in the normal launcher.
