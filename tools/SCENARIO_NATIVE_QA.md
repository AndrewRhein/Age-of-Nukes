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

## Version 2 independent peer audit

Use separate checkouts of the actual V2 backend and frozen V1 backend (the
latter is not a mock). The V2 cases are explicitly selected, so the ordinary
V1 suite remains unchanged. No public relay connections are made.

```sh
for case in v2-blank-rejoin v2-generated-removal v2-version-mismatch v2-legacy-v1-peer; do
  AON_SCENARIO_CASE="$case" AON_SCENARIO_V1_BACKEND=/path/to/frozen-v1 \
    node tools/scenario_multiplayer_qa.mjs /path/to/v2-backend || exit 1
done
```

Checks include a custom blank city with fixed HQs, legal civilian sites, land
and sea units and nested objectives; a changed trigger grant cannot join the
same room. Both actual peers agree on canonical map contents and objective
privacy, one-shot grants, full decoded tick-100 save graphs, verified rejoin
and synchronized tick-650 digest. A generated-template neutral deposit is
removed, repainted and replaced with a new deposit on both peers. The actual
frozen V1 bridge refuses V2 file/room identity, peers cannot substitute a V1
announcement with identical hash into V2 gameplay, and V2/frozen V1 bridge
processes still agree on an unchanged V1 scenario. These are protocol and
state comparisons on a controlled local relay, not public multiplayer testing.

## V2 native editor and its actual exported multiplayer file

Use an integrated V2 desktop checkout (not just the V2 engine branch).

```sh
AON_QA_NODE="$(command -v node)" \
  AON_QA_EXPORT="$PWD/qa-native-v2.json" \
  AON_QA_CAPTURE_JSON="$PWD/qa-native-v2-preview.json" \
  godot --headless --audio-driver Dummy --script tools/scenario_native_v2_tcp_qa.gd
AON_SCENARIO_CASE=native-authored AON_SCENARIO_AUTHORED_FILE="$PWD/qa-native-v2.json" \
  node tools/scenario_multiplayer_qa.mjs
```

Actual native controls/canvas exercise upgrading V1 and undoing to its exact
hash, generated resource removal and replacement, blank/minimal terrain, fair
starts rejection, metadata, custom HQs and two designated humans, water paint,
seven resources including oil, four sites and three civilian units. Illegal
flooded worker placement must reject until undo. Actual nested trigger JSON
validation rejects duplicate raw keys, ignores a held stale backend response,
and attaches canonical objectives. Both actual local selected-seat playtests
must preserve objective privacy and return to the exact editor/history. The
preview JSON records real backend data, not a rendered field image. The optional
native-authored peer test supports both frozen V1 and V2 canonical exports.

## Version 3 grouped authoring compatibility

V3 cases exercise only existing fictional roster placement/group identity,
canonical content, synchronized generic saved state and version boundaries.
No tactical commands, weapon behavior, targeting or combat assertions.
Use the actual frozen V1, V2 and final V3 engine checkouts; no public relay.

```sh
for case in v3-grouped-rejoin v3-version-mismatch v3-legacy-v1-peer v3-legacy-v2-peer ordinary-room; do
  AON_SCENARIO_CASE="$case" \
    AON_SCENARIO_V1_BACKEND=/path/to/frozen-v1 \
    AON_SCENARIO_V2_BACKEND=/path/to/frozen-v2 \
    node tools/scenario_multiplayer_qa.mjs /path/to/v3-backend || exit 1
done
```

The grouped fixture checks real preview group IDs, a different otherwise-valid
canonical group identity refused before joining, actual synchronized decoded
save graphs with three owner-scoped member groups (3/15/15) and two independent
civilians, verified rejoin and identical tick-350 digest. The two old actual
bridge versions reject V3 rooms and documents; a substituted wrong-version
full-hash timeline declaration fails before either peer publishes a battlefield.
V3 and each matching frozen older bridge still agree on its legacy scenario
protocol. The ordinary lobby remains unchanged. The test helper carries its
digest sampling tick through actual child-process restarts.
