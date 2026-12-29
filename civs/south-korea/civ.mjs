// South Korea — research and urban development with a costlier rural
// opening. These are fictional game rules, not real-world comparisons.
export default {
 name:'South Korea',
 title:'Innovation districts',
 perks:{copiedResearch:12},
 bonuses:[
  {who:'university',cost:-10},
  {who:'office',buildTime:-12},
  {who:'farm',cost:15},
 ],
 names:{
  hq:'Civic Headquarters',
  office:'Innovation Centre',
  university:'Research Institute',
  flats:'Apartment District',
 },
 soldiers:{
  everyone:{hat:'helmet',hatColor:'#536461',shirt:'#657773',trousers:'#414e4d',boots:'#313936',badge:'team',scarf:'team'},
  scout:{hat:'cap',hatColor:'#516562',pack:'#465755'},
  medic:{pack:'#e4e6dc',gloves:'#565e58'},
  engineer:{hatColor:'#858a75',gloves:'#535a52'},
 },
 workers:{
  everyone:{hat:'cap',hatColor:'#62757a',shirt:'#a4b6b5',trousers:'#374b53',boots:'#343b3d',scarf:'team'},
  builder:{hat:'helmet',hatColor:'#cab86e',shirt:'#a6b7b1',apron:'#626b64'},
  lumberjack:{hat:'cap',shirt:'#7e9381',gloves:'#665d4d'},
  miner:{hat:'helmet',hatColor:'#81918d',shirt:'#667c80'},
  farmer:{hat:'straw',hatColor:'#c8ad73',shirt:'#a8b39b',apron:'#68765f'},
 },
}
