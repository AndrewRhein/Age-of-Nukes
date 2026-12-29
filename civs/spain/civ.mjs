// Fictional city-planning identity; ordinary civilian and shared equipment rules.
export default {
 name:'Spain',
 title:'Compact cities',
 bonuses:[
  {who:['home','flats'],buildTime:-12},
  {who:'townCenter',buildTime:-8},
  {who:'port',cost:15},
 ],
 names:{hq:'Civic Headquarters',townCenter:'Municipal Centre',flats:'City Apartments'},
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#706959',shirt:'#7f7766',sleeves:'#8a806c',trousers:'#51564c',boots:'#373631',vest:'#63594d',scarf:'team',badge:'team',hatBand:'team'},
  rifle:{vest:'#69614e'},
  mg:{vest:'#4c5047',pack:'#958066'},
  rocket:{pack:'#96886e'},
  manpad:{pack:'#62685d'},
  sniper:{hat:'cap',hatColor:'#665f50',shirt:'#6c6b5c'},
  mortar:{pack:'#a59a80'},
  medic:{pack:'#e0d8c6',hatColor:'#969380'},
  engineer:{hat:'helmet',hatColor:'#a09977',gloves:'#675e50'},
  scout:{hat:'cap',hatColor:'#686b5e',pack:'#54594f'},
  operator:{hat:'cap',hatColor:'#68635b',vest:'#575e55'},
  special:{shirt:'#555b52',trousers:'#454b42'},
  flamer:{vest:'#746453'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#79604f',hatBand:'team',shirt:'#bcab99',trousers:'#505754',boots:'#493f36',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#cfb46f',shirt:'#b79d85',apron:'#79644f'},
  lumberjack:{hat:'cap',hatColor:'#74685b',shirt:'#a47d65',gloves:'#735b48'},
  miner:{hat:'helmet',hatColor:'#a6a396',shirt:'#858a83',apron:'#64675d'},
  farmer:{hat:'straw',hatColor:'#c7b58a',shirt:'#c8b89d',apron:'#8c765c'},
 },
}
