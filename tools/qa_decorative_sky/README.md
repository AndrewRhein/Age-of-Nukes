# Decorative Sky Burst — standalone visual QA prototype

**Not a game implementation or a screenshot.** This is an isolated, nonfunctional native Godot 4.8 decorative art demo. It has no weapon/interception code, projectile or entity logic, targets, paths, timing authority, commands, networking, damage, gameplay records, or integration hooks. The only inputs are a screen-space decoration center, visual extent, normalized presentational phase and cosmetic seed. Do not connect this to game events until the separate visual review and owner-approved integration.

## Art and rendering

The two unchanged, existing original PC323 atlases are used directly:
- `art/magic-warm-vfx.webp`: four-frame warm flame, charcoal/gray billow, hot filaments, gold wisps.
- `art/magic-vfx.webp`: existing feathered light/flash, textured glints and cool smoke.

No new art, meshes or assets were generated. The standalone background uses the original terrain shader/material atlas over a neutral synthetic land field; it is not an ordinary game match. The normal and strategic camera views are isolated presentational settings.

The effect layers soft gray/charcoal billows, an incandescent white-gold textured core, organic airy filaments and scattered glint textures, then disperses and becomes transparent. Reduced detail removes layers while retaining the recognizable core, cloud and wisps. All offsets are decorative screen-space layout. Nothing moves through a simulated scene.

## Local verification

Godot 4.8 native import, parser, deterministic art commands, real CanvasItem draw callback, both 1024² source atlases/all 32 cells and transparent gutters, phase/seed distinctions, expiry and reduced detail tests passed. Ten visual requests cap at six decorative cues. Hard caps: 28/12 texture stamps per cue and 3,000,000/1,100,000 sum of textured quad areas per dense frame (high/reduced). Dense batches uniformly scale all art layers if needed rather than dropping the core. Actual sampled six-cue counts were 162/54 at phase .18. Native command-build CPU microseconds p50/p95: 1 high 38/65, 3 high 125/495, 6 high 279/469; reduced 17/39, 52/92, 113/260. This is cloud CPU-only composition, not draw submission, GPU performance, Windows FPS or rendered art acceptance.

Local DISPLAY/Xvfb are unavailable, and a separate previously tested dummy Xorg could not create a local socket. No actual framebuffer screenshots/clips are included. The complete gallery parser passed, but the visual acceptance is deliberately **pending**.

## Renderer storyboard — one isolated QA run only after owner sequencing

1. Verify all input hashes from `source-manifest.sha256`, original published source commit 334fad59c6a66485ca6d868f16d569e07c7d3993. No official art generation/cache write, no production source changes or game package/publisher.
2. Pinned Godot 4.8 native import/test (same commands below) then real 1280×720 Xvfb/OpenGL compatibility renderer. Require actual framebuffer readback and zero shader or runtime errors. Record backend and hardware. No inferred hardware FPS.
3. At normal, strategic and reduced detail: exact phases .04, .18, .42, .72, .91, 15 real PNGs. Two actual overlapping six-cue views high/reduced and one neutral no-cue reference, 18 PNGs total. Retain native stills, exact source hashes, and raw metrics; no generated concept pictures as renderer evidence. No video in this QA.
4. Compare 0/1/6 decorative cues on the same renderer, 16 warmup +60 measured frames per setting; frame wall, actual canvas submission CPU, actual viewport render CPU/GPU if the renderer exposes >0 native values, real draw-call count. Report absent GPU measurement as unavailable. Preserve hard stamp/area budgets and check reduced detail remains recognizably the same display. Treat >2 ms p95 canvas composition/submission at six high cues (or >1 ms reduced) as a follow-up profiling trigger, not a proven per-hardware performance contract.
5. Manual art gate: crisp bright inner flash without opaque circle; organic turbulent smoke, layered color/opacity/depth, distinct dark outer volume and warm center; readable at both zooms; visually coherent wisps (not projectiles), no tiled art seams, flat dots, permanent trails, blotchy opaque smoke blanket or synchronized repeating shapes. Verify late fade fully clears and dense render remains readable. Reject visual quality even if CI/technical gates go green; no production promotion without separate approval.

## Commands

```sh
godot --headless --editor --path . --import --quit
godot --headless --audio-driver Dummy --path . --check-only --script sky_art_test.gd
godot --headless --audio-driver Dummy --path . --check-only --script sky_gallery.gd
godot --headless --audio-driver Dummy --path . --script sky_art_test.gd

mkdir -p native-captures
AON_SKY_CAPTURE_DIR="$PWD/native-captures" LIBGL_ALWAYS_SOFTWARE=1 \
  xvfb-run -a -s '-screen 0 1280x720x24' godot --path . --rendering-method gl_compatibility \
  --windowed --resolution 1280x720 --audio-driver Dummy --script sky_gallery.gd
```

The renderer command has not been run in a graphical environment. No gameplay integration requested or permitted in this handoff; this is generic decorative visual art only.
