# Iranian units: builder brief

You make Iranian units for Age of Nukes, a real-time strategy game. The owner asked for Iranian versions of all units and buildings with the exact same feel and method as the US, Russia, France and Israel. Your unit must look as if the same artist made it on the same day as the current models named in your task, seen side by side at game distance.

`$R` = `/home/claude/age-of-nukes/vehicle-models`. The table of roles and starting files is `$R/iran/PLAN.md`.

## The standard: realistic, not a toy
- True proportions in metres from the real machine's published dimensions. Guns, missiles, antennas and wheels at real size. Thin things thin.
- Muted service paint, no bright accents. The viewer grades the paint and adds grime, rust, plating seams and dust by itself. Do not draw those.
- Team colour (`mats.team`) only as slim markings: one thin stripe along each side, plus one or two small panels that show from above. Never a row of chunky blue dashes, never big blue blocks.
- Small real detail instead of big simple parts: rails, hatches, handles, cables, tools, vents, straps, bolts in fused rows.
- **The owner asked for Iran to be "especially stereotypical".** Pick the most recognizable shape, paint and gear of the real machine and push them, so nobody could mistake it. Hardware and paint are pushed, people are not mocked: soldiers and workers are as serious as every other nation's.
- Iranian look, the same on every unit so the army reads as one force:
  - Army vehicles: desert camouflage of large soft patches, sand `'#b89c69'` for about 60%, red-brown `'#80583a'` for about 30%, a little olive `'#6c6a44'`. Use the `CAMO` technique of the French vehicles with these colours (`K.camo([...],{scale,seed,color:new THREE.Color(1,1,1)})`), small parts and running gear in plain `'#a88d5f'` or `'#77604a'`, canvas `'#7d6c48'`. It must be clearly yellower and browner than Israel's grey and France's green.
  - Combat jets: "Asia Minor" camouflage, tan `'#b8996b'`, brown `'#7b5839'`, dark green `'#4b563c'` in big wavy patches over pale grey undersides `'#b7bab8'`, black or tan nose. Helicopters: sand and brown, dark underside details. Transports and the radar jet: sand and brown above, pale grey below. Drones: plain pale grey, the Shahed-136 off-white `'#cfcabb'` or tan.
  - Naval ships: like `navies/vehicles/28-ir-jamaran.js`, which is the look to match: sand-grey hull and superstructure with weathering, **blue-green (turquoise) decks**, black boot-topping, pale domes, slanted missile tubes, many small guns.
  - Soldiers: like `vehicles/129-ir-manpads.js`, which is reused and must stand beside yours: tan desert camouflage with brown patches, dark olive webbing, tan boots, and a **black and white checked scarf** round the neck. Helmet with a tan cloth cover and goggles, or the soft cap where your task says. Team tape as that model has it.
  - Text, if any, in Persian, correctly spelled and joined, right to left. Better none than a wrong one: plain hull numbers in Persian digits (۱۲۳) are enough. To draw text use a canvas texture as the references do and check the letters are joined in the picture. No national flags or roundels, no crescents or religious signs or phrases, no slogans, no portraits, no unit emblems.
- Glass is `mats.glass` (dark). Tyres and tracks near-black brown with real tread.
- No flags, roundels, real unit insignia or political symbols. A plain hull number is fine.

## Files
- Output: `$R/iran/vehicles/<NN>-<id>.js`, the exact name in your task. One `registerVehicle({id, nation:'Iran', name, role, build(K){...}})` per file. Edit nothing else in the repository.
- API: read `makeHelpers` and `window.KIT` in `$R/russia/index.html`. +X is the front, +Y up, +Z the right side, metres, ground at y = 0.
- Read your task's quality references for technique (fused detail, lofted shapes, running gear). Copy helper functions freely. Do not copy a different machine's shape.
- Ships add `naval:true, draft:<metres>`: model the underwater hull too, simply.
- Merge repeated small parts with a `fuse()` helper as the references do. Aim for 700 to 2300 meshes and keep cylinders to 8 to 20 sides, so the game can bake it.

## The game needs these names
The game splits a model into moving parts by tags. Set them exactly:
- Turret: a group whose origin is the turret's turning axis, built with `T.userData.part='T'`. Gun: a group inside it with its origin at the trunnion, `GN.userData.part='GN'`. Everything that turns is inside `T`; the barrel is inside `GN`, pointing +X, level.
- Helicopter: main rotor (hub and blades, both rotors if coaxial) in a group at the mast, `userData.part='rotor'`. Tail rotor in a group at its hub, `userData.part='tail'`.
- `ir-f14` and `ir-f4` (and `ir-saeqeh`, `ir-su24`): the moving tailplanes are meshes named `stab`, mirrored left and right with the same triangle count (at least 60 triangles a side). Report the hinge line (x, y, distance from the centre) and the nozzle exit centres. A swing wing is modelled in one fixed position.
- Every aircraft that shoots: report the point where rounds leave (x, y, z in metres). Tag wheels, legs and gear doors with `userData.part='gear'`.
- `ir-meraj` radar: the turning panel is the group `T`. The Il-76's dish is a group with `userData.part='G'` as in russia/31-ru-a50.
- `ir-khordad`: the launcher rails and missiles are the group `T`, turning on the truck bed; no `GN`. Report the middle of the missile noses.
- `ir-toophan` and `ir-fajr5`: the box or tubes are the `GN` group and shots come from it. Report the middle of the tube mouths, measured from the GN hinge.
- Soldiers: keep every joint name of the file you start from, the body proportions and the object names it uses (`rifle`, `weapon`, `launcher`, `dressing`, `bomb`, `aidbag`, `tool`, `load` and so on). Report the distance from the weapon joint to the muzzle. Standing pose, never prone.
- Aircraft stand on lowered wheels touching y = 0. Everything below about a fifth of the height is hidden in flight, so keep weapons and pods above the wheels.
- Missile submarine hatches: groups named `hatch_1` ... with the origin on the hinge line at the outboard edge, lid closed.
- Freight: the truck's trailer in a group named `trailer`, the ship's containers in a group named `cargo`.

## Check
```
$R/russia/unit.sh $R/iran/vehicles/<NN>-<id>.js --out <your own temp dir> --dist .55
```
It writes `_hero _front _rear _top _low` PNGs and prints `{parts, floating, size, minY, errors}`. It takes about 3 seconds. Look at every picture with the Read tool. Run it on a reference model too and put both in one sheet: `python3 $R/russia/sheet.py out.png 2 700 a.png b.png`.

Done means: `floating` is `[]`, `errors` is `[]`, `minY` is about 0, size within 3% of the real machine, and after two full look-and-fix rounds (stop after three) you would not be able to tell from the sheet which one was made later. A fan should name the machine from the hero view.

## Working rules
- The machine has 4 cores shared by several builders: run one render at a time.
- Install nothing. Do not commit, push or touch git. Use your own temp folder, `/home/user/work/<your id>/`.
- Do not call any `mcp__hearthbot__` tool. If something needs the owner's decision, say so in your report.
- Finish with 5 lines at most per model: file, parts, size, floating, main features, anything invented or unsure.
