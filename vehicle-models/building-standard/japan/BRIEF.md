# Japanese buildings: builder brief

Finished buildings only. `$S` = `/home/claude/age-of-nukes/vehicle-models/building-standard`. Read `$S/README.md`, `$S/FINISHED_ONLY.md`, then the header of `$S/japan-kit.js` (calls and lessons), then the pilot nearest to your building: `hq.js` (state), `camp.js` (defence, halls, flats), `mill.js` (industry), `home-colonial.js` (homes).

Write `$S/japan/<id>.js`, registering `jp-<id>`, with `const C=JP(H)`. Same lot, plan, masses, moving parts and named objects as `$S/buildings/<id>.js`. Do not edit the kit.

Japan has two faces and every base should show both: **old Japan** (castle, storehouse, timber, thatch) and **clean modern Japan** (white tile, frosted balconies, red and white steel, concrete). The plan says which leads.

## What reads as Japanese at game distance, strongest first
1. **Castle keep**: white tiers that shrink upwards, silver roofs, triangular and undulating gables, golden fish, on a leaning base of fitted granite. State and defence only. `tenshu`, `ishigaki`
2. **Red and white lattice tower**, red and white stacks. `redmast`, `rwstack`
3. **Silver tile roof**: straight planes, white-lined thick ridge, round end tiles. Never swept up at the corners. `tileroof`
4. **Undulating gable** over an entrance, dark wood with a gold line. `karahafu`
5. **Steep thatched roof** with paper windows in the gable. Farm country only. `gassho`
6. **Net wall**: black tile with a raised white diagonal net, on the lower third of a white storehouse. `namako`, `kura`
7. **Charred black boards** beside white plaster; dark posts, vertical lattice windows, lit paper screens, veranda. `yaki`, `timber`, `koshi`, `shoji`, `engawa`
8. **Modern block**: small white, grey, brown or cream ceramic tile, long balconies with frosted rails and party screens, open steel stair, cream water tanks on stands, rows of white air conditioners. `balconies`, `exstair`, `watertank`, `acroof`
9. **Signs**: black characters on a white board, columns of blade signs, dark red shop curtain, cream lanterns. `hsign`, `vsign`, `signstack`, `roofsign`, `noren`, `chochin`
10. Small things that finish it: green ball net, utility pole, drink machines, clipped pine, bamboo. At most two of these per building; plants only on civil ones (and the HQ and barracks courtyards).

At least two of numbers 1 to 8 on every building, large, and not the same pair as the buildings above and below it in the table.

## Colours (all in the kit, use nothing else)
| Use | Colour |
|---|---|
| Roofs | silver `KAWARA`; black `KURO`; red-brown `SEKI` (homes and flats in the plan only); straw `THATCH` |
| Walls | white `PLASTER` and `PANEL`; charred `YAKI`; brown cedar `SUGI`; granite `ISHI`; concrete `CONCJ`; ceramic `TILEW` `TILEG` `TILEB` `TILEC` |
| Timber | dark brown `POST` |
| Accents, small | orange-red `ORANGE` on lattice and stacks only; dark red `AKA` and `OCHRE` on cloth, signs, shutters, thin lines; gold `GOLDJ` on fish and gable lines only |
| Team | the strip under the tiles or `H.trim`, once per mass. No other blue: curtains are dark red, ochre or cream, never indigo |

**Never:** torii, shrines, temples, pagodas (see lesson 3), rising sun, flags, crests, chrysanthemum, paulownia, real company names, red posts, gold on red, round red lanterns, strongly swept corners, cherry blossom clouds, armour or sword displays, people.

## Plan
"Roof / wall" is binding, so that neighbours differ. Signs: exact characters, all in `C.CHARS`; a dash means no sign.

| Building | Japanese version | Roof / wall | Sign |
|---|---|---|---|
| `hq` (pilot) | Castle keep over a white-tiled command block, red and white broadcast tower with a white operations floor, porch with undulating gable | silver / white tile with dark posts, granite | 司令部 headquarters |
| `farm` | Steep thatched barn in place of the monitor barn; the grain bins stay round, white with red-brown caps; elevator leg white | thatch / charred boards | 農場 farm |
| `lumber` | Saw hall with cedar walls and a wide low black gable roof, log ends in the open truss gable, silo clad in cedar staves with a black cap | black / brown cedar | 製材所 sawmill |
| `mine` | Headframe painted red and white like a mast, winder house as a white storehouse with net wall, cabins in charred boards | silver / net wall and plaster | 鉱山 mine |
| `oil` | Pumpjack kept, white with red lines; tank battery white with red and white flare; control hut in fair-faced concrete with a thin black tiled eave; ball net on one side | black / concrete | 石油 petroleum |
| `refinery` | Columns white and silver, flare mast as red and white lattice (`redmast`), white spheres with one dark red ring, control house in white panels with long windows and air conditioners | flat / white panel | 製油所 refinery |
| `depot` | Market hall: a row of three white storehouses joined under one roof line, high-bay store behind in black boards, ochre and dark red curtains over the docks, lanterns | silver / net wall and plaster, charred boards | 市場 market |
| `university` | Red-brown brick-tile lecture halls and library, clock tower with a small castle-like tiled hat (one roof, no fish), timber gate with a tiled roof at the quad, one pine | black / brown ceramic tile | 大学 university |
| `hospital` | Modern: white tile ward block with long frosted balconies, open stair, water tanks, big roof sign; helipad kept; plain green plus kept | flat / white tile | 病院 hospital (roof sign, green plus) |
| `camp` (pilot) | Long tiled dormitory over net wall, balcony wing, drill hall with great hipped gable roof, castle turret as watch tower | silver / plaster with dark posts | 兵舎 barracks |
| `academy` | Parade front as a great timber hall: wide undulating gable over the portico, hipped gable roof behind; classrooms in fair-faced concrete; rappelling tower concrete with red and white top | black / cedar and concrete | 士官学校 officer school |
| `garage` | Modern car plant: ribbed white siding, dark red line, bay doors with black frames; spiral ramp in white with frosted rail; paint shop with red and white stacks; control cab under one small silver roof | flat / white siding | 自動車工場 motor works |
| `mill` (pilot) | White saw-tooth halls with tiled backs over a net wall, assembly bay under a great hipped gable roof with an undulating gable over the tank door, charred-board workshop, red and white stacks | silver / white panel, net wall | 戦車工場 tank factory, 整備 maintenance |
| `works` | Boring hall vault in silver tile between white stepped ends; heat tower in charred boards with a tiled hat; shell shop as storehouse with net wall; howitzer kept in two-tone paint | silver / charred boards, net wall | 火砲工場 gun factory |
| `airport` | Hangar with white ribs and a wide undulating gable line over its mouth; terminal annex in white panel; tower: concrete shaft, white cab, red and white mast | silver curved / white panel | 空港 airport |
| `heliport` | Pad on concrete legs with a red and white edge; hangar as a low black hipped gable roof; control cab in charred boards with a paper-screen glow | black / charred boards | ヘリポート heliport (or a white H on the pad) |
| `port` | Dock walls in fitted granite; goliath crane red and white; plate shop with silver saw-tooth backs; pump house as a small two-tier turret without fish | silver / granite and plaster | 軍港 naval port |
| `shipyard` | Building hall in white panel with a dark red line and the word as a huge board; hammerhead crane red and white; outfitting block with balconies, tanks and air conditioners | flat / white panel | 造船所 shipyard |
| `armory` | Castle storehouse: hall on a granite base, white walls with net wall lower third, blast door as an iron-strapped castle gate under an undulating gable; hoist tower as a turret of two tiers | silver / granite, castle | 武器庫 armoury |
| `repair` | Open canopy on dark timber-coloured columns with a black hipped gable roof; workshop in charred boards with dark red shutters and a drink machine; stack red and white | black / charred boards | 整備工場 maintenance works |
| `silo` | Pad edge in granite; missile and doors unchanged in shape, missile white with one orange band; umbilical tower as red and white lattice; support blocks in fair-faced concrete, gatehouse as a tiled timber gate, dobei wall instead of fence | silver small roofs / concrete, granite | ミサイル missile |
| `guard` | Corner turret: granite skirt, tall white shaft with black boards and slits, one skirt roof, gun on a flat deck behind a low tiled parapet | silver / granite, castle | - |
| `bunker` | Low granite casemate (fitted stone) with a thick black tiled visor over the embrasure, bamboo and turf on the mound | black / granite | - |
| `atGun` | Ring wall of fitted granite with a white slit-windowed parapet and tiled coping, gap for the gun; crew block as a storehouse | silver coping / castle | - |
| `flak` | Concrete tower with form-tie holes, dark red line, red and white radar mast; foot buildings in charred boards with black tiled eaves; stair kept | black / concrete, charred boards | - |
| `samSite` | Platform faced in fitted granite, white launchers with grey-green canisters, radar on a red and white lattice mast, command shelter as a low white castle gallery | silver / granite, castle | - |
| `coastal` | Casemate faced in fitted granite, white parapet with slits, rangefinder tower as a two-tier turret with one fish-less roof, magazine door iron-strapped | black / granite, castle | - |
| `lab` | Dish kept, white; drum in white ceramic tile with a dark red ring; operations block with ribbon windows and tanks; both guyed masts as red and white lattice | flat / white and grey tile | レーダー radar |
| `fort` | A full Japanese castle: fitted granite curtain walls with white loopholed walls and tiled copings, four corner turrets for the bastions, gatehouse as a bridge gate with a long gallery over iron doors, five-tier keep with gold fish as the citadel | silver / granite, castle | 要塞 fortress |
| `fieldRepair` | Containers in white and dark red, butterfly roof lined in white with a thin tiled edge, columns dark; one stack as a timber workshop with an ochre curtain; pole and transformer | flat with black tiled edge / white panel, cedar | 修理 repair |
| `reinforced` (and `-corner`) | Granite wall of fitted stones, leaning, with a white loopholed parapet and a tiled coping; lamp mast kept, dark. Ends flush, both faces the same | silver coping / granite, castle | - |
| `gate` (all four ids) | Castle gate: two granite piers with white guard rooms, a tiled gallery roof across with one undulating gable and fish; leaves dark timber with iron straps, moving as before | silver / granite, castle | - |
| `home-colonial` (pilot) | Merchant house with veranda, three small gables, smoke vents, white storehouse wing | silver / plaster with dark posts | 千代田屋 shop name (curtain) |
| `home-victorian` | Old hot-spring inn: three storeys, turret with a pyramid roof of black tiles, wraparound glazed verandas with lit paper screens on two floors, undulating porch | black / brown cedar | 旅館 inn |
| `home-spanish` | Courtyard house: tiled plaster garden wall with timber gate, veranda in place of the arcade, small pond with pine, bell tower becomes a white storehouse tower with net wall | silver / net wall and plaster | - |
| `home-modern` | Architect's house: fair-faced concrete boxes with form-tie holes, one big opening with timber lattice, stair tower in charred boards, bamboo in a slot court | flat / concrete, charred boards | - |
| `home-townhouses` | Row of three narrow town houses, each different: lattice front with curtain, white plaster with low upper windows, black boards; raised fire gables between them in place of the party walls | black, silver, red-brown / one wall each | そば noodles, 茶 tea (curtains) |
| `home-farmhouse` | Steep thatched farmhouse with four rows of paper windows in the gable, tiled lean-to kitchen; in place of the wind pump a slim timber fire-watch tower with a ladder and a small tiled hat, same height | thatch / brown cedar | - |
| `home-craftsman` | Wide low country house under one red-brown roof, deep eaves, long veranda, smoke vent on the ridge instead of the chimney, stone garden wall, one pine | red-brown / plaster with dark posts | - |
| `home-midcentury` | 1960s house: white render, butterfly roof kept thin and dark with a tiled lower eave, cream breeze blocks, cream water heater, utility pole | flat, silver eave / white tile, cedar | - |
| `flats-prewar` | 1920s concrete apartment block round its court: cream tile, round porthole stairs, timber windows, black tiled skirt eave, shop fronts with curtains at the foot | black skirt / cream tile | 薬 medicine, 酒 sake (blades) |
| `flats-loft` | Sake brewery turned flats: long black-board storehouses with white upper walls and silver roofs, square white stack with the word down it | silver / charred boards, plaster | 酒蔵 sake brewery (down the stack) |
| `flats-terrace` | Stepped white block, frosted rails on every step, clipped green on the terraces, stair core in grey tile with tanks on top | flat / white and grey tile | - |
| `flats-garden` | 1960s housing estate: long white slabs with big block numbers on the end walls, long concrete balconies with bedding, open stairs, round water tower as the centre feature | flat / white tile, concrete | 5 and 6 (block numbers, size 3 or more) |
| `flats-deco` | 1930s Tokyo corner house: brown tile, rounded corner with ribbon windows, thin white bands, vertical blade signs, small red and white mast | flat / brown tile | 喫茶 tea room, 映画 cinema (blades) |
| `flats-mission` | Two-storey timber lodging houses round a garden court with pond and pine, verandas on both floors, tiled gate; bell tower becomes a white storehouse tower | red-brown / brown cedar, plaster | - |
| `office-atrium` | Two white-tiled slabs, glass atrium with dark timber-look fins, core in fair-faced concrete, mast red and white | flat / white tile, glass | 商事 trading company (vertical, on the core) |
| `office-chicago` | Brown-tiled 1920s newspaper building, corner turret with a black tiled hat, square windows with white frames, clock | black hat / brown tile | 新聞社 newspaper |
| `office-corporate` | Dark glass tower with thin white bands, crown as a frame with louvres and big roof sign, podium in granite with a wide undulating canopy | flat / glass, granite | 電機 electric company (roof sign) |
| `office-brutalist` | Metabolist block: concrete capsules with round windows plugged on the towers instead of the stepped floors' plain front, same outline, red and white mast | flat / concrete | 放送局 broadcasting station |
| `office-tech` | White and frosted boxes, long floor-to-ceiling glass, columns of tenants' blade signs at the corner, green wall slats, ball net court on a roof | flat / white panel, glass | 電子 electronics |
| `office-classical` | State-style bank: granite base, white walls, great hipped gable tiled roof on the front hall with an undulating gable over the portico, tower behind in cream tile with a tiled hat | silver / granite, cream tile | 銀行 bank |
| `office-drum` | Round glass tower with fine white vertical fins, podium in charred-black panels with lit lattice windows and a curtain, tanks in the crown | flat / glass, dark panel | 保険 insurance |
| `office-courtyard` | Ring of grey-tiled offices with timber lattice in front of the glass, silver tiled skirt on the low wing, bamboo in the court, corner tower with a lantern of paper-white glass | silver skirt / grey tile, cedar lattice | 出版社 publisher |

Meaning in the table is for you; only the Japanese characters go on the building.

## Buildings not in the plan above but needing the same dress
`dock` 漁港 (fishing port, black boards), `power` 発電所 (power station, white panel, red and white stacks), `research` 研究所 (research institute, concrete and white tile), `droneBase` 無人機 (drone, granite and concrete), `lookout` (red and white lattice tower with a white cabin), `outpost` (small turret), `wall` (white plaster wall, tiled coping, granite foot), shops: `burger` 食堂 (diner), `bank` 銀行, `cinema` 映画館, `hotel` ホテル, `gas` 石油, `mall` 百貨店 (department store), `bowling` 温泉 (hot spring), `diner` ラーメン, `mainstreet` 本 花 茶 薬 (books, flowers, tea, medicine), `autodealer` 自動車 (cars).

## Check
```
$S/../russia/building.sh $S/japan/<id>.js --out /home/claude/work/<your id>/ --nostages 1
python3 $S/../russia/sheet.py out.png 4 620 us.png iran.png china.png yours.png
```
Done: `floating` `[]`, `errors` `[]`, `minY` 0, widest side within 3%, height within 15%. Beside the Chinese version nobody may mix them up, and beside the building above and below it in the plan it must look like a different building of the same country. One render at a time.
