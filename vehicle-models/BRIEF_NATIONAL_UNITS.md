# National units: builder brief

Andrew, Dec 31, 2026: "give them 3-5 custom unique units. They should in some way reflect real world specialties. Build the 3d models, give them unique use cases, and put them into the game."

You build the models. The rules are in `engine/national_units.mjs`. `$R` = `/home/claude/age-of-nukes/vehicle-models`.

Read `$R/iran/BRIEF_UNITS.md` first: its standard, API, tag names, checks and working rules all hold (except its Iranian paint). For a nation with its own `BRIEF_UNITS.md` (russia, france, israel, iran) use that nation's paint section. China and Japan: match the paint of the files in their `vehicles/` folder. US, Germany, UK: see your task.

## What matters most
- **Different at a glance.** A unique unit must be told from the nation's ordinary units at game zoom (a truck is about 60 pixels long). Push its one telling feature: the raised missile, the laser ball, the bulldozer blade.
- Realistic like the existing models, never a toy. True published dimensions within 3%. Muted service paint. Team colour (`mats.team`) only as slim stripes plus one or two small panels visible from above.
- It must look as if the same artist made it on the same day as the reference models you compare with.
- No flags, roundels, unit badges, religious or political signs, slogans or brands. Plain numbers are fine.

## Tags by kind (set `userData.part` exactly)
- **Land vehicle with a turning weapon:** group `T` with its origin on the turning axis, group `GN` inside it with its origin at the elevation hinge. Barrel, tube, rail or laser points +X and level. Everything that turns is inside `T`. Never use the name `B`.
- **Land vehicle without a weapon, or one that fires from the hull:** no `T` unless the task asks for a turning radar or jammer head, then `T` on its axis.
- **Plane:** wheels, legs and gear doors tagged `gear`, standing at y = 0. Everything lower than a fifth of the height is hidden in flight, so keep weapons above. One fixed wing position. No `stab` meshes unless asked.
- **Helicopter or propeller aircraft:** propellers may be modelled as still, thin blades with a faint disc.
- **Ship:** `naval:true, draft:<m>` on the registration, simple underwater hull, no moving parts.
- **Soldier:** start from the named file, keep every joint and object name, standing pose.

## Check
```
$R/russia/unit.sh $R/<folder>/<file>.js --out /home/claude/work/<your id>/ --dist .55
python3 $R/russia/sheet.py out.png 2 700 a.png b.png
```
700 to 2300 parts, fused small detail, cylinders of 8 to 20 sides. `floating` `[]`, `errors` `[]`, `minY` about 0. Two look-and-fix rounds, compared side by side with one existing model of the same nation and kind.

The machine has 2 cores shared by several builders: one render at a time, never in the background. Install nothing, do not touch git, edit only your own files.

## Report (at most 6 lines per model)
File, parts, size, floating. The point where shots leave in metres (from the `GN` hinge if there is a `GN`, else from the model origin). For planes also the nozzle or propeller centres. Anything invented or unsure.
