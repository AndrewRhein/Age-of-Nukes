# US economy buildings (Three.js kit)

The 15 economy buildings from ROSTER.md in a modern-day US style, one file each in `vehicles/`, numbered 01 to 15 (hq, home, flats, farm, field, lumber, mine, oil, refinery, depot, market, dock, university, power, hospital). Each uses the game's building id as its `id`.

`index.html` is the same viewer as the aircraft, with its own header. `python3 build.py` copies the files listed in `done.txt` into `dist/`. Check one with `KITDIR=. node ../tools/render.js <id> renders/<id>` from this folder (after `npm install` in `../tools`).
