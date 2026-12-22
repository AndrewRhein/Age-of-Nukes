# Soldier addendum (read BRIEF.md first — everything there still applies)

You are building new infantry soldiers, one at a time, each in its own file, for the user's RTS.

## Base mesh (required)
Start each soldier from the approved base figure: `vehicles/71-us-marine.js` (US Marine rifleman). Copy it to your new file and then change it. This is the one case where copying is expected: the user wants every soldier to share this base body. Keep:
- The jointed skeleton (`rig()`: hips, spine, chest, neck, head, clavicles, arms, hands, fingers, legs) and `root.userData.skeleton = describe(...)` so the figures stay ready to animate. You may change joint angles and IK targets for new poses; don't remove joints.
- The body proportions, the BULK step and the shoulder taper (`shoulderK`): a man's torso widens at the shoulders.
- Team-colour armbands on both upper arms and the team band on the helmet/headwear (`mats.team`).

Change, so each soldier is clearly a different person and role:
- `id`, `name`, `role`, and the header comment.
- Nationality look: uniform camouflage colours and pattern (draw your OWN CanvasTexture pattern in the spirit of that country's issue camo — do not reproduce a trademarked pattern exactly), helmet or headwear type, body armour/plate carrier style, boots, pouches, backpack. Skin tone and face details can vary. No flags or political symbols; national identity comes from kit, colours and weapon.
- Weapon and its gear, modelled from scratch at real size (rocket launchers, missiles, machine guns, sniper rifles, drones, mortars, controllers, tripods, ammo boxes/belts).
- Pose that fits the role: e.g. launcher on the shoulder, kneeling behind a tripod MG, prone sniper, operator holding a drone controller. Use the existing IK helpers (`ik2`, rifle/hand frames) to put hands exactly on grips.

## Hard rules
- ARMS NEVER INSIDE THE BODY. Upper arms, elbows and forearms must stay outside the torso, vest and backpack in every view. Check front, back, top and side close-ups.
- No floating parts (BRIEF.md). The weapon is held in the hands or touches the body; tripods, bipods, baseplates and ground gear touch both the ground and the weapon; a drone held aloft must touch the hand; a slung or carried second item (spare rockets, ammo box) is strapped to the body or held. `render.py` `floating` must be `[]`, `errors` `[]`, and feet/knees/body on the ground at y=0.
- No body parts intersecting badly (hands through the weapon, legs through each other, head through the helmet).
- Detail: similar to the base marine (~500–650 meshes each), more if the weapon is big (tripod HMG, ATGM launcher).
- Add the script tag is already in index.html for your exact file names; don't edit index.html. Don't open other soldier files (72–91) — only the base 71.

## Process per soldier
1. Copy the base, rename, render once to confirm it loads under the new id.
2. Change uniform/kit/nationality, render.
3. Build the weapon and the pose, render; fix arm/body intersections.
4. Two review passes over the five renders plus your own close-ups (copy render.py and use `__view(az, el, __home().dist*0.5)`).
Then do the second soldier the same way. Finish with a short report for both: file, parts, size, floating, and 2 lines on what you made.
