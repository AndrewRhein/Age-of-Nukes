# Scenario builder version 6 — authored ground appearance (draft)
 
V6 adds a strictly declarative, visual-only appearance layer to the existing V5 scenario. It uses the four existing native terrain materials. It does not add elevation, new terrain collision, vegetation, resource changes, scripted actions or external assets. V1–V5 files keep their exact canonical meaning, bytes and digest. Explicitly choose New V6 scenario or Upgrade current draft to V6; an upgrade is undoable.
 
Add one required root array in a V6 document:
 
```json
"surfaces": [
  [40, 41, 12, "grass"],
  [40, 42, 12, "dead_grass"],
  [40, 43, 12, "desert"],
  [40, 44, 12, "snow"]
]
```
 
Each row is [x, y, length, appearance], a horizontal zero-based tile run. Only the four stable IDs above are accepted. Absence at a tile means the normal map/local ground preference; `"default"` is not a painted ID. Runs must fit within the actual generated map edge and cannot overlap. Canonicalization sorts and merges adjacent same-material runs, up to 16,384 input runs and the actual map area; the existing 512 KiB scenario limit still applies. A V6 empty array means no authored appearance. Old versions reject this new field.
 
Ground appearance does not alter land/shallow/deep water, movement, construction, resources, starting positions or game rules. It may be authored under water; water hides surface appearance until land returns. The normal local Ground appearance preference controls only unpainted tiles of a V6 map. Painted tile interiors use shared authored material regardless of that preference. **Painted edges** is a local visual choice (Smooth by default, Crisp fallback) in Terrain and Options. Smooth mixes narrow material boundary tones using one existing material evaluator; unpainted areas and painted interiors keep their previous appearance, and water remains unchanged. This choice is saved locally, not in the scenario file or room. The overhead map, minimap and gameplay tile boundaries stay exact.
 
The Terrain workspace offers Grass, Dry grass, Desert sand, Snow and Erase appearance. Use existing brush widths, freehand, line, filled rectangle, outline or connected appearance fill. Fill operates on connected appearance classes, including the default class and latent appearance below water. Erase appearance restores the default without erasing other map layers. Ordinary Terrain-only erase leaves appearance intact; All layers and Clear authored edits include appearance. One Undo reverses the entire gesture. The region tool supports the independent Ground appearance layer with the same explicit Overlay/Replace copy policy; copied material does not copy gameplay terrain unless Terrain is also selected.
 
The service derives an optional `surfaceMask` Base64 R8 raster from validated runs (0 default, 1 grass, 2 dry grass, 3 desert, 4 snow; exactly n*n bytes). It is returned in actual V6 preview and match initialization when nonempty; absent for V1–V5 and empty V6. Rendering uses the existing native material atlas and one nearest-filtered R8 texture, not per-tile mesh creation. The map, gameplay minimap, preview and comparison distinguish surface appearance from actual terrain. Save/export/Library/Playtest/Watch keep the exact canonical file and hash.
 
### Multiplayer compatibility
 
Local authoring, validation, playtest, export and matching-file multiplayer are supported. V6 uses its separate production room identity AoN2027010246; V1–V5 use AoN2027010241–AoN2027010245 and ordinary rooms use AoN2027010240. Host with at least two designated human seats, and import the identical canonical scenario on each peer before explicitly joining. All peers must update together. The full canonical SHA, fixed seat/setup checks, same-file peer confirmations and existing regional trigger format remain unchanged; no canonical content is uploaded to the relay. QA uses the actual production room identity on an isolated loopback-only relay, with no redirects or public fallback. `AON_SCENARIO_V6_QA=1` only opts into the explicit validated local QA transport; it does not change the room identity.
 
See [SCENARIO_TRANSACTIONS.md](SCENARIO_TRANSACTIONS.md) for surface edit operations. Tests: `node tools/scenario_v6_surface_test.mjs`, `node tools/scenario_v6_local_bridge_test.mjs`, `godot --headless --script tools/scenario_v6_surface_editor_test.gd`, the native graphical test and isolated peer cases in tools.
