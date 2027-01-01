// Zandar Highlands. How a civ is put together: civs/README.md
export default {
 name:'Zandar Highlands',
 title:'Keepers of the High Passes',
 flag:['#3d5a3a','#e8e2d0','#8a2a22'],
 // Hardy mountain infantry behind strong forts; slow, costly armour.
 bonuses:[
  {who:'infantry',health:10,cost:-5},
  {who:'defenses',health:15},
  {who:'vehicles',speed:-10},
  {who:'tanks',cost:8},
 ],
 perks:{peoplePerBuilding:5},
 names:{
  hq:'Mountain Hold',home:'Stone Cottage',townCenter:'Valley Market',camp:'Pass Barracks',
  guard:'Crag Tower',bunker:'Cliff Bunker',
  rifle:'Highland Rifleman',mg:'Ridge Gunner',rocket:'Pass Rocketeer',special:'Summit Guard',worker:'Shepherd',
 },
 soldiers:{
  everyone:{hat:'fur',shirt:'#5a6a4a',trousers:'#3a3a2e',boots:'#1d1a14',scarf:'team'},
  special:{hat:'helmet',coat:'#3a4a34',sash:'team',beard:'#3a2a1a'},
 },
 workers:{everyone:{hat:'fur',shirt:'#7a6a50',sash:'team'}},
 borrow:'Russia',
}
