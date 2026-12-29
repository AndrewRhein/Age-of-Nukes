# Native scenario authoring through actual TCP

Development-only integration audit. The native fixture uses actual `main.gd`,
`intake.gd`, editor model/controls/canvas and separate Node bridge. It omits
unbaked battlefield meshes and command-deck presentation only. It disables all
external `fetch` and exercises loopback TCP; it does not claim a public relay or
rendered gameplay screenshot. Use Godot 4.8 and Node 22.17.0.

```sh
# Import source assets once, then run a real native author/export/play/watch.
godot --headless --editor --import --path .
AON_QA_NODE="$(command -v node)" \
  AON_QA_EXPORT="$PWD/qa-native-scenario.json" \
  AON_QA_CAPTURE_JSON="$PWD/qa-native-preview.json" \
  godot --headless --audio-driver Dummy --script tools/scenario_native_tcp_qa.gd

# Use the actual exported file on two separate bridge clients/cache directories.
AON_SCENARIO_CASE=native-authored \
  AON_SCENARIO_AUTHORED_FILE="$PWD/qa-native-scenario.json" \
  node tools/scenario_multiplayer_qa.mjs
```

The capture JSON contains the actual before/after backend raster, generated
starts/nodes, edit masks and canonical file/hash; it is a terrain preview, not a
live field screenshot. The native fixture verifies mouse input, real asynchronous
response reordering, protected brush cells, strict duplicate-key import, stale
import after reopen, exact canonical export, real Playtest and Watch ticks,
return-to-editor preserving unsaved history, saved/validated digests and viewport,
and unaffected normal profile. Separate loopback bridge peers confirm the exact
native-authored SHA256 and identical synchronized tick-80 digest. The existing
scenario multiplayer/security audit remains unchanged unless the optional case
or environment variable is selected.
