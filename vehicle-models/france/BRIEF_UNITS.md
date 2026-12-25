# French units: builder brief

You make French units for Age of Nukes, a real-time strategy game. The owner asked for French versions of all units and buildings with the exact same feel and method as the US and Russia. Your unit must look as if the same artist made it on the same day as the current models named in your task, seen side by side at game distance.

`$R` = `/home/claude/age-of-nukes/vehicle-models`. The table of roles and starting files is `$R/france/PLAN.md`.

## The standard: realistic, not a toy
- True proportions in metres from the real machine's published dimensions. Guns, missiles, antennas and wheels at real size. Thin things thin.
- Muted service paint, no bright accents. The viewer grades the paint and adds grime, rust, plating seams and dust by itself. Do not draw those.
- Team colour (`mats.team`) only as slim markings: one thin stripe along each side, plus one or two small panels that show from above. Never a row of chunky blue dashes, never big blue blocks.
- Small real detail instead of big simple parts: rails, hatches, handles, cables, tools, vents, straps, bolts in fused rows.
- French look, the same on every unit so the army reads as one force:
  - Army vehicles and helicopters: `K.camo(['#525c3a','#5b4531','#2b2b25','#525c3a'],{scale:.9,seed:32,color:new THREE.Color(1,1,1)})` for body panels, plain `K.paint('#525c3a')` for small parts. The green is listed twice so it leads, and the white colour keeps the texture as bright as the plain paint. For thin leaning plates copy `slab()` from `02-fr-vbci.js`, because the kit's `frustum()` turns their faces inside out. Copy `drape()` from the end of `06-fr-leclerc.js` (or `wrapCamo()` from `01-fr-vbl.js`), which runs the pattern on from plate to plate.
  - Air force jets: two close blue-greys. Naval ships (hull and deck helpers, French weapons, radars and an NH90 are ready in `/home/user/work/u-ships/src/`: `fr.js`, `mk.py`, `go.sh`): light cool grey hull and superstructure, dark grey decks, black boot-topping.
  - Soldiers: olive, tan and brown fatigues, helmet with cover, tan or olive vest.
  - Text, if any, in French with correct accents. No national flags or roundels.
- Glass is `mats.glass` (dark). Tyres and tracks near-black brown with real tread.
- No flags, roundels, real unit insignia or political symbols. A plain hull number is fine.

## Files
- Output: `$R/france/vehicles/<NN>-<id>.js`, the exact name in your task. One `registerVehicle({id, nation:'France', name, role, build(K){...}})` per file. Edit nothing else in the repository.
- API: read `makeHelpers` and `window.KIT` in `$R/russia/index.html`. +X is the front, +Y up, +Z the right side, metres, ground at y = 0.
- Read your task's quality references for technique (fused detail, lofted shapes, running gear). Copy helper functions freely. Do not copy a different machine's shape.
- Ships add `naval:true, draft:<metres>`: model the underwater hull too, simply.
- Merge repeated small parts with a `fuse()` helper as the references do. Aim for 700 to 2300 meshes and keep cylinders to 8 to 20 sides, so the game can bake it.

## The game needs these names
The game splits a model into moving parts by tags. Set them exactly:
- Turret: a group whose origin is the turret's turning axis, built with `T.userData.part='T'`. Gun: a group inside it with its origin at the trunnion, `GN.userData.part='GN'`. Everything that turns is inside `T`; the barrel is inside `GN`, pointing +X, level.
- Helicopter: main rotor (hub and blades, both rotors if coaxial) in a group at the mast, `userData.part='rotor'`. Tail rotor in a group at its hub, `userData.part='tail'`.
- `fr-rafale` and `fr-mirage2000`: the moving surfaces are meshes named `stab`, mirrored left and right with the same triangle count (at least 60 triangles a side). On the Rafale they are the canards. On the Mirage they are the inner elevons on the wing's trailing edge. Report the hinge line (x, y, distance from the centre) and the nozzle exit centres.
- Every aircraft that shoots: report the point where rounds leave (x, y, z in metres). Tag wheels, legs and gear doors with `userData.part='gear'`.
- `fr-gm200` radar: the turning antenna is the group `T`. `fr-e3f`: the dome is a group with `userData.part='G'` on the turning axis.
- Soldiers: keep every joint name of the file you start from and the object names it uses (`rifle`, `weapon`, `launcher`, `dressing`, `bomb`, `aidbag`, `tool`, `load` and so on). Report the distance from the weapon joint to the muzzle. Standing pose, never prone.
- Aircraft stand on lowered wheels touching y = 0. Everything below about a fifth of the height is hidden in flight, so keep weapons and pods above the wheels.
- Missile submarine hatches: groups named `hatch_1` ... with the origin on the hinge line at the outboard edge, lid closed.
- Freight: the truck's trailer in a group named `trailer`, the ship's containers in a group named `cargo`.

## Check
```
$R/russia/unit.sh $R/france/vehicles/<NN>-<id>.js --out <your own temp dir> --dist .55
```
It writes `_hero _front _rear _top _low` PNGs and prints `{parts, floating, size, minY, errors}`. It takes about 3 seconds. Look at every picture with the Read tool. Run it on a reference model too and put both in one sheet: `python3 $R/russia/sheet.py out.png 2 700 a.png b.png`.

Done means: `floating` is `[]`, `errors` is `[]`, `minY` is about 0, size within 3% of the real machine, and after two full look-and-fix rounds (stop after three) you would not be able to tell from the sheet which one was made later. A fan should name the machine from the hero view.

## Working rules
- The machine has 4 cores shared by several builders: run one render at a time.
- Install nothing. Do not commit, push or touch git. Use your own temp folder, `/home/user/work/<your id>/`.
- Do not call any `mcp__hearthbot__` tool. If something needs the owner's decision, say so in your report.
- Finish with 5 lines at most per model: file, parts, size, floating, main features, anything invented or unsure.
