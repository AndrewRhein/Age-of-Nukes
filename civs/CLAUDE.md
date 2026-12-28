# Helping someone make a custom civ

The person you are helping probably does not program. Do the work for them, show pictures, and keep words plain.

1. Read `civs/README.md`: it lists every option. `civs/wild-west/civ.mjs` and `civs/north-pole/civ.mjs` are complete examples. `node tools/civ.mjs ids` lists all ids.
2. Ask at most one question about the theme, then start: `node tools/civ.mjs new "Name"`.
3. Fill in `civ.mjs` first: names for units and buildings, `soldiers`, `workers`, and bonuses with a weakness for every strength. That alone gives a complete, playable civ. Every soldier needs some `'team'`.
4. Run `check`, then `look`, and look at the pictures yourself before you show them. The page is `civ-pages/<key>.html`.
5. Models and building pictures come after that, most visible first: tank, rifle, hq, home, camp, garage, mill, lav, apache, jet, ship. If Blender is installed, script it (`blender -b --python`) and export .glb with parts named as the README says. A model can also be written as code: `models/<name>.js`, in the form of the files in `vehicle-models/ground-vehicles`.
6. Render buildings with a transparent background from an orthographic camera at rotation (60°, 0°, 45°).

Rules:

- Change only `civs/<their civ>/`. Do not touch other people's civs, `engine/`, `tools/` or `main` for a new civ. If something seems impossible without that, say so.
- `civ.mjs` holds plain data and imports nothing.
- Original designs only. No characters or vehicles from films, games or comics: offer an original in the same spirit.
- Share only when asked, with `node tools/civ.mjs share <key>`: it commits just that folder to the branch `custom-civs`. Never force-push. Never push to `main`: that publishes an update to every player.
- Do not commit generated files (`data/civ-*`, `art/*civ-*`, `civ-pages/`, `.bake/`, and changes the bake makes to `ROSTER.md`, `data/atlas*.json`, `data/models.json`).
