// What France looks like in the game, read by tools/bake_nation.mjs.
// Numbers are file numbers in vehicle-models/france/vehicles. The frigate is
// left out: the shared one is already the French FREMM. So is the drone 'fpv'.
// Buildings come from building-standard/france, ids 'fr-hq' and so on.
const navies='navies/vehicles'
export default {
 name:'France',folder:'france/vehicles',buildings:'france',prefix:'fr-',
 // The French part kit builds on the Russian one's roofs, walls and trim.
 kits:['russia','france'],
 // [file, tiles per metre, turret, socket, muzzle, folder] as in tools/kit.mjs
 vehicles:{
  commandPost:[94,.285],
  humvee:[1,.36,'T','GN','muzzle'],
  lav:[2,.24,'T','GN','muzzle'],
  apc:[3,.245,'T','GN','muzzle'],
  bradley:[4,.32,'T','GN','muzzle'],
  lightTank:[5,.285,'T','GN','muzzle'],
  tank:[6,.315,'T','GN','muzzle'],
  heavyTank:[7,.325,'T','GN','muzzle'],
  destroyer:[8,.28,'T','GN','muzzle'],
  flameTank:[9,.3,'T','GN','muzzle'],
  arty:[10,.25,'T','GN','muzzle'],
  mlrs:[11,.286,'T','GN','muzzle'],
  aa:[12,.29,'T','GN','muzzle'],
  sam:[13,.28,'T',null,[.55,2.58,0]],
  radar:[14,.215],
  recovery:[15,.275],
  truck:[16,.24],
 },
 // Camouflage patches are large, so coarser cuts (in tiles) keep their shape.
 patch:.085,
 // The three-tone paint bakes darker than plain green. Applies to land vehicles and helicopters.
 light:1.45,
 // [file, tiles]: every aircraft is drawn at about the size of its role
 planes:{drone:[21,2.3],strikeDrone:[22,2.5],apache:[24,4.65],lift:[25,5.1],fighter:[26,3.45],jet:[27,3.3],cas:[28,3.6],bomber:[29,5],airlift:[30,5.4],awacs:[31,5.55],etendard:[92,3.2]},
 // where rounds leave, in the model's metres
 sockets:{strikeDrone:[.1,1.05,0],apache:[7.07,.64,0],fighter:[-1.52,1.59,3.25],jet:[1.23,1.4,-.98],cas:[1.67,1.75,-.62],bomber:[-3.15,1.15,0],etendard:[2.36,1.12,2.45]},
 // moving surfaces: x, y and distance from the centre line of the hinge.
 // The Rafale moves its canards, the Mirage its inner elevons.
 hinges:{fighter:[1.34,2.42,.83],jet:[-4.94,1.94,1.32]},
 canards:['fighter'],
 outlets:{fighter:[[-7.64,1.95,-.49],[-7.64,1.95,.49]],jet:[[-7.18,2.3,0]],etendard:[[-6.35,1.9,0]]},
 // radars that turn by themselves
 domes:{radar:'T',commandPost:'T',awacs:'G'},
 // [file, joint, distance to the muzzle]
 soldiers:{rifle:[61,'rifle',.645],mg:[62,'rifle',.85],sniper:[63,'rifle',.946],rocket:[64,'rifle',.8],manpad:[65,'launcher',1.14],mortar:[66,'bomb',0],medic:[67,'dressing',.02],
  engineer:[68,'rifle',.645],scout:[69,'rifle',.796],operator:[70,'controller',0],special:[71,'rifle',.665],flamer:[72,'rifle',.8],pioneer:[91,'rifle',.7]},
 tape:[61],level:[68,69,72],tube:66,dog:73,
 trades:[[81,'work'],[82,'chop'],[83,'mine'],[84,'farm']],
 freight:[['trade',17,3.2],['cargo',19,7.5]],
 // [folder, file, length in tiles]
 navy:{...Object.fromEntries(Object.entries({fishing:[18,2.8],boat:[41,3],corvette:[43,3.6],landing:[42,3],ship:[45,5.2],tender:[51,5],cruiser:[46,5.8],battleship:[47,6.6],mistral:[93,7]}).map(([k,[id,length]])=>[k,['france/vehicles',id,length]])),carrier:[navies,10,7.4]},
 // [role, file, length in tiles, metres raised out of the water, hatches]
 submarines:[['sub',48,4.94,1.2],['missileSub',49,6.12,1.4,16]],
}
