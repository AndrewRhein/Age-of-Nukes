// The Cordero Cartel: a made-up crime family from a made-up country. Real
// proportions, worn paint, and jokes that stay in the names and the signs.
// How a civ is put together: civs/README.md
const shades=[-1,1].map(s=>({on:'head',shape:'box',at:[.102,.035,s*.04],size:[.03,.035,.062],color:'#101214'}))
const chain=[{on:'chest',shape:'box',at:[.135,.3,0],size:[.02,.035,.15],color:'#c99a35'},{on:'chest',shape:'box',at:[.14,.22,0],size:[.025,.07,.05],color:'#c99a35'}]
// Magazine pouches and a radio on the chest.
const pouches=[...[-.09,0,.09].map(z=>({on:'spine',shape:'box',at:[.15,.12,z],size:[.055,.13,.075],color:'#2b2c26'})),{on:'chest',shape:'box',at:[.05,.33,-.15],size:[.06,.13,.05],color:'#17181a'}]

export default {
 name:'Cordero Cartel',
 title:'Totally Legitimate Business',
 // --- what makes it play differently -----------------------------------------
 // Chosen for the computer player, which likes to raid, swarm and build: about
 // half as many attacks again as a nation without bonuses.
 bonuses:[
  {who:['humvee','lav','apc','lightTank','aa','trade'],speed:10},
  {who:'infantry',cost:-10},
  {who:'drones',cost:-15},
  {who:['tank','heavyTank'],health:-8},
  {who:'ships',health:-8},
  {who:'planes',damage:-5},
 ],
 perks:{moneyPerBuilding:8,factorySpeed:5},
 specialUnits:['shahed','kamikaze'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'The Hacienda',home:'Safe House',flats:'Hillside Towers',office:'Cordero Holdings S.A.',farm:'Legitimate Coffee Farm',field:'Coffee Field',lumber:'Unlicensed Sawmill',mine:'Quarry, No Questions',
  oil:'Borrowed Oil Well',refinery:'Midnight Refinery',market:'Import / Export',university:'Creative Accounting School',townCenter:"Mayor's Office (Paid For)",camp:'Iron Lamb Gym',academy:'Team Building Center',
  garage:'Chop Shop',mill:'Custom Body Shop',works:'Fireworks Factory',airport:'Jungle Airstrip',heliport:'Rooftop Helipad',port:'Fishing Co-op',shipyard:'Boat Shed 9',armory:'Gift Shop',
  repair:'Sparkle Car Wash',hospital:'Cash-Only Clinic',guard:'Neighborhood Watch',bunker:'Toll Booth',atGun:'Roadblock',flak:'No-Fly Zone',samSite:'Air Rights Office',coastal:'Beach House with a View',lab:'Customer Research',
  reinforced:'Compound Wall',gate:'Checkpoint',fort:'The Prison He Built Himself',fieldRepair:'Shade-Tree Mechanic',silo:'Final Offer',
  worker:'Unpaid Intern',trade:'Coffee Truck',fishing:'Night Fisherman',cargo:'Cordero Line Freighter',rifle:'Associate',mg:'Negotiator',rocket:'Toll Collector',manpad:'Birdwatcher',
  sniper:'Long-Distance Caller',mortar:'Fireworks Guy',medic:'Veterinarian',engineer:'Tunnel Engineer',scout:'Lookout',dog:'Retired Customs Dog',operator:'Cousin with a Drone',special:'Head of Human Resources',flamer:'Document Disposal',
  humvee:'Company Truck',lav:'Armored Withdrawal',apc:'The Family Van',lightTank:'Police Auction',tank:'One Previous Owner',heavyTank:'Zoning Dispute',destroyer:'Long Haul',flameTank:'Crop Insurance',
  arty:'Noise Complaint',mlrs:'Fireworks Permit',aa:'Party Bus',sam:'Same-Day Flowers',radar:'Action 9 News',recovery:'Repo Man',
  drone:'Nosy Neighbor',fpv:'Angry Neighbor',strikeDrone:'Unlicensed Pilot',shahed:'Return to Sender',apache:'Golden Parachute',lift:'Charter Flight',fighter:'Air Show Surplus',jet:'Business Class',cas:'Crop Duster',bomber:'Lost Luggage',airlift:'Duty Free',awacs:'Weather Survey',kamikaze:'One-Way Ticket',
  boat:'Go-Fast',landing:'Car Ferry',corvette:'Midlife Crisis',frigate:'Tax Write-Off',ship:'Nothing to Declare',cruiser:'Plausible Deniability',battleship:'The Retirement Plan',sub:'Under the Table',missileSub:'Offshore Account',carrier:'Free Port',tender:'Small Favor',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  everyone:{skin:'#a8754f',hair:'#1c1613',shirt:'#6d6a5a',trousers:'#4a5064',boots:'#2a211b',belt:'#1d1a18',sash:null,scarf:'team',weaponColor:['#26282a','#5a3d26']},
  rifle:{trousers:'#4a4c48',shirt:'#8a8372',vest:'#3d412f',hat:'cap',hatColor:'#1d1f20',hatBand:'team',extra:pouches},
  mg:{shirt:'#d5cfbf',sleeves:'#a8754f',vest:'#2a2b2b',trousers:'#5a5648',hair:'#1c1613',beard:'#1c1613',beardLength:.8,bulk:1.16,belly:.4,badge:'team',extra:[...shades,...chain]},
  rocket:{hat:'helmet',hatColor:'#b98a22',shirt:'#5b5e52',vest:'#c46a1c',trousers:'#3f4447',stripes:null,hatBand:'team'},
  manpad:{hat:'straw',hatColor:'#a98f5c',hatBand:'team',shirt:'#7c8260',vest:'#5a4d34',trousers:'#5a5648'},
  sniper:{hat:'hood',hatColor:'#3f4630',coat:'#4a5238',shirt:'#3f4630',trousers:'#3f4630',scarf:'team'},
  mortar:{hat:'cap',hatColor:'#6e5a33',hatBand:'team',shirt:'#cfc7b2',apron:'#6b4f33',belly:.7,moustache:'#1c1613',bulk:1.08},
  medic:{shirt:'#8fa79b',coat:'#d9d5c8',trousers:'#4a4c48',glasses:'#1a1a1a',hair:'#8d8a82',badge:'team'},
  engineer:{hat:'helmet',hatColor:'#cfc9b8',hatBand:'team',shirt:'#6b5a40',vest:'#4a3b2a',trousers:'#4d463a',beard:'#1c1613',beardLength:.6},
  scout:{hat:'cap',hatColor:'team',shirt:'#b9b4a4',trousers:'#55503f',boots:'#c9c4b6',height:.97,extra:shades},
  operator:{hat:'headband',hatBand:'team',shirt:'#33363a',vest:'#4b4f45',trousers:'#4a5064',glasses:'#101214',extra:shades},
  special:{height:1.05,bulk:1.06,coat:'#d8d1be',shirt:'#24262a',trousers:'#d8d1be',boots:'#5a3420',hat:'cowboy',hatColor:'#e0d9c6',hatBand:'team',moustache:'#1c1613',badge:'#c99a35',extra:[...shades,...chain]},
  flamer:{hat:'hood',hatColor:'#5a5648',shirt:'#6a6452',trousers:'#6a6452',gloves:'#2a211b',pack:'#6e4534',glasses:'#101214'},
 },
 workers:{
  everyone:{skin:'#a8754f',hair:'#1c1613',shirt:'#8b8671',trousers:'#4a5064',boots:'#3b2f25',hat:'cap',hatColor:'team',belt:'#3b2a1f'},
  builder:{hat:'helmet',hatColor:'#c79a2a',hatBand:'team',vest:'#a9601e',shirt:'#8b8671'},
  farmer:{hat:'straw',hatColor:'#a98f5c',hatBand:'team',shirt:'#cfc7b2'},
  miner:{hat:'helmet',hatColor:'#8a8d8b',hatBand:'team',shirt:'#5b5548',beard:'#1c1613'},
  lumberjack:{hat:'cowboy',hatColor:'#6b4c30',hatBand:'team',shirt:'#6b3a2a',moustache:'#1c1613'},
 },
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:'technical',lav:'cashtruck',apc:'monster',trade:'coffeetruck',lightTank:'policecar6',tank:'surplus',heavyTank:'dozer',destroyer:'semi',flameTank:'cropburner',
  arty:'noisecomplaint',mlrs:'fireworks',aa:'partybus',sam:'flowertruck',radar:'newsvan',recovery:'repoman',
  drone:'quad4',strikeDrone:'twinboom',shahed:'delta',apache:'execcopter',lift:'heavylift',fighter:'fighterd',jet:'bizjet',cas:'cropduster',bomber:'prophauler',airlift:'dutyfree',awacs:'raydome',kamikaze:'oldjet',
  fishing:'nightfisher',boat:'gofast',landing:'carferry',corvette:'midlife',frigate:'writeoff',ship:'declare',cruiser:'deniability',battleship:'retirement',tender:'tug',cargo:'importexport',carrier:'freeport',sub:'narcosub',
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  lot:[.912,.5,.728],
  hq:'hacienda',townCenter:'mayor',home:['safehouse1','safehouse2','safehouse3'],flats:'towers',office:'holdings',farm:'coffeefarm',lumber:'sawmill',mine:'quarry',oil:'borrowed',refinery:'midnight',market:'importexp',university:'accounting',
  camp:'gym',academy:'teambuilding',garage:'chopshop',mill:'bodyshop',works:'fireworksf',heliport:'crowpad',port:'coop',shipyard:'boatshed',armory:'giftshop',repair:'carwash',hospital:'clinic',
  guard:'watchtower',bunker:'tollbooth',samSite:'airrights',coastal:'beachhouse',lab:'research',fort:'prison',fieldRepair:'shadetree',
 },
}
