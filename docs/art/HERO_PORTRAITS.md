# Hero portrait shortcuts

The leader card is now next to the control-group and city-view hotkeys, just
above the left command panel. It keeps the existing hero hotkey, health,
leadership level and lifecycle status (ready, cooldown, aboard, training or
lost). Single-click selects the private locator without moving the camera;
double-click or the hero hotkey centers it.
A deployed local-test Prophet receives a separate adjacent portrait. No
portrait is shown for a rival or in spectator, modal, stress or ended play.

## Art

`art/hero_portraits.webp` is a compact original AI-generated portrait atlas
for the fictional game. Two contact sheets of neutral, realistically painted
head-and-shoulders portraits were generated with the built-in image generator,
then checked against the shipped leader roster, cropped and packed into a
768 × 480 WebP (8 columns, 96 × 96 pixels per cell). Cells 0–36 follow ascending
`heroModel` IDs 189–225, cell 37 is the fictional Prophet (226). The two
unused cells are blank. Unknown future models retain their existing model
portrait fallback; no external photos or web requests are required in-game.
