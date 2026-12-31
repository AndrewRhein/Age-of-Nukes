# British buildings: builder brief

Finished building only. Method, checks and working rules are in `$S/FINISHED_ONLY.md`, the look is in `$S/README.md`. `$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`.

- File `$S/uk/<id>.js`, registered id `gb-<id>`, name "British ...". Inside `build(H)`: `const C=GB(H)` (`$S/uk-kit.js`; read its header, above all the lessons).
- Start from `$S/buildings/<id>.js`: same lot, plan, masses, `dist`, `ty`, `seed`, named parts, `anim`. Then dress it as the table says.
- Copy the way of writing from the pilots: `hq.js` (state), `camp.js` (military brick), `mill.js` (industry), `home-colonial.js` (homes).
- It must not look French (pale lime stone, steep slate mansards all round, shutters), German (brown Fachwerk, red tile) or Russian.

## What reads as British at game distance
Every building gets at least two of these, a different pair from its neighbours. Strongest first.
1. **Great clock tower**: square, honey stone, ribbed, gilt dials, iron-and-gilt spire (`clocktower`). On `hq` only. Smaller plain clocks (`dial`) may appear elsewhere.
2. **Iron-and-glass vault with a radial fan end** (`trainshed`) for halls.
3. **Castle**: grey battlements, round towers, square keep with four corner turrets, portcullis gate (`drum keep curtain gatetowers`). Defence.
4. **Black-and-white Tudor timber** with twisted chimneys, under thatch or dark clay tile (`timber jetty twist thatch`). Straight black studs and herringbone, never brown, no big crosses.
5. **Red brick with white stone courses**, coped gables, slate with a red ridge, rows of clay pots (`wall 'red'`, `gablend`, `chim`).
6. **Perpendicular Gothic**: ribs, tall windows, pinnacles, eight-sided turrets (`perp oct pinnacle`). State and learning.
7. **Power-station box with four pale fluted chimneys** (`fluted`), **oast houses** with white cowls (`oast`), **gherkin**, **glass splinter** (`shard`).
8. **Georgian terrace**: white ground floor, sashes in even bays, coloured doors under fanlights, black railings (`sash fandoor railings`).
9. **High-Tech**: white frame standing off the wall, pipes and stair drums outside (`xframe ducts stairdrum mastroof`). **Post-war walkways** (`decks`).
10. Small, one at most per building, against a wall: red pillar box, red telephone kiosk, black sentry boxes, toothed station canopy (`valance`).

## Colours (use these, no others)
| Use | Colour |
|---|---|
| State, learning | `HONEY` stone, `LEAD` roofs, `GILTB` on tips and dials only |
| Military, industry, schools | `RED` brick with `PORT` white stone |
| Town, offices, workshops | `STOCK` yellow-brown brick |
| Defence | `CASTLE` grey rubble with `PORT[3]` trims |
| Country | `COTS` stone, `THATCH`, `COTSR` stone slates, `CLAY` tile |
| Modern | `BOARD` concrete, `PANELW` white metal, `GLASSC` glass |
| Slate roofs | `WELSH`, always with the red ridge |
| Iron, doors, machines | `IRONW` white, `IRONG` and `DGREEN` dark green, `DBLACK`, `DRED` |
| Bright red `PBOX` | pillar box and kiosk only |

Signs: white letters on black (`hsign` as it is), or `bg:C.SIGNGRN` on country and civil buildings. Military machines dark green and black. Blue is the team's colour: thin bands only, no blue doors.

**Not allowed:** Union or other flags, royal arms, crowns, crosses, churches or anything like one, poppies, portraits, real brands, roundels of the underground or the air force, lettering on pillar boxes and kiosks, street scenes.

## Plan
Kept masses are those of the US building. "Signs" are the two big ones. An empty word cell means no words.

| Building | British version | Signs | Word |
|---|---|---|---|
| `hq` | done (pilot): honey-stone Gothic ministry | clock tower, Gothic ribs and turrets | WAR OFFICE |
| `camp` | done (pilot): Victorian red-brick barracks | battlemented gatehouse, banded brick and gables | BARRACKS |
| `mill` | done (pilot): Victorian railway works | glass vaults with fans, square brick chimneys | TANK WORKS |
| `farm` | Hop farm: the grain bins become a row of oast houses with white cowls; the barn has black weatherboard (`C.boards` in `C.BLK`) on red brick and a clay-tile roof. Elevator leg stays, green | oast row, black barn with clay tile | |
| `lumber` | Saw mill: oak-framed saw hall in black-and-white timber under stone slates, saw line under a toothed canopy, sawdust silo brick with a cone | Tudor timber, Cotswold stone roof | SAWMILL |
| `mine` | Colliery: headframe with two big wheels in dark green iron beside a tall red-brick winding house with arched windows and slate gable; cabins as a short terrace of miners' brick rooms with pots | brick engine house, banded chimney | COLLIERY |
| `oil` | Same pumpjack, dark green and white; the control shelter is a stock-brick lodge with a slate roof and pots, tank battery behind black railings, small millstack as flare base | stock lodge with pots, green iron with railings | |
| `refinery` | Columns white with dark green rings, the fired heater becomes a brick box with two fluted chimneys (four if they fit), spheres on white frames, control house High-Tech with a stair drum | fluted chimneys on brick, white exoskeleton | REFINERY |
| `depot` | Victorian market hall: the storage hall is a glass vault with a fan over the dock front, truck docks between green iron columns under a toothed canopy; the high bay is a stock-brick dock warehouse with rows of arched windows and hoist doors | glass vault, stock warehouse | MARKET |
| `university` | Old college: honey `cots` stone quad with battlements and tall Gothic windows; the clock tower becomes a square gate tower with an eight-sided ogee cap and a small dial; the atrium a round library with a pale lead dome (`H.dome` in `C.LEAD`) | gate tower with ogee cap, lead dome | COLLEGE |
| `hospital` | Victorian pavilion hospital: ward block in red brick with white courses, open white balconies on each floor, two corner turrets with slate caps, helipad kept; emergency wing white and modern. Green plus on white as in the US one, no red cross | banded brick with turrets, white iron balconies | HOSPITAL |
| `academy` | Officers' college: long white-portico front, eight columns in Portland stone, stock-brick wings with sashes, clock in the attic (no pediment figures); lecture hall under a lead vault; rappelling tower as a grey drum tower with battlements | white portico on stock brick, castle tower | OFFICER SCHOOL |
| `garage` | Motor works of the 1930s: long white front with green metal windows and a stepped centre, `render` walls and red-brick ends; test ramp in concrete, control cab glass; two square brick stacks | long white moderne front with green windows, brick stacks | MOTOR WORKS |
| `works` | Royal-arsenal style gun foundry (no crest): stock-brick round-arched halls, pedimented gables with coping, tower as an eight-sided brick shot tower with a battlemented head | stock arcades with coped gables, shot tower | GUN FOUNDRY |
| `airport` | Airfield: hangar with a curved iron-and-glass front (fan in the header, mouth stays open and named parts stay), red-brick watch office with a white balcony round it as control tower, fire station with two arched doors | glass fan hangar, white balconied watch office | AIRFIELD |
| `heliport` | High-Tech helipad: white masts and ties over the hangar roof, pad on white tube trusses, service pipes and a stair drum on the control tower | mast roof, exoskeleton with pipes | HELIPAD |
| `port` | Royal-dockyard style yard (no crest): dock walls in pale stone blocks, plate shop as a long slip-shed with a row of glazed gables, stock pump house with a tall brick chimney, crane dark green | stock pump house with chimney, glazed slip gables | DOCKYARD |
| `shipyard` | Building hall as two glass vaults on brick arcades, hammerhead crane in dark green, outfitting block red brick mill with arched windows | giant glass vaults, mill front | SHIPYARD |
| `armory` | Tower keep: arsenal hall as a white-grey Norman keep, four turrets with lead caps, blast door inside a pointed gate; hoist tower a round castle tower; research block white High-Tech box on top | keep with capped turrets, portcullis gate | ARMOURY |
| `repair` | Engine shed: canopy as a green iron-and-glass roof with toothed edges, red-brick workshop behind with round windows in coped gables, test stack a square brick chimney | station canopy, brick gables | REPAIRS |
| `silo` | Launch complex in post-war board concrete; bunkers under grass, power hall a brick box with four short fluted chimneys, gatehouse with two grey drum towers; missile white with black bands. `east west missile` stay | fluted chimneys, castle gatehouse | |
| `guard` | Peel tower: square grey rubble tower, corbelled battlements, one corner turret with a slate cone; gun turret on the roof stays | battlemented tower, slate cone | |
| `bunker` | Pillbox: six-sided concrete box with deep slots, brick shutter marks, set in a turf bank with a low rubble wall; entrance between two brick piers | six-sided pillbox, rubble wall | |
| `atGun` | Same ring in castle rubble with merlons, magazine bunker as a brick casemate with a white stone arch (`T TG BG` stay) | merlon ring, red casemate arch | |
| `flak` | The concrete tower becomes a round coastal tower (squat, tapered, stock brick, white band), radar mast white lattice | round brick tower, white lattice | |
| `samSite` | Platform in board concrete, command shelter High-Tech white with pipes and a stair drum, radar mast on a red-brick base with coped gable; launchers dark green | white High-Tech shelter, brick radar house | |
| `coastal` | Victorian sea fort: curved front of pale granite blocks with a row of iron-shielded arched casemates, battlements, stair tower round; gun turret stays | granite casemate arches, round tower | |
| `lab` | Radio telescope station: dish on a white lattice wheel frame, drum as a stock-brick observatory; operations block post-war concrete with walkway decks | white wheel frame, concrete decks | |
| `fort` | Castle: square keep with four turrets in the middle carrying the main gun, curtain walls with four round towers, twin-tower gatehouse with portcullis | keep, round towers and gate | |
| `fieldRepair` | Curved corrugated huts (half-round, dark green, brick end walls with round window) in place of the container stacks, V roof on white High-Tech struts, crane yellow | half-round huts, white struts | |
| `reinforced` | Thick rubble wall with battlements, buttress and slits, pale coping, both straight and `-corner` | battlements, rubble | |
| `gate` | Twin round towers with a pointed arch and portcullis bars on the two sliding leaves; all four ids of the original | twin towers, portcullis | |
| `home-colonial` | done (pilot): Georgian house | white ground floor and portico with sashes, broad pot stacks | |
| `home-victorian` | Seaside Gothic villa: red brick, canted bays with slate caps, coped front gable with white bargeboards, corner turret with slate cone, iron and glass porch | bays and turret, banded red brick | |
| `home-spanish` | Seaside moderne house of the 1930s: white render, green pantile roof (`mat:'brown'` in green), curved corner windows with thin bars, arcade as a white loggia, tower a stair drum with a glass strip | curved white walls, green tile | |
| `home-modern` | Cedar, white and glass boxes on a stock-brick ground floor, white High-Tech frame carrying the cantilever, round stair drum | white frame, stock base | |
| `home-townhouses` | Three-house Georgian terrace: one stock, one white stucco, one red; doors black, red, green; one long railing; party-wall stacks with 8 pots | coloured fanlight doors, railings and pots | |
| `home-farmhouse` | Thatched Cotswold farmhouse: honey rubble walls, twin gables, deep thatch with a cut ridge, windpump stays, dry-stone garden wall | thatch, Cotswold stone | |
| `home-craftsman` | Tudor house: jettied black-and-white upper floor on red brick, clay tile, group of three twisted chimneys | Tudor timber, twisted chimneys | |
| `home-midcentury` | 1960s split-level estate house: board concrete and stock brick, big window bands, tile-hung panel in clay tiles (`mat` palette `CLAY`), butterfly roof kept, red-painted door, one square pot stack | clay tile-hanging, pots on a modern box | |
| `flats-prewar` | Mansion block: deep red brick with white stone bands and bays, shaped coped gables on top, white balconies, slate-capped turrets at the court corners | coped gables in rows, banded brick bays | |
| `flats-loft` | Tea warehouse: stock brick, black hoist doors in a column with iron walkways across the front, cast-iron columns below, square chimney with a flared cap | stock warehouse with hoist doors, square chimney | |
| `flats-terrace` | Stepped concrete estate: board-marked tiers with white upstands and planters, walkways and coloured doors, round stair drums | stepped decks, stair drums | |
| `flats-garden` | Garden suburb: cream render and red brick, steep clay roofs almost to the ground, black timbered gables, tall ribbed stacks; corner pavilion with a clay tent roof | sweeping clay roofs, timbered gables | |
| `flats-deco` | White moderne block: curved ribbon balconies, green window bars, pylon with vertical fins, thin red-brick base | curved white decks, brick base | MANSIONS |
| `flats-mission` | Almshouse court: low red-brick and honey-stone ranges, pointed gate arch, battlemented gate tower with ogee turret in place of the belfry, rows of tall single chimneys | gate tower, chimney rows | |
| `office-atrium` | High-Tech bank tower: steel cross frames, ducts and stair drums outside, atrium as a tall glass vault with a fan end | exposed pipes and drums, vaulted glass atrium | |
| `office-chicago` | Edwardian baroque corner block: Portland stone and red brick stripes, corner turret with a pale lead dome, sign over the arch | striped brick and Portland, lead-domed corner | |
| `office-corporate` | Tapering glass splinter on a low stone podium; own design, open tips | glass splinter, white edges | |
| `office-brutalist` | South-bank concrete: stacked deep terraces in board-marked concrete, fly towers with slots, stair drums, red railings on one deck only | layered concrete terraces, fly towers | |
| `office-tech` | Stacked bars in white tube trusses, one hung from two masts with ties; podium stock brick with arched windows (old dock shed) | mast and ties, old brick shed below | |
| `office-classical` | Bank in Portland stone: columned front and lead dome kept, office tower with sashes, corner stones, stacks with pots; clock with one gilt dial | Portland columns with lead dome, pot stacks | BANK |
| `office-drum` | Round bulging tower in a white diagonal lattice with dark spirals, plain stone ring at the foot | gherkin, spiral glass | |
| `office-courtyard` | Exchange: Gothic-revival office ring in red brick and white stone with pointed windows; court roof a glass vault; corner tower slim brick with a slate pyramid and small dial | red Gothic front, glass court vault | EXCHANGE |

Neighbours in the game's build menu to keep apart: `hq` honey, `camp` red, `academy` white and stock, `garage` white and green, `mill` red and glass, `works` stock, `armory` castle, `airport` glass and red, `heliport` white steel, `port` stock, `shipyard` glass and red.

## Sources of confusion
- A mast with crossbars on a pointed roof reads as a cross. Use plain whips or a dish there.
- `C.drum` is a castle tower, `H.drum` an oil barrel.
- "Royal" stays out of every sign, as do crests, "HM" and city names.
- A tower with a pointed cap over a gabled hall reads as a church. Give it a clock, battlements or a flat top.
