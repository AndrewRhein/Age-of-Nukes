# Prophet visual test spellbook

In **Standard Solo**, select a completed Town Center and train **Prophet**.
Every built-in and installed custom civilization can buy this unarmed
test unit in the first era for 80 Food and 50 Money (8 seconds, 1 population,
one living or queued Prophet per seat). It uses the existing shared civilian
worker art as a temporary body, with an original gold test sigil and icon.
The normal paid queue, cancellation, population and unit limit still apply.
The authority only exposes this experiment to the local human seat; bots,
Watch, online and other special match modes do not receive a test-unit offer.

Select the Prophet, choose one of eight visual buttons, and left-click
visible ground within the Prophet's sight. **PAGE** switches between the
two sets of eight. Right-click/Escape cancels the current choice. The ordinary
movement and stop commands remain available. The spellbook does not send
gameplay packets, charge Faith, create damage or healing, move units,
alter the terrain or cause an actual earthquake. These are deliberately
safe visual prototypes. In particular Verdant Mend is green restoration
art, not a health change, and Brimstone Rain is decorative.

## Effects

| Visual key | Name | Original visual concept |
|---|---|---|
| fireball | Fireball | Existing refined fireball core, continuous wake, smoke and grounded fire |
| azureComet | Azure Comet | Bright cyan arc, shimmering tail and cool impact wave |
| violetOrb | Violet Orb | Rich purple drifting orb with a contracting pulse |
| sunLance | Sun Lance | Thin focused golden light ribbon and luminous endpoint |
| emberFan | Ember Fan | Wide sweeping fan of orange flame |
| dawnWave | Dawn Wave | Full-circle golden crest and advancing radiant motes |
| stormArc | Storm Arc | Irregular blue-white electrical filaments |
| cinderBloom | Cinder Bloom | Expanding overlapping fiery clouds and soot |
| voidCollapse | Void Collapse | Inward-moving purple tendrils and an imploding dark core |
| verdantMend | Verdant Mend | Green ground seal and ascending restoration motes |
| sanctuaryVeil | Sanctuary Veil | Translucent blue-gold protection veil and rings |
| earthwake | Earthwake | Ground ripple, irregular fissure art, rising stone-colored pieces and dust |
| brimstoneRain | Brimstone Rain | Staggered descending magical embers and short-lived ground fire |
| frostNova | Frost Nova | Expanding icy wave and crystalline fragments |
| shadowMist | Shadow Mist | Low flowing, fading violet smoke |
| tideSurge | Tide Surge | Broad advancing blue wave with a pale crest |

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
godot --headless --script tools/fantasy_vfx_test.gd
```

The former exercises actual paid Town Center training for every installed
civilization and the one-unit cap, verifies that non-test modes cannot buy
the unit, and checks that test visual IDs have no game-cast authority.
The latter exercises the actual native effect renderer, unique submitted
visual stages, expiration/caps, the actual two-page spellbook controls,
visible-ground restriction and native Game.order routing without sending
a packet. The ordinary Invoker and fireball regressions remain independent.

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
