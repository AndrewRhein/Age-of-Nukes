// Sweden — efficient housing and small-town construction at the price
// of a pricier commercial hub. Otherwise uses the standard equipment rules.
export default {
 name:'Sweden',
 title:'Planned communities',
 bonuses:[
  {who:['home','flats'],cost:-12},
  {who:['lumber','farm'],buildTime:-10},
  {who:'market',cost:15},
 ],
 names:{
  hq:'Municipal Headquarters',
  home:'Timber Home',
  flats:'Housing Cooperative',
  lumber:'Timber Mill',
  university:'Institute of Technology',
 },
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#5b6252',shirt:'#777e67',trousers:'#4c5447',boots:'#2d312d',badge:'team',scarf:'team'},
  scout:{hat:'cap',hatColor:'#5c6658',pack:'#535d51'},
  medic:{pack:'#e4e0ca',gloves:'#615e53'},
  engineer:{hatColor:'#858470',gloves:'#4d5149'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#626d73',shirt:'#a0a9ad',sleeves:'#a0a9ad',trousers:'#475057',boots:'#303235',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#c1ac6b',apron:'#6a6253'},
  lumberjack:{hat:'fur',hatColor:'#7a6a58',shirt:'#72544d',gloves:'#66594b'},
  miner:{hat:'helmet',hatColor:'#8b9191',shirt:'#777e80'},
  farmer:{hat:'cap',hatColor:'#808572',apron:'#8c8268'},
 },
}
