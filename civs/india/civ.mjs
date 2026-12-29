// Fictional RTS economic identity; shared role art and ordinary unit rules.
export default {
 name:'India',
 title:'Skilled settlements',
 bonuses:[{who:'worker',cost:-10},{who:'university',cost:-12},{who:'refinery',cost:15}],
 soldiers:{
  everyone:{hat:'helmet',shirt:'#6b694c',trousers:'#504e3d',boots:'#302e2a',vest:'#40453d',scarf:'team'},
  rifle:{hatColor:'#6b694c'},
  mg:{vest:'#504e3d',pack:'#c0ad89'},
  rocket:{pack:'#c0ad89'},manpad:{pack:'#40453d'},
  sniper:{hat:'cap',shirt:'#504e3d',hatBand:'team'},
  mortar:{pack:'#b4996d'},
  medic:{pack:'#ddd9c8',hatColor:'#e3dfd1'},
  engineer:{hat:'cap',hatBand:'team',shirt:'#b4996d'},
  scout:{hat:'cap',hatBand:'team',shirt:'#40453d'},
  operator:{hat:'cap',hatBand:'team',vest:'#40453d'},
  special:{shirt:'#40453d',trousers:'#40453d'},flamer:{vest:'#504e3d'}
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#40453d',hatBand:'team',shirt:'#b4996d',trousers:'#504e3d',boots:'#463a2d',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#dcc27c',apron:'#c0ad89'},
  lumberjack:{hat:'cap',shirt:'#40453d'},
  miner:{hat:'helmet',hatColor:'#d7c8a0',shirt:'#6b694c'},
  farmer:{hat:'straw',hatColor:'#c0ad89',shirt:'#b4996d'}
 }
}
