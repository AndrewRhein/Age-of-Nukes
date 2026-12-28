# Making a civilization that fits Age of Nukes

Start here when a player asks for a new civilization. A player should be able to tell **who owns it, what it does and how dangerous it is** at normal zoom. Keep the theme wild if you like. Make the role unmistakable.

[Art references and settings](ART_GUIDE.md) · [Role checklist](ROLES.md) · [File format and commands](README.md) · [Starter](_template/civ.mjs)

## Paste this into a new chat

> Open AndrewRhein/Age-of-Nukes on the custom-civs branch. Read civs/START_HERE.md, use the pictures in civs/ART_GUIDE.md and check the current roles in civs/ROLES.md. Create an original civilization called **[name]** themed around **[idea]**. Its strength is **[strength]** and its weakness is **[weakness]**. Use the existing game systems. Start with a playable folder, then compare a house, HQ, tank factory, rifleman, tank and fighter with the house style. Show me the actual game art at play size, list shared or unfinished roles and say what you tested. Keep it local unless I ask to share it.

A theme alone is enough. Infer sensible details, explain the important choices and follow the requested scope. For a single asset, jump straight to its row in [ROLES.md](ROLES.md) and its [art instructions](ART_GUIDE.md).

## 1. Start in the right place

Use a dedicated clean checkout of `custom-civs`. The tools load source modules during checks, so review unfamiliar submissions before running them. If one is already available, check its branch and local edits first. For a fresh start with [Node.js](https://nodejs.org/) 22.15+ and Git:

```sh
git clone --branch custom-civs --single-branch https://github.com/AndrewRhein/Age-of-Nukes.git
cd Age-of-Nukes
git status --short --branch
node tools/civ.mjs ids
node tools/civ.mjs new "Harbor Guild"
```

Replace the example name and its key `harbor-guild` throughout. For an existing civ, open its folder and skip `new`. Keep the name within 18 characters. Start the key with a letter. Use the key printed by the tool.

Work inside `civs/<key>/`. Reuse the [starter](_template/civ.mjs), [file guide](README.md) and existing gameplay IDs. The engine owns movement, combat, research, collision, shadows and animations. Flag unsupported art slots or mechanics separately. Preserve other creators’ work.

**If you only have GitHub file access**, you can still read these guides, prepare the folder, inspect models and review artwork. Use a separate review branch for work the user wants saved to GitHub. Report any unrun checks. A direct edit on `custom-civs` can publish to every player.

## 2. Decide once, reuse throughout

Record these choices in the chat or in an optional `civs/<key>/DESIGN.md`. Keep working files and large references outside the published assets. This example shows how to carry one idea through several roles.

| Decision | Harbor Guild example |
|---|---|
| Recognizable from across the map | Stacked breakwaters, angular copper roofs and riveted hulls |
| Materials and colors | Weathered slate, warm copper, pale timber, dark rubber. Thin team bands on the roof edge and mast |
| Shared design detail | Riveted corner braces on buildings and vehicles, brass fasteners on uniforms |
| Different jobs | Tank factory has tracks and a broad loading bay. Shipyard has a slipway and overhead gantry |
| Tactical tradeoff | More steel from trade, slower heavy armor. Check the actual bonus scope in the menu |
| Fallbacks | Shared runway and silo. Shared aircraft until their replacements read clearly |

Give the civ a name, flag, strengths and one clear counter. Keep the shared costs unless a price change serves the design. Use an existing special unit when appropriate. For the example, these fields go **inside** the starter’s default export, replacing its corresponding fields:

```js
title: 'Masters of the Tide',
perks: { trade: 10 },
bonuses: [{ who: 'heavyTank', speed: -10 }],
names: { mill: 'Track Foundry', tank: 'Breakwater', rifle: 'Deck Guard' },
soldiers: {
  everyone: { hat: 'cap', shirt: '#505859', trousers: '#393735', scarf: 'team' },
  medic: { hat: 'helmet', pack: '#ece4c9' }
},
workers: { everyone: { apron: '#7c5234', hatBand: 'team', hat: 'straw' } },
```

The trade perk also affects market sales. Confirm the generated description in the nation panel. The checker’s strength score is a rough warning. Compare an opening economy, a representative fight and a counterattack against a built-in nation before describing balance as tested.

## 3. Get one small set right first

1. **Playable draft.** Fill in `civ.mjs` as data, without imports. Start with shared equipment. Check the flag, tooltip, names, soldiers and workers. Use `borrow` deliberately for missing art.
2. **Visual sample.** Build `home`, `hq`, `mill`, `rifle`, `tank` and `fighter`. This covers three lot sizes, people, moving weapons and aircraft. Compare with the [reference pictures](ART_GUIDE.md). Fix camera, lighting, scale and team markings here before multiplying the work.
3. **Expand by family.** Reuse materials, garment settings, chassis and small props. Give different battlefield jobs distinct shapes. Finish frequent and easily confused roles first. Track [coverage](ROLES.md) as you go.
4. **Preview in batches.** After editing several related assets, run the first two commands below. The first build creates shared art. Keep the same checkout and cache for subsequent passes. Save the full game launch for a coherent set or a question only the running game can answer.

```sh
node tools/civ.mjs check harbor-guild
node tools/civ.mjs look harbor-guild
node tools/civ.mjs play
```

Open `civ-pages/harbor-guild.html` after `look`. Check the portraits and building stages yourself. The page is useful for spotting duplicated art and clipping. It shows the custom assets in isolation. For terrain, scale, motion and inherited equipment, `play` requires [Godot 4.8](https://godotengine.org/download/) and checks all civs. Choose **Single Player**, then the nation dropdown beside your name.

## 4. Review what a player actually sees

These are manual comparisons. The current tools do not automatically score visual fit.

- [ ] Compare with a built-in force at the same zoom and team color. Hide names. Can someone point to the anti-air unit, artillery, transport, heavy tank and repair unit within a second?
- [ ] Compare at least two player colors. Check red versus blue, then a light team on snow and a dark one on grass. Check a sandy map too. A fixed decoration should never impersonate another team.
- [ ] Place buildings along a road and beside one another. Look at the preview, foundation, intermediate stages, finished building and two ruin states. Check the front corner, shadow, doors, smoke and rubble.
- [ ] Watch a worker carry and deliver, a rifleman move and fire, a tank turn and shoot, a loaded and empty trade truck, a helicopter in flight and a ship at the waterline. Check only the roles affected for a small change.
- [ ] Try an actual opening and inspect names, flags, production buttons and bonuses. For multiplayer work use matching game versions and packs on both clients. Verify host, join, settings and start.
- [ ] Show the user a play-size comparison and a close-up of the biggest remaining concern. Distinguish rendered game art, concept work and anything you could not inspect.

## 5. Hand off or share

End with this short record so the next chat can pick up immediately:

```text
Civilization / key / branch / commit
Visual anchors and paths to the six sample assets
Custom roles / deliberate shared roles / temporary duplicates
Current blocker or next highest-impact asset
Checks actually run and where to see the previews
Publication state and pack filename if published
```

For review, keep the work local or use a separate branch as requested. When the user asks to **publish**, follow [Share it](README.md#share-it) from a clean dedicated checkout. The share command commits the civ folder, pulls and pushes the branch. Inspect staged work and local commits first. The update and share helpers restore generated files, and the CLI may normalize line endings in old checkouts.

After sharing, check [Publish custom civs](https://github.com/AndrewRhein/Age-of-Nukes/actions/workflows/civs.yml) and the [civs release](https://github.com/AndrewRhein/Age-of-Nukes/releases/tag/civs). Verify that `index.json` lists the new pack and that the corresponding ZIP is present. On a compatible installed game, wait at the main menu for the download and refresh, then check the nation list. A new Windows release is unnecessary for a pack that uses existing features.
