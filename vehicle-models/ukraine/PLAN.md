# Ukraine versus Russia: file plan

Paths are relative to `vehicle-models/`. "Start from" names short paths: `russia/01-ru-tigr` means `russia/vehicles/01-ru-tigr.js`, `ground-vehicles/08` means that numbered file directly in that folder, `vehicles/NN`, `civilians/NN`, `navies/NN`, `projectiles/NN`, `japan/NN`, `special/NN` the numbered file in that folder (`<folder>/vehicles/` where it exists). "(facts)" means old blocky style: use it for shape facts only. "own work" still takes helpers (`fuse`, `slab`, wheels, tracks) from a neighbour.

Russia's existing army is in `russia/PLAN.md`. Ukrainian roles without a file (battleship, carrier, missile submarine and so on) fall back to the shared model.

## Ukraine

| Builder | File | Model | Start from |
|---|---|---|---|
| u01 | `ukraine/vehicles/01-ua-kozak.js` | Kozak-2M1 4x4 armoured car, roof ring with shielded 12.7 mm gun (T, GN). Role humvee | russia/01-ru-tigr |
| u01 | `ukraine/vehicles/110-ua-hmmwv.js` | M1151 HMMWV, desert sand with green net, .50 cal turret (T, GN), mesh drone screen | russia/01-ru-tigr |
| u02 | `ukraine/vehicles/111-ua-maxxpro.js` | International MaxxPro MRAP, tall V hull, turret (T, GN) | 01-ru-tigr, ground-vehicles/20-typhoon-k (facts) |
| u02 | `ukraine/vehicles/130-ua-senator.js` | Roshel Senator armoured truck | russia/01-ru-tigr |
| u02 | `ukraine/vehicles/128-ua-bushmaster.js` | Bushmaster 4x4, long flat-sided hull | france/03-fr-griffon |
| u03 | `ukraine/vehicles/02-ua-btr4.js` | BTR-4E Bucephalus 8x8, 30 mm remote module with missile tubes. Role lav | ground-vehicles/08-btr82a, france/02-fr-vbci |
| u03 | `ukraine/vehicles/112-ua-stryker.js` | M1126 Stryker with slat cage, remote .50 | france/02-fr-vbci |
| u04 | `ukraine/vehicles/03-ua-m113.js` | M113A3, shielded .50, track links and sandbags. Role apc | israel/03-il-zelda |
| u04 | `ukraine/vehicles/124-ua-medevac.js` | M113 medical carrier, raised roof, stretcher racks, plain red cross on white panel | israel/03-il-zelda |
| u05 | `ukraine/vehicles/04-ua-bradley.js` | M2A2 ODS-SA Bradley, reactive tiles, TOW box, desert sand. Role bradley | france/04-fr-amx10p, iran/04-ir-bmp2; proportions from reference-bradley.html |
| u05 | `ukraine/vehicles/113-ua-marder.js` | Marder 1A3, 20 mm over-turret gun | france/04-fr-amx10p |
| u06 | `ukraine/vehicles/114-ua-cv90.js` | CV9040C, 40 mm gun, camouflage mats | france/04-fr-amx10p, japan/04 |
| u06 | `ukraine/vehicles/08-ua-amx10rc.js` | AMX-10RC, 105 mm, six wheels. Role destroyer | france/05-fr-amx10rc |
| u07 | `ukraine/vehicles/05-ua-leopard1.js` | Leopard 1A5, cast turret with wedge shields, 105 mm. Role lightTank | japan/05, france/06-fr-leclerc |
| u07 | `ukraine/vehicles/12-ua-gepard.js` | Gepard twin 35 mm, two radars, Leopard 1 hull. Role aa | 05-ua-leopard1 (yours), japan/12 |
| u08 | `ukraine/vehicles/07-ua-leopard2.js` | Leopard 2A6, arrow turret, L55, reactive blocks and mesh cage. Role heavyTank | france/06-fr-leclerc, japan/07 |
| u08 | `ukraine/vehicles/109-ua-challenger2.js` | Challenger 2, long low turret, roof cage | france/06-fr-leclerc |
| u09 | `ukraine/vehicles/06-ua-t64bv.js` | T-64BV 2017, small road wheels, Kontakt tiles, no fume-belt confusion with T-72. Role tank | ground-vehicles/03-t80bvm |
| u09 | `ukraine/vehicles/09-ua-flame.js` | T-64 flame tank, flame gun in place of the main gun (invented). Role flameTank | 06-ua-t64bv (yours) |
| u10 | `ukraine/vehicles/15-ua-brem64.js` | BREM-64 recovery vehicle, crane, winch, blade. Role recovery | russia/15-ru-brem1 |
| u10 | `ukraine/vehicles/108-ua-abrams.js` | M1A1 SA Abrams, reactive tiles and roof cage, desert sand and green | ground-vehicles/01-t90m, israel/06 |
| u10 | `ukraine/vehicles/123-ua-wisent.js` | Wisent 1 mine clearer, Leopard 1 hull with full-width plough | israel/15-il-nemmera |
| u11 | `ukraine/vehicles/10-ua-bohdana.js` | 2S22 Bohdana wheeled 155 mm, armoured cab 8x8 truck. Role arty | france/10-fr-caesar |
| u11 | `ukraine/vehicles/105-ua-caesar.js` | CAESAR 6x6 in Ukrainian service, net and cage | france/10-fr-caesar |
| u12 | `ukraine/vehicles/104-ua-pzh2000.js` | PzH 2000, 155 mm L52 | ground-vehicles/11-2s19m2, israel/10 |
| u12 | `ukraine/vehicles/106-ua-krab.js` | AHS Krab | ground-vehicles/11-2s19m2 |
| u12 | `ukraine/vehicles/107-ua-m777.js` | M777 towed howitzer, trails spread, shells beside it | ground-vehicles/33-2a65-msta-b (facts) |
| u13 | `ukraine/vehicles/11-ua-himars.js` | M142 HIMARS, pod (T, GN), armoured cab. Role mlrs | israel/11-il-puls |
| u13 | `ukraine/vehicles/127-ua-m270.js` | M270 tracked rocket launcher | japan/11, france/11-fr-lru |
| u14 | `ukraine/vehicles/117-ua-grad.js` | BM-21 Grad on a Ural | ground-vehicles/13-tornado-g |
| u14 | `ukraine/vehicles/116-ua-vampire.js` | Pickup truck with four laser-guided rockets and sensor ball | civilians/35-pickup |
| u14 | `ukraine/vehicles/115-ua-fireteam.js` | Mobile fire team pickup: twin machine gun, searchlight, thermal sight (T, GN) | civilians/35-pickup |
| u15 | `ukraine/vehicles/13-ua-nasams.js` | NASAMS six-box launcher on truck, tilting boxes (T). Role sam | israel/13-il-irondome |
| u15 | `ukraine/vehicles/103-ua-irist.js` | IRIS-T SLM eight-tube launcher on 8x8 truck | israel/13-il-irondome |
| u16 | `ukraine/vehicles/101-ua-patriot.js` | M901 Patriot launcher on trailer with tractor | israel/13-il-irondome |
| u16 | `ukraine/vehicles/102-ua-patriot-radar.js` | AN/MPQ-65 Patriot radar set (T) | israel/14-il-mmr |
| u16 | `ukraine/vehicles/14-ua-trml4d.js` | TRML-4D radar truck, turning panel (T). Role radar | israel/14-il-mmr |
| u17 | `ukraine/vehicles/118-ua-s300.js` | S-300PS launcher 5P85 on MAZ-543, four upright tubes | ground-vehicles/17-buk-m3, israel/13 |
| u17 | `ukraine/vehicles/119-ua-neptune.js` | RK-360MC Neptune coastal missile truck, four box tubes on Tatra 8x8 | israel/11-il-puls |
| u18 | `ukraine/vehicles/120-ua-flamingo.js` | FP-5 Flamingo cruise missile on its launch trailer, engine on top of the body | eastern work; truck parts from russia/16-ru-kamaz |
| u18 | `ukraine/vehicles/126-ua-skynex.js` | Skynex 35 mm gun module on truck (T, GN) | israel/12, israel/13 |
| u19 | `ukraine/vehicles/16-ua-kraz.js` | KrAZ-6322 6x6, long bonnet, canvas tilt. Role truck | russia/16-ru-kamaz |
| u19 | `ukraine/vehicles/125-ua-ewvan.js` | Electronic warfare truck, antenna masts and jammer panels | russia/16-ru-kamaz, russia/14-ru-radar |
| u19 | `ukraine/vehicles/17-ua-graintruck.js` | Grain truck with tipper trailer full of wheat (trailer). Role trade | russia/17-ru-semi |
| u20 | `ukraine/vehicles/121-ua-ugv-cargo.js` | Small tracked cargo and evacuation robot with stretcher | own work |
| u20 | `ukraine/vehicles/122-ua-ugv-gun.js` | Tracked combat robot with remote machine gun (T, GN) | own work |
| u20 | `ukraine/vehicles/129-ua-quad.js` | Army quad bike with trailer and rider-less seat, and net | civilians/33-tractor (tyres) |
| u21 | `ukraine/vehicles/18-ua-seiner.js` | Black Sea fishing seiner. Role fishing | russia/18-ru-trawler |
| u21 | `ukraine/vehicles/19-ua-bulkcarrier.js` | Grain bulk carrier, five hatches, deck cranes (cargo = hatch covers and grain). Role cargo | russia/19-ru-cargoship |
| u22 | `ukraine/vehicles/21-ua-leleka.js` | Leleka-100 reconnaissance drone on its catapult. Role drone | russia/21-ru-orlan10 |
| u22 | `ukraine/vehicles/22-ua-tb2.js` | Bayraktar TB2, pale grey, MAM missiles. Role strikeDrone | russia/22-ru-orion, vehicles/69-tb2 |
| u23 | `ukraine/vehicles/23-ua-fpv.js` | FPV quadcopter with shaped charge and fibre-optic spool. Role fpv | china/23 |
| u23 | `ukraine/vehicles/143-ua-vampire-drone.js` | Heavy six-rotor night bomber drone, four mortar bombs | own work |
| u23 | `ukraine/vehicles/144-ua-mavic.js` | Small folding camera quadcopter with a grenade dropper | own work |
| u23 | `ukraine/vehicles/147-ua-interceptor.js` | Bullet-shaped quadcopter interceptor drone | own work |
| u24 | `ukraine/vehicles/145-ua-liutyi.js` | An-196 Liutyi long-range attack drone, twin boom, V tail (prop) | russia/21, iran/21-ir-mohajer6 |
| u24 | `ukraine/vehicles/146-ua-fp1.js` | FP-1 long-range attack drone, straight wing, on launch rail (prop) | russia/21-ru-orlan10 |
| u24 | `ukraine/vehicles/150-ua-yak52.js` | Yak-52 trainer used as a drone hunter, gunner in the rear seat (prop) | own work |
| u25 | `ukraine/vehicles/24-ua-mi24.js` | Mi-24P Hind, twin 30 mm cannon, rocket pods. Role apache | vehicles/51-mi35m (facts), russia/25-ru-mi8 |
| u26 | `ukraine/vehicles/25-ua-mi8.js` | Mi-8MSB-V, rocket pods, exhaust coolers. Role lift | russia/25-ru-mi8 |
| u26 | `ukraine/vehicles/151-ua-blackhawk.js` | UH-60A Black Hawk, dark green | japan/25, vehicles/32-uh60m |
| u27 | `ukraine/vehicles/26-ua-mig29.js` | MiG-29 in pixel camouflage with HARM missiles. Role fighter | russia/27-ru-su35s, vehicles/43-mig29smt (facts) |
| u27 | `ukraine/vehicles/141-ua-su27.js` | Su-27P in pixel camouflage | russia/27-ru-su35s |
| u28 | `ukraine/vehicles/27-ua-f16.js` | F-16AM, grey, wingtip AMRAAM. Role jet | israel/27-il-sufa (remove spine and tanks) |
| u28 | `ukraine/vehicles/142-ua-mirage2000.js` | Mirage 2000-5F, blue-grey | france/27-fr-mirage2000 |
| u29 | `ukraine/vehicles/28-ua-su25.js` | Su-25M1 in pixel camouflage. Role cas | russia/28-ru-su25 |
| u29 | `ukraine/vehicles/29-ua-su24.js` | Su-24M with Storm Shadow. Role bomber | iran/29-ir-su24 |
| u30 | `ukraine/vehicles/30-ua-an124.js` | An-124 Ruslan, nose, four engines, fuselage wheels. Role airlift | russia/30-ru-il76 |
| u30 | `ukraine/vehicles/31-ua-saab340.js` | Saab 340 AEW with long Erieye beam radar (prop, G). Role awacs | russia/31-ru-a50 |
| u30 | `ukraine/vehicles/149-ua-an26.js` | An-26 transport (prop) | russia/30-ru-il76, iran/30-ir-c130 |
| u31 | `ukraine/vehicles/41-ua-gyurza.js` | Gyurza-M armoured gunboat. Role boat | russia/41-ru-raptor |
| u31 | `ukraine/vehicles/42-ua-olefirenko.js` | Project 773 medium landing ship. Role landing | russia/43-ru-steregushchiy |
| u32 | `ukraine/vehicles/43-ua-mazepa.js` | Ada-class corvette. Role corvette | navies/32-tr-anadolu (facts), russia/43-ru-steregushchiy |
| u32 | `ukraine/vehicles/44-ua-sahaidachny.js` | Krivak III frigate. Role frigate | russia/44-ru-gorshkov, russia/45-ru-udaloy |
| u33 | `ukraine/vehicles/45-ua-magura.js` | Magura V5 sea drone | own work |
| u33 | `ukraine/vehicles/46-ua-magura-sam.js` | Magura V7 sea drone with two air-defence missiles on rails (T) | 45-ua-magura (yours) |
| u33 | `ukraine/vehicles/47-ua-seababy.js` | Sea Baby heavy sea drone with rocket tubes | own work |
| u33 | `ukraine/vehicles/48-ua-toloka.js` | Underwater attack drone, torpedo body, fins, mast | navies/38 or russia/48 |
| u34 | `ukraine/vehicles/49-ua-minehunter.js` | Sandown-class minehunter | russia/43-ru-steregushchiy |
| u34 | `ukraine/vehicles/50-ua-cb90.js` | CB90 river assault boat | russia/41-ru-raptor |
| u35 | `ukraine/vehicles/61-ua-rifle.js` | Ukrainian rifleman, pixel uniform, AK-74 with optic. Role rifle | russia/61-ru-rifle |
| u35 | `ukraine/vehicles/62-ua-mg.js` | PKM or FN MAG gunner. Role mg | vehicles/73-ru-pkm, 61-ua-rifle |
| u36 | `ukraine/vehicles/64-ua-rocket.js` | Javelin gunner. Role rocket | vehicles/74-us-javelin |
| u36 | `ukraine/vehicles/161-ua-nlaw.js` | NLAW gunner | vehicles/77-uk-nlaw |
| u36 | `ukraine/vehicles/65-ua-manpad.js` | Stinger or Piorun gunner, newer than V-083. Role manpad | russia/65-ru-manpad |
| u37 | `ukraine/vehicles/63-ua-sniper.js` | Heavy anti-materiel sniper, 14.5 mm, standing with rifle. Role sniper | vehicles/95-ru-svd |
| u37 | `ukraine/vehicles/69-ua-scout.js` | Scout with suppressed rifle, ghillie hood. Role scout | russia/69-ru-scout |
| u38 | `ukraine/vehicles/66-ua-mortar.js` | Mortar crewman 82 mm. Role mortar | russia/66-ru-mortar |
| u38 | `ukraine/vehicles/67-ua-medic.js` | Combat medic, woman. Role medic | russia/67-ru-medic |
| u39 | `ukraine/vehicles/68-ua-engineer.js` | Sapper with mine detector and breaching gear. Role engineer | russia/68-ru-sapper |
| u39 | `ukraine/vehicles/70-ua-operator.js` | FPV pilot with goggles and antenna. Role operator | russia/70-ru-operator |
| u40 | `ukraine/vehicles/71-ua-special.js` | Special operations soldier, night vision, suppressed rifle. Role special | vehicles/94-ru-spetsnaz |
| u40 | `ukraine/vehicles/72-ua-flamer.js` | RPV-16 thermobaric launcher gunner. Role flamer | vehicles/108-ru-rpo |
| u40 | `ukraine/vehicles/73-ua-dog.js` | Belgian Malinois mine-detection dog with vest. Role dog | russia/73-ru-dog |
| u41 | `ukraine/vehicles/162-ua-stugna.js` | Stugna-P operator with tripod launcher and remote case | vehicles/128-ru-kornet |
| u41 | `ukraine/vehicles/163-ua-antidrone.js` | Soldier with anti-drone jammer rifle | russia/61-ru-rifle |
| u42 | `ukraine/vehicles/164-ua-trench.js` | Trench assault soldier, short carbine, grenades, knee and shoulder armour | russia/61-ru-rifle |
| u42 | `ukraine/vehicles/165-ua-shotgun.js` | Drone-defence soldier with semi-automatic shotgun | russia/61-ru-rifle |
| u42 | `ukraine/vehicles/166-ua-territorial.js` | Territorial defence volunteer, mixed kit, older AK | russia/61-ru-rifle |
| u43 | `ukraine/vehicles/167-ua-loader.js` | Artillery crewman carrying a 155 mm shell | russia/66-ru-mortar |
| u43 | `ukraine/vehicles/168-ua-tanker.js` | Tank crewman | vehicles/115-ru-tanker |
| u43 | `ukraine/vehicles/169-ua-pilot.js` | Fighter pilot | vehicles/114-us-pilot |
| u43 | `ukraine/vehicles/170-ua-marine.js` | Marine with life vest, river assault | russia/61-ru-rifle |
| u44 | `ukraine/vehicles/81-ua-builder.js` | Builder. Role worker | russia/81-ru-builder |
| u44 | `ukraine/vehicles/82-ua-lumberjack.js` | Lumberjack. Role worker | russia/82-ru-lumberjack |
| u44 | `ukraine/vehicles/83-ua-miner.js` | Coal miner. Role worker | russia/83-ru-miner |
| u44 | `ukraine/vehicles/84-ua-farmer.js` | Farmer, embroidered shirt under a work jacket. Role worker | russia/84-ru-farmer |
| h01 | `ukraine/vehicles/181-ua-hero-commander.js` | HERO. General in field uniform with map tablet, calm, grey beard (fictional "Ironwood") | special/15-commander-officer, vehicles/113-ru-officer |
| h01 | `ukraine/vehicles/182-ua-hero-dronemaster.js` | HERO. Drone ace: goggles up, jammer backpack, drone resting on raised hand (fictional "Firefly") | russia/70-ru-operator |
| h02 | `ukraine/vehicles/183-ua-hero-sniper.js` | HERO. Woman sniper, long rifle upright, hooded cape (fictional "Heron") | vehicles/95-ru-svd |
| h02 | `ukraine/vehicles/184-ua-hero-ghostpilot.js` | HERO. Fighter ace, helmet under arm, scarf (fictional "Nightjar") | vehicles/114-us-pilot |
| h03 | `ukraine/vehicles/185-ua-hero-medic.js` | HERO. Front-line surgeon and medic, woman, aid pack (fictional "Mother Kalyna") | russia/67-ru-medic |
| h03 | `ukraine/vehicles/186-ua-hero-tankace.js` | HERO. Tank ace, headset helmet, coverall (fictional "Anvil") | vehicles/115-ru-tanker |
| h04 | `ukraine/vehicles/187-ua-hero-saboteur.js` | HERO. Special forces raider, night vision, suppressed carbine, detonator (fictional "Shade") | vehicles/94-ru-spetsnaz |
| h04 | `ukraine/vehicles/188-ua-hero-cossack.js` | HERO. Modern soldier with Cossack forelock and moustache, big machine gun (fictional "Kharakternyk") | vehicles/73-ru-pkm |

## Russia, added for this war

| Builder | File | Model | Start from |
|---|---|---|---|
| h05 | `russia/vehicles/181-ru-hero-general.js` | HERO. Army general in long field coat and peaked cap, binoculars (fictional "Granite") | special/15-commander-officer, vehicles/113-ru-officer |
| h05 | `russia/vehicles/182-ru-hero-hacker.js` | HERO. Electronic warfare specialist, antenna backpack, tablet (fictional "Static") | russia/70-ru-operator |
| h06 | `russia/vehicles/183-ru-hero-spetsnaz.js` | HERO. Spetsnaz captain, heavy face shield helmet, suppressed rifle (fictional "Wolfhound") | vehicles/94-ru-spetsnaz |
| h06 | `russia/vehicles/184-ru-hero-testpilot.js` | HERO. Woman test pilot, pressure suit and helmet under arm (fictional "Aurora") | vehicles/114-us-pilot |
| h07 | `russia/vehicles/185-ru-hero-gunner.js` | HERO. Artillery chief with plotting board and tube helmet (fictional "Thunder") | russia/66-ru-mortar |
| h07 | `russia/vehicles/186-ru-hero-tankace.js` | HERO. Veteran tank commander, black coverall, ribbed helmet (fictional "Bear") | vehicles/115-ru-tanker |
| h08 | `russia/vehicles/187-ru-hero-siberian.js` | HERO. Siberian hunter-sniper, fur hat, white and grey cape (fictional "Taiga") | vehicles/95-ru-svd |
| h08 | `russia/vehicles/188-ru-hero-engineer.js` | HERO. Woman combat engineer in heavy blast suit, mine detector (fictional "Foundry") | russia/68-ru-sapper, vehicles/109-us-eod |
| r01 | `russia/vehicles/101-ru-t62m.js` | T-62M with brow armour and roof cage | ground-vehicles/02-t72b3m |
| r01 | `russia/vehicles/104-ru-t55a.js` | T-55A with simple roof cage | iran/09-ir-flame (T-55 hull) |
| r02 | `russia/vehicles/102-ru-turtletank.js` | "Turtle tank": T-72 under a full sheet-metal shed with netting, mine roller, jammers | ground-vehicles/02-t72b3m |
| r02 | `russia/vehicles/103-ru-t80caged.js` | T-80BVM with full mesh cage, chains, jammer dome and mine plough | ground-vehicles/03-t80bvm |
| r03 | `russia/vehicles/105-ru-mtlb.js` | MT-LB with a naval twin 25 mm turret (T, GN) | iran/03-ir-boragh, ground-vehicles/06-bmp2m |
| r03 | `russia/vehicles/123-ru-bmp1am.js` | BMP-1AM with 30 mm turret, side mesh | ground-vehicles/06-bmp2m |
| r03 | `russia/vehicles/120-ru-ur77.js` | UR-77 line-charge mine clearer, twin launch rails raised | ground-vehicles/11, iran/03 |
| r04 | `russia/vehicles/106-ru-bukhanka.js` | UAZ-452 "loaf" van, army green, mesh cage and jammers | own work |
| r04 | `russia/vehicles/107-ru-desertcross.js` | Light open buggy with machine gun | own work |
| r04 | `russia/vehicles/108-ru-motorbike.js` | Assault motorcycle with rider and passenger seat, kit bags | own work; rider from russia/61-ru-rifle if simple |
| r05 | `russia/vehicles/109-ru-ural.js` | Ural-4320 6x6 army truck | russia/16-ru-kamaz |
| r05 | `russia/vehicles/121-ru-typhoonk.js` | KamAZ-63968 Typhoon-K, realistic version | france/03-fr-griffon, ground-vehicles/20 (facts) |
| r05 | `russia/vehicles/127-ru-ambulance.js` | Linza armoured ambulance, plain red cross | russia/01-ru-tigr |
| r06 | `russia/vehicles/110-ru-2s1.js` | 2S1 Gvozdika | ground-vehicles/11-2s19m2, iran/10 |
| r06 | `russia/vehicles/111-ru-2s3.js` | 2S3 Akatsiya | ground-vehicles/11-2s19m2 |
| r06 | `russia/vehicles/112-ru-2s5.js` | 2S5 Giatsint-S, long exposed gun | ground-vehicles/34-2s7m (facts), ground-vehicles/11 |
| r07 | `russia/vehicles/113-ru-uragan.js` | BM-27 Uragan 220 mm on ZiL-135 8x8 | ground-vehicles/13-tornado-g |
| r07 | `russia/vehicles/114-ru-tornado-s.js` | Tornado-S 300 mm on MAZ 8x8 | ground-vehicles/13-tornado-g, iran/11 |
| r08 | `russia/vehicles/115-ru-s400.js` | S-400 launcher 5P85TE2, four tubes upright on trailer with tractor | ground-vehicles/17, israel/13 |
| r08 | `russia/vehicles/116-ru-s400radar.js` | 92N6 engagement radar on MAZ 8x8 (T) | russia/14-ru-radar |
| r09 | `russia/vehicles/117-ru-iskander.js` | Iskander-M launcher, realistic version, missile half raised | ground-vehicles/18 (facts), ground-vehicles/17 |
| r09 | `russia/vehicles/119-ru-bastion.js` | Bastion-P coastal missile launcher, two tubes raised | ground-vehicles/17 |
| r10 | `russia/vehicles/118-ru-krasukha.js` | Krasukha-4 jammer truck, dishes raised (T) | russia/14-ru-radar |
| r10 | `russia/vehicles/122-ru-courier.js` | Courier tracked ground robot with machine gun (T, GN) | own work |
| r10 | `russia/vehicles/126-ru-pontoon.js` | Truck carrying a folded floating-bridge section | russia/16-ru-kamaz |
| r11 | `russia/vehicles/141-ru-lancet.js` | Lancet loitering munition, X wings front and back (prop) | own work |
| r11 | `russia/vehicles/142-ru-geran2.js` | Geran-2 delta attack drone, dark grey | iran/23-ir-shahed136 |
| r11 | `russia/vehicles/143-ru-geran3.js` | Geran-3 jet-powered delta drone | 142-ru-geran2 (yours) |
| r11 | `russia/vehicles/144-ru-gerbera.js` | Gerbera foam decoy drone | 142-ru-geran2 (yours) |
| r12 | `russia/vehicles/153-ru-zala.js` | ZALA 421 flying-wing reconnaissance drone | own work |
| r12 | `russia/vehicles/154-ru-fpv.js` | Fibre-optic FPV quadcopter with spool and warhead | china/23 |
| r12 | `russia/vehicles/155-ru-molniya.js` | Molniya cheap twin-engine fixed-wing attack drone | own work |
| r12 | `russia/vehicles/156-ru-forpost.js` | Forpost-R drone, twin boom (prop) | iran/21-ir-mohajer6 |
| r13 | `russia/vehicles/145-ru-su34.js` | Su-34 Fullback, side-by-side cockpit, glide bombs | russia/27-ru-su35s, vehicles/42-su34 (facts) |
| r13 | `russia/vehicles/151-ru-su30sm.js` | Su-30SM, two-seat, canards | russia/27-ru-su35s |
| r14 | `russia/vehicles/148-ru-mig31k.js` | MiG-31K with Kinzhal under the belly | france or russia jets, vehicles/44-mig31bm (facts) |
| r14 | `russia/vehicles/152-ru-su24m.js` | Su-24M, pale grey | iran/29-ir-su24 |
| r15 | `russia/vehicles/146-ru-tu95.js` | Tu-95MS, swept wings, four contra-rotating propellers (prop), cruise missiles | russia/29-ru-tu160, vehicles/47-tu95ms (facts) |
| r15 | `russia/vehicles/147-ru-tu22m3.js` | Tu-22M3 with Kh-22 missile | russia/29-ru-tu160, vehicles/48-tu22m3 (facts) |
| r16 | `russia/vehicles/149-ru-mi28.js` | Mi-28NM | russia/24-ru-ka52, vehicles/50-mi28nm (facts) |
| r16 | `russia/vehicles/150-ru-mi35.js` | Mi-35M, 23 mm turret, short wings | russia/25-ru-mi8, vehicles/51-mi35m (facts) |
| r16 | `russia/vehicles/157-ru-mi26.js` | Mi-26 heavy transport | russia/25-ru-mi8 |
| r17 | `russia/vehicles/191-ru-ropucha.js` | Ropucha-class landing ship | russia/43-ru-steregushchiy |
| r17 | `russia/vehicles/194-ru-grigorovich.js` | Admiral Grigorovich frigate | russia/44-ru-gorshkov |
| r18 | `russia/vehicles/192-ru-kilo.js` | Improved Kilo submarine, surfaced | russia/48-ru-yasen |
| r18 | `russia/vehicles/193-ru-buyanm.js` | Buyan-M missile corvette | russia/43-ru-steregushchiy |
| r18 | `russia/vehicles/195-ru-karakurt.js` | Karakurt missile corvette | 193-ru-buyanm (yours) |
| r19 | `russia/vehicles/196-ru-tug.js` | Rescue tug with an air-defence vehicle on deck | russia/43, navies/civil tug civilians/49 |
| r19 | `russia/vehicles/197-ru-bk16.js` | BK-16 assault boat | russia/41-ru-raptor |
| r19 | `russia/vehicles/198-ru-barge.js` | Ammunition and fuel supply barge with bow thruster boat | russia/19 |
| r20 | `russia/vehicles/161-ru-stormer.js` | Assault infantry, heavy armour, AK-12, grenade bag | russia/61-ru-rifle |
| r20 | `russia/vehicles/162-ru-jammer.js` | Soldier with anti-drone jammer rifle and backpack | russia/61-ru-rifle |
| r20 | `russia/vehicles/163-ru-lancetcrew.js` | Lancet operator beside launch rail with drone | russia/70-ru-operator |
| r21 | `russia/vehicles/164-ru-loader.js` | Artillery crewman with 152 mm shell | russia/66-ru-mortar |
| r21 | `russia/vehicles/165-ru-mobilized.js` | Mobilized rifleman, plain older kit, AKM | russia/61-ru-rifle |
| r21 | `russia/vehicles/166-ru-shotgun.js` | Drone-defence soldier with pump shotgun | russia/61-ru-rifle |
| r22 | `russia/vehicles/167-ru-pilot.js` | Strike pilot | vehicles/114-us-pilot |
| r22 | `russia/vehicles/168-ru-dronescout.js` | Camera-drone operator with tablet | russia/70-ru-operator |
| r22 | `russia/vehicles/169-ru-mp.js` | Military police soldier with baton and carbine | russia/61-ru-rifle |

## Shared: munitions, civilians, rail, wrecks and field props

| Builder | File | Model | Start from |
|---|---|---|---|
| m01 | `eastern-front/vehicles/01-ef-stormshadow.js` | Storm Shadow cruise missile, wings open | projectiles/28-missile-cruise |
| m01 | `eastern-front/vehicles/02-ef-atacms.js` | ATACMS ballistic missile | projectiles/31-missile-ballistic |
| m01 | `eastern-front/vehicles/03-ef-gmlrs.js` | GMLRS guided rocket | projectiles/19-rocket-artillery |
| m01 | `eastern-front/vehicles/04-ef-harm.js` | AGM-88 HARM | projectiles/23-missile-airground |
| m02 | `eastern-front/vehicles/05-ef-neptune.js` | R-360 Neptune with booster | projectiles/29-missile-antiship |
| m02 | `eastern-front/vehicles/06-ef-flamingo.js` | FP-5 Flamingo in flight, engine pod on top | projectiles/28-missile-cruise |
| m02 | `eastern-front/vehicles/07-ef-sapsan.js` | Hrim-2 / Sapsan ballistic missile | projectiles/31-missile-ballistic |
| m02 | `eastern-front/vehicles/08-ef-pac3.js` | PAC-3 MSE interceptor | projectiles/33-interceptor |
| m02 | `eastern-front/vehicles/09-ef-jdamer.js` | JDAM-ER winged bomb | projectiles/36-bomb-glide |
| m03 | `eastern-front/vehicles/14-ef-kh101.js` | Kh-101 stealth cruise missile | projectiles/28-missile-cruise |
| m03 | `eastern-front/vehicles/15-ef-kalibr.js` | 3M14 Kalibr with booster | projectiles/28-missile-cruise |
| m03 | `eastern-front/vehicles/16-ef-kinzhal.js` | Kh-47M2 Kinzhal | projectiles/32-missile-hypersonic |
| m03 | `eastern-front/vehicles/17-ef-iskander.js` | 9M723 Iskander missile | projectiles/31-missile-ballistic |
| m04 | `eastern-front/vehicles/18-ef-kh22.js` | Kh-22 heavy anti-ship missile | projectiles/30-missile-supersonic |
| m04 | `eastern-front/vehicles/19-ef-fab500.js` | FAB-500 with UMPK glide kit | projectiles/36-bomb-glide |
| m04 | `eastern-front/vehicles/20-ef-fab3000.js` | FAB-3000 with glide kit | projectiles/36-bomb-glide |
| m04 | `eastern-front/vehicles/21-ef-s400missile.js` | 48N6 air-defence missile | projectiles/27-missile-sam |
| m04 | `eastern-front/vehicles/22-ef-onyx.js` | P-800 Oniks | projectiles/30-missile-supersonic |
| m05 | `eastern-front/vehicles/31-ef-tractortow.js` | Farm tractor towing a captured armoured carrier | civilians/33-tractor, iran/03 |
| m05 | `eastern-front/vehicles/32-ef-ambulance.js` | White Ukrainian ambulance van, plain red stripe and cross | civilians/39-ambulance |
| m05 | `eastern-front/vehicles/33-ef-firetruck.js` | Red ZiL-style fire engine | civilians/38-firetruck |
| m06 | `eastern-front/vehicles/34-ef-lada.js` | Old boxy saloon car with roof luggage | civilians/41-sedan |
| m06 | `eastern-front/vehicles/35-ef-minibus.js` | Yellow marshrutka minibus | civilians/37-citybus |
| m06 | `eastern-front/vehicles/36-ef-evacbus.js` | Evacuation coach with luggage | civilians/37-citybus |
| m06 | `eastern-front/vehicles/45-ef-trolleybus.js` | City trolleybus with poles raised | civilians/37-citybus |
| m07 | `eastern-front/vehicles/37-ef-electricloco.js` | Electric freight locomotive on a short track | own work |
| m07 | `eastern-front/vehicles/38-ef-dieselloco.js` | Diesel freight locomotive | 37 (yours) |
| m07 | `eastern-front/vehicles/39-ef-flatcar.js` | Flat wagon carrying a main battle tank | ground-vehicles/02-t72b3m |
| m07 | `eastern-front/vehicles/40-ef-grainwagon.js` | Grain hopper wagon | own work |
| m08 | `eastern-front/vehicles/41-ef-tankwagon.js` | Fuel tank wagon | own work |
| m08 | `eastern-front/vehicles/42-ef-armoredtrain.js` | Armoured train wagon with gun turret and anti-aircraft gun (T, GN) | own work, iran/12 |
| m08 | `eastern-front/vehicles/43-ef-sleeper.js` | Blue passenger sleeper coach | own work |
| m08 | `eastern-front/vehicles/44-ef-railcrane.js` | Railway breakdown crane (T, GN) | civilians/46-crane |
| m09 | `eastern-front/vehicles/46-ef-volunteervan.js` | Dented volunteer cargo van with roof rack of supplies | civilians/39-ambulance |
| m09 | `eastern-front/vehicles/47-ef-aidtruck.js` | White humanitarian aid truck, unmarked | russia/16-ru-kamaz |
| m09 | `eastern-front/vehicles/48-ef-presscar.js` | Armoured press car with plain PRESS lettering | civilians/41-sedan, russia/01 |
| m09 | `eastern-front/vehicles/49-ef-utilitytruck.js` | Power line repair truck with bucket boom | civilians/46-crane |
| m10 | `eastern-front/vehicles/50-ef-grandmother.js` | Village grandmother with headscarf and bag | civilians/04-farmer-f |
| m10 | `eastern-front/vehicles/51-ef-oldman.js` | Old man with cap and bicycle | civilians/03-farmer |
| m10 | `eastern-front/vehicles/52-ef-evacuee.js` | Woman evacuee with rolling suitcase and cat carrier | civilians/02-builder-f |
| m11 | `eastern-front/vehicles/53-ef-journalist.js` | Journalist, blue PRESS vest and helmet, camera | civilians/01-builder |
| m11 | `eastern-front/vehicles/54-ef-rescuer.js` | Rescue worker in helmet with shovel | civilians/01-builder |
| m11 | `eastern-front/vehicles/55-ef-lineman.js` | Power line repairman with harness | civilians/01-builder |
| m11 | `eastern-front/vehicles/56-ef-deminer.js` | Humanitarian deminer, blue apron and clear visor, detector | civilians/01-builder |
| m12 | `eastern-front/vehicles/57-ef-doctor.js` | Surgeon in scrubs and cap | civilians/02-builder-f |
| m12 | `eastern-front/vehicles/58-ef-volunteer.js` | Volunteer carrying a food box | civilians/01-builder |
| m12 | `eastern-front/vehicles/59-ef-official.js` | Town mayor in suit jacket over a vest (not a real person) | special/12-commander-statesman |
| m13 | `eastern-front/vehicles/61-ef-wrecktank.js` | Burnt-out tank, turret blown off beside it | ground-vehicles/02-t72b3m |
| m13 | `eastern-front/vehicles/62-ef-wreckifv.js` | Burnt-out infantry fighting vehicle | ground-vehicles/06-bmp2m |
| m13 | `eastern-front/vehicles/63-ef-wrecktruck.js` | Burnt-out army truck | russia/16-ru-kamaz |
| m13 | `eastern-front/vehicles/64-ef-wreckcar.js` | Burnt-out civilian car | civilians/41-sedan |
| m14 | `eastern-front/vehicles/65-ef-wreckheli.js` | Crashed helicopter | russia/25-ru-mi8 |
| m14 | `eastern-front/vehicles/66-ef-wreckjet.js` | Crashed jet, nose and tail sections | russia/28-ru-su25 |
| m14 | `eastern-front/vehicles/67-ef-wreckdrone.js` | Downed delta drone in a small crater | iran/23-ir-shahed136 |
| m14 | `eastern-front/vehicles/68-ef-wreckgun.js` | Destroyed towed howitzer | ground-vehicles/33 (facts) |
| m15 | `eastern-front/vehicles/81-ef-dragonteeth.js` | Two rows of concrete dragon's teeth on slabs | own work |
| m15 | `eastern-front/vehicles/82-ef-hedgehog.js` | Three steel anti-tank hedgehogs | own work |
| m15 | `eastern-front/vehicles/83-ef-razorwire.js` | Triple razor-wire coils on posts, 6 m section | own work |
| m15 | `eastern-front/vehicles/84-ef-sandbags.js` | Curved sandbag breastwork with firing slot | own work |
| m15 | `eastern-front/vehicles/85-ef-blocks.js` | Concrete road blocks and tyre stack | own work |
| m16 | `eastern-front/vehicles/86-ef-dronenet.js` | One 8 m section of road covered by anti-drone netting on poles, joins end to end | own work |
| m16 | `eastern-front/vehicles/87-ef-camonet.js` | Camouflage net over poles, vehicle size | own work |
| m16 | `eastern-front/vehicles/88-ef-mines.js` | Anti-tank mine cluster with warning signs (MINES in Ukrainian, МІНИ) | projectiles/49-mine-tank |
| m16 | `eastern-front/vehicles/89-ef-ammo.js` | Shell boxes, tubes and crates under a tarpaulin | own work |
| m17 | `eastern-front/vehicles/90-ef-decoyhimars.js` | Plywood and inflatable decoy rocket launcher | own work |
| m17 | `eastern-front/vehicles/91-ef-decoysam.js` | Inflatable decoy air-defence launcher | own work |
| m17 | `eastern-front/vehicles/92-ef-generator.js` | Trailer diesel generator with cables | own work |
| m17 | `eastern-front/vehicles/93-ef-satdish.js` | Flat satellite internet dish on tripod with battery box | own work |
| m17 | `eastern-front/vehicles/94-ef-fieldkitchen.js` | Trailer field kitchen with chimney | own work |
| m18 | `eastern-front/vehicles/95-ef-tent.js` | Large army tent with stovepipe | own work |
| m18 | `eastern-front/vehicles/96-ef-watertank.js` | Water bowser trailer | own work |
| m18 | `eastern-front/vehicles/97-ef-jammermast.js` | Trench drone-jammer mast with antennas and box | own work |
| m18 | `eastern-front/vehicles/98-ef-searchlight.js` | Anti-aircraft searchlight (T, GN) | own work |
| m18 | `eastern-front/vehicles/99-ef-heavymg.js` | Ground-mounted twin machine gun for drone defence (T, GN) | own work |
