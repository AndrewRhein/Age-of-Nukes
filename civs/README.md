# Make your own civ

**Start with the [creator guide](START_HERE.md)** for a prompt you can paste into a new chat, a worked example and a playtest checklist. Use [art references](ART_GUIDE.md) to match the game and [role IDs](ROLES.md) to plan coverage. This page describes the file format.

A civ is one folder in here. Put it on this branch, `custom-civs`, and everyone gets it: GitHub draws the art, and the installed game fetches it the next time it starts. Three finished ones show what is possible: [silverback-empire](silverback-empire/civ.mjs), [wild-west](wild-west/civ.mjs) and [north-pole](north-pole/civ.mjs).

You can stop after any step. A name and two bonuses already make a playable civ; whatever you have not made looks like the shared models.

## Start

You need [Node.js 22.15 or newer](https://nodejs.org) and, to play, [Godot 4.8](https://godotengine.org/download). Unpack Godot into this project's folder or leave it in Downloads.

```sh
git clone -b custom-civs https://github.com/AndrewRhein/Age-of-Nukes.git
cd Age-of-Nukes
node tools/civ.mjs new "Pirates"
```

This makes `civs/pirates/`. Open `civ.mjs` in it with any text editor, change something, and then:

| Command | What it does |
|---|---|
| `node tools/civ.mjs check pirates` | Says in plain words what is wrong, and what you have not made yet |
| `node tools/civ.mjs look pirates` | Draws all of it and makes a web page with the pictures |
| `node tools/civ.mjs play` | Builds the game and starts it. Pick your civ in the nation list |
| `node tools/civ.mjs share pirates` | Puts your civ online for everyone |
| `node tools/civ.mjs update` | Gets everyone else's civs |
| `node tools/civ.mjs ids` | Lists every unit, building, group, hat and weapon |

The first `look` takes a few minutes and the first `play` about a quarter of an hour, because all the art is drawn once. After that only your changes are drawn again.

**With a coding assistant**, give it the [starter prompt](START_HERE.md#paste-this-into-a-new-chat). Describe the theme and any special requests in your own words.

## What goes in the folder

```
civs/pirates/
  civ.mjs         name, bonuses, unit names, how the people look
  flag.png        3:2, for example 300 x 200 (or colours in civ.mjs)
  models/         one .glb per vehicle:   tank.glb, boat.glb ...
  figures/        sculpted people, if you want them (optional)
  buildings/      one .png per building:  home.png, hq.png ...
```

A file named after a unit or building is used by itself. To use one file in several places, name it in `civ.mjs`.

## Bonuses

```js
bonuses:[
 {who:'infantry',speed:10,cost:-10},   // 10% faster and 10% cheaper
 {who:['tank','heavyTank'],health:8},
 {who:'planes',health:-10},            // a weakness, to keep it fair
],
perks:{income:5,oil:10},
specialUnits:['superTank'],            // special units that only some nations have
without:['silo'],                      // things your civ cannot build
```

- `who` is a group or any unit or building: everything, units, buildings, infantry, vehicles, tanks, artillery, antiair, planes, helicopters, drones, ships, submarines, defenses, factories.
- Numbers are percentages of cost, health, damage, speed, range, sight, blast, capacity, buildTime and reload. For cost, buildTime and reload, less is better.
- Perks are income, trade, oil, oilLasts, factorySpeed, moneyPerBuilding, peoplePerBuilding, copiedResearch (all numbers) and `sharedSight:true`.

`check` adds it all up and warns when a civ is much too strong. The text in the nation menu writes itself.

## People

Soldiers and workers are dressed from a description. No drawing needed. `everyone` is what all of them wear, and each soldier can differ:

```js
soldiers:{
 everyone:{hat:'tricorn',shirt:'#e5dcc4',trousers:'#3a2c22',boots:'#1d1713',scarf:'team'},
 mg:{hat:'headband',beard:'#7a2a12',beardLength:1.6,vest:'#5a3420',weapon:'gatling'},
 special:{coat:'#5a1614',hat:'tricorn',hatColor:'#1d1a18',moustache:'#1d1713'},
},
workers:{everyone:{hat:'headband'},farmer:{hat:'straw'}},
```

- Soldiers: rifle, mg, rocket, manpad, sniper, mortar, medic, engineer, scout, operator, special, flamer. Workers: builder, lumberjack, miner, farmer.
- Colours are written `'#rrggbb'`. **`'team'` is the player's colour. Give every soldier some of it**, or nobody can tell whose they are. `null` takes a piece off again.
- Colours to set: skin, hair, beard, moustache, glasses, shirt, sleeves, trousers, boots, gloves, belt, vest, coat, skirt, apron, collar, scarf, cape, pack, sash, badge, stripes, hatColor, hatBand, weaponColor.
- `hat`: cowboy, top, santa, elf, bowler, cap, helmet, horned, crown, hood, shako, wizard, straw, tricorn, fur, headband, feather, chef, antlers.
- `weapon`: lever, longrifle, gatling, blunderbuss, tube, bow, candy. Without it they keep the usual one.
- `longHair:true`, `belly:1`, `beardLength:1.5`, `height:.9` and `bulk:1.2` change the shape.
- `pegLeg:true` and `hook:true` swap the right leg for a wooden one and the left hand for a hook.
- `extra` adds simple shapes to a joint, for anything not listed: `extra:[{on:'head',shape:'cone',at:[0,.3,0],size:[.1,.3,.1],color:'#d9b04a'}]`. Joints are head, chest, spine, hips, leftHand, rightHand and weapon; shapes are box, ball, cylinder and cone; `at` is forward, up, right in metres.

### Sculpted people

If clothes are not enough, make the whole person in a 3D program and save it as `figures/<name>.glb`. The game still does the walking, aiming and falling, and draws the figure with ink outlines like a comic:

```js
soldiers:{rifle:{figure:'cantseeathingus',legs:.66,height:1.2}},
```

Every object in the file belongs to the joint it is named after (hips, spine, chest, head, and l_ and r_ for the arms and legs), with that joint at 0,0,0. An object called `weapon` is what the hands hold, `bag` is the medic's bag, and `tube` and `base` are the mortar. `legs` shortens the legs. A material whose name contains **team** takes the player's colour. [romans](romans/) does all sixteen people this way.

## Vehicles, ships and aircraft

Any 3D program that saves `.glb` works, for example [Blender](https://www.blender.org) or [Blockbench](https://www.blockbench.net). Models from an AI model maker work too.

- The front points along **+X**. If your model comes out sideways, set `facing:'z'`, `'-z'` or `'-x'` instead of turning it.
- Size does not matter; it is scaled to the unit it replaces. `size:1.2` makes it bigger.
- A material whose name contains **team** takes the player's colour.
- Name objects **turret** or **barrel** to make them aim, **rotor**, **rotor2** and **tail** to make them spin, **gear** for landing gear. An empty object named **muzzle** marks where shots come out; otherwise it is the front tip.
- Helicopters need a `rotor`. The trade truck and container vessel need an object named `freight`: the load that shows when they carry goods.
- Ships float with height 0 at the water line.
- Up to about 20,000 triangles keep their detail.
- `ink:true` keeps the paint clean and flat, without rust, rivets or grime, for models drawn with outlines: `tank:{file:'ramhut',ink:true}`.

```js
models:{
 tank:'warwagon',                          // models/warwagon.glb
 heavyTank:{file:'warwagon',size:1.15},
 boat:{file:'longboat',facing:'z',up:.1},  // turned, and raised a little
},
```

Not possible yet: the FPV drone, sea mine, missile submarine and dog keep the usual look.

## Buildings

One picture per building, seen from the game's angle:

- PNG with a **transparent** background, at least 512 pixels wide.
- A corner towards the viewer, seen from 30 degrees above, without perspective (in Blender: an orthographic camera, rotation 60°, 0°, 45°).
- Light from **screen right**, matching the [building standard](../vehicle-models/building-standard/README.md). Leave the exterior ground shadow to the game. It falls left.
- Strong blue becomes the player's colour. Prefer thin segmented bands, a high marker and small flags. Keep broad roofs and walls in the building’s materials.
- The widest part of the picture is fitted to the building's lot, and the lowest point to its front corner. If the building does not touch the edges of its lot, say where the lot is: `lot:[width,x,y]`, as shares of the picture.

Scaffolding, half-built stages, ruins, flames and shadows are made from your one picture.

`home-2.png`, `home-3.png` and so on give houses variety. Airfields, silos, walls, gates, roads, fields and the two gun emplacements keep the usual look.

## Another nation's look

```js
borrow:'Russia',                            // for everything you have not made
borrow:{everything:'Russia',jet:'France'},  // or per unit
```

## Share it

```sh
node tools/civ.mjs share pirates
```

Run this only when ready to publish. It checks the civ, commits its folder, pulls from `custom-civs` and pushes the branch. Use a dedicated checkout with no unrelated local commits or edits. Andrew has to add you to the repository on GitHub first. GitHub then draws it and puts it out for everyone, which you can follow under [Actions](https://github.com/AndrewRhein/Age-of-Nukes/actions/workflows/civs.yml). If something is wrong with a civ, that page says so in red and everyone keeps the civs they have.

If you would rather not use a terminal, make the folder on the GitHub website: switch to the `custom-civs` branch, open `civs`, and use **Add file**. The smallest civ is a single `civ.mjs`; copy the one in [_template](_template/civ.mjs).

**To play an installed pack**, open the PC launcher, wait at the main menu for “Getting new civs” to finish and the menu to refresh, then open **Single Player** and choose the nation beside your name. New civs follow the built-in nations. The benchmark locks nation selection.

**To play together, everyone needs the same civs.** The installed game sees to that by itself when it starts. If you play from source, run `update` and then `play` before a match. The room code only matches players whose civs are identical, so a mismatch shows up in the lobby and not halfway through a battle.

Use characters and designs of your own. This repository is public, so leave out film, game and comic characters.
