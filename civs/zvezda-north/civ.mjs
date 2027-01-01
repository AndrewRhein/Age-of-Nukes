// Zvezda North. How a civ is put together: civs/README.md
export default {
 name:'Zvezda North',
 title:'The Frost Guard',
 flag:['#e8eef2','#1d3a5c','#e8eef2'],
 // Heavy armour built for the cold; slow, costly foot soldiers.
 bonuses:[
  {who:['tank','heavyTank'],health:10},
  {who:'vehicles',cost:-5},
  {who:'infantry',cost:5},
  {who:'infantry',speed:-5},
 ],
 perks:{oil:10},
 names:{
  hq:'Ice Citadel',home:'Timber Lodge',townCenter:'Winter Market',camp:'Frost Barracks',garage:'Snow Works',
  rifle:'Frost Rifleman',scout:'Ski Scout',special:'Polar Guard',worker:'Trapper',
  lightTank:'Snow Lynx',tank:'Ice Bear',heavyTank:'Glacier',humvee:'Sled Runner',
 },
 soldiers:{
  everyone:{hat:'fur',shirt:'#dfe6ea',trousers:'#5a6670',boots:'#2a2d30',scarf:'team'},
  scout:{hat:'fur',cape:'team'},
  special:{hat:'helmet',coat:'#e8eef2',sash:'team'},
 },
 workers:{everyone:{hat:'fur',shirt:'#6a5a48',sash:'team'}},
 borrow:'Russia',
}
