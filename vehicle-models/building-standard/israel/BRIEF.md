# Israeli buildings: builder brief

The owner wants Israeli versions of all buildings with the same feel and method as the US ones, "similar enough that they're recognizable that they're just the equivalent of the same building".

`$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`. The look and its rules are in `$S/README.md`. Read it first. Everything there still holds: small lapped panels, no large flat faces, thin team bands with `m.team`, buildings and not scenes, six states. No parking lots, tents, people or cars. The building fills its lot.

## Method
1. Start from the current building, `$S/buildings/<id>.js`. That file is what the game draws. Look at `$S/france/<id>.js` too: it shows how the same building was re-dressed for a nation, and its structure is a good shortcut. The result must not look French.
2. Write `$S/israel/<id>.js`, registering id `il-<id>`. Keep the same lot, plan, masses, about the same height, the same `dist` and `ty`, the same main feature, the same named objects and moving parts, and `anim` where the original has it.
3. Change what makes it Israeli: roofs, walls, windows, balconies, entrances, trims, signs and small equipment, using `$S/israel-kit.js` (`const C = IL(H)`). It holds every part of `$S/france-kit.js` and `$S/russia-kit.js` (read their headers for the calls) plus the Israeli parts in its own header. Do not edit the kits.
4. Do all six states: `build1`, `build2`, `build3`, `build`, `destroyed1`, `destroyed2`. The Israeli roof and wall must appear in the frame stage and in the wreck too. Share the numbers in constants so nothing jumps.

## What reads as Israeli at game distance
Israel's roofs are flat, like the US ones, so colour, stone, rounded corners and rooftop gear must carry it. In one second it must look different from the US building. Vary these by building. Two neighbours in a base should not look like the same block recoloured.
- **On nearly every flat roof:** solar water heaters, a white barrel lying above a tilted dark glass panel, in small rows. The strongest sign of all. Low white parapets, pale roof deck, a few cooling units and antennas.
- **State and military:** warm golden Jerusalem stone in rough courses with smooth bands, deep narrow windows, arched ground floor, flat stone parapets, exposed pale concrete frames and sun-shade fins above. Towers may be round. Field installations: sand-coloured render, concrete T-walls and Hesco-style earth baskets, desert camouflage nets.
- **Bauhaus white (Tel Aviv):** smooth white render, rounded corners, long ribbon balconies with slim shadow slots, a vertical "thermometer" stair window, small round windows, ground floor open on slim columns (pilotis).
- **Industry:** white and sand concrete halls with pale blue-grey steel, vaulted or shed roofs, sand-coloured silos, louvres, the kibbutz water tower: a round concrete tank on tall legs with a ladder.
- **Country (moshav, kibbutz):** small white houses with low red-orange tile roofs, green wooden shutters, water tower, greenhouse with a white rounded cover, stacked crates.
- **Homes:** each a type of its own: old stone house with red tile roof and green shutters, moshav cottage, kibbutz house, white Bauhaus villa, modern stone and glass villa, arched Jaffa stone house with a small roof terrace and dome, stepped row in Jerusalem stone, painted Neve Tzedek house with an iron balcony.
- **Flats and offices:** white Bauhaus blocks, stone-clad Jerusalem blocks with arches, stepped terraces with plants, slim glass towers with round, triangular or square plans.
- **Plants on the building:** climbing bougainvillea (muted magenta) or a palm or cypress in a planter, one or two at most and only on civil buildings.
- **Signs:** short Hebrew words, spelled correctly and drawn right to left, white letters on dark blue-green or sand boards, large enough to read or left out. No real brands. In your report, give each sign's word and its English meaning.
- Blue is the team's colour: no large blue areas, solar glass nearly black, no blue and white stripes other than the team bands.
- No flags of real states, no stars, no menorahs or other religious signs, no real unit emblems, no places of worship.

## Check
```
$S/../russia/building.sh $S/israel/<id>.js --out <your own temp dir>
```
About 4 seconds. It writes `_game _close _left _back` and the five other states, and prints floating parts, footprint, height and warnings. Render the US original the same way and put both in one sheet: `python3 $S/../russia/sheet.py out.png 2 700 a.png b.png`. Look at the pictures with the Read tool, several to a sheet to save time.

Done means:
- `floating` `[]`, `errors` `[]`, `minY` 0, no stage `MISSING` or with a `warning`, widest side within 5% of the original
- side by side at game view, a player sees in one second that it is the same building type, and that it is Israeli
- `_build2` and `_destroyed1` are still recognizable
- no large flat face in `_close`, nothing rusty or patched, team colour only as thin bands
- two full look-and-fix rounds (stop after three)

## Working rules
- The machine has 4 cores shared by several builders: run one render at a time.
- Install nothing. Do not commit, push or touch git. Use your own temp folder, `/home/user/work/<your id>/`. Edit only your own building files.
- Do not call any `mcp__hearthbot__` tool. If something needs the owner's decision, say so in your report.
- Finish with 4 lines at most per building: file, footprint, what was kept, what is Israeli, anything unsure.
