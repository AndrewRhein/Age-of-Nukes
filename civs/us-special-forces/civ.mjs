// US Special Forces: few of them, very good equipment, no comment. Shapes follow
// real classes of modern kit; every vehicle, building and patch is made up, and
// the jokes stay in the names and the signs.
// How a civ is put together: civs/README.md
// Clothes made of simple shapes. Forward, up, right in metres from each joint.
const T='team',SKIN='#b98a6b',TAN='#8c7c58',TAND='#6d5f42',GREEN='#565c44',GREEND='#3b4032',BLACK='#1d1f21',GREY='#3c4144',HAIR='#3a2a1d',GLASS='#8a4a16'
const box=(on,at,size,color,turn)=>({on,shape:'box',at,size,color,turn}),ball=(on,at,size,color,turn)=>({on,shape:'ball',at,size,color,turn})
const tube=(on,at,size,color,turn)=>({on,shape:'cylinder',at,size,color,turn}),cone=(on,at,size,color,turn)=>({on,shape:'cone',at,size,color,turn})
const both=f=>[...f('l_',-1),...f('r_',1)]
const armbands=(c=T)=>both(p=>[tube(p+'upperarm',[0,-.13,0],[.158,.085,.158],c)])
const shortSleeves=c=>both(p=>[ball(p+'upperarm',[0,-.01,0],[.2,.2,.2],c),tube(p+'upperarm',[0,-.11,0],[.178,.17,.178],c)])
const shorts=c=>[ball('hips',[0,-.01,0],[.34,.3,.4],c),...both(p=>[ball(p+'thigh',[0,-.02,0],[.22,.22,.22],c),tube(p+'thigh',[0,-.16,0],[.215,.3,.215],c)])]
// High-cut helmet: shell, side rails, ear cups, battery box at the back.
const helmet=(c=TAN,cup=GREEND)=>[ball('head',[-.012,.135,0],[.285,.25,.262],c),box('head',[.0,.235,0],[.17,.03,.05],TAND),box('head',[-.135,.13,0],[.05,.09,.11],BLACK),tube('head',[-.012,.088,0],[.294,.034,.27],T,[0,0,6]),box('head',[-.05,.258,0],[.07,.018,.09],T),...both((p,s)=>[ball('head',[-.005,.045,s*.112],[.105,.125,.07],cup),box('head',[-.01,.125,s*.128],[.15,.022,.02],BLACK)])]
// Four-tube night vision, worn down.
const quad=[box('head',[.15,.185,0],[.07,.06,.05],BLACK),box('head',[.16,.115,0],[.04,.045,.2],BLACK),...[-.088,-.031,.031,.088].flatMap(z=>[tube('head',[.2-.18*Math.abs(z),.105,z],[.052,.11,.052],BLACK,[0,z*-180,90]),tube('head',[.255-.22*Math.abs(z),.105,z*1.12],[.044,.012,.044],GLASS,[0,z*-180,90])])]
const shades=[box('head',[.112,.1,0],[.035,.05,.17],BLACK),...both((p,s)=>[box('head',[.05,.108,s*.098],[.12,.014,.012],BLACK)])]
// Plate carrier: front and back plates, side belt, magazines, radio and patch.
const carrier=(c=TAN,b=1,mags=3)=>[box('chest',[.13*b,.1,0],[.1,.34,.3*b],c),box('chest',[-.13*b,.1,0],[.09,.36,.31*b],c),tube('chest',[0,-.02,0],[.335*b,.13,.41*b],c),...both((p,s)=>[box('chest',[0,.265,s*.105],[.26*b,.035,.07],c)]),...Array.from({length:mags},(_,i)=>box('chest',[.205*b,.0,(i-(mags-1)/2)*.09],[.06,.15,.075],TAND)),...Array.from({length:mags},(_,i)=>box('chest',[.205*b,.08,(i-(mags-1)/2)*.09],[.03,.05,.05],BLACK)),box('chest',[.186*b,.2,0],[.014,.06,.17],T),box('chest',[-.18*b,.22,0],[.014,.07,.2],T),box('chest',[-.12*b,.2,-.15*b],[.07,.2,.06],BLACK),tube('chest',[-.12*b,.42,-.15*b],[.016,.34,.016],BLACK)]
// Belt kit: pouches left and right, holster on the right thigh.
const belt=(c=TAN)=>[tube('hips',[0,.06,0],[.35,.065,.41],c),box('hips',[-.12,.0,-.15],[.12,.15,.09],c),box('hips',[-.16,.01,.05],[.08,.14,.16],c),box('r_thigh',[0,-.15,.115],[.12,.2,.05],BLACK),tube('r_thigh',[0,-.12,0],[.2,.03,.2],BLACK),box('hips',[.1,.0,-.17],[.1,.12,.07],TAND)]
const pads=(c=GREEND)=>both(p=>[ball(p+'shin',[.055,.0,0],[.09,.16,.13],c)])
const shoes=c=>both(p=>[ball(p+'foot',[.045,-.045,0],[.285,.13,.155],c)])
// Broken-up camouflage on sleeves and legs.
const camo=(a=GREEN,b='#57462f')=>both((p,s)=>[ball(p+'upperarm',[.03,-.2,s*.03],[.12,.11,.12],a),ball(p+'forearm',[.02,-.07,s*.02],[.11,.13,.1],b),ball(p+'thigh',[.04,-.2,s*.03],[.15,.17,.15],s>0?a:b),ball(p+'thigh',[-.04,-.07,s*.04],[.15,.13,.15],s>0?b:a),ball(p+'shin',[-.02,-.14,s*.02],[.13,.17,.12],a)])
const pack=(c=GREEN,h=.42,w=.32,d=.17)=>[box('chest',[-.18-d/2,.08,0],[d,h,w],c),box('chest',[-.19-d,.02,0],[.06,h*.5,w*.75],c),...both((p,s)=>[box('chest',[-.185-d/2,.08,s*w*.3],[d+.02,h+.02,.03],BLACK)])]
// Strips of burlap hanging round a limb, every one a slightly different length.
const strips=(on,n,rx,rz,y,len,k)=>Array.from({length:n},(_,i)=>{const a=2*Math.PI*(i+.37*k)/n,l=len*(.75+.5*((i*7+k*3)%5)/4),r=1+.12*((i*3+k)%3-1);return box(on,[rx*r*Math.cos(a)-.015,y-l*.35+.02*((i*5+k)%3),rz*r*Math.sin(a)],[.02,l,.05+.015*((i+k)%3)],['#6a7440','#8f8050','#4a5230','#75603c','#5c6638'][(i*3+k)%5],[14*Math.sin(a),-a*57.3,-14*Math.cos(a)+((i%3)-1)*5])})
// The Secretary of Everything: navy suit, neat parting, one badge per job.
const NAVY='#4a5b86',NAVYD='#33406a',WHITE='#e2dfd6',PART='#2b1d16'
const suit=[box('chest',[.165,.15,0],[.03,.25,.13],WHITE,[0,0,5]),box('chest',[.187,.1,0],[.02,.3,.05],T,[0,0,5]),box('chest',[.178,.255,0],[.035,.045,.055],T),...both((p,s)=>[box('chest',[.178,.13,s*.085],[.03,.27,.055],NAVYD,[s*-15,0,5]),box('chest',[.12,.275,s*.055],[.08,.03,.06],WHITE,[s*-24,s*20,-20]),tube(p+'forearm',[0,-.19,0],[.112,.03,.112],WHITE),tube('hips',[0,-.05,0],[.37,.2,.42],NAVY)]),
 box('chest',[.185,.19,-.12],[.02,.025,.035],'#b8382e'),box('hips',[.187,.02,0],[.02,.03,.03],'#b98d35'),
 // one badge per job
 ...[[.02,.085,'#d9d4c6'],[-.03,.125,'#c99a35'],[-.075,.08,'#5f8f7a'],[-.12,.12,'#b8604a']].map(([y,z,c])=>box('chest',[.205,y,z],[.014,.06,.05],c))]
const parted=[ball('head',[-.03,.182,.01],[.235,.125,.215],PART,[-7,0,-6]),ball('head',[-.055,.13,0],[.19,.2,.215],PART),ball('head',[.055,.2,.03],[.11,.065,.14],PART,[-14,0,0])]

export default {
 name:'US Special Forces',
 title:'Nobody Was Here',
 // --- what makes it play differently -----------------------------------------
 // Few people, all of them excellent, none of them cheap. Weak at sitting still.
 bonuses:[
  {who:'infantry',health:18,damage:8,cost:25},
  {who:'helicopters',health:10,speed:10},
  {who:'drones',cost:-12},
  {who:'ships',speed:8},
  {who:'tanks',cost:12},
  {who:'defenses',health:-15},
 ],
 perks:{sharedSight:true},
 specialUnits:['heavyBomber','shahed'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'The Annex',home:'Temporary, Since 2003',flats:'Container Housing',office:'Independent Consultants',farm:'Morale Tomatoes',field:'Unlisted Crops',lumber:'Practice Door Factory',mine:'Not a Tunnel',
  oil:'Pump Under a Net',refinery:'Fuel, Bagged',market:'Fell Off a Plane',university:'War College (Library Quiet)',townCenter:'Memorial Square',camp:'House With No Roof',academy:'Selection (Door Is Open)',
  garage:'Mileage Classified',mill:'Hangar 0',works:'Loud Things, Quietly',airport:'Unlit Airstrip',heliport:'Small Helicopter Pad',port:'Causeway, Arrived Tuesday',shipyard:'Boathouse, No Photos',armory:'Return On Time',
  repair:'Robot Veterinarian',hospital:'Golden Hour Hospital',guard:'High Pile of Dirt',bunker:'Mostly Downstairs',atGun:'Do Not Enter',flak:'Drone Season',samSite:'No-Fly Zone, Folding',coastal:'The Long Extension Cord',lab:'We Can Hear You',
  reinforced:'Blast Wall',gate:'Badge, Please',fort:'Firebase',fieldRepair:'Workshop in a Box',silo:'Weather Station',
  worker:'Secretary of Everything',trade:'Groceries',fishing:'Definitely a Trawler',cargo:'Paperwork to Follow',rifle:'Quiet Professional',mg:'Loud Professional',rocket:'Second Opinion',manpad:'Air Traffic Controller',
  sniper:'Shrub',mortar:'Weekend Attire',medic:'Pararescue',engineer:'Slow Walk, Fast Hands',scout:'Drops In Unannounced',dog:'Staff Sergeant Biscuit',operator:'Good at Video Games',special:'Swims on Business',flamer:'Hot Work Permit',
  humvee:'Doors Sold Separately',lav:'Everyone Gets a Gun',apc:'Ugly but Alive',lightTank:'Airmail',tank:'Turret, Vacant',heavyTank:'The Doorman',destroyer:'Nobody Home',flameTank:'Controlled Burn',
  arty:'Shoot and Leave',mlrs:'Driver Not Included',aa:'Fly Swatter',sam:'Plain Green Box',radar:'Long Ears',recovery:'No Truck Left Behind',
  drone:'Pocket Scout',fpv:'Kitchen Table Special',strikeDrone:'Forty Hours of Patience',shahed:'One-Way Ticket',apache:'Night Shift',lift:'Heavy Lifting, Lights Off',fighter:'The Quiet Room',jet:'Wingman, Uncrewed',cas:'Crop Duster, Reassigned',bomber:'Good Night',heavyBomber:'Officially a Rumor',airlift:'The Shortcut',awacs:'Company Jet',kamikaze:'Return to Sender',
  boat:'Ninety Kilometers an Hour',landing:'Front Door Service',corvette:'Left On, No One Aboard',frigate:'Low Profile',ship:'Discretion',cruiser:'Current Inventory',battleship:'The Last Word',sub:'No Reply',missileSub:'Still No Reply',carrier:'The Mothership',tender:'Spare Parts, Offshore',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  everyone:{skin:SKIN,hair:HAIR,shirt:TAN,trousers:TAN,boots:TAND,belt:null,gloves:GREEND,weaponColor:['#26282a','#8a7550']},
  // The standard issue: full kit, four-tube goggles, beard within regulations.
  rifle:{beard:HAIR,beardLength:.35,bulk:1.04,extra:[...helmet(),...quad,...carrier(),...belt(),...camo(),...armbands(),...pads()]},
  // Bare arms, a backpack full of belt and a feed chute over the shoulder.
  mg:{beard:'#6d3f22',beardLength:.6,bulk:1.2,height:1.05,sleeves:SKIN,hair:'#6d3f22',extra:[...helmet(GREEN),...shades,...carrier(GREEN,1.18,2),...belt(GREEN),...shortSleeves(TAN),...armbands(),...pads(),...pack(GREEND,.44,.36,.2),box('chest',[-.24,.34,0],[.18,.08,.3],BLACK),...[0,1,2,3,4,5,6].map(i=>box('chest',[-.2+.075*i,.37-.004*(i-2)*(i-2)-.02*i,.2+.004*i],[.07,.03,.085],i%2?'#b8923a':'#8f7030',[0,0,-9*i+14]))]},
  // Breacher: ballistic face guard, launch tubes strapped across the back.
  rocket:{bulk:1.12,extra:[...helmet(GREY,BLACK),box('head',[.105,.015,0],[.07,.11,.17],GREY),box('head',[.12,.095,0],[.03,.04,.18],GLASS),...carrier(GREY,1.1),...belt(GREY),...camo(GREY,BLACK),...armbands(),...pads(BLACK),...both((p,s)=>[ball(p+'upperarm',[0,-.04,s*.02],[.23,.22,.2],GREY),tube('chest',[-.25,.14,s*.09],[.125,.78,.125],GREEN,[s*14,0,0]),tube('chest',[-.25,.14+.37,s*.182],[.135,.05,.135],T,[s*14,0,0]),tube('chest',[-.25,.14-.37,s*-.002],[.135,.05,.135],BLACK,[s*14,0,0])])],shirt:GREY,trousers:GREY,boots:BLACK},
  // Air controller: cap, headset, more radios than friends.
  manpad:{hat:'cap',hatColor:GREEN,hatBand:T,beard:HAIR,beardLength:.25,extra:[...shades,...both((p,s)=>[ball('head',[-.005,.06,s*.112],[.1,.12,.07],BLACK)]),tube('head',[0,.21,0],[.03,.25,.03],BLACK,[90,0,0]),...carrier(GREEN,1,2),...belt(GREEN),...camo('#57462f',GREEN),...armbands(),...pack(TAND,.4,.32,.18),tube('chest',[-.27,.6,.12],[.018,.75,.018],BLACK),tube('chest',[-.27,.45,-.12],[.03,.42,.03],BLACK),box('chest',[-.27,.66,-.12],[.02,.2,.16],TAND),tube('chest',[-.4,.12,0],[.13,.5,.13],GREY,[90,0,0]),box('chest',[-.4,.12,0],[.14,.14,.09],T)]},
  // A shrub with a very good rifle.
  sniper:{shirt:GREEN,trousers:GREEN,boots:GREEND,skin:'#5d6146',gloves:GREEN,height:.99,extra:[ball('head',[-.02,.13,0],[.33,.29,.32],GREEND),box('head',[.125,.1,0],[.02,.03,.13],'#c9b48a'),ball('chest',[-.03,.2,0],[.4,.26,.52],GREEND),
    ...strips('head',12,.15,.15,.2,.17,1),...strips('head',8,.09,.09,.25,.15,4),...strips('chest',18,.2,.27,.2,.24,2),...strips('chest',18,.2,.26,.02,.26,3),...strips('hips',14,.19,.22,-.04,.26,5),...both((p,s)=>[...strips(p+'upperarm',8,.09,.09,-.02,.2,6+s),...strips(p+'upperarm',7,.085,.085,-.17,.18,7+s),...strips(p+'forearm',6,.07,.07,-.05,.15,8+s),...strips(p+'thigh',9,.1,.1,-.16,.24,9+s),...strips(p+'shin',7,.08,.08,-.02,.2,3+s)]),...armbands(),box('chest',[.225,.14,0],[.03,.06,.2],T),box('chest',[-.255,.16,0],[.03,.08,.24],T)]},
  // Plate carrier, board shorts, no further questions.
  mortar:{hat:'cap',hatColor:TAND,hatBand:T,beard:'#8a5a30',beardLength:.7,hair:'#8a5a30',sleeves:SKIN,trousers:SKIN,boots:SKIN,shirt:'#8d948f',bulk:1.08,extra:[...shades,...shortSleeves('#8d948f'),...shorts('#c7a24a'),...both((p,s)=>[box(p+'thigh',[0,-.2,s*.11],[.14,.05,.012],T),box(p+'thigh',[.109,-.1,0],[.012,.05,.12],T),tube(p+'shin',[0,-.27,0],[.125,.12,.125],'#b9b3a2')]),...shoes('#7a5a38'),...carrier(TAN,1.05,3),...armbands(),...[0,1,2].map(i=>tube('chest',[-.24,.1,(i-1)*.1],[.085,.34,.085],GREEN)),...[0,1,2].map(i=>cone('chest',[-.24,.31,(i-1)*.1],[.085,.09,.085],'#b8923a'))]},
  // Rescue jumper: red-lit helmet, large pack, cross patch in green.
  medic:{extra:[...helmet(GREEN,TAN),...shades,...carrier(TAN),...belt(),...camo(),...armbands(),...pads(),...pack(GREEND,.48,.36,.2),box('chest',[-.42,.12,0],[.012,.2,.065],'#e8e4d8'),box('chest',[-.42,.12,0],[.012,.065,.2],'#e8e4d8'),box('chest',[.25,.06,.16],[.03,.13,.12],GREEND),tube('chest',[-.3,.36,0],[.11,.34,.11],GREY,[90,0,0]),box('head',[-.13,.19,0],[.03,.05,.08],'#e8e4d8')],gloves:'#2b2e31'},
  // Bomb suit: forty kilos, one good idea about which wire.
  engineer:{shirt:GREEN,trousers:GREEN,boots:GREEND,gloves:GREEND,bulk:1.3,height:1.04,extra:[ball('head',[0,.1,0],[.37,.4,.37],GREEND),ball('head',[.062,.1,0],[.31,.29,.3],'#3f6f70'),box('head',[-.06,.29,0],[.22,.05,.08],T),...both((p,s)=>[box('head',[.0,.12,s*.18],[.13,.1,.05],GREY),ball(p+'upperarm',[0,-.05,s*.02],[.28,.3,.26],GREEN),tube(p+'upperarm',[0,-.2,0],[.21,.07,.21],T),tube(p+'forearm',[0,-.1,0],[.18,.24,.18],GREEN),tube(p+'thigh',[0,-.17,0],[.27,.34,.27],GREEN),box(p+'thigh',[.13,-.17,0],[.04,.26,.18],GREEND),tube(p+'shin',[0,-.12,0],[.21,.3,.21],GREEN),box(p+'shin',[.1,-.1,0],[.04,.28,.15],GREEND)]),tube('chest',[0,.27,0],[.44,.16,.46],GREEN),tube('chest',[0,.35,0],[.41,.04,.43],GREEND),box('chest',[.19,.06,0],[.09,.42,.38],GREEND),box('chest',[.242,.12,0],[.012,.1,.28],T),box('hips',[.18,-.12,0],[.06,.3,.3],GREEND),box('chest',[-.22,.06,0],[.12,.4,.34],GREEND),box('chest',[-.285,.12,0],[.012,.1,.28],T)]},
  // High-altitude jumper: oxygen mask, goggles, parachute front and back.
  scout:{shirt:BLACK,trousers:BLACK,boots:'#17181a',gloves:'#17181a',bulk:.98,extra:[...helmet(GREY,BLACK),box('head',[.115,.115,0],[.05,.07,.19],BLACK),box('head',[.142,.115,0],[.012,.05,.16],GLASS),ball('head',[.115,.015,0],[.14,.12,.13],'#4a5054'),tube('head',[.17,.0,0],[.06,.05,.06],BLACK,[0,0,90]),...[0,1,2,3].map(i=>tube('chest',[.17+.012*i,.31-.075*i,.045+.028*i],[.055,.085,.055],GREY,[20,0,-16])),...pack(GREEND,.54,.38,.2),box('chest',[-.42,.2,0],[.014,.1,.3],T),box('spine',[.2,-.04,0],[.12,.2,.34],GREEND),box('spine',[.262,-.04,0],[.012,.07,.26],T),...both((p,s)=>[box('chest',[.15,.14,s*.1],[.03,.32,.045],TAND,[0,0,6]),tube(p+'thigh',[0,-.09,0],[.2,.04,.2],TAND,[0,0,s*8])]),tube('hips',[-.02,-.06,-.21],[.11,.32,.11],'#8a9a5a'),...armbands(),...pads(BLACK)]},
  // Hooded sweatshirt, wide goggles, antenna backpack, excellent thumbs.
  operator:{shirt:'#5a6064',trousers:TAND,boots:'#8a8578',height:.97,gloves:null,extra:[box('head',[.13,.1,0],[.12,.115,.215],BLACK),box('head',[.193,.1,0],[.012,.03,.15],'#5fd0c0'),tube('head',[0,.105,0],[.245,.045,.235],T),...both((p,s)=>[tube('head',[.12,.22,s*.08],[.02,.16,.02],BLACK,[s*20,0,0])]),tube('chest',[-.05,.27,0],[.3,.1,.32],'#5a6064',[0,0,14]),tube('hips',[0,.02,0],[.36,.15,.41],'#5a6064'),box('spine',[.165,-.06,0],[.05,.12,.24],'#4c5256'),box('chest',[.165,.13,0],[.02,.09,.24],T),...pack(TAN,.42,.32,.17),...both((p,s)=>[tube('chest',[-.27,.5,s*.1],[.035,.5,.035],BLACK,[s*8,0,0])]),box('chest',[-.27,.36,0],[.02,.22,.17],'#e2ddd0'),...armbands(),...shoes('#8a8578')]},
  // Combat diver: hood, full mask, rebreather on the chest, fins on the belt.
  special:{height:1.05,bulk:1.08,shirt:'#22262a',trousers:'#22262a',boots:'#17181a',gloves:'#17181a',extra:[ball('head',[-.015,.115,0],[.275,.29,.262],'#22262a'),box('head',[.115,.1,0],[.05,.1,.19],BLACK),box('head',[.143,.1,0],[.012,.07,.155],'#7fb0ac'),box('head',[.12,.0,0],[.06,.045,.09],BLACK),...both((p,s)=>[tube('head',[.1,-.03,s*.085],[.042,.16,.042],GREY,[s*18,0,28]),tube('chest',[-.21,.06,s*.085],[.13,.42,.13],'#4a5054'),ball('chest',[-.21,.27,s*.085],[.13,.12,.13],'#4a5054'),tube(p+'shin',[0,-.05,0],[.15,.035,.15],BLACK),box('hips',[-.2,-.13,s*.1],[.035,.5,.17],'#2f3538',[s*7,0,-6]),box('hips',[-.225,-.3,s*.13],[.012,.05,.15],T,[s*7,0,-6])]),box('chest',[.2,.08,0],[.13,.27,.29],'#3a4144'),box('chest',[.27,.14,0],[.014,.06,.22],T),tube('chest',[.27,.02,.07],[.075,.02,.075],'#d8d2c0',[0,0,90]),tube('chest',[.21,-.08,0],[.09,.27,.09],'#4a5054',[90,0,0]),tube('hips',[0,.05,0],[.34,.06,.4],'#4a5054'),box('l_shin',[0,-.1,-.085],[.05,.2,.03],BLACK),...armbands()]},
  // Heat suit, dark visor, tanks on the back.
  flamer:{shirt:'#8a8574',trousers:'#8a8574',boots:BLACK,gloves:'#4a3a28',bulk:1.14,extra:[ball('head',[-.01,.11,0],[.33,.36,.33],'#8a8574'),box('head',[.13,.105,0],[.07,.13,.21],'#a5a08c'),box('head',[.167,.108,0],[.012,.085,.17],GLASS),tube('chest',[0,.26,0],[.34,.1,.42],'#8a8574'),...both((p,s)=>[tube('chest',[-.25,.08,s*.1],[.18,.46,.18],GREEND),ball('chest',[-.25,.31,s*.1],[.18,.14,.18],GREEND),tube('chest',[-.25,.12,s*.1],[.187,.06,.187],T),tube(p+'forearm',[0,-.12,0],[.16,.18,.16],'#4a3a28'),tube(p+'shin',[0,-.12,0],[.18,.06,.18],T)]),box('chest',[-.25,.37,0],[.05,.05,.2],GREY),tube('chest',[-.02,.18,.27],[.045,.44,.045],BLACK,[0,0,82]),box('chest',[.16,.06,0],[.07,.32,.31],'#6d6a5c'),box('chest',[.198,.15,0],[.012,.06,.24],T),...armbands(),tube('hips',[0,.05,0],[.36,.06,.42],BLACK)]},
 },
 // One man, every job. He was only supposed to have the first one.
 workers:{
  everyone:{skin:'#c4926f',hair:PART,shirt:NAVY,trousers:NAVY,boots:BLACK,belt:null,extra:[...suit,...parted]},
  builder:{extra:[...suit,...parted,...both((p,s)=>[box('chest',[.17,.1,s*.15],[.05,.4,.06],'#d0701a'),box('chest',[-.165,.1,s*.1],[.03,.4,.08],'#d0701a')]),box('chest',[-.17,.1,0],[.03,.06,.3],'#d9d25a')]},
  farmer:{hat:'straw',hatColor:'#b39a62',hatBand:T,extra:[...suit,...both(p=>[tube(p+'shin',[0,-.14,0],[.17,.32,.17],'#4d5a3a'),ball(p+'foot',[.045,-.045,0],[.29,.14,.16],'#4d5a3a')])]},
  miner:{hat:'helmet',hatColor:'#c79a22',hatBand:T,extra:[...suit,tube('head',[.17,.21,0],[.075,.05,.075],'#ffe9a8',[0,0,90]),...both(p=>[tube(p+'shin',[0,-.02,0],[.17,.12,.17],'#5b4a35')])]},
  // Jacket sleeves up, ear defenders on.
  lumberjack:{extra:[...suit,...parted,...both((p,s)=>[ball('head',[-.005,.07,s*.125],[.1,.12,.07],T),tube(p+'forearm',[0,-.1,0],[.125,.16,.125],'#c4926f'),tube(p+'upperarm',[0,-.22,0],[.16,.07,.16],WHITE)]),box('head',[-.01,.25,0],[.035,.02,.2],BLACK),...both((p,s)=>[box('head',[-.01,.185,s*.118],[.035,.13,.02],BLACK,[s*-14,0,0])])]},
 },
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:'ultra',lav:'gunbus',apc:'vault',trade:'groceries',lightTank:'featherweight',tank:'ghosttank',heavyTank:'doorman',destroyer:'nobodyhome',flameTank:'firebreak',
  arty:'kneecap',mlrs:'headless',aa:'flyswatter',sam:'closedskies',radar:'longears',recovery:'nomanleft',
  drone:'nap',strikeDrone:'patience',shahed:'onetime',apache:'nobadnews',lift:'twolifts',fighter:'quietroom',jet:'wingman',cas:'overtime',bomber:'goodnight',heavyBomber:'rumor',airlift:'shortcut',awacs:'eavesdrop',
  fishing:'justfishing',boat:'ninety',landing:'frontdoor',corvette:'lefton',frigate:'lowprofile',ship:'discretion',cruiser:'inventory',battleship:'lastword',tender:'spareparts',cargo:'paperwork',carrier:'mothership',sub:'noreply',
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  lot:[.912,.5,.728],
  hq:'annex',townCenter:'memorial',home:['hut','twostack','dome1','airst'],flats:'stackcity',office:'consult',farm:'chow',lumber:'carpentry',mine:'shaft',oil:'quietpump',refinery:'bladder',market:'airdrop',university:'college',
  camp:'killhouse',academy:'selection',garage:'clam',mill:'hangar51',works:'proving',heliport:'birdbath',port:'causeway',shipyard:'boathouse',armory:'vaultdoor',repair:'robovet',hospital:'surgical',
  guard:'crowsnest',bunker:'dugin',samSite:'nofly',coastal:'longshot',lab:'listening',fort:'firebase',fieldRepair:'foldout',
 },
}
