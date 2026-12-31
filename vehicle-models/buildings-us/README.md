# US building and missile gallery

Use the [current building standard](../building-standard/README.md) for new artwork. This folder preserves original numbered models and their library IDs. The shared silo still uses the Minuteman III (B-125). See [model assignments](../../docs/models.md) for current uses.

`index.html` is the same viewer as the aircraft, with its own header. `python3 build.py` copies the files listed in `done.txt` into `dist/`. Check one with `KITDIR=. node ../tools/render.js <id> renders/<id>` from this folder (after `npm install` in `../tools`).

## Models 83 to 136

- 83 to 90: standalone versions of the full scenes 28 to 35.
- 91 to 98 houses (14 x 20 m, same lot as 57), 99 to 104 apartments (30 x 50 m, as 58), 105 to 112 large offices (36 x 36 m), 113 to 122 businesses (44 x 32 m, as 66). Viewer only for now: each is a drop-in variation for the same footprint.
- 123: airport with an open hangar on the end of the runway, 308 x 84 m (11:3). Every aircraft in `../vehicles` fits through the opening at true scale. Empty groups `hangar_park`, `hangar_mouth` and `runway_end` mark the taxi path.
- 124: missile silo, 84 x 84 m. Groups `east`, `west` (closed at x = 0) and `missile` move, matching the names of the current in-game silo.
- 125 to 136: intercontinental and submarine-launched missiles at true size. Group `missile` can replace the one in the silo. Hide `stand`.
