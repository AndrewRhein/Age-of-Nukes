// NAME. Everything here is optional except `name`: delete what you do not need.
// Every option is explained in civs/README.md. Lines starting with // do nothing.
export default {
 name:'NAME',
 title:'Short motto',              // shown next to the name when picking a nation
 flag:['#7a1f1a','#e5dcc4','#1d3a6b'], // stripes, or put a flag.png in this folder

 // What makes it play differently. Percentages: speed:10 is 10% faster, cost:-10 is 10% cheaper.
 // Give it a weakness for every strength, so that games stay fair.
 bonuses:[
  {who:'infantry',speed:10},
  {who:'planes',cost:10},
 ],
 // perks:{income:5},
 // specialUnits:['superTank'],

 // Your own names for units and buildings. `node tools/civ.mjs ids` lists them all.
 names:{
  rifle:'My Rifleman',
  tank:'My Tank',
  hq:'My Palace',
 },

 // Your people. `everyone` is what they all wear; the others change it per soldier.
 soldiers:{
  everyone:{hat:'helmet',shirt:'#5a5b3c',trousers:'#4d4a3a',boots:'#2f2620',scarf:'team'},
  rifle:{hat:'cap',beard:'#6b4526'},
  special:{hat:'tricorn',coat:'#2a2826',cape:'team'},
 },
 workers:{
  everyone:{hat:'straw',shirt:'#8a5a2c'},
 },

 // Vehicles: put models/tank.glb in this folder and it is used by itself.
 // To use one model for several units, name the file here:
 // models:{tank:'mytank',heavyTank:{file:'mytank',size:1.1}},

 // Buildings: put buildings/home.png in this folder and it is used by itself.
 // To use one picture for several buildings, name the file here:
 // buildings:{camp:'fort',academy:'fort'},

 // Everything you have not made looks like the shared models. Or like another nation's:
 // borrow:'Russia',
}
