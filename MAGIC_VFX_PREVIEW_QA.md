# Native fantasy VFX visual QA and media
This is QA-only tooling for the original fictional game renderer. It
does not change an effect, gameplay rule, simulation, weapon, asset,
catalog, profile or protocol. It neither executes gameplay orders nor
captures a rendered Godot framebuffer.

The cloud headless renderer may not support GPU framebuffer readback.
Instead, the native Godot capture invokes the **actual renderer
wrappers** for confirmed-shaped owner visual event fixtures and records
their actual CanvasItem transforms, primitive geometry, source texture
rectangles, tint and order. The original and updated runs use the same
actual generated engine map raster, exact field projection/zoom,
event metadata from the engine's existing definitions and 30fps capture
of the native presentation/game clocks. The compositor uses the actual
source atlas pixels, texture regions, CPU bilinear transforms and alpha
composition on the native terrain palette with source ground grain.
This accurately compares source draw behavior and art, but is still a
CPU visualization, not the live shader, actual game screenshot,
recorded live cast or performance FPS claim.

## Reproduce
From the exact source checkout (both before and after, separately):
```sh
node tools/magic_vfx_terrain.mjs > /tmp/vfx-terrain.json
AON_VFX_FIXTURE_JSON=/tmp/vfx-terrain.json \
AON_VFX_RECORDS_JSON=/tmp/vfx-before.json \
AON_VFX_TERRAIN_PNG=/tmp/vfx-native-map.png \
AON_VFX_REVISION=EXACT_BEFORE_SHA \
godot --headless --audio-driver Dummy --script tools/magic_vfx_capture.gd
```
For the updated source, use the exact same fixture and map; import the
actual new art with normal Godot editor import first; repeat the native
command in that exact revision with `AON_VFX_EXPECT_TEXTURES=1`,
`AON_VFX_RECORDS_JSON=/tmp/vfx-after.json` and its exact revision SHA.
The tool checks source texture identity, 1024×1024 atlas dimensions and
aligned 256×256 source cells for the two magic atlases.

Then, from the tools checkout (Pillow, NumPy and FFmpeg required):
```sh
python tools/magic_vfx_composite.py \
  --baseline /tmp/vfx-before.json --updated /tmp/vfx-after.json \
  --fixture /tmp/vfx-terrain.json --terrain /tmp/vfx-native-map.png \
  --root /path/to/exact-updated-checkout \
  --invoker-sheet /tmp/invoker-comparison.png \
  --power-sheet /tmp/power-comparison.png \
  --stage-sheet /tmp/textured-spell-stages.png \
  --clip /tmp/magic-comparison.mp4
```
The contact sheets use the same 40% native event time for each
before/after pair. The stage sheet enlarges source-backed center crops
for inspecting flame, smoke and confirmed channel stages without changing
the native event zoom or timing. The silent 8.4-second clip includes the
full exact Stonewake (4.4s) and Workshop Chorus (2.4s) clocks, followed
by 1.6s of the existing Workday loop. No audio track is added.

## Native tests and limits
All nine completed Invoker/Powerbook effect types, the Workday loop
and a confirmed concentration stage are captured. Test owner/online/Watch
scope and hidden/foreign/expired Workday, deterministic repeated same-clock
draws, zero leaked transforms, actual terrain hash and visual expiry.
The legal-max fixture uses six Powerbook markers, two overlapping
recent Invoker events and one Workday, plus 2,000 other civilian rows.
Both normal and throttled detail are tested; draw counts are bounded.
Reported CPU microseconds measure native script wrapper + recorder only,
on the current shared machine. They do not quantify actual GPU render time,
FPS or a full game's simulation performance. Source textures and elapsed
presentation time are preserved across the before/after visualization.

For the permanent desktop gate, invoke the native capture without environment
variables after normal art import. It generates the actual fixture in memory
through the local Node executable, checks the expected atlas draws on the
updated source and writes no trace file. The updated native renderer also
rejects oversized 1,000-marker/event presentation lists at the exact existing
six-entry render bound; the frozen original is not modified.
