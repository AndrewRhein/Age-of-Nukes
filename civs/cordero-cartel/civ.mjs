// The Cordero Cartel: a made-up crime family from a made-up country. Real
// proportions, worn paint, and jokes that stay in the names and the signs.
// How a civ is put together: civs/README.md
// Clothes made of simple shapes. Forward, up, right in metres from each joint.
const T='team',SKIN='#a8754f',HAIR='#1c1613',GOLD='#c99a35'
const box=(on,at,size,color,turn)=>({on,shape:'box',at,size,color,turn}),ball=(on,at,size,color,turn)=>({on,shape:'ball',at,size,color,turn})
const tube=(on,at,size,color,turn)=>({on,shape:'cylinder',at,size,color,turn}),cone=(on,at,size,color,turn)=>({on,shape:'cone',at,size,color,turn})
const both=f=>[...f('l_',-1),...f('r_',1)]
const armband=(side='l_',c=T)=>tube(side+'upperarm',[0,-.2,0],[.15,.075,.15],c)
const shortSleeves=c=>both(p=>[ball(p+'upperarm',[0,-.01,0],[.2,.2,.2],c),tube(p+'upperarm',[0,-.11,0],[.178,.17,.178],c)])
const shorts=c=>[ball('hips',[0,-.01,0],[.34,.3,.4],c),...both(p=>[ball(p+'thigh',[0,-.02,0],[.22,.22,.22],c),tube(p+'thigh',[0,-.16,0],[.215,.3,.215],c)])]
const jacketTail=(c,b=1)=>tube('hips',[0,-.03,0],[.36*b,.2,.41*b],c)
const shades=[-1,1].map(s=>box('head',[.112,.1,s*.044],[.035,.042,.07],'#0f1113')).concat(both((p,s)=>[box('head',[.05,.108,s*.098],[.12,.014,.012],'#0f1113')]))
const chain=(b=1)=>[tube('chest',[.03*b,.215,0],[.27*b,.022,.27*b],GOLD,[0,0,-24]),box('chest',[.172*b,.13,0],[.025,.06,.05],GOLD)]
const bandana=[ball('head',[.05,.015,0],[.2,.15,.185],T),cone('head',[.105,-.06,0],[.1,.13,.13],T,[180,0,0])]
const neckerchief=[tube('chest',[0,.28,0],[.17,.045,.18],T,[0,0,-10]),cone('chest',[.125,.215,0],[.05,.11,.11],T,[180,0,-14])]
const plates=c=>[box('chest',[.165,.06,0],[.06,.27,.27],c),box('chest',[-.165,.06,0],[.06,.3,.29],c),...both((p,s)=>[box('chest',[0,.26,s*.1],[.3,.035,.055],c)]),...[-.09,0,.09].map(z=>box('chest',[.205,-.02,z],[.045,.12,.07],'#4c4a38'))]
const lapels=(c,b=1)=>both((p,s)=>[box('chest',[.178*b,.13,s*.055],[.03,.25,.05],c,[s*16,0,8])])
const collar=(c,b=1)=>both((p,s)=>[box('chest',[.105*b,.262,s*.07],[.09,.03,.075],c,[s*-22,s*24,-24])])
// Flowers scattered over an open shirt, front, back and sleeves.
const flowers=(cs,b=1)=>[[28,.02],[42,.17],[64,-.03],[80,.12],[118,.05],[150,.17],[176,.02],[205,.14],[236,.0],[262,.15],[284,.03],[306,.17],[326,.0]].map(([a,y],i)=>{const r=a*Math.PI/180;const k=Math.sqrt(1-((y-.095)/.225)**2);return ball('chest',[-.02+.151*b*k*Math.cos(r),y,.217*b*k*Math.sin(r)],[.07,.07,.07],cs[i%cs.length])}).concat(both((p,s)=>[ball(p+'upperarm',[.062,-.09,s*.03],[.06,.06,.06],cs[0]),ball(p+'upperarm',[-.02,-.14,s*.062],[.06,.06,.06],cs[1]),ball(p+'upperarm',[-.066,-.07,0],[.06,.06,.06],cs[2])]))
const pads=c=>both(p=>[ball(p+'shin',[.05,.0,0],[.1,.15,.13],c)])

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
  everyone:{skin:SKIN,hair:HAIR,shirt:'#6d6a5a',trousers:'#4a5064',boots:'#2a211b',belt:'#1d1a18',weaponColor:['#26282a','#33302b']},
  // Foot soldiers: cap, face bandana, plate carrier over a short-sleeved shirt, jeans, pale trainers.
  rifle:{hat:'cap',hatColor:'#22252a',hatBand:T,shirt:'#9a8f77',sleeves:SKIN,trousers:'#46536b',boots:'#46536b',
   extra:[...shortSleeves('#9a8f77'),...plates('#23262a'),...bandana,armband(),box('chest',[-.14,.33,-.09],[.04,.16,.04],'#17181a'),...both(p=>[ball(p+'foot',[.045,-.045,0],[.285,.13,.155],'#c9c4b6')])]},
  // The big one: white tank top, bare arms with ink, gold, ammunition belts.
  mg:{shirt:'#d9d4c6',sleeves:SKIN,trousers:'#33363a',hat:'headband',hatBand:T,hair:'#2a211b',beard:HAIR,beardLength:.3,bulk:1.2,belly:.45,height:1.05,
   extra:[...shades,...chain(1.15),...both((p,s)=>[ball(p+'upperarm',[0,-.03,0],[.205,.2,.205],SKIN),tube(p+'forearm',[0,-.06,0],[.122,.03,.122],'#2f3a40'),tube(p+'forearm',[0,-.12,0],[.112,.03,.112],'#2f3a40'),tube(p+'upperarm',[0,-.17,0],[.148,.03,.148],'#2f3a40')]),tube('l_forearm',[0,-.2,0],[.12,.06,.12],T),
    ...[-4,-3,-2,-1,0,1,2,3,4].map(i=>box('chest',[.2-.0035*i*i,.06+i*.048,-i*.043],[.045,.036,.075],i%2?'#b4883a':'#8f6a2a',[-42,0,0]))]},
  // Booth attendant: peaked cap, high-visibility vest, coin pouch.
  rocket:{hat:'cap',hatColor:T,hatBand:'#d9d4c6',shirt:'#8796a3',vest:'#c4611d',trousers:'#2f3640',moustache:HAIR,
   extra:[...both((p,s)=>[box('chest',[.17,.09,s*.095],[.03,.34,.045],'#d8d6c4',[0,0,6]),box('chest',[-.16,.09,s*.095],[.03,.34,.045],'#d8d6c4',[0,0,-6])]),tube('spine',[0,.02,0],[.325,.05,.385],'#d8d6c4'),box('hips',[.17,-.05,.09],[.09,.14,.16],'#3b2a1f'),armband('l_'),armband('r_')]},
  // Safari: bush hat, pocket vest, shorts, long socks, binoculars.
  manpad:{hat:'straw',hatColor:'#8b7a50',hatBand:T,shirt:'#b3a67e',sleeves:SKIN,vest:'#6d6440',trousers:SKIN,boots:'#8b8262',glasses:'#1a1a1a',beard:'#8d8a82',beardLength:.4,hair:'#8d8a82',
   extra:[...shorts('#7d7148'),...shortSleeves('#b3a67e'),...both((p,s)=>[box('chest',[.165,.12,s*.11],[.05,.08,.09],'#57502f'),box('chest',[.165,.0,s*.11],[.055,.1,.1],'#57502f'),tube('chest',[.215,.06,s*.035],[.055,.12,.055],'#17181a',[0,0,12]),tube(p+'shin',[0,-.16,0],[.15,.045,.15],T),ball(p+'foot',[.045,-.05,0],[.285,.13,.155],'#4a3322')]),...neckerchief]},
  // Jungle hat, wrapped face, a suit of leaves.
  sniper:{hat:'bowler',hatColor:'#46502f',hatBand:T,shirt:'#4a5232',trousers:'#434a30',boots:'#33291d',gloves:'#33372a',
   extra:[...bandana,armband('l_'),armband('r_'),
    ...Array.from({length:22},(_,i)=>{const row=i%2,a=(70+i*10.5)*Math.PI/180;return box('chest',[.17*Math.cos(a)-.01,row?.17:-.01,.235*Math.sin(a)],[.035,.23+.05*(i%3),.075],[5,10,15].includes(i)?T:['#5d6b35','#39452a','#7a7443','#4f4a2c'][(i*3+row)%4],[(i%3-1)*9,-(70+i*10.5),-7])}),
    ...both((p,s)=>[0,1,2].flatMap(i=>[box(p+'upperarm',[-.05+.05*i,-.1,s*(i===1?.085:.06)],[.055,.2+.03*i,.03],['#7a7443','#39452a','#5d6b35'][i],[0,0,i*8-8]),box(p+'thigh',[-.06+.055*i,-.16,s*(i===1?.108:.08)],[.06,.2+.04*(2-i),.03],['#39452a','#5d6b35','#4f4a2c'][i],[0,0,i*7-7])])),
    ...[0,60,130,200,260,315].map((a,i)=>ball('head',[.125*Math.cos(a/57.3)-.02,.2,.12*Math.sin(a/57.3)],[.1,.04,.055],['#5d6b35','#7a7443','#39452a'][i%3],[0,-a+30,20]))]},
  // Holiday shirt open over a belly, shorts, sandals.
  mortar:{shirt:'#d9d4c6',vest:'#2f6f73',sleeves:SKIN,trousers:SKIN,boots:SKIN,belly:.8,bulk:1.12,moustache:HAIR,hat:'cap',hatColor:T,hatBand:'#d9d4c6',
   extra:[...shorts('#b39a68'),ball('chest',[-.02,.095,0],[.375,.45,.535],'#2f6f73'),...shortSleeves('#2f6f73'),...flowers(['#d9a24a','#d9d4c6','#b5543a'],1.12),...collar('#2f6f73',1.12),tube('spine',[-.02,-.06,0],[.33,.1,.43],'#2f6f73'),...both(p=>[box(p+'foot',[.045,-.085,0],[.27,.03,.13],'#3b2a1f'),box(p+'foot',[.07,-.01,0],[.05,.04,.14],'#3b2a1f')])]},
  // White coat over green scrubs, stethoscope, long rubber gloves.
  medic:{shirt:'#4f8271',coat:'#ddd9cd',trousers:'#4f8271',boots:'#4f8271',gloves:'#7fa9b5',hair:'#a5a198',glasses:'#1a1a1a',beard:'#a5a198',beardLength:.35,
   extra:[...collar('#ddd9cd'),tube('chest',[.02,.245,0],[.24,.03,.24],'#17181a',[0,0,-20]),box('chest',[.178,.12,.035],[.02,.17,.02],'#17181a',[0,0,8]),tube('chest',[.19,.03,.035],[.055,.03,.055],'#b9bcc0',[0,0,90]),armband('l_'),armband('r_'),box('chest',[.17,.08,-.11],[.03,.1,.08],T),...both(p=>[ball(p+'foot',[.045,-.045,0],[.285,.13,.155],'#ddd9cd')])]},
  // Miner: lamp on a hard hat, denim bib overalls, knee pads, dust.
  engineer:{hat:'helmet',hatColor:'#c9962c',hatBand:T,shirt:'#a3967c',trousers:'#3d4c63',gloves:'#6b5032',beard:HAIR,beardLength:.55,bulk:1.05,skin:'#8f6442',
   extra:[box('chest',[.175,.03,0],[.035,.25,.23],'#3d4c63',[0,0,4]),tube('spine',[0,-.04,0],[.345,.17,.4],'#3d4c63'),...both((p,s)=>[box('chest',[.12,.21,s*.095],[.16,.035,.05],'#3d4c63',[0,0,-38]),box('chest',[-.12,.17,s*.07],[.05,.26,.05],'#3d4c63',[s*-8,0,-14]),box('chest',[.198,.13,s*.085],[.02,.035,.035],GOLD)]),box('chest',[.2,.02,0],[.02,.09,.12],'#2f3b4e'),...pads('#23262a'),tube('head',[.155,.17,0],[.09,.06,.09],'#23262a',[0,0,90]),tube('head',[.19,.17,0],[.075,.03,.075],'#f3e6b0',[0,0,90]),armband('l_')]},
  // Off the pitch: football shirt in the player's colour, white shorts, long socks.
  scout:{shirt:T,trousers:SKIN,boots:T,height:.96,bulk:.92,sleeves:SKIN,hat:'cap',hatColor:'#d9d4c6',hatBand:'#2a2d31',belt:null,
   extra:[...shorts('#d9d4c6'),...shortSleeves(T),...both((p,s)=>[tube(p+'upperarm',[0,-.185,0],[.18,.03,.18],'#d9d4c6'),tube(p+'shin',[0,-.16,0],[.145,.035,.145],'#d9d4c6'),ball(p+'foot',[.045,-.05,0],[.285,.13,.155],'#23262a')]),
    // a number 9, front and back
    ...[.17,-.17].flatMap(x=>[box('chest',[x,.17,0],[.03,.03,.11],'#e5e0d2'),box('chest',[x,.1,0],[.03,.03,.11],'#e5e0d2'),box('chest',[x,.02,0],[.03,.03,.11],'#e5e0d2'),box('chest',[x,.135,-.043],[.03,.08,.028],'#e5e0d2'),box('chest',[x,.095,.043],[.03,.17,.028],'#e5e0d2')]),tube('chest',[0,.275,0],[.17,.035,.18],'#e5e0d2')]},
  // Hooded sweatshirt, headphones, goggles pushed up, cargo shorts.
  operator:{shirt:'#4c5057',trousers:SKIN,boots:SKIN,hair:HAIR,hat:'headband',hatBand:'#17181a',belt:null,
   extra:[...shorts('#6b6247'),ball('chest',[-.1,.25,0],[.24,.16,.3],'#3d4147'),box('spine',[.155,.02,0],[.04,.13,.24],'#3d4147'),tube('head',[0,.165,0],[.045,.2,.045],'#17181a',[90,0,0]),box('head',[.0,.225,0],[.05,.035,.16],T),...both((p,s)=>[tube('head',[0,.085,s*.105],[.105,.045,.105],T,[90,0,0]),box(p+'thigh',[0,-.2,s*.11],[.12,.12,.04],'#574f38'),ball(p+'foot',[.045,-.05,0],[.285,.13,.155],'#d9d4c6'),tube(p+'shin',[0,-.32,0],[.13,.09,.13],'#d9d4c6')]),box('head',[.1,.17,0],[.07,.075,.17],'#17181a',[0,0,22]),armband('l_')]},
  // The suit: cream jacket, black shirt open at the neck, panama hat, gold watch.
  special:{height:1.05,bulk:1.05,shirt:'#cfc5ab',trousers:'#cfc5ab',boots:'#4a2c1c',hat:'cowboy',hatColor:'#ddd4bd',hatBand:T,moustache:HAIR,
   extra:[...shades,box('chest',[.166,.12,0],[.04,.3,.11],'#1d1f22',[0,0,7]),tube('chest',[0,.265,0],[.18,.05,.2],'#1d1f22'),...lapels('#a89c80',1.1),...chain(1.05),jacketTail('#cfc5ab',1.05),box('chest',[.165,.13,-.125],[.03,.05,.07],T),armband('r_'),tube('l_forearm',[0,-.215,0],[.1,.03,.1],GOLD),box('chest',[.187,.0,0],[.02,.025,.025],'#4a2c1c')]},
  // Welding mask, leather apron and gauntlets over a boiler suit.
  flamer:{shirt:'#4d5a63',trousers:'#4d5a63',apron:'#86592f',gloves:'#7a4d28',boots:'#1f1b18',hat:'headband',hatBand:T,
   extra:[box('head',[.125,.07,0],[.045,.24,.19],'#2b2e31',[0,0,-6]),both((p,s)=>[box('head',[.07,.075,s*.1],[.12,.2,.025],'#2b2e31')]),box('head',[.152,.105,0],[.02,.07,.13],'#c9782a',[0,0,-6]),tube('head',[0,.165,0],[.25,.05,.225],T,[0,0,6]),both(p=>[tube(p+'forearm',[0,-.16,0],[.135,.16,.135],'#7a4d28')]),armband('l_'),armband('r_')].flat()},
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
