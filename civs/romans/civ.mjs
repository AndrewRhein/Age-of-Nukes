// Romans. How a civ is put together: civs/README.md
// Everyone is a sculpted figure from figures/, every machine is drawn with ink lines.
const man=(figure,legs=.66,height=1.2)=>({figure,legs,height}),ink=file=>({file,ink:true})

export default {
 name:'Romans',
 title:'The Bare Minimum',
 flag:['#b8322c','#d8a441','#8c2420'],
 // --- what makes it play differently -----------------------------------------
 bonuses:[
  {who:'infantry',health:8,cost:-5},
  {who:'artillery',range:8,damage:6},
  {who:'defenses',health:10},
  {who:'vehicles',speed:-6},
  {who:'planes',health:-10},
  {who:'submarines',cost:-15,health:-10},
 ],
 perks:{moneyPerBuilding:5},
 specialUnits:['superTank','superArty','kamikaze','shahed','heavyBomber'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'The Bare Minimum',home:'Domus Sweet Domus',flats:'Insula to Injury',office:'Rome Office',farm:'Swine & Dine',field:'Vineyard, Whine Included',lumber:'Log In',mine:'Taken for Granite',
  oil:'Crude Oil, Rude Staff',refinery:'Slickus Maximus',market:'Carpe Per Diem',university:'Forum Follows Function',townCenter:'Back in a Day',camp:'In Tents Training',academy:'Pilum High',
  garage:'Chariots of Hire',mill:'Irony Works',works:'No Open Flamus',airport:'Icarus Regional',heliport:'Winging It',port:'Fishful Thinking',shipyard:'Trireme & Error',armory:'Siege the Day',
  repair:'Spare Parthians',hospital:'Rigormortus & Sons',guard:'Halt! Who Goths There?',bunker:'Moat Point',atGun:'Et Two, Brute',flak:'Pointy End Up',samSite:'Bird Strike',coastal:'Shore Thing',lab:'Eureka* (*Mostly)',
  reinforced:'Hadrian Had a Wall',gate:'Vomitorium Exit Only',fort:'Hold the Fortus',fieldRepair:'Quick Fixus',silo:'Pluto Has Entered the Chat',
  pipe:'Lead Pipe, Probably Fine',road:'Via Long Way Round',bridge:'A Bridge Too Farus',runway:'Via Upward',seaMine:'Pufferfishus',
  worker:'Overworktunderpaidus',trade:'Emptypromus',fishing:'Ravenus Octopus',cargo:'Conspicuus Mucus',
  rifle:'Cantseeathingus',mg:'Theyoutnumberus',engineer:'Shortnotus',sniper:'Incognitus',special:'Humungus',scout:'Missedthebus',rocket:'Blunderbus',manpad:'Theyreontous',
  medic:'Malpractus',mortar:'Rumpus',operator:'Zoomus Onmutus',flamer:'Halitosus',dog:'Cluelus',
  humvee:'Ludicrus',lav:'Rambunctius Toddlerus',apc:'Justbetweenus',lightTank:'Preposterus',tank:'Betterthemthanus',heavyTank:'Irrelephantus',destroyer:'Riskybusinus',flameTank:'Tonsillitus',
  arty:'Onager Management',mlrs:'Filibusterus',aa:'Anxius Walrus',sam:'Expertwitnus',radar:'Notorius Gossipus',recovery:'Midlifecrisus',superTank:'Furius Colossus',superArty:'Dangerus Apparatus',
  drone:'Postoffus',fpv:'Autocorrectus',strikeDrone:'Poeticjustus',shahed:'Spontaneus Combustus',kamikaze:'Glorius Retreatus',apache:'Ruckus',lift:'Sumptuus Hummus',fighter:'Whyalwaysus',jet:'Theyleftwithoutus',
  cas:'Thatmakestwoofus',bomber:'Hilarius Anecdotus',heavyBomber:'Gorgeus Bubblus',airlift:'Trojanhorsus',awacs:'Superstitius Nonsensus',
  boat:'Row, Man',landing:'Contactus',corvette:'Unfinishedbusinus',frigate:'Ominus Silencus',ship:'Trireme and Terror',cruiser:'Sanctimonius Lecturus',battleship:'Coloss-Sea-Um',
  sub:'Captain Sunk Costa',missileSub:'Costa Doing Business',carrier:'Aqueduct Tape',tender:'Quidproquus',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  rifle:man('cantseeathingus',.66,1.25),mg:man('theyoutnumberus',.6,1.25),engineer:man('shortnotus'),sniper:man('incognitus'),special:man('humungus',.74,1.35),scout:man('missedthebus',.74),
  rocket:man('blunderbus'),manpad:man('theyreontous'),medic:man('malpractus'),mortar:man('rumpus'),operator:man('zoomus',.66,1.25),flamer:man('halitosus'),
 },
 workers:{builder:man('builder'),farmer:man('farmer'),miner:man('miner'),lumberjack:man('lumberjack')},
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:ink('chariot'),lav:ink('ostriches'),apc:ink('testudo'),lightTank:ink('rhino'),tank:ink('ramhut'),heavyTank:ink('elephant'),destroyer:ink('columngun'),flameTank:ink('lionhead'),
  arty:ink('onager'),mlrs:ink('filibuster'),aa:ink('parasol'),sam:ink('eagles'),radar:ink('gossip'),recovery:ink('treadcrane'),trade:ink('oxcart'),superTank:ink('siegetower'),superArty:ink('aqueduct'),
  drone:ink('pigeon'),strikeDrone:ink('eagle'),shahed:ink('flyingjar'),kamikaze:ink('waxwings'),apache:ink('helmetcopter'),lift:ink('litter'),fighter:ink('gliderfighter'),jet:ink('skychariot'),
  cas:ink('skyscorpion'),bomber:ink('skytemple'),heavyBomber:ink('flyingbaths'),airlift:ink('woodenhorse'),awacs:ink('augur'),
  fishing:ink('fishing'),boat:ink('rowmans'),landing:ink('corvus'),corvette:ink('corvette'),frigate:ink('frigate'),ship:ink('trireme'),cruiser:ink('templeship'),battleship:ink('colossseaum'),
  carrier:ink('aquacarrier'),tender:ink('tender'),cargo:ink('cargo'),sub:ink('sunkcosta'),
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 // lot=[width/W,centerX/W,centerY/H]. The camera sees the front corner
 // one quarter of the projected lot width below its centre (30° above
 // ground); measure that front edge in the original transparent artwork.
 // These values preserve authored scale and put the real ground contact,
 // construction stages, ruins, and generated sun shadow on the same lot.
 buildings:{
  hq:{file:'bare_minimum',lot:[.920,.500,.68548]},
  home:[{file:'domus',lot:[.959,.500,.71868]},{file:'corner_shop',lot:[.959,.500,.67617]},{file:'leaning_house',lot:[.959,.500,.71076]}],
  flats:{file:'insula',lot:[.959,.500,.78922]},
  office:{file:'rome_office',lot:[.959,.500,.70879]},
  farm:{file:'swine_and_dine',lot:[.959,.500,.67293]},
  lumber:{file:'log_in',lot:[.959,.500,.64418]},
  mine:{file:'taken_for_granite',lot:[.959,.500,.67251]},
  oil:{file:'olive_press',lot:[.959,.500,.65277]},
  refinery:{file:'slickus_maximus',lot:[.959,.500,.73424]},
  market:{file:'carpe_per_diem',lot:[.959,.500,.70284]},
  university:{file:'forum',lot:[.959,.500,.67716]},
  townCenter:{file:'back_in_a_day',lot:[.959,.500,.69782]},
  camp:{file:'in_tents',lot:[.946,.500,.55177]},
  academy:{file:'pilum_high',lot:[.959,.500,.67716]},
  garage:{file:'chariots_of_hire',lot:[.959,.500,.68109]},
  mill:{file:'irony_works',lot:[.959,.500,.74736]},
  works:{file:'no_open_flamus',lot:[.959,.500,.70154]},
  heliport:{file:'winging_it',lot:[.959,.500,.72062]},
  port:{file:'fishful_thinking',lot:[.959,.500,.73608]},
  shipyard:{file:'trireme_and_error',lot:[.959,.500,.65339]},
  armory:{file:'siege_the_day',lot:[.959,.500,.68794]},
  repair:{file:'spare_parthians',lot:[.959,.500,.65699]},
  hospital:{file:'rigormortus',lot:[.959,.500,.69289]},
  guard:{file:'who_goths_there',lot:[.959,.500,.76074]},
  bunker:{file:'moat_point',lot:[.959,.500,.68794]},
  samSite:{file:'bird_strike',lot:[.959,.500,.67550]},
  coastal:{file:'shore_thing',lot:[.953,.500,.67984]},
  lab:{file:'eureka',lot:[.959,.500,.69572]},
  fort:{file:'hold_the_fortus',lot:[.953,.500,.74311]},
  fieldRepair:{file:'quick_fixus',lot:[.959,.500,.66096]},
 },
}
