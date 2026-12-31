# Vehicle models (Three.js kit)

3D unit models built with the Three.js vehicle kit, kept apart from the Godot game. The `.gdignore` file tells Godot to skip this folder, so nothing here is imported or exported with the game.

- `vehicles/21-*.js` to `vehicles/70-*.js`: 50 modern military aircraft from many nations (fighters, bombers, transports, drones, helicopters). Each calls `registerVehicle()` and has a `nation` field.
- `vehicles/71-us-marine.js`: a US Marine rifleman built as a jointed figure. Each joint is a named `THREE.Group` at the real joint centre (hips, spine, chest, neck, head and, per side, clavicle, upperarm, forearm, hand, two-segment fingers and thumb, thigh, shin, foot, toes). The joint list is in `skeleton` on the vehicle object and in `root.userData.skeleton` after build.
- `vehicles/72-*.js` to `vehicles/91-*.js`: 20 infantry specialists from ten countries, built on the same jointed figure as the Marine: rocket and missile launchers, machine guns, snipers, drone operators and a mortar. All keep the Marine's joints. The weapon joint may be named `weapon`, `launcher` or similar in place of `rifle`, and some have an extra joint for a controller.
- `ground-vehicles/`: 36 Russian and Soviet models. 01–20 are modern land vehicles, 21–23 heavy tanks, 24–31 ships and 32–36 artillery. Ships set `naval: true` and `draft`, and the viewer draws water at that height.
- `navies/`: 40 warships, submarines and boats from 19 countries. `projectiles/`: 50 rounds, rockets, missiles, bombs and torpedoes. `civilians/`: 31 workers, civil vehicles and boats. Each folder has its own viewer: run `python3 build.py` there and open `dist/index.html`.
- Models in `ground-vehicles/`, `navies/`, `projectiles/` and `civilians/` keep the look of those viewers in the game: `tools/kit.mjs` bakes their graded paint, textures and height maps, and `real.gdshaderinc` repeats the weathering, shadows and sunlight. Pictures for the in-game library are in `data/library/`.
- `index.html`: the viewer and helper kit. `BRIEF.md`, `BRIEF_NAVAL.md`, `BRIEF_SOLDIER.md` and `AIRCRAFT.md`: the build rules.

- `russia/`, `france/`, `israel/`, `iran/`, `china/`, `japan/`: the units of one nation, its role table (`nation.mjs`), and supporting art. National building sets, where present, live in `building-standard/<nation>/`.
- [Building standard](building-standard/README.md) covers the active shared US and national buildings. Compare US and Iranian art at game zoom. The [model guide](../docs/models.md) explains assignments and how to check active uses. Older plans describe original design references.

## World leaders

The **All Models → World leader** filter shows the still portraits for V-196 through V-225. Each source in `vehicles/` calls `worldLeader` with a profile. The figures use the Marine's dimensions, share tailoring with `presidents.js` and freeze the final pose into meshes. See [the art notes](../docs/art/README.md) for how portrait identities share field figures.

Open `index.html` and choose a leader by name to inspect the geometry. For the standalone renderer, set `KITDIR` to this folder and run `node tools/render.js leader-winston-churchill`. Store the corresponding square WebP preview in `data/library/<ID>.pic` at the repository root.

## View the gallery

`python3 build.py` copies every model listed in `done.txt` and `ground-vehicles/done.txt` into `dist/`. Add `--tags` to refresh the script tags in `index.html` after adding a model. Open `dist/index.html` through any local web server (for example `python3 -m http.server` inside `dist/`).

## Checks

`python3 render.py <id>` renders 5 views and runs the floating-part check in Chrome (it expects the paths it was written with). `tools/render.js` is a browser-free stand-in that runs the same kit code and the same check from `index.html`: `cd tools && npm install && KITDIR=.. node render.js <id> ../renders/<id>`.

Model numbers repeat between folders (21–36 are aircraft in `vehicles/` and Russian models in `ground-vehicles/`). `tools/kit.mjs` looks models up by folder and number, so keep numbers unique inside each folder.
