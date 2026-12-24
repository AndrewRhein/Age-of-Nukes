# Russian buildings: builder brief

The owner's words: "Russian versions of all units and buildings. Exact same feel and method as the US, just russian variations. For buildings, make sure they're similar enough that they're reconizable that they're just the russian equivalent of the same building."

`$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`. The look and its rules are in `$S/README.md`. Read it first. Everything there still holds: small lapped panels, no large flat faces, thin team bands with `m.team`, buildings and not scenes, six states.

## Method
1. Start from the current building, `$S/buildings/<id>.js`. That file is what the game draws today. Never use `buildings-us/`.
2. Write `$S/russia/<id>.js`, registering id `ru-<id>`. Keep the same lot, the same plan, the same masses, about the same height, the same `dist` and `ty`, and the same main feature (the thing that tells a player what it is).
3. Change what makes it Russian: roofs, walls, window frames, entrances, trims, signs and small equipment, using the shared parts in `$S/russia-kit.js` (`const C = RU(H)`). Read its header first. Do not edit the kit.
4. Do all six states: `build1`, `build2`, `build3`, `build`, `destroyed1`, `destroyed2`. The Russian roof must appear in the frame stage and in the wreck too. Share the numbers in constants so nothing jumps.

## What reads as Russian at game distance
Vary these by building. Two neighbours in a base should not look like the same block recoloured.
- **State and military:** Stalin-era classicism: ochre-yellow or pale stone render, white pilasters, cornices and window surrounds, stepped tower with a slim gilded spire and a star.
- **Industry:** red brick with pale brick bands, saw-tooth glass, prefab grey concrete panels, red-and-white banded stacks, overhead insulated pipes on frames.
- **Roofs:** standing-seam metal in oxide red, malachite green or grey, with snow guards, dormers and eave rails.
- **Homes and old town:** log or board walls, carved white window frames, steep roofs, porches on turned posts, bright but weathered paint. Tent roofs and onion domes only where they fit, never on military buildings.
- **Later Soviet and modern:** panel blocks with visible joints, glazed balconies, stair towers, mosaic-like colour panels.
- **Signs:** short Cyrillic words, spelled correctly, large enough to read or left out.
- No flags of real states, no hammer and sickle, no eagle, no real unit or church emblem. A plain star is fine.

## Check
```
$S/../russia/building.sh $S/russia/<id>.js --out <your own temp dir>
```
About 4 seconds. It writes `_game _close _left _back` and the five other states, and prints floating parts, footprint, height and warnings. Render the US original the same way and put both in one sheet: `python3 $S/../russia/sheet.py out.png 2 700 a.png b.png`. Look at every picture with the Read tool.

Done means:
- `floating` `[]`, `errors` `[]`, `minY` 0, no stage `MISSING` or with a `warning`, widest side within 5% of the original
- side by side at game view, a player sees in one second that it is the same building type, and that it is Russian
- `_build2` and `_destroyed1` are still recognizable
- no large flat face in `_close`, nothing rusty or patched, team colour only as thin bands
- at least two full look-and-fix rounds

## Working rules
- The machine has 4 cores shared by several builders: run one render at a time.
- Install nothing. Do not commit, push or touch git. Use your own temp folder, `/home/user/work/<your id>/`. Edit only your own building files.
- Do not call any `mcp__hearthbot__` tool. If something needs the owner's decision, say so in your report.
- Finish with 4 lines at most per building: file, footprint, what was kept, what is Russian, anything unsure.
