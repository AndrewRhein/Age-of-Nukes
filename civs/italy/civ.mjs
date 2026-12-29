// Italy — a compact, commerce-oriented economy. These are game-balance
// rules, not real-world comparisons. Shared equipment stays at normal stats.
export default {
 name:'Italy',
 title:'City workshops',
 perks:{income:6},
 bonuses:[
  {who:['market','office'],cost:-10},
  {who:['garage','mill','works'],buildTime:15},
 ],
 names:{
  hq:'Civic Headquarters',
  market:'Trading Piazza',
  office:'Business Centre',
  university:'Polytechnic',
 },
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#61634b',shirt:'#7d795a',trousers:'#4f5043',boots:'#302d28',badge:'team',scarf:'team'},
  scout:{hat:'cap',hatColor:'#636951',pack:'#4f5141'},
  medic:{pack:'#ddd5bd'},
  engineer:{hat:'helmet',hatColor:'#8d8b63',gloves:'#584a3e'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#72604c',shirt:'#ddd0a9',sleeves:'#ddd0a9',trousers:'#514c40',boots:'#3a3129',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#bd9f58',apron:'#67503d'},
  lumberjack:{hat:'cap',shirt:'#847251',gloves:'#6e5844'},
  miner:{hat:'helmet',hatColor:'#9b875e',shirt:'#77766b'},
  farmer:{hat:'straw',hatColor:'#d5b878',apron:'#77654c'},
 },
}
