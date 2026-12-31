# Age of Nukes

A desktop real-time strategy game built with Godot and Node.js. To play the portable Windows build, extract the whole archive and open **Age of Nukes.exe** beside the PCK and engine folder.

## Start here

| I want to… | Where to look |
| --- | --- |
| Set up a match or learn the controls | [Play guide](docs/play.md), [economy and research](docs/economy.md), [computer players](docs/computer-players.md) |
| Check which rules apply | [Standard Solo](docs/local-playtest-rules.md), [hosted Standard rooms](docs/shared-ordinary-rules.md), [scenario builder](docs/scenarios/README.md) |
| Find a unit, building or national difference | [Generated roster](ROSTER.md), [shared definitions](engine/roster.mjs), [national rules](engine/doctrine.mjs) |
| Choose artwork or build a civilization | [Model assignments and art sources](docs/models.md), [custom civ guide](civs/START_HERE.md) |
| Pick up development work | [Playtest backlog](TODO.md), [open PRs](https://github.com/AndrewRhein/Age-of-Nukes/pulls), [checks](docs/checks.md), [topic index](docs/README.md) |

**For contributors and coding assistants** — Check the current branch, open work and [backlog](TODO.md) first. An unchecked item may already be implemented. Verify shipment through the private launcher before marking it complete. [Vision](VISION.md) records design proposals. Use the source and tests to confirm current behavior.

**Art standard** — Use Iran and the United States as the visual benchmarks. Start with the [building standard](vehicle-models/building-standard/README.md) and compare the [Iranian](vehicle-models/building-standard/iran/) and [shared US](vehicle-models/building-standard/buildings/) versions at game zoom. Preserve contributor sources, stable model IDs and shared gameplay rules. The [model inventory](data/models.json) includes gallery artwork with no current match assignment.

## Run from source

Use Godot 4.8 and Node.js 22 or newer. The offline model baker uses the pinned Three.js and pngjs packages. The packaged game needs neither. On Windows place a copy of the Windows Node runtime at `engine/node.exe` before running from the editor. On Linux make node available on PATH. Run these commands from the repository root.

```sh
npm ci --prefix vehicle-models/tools --ignore-scripts --no-audit --no-fund
node tools/bake.mjs
godot --headless --import
godot
```

The bake generates the untracked mesh binary and image sheets, data/atlas.json, data/models.json and ROSTER.md. Building sprites in art/buildings/ come from vehicle-models/building-standard/bake/bake.cjs and are committed; see vehicle-models/building-standard/REBUILD.md. Repeat the bake after changes to definitions or models. Commit the updated catalog and roster alongside source changes.

Finished art is kept in `.bake/` and reused while everything behind it is the same: a unit (the shared set or one nation) bakes again only when a model, picture, script or unit number that it used has changed. `tools/bake_cache.mjs` records what that is, so there is no list to keep up to date. `BAKE_FRESH=1 node tools/bake.mjs` bakes everything.

## Custom civs

**Creating one with another chat?** Start with the [copyable brief and workflow](civs/START_HERE.md), then use the [illustrated art guide](civs/ART_GUIDE.md) and [role checklist](civs/ROLES.md).

Anyone can add a civ of their own: one folder in [civs](civs/README.md) with a text file, and as much art as they like. They come after the built-in nations in every nation list. The `custom-civs` branch collects them. Built-in nations, their art and their numbers are the same with and without custom civs.

[engine/civs.mjs](engine/civs.mjs) reads the folders and turns each into a doctrine. [tools/bake_civ.mjs](tools/bake_civ.mjs) draws their art into `data/civ-<key>.json` and [tools/civ_join.mjs](tools/civ_join.mjs) writes the list that [civs.gd](civs.gd) adds to the game. The installed game ships without them: at the main menu it compares its civs folder with the `civs` release, which [the workflow](.github/workflows/civs.yml) fills from the `custom-civs` branch, and downloads what is new. A civ file may hold only art and plain data (`harmless` in civs.gd). Players only meet in rooms when their civs are identical: the room protocol carries a fingerprint of them.

## PC updates

Every push to main runs [desktop.yml](.github/workflows/desktop.yml), which publishes the update when all checks pass. It carries finished art and imported pictures over from the last build. The checks are listed in `tools/desktop.sh`, one line each, and `tools/checks.mjs` runs them side by side. Register new build checks in `tools/desktop.sh`. To rebuild everything, run the workflow by hand on main with **Rebuild everything** ticked. A run on another branch tries the build without publishing. The log ends with a fingerprint of the pack's contents: the same fingerprint means the same files.

## Checks

See [local tests, the airfield size comparison and Windows packaging](docs/checks.md). Run commands from the repository root.
