# Original textured fantasy effects

The original local civilian magic presentation uses two purpose-made original particle sheets rather than geometric placeholder bursts. They are original generated fantasy art for this game, not extracted or reconstructed from another game's sprites, recordings or assets. The normalized 1024×1024 RGBA WebP sheets contain sixteen padded 256-pixel cells each.

- **Harvest Blessing:** green-gold luminous leaves and growth wisps.
- **Mason's Circle:** textured amber building dust, warm curling light and drifting sparks.
- **Ward of Renewal:** pearl/violet healing light and luminous organic wisps.
- **Workshop Chorus:** a four-stage bright flame envelope, animated curling volumetric smoke, hot trailing filaments and embers.
- **Wayfarer Call:** cyan portal ribbons and airy glints.
- **Lantern Hush:** purple lantern flame, celestial dust and drifting tendrils.
- **Stonewake:** ochre dusty clouds, amber sparks and wisps.
- **Tidemirror:** blue-white watery crests and translucent cyan vapor.
- **Mending Light:** green healing petals, pearl-white wisps and glints.
- **Community Workday:** a softly looping teal/gold aura with animated textured wisps, not a gameplay range ring.

The shared native CanvasItem renderer uses the presentational clock and normalized phases: small anticipatory light, bright core, rising atmosphere, fading ribbons and spark stamps; warm flames/smoke and repeating gold wisps crossfade adjacent source frames. Elements are deterministic screen-space art, not simulation objects. A confirmed concentration may display a subdued pre-release texture; only the confirmed completion draws the full burst. The existing exact targeting/area ring remains a thin informational cue and all costs, durations, visibility/report eligibility, owner/local/Watch rules and gameplay behavior remain unchanged. Rendering is bounded to six confirmed invocation events and six Powerbook markers, above the ordinary invocation concurrency, and reduced-detail mode draws fewer layers but retains the actual core stamp. No local particle history survives correction or rejoin.

## Asset preparation

Original generated sources were retained separately. `tools/magic_vfx_atlas.py` reproducibly resamples each original 4×4 sheet into sixteen padded cells, subtracts only its estimated soft-alpha matte and feathers the narrow edges to preserve smoke and prevent atlas bleed. Pillow is only required for optional asset preparation, not gameplay, import or build. High-quality WebP keeps both sources under 0.9 MB combined, with alpha gutters verified before committing. The project imports them as ordinary Godot textures; no model or generated catalog metadata was edited.

| Asset | SHA-256 |
|---|---|
| Original magic PNG | cf19d4084f79f9ff842829c38a74ee0d088591a6bde32313cf4cbbb35891a1de |
| Original warm flame/smoke PNG | 9b2a73d5fd091226ef0574b1a5503e31b07e0eb5f5c92ce67cfb77c9df07037a |
| art/magic-vfx.webp | c81b4ab71b426644f36a1b1aca4a6bad90891214d956549fd25e84a4f9437fdb |
| art/magic-warm-vfx.webp | 564c12e7f1aaf72b9f2a6da3c696da88baaacfabf5f74522416dbc5efbff8505 |

## Native validation

After ordinary Godot import (4.8), run `godot --headless --audio-driver Dummy --script tools/magic_vfx_asset_test.gd`. It validates both actual imported textures, all 32 source cells and transparent boundary pixels, deterministic but animated and distinct profiles, genuine warm flame and smoke layers, expiry and default/low budgets, transform reset and an actual native CanvasItem draw callback. The existing Invoker and Powerbook UI tests still verify confirmed vs optimistic visuals, owner/Watch scope, all actual command controls; the existing cosmetic Workday test verifies its private visibility gates and low-detail budget. Headless rendering and native draw-command captures are not live GPU screenshots or FPS claims.
