# Building standard

The look every building in Age of Nukes follows, approved by the owner on Dec 23, 2026. Read this before you design, build or restyle a building.

| Lumber mill (`lumber`) | Tank factory (`mill`) |
|---|---|
| ![Lumber mill](reference/lumber-mill_game.jpg) | ![Tank factory](reference/tank-factory_game.jpg) |
| ![Lumber mill close up](reference/lumber-mill_close.jpg) | ![Tank factory close up](reference/tank-factory_close.jpg) |

## The one idea

**Same rules, different buildings.** The owner's words: "I dont want every building to look like these buildings. I want every building to follow the same rules and styles as this building. A naval yard should have a completely different structure, but still fit perfectly into the same world as this lumberyard."

- **Shared by every building:** light, camera, materials, panel size, color range, level of detail, how team color is used.
- **Different for every building:** the outline, the layout, the roof, the main feature and the props. Do not reuse the mill's gable and canopy or the factory's saw-tooth roof as a starting shape.

Test: cover the name and look at the game view. You should know what the building does in one second. Then put it next to the two examples. It should look like the same artist made it on the same day.

## Rules

### 1. Shape comes from the job
1. Write down what the building does and the two or three things only it has. Those become the biggest shapes. A lumber mill has a saw line, logs and a sawdust silo. A tank factory has a tall door with a tank in it, a crane and glass halls.
2. Combine two to four main masses of clearly different height and form. Avoid a single box.
3. Break the skyline with one tall feature: crane, stack, silo, mast, tower.
4. Put the most telling feature on the **+X side** (screen right, in the sun) or above the roof. The +Z side is in shade.

### 2. Modern day, clean, realistic
- It looks built in the last 15 years and well kept. No rust patches, mismatched sheets, missing panels, cracks, timber posts, thatch, stone blocks or brick chimneys on industrial buildings.
- Real present-day parts: metal cladding, concrete panels, steel frames, ribbon windows, roller doors, solar panels, roof units, rails, lamps.
- Clean does not mean smooth. See rule 3.

### 3. No large flat surfaces
This matters most. The owner rejected a version with big smooth panels because they "reflect light weird and make it look fake."
- Cover every wall and roof with small overlapping pieces, each a slightly different shade of one color, with a thin dark gap between them. `skin()` does walls, `roof()` does slopes, `vault()` curves, `silo()` and `stack()` round shapes, `glaze()` windows.
- Sheets are about 1.2 to 1.5 m wide and 1.7 m tall. Concrete panels are about 2.3 by 1.5 m. Window panes are about 1 to 1.4 m.
- Shade variation stays within one color family. A mix of rust, tan and white sheets reads as rundown.
- Split solar panels, skylights and doors into small cells or slats too.

### 4. Light and camera
- Sun from screen right, hard near-black shadows falling left, low fill light. The kit sets this. Do not change it per building.
- Orthographic, 45 degrees around, 30 degrees down (2:1 tiles), drawn at a coarse pixel size so it reads as a pre-rendered sprite. Judge every building in this view first.

### 5. Color
| Use | Color |
|---|---|
| Walls | light cool grey metal (`CLAD`), warm grey concrete (`CONC`) |
| Roofs | mid blue-grey metal, dark grey flat roofs |
| Frames, trims | dark steel, with near-white edges, gutters and corner trims |
| Glass | muted teal, about one pane in ten lit warm |
| Safety and machines | yellow, plus black and yellow stripes at vehicle doors |
| Accents | small: red, blue, olive, brass, fresh wood |

One material may lead if the job calls for it, such as white panels for a hospital or pale stone for a capitol. Keep the same panel size, gaps and shade variation.

### 6. Team color
Always `m.team`, never a fixed blue. One thin segmented band around each main mass (`trim()`), plus a band on the tallest feature. Flags are optional. Never paint a whole wall or roof.

### 7. Detail
Detail is what makes a building feel big. Spend it on the building:
- roof edges: parapet or gutter, downpipes, rails, a ladder
- walls: corner trims, window frames and sills, lamps over doors, a staff door, a bay number or a simple picture sign
- roof: units, vents, ducts, skylights, solar
- the main feature: moving parts, cables, brackets, rollers, hooks

Keep doors, rails, ladders and stairs at human size, and repeat them on taller walls. Never scale the building up by stretching them.

### 8. Size and lot
- The game shrinks a model until its widest side fits its square lot, so anything sticking out makes the whole building smaller. The main structure covers most of the lot.
- Build tall: about 1.5 times a realistic height, by adding floors and height to walls, not by stretching.
- The building stands straight on the grass. No dirt yard, parking lot or paved plaza. A small slab in front of a vehicle door is fine.

### 9. Props
- Only things the building uses or makes, tight against its walls: logs and lumber, shells and drums, a tank rolling out.
- No people, parked cars, benches, bins or other scenery. See the scale rule in [BUILDINGS.md](../buildings-us/BUILDINGS.md).
- The two examples show the most props a building should have. The mill's three trees belong to that model. Do not add trees elsewhere.

### 10. Six states
Every standing building has a finished model plus five stages, each drawn on purpose, not sliced from the finished one:

![The six states](reference/stages.jpg)

| Function | Shows |
|---|---|
| `build1` | Foundation slab, first steel, materials on site. Up to about 15% of the height |
| `build2` | Full frame of every main mass, floors, scaffold, first panels. You can already tell which building it is |
| `build3` | Mostly closed in. Part of the wall, the roof and the main feature still missing. Scaffold on one side |
| `build` | Finished |
| `destroyed1` | Just hit: roof gone, walls ragged and burnt, main feature broken or toppled. Still recognizable |
| `destroyed2` | Low heap of rubble, no more than about a fifth of the height, with one or two recognizable remains, such as a bent crane boom |

- Same lot, same position and same main walls in every state, so nothing jumps when the picture changes. Keep shared dimensions in constants at the top of the file.
- Nothing may stick out past the finished building's widest side.
- The unfinished and broken parts follow the building's own shape. A dry dock is dug and lined with concrete. A tower rises floor by floor. A tank farm gets its tanks ring by ring.
- Construction stages carry one small team-color board (`siteboard()`). `destroyed1` may keep a scrap of team color. `destroyed2` has none.
- Kit parts: `steelframe`, `scaffold`, `siteboard`, `broken`, `rubble`, `scorch`, `skin` with the `BURNT` colors.
- No people or bodies in any state.

## Example: a naval yard

How the rules lead to a different building:

- **Job:** builds warships. Only it has a dry dock, a hull under construction and a giant gantry crane.
- **Masses:** a long sunken concrete dock with a grey hull in it, a yellow portal crane straddling the dock as the tallest feature, a narrow plate shop with a curved roof along one side.
- **Shared:** concrete panels in the dock walls, small sheets on the shop, thin team band on the crane beam and shop, warm lamps, yellow rails along the dock edge, black and yellow stripes at the shop door.
- **Not shared:** no gable hall, no saw-tooth roof, no silo.

## Build one

Copy [examples/starter.js](examples/starter.js) to `buildings/<game-id>.js` (ids are in [ROSTER.md](../../ROSTER.md)) and replace the shape. The starter is a plain box that shows the calls and all six states. Take the look from the lumber mill and tank factory, never from the starter.

`dist` sets the zoom, `ty` the height the camera looks at, `seed` the shade pattern. Units are metres. Everything in `H` is listed at the end of `helpers()` in [building-kit.js](building-kit.js).

Check it from this folder:

```sh
npm install --prefix ../tools
pip install playwright && playwright install chromium
python3 check.py buildings/<game-id>.js
```

It writes a picture of every state and angle to `renders/` and reports floating parts, errors, footprint and missing stages. To look around in 3D, run `python3 -m http.server` here and open `index.html?add=buildings/<game-id>.js`. When a building is finished, add its script tag to `index.html`.

Done means:
- [ ] `floating` is `[]`, `errors` is `[]`, `minY` is 0
- [ ] no stage is `MISSING` or has a `warning`
- [ ] recognizable in one second in `_game.png`, and still in `_build2.png` and `_destroyed1.png`
- [ ] different outline from every building already here
- [ ] no large flat face in `_close.png`
- [ ] nothing rusty, patched or broken
- [ ] team color only as thin bands
- [ ] compared side by side with `reference/`

## In the game

Use the shared US models in [buildings](buildings/) and the [Iranian set](iran/) as the quality references. Compare the [US tank factory](buildings/mill.js) and [its Iranian counterpart](iran/mill.js). Both should read as factories at game zoom, with grounded foundations, matching sun direction and distinctive silhouettes.

The game loads committed building sheets and uses live meshes for moving parts. [Bake and check the affected sheets](REBUILD.md#getting-them-into-the-game) when changing a building. Use the modern material set for new work.
