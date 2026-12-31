// What Germany looks like in the game, read by tools/bake_nation.mjs: its own
// buildings and unique units. Everything else is the shared set.
// Only finished buildings are drawn; construction and ruins are shared.
export default {
 name:'Germany',folder:'germany/vehicles',buildings:'germany',prefix:'de-',
 kits:['russia','france','germany'],photo:true,
 vehicles:{skyranger:[1,.27,'T','GN','muzzle'],wiesel:[2,.36,'T','GN','muzzle']},
 planes:{},sockets:{},hinges:{},outlets:{},soldiers:{},trades:[],freight:[],navy:{},
 submarines:[['fuelCellSub',3,4.3,1.2]],
}
