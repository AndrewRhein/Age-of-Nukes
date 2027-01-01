// Coral Republic. How a civ is put together: civs/README.md
export default {
 name:'Coral Republic',
 title:'Masters of the Reef',
 flag:['#1f8a8a','#f2e6c8','#e0684a'],
 // A sea power: strong, cheap fleets and rich trade, but costly armour.
 bonuses:[
  {who:'ships',health:10,cost:-10},
  {who:'submarines',range:8},
  {who:'vehicles',cost:10},
  {who:'infantry',health:-5},
 ],
 perks:{trade:10},
 names:{
  hq:'Harbour Senate',home:'Stilt House',port:'Reef Harbour',shipyard:'Coral Yards',market:'Pearl Exchange',
  rifle:'Reef Marine',special:'Tide Guard',worker:'Islander',
  boat:'Reef Skimmer',frigate:'Coral Frigate',sub:'Moray Sub',carrier:'Atoll Carrier',
 },
 soldiers:{
  everyone:{hat:'cap',shirt:'#e5dcc4',trousers:'#2a4a5a',boots:'#1d1713',scarf:'team'},
  special:{hat:'tricorn',coat:'#1f3a4a',sash:'team'},
 },
 workers:{everyone:{hat:'straw',shirt:'#d9c9a0',sash:'team'}},
 borrow:'France',
}
