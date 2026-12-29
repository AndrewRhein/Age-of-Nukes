# Actual native quick-start template and atomic edit-batch QA

Development-only integration fixture with Godot 4.8 and Node 22.17.0. Uses
actual native controls, real local desktop TCP engine, no public networking,
no arbitrary scripts or gameplay orders. Use the integrated V4 editor with
reviewed `scenario_apply` and template backend.

```sh
AON_QA_NODE="$(command -v node)" \
  AON_QA_EXPORT="$PWD/qa-native-atomic-v4.json" \
  AON_QA_CAPTURE_JSON="$PWD/qa-native-atomic-v4-preview.json" \
  godot --headless --audio-driver Dummy --script tools/scenario_native_authoring_tcp_qa.gd
AON_SCENARIO_CASE=native-authored AON_SCENARIO_AUTHORED_FILE="$PWD/qa-native-atomic-v4.json" \
  node tools/scenario_multiplayer_qa.mjs
```

The permanent desktop gate omits the export environment variable, creates an isolated user-folder export, and then checks that exact file using two actual loopback bridge peers automatically.

Actual template catalog preview preserves the dirty editor until explicit use;
a held stale response cannot replace a newer selected candidate, and dirty
confirmation cancel preserves draft/history. One whole-document edit replaces
V1 with the exact coastal V4 template; undo/redo roundtrip both canonical hashes.
The modal prevents underlying play/host/undo/config signals and mouse painting.

Direct actual TCP checks reject a path-like unknown template, raw duplicate-key
base, stale expected base hash, repeated large rectangles exceeding cumulative
brush work, and a final World with an invalid overlapping HQ placement. No
failure returns any canonical replacement or preview; neither the local draft,
history, backend disk/cache, native library nor profile changes. In the actual
native batch modal duplicate-operation JSON remains raw, the delayed older
actual response cannot win, and a valid preview (metadata, paint, resource,
owned home/worker and ready generic transport berth) is accepted only on
explicit Apply as one canonical history edit. No extra engine mutation/import
or play is sent on apply. Undo/redo restores exact prior and resulting hashes,
and a no-op adds no history. Backend and local library remain byte-identical
until the user explicitly exports. Separate actual bridge peers import the
exact resulting file, verify canonical terrain/rotated sites/ready berths,
and reach matching synchronized tick80 state. No live renderer claim.
