// Zafiran Emirate. How a civ is put together: civs/README.md
export default {
 name:'Zafiran Emirate',
 title:'Lords of the Golden Sands',
 flag:['#c9a24a','#f4ecd8','#1f5a4a'],
 // Oil wealth buys a strong helicopter arm; thin infantry and dear walls.
 bonuses:[
  {who:'helicopters',health:10,cost:-10},
  {who:'infantry',health:-8},
  {who:'defenses',cost:8},
 ],
 perks:{oil:15,oilLasts:10},
 names:{
  hq:'Palace of Sands',home:'Courtyard House',townCenter:'Souk',heliport:'Falcon Pad',
  oil:'Desert Derrick',refinery:'Golden Refinery',
  rifle:'Dune Rifleman',special:'Falcon Guard',worker:'Oil Hand',
 },
 soldiers:{
  everyone:{hat:'headband',shirt:'#d9c9a0',trousers:'#8a7a5a',boots:'#3a2c22',scarf:'team'},
  special:{hat:'helmet',coat:'#1f4a3e',sash:'team',moustache:'#1d1713'},
 },
 workers:{everyone:{hat:'headband',shirt:'#e5dcc4',sash:'team'}},
 borrow:'France',
}
