# Iranian buildings: builder brief

The owner wants Iranian versions of all buildings with the same feel and method as the US ones, "similar enough that they're recognizable that they're just the equivalent of the same building".

`$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`. The look and its rules are in `$S/README.md`. Read it first. Everything there still holds: small lapped panels, no large flat faces, thin team bands with `m.team`, buildings and not scenes, six states. No parking lots, tents, people or cars. The building fills its lot.

## Method
1. Start from the current building, `$S/buildings/<id>.js`. That file is what the game draws. Look at `$S/israel/<id>.js` too: it shows how the same building was re-dressed for a nation, and its structure is a good shortcut. The result must look nothing like the Israeli one: that nation is golden stone, white and flat; Iran is buff brick, turquoise tile, domes and pointed arches.
2. Write `$S/iran/<id>.js`, registering id `ir-<id>`. Keep the same lot, plan, masses, about the same height, the same `dist` and `ty`, the same main feature, the same named objects and moving parts, and `anim` where the original has it.
3. Change what makes it Iranian: roofs, walls, windows, balconies, entrances, trims, signs and small equipment, using `$S/iran-kit.js` (`const C = IR(H)`). It holds every part of `israel-kit.js`, `france-kit.js` and `russia-kit.js` (read their headers for the calls) plus the Iranian parts in its own header. Do not edit the kits.
4. Do all six states: `build1`, `build2`, `build3`, `build`, `destroyed1`, `destroyed2`. The Iranian roof and wall must appear in the frame stage and in the wreck too. Share the numbers in constants so nothing jumps.

## What reads as Iranian at game distance
The owner asked for Iran to be **"especially stereotypical"**: push the national look hard, so that nobody could mistake it in one second, even with the sign covered. Every building gets at least two of the big signs below, a different pair from its neighbours in the list.
- **The big signs, strongest first**
  1. **Turquoise dome** on a round drum: pointed, slightly bulging, glazed tile in small courses with a bold white and yellow ochre lattice pattern. On state, learned and market buildings. Never with a crescent, never with a minaret.
  2. **Tiled portal** (iwan): a tall flat rectangular frame, much higher than the wall behind it, round a deep pointed arch. The frame and the arch hollow are covered in patterned tile: turquoise, deep teal, white, ochre yellow.
  3. **Wind tower** (badgir): a tall square brick or mud-brick chimney with rows of tall dark slots on all sides near the top and little wooden poles sticking out.
  4. **Pointed arches** everywhere the US building has bays, doors or saw teeth: arcades, windows, vaults.
  5. **Persepolis**: fluted slim columns with double-bull capitals, stepped merlons (each merlon a little stair pyramid) along the roof edge, reliefs, wide low stairs.
  6. **Mud-brick citadel**: smooth ochre earth walls that lean inwards, round corner towers, merlons, small domed roofs side by side.
- **Walls:** buff yellow brick in fine courses with turquoise glazed bricks set in diamond and star patterns (the everyday wall), ochre mud brick (country, defence), white stucco and travertine (rich homes, offices), red earth, sand concrete (industry). A tile frieze under the roof edge on most.
- **Roofs:** flat with pale straw-mud or gravel, low parapets, and on them boxy beige **evaporative coolers** with louvred sides, round white water tanks, small domes with a round skylight. Row of brick barrel vaults for halls.
- **Windows:** pointed or round-topped, star-lattice screens in wood or turquoise, small panes of coloured glass (orosi: red, amber, green) on homes.
- **Plants and extras on the building:** slim cypress or pomegranate in a glazed pot, one or two at most, civil buildings only. Persian carpets hung over a balcony or a shop front. A small turquoise pool where the US building has open ground.
- **Signs:** the words in `$S/../iran/PLAN.md`, white or ochre letters on deep teal tile boards. Large enough to read or left out. No others without giving the English meaning in your report.
- **The team's colour is blue, so keep turquoise clearly greener and paler than it** (`C.TURQ`), use deep teal and never cobalt or royal blue, and frame the team bands with cream so they stay readable.
- Not allowed: flags or emblems of real states, crescents, minarets, religious words or places of worship, portraits, slogans, real brands, people.

## Check
```
$S/../russia/building.sh $S/iran/<id>.js --out <your own temp dir>
```
About 4 seconds. It writes `_game _close _left _back` and the five other states, and prints floating parts, footprint, height and warnings. Render the US original the same way and put both in one sheet: `python3 $S/../russia/sheet.py out.png 2 700 a.png b.png`. Look at the pictures with the Read tool, several to a sheet to save time.

Done means:
- `floating` `[]`, `errors` `[]`, `minY` 0, no stage `MISSING` or with a `warning`, widest side within 5% of the original
- side by side at game view, a player sees in one second that it is the same building type, and that it is Iranian
- `_build2` and `_destroyed1` are still recognizable
- no large flat face in `_close`, nothing rusty or patched, team colour only as thin bands
- two full look-and-fix rounds (stop after three)

## Working rules
- The machine has 4 cores shared by several builders: run one render at a time.
- Install nothing. Do not commit, push or touch git. Use your own temp folder, `/home/user/work/<your id>/`. Edit only your own building files.
- Do not call any `mcp__hearthbot__` tool. If something needs the owner's decision, say so in your report.
- Finish with 4 lines at most per building: file, footprint, what was kept, what is Iranian, anything unsure.
