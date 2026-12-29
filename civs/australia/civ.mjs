// Fictional RTS economic identity; shared role art and ordinary unit rules.
export default {
 name:'Australia',
 title:'Outback supply lines',
 bonuses:[{who:['mine','refinery'],cost:-10},{who:'field',cost:15}],
 perks:{trade:5},
 soldiers:{
  everyone:{hat:'helmet',shirt:'#777965',trousers:'#5e5e48',boots:'#302e2a',vest:'#364d48',scarf:'team'},
  rifle:{hatColor:'#777965'},
  mg:{vest:'#5e5e48',pack:'#987d53'},
  rocket:{pack:'#987d53'},manpad:{pack:'#364d48'},
  sniper:{hat:'cap',shirt:'#5e5e48',hatBand:'team'},
  mortar:{pack:'#c19a69'},
  medic:{pack:'#ddd9c8',hatColor:'#e3dfd1'},
  engineer:{hat:'cap',hatBand:'team',shirt:'#c19a69'},
  scout:{hat:'cap',hatBand:'team',shirt:'#364d48'},
  operator:{hat:'cap',hatBand:'team',vest:'#364d48'},
  special:{shirt:'#364d48',trousers:'#364d48'},flamer:{vest:'#5e5e48'}
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#364d48',hatBand:'team',shirt:'#c19a69',trousers:'#5e5e48',boots:'#463a2d',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#dcc27c',apron:'#987d53'},
  lumberjack:{hat:'cap',shirt:'#364d48'},
  miner:{hat:'helmet',hatColor:'#d7c8a0',shirt:'#777965'},
  farmer:{hat:'straw',hatColor:'#987d53',shirt:'#c19a69'}
 }
}
