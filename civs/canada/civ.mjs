// Canada — a frontier economy. The differences below are fictional
// balance choices; all standard equipment keeps its shared values.
export default {
 name:'Canada',
 title:'Resource corridors',
 perks:{oilLasts:12},
 bonuses:[
  {who:['lumber','mine'],cost:-10},
  {who:'flats',cost:15},
 ],
 names:{
  hq:'Civic Headquarters',
  lumber:'Timber Station',
  mine:'Resource Camp',
  oil:'Oil Well',
 },
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#596657',shirt:'#64725e',trousers:'#485143',boots:'#33322c',badge:'team',scarf:'team'},
  scout:{hat:'cap',hatColor:'#58685a',pack:'#4b5446'},
  medic:{pack:'#e6e1ce',gloves:'#5a5449'},
  engineer:{hatColor:'#828370',gloves:'#504d46'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#665d54',shirt:'#8d9697',trousers:'#45494a',boots:'#40372d',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#c0a15b',shirt:'#a3a695',apron:'#6a5849'},
  lumberjack:{hat:'fur',hatColor:'#756551',shirt:'#915d53',gloves:'#66564b'},
  miner:{hat:'helmet',hatColor:'#999a8e',shirt:'#666e74'},
  farmer:{hat:'cap',hatColor:'#7d7863',shirt:'#b2a38b',apron:'#74624c'},
 },
}
