// Cuba: sixty years of keeping things running without spare parts. Real
// proportions, worn paint, and jokes that stay in the names and the signs.
// Everyone and everything here is made up; no real person appears.
// How a civ is put together: civs/README.md
// Clothes made of simple shapes. Forward, up, right in metres from each joint.
const T='team',SKIN='#8f6144',DARK='#5b3a28',LIGHT='#b58560',HAIR='#1c1613',GREY='#9a968c',OLIVE='#4c5436',OLIVED='#363d29',STRAW='#b39a62',CANVAS='#7d7350'
const box=(on,at,size,color,turn)=>({on,shape:'box',at,size,color,turn}),ball=(on,at,size,color,turn)=>({on,shape:'ball',at,size,color,turn})
const tube=(on,at,size,color,turn)=>({on,shape:'cylinder',at,size,color,turn}),cone=(on,at,size,color,turn)=>({on,shape:'cone',at,size,color,turn})
const both=f=>[...f('l_',-1),...f('r_',1)]
const armband=(side='l_',c=T)=>tube(side+'upperarm',[0,-.2,0],[.15,.075,.15],c)
const shortSleeves=c=>both(p=>[ball(p+'upperarm',[0,-.01,0],[.2,.2,.2],c),tube(p+'upperarm',[0,-.11,0],[.178,.17,.178],c)])
const shorts=c=>[ball('hips',[0,-.01,0],[.34,.3,.4],c),...both(p=>[ball(p+'thigh',[0,-.02,0],[.22,.22,.22],c),tube(p+'thigh',[0,-.16,0],[.215,.3,.215],c)])]
const jacketTail=(c,b=1)=>tube('hips',[0,-.03,0],[.36*b,.2,.41*b],c)
const shades=[-1,1].map(s=>box('head',[.112,.1,s*.044],[.035,.042,.07],'#0f1113')).concat(both((p,s)=>[box('head',[.05,.108,s*.098],[.12,.014,.012],'#0f1113')]))
const neckerchief=[tube('chest',[0,.28,0],[.17,.045,.18],T,[0,0,-10]),cone('chest',[.125,.215,0],[.05,.11,.11],T,[180,0,-14])]
const collar=(c,b=1)=>both((p,s)=>[box('chest',[.105*b,.262,s*.07],[.09,.03,.075],c,[s*-22,s*24,-24])])
const pads=c=>both(p=>[ball(p+'shin',[.05,.0,0],[.1,.15,.13],c)])
// Canvas webbing: belt, braces and three magazine pouches.
const webbing=(c=CANVAS,b=1)=>[...both((p,s)=>[box('chest',[.158*b,.12,s*.088],[.03,.34,.04],c,[s*5,0,7]),box('chest',[-.15*b,.12,s*.07],[.03,.34,.04],c,[s*-9,0,-6])]),tube('spine',[0,-.03,0],[.335*b,.05,.395*b],c),...[-.1,0,.1].map(z=>box('chest',[.19*b,-.05,z],[.06,.14,.085],c)),...[-.1,0,.1].map(z=>box('chest',[.195*b,.0,z],[.062,.03,.088],'#5e5638'))]
// Trouser ends rolled up over bare shins.
const rolled=c=>both(p=>[tube(p+'thigh',[0,-.3,0],[.19,.2,.19],c),tube(p+'shin',[0,-.03,0],[.165,.11,.165],c),tube(p+'shin',[0,-.1,0],[.18,.045,.18],c)])
const shoes=(c)=>both(p=>[ball(p+'foot',[.045,-.045,0],[.285,.13,.155],c)])
const number=(c,x)=>[box('chest',[x,.17,.045],[.03,.17,.03],c),box('chest',[x,.12,-.045],[.03,.03,.1],c),box('chest',[x,.225,-.045],[.03,.03,.1],c),box('chest',[x,.045,-.045],[.03,.03,.1],c),box('chest',[x,.175,-.085],[.03,.08,.03],c),box('chest',[x,.085,-.005],[.03,.08,.03],c)]

export default {
 name:'Cuba',
 title:'Sixty Years Without Parts',
 // --- what makes it play differently -----------------------------------------
 // Hard to shift and hard to fly over. Nothing is fast, and nothing is new.
 bonuses:[
  {who:'infantry',health:10},
  {who:'defenses',health:12},
  {who:'special',health:20,damage:15,cost:35},
  {who:'antiair',range:10},
  {who:['repair','recovery','fieldRepair'],cost:-20},
  {who:'vehicles',speed:-8},
  {who:'planes',health:-10,damage:-5},
  {who:'ships',speed:-8},
 ],
 perks:{oilLasts:10},
 specialUnits:['superArty','shahed','kamikaze'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'Ministry of Everything',home:'Casa Particular',flats:'Built It Ourselves Flats',office:'Hotel, New Management',farm:'Tobacco Barn',field:'Tobacco Field',lumber:'Cedar In, Cigars Out',mine:'Nickel Pit',
  oil:'Daily Plan: One Barrel',refinery:'Sugar Mill',market:'Ration Store, Come Early',university:'School of Long Stairs',townCenter:'Plaza, Speeches Daily',camp:'Spring Training, All Year',academy:'Officers, Formerly Privates',
  garage:'Garage of Theseus',mill:'Tank Restoration Works',works:'Ballistics & Percussion',airport:'Arrivals (Delayed)',heliport:'The Concrete Saucer',port:'Customs & Sea Wall',shipyard:'Slipway, Awaiting Parts',armory:'Museum (Still in Use)',
  repair:'Spare Parts (There Are None)',hospital:'Excellent Free Hospital',guard:'Block Watch',bunker:'1962 Bunker, Like New',atGun:'Old Gun, Older Tires',flak:'Loud Weather',samSite:'Definitely Palm Trees',coastal:"The Nine O'Clock Cannon",lab:'Listening Station',
  reinforced:'Sea Wall',gate:'Checkpoint, Two Forms',fort:'Fortress, Slightly Used',fieldRepair:'Wire, Tape & Faith',silo:'Grain Silo (Do Not Ask)',
  worker:'State Employee, Side Job',trade:'Sugar Cane Truck',fishing:'Nothing Biting',cargo:'Third Country Freight',rifle:'Reservist',mg:'Domino Champion',rocket:'Designated Hitter',manpad:'Pigeon Keeper',
  sniper:'Patient Fisherman',mortar:'Percussion Section',medic:'Family Doctor',engineer:'Innovator, Third Class',scout:'Bicycle Courier',dog:'Street Dog on Payroll',operator:'Nephew with a Kite',special:'Don Evelio, Back in Town',flamer:'Cane Burner',
  humvee:'1957, Original Paint',lav:'Boat on Wheels',apc:'The Camel',lightTank:'Amphibious, Regrettably',tank:'Restored Twice',heavyTank:'Recalled from the Plinth',destroyer:'Big Hat, Small Truck',flameTank:'The Caramelizer',
  arty:'Two Wars, One Tank',mlrs:'Organ Recital',superArty:'The Fortress, Relocated',aa:'Tractor with Opinions',sam:'Some Assembly Required',radar:'School Bus, Big Ear',recovery:'Guy Who Knows a Guy',
  drone:'Tourist Photography',fpv:'Bee Hummingbird',strikeDrone:'Gyrocopter Club',shahed:'No Strings Attached',apache:'Freshwater Crocodile',lift:'The Flying Refrigerator',fighter:'Balalaika, Out of Tune',jet:'Swing Wing, Swing Band',cas:'Final Exam',bomber:'Same Plane, Fewer Seats',airlift:'Flight One, Delayed',awacs:'Hears Everything, Slowly',kamikaze:'Farewell Tour',
  boat:'Torpedo Boat 41',landing:'Moving Day',corvette:'Four Good Reasons',frigate:'Was a Fishing Boat',ship:'One Careful Navy',cruiser:'Lights On Until Ten',battleship:'Museum Ship, Recalled',sub:'Holding Its Breath',missileSub:'Still Holding Its Breath',carrier:'Sugar Bulker, No Sugar',tender:'Floating Toolbox',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  everyone:{skin:SKIN,hair:HAIR,shirt:OLIVE,trousers:OLIVE,boots:'#1f1b18',belt:'#5e5638',weaponColor:['#26282a','#5a3b22']},
  // Olive fatigues washed two hundred times, patrol cap, canvas webbing.
  rifle:{hat:'cap',hatColor:OLIVED,hatBand:T,moustache:HAIR,
   extra:[...webbing(),...neckerchief,armband(),armband('r_'),...collar('#434a30'),box('hips',[-.1,-.07,.15],[.14,.17,.07],CANVAS),...both((p,s)=>[box(p+'thigh',[0,-.2,s*.1],[.13,.13,.04],'#434a30')])]},
  // Pleated linen shirt, straw hat, a belly and a grey moustache. Undefeated.
  mg:{hat:'straw',hatColor:STRAW,hatBand:T,shirt:'#d6cfba',sleeves:SKIN,trousers:'#57503f',boots:'#3b2a1f',belly:.7,bulk:1.16,hair:GREY,moustache:GREY,belt:null,
   extra:[...shortSleeves('#d6cfba'),...collar('#d6cfba',1.16),...both((p,s)=>[0,1].map(i=>box('chest',[.196-.02*i,.075,s*(.055+.05*i)],[.025,.31,.014],'#aea586')).concat([box('spine',[.2,-.04,s*.1],[.03,.09,.1],'#c2ba9f')])),jacketTail('#d6cfba',1.2),armband('l_'),armband('r_'),tube('r_forearm',[0,-.2,0],[.115,.04,.115],T),box('chest',[.2,.14,.105],[.03,.07,.06],'#5b3a22'),box('chest',[.2,.19,.105],[.025,.04,.05],'#d6cfba'),
    ...[-2,-1,0,1,2].map(i=>box('spine',[.215-.008*i*i,-.13,i*.062],[.02,.07,.045],'#e6e0cf'))]},
  // Batting helmet, grey flannels, shin guard, number on the back.
  rocket:{hat:'helmet',hatColor:T,hatBand:'#d6cfba',shirt:'#c9c3b1',sleeves:T,trousers:'#a9a493',boots:'#1f1b18',skin:DARK,height:1.03,bulk:1.05,belt:'#1f1b18',
   extra:[...shortSleeves('#c9c3b1'),...number(T,.178),...number(T,-.172),...both((p,s)=>[ball('head',[-.02,.07,s*.1],[.13,.14,.05],T),tube(p+'shin',[0,-.12,0],[.14,.26,.14],T),tube(p+'shin',[0,-.05,0],[.146,.03,.146],'#d6cfba')]),box('l_shin',[.075,-.1,0],[.05,.3,.12],'#2b2e31'),box('head',[.13,.125,0],[.11,.022,.17],T)]},
  // Undershirt, braces, flat cap, field glasses, two feathers in the band.
  manpad:{hat:'bowler',hatColor:'#6a6250',hatBand:T,shirt:'#d9d4c6',sleeves:LIGHT,skin:LIGHT,trousers:'#5a4a38',boots:'#3b2a1f',hair:GREY,beard:GREY,beardLength:.35,belt:null,height:.98,
   extra:[...both((p,s)=>[ball(p+'upperarm',[0,-.03,0],[.18,.18,.18],LIGHT),box('chest',[.158,.1,s*.085],[.03,.38,.035],T,[s*4,0,7]),box('chest',[-.15,.1,s*.06],[.03,.38,.035],T,[s*-9,0,-6]),tube('chest',[.205,.03,s*.036],[.055,.12,.055],'#17181a',[0,0,12]),box('head',[-.03,.23,.1+s*.015],[.02,.13,.03],s>0?'#d9d4c6':'#6f7775',[s*14,0,-16])]),...collar('#8d8a82',.8),armband('l_'),tube('spine',[0,-.06,0],[.31,.07,.37],'#5a4a38')]},
  // Wide straw hat, net over the shoulders, trousers rolled, no shoes.
  sniper:{hat:'straw',hatColor:'#8f7a48',hatBand:T,shirt:'#7c8a80',trousers:SKIN,boots:SKIN,gloves:null,beard:HAIR,beardLength:.45,belt:'#8f7449',
   extra:[...shorts('#6e6a55'),...rolled('#6e6a55'),...both(p=>[tube(p+'forearm',[0,-.05,0],[.125,.06,.125],'#6c796f')]),
    ...Array.from({length:18},(_,i)=>{const a=(i*20)*Math.PI/180;return box('chest',[.185*Math.cos(a)-.01,.13-.05*(i%2),.25*Math.sin(a)],[.016,.3,.018],i%6===0?T:'#a39a78',[0,-i*20,i%2?-16:16])}),tube('chest',[0,.235,0],[.29,.045,.4],'#a39a78'),...[0,60,120,180,240,300].map(a=>ball('chest',[.18*Math.cos(a/57.3),-.04,.25*Math.sin(a/57.3)],[.06,.06,.06],a%120?'#b5543a':'#d6cfba')),armband('l_'),armband('r_'),box('hips',[-.02,-.06,.2],[.17,.16,.08],'#8f7449')]},
  // Band jacket and trousers, dark glasses, two small drums on a strap.
  mortar:{hat:'bowler',hatColor:'#d6cfba',hatBand:T,shirt:'#b5852a',trousers:'#d6cfba',boots:'#5b3a22',skin:DARK,belt:null,
   extra:[...shades,...both((p,s)=>[tube(p+'forearm',[0,-.1,0],[.15,.05,.15],T),tube(p+'forearm',[0,-.15,0],[.165,.05,.165],'#d6cfba'),tube(p+'forearm',[0,-.2,0],[.18,.05,.18],T),tube('hips',[.2,.03,s*.085],[.15,.19,.15],'#8f4f2c'),tube('hips',[.2,.13,s*.085],[.155,.02,.155],'#e6e0cf'),tube('hips',[.2,-.05,s*.085],[.155,.025,.155],'#a5a7a6'),box('chest',[.17,.12,s*.06],[.03,.3,.03],'#8a6420',[s*14,0,8])]),jacketTail('#b5852a',1.05),box('chest',[.0,.1,0],[.36,.045,.44],'#3b2a1f',[34,0,0]),...collar('#d6cfba'),armband('l_')]},
  // White coat over fatigues, stethoscope, a leather bag older than the coat.
  medic:{shirt:'#7f9a8c',coat:'#ddd9cd',trousers:OLIVE,hair:HAIR,glasses:'#1a1a1a',skin:DARK,
   extra:[...collar('#ddd9cd'),tube('chest',[.02,.245,0],[.24,.03,.24],'#17181a',[0,0,-20]),box('chest',[.178,.12,.035],[.02,.17,.02],'#17181a',[0,0,8]),tube('chest',[.19,.03,.035],[.055,.03,.055],'#b9bcc0',[0,0,90]),armband('l_'),armband('r_'),box('chest',[.17,.08,-.11],[.03,.1,.08],T),box('hips',[-.02,-.06,.23],[.27,.19,.12],'#5b3a22'),box('hips',[-.02,.045,.23],[.12,.04,.04],'#3b2a1f'),box('hips',[-.02,-.05,.295],[.09,.03,.01],'#d6cfba'),box('hips',[-.02,-.05,.296],[.03,.09,.01],'#d6cfba')]},
  // Boiler suit, goggles pushed up, a spare tire worn as luggage.
  engineer:{hat:'headband',hatBand:'#3b2a1f',shirt:'#5d6e78',trousers:'#5d6e78',gloves:'#6b5032',boots:'#3b2a1f',beard:HAIR,beardLength:.3,bulk:1.05,
   extra:[tube('chest',[-.215,.1,0],[.46,.13,.46],'#1c1c1c',[0,0,90]),tube('chest',[-.25,.1,0],[.25,.09,.25],'#7f7a6c',[0,0,90]),box('chest',[0,.1,0],[.36,.05,.44],'#3b2a1f',[-34,0,0]),
    ...both((p,s)=>[tube('head',[.1,.185,s*.048],[.08,.045,.08],'#a5a7a6',[0,0,80]),tube('head',[.115,.187,s*.048],[.062,.045,.062],'#2f5a50',[0,0,80]),box('hips',[.13,-.07,s*.09],[.07,.13,.11],'#6b4a2a'),tube('hips',[.15,.03,s*.09],[.03,.12,.03],s>0?'#a5a7a6':T),tube(p+'forearm',[0,-.03,0],[.135,.05,.135],'#52616a')]),...pads('#3b2a1f'),armband('l_'),armband('r_'),box('chest',[.17,.13,.09],[.03,.09,.09],'#52616a'),box('chest',[.18,.18,.09],[.02,.05,.02],T)]},
  // Shorts, singlet, satchel, one trouser clip and no trousers to clip.
  scout:{shirt:'#d6cfba',trousers:LIGHT,boots:LIGHT,skin:LIGHT,height:.96,bulk:.92,sleeves:LIGHT,hat:'cap',hatColor:T,hatBand:'#d6cfba',belt:null,
   extra:[...shorts('#3d4a55'),...shortSleeves(T),tube('chest',[0,.05,0],[.3,.07,.36],T),tube('chest',[0,.13,0],[.31,.03,.375],T),box('chest',[0,.1,0],[.33,.045,.42],'#6b4a2a',[36,0,0]),box('hips',[-.08,.0,.19],[.25,.22,.11],'#7d5733'),box('hips',[-.08,.05,.25],[.26,.12,.02],'#5b3a22'),box('hips',[-.08,.11,.19],[.18,.06,.07],'#e6e0cf'),...both(p=>[tube(p+'shin',[0,-.27,0],[.12,.09,.12],'#d6cfba')]),...shoes('#a89c80')]},
  // Team shirt two sizes up, satchel of string, the kite on his back.
  operator:{shirt:T,trousers:SKIN,boots:SKIN,height:.96,hair:HAIR,hat:'cap',hatColor:'#57503f',hatBand:'#d6cfba',belt:null,sleeves:SKIN,
   extra:[...shorts('#8f8361'),...shortSleeves(T),jacketTail(T,1.0),box('chest',[-.2,.16,0],[.03,.44,.44],'#d6cfba',[45,0,0]),box('chest',[-.222,.16,0],[.02,.62,.03],'#6b4a2a'),box('chest',[-.222,.16,0],[.02,.03,.62],'#6b4a2a'),box('chest',[-.216,.27,.0],[.02,.17,.17],'#a8382a',[45,0,0]),...[0,1,2].map(i=>box('chest',[-.215,-.2-.09*i,(i%2?-.03:.03)],[.02,.04,.1],['#a8382a',T,'#b5852a'][i],[i%2?20:-20,0,0])),tube('hips',[.16,-.02,-.12],[.09,.1,.09],'#e6e0cf',[90,0,0]),...shoes('#7a7466')]},
  // The one who left with nothing and came back with a mint suit, a cigar and a gold rifle.
  special:{height:1.09,bulk:1.14,skin:LIGHT,hair:GREY,longHair:true,moustache:GREY,shirt:'#9fc0ae',trousers:'#9fc0ae',boots:'#4a2e1c',belt:null,weaponColor:['#c99a35','#3b2418'],
   extra:[box('chest',[.185,.14,0],[.03,.3,.12],T,[0,0,5]),tube('chest',[.05,.25,0],[.27,.025,.27],'#c99a35',[0,0,-24]),tube('chest',[.212,.1,0],[.055,.02,.055],'#c99a35',[0,0,90]),...both((p,s)=>[box('chest',[.198,.13,s*.085],[.03,.3,.07],'#7fa391',[s*-16,0,5]),box('chest',[.12,.29,s*.09],[.13,.03,.1],T,[s*-26,s*18,-16]),box('head',[.12,.1,s*.046],[.03,.055,.075],'#3a2a18'),box('head',[.118,.13,s*.046],[.035,.012,.085],'#c99a35'),box('head',[.05,.115,s*.1],[.13,.012,.012],'#c99a35'),tube(p+'forearm',[0,-.2,0],[.125,.035,.125],s>0?'#c99a35':T),tube('hips',[0,-.05,0],[.4,.22,.46],'#9fc0ae')]),
    ...[0,1].flatMap(i=>[-1,1].map(s=>box('spine',[.198,.02-.1*i,s*.06],[.02,.025,.025],'#c99a35'))),tube('head',[-.03,.205,0],[.37,.018,.35],'#ddd3b8',[0,0,9]),tube('head',[-.035,.265,0],[.235,.12,.215],'#ddd3b8',[0,0,9]),tube('head',[-.03,.225,0],[.243,.04,.223],T,[0,0,9]),ball('l_upperarm',[0,-.03,0],[.21,.17,.2],'#9fc0ae'),ball('r_upperarm',[0,-.03,0],[.21,.17,.2],'#9fc0ae'),box('chest',[.2,.17,-.13],[.02,.05,.06],T),
    tube('head',[.19,-.005,.04],[.034,.16,.034],'#6a3d1e',[0,-14,78]),tube('head',[.145,.004,.03],[.04,.03,.04],'#c99a35',[0,-14,78]),ball('head',[.27,.012,.058],[.036,.036,.036],'#ff7a28')]},
  // Cane cutter: high straw hat, scarf over the face, leather and sheet metal.
  flamer:{hat:'straw',hatColor:'#9c8248',hatBand:T,shirt:'#a8a28c',trousers:'#6b6350',apron:'#5b3a22',gloves:'#7a4d28',boots:'#1f1b18',skin:DARK,bulk:1.06,
   extra:[ball('head',[.05,.015,0],[.2,.15,.185],T),cone('head',[.105,-.06,0],[.1,.13,.13],T,[180,0,0]),...both((p,s)=>[box(p+'shin',[.08,-.12,0],[.03,.33,.14],'#8a8d8b',[0,0,4]),tube(p+'shin',[0,-.05,0],[.155,.03,.155],'#5b3a22'),tube(p+'shin',[0,-.2,0],[.15,.03,.15],'#5b3a22'),tube(p+'forearm',[0,-.14,0],[.135,.17,.135],'#7a4d28')]),box('l_forearm',[.03,-.1,-.05],[.13,.22,.03],'#8a8d8b'),box('hips',[-.03,-.18,.21],[.09,.42,.018],'#a5a7a6',[0,0,8]),box('hips',[-.06,.05,.21],[.05,.13,.035],'#3b2a1f',[0,0,8]),armband('l_'),armband('r_')]},
 },
 workers:{
  everyone:{skin:SKIN,hair:HAIR,shirt:'#9a9279',trousers:'#5d5a48',boots:'#3b2f25',hat:'cap',hatColor:T,belt:'#3b2a1f'},
  builder:{hat:'helmet',hatColor:'#b9b6aa',hatBand:T,vest:'#6f7a52',shirt:'#c9c3b1'},
  farmer:{hat:'straw',hatColor:STRAW,hatBand:T,shirt:'#d6cfba',skin:DARK,moustache:HAIR},
  miner:{hat:'helmet',hatColor:'#b5852a',hatBand:T,shirt:'#8e5a40',trousers:'#6e4534',beard:HAIR},
  lumberjack:{hat:'cowboy',hatColor:'#8f7a48',hatBand:T,shirt:'#6f8a78',moustache:GREY,hair:GREY,skin:LIGHT},
 },
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:'sedan',lav:'scoutcar',apc:'camello',trade:'canetruck',lightTank:'amphib',tank:'tank55',heavyTank:'grandpa',destroyer:'bighat',flameTank:'caramel',
  arty:'oldhowitzer',superArty:'coastgun',mlrs:'organ',aa:'umbrella',sam:'assembly',radar:'schoolbus',recovery:'towtruck',
  drone:'tourist',strikeDrone:'pigeon',shahed:'kite',apache:'crocodile',lift:'fridge',fighter:'balalaika',jet:'swingwing',cas:'finalexam',bomber:'sameplane',airlift:'flightone',awacs:'oldears',kamikaze:'farewell',
  fishing:'skiff',boat:'torpedo',landing:'landing',corvette:'fourreasons',frigate:'trawlerfrigate',ship:'carefulnavy',cruiser:'powership',battleship:'museumship',tender:'toolbox',cargo:'thirdcountry',carrier:'sugarcarrier',sub:'homesub',
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  lot:[.912,.5,.728],
  hq:'ministry',townCenter:'plaza',home:['casa1','casa2','casa3','casa4'],flats:'panel',office:'hotel',farm:'tobacco',lumber:'cigars',mine:'nickel',oil:'pumpjack',refinery:'sugarmill',market:'ration',university:'campus',
  camp:'stadium',academy:'academy',garage:'cinema',mill:'tankworks',works:'drumworks',heliport:'pavilion',port:'pier',shipyard:'slipway',armory:'museum',repair:'nohay',hospital:'polyclinic',
  guard:'committee',bunker:'bunker',samSite:'palmtrees',coastal:'ninecannon',lab:'listening',fort:'fortress',fieldRepair:'flametree',
 },
}
