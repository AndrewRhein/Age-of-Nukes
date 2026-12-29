// Original RTS economy and outfit palettes, not real-world capability claims.
export default {
 name:'Mexico',
 title:'Regional commerce',
 bonuses:[
  {who:['market','home'],cost:-10},
  {who:'trade',cost:-8},
  {who:'refinery',cost:15},
 ],
 names:{hq:'Civic Headquarters',market:'Regional Exchange',home:'Courtyard Home'},
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#73765d',shirt:'#777a5e',sleeves:'#7f8068',trousers:'#4a5145',boots:'#352f27',vest:'#6a513b',scarf:'team',badge:'team',hatBand:'team'},
  rifle:{vest:'#665a44'},
  mg:{vest:'#494e42',pack:'#9e886b'},
  rocket:{pack:'#998266'},
  manpad:{pack:'#5b6653'},
  sniper:{hat:'cap',hatColor:'#545b4b',shirt:'#62654e'},
  mortar:{pack:'#a18c6b'},
  medic:{pack:'#e0d9c6',hatColor:'#818878'},
  engineer:{hat:'helmet',hatColor:'#968e72',gloves:'#625445'},
  scout:{hat:'cap',hatColor:'#626951',pack:'#4d5548'},
  operator:{hat:'cap',hatColor:'#675b4e',vest:'#535d4f'},
  special:{shirt:'#515a4e',trousers:'#454c43'},
  flamer:{vest:'#655749'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#805d49',hatBand:'team',shirt:'#b29d76',trousers:'#555f56',boots:'#4c3f31',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#c7aa69',shirt:'#c7b58e',apron:'#75614e'},
  lumberjack:{hat:'cap',hatColor:'#6f7562',shirt:'#9a7059',gloves:'#6d5647'},
  miner:{hat:'helmet',hatColor:'#b4a273',shirt:'#89928b',apron:'#5b6257'},
  farmer:{hat:'straw',hatColor:'#c8b387',shirt:'#e3d1ad',apron:'#827651'},
 },
}
