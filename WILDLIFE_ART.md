# Wild horses and cattle: visual polish

The playtest checklist already has seeded neutral horses and cows in the
simulation: ordinary maps spawn small packs on open land, away from starting
cities. Animals wander, pause, flee nearby activity and reject blocked or
diagonal-corner steps. The bridge only publishes their currently visible
rows. Blank authored maps remain blank.

This change focuses on the missing visual quality rather than introducing a
second wildlife system or changing the match protocol. Nothing under
`engine/` changes.

## Art and performance

- Four original coats for each species, selected reproducibly from the animal
  ID. A horse has a connected athletic body profile, sloping mane/neck, tapering
  face and longer limbs. The cow has a wider body profile, distinct face/muzzle,
  patches, short horns, ears and shorter limbs.
- Original low-poly connected loft meshes with authored Vertex/UV/normal data,
  baked coat coloration and a small fixed-seed, mipmapped hide/fibre texture.
  The geometry's shadows use the game's existing soft ground shadow.
- Actual four-leg articulation with alternating diagonal strides, bending lower
  joints, small head movement while walking and subdued head/tail motion at rest.
  When the native game clock freezes, the pose freezes; a visual clock rewind
  cannot inherit a stale stride weight.
- 1,332 triangles per horse and 1,442 triangles per cow, shared mesh/material
  resources. Eight bounded cache entries (two species × four coats), allocated
  lazily only if a horse or cow is visible. No per-frame mesh construction.
- The existing game zoom/load throttle switches each animal to the exact same
  source silhouette combined into one surface, retaining the same UV/color/
  geometry while skipping joint animation. In the native 30-animal test this
  gives 360 to 60 visible mesh instances including the existing ground shadows.
  This is a count of draw candidates, not measured GPU FPS.

## Verification

Run from the repo, after the ordinary Godot asset import (the native mesh test
can also run standalone):

```sh
CIVS=none node tools/pasture_world_test.mjs
godot --headless --audio-driver Dummy --script tools/pasture_wildlife_test.gd
godot --headless --audio-driver Dummy --script tools/pasture_client_test.gd
```

The actual World test covers 2, 4 and 12 seats on 184, 264, 312 and 448-edge
maps, including temperate, desert, island and Alpine terrain. It checks stable
seeded herds, open land, 200 passive ticks, diagonal safety, idle/walk phases,
unchanged resource stock and global RNG, save/clone continuation, V2–V5 blank
authored openings, and actual local bridge full-sight/limited-sight snapshots.
The native tests cover all eight coat resources, connected models, grounded
limbs, pause/rewind, shared geometry, same-source far silhouette and the
actual `Visuals.wildlife` controller's full/low detail, interpolation and
re-sighting cleanup.

The preview can be exported directly from the actual native meshes by passing
a filename after `--` to `pasture_wildlife_test.gd`; this writes vertices,
normals, color, UV, indices and actual joint pose transforms, plus the coat
texture. The accompanying offline render is not a gameplay screenshot.

Private PC launcher behavior and GPU frame rate remain to be verified on the
published build, so the corresponding checklist remains open.
