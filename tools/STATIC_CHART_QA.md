# Snapshot-owned chart redraws

The static minimap/chart (chrome and snapshot-derived geometry) formerly rebuilt its native CanvasItem commands ten times per second whether the scene changed or not. The independent button/dashboard and camera lens canvases need their existing behavior for hover, transient readouts, and camera changes; they retain exactly the previous scheduling.

The chart now queues a redraw only when its presentation is dirty. Every actual initial/rejoin packet and every actual snapshot (even same-tick corrections) marks it dirty. The existing immediate/deferred command-panel marker-cache refresh paths share a helper that also invalidates the chart. The map filter, size, prior view/selection/menu/research invalidation and restoring the cinematic HUD all refresh the chart. There is no clock-dependent data moved into the retained chart; camera motion, timers and dynamic overlays are not changed. An active dirty chart keeps the existing cadence, while an unchanged paused, finished, or otherwise quiet snapshot no longer triggers needless callbacks.

Reproduce using imported Godot 4.8 source and Node 22.17:

    node tools/minimap_resource_gate.mjs

This reuses the two actual local-bridge generated civilian fixtures (Small 184/2 seats/30 workers; Colossal 448/12 seats/2,000 workers). The chart harness runs actual native Control draw callbacks using the actual command deck and the main packet/intake and replay handlers; it verifies ordered draw commands against an independent fresh marker-cache rebuild. Its local art fixture does not emulate GPU rendering or claim screenshots. It checks same-tick fog/ownership/removed and restored resources, active packet sequence, pause, ended match, deferred marker cache rebuild, actual new/rejoin init, camera and static chart independence, actual resize, map filter, research and cinematic transitions. Three alternating 30-interval runs compare actual old/new chart callbacks while dashboard and lens still receive their unchanged scheduled callbacks. Timing is descriptive, not a flaky threshold.

No changes to simulation, fog rules, unit visibility, assets, protocol, gameplay, or dynamic draw scheduling.

Final exact-source shared-gate run, Godot 4.8 / Node 22.17, native headless callbacks (30 unchanged scheduled 105 ms intervals per alternated trial):

| Fixture | Prior native chart callbacks | New chart callbacks | Prior measured chart callback wall time per 30 intervals | New chart callback wall time |
|---|---:|---:|---|---|
| Small 30 workers | 30/30/30 | 0/0/0 | 9.531 / 11.854 / 22.468 ms | 0 (no callbacks) |
| Colossal 2,000 workers | 30/30/30 | 0/0/0 | 24.677 / 37.257 / 45.651 ms | 0 (no callbacks) |

Both dashboard and camera lens still received 30/30/30 callbacks in both versions. A separate repeat on a more heavily loaded shared host produced the same counts with longer old callback wall times. These are avoided chart CPU callbacks in a quiet snapshot, not 100% savings in the rendering system or FPS, and not a simulation performance claim. Active snapshots and all explicitly changed chart state continued to redraw.
