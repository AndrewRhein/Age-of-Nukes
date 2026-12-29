# Scenario authoring preview thumbnails

Template and edit-batch verification now share a read-only native 288×288 preview. The underlying raster is the actual backend terrain preview; resource and oil dots, numbered player starts, owner-colored authored sites/units and cyan ready-facility diamonds use existing authoritative preview marker positions (including snapped positions). The compact shape legend appears with the map. Large maps are downsampled with nearest-neighbor sampling; this is an overview, not a count of visible objects or a live field renderer.

For edit batches, the current verified map is captured before the request. Gold outlines flag actual changed terrain tiles and changed marker anchors (including removed markers, moved starts and changes at the same location). Marker change counts represent distinct highlighted map pixels, not operations or individual objects. Preview does not mutate the document, write files or alter gameplay; canceled/stale replies cannot publish the thumbnail.

The actual local native/TCP gate uses Godot 4.8 and Node 22. With an imported project:
```sh
AON_QA_NODE=node godot --headless --audio-driver Dummy --script tools/scenario_preview_markers_test.gd
AON_QA_NODE=node godot --headless --audio-driver Dummy --script tools/scenario_native_authoring_tcp_qa.gd
```
The marker test exercises generated V1, authored V4, 12-seat Colossal and marker-only batches, exact raster/marker pixel assertions, stale replies and 1024×600 / 1920×1080 UI dimensions. It optionally saves the actual native Image textures when `AON_QA_PREVIEW_DIR` points to an existing output directory; these are preview assets, not screenshots. No public relay is contacted.
