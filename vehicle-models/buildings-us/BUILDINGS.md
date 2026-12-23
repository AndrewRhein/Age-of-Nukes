# Buildings addendum to BRIEF.md (read BRIEF.md first, then this; where they differ, this wins)

> **New buildings (from the owner, Dec 23):** the look is now set by [../building-standard/README.md](../building-standard/README.md), with its own kit, examples and checker. Where the two differ, the standard wins. The rules below on filling the lot, height, scenery and walls still apply. This file otherwise describes how the existing models in this folder were made.

BRIEF.md was written for vehicles. Here you build ONE building for the RTS's economy roster, in a modern-day United States style.

## Paths in this environment
- Kit folder: `/home/user/bkit` (BRIEF.md's `/home/claude/russia` means this folder).
- Viewer + helper kit: `/home/user/bkit/index.html` (read its KIT and makeHelpers sections; do not edit it). The file format is the same: `registerVehicle({id, name, nation:'United States', role, build(K){...}})`.
- Style reference: `/home/user/bkit/reference-bradley.html` (for finish, detail density and how team-colour markings read; it is a vehicle, so take the finish, not the shapes).
- Your output: `/home/user/bkit/vehicles/<file>.js`. Never open, list or copy any other file in `/home/user/bkit/vehicles/` or in `/home/user/kit/`: each building is made from scratch.
- Render + check: `KITDIR=/home/user/bkit node /home/user/tools/render.js <id> /home/user/bkit/renders/<id>` (this replaces `python3 render.py <id>`; it uses the same kit code and the exact same floating-part check from index.html). It writes 5 PNGs `/home/user/bkit/renders/<id>_{hero,front,rear,top,low}.png` and prints `{parts, floating, size, minY, errors}`. Look at every PNG with the Read tool. Big buildings look small in those views, so also make close-ups with your own copy of the renderer in your own /tmp folder.

## Style (from the owner)
- Modern-day US: what you would see in an American town or county today. Real materials and colours: brick, vinyl or fibre-cement siding, tilt-up concrete, corrugated and standing-seam metal, asphalt shingles, membrane roofs with rooftop HVAC units, glass curtain walls, chain-link fences, asphalt parking with painted lines, concrete kerbs and sidewalks, utility poles, US-style signage blanks (no real brand names or logos).
- Smooth or flat shading are both fine; keep it clean and stylised, with real proportions in metres and a silhouette that reads instantly at RTS zoom.
- No flags, seals or other real-world political symbols. A flagpole may fly a plain team-colour banner instead.

## Building rules
- Footprint: the building sits on its own lot. Include a ground slab, pad or lot surface (driveway, parking, yard) as the base, with its underside at y = 0. Keep the whole lot within the size given in your task.
- Orientation: +X is the front (main entrance or street side), +Z is the right side, +Y up.
- Markings (required, team colour `mats.team`): a segmented band along both long sides of the main building (e.g. a fascia stripe, awning segments or panel bands), plus a band on each side of the main roof structure, tower, chimney, sign or tallest element. Optional extras: team-colour doors, a sign panel, a flag banner.
- Detail: the target in your task (13 parts per m² of lot footprint, capped at 3000). Going over is fine. Spend detail where it reads at RTS scale: windows with frames and sills, doors, gutters and downpipes, roof vents, HVAC units, chimneys, signage panels, lights, railings, stairs, loading docks, pipes, tanks, ladders, fences, bollards, vehicles parked on the lot, bins, benches, trees and shrubs, lamp posts, parking lines, kerbs. Do not pad with buried or invisible parts.
- No floating parts (BRIEF.md hard rule): everything sits on the ground or is attached through posts, brackets, pipes, poles or walls. Vehicles and props stand on the lot surface.
- Do not use InstancedMesh, Points, Lines or Sprites (the check only counts Mesh). No network, no external images.

## Done means
- `floating` is `[]`, `errors` is `[]`, `minY` is 0, `parts` at or above your target, and you have looked at all 5 renders and your close-ups at least twice (fix, re-render, look again), and see nothing detached, floating or badly intersecting, with a building an American would recognise at a glance.

## RTS scale rule (from the owner, Dec 21; overrides everything above where they differ)
This is an RTS. A building must be the building itself, instantly recognisable at RTS zoom, and it must FILL MOST OF ITS LOT. The owner's words: "When I say I want a tower, I just want a tower that will be immediately recognizable at RTS scale. You can expand the proportions as needed. ... The tower itself should fill the majority of that space. Not a tiny tower surrounded by a parking lot or tents or something. ... They are buildings, not scenes with little people and cars and stuff."
- Exaggerate proportions as needed so the main structure covers most of the lot (roughly 70% or more of the footprint, seen from above) and reads from far away. Chunky, bold shapes beat fine realism.
- NO scene dressing: no people, no cars, trucks or other vehicles, no tents, no parking lots, no benches, bins, trees, shrubs, picnic tables, crates scattered around, or other props standing on the ground away from the structure. The lot base is only a thin pad, plinth or ground slab right under the structure, with at most a narrow apron.
- Spend the detail ON the structure itself: wall panels, concrete seams and chamfers, sandbags built into the walls, firing slits, armour plates, hatches, doors, ladders, railings, rivets, bolts, lights, antennas, pipes, vents, gun or launcher detail, camouflage netting fixed to the structure, team-colour bands.
- The ground slab's underside is at y = 0 as before. Team-colour markings as before.

## Height rule (from the owner, Dec 21)
Buildings must stand out from the angled RTS camera. Make the main structure tall and bold: roughly 1.5 times a realistic height (towers about twice). Get the extra height by redesigning proportions, not by stretching everything: taller walls, extra storeys or courses, taller roofs, higher plinths and towers. Keep human-scale details (doors, ladders and rungs, stair steps, railings, sandbags, windows, guns) at their normal size, and repeat or extend them to fill the extra height (more rungs, longer stairs, another row of windows).

## Walls and gates (from the owner, Dec 21)
A wall has no inside or outside, so wall, corner and gate pieces must look the same (or nearly the same) from both faces: mirror the design front to back. No numbers or lettering stencilled on walls.

## Standalone copies of the first 35 buildings (from the owner, Dec 21)
The owner's words: "A barn should be the barn, maybe with a couple silos. Not a full scene." A standalone copy keeps the building's identity but drops the scene: the main building (plus at most one or two attached signature features, like silos on a barn or a stack on a refinery) fills most of the lot, tall and bold per the height rule, with no parking, vehicles, people, trees, fences around the lot or loose props.
