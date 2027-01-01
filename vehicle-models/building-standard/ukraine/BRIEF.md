# Ukrainian buildings and the shared battlefield: builder brief

`$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`. The look and its rules are in `$S/README.md`. Read it first. Everything there holds: small lapped panels, no large flat faces, thin team bands with `m.team`, buildings and not scenes, clean and modern (never rundown), six states. File list: `$S/ukraine/PLAN.md`.

Save effort: `cp` the nearest existing file and change it with small scripted edits. Never print whole files: use `sed -n`, `grep -n`, `cut -c1-200`.

## A. Ukrainian nation buildings (`$S/ukraine/<id>.js`, id `ua-<id>`)
1. Start from `$S/russia/<id>.js`, which already has the right lot, plan, moving parts and six states, and compare with `$S/buildings/<id>.js`, the original. Keep lot, plan, masses, height, `dist`, `ty`, the main feature, named objects and `anim`.
2. Re-dress it with `$S/ukraine-kit.js` (`const C = UA(H)`), which holds every part of `russia-kit.js` plus the Ukrainian parts in its header. Do not edit the kits.
3. Side by side with the Russian one, a player must see at once that it is the same building type and a different nation. What reads as Ukrainian at game distance:
   - **Homes and village:** whitewashed walls with a painted blue or ochre band at the foot, blue window frames and shutters, deep golden thatch or warm red tile roofs, woven fence piece, sunflowers and hollyhocks (small).
   - **State and learned:** Ukrainian baroque: white and sky-blue or pale green walls, curved stepped gables, pear-shaped green domes with a thin gilded tip; or Kyiv modern stone with glazed cream tile.
   - **City:** cream-yellow glazed Kyiv brick, arched windows, corner turrets; panel blocks with fresh insulation in white, yellow and teal bands and a large abstract flower mural; glass towers.
   - **Industry:** light panels with yellow and teal bands, grain silos, blast-furnace shapes, blue steel frames, solar panels.
   - **Military:** pale grey-green and sand panels, modern Western-style halls, mesh drone screens on light frames over roofs and gates, sandbag and gabion skirts, camouflage net on one part only.
   - **Roofs:** golden thatch, red tile, malachite baroque, light grey metal. Vary between neighbours. Not the Russian oxide-red sheet metal with gold star spires.
   - **Signs:** short Ukrainian words, spelled correctly in Ukrainian (і, ї, є, ґ), such as КАЗАРМА, ЗАВОД, ЛІКАРНЯ, УНІВЕРСИТЕТ, ПОРТ, ХЛІБ, КАВА, АПТЕКА, ШКОЛА. Large enough to read or left out.
   - The team colour is blue, so keep painted blue pale (sky, never royal).

## B. Shared battlefield and landmarks (`$S/eastern-front/<id>.js`, id `ef-<id>`)
Neutral places both sides fight over, and field works either side builds. Use `building-kit.js`, and `const C = RU(H)` (always loaded) for roofs, brick, panels and trim. Start from `$S/examples/starter.js` or the file named in the plan. Landmarks carry no team colour except one thin band; field works carry a small panel. All six states. For a field work, `build1` to `build3` are digging and placing, `destroyed1` and `destroyed2` are blown in. Field works keep a low height and a square lot. Landmarks may be as large as 60 by 60 m; set `dist` to fit.

## Never
Flags, trident, eagle, hammer and sickle, Z/V/O, real unit badges, slogans, real brands, portraits, people, bodies. Landmarks are generic types, not copies of one named real building or monument. A village church keeps plain gilded tips.

## Check
```
/home/claude/work/bin/b.sh $S/<folder>/<id>.js --out /home/claude/work/<your name>
```
Always use this script: it queues renders, because 2 cores are shared by dozens of builders. It writes `_game _close _left _back` and five more states and prints floating parts, footprint, height and warnings. Sheets: `python3 $S/../russia/sheet.py out.png 3 620 a.png b.png ...`; look at one sheet per round with the Read tool.

Done means: `floating` `[]`, `errors` `[]`, `minY` 0, no stage `MISSING` or with a `warning`; nation buildings within 5% of the original's widest side; recognizable in one second in `_game`, `_build2` and `_destroyed1`; no large flat face; one or two look-and-fix rounds (stop after three).

## Working rules
- Install nothing. No git commands that change anything, no commits. Do not use connectors or spawn agents. Edit only your own files. Finish each building before starting the next.
- End with one line per building: file, footprint, anything unsure. Nothing more.
