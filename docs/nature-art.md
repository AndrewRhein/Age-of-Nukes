# Nature art source and distant atlas

Nature uses a shared near mesh/material bank and a fixed distant isometric atlas. The
same resource IDs, rooted positions, stage ordering and sprite anchor are maintained
across render modes. This art pipeline does not change gathering, depletion,
collision or fog simulation.

- Near models: `nature.gd` and `nature.gdshader`.
- Original painted detail: `art/nature-materials.png` (4×4 species/surface swatches,
  cropped and prepared into one shared mipmapped texture array).
- Distant output: `art/nature-derived.png`, derived from the actual shared near mesh arrays.
  Original contributor source models and baker remain under
  `vehicle-models/building-standard/`; the original raster `art/nature.png` and its source metadata remain untouched.
- `data/nature-derived-sprites.json` owns the active game tile span, anchor and
  stage mapping; `data/nature-sprites.json` remains owned by the contributor
  baker. The contributor baker writes only its original paths, so rebaking it
  cannot silently replace the game’s derived art.

## Review and regenerate the derived atlas

From the repository root using Godot 4 and Python 3 with Pillow/NumPy:

```sh
godot --headless --editor --path . --import
godot --headless --path . --script tools/nature_bake_export.gd -- --output-dir=/tmp/aon-nature-source
python tools/nature_bake_preview.py --input-dir /tmp/aon-nature-source --output-dir /tmp/aon-nature-review --reference art/nature.png
```

Use fresh output directories, or pass the review utility's explicit `--replace`
option for an intended review rerun. The exporter writes actual Godot model
vertices, normals, color, UV and each paint layer; the offline CPU rasterizer
approximates the live shader with its fixed representative angle/phase. It is not
a live game/GPU screenshot and does not replace game art by itself.

The checked-in `docs/nature-art-manifest.json` is the unmodified review
manifest for the current fuller-foliage derived atlas; it references the prior
derived PNG and records the exact candidate, native mesh export and layer
hashes. `docs/nature-art-first-derived-manifest.json` preserves the first
source-derived bake against the untouched contributor PNG. All metadata notes
inside those manifests intentionally reflect the inputs at bake time.

Inspect `nature-contact-sheet.png` for all stages, and
`nature-candidate.json` for SHA256, alpha bounds, reference overlap and the
unchanged metadata. The rasterizer enforces nonempty silhouettes and cell
borders. Keep all stage slots, pixel size, span and anchor unchanged unless a
deliberate runtime migration is reviewed. Check both the candidate and current
atlas in the native tests before copying any reviewed candidate into
`art/nature-derived.png`:

```sh
python tools/nature_bake_preview.py --self-test
godot --headless --path . --script tools/nature_test.gd
```

Use `--reference art/nature.png` to compare against the untouched contributor
atlas, or `--reference art/nature-derived.png` for a later iteration. Reimport after a replacement and repeat the native suite. It covers shared near
geometry, material layers, fixed-click regression points, all 28 imported alpha
masks at three zooms on both individual and production crowd rigs, resource stages, fog, overlap/click priority, batch row compaction, near/far
reuse and replay. This verifies picking and source structure, not actual game
FPS or a hardware GPU comparison. Keep original contributor assets intact.
