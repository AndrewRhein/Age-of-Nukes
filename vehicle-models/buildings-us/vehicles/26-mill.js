// Tank factory (game id: mill) — modern US armour plant: high-bay assembly hall with gantry crane,
// brick office + water tower, finished tanks on the apron, HET transporter, rail spur, stock yard.
registerVehicle({ id:'mill', name:'Tank factory', nation:'United States', role:'Builds tanks and tracked vehicles', build(K){
const {THREE, add, box, cyl, extrude, frustum, group, paint, M, mats} = K;
const R = K.root, team = mats.team, PI = Math.PI;
const G = 0.15;                       // top of the lot slab
const P = {
  slab: paint(0xaaa79e), asph: paint(0x47494c), ballast: paint(0x7b776e), tie: paint(0x4f3f30), rail: M(0x5d5852, {roughness:0.6}),
  wall: paint(0xd2cbb6), rib: paint(0xbdb5a0), base: paint(0x8f8d86), col: paint(0x687075), roof: paint(0xa6abad), roofRib: paint(0x90969a),
  trim: paint(0x50565a), door: paint(0x8a959b), roll: paint(0xbabdbd), steelL: paint(0x8a8f92),
  brick: paint(0x8f4b36), precast: paint(0xd9d2c0), memb: paint(0xd0d2cf),
  crane: paint(0xdca623), craneD: paint(0xb88a1c),
  tan: paint(0xbfa06b), green: paint(0x56613c), freight: paint(0x6d3d2c), wood: paint(0xa58256),
  white: M(0xe6e4dc), yellow: M(0xe2b12b), fence: M(0xa3a7a8, {roughness:0.55}),
  fabric: M(0xb0b4b5, {transparent:true, opacity:0.2, side:THREE.DoubleSide, depthWrite:false}),
  leaf: paint(0x4e6a34), leaf2: paint(0x62803f), trunk: paint(0x5b4532), conc2: paint(0xbcb8ad),
  car1: paint(0x2f4f6e), car2: paint(0xd9d9d5), car3: paint(0x7b2222), car4: paint(0x3b3d40),
};
const glass = mats.glass, dark = mats.dark, steel = mats.steel, lamp = mats.lamp;

// ---------- helpers ----------
const bx = (x0,x1,y0,y1,z0,z1,m,p=R,b=0.04) => add(box(Math.abs(x1-x0), Math.abs(y1-y0), Math.abs(z1-z0), b), m, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, p);
const cY = (r,y0,y1,m,x,z,p=R,seg=12,rb) => add(cyl(r, rb===undefined ? r : rb, y1-y0, seg), m, x, (y0+y1)/2, z, p);
const cX = (r,x0,x1,m,y,z,p=R,seg=12) => { const o = add(cyl(r,r,x1-x0,seg), m, (x0+x1)/2, y, z, p); o.rotation.z = PI/2; return o; };
const cZ = (r,z0,z1,m,x,y,p=R,seg=12) => { const o = add(cyl(r,r,z1-z0,seg), m, x, y, (z0+z1)/2, p); o.rotation.x = PI/2; return o; };
const V3 = THREE.Vector3, UP = new V3(0,1,0);
function rod(a, b, r, m, p=R, seg=6){
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
  const o = add(cyl(r, r, L, seg), m, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, p);
  o.quaternion.setFromUnitVectors(UP, d.normalize()); return o;
}
// strip between two points of a side profile (x,y), w wide across z
function segXY(x0,y0,x1,y1,t,z,w,m,p=R){
  const L = Math.hypot(x1-x0, y1-y0); const o = add(box(L, t, w, 0.02), m, (x0+x1)/2, (y0+y1)/2, z, p);
  o.rotation.z = Math.atan2(y1-y0, x1-x0); return o;
}
// polygon in (z,y) extruded along X from x0 to x1
function prismX(pts, x0, x1, m, p=R){
  const s = new THREE.Shape(pts.map(q => new THREE.Vector2(-q[0], q[1])));
  const g = new THREE.ExtrudeGeometry(s, {depth:x1-x0, bevelEnabled:false});
  g.rotateY(PI/2); g.translate(x0, 0, 0);
  return add(g, m, 0, 0, 0, p);
}

// =====================================================================
// TANK (generic modern US MBT), local: +X forward, ground y=0
// =====================================================================
function runningGear(T, pm){
  for(const s of [-1,1]){
    const zc = s*1.45, w = 0.64;
    bx(-3.2,3.05,0,0.12,zc-w/2,zc+w/2,mats.track,T,0.02);
    bx(-3.6,3.4,0.74,0.84,zc-w/2,zc+w/2,mats.track,T,0.02);
    segXY(3.0,0.06,3.8,0.56,0.11,zc,w,mats.track,T);
    segXY(3.8,0.56,3.4,0.79,0.11,zc,w,mats.track,T);
    segXY(-3.6,0.79,-3.93,0.55,0.11,zc,w,mats.track,T);
    segXY(-3.93,0.55,-3.2,0.06,0.11,zc,w,mats.track,T);
    for(let i=0;i<7;i++){
      const x = -2.75 + i*0.92;
      cZ(0.31, zc-0.25, zc+0.25, pm, x, 0.43, T, 14);
      cZ(0.12, zc-0.27*s-0.0, zc+0.27*s, dark, x, 0.43, T, 8);
    }
    cZ(0.31, zc-0.26, zc+0.26, dark, -3.58, 0.56, T, 10);
    cZ(0.27, zc-0.25, zc+0.25, pm, 3.5, 0.5, T, 12);
    cZ(0.1, s*1.45, s*1.8, dark, 3.5, 0.5, T, 8);
    for(let i=0;i<6;i++){ const x0 = -3.3 + i*1.17; bx(x0, x0+1.14, 0.46, 1.08, s*1.76, s*1.84, pm, T, 0.02); }
  }
}
function hull(T, pm){
  bx(-3.75,3.3,0.42,1.0,-1.13,1.13,pm,T);
  extrude([[3.1,0.42],[3.45,0.42],[3.98,1.0],[3.1,1.0]], 2.26, pm, 0, T, 0.02);
  extrude([[-3.85,1.0],[3.98,1.0],[3.98,1.1],[2.5,1.45],[-3.85,1.45]], 3.5, pm, 0, T, 0.03);
  bx(-3.93,-3.84,0.62,1.38,-1.1,1.1,dark,T,0.02);                     // rear grille
  for(let k=0;k<4;k++) bx(-3.97,-3.9,0.7+k*0.17,0.75+k*0.17,-1.04,1.04,steel,T,0.01);
  for(const s of [-1,1]){
    bx(-3.9,-3.82,1.18,1.32,s*1.42,s*1.62,mats.red,T,0.01);           // tail lights
    bx(-3.96,-3.8,0.48,0.62,s*0.78,s*0.95,dark,T,0.01);               // tow hooks
    bx(3.6,3.84,1.1,1.24,s*1.3,s*1.48,lamp,T,0.01);                   // head lights
    bx(3.8,3.9,1.02,1.3,s*1.25,s*1.53,dark,T,0.01);                   // light guard
    bx(3.6,3.85,0.5,0.62,s*0.65,s*0.85,dark,T,0.01);                  // front tow eyes
    cY(0.1,1.43,1.49,dark,-3.4,s*1.38,T,8);                           // fuel caps
    cX(0.035,-3.7,-1.6,dark,1.485,s*1.58,T,5);                        // tow cables
    bx(-3.88,-3.8,0.5,1.0,s*1.15,s*1.76,mats.rubber,T,0.01);          // mud flaps
    segXY(2.55,1.455,3.85,1.148,0.03,s*1.56,0.28,dark,T);            // front anti-slip plates
  }
  for(let i=0;i<3;i++) bx(-3.82,-3.4,1.44,1.48,-1.45+i*1.0,-0.65+i*1.0,dark,T,0.01); // deck louvres
  cY(0.32,1.42,1.51,pm,2.3,0,T,12);                                    // driver hatch
  for(const z of [-0.3,0,0.3]) bx(2.6,2.72,1.36,1.5,z-0.09,z+0.09,glass,T,0.01);
}
function turret(T, pm){
  cY(1.02,-0.06,0.06,dark,0,0,T,16);
  const bot = [[1.35,-0.95],[1.35,0.95],[0.2,1.75],[-2.6,1.75],[-3.05,1.3],[-3.05,-1.3],[-2.6,-1.75],[0.2,-1.75]];
  const top = [[0.98,-0.86],[0.98,0.86],[0.12,1.62],[-2.52,1.62],[-2.92,1.2],[-2.92,-1.2],[-2.52,-1.62],[0.12,-1.62]];
  frustum(bot, top, 0.02, 0.85, pm, T);
  bx(1.25,1.62,0.22,0.66,-0.42,0.42,pm,T,0.03);                       // mantlet
  cX(0.095,1.55,3.2,pm,0.44,0,T,10);
  cX(0.13,3.2,3.8,pm,0.44,0,T,12);                                     // bore evacuator
  cX(0.085,3.8,6.55,pm,0.44,0,T,10);
  bx(6.3,6.48,0.51,0.6,-0.04,0.04,dark,T,0.01);                         // muzzle reference
  bx(1.58,1.7,0.33,0.43,0.24,0.34,dark,T,0.01);                         // coax port
  bx(0.2,0.92,0.8,1.2,0.45,1.05,pm,T,0.03);                            // gunner's sight
  bx(0.9,0.95,0.92,1.14,0.55,0.95,glass,T,0.01);
  cY(0.44,0.8,1.04,pm,-0.95,0.78,T,12);                                // commander cupola
  cY(0.37,1.04,1.1,pm,-0.95,0.78,T,12);
  for(let i=0;i<6;i++){ const a = i/6*PI*2+0.3; const x = -0.95+Math.cos(a)*0.43, z = 0.78+Math.sin(a)*0.43; bx(x-0.05,x+0.05,0.9,0.99,z-0.05,z+0.05,glass,T,0.01); }
  cY(0.04,1.08,1.26,steel,-0.7,0.78,T,6);                              // .50 cal
  bx(-0.95,-0.45,1.23,1.37,0.71,0.85,dark,T,0.02);
  cX(0.03,-0.45,0.55,dark,1.3,0.78,T,6);
  bx(-0.85,-0.65,1.16,1.3,0.85,1.0,mats.olive,T,0.02);
  cY(0.4,0.8,0.92,pm,-1.0,-0.82,T,12);                                 // loader hatch + M240
  cY(0.035,0.9,1.2,steel,-0.55,-0.82,T,6);
  bx(-0.8,-0.4,1.18,1.3,-0.88,-0.76,dark,T,0.02);
  cX(0.025,-0.4,0.35,dark,1.24,-0.82,T,6);
  cY(0.2,0.8,1.21,pm,-0.12,-0.42,T,10);                                // CITV
  bx(-0.31,0.07,1.2,1.42,-0.6,-0.24,pm,T,0.03);
  bx(0.05,0.09,1.25,1.38,-0.55,-0.29,glass,T,0.01);
  cY(0.025,0.84,1.6,steel,-2.55,0,T,6);                                // wind sensor
  bx(-2.62,-2.48,1.58,1.66,-0.12,0.12,dark,T,0.01);
  for(const s of [-1,1]){
    cY(0.08,0.83,1.0,dark,-2.45,s*1.15,T,8);                           // antennas
    cY(0.012,1.0,3.3,dark,-2.45,s*1.15,T,4,0.022);
    bx(-0.15,0.45,0.5,0.78,s*1.62,s*1.92,pm,T,0.02);                   // smoke launchers
    for(let k=0;k<3;k++) rod([0.0+k*0.18,0.72,s*1.8],[0.1+k*0.18,0.92,s*1.98],0.05,dark,T,6);
    bx(-2.8,-1.9,0.12,0.68,s*1.66,s*1.98,pm,T,0.03);                   // stowage boxes
    bx(-2.76,-1.94,0.68,0.72,s*1.68,s*1.96,pm,T,0.01);
    const st = add(box(1.8,0.17,0.03,0.01), team, -0.85, 0.5, s*1.685, T); st.rotation.x = -s*0.153; // team stripe
    bx(-3.62,-2.98,0.2,0.72,s*1.32,s*1.38,steel,T,0.01);               // bustle rack sides
  }
  bx(-3.62,-2.98,0.16,0.2,-1.38,1.38,steel,T,0.01);                    // bustle rack
  bx(-3.62,-3.56,0.66,0.72,-1.38,1.38,steel,T,0.01);
  bx(-3.62,-3.56,0.4,0.45,-1.38,1.38,steel,T,0.01);
  for(const z of [-0.7,0,0.7]) bx(-3.62,-3.56,0.2,0.72,z-0.03,z+0.03,steel,T,0.01);
  bx(-3.5,-3.0,0.2,0.6,-1.25,-0.1,mats.canvas,T,0.06);
  bx(-3.5,-3.0,0.2,0.52,0.05,1.2,mats.canvas,T,0.06);
}
function tank(par, x, y, z, rot, pm, opt={}){
  const g = group(x, y, z, par); g.rotation.y = rot;
  if(!opt.bare) runningGear(g, pm);
  hull(g, pm);
  if(!opt.noTurret){ const t = group(-0.3, 1.45, 0, g); turret(t, pm); }
  return g;
}

// =====================================================================
// LOT
// =====================================================================
bx(-25,25,0,G,-18,18,P.slab,R,0.05);
bx(15.8,24.75,G-0.01,G+0.03,-12.0,4.2,P.asph,R,0);                   // visitor parking + aisle
bx(12.4,24.75,G-0.01,G+0.03,12.4,17.6,P.asph,R,0);                   // staff parking
bx(20.4,24.75,G-0.01,G+0.03,4.2,12.4,P.asph,R,0);                    // gate drive
const A = G+0.03;
// parking stall lines and wheel stops
for(const z of [-10.8,-8.1,-5.4,-2.7]) bx(18.6,24.1,A-0.005,A+0.01,z-0.06,z+0.06,P.white,R,0);
for(const z of [-9.45,-6.75,-4.05]) bx(23.55,23.75,A,A+0.14,z-0.8,z+0.8,P.conc2,R,0.02);
for(const x of [13.0,15.7,18.4,21.1,23.8]) bx(x-0.06,x+0.06,A-0.005,A+0.01,12.8,17.4,P.white,R,0);
for(let i=0;i<5;i++){ const z = -2.0+i*0.5; bx(18.6,20.8,A-0.005,A+0.01,z,z+0.25,P.white,R,0); }   // hatched no-park strip
// apron safety lines (yellow): tank bays, lane, crane zone
const line = (x0,x1,z0,z1) => bx(x0,x1,G-0.005,G+0.012,z0,z1,P.yellow,R,0);
for(const [x0,x1,z0,z1] of [[-1.8,7.8,1.2,6.4],[-13.6,-4.2,1.1,6.3]]){
  line(x0,x1,z0,z0+0.16); line(x0,x1,z1-0.16,z1); line(x0,x0+0.16,z0,z1); line(x1-0.16,x1,z0,z1);
}
line(-3.2,20.4,6.84,7.0); line(-3.2,20.4,11.0,11.16);
line(9.3,13.9,-15.6,-15.44); line(9.3,13.9,-5.56,-5.4); line(9.3,9.46,-15.6,-5.4); line(13.74,13.9,-15.6,-5.4);
for(let i=0;i<5;i++){ const z = -14.4+i*2.0; line(9.5,13.7,z,z+0.35); }
// walkway along the hall front
line(7.6,10.2,-2.4,-2.24); line(7.6,7.76,-17.4,-2.24);

// =====================================================================
// RAIL SPUR (along Z at the rear, x = -22.8)
// =====================================================================
const RX = -22.8, RT = G+0.62;
extrude([[-24.45,G],[-21.15,G],[-21.55,G+0.3],[-24.05,G+0.3]], 35.6, P.ballast, 0.2, R, 0);
for(let z=-17.5; z<=17.7; z+=0.68) bx(RX-1.3,RX+1.3,G+0.28,G+0.45,z-0.11,z+0.11,P.tie,R,0.01);
for(const s of [-1,1]){
  bx(RX+s*0.72-0.04,RX+s*0.72+0.04,G+0.45,RT,-17.6,18,P.rail,R,0);
  bx(RX+s*0.72-0.08,RX+s*0.72+0.08,G+0.45,G+0.49,-17.6,18,P.rail,R,0);
}
// buffer stop
bx(RX-1.0,RX+1.0,RT,RT+0.25,-17.6,-17.2,P.crane,R,0.02);
for(const s of [-1,1]){
  bx(RX+s*0.72-0.1,RX+s*0.72+0.1,RT,RT+1.15,-17.55,-17.3,P.trim,R,0.02);
  rod([RX+s*0.72,RT+0.05,-17.0+0.0],[RX+s*0.72,RT+1.05,-17.45],0.07,P.trim);
  bx(RX+s*0.55-0.2,RX+s*0.55+0.2,RT+0.6,RT+1.0,-17.25,-17.05,mats.red,R,0.02);
}
bx(RX-1.0,RX+1.0,RT+0.6,RT+1.0,-17.45,-17.25,P.white,R,0.02);
bx(RX+0.72-0.06,RX+0.72+0.06,G+0.3,RT,-17.1,-16.9,P.trim,R,0.01);

function flatcar(par, x, y, z, rot, len){
  const g = group(x, y, z, par); g.rotation.y = rot; const h = len/2;
  for(const tx of [-h+2.0, h-2.0]){
    for(const ax of [-0.9,0.9]){
      for(const s of [-1,1]) cZ(0.42, s*0.72-0.07, s*0.72+0.07, dark, tx+ax, 0.42, g, 12);
      cZ(0.08, -0.9, 0.9, steel, tx+ax, 0.42, g, 6);
    }
    for(const s of [-1,1]){
      bx(tx-1.35, tx+1.35, 0.25, 0.72, s*0.86, s*0.98, P.trim, g, 0.03);
      bx(tx-0.3, tx+0.3, 0.3, 0.6, s*0.84, s*1.02, steel, g, 0.02);
    }
    bx(tx-0.3, tx+0.3, 0.6, 0.86, -1.05, 1.05, P.trim, g, 0.03);
  }
  bx(-h+0.3, h-0.3, 0.78, 1.0, -0.45, 0.45, P.trim, g, 0.03);
  bx(-h, h, 1.0, 1.24, -1.5, 1.5, P.freight, g, 0.03);
  for(const s of [-1,1]){
    bx(-h, h, 0.86, 1.24, s*1.44, s*1.56, P.freight, g, 0.02);
    for(let i=0;i<8;i++){ const px = -h+0.8+i*(len-1.6)/7; bx(px-0.12, px+0.12, 0.92, 1.18, s*1.55, s*1.64, P.trim, g, 0.01); }
    bx(s*h-0.12*s, s*h+0.12*s, 0.82, 1.24, -1.5, 1.5, P.freight, g, 0.02);
    bx(s*(h+0.0), s*(h+0.45), 0.72, 0.95, -0.15, 0.15, steel, g, 0.02);
    bx(s*(h+0.4), s*(h+0.62), 0.66, 1.0, -0.22, 0.22, dark, g, 0.02);
  }
  cY(0.03, 1.24, 2.0, steel, h-0.3, 1.2, g, 6);
  const bw = add(new THREE.TorusGeometry(0.24, 0.03, 4, 12), dark, h-0.3, 2.0, 1.2, g); bw.rotation.x = PI/2;
  return g;
}
const carA = flatcar(R, RX, RT, -9.6, -PI/2, 12.6);
const carB = flatcar(R, RX, RT, 4.3, -PI/2, 13.2);
// load: tank on car B (heading +Z), crates on car A
const tB = tank(carB, 0, 1.24, 0, 0, P.green);
for(const s of [-1,1]) for(const e of [-1,1]) rod([e*3.0, 1.26, s*1.48], [e*2.4, 1.55, s*1.12], 0.025, steel, carB, 4);
for(const [cx, w] of [[-3.2, 2.6], [0.4, 2.2], [3.6, 2.4]]){
  bx(cx-w/2, cx+w/2, 1.24, 2.5, -1.25, 1.25, P.wood, carA, 0.05);
  bx(cx-w/2-0.03, cx+w/2+0.03, 1.6, 1.7, -1.28, 1.28, P.trim, carA, 0.01);
  bx(cx-w/2-0.03, cx+w/2+0.03, 2.1, 2.2, -1.28, 1.28, P.trim, carA, 0.01);
}

// =====================================================================
// ASSEMBLY HALL
// =====================================================================
const HX0 = -21, HX1 = 7, HZ0 = -17, HZ1 = -3, EH = 13, RH = 16.5, ZC = -10;
const pil = [-21,-14,-7,0,7];
function sideWall(s){
  const zf = s > 0 ? HZ1 : HZ0, zi = zf - s*0.3, o = (d) => zf + s*d;
  bx(HX0,HX1,G,EH,zi,zf,P.wall);
  bx(HX0-0.06,HX1+0.06,G,G+1.3,zi,o(0.08),P.base,R,0.03);
  for(const x of pil) bx(x-0.3,x+0.3,G,EH,zf,o(0.28),P.col,R,0.03);
  const doors = s > 0 ? [[-2.8,2.8],[3.7,5.3]] : [];
  for(let x=-20.45; x<6.6; x+=0.75){
    if(pil.some(p => Math.abs(x-p) < 0.55) || doors.some(d => x > d[0]-0.1 && x < d[1]+0.1)) continue;
    bx(x-0.05,x+0.05,G+1.3,9.2,zf,o(0.06),P.rib,R,0.01);
  }
  for(let b=0;b<4;b++){
    const x0 = -21+7*b+0.6, x1 = -21+7*(b+1)-0.6;
    bx(x0,x1,9.4,11.2,zf-s*0.02,o(0.05),glass,R,0.01);
    bx(x0-0.1,x1+0.1,9.25,9.4,zf,o(0.14),P.trim,R,0.01);
    bx(x0-0.1,x1+0.1,11.2,11.32,zf,o(0.1),P.trim,R,0.01);
    for(let k=1;k<5;k++){ const xm = x0+k*(x1-x0)/5; bx(xm-0.05,xm+0.05,9.4,11.2,zf,o(0.09),P.trim,R,0.01); }
    bx(x0-0.2,x1+0.2,11.7,12.4,zf,o(0.1),team,R,0.02);                // team fascia band
  }
  bx(HX0-0.4,HX1+0.4,12.45,12.78,o(0.3),o(0.62),P.trim,R,0.02);       // gutter
  for(const x of [-17.5,-10.5,-3.4,3.4]){
    if(s < 0 && Math.abs(x+10.5) < 0.1) continue;
    cY(0.09,G+0.05,12.55,P.trim,x,o(0.45),R,8);
    for(const y of [4,8,11.5]) bx(x-0.05,x+0.05,y-0.04,y+0.04,zf,o(0.45),P.trim,R,0.01);
    bx(x-0.12,x+0.12,G,G+0.3,o(0.35),o(0.7),P.trim,R,0.02);
  }
  for(const x of [-14,-7,0]){ bx(x-0.2,x+0.2,6.0,6.35,o(0.28),o(0.52),P.trim,R,0.02); bx(x-0.15,x+0.15,5.96,6.0,o(0.3),o(0.5),lamp,R,0); }
  // personnel doors with canopies
  const pd = s > 0 ? [4.5] : [];
  for(const x of pd){
    bx(x-0.55,x+0.55,G,G+2.3,zf-s*0.05,o(0.06),P.door,R,0.02);
    bx(x-0.65,x+0.65,G+2.3,G+2.42,zf,o(0.1),P.trim,R,0.01);
    bx(x-0.8,x+0.8,G+2.6,G+2.72,zf,o(1.1),P.trim,R,0.02);
    bx(x+0.3,x+0.4,G+1.0,G+1.1,zf,o(0.1),steel,R,0.01);
    bx(x-0.9,x+0.9,G,G+0.15,zf,o(1.2),P.conc2,R,0.02);
    bx(x-0.12,x+0.12,G+2.85,G+3.1,zf,o(0.2),lamp,R,0.02);
  }
}
sideWall(1); sideWall(-1);
// roll-up door on +Z side
bx(-2.5,2.5,G,G+6.2,HZ1-0.05,HZ1+0.04,P.roll,R,0.02);
for(let k=1;k<10;k++) bx(-2.5,2.5,G+k*0.6,G+k*0.6+0.05,HZ1,HZ1+0.06,P.rib,R,0);
for(const x of [-2.65,2.65]) bx(x-0.15,x+0.15,G,G+6.6,HZ1,HZ1+0.14,P.trim,R,0.02);
bx(-2.85,2.85,G+6.2,G+6.85,HZ1,HZ1+0.45,P.trim,R,0.03);
for(const x of [-3.05,3.05]){ cY(0.12,G,G+1.1,P.yellow,x,HZ1+0.5,R,10); cY(0.13,G+1.1,G+1.18,P.yellow,x,HZ1+0.5,R,10); }

// rear gable (x = -21) with rail door
prismX([[HZ0,G],[HZ1,G],[HZ1,EH],[ZC,RH],[HZ0,EH]], HX0, HX0+0.3, P.wall);
bx(HX0-0.08,HX0+0.3,G,G+1.3,HZ0,HZ1,P.base,R,0.03);
const gTop = (z) => EH + 0.5*(7-Math.abs(z-ZC)) - 0.3;
for(let z=-16.5; z<-3.3; z+=0.75){
  const top = (z > -11.4 && z < -8.6) ? 13.3 : gTop(z);
  if(z > -13 && z < -7) bx(HX0-0.06,HX0,G+7.3,top,z-0.05,z+0.05,P.rib,R,0.01);
  else bx(HX0-0.06,HX0,G+1.3,top,z-0.05,z+0.05,P.rib,R,0.01);
}
bx(HX0-0.05,HX0+0.05,G,G+6.5,-12.5,-7.5,P.roll,R,0.02);
for(let k=1;k<11;k++) bx(HX0-0.06,HX0,G+k*0.6,G+k*0.6+0.05,-12.5,-7.5,P.rib,R,0);
for(const z of [-12.65,-7.35]) bx(HX0-0.14,HX0,G,G+6.9,z-0.15,z+0.15,P.trim,R,0.02);
bx(HX0-0.45,HX0,G+6.5,G+7.15,-12.85,-7.15,P.trim,R,0.03);
bx(HX0-0.1,HX0,13.4,15.0,-11.2,-8.8,P.trim,R,0.02);
for(let k=0;k<5;k++) bx(HX0-0.16,HX0-0.08,13.55+k*0.28,13.65+k*0.28,-11.1,-8.9,P.steelL,R,0);
bx(HX0-0.4,HX0,7.6,7.95,-11.0,-9.0,lamp,R,0.02);

// front gable (x = 7) with the big sliding doors
bx(HX1-0.3,HX1,G,G+10.6,HZ0,-15,P.wall);
bx(HX1-0.3,HX1,G,G+10.6,-5,HZ1,P.wall);
prismX([[HZ0,G+10.6],[HZ1,G+10.6],[HZ1,EH],[ZC,RH],[HZ0,EH]], HX1-0.3, HX1, P.wall);
for(const [z0,z1] of [[HZ0,-15],[-5,HZ1]]) bx(HX1-0.3,HX1+0.08,G,G+1.3,z0,z1,P.base,R,0.03);
for(let z=-16.5; z<-3.3; z+=0.75){
  const top = (z > -12.8 && z < -7.2) ? 13.1 : gTop(z);
  bx(HX1,HX1+0.06,G+11.05,top,z-0.05,z+0.05,P.rib,R,0.01);
  if(z < -15.2 || z > -4.8) bx(HX1,HX1+0.06,G+1.3,G+10.5,z-0.05,z+0.05,P.rib,R,0.01);
}
bx(HX1,HX1+0.5,G+10.6,G+11.0,HZ0-0.2,HZ1+0.2,P.trim,R,0.03);            // door track
bx(HX1,HX1+0.5,G-0.005,G+0.04,HZ0,HZ1,steel,R,0);
const leaves = [[HX1+0.05,-16.4,-13.8],[HX1+0.25,-14.9,-12.3],[HX1+0.25,-7.7,-5.1],[HX1+0.05,-6.2,-3.6]];
for(const [xl,z0,z1] of leaves){
  const xo = xl+0.16;
  bx(xl,xo,G+0.03,G+10.58,z0,z1,P.door,R,0.03);
  for(let k=0;k<6;k++){ const y = G+0.9+k*1.75; bx(xo-0.02,xo+0.05,y,y+0.12,z0+0.06,z1-0.06,P.trim,R,0.01); }
  for(const zz of [z0+0.06,z1-0.18]) bx(xo-0.02,xo+0.05,G+0.03,G+10.58,zz,zz+0.12,P.trim,R,0.01);
  bx(xo-0.01,xo+0.04,G+7.6,G+8.4,z0+0.3,z1-0.3,glass,R,0.01);
}
// sign blank + team strip on the front gable
bx(HX1,HX1+0.12,13.2,14.8,-12.6,-7.4,P.white,R,0.03);
bx(HX1+0.1,HX1+0.17,13.35,13.65,-12.4,-7.6,team,R,0.01);
bx(HX1+0.1,HX1+0.17,14.35,14.6,-12.4,-7.6,team,R,0.01);
for(const z of [-16.2,-3.8]){ bx(HX1,HX1+0.25,7.0,7.35,z-0.2,z+0.2,P.trim,R,0.02); bx(HX1+0.05,HX1+0.2,6.96,7.0,z-0.15,z+0.15,lamp,R,0); }

// roof
const ry = (z) => RH+0.22-0.5*Math.abs(z-ZC);
prismX([[ZC,RH],[-2.5,RH-3.75],[-2.5,RH-3.53],[ZC,RH+0.22]], HX0-0.4, HX1+0.4, P.roof);
prismX([[ZC,RH],[ZC,RH+0.22],[-17.5,RH-3.53],[-17.5,RH-3.75]], HX0-0.4, HX1+0.4, P.roof);
for(const x0 of [HX0-0.4, 5.0]) bx(x0, x0===5.0 ? HX1+0.4 : -19.0, RH+0.08, RH+0.36, ZC-0.3, ZC+0.3, P.roofRib, R, 0.03);
const ALPHA = Math.atan(0.5);
for(let x=-20.65; x<7; x+=0.9){
  for(const s of [-1,1]){
    const za = ZC + s*2.0, zb = s > 0 ? -2.55 : -17.45, zm = (za+zb)/2, L = Math.abs(zb-za)/Math.cos(ALPHA);
    const r = add(box(0.07,0.07,L,0.01), P.roofRib, x, ry(zm)+0.02, zm); r.rotation.x = s*ALPHA;
  }
}
for(const x of [-14.8,-7.6,-0.4]) for(const z of [-5.4,-14.6]){
  const y = ry(z);
  bx(x-0.5,x+0.5,y-0.35,y+0.25,z-0.5,z+0.5,P.trim,R,0.03);
  cY(0.36,y+0.25,y+0.62,P.roofRib,x,z,R,10,0.6);
}
// monitor (raised clerestory) on the ridge
bx(-19,5,15.2,17.6,-12,-8,P.wall,R,0.03);
prismX([[-12.4,17.55],[-7.6,17.55],[-7.6,17.75],[ZC,18.4],[-12.4,17.75]], -19.3, 5.3, P.roof);
for(const s of [-1,1]){
  const zf = s > 0 ? -8 : -12, o = (d) => zf + s*d;
  bx(-18.5,4.5,16.0,16.95,zf-s*0.02,o(0.05),glass,R,0.01);
  bx(-18.6,4.6,15.88,16.0,zf,o(0.12),P.trim,R,0.01);
  for(let x=-16.5; x<4.5; x+=2) bx(x-0.05,x+0.05,16.0,16.95,zf,o(0.08),P.trim,R,0.01);
  for(const [x0,x1] of [[-18.6,-12.9],[-12.5,-6.7],[-6.3,-0.5],[-0.1,4.6]]) bx(x0,x1,17.1,17.5,zf,o(0.1),team,R,0.02);
}
{ const BETA = Math.atan(0.65/2.4), Lm = 2.4/Math.cos(BETA);
  for(let x=-18.8; x<5.1; x+=0.9) for(const s of [-1,1]){ const r = add(box(0.06,0.06,Lm,0.01), P.roofRib, x, 18.1, ZC+s*1.2); r.rotation.x = s*BETA; } }
for(const x of [-16,-11,-6,-1,3]){
  bx(x-0.7,x+0.7,18.1,18.62,-10.5,-9.5,P.roofRib,R,0.03);
  bx(x-0.85,x+0.85,18.62,18.76,-10.7,-9.3,P.trim,R,0.02);
}

// crane runway (inside, through the gable) + outdoor gantry extension
for(const z of [-15,-5]){
  bx(-20.6,13.6,11.1,11.9,z-0.25,z+0.25,P.crane,R,0.03);
  const zw = z < -10 ? HZ0+0.3 : HZ1-0.3;
  for(const x of [-14,-7,0]) bx(x-0.25,x+0.25,10.5,11.1,Math.min(zw,z),Math.max(zw,z),P.col,R,0.02);
  for(const x of [10.0,13.2]){
    bx(x-0.25,x+0.25,G,11.1,z-0.25,z+0.25,P.col,R,0.03);
    bx(x-0.45,x+0.45,G,G+0.08,z-0.45,z+0.45,steel,R,0.01);
    for(const d of [-1,1]) rod([x,9.6,z],[x+d*1.2,11.1,z],0.07,P.col);
  }
  bx(10.0,13.2,6.4,6.7,z-0.12,z+0.12,P.col,R,0.02);
  rod([10.0,G+0.4,z],[13.2,6.4,z],0.06,P.col); rod([13.2,G+0.4,z],[10.0,6.4,z],0.06,P.col);
  bx(13.4,13.6,11.9,12.25,z-0.2,z+0.2,mats.red,R,0.01);
}
bx(12.95,13.45,11.9,12.35,-15.25,-4.75,P.col,R,0.03);
// crane bridge
for(const z of [-15,-5]) bx(10.3,12.9,11.9,12.45,z-0.35,z+0.35,P.craneD,R,0.03);
bx(10.9,11.25,11.95,12.9,-15.3,-4.7,P.crane,R,0.03);
bx(11.95,12.3,11.95,12.9,-15.3,-4.7,P.crane,R,0.03);
bx(10.2,10.9,12.2,12.27,-14.6,-5.4,steel,R,0);
for(let z=-14.4; z<-5; z+=1.6) cY(0.025,12.27,13.2,P.yellow,10.25,z,R,4);
bx(10.22,10.28,13.15,13.22,-14.5,-5.3,P.yellow,R,0);
const HZ = -10.6;                                         // hook line
bx(10.8,12.45,12.9,13.5,HZ-1.0,HZ+1.0,P.craneD,R,0.03);   // trolley
cZ(0.28,HZ-0.7,HZ+0.7,steel,11.62,13.75,R,12);
bx(10.95,11.45,13.5,13.95,HZ+0.3,HZ+0.95,P.trim,R,0.02);
for(const dz of [-0.15,0.15]) rod([11.6,12.95,HZ+dz],[11.6,6.95,HZ+dz],0.025,dark,R,4);
bx(11.3,11.9,6.3,7.05,HZ-0.35,HZ+0.35,P.crane,R,0.03);
cY(0.06,5.88,6.35,steel,11.6,HZ,R,6);
bx(10.6,11.6,10.3,11.96,-6.6,-5.6,P.craneD,R,0.04);                  // operator cab
bx(11.6,11.64,10.85,11.6,-6.5,-5.7,glass,R,0.01);
for(const z of [-6.64,-5.56]) bx(10.7,11.5,10.85,11.6,z-0.02,z+0.02,glass,R,0.01);
for(const z of [-13.0,-8.0]) { bx(10.88,11.28,11.75,11.96,z-0.2,z+0.2,P.trim,R,0.02); bx(10.93,11.23,11.72,11.75,z-0.15,z+0.15,lamp,R,0); }
bx(11.46,11.74,5.65,5.92,-12.6,-8.6,P.crane,R,0.02);     // spreader beam
// pendant control
rod([12.1,11.95,-7.0],[12.1,6.0,-7.0],0.015,dark,R,4); bx(12.02,12.18,5.6,6.0,-7.08,-6.92,P.yellow,R,0.01);
// turret on the hook (gun toward +Z)
const TZ = -10.5, TY = 4.0;
const tH = group(11.6, TY, TZ); tH.rotation.y = -PI/2; turret(tH, P.tan);
for(const [lx,lz,sx] of [[-2.4,1.2,-12.5],[-2.4,-1.2,-12.5],[0.6,1.0,-8.75],[0.6,-1.0,-8.75]]){
  const wx = 11.6 - lz, wz = TZ + lx;
  bx(wx-0.06,wx+0.06,TY+0.84,TY+0.96,wz-0.06,wz+0.06,steel,R,0.01);
  rod([11.6,5.7,sx],[wx,TY+0.93,wz],0.02,dark,R,4);
}
// turret stand under the crane
bx(10.2,13.0,G,G+0.22,TZ-1.5,TZ+1.5,P.crane,R,0.03);
for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]) bx(11.6+dx*0.75-0.1,11.6+dx*0.75+0.1,G+0.22,G+1.2,TZ+dz*0.75-0.1,TZ+dz*0.75+0.1,P.crane,R,0.02);
{ const ring = add(new THREE.TorusGeometry(1.06, 0.08, 6, 20), P.crane, 11.6, G+1.22, TZ); ring.rotation.x = PI/2; }

// inside: hull on build stands + indoor crane bridge
const hullIn = tank(R, 2.0, G+0.6, -10, 0, P.green, {bare:true, noTurret:true});
for(const [lx,lz] of [[-2.6,-0.8],[-2.6,0.8],[2.4,-0.8],[2.4,0.8]]) bx(2.0+lx-0.3,2.0+lx+0.3,G,G+1.03,-10+lz-0.3,-10+lz+0.3,P.crane,R,0.03);
cY(1.0,G+2.05,G+2.15,dark,1.7,-10,R,16);
bx(-4.6,-4.2,11.95,12.8,-15.3,-4.7,P.crane,R,0.03);
bx(-3.7,-3.3,11.95,12.8,-15.3,-4.7,P.crane,R,0.03);
for(const z of [-15,-5]) bx(-5.0,-2.9,11.9,12.4,z-0.35,z+0.35,P.craneD,R,0.03);
// work platform beside the hull
bx(-1.0,5.0,G,G+2.2,-13.4,-12.6,P.steelL,R,0.03);
bx(-1.0,5.0,G+2.2,G+3.2,-12.66,-12.6,P.yellow,R,0.0);

// =====================================================================
// BOILER HOUSE + SMOKESTACKS (on +Z side of the hall, rear)
// =====================================================================
bx(-20.4,-14.6,G,G+6.2,-3.0,1.6,P.brick,R,0.04);
bx(-20.5,-14.5,G+6.2,G+6.45,-3.0,1.7,P.precast,R,0.03);
bx(-20.45,-14.55,G,G+0.6,-3.0,1.65,P.precast,R,0.02);
for(const x of [-19.4,-17.5,-15.6]){ bx(x-0.5,x+0.5,G+3.4,G+4.8,1.58,1.66,glass,R,0.01); bx(x-0.6,x+0.6,G+3.28,G+3.4,1.6,1.74,P.precast,R,0.01); }
bx(-16.9,-15.7,G,G+2.4,1.58,1.66,P.door,R,0.02);
bx(-20.48,-20.4,G+3.0,G+4.4,-1.6,0.4,P.trim,R,0.01);
for(let k=0;k<5;k++) bx(-20.54,-20.45,G+3.1+k*0.27,G+3.2+k*0.27,-1.5,0.3,P.steelL,R,0);
// rooftop unit on boiler house
bx(-15.9,-14.9,G+6.45,G+7.3,-2.2,-0.6,P.steelL,R,0.04); cY(0.3,G+7.3,G+7.45,dark,-15.4,-1.4,R,10);
function stack(x, z, r, top){
  cY(r+0.25,G+6.45,G+7.2,P.precast,x,z,R,14);
  cY(r,G+7.2,top,P.steelL,x,z,R,14,r*1.12);
  cY(r+0.06,top-2.2,top-1.45,team,x,z,R,14);           // team bands
  cY(r+0.06,top-3.4,top-3.0,team,x,z,R,14);
  cY(r+0.08,top-0.35,top,dark,x,z,R,14);
  const py = top-5.5;
  cY(r+0.75,py,py+0.1,steel,x,z,R,16);
  for(let i=0;i<8;i++){ const a = i/8*PI*2; cY(0.03,py+0.1,py+1.1,steel,x+Math.cos(a)*(r+0.7),z+Math.sin(a)*(r+0.7),R,4); }
  { const t = add(new THREE.TorusGeometry(r+0.7, 0.035, 4, 18), steel, x, py+1.1, z); t.rotation.x = PI/2; }
  const lx = x + r + 0.02;
  for(const dz of [-0.22,0.22]) bx(lx,lx+0.06,G+7.2,top-0.4,z+dz-0.03,z+dz+0.03,steel,R,0);
  for(let y=G+7.8; y<top-0.5; y+=0.9) cZ(0.02,z-0.22,z+0.22,steel,lx+0.03,y,R,4);
}
stack(-18.7, -0.6, 0.72, 23.5);
stack(-16.3, 0.4, 0.6, 20.5);
// pipe bridge from boiler house into the hall
for(const [y,r] of [[G+5.3,0.18],[G+5.75,0.14]]) cZ(r,-3.2,-0.4,P.steelL,-14.9-r,y,R,8);

// =====================================================================
// STOCK YARD: pallets of track, road wheels, sprockets; forklift; containers
// =====================================================================
function pallet(x, z){
  for(const dz of [-0.5,0,0.5]) bx(x-1.0,x+1.0,G,G+0.11,z+dz-0.07,z+dz+0.07,P.wood,R,0.01);
  bx(x-1.0,x+1.0,G+0.11,G+0.16,z-0.62,z+0.62,P.wood,R,0.01);
  return G+0.16;
}
function wheelsPallet(x, z){
  const y0 = pallet(x, z);
  for(const dx of [-0.48,0.48]) for(let k=0;k<4;k++){
    const y = y0+k*0.15; cY(0.31,y,y+0.14,P.tan,x+dx,z,R,12); cY(0.12,y+0.14,y+0.16,dark,x+dx,z,R,8);
  }
  bx(x-0.85,x+0.85,y0,y0+0.64,z-0.02,z+0.02,dark,R,0);
}
function trackPallet(x, z){
  let y = pallet(x, z);
  for(let L=0;L<3;L++){
    for(const dz of [-0.3,0.3]){
      bx(x-0.95,x+0.95,y,y+0.09,z+dz-0.27,z+dz+0.27,mats.track,R,0.01);
      for(let k=0;k<4;k++){ const xx = x-0.66+k*0.44; bx(xx-0.05,xx+0.05,y+0.09,y+0.17,z+dz-0.04,z+dz+0.04,steel,R,0); }
    }
    y += 0.17;
  }
}
function sprocketPallet(x, z){
  const y0 = pallet(x, z);
  for(const dx of [-0.48,0.48]){
    for(let k=0;k<2;k++){ const y = y0+k*0.2; const a = cY(0.36,y,y+0.18,dark,x+dx,z,R,10); const b = cY(0.36,y+0.02,y+0.16,dark,x+dx,z,R,10); b.rotation.y = PI/10; }
    cY(0.14,y0+0.4,y0+0.46,steel,x+dx,z,R,8);
  }
}
function crate(x, z, w, d, h){
  bx(x-w/2,x+w/2,G,G+h,z-d/2,z+d/2,P.wood,R,0.04);
  for(const yy of [0.2,h-0.3]) bx(x-w/2-0.02,x+w/2+0.02,G+yy,G+yy+0.08,z-d/2-0.02,z+d/2+0.02,P.trim,R,0.01);
  bx(x-w/2-0.01,x+w/2+0.01,G+h*0.45,G+h*0.6,z+d/2,z+d/2+0.02,P.white,R,0);
}
wheelsPallet(-12.6,-1.5); trackPallet(-10.4,-1.5); wheelsPallet(-8.2,-1.5); sprocketPallet(-6.0,-1.5); trackPallet(-3.8,-1.5);
trackPallet(-13.2,8.4); wheelsPallet(-11.0,8.4); sprocketPallet(-5.0,8.4);
crate(-13.4,10.4,1.8,1.2,1.2); crate(-11.2,10.4,1.8,1.2,1.0);
// forklift carrying a pallet of track (facing -X)
function forklift(fx, fz, rot, load){
  const F = group(fx, G, fz); F.rotation.y = rot;
  const fy = P.yellow;
  for(const [x,z,r] of [[0.55,-0.55,0.32],[0.55,0.55,0.32],[-0.75,-0.52,0.26],[-0.75,0.52,0.26]]) cZ(r,z-0.13*Math.sign(z)-0.0,z+0.13*Math.sign(z),dark,x,r,F,10);
  bx(-1.15,0.95,0.3,1.05,-0.55,0.55,fy,F,0.06);
  bx(-1.25,-0.6,0.35,1.35,-0.58,0.58,P.trim,F,0.06);
  bx(-0.6,0.2,1.05,1.3,-0.3,0.3,dark,F,0.04);
  for(const [x,z] of [[-0.85,-0.5],[-0.85,0.5],[0.65,-0.5],[0.65,0.5]]) cY(0.035,1.05,2.2,dark,x,z,F,6);
  bx(-0.95,0.75,2.2,2.28,-0.58,0.58,dark,F,0.02);
  for(const z of [-0.35,0.35]) bx(0.95,1.08,0.25,2.6,z-0.06,z+0.06,P.trim,F,0.02);
  bx(0.95,1.1,2.45,2.55,-0.42,0.42,P.trim,F,0.01);
  bx(1.06,1.16,0.3,1.0,-0.5,0.5,P.trim,F,0.02);
  for(const z of [-0.3,0.3]) bx(1.1,2.3,0.3,0.36,z-0.06,z+0.06,steel,F,0.01);
  if(load){ bx(1.15,2.25,0.36,0.48,-0.6,0.6,P.wood,F,0.01);
    for(const dz of [-0.3,0.3]) bx(1.2,2.2,0.48,0.57,dz-0.25,dz+0.25,mats.track,F,0.01); }
  bx(-1.15,-1.05,1.0,1.2,-0.3,-0.1,mats.red,F,0.01);
  cY(0.15,1.3,1.42,P.trim,-0.2,0,F,8); bx(-0.3,-0.1,2.28,2.4,-0.1,0.1,P.yellow,F,0.01);
}
forklift(-7.4, 8.6, PI, true);
forklift(-1.4, 12.4, PI*0.92, false);
// shipping containers near the rail
function container(x, y, z, len, col){
  bx(x-len/2,x+len/2,y,y+2.59,z-1.22,z+1.22,col,R,0.04);
  for(const s of [-1,1]) for(let i=1;i<9;i++){ const xx = x-len/2+i*len/9; bx(xx-0.05,xx+0.05,y+0.15,y+2.45,z+s*1.22-0.02,z+s*1.22+s*0.05,col,R,0.01); }
  bx(x+len/2,x+len/2+0.05,y+0.1,y+2.5,z-1.15,z+1.15,P.trim,R,0.01);
  for(const dz of [-0.4,0.4]) bx(x+len/2+0.04,x+len/2+0.08,y+0.2,y+2.4,z+dz-0.03,z+dz+0.03,steel,R,0);
}
container(-17.2, G, 15.8, 6.06, P.green);
container(-17.2, G+2.59, 15.8, 6.06, paint(0x6b7b8a));
container(-10.8, G, 16.2, 6.06, paint(0x8a5a3a));
// dumpster
bx(-14.2,-12.4,G+0.15,G+1.3,2.1,3.2,paint(0x2f5a3a),R,0.04);
bx(-14.25,-12.35,G+1.3,G+1.38,2.05,3.25,dark,R,0.02);
for(const x of [-14.0,-12.6]) for(const z of [2.2,3.1]) cY(0.07,G,G+0.15,dark,x,z,R,6);

// =====================================================================
// FINISHED TANKS ON THE APRON
// =====================================================================
tank(R, 3.2, G, 3.8, 0.06, P.tan);
tank(R, -8.8, G, 3.7, -0.05, P.green);

// =====================================================================
// HEAVY EQUIPMENT TRANSPORTER (tractor + trailer + tank)
// =====================================================================
{
  const T = group(15.3, G, 9.0), tp = P.tan;
  for(const x of [3.4,1.9,-2.4,-3.8]) for(const s of [-1,1]){
    cZ(0.6,s*1.05-0.22,s*1.05+0.22,mats.rubber,x,0.6,T,14);
    cZ(0.25,s*1.05-0.24*s,s*1.05+0.25*s,steel,x,0.6,T,8);
  }
  for(const s of [-1,1]) bx(-4.6,4.3,0.75,1.05,s*0.32,s*0.58,dark,T,0.02);
  for(const x of [3.4,1.9,-2.4,-3.8]) bx(x-0.12,x+0.12,0.5,0.8,-0.9,0.9,dark,T,0.02);
  bx(4.3,4.62,0.55,0.95,-1.25,1.25,dark,T,0.03);
  bx(2.6,4.4,1.05,2.25,-1.0,1.0,tp,T,0.06);
  bx(4.38,4.45,1.2,2.1,-0.75,0.75,dark,T,0.01);
  for(let k=0;k<5;k++) bx(4.43,4.48,1.3+k*0.17,1.36+k*0.17,-0.7,0.7,steel,T,0);
  for(const s of [-1,1]){
    bx(4.35,4.5,1.55,1.8,s*0.82,s*1.0,lamp,T,0.01);
    bx(1.3,4.25,1.32,1.48,s*0.95,s*1.38,tp,T,0.03);           // front fenders
    bx(-4.5,-1.7,1.32,1.48,s*0.82,s*1.38,tp,T,0.03);          // rear fenders
    bx(0.55,0.95,0.55,0.95,s*1.1,s*1.3,steel,T,0.01);         // steps
    rod([2.55,2.7,s*1.25],[2.75,2.75,s*1.55],0.03,dark,T,4);  // mirrors
    bx(2.68,2.82,2.35,2.95,s*1.5,s*1.62,dark,T,0.02);
    cX(0.36,-1.6,0.9,steel,0.95,s*1.12,T,12);                 // fuel tanks
    bx(0.4,2.6,2.2,2.95,s*1.24,s*1.27,glass,T,0);             // side windows
  }
  bx(0.4,2.6,1.05,3.25,-1.25,1.25,tp,T,0.06);                 // cab
  bx(2.58,2.64,2.25,3.05,-1.1,1.1,glass,T,0.01);
  bx(0.9,2.0,3.25,3.5,-0.8,0.8,P.steelL,T,0.04);              // roof AC
  for(const s of [-1,1]) cY(0.1,3.25,3.45,P.yellow,1.4,s*1.0,T,8);
  cY(0.1,1.5,3.7,steel,0.25,1.05,T,8); cY(0.13,2.6,3.3,dark,0.25,1.05,T,8);  // exhaust
  cY(0.22,1.4,2.8,P.steelL,0.25,-1.05,T,10);                  // air cleaner
  bx(-1.25,0.4,1.05,2.4,-1.1,1.1,tp,T,0.05);                  // winch housing
  for(const z of [-0.5,0.5]) cZ(0.3,z-0.28,z+0.28,dark,-0.4,2.55,T,12);
  cY(0.75,1.05,1.3,dark,-3.0,0,T,16);                         // fifth wheel
  // trailer
  const Tr = group(12.3, G, 9.0);
  bx(-2.2,1.4,1.3,1.9,-1.3,1.3,tp,Tr,0.05);
  extrude([[-2.2,1.3],[-2.2,1.9],[-3.0,1.9],[-3.8,1.25],[-3.8,0.95],[-3.4,0.95]], 2.6, tp, 0, Tr, 0.03);
  bx(-15.2,-3.6,0.95,1.25,-1.83,1.83,tp,Tr,0.04);
  for(let k=0;k<6;k++){ const z = -1.55+k*0.62; bx(-15.1,-3.7,1.25,1.275,z-0.24,z+0.24,P.wood,Tr,0); }
  for(const s of [-1,1]){
    bx(-15.2,-3.6,0.85,1.25,s*1.78,s*1.88,dark,Tr,0.02);
    for(let i=0;i<8;i++){ const x = -14.7+i*1.5; bx(x-0.1,x+0.1,0.9,1.2,s*1.86,s*1.93,steel,Tr,0.01); }
    cY(0.07,0.35,1.3,dark,-1.0,s*1.0,Tr,6); bx(-1.2,-0.8,0.28,0.35,s*1.0-0.2,s*1.0+0.2,dark,Tr,0.01);
    segXY(-15.2,1.22,-16.0,3.0,0.12,s*1.15,0.85,tp,Tr);       // raised ramps
    bx(-15.25,-15.15,0.98,1.2,s*1.6,s*1.8,mats.red,Tr,0.01);
  }
  for(const x of [-9.6,-10.8,-12.0,-13.2,-14.4]){
    bx(x-0.14,x+0.14,0.42,0.97,-1.72,1.72,dark,Tr,0.02);
    for(const z of [-1.42,-0.55,0.55,1.42]){
      cZ(0.42,z-0.16,z+0.16,mats.rubber,x,0.42,Tr,12);
      cZ(0.17,z-0.18,z+0.18,steel,x,0.42,Tr,8);
    }
  }
  const tT = tank(Tr, -9.4, 1.25, 0, 0, P.tan);
  for(const s of [-1,1]) for(const e of [-1,1]) rod([-9.4+e*3.0,1.27,s*1.75],[-9.4+e*2.5,1.6,s*1.13],0.025,steel,Tr,4);
}

// =====================================================================
// OFFICE BLOCK (brick, 2 storeys) + flagpole + water tower (front-right corner)
// =====================================================================
const OX0 = 17.8, OX1 = 23.6, OZ0 = -17.4, OZ1 = -11.0, OH = G+12.0;
bx(OX0,OX1,G,OH,OZ0,OZ1,P.brick,R,0.04);
bx(OX0-0.05,OX1+0.05,G,G+0.6,OZ0-0.05,OZ1+0.05,P.precast,R,0.02);
bx(OX0-0.05,OX1+0.05,G+3.9,G+4.15,OZ0-0.05,OZ1+0.05,P.precast,R,0.02);
bx(OX0-0.05,OX1+0.05,G+7.8,G+8.05,OZ0-0.05,OZ1+0.05,P.precast,R,0.02);
bx(OX0+0.25,OX1-0.25,OH,OH+0.05,OZ0+0.25,OZ1-0.25,P.memb,R,0);
for(const [x0,x1,z0,z1] of [[OX0,OX1,OZ0,OZ0+0.25],[OX0,OX1,OZ1-0.25,OZ1],[OX0,OX0+0.25,OZ0,OZ1],[OX1-0.25,OX1,OZ0,OZ1]]){
  bx(x0,x1,OH,OH+0.7,z0,z1,P.brick,R,0.02);
  bx(x0-0.05,x1+0.05,OH+0.7,OH+0.85,z0-0.05,z1+0.05,P.precast,R,0.02);
}
// brick pilasters at the corners
for(const x of [OX0,OX1]) for(const z of [OZ0,OZ1]) bx(x-0.2,x+0.2,G,OH+0.7,z-0.2,z+0.2,P.brick,R,0.03);
function winX(xf, s, z, y0, y1, w){
  bx(xf-s*0.03,xf+s*0.03,y0,y1,z-w/2,z+w/2,glass,R,0.01);
  bx(xf,xf+s*0.12,y0-0.12,y0,z-w/2-0.1,z+w/2+0.1,P.precast,R,0.01);
  bx(xf,xf+s*0.06,y1,y1+0.22,z-w/2-0.1,z+w/2+0.1,P.precast,R,0.01);
  bx(xf,xf+s*0.05,y0,y1,z-0.03,z+0.03,P.trim,R,0);
}
function winZ(zf, s, x, y0, y1, w){
  bx(x-w/2,x+w/2,y0,y1,zf-s*0.03,zf+s*0.03,glass,R,0.01);
  bx(x-w/2-0.1,x+w/2+0.1,y0-0.12,y0,zf,zf+s*0.12,P.precast,R,0.01);
  bx(x-w/2-0.1,x+w/2+0.1,y1,y1+0.22,zf,zf+s*0.06,P.precast,R,0.01);
  bx(x-0.03,x+0.03,y0,y1,zf,zf+s*0.05,P.trim,R,0);
}
const F1 = [G+1.1,G+3.0], F2 = [G+5.0,G+6.9], F3 = [G+8.9,G+10.8];
for(const z of [-16.5,-11.9]) for(const F of [F1,F2,F3]) winX(OX1,1,z,...F,1.0);
for(const F of [F2,F3]) winX(OX1,1,-14.2,...F,1.6);
for(const x of [18.6,19.9,21.2,22.5]) for(const F of [F1,F2,F3]){ winZ(OZ1,1,x,...F,1.0); winZ(OZ0,-1,x,...F,1.0); }
for(const z of [-16.4,-12.0]) for(const F of [F1,F2,F3]) winX(OX0,-1,z,...F,1.0);
// entrance on the street side (+X)
bx(OX1-0.02,OX1+0.04,G,G+3.0,-15.2,-13.2,glass,R,0.01);
for(const z of [-15.2,-14.55,-13.85,-13.2]) bx(OX1,OX1+0.08,G,G+3.0,z-0.04,z+0.04,P.trim,R,0);
bx(OX1,OX1+0.08,G+2.3,G+2.36,-15.2,-13.2,P.trim,R,0);
bx(OX1,OX1+0.85,G+3.15,G+3.4,-15.6,-12.8,P.precast,R,0.03);
for(const z of [-15.4,-13.0]) cY(0.07,G,G+3.15,P.trim,OX1+0.72,z,R,8);
bx(OX1,OX1+0.95,G,G+0.12,-15.8,-12.6,P.conc2,R,0.02);
bx(OX1,OX1+0.08,G+11.2,G+11.85,-15.4,-13.0,team,R,0.02);
bx(OX1+0.06,OX1+0.1,G+11.32,G+11.72,-15.2,-13.2,P.white,R,0);
// rooftop
for(const [x,z] of [[19.6,-14.8],[22.0,-15.6]]){
  bx(x-1.1,x+1.1,OH,OH+0.25,z-0.8,z+0.8,P.trim,R,0.02);
  bx(x-1.0,x+1.0,OH+0.25,OH+1.25,z-0.7,z+0.7,P.steelL,R,0.05);
  for(const dx of [-0.45,0.45]){ cY(0.36,OH+1.25,OH+1.32,dark,x+dx,z,R,12); }
  bx(x-1.02,x+1.02,OH+0.4,OH+1.0,z-0.72,z-0.7,dark,R,0);
}
bx(21.5,22.3,OH,OH+0.45,-13.6,-12.8,P.trim,R,0.03);
for(const [x,z] of [[18.4,-11.6],[23.0,-16.9],[23.0,-11.6]]) cY(0.07,OH,OH+0.7,dark,x,z,R,6);
// flagpole with team banner
cY(0.25,G,G+0.3,P.conc2,24.15,-11.6,R,10);
cY(0.05,G+0.3,G+11.0,P.steelL,24.15,-11.6,R,8,0.07);
cY(0.09,G+11.0,G+11.15,P.yellow,24.15,-11.6,R,8);
bx(24.13,24.17,G+9.5,G+10.7,-11.56,-9.96,team,R,0);
// shrubs along the office
for(const [x,z] of [[24.1,-16.9],[24.1,-11.4],[18.4,-10.55],[19.6,-10.55],[22.9,-10.55]]){
  const sh = add(new THREE.IcosahedronGeometry(0.45,0), P.leaf2, x, G+0.32, z); sh.scale.set(1,0.75,1);
}
// water tower
{
  const WX = 15.6, WZ = -15.0, b0 = 1.5, b1 = 1.05, yT = 15.0, TR = 2.1;
  const hs = (y) => b0 + (b1-b0)*(y-G)/(yT-G);
  const corner = (y, i) => { const h = hs(y), sx = (i===0||i===3) ? -1 : 1, sz = (i<2) ? -1 : 1; return [WX+sx*h, y, WZ+sz*h]; };
  for(let i=0;i<4;i++){
    rod(corner(G,i), corner(yT,i), 0.16, P.steelL, R, 8);
    const c = corner(G,i); bx(c[0]-0.35,c[0]+0.35,G,G+0.35,c[2]-0.35,c[2]+0.35,P.conc2,R,0.03);
  }
  const lv = [G+0.4, 5.0, 10.0, 14.6];
  for(let k=1;k<lv.length;k++){
    for(let i=0;i<4;i++){
      const j = (i+1)%4;
      if(k < lv.length-1) rod(corner(lv[k],i), corner(lv[k],j), 0.06, P.steelL, R, 6);
      rod(corner(lv[k-1],i), corner(lv[k],j), 0.035, P.steelL, R, 4);
      rod(corner(lv[k-1],j), corner(lv[k],i), 0.035, P.steelL, R, 4);
    }
  }
  cY(0.35,G,yT-0.6,P.steelL,WX,WZ,R,10);
  cY(TR,yT-0.85,yT,P.white,WX,WZ,R,18,0.5);
  cY(TR,yT,yT+3.5,P.white,WX,WZ,R,18);
  cY(0.3,yT+3.5,yT+4.5,P.white,WX,WZ,R,18,TR+0.05);
  cY(0.08,yT+4.5,yT+4.9,dark,WX,WZ,R,6);
  cY(TR+0.03,yT+1.4,yT+2.2,team,WX,WZ,R,18);                     // team bands
  cY(TR+0.03,yT+2.45,yT+2.65,team,WX,WZ,R,18);
  cY(TR+0.45,yT-0.12,yT,steel,WX,WZ,R,20);                       // balcony
  for(let i=0;i<12;i++){ const a = i/12*PI*2; cY(0.025,yT,yT+1.0,steel,WX+Math.cos(a)*(TR+0.4),WZ+Math.sin(a)*(TR+0.4),R,4); }
  { const t = add(new THREE.TorusGeometry(TR+0.4,0.035,4,24), steel, WX, yT+1.0, WZ); t.rotation.x = PI/2; }
  for(const dz of [-0.22,0.22]) bx(WX-0.41,WX-0.35,G,yT-0.85,WZ+dz-0.03,WZ+dz+0.03,steel,R,0);
  for(let y=G+0.5; y<yT-1.0; y+=0.8) cZ(0.02,WZ-0.22,WZ+0.22,steel,WX-0.38,y,R,4);
  for(const dz of [-0.2,0.2]) bx(WX-TR-0.06,WX-TR,yT,yT+3.6,WZ+dz-0.03,WZ+dz+0.03,steel,R,0);
  for(let y=yT+0.4; y<yT+3.5; y+=0.6) cZ(0.02,WZ-0.2,WZ+0.2,steel,WX-TR-0.03,y,R,4);
}

// =====================================================================
// PARKED CARS, GATE, GUARD BOOTH, SIGN, FENCE, LIGHTS, TREES
// =====================================================================
function car(x, y, z, rot, col, pickup){
  const g = group(x, y, z); g.rotation.y = rot;
  bx(-2.35,2.35,0.3,0.95,-0.9,0.9,col,g,0.1);
  if(pickup){
    bx(-0.5,1.35,0.95,1.62,-0.86,0.86,col,g,0.1);
    bx(1.3,1.38,1.0,1.55,-0.76,0.76,glass,g,0.01);
    bx(-0.35,1.15,1.05,1.52,-0.88,0.88,glass,g,0.01);
    for(const s of [-1,1]) bx(-2.35,-0.55,0.95,1.22,s*0.78,s*0.9,col,g,0.02);
    bx(-2.35,-2.25,0.95,1.22,-0.8,0.8,col,g,0.02);
  } else {
    bx(-1.35,0.85,0.95,1.45,-0.82,0.82,col,g,0.12);
    bx(-1.25,0.9,1.0,1.4,-0.84,0.84,glass,g,0.02);
  }
  for(const sx of [-1.45,1.45]) for(const sz of [-1,1]) cZ(0.33,sz*0.82-0.12,sz*0.82+0.12,mats.rubber,sx,0.33,g,10);
  for(const s of [-1,1]){ bx(2.3,2.37,0.68,0.82,s*0.55,s*0.8,lamp,g,0.01); bx(-2.37,-2.3,0.68,0.82,s*0.55,s*0.8,mats.red,g,0.01); }
}
car(21.3, A, -9.45, 0, P.car1, false);
car(21.4, A, -6.75, 0, P.car4, true);
car(21.3, A, -4.05, 0, P.car2, false);
car(14.35, A, 15.0, -PI/2, P.car2, false);
car(17.05, A, 15.1, -PI/2, P.car3, false);
car(22.45, A, 14.9, -PI/2, P.car4, true);
car(19.75, A, 15.0, -PI/2, P.car1, true);
for(const x of [14.35,17.05,19.75,22.45]) bx(x-0.8,x+0.8,A,A+0.14,17.0,17.2,P.conc2,R,0.02);
car(10.5, G, -0.6, 0, P.car3, true);
// guard booth
bx(22.6,23.9,A,A+2.6,2.5,3.8,P.precast,R,0.04);
bx(22.58,23.92,A+1.2,A+2.2,2.48,3.82,glass,R,0.01);
bx(22.4,24.1,A+2.6,A+2.8,2.3,4.0,P.trim,R,0.03);
bx(22.8,23.4,A,A+2.0,3.78,3.84,P.door,R,0.01);
// barrier arm (raised)
bx(22.9,23.3,A,A+1.0,3.95,4.35,P.yellow,R,0.03);
rod([23.1,A+0.95,4.15],[23.1,A+5.2,6.3],0.06,P.white,R,6);
// monument sign
bx(23.3,24.1,A,A+0.45,-2.9,0.1,P.brick,R,0.03);
bx(23.55,23.85,A+0.45,A+1.75,-2.7,-0.1,P.white,R,0.03);
bx(23.5,23.9,A+1.35,A+1.6,-2.65,-0.15,team,R,0.01);
bx(23.45,23.95,A+1.75,A+1.85,-2.8,0.0,P.precast,R,0.02);
// fence
const FH = 2.2;
function fenceRun(x0, z0, x1, z1, nx, nz){
  const L = Math.hypot(x1-x0, z1-z0), n = Math.max(1, Math.ceil(L/3.0));
  for(let i=0;i<=n;i++){
    const t = i/n, x = x0+(x1-x0)*t, z = z0+(z1-z0)*t;
    cY(0.045,G,G+FH,P.fence,x,z,R,6);
    rod([x,G+FH-0.05,z],[x+nx*0.25,G+FH+0.3,z+nz*0.25],0.02,P.fence,R,4);
  }
  rod([x0,G+FH-0.05,z0],[x1,G+FH-0.05,z1],0.03,P.fence,R,6);
  rod([x0,G+0.08,z0],[x1,G+0.08,z1],0.015,P.fence,R,4);
  for(const k of [0.12,0.23]) rod([x0+nx*k,G+FH+k*1.2,z0+nz*k],[x1+nx*k,G+FH+k*1.2,z1+nz*k],0.012,P.fence,R,4);
  const fab = add(new THREE.PlaneGeometry(L, FH-0.1), P.fabric, (x0+x1)/2, G+FH/2, (z0+z1)/2);
  fab.rotation.y = -Math.atan2(z1-z0, x1-x0);
}
fenceRun(24.7,-17.7,24.7,4.2,1,0);
fenceRun(24.7,12.4,24.7,17.7,1,0);
fenceRun(24.7,17.7,-21.0,17.7,0,1);
fenceRun(-24.6,17.7,-24.75,17.7,0,1);
fenceRun(-24.75,17.7,-24.75,-17.7,-1,0);
fenceRun(-24.75,-17.7,24.7,-17.7,0,-1);
for(const z of [4.2,12.4]){ cY(0.09,G,G+2.7,P.fence,24.7,z,R,8); cY(0.11,G+2.7,G+2.8,P.fence,24.7,z,R,8); }
for(const x of [-21.0,-24.6]){ cY(0.09,G,G+2.7,P.fence,x,17.7,R,8); }
// rolling gate parked open along the inside of the fence
{
  const gx = 24.45, z0 = -4.2, z1 = 4.1;
  rod([gx,G+2.1,z0],[gx,G+2.1,z1],0.04,P.fence,R,6);
  rod([gx,G+0.25,z0],[gx,G+0.25,z1],0.04,P.fence,R,6);
  for(const z of [z0, (z0+z1)/2, z1]) cY(0.04,G+0.25,G+2.1,P.fence,gx,z,R,6);
  rod([gx,G+0.25,z0],[gx,G+2.1,(z0+z1)/2],0.025,P.fence,R,4);
  rod([gx,G+0.25,z1],[gx,G+2.1,(z0+z1)/2],0.025,P.fence,R,4);
  for(const z of [z0+0.4, z1-0.4]) cX(0.12,gx-0.04,gx+0.04,dark,G+0.12,z,R,8);
  const fab = add(new THREE.PlaneGeometry(z1-z0, 1.8), P.fabric, gx, G+1.18, (z0+z1)/2); fab.rotation.y = PI/2;
}
// light poles
function lightPole(x, z){
  cY(0.3,G,G+0.6,P.conc2,x,z,R,10);
  cY(0.09,G+0.6,G+11,P.steelL,x,z,R,8,0.15);
  bx(x-1.0,x+1.0,G+10.8,G+11.0,z-0.06,z+0.06,P.steelL,R,0.02);
  for(const d of [-0.8,0.8]){ bx(x+d-0.3,x+d+0.3,G+10.55,G+10.8,z-0.22,z+0.22,P.trim,R,0.03); bx(x+d-0.25,x+d+0.25,G+10.5,G+10.55,z-0.17,z+0.17,lamp,R,0); }
}
for(const [x,z] of [[-19,9.2],[-5.2,12.8],[9.8,12.8],[-1.0,16.8],[15.9,-0.5],[12.4,12.6]]) lightPole(x, z);
// trees
function tree(x, z, h){
  cY(0.13,G,G+h*0.45,P.trunk,x,z,R,6,0.17);
  const a = add(new THREE.IcosahedronGeometry(h*0.28,0), P.leaf, x, G+h*0.58, z); a.scale.set(1,1.1,1);
  add(new THREE.IcosahedronGeometry(h*0.19,0), P.leaf2, x+0.2, G+h*0.83, z-0.15);
}
for(const [x,z,h] of [[11.6,16.3,4.4],[15.6,4.0,4.6],[6.6,16.3,4.6],[-14.2,13.6,4.8]]) tree(x, z, h);

// ---------- extra yard and building detail ----------
// skylight strips on both roof slopes
const SKY = M(0xaebdbd, {roughness:0.35});
for(const x of [-16.6,-13.0,-9.4,-5.8,-2.2,1.4,5.0]) for(const s of [-1,1]){
  const zm = ZC + s*4.5, L = 3/Math.cos(ALPHA);
  const p = add(box(0.78,0.05,L,0.01), SKY, x, ry(zm)+0.02, zm); p.rotation.x = s*ALPHA;
}
// caged roof-access ladder on the rear gable
{
  const lz = -15.8, xl = HX0-0.28;
  for(const dz of [-0.25,0.25]) bx(xl-0.03,xl+0.03,G+2.4,EH+0.6,lz+dz-0.03,lz+dz+0.03,steel,R,0);
  for(let y=G+2.7; y<EH+0.4; y+=0.6) cZ(0.018,lz-0.25,lz+0.25,steel,xl,y,R,4);
  for(let y=G+3.0; y<EH; y+=3.0) for(const dz of [-0.25,0.25]) bx(xl,HX0,y,y+0.06,lz+dz-0.03,lz+dz+0.03,steel,R,0);
  for(let y=G+4.5; y<EH; y+=1.6){
    bx(xl-0.72,xl-0.66,y,y+0.05,lz-0.36,lz+0.36,steel,R,0);
    for(const dz of [-0.36,0.36]) bx(xl-0.72,xl,y,y+0.05,lz+dz-0.03,lz+dz+0.03,steel,R,0);
  }
  for(const dz of [-0.36,0,0.36]) bx(dz===0 ? xl-0.72 : xl-0.72, dz===0 ? xl-0.66 : xl-0.66, G+4.5, EH-0.4, lz+dz-0.03, lz+dz+0.03, steel, R, 0);
}
// louvres, electrical gear and conduit on the +Z wall
for(const [x0,x1] of [[-5.4,-4.2],[5.7,6.6]]){
  bx(x0,x1,G+3.0,G+4.2,HZ1,HZ1+0.08,P.trim,R,0.01);
  for(let k=0;k<4;k++) bx(x0+0.05,x1-0.05,G+3.12+k*0.27,G+3.22+k*0.27,HZ1+0.06,HZ1+0.13,P.steelL,R,0);
}
for(const [x,w,h] of [[-12.6,0.9,1.2],[-11.5,0.6,0.9],[-10.6,0.6,0.9]]) bx(x-w/2,x+w/2,G+1.5,G+1.5+h,HZ1,HZ1+0.25,P.steelL,R,0.02);
for(const x of [-12.6,-11.5,-10.6]) cY(0.04,G+2.4,G+9.1,P.trim,x,HZ1+0.08,R,6);
// rear yard: armour plate stack, track and road-wheel pallets, engine pack, gas cylinder cage
for(const dz of [-0.6,0.6]) bx(-7.4,-4.6,G,G+0.12,14.1+dz-0.1,14.1+dz+0.1,P.wood,R,0.01);
for(let k=0;k<5;k++){ const o = (k%2 ? 0.08 : -0.06), y = G+0.12+k*0.09; bx(-7.3+o,-4.7+o,y,y+0.09,13.2,15.0,steel,R,0.01); }
trackPallet(-3.0,14.0); wheelsPallet(-0.6,14.0);
bx(1.0,3.4,G,G+0.15,13.5,14.9,P.crane,R,0.02);
for(const [dx,dz] of [[1.2,13.7],[3.2,13.7],[1.2,14.7],[3.2,14.7]]) bx(dx-0.08,dx+0.08,G+0.15,G+0.7,dz-0.08,dz+0.08,P.crane,R,0.01);
bx(1.1,2.8,G+0.7,G+1.8,13.6,14.8,P.tan,R,0.06);
bx(2.8,3.35,G+0.8,G+1.6,13.75,14.65,dark,R,0.04);
cY(0.32,G+1.8,G+2.0,dark,1.6,14.2,R,12);
for(let k=0;k<3;k++) bx(1.3+k*0.45,1.6+k*0.45,G+1.8,G+1.86,13.75,14.65,steel,R,0);
{
  const cx = 9.0, cz = 15.6;
  for(const [dx,dz] of [[-0.75,-0.45],[0.75,-0.45],[-0.75,0.45],[0.75,0.45]]) cY(0.04,G,G+1.7,P.yellow,cx+dx,cz+dz,R,6);
  bx(cx-0.78,cx+0.78,G+1.66,G+1.72,cz-0.48,cz+0.48,P.yellow,R,0);
  bx(cx-0.78,cx+0.78,G,G+0.06,cz-0.48,cz+0.48,P.yellow,R,0);
  for(const dz of [-0.48,0.48]) bx(cx-0.78,cx+0.78,G+0.85,G+0.9,cz+dz-0.02,cz+dz+0.02,P.yellow,R,0);
  for(let i=0;i<6;i++){ const x = cx-0.5+(i%3)*0.5, z = cz+(i<3?-0.2:0.2); cY(0.12,G+0.06,G+1.35,i%2 ? paint(0x3d6b3d) : P.white,x,z,R,8); cY(0.05,G+1.35,G+1.5,dark,x,z,R,6); }
}
// utility poles with lines along the rear fence, service drop to the boiler house
{
  const poles = [-18,-6.5,5.0], pz = 17.35, wood = P.trunk;
  for(const x of poles){
    cY(0.13,G,G+9.6,wood,x,pz,R,8,0.16);
    bx(x-1.1,x+1.1,G+8.9,G+9.05,pz-0.07,pz+0.07,wood,R,0.01);
    for(const d of [-0.9,0,0.9]) cY(0.05,G+9.05,G+9.3,P.white,x+d,pz,R,6);
  }
  cY(0.3,G+7.0,G+8.0,P.steelL,5.0,pz-0.4,R,10); bx(4.9,5.1,G+7.3,G+7.5,pz-0.2,pz-0.07,P.steelL,R,0.01);
  for(let i=0;i<poles.length-1;i++) for(const d of [-0.9,0,0.9]) rod([poles[i]+d,G+9.3,pz],[poles[i+1]+d,G+9.3,pz],0.015,dark,R,4);
  rod([-18,G+9.3,pz],[-17.2,G+6.45,1.6],0.02,dark,R,4);
  bx(-17.4,-17.0,G+6.45,G+6.9,1.4,1.7,P.trim,R,0.02);
}
// signs
function sign(x, z, rot, mat, w, h){
  cY(0.04,G,G+2.2,P.steelL,x,z,R,6);
  const g = group(x, G+2.2, z); g.rotation.y = rot;
  bx(-0.05,0.0,-0.05,h-0.05,-w/2,w/2,mat,g,0.01);
}
sign(20.2,4.2,0,mats.red,0.7,0.7);
sign(15.4,-3.2,0,P.white,0.6,0.8);
sign(12.2,11.8,PI/2,P.white,0.6,0.8);
sign(8.4,-1.0,0,P.yellow,0.7,0.7);
// bollards round the water tower legs, condensers and bike rack at the office
for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const x = 15.6+dx*2.25, z = -15.0+dz*2.25; if(x > 17.6) continue; cY(0.12,G,G+1.0,P.yellow,x,z,R,8); cY(0.13,G+1.0,G+1.07,P.yellow,x,z,R,8); }
for(const z of [-12.3,-11.4]){ bx(17.0,17.75,G,G+0.75,z-0.38,z+0.38,P.steelL,R,0.03); cY(0.28,G+0.75,G+0.8,dark,17.37,z,R,10); }
for(let i=0;i<4;i++){ const x = 20.6+i*0.5; rod([x,A,-10.6],[x,A+0.8,-10.6],0.025,P.steelL,R,4); rod([x+0.3,A,-10.6],[x+0.3,A+0.8,-10.6],0.025,P.steelL,R,4); rod([x,A+0.8,-10.6],[x+0.3,A+0.8,-10.6],0.025,P.steelL,R,4); }
cY(0.25,G,G+0.95,P.trim,24.35,-17.0,R,10); cY(0.27,G+0.95,G+1.05,dark,24.35,-17.0,R,10);
// shrubs along the visitor parking edge
for(let z=-11.0; z<-3; z+=1.6){ const sh = add(new THREE.IcosahedronGeometry(0.42,0), P.leaf2, 15.25, G+0.3, z); sh.scale.set(1,0.75,1); }
for(let x=13.4; x<20.2; x+=1.5){ const sh = add(new THREE.IcosahedronGeometry(0.42,0), P.leaf2, x, G+0.3, 11.95); sh.scale.set(1,0.75,1); }
// slab control joints across the apron
const JNT = M(0x8f8c84);
for(const x of [-15,-10,-5,0,5,10]) bx(x-0.03,x+0.03,G-0.003,G+0.006,-2.6,12.2,JNT,R,0);
for(const z of [0.4,12.2]) bx(-15,10.4,G-0.003,G+0.006,z-0.03,z+0.03,JNT,R,0);
// boiler house extras
for(const x of [-19.8,-15.2]){ bx(x-0.18,x+0.18,G+5.0,G+5.3,1.6,1.82,P.trim,R,0.02); bx(x-0.13,x+0.13,G+4.96,G+5.0,1.62,1.8,lamp,R,0); }
bx(-20.0,-19.0,G+6.45,G+6.9,-2.5,-1.5,P.trim,R,0.03);
cY(0.12,G+6.45,G+7.6,dark,-17.4,-2.3,R,8);
// steel stair and roof railing on the boiler house (-X side)
for(let k=0;k<11;k++){ const y = G+0.55*(k+1), z = 1.3-k*0.36; bx(-14.6,-13.95,y-0.05,y,z-0.36,z,P.steelL,R,0.01); }
for(const xx of [-14.58,-13.95]) rod([xx,G,1.65],[xx,G+6.15,-2.6],0.04,P.steelL,R,4);
rod([-13.95,G+1.0,1.65],[-13.95,G+7.15,-2.6],0.025,P.yellow,R,4);
for(const z of [1.3,-0.5,-2.3]) cY(0.022,G+0.55*((1.3-z)/0.36+1),G+0.55*((1.3-z)/0.36+1)+1.0,P.yellow,-13.95,z,R,4);
for(let i=0;i<7;i++){ const z = -2.8+i*0.72; cY(0.025,G+6.45,G+7.45,P.yellow,-20.3,z,R,4); }
bx(-20.33,-20.27,G+7.42,G+7.48,-2.8,1.52,P.yellow,R,0);
bx(-20.33,-20.27,G+6.92,G+6.98,-2.8,1.52,P.yellow,R,0);
// fuel skid tank in a bund, rear yard
bx(4.3,7.9,G,G+0.45,12.9,13.05,P.conc2,R,0.02); bx(4.3,7.9,G,G+0.45,14.75,14.9,P.conc2,R,0.02);
bx(4.3,4.45,G,G+0.45,12.9,14.9,P.conc2,R,0.02); bx(7.75,7.9,G,G+0.45,12.9,14.9,P.conc2,R,0.02);
for(const x of [5.0,7.0]) bx(x-0.15,x+0.15,G,G+0.55,13.3,14.5,P.trim,R,0.02);
cX(0.6,4.6,7.4,P.white,G+1.1,13.9,R,14);
for(const x of [4.6,7.4]) cX(0.62,x-0.04,x+0.04,P.trim,G+1.1,13.9,R,14);
bx(5.2,6.8,G+1.25,G+1.45,13.25,14.55,team,R,0.01);
cY(0.12,G+1.65,G+1.95,dark,6.6,13.9,R,8);
bx(7.95,8.6,G,G+1.3,13.5,14.3,P.steelL,R,0.03); cZ(0.18,13.5,13.65,dark,8.27,G+0.9,R,10);
rod([7.9,G+1.2,13.9],[7.4,G+1.1,13.9],0.04,dark,R,6);
wheelsPallet(9.3,-16.7);
// tractor extras
{
  const T2 = group(15.3, G, 9.0);
  bx(2.2,2.5,3.25,3.4,-1.0,1.0,P.trim,T2,0.02);
  for(const z of [-0.6,-0.2,0.2,0.6]) bx(2.45,2.55,3.27,3.38,z-0.1,z+0.1,lamp,T2,0.01);
  for(const s of [-1,1]){ cX(0.04,0.9,1.3,steel,3.45,s*0.5,T2,6); cY(0.02,1.4,2.4,steel,0.42,s*1.27,T2,4); }
}
// fire hydrant + bollards near the doors
cY(0.14,G,G+0.7,mats.red,8.0,-1.6,R,8); cY(0.17,G+0.7,G+0.8,mats.red,8.0,-1.6,R,8);
for(const z of [-16.4,-14.2,-5.8,-3.6]) { cY(0.13,G,G+1.1,P.yellow,7.9,z,R,10); cY(0.14,G+1.1,G+1.17,P.yellow,7.9,z,R,10); }
}});
