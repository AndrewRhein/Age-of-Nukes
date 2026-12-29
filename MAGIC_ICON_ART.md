# Painted magic ability icons

The original 16-motif sprite atlas in `art/magic_abilities.webp` is a
512 × 512 lossless RGBA WebP (337,978 bytes). It replaces the previously
geometric or borrowed civilian magic button art only. A single preloaded
texture and one region draw per icon are used. Transparent tile-edge
padding prevents cross-cell sampling. The 128 × 128 source cells scale
to the existing 25px square command art area above the 13px caption,
and 28px/33px in the expanded/original Powerbook. Available and dimmed
states share the same artwork; the current command caption, cost badge,
locked indicator, concentration and cooldown bars, tooltip, hit rectangle
and authoritative action semantics are unchanged. The same healing motif
is also used for civic renewal, and the cancel symbol for each existing
cancel action. Nothing is added to the simulation, roster, effect system
or room protocol.

## Original source and art direction

The built-in image-generation tool created a single transparent 4 × 4
contact sheet using this original art brief (no referenced or copied
franchise designs): premium hand-painted realistic fantasy RTS artwork,
compact isolated dimensional silhouette, material textures, concentrated
bright magic highlight, consistent left-top lighting, subtle dark
ambient occlusion, alpha around every subject, no letters or UI, distinct
motifs readable at 26–32 pixels. Ordered subject list:

| Row | Original motifs, left to right |
| --- | --- |
| 1 | Indigo hanging lantern and violet mist; ochre cracked stone and amber fissure; cyan curling water crest; green-white healing blossom |
| 2 | Amber sanctuary arch; green-jeweled illuminated archive book; red broken rune cancel; original unarmed hooded lantern-bearing Invoker |
| 3 | Golden wheat and emerald foliage; amber masonry and wooden mallet; violet pearl ward in cupped hands; warm forge/anvil with sparks and smoke |
| 4 | Cyan portal and wisps; teal/gold hammer and timber house frame; grain sack and civilian supply crate; two civilian travellers at a welcoming gate |

The original generated 1261 × 1247 transparent image had slightly uneven
gutters. The final atlas contains the same sixteen painted subjects,
cropped at transparent gutters, resized with alpha-preserving filtering
into equal 128px cells with transparent borders, and saved losslessly.
No generated roster or existing asset was overwritten. In-world magic
effects are a separate rendering concern and not modified by this art.

## Verification

Pinned Godot 4.8 headless editor import completed successfully. The
permanent native asset gate reads the actual imported texture, confirms
16 distinct cells each with both transparent and visible coverage and
zero-alpha outer edges, draws all cells on a real CanvasItem, and tests
the actual command icon entry points, dim tint, caption clearance and
both native Powerbook layouts at 1024×600, 1600×900 and 1920×1080.
Existing original and expanded Powerbook and Invoker tests now also
cover all three viewports. Existing command actions, status checks,
civic and Workday cards and hero panel remain tested with the same
simulation packets. No game screenshot or GPU-rendered result is claimed
by the source-derived contact sheet; it displays the exact saved atlas
enlarged and in 26px normal/dim samples.
