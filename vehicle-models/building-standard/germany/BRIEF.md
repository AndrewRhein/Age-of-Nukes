# German buildings: builder brief

`$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`. Read `$S/README.md` (the look), `$S/FINISHED_ONLY.md` (the method: finished building only, prefix `de-`), this brief and the header of `$S/germany-kit.js` (`const C = DE(H)`). Look at the four pilots `$S/germany/{hq,camp,mill,home-colonial}.js`: they are the standard.

Germany must be told from the other nations in one second with the sign covered. France is cream stone, blue-grey slate mansards and zinc. Russia is ochre render, white trims and sheet metal. Germany is **steep red tiles, dark timber on cream, dark red brick, round cone towers, black steel and glass**.

## What reads as German at game distance
Every building gets at least two of these, a different pair from its neighbours in the table.
1. **Steep red beaver-tail roof** with one or two rows of small shed and eyebrow dormers, ends hipped or half-hipped (`seamroof` kind `walm`, `gauben`).
2. **Half-timbering (Fachwerk)**: dark oak posts, crosses and K-braces over cream, ochre or white infill, upper floor jettied on beam ends (`fachwerk`, `vorkragung`). The strongest home sign, also good for a cab, a gable or a gallery on other buildings.
3. **Show gable**: stepped in dark brick with cream blind arches (north, Hanse), curved with scrolls in pale stone (Renaissance town).
4. **Round castle tower** with corbels under a tall tiled or slate cone, battlements, red sandstone corners (state and defence).
5. **Zeche**: strict cubes of red brick in a black steel grid with long glass ribbons, tall round clinker stacks, the twin winding tower.
6. **Bauhaus**: white cube, ribbon windows, glass corner in thin black steel, name in vertical capitals, balconies with round ends.
7. **Alpine house**: broad low roof with a deep overhang, white walls, timber balcony full of red geraniums, green shutters.
8. **Yellow board, black capitals, black line** like a place-name sign. Plus yellow-black hazard bands at vehicle doors.
9. Small modern signs, never alone: solar panels in neat rows, green copper caps, slate-hung walls, slim fins in front of glass, larch cladding.

## Colours
| Use | Colour (kit) |
|---|---|
| Roofs | red `biber`, slate `schiefer`, anthracite `pfanne`, green copper `kupfer` on caps and single halls |
| Walls | cream `putz`, lime white `kalk`, clinker `KLINKER` with green glazed courses, bright brick `ZECHE` in steel grids, pale sandstone `quader`, grey `grau`, `beton` |
| Trims | red sandstone `SAND`, dark oak `EICHE`, black steel `STAHL`, white window sashes |
| Accents | fir green `TANNE` (doors, shutters), moss `MOOS` (shutters of vehicle doors), geranium red, sign yellow `GELB` |

One roof and at most two wall materials per building. No large turquoise (Iran), no slate mansards (France), no green sheet roofs or gold (Russia). Team colour is blue: no other blue, team bands thin.

Not allowed: flags, eagles, iron crosses, runes, any Nazi-era, imperial or party symbol, churches, crosses on roofs, portraits, slogans, real brands. No people, beer-garden scenes, maypoles, parked cars.

## Plan
Same masses, plan, main feature and named parts as `$S/buildings/<id>.js`. "R" = main roof: red, slate, dark, flat, copper. Sign words are checked German, capitals as written; no sign = none.

| Building | German version | R | Sign (meaning) |
|---|---|---|---|
| `hq` | **Pilot.** Schloss in cream render and red sandstone, curved gable with clock, round castle tower with timbered gallery and tall cone under the mast | red | KOMMANDO (command) |
| `camp` | **Pilot.** Brick garrison with stepped gables in echelon, brick watch tower with timbered cab | red | KASERNE (barracks) |
| `academy` | Cadet school: long pale sandstone front, two short round towers with slate cones beside a big arch, curved gable in the middle | slate | AKADEMIE (academy) |
| `garage` | Vehicle factory: white Bauhaus hall, ribbon windows, glass corner stair, saw-teeth with solar rows, vertical name | flat | FAHRZEUGBAU (vehicle building) |
| `mill` | **Pilot.** Works in brick and black steel grid, bay with many-sided gable and copper roof, clinker stacks, glass-corner workshop | copper | PANZERWERK (tank works) |
| `works` | Artillery factory: clinker halls with stepped crane-hall gable, buff brick gun hall with tall arched glass, one stack | dark | GESCHÜTZBAU (gun making) |
| `airport` | Airfield: hangar with larch cladding and black steel truss front, round tower in white render with glass cab and slim fins | flat | FLUGHAFEN (airport) |
| `heliport` | Pad with yellow edge, control house timbered on a stone ground floor with half-hipped roof | red | HELIPORT (heliport) |
| `port` | Naval yard: long Hanse brick store with three stepped gables to the water, portal crane in black and yellow, copper-capped pilot turret | red | HAFEN (harbour) |
| `shipyard` | Advanced yard: steel-grid brick hall with glass front, giant portal crane, slate-hung office | flat | WERFT (shipyard) |
| `armory` | Old arsenal: massive pale sandstone block, big round corner bastion with cone, small barred windows, curved gable | slate | ZEUGHAUS (arsenal) |
| `repair` | Repair depot: brick engine-shed look, two arched work bays, lantern roof, yellow gantry | dark | WERKSTATT (workshop) |
| `hospital` | White Bauhaus clinic: ribbon windows, round balcony ends, glass stair corner, solar rows, green copper canopy; white cross not allowed, use the word | flat | KLINIK (clinic) |
| `farm` | Barn: Lower-Saxon hall house, huge half-hipped red roof down to low timbered walls in red brick infill, big green barn door; silo in larch with slate cone | red | none |
| `lumber` | Black-Forest sawmill: dark shingled roof hanging low, timber gallery, larch boards, log carriage kept | dark | SÄGEWERK (sawmill) |
| `mine` | Twin winding tower in oxide red with turning sheaves over a cube of brick in a steel grid, glass ribbon | flat | ZECHE (colliery) |
| `oil` | Pump jack in black and yellow, small clinker valve house with stepped gable | red | none |
| `refinery` | Columns and tanks with yellow-black rails, brick-grid control house with glass corner, clinker stack | flat | RAFFINERIE (refinery) |
| `depot` | Market: Hanse warehouse, tall stepped front gable with blind arches and hoist beam, second lower gable, glass-roofed market hall beside it | red | MARKTHALLE (market hall) |
| `university` | Old university: red-sandstone Renaissance front with two curved gables, arcade, octagonal stair tower with copper cap | slate | UNIVERSITÄT (university) |
| `lab` | Radar station: white radome on a round tower of pale stone and slate, timbered crew house at its foot | slate | none |
| `silo` | Missile silo: concrete ring with yellow-black edge, sliding doors, launch house in brick grid; names `east` `west` `missile` kept | flat | RAKETEN (missiles) |
| `guard` | Town-gate tower: round rubble shaft, corbels, timbered cab, red cone | red | none |
| `bunker` | Low concrete casemate with rounded corners, slits, sandstone facing and a grass-green tiled skirt | flat | none |
| `atGun` | Ring of sandstone blocks and battlements, timber decking; gun names kept | flat | none |
| `flak` | Same family in clinker with cream caps, round ammunition turret with small slate cone; names kept | flat | none |
| `samSite` | Launcher in green-brown-black, control bunker in slate-hung concrete with solar rows and yellow-black bands | flat | none |
| `coastal` | North-Sea battery: clinker casemate with green glazed courses and stepped shoulders, small round light tower in brick and cream rings | flat | none |
| `fort` | Rhine castle: rubble curtain wall, four round towers of different height with slate cones, stepped-gable keep, battlements, bridge gate | slate | BURG (castle) |
| `fieldRepair` | Half-timbered smithy with open bay on braced posts, one yellow crane arm | red | none |
| `reinforced` | Thick rubble wall with roofed timber wall-walk (Rothenburg), round buttress turrets; straight and `-corner` | red | none |
| `gate` | Hanse gate: two round clinker towers with cones, stepped middle gable over the arch; `gate` `gate-open` `wall-gate` `wall-gate-open` | slate | none |
| `home-colonial` | **Pilot.** Half-timbered house with cross gable on posts, geraniums, stone kitchen | red | none |
| `home-victorian` | Gründerzeit villa: buff brick with red sandstone, round corner turret with slate cone, curved gable, glazed veranda | slate | none |
| `home-spanish` | Bavarian country house: white walls, low broad roof, balconies with geraniums, painted window surrounds, arcade in place of the arches | red | none |
| `home-modern` | Bauhaus villa: white cubes, ribbon windows, glass corner, roof terrace with ship's rail | flat | none |
| `home-townhouses` | Hanse row: four narrow gables, each other shape and colour (stepped brick, curved ochre, stepped white, straight timbered) | red | none |
| `home-farmhouse` | Black-Forest farm: enormous half-hipped dark roof, timber upper floor with gallery, white stone foot | dark | none |
| `home-craftsman` | Garden-suburb house 1910: slate-hung upper floor, cream render below, green shutters, eyebrow dormers | slate | none |
| `home-midcentury` | 1958 bungalow: grey render, big sliding glass, dark clinker chimney wall, low copper roof | copper | none |
| `flats-prewar` | Berlin Altbau: cream and ochre stucco front, bay windows (Erker) up to the attic, round corner with copper cap | dark | none |
| `flats-loft` | Converted warehouse (Hamburg Speicherstadt): clinker with green courses, hoist gables, copper roof bits, loggias in black steel | copper | none |
| `flats-terrace` | Terraced block 1972: pale concrete steps, larch parapets, planters | flat | none |
| `flats-garden` | Garden-city courtyard: coloured render (ochre, brick red, cream), red hips, white loggias | red | none |
| `flats-deco` | Hamburg brick expressionism: dark clinker in zigzag, pointed prow corner like a ship, set-back top floors, copper edge | flat | none |
| `flats-mission` | Post-war estate, well kept: grey render, stacked loggias with coloured parapets, low red hip, solar rows | red | none |
| `office-atrium` | Glass block with a planted atrium, slim bronze fins, white ribs | flat | none |
| `office-chicago` | 1920s clinker high-rise with vertical brick ribs, stepped top, copper cap | copper | KONTOR (trading house) |
| `office-corporate` | Black steel and bronze glass slab, brick-red service tower, vertical name | flat | none |
| `office-brutalist` | 1970s exposed concrete in board-marked bays, orange-red window boxes, round stair tower | flat | none |
| `office-tech` | Fagus style: buff brick piers, glass corners without posts, saw-tooth roof with solar | flat | TECHNIK (technology) |
| `office-classical` | Town hall: arcade in red sandstone, stepped centre gable with clock, timbered top floor, corner turrets with cones | red | RATHAUS (town hall) |
| `office-drum` | Round tower with ribbon windows and white bands, fins, solar crown | flat | none |
| `office-courtyard` | Office court: slate-hung wings round a glass-roofed court, larch entrance | slate | none |

Neighbours differ: check the row above and below yours (roof, wall, pair of signs) before you start, and choose the next best sign if two match.

## Check
As in `$S/FINISHED_ONLY.md`. Put the French and Russian versions of the same building beside yours: if the three could be mixed up with the sign covered, change the outline, not the colour.
