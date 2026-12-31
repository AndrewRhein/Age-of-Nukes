// What Russia looks like in the game, read by tools/bake_nation.mjs.
// Numbers are file numbers in vehicle-models/russia/vehicles. A role left out
// (tank, lightTank, heavyTank, bradley, apc, lav, destroyer, arty, mlrs,
// flameTank, aa, sniper, flamer) keeps the shared model, which is Russian already.
// Buildings come from building-standard/russia, ids 'ru-hq' and so on.
const ground='ground-vehicles',people='vehicles'
export default {
 name:'Russia',folder:'russia/vehicles',buildings:'russia',prefix:'ru-',
 // [file, tiles per metre, turret, socket, muzzle, folder] as in tools/kit.mjs
 vehicles:{
  iskander:[91,.24,'T','GN','muzzle'],krasukha:[92,.25],tyulpan:[93,.3,'T','GN','muzzle'],
  humvee:[1,.283,'T','GN','muzzle'],
  radar:[14,.2],
  recovery:[15,.275],
  truck:[16,.235],
  sam:[17,.24,'T',null,[3.93,.87,0],ground],
 },
 // [file, tiles]: every aircraft is drawn at the size of its role
 planes:{drone:[21,2.05],strikeDrone:[22,2.75],apache:[24,4.7],lift:[25,4.95],fighter:[26,3.55],jet:[27,3.45],cas:[28,3.8],bomber:[29,5.3],airlift:[30,5.4],awacs:[31,5.55]},
 // where rounds leave, in the model's metres
 sockets:{strikeDrone:[1.15,1.45,-3.15],apache:[4.92,1.36,1.24],fighter:[1.8,1.2,0],jet:[.55,1.94,-3.45],cas:[5.72,1.47,-.25],bomber:[7.6,2.75,0]},
 // moving tailplanes: x, y and distance from the centre line of the hinge
 hinges:{fighter:[-8,2.08,2.62],jet:[-8.4,2.36,2.45]},
 outlets:{fighter:[[-9.52,1.82,-1.55],[-9.52,1.82,1.55]],jet:[[-9.42,1.98,-1.18],[-9.42,1.98,1.18]]},
 // radars that turn by themselves
 domes:{radar:'T',krasukha:'T',awacs:'G'},
 // [file, joint, distance to the muzzle, folder]
 soldiers:{rifle:[61,'rifle',.688],mg:[73,'weapon',.81,people],engineer:[68,'rifle',.688],special:[94,'rifle',.613,people],scout:[69,'rifle',.86],
  rocket:[72,'weapon',.962,people],manpad:[65,'launcher',.98],medic:[67,'dressing',.02],mortar:[66,'bomb',0],operator:[70,'controller',0]},
 tape:[61],level:[68,69],tube:66,dog:73,
 trades:[[81,'work'],[82,'chop'],[83,'mine'],[84,'farm']],
 freight:[['trade',17,3.2],['cargo',19,7.5]],
 // [folder, file, length in tiles]
 navy:Object.fromEntries(Object.entries({fishing:[18,2.8],boat:[41,3],corvette:[43,3.6],landing:[42,3],frigate:[44,4.6],ship:[45,5.2],tender:[51,5],cruiser:[46,5.8],battleship:[47,6.6],ekranoplan:[94,4.9],carrier:[50,7.4]}).map(([k,[id,length]])=>[k,['russia/vehicles',id,length]])),
 // [role, file, length in tiles, metres raised out of the water, hatches]
 submarines:[['sub',48,4.94,1.2],['missileSub',49,6.12,1.4,16]],
}
