import {addFreightResearch} from './freight_research.mjs'
import {addMunicipal} from './municipal.mjs'
import {addGathering} from './gathering.mjs'
import {configureRoster,epochs,resources} from './rules.mjs'
import {mounts} from './mounts.mjs'
import {spec,techPrice,doctrine} from './doctrine.mjs'
import {civs} from './civs.mjs'
// Gameplay IDs are stable. "art" points at a replaceable visual family, never a nation.
export const nations=['France','United States','Germany','United Kingdom','Russia','Israel','Iran','China','Japan',...civs.map(c=>c.name)].map(name=>[name,'Standard forces','Shared technology tree','star'])
// How many of them are built in. Custom civs (engine/civs.mjs) follow.
export const builtIn=nations.length-civs.length
export const maps=['Sapphire Coast','Pine Inlet','Sunset Basin','Great Desert','Desert Oasis','Dune Sea','Islands','Team Islands','Four Lakes','Ring Basin','Crossroads','Heartland','River Valley','Alpine Pass','Willow Marsh','Florida & Caribbean','West Asia & Middle East','Ancient Gaul & Armorica'],ages=epochs,res=resources
export const types={}
const categories=['Civil','Infantry','Vehicles','Air','Navy','Economy','Military','Defense','Infrastructure']
let category
// Workers build at a quarter of their old pace: every site takes four times
// as long for one builder (more builders still share the work).
export const BUILD_PACE=4
// Every building is two and a half times as tough as it was.
// Every building has twice the health it had (was 2.5).
export const BUILDING_HP=5
function site(k,name,img,size,hp,cost,time,desc,age=0,extra={}){
 types[k]={k,name,img,size,hp:Math.round(hp*BUILDING_HP),cost,time:time*BUILD_PACE,desc,age,category,b:true,train:[],vision:9,...extra}
}
category=categories[5]
site('hq','Headquarters',0,5,1900,[0,230,120],25,'Train workers and advance eras. Rebuild a lost HQ while another unit producer survives.',0,{vision:17,damage:14,range:6.6,delay:10,anti:true})
site('home','House',1,2,390,[0,55],6,'Adds 8 population and 30 Money per minute.',0,{capacity:8})
site('flats','Apartment complex',14,4,980,[0,132,52],15,'Adds 24 population and 90 Money per minute.',1,{capacity:24})
site('office','Office tower',14,3,960,[0,165,85],14,'Earns up to 120 Money/min with 3 houses or 1 apartment.',1)
site('farm','Barn',8,3,420,[0,55],6,'Food drop-off for field workers.',0,{drop:[0]})
site('field','Agricultural field',12,4,200,[0,40],4,'One farmer per plot. The builder begins farming and replants automatically.')
site('lumber','Lumberyard',2,2,420,[0,45],6,'Timber collection point.',0,{drop:[1]})
site('mine','Mining camp',2,2,430,[0,50],6,'Steel collection point.',0,{drop:[2]})
site('oil','Oil pump',9,3,660,[0,125,95],12,'Build on an oil field. Connect to a refinery for 4–6 oil/s.',0)
site('refinery','Refinery',15,4,900,[0,150,150,0,5000],16,'Receives oil through connected pipelines. One can serve multiple fields.',0)
// 30% smaller again (was 6 x 6), still on the even road grid.
site('market','Market',2,4,1100,[0,180,45],12,'Accepts food, timber and steel. Buy and sell goods for Money at prices shared by every player. Trains trade trucks at a finished road exit.',0,{drop:[0,1,2],peaceful:true,grid:2})
site('university','University',0,4,990,[0,185,65],16,'Research economic upgrades.',1)
// A second seat of government: every drop-off of the headquarters and its
// workers, nothing else. Eras still advance only at the headquarters.
site('townCenter','Town center',0,5,1700,[0,400,250,0,300],40,'Drop-off for food, timber and steel. Trains workers. Counts as a headquarters for victory.',0,{vision:15,damage:14,range:6.6,delay:10,anti:true,drop:[0,1,2],limit:4})
category=categories[6]
site('camp','Barracks',3,4,820,[0,125,30],10,'Train standard infantry.')
site('academy','Military academy',3,4,1030,[0,160,100],14,'Train specialist infantry.',1)
site('garage','Vehicle factory',4,4,980,[0,135,80],13,'Build scouts, transports and support vehicles.',1)
site('mill','Tank factory',4,4,1150,[0,155,115],14,'Build tanks and tank destroyers.',0)
site('works','Artillery factory',15,4,1150,[0,155,115],14,'Produce mobile artillery and air defense.',0)
site('airport','Airfield',5,3,940,[0,195,180,65],16,'Twelve aircraft berths behind sliding hangar doors. Repairs, re-arms and refuels aircraft between sorties.',2,{span:11})
// One base for helicopters and drones.
site('heliport','Helipad',14,4,780,[0,120,115,40],12,'Build and service helicopters, and launch reconnaissance and strike drones. Helicopters need no fuel.',2)
// The naval yard took in the fishing dock: fishing boats and their catch too.
site('port','Naval yard',13,4,1080,[0,150,65],12,'Launch fishing boats, warships and container vessels. Accepts the catch and sea trade.',0,{shore:true,drop:[0]})
site('shipyard','Advanced shipyard',13,5,1450,[0,225,180,50],20,'Build heavy ships and submarines on the shoreline.',2,{shore:true})
// The armory took in the military research center.
site('armory','Armory',3,4,800,[0,120,65],12,'Research weapons, armor and detection range.',1)
site('repair','Repair depot',4,4,780,[0,120,75],12,'Restores 12 HP per second to nearby vehicles.',1,{repairs:12})
site('hospital','Hospital',14,3,830,[0,110,70],12,'Restores 5 HP per second to nearby infantry and workers.',0,{heal:5})
category=categories[7]
site('guard','Guard tower',7,2,1300,[0,70,95],10,'Infantry/workers take +80% game damage; armored vehicles take 12% of normal. Also engages air and sea.',0,{damage:23,delay:10,range:15,anti:true,vision:17,against:'foot',armoredTargetMultiplier:.12})
site('bunker','Machine gun bunker',7,2,1850,[0,100,75],11,'Infantry/workers take +80% game damage; armored vehicles take 12% of normal. Holds four soldiers.',0,{damage:10,delay:4,range:6,carry:4,against:'foot',armoredTargetMultiplier:.12})
site('atGun','Anti-tank emplacement',7,2,1200,[0,80,115],10,'Strong against armor.',1,{damage:41,delay:18,range:8,against:'armor',vision:11})
site('flak','Anti-aircraft emplacement',7,2,1150,[0,75,90],11,'Short-range defense against aircraft.',1,{damage:22,delay:5,range:8,anti:true,only:'air',vision:12})
site('samSite','SAM battery',7,3,1300,[0,100,180,45],16,'Long-range air defense.',2,{damage:90,delay:44,range:16,anti:true,only:'air',vision:20})
site('coastal','Coastal battery',7,3,1600,[0,110,155],16,'Bombards naval targets.',1,{damage:75,delay:19,range:15,only:'sea',vision:19})
site('lab','Radar station',10,3,620,[0,90,135,60],13,'Reveals a wide area. Detects targets well beyond the front.',1,{vision:26})
// The only wall since the light concrete wall went: available from the start.
site('reinforced','Reinforced wall',11,1,1900,[0,18,22],4,'Heavily reinforced defensive barrier. Drag to build a line.',0)
site('gate','Gate',11,1,2800,[0,36,32],6,'Six walls wide, door four wide. Opens for allies until you lock it.')
site('fort','Fortress',3,5,5450,[0,460,620,110,260],39,'Area defense against ground, naval and air targets. Has sonar, holds 12 infantry and trains national ground units.',1,{vision:17,damage:54,delay:10,range:12,splash:1.25,anti:true,sonar:true,carry:12})
site('silo','Nuclear missile silo',7,7,4200,[0,2800,4800,2700,9000],480,'Includes one missile. Construction is public. First launch starts an eight-minute deadline to win.',2,{requires:'armory',study:'sensors'})
category=categories[8]
site('pipe','Pipeline',9,1,130,[0,3,4],1,'Drag from pump to refinery. Click to replace a lost section.',0,{surface:true,vision:2})
site('road','Road',12,2,360,[0,7,4],2,'Two lanes. Drag connected stretches between markets. Trucks require roads. Ground speed +35%.',0,{surface:true,grid:2,peaceful:true})
site('bridge','Bridge',11,2,1300,[0,180,140,0,80],24,'Build continuous bridge sections over water.',0,{surface:true,grid:2,peaceful:true})
site('runway','Runway',12,3,430,[0,45,45],6,'Emergency refueling strip. Supports one aircraft.',2,{surface:true})
site('fieldRepair','Field repair station',2,2,390,[0,55,45],7,'Restores 6 HP per second to nearby vehicles.',1,{repairs:6})

// Population: every soldier and worker 1. Tanks, armored vehicles, artillery,
// aircraft, warships and freighters 2. Drones and small soft vehicles 1.
function unit(k,name,art,facility,hp,speed,vision,range,damage,delay,cost,time,desc,extra={}){
 const age=['works','mill'].includes(facility)?1:types[facility].age
 types[k]={k,name,art,facility,hp,speed,vision,range,damage,delay,cost,time,desc,category,age,size:1,
 ...category==='Vehicles'?{armor:true,pop:2}:category==='Air'?{air:true,pop:2}:category==='Navy'?{sea:true,pop:2}:{pop:1},...extra}
 types[facility].train.push(k)
}
category=categories[0]
unit('worker','Worker','worker','hq',52,2.05,10,0,3,12,[48],6,'Gathers resources, constructs buildings and repairs structures. Fights back with hand tools, poorly.',{melee:true,civilian:true})
types.townCenter.train.push('worker')
// Local fantasy service. Its University only offers training when a paid
// Sanctuary Charter is complete; it is not a normal producer or tech-tree line.
unit('invoker','Invoker (fictional)','worker','university',90,2.05,13,0,0,0,[180,80,0,0,250],20,'Standard Solo fantasy Invoker. Accumulates personal Faith; concentrates to invoke original civilian area magic.',{limit:1,pop:3,civilian:true,magicLocal:true,look:'worker',grow:1.08})
types.university.train.pop()
// Local fictional gameplay test unit, never part of the AI or multiplayer
// production menu. The actual World supplies the conditional order.
unit('prophet','Prophet','worker','townCenter',100,2.15,12,0,0,0,[80,0,0,0,50],8,'Standard Solo test caster. Seventeen fictional powers share a 15-second recharge per Prophet; God mode bypasses recharge.',{pop:1,civilian:true,magicLocal:true,visualTest:true,look:'worker',grow:1.13})
types.townCenter.train.pop()
unit('president','Donald Trump','president','hq',350,2.55,14,.8,8,12,[180,0,0,0,250],25,'No basic attack. Orders two heavy bombers to strike within his own sight every 45 seconds.',{limit:1,hero:true,pop:1,melee:true})
unit('trade','Trade truck','humvee','market',100,3.45,10,0,0,0,[0,65,25],8,'Right-click another market connected by road. Brings Steel home.',{pop:1})
unit('fishing','Fishing boat','boat','port',120,2.4,12,0,0,0,[0,70],8,'Choose Fish to gather 2 Food/s here. Moving or stopping ends fishing.',{sea:true,pop:1})
unit('cargo','Container vessel','ship','port',325,.8,14,0,0,0,[0,100,55],12,'Right-click another naval yard. Brings Steel home.',{sea:true,pop:2})
category=categories[1]
// Riflemen train as a squad: one order brings 15 soldiers for 10 population,
// at a little over half the price of 15 trained one by one. Each soldier
// fights on its own; the squad takes orders and keeps together as one.
unit('rifle','Rifleman','rifle','camp',86,2.7,10,4.3,10,8,[371,0,0,0,36],18,'Squad of 15 riflemen that train, move and take orders together. General infantry. Can engage helicopters, drones and landed aircraft, but not flying planes.',{anti:true,squad:15,pop:10})
unit('mg','Machine gunner','rifle','camp',98,2.6,11,5.3,8,4,[75,0,0,0,6],5,'Rapid fire against groups of infantry.',{against:'foot'})
unit('rocket','Anti-tank infantry','rocket','camp',73,2.6,11,6.3,38,22,[90,0,6,0,9],6,'Strong against armor and structures.',{age:1})
unit('manpad','Anti-air infantry','rocket','camp',71,2.6,14,8,40,16,[100,0,7,0,10],7,'Shoulder-launched air defense.',{anti:true,only:'air',age:1})
unit('sniper','Sniper','rifle','academy',62,2.7,16,10,53,34,[130,0,6,0,16],10,'Long-range anti-infantry specialist. Armored ground vehicles take much less damage.',{against:'foot'})
unit('mortar','Mortar team','rocket','camp',75,2.55,13,12,37,30,[105,0,7,0,10],8,'Long-range indirect support against infantry and structures. Slower reload and a smaller area of effect.',{age:1,splash:1.2})
unit('medic','Combat medic','medic','academy',100,2.8,10,0,0,0,[95,0,0,0,11],7,'Heals nearby soldiers and workers.')
unit('engineer','Combat engineer','worker','academy',85,2.7,11,3,9,9,[100,0,5,0,9],7,'Repairs nearby armor. Constructs field defenses.',{repairs:7})
unit('scout','Scout','rifle','camp',58,3.45,18,3.8,6,9,[40,0,0,0,3],4,'Fast reconnaissance infantry.')
// Placeholder scout dog: unarmed, quick and able to run straight through forest.
unit('dog','Scout dog','dog','townCenter',45,4.4,16,0,0,0,[30,0,0,0,8],3,'Fast unarmed scout. Runs through forests that stop other units.',{woods:true})
unit('operator','FPV drone operator','rifle','academy',74,2.7,12,21,165,300,[175,0,18,0,25],11,'Right-click a surface target or attack-move to seek nearby combatants. One strike drone, then 30 seconds to reload.',{age:2,study:'sensors'})
unit('special','Special forces','rifle','academy',145,3.05,15,5.5,19,8,[165,0,8,0,21],10,'Elite mobile infantry.',{age:2})
// Flame weapons: short reach, double damage to structures, little to armor.
unit('flamer','Flamethrower','rifle','camp',95,2.6,10,2.8,12,5,[85,0,0,10,5],6,'Short-range flame stream. Strong against infantry and structures, weak against armor.',{flame:true,against:'foot'})
category=categories[2]
unit('humvee','Recon vehicle','humvee','garage',122,4.65,20,4.8,12,8,[0,0,53,22],7,'Fast scout. Fires on the move.',{pop:1})
unit('lav','Light armored vehicle','bradley','garage',195,3.65,12,5.2,15,6,[0,0,77,34],9,'Mobile fire support.',{against:'foot'})
unit('apc','Armored personnel carrier','bradley','garage',255,3.2,12,4.6,10,9,[0,0,85,39],11,'Carries eight infantry or workers.',{carry:8})
unit('lightTank','Light tank','tank','mill',235,3.7,13,6,38,15,[0,0,83,34],10,'Fast flanking tank.')
unit('tank','Main battle tank','tank','mill',370,2.45,12,6.7,53,19,[0,0,105,50],12,'Heavy cannon. Fires while moving.')
unit('heavyTank','Heavy tank','tank','mill',565,1.65,11,7.1,77,24,[0,0,180,80],17,'Slow breakthrough armor.',{age:2})
unit('destroyer','Tank destroyer','arty','mill',246,2.7,14,9,57,21,[0,0,137,62],14,'Long-range anti-armor gun.',{against:'armor'})
unit('flameTank','Flame tank','tank','mill',330,2.4,11,3.6,24,6,[0,0,120,70],13,'Short-range flame projector on a tank hull. Burns infantry and structures.',{flame:true,against:'foot'})
unit('arty','Self-propelled artillery','arty','works',245,1.8,15,10,82,26,[0,0,150,85],15,'Long-range mobile bombardment.',{splash:1.3})
unit('mlrs','Rocket artillery','arty','works',205,1.85,16,12,75,37,[0,0,170,105],17,'Wide-area bombardment.',{splash:2.5,age:2})
unit('aa','Mobile anti-aircraft gun','aa','works',192,3.25,13,7.4,18,8,[0,0,78,32],9,'Fast anti-air and light ground fire.',{anti:true})
unit('sam','Mobile SAM launcher','aa','works',180,2.9,18,14,90,26,[0,0,143,75],14,'Long-range air defense.',{anti:true,only:'air',age:2})
unit('radar','Mobile radar','humvee','garage',126,3.6,26,0,0,0,[0,0,85,60],12,'Extends sight for your army.',{pop:1})
unit('recovery','Recovery vehicle','bradley','garage',245,2.6,10,0,0,0,[0,0,95,40],11,'Restores nearby vehicles.',{repairs:12})
category=categories[3]
unit('drone','Reconnaissance drone','jet','heliport',60,5.3,22,0,0,0,[0,0,57,32],8,'Inexpensive aerial reconnaissance.',{pop:1,age:2})
types.fpv={...types.drone,k:'fpv',name:'One-way drone',facility:'operator',pop:0,speed:7,hp:8,vision:1,transient:true,cost:[0],time:0,desc:'Guided by an operator. Vulnerable to rifle and anti-air fire.'}
unit('strikeDrone','Attack drone','jet','heliport',45,5.1,14,7,16,34,[0,0,40,25],8,'Light surface strikes. Fragile and slow to reload.',{pop:1,age:2})
unit('apache','Attack helicopter','apache','heliport',180,4.32,14,7.1,33,11,[0,0,125,90],13,'Mobile fire support. Can engage helicopters and drones, not planes. Planes do double damage to it.',{anti:true,rotor:true})
unit('lift','Transport helicopter','apache','heliport',205,4.6,13,0,0,0,[0,0,95,70],12,'Lifts eight infantry or workers. Sets down on open ground to load and unload.',{carry:8,rotor:true})
unit('fighter','Fighter','jet','airport',220,8,18,9,68,16,[0,0,135,100],15,'Fast air superiority interceptor.',{only:'air',anti:true})
unit('jet','Strike fighter','jet','airport',218,6.8,16,7.5,53,13,[0,0,132,95],14,'Multirole fighter. Bombs surface targets and guns down aircraft.',{anti:true})
unit('cas','Ground attack aircraft','jet','airport',270,5.9,14,6.3,65,15,[0,0,151,105],16,'Close air support against armor.',{against:'armor'})
unit('bomber','Strategic bomber','bomber','airport',310,5.1,15,6,92,24,[0,0,165,140],17,'Three bombing runs per sortie, each a stick of six bombs. Shift-click successive targets.',{splash:2})
unit('airlift','Transport aircraft','bomber','airport',345,5.8,13,0,0,0,[0,0,148,92],17,'Carries 32 infantry or vehicles: five main battle tanks or eight personnel carriers. Lands on open ground to load and unload.',{carry:32,vehicles:true})
unit('awacs','Early warning aircraft','bomber','airport',250,5.3,32,0,0,0,[0,0,130,115],17,'Wide-area airborne surveillance.')
// Units of one doctrine only (doctrine.mjs). `look` names the model they borrow
// until they have their own, `grow` how much larger it is drawn.
unit('heavyBomber','Heavy bomber','bomber','airport',420,6.3,16,6,300,30,[0,0,420,340,500],34,'Fast. Drops everything on one spot in a single run, twice per sortie. Lethal to a single target.',{splash:1.6,pop:4,look:'bomber',grow:1.18})
// Flown into their target. An order to attack, or an attack-move, spends them.
unit('shahed','Heavy one-way drone','jet','heliport',60,4.8,10,.7,430,300,[0,0,90,60,30],12,'Flies into a surface target and explodes. Slow, cheap and easy to shoot down.',{pop:1,age:2,splash:2,oneWay:true,look:'fpv',grow:1.9})
unit('kamikaze','One-way attack plane','jet','airport',130,7.4,12,.8,950,300,[0,0,190,170,90],18,'An old jet packed with explosives. One flight, one enormous blast.',{pop:1,splash:3,oneWay:true,look:'jet'})
category=categories[2]
unit('superTank','Super heavy tank','tank','fort',1250,1.2,11,8.2,150,30,[0,0,430,210,220],36,'The heaviest armor in the war. Slow, expensive and very hard to stop.',{age:2,pop:4,look:'heavyTank',grow:1.32})
unit('superArty','Super heavy artillery','arty','fort',430,1.05,15,17,230,60,[0,0,410,250,220],36,'Outranges every other gun on land. Needs an escort.',{age:2,pop:4,splash:2.4,look:'arty',grow:1.35})
// ---- National specialties (Jan 1). One or two per nation that had none or one
// (engine/doctrine.mjs lists who owns which). `like` names the shared class
// whose handling, sounds and effects they use wherever code asks for a class.
category=categories[1]
// Hand-to-hand troops everyone trains. `melee` closes to contact; `breach` is
// how hard the blow lands on buildings and armor (ordinary melee: .3).
unit('raider','Trench raider','rifle','camp',118,3.15,10,0,20,8,[62,0,0,0,3],4,'Hand-to-hand assault infantry with clubs and trench shovels. Fast, cheap and deadly once among enemy infantry. Little use against armor.',{melee:true,look:'worker'})
unit('breacher','Breacher','rifle','camp',190,2.6,10,0,34,14,[95,0,12,0,8],7,'Shielded assault engineer with a sledgehammer. Smashes buildings, walls and armor at close quarters.',{age:1,melee:true,breach:1.5,look:'worker'})
unit('gurkha','Gurkha','rifle','academy',165,3.3,13,0,38,8,[120,0,6,0,14],8,'British elite. Closes at a run and fights with the kukri. The best hand-to-hand soldier in the war.',{melee:true,look:'special'})
unit('sas','SAS trooper','rifle','academy',160,3.2,17,6.2,26,8,[175,0,10,0,26],11,'British raider. Long sight, silenced rifle, hits hard and moves fast.',{age:1,look:'special'})
unit('legion','Foreign Legion pioneer','rifle','camp',180,2.75,11,0,32,11,[105,0,8,0,9],7,'French assault pioneer with a felling axe. Cuts through infantry and structures alike.',{melee:true,breach:1.1,look:'worker'})
unit('shield','Shield trooper','rifle','camp',290,2.45,10,0,18,10,[92,0,10,0,7],6,'Chinese riot infantry behind a ballistic shield. Soaks up fire for the soldiers behind it.',{melee:true,look:'rifle'})
unit('samurai','Samurai guard','rifle','academy',185,3.1,12,0,46,10,[135,0,10,0,18],9,'Japanese guard with a katana. Few blows, each one a kill.',{melee:true,look:'special'})
unit('exo','Exo trooper','rifle','academy',310,2.9,15,6,30,8,[240,0,40,15,40],14,'American powered armor. One soldier with the strength of a squad and a heavy gun in each hand.',{age:2,anti:true,look:'special'})
unit('warDog','Attack dog','dog','academy',80,4.6,16,0,22,7,[55,0,0,0,7],4,'Israeli war dog. Runs down infantry through any forest. Cannot hurt armor.',{woods:true,melee:true,look:'dog'})
// Made for the custom civs (civs/). `charge` multiplies the first blow after
// three seconds without one, `knock` throws survivors off their feet and
// `leech` gives back that share of each blow as health.
unit('lancer','Lancer','rifle','camp',175,4.3,13,0,34,10,[110,0,5,0,10],7,'Mounted troops who ride down infantry. The first blow of a charge lands at more than double strength. Little use against armor.',{melee:true,charge:2.2,look:'special'})
unit('brute','Brute','rifle','camp',980,2.55,11,0,96,14,[330,0,40,0,70],16,'One giant with fists like wrecking balls. Each blow hits everyone around the target and knocks squads down. Dents buildings and armor too.',{age:1,pop:4,melee:true,breach:.8,knock:true,splash:1.3,look:'special',grow:1.35})
unit('krampus','Krampus','rifle','academy',460,3.7,15,0,58,8,[240,0,0,0,110],14,'A horned terror that stalks through any forest and heals from every blow it lands on the living. Alone against guns in the open it dies fast.',{pop:3,woods:true,melee:true,leech:.5,look:'special',grow:1.2})
category=categories[2]
unit('tyulpan','Tyulpan siege mortar','arty','works',300,1.5,14,13,160,52,[0,0,260,170,90],22,'Russian 240 mm self-propelled mortar. Slow, short-legged and ruinous to buildings.',{age:1,splash:1.9,look:'arty',like:'arty'})
unit('walker','Combat walker','tank','mill',520,2.9,15,7.2,58,13,[0,0,290,160,120],24,'Japanese two-legged war machine. Steps over ditches, rubble and trees that stop tanks, and tramples infantry.',{age:2,pop:3,woods:true,look:'tank',like:'tank'})
unit('char2c','Char 2C landship','tank','fort',980,1.35,13,7.4,64,12,[0,0,360,190,160],30,'French landship with guns in two turrets. Slow, enormous, and carries eight soldiers inside.',{age:1,pop:4,carry:8,look:'heavyTank',like:'heavyTank'})
category=categories[3]
unit('hind','Hind gunship','apache','heliport',330,4,15,7.6,40,12,[0,0,190,140,40],18,'Russian flying tank. Attacks like a gunship and carries eight soldiers into the fight.',{anti:true,rotor:true,carry:8,pop:3,look:'apache',like:'apache'})
category=categories[2]
unit('dongfeng','Dongfeng launcher','arty','works',210,1.9,16,21,190,150,[0,0,330,230,180],28,'Chinese truck-borne ballistic missile. Strikes from across the map, one missile at a time, and is helpless up close.',{age:2,pop:3,splash:2.4,look:'mlrs',like:'mlrs'})

// These hulls share forest routes with dogs, but only the hulls fell trees.
// Keep this independent of national stat bonuses and the infantry trample rule.
for(const k of ['tank','heavyTank','flameTank','superTank','superArty']){
 types[k].woods=true
 types[k].fellsTrees=true
}
category=categories[4]
// Laid by ships, never trained. Goes off when a hostile hull touches it.
types.seaMine={k:'seaMine',name:'Sea mine',art:'boat',facility:'boat',category,age:0,size:1,sea:true,buoy:true,transient:true,pop:0,hp:30,speed:0,vision:2,range:0,damage:260,delay:0,splash:2.6,cost:[0,0,35,0,15],time:0,desc:'Floats where a ship drops it and explodes against a hostile hull. Ships can shoot it once they are close enough to see it.'}
unit('boat','Patrol boat','boat','port',215,3.2,15,7.6,18,9,[0,65,58,18],10,'Fast coastal defense.',{anti:true})
unit('landing','Landing craft','boat','port',340,2.6,13,0,0,0,[0,85,62,20],11,'Carries 12 infantry to another shore.',{carry:12})
unit('corvette','Corvette','boat','port',350,3.6,16,9,37,13,[0,80,82,45],12,'Fast escort vessel.',{age:1})
unit('frigate','Frigate','ship','port',450,2.7,18,11,48,16,[0,90,110,60],14,'Escort with anti-submarine weapons.',{age:1,anti:true,sonar:true})
unit('ship','Destroyer','ship','port',580,2.15,17,13,64,19,[0,100,145,72],16,'Shore bombardment and air defense.',{anti:true,age:1,sonar:true,large:true})
unit('cruiser','Cruiser','cruiser','shipyard',745,2.3,20,14,77,17,[0,125,200,95],18,'Naval gunfire and air defense.',{anti:true,large:true})
unit('battleship','Battleship','ship','shipyard',1100,1.65,22,17,135,30,[0,175,280,150],26,'Heavy naval bombardment.',{splash:1.8,large:true})
unit('sub','Attack submarine','boat','shipyard',334,2.9,14,9,105,22,[0,70,150,90],18,'Dives to attack ships. Sonar escorts can hit submerged targets.',{only:'sea',sub:true,sonar:true})
unit('missileSub','Missile submarine','boat','shipyard',395,2.1,21,36,92,100,[0,140,220,135],23,'Dives to bombard surface targets. Firing reveals a contact for two minutes.',{sub:true,splash:1.3})
unit('carrier','Aircraft carrier','ship','shipyard',1200,1.9,22,9,27,10,[0,220,310,180],30,'Three mobile refueling berths and air defense.',{anti:true,large:true})
unit('tender','Repair ship','boat','port',285,2.7,15,0,0,0,[0,80,85,40],12,'Repairs nearby ships.',{repairs:14,age:1})
for(const [k,name,facility,cost,desc] of [
 ['guns','Fire control','armory',[0,0,190,70],'+25% damage for all armed units.'],
 ['armorTech','Composite armor','armory',[60,0,250,90],'Armored units take 20% less damage.'],
 ['tools','Logistics','university',[130,125,75],'Workers carry 25 per load instead of 17.5.'],
 ['sensors','Optics','armory',[0,0,205,85],'+2 sight for every unit and building.'],
 ['ind','Advance to 2000s',null,[245,105,75],'Unlock aircraft, industry, specialists and second-tier research.'],
 ['avi','Advance to Modern Day',null,[340,200,220,95],'Unlock drones, advanced ships and final upgrades.']
]){
 types[k]={k,name,cost,time:17,tech:true,desc,facility:facility||'hq',age:facility?types[facility].age:k==='avi'?1:0}
 if(facility)types[facility].train.push(k)
}
// Artillery hits a wider area from twice as far, for 40% of the damage and
// half as much again in cost.
for(const k of ['arty','mlrs','superArty']){
 const d=types[k]
 d.damage=Math.round(d.damage*.4);d.splash=Math.round(d.splash*2*10)/10;d.range*=2
 d.cost=d.cost.map(v=>Math.round(v*1.5))
}
// Every vehicle fires and drives 20% slower.
for(const d of Object.values(types))if(d.category==='Vehicles'&&!d.b){
 d.speed=Math.round(d.speed*.8*1000)/1000
 if(d.delay)d.delay=Math.round(d.delay*1.25)
}
// Dec 27 balance, applied once on top of the numbers above: every vehicle
// fires 20% slower, drives 15% slower and costs 20% more; infantry costs
// 30% less with 15% less health and damage; artillery reaches 20% less far.
for(const d of Object.values(types))if(d.category==='Vehicles'&&!d.b){
 d.speed=Math.round(d.speed*.85*1000)/1000
 if(d.delay)d.delay=Math.round(d.delay*1.25)
 d.cost=d.cost.map(v=>Math.round(v*1.2))
}
for(const d of Object.values(types))if(d.category==='Infantry'&&!d.b){
 d.cost=d.cost.map(v=>Math.round(v*.7))
 d.hp=Math.round(d.hp*.85)
 if(d.damage)d.damage=Math.round(d.damage*.85*10)/10
}
// The rifle squad remains the 15-member mainline unit. Specialists train
// as smaller two-rank squads. Keep the former per-member price/statistics
// and population, not the former one-person price for a multi-person order.
// Retain old single-member quotes for paid legacy queues without receipts.
for(const [k,count] of Object.entries({mg:6,rocket:4,manpad:4,sniper:2,mortar:2,medic:2,engineer:3,scout:4,operator:2,special:6,flamer:6,
 raider:8,breacher:4,gurkha:4,sas:4,legion:4,shield:6,samurai:3,warDog:3,lancer:4})){
 const d=types[k]
 d.specialistSquad=true;d.squad=count;d.singleCost=d.cost.slice();d.singleTime=d.time
 d.cost=d.cost.map(v=>v*count);d.pop=count;d.time=Math.ceil(d.time*count*.65)
 d.desc='Squad of '+count+'; listed combat statistics are per member. '+d.desc
}
// Current six-member MG order only. Keep the historical per-member
// singleCost for legacy receipt-less queue refunds and completion.
types.mg.cost=[216,0,0,0,18]
// Dec 31 playtest: squad members are individual attacking game actors. Reduce
// per-member attack while retaining paid squad size, HP, and support roles.
// Specialists keep more of their game attack budget so their counter classes
// remain meaningful. This adjusts fictional game values, not physical models.
for(const d of Object.values(types))if(d.category==='Infantry'&&!d.b&&d.damage){
 const factor=d.k==='manpad'?.9:['rifle','rocket','mortar','operator'].includes(d.k)?.72:.60
 d.damage=Math.round(d.damage*factor*10)/10
 // Riflemen retain a distinctly stronger individual hit than a worker,
 // but their squad has a smaller attack budget per game second.
 if(d.k==='rifle')d.delay=Math.round(d.delay*1.25)
}
// Give armed ground vehicles more game attack and less recharge time, and
// expand existing area effects. Unarmed scouts/repair units remain unarmed.
for(const d of Object.values(types))if(d.category==='Vehicles'&&!d.b&&d.damage){
 d.damage=Math.round(d.damage*1.4*10)/10
 d.delay=Math.max(1,Math.round(d.delay*.64))
 if(d.splash)d.splash=Math.round(d.splash*1.35*10)/10
}
for(const k of ['arty','mlrs','superArty'])types[k].range=Math.round(types[k].range*.8*10)/10
addGathering(types)
addMunicipal(types)
addFreightResearch(types)
configureRoster(types)
// Markets sell trade trucks too, after their exchange rows.
// A temporarily locked, full or blockaded producer still sustains a nation.
// Research-only queues and the silo's rearm action do not qualify.
for(const d of Object.values(types))if(d.b)
 d.producer=d.train.some(k=>!types[k].tech&&!types[k].transient)
export const price=(p,k)=>{
 const cost=spec(p,k).cost.slice(),f=p&&types[k].tech?techPrice(p,k):1
 return f===1?cost:cost.map(v=>Math.ceil(v*f))
}
export const sight=(o,p)=>o.build?3:spec(p,o.k).vision+(p.tech.sensors?2:0)
export const foot=o=>o.k==='worker'||types[o.k].category==='Infantry'
// Fictional roster targeting: a parked plane is a surface target; only
// dedicated anti-air infantry may target a fixed-wing unit in flight.
// Airport-based one-way planes are included, but helicopters and the
// separate drone family retain their existing eligibility.
export const excludedFlyingPlane=(d,v,landed=false)=>!landed&&v?.air&&v.facility==='airport'&&d?.category==='Infantry'&&d.k!=='manpad'
// Tanks fire high-explosive rounds that hurt every soldier near the burst
// (engine/ballistics.mjs land): blast radius in tiles.
for(const [k,r] of [['lightTank',1.9],['tank',2.5],['heavyTank',2.9],['superTank',3.5],['destroyer',2.1]])if(types[k])types[k].blast=r
// Surface-only crowd reach for armed ground vehicles that otherwise have
// no area effect. No additional effect on structures or other vehicles.
for(const d of Object.values(types))if(d.category==='Vehicles'&&!d.b&&d.damage&&!d.splash&&!d.blast&&d.only!=='air')d.blast=.85
// Planes (everything flown from an airport, Iran's kamikaze planes too)
// have twice the health they had.
for(const d of Object.values(types))if(d.air&&d.facility==='airport')d.hp*=2
export const QUEUE_LIMIT=25
// Soldiers that one order trains (a squad), and each one's share of the
// order's population and price.
export const members=k=>types[k]?.squad||1
export const share=k=>(types[k]?.pop||1)/members(k)
// The old save queue contained one member of every specialist kind, but
// an ordinary unmarked rifle order always meant its whole squad.
export const queueMembers=q=>q.members??(q.k==='rifle'?members(q.k):1)
export const queuePopulation=q=>Math.ceil(share(q.k)*queueMembers(q))
export const queueDuration=(p,q)=>types[q.k]?.specialistSquad&&queueMembers(q)===1?spec(p,q.k).singleTime:spec(p,q.k).time
// Old rifle orders without an explicit paid receipt used the previous
// whole-squad price; retain that exact nation-adjusted refund.
function legacyRiflePrice(p){
 const old=[315,0,0,0,25]
 const factor=doctrine(p?.civ).change?.({...types.rifle,cost:old})?.cost??1
 return old.map(v=>Math.round(v*factor))
}
// Old MG queues used the former one-person quote, with full squad orders
// multiplying the nation-adjusted legacy member price. Preserve both when
// no recorded receipt is available, regardless of the new order price.
function legacyMgPrice(p,q){
 const old=spec(p,'mg').singleCost
 return queueMembers(q)===1?old:old.map(v=>v*members('mg'))
}
export const queuePrice=(p,q)=>q.paid||(q.k==='rifle'?legacyRiflePrice(p):q.k==='mg'?legacyMgPrice(p,q):types[q.k]?.specialistSquad&&queueMembers(q)===1?spec(p,q.k).singleCost:price(p,q.k))
export const swivels=u=>(u.k in mounts||types[u.k].art==='ship')&&!!types[u.k].damage
// Retired construction options remain in the roster for existing saves and
// authored scenarios. This rule applies only to new live placement.
export const liveConstructionReason=k=>k==='fieldRepair'?'Field repair stations are no longer available for construction.':''
export const canBuild=(u,d)=>u.k==='worker'||u.k==='engineer'&&['Defense','Infrastructure'].includes(d.category)
