// Original rural-development playstyle; shared technology and ordinary rules.
export default {
 name:'Argentina',
 title:'Rural development',
 bonuses:[
  {who:'worker',buildTime:-12},
  {who:['farm','field'],cost:-8},
  {who:'office',cost:15},
 ],
 names:{hq:'Civic Headquarters',farm:'Rural Farmstead',field:'Cultivated Field'},
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#626d67',shirt:'#718078',sleeves:'#7b8a83',trousers:'#4b5c53',boots:'#343d36',vest:'#5e6656',scarf:'team',badge:'team',hatBand:'team'},
  rifle:{vest:'#65705e'},
  mg:{vest:'#4a5e52',pack:'#959b87'},
  rocket:{pack:'#9b9e87'},
  manpad:{pack:'#647b6f'},
  sniper:{hat:'cap',hatColor:'#586b62',shirt:'#5b7167'},
  mortar:{pack:'#a5aa92'},
  medic:{pack:'#e5e8da',hatColor:'#8e9d91'},
  engineer:{hat:'helmet',hatColor:'#a6ac8a',gloves:'#646e5d'},
  scout:{hat:'cap',hatColor:'#576e66',pack:'#52635b'},
  operator:{hat:'cap',hatColor:'#626d6b',vest:'#526760'},
  special:{shirt:'#50675b',trousers:'#43584d'},
  flamer:{vest:'#6e7965'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#687b7b',hatBand:'team',shirt:'#a7b7b4',trousers:'#4a5d5c',boots:'#424c42',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#c8b978',shirt:'#b3bfba',apron:'#69766d'},
  lumberjack:{hat:'cap',hatColor:'#67776a',shirt:'#87968c',gloves:'#6f7464'},
  miner:{hat:'helmet',hatColor:'#959f98',shirt:'#909b9c',apron:'#62736f'},
  farmer:{hat:'straw',hatColor:'#c8bd9a',shirt:'#d2d5c4',apron:'#8d9475'},
 },
}
