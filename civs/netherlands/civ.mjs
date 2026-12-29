// Netherlands — trade-led development with a slower inland build-out.
// Existing equipment and recipes are unchanged.
export default {
 name:'Netherlands',
 title:'Trading ports',
 perks:{trade:12},
 bonuses:[
  {who:['port','market'],buildTime:-12},
  {who:['mine','lumber'],buildTime:15},
 ],
 names:{
  market:'Trade Exchange',
  port:'Commercial Harbour',
  farm:'Polder Farm',
  university:'Technical University',
 },
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#5b675a',shirt:'#606d60',trousers:'#414e47',boots:'#343536',badge:'team',scarf:'team'},
  scout:{hat:'cap',hatColor:'#53645c',pack:'#485349'},
  medic:{pack:'#e5e0d0',gloves:'#655c50'},
  engineer:{hatColor:'#7a7960',gloves:'#534d43'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#776b56',shirt:'#b6beb9',sleeves:'#b6beb9',trousers:'#424e55',boots:'#352f2b',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#b9a05d',apron:'#6a5443'},
  lumberjack:{shirt:'#87967e',gloves:'#655741'},
  miner:{hat:'helmet',hatColor:'#9b9e90',shirt:'#777e7c'},
  farmer:{hat:'straw',hatColor:'#bea778',apron:'#706f58'},
 },
}
