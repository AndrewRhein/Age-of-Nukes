// What Japan looks like in the game, read by tools/bake_nation.mjs.
// Numbers are file numbers in vehicle-models/japan/vehicles. Japan keeps
// the shared scout dog and the drone 'fpv'. Of its buildings only the finished
// ones are drawn; construction and ruins are shared.
export default {
 name:'Japan',folder:'japan/vehicles',buildings:'japan',prefix:'jp-',kits:['china','japan'],
 // soldiers drawn with the artifact's light and grain
 photo:true,
 // [file, tiles per metre, turret, socket, muzzle] as in tools/kit.mjs
 vehicles:{
  humvee:[1,.31,'T','GN','muzzle'],lav:[2,.27,'T','GN','muzzle'],apc:[3,.28,'T','GN','muzzle'],
  bradley:[4,.28,'T','GN','muzzle'],lightTank:[5,.262,'T','GN','muzzle'],tank:[6,.3,'T','GN','muzzle'],
  heavyTank:[7,.33,'T','GN','muzzle'],destroyer:[8,.265,'T','GN','muzzle'],flameTank:[9,.31,'T','B','muzzle'],
  arty:[10,.285,'T','GN','muzzle'],mlrs:[11,.28,'T','B','muzzle'],aa:[12,.265,'T','GN',[4.45,0,0]],
  sam:[13,.24,'T','B','muzzle'],radar:[14,.21],recovery:[15,.29],truck:[16,.24],
  shoreMissile:[92,.235,'T','GN',[5.09,1.58,0]],fiberMissile:[93,.36,'T','GN',[1.62,.06,0]],
 },
 // [file, tiles]: every aircraft is drawn at the size of its role
 planes:{drone:[21,2.05],strikeDrone:[22,2.75],apache:[24,4.7],lift:[25,4.95],fighter:[26,3.55],jet:[27,3.45],cas:[28,3.8],bomber:[29,5.3],airlift:[30,5.4],awacs:[31,5.55],seaplane:[91,5.5]},
 domes:{awacs:'DISH'},
 // where rounds leave, in the model's metres
 sockets:{strikeDrone:[.5,.82,-1.65],apache:[6.79,.53,0],fighter:[.75,1.6,3.24],jet:[.76,1.42,2.55],cas:[.33,1.8,4.02],bomber:[9.15,1.25,0]},
 // tailplanes: x, y and distance from the centre line of the hinge
 hinges:{fighter:[-7.5,2.08,1.98],jet:[-6.14,1.95,1.18]},
 outlets:{fighter:[[-8.6,1.93,-.72],[-8.6,1.93,.72]],jet:[[-7.34,1.99,0]]},
 // [file, joint, distance to the muzzle]
 soldiers:{rifle:[71,'rifle',.586],mg:[72,'rifle',.782],rocket:[73,'rifle',.63],manpad:[74,'launcher',.87],
  sniper:[75,'rifle',.835],mortar:[76,'bomb',0],medic:[77,'dressing',.02],engineer:[78,'rifle',.72],
  scout:[79,'rifle',.655],operator:[80,'controller',0],special:[81,'rifle',.581],flamer:[82,'rifle',.673]},
 level:[72,78,79,81],tube:76,
 trades:[[61,'work'],[62,'chop'],[63,'mine'],[64,'farm']],
 freight:[['trade',65,3.2],['cargo',67,7.5]],
 // [folder, file, length in tiles]
 navy:Object.fromEntries(Object.entries({fishing:[66,2.8],boat:[41,3],corvette:[43,3.6],landing:[42,3],frigate:[44,4.6],ship:[45,5.2],tender:[51,5],cruiser:[46,5.8],battleship:[47,6.6],carrier:[50,7.4],railgunShip:[94,6.2]}).map(([k,[id,length]])=>[k,['japan/vehicles',id,length]])),
 // [role, file, length in tiles, metres raised out of the water, hatches, hatch centre inboard of its hinge]
 submarines:[['sub',48,4.94,1.2],['missileSub',49,6.12,1.4,12,1.14]],
}
