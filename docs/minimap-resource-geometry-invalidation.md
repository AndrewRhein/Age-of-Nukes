# Minimap resource markers

The minimap shows food and steel wherever the local seat has explored the tile. Both remembered and currently visible tiles have nonzero sight. Unexplored tiles have zero sight. Trees use the terrain texture.

## When the deck updates

- Worker or HUD updates alone reuse the ordered marker geometry.
- A nonempty fog packet, an explicit invalidation or a replacement sight image triggers another visibility check. For standard L8 images the deck compares each supply tile's explored flag against the latest image. It keeps the geometry if every flag matches. Raw images with mipmaps use the base level.
- For up to eight explored flags changing in one draw, remove hidden marks and project only new ones. Apply edits in source order, counting earlier explored anchors to find each position. A ninth change triggers a single linear rebuild to bound array shifts. Source and layout changes always rebuild.
- A new resource index, removal or replay restoration changes the source revision. The deck rebuilds the ordered tile offsets even if a later fog packet arrives before the next draw or the supply count stays the same. Drain stages and tree removals leave the supply index alone.
- A new map edge or a panel move requires new positions. Reset clears the index. Other image formats and callers without an indexed source use the per-marker pixel check.

The index stores one 32-bit pixel offset and one byte per non-tree anchor. That takes 10,995 bytes of packed data for the 2,199 anchors in the Colossal fixture. The deck keeps no extra fog image or node rows.

## Verification

Run the following from an imported Godot 4.8 checkout with Node 22 or newer.

```sh
node tools/minimap_resource_gate.mjs
```

The gate uses generated local bridge maps and checks ordered vertices, colors and marker widths against an independent scan. It exercises worker deltas, coalesced source changes, visibility changes, replay, resize, reset, legacy callers and a fogged normal seat. Fixtures that edit a sight image in place must call `invalidate_minimap_supplies()` at the write.

For paired measurements, set `AON_SUPPLY_FOG_BASELINE` to an absolute path to the unmodified `command.gd` from `f2594c1` (previous PR head) or `e23d05b` (main). The fog samples alternate controlled sight images on the generated maps, first varying visibility within explored terrain and then hiding and revealing the first supply to shift all the remaining markers. They report isolated draw preparation in microseconds after eight warmups and 48 measured pairs. Timing is descriptive and has no pass threshold.

The separate `AON_SUPPLY_BASELINE_COMMAND` option accepts the older source from before the [original event cache](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52804525741) for the worker-only comparison.
