// Gauls. How a civ is put together: civs/README.md
// They gave the world the barrel, soap, chain mail and trousers, and have not let it forget.
// Everyone is a sculpted figure from figures/, every machine is drawn with ink lines.
const man=(figure,legs=.66,height=1.2)=>({figure,legs,height}),ink=file=>({file,ink:true})

export default {
 name:'Gauls',
 title:'Of All the Gaul',
 flag:['#3f6f3a','#e8cf86','#b5562f'],
 // --- what makes it play differently -----------------------------------------
 bonuses:[
  {who:'infantry',speed:8,damage:5},
  {who:'vehicles',cost:-6,health:-4},
  {who:'defenses',health:8},
  {who:'helicopters',cost:-6},
  {who:'ships',health:-6},
 ],
 perks:{trade:8},
 specialUnits:['superTank','superArty','kamikaze','shahed','heavyBomber'],
 // --- names ------------------------------------------------------------------
 names:{
  hq:'Moot Point',home:'Thatch Entertainment',flats:'The Last Straw',office:'Tribal and Error',farm:'Going Against the Grain',field:'Hay, That\'s Mine',lumber:'Knot Our Problem',mine:'Ore Else',
  oil:'Well, Well, Well',refinery:'Soap Opera',market:'Gaul or Nothing',university:'Rote and Branch',townCenter:'Feast Accompli',camp:'Bed and Breakfist',academy:'School of Hard Nox',
  garage:'Wheel Be Back',mill:'Chain Mail Order',works:'Keg of Trouble',airport:'Flight Risk',heliport:'Wicker Basket Case',port:'Quay Mistake',shipyard:'Keel or Be Keeled',armory:'Axe Me Nicely',
  repair:'Barrel of Laths',hospital:'Herbal Remorse',guard:'Watch It',bunker:'Barrow Minded',atGun:'High Stakes',flak:'Duck!',samSite:'Put a Cork in It',coastal:'Cliffhanger',lab:'Brew Ha Ha',
  reinforced:'Rampart Speculation',gate:'Gate Expectations',fort:'Over the Hillfort',fieldRepair:'Patch Me If You Can',silo:'Grounds for Concern',
  pipe:'Hollow Log, Hollow Promise',road:'Off the Beaten Path',bridge:'Troll Free Number',runway:'Wing It and See',seaMine:'Barrel of Regret',
  worker:'Bagotrix',trade:'Logistix',fishing:'Fishstix',cargo:'Trailmix',
  rifle:'Ballistix',mg:'Tonofbrix',engineer:'Cementmix',sniper:'Nitpix',special:'Vendetta',scout:'Walkingstix',rocket:'Candlestix',manpad:'Supersonix',
  medic:'Placebix',mortar:'Cakemix',operator:'Paraphernalia',flamer:'Pyrotechnix',dog:'Apathetix',
  humvee:'Slapstix',lav:'Frenetix',apc:'Picnix',lightTank:'Rheumatix',tank:'Heavytactix',heavyTank:'Lethargix',destroyer:'Kleptomanix',flameTank:'Barbecuix',
  arty:'Acrobatix',mlrs:'Toothpix',aa:'Hysterix',sam:'Cocktailstix',radar:'Insomnia',recovery:'Mechanix',superTank:'Extravaganza',superArty:'Domestix',
  drone:'Optix',fpv:'Quickfix',strikeDrone:'Minestronix',shahed:'Antihistamix',kamikaze:'Catatonix',apache:'Syncopatix',lift:'Hyperbola',fighter:'Fisticuffix',jet:'Melodramatix',
  cas:'Drumstix',bomber:'Pathetix',heavyBomber:'Elastix',airlift:'Phlegmatix',awacs:'Nostalgix',
  boat:'Bureaucratix',landing:'Diplomatix',corvette:'Autocratix',frigate:'Problematix',ship:'Theatrix',cruiser:'Hydraulix',battleship:'Politix',
  sub:'Claustrophobia',missileSub:'Persona Nongrata',carrier:'Memorabilia',tender:'Etcetera',
 },
 // --- people -----------------------------------------------------------------
 soldiers:{
  rifle:man('ballistix',.80,1.25),mg:man('tonofbrix',.58,1.25),engineer:man('cementmix',.62),sniper:man('nitpix',.62,1.1),special:man('vendetta',.88,1.3),scout:man('walkingstix',.72),
  rocket:man('candlestix',.64),manpad:man('supersonix',.62),medic:man('placebix',.62),mortar:man('cakemix',.58),operator:man('paraphernalia',.64),flamer:man('pyrotechnix',.62),
 },
 workers:{builder:man('g_builder',.62),farmer:man('g_farmer',.66),miner:man('g_miner',.54,1.1),lumberjack:man('g_lumberjack',.66)},
 // --- vehicles: which model in models/ each unit uses --------------------------
 models:{
  humvee:ink('lost_chariot'),lav:ink('boar_chariot'),apc:ink('picnic_wagon'),lightTank:ink('log_ram'),tank:ink('boar_ram'),heavyTank:ink('ox_tower'),destroyer:ink('borrowed_ballista'),
  flameTank:ink('rolling_forge'),arty:ink('borrowed_catapult'),mlrs:ink('javelin_rack'),aa:ink('goose_hater'),sam:ink('cork_barrels'),radar:ink('lookout_pole'),recovery:ink('windlass'),
  trade:ink('ox_wagon'),superTank:ink('rolling_hall'),superArty:ink('inlaw_trebuchet'),drone:ink('spy_basket'),strikeDrone:ink('soup_glider'),shahed:ink('hive_dart'),kamikaze:ink('feather_man'),
  apache:ink('mill_copter'),lift:ink('family_lift'),fighter:ink('goose_rider'),jet:ink('bellows_jet'),cas:ink('boar_glider'),bomber:ink('boulder_bomber'),heavyBomber:ink('trouser_balloon'),
  airlift:ink('ox_plane'),awacs:ink('armchair_plane'),fishing:ink('fishing_boat'),boat:ink('rowing_committee'),landing:ink('barrel_raft'),corvette:ink('wrong_way'),frigate:ink('stone_dropper'),
  ship:ink('twelve_captains'),cruiser:ink('half_a_galley'),battleship:ink('floating_assembly'),carrier:ink('floating_field'),tender:ink('market_boat'),cargo:ink('barrel_boat'),sub:ink('barrel_sub'),
 },
 // --- buildings: which picture in buildings/ each one uses ---------------------
 buildings:{
  hq:{file:'moot_point',lot:[.959,.500,.978]},
  home:[{file:'thatch_entertainment',lot:[.959,.500,.977]},{file:'turf_house',lot:[.959,.500,.976]},{file:'barrel_house',lot:[.959,.500,.978]}],
  flats:{file:'the_last_straw',lot:[.959,.500,.980]},
  office:{file:'tribal_and_error',lot:[.959,.500,.979]},
  farm:{file:'against_the_grain',lot:[.959,.500,.977]},
  lumber:{file:'knot_our_problem',lot:[.959,.500,.975]},
  mine:{file:'ore_else',lot:[.959,.500,.970]},
  oil:{file:'well_well_well',lot:[.959,.500,.975]},
  refinery:{file:'soap_opera',lot:[.959,.500,.978]},
  market:{file:'gaul_or_nothing',lot:[.959,.500,.971]},
  university:{file:'rote_and_branch',lot:[.959,.500,.981]},
  townCenter:{file:'feast_accompli',lot:[.959,.500,.981]},
  camp:{file:'bed_and_breakfist',lot:[.959,.500,.976]},
  academy:{file:'hard_nox',lot:[.959,.500,.972]},
  garage:{file:'wheel_be_back',lot:[.959,.500,.980]},
  mill:{file:'chain_mail_order',lot:[.959,.500,.981]},
  works:{file:'keg_of_trouble',lot:[.959,.500,.976]},
  heliport:{file:'wicker_basket_case',lot:[.959,.500,.974]},
  port:{file:'quay_mistake',lot:[.959,.500,.974]},
  shipyard:{file:'keel_or_be_keeled',lot:[.959,.500,.979]},
  armory:{file:'axe_me_nicely',lot:[.959,.500,.977]},
  repair:{file:'barrel_of_laths',lot:[.959,.500,.974]},
  hospital:{file:'herbal_remorse',lot:[.959,.500,.979]},
  guard:{file:'watch_it',lot:[.959,.500,.981]},
  bunker:{file:'barrow_minded',lot:[.959,.500,.970]},
  samSite:{file:'put_a_cork_in_it',lot:[.959,.500,.970]},
  coastal:{file:'cliffhanger',lot:[.959,.500,.978]},
  lab:{file:'brew_ha_ha',lot:[.959,.500,.974]},
  fort:{file:'over_the_hillfort',lot:[.959,.500,.972]},
  fieldRepair:{file:'patch_me',lot:[.959,.500,.972]},
 },
}
