# Resource art — detailed nature material pass

The game already has an instanced, close-view resource mesh renderer and a
separate, committed distant sprite sheet baked from contributor models. This
draft upgrades the close view only. It does not change resource placement,
stock, harvest/depletion, picking geometry, collision, simulation, map setup,
nation packs, visibility, the distant sprite pixels or their anchor metadata.

## Source art

`art/nature-materials.png` is the original, newly generated artist texture
atlas used by this pass. It is a square 4×4 source sheet (1254×1254 pixels):
four oak canopy swatches; two pine needle swatches, palm leaves, shrub foliage;
oak, pine and date-palm bark, cut end grain; ore, silver mineral seam, berry
skin and gravel. This is UV material art, not a screenshot or a pre-rendered
gameplay scene.

At runtime `nature.gd` extracts each tile with a small inward crop, downsamples
to 128×128, neutralizes each layer's mean, retains real local chromatic relief
and generates individual mip chains. `Texture2DArray` is built once and shared
across all groves/maps. Per-face UV2 identifies the swatch. The original shader's
established palette, sun, fog, wind, and glints remain. Texture array sampling
substitutes for the procedural grain sample where painted, so it adds neither a
second detail sample nor a material surface per object. Oil gauges and other
unpainted geometry retain the previous procedural grain.

## Required review before release

Run the actual Godot 4.8 import and native nature gate:
```sh
godot --headless --editor --path . --import
godot --headless --audio-driver Dummy --script tools/nature_test.gd
```

The native test now checks all 16 distinct source layers, mipmaps, contrast,
layer reuse, per-face species assignments, cut wood, berries and mineral seams,
and no changed oil-gauge surfaces. Its prior mesh budget, deterministic
depletion, canopy, picking, fog/replay, and LOD tests remain.

This is a reviewable close-mesh phase, **not** completion of the whole resource
TODO. The distant sprite sheet still comes from the contributor's original
`vehicle-models/building-standard/bake/nature.cjs` workflow. A matched distant
rebake and visual comparison at the near/far transition require a real render
capture and verified click anchors; do not mark that part complete prematurely.
No native GPU/frame-rate claim is made by this draft.
