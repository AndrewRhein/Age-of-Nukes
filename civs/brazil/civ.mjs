// Brazil — food and land development specialization with more costly
// commercial towers. These are fantasy balance values, not real economics.
export default {
 name:'Brazil',
 title:'Agricultural heartland',
 bonuses:[
  {who:['farm','field'],cost:-15},
  {who:'farm',buildTime:-8},
  {who:'office',cost:15},
 ],
 names:{
  market:'Central Exchange',
  farm:'Farmstead',
  field:'Cultivated Field',
  lumber:'Timber Yard',
 },
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#6f7752',shirt:'#766f4e',trousers:'#4c5940',boots:'#3f362a',badge:'team',scarf:'team'},
  scout:{hat:'cap',hatColor:'#696e4f',pack:'#596044'},
  medic:{pack:'#e5dfc6',gloves:'#66584a'},
  engineer:{hatColor:'#9a9068',gloves:'#5e5140'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#8d7959',shirt:'#c6b18a',trousers:'#635a43',boots:'#403529',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#c9aa60',shirt:'#b4a37e',apron:'#7a5f48'},
  lumberjack:{hat:'cap',shirt:'#877f58',gloves:'#7a6047'},
  miner:{hat:'helmet',hatColor:'#9b8b6d',shirt:'#92867a'},
  farmer:{hat:'straw',hatColor:'#d3b877',shirt:'#b2bd93',apron:'#8d714d'},
 },
}
