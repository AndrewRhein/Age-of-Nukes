# Native resource-minimap geometry performance

The resource minimap is built from locally received resource anchors. Trees are already represented by terrain art. Previously, every invalidated supply layer scanned and allocated an array of all resource anchors, only to drop trees on every redraw. The existing resource grid now retains an **ordered** subset of non-tree anchors at map initialization, using references to immutable original rows. The actual loss and replay restore handlers maintain membership and insertion order, and a new map replaces the whole grid. Drain-stage replacement changes only field 6, not marker position or resource classification. The same current visibility pixel is checked for every possible visible supply on each invalidated draw; nothing is revealed earlier or cached through a fog change. The existing update/draw cache is otherwise unchanged.

Reproduce with the existing generated data imported by Godot 4.8 and pinned Node 22.17.0:

    node tools/minimap_resource_gate.mjs

The fixture runs the actual bridge over local TCP and exports actual initial generated terrain/resources and snapshot rows in an isolated temporary directory. The two native test sizes are:
- Small (184 tiles), 2 seats, 30 authored civilian workers, 3,188 neutral anchors, 359 non-tree markers.
- Colossal (448 tiles), 12 seats, 2,000 authored civilian workers, 2,247 snapshot rows, 16,433 neutral anchors, 2,199 non-tree markers.

The native CPU test drives the actual command panel's snapshot update and resource geometry builder; a draw-command recorder checks the exact ordered point/color arrays and width against the prior builder. Full/partial visibility, same-image sight change, loss/restore (including existing resource and tree restoration order), drained stage, layout changes and repeated map initialization must match. The old/new paired timing alternates order within one process, with warmed samples. No GPU frame time or FPS claim; values vary with machine load. Correctness, not a timing threshold, is gated.

The optimized scan visits only 2,199 rather than 16,433 resource rows on the measured Colossal map (86.6% fewer candidates); only the indexed subset retains an additional dictionary entry per non-tree resource. The additional index is built once, not per snapshot, and loss/restoration updates it without rescan.

Three alternating paired runs (headless native Godot 4.8, Node 22.17.0, same actual bridge fixture, shared cloud CPU) measured the following median combined snapshot-panel update and supply-geometry build costs:

| Fixture | Prior (ms) | Indexed (ms) |
|---|---:|---:|
| Small, run 1 | 1.147 | 0.436 |
| Small, run 2 | 1.752 | 0.746 |
| Small, run 3 | 1.786 | 0.732 |
| Colossal, run 1 | 10.759 | 4.528 |
| Colossal, run 2 | 16.676 | 7.771 |
| Colossal, run 3 | 13.545 | 5.872 |

The Colossal combined-stage medians were 53–58% lower; supply geometry alone measured 8.900/13.855/11.346 ms before vs 2.708/4.779/3.409 ms after. Existing panel update cost remains substantially unchanged. These are CPU wall-clock measurements for one specific native redraw subsystem, not end-to-end FPS or simulation speed. All full and partial map marker hashes matched across the unmodified baseline and patched source. The actual native resource, crew/minimap, compact snapshot and editor authoring tests also passed.
