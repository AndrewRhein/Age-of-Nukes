# Technology tree

These are captures of the PC client with the new tree running over pc-152-1 art. Future chats with image and repository access can open the PNGs directly.

[![Nation overview](lobby.png)](lobby.png)
[![Lobby tank preview](armor.png)](armor.png)
[![In-match airfield preview](airport.png)](airport.png)

Open **Tech Tree** from setup or the network lobby, or press **F2** in a match. Browse by production building and era, use the branch buttons, wheel, middle drag or arrow keys, and search with **Ctrl+F**. Hover a card to see its path, price, stats and rotating model. Click to pin. Right-click unpins, then closes. In a match the current nation also shows live prerequisites, construction and research status. Pin a card to use **Locate building** when an owned site is available. Browsing a different nation does not change the match.

Both entry points use [guide.gd](../../guide.gd) and one [3D viewport](../../tech_turntable.gd). Units and structures with native meshes use their assembled parts. The [shared bake](../../tools/kit.mjs) saves an inspection pose for sprite roles. A national sprite skin can use its role's shared model. Older installations without that geometry show the portrait until updated.

Run `godot --headless --script tools/guide_ui_test.gd` for navigation, hovering, pinning and model switching. After `node tools/bake.mjs` and importing assets, run `godot --headless --script tools/tech_preview_test.gd` to check every visible unit and building against the packaged meshes.
