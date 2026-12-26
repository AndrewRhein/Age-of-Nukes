// What Iran looks like in the game, read by tools/bake_nation.mjs.
// Numbers are file numbers in vehicle-models/iran/vehicles. The frigate and the
// patrol boat are the Iranian ships of the shared navies.
// Buildings come from building-standard/iran, ids 'ir-hq' and so on.
const navies='navies/vehicles'
export default {
 name:'Iran',folder:'iran/vehicles',buildings:'iran',prefix:'ir-',
 // The Iranian part kit builds on the three before it.
 kits:['russia','france','israel','iran'],
 // [file, tiles per metre, turret, socket, muzzle, folder] as in tools/kit.mjs
 vehicles:{
  humvee:[1,.38,'T','GN','muzzle'],
  lav:[2,.245,'T','GN','muzzle'],
  apc:[3,.275,'T','GN','muzzle'],
  bradley:[4,.285,'T','GN','muzzle'],
  lightTank:[5,.36,'T','GN','muzzle'],
  tank:[6,.295,'T','GN','muzzle'],
  heavyTank:[7,.3,'T','GN','muzzle'],
  destroyer:[8,.3,'T','GN',[1.09,.42,0]],
  flameTank:[9,.3,'T','GN','muzzle'],
  arty:[10,.285,'T','GN','muzzle'],
  mlrs:[11,.235,'T','GN',[6.79,.81,0]],
  aa:[12,.34,'T','GN',[2.24,.02,0]],
  sam:[13,.235,'T',null,[2.41,3.15,0]],
  radar:[14,.225],
  recovery:[15,.29],
  truck:[16,.26],
 },
 // The desert paint bakes greyer than it is, so warm it: land vehicles, helicopters and the camouflaged planes.
 light:[1.3,1.19,.92],lit:['fighter','jet','cas','bomber','airlift','awacs'],
 // [file, tiles]: every aircraft is drawn at about the size of its role.
 // The one-way drone is a Shahed, larger than the shared quadcopter.
 planes:{drone:[21,2.05],strikeDrone:[22,2.75],fpv:[23,.8],apache:[24,4.5],lift:[25,5.1],fighter:[26,3.65],jet:[27,3.1],cas:[28,3.5],bomber:[29,4.8],airlift:[30,5.4],awacs:[31,5.3]},
 // where rounds leave, in the model's metres
 sockets:{strikeDrone:[1.32,1.41,-3.95],apache:[5.39,.8,0],fighter:[2.25,1.76,-2.32],jet:[-.75,1.52,-4.13],cas:[2.35,1.3,-1.92],bomber:[.7,.98,0]},
 // moving tailplanes: x, y and distance from the centre line of the hinge
 hinges:{fighter:[-7.55,2.18,2.17],jet:[-5.8,1.6,.7]},
 outlets:{fighter:[[-8.85,1.95,-1.42],[-8.85,1.95,1.42]],jet:[[-7.05,1.77,-.32],[-7.05,1.77,.32]]},
 // radars that turn by themselves
 domes:{radar:'T',awacs:'G'},
 // [file, joint, distance to the muzzle]
 soldiers:{rifle:[61,'rifle',.622],mg:[62,'rifle',.805],sniper:[63,'rifle',1.152],rocket:[64,'rifle',.962],manpad:[65,'rifle',.976],mortar:[66,'bomb',0],medic:[67,'dressing',.02],
  engineer:[68,'rifle',.622],scout:[69,'rifle',.957],operator:[70,'controller',0],special:[71,'rifle',.665],flamer:[72,'rifle',.8]},
 tape:[61],level:[62,63,68,69,72],tube:66,dog:73,
 trades:[[81,'work'],[82,'chop'],[83,'mine'],[84,'farm']],
 freight:[['trade',17,3.2],['cargo',19,7.5]],
 // [folder, file, length in tiles]
 navy:{...Object.fromEntries(Object.entries({fishing:[18,2.6],corvette:[43,3.6],landing:[42,3.2],ship:[45,5.2],tender:[51,5.4],cruiser:[46,5.9],battleship:[47,6.7],carrier:[50,7.4]}).map(([k,[id,length]])=>[k,['iran/vehicles',id,length]])),frigate:[navies,28,4.4],boat:[navies,29,2.5]},
 // [role, file, length in tiles, metres raised out of the water, hatches]
 submarines:[['sub',48,4.2,.9],['missileSub',49,6.12,1.4,16]],
}
