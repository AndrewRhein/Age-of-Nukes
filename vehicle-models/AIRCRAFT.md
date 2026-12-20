# Aircraft addendum to BRIEF.md (read BRIEF.md first, then this; where they differ, this wins)

## Paths in this environment
- Kit folder: `/home/user/kit` (BRIEF.md's `/home/claude/russia` means this folder).
- Viewer + helper kit: `/home/user/kit/index.html` (read its KIT and makeHelpers sections; do not edit it).
- Style reference: `/home/user/kit/reference-bradley.html` (for markings, detail density and finish; see style changes below).
- Your output: `/home/user/kit/vehicles/<file>.js`. Never open, list the contents of, or copy from any other file in `vehicles/` or `_original-ground-vehicles/`: each aircraft is built from scratch.
- Render + check: `node /home/user/tools/render.js <id>` (this replaces `python3 render.py <id>`, which needs a browser this machine cannot run; it uses the same kit code and the exact same floating-part check from index.html). It writes `/home/user/kit/renders/<id>_{hero,front,rear,top,low}.png` and prints `{parts, floating, size, minY, errors}`. Look at every PNG with the Read tool.

## Style changes from the owner (these override BRIEF.md)
- The owner dropped the "blocky, chamfered, flat-shaded" rule for aircraft. You may use smooth shading (pass `{flatShading:false}` to `paint()`, `camo()` or `M()`), curved geometry (LatheGeometry fuselages, smooth extruded profiles, custom BufferGeometry, tapered wings) wherever it suits the aircraft. Keep it clean and stylised, and keep the real aircraft's silhouette and real proportions (metres).
- Paint: a realistic scheme for that aircraft's own air force (e.g. US air-superiority greys, Russian blue/grey digital or two-tone, Chinese greys, European greys, helicopter greens/browns). `camo()` is fine for splinter/disruptive schemes. Canopies use `mats.glass` (or a similar tinted glass), with frames.
- No national insignia, roundels, flags or real unit markings (no real-world political symbols). Team colour does the marking job.

## Aircraft-specific rules
- Pose: parked on the ground, landing gear down. Every wheel touches y = 0 (minY must be 0 and the gear must reach the ground). Gear legs, struts, doors and wheels connect to the airframe. Helicopters stand on their wheels or skids with rotor blades attached to a hub on a mast that connects to the body. Drones stand on their gear.
- Orientation: +X is the nose, +Z is the aircraft's right (starboard) wing, +Y up.
- Markings (required): team-colour stripes using `mats.team`:
  - a segmented band along both sides of the fuselage (or tail boom for helicopters), following its curve, and
  - a band on each side of each vertical tail fin (or, for tailless flying wings, each side of the raised centre body/engine humps; for helicopters, each side of the engine housing or tail fin).
  - Optional extras: wingtip or wing-root team bands, a small team-colour number plate.
- Detail: target given in your task (13 parts per m² of length × wingspan, capped at 3000 for the big ones). Going over is fine. Put detail where it reads at RTS scale: panel blocks, intakes and their splitter plates, exhaust nozzles with petals, canopy frames, ejection seat tops, pitot tubes, antennas with bases, pylons with stores (missiles, bombs, tanks, pods) attached by pylons/launch rails, gear doors, landing lights, flaps/slats/control-surface strips, vortex generators, hinge fairings, static dischargers, refuelling probes, rotor hubs with swashplate links, blade cuffs, engine exhausts, sensor turrets, door handles, steps, wheel hubs, tyre treads. Do not pad with invisible or buried parts.
- No floating parts (BRIEF.md hard rule). Stores sit on pylons or rails that touch the wing/fuselage. Antennas sit on bases. Nothing hovers.
- Add `nation:'<Country name>'` to your registerVehicle object (e.g. `nation:'United States'`); the viewer shows it in the header.
- Do not use InstancedMesh, Points, Lines or Sprites (the check only counts Mesh). Keep the file self-contained, no network, no external images.

## Done means
- `floating` is `[]`, `errors` is `[]`, `minY` is 0, `parts` at or above your target, and you have looked at all 5 renders with your own eyes at least twice (after a fix, render again and look again) and see nothing detached, nothing floating, nothing badly intersecting, and a silhouette a fan would recognise.
