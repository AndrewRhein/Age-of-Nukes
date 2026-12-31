// Units that belong to a single nation (doctrine.mjs lists whose). roster.mjs adds
// them just before its last passes: infantry damage falls, armed vehicles hit
// harder and reload faster (the tables below show the numbers before that). What the special
// fields do is in specialties.mjs. Models are listed in each nation's nation.mjs.
//
// `like` names the shared unit whose engagement habits, sounds and effects the
// client borrows, and its model until the unit has one (`look` overrides that). `mount` is the pivot and side offset of a turning weapon in
// tiles, printed by the bake (tools/kit.mjs checks it).
//
// Special fields:
//  versus    damage factor by class of target: b, armor, foot, sea, air, drone,
//            airDefense, landed (parked aircraft)
//  indirect  fires at a point, like artillery. ballistic: a high, slow arc that
//            only `intercept.ballistic` can stop
//  stealth   enemies see and hit it only within this many tiles, or just after it fires
//  quiet     submerged it is found only within this many tiles, and it need not surface
//  jam       {drones,airDefense,blind}: radius in tiles of each effect on enemies
//  aura      {range,rate}: friends fire that much faster
//  heal      {range,foot,sea,rotor,b}: HP per second to friends in range
//  intercept {range,every,ballistic}: destroys one incoming shell per `every` ticks
//  swarm     {n,damage}: launches n guided drones per shot
//  pack      {range,per,max}: fires faster for every comrade of its kind nearby
//  close     {range,damage}: damage factor at knife range
//  ambush    {wait,damage}: damage factor of the first shot after `wait` quiet ticks
//  slow      {rate,time}: a hit slows the victim
//  pierce    ignores armor research
//  ammo      shots per sortie for a plane
//  orbit     circles its target and fires sideways
//  loiter    a winged craft that circles instead of hovering
//  hunts     when idle it attacks air defense in sight on its own
//  fishes    can take the Fish order
//  airmobile fits in helicopters and infantry carriers, takes this many seats
export const NATIONAL={
 'United States':['himars','growler','gunship'],
 'Russia':['iskander','krasukha','tyulpan','ekranoplan'],
 'China':['carrierKiller','swarmTruck','robotWolf','militia'],
 'Japan':['seaplane','shoreMissile','fiberMissile','railgunShip'],
 'Germany':['skyranger','wiesel','fuelCellSub'],
 'United Kingdom':['jackal','gurkha','harrier','daring','dragonfire'],
 'France':['pioneer','etendard','mistral','commandPost'],
 'Israel':['ironBeam','bulldozer','harop'],
 'Iran':['rpgBike','swarmBoat','flyingBoat']
}
const V='Vehicles',A='Air',S='Navy',I='Infantry'
// key, name, category, art, facility, hp, speed, sight, range, damage, reload, cost, seconds, text, extra
const ROWS=[
 // ---- United States
 ['himars','HIMARS',V,'arty','works',170,2.9,16,22,72,115,[0,0,260,170,60],20,'Precision rockets that wreck buildings and gun batteries from far away. Drives off fast before the answer comes.',{like:'mlrs',mount:[-.5005,0,0],age:2,indirect:true,splash:1,versus:{b:1.9}}],
 ['growler','EA-18G Growler',A,'jet','airport',118,6.9,22,8.5,34,16,[0,0,170,125,60],17,'Electronic attack jet. Enemy air defense within 10 tiles fires at half speed. Its missiles home in on radars and launchers.',{like:'jet',anti:true,jam:{airDefense:10},versus:{airDefense:3}}],
 ['gunship','AC-130 gunship',A,'bomber','airport',300,4.3,16,8,40,8,[0,0,280,210,150],26,'Circles a target and pours fire on it from the side. Ruins ground forces, cannot shoot at aircraft.',{look:'airlift',like:'cas',pop:3,orbit:true,splash:1.1}],
 // ---- Russia
 ['iskander','Iskander-M',V,'arty','works',190,2.1,16,42,386,1406,[0,0,420,260,280],34,'Ballistic missile launcher. One enormous strike from across the map, then 90 seconds to reload. Limit of three.',{like:'mlrs',age:2,pop:3,limit:3,indirect:true,ballistic:true,splash:2.6,versus:{b:3}}],
 ['krasukha','Krasukha-4 jammer',V,'humvee','garage',160,2.3,20,0,0,0,[0,0,150,95,40],15,'Enemy drones within 11 tiles fall out of the sky. Enemy radars and early warning aircraft within 24 tiles see half as far.',{like:'radar',age:2,jam:{drones:11,blind:24}}],
 ['tyulpan','Tyulpan siege mortar',V,'arty','works',250,1.35,13,11.5,200,100,[0,0,300,165,60],22,'The largest mortar in service. Flattens walls, towers and bunkers. Too slow to run.',{like:'arty',pop:3,indirect:true,splash:1.9,versus:{b:2.1}}],
 ['ekranoplan','Lun ekranoplan',S,'ship','shipyard',430,5.2,18,15,200,95,[0,90,280,240,120],26,'Skims the sea faster than any ship and fires ship killers from its back. Little armor.',{like:'corvette',pop:3,large:true,versus:{sea:1.4,b:.6}}],
 // ---- China
 ['carrierKiller','DF-21D carrier killer',V,'arty','works',185,1.95,16,50,543,1094,[0,0,400,270,260],34,'Ballistic missile that can only be aimed at ships, from half a map away. 70 seconds to reload. Limit of three.',{like:'sam',age:2,pop:3,limit:3,only:'sea',ballistic:true,splash:1.4}],
 ['swarmTruck','Drone swarm truck',V,'arty','garage',150,2.7,15,17,42,340,[0,0,185,95,50],17,'Launches six small attack drones at once. Air defense and jammers can stop them.',{look:'mlrs',like:'operator',age:2,swarm:{n:6,damage:42}}],
 ['robotWolf','Robot wolf',V,'humvee','garage',64,3.1,12,4.6,9.5,6,[0,0,24,8,6],3,'Cheap armed robot dog. Never needs a medic and runs through forest.',{look:'humvee',like:'mg',pop:1,armor:false,woods:true,against:'foot',age:2}],
 ['militia','Maritime militia',S,'boat','port',430,2.45,14,2.4,15,9,[0,110,20],10,'Steel fishing boat. Fishes in peace. In war it blocks channels, and its water cannon slows every ship it hits.',{like:'fishing',pop:1,only:'sea',fishes:true,slow:{rate:.5,time:35}}],
 // ---- Japan
 ['seaplane','US-2 rescue seaplane',A,'bomber','heliport',290,5,18,0,0,0,[0,0,130,110,60],18,'Flying boat. Heals soldiers and workers and repairs ships within 6 tiles, on land or far out at sea.',{like:'awacs',loiter:true,heal:{range:6,foot:9,sea:16}}],
 ['shoreMissile','Type 12 shore missile',V,'arty','works',185,2.6,16,25,215,95,[0,0,220,120,30],18,'Anti-ship missiles fired from the coast, far beyond any naval gun except the battleship. Useless against land targets.',{like:'sam',only:'sea'}],
 ['fiberMissile','Type 96 fiber missile',V,'arty','mill',150,2.8,13,15.5,118,56,[0,0,175,85],14,'Missiles guided over a glass fiber. Kills tanks from beyond their sight.',{like:'destroyer',age:1,against:'armor',versus:{b:.7,foot:.5}}],
 ['railgunShip','Railgun ship',S,'ship','shipyard',620,2.3,22,22,235,50,[0,140,340,230,140],28,'Fires solid shot at seven times the speed of sound. It arrives at once and armor research does not help against it.',{like:'cruiser',pop:3,large:true,pierce:true}],
 // ---- Germany
 ['skyranger','Skyranger 30',V,'aa','works',235,2.75,14,9,15,7,[0,0,170,85,20],14,'Airburst cannon. Clears whole groups of drones and helicopters, and shoots down one incoming shell every two seconds.',{like:'aa',anti:true,splash:1.5,versus:{drone:2.5},intercept:{range:8,every:20}}],
 ['wiesel','Wiesel tankette',V,'tank','mill',135,3.35,13,5.8,17,10,[0,0,62,24],6,'Tiny tracked gun carrier. Costs one population and rides in helicopters and personnel carriers.',{like:'lav',pop:1,against:'foot',airmobile:2}],
 ['fuelCellSub','Type 212A submarine',S,'boat','shipyard',300,2.5,15,9.5,135,26,[0,80,215,120,60],20,'Fuel cells keep it down for as long as it likes. Radar and sonar only find it within 4 tiles.',{like:'sub',only:'sea',sub:true,sonar:true,quiet:4}],
 // ---- United Kingdom
 ['jackal','SAS Jackal patrol',V,'humvee','garage',150,3.95,16,5.6,17,7,[0,0,112,50,25],10,'Desert raiders. Unseen until they are 7 tiles away or open fire. Double damage to buildings, four times to parked aircraft.',{like:'humvee',stealth:7,versus:{b:2.2,landed:4}}],
 ['gurkha','Gurkhas',I,'rifle','camp',116,3.1,12,4.4,11.5,8,[78,0,4,0,12],5,'Hill fighters. Three times the damage at kukri range, and forest does not stop them.',{like:'rifle',anti:true,woods:true,close:{range:1.5,damage:3},squadOf:5}],
 ['harrier','Harrier jump jet',A,'jet','heliport',255,6,16,7,44,14,[0,0,170,115,40],16,'Takes off straight up from the helipad. No airfield, no runway and no fuel to run out of.',{like:'jet',age:1,anti:true,splash:1}],
 ['daring','Type 45 destroyer',S,'ship','shipyard',720,2.5,22,18,86,18,[0,125,250,135,80],25,'Sea Viper air defense. Shields a fleet from aircraft and shoots down shells and ballistic missiles.',{like:'ship',anti:true,sonar:true,large:true,versus:{air:2.4,sea:.6,b:.5},intercept:{range:11,every:20,ballistic:true}}],
 ['dragonfire','DragonFire laser',V,'aa','works',175,2.6,16,11.5,5,2,[0,0,195,115,70],16,'Laser that never misses. Burns drones, helicopters and planes at the speed of light. No use against the ground.',{like:'aa',age:2,anti:true,only:'air',beam:true,versus:{drone:4,air:1.6}}],
 // ---- France
 ['pioneer','Legion pioneers',I,'worker','camp',140,2.75,11,0,27,10,[62,0,0,0,8],5,'Foreign Legion sappers with axes. Tear buildings down by hand and repair your own nearby.',{like:'worker',melee:true,versus:{b:4.5},heal:{range:3,b:9},squadOf:4}],
 ['etendard','Super Étendard',A,'jet','airport',112,7,18,13,470,40,[0,0,180,125,90],18,'Carries one Exocet per sortie. It skims the waves and cripples a warship.',{look:'jet',like:'jet',only:'sea',ammo:1}],
 ['mistral','Mistral carrier',S,'ship','shipyard',980,2,22,7,15,8,[0,210,250,150,60],28,'Helicopter carrier. Repairs helicopters and Tigers overhead at sea and lands 24 soldiers.',{like:'carrier',pop:3,anti:true,large:true,carry:24,heal:{range:7,rotor:24}}],
 ['commandPost','Scorpion command post',V,'humvee','garage',280,2.95,20,0,0,0,[0,0,175,90,70],16,'Everyone within 8 tiles fires 25% faster while it lives. Limit of three.',{like:'radar',limit:3,aura:{range:8,rate:1.25}}],
 // ---- Israel
 ['ironBeam','Iron Beam',V,'aa','works',165,2.4,16,8.5,4,2,[0,0,225,140,100],18,'Laser battery. Burns up an incoming shell or rocket every second within 12 tiles. Also works against drones.',{like:'aa',age:2,anti:true,only:'air',beam:true,versus:{drone:4},intercept:{range:12,every:10}}],
 ['bulldozer','D9 armored bulldozer',V,'tank','garage',1000,1.5,10,0,62,12,[0,0,200,95,20],18,'Pushes through walls, buildings and trees under fire that would stop a tank. No gun, and helpless against aircraft.',{look:'recovery',like:'recovery',melee:true,pop:3,woods:true,fellsTrees:true,versus:{b:5}}],
 ['harop','Harop',A,'jet','heliport',46,5,14,.7,340,300,[0,0,105,70,50],12,'Loitering munition. Circles unseen until close, then dives on the first radar or air defense it finds.',{like:'shahed',pop:1,age:2,oneWay:true,hunts:true,stealth:6,splash:1.2,versus:{airDefense:1.7}}],
 // ---- Iran
 ['rpgBike','RPG motorcycle',V,'humvee','garage',84,4.95,14,5.4,52,36,[25,0,24,12],4,'Fastest thing on the ground. The first rocket after four quiet seconds does double damage. Do not stay to fight.',{look:'humvee',like:'rocket',pop:1,armor:false,ambush:{wait:40,damage:2},versus:{armor:1.8,b:1.5,foot:.6}}],
 ['swarmBoat','Seraj swarm boat',S,'boat','port',125,4.6,14,6.4,15,14,[0,30,26,10],5,'Small rocket boat. Every other Seraj nearby makes it fire 12% faster, up to 60%.',{like:'boat',pop:1,pack:{range:4.5,per:.12,max:.6}}],
 ['flyingBoat','Bavar flying boat',S,'boat','port',112,5.3,16,5.2,42,26,[0,35,42,30],8,'Wing-in-ground craft that skims under the radar. Seen only within 6 tiles, or when it fires.',{like:'boat',pop:1,stealth:6,versus:{sea:1.5}}]
]
export const NAMES=Object.fromEntries(ROWS.map(r=>[r[0],r[1]]))
export function addNational(types){
 for(const [k,name,category,art,facility,hp,speed,vision,range,damage,delay,cost,time,desc,extra] of ROWS){
  const {squadOf,...rest}=extra
  const d=types[k]={k,name,art,facility,hp,speed,vision,range,damage,delay,cost,time,desc,category,size:1,native:true,look:rest.like,
   age:['works','mill'].includes(facility)?1:types[facility].age,
   ...category===V?{armor:true,pop:2}:category===A?{air:true,pop:2}:category===S?{sea:true,pop:2}:{pop:1},...rest}
  if(squadOf){
   d.specialistSquad=true;d.squad=squadOf;d.singleCost=cost.slice();d.singleTime=time
   d.cost=cost.map(v=>v*squadOf);d.pop=squadOf;d.time=Math.ceil(time*squadOf*.65)
   d.desc='Squad of '+squadOf+'; listed combat statistics are per member. '+desc
  }
  types[facility].train.push(k)
 }
}
export const owner=k=>Object.keys(NATIONAL).find(n=>NATIONAL[n].includes(k))
