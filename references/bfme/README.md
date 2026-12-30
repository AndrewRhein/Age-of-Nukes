# Battle for Middle-earth visual references

Use these captures for design comparisons only. Keep them out of game builds. Open the PNGs directly for visual review. For movement and timing, play the recordings or sample adjacent frames.

## Power tree and building controls

The separate blue screenshot (`image(20261230-024740).webp`, 400 × 390) shows a dark circular panel with a cyan rim, five available points and twelve illustrated icons. Small cost badges sit under the icons. Follow the glowing arrows between tiers. The original screenshot is pending upload. The recording below shows a green variant.

| Cost | Icons from left to right in the blue reference |
| --- | --- |
| 5 | Land, eye, war cry |
| 10 | Riders, arrows, face, tower |
| 15 | Rocks, storm, creature |
| 25 | Fiery creature, firestorm |

**00:10** · Compare the lit paths with the dimmed choices and the point counter above the tree.

![Power selection panel at 10 seconds](power-menu.png)

**00:20 and 00:23** · Compare how the action buttons cluster around different buildings and where the tooltip appears.

![Production actions at 20 seconds](production.png)
![Building menu at 23 seconds](radial.png)

### Original recording · 30.17 seconds

Download [part 1](powers.001) and [part 2](powers.002) together, or use the local checkout. In this directory, run one command to restore the original MP4 without re-encoding.

Windows PowerShell

```powershell
cmd.exe /c "copy /b powers.001+powers.002 powers.mp4"
```

macOS or Linux

```sh
cat powers.001 powers.002 > powers.mp4
```

SHA-256 of powers.mp4 is `fcb02c4cf8d5e972fb3f73acc7f04e23dab6d0350cd64436569362b060c86aa3`.

## Squad movement and combat

[Download formations.mp4](formations.mp4) · 17.63 seconds

| 00:03 · Approach | 00:07 · Ranks converge |
| --- | --- |
| ![Groups approaching a structure](march.png) | ![Ranks meeting in a crowd](ranks.png) |
| **00:10 · Impact** | **00:13 · Close combat** |
| ![Impact flash at the building](impact.png) | ![Crowded melee with health bars](melee.png) |

Watch the spacing between ranks as the front units meet the target. Compare how much of the ground and individual silhouettes remain visible under the health bars.

[Earlier BFME2 screenshot](../BFME2.webp)

## Reinforcements and crowd reactions

[First half of the data](rally.001) · [Remaining data](rally.002) · 29.97 s. Use the same binary join as above with `rally` in place of `powers`. The original recording ends in 205859.

| 00:11 · Reinforcements | 00:17 · Scattered ranks | 00:23 · Blue light over the formation |
| --- | --- | --- |
| ![Approach](advance.png) | ![Units spread out](scatter.png) | ![Formation under a blue glow](rally.png) |

SHA-256 of rally.mp4 is `068624b8b5745f19c141b4021868b2f2cb02bfddbfed6ee2dd5a5c06041ef5e1`.

## Ability selection and lightning

[Download lightning.mp4](lightning.mp4) · 11.9 s · Original recording ending in 210126.

| 00:01 · Ability rail | 00:05.7 · Strike | 00:08 · Residual light |
| --- | --- | --- |
| ![Left-side abilities](abilities.png) | ![Lightning on the wall](lightning.png) | ![Fading purple light](afterglow.png) |

Watch at normal speed first, then step through the onset of the bolt and the much slower fade.
