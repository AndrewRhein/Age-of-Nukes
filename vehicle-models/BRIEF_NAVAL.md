# Naval addendum (read BRIEF.md first — everything there still applies)

You are building a SHIP. Same viewer, same style (the Bradley reference), same hard rule: no floating parts.

## What's different for ships
- Registration: add `naval: true, draft: <metres>` to the object you pass to registerVehicle. The viewer draws a semi-transparent water surface at y = draft (the model is re-centred so its lowest point is y = 0). So: model the FULL hull including the underwater part (keel, bilge, rudders, propellers/shafts or water-jets, sonar dome); it shows faintly through the water. Use the real draft.
- Axes as before: +X = bow, +Y = up, +Z = starboard. Metres, real dimensions.
- Paint, typical Russian navy: hull above the waterline light/medium naval grey (around #7b8287 – #8a9095), a black boot-topping band at the waterline, red-brown antifouling below (#7a2e24 – #8a3a2c), decks darker grey or grey-green non-slip (#4d5552 – #5a605c), superstructure same grey as hull or slightly lighter. White hull pennant number on both sides of the bow (any 3-digit number). No real-world flags or political symbols.
- Team colour markings (required): a segmented team-colour band along both sides of the hull just below the deck edge (sheer line), plus a band on each side of the main superstructure / funnel / sail. Use `mats.team`.
- DETAIL: ships are huge, so the 13 meshes/m² rule can't apply literally. Your target is given below. Reach it the right way: procedural repetition of things that read at scale — railings on stanchions along every deck edge, portholes and windows in rows, watertight doors, hull plating seams, bollards and fairleads, life-raft canisters in racks, ladders, deck hatches, vents, antennas and masts with yards, radar arrays, gun mounts, missile cells/launchers, boats in davits, anchors in hawse pipes and anchor chains on deck, propellers with blades, etc. Build them in loops; that's expected.
- Performance: the viewer merges meshes by material automatically (render.py turns merging off so the floating check still works), so high counts are fine. Still: keep cylinders at low segment counts (6–12), no high-poly spheres.
- Floating check: railing posts must touch the deck, masts must reach the superstructure, radar arrays need pedestals, boats need davits, aircraft must sit on the deck with wheels touching it. `render.py` `floating` must be `[]`.
- Aircraft/helicopters (carrier, amphibious ship, frigate hangar if shown): build simple original low-poly aircraft of the real types named below, sitting on the deck (some with wings folded). They count as parts of the ship model and must touch the deck.
- Render views are the same five; for very long ships also look at the top view carefully for gaps. You may copy render.py to make closer views for your own review.
- render.py takes longer for big ships (maybe 1–2 minutes). That's normal.
