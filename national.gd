# How the units of single nations look and sound (engine/national_units.mjs has
# their rules). Everything else falls back to the shared unit named by `look`.
extends RefCounted

# The round each weapon fires. A pair is [surface target, aircraft].
const ROUNDS={"himars":"rocket_heavy","iskander":"ballistic","carrierKiller":"ballistic","tyulpan":"mortar_heavy",
 "growler":["agm","aam"],"harrier":["agm","aam"],"etendard":"exocet","gunship":"sabot","fiberMissile":"agm","shoreMissile":"exocet",
 "ekranoplan":"exocet","railgunShip":"rail","daring":["naval","aam"],"mistral":"autocannon","skyranger":"autocannon","wiesel":"autocannon",
 "jackal":"autocannon","swarmBoat":"rpg","flyingBoat":"rpg","rpgBike":"rpg","militia":"water","dragonfire":"beam","ironBeam":"beam",
 "fuelCellSub":"torpedo"}
const SOUNDS={"himars":"launch","iskander":"launch","carrierKiller":"launch","tyulpan":"howitzer","growler":"launch","harrier":"launch","etendard":"launch",
 "gunship":"tank","fiberMissile":"launch","shoreMissile":"launch","ekranoplan":"launch","railgunShip":"howitzer","daring":"launch","mistral":"chain",
 "skyranger":"chain","wiesel":"chain","jackal":"chain","swarmBoat":"launch","flyingBoat":"launch","rpgBike":"launch","militia":"","dragonfire":"","ironBeam":"",
 "fuelCellSub":"torpedo","robotWolf":"mg","harop":""}
const BURSTS={"skyranger":4,"wiesel":3,"jackal":3,"mistral":4,"robotWolf":3,"militia":6}
const PLANES=["growler","etendard","gunship","seaplane","harop"]
const JETS=["growler","etendard"]
# Real lengths in metres on the aircraft size ladder of visuals.gd.
const LENGTHS={"growler":18.3,"etendard":15.,"gunship":42.,"seaplane":36.,"harrier":14.1,"harop":5.4}
# Launchers raise their load before it leaves, in radians.
const RAISE={"himars":.62,"iskander":1.5,"carrierKiller":1.5,"tyulpan":1.05,"shoreMissile":.5}
const WHEELS=["himars","iskander","krasukha","carrierKiller","swarmTruck","shoreMissile","fiberMissile","skyranger","jackal","dragonfire","commandPost","ironBeam","rpgBike"]
const ARMOR=["himars","iskander","tyulpan","carrierKiller","swarmTruck","shoreMissile","fiberMissile","skyranger","wiesel","jackal","dragonfire","ironBeam","bulldozer"]
const LONG_GUNS=["tyulpan","railgunShip"]
const GROUND_FIRE=["himars","iskander","tyulpan"]
const BLASTS={"iskander":170.,"carrierKiller":130.,"himars":70.,"tyulpan":105.,"etendard":84.,"ekranoplan":84.,"shoreMissile":80.,"gunship":46.,"harop":76.,"railgunShip":60.}
const BADGES={"himars":"HIM","growler":"EW","gunship":"AC","iskander":"ISK","krasukha":"JAM","tyulpan":"240","ekranoplan":"WIG","carrierKiller":"DF","swarmTruck":"x6",
 "robotWolf":"BOT","militia":"MIL","seaplane":"SAR","shoreMissile":"SSM","fiberMissile":"FOG","railgunShip":"RAIL","skyranger":"SKY","wiesel":"WSL","fuelCellSub":"U",
 "jackal":"SAS","gurkha":"GRK","harrier":"VTOL","daring":"DDG","dragonfire":"LSR","pioneer":"AXE","etendard":"EXO","mistral":"LHD","commandPost":"CP",
 "ironBeam":"LSR","bulldozer":"D9","harop":"LM","rpgBike":"RPG","swarmBoat":"SWM","flyingBoat":"FLY"}

static func round_for(k,to_air):
 var r=ROUNDS.get(k,"")
 return r[1 if to_air else 0] if r is Array else r
