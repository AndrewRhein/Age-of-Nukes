// An original city-development playstyle and contemporary outfit palette.
export default {
 name:'Turkey',
 title:'Civic crossroads',
 bonuses:[
  {who:'townCenter',cost:-10},
  {who:'office',buildTime:-10},
  {who:'farm',cost:15},
 ],
 names:{hq:'Civic Headquarters',townCenter:'District Centre',office:'Commercial Tower'},
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#686c6a',shirt:'#85877c',sleeves:'#8f8e7f',trousers:'#575b58',boots:'#3c3935',vest:'#584f46',scarf:'team',badge:'team',hatBand:'team'},
  rifle:{vest:'#676356'},
  mg:{vest:'#5b5d54',pack:'#887965'},
  rocket:{pack:'#8b806d'},
  manpad:{pack:'#626964'},
  sniper:{hat:'cap',hatColor:'#696e66',shirt:'#6c7169'},
  mortar:{pack:'#a1967d'},
  medic:{pack:'#e1ddce',hatColor:'#91958e'},
  engineer:{hat:'helmet',hatColor:'#a59b7d',gloves:'#696257'},
  scout:{hat:'cap',hatColor:'#626c69',pack:'#59635e'},
  operator:{hat:'cap',hatColor:'#77736b',vest:'#555d5a'},
  special:{shirt:'#626961',trousers:'#494f4c'},
  flamer:{vest:'#73675a'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#636973',hatBand:'team',shirt:'#a5aaa7',trousers:'#494b56',boots:'#403c37',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#bdac75',shirt:'#bfac95',apron:'#695b4f'},
  lumberjack:{hat:'cap',hatColor:'#777a68',shirt:'#827d67',gloves:'#796653'},
  miner:{hat:'helmet',hatColor:'#9c9c91',shirt:'#858a91',apron:'#626a6c'},
  farmer:{hat:'straw',hatColor:'#c6b28c',shirt:'#c8b9a2',apron:'#81705f'},
 },
}
