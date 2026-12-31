// What Israel looks like in the game, read by tools/bake_nation.mjs.
// Numbers are file numbers in vehicle-models/israel/vehicles. The frigate is the
// Sa'ar 6 of the shared navies. The drone 'fpv' stays shared.
// Buildings come from building-standard/israel, ids 'il-hq' and so on.
const navies='navies/vehicles'
export default {
 name:'Israel',folder:'israel/vehicles',buildings:'israel',prefix:'il-',
 // The Israeli part kit builds on the French one, which builds on the Russian one.
 kits:['russia','france','israel'],
 // [file, tiles per metre, turret, socket, muzzle, folder] as in tools/kit.mjs
 vehicles:{
  ironBeam:[91,.255,'T','GN','muzzle'],
  humvee:[1,.33,'T','GN','muzzle'],
  lav:[2,.235,'T','GN','muzzle'],
  apc:[3,.33,'T','GN','muzzle'],
  bradley:[4,.265,'T','GN','muzzle'],
  lightTank:[5,.275,'T','GN','muzzle'],
  tank:[6,.3,'T','GN','muzzle'],
  heavyTank:[7,.325,'T','GN','muzzle'],
  destroyer:[8,.285,'T','GN',[1.42,.52,0]],
  flameTank:[9,.29,'T','GN','muzzle'],
  arty:[10,.21,'T','GN','muzzle'],
  mlrs:[11,.23,'T','GN',[4.58,.67,0]],
  aa:[12,.33,'T','GN','muzzle'],
  sam:[13,.23,'T',null,[.52,3.53,0]],
  radar:[14,.21],
  recovery:[15,.28],
  truck:[16,.26],
 },
 // The sandy army paint bakes greyer than it is, so warm it. Applies to land vehicles and helicopters.
 light:[1.24,1.17,1],
 // [file, tiles]: every aircraft is drawn at about the size of its role
 planes:{drone:[21,2.3],strikeDrone:[22,2.75],apache:[24,4.7],lift:[25,5.3],fighter:[26,3.35],jet:[27,3.3],cas:[28,3.3],bomber:[29,4.6],airlift:[30,5.4],awacs:[31,5.2]},
 // where rounds leave, in the model's metres
 sockets:{strikeDrone:[2.72,2.05,-3.7],apache:[4.79,.59,0],fighter:[-.8,1.6,-4.4],jet:[-.55,1.58,-3.85],cas:[2.8,1.56,-.8],bomber:[-1.7,1.15,0]},
 // moving tailplanes: x, y and distance from the centre line of the hinge
 hinges:{fighter:[-6.45,1.93,1.39],jet:[-5.95,1.83,1.14]},
 outlets:{fighter:[[-7.55,1.9,0]],jet:[[-7.5,1.8,0]]},
 // radars that turn by themselves
 domes:{radar:'T'},
 // [file, joint, distance to the muzzle]
 soldiers:{rifle:[61,'rifle',.338],mg:[62,'rifle',.753],sniper:[63,'rifle',1.027],rocket:[64,'rifle',.62],manpad:[65,'launcher',.92],mortar:[66,'bomb',0],medic:[67,'dressing',.02],
  engineer:[68,'rifle',.338],scout:[69,'rifle',.502],operator:[70,'controller',0],special:[71,'rifle',.665],flamer:[72,'rifle',.8]},
 tape:[61],level:[61,62,68,69,72],tube:66,dog:73,
 trades:[[81,'work'],[82,'chop'],[83,'mine'],[84,'farm']],
 freight:[['trade',17,3.2],['cargo',19,7.5]],
 // [folder, file, length in tiles]
 navy:{...Object.fromEntries(Object.entries({fishing:[18,2.6],boat:[41,3],corvette:[43,3.6],landing:[42,3.2],ship:[45,5.2],tender:[51,5],cruiser:[46,5.8],battleship:[47,6.6],carrier:[50,7.4]}).map(([k,[id,length]])=>[k,['israel/vehicles',id,length]])),frigate:[navies,33,4.4]},
 // [role, file, length in tiles, metres raised out of the water, hatches]
 submarines:[['sub',48,4.6,1.2],['missileSub',49,6.12,1.4,16]],
}
