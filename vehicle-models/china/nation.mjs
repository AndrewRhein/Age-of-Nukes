// What China looks like in the game, read by tools/bake_nation.mjs.
// Numbers are file numbers in vehicle-models/china/vehicles. The scout dog keeps
// the shared model. Buildings come from building-standard/china, ids 'cn-hq' and so on.
export default {
 name:'China',folder:'china/vehicles',buildings:'china',prefix:'cn-',
 // soldiers drawn with the artifact's light and grain
 photo:true,
 // [file, tiles per metre, turret, socket, muzzle] as in tools/kit.mjs
 vehicles:{
  carrierKiller:[91,.215,'T','GN','muzzle'],swarmTruck:[92,.265,'T','GN','muzzle'],robotWolf:[93,.95,'T','GN','muzzle'],
  humvee:[1,.283,'T','GN','muzzle'],lav:[2,.232,'T','GN','muzzle'],apc:[3,.255,'T','GN','muzzle'],
  bradley:[4,.272,'T','GN','muzzle'],lightTank:[5,.258,'T','GN','muzzle'],tank:[6,.29,'T','GN','muzzle'],
  heavyTank:[7,.33,'T','GN','muzzle'],destroyer:[8,.25,'T','GN','muzzle'],flameTank:[9,.30,'T','B','muzzle'],
  arty:[10,.285,'T','GN','muzzle'],mlrs:[11,.205,'T','B','muzzle'],aa:[12,.265,'T','GN','muzzle'],
  // The HQ-17 fires straight up out of its cells.
  sam:[13,.215,'T','B',[.22,.4,.365]],radar:[14,.205],recovery:[15,.28],truck:[16,.215],
 },
 // [file, tiles]: every aircraft is drawn at the size of its role
 planes:{drone:[21,2.05],strikeDrone:[22,2.75],apache:[24,4.7],lift:[25,4.95],fighter:[26,3.55],jet:[27,3.45],cas:[28,3.8],bomber:[29,5.3],airlift:[30,5.4],awacs:[31,5.55]},
 // where rounds leave, in the model's metres
 sockets:{strikeDrone:[.5,.82,-1.65],apache:[6.92,.5,0],fighter:[1.5,1.4,0],jet:[1,1.3,0],cas:[3,1.3,0],bomber:[0,1.6,0]},
 // moving canards (J-20) and tailplanes (J-35): x, y and distance from the centre line of the hinge
 hinges:{fighter:[.75,2.25,1.62],jet:[-6.55,2.04,1.7]},
 outlets:{fighter:[[-10.12,1.86,-.7],[-10.12,1.86,.7]],jet:[[-7.9,1.84,-.62],[-7.9,1.84,.62]]},
 // [file, joint, distance to the muzzle]
 soldiers:{rifle:[71,'rifle',.61],mg:[72,'rifle',.835],rocket:[73,'rifle',.79],manpad:[74,'launcher',.895],
  sniper:[75,'rifle',.94],mortar:[76,'bomb',0],medic:[77,'dressing',.02],engineer:[78,'rifle',.635],
  scout:[79,'rifle',.749],operator:[80,'controller',0],special:[81,'rifle',.597],flamer:[82,'rifle',.676]},
 level:[72,78,79,81],tube:76,fpv:23,
 trades:[[61,'work'],[62,'chop'],[63,'mine'],[64,'farm']],
 freight:[['trade',65,3.2],['cargo',67,7.5]],
 // [folder, file, length in tiles]
 navy:Object.fromEntries(Object.entries({fishing:[66,2.8],boat:[41,3],corvette:[43,3.6],landing:[42,3],frigate:[44,4.6],ship:[45,5.2],tender:[51,5],cruiser:[46,5.8],battleship:[47,6.6],militia:[94,4],carrier:[50,7.4]}).map(([k,[id,length]])=>[k,['china/vehicles',id,length]])),
 // [role, file, length in tiles, metres raised out of the water, hatches, hatch centre inboard of its hinge]
 submarines:[['sub',48,4.94,1.2],['missileSub',49,6.12,1.4,12,1.14]],
}
