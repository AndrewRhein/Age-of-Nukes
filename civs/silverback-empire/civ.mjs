// Silverback Empire. How a civ is put together: civs/README.md
// What makes a soldier an ape: a muzzle, a heavy brow, ears and fur.
const face=(fur,skin,more=[])=>[
 {on:'head',shape:'ball',at:[.1,.03,0],size:[.17,.13,.17],color:skin},
 {on:'head',shape:'ball',at:[.165,.052,0],size:[.05,.045,.09],color:'#2a211c'},
 {on:'head',shape:'ball',at:[.09,.137,0],size:[.075,.05,.2],color:fur},
 ...[-1,1].map(s=>({on:'head',shape:'ball',at:[0,.085,s*.125],size:[.05,.1,.07],color:skin})),
 ...more,
]
const chimp={skin:'#9a7c60',hair:'#4a3222',shirt:'#4a3222',trousers:'#4a3222',boots:'#6b5442',gloves:'#6b5442',extra:face('#4a3222','#a98a6c')}
const crest=[{on:'head',shape:'ball',at:[-.03,.2,0],size:[.2,.16,.1],color:'#2b2420'},{on:'chest',shape:'ball',at:[-.1,.1,0],size:[.22,.36,.42],color:'#8f8d88'}]
const gorilla={skin:'#57483f',hair:'#2b2420',shirt:'#2b2420',trousers:'#2b2420',boots:'#4a3d35',gloves:'#4a3d35',bulk:1.32,height:1.04,extra:face('#2b2420','#5a4a40',crest)}
const orang={skin:'#6a5344',hair:'#9c4f1f',shirt:'#9c4f1f',trousers:'#9c4f1f',boots:'#6a5344',gloves:'#6a5344',beard:'#9c4f1f',bulk:1.15,extra:face('#9c4f1f','#6a5344',[-1,1].map(s=>({on:'head',shape:'ball',at:[.05,.05,s*.105],size:[.1,.17,.09],color:'#6a5344'})))}

export default {
 name:'Silverback Empire',
 title:'Monkey See, Monkey Do',
 // --- what makes it play differently -----------------------------------------
 bonuses:[
  {who:'infantry',health:10,speed:5},
  {who:'tanks',health:5},
  {who:'planes',damage:-10},
  {who:'ships',speed:-5},
 ],
 perks:{copiedResearch:25},
 specialUnits:['superTank','brute','shield'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'Temple of the Big Ape',home:'Treehouse',flats:'Tree & Breakfast',office:'Word Office',farm:'Banana Barn',field:'Banana Patch',lumber:'Branch Office',mine:'Ape Mouth Mine',
  oil:'Gorilla Wheel Pump',refinery:'Banana Oil Press',market:'Banana Exchange',university:'School of Typing',townCenter:'Watering Hole',camp:'Monkey Bar Barracks',academy:'Silverback Academy',
  garage:'Monkey Wrench Garage',mill:'Monkey Wrench Works',works:'Mashing Vats',airport:'Peel Strip',heliport:'Treetop Pad',port:'Bamboo Pier',shipyard:'Outrigger Yard',armory:'Coconut Store',
  repair:'Treetop Workshop',hospital:'Vine Street Clinic',guard:'Totem of Guards',bunker:'Loud Totem',atGun:'Coconut Gun Pit',flak:'Flying Fruit Pit',samSite:'Listening Totem',coastal:'Harbor Totem',lab:'Bureau of Typists',
  reinforced:'Temple Wall',gate:'Bamboo Gate',fort:'Fort Knuckle',fieldRepair:'Wrench Tent',silo:'The Final Banana',
  worker:'Chimp Laborer',trade:'Banana Trike',fishing:'Fishing Outrigger',cargo:'Fruit Freighter',rifle:'Chimp Rifleman',mg:'Gorilla Gunner',rocket:'Bazooka Chimp',manpad:'Fruit Slinger',
  sniper:'Canopy Sniper',mortar:'Coconut Lobber',medic:'Witty Doctor',engineer:'Wrench Monkey',scout:'Vine Runner',dog:'Watch Baboon',operator:'Drone Wrangler',special:'Old Silverback',flamer:'Pepper Breather',
  raider:'Club Chimp',breacher:'Coconut Cracker',brute:'Gorilla Brawler',shield:'Turtleshell Guard',
  humvee:'Knuckle Runner',lav:'Barrel Scout',apc:'Barrel Bus',lightTank:'Barrel Tankette',tank:'Stoneface Tank',heavyTank:'Temple Tank',destroyer:'Stoneface Hunter',flameTank:'Pepper Tank',
  arty:'Coconut Howitzer',mlrs:'Banana Barrage',aa:'Typewriter Flak',sam:'Top Banana Battery',radar:'Gong Wagon',recovery:'Scrap Wagon',superTank:'The Crowned Colossus',
  drone:'Coconut Scout',fpv:'Angry Fig',strikeDrone:'Coconut Bomber',apache:'Coconut Copter',lift:'Big Coconut',fighter:'Peel Interceptor',jet:'Peel Fighter',cas:'Banana Splitter',bomber:'Treehouse Bomber',airlift:'Flying Treehouse',awacs:'Lookout Treehouse',heavyBomber:'Bunch Bomber',
  boat:'Gun Outrigger',landing:'Log Lander',corvette:'War Outrigger',frigate:'Junglecraft Frigate',ship:'Temple Ship',cruiser:'Jungle Isle',battleship:'Great Temple Ship',sub:'Desert Island Sub',missileSub:'Volcano Island Sub',carrier:'Peel Carrier',tender:'Bamboo Tender',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  everyone:{...chimp,belt:'#4a2c19',weaponColor:['#6b4526','#3a3836']},
  rifle:{hat:'helmet',hatColor:'team',hatBand:'#3a3836',sash:'team'},
  mg:{...gorilla,vest:'team',weapon:'gatling'},
  rocket:{hat:'headband',hatBand:'team',sash:'team',weapon:'tube',weaponColor:['#c79a22','#5b4a1c']},
  manpad:{hat:'feather',hatColor:'#5e8430',hatBand:'team',cape:'team',weapon:'tube',weaponColor:['#4b321f','#a58a45']},
  sniper:{hat:'hood',hatColor:'#3a6a24',hatBand:'#5e8430',cape:'#3a6a24',scarf:'team',weapon:'longrifle'},
  mortar:{...orang,belly:.8,apron:'#c4b490',scarf:'team'},
  medic:{...orang,hat:'cap',hatColor:'#e5dcc4',hatBand:'#b3231d',glasses:'#c79a32',vest:'#e5dcc4',scarf:'team'},
  engineer:{hat:'cap',hatColor:'team',vest:'#5a3420',glasses:'#c79a32',sash:'team'},
  scout:{hat:'headband',hatBand:'team',sash:'team',height:.94,weapon:'bow'},
  operator:{glasses:'#c79a32',vest:'team',hat:'cap',hatColor:'#5a3420',hatBand:'team'},
  special:{...gorilla,height:1.1,bulk:1.4,hat:'crown',cape:'team',beard:'#8f8d88',weapon:'blunderbuss'},
  flamer:{...gorilla,scarf:'team',pack:'#8f1f1a',hat:'horned',hatColor:'#6c6d6a',hatBand:'team',weaponColor:['#8f1f1a','#3a3836']},
  raider:{hat:'headband',hatBand:'team',sash:'team',vest:'#5a3420',weapon:'club'},
  breacher:{...gorilla,hat:'helmet',hatColor:'#6b5442',hatBand:'team',sash:'team',weapon:'hammer'},
  // Bare fists, as broad as he is tall, with the silver saddle of an old male.
  brute:{...gorilla,height:1.2,bulk:1.85,hat:null,belt:'#4a2c19',sash:'team',weapon:'fists',extra:[...gorilla.extra,
   ...[-1,1].map(s=>({on:'chest',shape:'ball',at:[0,.2,s*.3],size:[.34,.34,.3],color:'#2b2420'})),
   ...['leftHand','rightHand'].flatMap(on=>[{on,shape:'ball',at:[.02,-.06,0],size:[.24,.26,.22],color:'#4a3d35'},{on,shape:'cylinder',at:[0,.06,0],size:[.2,.1,.2],color:'team'}]),
  ]},
  shield:{...orang,hat:'helmet',hatColor:'#5e8430',hatBand:'team',weapon:'club',extra:[...orang.extra,{on:'leftHand',shape:'ball',at:[.1,0,0],size:[.14,.8,.66],color:'#4b6a2c'},{on:'leftHand',shape:'ball',at:[.15,0,0],size:[.1,.3,.24],color:'team'}]},
 },
 workers:{
  everyone:{...chimp,vest:'team',belt:'#4a2c19'},
  farmer:{...orang,hat:'straw',vest:'team'},
  miner:{...gorilla,hat:'helmet',hatColor:'#c79a22',vest:'team'},
  lumberjack:{hat:'headband',hatBand:'team',sash:'team',vest:null},
 },
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:{file:'knuckle_runner',size:1.05},lav:{file:'barrel_bus',size:1.05},apc:{file:'barrel_bus',size:1.2},trade:'banana_cart',
  lightTank:'barrel_tankette',tank:'silverback_tank',destroyer:'silverback_tank',flameTank:'silverback_tank',heavyTank:'temple_tank',superTank:'temple_tank',
  arty:'coconut_gun',mlrs:{file:'banana_rack',size:1.1},aa:{file:'typewriter_flak',size:1.12},sam:{file:'banana_rack',size:1.05},radar:{file:'scrap_wagon',size:1.1},recovery:{file:'scrap_wagon',size:1.1},
  drone:'coco_drone',strikeDrone:'coco_drone',apache:'coconut_copter',lift:{file:'coconut_copter',size:1.12},fighter:'peel_fighter',jet:'peel_fighter',cas:'peel_fighter',bomber:'treehouse_blimp',airlift:'treehouse_blimp',awacs:'treehouse_blimp',heavyBomber:'treehouse_blimp',
  fishing:'outrigger',boat:'outrigger',corvette:'outrigger',frigate:'temple_ship',ship:'temple_ship',battleship:'temple_ship',tender:'temple_ship',cruiser:'jungle_isle',sub:'island_sub',
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  lot:[.912,.5,.728],
  hq:'temple',home:['treehouse','hut'],flats:'treetower',office:'typingpool',farm:'barn',lumber:'market',mine:'apemine',oil:'wheelpump',refinery:'press',market:'market',university:'typingpool',
  camp:'barracks',academy:'barracks',garage:'workshop',mill:'workshop',works:'press',heliport:'treepad',port:'dock',shipyard:'dock',armory:'barn',repair:'treepad',hospital:'treetower',
  guard:'totem',bunker:'totem',samSite:'totem',coastal:'totem',lab:'typingpool',fort:'barracks',fieldRepair:'workshop',
 },
}
