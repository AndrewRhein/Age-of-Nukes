# Vehicle models (Three.js kit)

3D unit models built with the Three.js vehicle kit, kept apart from the Godot game. The `.gdignore` file tells Godot to skip this folder, so nothing here is imported or exported with the game.

- `vehicles/21-*.js` to `vehicles/70-*.js`: 50 modern military aircraft from many nations (fighters, bombers, transports, drones, helicopters). Each calls `registerVehicle()` and has a `nation` field.
- `vehicles/71-us-marine.js`: a US Marine rifleman built as a jointed figure. Each joint is a named `THREE.Group` at the real joint centre (hips, spine, chest, neck, head and, per side, clavicle, upperarm, forearm, hand, two-segment fingers and thumb, thigh, shin, foot, toes). The joint list is in `skeleton` on the vehicle object and in `root.userData.skeleton` after build.
- `ground-vehicles/`: the original 15 Russian ground vehicles from the kit.
- `index.html`: the viewer and helper kit. `BRIEF.md` and `AIRCRAFT.md`: the build rules.

## View the gallery

`python3 build.py` copies every model listed in `done.txt` into `dist/`. Open `dist/index.html` through any local web server (for example `python3 -m http.server` inside `dist/`).

## Checks

`python3 render.py <id>` renders 5 views and runs the floating-part check in Chrome (it expects the paths it was written with). `tools/render.js` is a browser-free stand-in that runs the same kit code and the same check from `index.html`: `cd tools && npm install && KITDIR=.. node render.js <id> ../renders/<id>`.
