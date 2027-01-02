# Independent scenario multiplayer reliability audit (V1)

This is a **development-only** companion to [SCENARIO_FORMAT.md](SCENARIO_FORMAT.md), not a public relay test or an authentication guarantee. It runs two actual desktop bridge processes with separate profile folders and content-addressed scenario caches. Every fetch is intercepted and sent to a shared HTTP server on loopback; no scenario file, local path or player command goes to a public service. The fake relay models immutable room titles, membership/ready state, the 48-character title and 90-character chat-message budget, bounded order pages, duplicate batches, and a controllable clock. Its injected faults deliberately violate the expected reply contract.

## Run

Use Node 22.17 from a source checkout containing the scenario backend:

    node tools/scenario_multiplayer_qa.mjs

A different checked-out backend directory may be passed as the sole argument. Set `AON_SCENARIO_CASE` to one case name to rerun only that case. Temporary profiles and saves belong only to this test and are deleted after it exits. The test is not a replacement for the existing ordinary-room and release/netplay gates.

## Player workflow being checked

1. Host exports the canonical scenario file and manually shares it with friends through the channel they choose.
2. Everyone imports the identical file. The bridge independently validates the real map edits and recomputes SHA-256. A different import, absent import, corrupted local cache or unsupported version cannot become a matching room.
3. The immutable room-title prefix, full digest supplied in the reserved chat announcement, locally validated canonical content and exact human seat count have to agree. Scenario rules, civs, colors, teams and seed are fixed by the file. Ready is an explicit boolean action; the host checks the current room again before start.
4. Every required human confirms the full digest and fixed civilization on the ordinary relayed order timeline before any visible battlefield begins.
5. Rejoining uses the same local scenario file and verifies both the saved metadata and saved World identity; mismatched checkpoints cannot silently load another scenario. An independently replayed valid scenario must converge to the same result.

## Threat and reliability matrix

| Case | Faults / expected outcome |
| --- | --- |
| `schema` | Actual preview masks and authoritative canonical serialization; reordered JSON keys/whitespace produce the same digest. Reject unknown root/nested fields, prototype keys, duplicate keys, oversized or malformed JSON, unsupported versions, non-finite/unsafe/fractional numbers, invalid colors/civs/seats/stock, overlapping terrain/resource edits and malformed text. Validation/import make no relay request. |
| `lobby-security` | Missing and wrong imported file, absent/conflicting full announcement even for a previously verified host, changed prefix/version/civ mark, stale delayed peek, swapped room identity or contradictory digest in join response. Reject without joining, or clean up the just-added membership. Scenario lobby excludes ordinary rooms and vice versa; ordinary setup edits and user-injected reserved chat cannot alter scenario setup. Fresh ready validation, delayed/canceled ready checks and result, extra members, canceled ready and host refresh of a scrolled-out digest. |
| `create-cancel` | Delayed create response after reset leaves the newly created room and does not publish an announcement; truncated title is rejected and cleaned up. |
| `match-save-rejoin` | Two humans + a peaceful AI, authored terrain/neutral resource, locked stock/era/civ/team/color, identical actual field initialization against the authored preview even when the relay supplies a different seed, civs, teams and colors. Delayed civilian order causes both engines to correct. Compare full decoded on-disk World graphs at the same saved tick and actual engine digest after repeated rejoin. Correct saved checkpoint resumes; wrong digest metadata and altered binary identity must not load; corrupted/missing cached file requires explicit reimport; missing session scenario digest does not fall back to an ordinary room. |
| `handshake-wrong`, `handshake-omit` | Different or withheld peer full digest: neither actual engine publishes init or a visible tick. |
| `handshake-ordinarySetup`, `handshake-wrongCiv` | Ordinary packed setup or conflicting civ choice injected into scenario confirmation: fail closed before visible playback rather than changing fixed rules. |
| `start-response-race` | An extra member appears in the start response after the host's valid pre-start poll. Both engines reject the changed roster rather than playing with a different count. |
| `start-cancel-after-send` | Host cancels while the already accepted start reply is delayed. A sent remote start cannot be undone, but the canceled host cannot adopt it, and a guest receiving that start cannot play without the missing host confirmation. |
| `ordinary-room` | Two actual bridges still create/join/ready/start an ordinary packed-code room and reach the same engine digest at tick 80 without a scenario hash. |

No test relies on a player's display name as an authenticated identity: both scenario test guests intentionally use the same human display name. This checks consistent content for ordinary, unmodified clients; it is **not anti-cheat**. A modified client or compromised relay that claims a digest or forges membership/order data is not cryptographically authenticated by a textual announcement. A lobby's missing/conflicting digest must fail closed, and even an already accepted relay start cannot create a visible match without the required peer confirmations. The relay does not transfer scenario files.

The fixture runs virtual relay time through the real World and Timeline to exercise correction and save/rejoin promptly. Its digest is the game's existing test hook; the saved-match comparison additionally checks the complete decoded World graph, not just the short digest. It does not benchmark public Internet connectivity, NAT, a live service's rate/cap policy, or native UI rendering.

## Verified run

Pinned Node 22.17.0, finalized scenario V1 commit `47e125883468ad933e1d0ca11ea1c68435a21673` (production engine identical to `e219460d56a71ea1748eaffb42da575ddf76af6d`): all eleven cases completed exit zero. The two independent saved World graphs were equal at tick 100, and the uninterrupted host and repeatedly rejoined guest produced the same scenario engine digest at tick 650 (`e2327ec4`). The actual two-client ordinary room also matched at tick 80 (`9ed9a62f`). This is evidence from the local relay double, not a claim about the live service.

## Cross-build integration (deeper gameplay + scenario core)

The subsequent Hard Conquest decision/settlement update uses ordinary room protocol AoN2027010230 and scenario-room V1–V7 protocols AoN2027010231–AoN2027010237; the serialized canonical scenario formats are unchanged. The earlier civilizations, heroes, sheep and mud update used ordinary room protocol AoN2027010220 and scenario-room V1–V7 protocols AoN2027010221–AoN2027010227. The held formation update used ordinary AoN2027010210 and scenario-room V1–V7 AoN2027010211–AoN2027010217. PC269–PC272 used ordinary AoN2027010200 and scenario-room V1–V7 AoN2027010201–AoN2027010207. The preceding V6 editor uses ordinary AoN2027010120 and scenario-room V1–V6 AoN2027010122–AoN2027010127. The underlying canonical scenario formats remain unchanged; both clients must update to the same deterministic rules. Use the same installed civilization set in all checkouts; for the built-in-only packaged baseline, set `CIVS=none` (and do not set a different fetched-civ directory). Different installed civ marks are intentionally incompatible. PC207 used ordinary AoN2026123190 and authored AoN2026123192–3196; PC212 used ordinary AoN2026123200 and authored AoN2026123202–3206. The preceding civilization-calibration source uses ordinary AoN2027010100 and authored AoN2027010101–AoN2027010105. PC231 and its subsequent map-only PC237/247/254 and mainland Gaul builds use ordinary AoN2027010110 and authored V1–V5 AoN2027010112–AoN2027010116. Test actual two-way rejection with any exact previous-release backend and the same installed civ set: `CIVS=none AON_PREVIOUS_DESKTOP_BACKEND=/path/to/frozen-desktop AON_SCENARIO_CASE=civilization-previous-build node tools/scenario_multiplayer_qa.mjs`. Ordinary and all supported V1–V7 previous-build rooms reject before relay join, yet their canonical scenario documents still import identically. For V6, run the existing isolated fake-relay 2/4/12-seat peer gate with the production token, and `AON_SCENARIO_CASE=v6-surface-old-client AON_SCENARIO_V5_BACKEND=/path/to/exact-PC231 node tools/scenario_multiplayer_qa.mjs` to verify old clients refuse V6 before relay membership or World output. For V7, run `node tools/scenario_v7_peer_gate.mjs` with the production identity on the isolated fake relay; set `AON_SCENARIO_V6_BACKEND` to the exact immediately preceding V6 checkout for actual old-client rejection of all four V7 feature families. Never target the public relay in QA.

On the combined source, the ordinary `v4-facility-rejoin` case can use a separately frozen V4 scenario-core backend as its actual second bridge by setting `AON_SCENARIO_V4_BACKEND` to that checkout. This checks the two real backend builds' canonical content, private ready-facility inventory, complete decoded saved World graphs, same-tick digest and resumed guest. A separate previous-build ordinary-room case ensures the older ordinary protocol is not offered and cannot join:

    CIVS=none AON_SCENARIO_V4_BACKEND=/path/to/frozen/scenario/core AON_SCENARIO_CASE=v4-facility-rejoin node tools/scenario_multiplayer_qa.mjs
    CIVS=none AON_SCENARIO_V4_BACKEND=/path/to/frozen/scenario/core AON_SCENARIO_CASE=ordinary-previous-build node tools/scenario_multiplayer_qa.mjs

The existing V1/V2/V3 frozen-checkout compatibility and mismatch cases are unchanged; use the respective `AON_SCENARIO_V1_BACKEND`, `AON_SCENARIO_V2_BACKEND`, `AON_SCENARIO_V3_BACKEND` variables (all with matching civ catalogs). These are development-only local relay checks, not public service tests.
