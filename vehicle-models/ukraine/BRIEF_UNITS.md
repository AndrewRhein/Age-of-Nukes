# Ukraine and Russia, present day: builder brief

You make models for Age of Nukes, a real-time strategy game, for a modern-day Ukraine versus Russia scenario. Your model must look as if the same artist made it on the same day as the existing models named in your task, seen side by side at game distance.

`$R` = `/home/claude/age-of-nukes/vehicle-models`. All files and who starts from what: `$R/ukraine/PLAN.md`.

## Save effort: adapt, do not retype
Most models have a close relative in the repository. `cp` it to your file name, then change it with small scripted edits (`python3` replace, Edit tool). Write new geometry only for what is different. Never print whole model files: read with `sed -n`, `grep -n`, `cut -c1-200`. A file 20 to 50 KB long is normal.

## The standard: realistic, not a toy
- True proportions in metres from the real machine's published dimensions. Guns, missiles, antennas and wheels at real size. Thin things thin.
- Muted service paint. The viewer grades the paint and adds grime, seams and dust by itself. Do not draw those. Used in the field, but never a rusty wreck (unless the task is a wreck).
- Team colour (`mats.team`) only as slim markings: one thin stripe along each side, plus one or two small panels that show from above. Never big blocks.
- Small real detail instead of big simple parts: rails, hatches, handles, cables, tools, vents, straps, bolts in fused rows.
- Glass is `mats.glass`. Tyres and tracks near-black brown with real tread.
- This war's own look, where the task asks for it: welded slat or mesh cages over turrets, netting, rubber skirts, jammer antennas, added reactive blocks, sandbags, camouflage nets, mine rollers.
- **No** flags, roundels, trident, eagle, Z/V/O marks, real unit badges, slogans, political symbols or real brands. A plain hull number is fine. No real people. No blood or bodies. Both sides are serious professionals, drawn with the same care.

### Ukrainian look, the same on every unit
- Soviet-heritage vehicles and trucks: three-tone soft camouflage of mid green `'#56603c'` (listed twice), tan `'#8a7a52'`, near-black green `'#2d3226'`, through `K.camo([...],{scale:.9,seed:<n>,color:new THREE.Color(1,1,1)})`. Small parts plain `'#56603c'`.
- Western vehicles keep the donor's paint: German and British plain bronze green or three-tone NATO, American desert sand `'#b09a70'` with green net patches, and so on.
- Jets: pale grey and blue-grey angular **pixel** camouflage (`'#9aa5ad' '#7c8a95' '#b9c0c3' '#5e6b77'`). Helicopters: green, tan and dark green with pale underside.
- Ships: light cool grey, dark grey decks, black boot-topping. Sea drones: matt dark grey.
- Soldiers: grey-green, tan and brown small-pixel fatigues, Western-cut helmet with cover and ear defenders, plate carrier in olive or coyote, knee pads, tourniquets.
### Russian look
- Match `$R/ground-vehicles/01` to `17` and `$R/russia/vehicles`: plain service green or green, sand and black. Jets: two-tone blue-grey or dark grey-green above. Soldiers: small-pattern green digital fatigues, as `russia/vehicles/61-ru-rifle.js`.

## Files
- Exactly the file names in your task, one `registerVehicle({id, nation, name, role, build(K){...}})` per file. `id` is the file name without number and `.js`. `nation` is `'Ukraine'`, `'Russia'` or `'Shared'`. `role` is one plain sentence a player can read. Edit nothing else in the repository.
- API: `makeHelpers` and `window.KIT` in `$R/russia/index.html` (from line 210). +X is the front, +Y up, +Z the right side, metres, ground at y = 0.
- Ships add `naval:true, draft:<metres>` and a simple underwater hull.
- Merge repeated small parts with a `fuse()` helper as the references do. Aim for 500 to 2000 meshes (small drones and munitions 60 to 400), cylinders with 8 to 20 sides.
- `frustum()` can turn thin leaning plates inside out: copy `slab()` from `france/vehicles/02-fr-vbci.js` for those.

## Names the game needs
- Turret or launcher that turns: a group on its turning axis, `T.userData.part='T'`. Gun or elevating tubes: a group inside it at the hinge, `GN.userData.part='GN'`, pointing +X, level (launchers travel-ready or slightly raised).
- Helicopter main rotor group at the mast `userData.part='rotor'`, tail rotor group `userData.part='tail'`. Multicopter drones: each propeller in a group `userData.part='rotor'`. Propeller aircraft: each propeller in a group named `prop`.
- Fighters: all-moving tailplanes are meshes named `stab`, mirrored left and right with the same triangle count.
- Aircraft stand on lowered wheels touching y = 0, wheels, legs and doors tagged `userData.part='gear'`. Small drones without wheels rest on their belly, legs or a small launch rail.
- Turning radar: group `T`, or `userData.part='G'` for an aircraft dish.
- Soldiers and heroes: start from the file named in the task, keep every joint name and object name it uses (`rifle`, `weapon`, `launcher`, `dressing`, `bomb`, `tool`, `controller`...). Standing or kneeling pose as the base. Arms never inside the body, hands exactly on the grips.
- Freight: trailer in a group named `trailer`, ship's load in a group named `cargo`.

## Check
```
/home/claude/work/bin/u.sh $R/<folder>/vehicles/<NN>-<id>.js --out /home/claude/work/<your name> --dist .55
```
Always use this script: it queues renders, because 2 cores are shared by dozens of builders. It writes `_hero _front _rear _top _low` PNGs (add `--views hero,top` for fewer) and prints `{parts, floating, size, minY, errors}`. Put pictures together with `python3 $R/russia/sheet.py out.png 3 620 a.png b.png ...` and look at ONE sheet per round with the Read tool, not single pictures.

Done means: `floating` `[]`, `errors` `[]`, `minY` about 0, size within 3% of the real machine, a fan names the machine from the hero view, and one or two look-and-fix rounds done (stop after three).

## Working rules
- Install nothing. No git commands that change anything, no commits. Do not use connectors or spawn agents. At most two web searches, only when a dimension or shape is truly unknown.
- Finish each model completely before starting the next, so that finished files are always usable.
- End with one line per model: file, parts, size, anything invented or unsure. Nothing more.
