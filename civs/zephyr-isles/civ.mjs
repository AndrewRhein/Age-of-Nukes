// Zephyr Isles. How a civ is put together: civs/README.md
export default {
 name:'Zephyr Isles',
 title:'Children of the Trade Winds',
 flag:['#2e8b3a','#f2d24a','#1f6fa8'],
 // Quick, cheap light infantry and fast boats; weak heavy armour.
 bonuses:[
  {who:'infantry',speed:10,cost:-10},
  {who:'ships',speed:10},
  {who:['tank','heavyTank'],health:-10},
  {who:'buildings',health:-5},
 ],
 perks:{trade:5},
 names:{
  hq:'Longhouse Council',home:'Palm Hut',port:'Lagoon Docks',shipyard:'Canoe Yards',market:'Spice Market',
  rifle:'Jungle Ranger',scout:'Trail Runner',special:'Storm Guard',worker:'Islander',
  boat:'Outrigger',frigate:'Wind Frigate',sub:'Reef Shark',
 },
 soldiers:{
  everyone:{hat:'cap',shirt:'#4a6a3a',trousers:'#3a4a2a',boots:'#2a1d14',scarf:'team'},
  scout:{hat:'feather',cape:'team'},
  special:{hat:'helmet',coat:'#2e5a2a',sash:'team'},
 },
 workers:{everyone:{hat:'cap',shirt:'#8a7a44',sash:'team'}},
 borrow:'France',
}
