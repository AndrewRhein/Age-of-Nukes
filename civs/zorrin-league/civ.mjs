// Zorrin League. How a civ is put together: civs/README.md
export default {
 name:'Zorrin League',
 title:'Masters of the River Roads',
 flag:['#1f6f5c','#e7c45a','#1f6f5c'],
 // A league of river towns: quick hands, rich markets, thin armour.
 bonuses:[
  {who:'worker',speed:12},
  {who:'worker',cost:-10},
  {who:['trade','market'],cost:-10},
  {who:['tank','heavyTank'],health:-10},
  {who:['tank','heavyTank'],cost:8},
 ],
 perks:{trade:15},
 names:{
  hq:'Guild Hall',home:'Canal House',townCenter:'River Exchange',camp:'Militia Yard',garage:'Boatwright Works',
  market:'Grand Bazaar',trade:'Barge Trader',
  rifle:'League Musketeer',scout:'River Runner',special:'Guild Warden',worker:'Porter',
  lightTank:'Heron',tank:'Pike',humvee:'Courier',
 },
 soldiers:{
  everyone:{hat:'tricorn',shirt:'#2f7d68',trousers:'#4a4038',boots:'#2a2420',scarf:'team'},
  scout:{hat:'bowler',cape:'team'},
  special:{hat:'helmet',coat:'#1f6f5c',sash:'team'},
 },
 workers:{everyone:{hat:'straw',shirt:'#c9a24a',sash:'team'}},
 borrow:'Germany',
}
