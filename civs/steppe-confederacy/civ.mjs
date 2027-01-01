// Steppe Confederacy. How a civ is put together: civs/README.md
export default {
 name:'Steppe Confederacy',
 title:'Riders of the Long Grass',
 flag:['#2f6f8f','#d9b04a','#2f6f8f'],
 // Fast armour across open plains; thin walls and towers at home.
 bonuses:[
  {who:'vehicles',speed:10},
  {who:'tanks',cost:-5},
  {who:'defenses',health:-10},
  {who:'buildings',buildTime:5},
 ],
 perks:{oil:10},
 names:{
  hq:'Great Yurt',home:'Felt Yurt',townCenter:'Horse Fair',camp:'Riders Camp',garage:'Caravan Garage',
  rifle:'Plains Rifleman',scout:'Outrider',special:'Khan Guard',worker:'Herder',
  lightTank:'Steppe Runner',tank:'Grass Tiger',heavyTank:'Iron Khan',humvee:'Wind Rider',
 },
 soldiers:{
  everyone:{hat:'fur',shirt:'#7a5a3a',trousers:'#4a3a2a',boots:'#2a1d14',scarf:'team'},
  scout:{hat:'feather',cape:'team'},
  special:{hat:'helmet',coat:'#5a2a1a',sash:'team',moustache:'#1d1612'},
 },
 workers:{everyone:{hat:'fur',shirt:'#8a6a44',sash:'team'}},
 borrow:'Russia',
}
