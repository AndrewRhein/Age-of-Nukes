// Fictional RTS economic identity; shared role art and ordinary unit rules.
export default {
 name:'Poland',
 title:'Resilient communities',
 bonuses:[{who:['home','flats'],health:15,cost:-8},{who:['hospital','repair'],cost:-10},{who:'office',cost:15}],
 soldiers:{
  everyone:{hat:'helmet',shirt:'#596052',trousers:'#3e4544',boots:'#302e2a',vest:'#544a41',scarf:'team'},
  rifle:{hatColor:'#596052'},
  mg:{vest:'#3e4544',pack:'#b0a289'},
  rocket:{pack:'#b0a289'},manpad:{pack:'#544a41'},
  sniper:{hat:'cap',shirt:'#3e4544',hatBand:'team'},
  mortar:{pack:'#818a83'},
  medic:{pack:'#ddd9c8',hatColor:'#e3dfd1'},
  engineer:{hat:'cap',hatBand:'team',shirt:'#818a83'},
  scout:{hat:'cap',hatBand:'team',shirt:'#544a41'},
  operator:{hat:'cap',hatBand:'team',vest:'#544a41'},
  special:{shirt:'#544a41',trousers:'#544a41'},flamer:{vest:'#3e4544'}
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#544a41',hatBand:'team',shirt:'#818a83',trousers:'#3e4544',boots:'#463a2d',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#dcc27c',apron:'#b0a289'},
  lumberjack:{hat:'cap',shirt:'#544a41'},
  miner:{hat:'helmet',hatColor:'#d7c8a0',shirt:'#596052'},
  farmer:{hat:'straw',hatColor:'#b0a289',shirt:'#818a83'}
 }
}
