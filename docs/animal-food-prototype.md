# Animal food resource prototype — dormant, source-only hold

This implements the civilian resource portion of the dead-wildlife food request
in [#284](https://github.com/AndrewRhein/Age-of-Nukes/issues/284), at the existing
already-dead neutral cleanup boundary. It does **not** alter how any animal
dies, its behavior, any attack/combat/targeting code, or a weapon. It is not
enabled in production and is not a claim that the player can see/click a
finished animal-remains asset.

## Explicit opt-in and compatibility

The exact local World marker is animalFoodRules: 1, only for a new ordinary
non-network, non-authored World. Default ordinary matches, remote rooms (even
with a marker), old saves without the marker and immutable authored V1–V5
remain legacy. No ordinary or scenario protocol token is changed or reserved.
Coordinated production activation requires a new ordinary peer commitment.
Any later authored scenario support needs a separate explicitly versioned
canonical rule and protocol; do not reinterpret V1–V5.

## Civilian resources

At the existing cleanup of rows with nonpositive health, only already-dead
horse, cow or wolf rows can provide a neutral finite Food supply (prototype
90, 120 and 45 Food respectively); a den/cave is never Food. A stable original
wildlife ID is processed at most once. No new random numbers are consumed.
The resource uses the existing World supply object, stock, civilian gathering,
cargo and ordinary reachable Food drop-off. It occupies a normal free land
resource tile nearest to the recorded position within two tiles. Live mobile
or neutral animal tiles, static obstacles, fields and oil pads are excluded.
If no legal tile is available, retain a minimal pending record and retry
deterministically on layout change or after ten ticks. Do not move an actor
or create food at an invalid location. Ordinary depletion removes the supply
through the existing resource lifecycle.

Dynamic remains are excluded from the initial terrain inventory, even at
reconnect. A seat learns the exact resource metadata only if its current
sight legitimately covers the tile. Existing observed depletion, loss and
restoration rules apply. A stable-ID replay correction discards an unstable
previously known identity; a replacement is revealed only if visible. An
otherwise hidden God-only discovery is removed on exit. Per-seat discovery
memory is not authoritative World state. Visible registry rows and minimap
supply membership are updated without disclosing a hidden new resource.

## Asset hold, no placeholder

The base source has live primitive wildlife figures and a vegetation/ore
resource sheet, not an appropriate static animal-remains asset. The new
resource row carries its species, original animal ID, angle and observed
stock stage. The visual client deliberately does **not** create a berry,
stone, primitive, invisible selectable rig or other counterfeit carcass.
Known rows can be registered in the resource index and inspected through
the real Food report by ID in the isolated test. The native registry test
must explicitly confirm that visible world selection fails closed without
a genuine actual visual. This is intentional for the dormant prototype.

Claude handoff [#324 ground-pose dependency](https://github.com/AndrewRhein/Age-of-Nukes/issues/324#issuecomment-8224525608):
reuse the actual horse/cow source models (#292) and authored wolf model,
supply natural static ground/lying poses matching the established game
materials, original silhouettes and low-poly budget. Maintain the resource
footprint/ID and preserve contributor sources. After those assets are
available, add the real resource rig, test normal/close/distant zoom,
native click/selection, depletion/fog/marker cleanup and actual launcher
appearance. Do not activate this mechanic before that is complete.

## Test plan and current evidence

- node tools/animal_food_test.mjs [prior-engine-dir]: already-dead staged
  neutral rows only, species/cave exclusion, once/no RNG/free land pending,
  exact worker Food stock/final carry and ordinary Barn delivery/depletion,
  actual visible-only memory and stable correction/God-only removal,
  save/clone/replay, legacy default, remote fail-closed and authored V1–V5.
  Optional prior engine directory compares actual legacy cleanup and old
  saved bytes against the same prechange rules.
- node tools/animal_food_gate.mjs: actual isolated local TCP default
  untouched vs test-only AON_QA_ANIMAL_FOOD=fixture, staged already-dead
  rows in visible and distant hidden tiles, initial inventory omission,
  exact visible Food inspection, guessed hidden-ID inspection isolation.
  The native gate uses actual discovered packet rows for resource indexing,
  visibility/metadata/marker removal, truthful inspection text, and
  deliberately refuses false visible picking when the source asset is
  absent.

The current benchmark source base is exact main
5bfe826c789d6fd22543590ea2fefa6f3559331a. Engine/source JS syntax was checked;
actual runtime/bridge and Godot native execution of this draft remain
pending in a writable environment. No package, release, production rule
activation, TODO completion or visual quality claim is made here.
