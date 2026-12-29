# Actual native scenario room sharing QA

The host can export the **locked, validated canonical JSON** without leaving
and share the code separately. Both participants may copy the complete SHA256.
The room browser shows protocol version, exact-file status and full required
digest; selection follows the stable room code, even when the list reorders.
Importing an identified room's file validates raw JSON with the actual bridge,
compares the canonical digest and leaves the old draft intact if incorrect.
Equivalent JSON formatting is accepted only when authoritative canonical hash
matches. An explicit Join action is still required. Existing library expected
raw-file hash verification remains unchanged.

Run the actual native 1024×600 integration fixture with Godot 4.8 and Node
22.17.0 after importing `project.godot` assets:

```sh
AON_QA_NODE="$(command -v node)" godot --headless --audio-driver Dummy \
  --script tools/scenario_native_room_tcp_qa.gd
```

This creates three separate real native bridge processes, each with an isolated
local content cache, and a private local HTTP relay double. It verifies two
actual independently hosted unsaved drafts, matching export while locked,
readable sharing/actions, full SHA256, reordered selection and manually typed
code preservation, wrong-file canonical mismatch without draft/history change,
correct canonical file adoption without joining, actual guest Join and Ready,
actual host Start mouse click, and equal scenario identity/terrain on both
native peers. The relay rejects any file payload/path. No public networking,
3D battlefield screenshot or tactical commands. The old source fails before
export because the locked room has no matching export button.
