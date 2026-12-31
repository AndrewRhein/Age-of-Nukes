// What the United Kingdom looks like in the game, read by tools/bake_nation.mjs:
// its own buildings and unique units. Everything else is the shared set.
// Only finished buildings are drawn; construction and ruins are shared.
export default {
 name:'United Kingdom',folder:'united-kingdom/vehicles',buildings:'uk',prefix:'gb-',
 kits:['russia','france','uk'],photo:true,
 vehicles:{jackal:[1,.34,'T','GN','muzzle']},
 planes:{harrier:[3,3.3]},sockets:{harrier:[1.6,1.05,-2.9]},hinges:{},outlets:{},
 soldiers:{gurkha:[2,'rifle',.45]},trades:[],freight:[],
 navy:{daring:['united-kingdom/vehicles',4,5.4]},submarines:[],
}
