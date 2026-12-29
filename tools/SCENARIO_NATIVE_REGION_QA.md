# Actual native region copy QA

The permanent Godot 4.8 gate tools/scenario_native_region_tcp_qa.gd uses the real local Node 22.17 game bridge, never a public relay or game orders. It selects an actual two-human V2 township template, checks direct stale modal host/save/export/exit callbacks cannot escape the authoring lock, prepares a real source settlement by the previous atomic authoring tool, and uses actual native canvas source drag/destination selection.

It verifies explicit seat remapping, an actual destination collision and held stale response reject without mutating the draft, a validated mirrored settlement commits as one local history record, undo/redo restores exact content, and overlapping terrain copy uses the fixed source snapshot. The exact authored file is exported; when no export path is supplied the gate uses an isolated user-folder file and verifies it with two actual local bridge clients.

Run manually with:

    AON_QA_NODE="$(command -v node)" godot --headless --audio-driver Dummy --script tools/scenario_native_region_tcp_qa.gd

The separate component test exercises exact operation data, quarter-turn dimensions, enabled layer/owner choices, stale candidates and bounds. Node tests exercise all six mathematical transforms, strict actual final-world checks and rollback, large twelve-seat civilian map copying, and real TCP.
