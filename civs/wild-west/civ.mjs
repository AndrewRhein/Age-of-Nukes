// Wild West. How a civ is put together: civs/README.md
// The trooper's horse, hung on his hips: body, neck, head, mane, tail, legs, saddle cloth.
const horse=(coat,dark)=>[
 {on:'hips',shape:'ball',at:[.05,-.2,0],size:[1.35,.52,.46],color:coat},{on:'hips',shape:'ball',at:[-.42,-.14,0],size:[.56,.56,.5],color:coat},{on:'hips',shape:'ball',at:[.5,-.14,0],size:[.5,.56,.44],color:coat},
 {on:'hips',shape:'cylinder',at:[.76,.15,0],size:[.24,.66,.19],turn:[0,0,-32],color:coat},{on:'hips',shape:'ball',at:[1.05,.4,0],size:[.5,.2,.18],turn:[0,0,-28],color:coat},{on:'hips',shape:'box',at:[.67,.22,0],size:[.09,.62,.05],turn:[0,0,-32],color:dark},
 ...[-1,1].map(s=>({on:'hips',shape:'cone',at:[.92,.55,s*.06],size:[.06,.14,.05],color:coat})),
 {on:'hips',shape:'cone',at:[-.72,-.28,0],size:[.14,.6,.14],turn:[0,0,162],color:dark},
 ...[[.5,-1,14],[.5,1,-10],[-.46,-1,-12],[-.46,1,10]].flatMap(([x,s,lean])=>[{on:'hips',shape:'cylinder',at:[x,-.55,s*.14],size:[.13,.62,.12],turn:[0,0,lean],color:coat},{on:'hips',shape:'box',at:[x+lean*.006,-.85,s*.14],size:[.13,.12,.12],color:dark}]),
 {on:'hips',shape:'box',at:[-.03,-.04,0],size:[.5,.2,.5],color:'team'},
]
export default {
 name:'Wild West',
 title:'High Noon',
 // --- what makes it play differently -----------------------------------------
 bonuses:[
  {who:'infantry',speed:10,cost:-10},
  {who:'artillery',range:8},
  {who:'planes',health:-10},
 ],
 perks:{oil:10},
 specialUnits:['superArty','lancer','warDog'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'Saloon and Jail',home:'Log Cabin',flats:'Grand Hotel',office:'Assay Office',farm:'Longhorn Barn',field:'Three Sisters Field',lumber:'Timber Company',mine:'Gold Diggings',
  oil:'Bronco Oil Well',refinery:'Moonshine Refinery',market:'Trading Post',university:'Saloon of Higher Learning',townCenter:'Main Street',camp:'Lodge Camp',academy:'Council Lodge',
  garage:'Tanks & Tack',mill:'War Wagon Works',works:'Big Bang Distillery',airport:'Buzzard Air Strip',heliport:'Hotel Helipad',port:'Bait & Ammo',shipyard:'Riverboat Landing',armory:'Powder Store',
  repair:'Buzzard Air Repairs',hospital:"Doc's Tonic Hotel",guard:'Hat Tower',bunker:'Gatling Hat',atGun:'Cannon Pit',flak:'Sky Gun Pit',samSite:'Rocket Hat',coastal:'Harbor Hat',lab:'Telegraph Office',
  reinforced:'Ironwood Palisade',gate:'Palisade Gate',fort:'Great Lodge',fieldRepair:'Wheelwright',
  worker:'Prospector',trade:'Chuck Wagon',fishing:'Fishing Canoe',cargo:'Cargo Steamboat',rifle:'Gunslinger',mg:'Gatling Granny',rocket:'Dynamite Archer',manpad:'Sky Archer',
  sniper:'Buffalo Robe Marksman',mortar:'Bean-Pot Cook',medic:'Snake-Oil Doctor',engineer:'Powder Prospector',scout:'Trail Scout',dog:'Prairie Hound',operator:'Hat Wrangler',special:'Moustache Marshal',flamer:'Moonshine Dragon',
  raider:'Barroom Brawler',breacher:'Safe Cracker',lancer:'Cavalry Trooper',warDog:'Ranch Mastiff',
  humvee:'Plains Rider',lav:'Express Stagecoach',apc:'Armored Stagecoach',lightTank:'Light War Wagon',tank:'War Wagon',heavyTank:'Iron Buffalo',destroyer:'Tank-Buster Wagon',flameTank:'Firewater Wagon',
  arty:'Six-Shooter Siege Gun',mlrs:'Thunder Quiver',aa:'Windmill Gatling',sam:'Twister Battery',radar:'Smoke Signal Wagon',recovery:'Wrecker Wagon',superArty:'The Big Iron',
  drone:'Hat Scout',fpv:'Angry Hornet',strikeDrone:'Ten-Gallon Bomber',apache:'Flying Outhouse',lift:'Double-Wide Outhouse',fighter:'Eagle Interceptor',jet:'War Eagle',cas:'Diving Eagle',bomber:'Sky Saloon',airlift:'Sky Hotel',awacs:'High Lookout Saloon',
  boat:'Steam War Canoe',landing:'Landing Barge',corvette:'Great War Canoe',frigate:'Paddle Gunboat',ship:'Ironclad Riverboat',cruiser:'Floating Fort',battleship:'Mississippi Monster',sub:'Whiskey Barrel Sub',missileSub:'Barrel-Proof Sub',carrier:'Eagle Raft Carrier',tender:'Tinker Steamboat',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  everyone:{hat:'cowboy',shirt:'#c9b98f',trousers:'#4a4238',boots:'#3a2618',belt:'#2a1a10',weapon:'lever'},
  rifle:{coat:'#6b5638',scarf:'team',moustache:'#2a1d14'},
  mg:{hat:'hood',hatColor:'team',skirt:'team',shirt:'team',collar:'#e5e0d2',hair:'#cfcac0',glasses:'#b08a3c',weapon:'gatling',apron:'#e5e0d2'},
  rocket:{hat:'feather',hair:'#1d1612',longHair:true,shirt:'#a87b48',trousers:'#a87b48',weapon:'bow',vest:'#d8cba8',sash:'team'},
  manpad:{hat:'feather',hair:'#1d1612',longHair:true,shirt:'#8a5a34',trousers:'#a87b48',weapon:'bow',cape:'team'},
  sniper:{hat:'fur',cape:'#5a3e26',shirt:'#a87b48',trousers:'#a87b48',weapon:'longrifle',longHair:true,hair:'#1d1612',sash:'team'},
  mortar:{hat:'chef',belly:1,apron:'#e5dcc4',shirt:'#8a2a20',moustache:'#3b2c22',scarf:'team',weapon:null},
  medic:{hat:'top',coat:'#33302b',beard:'#d8d2c4',shirt:'#e5e0d2',scarf:'team',weapon:null},
  engineer:{hatColor:'#7a6040',beard:'#cfcabd',beardLength:1.4,shirt:'#8a2a20',vest:'#5a4028',scarf:'team'},
  scout:{hat:'feather',hair:'#1d1612',longHair:true,shirt:'#a87b48',trousers:'#a87b48',weapon:'longrifle',vest:'team'},
  operator:{vest:'team',shirt:'#e5e0d2',glasses:'#b08a3c'},
  special:{hatColor:'#e5dcc4',vest:'team',shirt:'#e5e0d2',moustache:'#2a1d14',badge:'#d9b04a',trousers:'#2a2826'},
  flamer:{coat:'#4a3222',scarf:'team',beard:'#8a4a22',pack:'#9a4f28',weaponColor:['#9a4f28','#3a3836']},
  raider:{hat:'bowler',shirt:'#e5e0d2',vest:'#5a2a20',sleeves:'#e5e0d2',moustache:'#2a1d14',trousers:'#2a2826',sash:'team',weapon:'club'},
  breacher:{hat:'bowler',coat:'#2c2a28',beard:'#2a1d14',pack:'#5a4028',scarf:'team',weapon:'hammer',bulk:1.15},
  lancer:{hatColor:'#2c3a52',shirt:'#3a4a66',trousers:'#8a9098',boots:'#1d1713',gloves:'#d8c48a',scarf:'team',moustache:'#8a4a22',stripes:null,weapon:'lance',extra:horse('#7a4a28','#2a1a10')},
 },
 workers:{
  everyone:{hat:'cowboy',hatColor:'#7a6040',beard:'#cfcabd',shirt:'#8a2a20',trousers:'#4e5a6a',boots:'#3a2618',scarf:'team',belt:'#2a1a10'},
  farmer:{hat:'straw',shirt:'#c9b98f',beard:null,vest:'team'},
  lumberjack:{hat:'fur',shirt:'#7a2a20',vest:'#3a2c1e',beard:'#5a3a22'},
 },
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:{file:'plains_rider',size:1.1},lav:{file:'stagecoach',size:1.5},apc:{file:'stagecoach',size:1.75},trade:'chuck_wagon',
  lightTank:'light_wagon',tank:'war_wagon',destroyer:'war_wagon',flameTank:'war_wagon',heavyTank:'iron_buffalo',
  arty:'six_shooter',superArty:'six_shooter',mlrs:{file:'quiver',size:1.15},aa:{file:'flak_mill',size:1.15},sam:{file:'quiver',size:1.1},radar:{file:'smoke_wagon',size:1.1},recovery:{file:'smoke_wagon',size:1.1},
  drone:'hat_drone',strikeDrone:'hat_drone',apache:'outhouse',lift:{file:'outhouse',size:1.15},fighter:'war_eagle',jet:'war_eagle',cas:'war_eagle',bomber:'sky_saloon',airlift:'sky_saloon',awacs:'sky_saloon',heavyBomber:'sky_saloon',
  fishing:'war_canoe',boat:'war_canoe',corvette:'war_canoe',frigate:'riverboat',ship:'riverboat',battleship:'riverboat',tender:'riverboat',cruiser:'river_fort',sub:'barrel_sub',
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  lot:[.912,.5,.728],
  hq:'saloon',home:'cabin',flats:'grand_hotel',office:'telegraph',farm:'longhorn_barn',lumber:'trading_post',mine:'cabin',oil:'bronco_well',refinery:'moonshine',market:'trading_post',university:'saloon',
  camp:'lodges',academy:'lodges',garage:'workshop',mill:'workshop',works:'moonshine',heliport:'grand_hotel',port:'bait_shop',shipyard:'riverboat_landing',armory:'longhorn_barn',repair:'buzzard_air',hospital:'grand_hotel',
  guard:'hat_tower',bunker:'hat_tower',samSite:'hat_tower',coastal:'hat_tower',lab:'telegraph',fort:'lodges',fieldRepair:'workshop',
 },
}
