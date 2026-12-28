// Pirates. How a civ is put together: civs/README.md
const patch=[{on:'head',shape:'ball',at:[.112,.1,.04],size:[.035,.055,.055],color:'#14110f'},{on:'head',shape:'cylinder',at:[.012,.112,0],size:[.232,.014,.205],color:'#14110f',turn:[22,0,0]}]
const earring=[{on:'head',shape:'ball',at:[.01,.02,.1],size:[.028,.034,.028],color:'#d9a732'}]
// A parrot for the right shoulder: body, head, beak, tail and wings.
const parrot=(body,wing,head=body)=>[
 {on:'chest',shape:'ball',at:[0,.35,.2],size:[.1,.18,.1],color:body},{on:'chest',shape:'ball',at:[.02,.46,.2],size:[.095,.095,.09],color:head},
 {on:'chest',shape:'cone',at:[.075,.45,.2],size:[.045,.06,.045],color:'#1c1814',turn:[0,0,-115]},{on:'chest',shape:'box',at:[-.075,.23,.2],size:[.03,.2,.05],color:wing,turn:[0,0,-25]},
 ...[-1,1].map(s=>({on:'chest',shape:'ball',at:[-.02,.35,.2+s*.045],size:[.09,.14,.03],color:wing})),
 ...[-1,1].map(s=>({on:'chest',shape:'ball',at:[.055,.475,.2+s*.032],size:[.022,.022,.022],color:'#14110f'})),
]
// Blackbeard lit slow matches under his hat, so that he smoked.
const matches=[-1,1].flatMap(s=>[{on:'head',shape:'cylinder',at:[.06,.0,s*.115],size:[.016,.13,.016],color:'#7a6a4a',turn:[s*25,0,0]},{on:'head',shape:'ball',at:[.06,-.065,s*.145],size:[.04,.04,.04],color:'#ff7a1c'}])

const cutlass=[
 {on:'hips',shape:'box',at:[-.13,-.2,.17],size:[.055,.5,.02],color:'#c9c4b6',turn:[0,0,-28]},{on:'hips',shape:'box',at:[-.235,-.425,.17],size:[.05,.12,.02],color:'#c9c4b6',turn:[0,0,-48]},
 {on:'hips',shape:'ball',at:[-.005,.03,.18],size:[.13,.05,.09],color:'#d9a732',turn:[0,0,-28]},{on:'hips',shape:'cylinder',at:[.03,.1,.18],size:[.035,.13,.035],color:'#4a2c19',turn:[0,0,-28]},
]

export default {
 name:'Pirates',
 title:'Finders Keepers',
 // --- what makes it play differently -----------------------------------------
 bonuses:[
  {who:'ships',speed:10,damage:10},
  {who:'infantry',speed:5},
  {who:'defenses',health:-10},
  {who:'planes',speed:-5},
 ],
 perks:{trade:15},
 specialUnits:['heavyBomber'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'Skull Keep',home:'Landlubber House',flats:"Davy Jones' Lockers",office:'Booty & Co.',farm:'Scurvy Prevention Barn',field:'Lime Patch',lumber:'Plank & Sons',mine:'X Marks the Spot',
  oil:'Old Peg Leg',refinery:'Grog Distillery',market:'Black Market',university:'School of Arrrts',townCenter:'The Bottomless Tankard',camp:'Hammock Barracks',academy:'Walk-the-Plank Academy',
  garage:'Bump & Bilge',mill:'Dragon Foundry',works:'No Smoking Powder Works',airport:'Gangplank Airfield',heliport:'X Marks the Landing Spot',port:'Fish & Ships',shipyard:'Galleon Yard',armory:'Cannonball Run',
  repair:'Hot Air Hospital',hospital:'Hook, Line & Stitcher',guard:"Crow's Nest",bunker:'Badly Parked Ship',atGun:'Long Tom Pit',flak:'Blunderbuss Flak',samSite:'Sardine Battery',coastal:'Crocodile Battery',lab:'All-Seeing Lighthouse',
  reinforced:'Rampart Wall',gate:'Portcullis',fort:'Fort Avast',fieldRepair:'Patch Tent',silo:"Davy Jones' Locker Key",
  worker:'Deckhand',trade:'Booty Wagon',fishing:'Shark Fisherman',cargo:'The Golden Goose',rifle:'Swashbuckler',mg:'Rail Gunner',rocket:'Shoulder Cannoneer',manpad:'Parrot Launcher',
  sniper:'One-Eyed Sniper',mortar:'Grog Lobber',medic:'Ship Surgeon',engineer:"Ship's Carpenter",scout:'Barefoot Boarder',dog:'Sea Dog',operator:'Bottle Whisperer',special:'Blackbeard',flamer:'Fire Breather',
  humvee:'Parrot Rider',lav:'Dry Land Rowboat',apc:'Chest Chomper',lightTank:'Hermit Crab Tank',tank:'Land Galleon',heavyTank:'Fort Turtle',destroyer:'Swordfish Destroyer',flameTank:"Blackbeard's Breath",
  arty:'Man Cannon',mlrs:'Pipe Organ of Doom',aa:"Rolling Crow's Nest",sam:'Flying Fish Launcher',radar:'Enormous Spyglass',recovery:"Captain's Other Hook",
  drone:'Message in a Bottle',fpv:'Rude Firework',strikeDrone:'Seagull of Doom',apache:'Cutlass Copter',lift:'Octocopter',fighter:'Parrot Ace',jet:'Stealth Manta',cas:'Pelican Gunship',bomber:'Hot Air Bomber',airlift:"Admiral's Bloomers",awacs:'The Floating Head',heavyBomber:'Sky Galleon',
  boat:'Shark Chariot',landing:'Bathtub of Doom',corvette:'The Black Sheep',frigate:'The Salty Dog',ship:'Skeleton Crew',cruiser:'The Flying Dutch Oven',battleship:"Queen Anne's Regret",sub:'The Kraken',missileSub:"The Kraken's Mother",carrier:'The Great White Grudge',tender:'The Patch Job',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  everyone:{skin:'#b07a55',hair:'#2f231a',shirt:'#d9cfb4',trousers:'#80664a',boots:'#3b2a1f',belt:'#5b3a22',sash:'team',weaponColor:['#6b4526','#3a3836']},
  rifle:{hat:'tricorn',hatColor:'#6b4526',hatBand:'team',vest:'#8e1f18',moustache:'#2f231a',extra:cutlass},
  mg:{hat:'headband',hatBand:'#b3281e',vest:'team',beard:'#8a3a16',beardLength:1.5,belly:.7,bulk:1.22,weapon:'gatling',extra:patch},
  rocket:{hat:'tricorn',hatColor:'#3a2a1e',hatBand:'team',vest:'#6e1f1a',pegLeg:true,weapon:'tube',weaponColor:['#7a5a2a','#3a3836']},
  manpad:{hat:'straw',hatBand:'team',shirt:'team',trousers:'#d9cfb4',weapon:'tube',weaponColor:['#3f7a34','#c79a22'],extra:parrot('#2f8f3a','#e0b12c')},
  sniper:{hat:'tricorn',hatColor:'#1d1a18',hatBand:'team',coat:'#5d7350',cape:'#4b5d40',weapon:'longrifle',extra:patch},
  mortar:{hat:'headband',hatBand:'team',belly:.9,apron:'#c4b490',beard:'#b8b2a4',sleeves:'#b3281e',bulk:1.12},
  medic:{hat:'cap',hatColor:'#e5dcc4',hatBand:'team',apron:'#e5dcc4',glasses:'#c79a32',hook:true,moustache:'#b8b2a4',hair:'#b8b2a4'},
  engineer:{hat:'headband',hatBand:'team',vest:'#8a5a30',beard:'#2f231a',pegLeg:true},
  scout:{hat:'headband',hatBand:'team',shirt:'#b3281e',boots:'#b07a55',trousers:'#d9cfb4',height:.94,longHair:true,extra:[...earring,...cutlass]},
  operator:{hat:'top',hatColor:'#5b6d9c',hatBand:'team',coat:'#5b6d9c',glasses:'#c79a32',extra:parrot('#c22a1e','#2456a8')},
  special:{height:1.12,bulk:1.28,coat:'#8a2219',shirt:'#d9cfb4',trousers:'#3a3431',hat:'tricorn',hatColor:'#14110f',hatBand:'#c79a32',hair:'#14110f',longHair:true,beard:'#14110f',beardLength:2,moustache:'#14110f',cape:'team',weapon:'blunderbuss',weaponColor:['#6b4526','#b08a3a'],extra:[...matches,...parrot('#c22a1e','#2456a8')]},
  flamer:{hat:'hood',hatColor:'#6e1f1a',shirt:'#6e1f1a',scarf:'team',pack:'#8a5a30',beard:'#c4551c',beardLength:1.4,hook:true,weaponColor:['#8f1f1a','#3a3836']},
 },
 workers:{
  everyone:{skin:'#b07a55',hair:'#2f231a',shirt:'#d9cfb4',stripes:'team',trousers:'#80664a',boots:'#3b2a1f',hat:'headband',hatBand:'team',sash:'team'},
  builder:{pegLeg:true,vest:'#8a5a30',beard:'#2f231a'},
  farmer:{hat:'straw',hatBand:'team',shirt:'#c79a22',stripes:null},
  miner:{hat:'tricorn',hatColor:'#3a2a1e',hatBand:'team',vest:'team',stripes:null,extra:patch},
  lumberjack:{shirt:'#b3281e',stripes:null,beard:'#8a3a16',belly:.6},
 },
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:'parrot_rider',lav:'rowboat_rig',apc:'chest_chomper',trade:'booty_wagon',lightTank:'hermit_tank',tank:'land_galleon',heavyTank:'turtle_fort',destroyer:'swordfish',flameTank:'blackbeard',
  arty:'man_cannon',mlrs:'organ',aa:'crows_nest',sam:'flying_fish',radar:'spyglass',recovery:'hook_crane',
  drone:'bottle_drone',strikeDrone:'bomb_gull',apache:'cutlass_copter',lift:'octocopter',fighter:'parrot_ace',jet:'manta',cas:'pelican',bomber:'balloon_bomber',airlift:'bloomers',awacs:'skull_balloon',heavyBomber:'sky_galleon',
  fishing:'dinghy',boat:'shark_chariot',landing:'bathtub',corvette:'sloop',frigate:'frigate',ship:'bone_galley',cruiser:'dutch_oven',battleship:'queen',tender:'tender',cargo:'golden_goose',carrier:'whale_carrier',sub:'kraken',
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  lot:[.912,.5,.728],
  hq:'keep',home:['home_boat','home_barrel','home_stilt'],flats:'lockers',office:'counting',farm:'grove',lumber:'planks',mine:'digsite',oil:'pegleg',refinery:'grog',market:'blackmarket',university:'arrrts',townCenter:'tavern',
  camp:'hammocks',academy:'plankschool',garage:'garage',mill:'foundry',works:'powder',heliport:'crowpad',port:'fishships',shipyard:'shipyard',armory:'ballstore',repair:'patchworks',hospital:'stitcher',
  guard:'lookout',bunker:'bowbunker',samSite:'fishrack',coastal:'gunfort',lab:'lighthouse',fort:'stockade',fieldRepair:'patchtent',
 },
}
