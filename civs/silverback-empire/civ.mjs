// Silverback Empire. Everything here is alive. How a civ is put together: civs/README.md
const B=(on,at,size,color,shape='ball',turn)=>({on,shape,at,size,color,...turn&&{turn}})
const both=f=>[-1,1].flatMap(s=>f(s))
// A primate's face: a muzzle, a nose, a heavy brow and ears. `skin` is the bare face, `fur` the coat.
const face=(fur,skin,{muzzle=[.15,.12,.16],nose='#2a211c',ears=skin,ear=[.05,.1,.07],brow=fur}={})=>[
 B('head',[.1,.03,0],muzzle,skin),B('head',[.09+muzzle[0]*.45,.055,0],[.045,.04,.08],nose),B('head',[.09,.137,0],[.075,.05,.2],brow),...both(s=>[B('head',[0,.085,s*.13],ear,ears)]),
]
const tail=(a,b=a,n=15)=>Array.from({length:n},(_,i)=>{const t=i/(n-1);return B('hips',[-.13-.27*Math.sin(t*2.3),-.03-.07*Math.sin(t*3.1)+.5*t*t,.03*Math.sin(t*4)],[.085,.115,.085],(i>>1)%2?b:a)})
// Lamellar armour: rows of small plates on the chest and back, and stacked shoulder guards.
const plates=(c,edge)=>[...[-1,1].flatMap(f=>[0,1,2].map(r=>B('chest',[f*.135,.17-.095*r,0],[.05,.075,.3-.02*r],r%2?edge:c,'box',[0,0,f*-6]))),...both(s=>[0,1].map(r=>B(s<0?'l_upperarm':'r_upperarm',[0,-.02-.075*r,s*.045],[.17,.07,.1],r%2?edge:c,'box')))]
const coat=(fur,hands)=>({hair:fur,shirt:fur,trousers:fur,boots:hands,gloves:hands})
const bronze='#a8742a',lacquer='#8f2417',team='team'

const macaque={skin:'#b8584a',...coat('#8d7a60','#7d5a4a')},macaqueFace=[...face('#8d7a60','#c0604e'),...both(s=>[B('head',[.02,.05,s*.12],[.13,.17,.06],'#9c8a6e')])]
const gorilla={skin:'#3d342e',...coat('#26211e','#37302b'),bulk:1.34,height:1.05},gorillaFace=[...face('#26211e','#4a3f38',{muzzle:[.17,.13,.18]}),B('head',[-.03,.2,0],[.2,.17,.1],'#26211e'),B('chest',[-.1,.08,0],[.2,.38,.42],'#96948d')]
const mandrill={skin:'#5a5636',...coat('#5a5636','#4a4430')},mandrillFace=[...face('#5a5636','#5f8fc8',{muzzle:[.2,.13,.17],nose:'#d02a1c',ears:'#a07a6a'}),B('head',[.135,.085,0],[.15,.055,.05],'#d02a1c'),B('head',[.06,-.06,0],[.13,.15,.13],'#e0a83a'),...both(s=>[B('head',[-.01,.02,s*.125],[.12,.2,.07],'#7a7448')])]
const proboscis={skin:'#c98d66',...coat('#b0642e','#8b8478'),belly:.75},proboscisFace=[...face('#8a4a22','#c98d66',{muzzle:[.13,.11,.15],nose:'#c98d66'}),B('head',[.19,.04,0],[.085,.09,.08],'#d49a74'),B('head',[.21,-.03,0],[.08,.13,.085],'#d49a74'),B('chest',[.1,-.02,0],[.12,.3,.24],'#e0cda8')]
const tarsier={skin:'#a08058',...coat('#8a6c48','#a88a62'),height:.84},tarsierFace=[B('head',[.09,.01,0],[.1,.08,.12],'#b49468'),...both(s=>[B('head',[.09,.085,s*.066],[.1,.135,.13],'#e8941c'),B('head',[.135,.085,s*.068],[.03,.06,.058],'#0e0c0a'),B('head',[-.01,.2,s*.13],[.05,.17,.11],'#c79c80')])]
const howler={skin:'#2f2622',...coat('#8a3416','#3a2a22'),bulk:1.12},howlerFace=[...face('#8a3416','#352a25'),B('head',[.07,-.09,0],[.2,.17,.2],'#a8481e'),...both(s=>[B('head',[0,-.02,s*.11],[.15,.2,.08],'#7a2c12')])]
const snub={skin:'#7fb0cc',...coat('#cf8c2a','#8a6a4a')},snubFace=[...face('#e0a03a','#86b8d4',{muzzle:[.12,.1,.17],nose:'#4a6a80',ears:'#e0a03a'}),...both(s=>[B('head',[.03,.05,s*.13],[.15,.24,.09],'#e6a83e')]),B('chest',[-.12,.05,0],[.1,.42,.34],'#e6b050')]
const capuchin={skin:'#d8bc94',...coat('#3f2b1c','#3a2a20'),height:.92},capuchinFace=[...face('#d8bc94','#dcc098',{muzzle:[.13,.1,.15],brow:'#e4cca4',ears:'#d8bc94'}),...both(s=>[B('head',[.03,.06,s*.115],[.12,.16,.06],'#e4cca4')]),B('chest',[.09,.16,0],[.1,.14,.26],'#e4cca4')]
const gibbon={skin:'#2a2522',...coat('#1e1b1a','#2a2624'),height:.98},gibbonFace=[...face('#ece4d2','#2f2a27',{muzzle:[.11,.09,.13],ears:'#1e1b1a'}),B('head',[.06,-.045,0],[.13,.08,.17],'#ece4d2'),...both(s=>[B('head',[.05,.05,s*.105],[.1,.17,.05],'#ece4d2'),B(s<0?'l_hand':'r_hand',[0,-.03,0],[.09,.11,.08],'#ece4d2')])]
const lemur={skin:'#e4ddd0',...coat('#8d8a86','#3a3836'),height:.92},lemurFace=[B('head',[.12,.02,0],[.17,.09,.11],'#e4ddd0'),B('head',[.2,.03,0],[.05,.045,.06],'#161413'),...both(s=>[B('head',[.085,.09,s*.066],[.08,.1,.095],'#161413'),B('head',[.125,.09,s*.068],[.03,.042,.042],'#f0a020'),B('head',[-.01,.2,s*.11],[.05,.14,.09],'#ece6da')])]
const uakari={skin:'#d8301c',...coat('#c07a3a','#7a4a2a'),hair:'#d8301c',bulk:1.08},uakariFace=[...face('#d8301c','#e03a24',{ears:'#d8301c'}),B('head',[0,.14,0],[.23,.2,.2],'#d8301c'),...both(s=>[B('head',[-.02,-.05,s*.09],[.16,.14,.1],'#cf8a44'),B(s<0?'l_forearm':'r_forearm',[0,-.08,0],[.14,.24,.14],'#c9843e')]),B('chest',[-.06,.02,0],[.3,.46,.44],'#b87034')]

export default {
 name:'Silverback Empire',
 title:'Everything Here Is Alive',
 // --- what makes it play differently -----------------------------------------
 bonuses:[
  {who:'infantry',health:10,speed:5},
  {who:'tanks',health:5},
  {who:'planes',damage:-10},
  {who:'ships',speed:-5},
 ],
 perks:{copiedResearch:25},
 specialUnits:['superTank'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'The Seated King',home:'Organic Housing',flats:'Forty Families Fig',office:'Silverback Mutual',farm:'Royal Apiary',field:'Wildflower Meadow',lumber:'Termite Timber Merchants',mine:'Middle Management Mine',
  oil:'The Trunk Line',refinery:'Pitcher & Daughters',market:'Night Market, Open All Day',university:'The Reading Room',townCenter:'Audible Town Meetings',camp:'Do Not Let Go',academy:'Tower of Quiet People',
  garage:'Long-Stay Elephant Parking',mill:'Bell & Cannon Foundry',works:'Durian Research Institute',airport:'Migratory Airfield',heliport:'Land Before It Closes',port:'Cormorant & Sons',shipyard:'One Log, One Boat',armory:'The Vault That Can Leave',
  repair:'Eight Hands Silk Repairs',hospital:'Two Weeks, No Visitors',guard:'The Gibbon Is the Alarm',bunker:'Enter by the Mouth',atGun:'Tusk Gun Pit',flak:'Woodpecker Flak',samSite:'Good at Catching Things',coastal:'Never Forgets a Ship',lab:'The Observatory Observes You',
  reinforced:'Mossy Old Wall',gate:'Root Gate',fort:'Fort Unblinking',fieldRepair:'Sloth Roadside Assistance',silo:'The Ghost Pepper',
  worker:'Macaque Mason',trade:'Capybara Caravan',fishing:'Cormorant Raft',cargo:'Snorkel Freight',rifle:'Macaque Regular',mg:'Gorilla Gunner',rocket:'Mandrill Rocketeer',manpad:'Proboscis Skywatcher',
  sniper:'Tarsier Night Sniper',mortar:'Howler Mortar',medic:'Snub-Nosed Surgeon',engineer:'Capuchin Sapper',scout:'Gibbon Outrider',dog:'Dhole',operator:'Lemur Signaller',special:'The Old Guard',flamer:'Red-Faced Uakari',
  humvee:'Borrowed Leopard',lav:'Nothing to See Here',apc:'Pangolin Transit',lightTank:'Already Angry',tank:'Two Horns, Two Guns',heavyTank:'The Castle Came With It',destroyer:'The Long Nose',flameTank:'Boils Its Own Ammunition',
  arty:'Howler Howitzer',mlrs:'Sharp Objection',aa:'Head and Shoulders Above',sam:'Do Not Lick',radar:'Echo Location Dept.',recovery:'There Eventually',superTank:'The Old One Wakes',
  drone:'Thirty Thousand Eyes',fpv:'Holding a Grudge',strikeDrone:'Patient Vulture',apache:'Hercules, Beetle',lift:'Heavy Lift, Light Seed',fighter:'Kingfisher',jet:'Peregrine',cas:'It Has Been Staring',bomber:'Bombs by Lamplight',airlift:'Inflated Self-Regard',awacs:'The Night Shift',heavyBomber:'The Swarm',
  boat:'Water Strider',landing:'Mind the Teeth',corvette:'Twelve Paddles, No Brakes',frigate:'Two Hulls, Two Leaves',ship:'Parked Too Long',cruiser:'The Loud Barge',battleship:'The Reclining King',sub:'Just a Log',missileSub:'A Much Bigger Log',carrier:'Seasonal Airfield',tender:'Floating Hot Spring',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
   everyone:{...macaque,belt:'#4a2c19',weaponColor:['#6b4526','#3a3836']},
   rifle:{hat:'helmet',hatColor:bronze,hatBand:team,vest:lacquer,sash:team,extra:[...macaqueFace,...plates(lacquer,team),...tail('#8d7a60')]},
   mg:{...gorilla,sash:team,weapon:'gatling',weaponColor:['#6b4526',bronze],extra:[...gorillaFace,...both(s=>[B(s<0?'l_upperarm':'r_upperarm',[0,.01,s*.03],[.24,.19,.21],bronze),B(s<0?'l_upperarm':'r_upperarm',[0,.045,s*.05],[.12,.15,.13],team),B(s<0?'l_forearm':'r_forearm',[0,-.12,0],[.13,.09,.13],bronze,'cylinder')])]},
   rocket:{...mandrill,hat:'headband',hatBand:team,vest:team,weapon:'tube',weaponColor:['#c79a22','#5b4a1c'],extra:[...mandrillFace,...both(s=>[B(s<0?'l_upperarm':'r_upperarm',[0,-.02,s*.03],[.17,.1,.14],lacquer,'box')])]},
   manpad:{...proboscis,vest:lacquer,sash:team,weapon:'tube',weaponColor:['#4f7f38','#c79a22'],extra:[...proboscisFace,B('head',[-.01,.27,0],[.2,.15,.2],team,'cylinder'),B('head',[-.01,.35,0],[.03,.03,.03],bronze),...tail('#e0d8c4')]},
   sniper:{...tarsier,cape:'#4b6a2c',scarf:team,weapon:'longrifle',extra:[...tarsierFace,...[[-.15,.12,-.12,team,30],[-.17,.0,.1,'#5e8a30',-20],[-.17,-.14,-.06,'#3f6a24',12],[-.15,.14,.13,'#3f6a24',-35],[-.17,-.24,.1,team,20],[-.1,-.3,-.1,'#5e8a30',-14]].map(([x,y,z,c,t])=>B('chest',[x,y,z],[.03,.2,.11],c,'ball',[t,0,0])),B('head',[-.09,.17,0],[.12,.03,.2],'#5e8a30','ball',[0,0,25])]},
   mortar:{...howler,belly:.5,apron:'#7a5a3a',scarf:team,extra:[...howlerFace,...tail('#8a3416'),B('chest',[-.16,.05,.0],[.12,.34,.16],'#c9a85a','cylinder',[14,0,0]),...[-.04,.04].map(z=>B('chest',[-.16,.24,z],[.06,.08,.06],lacquer,'cone'))]},
   medic:{...snub,apron:'#ded4bc',hat:'headband',hatBand:'#ded4bc',scarf:team,vest:team,extra:[...snubFace,B('hips',[.02,-.06,.19],[.18,.17,.1],'#ded4bc','box'),B('hips',[.02,-.05,.245],[.1,.03,.01],'#b3231d','box'),B('hips',[.02,-.05,.245],[.03,.1,.01],'#b3231d','box'),...tail('#cf8c2a')]},
   engineer:{...capuchin,vest:team,glasses:bronze,extra:[...capuchinFace,...[-.1,0,.1].map((x,i)=>B('hips',[x,-.05,.19],[.035,.2,.035],['#8a8578','#6b4526','#8a8578'][i],'box')),B('chest',[-.17,.1,0],[.05,.42,.05],'#6b4526','cylinder',[38,0,0]),B('chest',[-.17,.24,-.12],[.07,.09,.16],'#8a8578','box',[38,0,0]),...tail('#3f2b1c')]},
   scout:{...gibbon,sash:team,hat:'headband',hatBand:team,weapon:'bow',extra:[...gibbonFace,B('chest',[-.15,.06,.02],[.1,.4,.12],lacquer,'cylinder',[22,0,0]),...[-.03,.0,.03].map(z=>B('chest',[-.15,.29,.1+z],[.02,.14,.02],'#e0d8c4','box',[22,0,0]))]},
   operator:{...lemur,vest:team,extra:[...lemurFace,...tail('#ece6da','#1a1817',17),B('chest',[-.16,.08,0],[.09,.24,.22],lacquer,'box'),B('chest',[-.17,.34,.07],[.018,.36,.018],bronze,'cylinder')]},
   special:{...gorilla,height:1.13,bulk:1.42,hat:'crown',cape:team,beard:'#b0aea6',beardLength:.8,weapon:'blunderbuss',weaponColor:['#6b4526',bronze],extra:[...gorillaFace.filter(e=>e.on!=='chest'),...plates(bronze,'#d0a040'),...both(s=>[B('head',[-.02,.03,s*.115],[.14,.22,.07],'#a8a69e'),B(s<0?'l_forearm':'r_forearm',[0,-.12,0],[.15,.13,.15],bronze,'cylinder')]),B('chest',[.17,.12,0],[.05,.12,.12],'#4f8a6c')]},
   flamer:{...uakari,scarf:team,pack:bronze,weaponColor:[bronze,'#3a3836'],extra:[...uakariFace]},
 },
 workers:{
   everyone:{...macaque,vest:team,belt:'#4a2c19',hat:'straw',extra:[...macaqueFace,...tail('#8d7a60')]},
   farmer:{...snub,hat:'straw',vest:team,extra:snubFace},
   miner:{...gorilla,hat:'helmet',hatColor:bronze,hatBand:team,vest:team,extra:gorillaFace},
   lumberjack:{...howler,hat:'headband',hatBand:team,vest:team,extra:howlerFace},
 },
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:{file:'leopard',size:1.2},lav:{file:'chameleon',size:1.12},apc:'pangolin',trade:'capybara',lightTank:{file:'boar',size:1.2},tank:'rhino',heavyTank:'elephant',destroyer:{file:'anteater',size:1.25},flameTank:'bombardier',superTank:'colossus',
  arty:'howler',mlrs:'porcupine',aa:'giraffe',sam:{file:'frog',size:1.1},radar:{file:'bat',size:0.72},recovery:'sloth',
  drone:'dragonfly',strikeDrone:'vulture',apache:'beetlecopter',lift:{file:'dandelion',size:0.6},fighter:'kingfisher',jet:'falcon',cas:{file:'shoebill',size:1.12},bomber:{file:'atlasmoth',size:1.4},airlift:{file:'bullfrog',size:0.9},awacs:{file:'owl',size:1.2},
  fishing:'cormorant',boat:'strider',landing:'hippo',corvette:{file:'dragonboat',size:1.12},frigate:'crabclaw',ship:'figship',cruiser:{file:'bellbarge',size:0.92},battleship:'reclining',tender:{file:'spa',size:0.8},cargo:'snorkel',carrier:{file:'lilydeck',size:1.18},sub:'crocodile',
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  lot:[.912,.5,.728],
  hq:'seated',home:['nesthome','gourdhome','snailhome'],flats:'banyan',office:'abacus',farm:'apiary',lumber:'termites',mine:'molemine',oil:'trunkpump',refinery:'pitchers',market:'stumpmarket',university:'library',townCenter:'drumhall',
  camp:'ringyard',academy:'dojo',garage:'stable',mill:'foundry',works:'durian',heliport:'rafflesia',port:'netport',shipyard:'logyard',armory:'armadillo',repair:'silkshop',hospital:'bathhouse',
  guard:'perch',bunker:'serpent',samSite:'flytraps',coastal:'trunkgun',lab:'observatory',fort:'ziggurat',fieldRepair:'leaftent',
 },
}
