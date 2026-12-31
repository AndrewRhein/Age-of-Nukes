# Battlefield life

Drawn only. Nothing here is read by the match, saved or sent.

- **Salutes and glances** (`crowd.gd` `watch_heroes`, `greet`): an idle soldier within 3.6 tiles of his own side's walking hero turns to him and salutes; for the Prophet and the Invoker he only looks. Idle workers look up but have no salute. Marching, kneeling, firing and mortar crews carry on. When a match is won, the winners' idle and marching infantry raise their weapons. Poses are rows 31 to 34 of each infantry sheet (`tools/infantry_motion.mjs`).
- **Vehicles** (`crowd.gd` `roll`, `treads.gd`): tread marks or tyre prints (1,400 at most, 24 s), diesel smoke when pulling away, and parked turrets that look around and snap back for a shot. New models that run on the other gear than their class go in `TRACKS` or `WHEELS`.
- **Trees** (`tree_fall.gd`): a tree seen being felled falls along its own log.
- **Building sites** (`visuals.gd` `site_life`): welding and dust while the timer runs, a dust ring when it ends.
- **Explosions** (`projectiles.gd`, `smoke.gdshader`): fire that cools into smoke, ground rings and scorch marks (90 at most).
- **Bridge bends**: bridge frames 8 to 11 (`engine/barriers.mjs`).

Tests: `greet_test.gd`, `tree_fall_test.gd`, `vehicle_life_test.gd`, `impact_paint_test.gd`, `roads_test.mjs`.

The release machine rounds the building sheets' colours (`tools/lighter.mjs`) so the package fits the launcher's 512 MiB limit. The originals stay in the repository.
