// Tank factory, standalone RTS copy (game id: mill-rts). One massive high-bay armour assembly plant
// filling the lot: tall gabled hall with roof monitor, lean-to side aisles, crane-runway housings,
// giant sliding hangar doors at the output (+X) end, and a brick foundry/forge block with two stacks.
registerVehicle({ id:'mill-rts', name:'Tank factory (standalone)', nation:'United States', role:'Builds tanks and tracked vehicles', build(K){
const {THREE, add, box, cyl, paint, M, mats} = K;
const R = K.root, team = mats.team, PI = Math.PI;
const G = 0.15;                                   // top of the pad
const P = {
  slab: paint(0xaaa79e), kerb: paint(0x8e8b83), joint: M(0x6e6c66),
  wall: paint(0xd2cbb6), rib: paint(0xbdb5a0), base: paint(0x8f8d86), col: paint(0x687075),
  roof: paint(0xa6abad), roofRib: paint(0x90969a), trim: paint(0x50565a), door: paint(0x8a959b),
  roll: paint(0xbabdbd), steelL: paint(0x8a8f92), brick: paint(0x8f4b36), brickD: paint(0x7a3e2c),
  precast: paint(0xd9d2c0), memb: paint(0xc4c6c3), house: paint(0x6f7a80), houseRib: paint(0x5c666c),
  crane: paint(0xdca623), white: M(0xe6e4dc), yellow: M(0xe2b12b), sky: M(0xcfe0e6, {roughness:0.4}),
  lou: paint(0x4a4f52),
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
// polygon in (z,y) extruded along X from x0 to x1
function prismX(pts, x0, x1, m, p=R){
  const s = new THREE.Shape(pts.map(q => new THREE.Vector2(-q[0], q[1])));
  const g = new THREE.ExtrudeGeometry(s, {depth:x1-x0, bevelEnabled:false});
  g.rotateY(PI/2); g.translate(x0, 0, 0);
  return add(g, m, 0, 0, 0, p);
}
// sloped strip on a roof falling away from z=0: centre (x, z), size w (x) by L (along slope), slope tan t
function slopeBox(x, zm, yTop, w, L, h, t, s, m){
  const a = Math.atan(t), o = add(box(w, h, L/Math.cos(a), Math.min(0.02, h*0.3)), m, x, yTop + h/2, zm);
  o.rotation.x = s*a; return o;
}
// vertical ladder on a face: plane at constant x (dir = +1/-1 outward along x) or constant z
function ladderZ(x, zf, s, y0, y1, p=R){    // on a face of constant z = zf, outward s
  const o = (d) => zf + s*d;
  for(const dx of [-0.25,0.25]){
    bx(x+dx-0.04,x+dx+0.04,y0,y1,o(0.12),o(0.2),steel,p,0.01);
    for(let y=y0+0.5; y<y1-0.2; y+=2.5) bx(x+dx-0.04,x+dx+0.04,y-0.05,y+0.05,zf,o(0.16),steel,p,0.01);
  }
  for(let y=y0+0.3; y<y1-0.05; y+=0.3) bx(x-0.25,x+0.25,y-0.02,y+0.02,o(0.14),o(0.18),steel,p,0);
}

// =====================================================================
// PAD (thin slab right under the building, narrow apron)
// =====================================================================
bx(-25,25,0,G,-18,18,P.slab,R,0.05);
for(const s of [-1,1]){
  bx(-25,25,G,G+0.04,s*17.6-0.4,s*17.6+0.4,P.kerb,R,0.01);
  bx(s*24.6-0.4,s*24.6+0.4,G,G+0.04,-17.2,17.2,P.kerb,R,0.01);
}
for(let z=-14; z<=14; z+=4) bx(23.05,24.2,G,G+0.012,z-0.04,z+0.04,P.joint,R,0);
for(const z of [-8.9,8.9]) bx(23.05,24.2,G,G+0.015,z-0.12,z+0.12,P.yellow,R,0);   // door apron lines

// =====================================================================
// MAIN HALL geometry
// =====================================================================
const HX0 = -15.5, HX1 = 23, NB = 6, BAY = (HX1-HX0)/NB;
const cols = []; for(let i=0;i<=NB;i++) cols.push(HX0 + i*BAY);
const HW = 10, EH = 20, RH = 25;                   // high bay half width, eave, ridge
const LZ = 16, LH = 10.9;                          // lean-to outer wall face, top
const LSL = 1.8/6.4;                               // lean-to roof slope
const lBot = (az) => 12.55 - LSL*(az-10);          // lean-to roof underside at |z|
const lTop = (az) => lBot(az) + 0.25;
const rTop = (az) => RH + 0.25 - 0.5*az;           // main roof top surface at |z|
const CH0 = 12.3, CH1 = 15.6, CZ = 11.4;           // crane runway housing
const isDoor = (x, list) => list.some(d => x > d[0]-0.12 && x < d[1]+0.12);

// ---------- lean-to aisles (both long sides) ----------
function leanTo(s){
  const zf = s*LZ, zi = zf - s*0.3, o = (d) => zf + s*d;
  bx(HX0,HX1,G,LH,zi,zf,P.wall);
  bx(HX0-0.06,HX1+0.06,G,G+1.4,zi,o(0.08),P.base,R,0.03);           // concrete plinth
  for(const x of cols){
    bx(x-0.32,x+0.32,G,LH-0.2,zf,o(0.3),P.col,R,0.03);               // steel pilasters
    for(const y of [1.2,4.5,7.8]) for(const dx of [-0.16,0.16]) cZ(0.045,o(0.3),o(0.36),steel,x+dx,y,R,6);
  }
  // doors on this side
  const roll = s > 0 ? [[cols[3]+0.7,cols[3]+5.7]] : [[cols[2]+0.7,cols[2]+5.7]];
  const pers = s > 0 ? [cols[1]+3.2, cols[5]+3.2] : [cols[1]+3.2, cols[4]+3.2];
  const doors = roll.concat(pers.map(x => [x-0.6,x+0.6]));
  const louv = s > 0 ? [cols[0]+3.2, cols[2]+3.2, cols[4]+3.2] : [cols[0]+3.2, cols[3]+3.2, cols[5]+3.2];
  for(let x=HX0+0.5; x<HX1-0.3; x+=0.6){
    if(cols.some(c => Math.abs(x-c) < 0.5) || isDoor(x, doors)) continue;
    const yb = louv.some(l => Math.abs(x-l) < 1.3) ? G+5.1 : G+1.4;
    bx(x-0.05,x+0.05,yb,G+7.2,zf,o(0.06),P.rib,R,0.01);
  }
  for(let b=0;b<NB;b++){
    const x0 = cols[b]+0.5, x1 = cols[b+1]-0.5;
    bx(x0,x1,G+7.2,G+7.45,zf,o(0.12),P.trim,R,0.01);
    bx(x0,x1,G+7.45,G+9.2,zf-s*0.02,o(0.05),glass,R,0.01);
    bx(x0,x1,G+9.2,G+9.35,zf,o(0.1),P.trim,R,0.01);
    for(let k=1;k<6;k++){ const xm = x0+k*(x1-x0)/6; bx(xm-0.05,xm+0.05,G+7.45,G+9.2,zf,o(0.08),P.trim,R,0.01); }
    bx(x0-0.2,x1+0.2,G+9.55,G+10.3,zf,o(0.1),team,R,0.02);           // team fascia band
  }
  // louvres
  for(const x of louv){
    bx(x-1.2,x+1.2,G+3.0,G+5.0,zf,o(0.08),P.lou,R,0.02);
    for(let k=0;k<6;k++) bx(x-1.15,x+1.15,G+3.15+k*0.3,G+3.25+k*0.3,o(0.06),o(0.14),P.steelL,R,0);
    bx(x-1.3,x+1.3,G+5.0,G+5.12,zf,o(0.14),P.trim,R,0.01);
  }
  // gutter + downpipes
  bx(HX0-0.4,HX1+0.4,10.55,10.85,o(0.35),o(0.75),P.trim,R,0.02);
  for(let b=0;b<NB;b++){
    const x = cols[b] + (b%2 ? 1.2 : BAY-1.2);
    if(isDoor(x, roll)) continue;
    cY(0.1,G+0.05,10.6,P.trim,x,o(0.55),R,8);
    for(const y of [3,6,9]) bx(x-0.05,x+0.05,y-0.04,y+0.04,zf,o(0.55),P.trim,R,0.01);
    bx(x-0.13,x+0.13,G,G+0.3,o(0.4),o(0.75),P.trim,R,0.02);
  }
  // wall packs on pilasters
  for(const x of cols.slice(1,-1)){ bx(x-0.22,x+0.22,6.2,6.55,o(0.3),o(0.55),P.trim,R,0.02); bx(x-0.16,x+0.16,6.16,6.2,o(0.32),o(0.52),lamp,R,0); }
  // roll-up door
  for(const [x0,x1] of roll){
    bx(x0,x1,G,G+6.2,zf-s*0.05,o(0.05),P.roll,R,0.02);
    for(let k=1;k<10;k++) bx(x0,x1,G+k*0.6,G+k*0.6+0.05,zf,o(0.07),P.rib,R,0);
    for(const x of [x0-0.15,x1+0.15]) bx(x-0.15,x+0.15,G,G+6.6,zf,o(0.16),P.trim,R,0.02);
    bx(x0-0.35,x1+0.35,G+6.2,G+6.95,zf,o(0.5),P.trim,R,0.03);
    bx(x0,x1,G+6.95,G+7.2,zf,o(0.06),P.rib,R,0.01);
    for(const x of [x0-0.55,x1+0.55]){ cY(0.12,G,G+1.1,P.yellow,x,o(0.5),R,10); cY(0.13,G+1.1,G+1.18,P.yellow,x,o(0.5),R,10); }
    bx(x0,x1,G,G+0.015,o(0.05),o(2.0),P.yellow,R,0);
  }
  // personnel doors with canopies
  for(const x of pers){
    bx(x-0.55,x+0.55,G,G+2.3,zf-s*0.05,o(0.06),P.door,R,0.02);
    bx(x-0.65,x+0.65,G+2.3,G+2.42,zf,o(0.1),P.trim,R,0.01);
    bx(x+0.28,x+0.4,G+1.0,G+1.1,zf,o(0.11),steel,R,0.01);
    bx(x-0.85,x+0.85,G+2.65,G+2.78,zf,o(1.1),P.trim,R,0.02);
    for(const dx of [-0.75,0.75]) rod([x+dx,G+3.4,zf],[x+dx,G+2.78,o(1.0)],0.025,P.trim);
    bx(x-0.95,x+0.95,G,G+0.15,zf,o(1.2),P.precast,R,0.02);
    bx(x-0.12,x+0.12,G+2.42,G+2.62,zf,o(0.18),lamp,R,0.02);
    bx(x-1.15,x-0.85,G+1.2,G+2.0,zf,o(0.05),P.white,R,0.01);
  }
}
leanTo(1); leanTo(-1);

// lean-to roofs
for(const s of [-1,1]){
  const pts = [[10,12.55],[16.4,10.75],[16.4,11.0],[10,12.8]].map(q => [s*q[0], q[1]]);
  prismX(pts, HX0-0.4, HX1+0.4, P.roof);
  bx(HX0-0.4,HX1+0.4,10.72,11.02,s*16.38-0.06,s*16.38+0.06,P.trim,R,0.01);    // edge flashing
  const zm = s*(CZ+16.4)/2, L = 16.4-CZ-0.1;
  for(let x=HX0-0.15; x<HX1+0.3; x+=0.9) slopeBox(x, zm, lTop((CZ+16.4)/2)-0.02, 0.07, L, 0.07, LSL, s, P.roofRib);
  for(let b=0;b<NB;b++){                                                           // roof vents
    const x = cols[b] + BAY/2, az = 13.9, y = lTop(az);
    bx(x-0.55,x+0.55,y-0.3,y+0.35,s*az-0.55,s*az+0.55,P.trim,R,0.03);
    cY(0.38,y+0.35,y+0.7,P.roofRib,x,s*az,R,10,0.55);
    cY(0.42,y+0.7,y+0.78,P.trim,x,s*az,R,10);
  }
}

// ---------- high bay side walls + crane runway housings ----------
function highWall(s){
  const zf = s*HW, o = (d) => zf + s*d;
  bx(HX0,HX1,12.4,EH,zf-s*0.3,zf,P.wall);
  // crane runway housing: long boxed run along the wall, standing on the lean-to roof
  bx(HX0,HX1,CH0,CH1,zf,s*CZ,P.house,R,0.05);
  bx(HX0-0.1,HX1+0.1,CH1,CH1+0.22,zf-s*0.05,o(1.55),P.trim,R,0.03);                // cap
  const zh = s*CZ, oh = (d) => zh + s*d;
  const hatches = []; for(let b=0;b<NB;b++) hatches.push(cols[b]+BAY/2);
  for(let x=HX0+0.35; x<HX1-0.2; x+=0.6){
    if(hatches.some(h => Math.abs(x-h) < 0.75)) continue;
    bx(x-0.05,x+0.05,CH0+0.25,CH1-0.05,zh,oh(0.06),P.houseRib,R,0.01);
  }
  for(const x of hatches){
    bx(x-0.55,x+0.55,13.0,14.9,zh-s*0.02,oh(0.06),P.houseRib,R,0.02);
    bx(x-0.62,x+0.62,14.9,15.0,zh,oh(0.1),P.trim,R,0.01);
    bx(x+0.3,x+0.4,13.8,13.9,zh,oh(0.12),steel,R,0.01);
    for(const y of [13.3,14.5]) bx(x-0.62,x-0.5,y,y+0.18,zh,oh(0.1),steel,R,0.01);
    bx(x-0.2,x+0.2,15.1,15.35,zh,oh(0.12),mats.red,R,0.01);
  }
  for(const x of [HX0, HX1]) bx(x-0.12,x+0.12,CH0,CH1,zf,oh(0.06),P.trim,R,0.02);   // end caps
  for(const x of cols.slice(1,-1)) bx(x-0.25,x+0.25,CH0,CH1,zh,oh(0.08),P.trim,R,0.02);
  // pilasters up the high wall
  for(const x of cols) bx(x-0.3,x+0.3,CH1+0.2,EH-0.2,zf,o(0.25),P.col,R,0.03);
  // clerestory
  for(let b=0;b<NB;b++){
    const x0 = cols[b]+0.45, x1 = cols[b+1]-0.45;
    bx(x0,x1,CH1+0.22,16.15,zf,o(0.06),P.rib,R,0.01);
    bx(x0,x1,16.15,16.3,zf,o(0.12),P.trim,R,0.01);
    bx(x0,x1,16.3,18.4,zf-s*0.02,o(0.05),glass,R,0.01);
    bx(x0,x1,18.4,18.52,zf,o(0.1),P.trim,R,0.01);
    for(let k=1;k<6;k++){ const xm = x0+k*(x1-x0)/6; bx(xm-0.05,xm+0.05,16.3,18.4,zf,o(0.08),P.trim,R,0.01); }
    bx(x0-0.15,x1+0.15,18.75,19.5,zf,o(0.1),team,R,0.02);                       // team fascia band
  }
  bx(HX0-0.4,HX1+0.4,19.55,19.9,o(0.25),o(0.7),P.trim,R,0.02);                  // gutter
  for(const x of [cols[1]-1.0, cols[3]-1.0, cols[5]-1.0]){                         // downpipes to the housing cap
    cY(0.09,CH1+0.22,19.6,P.trim,x,o(0.5),R,8);
    for(const y of [17,18.8]) bx(x-0.05,x+0.05,y-0.04,y+0.04,zf,o(0.5),P.trim,R,0.01);
  }
  // access ladder: lean-to roof -> housing top -> high roof
  const lx = HX1 - 2.6;
  ladderZ(lx, zh, s, lTop(CZ+0.2)-0.1, CH1+1.2);
  for(const dx of [-0.25,0.25]) bx(lx+dx-0.04,lx+dx+0.04,CH1+0.22,CH1+1.25,oh(0.12),oh(0.2),steel,R,0.01);
  ladderZ(lx, zf, s, CH1+0.22, EH+0.9);
  // housing-top walkway railing
  for(let x=HX0+0.6; x<HX1; x+=3.2) bx(x-0.04,x+0.04,CH1+0.22,CH1+1.3,oh(0.0),oh(0.08),P.yellow,R,0.01);
  bx(HX0+0.5,HX1-0.2,CH1+1.22,CH1+1.3,oh(0.0),oh(0.08),P.yellow,R,0.01);
  bx(HX0+0.5,HX1-0.2,CH1+0.7,CH1+0.76,oh(0.0),oh(0.08),P.yellow,R,0.01);
}
highWall(1); highWall(-1);

// ---------- main roof ----------
for(const s of [-1,1]) prismX([[0,RH],[s*10.5,RH-5.25],[s*10.5,RH-5.0],[0,RH+0.25]], HX0-0.4, HX1+0.4, P.roof);
const MX0 = -12, MX1 = 19.5;                       // roof monitor extent
for(const [x0,x1] of [[HX0-0.4,MX0+0.1],[MX1-0.1,HX1+0.4]]) bx(x0,x1,RH+0.1,RH+0.42,-0.35,0.35,P.roofRib,R,0.03);
for(let x=HX0-0.15; x<HX1+0.3; x+=0.9){
  const za = (x > MX0-0.05 && x < MX1+0.05) ? 2.55 : 0.3;
  for(const s of [-1,1]){
    const zm = (za+10.45)/2;
    slopeBox(x, s*zm, rTop(zm)-0.02, 0.07, 10.45-za, 0.07, 0.5, s, P.roofRib);
  }
}
// skylights + roof ventilators
for(let b=0;b<NB;b++){
  const x = cols[b] + BAY/2;
  for(const s of [-1,1]){
    for(const dx of [-1.6,1.6]) slopeBox(x+dx, s*5.6, rTop(5.6)+0.03, 2.4, 3.2, 0.09, 0.5, s, P.sky);
    const az = 8.8, y = rTop(az);
    bx(x-0.6,x+0.6,y-0.6,y+0.3,s*az-0.6,s*az+0.6,P.trim,R,0.03);
    cY(0.42,y+0.3,y+0.75,P.roofRib,x,s*az,R,10,0.62);
    cY(0.46,y+0.75,y+0.84,P.trim,x,s*az,R,10);
  }
}
// roof monitor (raised clerestory along the ridge)
bx(MX0,MX1,23.6,27.0,-2.5,2.5,P.wall,R,0.03);
prismX([[-3.0,26.95],[3.0,26.95],[3.0,27.15],[0,28.3],[-3.0,27.15]], MX0-0.3, MX1+0.3, P.roof);
for(const s of [-1,1]){
  const zf = s*2.5, o = (d) => zf + s*d;
  bx(MX0+0.4,MX1-0.4,24.9,26.2,zf-s*0.02,o(0.05),glass,R,0.01);
  bx(MX0+0.3,MX1-0.3,24.78,24.9,zf,o(0.12),P.trim,R,0.01);
  bx(MX0+0.3,MX1-0.3,26.2,26.3,zf,o(0.1),P.trim,R,0.01);
  for(let x=MX0+1.9; x<MX1-0.5; x+=1.5) bx(x-0.05,x+0.05,24.9,26.2,zf,o(0.08),P.trim,R,0.01);
  for(let k=0;k<5;k++){ const x0 = MX0+0.3+k*6.3; bx(x0,x0+5.7,26.4,26.85,zf,o(0.1),team,R,0.02); }
  for(let x=MX0-0.15; x<MX1+0.2; x+=0.9) slopeBox(x, s*1.5, 28.3-1.5*1.15/3*1.0-0.02, 0.06, 3.0, 0.06, 1.15/3, s, P.roofRib);
}
for(const x of [MX0, MX1]) for(const s of [-1,1]) bx(x-0.15,x+0.15,23.6,27.0,s*2.5-0.15,s*2.5+0.15,P.trim,R,0.02);
for(let k=0;k<6;k++){                                                                // ridge vents on the monitor
  const x = MX0+2.6+k*5.3;
  bx(x-0.8,x+0.8,28.05,28.6,-0.55,0.55,P.roofRib,R,0.03);
  bx(x-0.95,x+0.95,28.6,28.74,-0.7,0.7,P.trim,R,0.02);
}

// ---------- front (output) end: giant hangar doors ----------
const DZ = 8.5, DH = G+15.5;
const XF = HX1;
bx(XF-0.3,XF,G,EH,-HW,-DZ,P.wall); bx(XF-0.3,XF,G,EH,DZ,HW,P.wall);              // door piers
bx(XF-0.3,XF,DH,EH,-DZ,DZ,P.wall);                                                 // header wall
prismX([[-HW,EH],[HW,EH],[0,RH]], XF-0.3, XF, P.wall);                              // gable
for(const s of [-1,1]) prismX([[s*HW,G],[s*LZ,G],[s*LZ,LH],[s*HW,12.6]], XF-0.3, XF, P.wall);
for(const [z0,z1] of [[-LZ,-DZ],[DZ,LZ]]) bx(XF-0.3,XF+0.08,G,G+1.4,z0,z1,P.base,R,0.03);
for(const z of [-HW,HW,-LZ,LZ]) bx(XF,XF+0.3,G,z===-HW||z===HW?EH:LH-0.2,z-0.3,z+0.3,P.col,R,0.03);
for(const s of [-1,1]) bx(XF,XF+0.35,G,DH,s*DZ-0.35,s*DZ+0.35,P.trim,R,0.03);     // door jamb posts
// door leaves (closed): two tracks, four leaves
const leaves = [[XF+0.05,-8.75,-4.3],[XF+0.25,-4.5,0.02],[XF+0.25,-0.02,4.5],[XF+0.05,4.3,8.75]];
leaves.forEach(([xl,z0,z1], i) => {
  const xo = xl+0.18;
  bx(xl,xo,G+0.03,DH-0.02,z0,z1,P.door,R,0.03);
  for(let k=0;k<8;k++){ const y = G+0.9+k*1.85; bx(xo-0.02,xo+0.06,y,y+0.13,z0+0.06,z1-0.06,P.trim,R,0.01); }
  for(const zz of [z0+0.06,z1-0.2]) bx(xo-0.02,xo+0.06,G+0.03,DH-0.02,zz,zz+0.14,P.trim,R,0.01);
  bx(xo-0.01,xo+0.05,G+11.4,G+12.4,z0+0.35,z1-0.35,glass,R,0.01);
  for(let k=1;k<4;k++){ const zm = z0+0.35+k*(z1-z0-0.7)/4; bx(xo,xo+0.07,G+11.4,G+12.4,zm-0.05,zm+0.05,P.trim,R,0.01); }
  bx(xo-0.01,xo+0.06,G+13.3,G+14.1,z0+0.1,z1-0.1,team,R,0.01);                   // team band across doors
  bx(xo-0.01,xo+0.06,G+0.3,G+0.7,z0+0.1,z1-0.1,P.yellow,R,0.01);
  for(const zz of [z0+0.6,z1-0.6]) bx(xl-0.02,xo+0.02,DH-0.02,DH+0.15,zz-0.12,zz+0.12,steel,R,0.01);  // hangers
  if(i === 0){                                                                      // wicket door
    bx(xo,xo+0.06,G+0.75,G+2.95,-7.4,-6.3,P.steelL,R,0.02);
    bx(xo+0.04,xo+0.1,G+1.8,G+1.9,-6.55,-6.45,steel,R,0.01);
  }
});
bx(XF,XF+0.75,DH,DH+0.65,-HW,HW,P.trim,R,0.03);                                    // door track header
bx(XF,XF+0.5,G-0.005,G+0.04,-DZ-0.3,DZ+0.3,steel,R,0);
// crane-runway hood projecting over the doors
const HY0 = DH+0.8, HY1 = HY0+3.2, HXE = 24.6;
bx(XF,HXE,HY0,HY1,-CZ,CZ,P.house,R,0.05);
bx(XF,HXE+0.1,HY1,HY1+0.25,-CZ-0.1,CZ+0.1,P.trim,R,0.03);
bx(XF,HXE,DH+0.65,HY0,-CZ+0.2,CZ-0.2,P.trim,R,0.02);
for(let z=-CZ+0.35; z<CZ-0.2; z+=0.6) bx(HXE,HXE+0.06,HY0+0.1,HY1-0.05,z-0.05,z+0.05,P.houseRib,R,0.01);
for(const s of [-1,1]){
  bx(XF,HXE,HY0+0.1,HY1-0.05,s*CZ-0.03,s*CZ+0.03,P.houseRib,R,0.01);
  bx(HXE,HXE+0.1,HY0+1.1,HY0+1.9,s*0.4,s*CZ-0.3,team,R,0.02);                   // team band on hood
  bx(XF+0.2,HXE-0.1,HY0-0.45,HY0,s*8.2-0.25,s*8.2+0.25,P.crane,R,0.02);           // runway beam ends
  bx(HXE-0.1,HXE+0.02,HY0-0.45,HY0,s*8.2-0.25,s*8.2+0.25,mats.red,R,0.01);
  for(const z of [s*3.0, s*6.0]){ bx(XF+0.8,XF+1.3,HY0-0.25,HY0,z-0.25,z+0.25,P.trim,R,0.02); bx(XF+0.85,XF+1.25,HY0-0.28,HY0-0.25,z-0.2,z+0.2,lamp,R,0); }
  bx(HXE,HXE+0.18,HY1-0.4,HY1-0.1,s*CZ*0.95-0.15,s*CZ*0.95+0.15,mats.red,R,0.01);
}
// gable cladding + sign
for(let z=-9.6; z<9.7; z+=0.75){
  const top = RH - 0.5*Math.abs(z) - 0.3;
  if(Math.abs(z) < 5.3){ bx(XF,XF+0.06,HY1+0.3,20.45,z-0.05,z+0.05,P.rib,R,0.01); if(top > 23.35) bx(XF,XF+0.06,23.35,top,z-0.05,z+0.05,P.rib,R,0.01); }
  else bx(XF,XF+0.06,HY1+0.3,top,z-0.05,z+0.05,P.rib,R,0.01);
}
bx(XF,XF+0.14,20.5,23.3,-5.2,5.2,P.white,R,0.03);
bx(XF+0.12,XF+0.2,20.75,21.15,-4.9,4.9,team,R,0.01);
bx(XF+0.12,XF+0.2,22.65,23.0,-4.9,4.9,team,R,0.01);
bx(XF+0.12,XF+0.2,21.45,22.35,-3.2,3.2,P.trim,R,0.01);
bx(XF,XF+0.4,EH-0.1,EH+0.1,-HW-0.4,HW+0.4,P.trim,R,0.02);
// front lean-to ends: roll-up doors + cladding
for(const s of [-1,1]){
  const z0 = s > 0 ? 11.0 : -15.0, z1 = s > 0 ? 15.0 : -11.0;
  bx(XF-0.05,XF+0.05,G,G+6.5,z0,z1,P.roll,R,0.02);
  for(let k=1;k<11;k++) bx(XF,XF+0.07,G+k*0.58,G+k*0.58+0.05,z0,z1,P.rib,R,0);
  for(const z of [z0-0.15,z1+0.15]) bx(XF,XF+0.16,G,G+6.9,z-0.15,z+0.15,P.trim,R,0.02);
  bx(XF,XF+0.5,G+6.5,G+7.25,z0-0.35,z1+0.35,P.trim,R,0.03);
  for(let z=10.75; z<15.8; z+=0.6){
    const top = lBot(z) - 0.2;
    bx(XF,XF+0.06,G+7.25,top,s*z-0.05,s*z+0.05,P.rib,R,0.01);
  }
  for(const z of [z0-0.55,z1+0.55]){ cY(0.12,G,G+1.1,P.yellow,XF+0.5,z,R,10); cY(0.13,G+1.1,G+1.18,P.yellow,XF+0.5,z,R,10); }
  bx(XF,XF+0.3,8.0,8.35,s*13-0.2,s*13+0.2,P.trim,R,0.02); bx(XF+0.05,XF+0.25,7.96,8.0,s*13-0.15,s*13+0.15,lamp,R,0);
  bx(XF,XF+0.3,DH-2.5,DH-2.15,s*9.25-0.2,s*9.25+0.2,P.trim,R,0.02); bx(XF+0.05,XF+0.25,DH-2.54,DH-2.5,s*9.25-0.15,s*9.25+0.15,lamp,R,0);
  bx(XF,XF+0.4,lBot(15.6)+0.05,lTop(15.6),s*LZ-0.1,s*16.4,P.trim,R,0.01);
}

// ---------- rear end (foundry side) ----------
const XR = HX0;
bx(XR,XR+0.3,G,EH,-HW,HW,P.wall);
prismX([[-HW,EH],[HW,EH],[0,RH]], XR, XR+0.3, P.wall);
for(const s of [-1,1]) prismX([[s*HW,G],[s*LZ,G],[s*LZ,LH],[s*HW,12.6]], XR, XR+0.3, P.wall);
bx(XR-0.4,XR,EH-0.1,EH+0.1,-HW-0.4,HW+0.4,P.trim,R,0.02);
const FX0 = -24, FX1 = XR+0.1, FZ0 = -16, FZ1 = 16, FH = 16;
for(let z=-15.75; z<15.8; z+=0.75){
  const az = Math.abs(z);
  const top = az < HW-0.3 ? RH - 0.5*az - 0.3 : (az > HW+0.3 ? lBot(az) - 0.15 : null);
  if(top === null) continue;
  const bot = (z > FZ0-0.2 && z < FZ1+0.2) ? FH+0.45 : G+1.4;
  if(top - bot > 0.3) bx(XR-0.06,XR,bot,top,z-0.05,z+0.05,P.rib,R,0.01);
}
for(const z of [-HW,HW]) bx(XR-0.3,XR,FH,EH,z-0.3,z+0.3,P.col,R,0.03);
bx(XR-0.12,XR,21.4,23.2,-1.4,1.4,P.lou,R,0.02);
for(let k=0;k<5;k++) bx(XR-0.18,XR-0.06,21.55+k*0.32,21.65+k*0.32,-1.3,1.3,P.steelL,R,0);

// =====================================================================
// FOUNDRY / FORGE BLOCK (rear, -X)
// =====================================================================
bx(FX0,FX1,G,FH,FZ0,FZ1,P.brick,R,0.05);
bx(FX0-0.06,FX1,G,G+1.2,FZ0-0.06,FZ1+0.06,P.precast,R,0.03);
bx(FX0-0.2,FX1,FH,FH+0.45,FZ0-0.2,FZ1+0.2,P.precast,R,0.03);                     // coping
bx(FX0+0.3,FX1-0.2,FH,FH+0.08,FZ0+0.3,FZ1-0.3,P.memb,R,0.01);                      // membrane roof
// faces: rear (x = FX0) and the two sides (z = FZ0, FZ1)
function foundryFace(axis, s){
  // axis 'x': face at x = FX0 running along z;  axis 'z': face at z = (s<0?FZ0:FZ1) running along x
  const along0 = axis === 'x' ? FZ0 : FX0, along1 = axis === 'x' ? FZ1 : FX1;
  const f = axis === 'x' ? FX0 : (s < 0 ? FZ0 : FZ1), dir = axis === 'x' ? -1 : s;
  const o = (d) => f + dir*d;
  const B = (a0,a1,y0,y1,d0,d1,m,b=0.02) => axis === 'x' ? bx(o(d0),o(d1),y0,y1,a0,a1,m,R,b) : bx(a0,a1,y0,y1,o(d0),o(d1),m,R,b);
  const span = along1 - along0, n = Math.round(span/3.7), step = span/n;
  for(let i=0;i<=n;i++){
    const a = along0 + i*step;
    if(axis === 'z' && i === n) continue;                         // hall wall side
    B(a-0.35,a+0.35,G,FH,0,0.3,P.precast,0.03);                    // pilasters
    B(a-0.42,a+0.42,FH-0.9,FH-0.5,0,0.4,P.precast,0.02);
  }
  const doorA = axis === 'x' ? [-5,1] : null;
  for(let i=0;i<n;i++){
    const a0 = along0 + i*step + 0.55, a1 = along0 + (i+1)*step - 0.55, am = (a0+a1)/2;
    if(doorA && am > doorA[0]-1 && am < doorA[1]+1) continue;
    B(a0,a1,4.0,4.2,0,0.15,P.precast,0.01);                        // sill
    B(a0+0.1,a1-0.1,4.2,11.8,-0.02,0.05,glass,0.01);
    for(let k=1;k<4;k++){ const am2 = a0+0.1+k*(a1-a0-0.2)/4; B(am2-0.05,am2+0.05,4.2,11.8,0,0.08,P.trim,0.01); }
    for(const y of [6.7,9.3]) B(a0+0.1,a1-0.1,y-0.05,y+0.05,0,0.08,P.trim,0.01);
    B(a0-0.1,a1+0.1,11.8,12.15,0,0.15,P.precast,0.01);             // head
    B(a0,a1,12.6,14.2,0,0.06,P.lou,0.02);                          // louvre band
    for(let k=0;k<5;k++) B(a0+0.05,a1-0.05,12.75+k*0.3,12.85+k*0.3,0.04,0.12,P.steelL,0);
    B(a0-0.1,a1+0.1,14.6,15.3,0,0.1,team,0.02);                    // team band
    B(a0,a1,G+1.2,G+1.35,0,0.05,P.brickD,0.01);
  }
  if(doorA){                                                        // charging door
    const [a0,a1] = doorA;
    B(a0,a1,G,G+8.0,-0.05,0.06,P.roll,0.02);
    for(let k=1;k<13;k++) B(a0,a1,G+k*0.6,G+k*0.6+0.05,0,0.08,P.rib,0);
    for(const a of [a0-0.2,a1+0.2]) B(a-0.2,a+0.2,G,G+8.5,0,0.2,P.trim,0.02);
    B(a0-0.5,a1+0.5,G+8.0,G+8.9,0,0.7,P.trim,0.03);
    B(a0,a1,G,G+0.015,0.06,2.0,P.yellow,0);
    B(a0+1.5,a1-1.5,G+9.3,G+10.2,0,0.15,P.white,0.02);
    B(a0+1.7,a1-1.7,G+9.5,G+10.0,0.13,0.18,team,0.01);
  }
}
foundryFace('x', -1); foundryFace('z', -1); foundryFace('z', 1);
// pipes up the +Z face of the foundry into the roof
for(const [x,r] of [[-17.4,0.22],[-16.8,0.16]]){
  cY(r,G+0.3,FH+0.7,P.steelL,x,FZ1+0.45+r,R,10);
  for(const y of [4,8,12]) bx(x-0.08,x+0.08,y-0.06,y+0.06,FZ1,FZ1+0.5+2*r,steel,R,0.01);
  bx(x-r-0.05,x+r+0.05,FH+0.45,FH+0.7,FZ1-0.2,FZ1+0.5+2*r,P.steelL,R,0.02);
}
// furnace / charging house on the roof
const KX0 = -23.3, KX1 = -18.2, KZ0 = -11.6, KZ1 = -2.8, KH = FH+6.5;
bx(KX0,KX1,FH,KH,KZ0,KZ1,P.house,R,0.05);
prismX([[KZ0-0.3,KH],[KZ1+0.3,KH],[KZ1+0.3,KH+0.2],[(KZ0+KZ1)/2,KH+1.6],[KZ0-0.3,KH+0.2]], KX0-0.3, KX1+0.3, P.roof);
for(let x=KX0+0.3; x<KX1-0.1; x+=0.6) for(const z of [KZ0,KZ1]){ const s = z===KZ0?-1:1; if(Math.abs(x-(KX0+KX1)/2) < 1.3) continue; bx(x-0.05,x+0.05,FH+0.6,KH-1.5,z,z+s*0.06,P.houseRib,R,0.01); }
for(let z=KZ0+0.3; z<KZ1-0.1; z+=0.6) bx(KX0-0.06,KX0,FH+0.6,KH-1.5,z-0.05,z+0.05,P.houseRib,R,0.01);
for(const z of [KZ0,KZ1]){
  const s = z===KZ0?-1:1, xm = (KX0+KX1)/2;
  bx(KX0+0.2,KX1-0.2,KH-1.4,KH-0.5,z,z+s*0.1,team,R,0.02);                       // team band on furnace house
  bx(xm-1.2,xm+1.2,FH+0.45,FH+3.0,z-s*0.03,z+s*0.06,P.lou,R,0.02);
  for(let k=0;k<7;k++) bx(xm-1.15,xm+1.15,FH+0.7+k*0.32,FH+0.8+k*0.32,z,z+s*0.12,P.steelL,R,0);
}
bx(KX0-0.1,KX0,KH-1.4,KH-0.5,KZ0+0.2,KZ1-0.2,team,R,0.02);
for(const z of [-9.5,-5]){ bx(KX0-0.06,KX0+0.05,FH+0.45,FH+2.75,z-0.5,z+0.5,P.door,R,0.02); bx(KX0-0.12,KX0,FH+2.75,FH+2.9,z-0.6,z+0.6,P.trim,R,0.01); }
// roof exhaust fans on the foundry
for(const [x,z] of [[-17.2,-10.5],[-17.2,-6.5],[-17.2,-2.5],[-22.5,-0.8]]){
  bx(x-0.7,x+0.7,FH+0.08,FH+0.7,z-0.7,z+0.7,P.steelL,R,0.03);
  cY(0.5,FH+0.7,FH+1.15,P.roofRib,x,z,R,10,0.62); cY(0.55,FH+1.15,FH+1.24,P.trim,x,z,R,10);
}
// roof parapet ladder from the pad (on the -Z face, near the hall)
ladderZ(-16.6, FZ0, -1, G, FH+1.4);

// ---------- smokestacks ----------
function stack(x, z, r, top){
  const y0 = FH+0.08, rb = r*1.15;
  bx(x-rb-0.5,x+rb+0.5,y0,y0+0.9,z-rb-0.5,z+rb+0.5,P.precast,R,0.04);             // pedestal
  cY(rb+0.2,y0+0.9,y0+1.8,P.precast,x,z,R,16);
  cY(r,y0+1.8,top,P.steelL,x,z,R,16,rb);
  const rAt = (y) => rb + (r-rb)*(y-y0-1.8)/(top-y0-1.8);
  cY(rAt(top-2.6)+0.06,top-2.9,top-2.0,team,x,z,R,16);                              // team bands
  cY(rAt(top-4.6)+0.06,top-4.6,top-4.1,team,x,z,R,16);
  cY(r+0.1,top-0.45,top,dark,x,z,R,16);
  for(const y of [y0+6, y0+11, top-7]) cY(rAt(y)+0.07,y-0.12,y+0.12,P.trim,x,z,R,16);   // stiffener rings
  // platforms
  for(const py of [top-6.2, y0+10]){
    const pr = rAt(py) + 0.95;
    cY(pr,py,py+0.12,steel,x,z,R,18);
    for(let i=0;i<12;i++){ const a = i/12*PI*2; if(i===6) continue; cY(0.035,py+0.12,py+1.15,steel,x+Math.cos(a)*(pr-0.06),z+Math.sin(a)*(pr-0.06),R,4); }
    const t = add(new THREE.TorusGeometry(pr-0.06, 0.04, 4, 22), steel, x, py+1.15, z); t.rotation.x = PI/2;
    for(let i=0;i<4;i++){ const a = i/4*PI*2+PI/4; rod([x+Math.cos(a)*rAt(py-1.4),py-1.4,z+Math.sin(a)*rAt(py-1.4)],[x+Math.cos(a)*(pr-0.1),py,z+Math.sin(a)*(pr-0.1)],0.05,steel); }
  }
  // caged ladder on the -X side
  const lx = x - rb - 0.35, ly0 = y0+1.8, ly1 = top-0.5;
  for(const dz of [-0.25,0.25]) bx(lx-0.04,lx+0.04,ly0,ly1,z+dz-0.04,z+dz+0.04,steel,R,0.01);
  for(let y=ly0+0.6; y<ly1; y+=2.4){ const xs = x - rAt(y) + 0.05; for(const dz of [-0.25,0.25]) bx(lx,xs,y-0.05,y+0.05,z+dz-0.03,z+dz+0.03,steel,R,0); }
  for(let y=ly0+0.3; y<ly1; y+=0.3) bx(lx-0.03,lx+0.03,y-0.02,y+0.02,z-0.25,z+0.25,steel,R,0);
  for(let y=ly0+2.2; y<ly1-0.3; y+=1.2){
    bx(lx-0.75,lx-0.68,y-0.03,y+0.03,z-0.38,z+0.38,steel,R,0);
    for(const s of [-1,1]) bx(lx-0.75,lx,y-0.03,y+0.03,z+s*0.38-0.03,z+s*0.38+0.03,steel,R,0);
  }
  for(const dz of [-0.36,0,0.36]) bx(dz===0?lx-0.75:lx-0.72,dz===0?lx-0.68:lx-0.66,ly0+2.2,ly1-0.4,z+dz-0.03,z+dz+0.03,steel,R,0);
  // aircraft warning lights
  for(const a of [0, PI]) bx(x+Math.cos(a)*(r+0.1)-0.1,x+Math.cos(a)*(r+0.1)+0.1,top-1.2,top-0.9,z+Math.sin(a)*(r+0.1)-0.1,z+Math.sin(a)*(r+0.1)+0.1,mats.red,R,0.01);
}
stack(-21.6, 4.2, 1.25, 42);
stack(-17.9, 5.6, 1.0, 37);
// ducts from the furnace house to the stacks
cZ(0.55,KZ1-0.1,4.2-1.2,P.steelL,-21.6,FH+3.4,R,12);
for(const zz of [KZ1+0.3, 1.5]) cZ(0.65,zz-0.15,zz+0.15,P.trim,-21.6,FH+3.4,R,12);
for(const zz of [0.8, 2.4]) bx(-21.9,-21.3,FH+0.08,FH+2.85,zz-0.15,zz+0.15,steel,R,0.02);
rod([KX1-0.1,FH+2.4,-4.0],[-17.9,FH+2.4,5.6-0.95],0.45,P.steelL,R,12);
for(const t of [0.35, 0.7]){ const xx = KX1-0.1 + (-17.9-KX1+0.1)*t, zz = -4.0 + (5.6-0.95+4.0)*t; bx(xx-0.15,xx+0.15,FH+0.08,FH+1.95,zz-0.15,zz+0.15,steel,R,0.02); }

// =====================================================================
// EXTRA STRUCTURE DETAIL
// =====================================================================
const unitM = paint(0xc9ccc8);
// ---- foundry roof: rooftop units, exhaust fans, hatch, walkway pads ----
function rtu(x, z, rot){
  const hx = rot ? 0.85 : 1.25, hz = rot ? 1.25 : 0.85, y0 = FH+0.08;
  bx(x-hx-0.1,x+hx+0.1,y0,y0+0.35,z-hz-0.1,z+hz+0.1,P.trim,R,0.03);            // curb
  bx(x-hx,x+hx,y0+0.35,y0+1.7,z-hz,z+hz,unitM,R,0.05);                            // cabinet
  for(const d of [-0.6,0.6]){
    const fx = rot ? x : x+d, fz = rot ? z+d : z;
    cY(0.5,y0+1.7,y0+1.82,steel,fx,fz,R,14);
    cY(0.4,y0+1.82,y0+1.86,dark,fx,fz,R,14);
    bx(fx-0.06,fx+0.06,y0+1.82,y0+1.9,fz-0.06,fz+0.06,steel,R,0);
  }
  for(let k=0;k<4;k++){                                                            // coil louvres on the long faces
    const y = y0+0.6+k*0.25;
    if(rot) for(const sx of [-1,1]) bx(x+sx*hx-0.03,x+sx*hx+0.03,y,y+0.1,z-hz+0.2,z+hz-0.2,P.lou,R,0);
    else for(const sz of [-1,1]) bx(x-hx+0.2,x+hx-0.2,y,y+0.1,z+sz*hz-0.03,z+sz*hz+0.03,P.lou,R,0);
  }
  bx(x+hx-0.02,x+hx+0.15,y0+0.5,y0+0.95,z-0.2,z+0.2,P.trim,R,0.01);               // disconnect box
}
rtu(-21.6, 10.6, false); rtu(-17.9, 10.6, false); rtu(-21.6, 13.9, false); rtu(-17.9, 13.9, false);
rtu(-22.3, -14.2, false); rtu(-19.0, -14.2, false);
for(const [x,z] of [[-23.0,8.4],[-16.6,8.4],[-23.0,-0.8],[-16.6,0.4]]){
  bx(x-0.55,x+0.55,FH+0.08,FH+0.6,z-0.55,z+0.55,P.steelL,R,0.03);
  cY(0.4,FH+0.6,FH+0.98,P.roofRib,x,z,R,10,0.5); cY(0.44,FH+0.98,FH+1.06,P.trim,x,z,R,10);
}
// roof hatch near the -Z ladder
bx(-17.3,-15.9,FH+0.08,FH+0.55,-15.6,-14.8+0.2,P.trim,R,0.03);
bx(-17.35,-15.85,FH+0.55,FH+0.65,-15.65,-14.55,P.steelL,R,0.02);
// walkway pads
for(let z=-12.6; z<9.4; z+=1.0){ bx(-15.95-0.4,-15.95+0.35,FH+0.08,FH+0.12,z-0.4,z+0.4,P.precast,R,0); }
// ---- foundry rear face: downpipes ----
for(const z of [-14.6, -8.2, 6.2, 14.6]){
  cY(0.12,G+0.05,FH+0.3,P.trim,FX0-0.35,z,R,8);
  for(const y of [3,7.5,12]) bx(FX0-0.45,FX0,y-0.05,y+0.05,z-0.06,z+0.06,P.trim,R,0.01);
  bx(FX0-0.5,FX0,FH+0.1,FH+0.45,z-0.2,z+0.2,P.trim,R,0.02);
  bx(FX0-0.5,FX0-0.2,G,G+0.25,z-0.16,z+0.16,P.trim,R,0.02);
}
// ---- external steel stair up the +Z face of the foundry ----
{
  const zw = FZ1, zi0 = zw+0.42, zm = zw+1.17, zo1 = zw+1.92, run0 = -22.6, run1 = -19.6;
  const nF = 6, yTop = FH+0.45, rise = (yTop-G)/nF;
  const landing = (xa, xb, y) => {
    bx(xa,xb,y-0.12,y,zw+0.02,zo1,steel,R,0.02);
    for(const xx of [xa+0.05, xb-0.05]) rod([xx,y-0.12,zo1-0.06],[xx,y-1.0,zw+0.05],0.04,steel);
    for(const xx of [xa+0.04, xb-0.04]) bx(xx-0.03,xx+0.03,y,y+1.05,zo1-0.06,zo1,steel,R,0);
    bx(xa,xb,y+1.0,y+1.06,zo1-0.06,zo1,P.yellow,R,0);
    bx(xa,xb,y+0.5,y+0.54,zo1-0.06,zo1,steel,R,0);
  };
  const flight = (xa, ya, xb, yb, z0, z1) => {
    for(const z of [z0+0.04, z1-0.04]) rod([xa,ya-0.08,z],[xb,yb-0.08,z],0.06,steel,R,6);
    const n = 12;
    for(let i=0;i<n;i++){ const t = (i+0.5)/n, x = xa+(xb-xa)*t, y = ya+(yb-ya)*t; bx(x-0.13,x+0.13,y-0.05,y+0.01,z0+0.04,z1-0.04,steel,R,0); }
    const zr = z1 - 0.04;
    rod([xa,ya+1.0,zr],[xb,yb+1.0,zr],0.03,P.yellow,R,5);
    for(const t of [0.33,0.66]){ const x = xa+(xb-xa)*t, y = ya+(yb-ya)*t; bx(x-0.03,x+0.03,y-0.06,y+1.0,zr-0.03,zr+0.03,steel,R,0); }
  };
  for(let k=0;k<nF;k++){
    const y0 = G + k*rise, y1 = y0 + rise, west = (k%2===0);
    const [z0,z1] = (k%2===0) ? [zi0, zm] : [zm, zo1];
    if(west) flight(run1, y0, run0, y1, z0, z1); else flight(run0, y0, run1, y1, z0, z1);
    if(west) landing(-23.6, run0, y1); else landing(run1, -18.6, y1);
  }
  bx(run1-0.2,run1+0.3,G,G+0.12,zi0,zm,P.precast,R,0.02);                          // foot pad
}
// ---- crane-runway housings: louvred vents between the hatches ----
for(const s of [-1,1]){
  const zh = s*CZ, oh = (d) => zh + s*d;
  for(let b=0;b<NB;b++) for(const d of [-2.0, 2.0]){
    const x = cols[b] + BAY/2 + d;
    bx(x-0.6,x+0.6,13.2,14.6,zh,oh(0.1),P.lou,R,0.02);
    for(let k=0;k<4;k++) bx(x-0.55,x+0.55,13.3+k*0.32,13.4+k*0.32,oh(0.08),oh(0.17),P.steelL,R,0);
  }
}
// ---- roof monitor end louvres ----
for(const [xf,d] of [[MX1,1],[MX0,-1]]){
  bx(xf,xf+d*0.08,24.5,26.5,-1.6,1.6,P.lou,R,0.02);
  for(let k=0;k<5;k++) bx(xf+d*0.04,xf+d*0.14,24.65+k*0.38,24.75+k*0.38,-1.55,1.55,P.steelL,R,0);
}
// ---- hangar door bottom rollers ----
leaves.forEach(([xl,z0,z1]) => { for(const zz of [z0+0.5,z1-0.5]) bx(xl+0.18,xl+0.32,G+0.03,G+0.42,zz-0.2,zz+0.2,steel,R,0.01); });
// ---- lean-to roof skylights ----
for(const s of [-1,1]) for(let b=0;b<NB;b++) for(const d of [-1.8,1.8]){
  const x = cols[b] + BAY/2 + d, az = 12.3;
  slopeBox(x, s*az, lTop(az)+0.03, 2.0, 1.4, 0.09, LSL, s, P.sky);
}
// ---- main roof catwalks: eave walkway from the ladder, then up the slope (between skylights) to a monitor door ----
for(const s of [-1,1]){
  const lx = cols[5], zm = (2.6+9.6)/2, L = 9.6-2.6, ex0 = lx-0.38, ex1 = HX1-2.1;
  slopeBox(lx, s*zm, rTop(zm)+0.06, 0.76, L, 0.06, 0.5, s, steel);
  slopeBox((ex0+ex1)/2, s*10.0, rTop(10.0)+0.06, ex1-ex0, 0.8, 0.06, 0.5, s, steel);
  for(let k=0;k<5;k++){
    const az = 3.0 + k*1.6, y = rTop(az)+0.06;
    bx(lx+0.33,lx+0.39,y-0.05,y+1.0,s*az-0.03,s*az+0.03,steel,R,0);
  }
  rod([lx+0.36,rTop(3.0)+1.0,s*3.0],[lx+0.36,rTop(9.4)+1.0,s*9.4],0.03,P.yellow,R,5);
  const ze = s*10.35, ye = rTop(10.35)+0.06;
  for(const x of [ex0+0.1, (ex0+ex1)/2, ex1-0.1]) bx(x-0.03,x+0.03,ye-0.05,ye+1.05,ze-0.03,ze+0.03,steel,R,0);
  bx(ex0+0.05,ex1-0.05,ye+1.0,ye+1.06,ze-0.03,ze+0.03,P.yellow,R,0);
  bx(lx-0.5,lx+0.5,rTop(2.6)-0.05,24.85,s*2.5-s*0.02,s*2.58,P.door,R,0.02);          // monitor access door
  bx(lx-0.6,lx+0.6,24.85,24.95,s*2.5,s*2.62,P.trim,R,0.01);
}

// ---- lean-to walls: electrical panels with conduit ----
for(const s of [-1,1]){
  const zf = s*LZ, o = (d) => zf + s*d;
  for(let b=0;b<NB;b++){
    if((s > 0 && b === 3) || (s < 0 && b === 2)) continue;          // roll-door bays
    const even = b%2 === 0, x = even ? cols[b]+1.0 : cols[b+1]-1.0, d2 = even ? 1 : -1;
    bx(x-0.35,x+0.35,G+1.5,G+2.6,zf,o(0.25),P.trim,R,0.02);
    bx(x+0.2,x+0.26,G+1.9,G+2.15,o(0.25),o(0.3),steel,R,0);
    cY(0.05,G+2.6,G+7.25,steel,x,o(0.12),R,6);
    bx(x+d2*0.45-0.2,x+d2*0.45+0.2,G+1.8,G+2.4,zf,o(0.2),unitM,R,0.02);
    cY(0.035,G+2.4,G+2.6,steel,x+d2*0.45,o(0.1),R,6);
  }
}
// ---- amber warning beacons beside the hangar doors ----
const amber = M(0xe8901c, {roughness:0.4});
for(const s of [-1,1]){
  const z = s*(DZ+0.8);
  bx(XF,XF+0.55,DH-1.3,DH-1.15,z-0.1,z+0.1,steel,R,0.01);
  cY(0.14,DH-1.15,DH-1.05,dark,XF+0.42,z,R,10);
  cY(0.11,DH-1.05,DH-0.8,amber,XF+0.42,z,R,10,0.13);
}
// ---- foundry -Z face: downpipes from parapet scuppers ----
for(const x of [-23.48, -19.22]){
  const zf = FZ0, o = (d) => zf - d;
  bx(x-0.25,x+0.25,FH-0.2,FH+0.25,zf,o(0.45),P.trim,R,0.02);
  cY(0.12,G+0.05,FH-0.2,P.trim,x,o(0.35),R,8);
  for(const y of [3,7.5,12]) bx(x-0.06,x+0.06,y-0.05,y+0.05,zf,o(0.45),P.trim,R,0.01);
  bx(x-0.16,x+0.16,G,G+0.25,o(0.2),o(0.5),P.trim,R,0.02);
}

// ---- gooseneck vents on the foundry roof ----
for(const [x,z] of [[-23.2,-1.9],[-23.2,7.2],[-16.4,-12.0],[-16.4,-1.2]]){
  cY(0.22,FH+0.08,FH+0.25,P.trim,x,z,R,10);
  cY(0.14,FH+0.25,FH+1.3,P.steelL,x,z,R,10);
  const t = add(new THREE.TorusGeometry(0.3, 0.14, 6, 10, PI), P.steelL, x+0.3, FH+1.3, z); t.rotation.y = 0;
}

// ---- roof access hatches at the top of the catwalks ----
for(const s of [-1,1]){
  const y0 = rTop(1.75)-0.1, y1 = rTop(0.7)+0.45;
  bx(20.0,20.9,y0,y1,s*0.7-0.0,s*1.75,P.trim,R,0.03);
  bx(19.95,20.95,y1,y1+0.1,s*0.65,s*1.8,P.steelL,R,0.02);
  for(const x of [20.05,20.85]) bx(x-0.03,x+0.03,y1+0.1,y1+1.05,s*1.75-0.03,s*1.75+0.03,P.yellow,R,0);
  bx(20.02,20.88,y1+1.0,y1+1.06,s*1.75-0.03,s*1.75+0.03,P.yellow,R,0);
}
}});
