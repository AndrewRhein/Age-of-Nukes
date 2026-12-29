// Fictional island-economy specialism; ordinary shared equipment and rules.
export default {
 name:'Indonesia',
 title:'Island livelihoods',
 bonuses:[
  {who:['fishing','cargo'],cost:-12},
  {who:'port',cost:-10},
  {who:'mine',cost:15},
 ],
 names:{hq:'Civic Headquarters',port:'Island Harbour',market:'Island Exchange'},
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#52665a',shirt:'#577362',sleeves:'#607a68',trousers:'#3e5349',boots:'#303a32',vest:'#59634f',scarf:'team',badge:'team',hatBand:'team'},
  rifle:{vest:'#576c55'},
  mg:{vest:'#455a48',pack:'#8b8f71'},
  rocket:{pack:'#909272'},
  manpad:{pack:'#4e6858'},
  sniper:{hat:'cap',hatColor:'#415d51',shirt:'#486654'},
  mortar:{pack:'#8c927a'},
  medic:{pack:'#e0e5d4',hatColor:'#7d8e7e'},
  engineer:{hat:'helmet',hatColor:'#9da277',gloves:'#5a6455'},
  scout:{hat:'cap',hatColor:'#486b5a',pack:'#40594c'},
  operator:{hat:'cap',hatColor:'#526d66',vest:'#485e55'},
  special:{shirt:'#3f594d',trousers:'#374b43'},
  flamer:{vest:'#66745b'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#48736b',hatBand:'team',shirt:'#93aaa0',trousers:'#3e5754',boots:'#3e4a40',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#c4bb7e',shirt:'#a6b1a2',apron:'#657362'},
  lumberjack:{hat:'cap',hatColor:'#526a56',shirt:'#677f6b',gloves:'#625e4c'},
  miner:{hat:'helmet',hatColor:'#9eaa99',shirt:'#788b84',apron:'#5c6d64'},
  farmer:{hat:'straw',hatColor:'#c3bb89',shirt:'#b0bf9a',apron:'#718264'},
 },
}
