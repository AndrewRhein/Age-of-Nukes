// North Pole. How a civ is put together: civs/README.md
export default {
 name:'North Pole',
 title:'Workshop Rush',
 // --- what makes it play differently -----------------------------------------
 bonuses:[
  {who:'factories',buildTime:-10},
  {who:'tanks',health:8},
  {who:'infantry',damage:-5},
 ],
 perks:{factorySpeed:5,trade:10},
 specialUnits:['superTank','krampus','walker'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:"Santa's Castle",home:'Gingerbread Cottage',flats:'Advent Tower',office:'Wish List Office',farm:'Reindeer Stable',field:'Peppermint Field',lumber:'Tree Lot',mine:'Ornament Mine',
  oil:'Cocoa Derrick',refinery:'Cocoa Works',market:'Christmas Market',university:'Elf University',townCenter:'Snow Globe Square',camp:'Nutcracker Barracks',academy:'Nutcracker Academy',
  garage:'Sleigh Garage',mill:'Toy Factory',works:'Yule Log Works',airport:'Sleigh Runway',heliport:'Ornament Pad',port:'Ice Fishing Dock',shipyard:'Candy Crane Shipyard',armory:'Nutcracker Armory',
  repair:'Toy Repair Shop',hospital:'Cocoa Clinic',guard:'Candy Cane Tower',bunker:'Snowfort Bunker',atGun:'Snowball Cannon',flak:'Snowball Flak Nest',samSite:'Tree-Top Battery',coastal:'Frozen Coast Battery',lab:'Listening Post',
  reinforced:'Iced Gingerbread Wall',gate:'Gingerbread Gate',fort:'Nutcracker Fort',fieldRepair:'Mending Tent',
  worker:'Toymaker Elf',trade:'Gift Cart',fishing:'Narwhal Fishing Boat',cargo:'Gift Freighter',rifle:'Nutcracker Guard',mg:'Blizzard Gunner',rocket:'Nutcracker Rocketeer',manpad:'Star Shooter',
  sniper:'Snow Owl Marksman',mortar:'Snow Globe Mortar',medic:'Cocoa Medic',engineer:'Elf Engineer',scout:'Reindeer Ranger',dog:'Sled Dog',operator:'Toy Pilot',special:'Santa',flamer:'Chimney Sweep',
  raider:'Snow Shoveler',breacher:'Nutcracker Hammerer',krampus:'Krampus',walker:'Nutcracker Walker',
  humvee:'Scout Half-Track',lav:'Candy Half-Track',apc:'Elf Carrier',lightTank:'Gingersnap Tank',tank:'Gingerbread Tank',heavyTank:'Fruitcake Tank',destroyer:'Gingerbread Tank Hunter',flameTank:'Mulled Fire Tank',
  arty:'Yule Log Howitzer',mlrs:'Toybox Launcher',aa:'Snowball Flak Cat',sam:'Star Launcher',radar:'Bell Listener',recovery:'Toy Mender',superTank:'The Eternal Fruitcake',
  drone:'Snow Globe Drone',fpv:'Wind-Up Wasp',strikeDrone:'Shaken Globe Drone',apache:'Ornament Gunship',lift:'Ornament Lifter',fighter:'Reindeer Interceptor',jet:'Sleigh Fighter',cas:'Coal Dropper',bomber:'Heavy Cargo Sleigh',airlift:'Gift Airlift',awacs:'All-Seeing Sleigh',
  boat:'Narwhal Patrol Boat',landing:'Ice Floe Lander',corvette:'Narwhal Corvette',frigate:'Icebreaker Frigate',ship:'Icebreaker Destroyer',cruiser:'Iceberg Fortress',battleship:'Great Iceberg',sub:'Narwhal Hunter',missileSub:'Narwhal Missile Boat',carrier:'Ice Shelf Carrier',tender:'Mending Icebreaker',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  everyone:{hat:'elf',height:.9,shirt:'#2f6b38',trousers:'#3a2c22',boots:'#7a2018',belt:'#1d1713',collar:'#e5e0d2',scarf:'team',weaponColor:['#6b4526','#3a3836']},
  rifle:{hat:'shako',height:1,shirt:'#8f1f1a',trousers:'#e0dac8',boots:'#1d1916',collar:null,scarf:null,stripes:'#c89a35',sash:'team',beard:'#e5e0d2',weapon:'candy'},
  mg:{hat:'fur',hatColor:'#d8d6cc',hatBand:'team',height:1,coat:'#c9ccc8',shirt:'team',trousers:'#6a7078',beard:'#a8672e',weapon:'gatling',weaponColor:['#8f1f1a','#5a5b58']},
  rocket:{hat:'shako',height:1,shirt:'team',trousers:'#e0dac8',boots:'#1d1916',collar:null,scarf:null,stripes:'#c89a35',beard:'#e5e0d2',weapon:'tube',weaponColor:['#a81d18','#3a3836']},
  manpad:{hat:'wizard',hatColor:'#2a3a5a',cape:'team',shirt:'#c79a32',weapon:'tube',weaponColor:['#c79a32','#3a3836']},
  sniper:{hat:'hood',hatColor:'#e0dfd6',hatBand:'#b8b4a4',height:1,cape:'#e0dfd6',shirt:'#d0cfc4',trousers:'#c4c3b8',boots:'#8a8472',collar:null,sash:'team',scarf:null,weapon:'longrifle',weaponColor:['#d8d6cc','#5a5b58']},
  mortar:{apron:'#e5dcc4',belly:.8,beard:'#e5e0d2'},
  medic:{shirt:'#e5e0d2',apron:'#5a3420',hatColor:'#a81d18'},
  engineer:{hatColor:'#a8672e',shirt:'#8a5a2c',glasses:'#c79a32',vest:'team'},
  scout:{hat:'antlers',hatBand:'team',height:1,shirt:'#6b4a2c',trousers:'#5a3e26',boots:'#2a1d14',collar:'#d8cba8',weapon:'bow'},
  operator:{glasses:'#c79a32',vest:'team',shirt:'#8f1f1a'},
  special:{hat:'santa',height:1.06,coat:'#a81d18',shirt:'#a81d18',trousers:'#8f1a16',boots:'#1a1715',gloves:'#1a1715',belly:1,beard:'#ece8dc',beardLength:1.7,moustache:'#ece8dc',weapon:'blunderbuss'},
  flamer:{hat:'top',height:1,shirt:'#2c2a28',coat:'#262422',trousers:'#2c2a28',boots:'#1a1715',collar:null,pack:'#8f1f1a',hatBand:'team',weaponColor:['#8f1f1a','#3a3836']},
  raider:{hat:'fur',hatBand:'team',height:1,coat:'#5a6a72',shirt:'#8f1f1a',beard:'#a8672e',weapon:'club',weaponColor:['#8a6a45','#9aa4aa']},
  breacher:{hat:'shako',height:1.04,bulk:1.15,shirt:'#1f3a5a',trousers:'#e0dac8',boots:'#1d1916',collar:null,scarf:null,stripes:'#c89a35',sash:'team',beard:'#e5e0d2',weapon:'hammer',weaponColor:['#a81d18','#c79a32']},
  // Goat horns, a red tongue, a basket of chains and shaggy black fur.
  krampus:{hat:null,height:1.14,bulk:1.2,skin:'#4a2f26',hair:'#1d1816',longHair:true,beard:'#1d1816',beardLength:1.5,shirt:'#2a211d',trousers:'#2a211d',boots:'#120f0e',gloves:'#4a2f26',collar:'#1d1816',scarf:null,belt:'#8a8472',cape:'team',weapon:'fists',extra:[
   ...[-1,1].flatMap(s=>[{on:'head',shape:'cylinder',at:[-.02,.25,s*.1],size:[.06,.24,.06],turn:[s*24,0,14],color:'#8a7a60'},{on:'head',shape:'cone',at:[-.11,.44,s*.17],size:[.05,.26,.05],turn:[s*12,0,42],color:'#b8a888'},{on:'head',shape:'ball',at:[.112,.1,s*.042],size:[.03,.03,.04],color:'#e0a020'},{on:'chest',shape:'ball',at:[-.03,.2,s*.2],size:[.28,.24,.22],color:'#1d1816'}]),
   {on:'head',shape:'box',at:[.15,-.05,0],size:[.02,.16,.045],turn:[0,0,10],color:'#b3231d'},
   ...['leftHand','rightHand'].flatMap(on=>[-.03,0,.03].map(z=>({on,shape:'cone',at:[.03,-.16,z],size:[.022,.13,.022],turn:[180,0,0],color:'#d8cba8'}))),
  ]},
 },
 workers:{
  everyone:{hat:'elf',height:.86,shirt:'#2f6b38',trousers:'#a81d18',boots:'#3a2618',belt:'#1d1713',collar:'#e5e0d2',scarf:'team'},
  farmer:{hatColor:'#a81d18',shirt:'#a81d18',trousers:'#2f6b38'},
  miner:{hatColor:'#c79a32',shirt:'#8a5a2c',beard:'#e5e0d2'},
  lumberjack:{hat:'fur',shirt:'#7a2018',beard:'#a8672e'},
 },
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:{file:'candy_halftrack',size:.95},lav:{file:'candy_halftrack',size:1.1},apc:{file:'elf_carrier',size:1.2},trade:'gift_cart',
  lightTank:'gingerbread_tank',tank:'gingerbread_tank',destroyer:'gingerbread_tank',flameTank:'gingerbread_tank',heavyTank:'fruitcake_tank',superTank:'fruitcake_tank',
  arty:'yule_howitzer',superArty:'yule_howitzer',mlrs:{file:'toybox_launcher',size:1.15},aa:{file:'snowball_flak',size:1.1},sam:{file:'star_launcher',size:1.1},radar:{file:'cocoa_wagon',size:1.1},recovery:{file:'toy_mender',size:1.25},
  drone:'snowglobe_drone',strikeDrone:'snowglobe_drone',apache:'ornament_gunship',lift:'ornament_gunship',fighter:'sleigh_fighter',jet:'sleigh_fighter',cas:'sleigh_fighter',bomber:'cargo_sleigh',airlift:'cargo_sleigh',awacs:'cargo_sleigh',heavyBomber:'cargo_sleigh',
  fishing:'narwhal_patrol',boat:'narwhal_patrol',corvette:'narwhal_patrol',frigate:'icebreaker',ship:'icebreaker',tender:'icebreaker',cruiser:'iceberg_fortress',battleship:'iceberg_fortress',sub:'narwhal_patrol',
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  lot:[.912,.5,.728],
  hq:'castle',home:'cottage',flats:'advent',office:'listening_post',farm:'reindeer_stable',lumber:'gift_market',mine:'cocoa_derrick',oil:'cocoa_derrick',refinery:'cocoaworks',market:'gift_market',university:'castle',
  camp:'nutcracker_barracks',academy:'nutcracker_barracks',garage:'sleigh_hangar',mill:'toy_factory',works:'toy_factory',heliport:'sleigh_hangar',port:'ice_dock',shipyard:'candy_crane',armory:'nutcracker_barracks',repair:'toy_factory',hospital:'cottage',
  guard:'candy_tower',bunker:'candy_tower',samSite:'candy_tower',coastal:'candy_tower',lab:'listening_post',fort:'nutcracker_barracks',fieldRepair:'cottage',
 },
}
