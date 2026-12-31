# Finished-only national buildings

Andrew, Dec 31, 2026: "update their buildings. Just the finished buildings. We do not need to reiterate the same construction or demolished stages. Use the previous ones just change the style of the finished building."

So a new nation file registers **only `build`**. The game borrows the shared `build1` to `destroyed2` pictures (`spriteFrame` in `tools/kit.mjs`). That works only if the finished building stands on **exactly the same lot, plan and masses** as the shared one.

`$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`. Read `$S/README.md` (the look, rules 1 to 9) and `$S/<nation>/BRIEF.md` (what the nation looks like) first.

## Method
1. Start from `$S/buildings/<id>.js`, the file the game draws today. Look at how `$S/iran/<id>.js` re-dressed it: that is the approved standard for how far a national version goes.
2. Write `$S/<nation>/<id>.js`, registering `<prefix><id>`. Same lot, plan, masses, about the same height, same `dist`, `ty`, `seed`, same main feature, same **named objects and moving parts** (`T`, `TG`, `BG`, `TR`, `E`, `east`, `west`, `missile`, `hangar_park`, `hangar_mouth`, `runway_end`, `door*`, `turret`, `barrel` and any other name or `userData` in the original). Keep `anim` where the original has it.
3. Files that register several ids (gate: `gate`, `gate-open`, `wall-gate`, `wall-gate-open`; reinforced: straight and `-corner`) register all of them with the prefix.
4. Change what makes it national: roofs, walls, windows, entrances, trims, signs, small equipment, using the nation's kit. Do not edit any kit unless you are the kit author.
5. Only `build`. Do not write stages. Keep files compact.

## Rules that decide whether it is accepted
- Read as the nation **in one second at game zoom with the sign covered**. At least two big national signs per building, a different pair from its neighbours in the list. A recolour of the US building is a fail.
- Still obviously the same building type as the US one.
- Small lapped panels everywhere, no large flat face, nothing rusty or patched, no scenes, people, parked cars, tents.
- Team colour (`H.trim`, `m.team`, or the kit's band) only as thin bands, once per mass. No other saturated blue.
- No national flags or real emblems, no religious buildings or words, no portraits, slogans or real brands. Words only from the plan in the brief, spelled right, large enough to read, or none.
- The widest side stays within 3% of the original's (roof overhang counts) and height within 15%.

## Check
```
$S/../russia/building.sh $S/<nation>/<id>.js --out /home/claude/work/<your id>/ --nostages 1
python3 $S/../russia/sheet.py out.png 3 620 us_game.png iran_game.png yours_game.png
```
The script writes `_game _close _left _back` and prints floating parts, footprint, height and errors. Render the US original the same way and compare side by side. Several pictures per sheet saves time. The machine has 2 cores shared by several builders: one render at a time, never in the background.

Done: `floating` `[]`, `errors` `[]`, `minY` 0, footprint within 3%, and one full look-and-fix round after the first version (stop after two).

## Working rules
- Install nothing. Do not commit, push or touch git. Temp files only in `/home/claude/work/<your id>/`. Edit only your own files.
- Finish with one line per building: id, footprint against the original, the two national signs, anything unsure.
