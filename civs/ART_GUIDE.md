# Age of Nukes art guide for custom civilizations

[Start a civ](START_HERE.md) · [Find a role](ROLES.md) · [File format](README.md)

**Match the world first.** A banana launcher can belong beside a modern tank when the tracks meet the ground, the weapon turns around its mount, the shadows agree and both vehicles carry the same team marking. Preserve that common visual language across historical and imaginary factions.

## Judge the shape at game zoom

Use these two approved [building references](../vehicle-models/building-standard/README.md) for camera, materials, detail and light. Study the crane, sawtooth roof, exhausts and open bay on the factory. A lumber mill should have its own equally legible job.

| Lumber mill | Tank factory |
|---|---|
| ![Lumber mill under the game's sun](../vehicle-models/building-standard/reference/lumber-mill_game.jpg) | ![Tank factory, showing the shadow falling to screen left](../vehicle-models/building-standard/reference/tank-factory_game.jpg) |

### Same role, three themes

These are existing source PNGs for the **tank factory**, before the game adds its ground shadow. Compare the large bay, industrial roof, small props and team accents. For a new design, give the tank factory a tracked hull or assembly jig that separates it from a vehicle garage. The function should read even when the sign is too small to see.

| North Pole | Silverback Empire | Wild West |
|---|---|---|
| ![Toy factory with striped stacks](north-pole/buildings/toy_factory.png) | ![Workshop with a giant wrench](silverback-empire/buildings/workshop.png) | ![Western workshop with a tracked vehicle](wild-west/buildings/workshop.png) |

## Buildings

| Keep consistent | Practical setup |
|---|---|
| Camera | Orthographic, 45° around and 30° above the ground. In Blender use XYZ rotation (60°, 0°, 45°), aiming through the lot center. Parallel edges stay parallel. A square lot reads as a 2:1 diamond. |
| Sun | Light from **screen right**, shadows falling left, low fill. Keep contact shading under eaves and inside bays. Export with transparent surroundings. The game casts the exterior ground shadow. |
| Ground | Put the front corner on the lot. No floating plinth, parking block or tile-sized lawn. Keep neighboring paths and entrances clear. Compare door heights against a worker. |
| Detail | Start with a recognizable roofline and one large working feature. Add paneled walls, seams, roof edges, vents and small service doors. Use a few material shades and darker joints. Check where those details disappear at game zoom. |
| Team color | Use saturated blue on narrow segmented bands on the main mass and a high feature. Leave most walls and roofs in local materials. Keep decorative blues muted. Check a second team color in game. |
| Export | One transparent PNG per design in `buildings/`. Aim for at least 512 px wide. Keep edges clean against dark and light terrain. Keep the source camera and light fixed across the set. |

**Fit the lot explicitly** when a roof overhangs it, a tower is very tall or only part of the ground is occupied. The default guesses from the outermost visible pixels. In `buildings: { mill: { file: 'foundry', lot: [0.90, 0.50, 0.70] } }` the numbers are the lot width divided by image width, then its center X and Y divided by the matching image dimensions, measured from the upper left. For a 1000 × 800 picture with a 900 px lot centered at (500, 560), those example numbers are exact. Mark the four ground corners in your working scene and remove the guides on export. Reuse a lot setting only when framing is identical.

**Check all six states.** Built-in buildings have individually designed stages. The [custom stage generator](../tools/stages.mjs) derives three construction stages and two ruins from the finished PNG. Inspect the stage strip for chopped towers, floating signs, lingering occupants and smoke in a foundation. Keep movable props and painted action out of the source if they look wrong in ruins. [Built-in stage reference](../vehicle-models/building-standard/reference/stages.jpg).

### A reusable building brief

> Render one original [role] for [civilization]. It occupies [size] tiles square. Its recognizable outline comes from [roof and working feature]. Use [materials] and [signature detail]. Match the reference Age of Nukes factory and lumber mill for scale, camera, shading and detail density. Orthographic 45° azimuth, 30° elevation, nearest lot corner toward the viewer. Sun from screen right, shaded left face, dark recesses. Thin blue team markings high and low. Show the whole building, transparent surroundings, clean edges, no exterior cast shadow, perspective convergence, captions, interface, people or moving vehicles. Keep [neighboring role] distinct through [different silhouette].

Use the original reference pictures when briefing a renderer. A plausible-looking image can still have the wrong projection. Check the diamond and its corners before accepting the asset.

## Vehicles, ships and aircraft

Study the [shared vehicle reference](../vehicle-models/reference-bradley.html) for panel breaks, sloped armor and trim. Use [Silverback tank](silverback-empire/models/silverback_tank.glb), [helicopter](silverback-empire/models/coconut_copter.glb) and [freight vehicle](silverback-empire/models/banana_cart.glb) for custom file structure.

- Supply a 3D GLB in `models/`. Use a recognizable outline and clear material boundaries. A few strong shapes survive movement better than dense fine noise. The [importer](../tools/glb.mjs) reads triangle meshes, material colors, vertex colors and embedded PNG/JPEG textures. It does not play authored animation clips.
- In the exported file, +X is forward and +Y is up. Use `facing` to correct orientation. Center the hull, put wheels or track bottoms on the ground and set the ship waterline at Y = 0. Check that a tiny stray part has not lifted the vehicle.
- Start at default scale. The [baker](../tools/kit.mjs) fits the role. Aim for about 20,000 triangles or fewer per model and recheck fine parts after simplification. A larger source mesh alone will not make a heavier unit feel heavier. Give it wider tracks, thicker armor and a heavier turret.
- Name a dedicated material `team`. Keep a stripe visible from above and from the rear. Avoid fixed red or blue panels that can masquerade as team colors.

| Moving part | Authoring and inspection |
|---|---|
| Hull | Leave the chassis outside moving groups. Keep at least one body mesh. Rotate the turret and ensure the tracks stay still. |
| `turret`, `barrel`, `muzzle` | Put the pivot on the turret ring. Put a named empty at the bore exit. Check four headings and recoil. If omitted, the automatic tip estimate may choose a decorative spike. Custom ships currently bake weapon parts into the hull. |
| `rotor`, `rotor2`, `tail` | Both helicopter roles need a main rotor. Center each spinning part on its shaft and check clearance. |
| `gear` | Check parked and airborne silhouettes. Make the fuselage readable even with gear hidden. |
| `freight` | Required for the trade truck and container vessel. Keep the cab, wheels of the tractor and ship hull visible when the load disappears. |

### A reusable model brief

> Build one original [role ID] for [civilization] as a game-ready GLB using [materials and signature detail]. Match [nearest built-in role] in length, ground contact, panel scale and camera readability. Preserve [recognition cue] at all headings. Use +X forward and +Y up in the export. Keep the body separate from [named moving parts], put each pivot on its physical joint and put a muzzle marker at [exit]. Assign a dedicated team material to [visible surfaces]. Inspect from the game angle, side and above, then verify the baked model while moving and firing. Return the GLB, its exact role mapping and any remaining visual issues.

For a vehicle family, keep one editable hull source. Export independent files for each visible role. For example, a tank can carry a turret and long main gun, a recovery vehicle can carry a folded crane and tow gear, and an air-defense variant can carry paired high-angle guns. Reuse the wheel assemblies, armor panel spacing and team stripe across all three.

## People

Use [the figure options](README.md#people) to dress the existing animated soldiers and workers. Pick shared colors in `everyone`, then vary helmets, equipment and packs by job. Preserve a visible `'team'` accent after each override. Attach novel features to the correct joint using `extra`. Inspect a run, aim, fall and carry pose before repeating a new body shape. Check that hats clear weapons, feet meet the ground and tools reach the resource.

## What a green check can miss

| Symptom | First thing to inspect |
|---|---|
| A building appears rotated, stretched or floating | Overlay the lot corners, check elevation and measure `lot` before changing the scale. |
| Parts unexpectedly change team color | Inspect blue paint and the [sprite shader](../sprite.gdshader). Reserve saturated blue for team markings. The PNG path also reserves alpha 254 for fixed blue paint. Check after resizing. |
| A shot comes from the hull | Inspect the exported node names, hierarchy, pivot and muzzle in the GLB, then check the baked result while firing. |
| A new model appears as standard equipment | Check filename case, role ID, explicit mappings, supported slots, selected civ, pack version and cached preview. |
| Two buildings look identical in a rush | Change the roofline or working equipment first. Keep materials and the faction emblem. More labels or a different player color will not solve it. |

The [file checker](../tools/civ.mjs) accepts some images smaller than the art target and cannot judge lighting, readability or clipping. The final test is [a side-by-side play check](START_HERE.md#4-review-what-a-player-actually-sees).
