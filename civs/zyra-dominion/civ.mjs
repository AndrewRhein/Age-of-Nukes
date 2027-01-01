// Zyra Dominion. How a civ is put together: civs/README.md
export default {
 name:'Zyra Dominion',
 title:'Masters of the Long Reach',
 flag:['#7a1f2b','#d9b44a','#7a1f2b'],
 // Guns and rockets that reach further and hit harder; thin foot soldiers.
 bonuses:[
  {who:'artillery',range:10},
  {who:'artillery',damage:10},
  {who:['arty','mlrs'],cost:-5},
  {who:'infantry',health:-10},
  {who:'infantry',damage:-5},
 ],
 names:{
  hq:'High Battery',home:'Gunner Row',townCenter:'Crescent Market',camp:'Cadet Barracks',works:'Shell Foundry',
  rifle:'Line Rifleman',scout:'Spotter',special:'Battery Guard',worker:'Loader',
  arty:'Longreach Gun',mlrs:'Star Volley',superArty:'Dominion Cannon',tank:'Bastion',
 },
 soldiers:{
  everyone:{hat:'shako',shirt:'#8a6f4a',trousers:'#5a4632',boots:'#2a2420',scarf:'team'},
  scout:{hat:'cap',cape:'team'},
  special:{hat:'helmet',coat:'#7a1f2b',sash:'team'},
 },
 workers:{everyone:{hat:'cap',shirt:'#6a5040',sash:'team'}},
 borrow:'Germany',
}
