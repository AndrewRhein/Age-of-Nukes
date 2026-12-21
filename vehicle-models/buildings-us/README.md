# US economy buildings (Three.js kit)

The 15 economy buildings from ROSTER.md in a modern-day US style (01 to 15, using the game ids; the dock is now a naval pier), plus 5 large office towers that share one 36 m square lot (16 to 20), two AA emplacements on 20 m lots (21 heavy 120 mm gun, 22 gatling on a tower) and the military buildings from ROSTER.md (23 onward, using the game ids). Each file is in `vehicles/`.

`index.html` is the same viewer as the aircraft, with its own header. `python3 build.py` copies the files listed in `done.txt` into `dist/`. Check one with `KITDIR=. node ../tools/render.js <id> renders/<id>` from this folder (after `npm install` in `../tools`).
