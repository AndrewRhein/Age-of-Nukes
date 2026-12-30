# Combined current core generic transport and civilian HUD data optimization

Exact transport integration #411 `9c7209d8b736339dd72fef17761fa2c3e21c3ccb` tree
`16dca6b5ddcd7e77ccf910088d9e164705935632` (latest core #374 plus
verified #398 fog and #407 worker row text transport) and exact native
HUD data summary #385 `934a7a55321636e3efbf9528be36ceba976a1f1b`.

The latest command.gd update_data, crew_resource, site_district,
civic_review, site_annex and site_installation functions are byte
identical to the earlier measured c070 native candidate's baseline.
Reuse its exact one-line type guard, full native focused test, optional
4-seat fixture line, and docs. Inverse one product line equals #411
exact command source. All latest core and transport source files
including both transport helper blobs and bridge are unchanged. No
drawing/visual/model, rule, simulation, protocol, AI or targeting
changes. This is separate from core180 and the private Windows package.

Prior independent exact verified native #385
[52781270550](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52781270550/job/163370519361)
showed Colossal native summary observer on1140.50→994.1875µs median
(~12.8%, .146ms), off816.0625→671.0625µs (~17.8%, .145ms), all six
p95s lower. Earlier exact #411 combined transport proof
[52787466793](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52787466793/job/163391765652)
passed 85 raw TCP packets, both exact transport state/metrics and local
V5 privacy/saved replay. These are isolated operation measurements,
not FPS or whole-frame; rerun actual current candidate.

Native test must compare exact unchanged #411 command.gd:

    CIVS=none AON_QA_DELTA_FIXTURE=1 AON_QA_HUD_SUMMARY=1 node tools/minimap_resource_fixture.mjs /tmp/civilian-hud
    AON_MINIMAP_FIXTURE_DIR=/tmp/civilian-hud AON_HUD_BASELINE_COMMAND=/path/to/exact-411/command.gd godot --headless --audio-driver Dummy --script tools/civilian_hud_summary_test.gd

Transport tests still compare unchanged exact original #374 before
both transport edits (`2ca172fd1630a647cd0104fd5174fbded3ff55c8`);
the combined candidate bridge/helpers must match #411 byte for byte:

    CIVS=none node tools/fog_transport_test.mjs /path/to/exact-core374
    CIVS=none node --expose-gc tools/civilian_row_cache_test.mjs /path/to/exact-core374
    CIVS=none node tools/scenario_v5_local_bridge_test.mjs
    CIVS=none node tools/scenario_v5_peer_gate.mjs

Use exact pinned Godot4.8 and Node22.17.0, current native 2/4/12 civilian
ordered data/current refs/callback/owner/legacy/paid/replay and existing
paired transport raw-byte proofs. No full Windows or publication gate
run by this draft. No completion checkmarks.
