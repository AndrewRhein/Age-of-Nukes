# V3 native grouped scenario authoring QA

Use the integrated desktop scenario editor with Godot 4.8 and Node 22.17.0.
Run the actual V2 native TCP fixture to create the required V2 input, then
exercise the actual V3 upgrade and native palette. These fixtures only author
existing fictional game placements; they issue no movement, tactical, combat,
weapon or ability commands. The local relay QA never contacts public services.

```sh
AON_QA_NODE="$(command -v node)" AON_QA_EXPORT="$PWD/qa-native-v2.json" \
  godot --headless --audio-driver Dummy --script tools/scenario_native_v2_tcp_qa.gd
AON_QA_NODE="$(command -v node)" AON_QA_V2_INPUT="$PWD/qa-native-v2.json" \
  AON_QA_EXPORT="$PWD/qa-native-v3.json" AON_QA_CAPTURE_JSON="$PWD/qa-native-v3-preview.json" \
  godot --headless --audio-driver Dummy --script tools/scenario_native_v3_tcp_qa.gd
AON_SCENARIO_CASE=native-authored AON_SCENARIO_AUTHORED_FILE="$PWD/qa-native-v3.json" \
  node tools/scenario_multiplayer_qa.mjs
```

The permanent desktop gate can also run the V3 script directly without the input environment variable. It first generates the actual V2 export in its isolated user folder, runs the native V3 workflow, then verifies the exact exported V3 file using two actual local bridge peers. No output from another parallel gate is required.

The actual native controls test explicit V2 upgrade, exact digest undo/redo,
retaining original terrain/resources/sites/objectives and individual null group
rows. A deliberately held real palette response for another owner cannot change
current scope. Real mouse input places full 15-member and partial 3-member
fictional game groups as one history entry each, refuses overlapping partial
placement, verifies distinct owner-scoped group IDs, prevents another owner's
erase, restores a single member by undo with identical canonical identity, and
exports the exact file. Actual selected-seat Playtest waits for the first
synchronized snapshot before returning to the original editor/history. Two
separate real bridge clients import the exact native V3 file and confirm
identical tick-80 digest, actual backend preview group IDs and canonical
terrain/objective privacy. The optional capture JSON is actual preview records,
not a live gameplay render.
