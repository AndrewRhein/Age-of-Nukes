# French buildings: builder brief

The owner wants French versions of all buildings with the same feel and method as the US ones, "similar enough that they're recognizable that they're just the equivalent of the same building".

`$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`. The look and its rules are in `$S/README.md`. Read it first. Everything there still holds: small lapped panels, no large flat faces, thin team bands with `m.team`, buildings and not scenes, six states. No parking lots, tents, people or cars. The building fills its lot.

## Method
1. Start from the current building, `$S/buildings/<id>.js`. That file is what the game draws. Look at `$S/russia/<id>.js` too: it shows how the same building was re-dressed for a nation, and its structure is a good shortcut. The result must not look Russian.
2. Write `$S/france/<id>.js`, registering id `fr-<id>`. Keep the same lot, plan, masses, about the same height, the same `dist` and `ty`, the same main feature, the same named objects and moving parts, and `anim` where the original has it.
3. Change what makes it French: roofs, walls, window frames, entrances, trims, signs and small equipment, using `$S/france-kit.js` (`const C = FR(H)`). It holds every part of `$S/russia-kit.js` (read that header for the calls) plus the French parts in its own header. Do not edit the kits.
4. Do all six states: `build1`, `build2`, `build3`, `build`, `destroyed1`, `destroyed2`. The French roof must appear in the frame stage and in the wreck too. Share the numbers in constants so nothing jumps.

## What reads as French at game distance
Vary these by building. Two neighbours in a base should not look like the same block recoloured.
- **State and military:** pale cream limestone, blue-grey slate mansard roofs with zinc ridges, round-topped or oval dormers, tall chimneys, corner pavilions, wrought-iron rails, stone gate piers. A slate lantern or campanile on towers. No gold spires.
- **Industry:** orange-red northern brick with cream stone bands and lintels, saw-tooth glass, zinc roofs, exposed riveted iron lattice painted grey-green, white rendered concrete with blue-grey steel.
- **Roofs:** slate (dark blue-grey, fine courses), zinc standing seam (pale grey), rounded terracotta tiles (warm pinkish orange) in the south, flat brown tiles in the country.
- **Homes:** each a region: cream manor with slate mansard, Norman half-timber, Breton granite with white window frames, Provence ochre render with shutters and low tile roof, Alsace coloured timber house, Basque white with red timber, Paris town house, white modernist villa. Coloured louvred shutters on homes are the strongest sign.
- **Flats and offices:** Haussmann stone with iron balconies and zinc mansard, brick and concrete blocks, glass and white frames.
- **Signs:** short French words in capitals with correct accents, cream letters on dark green or burgundy, large enough to read or left out. No real brands.
- Blue is the team's colour: no large blue areas. Slate stays grey.
- No flags of real states, no eagles, no fleur-de-lis on military buildings, no real unit or church emblem.

## Check
```
$S/../russia/building.sh $S/france/<id>.js --out <your own temp dir>
```
About 4 seconds. It writes `_game _close _left _back` and the five other states, and prints floating parts, footprint, height and warnings. Render the US original the same way and put both in one sheet: `python3 $S/../russia/sheet.py out.png 2 700 a.png b.png`. Look at the pictures with the Read tool, several to a sheet to save time.

Done means:
- `floating` `[]`, `errors` `[]`, `minY` 0, no stage `MISSING` or with a `warning`, widest side within 5% of the original
- side by side at game view, a player sees in one second that it is the same building type, and that it is French
- `_build2` and `_destroyed1` are still recognizable
- no large flat face in `_close`, nothing rusty or patched, team colour only as thin bands
- two full look-and-fix rounds (stop after three)

## Working rules
- The machine has 4 cores shared by several builders: run one render at a time.
- Install nothing. Do not commit, push or touch git. Use your own temp folder, `/home/user/work/<your id>/`. Edit only your own building files.
- Do not call any `mcp__hearthbot__` tool. If something needs the owner's decision, say so in your report.
- Finish with 4 lines at most per building: file, footprint, what was kept, what is French, anything unsure.
