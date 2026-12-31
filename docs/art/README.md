# Dec 30 art

In-engine pictures of the models added on Dec 30, 2026.

| Picture | Source |
|---|---|
| ![Prophet and Invoker](dec30-characters.jpg) | `vehicle-models/special/vehicles/10-prophet.js`, `11-invoker.js` |
| ![Horses, cows, wolves and dens](dec30-wildlife.jpg) | `tools/wildlife.mjs` |
| ![Fortress](dec30-fortress.jpg) | `vehicle-models/building-standard/buildings/fort.js` |
| ![Oil seep, full to dry](dec30-oil.jpg) | `vehicle-models/building-standard/buildings/oilfield.js`, `nature.gd` |

Leaders who only have a portrait share six field figures by type of dress
(`vehicle-models/special/vehicles/12-` to `17-commander-*.js`). They are not
likenesses. `visuals.gd commander()` picks one.

Preview without baking: `node tools/figure_preview.mjs special 10 out.png`.
