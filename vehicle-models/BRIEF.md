# Brief: low-poly RTS vehicle models (Russian modern military)

You are building ONE vehicle model for an RTS unit roster, as a JavaScript file loaded by a shared Three.js (r128) viewer.

## Files
- Viewer: `/home/claude/russia/index.html` — DO NOT edit it. Read its `KIT` and `makeHelpers` sections to learn the API.
- Style reference (the user's approved model): `/home/claude/russia/reference-bradley.html` (an M2 Bradley). Study it for STYLE ONLY: chamfered blocky parts, frustum-shaped sloped armour, segmented skirt panels with grooves and bolts, team-colour stripes, small details. Do NOT copy its code structure or parts list; build your vehicle from scratch around its own real shape.
- Your output: `/home/claude/russia/vehicles/<file>.js` (exact name given below). Do NOT open other files in `vehicles/` — every vehicle must be built independently so they don't look alike.
- Render + check: `python3 /home/claude/russia/render.py <id>` → writes `/home/claude/russia/renders/<id>_{hero,front,rear,top,low}.png` and prints JSON `{parts, floating, size, minY, errors}`. Look at the PNGs with the Read tool. Each run takes ~20–40 s (software rendering; other agents run at the same time).

## File format
```js
registerVehicle({ id:'<id>', name:'<Display name>', role:'<one short line: role/type>', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  // build into K.root (add() does this by default). Units ≈ metres, real proportions.
  // Axes: +X = FRONT, +Y = up, +Z = vehicle's RIGHT side. Ground y=0 (viewer re-centres automatically).
}});
```
Helpers (see index.html for exact code):
- `add(geo, mat, x,y,z, parent?)` → mesh (casts/receives shadow). Set `.rotation`, `.scale`, `.name` as needed.
- `box(w,h,d, bevel=0.04)` chamfered box · `cyl(rTop,rBot,h,segments)` · `group(x,y,z,parent?)`
- `extrude(pts[[x,y]...], depth, mat, z, parent?, bevel)` side profile extruded across Z
- `plate(pts[[x,z]...], y0, y1, mat, parent?, bevel)` plan outline extruded up Y
- `frustum(botPts[[x,z]], topPts[[x,z]], y0, y1, mat, parent?)` convex sloped solid (turrets, sloped hulls)
- Materials: `paint(hex)` body paint (grain + baked soft shading — use for all main painted surfaces), `camo([base, c1, c2], {scale, seed})` camo paint, `M(hex, opts)` plain matte. Ready-made `mats`: team (team colour — use for markings), steel, dark, rubber, track, pad, glass, lamp, red, brass, canvas, olive.
- Use any THREE geometry (TorusGeometry, LatheGeometry, custom BufferGeometry, CanvasTexture you draw yourself) when it helps. No external images.

## Style rules
- Same look as the Bradley: blocky, chamfered, flat-shaded, toy-like but faithful to the real vehicle's silhouette and features. Proportions from the real vehicle's dimensions.
- Paint: Russian vehicles — choose what fits this vehicle: standard Russian green (around #4d5a32 – #56603a), or a 3-tone camo (green / sand / black-brown) via `camo()`. Wheels/tracks dark; rubber tyres near black; steel bits dark grey.
- Markings (required, like the Bradley's): team-colour stripes using `mats.team` — a segmented band along both hull sides (on skirts/side panels) and a band on each side of the turret / main superstructure, following sloped faces. Optional small extras (a white or team-colour tactical number plate etc.). No real-world political symbols.
- DETAIL DENSITY scales with size: target ≈ 13 meshes per m² of footprint (length × width, hull only, excluding gun overhang). Your target is given below. Small vehicles can have fewer, big ones must have more. Use the detail on things that read at RTS scale: ERA blocks, hatches, periscopes, vision blocks, lights and guards, tow cables, tools, stowage boxes, jerrycans, grab handles, antennas with bases, exhausts, smoke dischargers, mudguards, wheel hubs, track links/pads, road wheels, return rollers, mirrors, radar/optics, hydraulic rams, cab windows, etc.

## HARD RULE: no floating parts
Every single mesh must physically touch or overlap another mesh, through a chain back to the main body: brackets, arms, mounts, pivots, pylons, straps. Antennas sit on bases, launch tubes sit in cradles that are bolted on, mirrors have arms, radars have masts/pedestals, wheels have hubs touching the hull or axles. Wheels and tracks touch the ground (y=0).
- `render.py` reports `floating`: it MUST be `[]` before you finish. (The check uses padded bounding boxes, so also verify visually in the renders, especially the top and low views, that nothing hangs in mid-air or has a visible gap.)
- `errors` must be `[]`.

## Process
1. Write the hull/chassis and running gear first, render, check proportions against the real vehicle.
2. Add turret / superstructure / mission equipment, render.
3. Add detail up to the target count, markings, render.
4. Review all 5 renders critically, fix anything that looks wrong, floating, intersecting badly, or unlike the real vehicle. Do at least two full review passes.
5. Finish with a short report: file name, final `parts` count vs target, `size`, `floating`, and 1–2 lines on the main features you modelled. Don't paste the code.
