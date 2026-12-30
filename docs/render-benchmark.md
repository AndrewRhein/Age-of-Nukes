# Full 3D rendering benchmark

From **Single Player**, choose the existing **Benchmark** game mode and start
the match. Four armies, 500 units each, begin paused. Use **Fit all armies**
to see all 2,000 actors, the wheel to adjust zoom, and **Space** to play/pause.
The buttons are local benchmark controls, not match orders:

- **Full 3D / Optimized** swaps the renderer on the same living units, including
  when the simulation is running. The original mode remains the default.
- **Compare A/B** works paused, on the same state, camera, viewport and
  selection. It warms each path and captures four seconds of frame times for
  each, reports measured average FPS and 95th-percentile frame time, then
  restores the previous mode. Changing the camera, selection or match tick
  cancels rather than comparing different scenes. It requires a display for
  meaningful FPS; headless CI checks semantics, not GPU speed.
- The native **F9** frame monitor still works; the local comparison is not a
  universal performance claim. VSync and GPU/CPU limits on your PC apply.

## Exact scope

The benchmark uses the same six shared combat-unit appearances for both paths,
independent of selected custom/national appearances. In **Full 3D**, the four
vehicle roles retain actual mesh batches at every distance, instead of dynamic
impostor pictures. Rifle and rocket infantry use the authored triangle meshes
from their actual sprite-baking poses, instanced in batches by pose and team.
All 31 animation indices resolve to real geometry, with 20 unique mesh poses
per type to keep the download within the launcher budget (alternate stride
and fall frames share the nearest earlier pose). All triangles in those poses
are retained; positions are quantized at 1/4096 tile for compact storage.
No billboard replaces those living units. Ordinary 3D depth and outlines,
selection markers, shadow projections, motion and orders remain intact.

Buildings, ground art, resource effects and other sprite-only scenery retain
their normal rendering, so this is a full-geometry **unit** benchmark, not a
full conversion of every map asset. The pack loads only on request, is generated
with the game bake, and is capped at 24 MiB. Developer reference images and recordings are excluded from the game pack (no runtime dependencies). Normal matches, watched games,
saved profiles and multiplayer traffic are unaffected.

## Test commands

- `node tools/bake_stress_geometry.mjs` creates the independent benchmark geometry asset.
- `godot --headless --audio-driver Dummy --script tools/render_benchmark_test.gd` exercises decoded mesh geometry, draw batches, native buttons, timing and mode isolation.
- With the full game art baked, `godot --headless -- --test=renderbench` enters the actual local benchmark and checks all 2,000 actors fit, all infantry are meshes, the match resumes, and optimized rendering restores. Both checks are part of the Windows gate.
